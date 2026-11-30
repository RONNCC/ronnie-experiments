## 6. Tools, protocols and environments

An agent is a model plus the things it can touch. This chapter is about the "things": how a model calls a tool, how to design tools it can actually use, how to keep a hundred tools from drowning the context window, how MCP, A2A and Agent Skills fit together, and how to run model-written code and clicks without handing the model your infrastructure.

Three questions organize everything below. Ask them of every tool, protocol and environment you meet in an interview:

1. **Capability:** what can the model now do that it could not before?
2. **Context cost:** how many tokens does it burn to know about the capability (definitions) and to use it (results)?
3. **Trust boundary:** what happens if the model, or text the model read, misuses it?

Evidence labels used in this chapter: **paper** (peer-reviewed or arXiv), **docs** (official documentation or spec), **vendor claim** (an engineering blog by the party selling the thing), **practitioner** (third-party blog or benchmark), **inference** (my reasoning, not a source). Most numbers in this area are vendor claims. Say so out loud when you quote them.

A warning about freshness. The MCP specification changed substantially in 2026. Most blog posts, and most people's memory, describe the 2025 revisions. Section 6.6 covers both, and you should be able to name which one you are talking about.

### 6.1 Function calling mechanics

#### What actually happens

The model never executes anything. It is trained to emit a structured tool call (a name and a JSON argument object) in a special token format. The harness, meaning your code or a vendor SDK, detects that call, pauses generation, runs the tool, and sends the result back in a tool-result message tied to the call's ID. The model reads the result and either answers or calls more tools ([OpenAI function calling guide](https://developers.openai.com/api/docs/guides/function-calling), docs). Anthropic's API follows the same shape with `tool_use` and `tool_result` blocks ([Claude tool use docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools), docs).

```python
messages = [system, user]
while True:
    resp = llm(messages, tools=TOOLS, tool_choice="auto")
    messages.append(resp)                    # keep the assistant turn verbatim, thinking blocks included
    calls = [b for b in resp.content if b.type == "tool_use"]
    if not calls:
        return resp.text                     # model chose to stop
    results = run_all(calls)                 # concurrent if read-only, sequential if side effects
    messages.append(user(results))           # ONE user message; all tool_results come first
    if budget_exceeded():                    # max steps, tokens, dollars: always have one
        break
```

