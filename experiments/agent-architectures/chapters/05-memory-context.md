# Part III — Making it real

## 5. Memory and context engineering

Every agent architecture in [Part II](#chapter-2) assumes the model sees the right tokens at the right time. This chapter is about how you make that true over fifty tool calls, three sessions, and a thousand tenants. Two ideas carry most of it:

1. The context window is a scarce, degrading, billed resource. You do not fill it; you curate it.
2. "Memory" is durable state outside the window plus a policy for writing, retrieving, updating, and forgetting it. Every memory product is a point on one spectrum: plain files, extracted facts, temporal graph.

If you remember one sentence for the interview: the goal is the smallest set of high-signal tokens that makes the next action right, assembled so the provider's prompt cache still works.

### 5.1 Context is a degrading resource

#### 5.1.1 Capacity is not capability

A 1M-token window says how many tokens fit. It says nothing about how well the model uses them. Anthropic frames this as an attention budget: attention is pairwise over all tokens, models see fewer long sequences in training than short ones, and every added token depletes the budget. Degradation is a gradient, not a cliff ([Anthropic, Effective context engineering for AI agents, Sep 2025](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents); vendor claim).

Three pieces of evidence you should be able to cite:

- **Lost in the Middle** ([Liu et al., 2023](https://arxiv.org/abs/2307.03172)). On multi-document QA (NaturalQuestions-Open, 2,655 queries, 10/20/30 documents), accuracy is U-shaped in the position of the gold document: best at the start, best at the end, worst in the middle. GPT-3.5-Turbo's accuracy dropped by more than 20% (the paper's wording) in the worst position, and in the worst case at 20 and 30 documents it scored below its closed-book accuracy (56.1%, no documents at all). The oracle setting (only the gold document) scored 88.3%. Extended-context variants (16K, 100K) were not better when the input fit in both windows. In the retriever-reader case study, going from 20 to 50 retrieved documents gained only about 1.5% (GPT-3.5) and about 1% (Claude-1.3): the reader saturates long before retriever recall does. These are 2023 models and modern frontier models have softer U-shapes (inference). The design lesson survives: critical instructions go at the edges, and padding is not free.
- **Context Rot** ([Chroma, Jul 2025](https://research.trychroma.com/context-rot); research report by a vector-DB vendor). Eighteen LLMs, including GPT-4.1, Claude 4, Gemini 2.5 and Qwen3 (not every model appears in every experiment). Holding task difficulty constant and only increasing input length, performance degrades even on trivial tasks such as repeated-word replication. Lower semantic similarity between needle and question means faster degradation. Topically related distractors hurt more as length grows. A coherent, structured haystack did worse than a shuffled one. On a cleaned LongMemEval_s subset (306 knowledge-update, temporal-reasoning and multi-session prompts), a roughly 300-token focused prompt beat the full roughly 113k-token history across all models tested: "find the relevant part" is a separate step the model does badly at length. The report presents charts, so quote the direction of effects, not percentages.
- **NIAH is a weak benchmark.** Needle-in-a-haystack tests lexical retrieval. A near-perfect NIAH score does not imply the model can reason over a long context (Chroma, citing NoLiMa and AbsenceBench).

Say this in the interview as: windows are capacity, not capability; I measure my own task at 10%, 50% and 100% fill instead of trusting NIAH.

<figure class="diagram" data-diagram="context-window"></figure>

#### 5.1.2 Four ways a context fails

Drew Breunig's taxonomy ([How Contexts Fail, Jun 2025](https://www.dbreunig.com/2025/06/22/how-contexts-fail-and-how-to-fix-them.html); practitioner) is the cleanest vocabulary for diagnosing a bad run:

| Failure | What happens | Example from the post | Typical fix |
|---|---|---|---|
| Poisoning | A hallucination or wrong fact enters context and is repeatedly referenced | A Gemini agent playing Pokemon had its goals poisoned | Validate before persisting; quarantine; clear |
| Distraction | Model over-attends to accumulated history instead of reasoning fresh | Databricks saw Llama-3.1-405B correctness fall around 32k tokens | Summarize or clear; isolate in sub-agent |
| Confusion | Superfluous content, especially extra tools, degrades output | BFCL: every model does worse with more tools and sometimes calls irrelevant ones | Fewer, non-overlapping tools; retrieve tool descriptions |
| Clash | Parts of the context disagree | New instruction contradicts an earlier one or a stale note | Single source of truth; dated facts; supersede explicitly |

Design consequences that fall out directly: do not dump, retrieve narrowly, prune stale tool output, keep the tool set small and non-overlapping (see [Chapter 6](#chapter-6)), recite the goal near the end, and isolate noisy exploration in sub-agents ([Chapter 4](#chapter-4)).

> **Interview angle:** When asked "why not just use the 1M window?", answer in three parts: quality (rot, position effects, distractors), cost (every token is re-sent every step), latency (prefill). Then say what you do instead: the four moves in 5.3. Cite one number. Chroma's 300-token versus 113k-token LongMemEval comparison is the most memorable.

### 5.2 Agent loops are prefill-dominated: KV-cache economics

#### 5.2.1 Why the cache is the first-order lever

A chat call has a prompt and a reply. An agent step has the whole history plus a new observation, and produces a short tool call. Manus measured an average input-to-output ratio of about 100:1 in its agent loops ([Manus, Jul 2025](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus); practitioner). Their wording: the KV-cache hit rate is "the single most important metric for a production-stage AI agent." With Claude Sonnet in their post, cached input was $0.30 per million tokens against $3 uncached, a 10x gap (their numbers, Sonnet-4 era).

Mechanism: providers store the key-value tensors computed while processing a prompt prefix. A later request with an identical prefix skips that prefill compute, so it is cheaper (cache-read rate) and has lower time to first token. The cache is keyed on an exact prefix match. One changed token invalidates everything after it. What is stored is KV tensors, not text ([OpenAI prompt caching docs](https://developers.openai.com/api/docs/guides/prompt-caching)).

Why history growth hurts: step i (i = 1..N) sends S0 + d·(i-1) input tokens, where S0 is the static prefix, d is the tokens appended per step and N is the number of steps. Total uncached input is N·S0 + d·N(N-1)/2. It is quadratic in steps (N = 30 gives N(N-1)/2 = 435; N = 50 gives 1,225). Caching keeps the volume of tokens read quadratic but charges them at about a tenth of the price, and writes only the d new tokens each step.

#### 5.2.2 Provider mechanics you should know cold

Read from the vendor docs on 2026-11-29. Prices change often; remember the shape (multipliers), not the dollars.

| | Anthropic | OpenAI (GPT-5.6 and later) |
|---|---|---|
| Enable | `cache_control`: automatic (one top-level marker that moves forward each turn) or explicit (up to 4 breakpoints) | On by default; implicit or explicit breakpoints (up to 4 writes per request) |
| Minimum prompt | 512 to 4,096 tokens depending on model; shorter prompts silently do not cache | 1,024 tokens |
| Write cost | 1.25x base input (5-minute TTL) or 2x (1-hour TTL) | 1.25x (30-minute minimum lifetime) or 2.5x (12-hour option) |
| Read cost | 0.1x (some current models list 0.05x or 0.025x) | 0.1x (0.05x on some models) |
| Lifetime | 5 min, refreshed free on every hit; or 1 h | 30 min or 12 h; earlier models: 5-10 min idle (up to 1 h) or 24 h, no write surcharge |
| Isolation | Never across organizations; also per workspace on the Claude API, Claude Platform on AWS and Foundry (organization only on Bedrock and Google-managed) | Not shared across orgs or regions; a separate `prompt_cache_key` per customer also prevents cache-hit probing |
| Gotchas | 20-block lookback; entry readable only after the first response starts; edits to tools or system invalidate | Requests route by hash of the initial prefix; on pre-5.6 models more than about 15 requests per minute per key overflow to other machines and miss; compaction or truncation resets reuse |

Break-even is low. With 1.25x writes and 0.1x reads, one write plus one read costs 1.35x versus 2x uncached (my arithmetic, matching OpenAI's worked example); OpenAI's docs also give one write plus nine reads as 2.15x versus 10x. On Anthropic, the 5-minute cache pays off after one read and the 1-hour cache after two.

Ratios drift as providers reprice, so quote ratios, not dollars, and date them. Newer Anthropic models list lower read multipliers (0.05x on Sonnet 5.5 and Opus 5.5 per the prompt-caching docs read 2026-11-29), which makes caching savings larger than the 0.1x teaching row shows. As of that source date; check the current table before you quote it.

Three Anthropic details that interviewers like because they separate people who have read the docs from people who have not:

- Order is tools, then system, then messages. A breakpoint caches everything before it.
- The 20-block lookback: at each breakpoint the system checks at most 20 block positions (counting the breakpoint itself) for an entry a previous request already wrote, and writes happen only at breakpoints. On the Claude API a run of consecutive `tool_use` blocks counts as one position, and so does a run of consecutive `tool_result` blocks. If a growing conversation adds 20 or more positions between requests, you miss unless you add a second breakpoint.
- TTL is measured from the start of the request that wrote or read the entry. A 4-minute stream leaves about 1 minute. Parallel requests fired before the first response begins streaming do not see the entry.

#### 5.2.3 What busts the cache

Anything that changes bytes earlier in the prompt than the new content. In practice:

| Action | Effect on cache |
|---|---|
| Append a new message or tool result | Prefix preserved. This is the goal. |
| Timestamp, request ID, or user ID at the top of the system prompt | Every request misses and pays a write. |
| Non-deterministic serialization (JSON key order, set iteration) | Silent miss; looks identical when you print it. |
| Add, remove, or reorder tools mid-run | Invalidates everything after the tool block, which is the whole prompt because tools come first. |
| Edit the system prompt mid-run | Invalidates system and messages. Use an appended system or update message where the API supports it. |
| Change `tool_choice` or add or remove images | Anthropic: invalidates the message cache only; tools and system survive. |
| Change thinking or effort config | Model-specific: always invalidates message blocks, and on some models tools and system too. |
| Clear old tool results | Invalidates from the clear point. Anthropic's `clear_at_least` exists so each clear frees enough tokens to justify the rewrite. |
| Summarize or compact | Rewrites the prefix; cache resets once per compaction. |
| Switch model mid-run | Cache is per model; switch at sub-agent boundaries instead. |
| Human pause longer than the TTL | Cold cache on resume. |

Manus's three practices plus a self-hosting note summarize the discipline: a stable prefix (no second-precision timestamps), append-only context with deterministic serialization, explicit breakpoints that at minimum cover the end of the system prompt, and when self-hosting, prefix caching in vLLM plus session IDs for routing to the same worker.

```python
def build_request(session, user_turn):
    # Order is static to dynamic. Anything per-request goes below the last breakpoint.
    return {
        "tools": TOOLS,                                   # fixed set, fixed order, never edited mid-run
        "system": [
            {"type": "text", "text": GLOBAL_SYSTEM},      # identical for everyone
            {"type": "text", "text": org_policy(session.org)},
            {"type": "text", "text": session.profile_block,
             "cache_control": {"type": "ephemeral"}},     # breakpoint: end of stable layers
        ],
        "messages": session.history                        # append-only
                    + [{"role": "user", "content": user_turn}],
        # NO timestamps, request ids, or random ordering above this line.
        # If you need "now", put it in the new user turn at the tail.
    }
```

#### 5.2.4 Worked example

Numbers below are my arithmetic, not a benchmark. Teaching price row: $3/$15 per M, cache write 1.25x ($3.75/M), cache read 0.1x ($0.30/M), 5-minute cache. Steps are less than 5 minutes apart so the TTL never lapses. Symbols are those of 5.2.1: step i sends S0 + d·(i-1) input tokens.

Example A: S0 = 10k (tools plus system), d = 2k, N = 50, output ignored.

- Uncached: N·S0 + d·N(N-1)/2 = 50·10k + 2k·1,225 = 500k + 2.45M = 2.95M input tokens. At $3/M that is $8.85.
- Cached: step 1 writes the 10k prefix. Steps 2-50 each read the prior context and write the new 2k. Writes: 10k + 49·2k = 108k tokens, 0.108M × $3.75 = $0.405. Reads: 2.95M - 0.108M = 2.842M tokens, × $0.30 = $0.853. Total $1.26, so $8.85 / $1.26 = 7.0x cheaper.
- The last call sends 10k + 49·2k = 108k tokens. Caching fixed the bill; it did not fix rot. You still need compression (5.4).

Example B: S0 = 20k, d = 2k, N = 30, output 15k tokens in total, same price row.

- Uncached input: 30·20k + 2k·435 = 600k + 870k = 1.47M tokens, × $3/M = $4.41. Output: 15k × $15/M = $0.225. Total $4.635.
- Cached input: writes 20k + 29·2k = 78k tokens, × $3.75/M = $0.2925. Reads 1.47M - 78k = 1.392M tokens, × $0.30/M = $0.4176. Input total $0.710, plus the same $0.225 output is $0.935.
- Ratios: input 4.41 / 0.710 = 6.2x cheaper; end to end 4.635 / 0.935 = 5.0x, because output is not cached. With the 0.05x read ratio the reads cost 1.392M × $0.15/M = $0.209, input $0.501, about 8.8x cheaper on input (same arithmetic, ratio from the docs as of 2026-11-29).

Different inputs, same shape: reads dominate the cached bill, so cut what is read (5.4) as well as caching it.

Try the budget yourself. The lab simulates 30 model calls and stacks what fills the window each turn (system prompt, tool definitions, history, tool results, retrieved docs). You set window size, number of tools, tokens per tool definition, average tool result, retrieved docs per turn and input price, and toggle compaction (with a threshold slider), tool search, subagent offload of tool results, clearing old tool results, and prompt caching. It reports the turn where the window is hit, compactions, input tokens processed, cost with and without caching, and subagent cost. Sizes and the 0.1x read and 1.25x write multipliers are illustrative defaults, not provider quotes. Clearing results and swapping tools shrink the prompt but edit the prefix, so you can pay more in writes than you save.

<div class="lab" data-lab="context-budget"></div>

> **Interview angle:** "Agent is slow and expensive on long tasks. Where do you look first?" Cache hit rate. Log `cache_read / (cache_read + cache_creation + uncached_input)` per run and target above 80% on steady loops (my rule of thumb, not a vendor figure). If it dropped after a deploy, diff the rendered prompt bytes between two requests: a dynamic string leaked into the prefix, the tool list changed, or the effort config changed. Then second-order: shrink what is in context at all.

Two related operational facts from [Chapter 7](#chapter-7): on Anthropic, cache-read tokens do not count toward input-tokens-per-minute rate limits (their example: 2M ITPM at an 80% hit rate supports roughly 10M total input tokens per minute), and failing over to another provider means every in-flight agent starts cold.

### 5.3 Context engineering: write, select, compress, isolate

LangChain's taxonomy ([Context Engineering for Agents](https://www.langchain.com/blog/context-engineering-for-agents); practitioner) organizes what everyone does. It maps cleanly onto Anthropic's and Manus's advice.

| Move | Meaning | Examples |
|---|---|---|
| Write | Persist outside the window | Scratchpad file, todo list, notes, memory tool, CLAUDE.md |
| Select | Pull the right thing in | Grep/glob/read, embedding or graph retrieval, memory search, retrieval over tool descriptions |
| Compress | Make what is in the window smaller | Clear stale tool results, summarize, trim, compact |
| Isolate | Keep noise out of the main window | Sub-agents with clean windows, sandboxes holding heavy objects, state schemas that expose only some fields |

Escalation order that works in practice, cheapest and least risky first: stable prefix, then clear tool results, then notes and files, then compaction, then sub-agents. Each of the middle three has a cache cost, so compaction should happen at rare, large thresholds (for example when crossing roughly 70% of the window; my rule of thumb, not a vendor recommendation), not every turn.

### 5.4 Compress: clearing, compaction, and restorable compression

#### 5.4.1 Tool-result clearing

The safest, lightest-touch compression: once a tool result is deep in history, replace it with a placeholder. Anthropic exposes this server-side as the `clear_tool_uses_20250919` context-editing strategy (beta header `context-management-2025-06-27`) with knobs like `clear_at_least` (cache-aware: only clear when enough tokens are freed) and `clear_tool_inputs`, plus `clear_thinking_20251015` for thinking blocks ([context editing docs](https://platform.claude.com/docs/en/build-with-claude/context-editing)).

Why safe: old tool output is rarely needed verbatim, and if the source is re-fetchable (a file, a URL) the agent can call the tool again. Anthropic reports two internal evaluations in its launch post ([Anthropic, Sep 2025](https://claude.com/resources/articles/context-management); vendor claim, internal evals, no methodology published). On an agentic-search evaluation set, context editing alone improved performance by 29% over baseline and combined with the memory tool by 39%. Separately, on a 100-turn web search evaluation, context editing let agents finish workflows that would otherwise fail from context exhaustion while reducing token consumption by 84%. The docs now call server-side compaction the primary strategy for long conversations and position clearing as a finer-grained control.

#### 5.4.2 Summary compaction

When context nears the limit, have the model summarize the history and restart a fresh window with the summary. Claude Code passes message history to the model to preserve architectural decisions, unresolved bugs and implementation details, discards redundant tool output, and continues with the summary plus the five most recently accessed files ([Anthropic, Sep 2025](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents); vendor). Anthropic's tuning advice: maximize recall of the compaction prompt on real long traces first, then iterate on precision. Over-aggressive compaction drops subtle details whose importance only shows up later.

Server-side versions exist. Anthropic offers a `compaction` parameter that triggers at a token threshold or on demand. OpenAI offers `context_management.compact_threshold`, which returns an opaque, encrypted compaction item ([OpenAI compaction docs](https://developers.openai.com/api/docs/guides/compaction)). The opacity matters for audit: you cannot inspect what was kept.

Claude Code's docs are candid about the cost: compaction is lossy, detailed instructions from early in a conversation may be lost, and persistent rules belong in files. If one huge output refills the context after every summary, Claude Code stops auto-compacting after a few attempts and errors rather than looping ([Claude Code docs](https://code.claude.com/docs/en/how-claude-code-works); docs). That anti-thrash guard is a good production detail to mention.

Letta's MemGPT-style variant evicts a portion (the Letta blog suggests about 70%) of the oldest messages when the window fills, folds them into a running recursive summary, and keeps the raw messages searchable in recall storage ([Letta, Jul 2025](https://letta.com/blog/agent-memory); vendor blog). Recursive summaries drift across generations.

Cognition's position is that for long single-threaded agents you add a dedicated compression model that distils history into key details, events and decisions, and that this is hard to get right ([Cognition, Jun 2025](https://cognition.ai/blog/dont-build-multi-agents); practitioner).

#### 5.4.3 Restorable compression (Manus)

Manus's rule: compression must be reversible. Drop a web page's body but keep the URL; drop a document's content but keep its sandbox path. The rationale: you cannot reliably predict which observation matters ten steps later, so any irreversible compression is a bet. In Lance Martin's notes on the Manus webinar ([Oct 2025](http://rlancemartin.github.io/2025/10/15/manus); second-hand practitioner notes), tool results have a full form and a compact form. The full result is stored in the filesystem and the compact form is a reference. Stale results swap to compact, the newest stay full, and when compaction hits diminishing returns they summarize, with schema-defined summary fields generated from the full results.

```python
def compress_history(messages, budget_tokens, fs):
    # 1. Cheap and reversible first.
    for m in oldest_first(messages):
        if m.kind == "tool_result" and not m.is_recent(keep_last=5):
            path = fs.write(f"results/{m.call_id}.txt", m.full)
            m.content = f"[stored at {path}; {m.summary_line}]"   # compact form is a pointer
        if tokens(messages) < budget_tokens:
            return messages
    # 2. Lossy last resort, at a rare threshold, accepting one cache rewrite.
    summary = llm_summarize(messages, schema=SUMMARY_SCHEMA)       # tuned for recall first
    return [system_prefix, summary, *last_k_files(messages, k=5), *messages[-N:]]
```

#### 5.4.4 Techniques compared

| Technique | Lossy? | Cache impact | Extra LLM calls | Best for | Main failure |
|---|---|---|---|---|---|
| Truncate or sliding window | Yes, blind | Rewrites prefix | 0 | Chatbots with local context | Loses the goal or early constraints |
| Tool-result clearing | Mild (reversible if re-fetchable) | Invalidates from clear point | 0 | Tool-heavy loops | Agent needed the old result and must re-run the tool |
| Restorable compaction (Manus) | No | Same as clearing | 0 | Agents with a filesystem | Needs sandbox and discipline to re-read |
| Summary compaction | Yes | Full reset, once per compaction | 1 large | Long conversations and coding sessions | Dropped detail; poisoned summary persists |
| Recursive summary plus eviction | Yes | Reset per eviction | 1 per eviction | Perpetual chat | Drift across summary generations |
| Notes or scratchpad | Agent-curated | Append-only friendly | 0 (a tool call) | Milestone tasks across resets | Agent forgets to write; notes go stale |
| Sub-agent isolation | Yes, at the boundary | Child has its own cache; parent unaffected | N children | Parallel research | Lost shared decisions |

> **Interview angle:** "Compaction versus clearing versus notes versus sub-agents: when each?" Clearing first because it is cheap and low risk. Notes or the memory tool for milestone work that crosses resets (decisions, todos, learned facts). Compaction when conversation history is the state, accepting lossiness and tuning for recall. Sub-agents when exploration is noisy, parallel and summarizable, accepting roughly 15x tokens (5.9). Then state the cache cost of each.

### 5.5 Write: scratchpads, todo recitation, filesystem as memory

#### 5.5.1 The filesystem is unlimited, persistent, agent-operable context

Manus names three pains: observations are too big for the window, performance degrades with length, and long inputs are expensive even with prefix caching because you still pay to transmit and prefill them. The fix is to treat the sandbox filesystem as external memory, which only works if the agent has a computer (shell plus file tools). In the webinar notes, Manus uses fewer than 20 atomic functions (bash, file operations, code execution) and offloads the rest to the sandbox (second-hand practitioner notes). Anthropic's Agent Skills use the same progressive-disclosure idea: metadata always loaded, bodies read on demand. The same pattern appears in Anthropic's multi-agent research system: the lead agent saves its plan to memory because the window truncates at 200k tokens, and subagents write artifacts to the filesystem and pass lightweight references back, which avoids the "game of telephone" ([Anthropic, Jun 2025](https://www.anthropic.com/engineering/multi-agent-research-system); vendor).

#### 5.5.2 Structured note-taking and the memory tool

Anthropic describes agents writing `NOTES.md` or todo lists outside the window and re-reading them after context resets. Their Claude-playing-Pokemon example keeps tallies, maps and strategy notes across resets without any prompting about memory structure (vendor).

The Anthropic memory tool (`memory_20250818`) is client-side: the model issues view/create/str_replace/insert/delete/rename on paths under `/memories` and your handler maps those to real storage ([memory tool docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)). Because you own storage, you own retention and security, and the docs call out path-traversal protection (reject any path outside `/memories`). It is eligible for zero data retention precisely because the data lives on your side.

Claude Code layers three kinds of memory ([Claude Code memory docs](https://code.claude.com/docs/en/memory)):

- `CLAUDE.md`: user-written; project, user, org and managed scopes; target under 200 lines; loaded every session. The docs describe it as context, not enforced configuration. Use hooks for hard rules.
- Auto memory `MEMORY.md`: Claude-written learnings; only the first 200 lines or 25 KB are loaded.
- Session transcripts persisted locally as plaintext JSONL; every new session starts with a fresh window.

My mapping onto the taxonomy in 5.7 (inference): CLAUDE.md is procedural plus semantic, MEMORY.md is semantic and episodic, JSONL is the raw episodic log, skills are procedural loaded on demand.

#### 5.5.3 Todo recitation, and why Manus moved off it

A typical Manus task is about 50 tool calls. Rewriting a `todo.md` at each step pushes the global plan to the end of the context, where recency helps and lost-in-the-middle does not hurt. Manus describes this as using natural language to bias the model's own focus toward the objective, without architectural changes.

The nuance, from the webinar notes (second-hand): roughly one third of actions were being spent updating the todo list, so they moved to a dedicated planner agent with executor sub-agents. Staff-level takeaway: every attention-steering trick has a token and latency cost, so measure it. A cache-friendly version appends the updated plan at the tail instead of rewriting earlier text.

#### 5.5.4 Mask, do not remove

Tool definitions sit at the front of the prompt. Adding or removing them mid-run busts the KV cache for everything after, and leaves earlier turns referring to tools that no longer exist, which produces schema violations and hallucinated calls. Manus keeps the action space fixed and uses a state machine that masks token logits at decode time. Their three response-prefill modes are auto (prefill the reply prefix only), required (prefill up to the tool-call opener), and specified (prefill up to the function-name prefix). They name tools with consistent prefixes (`browser_`, `shell_`) so masking a whole group is a prefix constraint.

This needs decoding control. On hosted APIs the equivalent is `tool_choice` (auto, any, specific tool) or allowed-tools lists where available, a structured "tool unavailable in this state" error, or tool-search and deferred-loading features that append definitions rather than editing the prefix (my inference; OpenAI documents append-only additional tools for cache preservation, and Anthropic's docs describe an `inline-tools-2026-09-15` beta on supported models that adds or changes a tool through a `tool_addition` block in a mid-conversation system message while leaving `tools` untouched). The trade-off: a big static tool list costs tokens and confuses selection (Breunig, BFCL), so keep a small atomic set and push long-tail capability into the sandbox or a skills directory. See [Chapter 6](#chapter-6).

#### 5.5.5 Keep the errors, but not forever

Manus leaves failed actions and stack traces in context. It shifts the model's prior away from repeating them, and "error recovery is one of the clearest indicators of true agentic behavior" (practitioner; under-measured by benchmarks). Breunig's poisoning says the opposite: a wrong belief referenced repeatedly is poison.

Reconcile them with one distinction: observed environment feedback (a stack trace, a failed test) is grounded; model-generated claims about state (a summary line, a note saying "the bug is fixed") are ungrounded. Keep the grounded errors. Expire them after resolution. Validate summaries and notes against tool truth. Never silently retry with the failure erased.

Manus also warns against being few-shotted by your own trace: uniform repeated action-observation pairs make the model mimic the pattern (their example drifts while reviewing 20 resumes). Their mitigation is controlled variation in serialization templates and phrasing.

### 5.6 Select: agentic search versus vector RAG versus long context

<figure class="diagram" data-diagram="rag-vs-agentic-search"></figure>

#### 5.6.1 Long context versus RAG

Li et al. at Google DeepMind ([Jul 2024](https://arxiv.org/abs/2407.16833); paper) compare the two. With sufficient resources, long context beats RAG on average, but RAG is far cheaper. The key result: long-context and RAG predictions are identical for more than 60% of queries. Their Self-Route method lets the model answer from RAG chunks or say "unanswerable," and only then falls back to long context. That keeps long-context-level quality while cutting cost by 65% (Gemini-1.5-Pro) and 39% (GPT-4o).

Anthropic's rule of thumb ([Contextual Retrieval, Sep 2024](https://www.anthropic.com/news/contextual-retrieval); vendor): if the knowledge base is under about 200k tokens (roughly 500 pages), put it in the prompt with prompt caching. They cited more than 2x latency improvement and up to 90% cost reduction at the time of writing.

```python
def self_route(question):
    chunks = retrieve(question, k=20)
    ans = llm(f"Answer from the chunks or reply UNANSWERABLE.\n{chunks}\n{question}")
    if ans != "UNANSWERABLE":
        return ans                       # cheap path; correct for the majority of queries
    return llm(full_corpus_cached + question)   # expensive path, only when RAG failed
```

Decision for a 150k-token knowledge base: compare QPS times tokens times 0.1x read price against RAG infrastructure plus retrieval-miss rate, then run both on 100 real questions. Even at the cached rate, rereading 150k tokens per call adds up at scale, and rot at length is a quality risk.

#### 5.6.2 Contextual Retrieval numbers

Anthropic prepends a chunk-specific, LLM-generated context blurb to each chunk before embedding and before BM25 indexing. Top-20 retrieval failure rate in their study (vendor claim):

| Setup | Top-20 failure rate | Reduction vs baseline |
|---|---|---|
| Baseline embeddings | 5.7% | |
| Contextual embeddings | 3.7% | 35% |
| Contextual embeddings plus contextual BM25 | 2.9% | 49% |
| Plus reranking | 1.9% | 67% |

One-time cost was about $1.02 per million document tokens with prompt caching. Other takeaways: embeddings plus BM25 beats embeddings alone, and pass the top 20 chunks, not the top 5 or 10.

#### 5.6.3 Agentic search

Claude Code is a hybrid: `CLAUDE.md` is dropped in up front, then glob, grep and read run just-in-time ([Anthropic](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). Boris Cherny said early versions used RAG with a local vector DB, and that agentic search generally works better and avoids security, privacy, staleness and reliability problems (practitioner; I saw his post only through a search snippet because X blocked direct reading, but the [Pragmatic Engineer write-up](https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny) is consistent: plain glob and grep driven by the model beat local vector DBs and recursive model-based indexing, whose downsides were stale indexes and permission complexity). Cline gives three reasons not to index code: code does not chunk well because call and definition scatter across chunks, indexes decay as code changes, and indexing keeps proprietary code in another system ([Cline, May 2025](https://cline.bot/blog/why-cline-doesnt-index-your-codebase-and-why-thats-a-good-thing); practitioner).

When each wins (my inference, consistent with the sources):

| Favors agentic grep/glob/read | Favors vector or hybrid RAG |
|---|---|
| Code and trees where names and paths carry signal | Huge unstructured corpora (millions of documents) |
| Frequently changing corpus; exact identifiers | Fuzzy semantic queries with no path or name signal |
| Low tolerance for stale indexes and ACL-mirroring complexity | Latency-sensitive single-shot answers with no multi-step budget |
| A model strong enough to plan searches | A weak model or a cost-capped single LLM call |
| Needs good tool heuristics, or the agent chases dead ends (Anthropic's caveat); runtime exploration is slower than precomputed retrieval | Legal or finance with relatively static content: Anthropic suggests hybrid, retrieving some up front and exploring at discretion |

| Strategy | Index? | Freshness | Latency | Cost of ownership |
|---|---|---|---|---|
| Stuff in prompt plus cache (under about 200k tokens) | No | Instant | Low after warm cache | Lowest to build; rot risk at length |
| Vector RAG | Yes | Stale until re-index | Low, one hop | Pipeline plus ACL mirroring |
| Hybrid BM25 plus embeddings plus rerank | Yes | Stale until re-index | Low to medium | More moving parts |
| Agentic grep/glob/read | No | Always fresh | Multi-step, slower | Needs tool design and a step budget |
| Always-load plus just-in-time (Claude Code) | Light | Mixed | Mixed | Low; Anthropic's recommendation for many settings |
| Self-Route | Yes | Mixed | Mixed | About the same quality as long context at 39-65% lower cost |

> **Interview angle:** "Is vector RAG dead? Claude Code uses grep." No: different regime. For code, names and paths carry signal, the corpus churns, and indexes go stale, need ACL mirroring and copy code into another store. For huge fuzzy corpora or single-shot latency budgets, hybrid retrieval with contextual chunks and reranking is still right. Practical answer: always-load a small curated file, let the agent explore, and expose a semantic search tool the agent can choose. Evaluate retrieval recall and end-task success, not just one.

#### 5.6.4 RAG pipeline engineering and evaluation

Treat RAG as a pipeline whose stages fail independently: parse, chunk, embed and index, transform the query, retrieve, fuse, rerank, filter by permission, assemble context, generate with citations. The agent version (5.6.3) calls this pipeline as a tool, so each stage needs its own metric or you will blame the model for a retrieval bug.

Chunking strategies and failure modes.

| Strategy | Failure mode | Evidence |
|---|---|---|
| Fixed-size, no overlap | Splits a fact from its subject; a chunk starts mid-sentence or mid-table | Anthropic says chunk size, boundary and overlap all affect retrieval (docs; vendor) |
| Fixed-size with overlap | Duplicate tokens in the top-k waste context budget | Chroma's token-level IoU metric penalizes redundant retrieved tokens (technical report; practitioner) |
| Structure-aware (headings, sections, code blocks, table rows) | Needs a parser that survives your formats; huge sections need a second split | My inference |
| Semantic (split on embedding similarity) | Extra compute with no consistent gain over fixed-size in a three-task study | [Qu et al., 2024](https://arxiv.org/abs/2410.13070) (paper) |
| Contextual (LLM-written 50-100 token blurb per chunk) | Ingest cost, and the blurb can state something the chunk does not support | [Anthropic](https://www.anthropic.com/news/contextual-retrieval) (vendor; numbers in 5.6.2) |
| Small-to-big (embed small, return the parent section) | Parent can be too large and re-introduces dilution | My inference |

The recurring failure is the orphaned reference: "it increased 12% year over year" embedded without the company, table or date. Fix the data (structure-aware splits, contextual blurbs, repeated table headers) before you tune the retriever.

Embedding-model migration. Vectors from different models live in different spaces, so you cannot mix them in one index or query an old index with a new-model vector (my inference from how embeddings work; the same model must embed documents and queries). Store the model name and version on every chunk, keep raw text and chunk hashes so re-embedding skips parsing, and migrate with a shadow index: dual-write new documents, backfill, replay the eval set against both, cut over, keep the old index for rollback. Cost is corpus tokens times the new model's price, plus ANN index build time. A shortcut is a learned adapter that maps new-model queries into the old space: [Drift-Adapter](https://arxiv.org/abs/2509.23471) reports recovering 95-99% of full re-embedding recall@10 and MRR with under 10 microseconds of added query latency (single-author preprint; test on your corpus before relying on it).

Hybrid retrieval and rank fusion. BM25 wins on exact identifiers (error codes, SKUs, names); dense retrieval wins on paraphrase. [BEIR](https://arxiv.org/abs/2104.08663) (paper) found BM25 a robust zero-shot baseline, and Anthropic found embeddings plus BM25 beat embeddings alone (5.6.2). Their scores are not comparable, so fuse by rank with Reciprocal Rank Fusion ([Cormack, Clarke, Buettcher, SIGIR 2009](https://doi.org/10.1145/1571941.1572114); paper, citation metadata checked, text not read). [Azure AI Search docs](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking) state the formula 1/(rank + k) summed over result lists and suggest k = 60 (docs).

```python
def rrf(rankings, k=60):                 # rankings: list of ordered doc-id lists
    score = defaultdict(float)
    for ranking in rankings:             # BM25 list, dense list, ...
        for rank, doc in enumerate(ranking, start=1):
            score[doc] += 1 / (k + rank)
    return sorted(score, key=score.get, reverse=True)
```

Rerankers and their latency. A cross-encoder reads query and chunk together and scores the pair ([Nogueira and Cho, 2019](https://arxiv.org/abs/1901.04085); paper), so cost grows linearly with candidates and cannot be precomputed. BEIR reports that rerankers and late-interaction models were the best zero-shot on average but at high computational cost. Anthropic found reranking took the top-20 failure rate from 2.9% to 1.9% and notes it adds a small latency because it is an extra runtime step, though chunks are scored in parallel (vendor). I have no vendor-neutral latency number: measure rerank time at your candidate count (for example 50, 100, 150) on your hardware or provider, and set the candidate count from the latency budget.

Query rewriting and multi-hop. Raw user text is often a poor query. Rewrite follow-ups into standalone questions, expand with multiple queries, or generate a hypothetical answer to embed ([HyDE](https://arxiv.org/abs/2212.10496); paper). [Rewrite-Retrieve-Read](https://arxiv.org/abs/2305.14283) (paper) trains a small rewriter against the reader's feedback. Each rewrite is an extra model call and can drift from intent, so log the rewritten query. Multi-hop questions need retrieval that depends on earlier answers: [IRCoT](https://arxiv.org/abs/2212.10509) (paper) interleaves retrieval with reasoning steps and reports up to 21 points better retrieval and up to 15 points better QA on four multi-hop datasets. An agent with a search tool does this natively (5.6.3); the cost is steps, so cap them.

Tables, PDFs and OCR. Plain text extraction destroys tables and reading order. Layout analysis plus table-structure recognition ([Docling](https://arxiv.org/abs/2408.09869); technical report) recovers them; serialize each table as rows with the header repeated, and keep page and region for citations. For visually rich pages, [ColPali](https://arxiv.org/abs/2407.01449) (paper) embeds page images directly with late interaction and reports large gains over text-extraction pipelines on its ViDoRe benchmark. OCR errors become silent retrieval misses (a mangled part number matches nothing in BM25), so evaluate parsing separately and sample extracted text by hand.

ACL-aware retrieval: pre-filter versus post-filter. Post-filtering means retrieve top-k, then drop what the user may not see. It fails twice: users with narrow access get starved results, and the unfiltered result set exists in the pipeline. The starvation is documented for approximate indexes: the [pgvector README](https://github.com/pgvector/pgvector#filtering) says filtering is applied after the index scan, so with a condition matching 10% of rows and the default `hnsw.ef_search` of 40, only 4 rows match on average (docs). Pre-filtering means the permission predicate is part of the index query. Use the engine's filtered search, a partition or namespace per tenant (pgvector suggests list partitioning for tenant isolation), and iterative scans where available (pgvector 0.8.0+). Derive the principal's group set server-side from the session, never from the model, and for sensitive sources re-check the source system at read time because permissions change faster than indexes (my inference). See 5.11.2 for tenant scoping.

Freshness and incremental indexing. Give each chunk a stable key (doc id, chunk index), a content hash and a document version; re-embed only chunks whose hash changed. Propagate deletes as tombstones to the vector index, the BM25 index, caches and summaries (5.10.3). Update both indexes together or hybrid fusion will disagree. Choose event-driven updates (webhooks, change data capture) for fast-moving sources and scheduled crawls for slow ones, and track index lag (source modified time to searchable time) as a p95 metric (all my inference). If lag cannot be bounded, the agentic grep route in 5.6.3 is the honest alternative.

Metrics.

| Metric | Measures | Use |
|---|---|---|
| recall@k | Share of the relevant items found in the top k | Retriever and context-assembly ceiling; the reader cannot use what is absent |
| MRR | Mean of 1/rank of the first relevant result | Single-answer lookups |
| nDCG@k | Graded relevance with a log rank discount ([Järvelin and Kekäläinen, 2002](https://doi.org/10.1145/582415.582418); paper) | Ranking quality; BEIR reports nDCG@10 as its primary metric |
| Token-level IoU, precision, recall | Overlap between retrieved tokens and the gold excerpt | Chunking comparison ([Chroma, 2024](https://research.trychroma.com/evaluating-chunking)) |
| Faithfulness (groundedness) | Share of answer claims supported by the retrieved context | Generation hallucination |
| Context precision and recall, answer relevance | Retrieved context focus and coverage; whether the answer addresses the question | Reference-free scoring in [Ragas](https://arxiv.org/abs/2309.15217) (paper); LLM-judged, so validate against human labels |
| Citation precision and recall | Whether cited passages support the claim, and whether every claim has a citation | [ALCE](https://arxiv.org/abs/2305.14627) (paper); on ELI5 even the best models lacked complete citation support 50% of the time (2023) |

Build a retrieval eval set in this order (my recommendation, informed by the cited methods):

1. Sample real queries from logs and stratify: exact identifier, paraphrase, multi-hop, unanswerable, and permission-sensitive. Start with 100 to 200; a few hundred well-labelled queries beat thousands of noisy ones.
2. Label gold chunks or excerpts with a domain expert. Pool candidates from several retrievers (BM25, dense, hybrid) before labelling so the set is not biased toward your current system.
3. Add synthetic queries to cover the tail: generate a question from a chunk, filter weak ones with an LLM, as Chroma's evaluation does. They skew toward the chunk's wording, so keep real queries as the headline number.
4. Add negatives: questions with no answer in the corpus (the pipeline should abstain), and ACL cases that assert user B never retrieves user A's document. Treat any ACL leak as a failing test, not a metric.
5. Freeze and version the set; run it in CI on every chunking, embedding, fusion, reranker or prompt change. Report retrieval metrics (recall@k, nDCG) and end-task success separately, sliced by query type.
6. Calibrate any LLM judge: hand-label 50 to 100 outputs and report judge agreement before trusting faithfulness scores.

> **Interview angle:** "Answers are wrong; is it the retriever or the model?" Split the pipeline. Check recall@k of the gold chunk first: if it is absent from the context, fix parsing, chunking, hybrid fusion or the query; if present but ignored or unsupported, it is a generation problem (position, distractors, faithfulness), see 5.1. Then say what you would log per query: rewritten query, candidate ids and scores per stage, ACL filter applied, and the cited spans.

### 5.7 Memory: what it is and the taxonomy

Memory is durable state outside the model plus a policy for four things: what to write, when and who writes it, how to retrieve it, and how it ages out. Window content is working state; everything else needs a store.

#### 5.7.1 CoALA

The CoALA framework ([Sumers, Yao, Narasimhan, Griffiths, 2023](https://arxiv.org/abs/2309.02427); paper) defines a language agent as modular memory plus a structured action space plus a decision procedure run in a loop. Memory types:

| Type | Holds | Agent example |
|---|---|---|
| Working | Current goals, recent observations, intermediate reasoning | The context window |
| Procedural | How to act: rules, code, prompts, weights | CLAUDE.md rules, skills, an evolving system prompt |
| Semantic | Facts about the world or the user | User profile, product facts |
| Episodic | Past experience sequences | Prior task transcripts, conversation summaries, few-shot examples |

CoALA also splits actions into external (grounding: tools, environment, dialogue) and internal: retrieval (read long-term memory), reasoning (update working memory), and learning (write long-term memory). Useful framing: every memory system is defined by what it writes, when, where, and how it retrieves.

LangMem's docs give a practical mapping ([LangMem concepts](https://langchain-ai.github.io/langmem/concepts/conceptual_guide/)). Semantic memory is stored either as a profile (one schema'd document holding the latest state) or as a collection (unbounded records that need reconcile, update and delete logic). Episodic memory is past experiences as few-shot examples or summaries. Procedural memory is system behavior, evolved by prompt optimization. Over-extraction lowers precision and under-extraction lowers recall. Recall should combine similarity with importance and strength (recency and frequency), not cosine alone.

<figure class="diagram" data-diagram="memory-tiers"></figure>

### 5.8 Memory systems: mechanisms and numbers

Treat the accuracy numbers in this section as vendor-authored unless noted. 5.8.5 covers the public dispute.

#### 5.8.1 Generative Agents memory stream

Park et al. ([2023](https://arxiv.org/abs/2304.03442); paper) keep an append-only natural-language log of every observation. Retrieval score is the sum of three min-max-normalized terms, all weighted 1:

```python
score(m) = recency(m) + importance(m) + relevance(m, query)   # each in [0, 1], alpha = 1
recency    = 0.995 ** hours_since_last_access                  # exponential decay per game hour
importance = llm_rate_1_to_10(m)  # "brushing teeth" = 1 ... "breakup" = 10, scored once at write time
relevance  = cosine(embed(m), embed(query))
```

Top-ranked memories that fit the window go into the prompt. Reflection fires when the summed importance of recent events exceeds 150 (about two or three times a simulated day): the LLM generates questions from the 100 most recent records, retrieves evidence, writes higher-level insights and stores them back as memories. Ablations showed observation, planning and reflection each mattered for believability. Costs to note: an LLM call per memory for importance, more calls for reflection. Most memory-scoring schemes you will meet copy this template.

#### 5.8.2 MemGPT and Letta

MemGPT ([Packer et al., 2023](https://arxiv.org/abs/2310.08560); paper) treats the window like RAM. Main context holds read-only system instructions, a fixed-size read/write working-context block edited only through function calls, and a FIFO message queue whose first slot holds a recursive summary of evicted messages. External context is recall storage (the full message database) and archival storage (vector or graph database). The model pages data in and out via function calls; a queue manager evicts on memory-pressure warnings; `request_heartbeat=true` lets the model chain calls for multi-step retrieval. Reported results on Deep Memory Retrieval: GPT-4 from 32.1% to 92.5%, GPT-4 Turbo from 35.3% to 93.4%, GPT-3.5 from 38.7% to 66.9%. DMR questions refer to a single earlier session; Zep's authors argue LongMemEval is more demanding.

Letta today ([docs](https://docs.letta.com/guides/core-concepts/memory/context-hierarchy); vendor): memory blocks (label, description, value, character limit, pinned in context, editable by the agent or a sleep-time agent; recommended under 50k characters per block and under 20 blocks), archival memory (read/write vector store, roughly 300-token items, searched via a tool), files, and recall. Letta Code's MemFS moves toward git-backed file memory with background "dreaming" ([Letta docs](https://docs.letta.com/concepts/memfs); vendor), converging on the filesystem approach of Claude Code and Manus. Letta's framing: RAG is a tool for agent memory, not memory itself.

Cost model: every memory edit is an LLM function call on the hot path. The model decides what matters, which is flexible, and the typical failures are forgetting to save, saving too much, and clobbering blocks.

#### 5.8.3 Mem0

Mem0 ([Chhikara et al., Apr 2025](https://arxiv.org/abs/2504.19413); paper by the vendor) runs an extraction-and-reconciliation pipeline per message pair:

```python
def ingest(pair, convo_summary, last_msgs):
    facts = llm_extract(pair, convo_summary, last_msgs[-10:])          # candidate facts
    for f in facts:
        neighbors = vector_db.search(f, top_k=10)                      # similar existing memories
        op = llm_choose(f, neighbors)                                  # ADD | UPDATE | DELETE | NOOP
        apply(op, vector_db)
```

Mem0ᵍ stores entities as nodes and relations as labeled edges (Neo4j), with an LLM update-resolver that marks conflicting edges invalid rather than deleting them, preserving temporal reasoning.

LOCOMO results (LLM-as-judge score, authors' own runs with GPT-4o-mini; vendor-authored): Mem0 66.9%, Mem0ᵍ 68.4%, best RAG variant about 61%, Zep 66.0% as run by Mem0, OpenAI memory 52.9%, LangMem 58.1%, and full context 72.9%, the highest. Tokens per query: Mem0 about 1.8k, Mem0ᵍ about 3.6k, full context about 26k. p95 total latency: Mem0 1.44 s versus 17.1 s for full context (a 92% cut). The paper's headline is more than 90% token savings and 91% lower p95 latency, at roughly 6 points lower accuracy than full context. The honest reading: on short conversations (around 26k tokens), memory buys cost and latency, not accuracy.

#### 5.8.4 Zep and Graphiti

Zep ([Rasmussen et al., Jan 2025](https://arxiv.org/abs/2501.13956); paper by the vendor) builds a three-tier temporal knowledge graph:

- Episode subgraph: raw messages, text or JSON, non-lossy, bidirectionally indexed to the facts derived from them.
- Semantic entity subgraph: entities and fact edges, with entity resolution via embedding and full-text candidates followed by LLM dedupe.
- Community subgraph: clustered entity summaries, GraphRAG-style.

The model is bi-temporal: one timeline for when a fact was true and one for when it was ingested. Facts carry validity intervals, and a new contradicting fact invalidates the old edge instead of deleting it. Retrieval runs search (cosine, BM25, and breadth-first graph traversal), then reranking (RRF, MMR, episode-mentions, node distance, cross-encoder), then builds a context string of facts with date ranges and entity summaries.

Reported numbers (vendor-authored; the percentage changes below are relative, not percentage points): DMR 94.8% versus MemGPT's 93.4% with gpt-4-turbo, but the paper's own full-conversation baseline scored 94.4% there (98.0% versus Zep's 98.2% with gpt-4o-mini), and the authors themselves call DMR inadequate because conversations fit in context. On LongMemEval_s (histories around 115k tokens) with gpt-4o: full context 60.2%, 28.9 s, 115k tokens; Zep 71.2%, 2.58 s, 1.6k tokens (the paper reports an 18.5% relative accuracy gain; 71.2 over 60.2 computes to about 18.3%; latency about 91% lower). With gpt-4o-mini: 55.4% to 63.8% and 31.3 s to 3.2 s. The biggest gains were temporal reasoning (+38%) and multi-session (+31%); single-session-preference rose 184% for gpt-4o. There were regressions too: single-session-assistant fell 17.7% for gpt-4o. Memory systems can lose details that raw context keeps.

Operational costs: graph construction uses many async LLM calls. Mem0's paper reports Zep's graph took hours to become reliably searchable and stored over 600k tokens per conversation; Zep disputes the evaluation setup. Whatever the truth, treat ingestion latency and write amplification as first-class design questions.

Good fit: facts that change over time, enterprise data mixed with chat, audit questions such as "what did we believe on date X". Poor fit: simple preference recall, where a profile document suffices.

#### 5.8.5 The benchmark dispute

Zep published a rebuttal ([Is Mem0 Really SOTA in Agent Memory?](https://blog.getzep.com/lies-damn-lies-statistics-is-mem0-really-sota-in-agent-memory); vendor claim). It says Mem0 mis-implemented Zep (sequential search, wrong message-role handling), that correctly run Zep scores 75.14% plus or minus 0.17, above both Mem0 and the 72.9% full-context baseline, and that LoCoMo itself is flawed: conversations of only about 16-26k tokens fit in context, there are no temporal-update tests, one category is broken, and there are multimodal and speaker-attribution errors. Same benchmark, 66% or 75% for Zep depending on who ran it.

Lesson: memory-vendor benchmark numbers are marketing until reproduced on your data. The mandatory control is a full-context baseline. I have not run Mem0, Zep or Letta myself; every accuracy number here is vendor-reported or vendor-versus-vendor.

#### 5.8.6 Systems at a glance

| System | Structure | Write path | Read path | Temporal handling | Watch-outs |
|---|---|---|---|---|---|
| CLAUDE.md, memory tool, MEMORY.md | Plain files | Human or agent edits | Always-load, or agent reads | Manual | Unbounded growth; poisoning; no semantic search unless added |
| MemGPT/Letta | Core blocks, recall, archival | Agent function calls | Pinned blocks plus tool search | Weak (summaries) | Hot-path LLM cost; model forgets to write |
| Generative Agents stream | Append-only stream plus reflections | Every observation, LLM importance score | Recency, importance, relevance top-k | Recency decay 0.995 per hour | Per-memory LLM calls; no contradiction handling |
| Mem0 | Extracted fact store, optional graph | LLM ADD/UPDATE/DELETE/NOOP per fact | Vector, optional graph | Graph edge invalidation | Benchmark dispute; below full context at 26k tokens |
| Zep/Graphiti | Episode, entity, community graph, bi-temporal | Async LLM extraction and entity resolution | Cosine plus BM25 plus BFS, rerank | Native validity intervals | Ingest latency and cost; regressions on assistant-side detail |
| LangMem | Profiles, collections, prompt rules | Hot-path tools or background manager | Store search | LLM reconciliation | Primitives, not a product; Mem0 measured p95 search around 60 s in its harness |

> **Interview angle:** "Do I need a vector or graph memory?" Start with files and a pinned profile. Add extracted-fact vector memory when you need cross-session personalization at scale. Add a temporal graph only when facts change over time and queries are temporal or multi-hop. Always include a full-context baseline, because on short histories it can win on accuracy and loses only on cost and latency.

### 5.9 Isolate: sub-agents as context hygiene, and the counter-argument

Anthropic's multi-agent research system ([Jun 2025](https://www.anthropic.com/engineering/multi-agent-research-system); vendor, internal eval) used a lead (Opus 4) with parallel Sonnet 4 subagents and beat single-agent Opus 4 by 90.2% on their research eval. The mechanism they give: multi-agent systems work mainly because they help spend enough tokens. Token usage alone explained 80% of the variance on BrowseComp; tokens, tool calls and model choice together explained 95%. Cost: agents use about 4x chat tokens and multi-agent about 15x. It is only worth it for high-value, parallelizable, breadth-first work and is poor for tasks that need shared context or tight inter-agent dependencies, such as most coding. In Anthropic's context engineering post, subagents explore with tens of thousands of tokens and return 1-2k-token distilled summaries.

The counter-position ([Cognition, Jun 2025](https://cognition.ai/blog/dont-build-multi-agents); practitioner): share full agent traces, not just messages, because actions carry implicit decisions and conflicting decisions produce bad results. Default to a single-threaded linear agent and add a compression model if context overflows.

My synthesis, consistent with both and with Manus (which does instruction-only handoff for simple tasks and full-context sharing for complex ones): use sub-agents for read-heavy, independent, summarizable work (search, file exploration, log triage), and keep write and decision work in one context. Define the sub-agent's output schema. Pass full context only when the sub-agent must write to shared state. [Chapter 4](#chapter-4) develops the coordination side; Claude Code's Explore subagent, read-only and starting without CLAUDE.md to stay cheap, is the canonical example ([Chapter 10](#chapter-10)).

### 5.10 Memory lifecycle: writes, consolidation, forgetting

Design each of these explicitly. Most memory incidents are lifecycle bugs.

#### 5.10.1 Writes

- Who writes: hot path (the agent calls a memory tool during the conversation) or background (a job extracts after the session). Hot path is simple and the model decides what matters, but costs latency and tokens on every turn and sometimes forgets. Background keeps the conversation fast and allows heavier extraction, but lags. LangMem supports both; Mem0 is a background-style pipeline.
- What to write: extracted facts and decisions, not raw transcripts, wherever you can. Keep the transcript in cold storage for audit and rebuild.
- Write gating: do not persist content from untrusted tool output or documents as facts. Require policy, or human confirmation, for high-impact memories such as credentials, instructions and authority claims.
- Provenance on every record: source (user-stated, tool output, web, another user), timestamp, confidence, scope.

#### 5.10.2 Consolidation

Reconcile new facts against existing ones. Mem0's ADD/UPDATE/DELETE/NOOP step is the canonical pattern. Periodic consolidation (LangMem's background manager, Letta's sleep-time agents, Generative Agents' reflection) merges duplicates, resolves contradictions and promotes patterns to higher-level facts. Without it, a store accumulates clashing records and retrieval returns both sides of a change of mind.

#### 5.10.3 Forgetting

- Decay: recency weighting as in Generative Agents (0.995 per hour in that simulation) or TTLs by memory class.
- Supersede instead of overwrite when history matters (Zep and Mem0ᵍ invalidate edges), but keep a hard-delete path for erasure requests. Systems that invalidate rather than delete need an explicit cascade for GDPR and CCPA.
- Deletion cascades through every derived artifact: summaries, embeddings, graph edges, caches, backups, eval datasets. If you cannot enumerate them, you cannot honor a deletion request.
- Give users a "what do you remember" view and a forget button.

```python
def memory_write(session, content, source):
    # tenant and user come from the authenticated session, never from the model
    if source.trust == "untrusted" and looks_like_instruction(content):
        return reject("instructions from untrusted sources are not memorized")
    rec = Record(tenant=session.tenant_id, user=session.user_id, text=content,
                 source=source.kind, ts=now(), confidence=source.confidence,
                 ttl=TTL_BY_CLASS[classify(content)])
    existing = store.search(rec.text, filter={"tenant": rec.tenant, "user": rec.user}, k=10)
    return apply(llm_reconcile(rec, existing))     # ADD | UPDATE | DELETE | NOOP
```

#### 5.10.4 Evaluating memory

How to avoid being fooled:

1. Include a full-context baseline and an oracle.
2. Use benchmarks with histories longer than your window. [LongMemEval](https://arxiv.org/abs/2410.10813) (500 questions, five abilities including multi-session, temporal reasoning, knowledge update and abstention) uses roughly 115k-token histories. LoCoMo at about 26k tokens fits in context and has been criticized.
3. Use an LLM judge validated against humans and run multiple seeds (Mem0 reports standard deviation over 10 runs).
4. Report latency percentiles including ingestion-to-availability, tokens per query, and cost.
5. Build a domain eval from real traces: "should remember" probes, contradiction rate, staleness rate, injected-token overhead. See [Chapter 8](#chapter-8).

### 5.11 Multi-tenancy, cache side channels, and memory poisoning

A memory store is a persistent prompt-injection sink and a PII store. [Chapter 9](#chapter-9) covers injection defense in general; here is the memory-specific part.

#### 5.11.1 Provider-side cache isolation and the timing side channel

Provider caches are scoped: Anthropic isolates by organization always, and by workspace on the Claude API, Claude Platform on AWS and Foundry (organization only on Bedrock and Google-managed); OpenAI does not share across orgs or regions and recommends a separate `prompt_cache_key` per customer to prevent cache-hit probing.

The reason this matters is a paper: Gu et al. ([Auditing Prompt Caching in Language Model APIs, Feb 2025](https://arxiv.org/abs/2502.07776); paper, abstract read) exploit the fact that cached prompts return faster. If a cache is shared across users, an attacker can time requests to detect whether a candidate prefix was recently used by someone else. Their audit found global cache sharing in seven API providers, including OpenAI at the time, and also leaked architecture information (OpenAI's embedding model is a decoder-only Transformer). Providers have since added isolation per their docs; I could not verify what is exploitable today.

The staff-level takeaway: per-tenant cache scope is a security property. If you run your own gateway or vLLM prefix cache across tenants, you have this bug unless you partition or salt by tenant (the vLLM mechanism is my inference; check your version).

#### 5.11.2 Application-side isolation

My inference, standard multi-tenant design applied to memory:

1. Hard scoping in the storage layer. Every memory row, vector and graph edge carries tenant ID and user ID (plus agent ID and a scope such as user, team, org, global). Enforce with database row-level security or per-tenant namespaces, not by asking the LLM to filter.
2. Pre-filter before approximate nearest-neighbor search, or use a partitioned index. Post-filtering leaks through top-k starvation and timing.
3. Never let the model supply the tenant key. Derive it from the authenticated session inside the tool handler. The memory tool is client-side precisely so you enforce this, including path-traversal checks.
4. Provenance and trust labels on every record. Retrieved memories enter the prompt as data, not instructions.
5. PII minimization. Store extracted facts rather than raw transcripts when possible, encrypt at rest (ideally per-tenant keys), redact before embedding because embeddings leak content, and audit-log reads and writes.
6. Shared organizational memory needs ACL-aware retrieval, with document-level permissions mirrored into the index. This is one reason Claude Code avoids a persistent shared index.
7. If you add a semantic response cache, its key must include tenant, ACL scope, model and prompt version. One vendor blog (Actian, Nov 2026; simulated tenants, small sample, so illustrative) measured cross-tenant hits at 67.1% of all hits without filters. Do not semantically cache agent steps at all: a step's correct output depends on the whole trajectory and tool state ([Chapter 7](#chapter-7)).

#### 5.11.3 Memory poisoning

- MINJA ([Dong et al., Mar 2025](https://arxiv.org/abs/2503.03704); paper, abstract read): an attacker who can only query the agent injects malicious records into its memory bank via bridging steps and progressive shortening of an indication prompt, so later victim queries retrieve them. No direct write access to memory is needed.
- MemoryDojo ([Yang et al., Nov 2026](https://arxiv.org/abs/2611.09721); paper, abstract read): 155 multi-session trajectories in 4 domains against 5 memory systems. All evaluated systems were susceptible, with large variation by architecture.
- Context poisoning in the Breunig sense (5.1.2) is the in-window version of the same failure.

Mitigations, in order of leverage: isolate memory per user so one user's poison does not reach another; trust-tier retrieved memories (user-stated above tool-derived above web); filter and verify before persisting; do not memorize instructions found in untrusted content; TTL plus periodic audits; show users what is stored; and keep high-stakes policy in channels the agent cannot write (system prompt, hooks). Claude Code's docs say it plainly: memory is context, not enforcement.

> **Interview angle:** "How do you keep multi-tenant memory isolated, and what is the security risk of agent memory?" Tenant and user keys derived server-side and enforced in storage, pre-filtered before vector search, never model-supplied. Per-tenant encryption and minimal PII. Cache scope per tenant, citing the Gu et al. timing result. Memory as a persistent injection channel, citing MINJA and MemoryDojo, with provenance, write gating and deletion that cascades through derived artifacts.

### 5.12 Design checklist

Use this as a spoken checklist in a design interview.

1. Prefix. Static first, dynamic last; no timestamps or user IDs in the cached region; deterministic serialization; breakpoints at the end of each stable layer (tools, global system, org policy, user profile); stable tool list, masked or constrained instead of edited.
2. Budget. Know the per-step token growth. Set thresholds: clear tool results early, compact late (around 70% of the window, my rule of thumb), and an anti-thrash cap.
3. Offload. Big observations go to the filesystem or object store, with a compact pointer left in context. Compression should be restorable.
4. Retrieve just-in-time. Start with a small always-loaded file plus grep/glob/read or search tools. Add vector or hybrid retrieval when you can show the simple version failing on your eval. Under about 200k tokens, test prompt-stuffing with caching first.
5. Plan visibility. For long loops, keep the objective near the tail, appended not rewritten, and measure what it costs.
6. Isolate. Sub-agents for read-heavy, summarizable exploration with a defined output schema; one writer.
7. Memory tiers. Pinned profile (tiny, latest-state); extracted facts with metadata and embeddings; raw transcripts in cold storage. Background extraction, LLM reconcile, recency and importance scoring, TTLs.
8. Security. Tenant scoping in storage, pre-filtered search, provenance, write gating, per-tenant cache scope, deletion cascade, audit logs.
9. Observability. Per-run cache hit rate, tokens per step growth, cost per successful task, compaction count, memory retrieval hit and injection overhead, contradiction and staleness rates.
10. Evaluation. Full-context baseline, long-history benchmarks, domain probes built from real traces; reproduce vendor numbers before trusting them.

#### Consumer assistant, worked answer

"Design memory for a consumer assistant with cross-session personalization." Three tiers. One: a pinned profile block with a schema (name, preferences, constraints), tiny, always in context, latest-state. Two: extracted semantic and episodic facts in a store with embeddings and metadata (timestamp, source, confidence, scope), pre-filtered by user. Three: raw transcripts in cold storage for audit and rebuild. Write path: background extraction after sessions with Mem0-style ADD/UPDATE/DELETE/NOOP reconciliation and importance plus recency scoring. Read path: top-k with user pre-filter, dates included, inject only what is relevant. Add a forget UX and TTLs. Measure recall on held-out "should remember" probes, contradiction and staleness rates, injected-token overhead, and user-visible "creepy" rate, against a full-context baseline.

### 5.13 Numbers to remember

| Number | Meaning | Source and label |
|---|---|---|
| 100:1 | Average input to output tokens in Manus agent loops | [Manus, Jul 2025](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus); practitioner |
| About 50 | Typical tool calls per Manus task | Manus; practitioner |
| 10x | Cached versus uncached Sonnet input price in Manus's post ($0.30 vs $3 per MTok) | Manus; practitioner |
| 1.25x / 2x / 0.1x | Anthropic cache write (5 min), write (1 h), read multipliers | [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), 2026-11-29 |
| 1.25x / 2.5x / 0.1x | OpenAI GPT-5.6+ write (30 min), write (12 h), read | [OpenAI docs](https://developers.openai.com/api/docs/guides/prompt-caching), 2026-11-29 |
| 1.35x vs 2x; 2.15x vs 10x | One write plus one read vs two uncached; one write plus nine reads vs ten uncached | OpenAI docs |
| 4 breakpoints; 20-block lookback; 5 min TTL | Anthropic cache structure | Anthropic docs |
| About 7x | 50-step loop, 10k prefix, +2k per step (teaching price row): $8.85 uncached vs $1.26 cached input cost | This chapter; my arithmetic |
| More than 20%; below 56.1% | Mid-context accuracy drop (paper's wording); worse than closed-book at 20-30 docs in the worst case | [Liu et al. 2023](https://arxiv.org/abs/2307.03172); paper |
| About 1.5% | Gain from 20 to 50 retrieved docs (GPT-3.5) | Liu et al.; paper |
| 18 models; about 300 vs about 113k tokens | Chroma LongMemEval focused vs full | [Chroma, Jul 2025](https://research.trychroma.com/context-rot); research report |
| +29% / +39%; -84% | Context editing / plus memory tool on an agentic-search eval; token reduction on a separate 100-turn web search eval | [Anthropic, Sep 2025](https://claude.com/resources/articles/context-management); vendor claim |
| About 200k tokens | Below this, consider prompt-stuffing with caching | [Anthropic Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval); vendor |
| 5.7 / 3.7 / 2.9 / 1.9% | Top-20 retrieval failure: baseline / contextual embeddings / plus BM25 / plus rerank | Anthropic; vendor claim |
| $1.02 per M tokens | One-time cost to contextualize chunks | Anthropic; vendor |
| More than 60%; 65% / 39% | Long-context and RAG answers identical; Self-Route cost cut (Gemini-1.5-Pro / GPT-4o) | [Li et al. 2024](https://arxiv.org/abs/2407.16833); paper |
| 4x / 15x; +90.2%; 80% / 95% | Agent vs chat tokens; multi-agent vs chat; gain; variance explained by tokens / by three factors | [Anthropic, Jun 2025](https://www.anthropic.com/engineering/multi-agent-research-system); vendor |
| 1-2k tokens | Typical sub-agent summary returned to the lead | Anthropic context engineering post; vendor |
| 0.995; alpha = 1; 150; 1-10 | Recency decay per hour; weights; reflection trigger (sum of importance); importance scale | [Park et al. 2023](https://arxiv.org/abs/2304.03442); paper |
| 92.5% / 93.4% | MemGPT DMR with GPT-4 / GPT-4 Turbo (vs 32.1% / 35.3%) | [Packer et al. 2023](https://arxiv.org/abs/2310.08560); paper |
| 66.9 / 68.4 / 72.9 / about 61% | LOCOMO judge score: Mem0 / Mem0ᵍ / full context / best RAG | [Mem0 paper](https://arxiv.org/abs/2504.19413); vendor-authored |
| 1.8k vs 26k tokens; 1.44 s vs 17.1 s | Mem0 vs full context, query tokens and p95 latency | Mem0 paper; vendor-authored |
| 75.14% plus or minus 0.17 | Zep's corrected LOCOMO score (disputes Mem0's 66%) | Zep blog; vendor claim |
| 71.2% vs 60.2%; 2.58 s vs 28.9 s; 1.6k vs 115k | Zep vs full context on LongMemEval_s, gpt-4o | [Zep paper](https://arxiv.org/abs/2501.13956); vendor-authored |
| 200 lines / 25 KB | Claude Code MEMORY.md auto-load cap; CLAUDE.md target under 200 lines | [Claude Code docs](https://code.claude.com/docs/en/memory) |
| 7 providers | Audit found global prompt-cache sharing across users, including OpenAI at the time | [Gu et al. 2025](https://arxiv.org/abs/2502.07776); paper |

### 5.14 Common mistakes

- Treating the context window size as the budget. Quality, cost and latency degrade long before the limit.
- Putting a timestamp, request ID or user ID at the top of the system prompt and then wondering why the hit rate is near zero.
- Editing the tool list per step to "focus" the model. It busts the cache and leaves history pointing at tools that vanished.
- Summarizing every few turns. Each summary resets the cache and compounds loss; compact rarely and at large thresholds.
- Irreversible compression of observations. If you cannot restore it, you bet on what will matter later.
- Hiding failures from the model. Keep grounded errors until resolved.
- Reaching for a vector database or graph first, without a full-context baseline or a grep-based baseline.
- Trusting vendor memory benchmarks, or benchmarks whose histories fit in the window.
- Letting the model pass the tenant ID, or post-filtering vector results by tenant.
- Persisting instructions found in tool output or web pages as memories.
- Sharing a prefix cache across tenants in a self-hosted gateway.
- Deleting the raw record on an erasure request while the summary, embedding, graph edge and backup survive.
- Using multi-agent parallelism for tightly coupled write work, then losing shared decisions.

### 5.15 Self-checks

<details><summary>Your agent has a 10k-token static prefix and appends 2k tokens per step for 50 steps. Roughly how much cheaper is cached input than uncached, and what does caching not fix?</summary>
Step i sends S0 + d·(i-1) tokens, so uncached input is N·S0 + d·N(N-1)/2 = 50·10k + 2k·1,225 = 2.95M tokens. Cached, you write 10k + 49·2k = 108k tokens at 1.25x and read 2.842M at 0.1x. With the teaching price row ($3/M input) that is $8.85 versus $0.405 + $0.853 = $1.26, around 7x cheaper (my arithmetic). Caching fixes cost and time to first token. It does not fix quality: the last call sends about 108k tokens, which is in context-rot territory, so you still need clearing, compaction, or isolation.
</details>

<details><summary>Hit rate fell from 85% to 20% after a deploy. List what you check.</summary>
A dynamic string leaked into the prefix (timestamp, user ID), the tool list or its order changed (tools come first, so everything after misses), the system prompt was edited, the effort or thinking config or tool_choice changed, non-deterministic serialization crept in, compaction or truncation now rewrites history, the model changed, TTL is shorter than the step cadence, or on older OpenAI models traffic fragmented across keys above about 15 requests per minute. Compare cache_creation and cache_read tokens per request and diff the rendered prompt bytes between two consecutive requests.
</details>

<details><summary>Why does Manus mask tool logits instead of removing tools, and what is the hosted-API equivalent?</summary>
Tool definitions are at the front of the prefix, so adding or removing them invalidates the cache for everything after, and earlier turns would reference tools that no longer exist, causing hallucinated or malformed calls. Manus keeps the action space fixed and constrains decoding with a state machine and prefilled tool-call prefixes, using consistent name prefixes such as browser_ and shell_. On hosted APIs, use tool_choice or allowed-tools lists where offered, return a structured "unavailable in this state" error, or use deferred loading that appends definitions.
</details>

<details><summary>When would you choose agentic grep/glob search over vector RAG, and when the reverse?</summary>
Grep and glob when names and paths carry signal (code), the corpus changes often, you cannot tolerate stale indexes or ACL-mirroring complexity, and the model is strong enough to plan searches. Accept slower multi-step exploration and the need for good tool design and a step budget. Vector or hybrid RAG for huge unstructured corpora, fuzzy semantic queries, and single-shot latency budgets; hybrid BM25, contextual embeddings and reranking cut top-20 retrieval failures by 67% in Anthropic's study (vendor claim). Often the answer is a hybrid: small always-loaded file, agentic exploration, and a semantic search tool.
</details>

<details><summary>A vendor says its memory layer beats full context by 20 points. What do you ask?</summary>
Who ran the benchmark and were the competitors configured correctly (the Mem0 versus Zep dispute shows 66% versus 75% for the same system on the same benchmark)? Do the histories exceed the window (LoCoMo at about 26k tokens fits; LongMemEval at about 115k does not)? Is there a full-context baseline and an oracle? Which categories regress (Zep lost 17.7% on single-session-assistant)? What are ingestion-to-availability latency, write amplification and cost? Then reproduce it on a sample of your own traces.
</details>

<details><summary>Name the three CoALA long-term memory types and give an agent example of each.</summary>
Procedural: how to act, such as CLAUDE.md rules, skills or an evolving system prompt. Semantic: facts, such as a user profile or product knowledge. Episodic: past experience, such as prior task transcripts, summaries, or stored few-shot examples. Working memory is the current context window.
</details>

<details><summary>How can an attacker who has no write access to your memory store still poison it, and how do you limit damage?</summary>
MINJA shows query-only injection: crafted interactions cause the agent itself to write malicious records that are later retrieved for other queries. MemoryDojo found all five tested memory systems susceptible. Limit damage with per-user memory isolation so poison does not cross users, provenance and trust tiers for retrieved content, write gating (do not memorize instructions from untrusted content), TTLs and audits, user-visible memory, and keeping high-stakes policy in channels the agent cannot write.
</details>

<details><summary>Why is per-tenant cache scope a security property, and what do you do if you self-host?</summary>
Cached prompts return faster, so if a prefix cache is shared across users, timing reveals whether someone else recently sent a candidate prefix. Gu et al. found global sharing in seven providers (including OpenAI at the time). In a self-hosted gateway or vLLM prefix cache, partition or salt by tenant, and do not share prefixes that contain tenant-specific content. Managed providers scope by organization (and workspace on some), and OpenAI recommends a separate prompt_cache_key per customer.
</details>

<details><summary>A user with access to 10% of the corpus gets thin or empty results from your vector search, and security asks whether post-filtering is acceptable. What do you say?</summary>
Post-filtering retrieves the global top-k and then drops chunks the user cannot see. With approximate indexes this starves narrow-access users (pgvector's README: a condition matching 10% of rows with ef_search 40 yields about 4 matching rows on average) and means unauthorized content is in the pipeline. Use pre-filtering: the permission predicate or a tenant partition is part of the index query, with iterative scans where supported. Derive the principal server-side, re-check the source system for sensitive data, and keep an ACL leak test in the eval set.
</details>

<details><summary>You must swap the embedding model next quarter. How do you do it without an outage or a quality regression?</summary>
Vectors from different models are not comparable, so build a shadow index: store model version per chunk, keep raw text and hashes, dual-write new documents, backfill, replay the frozen eval set against both indexes (recall@k, nDCG, end-task success, ACL tests), cut over, and keep the old index for rollback. Cost is corpus tokens times the new price plus index build. A learned query adapter can defer the full re-embed (Drift-Adapter reports 95-99% of recall recovered, single-author preprint), but verify it on your corpus first.
</details>