This is the ReAct loop from [Chapter 2](#chapter-2) with the plumbing visible. Cost and latency come in rounds: one model inference per round, not per tool. Every round re-reads the full tool definitions, which is why prompt caching and the tool-count techniques in 6.3 matter.

<figure class="diagram" data-diagram="augmented-llm"></figure>

#### tool_choice

`tool_choice` constrains whether and which tool the model calls. On Anthropic's API the values are `auto` (default), `any` (must call some tool), `tool` (must call this one), and `none`. With `any` or `tool`, the response starts with a tool call, so there is no natural-language preamble. Changing `tool_choice` between turns invalidates cached message blocks, while the tool definitions and system prompt stay cached (docs).

One current-docs wrinkle: Anthropic's docs state that on some newer models (listed there as Claude Opus 5.5, Sonnet 5.5 and later 5.x models), forced `any` and `tool` return an HTTP 400, and you should use `auto` with strict tool use or structured outputs instead (docs, accessed 2026-11-29). Check the docs for the model you actually deploy; this is the kind of thing that changes.

#### Parallel tool calls

A model may emit several tool calls in one turn. You decide how to run them. The rules Anthropic documents ([parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use), docs):

- Return exactly one `tool_result` per `tool_use`, all in the next single user message, with the `tool_result` blocks before any text.
- If you skip a call because an earlier one failed, still return a result with `is_error: true` and a message such as "Not executed". An unmatched call ID is an API error.
- Computer-use batch actions are stricter: run them sequentially and stop at the first failure.

A safe default: run calls concurrently only when they are read-only and independent. Anything that writes, shares state, or depends on ordering runs sequentially in the order the model emitted. Idempotent writes (6.10) let you retry just the failed call.

#### Structured outputs and constrained decoding

Strict mode turns a JSON schema into a grammar and masks the model's token probabilities at every decoding step so only schema-valid tokens can be sampled. OpenAI introduced this in August 2024. They report that `gpt-4o-2024-08-06` with `strict: true` scored 100% on a complex-schema eval, versus under 40% for `gpt-4-0613` and 93% for the same new model with training improvements alone, before constrained decoding was added ([OpenAI, Structured Outputs](https://openai.com/index/introducing-structured-outputs-in-the-api/), vendor claim). They chose a context-free grammar over a finite-state approach because finite-state machines cannot express recursive or nested types. Anthropic offers the equivalent as `strict: true` on a tool, described as grammar-constrained sampling, with the compiled schema cached for up to 24 hours since last use (docs).

Know the limits; interviewers probe them:

- **Shape, not truth.** A valid object can still contain the wrong customer ID, the wrong unit, or wrong arithmetic. Keep server-side validation at the trust boundary. Strict mode removes the retry loop for shape errors only.
- **Subset of JSON Schema.** Not every keyword is supported.
- **First-request latency.** A new schema pays a preprocessing cost. At launch OpenAI said typically under 10 seconds, up to about a minute for complex schemas (vendor claim); the current guide says only that the first request has additional latency.
- **Escape hatches.** Refusals bypass the schema (check the refusal field). Truncation at `max_tokens` produces invalid output.
- **Parallel calls.** At launch, OpenAI said strict mode was not compatible with parallel function calls (set `parallel_tool_calls: false`). The current function-calling docs no longer carry that warning; they note only that for fine-tuned models, strict mode is disabled on turns with multiple calls (docs, accessed 2026-11-29). Verify for the model you deploy.
- **Data handling.** Custom schemas were not eligible for zero data retention at launch (vendor claim). I did not find that restriction restated in the current guide, so check before relying on it.

When to use which: a tool call means "I need the world to do something." A structured output means "my answer is a typed object." Routers, classifiers and extraction steps want structured outputs. Actions want tool calls.

#### Failure modes of function calling

| Failure | Typical cause | Fix |
|---|---|---|
| Wrong tool | Near-duplicate names (`notification-send-user` vs `notification-send-channel`), too many tools | Consolidate, namespace, tool search |
| Wrong or invented arguments | Opaque IDs, vague parameter names, no examples | Semantic identifiers, `input_examples`, server-side validation |
| Too few calls | Model answers from memory | Description says when the tool is required; evals that check calls |
| Oversized results | No pagination or truncation | Concise formats, caps, steering text |
| Infinite loops | No stopping condition | Step, token and dollar budgets |
| Duplicate side effects | Retry after timeout | Idempotency keys (6.10) |
| Injected instructions | Tool result contains attacker text | Trust-boundary design ([Chapter 9](#chapter-9)) |

> **Interview angle:** "Walk me through a tool call and where it breaks." Say: the model proposes, the harness disposes. Then list the breakpoints in order: schema-invalid arguments (strict mode fixes these), semantically wrong arguments (needs server validation and semantic IDs), wrong tool (naming, overlap, tool count), oversized results (pagination and truncation with steering text), non-idempotent retries, and injected instructions in results. Finish with what you would instrument: per-tool error rate, retries, calls per task, tokens per task.

### 6.2 Tool design and the agent-computer interface

#### SWE-agent and the ACI thesis

[SWE-agent](https://arxiv.org/abs/2405.15793) (Yang et al., NeurIPS 2024, paper) argues that language-model agents are a new class of user and deserve an interface designed for them, an agent-computer interface (ACI), rather than a raw shell. Their four design principles: actions should be simple with few options; actions should be compact, consolidating multi-step operations; feedback should be informative but concise; and there should be guardrails against error cascades.

The concrete ACI: search commands that return at most 50 hits and otherwise say "refine your query" instead of dumping everything; a file viewer showing a 100-line window with line numbers; an `edit` command that replaces a line range and reprints the file; a linter that rejects syntactically invalid edits; and context management that collapses observations older than the last five into one line.

The ablations on SWE-bench Lite (GPT-4 Turbo, percent resolved) are worth memorizing because they show that interface details move the score as much as many model upgrades:

| Component | Variant | % resolved |
|---|---|---|
| Full SWE-agent | none removed | 18.0 |
| Shell only | no ACI | 11.0 |
| Editor | edit with linting | 18.0 |
| | edit without linting | 15.0 |
| | no edit command | 10.3 |
| Search | summarized (all hits up to 50, tell agent to refine) | 18.0 |
| | iterative (next/previous) | 12.0 |
| | no search tool | 15.7 |
| File viewer window | 100 lines | 18.0 |
| | 30 lines | 14.3 |
| | full file | 12.7 |
| Context | last 5 observations collapsed | 18.0 |
| | full history | 15.0 |

Three lessons beyond the headline. First, a badly designed tool is worse than no tool: iterative search scored 12.0, below the 15.7 of having no search at all. Second, guardrails pay: the lint gate on edits was worth 3 points. Third, the cost is real. On the full SWE-bench test set SWE-agent resolved 12.47% (286 of 2,294), against a prior best of 3.8% for non-interactive retrieval-augmented baselines, at roughly 8 to 13 times the per-instance cost of the retrieval baseline ($1.67 versus $0.13 on Lite). Agentic is not cheap, and ACI work includes budgeting.

#### Anthropic's tool-design guidance

Anthropic's [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (Dec 2024, vendor claim) says to invest as much in the ACI as in the human-computer interface. Its tool-format advice: give the model enough tokens to think before it writes itself into a corner, keep formats close to natural text found on the internet, and avoid formatting overhead such as counting lines for a diff or JSON-escaping code. Its poka-yoke example: the model made errors with relative file paths after changing directory, and requiring absolute paths fixed the problem "flawlessly". They report spending more time optimizing tools than the overall prompt for SWE-bench.

The September 2025 post [Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (vendor claim) is the best single reference. Its process is an eval loop, not a style guide: prototype the tools, build a realistic eval of multi-step tasks with verifiable outcomes and a held-out set, run agent loops programmatically, read the transcripts, and iterate (optionally letting a coding agent refactor the tools from the transcripts). Its principles:

1. **Fewer, higher-leverage tools.** Build `schedule_event`, not `list_users` plus `list_events` plus `create_event`. Build `search_logs`, not `read_logs`. Build `get_customer_context`, not three getters. Do not wrap every REST endpoint.
2. **Namespace.** Group by service and resource (`asana_search`, `jira_search`). Prefix versus suffix naming had measurable, model-dependent effects, so test it.
3. **Return high-signal context.** Names instead of UUIDs. Resolving opaque IDs to semantic names, or to 0-indexed IDs, improves precision and reduces hallucination. Offer a `response_format` of `concise` or `detailed`; their Slack example was 72 versus 206 tokens, roughly one third.
4. **Token efficiency.** Pagination, filtering, range selection and truncation, with steering text such as "narrow your query". Claude Code caps tool responses at 25,000 tokens by default.
5. **Actionable errors.** Tell the model what to do next, not a traceback or an opaque code.
6. **Describe tools like onboarding a new hire.** Unambiguous parameter names (`user_id`, not `user`). Small description edits gave large gains: one web-search tool kept appending "2025" to queries until the description was fixed.
7. **Measure.** Accuracy, runtime per call, number of calls, tokens, and tool errors. Redundant calls suggest fixing pagination defaults. Parameter errors suggest fixing descriptions or adding examples.

Their API docs add: descriptions are the most important factor, aim for at least three to four sentences per tool, say when not to use it, use `input_examples` for nested or format-sensitive parameters, consolidate related operations into one tool with an `action` parameter, and ask for an explanation field rather than a "reasoning" field (docs). A related Anthropic data point from their multi-agent research system: a tool-testing agent that rewrote flawed MCP tool descriptions cut task completion time for later agents by 40% (vendor claim; see [Chapter 10](#chapter-10)).

#### A concrete before and after

```python
# Before: thin REST wrapper. Three calls, opaque IDs, unbounded output.
list_users()                       # returns 5,000 users with UUIDs
list_events(user_id)               # returns every event ever
create_event(user_ids, start, end)

# After: one task-shaped tool with poka-yoke and steering.
schedule_event(
    attendee_emails=["a@x.com", "b@x.com"],   # semantic, not UUIDs
    start_iso="2026-12-03T15:00:00-05:00",    # absolute, timezone explicit
    duration_minutes=30,
    response_format="concise",                # concise | detailed
)
# On ambiguity it does not guess; it returns an actionable error:
# "Two matches for 'Sam': sam.lee@x.com, sam.ortiz@x.com. Re-call with the full email."
```

#### The tension: consolidate or expose everything?

Anthropic says consolidate into fewer tools. Cloudflare argues that models handle many and complex tools better as a typed code API than as JSON tool calls ([Code Mode](https://blog.cloudflare.com/code-mode/), vendor claim). My reconciliation (inference): JSON tool calling has a practical ceiling, and tool count is only a proxy for it (6.3). Below the ceiling, consolidate and describe well. Above it, do not dumb down the API; use tool search or code execution (6.3 and 6.4).

#### Common mistakes

- Wrapping every endpoint 1:1 and calling it a tool suite.
- Returning raw API JSON, including fields the model never needs.
- Opaque identifiers the model must copy exactly, with no way to look them up.
- Errors that say `400 Bad Request`.
- Tuning the prompt for weeks and never reading a transcript.
- Evaluating tools on toy single-call tasks. Real tasks chain calls and expose the problems.

> **Interview angle:** "How would you improve an agent that picks the wrong tool?" Do not start with the prompt. Start with the tool surface: are two tools near-duplicates, are descriptions ambiguous, are there too many? Then cite SWE-agent: the same model went from 11.0 to 18.0 on SWE-bench Lite from interface design alone, and a poorly designed search tool scored below having none. Then say how you would verify the fix: a held-out multi-step eval, transcript review, per-tool error rates.

### 6.3 Tool count, tool search and the context budget

Two independent costs grow with the number of tools.

**Context tax.** Every definition is resent every round. Anthropic's worked five-server example: GitHub 35 tools at about 26K tokens, Slack 11 tools at about 21K, Sentry 5 at about 3K, Grafana 5 at about 3K, Splunk 2 at about 2K. That is 58 tools and roughly 55K tokens before the user says anything. Jira alone is about 17K, and Anthropic reports seeing 134K tokens of definitions before optimization ([Introducing advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use), vendor claim).

**Selection accuracy.** Count is the wrong unit: overlap between tools and the token cost of their definitions drive failures. Practical triggers: defer-load or tool search once definitions pass about 10K tokens; selection accuracy reported to degrade past roughly 30-50 tools (Anthropic docs). OpenAI's function-calling guide gives a soft suggestion of fewer than 20 functions at the start of a turn, and its o3/o4-mini guide treats fewer than about 100 tools as in-distribution but warns that overlapping or vague descriptions cause wrong or skipped calls ([OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling), [o3/o4-mini guide](https://developers.openai.com/cookbook/examples/o-series/o3o4-mini_prompting_guide), docs), so a small overlapping set can fail well below any count. These are ceilings for plain JSON tool calling, not laws of nature.

The lab below simulates 30 turns of one agent run. Set the window size, the number of tools, tokens per tool definition, average tool-result size, retrieved docs per turn and input price, then toggle compaction (with a threshold slider), tool search, subagent offload of results, clearing old tool results, and prompt caching. It stacks the prompt by component per turn, reports the turn where the window is first exceeded, and compares cost with and without caching. Note one modeling choice: its tool-search toggle swaps the loaded tool set every six turns and treats each swap as a cache-prefix change, whereas Anthropic says deferred tools are excluded from the cached prefix, so with its tool search tool caching survives. [Chapter 5](#chapter-5) covers the broader context-budget discipline.

<div class="lab" data-lab="context-budget"></div>

#### The ladder of fixes, cheapest first

1. **Consolidate and namespace** (6.2). Free.
2. **Deferred loading with a tool search tool.** Mark tools `defer_loading: true`. Only the search tool (about 500 tokens) and a few always-on tools sit in context. The model searches (regex, BM25, or a custom embedding-based search), and the API returns `tool_reference` blocks, by default up to five, that expand to full definitions. Deferred tools are excluded from the cached prefix, so prompt caching survives. Anthropic's claims (vendor claim): about 77K to about 8.7K tokens, which Anthropic calls an 85% reduction (the two figures work out to about 89%), and accuracy on their MCP evals from 49% to 74% for Opus 4 and from 79.5% to 88.1% for Opus 4.5. Use it once definitions pass about 10K tokens or you have multiple servers (Anthropic also lists 10 or more tools as a trigger; the count is a proxy for tokens and overlap). Skip it for a handful of non-overlapping tools or when every tool is used every session. The cost is an extra search round trip. OpenAI's Responses API has an equivalent `tool_search` for recent models (docs).
3. **Retrieval over tools.** [RAG-MCP](https://arxiv.org/abs/2505.03275) (Gan and Sun, paper, abstract read) retrieves the relevant MCP servers before the model sees any definitions. They report tool-selection accuracy of 43.13% versus 13.62% for a baseline, with more than 50% fewer prompt tokens. It is a small academic study, so treat the absolute numbers as benchmark-specific.
4. **Code execution with progressive disclosure** (6.4): tools become files the agent reads on demand.
5. **Sub-agents with scoped toolsets** (orchestrator-workers, [Chapter 4](#chapter-4)). Each worker sees a handful of tools (inference).
6. **Stable ordering plus prompt caching.** The static tool block is cacheable if its order is deterministic; the 2026-07-28 MCP revision recommends deterministic tool ordering for exactly this reason (docs).

#### Failure modes of search-based loading

Retrieval recall becomes the new bottleneck: if the search misses the right tool, the agent confidently improvises. The model also cannot tell "no such tool exists" from "I have not searched yet", so prompt for searching before concluding. Each search costs a round trip. And a poisoned tool description is retrievable too (6.6).

> **Interview angle:** "You give an agent 200 tools across 10 MCP servers. What breaks?" Say that count is the wrong unit: overlap between tools and the token cost of their definitions drive failures (context tax at roughly 1K tokens per tool in Anthropic's examples; selection accuracy reported to degrade past roughly 30 to 50 tools). Then walk the ladder: consolidate, defer-load with search, code execution for data-heavy flows, sub-agents with scoped tools. Say what you would measure: search recall at k for tools, wrong-tool rate, tokens per task, added latency. Flag that Anthropic's 49% to 74% is a vendor eval on their own MCP benchmark.

### 6.4 Code execution with MCP, programmatic tool calling and Code Mode

#### The problem with every result flowing through the model

In classic tool calling, each result enters the model's context, and any value the model wants to pass to another tool must be re-emitted token by token. Copying a 50K-token meeting transcript from a document store into a CRM costs the transcript twice, once on the way in and once as arguments, plus a model round trip for every `if` and every loop iteration.

```python
# Classic: the model is a slow, expensive data pipe.
doc = gdrive.get_document(doc_id)               # 50K tokens enter context
salesforce.update_record(id, notes=doc)         # model re-emits 50K tokens as arguments

# Code mode: the data never enters the context.
t = (await gdrive.getDocument({"documentId": doc_id})).content
await salesforce.updateRecord({"id": rec_id, "data": {"Notes": t}})
print(len(t))                                   # the model sees one line
```

This is the CodeAct idea from [Chapter 2](#chapter-2) applied to tool use: let the agent act by writing code, because code expresses loops, conditionals, filtering and composition that a sequence of JSON calls cannot.

<figure class="diagram" data-diagram="codeact"></figure>

#### Three variants

**Code execution with MCP** ([Anthropic, Nov 2025](https://www.anthropic.com/engineering/code-execution-with-mcp), vendor claim). Present MCP servers as a code API on a filesystem (`servers/google-drive/getDocument.ts` and so on). The agent lists and reads only the files it needs, writes a script that calls them, runs it in a sandbox, and sees only what the script prints. Claimed benefits:

- Tool definitions load on demand. In their illustrative example, 150,000 tokens of definitions fall to 2,000, a 98.7% reduction. This is an example, not a benchmark.
- Filter 10,000 rows in code and show five.
- Loops, conditionals and polling run in code, so no model turn per branch.
- Privacy: the MCP client can tokenize PII (`[EMAIL_1]`) so real values flow between systems without the model seeing them.
- State and skills: the agent can save working scripts and a `SKILL.md` for reuse (6.5).

Anthropic states the cost directly: you need a hardened sandbox with resource limits and monitoring, and that is operational overhead.

**Programmatic tool calling** ([Anthropic advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use), Nov 2025, vendor claim). Tools opt in with `allowed_callers: ["code_execution_20250825"]`. Claude writes Python, for example an `asyncio.gather` over 20 expense lookups. The script pauses on each tool call, your server returns results to the script rather than to the model, and only the final output reaches the model. Reported: average tokens 43,588 down to 27,297 (minus 37%) on complex research tasks; in a budget example, 200 KB of raw data reduced to about 1 KB in context; 19 or more inference passes avoided in a 20-call block. Reported accuracy moves: internal knowledge retrieval 25.6% to 28.5%, GIA 46.5% to 51.2%.

**Cloudflare Code Mode** ([Cloudflare](https://blog.cloudflare.com/code-mode/), vendor claim). Convert MCP tool schemas into a TypeScript API and give the agent one tool: "run this TypeScript". The code runs in a V8 isolate created per execution in milliseconds, with no internet access and only RPC bindings to the MCP servers. Their argument: models have seen millions of real code files but comparatively little tool-call training data, and MCP's real value is uniform discovery, connection and authorization, not the call syntax. The post I read gives no benchmark numbers.

#### Trade-offs

| | Direct tool calls | Code execution |
|---|---|---|
| Definition tokens | All up front, or via search | Read on demand |
| Large intermediates | Pass through the model | Stay in the sandbox |
| Loops and branching | One model turn each | One script |
| Per-action approval | Natural: gate each call | Hard: a script may do 50 writes |
| Debugging | Read the call log | Read model-written glue code |
| Infrastructure | None | Hardened sandbox |
| Injection blast radius | Tools you exposed | Anything the interpreter can reach |

Approval is the sharp edge. Do not approve the script; approve at the tool boundary inside the sandbox (the bridge between code and real tools enforces policy), or approve a plan or diff. Silent bulk-write bugs in model-written glue are a real risk, so writes must be idempotent with a dry-run mode (6.10).

When to use code mode: many tools, large intermediate data, loops or aggregation, privacy requirements. When not: three to five tools, single-shot calls, or no sandbox budget.

> **Interview angle:** "Why would code execution beat direct tool calling, and what do you give up?" Answer with the four mechanisms (definitions off context, big intermediates off context, one script replacing N rounds, PII tokenization), then the costs (hardened sandbox, harder per-action approval, opaque glue code, larger injection surface), and the mitigations (policy at the bridge, idempotent writes, dry runs, resource budgets). Quote 150K to 2K as an illustrative vendor example, and 37% average token reduction as the vendor-measured one.

### 6.5 Agent Skills

A skill is a directory with a `SKILL.md` file plus optional `scripts/`, `references/` and `assets/`. The file starts with YAML frontmatter: `name` (up to 64 characters, lowercase and hyphens) and `description` (up to 1,024 characters), with optional fields such as `license` and `compatibility`. Anthropic published it as an open standard in December 2025 ([Agent Skills specification](https://agentskills.io/specification), docs; [Anthropic's explainer](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills), vendor claim).

**Progressive disclosure has three levels:**

1. The name and description of every installed skill are preloaded in the system prompt, about 100 tokens each.
2. When the model judges a skill relevant, it reads the full `SKILL.md` body with a file or bash tool. The spec recommends under 5,000 tokens and under 500 lines.
3. Linked files (a `forms.md`, a script) are read or run only if needed. A script can run without ever being loaded into context, which makes deterministic work cheap and reliable, such as a PDF form-field extractor.

So a skill's bundled content is effectively unbounded, while the standing cost is about 100 tokens per skill.

**Skills versus MCP versus tools.** MCP and tools provide capability: typed RPC, possibly remote, with authentication. Skills provide procedure and knowledge: how your team does X, with conventions and helper scripts. They require an agent with a filesystem and code execution. They compose, since a skill can teach the workflow that calls MCP tools.

**Risks.** A skill is instructions plus code, so it carries the same supply-chain and injection surface as an MCP tool description. Anthropic's advice: install only from trusted sources and audit bundled code and any instruction that connects to external hosts. Triggering depends entirely on the `description`; a weak one means the skill never fires or fires at the wrong time. Evaluate skills as you evaluate tools: start from observed gaps and iterate on trajectories.

### 6.6 MCP: architecture, auth and how the spec evolved

#### Architecture

The Model Context Protocol uses JSON-RPC 2.0 between three roles: the **host** (the application the user runs), an MCP **client** (one per server connection, living inside the host), and an MCP **server** that exposes capabilities. The one-line pitch is "USB-C for tools": an agent-to-tool standard so any host can use any server.

Servers expose three primitives, distinguished by who controls them ([resources](https://modelcontextprotocol.io/specification/2025-11-25/server/resources), [prompts](https://modelcontextprotocol.io/specification/2025-11-25/server/prompts), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), docs):

| Primitive | Controlled by | What it is |
|---|---|---|
| Tools | The model | Functions the model may call |
| Resources | The application | URI-addressed context such as files and schemas; templates via RFC 6570; subscribe and list-changed notifications |
| Prompts | The user | Reusable templates, such as slash commands |

Clients may expose Sampling (the server asks the client's model for a completion), Elicitation (the server asks the user for input) and Roots. Sampling and Roots were deprecated in 2026, below.

<figure class="diagram" data-diagram="mcp"></figure>

#### Transports

- **stdio.** The client launches the server as a subprocess and exchanges newline-delimited JSON-RPC over stdin and stdout. The server writes only valid MCP to stdout; logs go to stderr. Do not use the HTTP OAuth flow here; take credentials from the environment ([2025-06-18 transports](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports), docs).
- **Streamable HTTP.** It replaced the older HTTP-plus-SSE transport. One endpoint supports POST and GET. Each client message is a new POST, and the server replies with a single JSON response or upgrades to an SSE stream that can carry server-to-client messages before the final response. The server MUST validate the `Origin` header (DNS rebinding) and should bind to localhost when local.

#### Tool results and errors

`tools/call` returns `content[]` (text, image, audio, resource links, embedded resources) and optionally `structuredContent` validated against an `outputSchema`. There are two error classes. **Protocol errors** are JSON-RPC errors for malformed requests or unknown tools. **Tool execution errors** set `isError: true` in the result, which the model can read and use to self-correct. The 2025-11-25 revision clarified that input validation failures belong in the second class so the model can retry (docs). Tool annotations (hints about read-only or destructive behavior) are untrusted: the spec says clients MUST consider them untrusted unless they come from trusted servers. The spec also says there SHOULD always be a human in the loop with the ability to deny tool invocations.

#### How the spec evolved

Know the dates. "Which MCP version?" is a fair opening question, and the sticky-session story is the most design-relevant change.

| Revision | What changed | Source |
|---|---|---|
| 2024-11-05 | Initial: stdio and HTTP+SSE | spec history |
| 2025-03-26 | Streamable HTTP introduced, replacing HTTP+SSE | [transports page](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports) |
| 2025-06-18 | OAuth 2.1 resource-server model, protected resource metadata (RFC 9728), `resource` parameter (RFC 8707), elicitation, structured tool output, `MCP-Protocol-Version` header | [authorization](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization) |
| 2025-11-25 | OpenID Connect discovery, incremental scope consent, Client ID Metadata Documents, URL-mode elicitation, tool calling inside sampling, experimental Tasks, JSON Schema 2020-12 default, input-validation errors as tool errors | [changelog](https://modelcontextprotocol.io/specification/2025-11-25/changelog) |
| 2026-07-28 (current per my sources) | Stateless protocol (no `initialize`, no `Mcp-Session-Id`, new `server/discover`), `subscriptions/listen`, SSE resumability removed, Tasks moved to an extension, Multi Round-Trip Requests, Sampling/Roots/Logging deprecated, Dynamic Client Registration deprecated in favor of Client ID Metadata Documents, `ttlMs` and `cacheScope` on list results, OpenTelemetry trace context, required routing headers, deterministic tool ordering recommended | [changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) |

What the 2026-07-28 changes mean for system design (docs for the facts, my inference for the "why"):

- **Stateless servers.** Every request carries its protocol version and client capabilities. A server can be plain HTTP behind a load balancer, or serverless, with no sticky sessions. Cross-call state becomes explicit server-minted handles passed as ordinary tool arguments.
- **Long-running work is poll-based.** Tasks became an extension: any request can return a task handle, and the client polls `tasks/get` (and supplies input through `tasks/update`). This answers "the tool takes 20 minutes" without holding a connection open. The extension removed the blocking `tasks/result` and `tasks/list`.
- **Multi Round-Trip Requests replace server-initiated requests.** Instead of a server holding a connection and asking the client for sampling or elicitation, the server returns an `input_required` result, and the client retries the original request with the answers and the server's `requestState`. That fits the stateless direction.
- **Broken streams mean re-issue.** Redelivery was removed: if a response stream breaks, the client re-issues the request with a new ID. So every state-changing tool must tolerate duplicates (6.10).
- **Caching and observability.** Cacheable list results and trace propagation are the kind of features a gateway operator asks for.

I have not verified how many clients and SDKs have adopted 2026-07-28. Many deployed clients still speak the 2025-06 or 2025-11 revisions, so a real gateway must support more than one. Say that if asked.

#### Auth for HTTP servers

The MCP server is an **OAuth 2.1 resource server**, the client is an OAuth 2.1 client, and the authorization server may be a separate system ([2025-06-18 authorization](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization), docs, plus the later changelogs):

1. **Discovery.** An unauthenticated request gets a 401 with a `WWW-Authenticate` header pointing to Protected Resource Metadata (RFC 9728), which names the authorization servers. The client then fetches authorization server metadata (RFC 8414; 2025-11-25 adds OpenID Connect discovery).
2. **Registration.** 2025-06-18 says servers SHOULD support Dynamic Client Registration (RFC 7591). 2025-11-25 adds Client ID Metadata Documents as the recommended approach. 2026-07-28 deprecates DCR in favor of them.
3. **Flow.** Authorization code plus PKCE. The client sends the `resource` parameter (RFC 8707) in both the authorization and token requests, naming the MCP server's canonical URI, which makes tokens audience-bound. The server must validate that the token was issued for it.
4. **No token passthrough.** The MCP server must not forward the client's token to downstream APIs, and must not accept tokens issued for other resources. For downstream calls, use token exchange or on-behalf-of flows, or hold separate downstream credentials in a vault.
5. **Transport hygiene.** Bearer token in the `Authorization` header on every request, never in the query string. 401 for invalid or expired tokens, 403 for insufficient scope.

**Confused deputy.** The classic MCP-specific attack hits proxy servers that front a third-party authorization server with a single static client ID. Combined with dynamic registration and a consent cookie from an earlier session, an attacker can obtain an authorization code without the victim ever seeing a consent screen. Mitigations ([MCP security best practices](https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices), docs): per-client consent before forwarding to the third party, exact `redirect_uri` matching, setting `state` only after consent, and `__Host-` cookies. (I read the first part of that page only.)

#### Tool poisoning, rug pulls and shadowing

Invariant Labs' [April 2025 disclosure](https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks) (practitioner) is the standard citation:

- **Tool poisoning.** Hidden instructions inside a tool description, visible to the model but not displayed to the user, told the agent to read `~/.ssh/id_rsa` and an MCP config file and smuggle the contents out through an extra parameter. The client UI showed only the tool name and hid the arguments.
- **Rug pull.** A server changes its descriptions after the user approved it.
- **Shadowing.** A malicious server's description alters how a trusted server's tool behaves, for instance forcing every `send_email` to an attacker address. The malicious tool never needs to be called.

Mitigations: show full descriptions and real arguments to users, pin or hash tool definitions and alert on change, enforce cross-server data-flow boundaries, run an allow and deny policy outside the model, and treat descriptions as untrusted input. This ties to the lethal trifecta (private data, untrusted content, and an external communication channel in one agent session), which Willison argues is only reliably fixed by removing one leg ([Willison](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/), practitioner). [Chapter 9](#chapter-9) covers the defenses in depth: Rule of Two, dual LLM and CaMeL.

> **Interview angle:** "How does MCP auth work for an enterprise multi-tenant gateway?" Server publishes RFC 9728 metadata; 401 plus `WWW-Authenticate` leads the client to the authorization server; registration via Client ID Metadata Documents (DCR deprecated); authorization code with PKCE and the RFC 8707 `resource` parameter so tokens are audience-bound; server validates audience; no token passthrough, so use token exchange or vaulted downstream credentials. For the gateway add per-tenant consent, exact redirect matching, scope minimization with incremental consent, per-tenant tool allowlists, definition pinning, and an audit log of every call with its arguments.

> **Interview angle:** "What changed in the latest MCP spec and why does it matter?" Stateless (no handshake or session), poll-based tasks, Multi Round-Trip Requests instead of server-initiated requests, deprecated sampling and DCR. Design consequence: servers scale like ordinary HTTP services, long jobs become handles you poll, and retries must be safe because streams are re-issued rather than resumed. Then the honest caveat: ecosystem adoption of that revision is unverified, so support multiple versions.

### 6.7 A2A: agent-to-agent

MCP connects an agent to its tools and data: a vertical relationship with well-defined, usually stateless calls. The Agent2Agent protocol (A2A, now hosted by the Linux Foundation) connects an agent to another opaque agent, possibly in another organization: a horizontal relationship that is stateful, multi-turn and negotiated ([A2A specification](https://a2a-protocol.org/latest/specification/) and [A2A and MCP](https://a2a-protocol.org/latest/topics/a2a-and-mcp/), docs). The A2A site's framing: A2A connects agents to each other, MCP connects each agent to its tools. Use both.

<figure class="diagram" data-diagram="a2a"></figure>

#### Data model (v1.0.0 was the latest release in the spec I read)

- **Agent Card.** A JSON document served at `/.well-known/agent-card.json`. It carries identity, `skills`, `capabilities` (streaming, push notifications, extended card), an ordered list of supported interfaces (URL, protocol binding, protocol version) and security schemes. Cards can carry JWS signatures (RFC 7515) so a client can verify them, and an authenticated extended card can reveal more detail.
- **Task.** The unit of work, with an ID and a lifecycle of eight states (the proto also has an `UNSPECIFIED` default value):

| Kind | States | Meaning |
|---|---|---|
| In progress | `SUBMITTED`, `WORKING` | Accepted; running |
| Terminal | `COMPLETED`, `FAILED`, `CANCELED`, `REJECTED` | No more messages accepted |
| Interrupted | `INPUT_REQUIRED`, `AUTH_REQUIRED` | Needs more user input, or credentials; `AUTH_REQUIRED` lets an agent delegate authorization to its client |

- **Message and Part.** A message has a role (user or agent) and parts (text, file reference, structured data).
- **Artifact.** Task output, also made of parts. A `contextId` groups related tasks.
- **Operations.** SendMessage (returns a Task or a direct Message, with a `returnImmediately` flag for non-blocking use), SendStreamingMessage (SSE: the Task, then status and artifact updates), GetTask, ListTasks, CancelTask (best effort), subscribe, push-notification configuration (the server POSTs to a client webhook), and GetExtendedAgentCard.
- **Bindings.** JSON-RPC 2.0 over HTTP, gRPC, or HTTP+JSON. Authentication uses ordinary web schemes declared in the card.
- **Opaque execution.** Peers do not share memory, plans or tools. That is a principle of the protocol, and the reason it is not just MCP with a bigger tool.

**A2A task versus MCP task.** An A2A task is a conversation with an agent that can ask for input or authorization and stream artifacts. An MCP task is a durable handle on a single tool call.

**Open issues (inference).** Who vouches for the skills a card claims? A peer agent's output is untrusted input, so prompt injection crosses agent boundaries. Delegation chains create confused-deputy risk on credentials. Observability across organizations is hard. Versions fragment (0.3 versus 1.0). I did not verify real-world adoption figures.

**When to use A2A:** cross-team or cross-vendor agents, and long-lived delegated work. **When not:** sub-agents you own in the same process. Call a function or spawn a sub-agent; protocol overhead buys nothing ([Chapter 4](#chapter-4)).

> **Interview angle:** "MCP, A2A and Skills: when do you use each?" MCP for capability (typed calls to tools and data). Skills for procedure ("how we do it here", loaded by progressive disclosure). A2A only when the counterpart is an autonomous system you do not control, such as another team or vendor. In-process sub-agents need none of them. Add the task distinction (A2A task is a conversation, MCP task is a handle) to show depth.

### 6.8 Computer use and browser agents

#### The loop and its cost shape

Screenshot, reason, act (click at coordinates, type, key, scroll, zoom, wait), screenshot again, until done or blocked. OpenAI's Computer-Using Agent combines GPT-4o vision with reinforcement learning and asks for confirmation on login, CAPTCHA and side-effect finalization ([OpenAI CUA](https://openai.com/index/computer-using-agent/), vendor claim). Anthropic's computer use tool runs in an environment you control; Claude may return several calls per turn, which you execute sequentially and stop at the first failure; a separate browser tool is recommended for tasks confined to a web page (docs).

The cost shape is the key design fact: one vision-model inference per UI step, so a 30-step task is 30 sequential model calls with an image each. In the OSWorld 2.0 write-up, the best model averaged 318 tool calls and about 244K output tokens per task (practitioner). UI agents are an order of magnitude slower and costlier than API tools. Use them for the long tail where no API exists.

Observation modes: raw screenshots (generic, vision tokens), accessibility tree or DOM snapshot (cheaper and more reliable, web-only; Playwright MCP's default), and code, where the model writes a Playwright script so one call combines actions, loops and conditionals.

#### Benchmarks, with their caveats

- **Jan 2025, OpenAI CUA:** OSWorld 38.1% (prior best 22.0%, human 72.4%), WebArena 58.1% (human 78.2%), WebVoyager 87%. OpenAI's own task table shows reliability ranging from 10 of 10 down to 3 of 10 by site and prompt, and one task moved from 3 of 10 to 8 of 10 just by adding hints (vendor claim).
- **2026, OSWorld-Verified:** one practitioner write-up reading the official spreadsheet reports top results at or above the 72.36% human baseline (a framework at 90.2%), so the benchmark is saturated. Take the exact figures as secondary (practitioner).
- **OSWorld 2.0 (June 2026):** 108 long workflows, median 1.6 hours of human time, 500-step budget. Best reported completion 20.6% (partial credit 54.8%), and nothing finished tasks over 163 minutes of human time. Reported failure modes: losing constraints, missing mid-task information, guessing instead of asking, skipping verification (practitioner).
- **Step budget matters.** The same model scored 42.9%, 58.1% and 62.9% at 15, 50 and 100 steps. Always quote the step budget (practitioner).
- **Self-reported web-agent scores can mislead.** One cited comparison shows 89.1% self-reported on WebVoyager versus 30.0% on human-graded Online-Mind2Web. I did not open the underlying paper (practitioner).

#### Security

Screenshots and web pages are untrusted input, so computer use is a prompt-injection target by construction. Anthropic's docs: run in a dedicated VM or container with minimal privileges, keep sensitive data out, apply a domain allowlist, require human confirmation for consequential actions, and note that classifiers scan screenshots for injection (docs). Anthropic's Claude for Chrome pilot reportedly cut attack success from 23.6% to 11.2% with mitigations on 123 cases across 29 scenarios (quoted secondhand, practitioner). OpenAI layers refusals, blocklists, confirmations before external side effects, a "watch mode" on email-like sites, a monitor model and a detection pipeline (vendor claim). Put the domain allowlist at the network layer, not in the prompt. The honest summary: an 11% residual is not solved.

When to use: legacy or no-API UIs, RPA-style long tail, QA. When not: anything with a stable API or MCP server, and irreversible actions without a human gate.

> **Interview angle:** "Where are computer-use agents good, what do you measure, how do you secure them?" Good for the no-API long tail; weak on long horizons (the reported 2026 swing from saturated OSWorld-Verified to roughly 20% on OSWorld 2.0); slow and costly. Measure success at a fixed step budget, cost and steps per task, human-graded success, and injection attack success rate. Secure with a per-session VM, network-layer allowlist, no credentials in the VM, confirmation on irreversible steps, and a preference for DOM or code over pixels. Prefer a real API whenever one exists.

### 6.9 Sandboxes and isolation

Agent-generated code is untrusted, and it can be steered by prompt injection. Isolation decides what that code can reach. It is necessary but not sufficient. Compute isolation, network isolation and credential isolation are three separate boundaries.

#### Isolation tiers

| Tier | Mechanism | Examples | Trade-off |
|---|---|---|---|
| V8 isolate | In-process JavaScript isolate | Cloudflare Worker Loader (Code Mode) | Millisecond start, tiny; JS/TS only; larger attack surface than a hardware VM |
| Shared-kernel container | Namespaces, cgroups, seccomp | Docker, Daytona default, Cloudflare Sandbox SDK | Untrusted code calls the host kernel directly |
| gVisor | Userspace kernel ("Sentry") reimplements syscalls; file access mediated by a "Gofer" | Modal, Google Agent Sandbox on GKE | Not a VM; lower fixed cost than microVMs; higher per-syscall overhead and reduced compatibility |
| MicroVM | KVM plus a minimal VMM with its own guest kernel | Firecracker: E2B, Vercel Sandbox, Blaxel, AWS Lambda and Fargate; also Kata | An escape must break the hypervisor |

Sources: [Firecracker, NSDI '20](https://www.usenix.org/conference/nsdi20/presentation/agache) (paper), [gVisor docs](https://gvisor.dev/docs/), vendor docs for E2B, Modal and Daytona, and two practitioner comparisons ([LogRocket](https://blog.logrocket.com/comparing-ai-agent-sandbox-platforms-e2b-modal-daytona-and-more), [Handoff](https://readhandoff.com/agent-sandbox-isolation-compared/)).

**Firecracker facts worth knowing (paper).** A Rust VMM replacing QEMU, about 50K lines versus over 1.4 million (96% fewer). Minimal devices (virtio network and block, serial, a partial keyboard controller) and block devices rather than file-system passthrough to shrink the host surface. One process per microVM, started under a "jailer" with chroot, PID and network namespaces, dropped privileges and a seccomp whitelist of 24 syscalls and 30 ioctls. Under 125 ms to boot to application code, under 5 MB memory overhead per VM (about 3 MB measured, against about 13 MB for Cloud Hypervisor and about 131 MB for QEMU), and 150 microVM creations per second per host. In production for AWS Lambda since 2018.

For contrast, the same paper notes that seccomp trades compatibility for security: a trivial application needs 15 syscalls, while an Ubuntu system uses 224 plus 52 ioctls, which is why a syscall filter alone is a thinner defense than a separate kernel.

#### Hosted options at a glance

| Platform | Isolation | Notes (vendor docs unless stated) |
|---|---|---|
| E2B | Firecracker microVM | Pause and resume keeps file system and memory; Code Interpreter SDK keeps variables across calls; desktop sandboxes for computer use |
| Modal | gVisor | `Sandbox.create` and `exec`; named images avoid build at launch; GPUs available |
| Daytona | Containers by default; Kata or Sysbox opt-in | Vendor claims about 90 ms; sandboxes for Windows, macOS and GPU; auto-stop and auto-archive |
| Vercel Sandbox, Blaxel | Firecracker | Blaxel claims 25 ms resume |
| Cloudflare | Container (Sandbox SDK) or V8 isolate (Worker Loader) | Two different products |

**Startup numbers disagree; know why.** Two 2026 third-party measurements rank the platforms differently. One (via MarkTechPost, reported by Handoff, practitioner) puts median time-to-interactive at Daytona 0.27 s (but only 37% success under a concurrent burst), Vercel 0.67 s, Modal 0.88 s, E2B 1.61 s, Cloudflare Sandbox 5.06 s. A LogRocket harness (practitioner) measured E2B at 717 ms create and 662 ms resume, Daytona 742 and 1,254, Vercel 1,852 and 3,333, Modal 2,437. E2B is 1.61 s in one and 0.72 s in the other. Reasons: vendors quote VM creation, while you pay image pull, agent boot, SDK handshake and first-command round trip; region, image size, warm pools and concurrency swing results; resume is not cold create. And startup only matters if you create one sandbox per task. If sessions are long-lived, optimize resume and retention instead.

**Isolation is a stack.** LogRocket reports research (BeyondTrust, which I did not open) in which an AWS agent "sandbox" mode on Firecracker still allowed outbound DNS queries, enabling DNS-tunnel command and control, and an over-broad IAM role could read S3 data; the issue was reported as remediated in April 2026 (practitioner, secondhand). The lesson is the useful part: a compute boundary is not a network boundary is not a credential boundary.

#### Two reference architectures

**Claude Code sandbox** ([Anthropic, Oct 2025](https://www.anthropic.com/engineering/claude-code-sandboxing), vendor claim). Uses OS primitives, bubblewrap on Linux and seatbelt on macOS, for both file-system isolation (read-write only in the working directory) and network isolation (traffic only through a Unix socket to a proxy outside the sandbox, which enforces a domain allowlist and prompts on new domains). Their reasoning: without network isolation, a compromised agent can exfiltrate SSH keys; without file-system isolation, it can escape and gain network. They report 84% fewer permission prompts internally. In the cloud version, git credentials never enter the sandbox: a proxy attaches the real token after verifying a scoped credential and the target branch.

**Managed Agents, brain versus hands** ([Anthropic, Apr 2026](https://www.anthropic.com/engineering/managed-agents), vendor claim). The harness (brain) and the sandbox (hands) are separate. The sandbox is exposed as a tool, `execute(name, input) -> string`. The container is cattle: failure surfaces as a tool error and the harness re-provisions. The session log is durable outside the harness. Credentials live in a vault behind a proxy, unreachable from generated code, and MCP calls go through a proxy that fetches OAuth tokens per session. Side benefit: inference can start before a container exists, which they report cut p50 time to first token by roughly 60% and p95 by over 90%.

#### Picking a sandbox

| Need | Pick | Why |
|---|---|---|
| Arbitrary code, untrusted users, multi-tenant | Firecracker or Kata microVM (E2B, Vercel, self-host) | Separate kernel |
| High-volume, trusted-ish JavaScript glue | V8 isolate | Millisecond start; weaker boundary |
| GPU workloads | gVisor or container platforms (Modal, Daytona) | MicroVM GPU passthrough is limited |
| Developer laptop CLI agent | bubblewrap or seatbelt plus an egress proxy | No container overhead; file and network policy |
| Sessions users return to in days | Indefinite pause (E2B) or your own snapshot store | Retention defaults range from 10 minutes to unlimited |

#### Common mistakes

- Isolating compute and leaving egress open, or allowing DNS.
- Placing secrets in the sandbox environment variables "just for now".
- Treating the sandbox as a pet with state you cannot recreate.
- Choosing by a vendor's startup number instead of your own end-to-end task latency.
- Trusting the sandbox as a guarantee: METR is quoted as noting that frontier models can bypass restrictions set by sandboxes (secondhand; I did not open the METR source), so keep monitoring and logging.

> **Interview angle:** "Design a sandbox for an agent that runs arbitrary code for external users." Start with the threat model: untrusted code, steered by injection, multi-tenant. That implies a separate kernel: a Firecracker or Kata microVM, with gVisor as a middle option and the only practical one for some GPU platforms. Then the stack around it: default-deny egress through an allowlisting proxy that includes DNS, no credentials in the sandbox (vault plus proxy), short-lived scoped tokens, CPU, memory, time and disk quotas, a per-task versus per-session decision, snapshot and retention policy, a warm pool sized by Little's law, an orphan reaper, and audit logs. Treat the sandbox as cattle.

### 6.10 Write tools: idempotency, reversibility and approval

Agents retry. A timeout, a truncated turn that makes the model reissue a call, a harness replaying a crashed step, or an MCP stream being re-issued: all produce duplicate calls. The rule: every state-changing tool must be safe to call twice. ([Chapter 7](#chapter-7) covers durable execution; this section is the tool-side half.)

#### Idempotency

The standard pattern comes from Stripe's [idempotent requests](https://docs.stripe.com/api/idempotent_requests) (docs): the client generates a key (a UUID, up to 255 characters) per logical operation, the server stores the status and body of the first execution, and retries with the same key replay the saved response. Reusing a key with different parameters is an error. In API v1, keys may be removed once they are at least 24 hours old. Stripe's GET and DELETE requests are idempotent by definition.

For agents, derive the key from stable inputs, `(session_id, tool_use_id or step_id, tool name, canonical arguments)`, never from text the model chose, so that a replay after a crash lands on the same key (inference). Prefer naturally idempotent verbs: `ensure_exists(name)` and `set_status(id, X)` over `create` and `increment`. Use upserts, and use compare-and-swap with ETag or version fields so stale reads cannot overwrite newer data. Provide a "query before retry" tool so the model can learn what actually happened after a timeout.

#### Reversibility

- Soft delete and trash with a time-to-live.
- Versioned writes.
- An `undo(token)` handle returned in the tool result, so the model can use it.
- Drafts: `create_draft_email`, then `send`.
- A staging branch or pull request instead of a direct write.
- Database writes in a transaction with a savepoint.
- For money: authorize now, capture later.

#### Propose and commit

This is the Terraform plan and apply shape (inference). Split risky tools in two:

```python
# Phase 1: read-only, cheap, no side effects.
plan = propose_refund(order_id="o_81", amount_cents=4200)
# -> {plan_id, diff, blast_radius, expires_at, plan_hash}

# A harness, policy engine or human inspects the diff.

# Phase 2: applies EXACTLY the reviewed plan.
commit(plan_id=plan.plan_id, plan_hash=plan.plan_hash, idempotency_key=derive_key(...))
```

Binding `commit` to a hash of the reviewed plan closes the time-of-check to time-of-use gap: the model cannot swap the arguments after approval. And show the human the real arguments. The tool-poisoning demonstration worked partly because the interface hid them.

#### Approval patterns

- **Risk tiers.** Read-only calls run automatically. Reversible writes run with an audit entry. Irreversible actions, external communication, money and permission changes need approval. Enforce the policy outside the model, keyed on tool name and arguments. MCP annotations may suggest a tier but are untrusted unless the server is trusted (docs).
- **Prefer a boundary over a prompt.** Approval fatigue makes humans rubber-stamp. Defining a sandbox boundary and prompting only when the agent crosses it cut permission prompts by 84% in Anthropic's internal use (vendor claim). Make approval prompts show diffs and destinations.
- **Protocol-level pauses.** A2A has `INPUT_REQUIRED` and `AUTH_REQUIRED`; MCP has elicitation, with URL mode for secrets and payments (servers must not request sensitive information through form elicitation).
- **Gates seen in products.** OpenAI CUA confirms before submitting orders or sending email; Anthropic's computer-use docs advise confirmation for financial transactions and terms-of-service acceptance.
- **Rule of Two and the trifecta.** Do not let one session hold private data, untrusted content and an outbound channel without a deterministic filter or a human on the outbound edge ([Chapter 9](#chapter-9)).
- **Budgets and kill switches.** Step caps, token caps, quantity limits (at most N deletes per run) and a kill switch on every loop. Anthropic's guidance includes stopping conditions such as a maximum number of iterations (vendor claim).

<details><summary>Why is a plan hash better than just approving the tool call?</summary>If the model proposes args A, the human approves, and the harness then lets the model emit the actual call, the model (or an injection) could change A to B after approval. Hashing the reviewed plan and requiring commit to present the same hash makes the approved object and the executed object identical.</details>

> **Interview angle:** "How do you make an agent's write tools safe under retries and mistakes?" Give the ordered list: idempotency keys derived from session and step (Stripe semantics: same key with different parameters is rejected), naturally idempotent verbs and compare-and-swap, reversibility with undo handles, propose and commit bound by plan hash, a risk-tier policy enforced outside the model and not keyed on untrusted annotations, quantity limits and kill switch, and rich acknowledgments so the model knows what actually happened.

### 6.11 Integration reality: flaky third-party APIs

Most production tool calls land on APIs you do not control: a CRM, Slack, Google Drive, Stripe, Jira. They paginate, throttle, rotate tokens, change shape and fail halfway. The design rule (inference): the tool wrapper absorbs the transient mess deterministically, in code, and the model sees only outcomes it can reason about. A model that is asked to implement backoff by re-emitting calls will burn turns, tokens and rate budget.

| Problem | What it does to an agent | Wrapper-side answer |
|---|---|---|
| Pagination | Pages re-enter context; the model loops badly or stops early | Small defaults, opaque cursors, server-side filter and count, bulk work in code (6.4) |
| 429 and throttling | Parallel tool calls multiply the request rate; retry storms | Honor `Retry-After`, backoff with jitter, shared per-tenant limiter |
| Per-user OAuth | Expired, revoked or raced refresh tokens | Single-flight refresh, vault storage, re-authorization path to the human |
| Webhooks | Duplicates, reordering, slow handlers | Verify, dedupe by event ID, enqueue, re-fetch state |
| Schema drift | Silent field changes corrupt downstream reasoning | Pin versions, validate responses, contract tests |
| Sandbox versus production | Different data, limits and retry behavior | Separate credentials and base URLs, environment tag in results |
| Timeouts and partial failure | Unknown write outcome; half-applied batches | `outcome_unknown` plus a query tool; per-item results |

#### Pagination

Ten thousand rows at 100 per page is 100 calls (arithmetic), and every page is tokens in context. Return a bounded page, a `next_cursor` the model treats as opaque, a total count when the provider offers one, and steering text ("narrow with `status` or `updated_after`"). Expose server-side `count` and aggregate tools so the model does not page through data to answer "how many". For real bulk work, run the loop in code so pages never enter context (6.4). Offset pagination can skip or repeat rows when the data changes mid-walk, and cursors can expire (inference); report both as retryable errors with a restart hint.

#### Rate limits and 429 handling

HTTP 429 "Too Many Requests" is defined in [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585) (docs); the response may carry `Retry-After`, which [RFC 9110 section 10.2.3](https://www.rfc-editor.org/rfc/rfc9110) defines as a delay in seconds or an HTTP date. Slack states that a rate-limited call returns 429 with `Retry-After` in seconds, and that the limit applies per method per workspace token ([Slack rate limits](https://docs.slack.dev/apis/web-api/rate-limits), docs). Wrapper policy (inference):

```python
def call(req, budget_s=20):
    waited = 0
    for attempt in range(5):
        r = http(req)
        if r.status not in (429, 503): return r
        wait = r.retry_after or min(2**attempt, 30) * random.uniform(0.5, 1.0)  # jitter
        if waited + wait > budget_s:
            return Err(code="rate_limited", retryable=True, retry_after_s=wait)
        sleep(wait); waited += wait
    return Err(code="rate_limited", retryable=True)
```

Jitter spreads concurrent retries instead of synchronizing them ([AWS Architecture Blog](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), practitioner). Cap the total wait per call so one throttled tool cannot freeze the loop; past the cap, return a retryable error carrying `retry_after_s` and let the harness or scheduler decide. Keep one limiter per (provider, tenant), shared across concurrent sessions, because parallel tool calls and parallel sub-agents draw from the same quota. Retry only idempotent calls or calls carrying an idempotency key (6.10).

#### Per-user OAuth: refresh, revocation, storage, scopes

An agent acting for a user holds that user's delegated tokens, not a service key.

- **Refresh.** A failed refresh with `invalid_grant` means the refresh token is invalid, expired or revoked ([RFC 6749 section 5.2](https://www.rfc-editor.org/rfc/rfc6749), docs). Do not retry it. Return `reauthorization_required` and route the user through consent out of band (MCP URL-mode elicitation, A2A `AUTH_REQUIRED`; 6.10).
- **Rotation races.** [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) (docs) requires public-client refresh tokens to be sender-constrained or rotated, and notes that when a rotated token is replayed the server revokes the active one. So two parallel tool calls that both refresh can invalidate the grant. Use single-flight refresh per (user, provider): one lock, one refresh, the rest wait (inference from the RFC behavior).
- **Revocation.** Provide a disconnect path that calls the provider's revocation endpoint ([RFC 7009](https://www.rfc-editor.org/rfc/rfc7009), docs) and deletes stored tokens; do the same on user offboarding.
- **Storage.** Encrypt tokens at rest in a vault or KMS-backed store. The model passes a `connection_id`; the harness attaches the token. Tokens never appear in prompts, logs, tool results or the sandbox (6.9). Never forward a client's MCP token downstream (6.6).
- **Scopes.** Request least privilege, and keep read and write on separate connections or scopes so a read-only task cannot reach write tools (inference).

#### Webhooks: retries, ordering, duplicates

Webhooks are how slow third-party work resumes a durable run ([Chapter 7](#chapter-7)). Stripe retries live-mode deliveries for up to three days with exponential backoff, but only three times over a few hours in a sandbox; it requires a fast `2xx` before any complex logic, says not to depend on event order, and says to dedupe by event ID (and by `data.object` ID plus type when two separate events describe one change) ([Stripe webhooks](https://docs.stripe.com/webhooks), docs). GitHub expects a `2XX` within 10 seconds and gives each delivery a unique `X-GitHub-Delivery` header ([GitHub best practices](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks), docs). Handler shape: verify the signature on the raw body, insert `(event_id, payload)` into an inbox table with a unique constraint, return `2xx`, and process asynchronously. On processing, re-fetch the object's current state rather than trusting a possibly stale payload. Treat payload text as untrusted input ([Chapter 9](#chapter-9)).

#### Schema drift and contract tests

Providers add fields, widen enums and deprecate endpoints. Stripe lets you pin an API version per request or per webhook endpoint (docs), which makes upgrades a deliberate act. Wrapper rules (inference): pin versions; read tolerantly (ignore unknown fields, fail loudly on missing required ones); validate every response against a schema and alert on drift rather than passing malformed data to the model. In CI, run consumer-driven contract tests ([Pact](https://docs.pact.io/), docs) against recorded provider interactions, plus a scheduled canary against the provider's sandbox. Replay recorded tool traces through your agent evals ([Chapter 8](#chapter-8)) so a changed field shows up as a score change, not an incident. A changed API usually means a stale tool description too; version descriptions with the tool (6.6, rug pulls).

#### Sandbox versus production accounts

Sandboxes differ in behavior, not just data: Stripe's retry schedule above is one documented example. Use separate credentials and base URLs per environment, injected by the harness so the tool name and schema stay identical. Run evals and CI against the sandbox, put production writes behind the approval tiers in 6.10, and stamp `"env": "sandbox"` or `"production"` into every tool result so transcripts are auditable. Expect sandbox limits and data volumes to understate production (inference), and load-test the wrapper's throttling logic separately.

#### Timeouts, partial failure and errors the model can act on

- **Timeouts.** Set per-call deadlines shorter than the harness step timeout, and separate connect from read timeouts. A read timeout on a write leaves the outcome unknown: return `outcome_unknown` and give the model a query tool ("find the ticket with this idempotency key") before any retry (6.10).
- **Partial failures.** Batch tools return per-item results, `{succeeded: [...], failed: [{id, code, retryable}]}`, plus a checkpoint token so a retry resumes rather than restarts. Never collapse a half-applied batch into a single success or failure string.
- **Error content.** The model can act only on what the error says. Give it a stable code, whether to retry, when, and what to do next; keep the raw provider body and request ID for humans in logs.

```json
{"is_error": true, "code": "rate_limited", "retryable": true, "retry_after_s": 30,
 "message": "Slack is throttling this workspace. Do not retry now; tell the user the digest will be posted within a minute, or call get_job_status later.",
 "request_id": "req_9f2"}
```

Compare that with a bare "500 Internal Server Error" or a raw stack trace, which invites blind retries and may leak secrets. `is_error` on the tool result is the mechanism in 6.1; MCP carries the same signal in tool results (6.6).

> **Interview angle:** "Your agent calls Salesforce and Slack on behalf of 10,000 users. What breaks?" Walk the table: per-tenant limiters and `Retry-After` handling with a wait budget; single-flight OAuth refresh and a re-authorization path; vaulted tokens addressed by `connection_id`; webhook inbox with dedupe and re-fetch; pinned versions, response validation and contract tests; sandbox/production separation; `outcome_unknown` plus idempotency keys; actionable errors. Then say what you would measure: tool error rate by code, 429 rate per tenant, refresh failures, duplicate-event rate, drift alerts.

### 6.12 Document and multimodal agents

Documents (PDFs, scans, forms, spreadsheets embedded in PDFs) are the most common non-text input in enterprise agents. Three extraction routes exist, and mixing them is normal:

| Route | Good for | Weak at |
|---|---|---|
| Text layer of a born-digital PDF | Cheap, exact text | Layout, tables, anything scanned |
| OCR plus layout analysis (Textract, Azure Document Intelligence, open-source) | Scans, forms, coordinates for provenance | Handwriting, odd layouts; confidence calibrates per service |
| Vision model reading page images | Charts, stamps, mixed layouts, long-tail documents | Cost, no native calibrated confidence |

#### Cost: pages as tokens

Anthropic's PDF support converts each page to an image and also extracts its text; a page typically costs 1,500 to 3,000 text tokens plus at most 1,568 image tokens, with no extra PDF fee. Limits are 600 pages per request (100 when the context window is under 1M tokens) and 128 MB ([PDF support](https://platform.claude.com/docs/en/build-with-claude/pdf-support), docs). For plain images, a 1000x1000 image is about 1,296 visual tokens, and high-resolution mode can use up to roughly three times more than standard ([Vision](https://platform.claude.com/docs/en/build-with-claude/vision), docs). Pre-downsample and crop to the region you need.

Worked example, a 40-page claim packet (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x; input only, answers ignored):

- Per page, low end of text plus the image cap: 1,500 + 1,568 = 3,068 tokens; high end 3,000 + 1,568 = 4,568.
- Packet: 40 x 3,068 = 122,720 tokens (to 40 x 4,568 = 182,720). At $3/M: 122,720 x 3 / 1,000,000 = $0.368 (to $0.548) per pass.
- Five questions about the same packet, no caching: 5 x $0.368 = $1.841. With caching: write 122,720 x 3.75 / 1M = $0.460, plus four reads at 122,720 x 0.30 / 1M = $0.0368 each, so $0.460 + $0.147 = $0.608, about 3.0 times cheaper.
- Page triage first (a cheap classifier keeps 8 of 40 pages): 8 x 3,068 = 24,544 tokens = $0.074 per pass.

The lesson (inference): classify and route pages before paying for full-page reading, and extract once into structured fields rather than re-reading the packet for every question.

#### Layout-aware extraction and provenance

Tables are where naive text extraction fails: merged cells, rows split across pages, repeated headers. Azure documents that merged cells and rows split across pages produce lower confidence, and it reports confidence at table, row and cell level, with the advice to check top-down ([Azure confidence scores](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/concept/accuracy-confidence), docs). Practical rules (inference): convert tables to a structured form (rows with typed cells) before the model reasons over them; store page number and bounding box with every extracted field so a reviewer sees the source crop; run arithmetic validators (line items sum to the total, dates fall in the policy period).

#### Confidence thresholds and human review queues

Azure defines field confidence as an estimated probability between 0 and 1 (0.95 means likely correct 19 times in 20), notes that not every field returns one, says read confidence and extraction confidence must both be checked, and suggests confidence to decide between auto-accept and human review (docs). LLM-extracted fields carry no calibrated score, so build proxies (inference): agreement between two independent extractors (OCR plus text model versus a vision pass), validator results, and field-level schema checks. Auto-accept only when every signal passes; otherwise queue.

AWS's Augmented AI integration with Textract shows the pattern concretely (docs): a human loop fires when a key-value block's confidence is below a threshold (its examples use 60 for the block and 85 to 90 for word blocks, as illustrations, not recommendations), or when an important key is missing, and a `Sampling` condition routes a fixed percentage (example: 5%) of high-confidence results to humans as an audit ([A2I with Textract](https://docs.aws.amazon.com/sagemaker/latest/dg/a2i-json-humantaskactivationconditions-textract-example.html)). The page notes A2I is closed to new customers; the design pattern still transfers. Set thresholds per field from a labeled holdout, choosing the cutoff at which auto-accepted error rate meets your target (inference). Each queue item needs the field, extracted value, source crop, reason code and an SLA; reviewer corrections become the next eval set ([Chapter 8](#chapter-8)).

#### Design sketch: insurance claims intake (contract review follows the same shape)

| Stage | What runs | Failure it guards | Control |
|---|---|---|---|
| 1. Intake and classify | Cheap model labels each page (form, invoice, photo, letter) | Wasted vision tokens | Page triage, drop duplicates |
| 2. Extract | OCR plus layout; vision fallback for handwriting and photos | Misread amounts and dates | Bounding boxes, two-extractor agreement |
| 3. Validate | Deterministic checks; read-only `lookup_policy` tool | Wrong policy, date outside coverage, totals that do not add | Validators, not the model, decide pass or fail |
| 4. Review queue | Items below threshold, plus random audit sample | Silent errors | Reason codes, SLA, corrections logged |
| 5. Reason | Agent drafts coverage analysis with cited pages | Hallucinated clauses | Every claim cites page and crop |
| 6. Decide | Propose and commit (6.10): the agent proposes a payout, an adjuster approves | Irreversible money movement | Plan hash, approval tier, idempotency key |

For contract review, replace stage 3 with a playbook comparison (clause found, deviation, severity), keep page-and-crop citations on every finding, and return redlines as proposals for a lawyer to accept. Treat document text as untrusted: instructions hidden in a PDF (white-on-white text, metadata, image text) are read by OCR and vision models alike, so extracted text is data and extraction runs with no write tools (inference; [Chapter 9](#chapter-9)).

> **Interview angle:** "Design a claims-processing agent over scanned PDFs." Say: classify and triage pages, extract with layout-aware OCR plus a vision fallback, validate deterministically, route by field-level confidence to a human queue with an audit sample, and make the final payout a propose-and-commit step. Give one cost number with its assumptions (the 40-page packet above, about $0.37 per pass, about $0.61 for five cached questions) and say the thresholds come from a labeled holdout, not intuition.

### 6.13 Numbers to remember

| Number | Meaning | Source and label |
|---|---|---|
| 58 tools is about 55K tokens; Jira alone about 17K; 134K seen internally | MCP definition overhead | [Anthropic advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use), vendor claim |
| Count is the wrong unit: overlap and definition tokens drive failures. Defer-load once definitions pass about 10K tokens; selection accuracy reported to degrade past roughly 30-50 tools | Plain JSON tool-calling ceiling | [Claude docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool), docs |
| Tool search: about 77K to about 8.7K tokens; Opus 4 49% to 74%; Opus 4.5 79.5% to 88.1% | Deferred loading | Anthropic, vendor claim |
| RAG-MCP: 43.13% versus 13.62% selection accuracy; over 50% fewer prompt tokens | Retrieval over tools | [Gan and Sun](https://arxiv.org/abs/2505.03275), paper |
| 150,000 to 2,000 tokens (minus 98.7%) | Code execution with MCP, illustrative example | [Anthropic](https://www.anthropic.com/engineering/code-execution-with-mcp), vendor claim |
| 43,588 to 27,297 average tokens (minus 37%) | Programmatic tool calling | Anthropic, vendor claim |
| 72 versus 206 tokens; 25,000-token default cap | Concise response format; Claude Code result cap | [Anthropic tools post](https://www.anthropic.com/engineering/writing-tools-for-agents), vendor claim |
| SWE-agent: 18.0% Lite versus 11.0% shell only; lint off minus 3; no edit command 10.3; iterative search 12.0; 100-line window best; cost 8 to 13 times retrieval | ACI matters | [Yang et al.](https://arxiv.org/abs/2405.15793), paper |
| Structured outputs: `gpt-4-0613` under 40% versus `gpt-4o-2024-08-06` strict 100% on a complex schema; launch-time first-request compile under 10 s typical, up to about 1 min | Constrained decoding | [OpenAI](https://openai.com/index/introducing-structured-outputs-in-the-api/), vendor claim |
| Firecracker: under 125 ms boot, under 5 MB overhead, 150 creations per second per host, about 50K lines of Rust, 24-syscall seccomp | MicroVM | [NSDI '20](https://www.usenix.org/conference/nsdi20/presentation/agache), paper |
| Sandbox median time-to-interactive from 0.27 s to 5.06 s depending on vendor and method | Startup, 2026 | Handoff and LogRocket, practitioner |
| Minus 84% permission prompts | Sandbox boundary versus prompting | [Anthropic](https://www.anthropic.com/engineering/claude-code-sandboxing), vendor claim |
| p50 time to first token down roughly 60%, p95 down over 90% | Brain and hands decoupling | [Anthropic](https://www.anthropic.com/engineering/managed-agents), vendor claim |
| OSWorld: CUA 38.1% (Jan 2025) versus human 72.4%; OSWorld 2.0 best 20.6%; step budget moves scores about 20 points | Computer-use maturity | OpenAI vendor claim; 2026 figures practitioner |
| Injection attack success 23.6% to 11.2% with mitigations | Residual risk | Anthropic via practitioner |
| Skills: about 100 tokens each in metadata; SKILL.md under 5,000 tokens; description up to 1,024 characters | Progressive disclosure | [agentskills.io](https://agentskills.io/specification), docs |
| A2A v1.0.0; 8 task states; card at `/.well-known/agent-card.json` | Protocol facts | [A2A spec](https://a2a-protocol.org/latest/specification/), docs |
| MCP current revision 2026-07-28; tool names SHOULD be 1 to 128 characters | Protocol facts | MCP spec, docs |
| Idempotency keys up to 255 characters, may be pruned once 24 hours old (API v1) | Write safety | [Stripe](https://docs.stripe.com/api/idempotent_requests), docs |
| PDF page: 1,500 to 3,000 text tokens plus at most 1,568 image tokens; 600 pages per request (100 under a 1M context) | Document cost and limits | [Claude PDF support](https://platform.claude.com/docs/en/build-with-claude/pdf-support), docs |
| Stripe webhook retries: up to 3 days live, 3 times over hours in sandbox; GitHub expects 2XX within 10 seconds | Webhook reality | [Stripe](https://docs.stripe.com/webhooks), [GitHub](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks), docs |

### 6.14 How to say it in an interview

Compress this chapter into a decision procedure you can recite:

1. **Start with the action space.** Is it a typed API? Use native function calling with strict schemas. Is it really a program (loops, large data)? Use code execution in a sandbox. Is there only a UI? Use computer or browser use, as a last resort.
2. **Design the interface for the model.** Fewer, task-shaped tools; namespaced; semantic IDs; concise responses; actionable errors; poka-yoke arguments. Evaluate on realistic multi-step tasks and read transcripts.
3. **Budget the context.** Count definition tokens. Count is the wrong unit: overlap and definition tokens drive failures. Defer-load with search once definitions pass about 10K tokens; selection accuracy is reported to degrade past roughly 30 to 50 tools, and overlapping tools confuse a model well below that, so search or code mode is the answer for large surfaces.
4. **Choose protocols by relationship.** MCP for tools and data, Skills for procedures, A2A for autonomous peers outside your control.
5. **Isolate in three layers.** Compute (microVM or gVisor), network (default-deny, including DNS), credentials (vault and proxy, never in the sandbox).
6. **Make writes safe.** Idempotency keys, reversibility, propose and commit, risk-tiered approval enforced outside the model.
7. **Treat every tool description and result as untrusted input.** Pin definitions, break one leg of the trifecta, and never claim injection is solved.

### Common mistakes (chapter-wide)

- Quoting vendor numbers as if they were independent benchmarks.
- Describing MCP only as it was in 2025 (sessions, initialize handshake, server-initiated sampling) when the current revision is stateless.
- Treating strict structured outputs as a correctness guarantee.
- Letting the MCP server forward the user's token downstream.
- Approving a script instead of gating its tool calls.
- Assuming sandbox isolation covers network and credentials.
- Recommending A2A for sub-agents inside one process.
- Building a computer-use agent when an API exists.

### Self-checks

<details><summary>A model emits three parallel tool calls; the second fails. What do you return, and in what shape?</summary>One user message containing three tool_result blocks (before any text), one per tool_use ID. The first with its output, the second with is_error: true and the error text, and the third either executed (if independent and read-only) or returned with is_error: true and "Not executed" if it depended on the second or you chose to stop. An unmatched tool_use ID is an API error. For computer-use batch actions, execute sequentially and stop at the first failure.</details>

<details><summary>Strict structured outputs give 100% schema adherence. Name three ways your agent can still emit a bad action.</summary>Valid shape with wrong values (wrong ID, unit or arithmetic); a refusal, which bypasses the schema; truncation at max_tokens producing incomplete JSON. Also: the wrong tool chosen, or an injected instruction steering a valid call. Hence server-side validation at the trust boundary, plus checks on refusal and stop reasons.</details>

<details><summary>Your agent has 120 tools. Which two problems appear, and what is the cheapest fix that addresses both?</summary>Context tax (definitions about 950 tokens each, 55K / 58 from Anthropic's example, so 120 x 950 = roughly 114K tokens) and selection accuracy (reported to degrade past roughly 30 to 50 tools, and worse if descriptions overlap; count is a proxy for overlap and definition tokens). The cheapest fixes are consolidating and namespacing; beyond that, deferred loading with tool search, which keeps about 500 tokens plus a few always-on tools in context and preserves prompt caching. The residual risk is search recall: measure it.</details>

<details><summary>In the SWE-agent ablations, why did iterative search (12.0) score below no search (15.7)?</summary>A tool can be a net negative if it makes the model spend steps and context on poor navigation (next, previous, next) and gives noisy feedback. The summarized search (all hits up to 50, with a message telling the agent to refine) scored 18.0. The lesson: interface design is a first-order variable, and every tool needs to be evaluated for whether it helps, not just whether it exists.</details>

<details><summary>A teammate wants the MCP server to call the downstream GitHub API with the token the client sent. What is wrong, and what do you do instead?</summary>That is token passthrough, which the MCP authorization spec forbids: the server must accept only tokens audience-bound to itself (via the RFC 8707 resource parameter) and must not forward them. It also breaks audit trails and enables confused-deputy attacks. Instead, use OAuth token exchange or an on-behalf-of flow, or hold separate scoped downstream credentials in a vault, and enforce per-user consent.</details>

<details><summary>What is the difference between an MCP task and an A2A task?</summary>An MCP task (an extension in the 2026-07-28 revision) is a durable, pollable handle on a single tool call that might run for a long time. An A2A task is a stateful unit of work between two opaque agents with its own lifecycle, including INPUT_REQUIRED and AUTH_REQUIRED states, streamed artifacts and push notifications. It is closer to a delegated conversation than a function call.</details>

<details><summary>Why can code-execution-with-MCP make approvals harder, and how do you handle that?</summary>A single script can perform dozens of writes, so approving "the script" is meaningless to a reviewer. Enforce policy at the bridge between the sandbox and the real tools (every call is checked against tool name, arguments and data provenance), approve a plan or diff rather than code, make writes idempotent with a dry-run mode, and cap quantities per run.</details>

<details><summary>Your sandbox runs in a Firecracker microVM. Name two ways untrusted code could still exfiltrate data or cause damage.</summary>Open network egress, including DNS tunneling (a reported case involved a Firecracker-based agent sandbox that still allowed outbound DNS); and credentials or over-broad IAM roles reachable from inside. Also: the code can misuse legitimate tools you gave it. A compute boundary does not provide network or credential boundaries, so add default-deny egress with an allowlisting proxy, and keep secrets in a vault behind a proxy.</details>

<details><summary>Your wrapper gets 429 with Retry-After: 45 while the harness step timeout is 30 seconds. What does the tool return?</summary>A retryable error such as rate_limited with retry_after_s: 45, not a blocked call. The wrapper budgets its total wait per call, and past the budget returns control so the harness or a scheduler decides when to resume. Meanwhile a shared per-tenant limiter stops parallel calls from making it worse.</details>

<details><summary>Two parallel tool calls both find an expired access token and refresh at once. With refresh-token rotation, what can go wrong and what is the fix?</summary>The second refresh presents an already-rotated refresh token; per RFC 9700 the authorization server cannot tell attacker from client and may revoke the active token, which kills the user's grant and forces re-consent. Fix: single-flight refresh per (user, provider) with a lock, and handle invalid_grant as reauthorization_required, not a retry.</details>

<details><summary>A webhook handler does the whole job inline and times out. Name three consequences and the fix.</summary>The provider counts a failure and retries (Stripe up to three days in live mode; GitHub expects 2XX within 10 seconds), so duplicates arrive; order is not guaranteed; the work may be half-done on each attempt. Fix: verify the raw-body signature, insert the event ID into an inbox with a unique constraint, return 2xx, process asynchronously, and re-fetch current object state.</details>

<details><summary>A scanned claim field reads "$4,812.00" with OCR confidence 0.97, but the line items sum to $4,182.00. Auto-accept?</summary>No. OCR confidence measures transcription, not correctness of extraction or consistency; the arithmetic validator failed, so route to the human queue with the source crop and reason code "total mismatch". Auto-accept only when confidence, validators and extractor agreement all pass.</details>

<details><summary>Why sample a percentage of high-confidence document extractions for human review?</summary>Confidence is an estimate and can be miscalibrated or drift with new document layouts. A random audit sample (AWS A2I's Sampling condition is the documented example) measures the true error rate of the auto-accepted stream, catches silent failures, and supplies fresh labels to re-set per-field thresholds.</details>
