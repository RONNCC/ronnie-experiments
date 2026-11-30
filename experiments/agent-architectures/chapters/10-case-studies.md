# Part IV — Proof and practice

## 10. Case studies: how real agents are built

Every earlier chapter taught a mechanism. This one shows how real teams combined those mechanisms under cost, latency, safety, and organizational pressure. In a staff-level interview, the strongest answers cite a real system, say why it chose what it chose, and name the tradeoff it accepted. This chapter gives you fourteen such systems and one framework to compare them.

Read the evidence labels. Product facts in this field drift monthly, and most numbers below come from the vendor that built the system.

- **[official post]**: first-party engineering or product blog, read for this book.
- **[docs]**: first-party product documentation.
- **[talk/interview]**: an interview or talk, usually read as a published summary.
- **[paper]**: arXiv or peer-reviewed.
- **[vendor claim]**: a marketing or self-reported number, not independently verified.
- **[my inference]**: the author's reading, not stated by the source.

Where a source was not opened or the internals are not public, this chapter says "unknown" instead of guessing. Re-verify any number before quoting it as current.

### 10.1 The ten-axis design framework

Every system in this chapter is a set of answers to the same ten questions. Use them as the skeleton for any whiteboard answer: for the product in front of you, say where it sits on each axis and why.

| # | Axis | The two poles | Where the case studies sit |
|---|------|---------------|-----------------------------|
| 1 | Control flow | Model-driven loop vs code-driven pipeline | Claude Code, Codex, Devin, Manus: loop. Intercom Fin: fixed five-phase pipeline. Decagon, Sierra: hybrid (natural-language procedures plus code guardrails). Harvey playbook review: pipeline in v1, orchestrator-workers in v2. |
| 2 | Agent count | Single thread vs orchestrator plus parallel workers | Claude Code and Devin: mostly single thread. Anthropic Research, Harvey playbook, Cursor swarm: parallel workers. |
| 3 | Where context lives | In the window vs on a filesystem or external memory | Manus: filesystem as context. Anthropic Research: plan saved to memory. Cursor swarm: shared Field Guide. Claude Code: CLAUDE.md and auto-memory. |
| 4 | Retrieval | Agentic grep vs embeddings vs both | Claude Code: glob and grep. Cursor: grep plus its own embedding model. Perplexity: own web index, now composed in code. |
| 5 | Execution environment | User machine vs per-task cloud VM vs CI runner | Claude Code: local. Codex, Devin, Cursor cloud agents, Manus: cloud sandbox or VM. Copilot: Actions runner or cloud sandbox. |
| 6 | Autonomy and permissions | Ask everything vs classifier vs sandbox-only | Claude Code permission modes. Copilot firewall plus one PR per task. Replit: deliberately not fully autonomous. |
| 7 | Model strategy | One frontier model vs constellation vs own post-trained model | Sierra 15+ models. Decagon fine-tunes. Intercom Apex. Cursor Composer. Harvey routing. |
| 8 | Durability | Process-local loop vs durable workflow engine | Replit and Cursor cloud agents on Temporal. Anthropic: checkpoints and rainbow deploys. |
| 9 | Verification | Self-claim vs executable check vs independent reviewer | Codex: test logs and citations. Claude Code: Stop hook and fresh-subagent review. Replit: verifier agent. Sierra: supervisors. |
| 10 | Evaluation | Static golden set vs end-state vs simulation and online | Anthropic: about 20 queries and an LLM judge. Sierra: pass^k and simulations. Harvey: eval gates. Cursor: offline bench plus online A/B. |

Two contradictions in the evidence are worth memorizing, because interviewers like them.

1. **"Don't build multi-agents" vs a multi-agent system that won by 90.2%.** Cognition published [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents) on 2025-06-12. Anthropic published its [multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) on 2025-06-13. They are not in conflict once you split by task class: Anthropic's subagents are parallel readers compressing information, Cognition's worry is parallel writers making conflicting implicit decisions. Anthropic itself says most coding tasks involve fewer truly parallelizable pieces than research and that agents are not yet good at delegating to each other. Cursor's and Harvey's later systems show the middle path: parallel workers with explicit ownership, isolation, and a reconciler.
2. **"Grep beats RAG" vs "semantic search adds 12.5%."** Claude Code's team prefers agentic search for staleness and permissions reasons. Cursor measured +12.5% answer accuracy on average from its own embedding model (an internal benchmark), with the code-retention gain growing from 0.3% overall to 2.6% on repositories of 1,000 or more files, and still uses grep heavily. Different harnesses, different scale, same conclusion: combine them when scale demands it.

> **Interview angle:** When asked to design any agent product, spend the first two minutes walking these ten axes out loud, then say which two matter most for this product. Most weak answers pick a pattern (ReAct, multi-agent) before establishing the environment, the verification story, and the failure budget.

### 10.2 Claude Code

**Evidence:** [docs] from [how it works](https://code.claude.com/docs/en/how-claude-code-works.md), [best practices](https://code.claude.com/docs/en/best-practices.md), [subagents](https://code.claude.com/docs/en/sub-agents.md), and [permission modes](https://code.claude.com/docs/en/permission-modes.md), read November 2026. Plus [talk/interview] the [Pragmatic Engineer interview summary with Boris Cherny](https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny) (2026-03-04; the published summary, not the transcript).

#### Architecture sketch

```text
user prompt --> [ONE main agent loop: gather context -> act -> verify -> repeat]
                   |  tools: file ops, glob/grep search, shell/git, web, code-intel (LSP),
                   |         Agent/subagent, AskUser, Task* (todo list)
                   |  context: system prompt + CLAUDE.md + auto-memory (first 200 lines / 25KB)
                   |           + skills (descriptions only until used) + MCP (tool names deferred)
                   |
                   +--> Subagent (own context window, tools, model) --> returns a SUMMARY only
                   +--> Hooks (deterministic: PreToolUse, PostToolUse, Stop...) can block or redirect
                   +--> Permission layer (mode + allow/deny rules + sandbox) gates every tool call
                   +--> Auto-compaction when context fills: summary replaces history

sessions persisted as JSONL under ~/.claude/projects/ --> resume / fork / rewind (file checkpoints)
```

#### Key decisions and why

- **One main loop and agentic search with no vector index.** Cherny wrote that early versions used RAG plus a local vector database, but that agentic search "generally works better. It is also simpler and doesn't have the same issues around security, privacy, staleness, and reliability" ([Cherny on X](https://x.com/bcherny/status/2017824286489383315), [talk/interview]; one public post). The Pragmatic Engineer summary describes the search as "just glob and grep" and says local vector databases and recursive model-based indexing all had downsides (stale indexes, permission complexity). This is an operational argument, not a claim that grep wins on accuracy everywhere.
- **Subagents exist for context hygiene, not parallel authorship.** The docs say to use a subagent "when a side task would flood your main conversation with search results, logs, or file contents you won't reference again: the subagent does that work in its own context and returns only the summary" [docs]. Built-ins: Explore (read-only, write and edit denied, starts without CLAUDE.md to stay cheap), Plan (read-only research for plan mode), and general-purpose (all tools). Subagents save context, not tokens: they send their own requests against the same usage limits.
- **Deterministic enforcement vs probabilistic instructions.** The best-practices page organizes everything around this split. CLAUDE.md, prompts, and skills are requests. Hooks, deny rules, the sandbox, and managed settings are enforced by the harness. The docs' own rule of thumb: if you keep adding emphasis to a CLAUDE.md line and the model still misses it, the line belongs in a hook. A Stop hook can exit with code 2 to block the turn from ending and feed stderr back; after eight blocks in a row with no tool call between them, the harness overrides the next block, and the cap is configurable [docs]. That cap is an anti-livelock guard.
- **Permission modes as a trust ladder** [docs]: default (manual approval) to acceptEdits to plan (read-only until the plan is approved) to auto (a classifier model reviews actions in the background; the built-in start mode in the terminal and VS Code from v2.1.283) to dontAsk (allowlist only, for CI) to bypassPermissions (only in isolated containers or VMs). Deny rules apply in every mode, including bypass, and some actions are never auto-approved in any mode.
- **Compaction is lossy by design.** The docs say the summary keeps requests and key code snippets but detailed early instructions may be lost. If one huge output refills the context after every summary, Claude Code stops auto-compacting after a few attempts and errors instead of looping. Rewind covers file changes only, not remote side effects [docs]. Persistent rules therefore belong in files that reload, not in conversation.
- **Task list as attention steering.** Task create, update, and list tools replace the older TodoWrite on supported models [docs]. This is the same idea Manus calls recitation (see the Manus section below).
- **Reviewer separated from author.** `/code-review` runs the diff in a fresh subagent that never saw the authoring conversation, so it is not swayed by the reasoning that produced the code. The docs also warn that a reviewer told to find problems will always find something, so tell it to skip style [docs].
- **Parallelism lives at the human and session layer.** Cherny reportedly runs about five parallel checkouts, claims 20 to 30 PRs a day, and uses plan mode first [talk/interview, secondhand]. Agent teams and background agents are documented as opt-in features.

#### Numbers

CLAUDE.md guidance under 200 lines; a warning when subagent descriptions combined exceed 15,000 tokens; Stop-hook block cap of 8 [all docs]. The sources I read gave no benchmark numbers for the loop itself.

#### Interview lessons

1. The product is the harness around the model: tools, context management, permissions, verification. [my inference] The loop itself is small next to that harness.
2. Use enforcement (hooks, sandbox, deny rules) for rules with no exceptions; use prompts where judgment helps.
3. Simplicity wins until it does not. "Grep over RAG" is an argument about staleness and permissions, not about accuracy at all scales.

### 10.3 OpenAI Codex (cloud agent) and AGENTS.md

**Evidence:** [official post] [Introducing Codex](https://openai.com/index/introducing-codex/) (2025-05-16; the page now carries a banner that the launch post is outdated). I read it in full. Scores in its charts were not extractable as text.

#### Architecture sketch

```text
ChatGPT sidebar / CLI --> task (Code | Ask) --> NEW isolated cloud sandbox per task, repo preloaded
   agent = codex-1 (o3 variant, RL-trained on real coding tasks; benchmarked at 192k max context)
   loop: read/edit files, run tests/linters/typecheckers until pass --> commit in sandbox
   output: diff + terminal-log and file-line CITATIONS --> user reviews --> GitHub PR or pull local
   guidance: AGENTS.md anywhere in the container (scope = its directory tree; deeper file wins;
             direct prompt beats AGENTS.md)
```

#### Key decisions and why

- **One task, one sandbox, many in parallel.** Tasks typically take 1 to 30 minutes [official post]. Async delegation is the product thesis. The post's claim that this will become the default way engineers produce code is a vendor opinion.
- **RL on the actual harness.** codex-1 was trained "using reinforcement learning on real-world coding tasks" to mirror human style and PR preferences and to iteratively run tests until they pass [official post]. OpenAI claims strong results even without AGENTS.md or custom scaffolding [vendor claim]. The lesson for builders: for a lab, the harness and the trained policy are co-designed.
- **Verifiability as a safety feature.** Outputs cite terminal logs and test results, and the agent is meant to say when tests fail or it is unsure.
- **Execution safety at launch.** Internet was disabled during the agent phase; only the repo and setup-script-installed dependencies were available. A 2025-06-03 update added optional internet access [official post].
- **The system prompt is public** in the appendix: do not create branches, commit your work, leave a clean worktree, run all checks from AGENTS.md, add citations. Harness conventions live in the prompt and the trained policy together.
- **AGENTS.md** scopes to a directory tree, deeper files take precedence, and a direct user or developer prompt overrides it. Claude Code docs say it can read an AGENTS.md in place of CLAUDE.md, a de-facto convergence on a repo-level config standard.
- **Admitted limits at launch:** no image input, no mid-task course correction, and remote delegation is slower than interactive editing.

#### Numbers

codex-mini-latest priced at $1.50 per million input tokens and $6 per million output, with a 75% prompt-caching discount; SWE-bench Verified run excluded 23 non-runnable samples at 192k context [official post, 2025-05-16].

#### Interview lessons

The environment is the product. Evidence the user can audit (logs, citations) beats "trust me." A repo-level instructions file is the cheapest durable memory a coding agent has.

### 10.4 OpenAI Deep Research

**Evidence:** [official post] [Introducing deep research](https://openai.com/index/introducing-deep-research/) (2025-02-02, updated through 2026-02-10), read in full. Internals beyond the post are unknown to me; I did not open a system card.

#### Architecture sketch

This is notably not an orchestrator-workers system as far as the post says.

```text
prompt (+ files) --> ONE model (o3 variant tuned for browsing + Python), trained END-TO-END with RL
   loop: plan multi-step trajectory --> browse / read PDFs / run Python / plot
         --> backtrack and react --> cite specific passages
   5 to 30 minutes; sidebar shows steps and sources; final cited report in chat
   2026-02 update: MCP and app connectors, restrict to trusted sites, interrupt and steer mid-run
```

#### Key decisions and why

- **Train the behavior; do not script it.** The model was "trained on real-world tasks requiring browser and Python tool use, using the same reinforcement learning methods behind OpenAI o1" [official post]. Anthropic's research system (next section) is the opposite bet on where the intelligence lives: prompt-engineered orchestration around a general model.
- **Compute is the lever.** The post reports that pass rate rises with more browsing and thinking. Anthropic's finding that token usage explains 80% of BrowseComp variance tells the same story.
- **Failure modes admitted:** hallucination, distinguishing authoritative sources from rumor, and weak confidence calibration.

#### Numbers [vendor claim, Feb 2025]

Humanity's Last Exam 26.6% (o1 9.1%, o3-mini high 13.0%, GPT-4o 3.3%; deep research ran with browsing and Python tools); GAIA average 67.36% pass@1 and 72.57% cons@64 (previous best 63.64%); sites leaking GAIA answers were blocked. Query quotas after the 2025-04-24 update (Plus, Team, Enterprise, Edu 25 per month; Pro 250; Free 5, then a lighter o4-mini variant) are a direct signal of how expensive long-running agent runs are. The launch quota was 100 per month for Pro.

#### Interview lessons

One trained long-horizon policy is simpler to serve than an orchestration graph but harder to iterate on, since each change needs RL infrastructure. Quotas expose true agent cost.

### 10.5 Anthropic Research (multi-agent research system)

**Evidence:** [official post] [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (2025-06-13), read in full. This is the best primary source on orchestrator-workers in practice. See [Chapter 4](#chapter-4) for the pattern itself.

#### Architecture sketch

```text
user query
   v
LeadResearcher (extended thinking) -- saves plan to external Memory (context > 200k gets truncated)
   |  spawns 3-5 Subagents in PARALLEL, each with: objective, output format, tool guidance, boundaries
   v
Subagent i: search tools (3+ tool calls in parallel), interleaved thinking to judge results
   v  returns condensed findings (large artifacts go to the filesystem, lead gets references)
Lead decides: more subagents? refine strategy?  (loop; subagents are SYNCHRONOUS today)
   v
CitationAgent: maps claims in the report to exact source locations
   v
final cited report
```

#### Key decisions and why

- **Compression through parallel context windows.** "The essence of search is compression," and subagents each work in their own window [official post].
- **The orchestrator must be taught to delegate.** A vague brief like "research the semiconductor shortage" produced duplicated work, with one subagent exploring the 2021 auto chip crisis and two covering the same 2025 supply chains. Every brief needs an objective, an output format, tool and source guidance, and task boundaries.
- **Effort-scaling rules in the prompt**, because agents misjudge effort. Simple fact-finding: 1 agent, 3 to 10 tool calls. Comparisons: 2 to 4 subagents, 10 to 15 calls each. Complex research: more than 10 subagents. Early failures included 50 subagents for a simple query and endless searching for sources that did not exist.
- **Tool descriptions are an interface.** A tool-testing agent rewrote flawed MCP tool descriptions, and later agents finished tasks 40% faster.
- **Start wide, then narrow.** Agents default to over-specific queries.
- **Artifacts on a filesystem** avoid the "game of telephone" where each hop summarizes and loses fidelity.
- **Durable execution.** The system cannot restart from scratch on error; it resumes from checkpoints, tells the model when a tool fails so it can adapt, and uses rainbow deployments so long-running agents are not broken by a new release. See [Chapter 7](#chapter-7).
- **Synchronous subagents are a known bottleneck:** the lead cannot steer, and the slowest subagent blocks everyone. Asynchronous execution is listed as future work because of state consistency and error propagation costs.
- **Evaluation.** Start with about 20 representative queries. A single LLM-judge call (0.0 to 1.0 plus pass/fail on factual accuracy, citation accuracy, completeness, source quality, tool efficiency) beat multi-judge setups. Humans still catch SEO-farm bias. For agents that mutate state, grade the end state at checkpoints rather than every turn. See [Chapter 8](#chapter-8).
- **Production tracing** monitors decision patterns and interaction structure without reading conversation contents, for privacy.

#### Numbers [official post, vendor claim, 2025-06-13]

| Number | Meaning |
|---|---|
| 90.2% | Multi-agent (Opus 4 lead, Sonnet 4 subagents) beat single-agent Opus 4 on Anthropic's internal research eval |
| 80% / 95% | Share of BrowseComp variance explained by token usage alone / by tokens plus tool calls plus model choice |
| about 4x / about 15x | Tokens used by an agent / by a multi-agent system, relative to the same chat baseline (both figures are from this one post) |
| up to 90% | Research time cut by parallel subagents and parallel tool calls on complex queries |
| 40% | Task-time reduction after an agent rewrote tool descriptions |
| 30% to 80% | Success swing from prompt tweaks on small test sets, which is why 20 queries is enough to start |

Upgrading to Sonnet 4 gave a larger gain than doubling the token budget on Sonnet 3.7. Do not mix baselines: 4x and 15x are both measured against chat. The 3-10x figure for multi-agent versus a single agent comes from Anthropic's January 2026 post, not this one.

#### Interview lessons

Multi-agent means buying more tokens in parallel contexts. It pays when task value far exceeds a roughly 15x token bill (versus chat), the work is parallelizable, and the information exceeds one window. The post itself says most coding tasks have fewer parallelizable pieces than research. Also check your single-agent baseline first: multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks) [paper: Google scaling study, see Chapter 4].

### 10.6 Cursor

**Evidence:** [official post] Cursor blogs: [Instant Apply](https://cursor.com/blog/instant-apply) (2024-05-14), [Composer](https://cursor.com/blog/composer) (2025-10-29), [semantic search](https://cursor.com/blog/semsearch) (2025-11-06), [cloud agent lessons](https://cursor.com/blog/cloud-agent-lessons) (2026-06-02), and [agent swarms and model economics](https://cursor.com/blog/agent-swarm-model-economics) (2026-07-20; I read roughly the first 300 of 461 lines). Cursor also published [Scaling long-running autonomous coding](https://cursor.com/blog/scaling-agents) (2026-01-14).

#### Architecture sketch

```text
IDE agent (Cursor harness): tools = read/edit files, grep, SEMANTIC SEARCH (own embedding model), terminal
   models = frontier models OR Composer (own MoE, RL-trained inside the real harness)
   cheap specialists: Tab completion; fast-apply (2024)

Cloud / background agents:
   per-agent VM (full dev env, browser for computer use)
   agent loop runs in TEMPORAL; append-only conversation store streamed to clients

Swarm (research-grade):
   planners (smart model) --delegate--> workers (cheap fast model)
   custom version control, reconcilers, merge agent, review "lenses"
```

#### Key decisions and why

1. **Plan vs apply split (2024).** A frontier model plans the edit in chat; a fine-tuned Llama-3-70b rewrites the whole file. Cursor's reason for rewriting rather than emitting diffs: diffs make the model think in fewer tokens, are out-of-distribution, and need line numbers that models count badly. Its best diff format (search and replace) only worked well with Opus [official post].
2. **Speculative edits.** Use the original file as a deterministic draft instead of a draft model. Reported speed: about 1,000 tokens per second on a 70B model, roughly 13x over vanilla inference [official post]. Evaluation used about 450 full-file edits graded by Claude 3 Opus, an acknowledged grader bias. Counterpoint: Cognition noted in June 2025 that apply models were common in 2024 but that today edit decisions and application are more often one model in one action, because the small model misread ambiguity. Treat apply models as a latency and accuracy workaround for one model generation. I have not verified what the current Cursor agent does.
3. **Composer.** A mixture-of-experts model RL-trained with the production tool set (search, edit, terminal) in hundreds of thousands of concurrent sandboxed environments, reusing the background-agent VM infrastructure. The reward favors efficient tool use, parallelism, and fewer unevidenced claims; it learned to fix linter errors and write tests unprompted. Cursor claims frontier-level coding at about four times the generation speed of similar models, and concedes the best frontier models still beat it on its own benchmark [vendor claim].
4. **Semantic search plus grep.** Cursor trained an embedding model on agent traces: an LLM ranks what should have been retrieved earlier, and the embeddings align to that ranking. Reported: +12.5% answer accuracy on average (range 6.5% to 23.5% by model), code retention +0.3% overall and +2.6% on repositories of 1,000 or more files, and 2.2% more dissatisfied follow-ups without it [official post; the benchmark is internal].
5. **Cloud agents: the development environment is the product.** A missing or broken environment shows up as silent quality degradation, not errors. The early work-stealing worker design often ran at "one 9" of reliability. The Temporal migration alone took it "past two 9s," and Temporal now handles more than 50 million actions per day across more than 7 million unique workflows. More than 40% of PRs in Cursor's internal repositories come from cloud agents [official post]. Design notes: decouple the agent loop, the machine state, and the conversation state; prefer shorter per-task workflows over eternal ones because they are easier to version. As models improved, logic moved out of the harness into tools the agent controls (CI autofix is giving it the `gh` CLI and writing large outputs to files), but a dedicated subagent type for computer use remains. See [Chapter 7](#chapter-7).
6. **Swarms: planner and worker trees (2026).** Planners never implement; workers never plan. Cursor attributes scaling to context efficiency more than to raw parallelism. Scale forced a custom version-control system: a browser-building swarm peaked near 1,000 commits per hour on Git; the new system reached about 1,000 commits per second [official post]. The failure modes and fixes are a textbook of multi-agent coordination:

| Failure | Fix reported |
|---|---|
| Split-brain (two subtrees decide the same question differently) | Planners own design decisions; no two subtrees decide one question |
| Planner contention | Shared design docs, compile-checked references, a reconciler |
| Merge conflicts | A neutral third-party merge agent |
| Megafiles | Flag them, block commits, force decomposition |
| Ossification | License intentional breakage with explanatory comments |
| Correlated review | Decorrelated review lenses stack |
| Context drift | A line-budgeted, agent-curated Field Guide |

SQLite-from-docs experiment (the swarm implemented the 835-page SQLite manual in Rust, graded on sqllogictest), same Grok 4.5 model: the old harness produced 68,000 commits in its first two hours with more than 70,000 merge conflicts and 54 crates, and was paused before the four-hour cutoff; the new harness logged under 1,000 conflicts over four hours and settled on 9 crates [official post, vendor claim].

**Cost.** Across four model mixes the post reports similar quality but very different cost. An Opus 4.8 planner with Composer 2.5 workers cost $1,339; GPT-5.5 as both planner and worker cost $10,565. Workers carried at least 69% of tokens, over 90% in most runs. In the Opus hybrid, the planner was about two-thirds of cost with a small fraction of tokens: its worker fleet cost $411, against $9,373 for the workers alone in the GPT-5.5 run [official post]. I could not independently check the model names or figures.

#### Interview lessons

1. Specialize small models where the task is narrow and latency-bound: completion, apply, embeddings.
2. For background agents, environment fidelity and durable execution matter more than clever prompting.
3. If you scale to many agents, you will rebuild version control and org design: ownership, reconciliation, review.

> **Interview angle:** The swarm cost table is the cleanest evidence for a planner/worker model split. Say: "Put the expensive model where tokens are few and decisions are consequential, and the cheap model where tokens are many." Then give the 2/3-of-cost-with-few-tokens datum and flag that it is vendor-reported.

### 10.7 Devin (Cognition)

**Evidence:** [official post] [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents) (2025-06-12), [Devin's 2025 Performance Review](https://cognition.ai/blog/devin-annual-performance-review-2025) (2025-11-14), and the 2026 follow-up [Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working) (2026-04-22), all read. Devin's product internals (planner, devbox, memory) beyond these are unknown to me.

#### Architecture, as described

```text
Devin session = cloud devbox (shell + editor + browser)   [devbox detail is secondhand, not in the posts read]
   single-threaded linear agent with continuous context
   + for very long tasks, a dedicated compression model: history -> key details, events, decisions
     (Cognition fine-tuned a smaller model for this)
   parallelism ACROSS sessions: a fleet of Devins (one per repo or ticket), not within one task
```

#### Design principles

1. Share context, and share full traces, not just messages.
2. Actions carry implicit decisions, and conflicting decisions produce bad results. The post's example: one subagent builds a Mario-style background while another builds a bird in a different art style, and the merge step inherits the inconsistency.
3. Therefore default to a single thread and add a compression model for long runs. Claude Code's subagents comply because they do not work in parallel with the main agent and mostly answer well-defined questions.

The 2026 follow-up narrows the position rather than reversing it [official post, vendor claim]. Parallel-writer swarms still do not work, but multiple agents can add intelligence while writes stay single-threaded: a clean-context review loop (Devin Review reportedly catches about 2 bugs per PR, roughly 58% severe, and works best when coder and reviewer share no prior context), a "smart friend" pattern where a fast model calls a frontier model as a tool, and a manager Devin that spawns children (where managers over-prescribe and agents wrongly assume shared state).

#### Numbers [official post, vendor claims, 2025-11-14]

| Claim | Value |
|---|---|
| PR merge rate, 2025 vs a year earlier | 67% vs 34% |
| Problem-solving speed / resource efficiency | 4x faster / 2x more efficient |
| Sweet-spot task | clear upfront requirements, verifiable outcome, 4 to 8 hours for a junior engineer |
| Security vulnerability fix | about 30 minutes human vs 1.5 minutes Devin (20x) |
| ETL migration per file | 3 to 4 hours vs 30 to 40 hours (about 10x) |
| Test coverage | typically 50% to 60% raised to 80% to 90% |

Admitted weaknesses: ambiguous requirements, mid-task scope changes ("performs worse when you keep telling it more after it starts"), and soft skills.

#### Interview lessons

PR merge rate is a strong outcome metric for coding agents (Cursor uses code retention for the same reason). A clear spec plus a verifiable outcome is the sweet spot. Treat all vendor productivity multiples as claims.

### 10.8 Replit Agent

**Evidence:** [official post] the [LangChain Breakout Agents case study](https://www.langchain.com/breakoutagents/replit) (2024, interview with Michele Catasta) and the [Temporal case study](https://temporal.io/resources/case-studies/replit-uses-temporal-to-power-replit-agent-reliably-at-scale) (2025-09-15). The first is a partner write-up, so treat it as secondhand-official.

#### Architecture sketch

```text
user --> Manager agent (orchestrates workflow)
           +--> Editor agents (smallest possible coding tasks)
           +--> Verifier agent (checks code; FREQUENTLY asks the user instead of deciding)
tools: 30+ tools invoked through a restricted PYTHON DSL (the agent writes code that calls tools)
state: auto-commit at every major step -> time travel / revert; long trajectories compressed by an LLM
runtime: each agent is a Temporal Workflow (unique workflow ID = at most one agent per user session);
         failure-prone LLM and tool calls are Activities; Workflow Updates carry human consent
framework / observability: LangGraph + LangSmith
```

#### Key decisions and why

- **ReAct first, multi-agent when error rates rose.** "When there was only one agent managing tools, the chance of error increased," so each agent gets the smallest possible task [official post].
- **Tools as generated code** because function calling was less reliable with 30+ multi-argument tools. See [Chapter 6](#chapter-6) and the CodeAct pattern in [Chapter 2](#chapter-2).
- **Deliberately not fully autonomous.** "We don't strive for full autonomy. We want the user to stay involved."
- **Reversion over perfection.** The first few steps tend to succeed and reliability drops in later steps, so checkpoint every step and let the user revert.
- **Durable execution.** Custom orchestration first ("catastrophic error ... lose everything"), then Temporal after a roughly two-week migration. Agent launched September 2024 and Temporal was evaluated around November 2024. The unique workflow ID gives a single live agent per session for free.
- **Fine-tuning for file edits "didn't yield any breakthroughs"**; the gain came from switching to Claude 3.5 Sonnet.

#### Interview lessons

A verifier that asks the user plus reversible state suits non-technical users. A durable workflow engine is table stakes for long-lived agents; Cursor reached the same conclusion independently.

### 10.9 GitHub Copilot cloud agent

**Evidence:** [docs] [Copilot on GitHub.com](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github) and [customizing the firewall](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-the-firewall), read November 2026. The product was formerly the coding agent and is now called the cloud agent. No success-rate numbers in what I read.

#### Architecture sketch

```text
client (web, mobile, IDE, CLI, Slack/Teams) --> SESSION (conversation + activity) --> ENVIRONMENT:
     (a) GitHub Actions runner   (b) cloud sandbox   (c) remote custom environment
agent: research repo -> plan -> edit -> run tests and linters in ephemeral env
       -> push to ONE branch -> open ONE PR -> request human review
guardrails: egress FIREWALL (default on; recommended allowlist: OS and package registries,
            container registries, CAs, Playwright hosts), read-only without write access,
            repo rulesets and branch protection apply, hooks, custom agents, skills, MCP, content exclusions
```

#### Key decisions and why

- **Piggyback on Actions:** existing compute, runners, secrets, and network policy. The cost is limits: Actions-based sessions have a 59-minute maximum, are single-repository, and chat data is retained 28 days. Cloud sandboxes can span repositories in an org, resume across clients, and retain data for the account lifetime. GitHub says sandbox sessions completed faster on average, with no figures [docs, vendor claim].
- **Always end in a PR for human review:** one branch, one PR per task.
- **Egress firewall as exfiltration control, with honest limits.** It covers processes started through the agent's Bash tool (and the built-in Playwright MCP in sandboxes), not other MCP servers or setup-step processes. The docs say sophisticated attacks may bypass it and that it is not a comprehensive security solution. Blocked requests are surfaced as a warning in the PR body. See [Chapter 9](#chapter-9).
- **Org-to-repo policy hierarchy** for the firewall and allowlists.

#### Interview lessons

Enterprise agents are governed by existing control planes: rulesets, branch protection, SSO, org policy. The sandbox-versus-runner choice trades environment fidelity for portability. Plan for a hard session cap with checkpoint and resume.

### 10.10 Manus

**Evidence:** [official post] [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) (Yichao "Peak" Ji, 2025-07-18), read in full. Manus's later multi-agent features are not covered in anything I opened. See [Chapter 5](#chapter-5) for the techniques in depth.

#### Architecture sketch

```text
loop: model picks an action from a predefined action space --> executes in a VM SANDBOX
      --> observation appended (append-only context) --> repeat
context policy: stable prefix (no timestamps), deterministic serialization, explicit cache breakpoints
                file system = unlimited external memory
                todo.md rewritten continually (recitation); errors left in; controlled variation
tool availability: a state machine masks token LOGITS (prefill modes auto / required / specified;
                   tool-name prefixes like browser_ and shell_) instead of adding or removing tool definitions
```

#### Key decisions and why

- **Context engineering over training a model.** It ships improvements "in hours instead of weeks"; the framework was rebuilt four times, which the post calls "Stochastic Graduate Descent."
- **KV-cache hit rate is the most important production metric.** Average input to output ratio is about 100 to 1, and cached input on Claude Sonnet cost $0.30 per million tokens versus $3 uncached (10x) [official post]. Hence a stable prefix, append-only history, and deterministic serialization (no key-order nondeterminism).
- **Mask, do not remove, tools.** Changing tool definitions invalidates the cache and confuses the model about past calls to tools that no longer exist.
- **Filesystem as context, with restorable compression:** keep the URL or path, drop the content. Irreversible compression cannot know which observation matters ten steps later.
- **Recitation.** A typical task is about 50 tool calls. Rewriting todo.md keeps the global plan in recent attention and counters lost-in-the-middle.
- **Keep failures in context.** Stack traces shift the model's priors, and "error recovery is one of the clearest indicators of true agentic behavior."
- **Avoid few-shot ruts.** Repetitive action-observation history makes the model imitate itself (the post's example is reviewing 20 resumes), so inject structured variation.

#### Interview lessons

For production agents, cost and latency are dominated by prefill and caching discipline. Design context as an append-only log. These principles transfer to any loop agent.

### 10.11 Perplexity

**Evidence:** [official post] [Architecting and Evaluating an AI-First Search API](https://www.perplexity.ai/hub/blog/architecting-and-evaluating-an-ai-first-search-api) (2025-09-25) and [Rethinking Search as Code Generation](https://www.perplexity.ai/hub/blog/rethinking-search-as-code-generation) (2026-06-01), both read in full. How its consumer answer engine and Deep Research orchestrate is not documented in what I opened, so I do not describe it.

#### Architecture sketch (search layer)

```text
crawl / index (200B+ URLs tracked; ML decides what and when to re-index)
   v  sub-document spans as first-class units
retrieval: lexical + semantic --> hybrid candidates --> prefilter --> progressively heavier rankers
   v  cross-encoder rerank
LLM answer with citations; live product traffic = training and eval signal for ranking

2026 "Search as Code": the model (control plane) writes Python --> a sandbox runs it
   --> Agentic Search SDK of atomized primitives (retrieve, rank, filter, fan-out, render)
   intermediate state via a persistent FILESYSTEM + explicit serialization (beat a REPL on long trajectories; the post calls this tentative)
   Skills (root SKILL.md under 2,000 tokens), tuned by an automated "autoresearch" loop
```

#### Key decisions and why

- **Own index** because third-party APIs were too costly (one provider charged "$200 per thousand queries"; the post does not date that price), document-level only, stale, or slow. AI needs sub-document spans.
- **Hybrid retrieval with multi-stage ranking:** cheap stages narrow candidates before cross-encoders.
- **Search as code.** Monolithic pipelines give coarse context, cannot use the model's domain knowledge, and pollute context through serial tool calls. So expose primitives and let the model compose them in code; the post says not one retrieval operation goes through function calling or MCP.

#### Numbers [official post, vendor benchmarks]

| Metric | Value |
|---|---|
| Search API volume | 200M daily queries (Sep 2025) |
| Latency from AWS us-east-1 | p50 358 ms, p95 763 ms (Exa p50 1,375 ms; Brave 513 ms; SERP-based 1,342 ms) |
| Quality (SimpleQA / FRAMES / BrowseComp / HLE) | Perplexity .930 / .453 / .371 / .288 vs best other .890 / .437 / .348 / .248; measured on Perplexity's own open-sourced harness |
| Search as Code, CVE case study | accuracy 100%, tokens 288.7K to 42.9K (down 85.1%) vs a non-code baseline |
| Search as Code benchmarks (GPT-5.5, high) | DSQA 0.871, BrowseComp 0.805, HLE 0.612, WideSearch 0.651, WANDR 0.386 on a Perplexity-built benchmark |

#### Interview lessons

Orchestrating thousands of retrieval operations in token space is wasteful. Code as orchestrator moves intermediate state out of the context window, a cousin of Manus's filesystem context and Anthropic's subagent artifacts on disk.

### 10.12 Sierra

**Evidence:** [paper] [tau-bench](https://arxiv.org/abs/2406.12045) (Yao, Shinn, Razavi, Narasimhan; 2024-06-17; abstract opened) and [official post] [Constellation of models](https://sierra.ai/blog/constellation-of-models) (2025-12-03) and [From LLMs to enterprise-grade agents](https://sierra.ai/blog/enterprise-grade-agents) (2025-10-02), both read. Sierra's agent OS, simulation, and trace posts: titles only.

#### Architecture sketch

```text
Agent = composed TASKS (retrieval, classification, tools, policies, tone), per-task agency level
   each task --> best of 15+ models (frontier, open-weight, proprietary fine-tunes);
                 cross-provider failover on latency, error, timeout
   SUPERVISOR agents: input filtering (injection, multi-turn poisoning, jailbreaks),
        output interception (policy, harm; observe -> intercept; escalate or end),
        underspecification detection
   post-turn and post-conversation review: fast high-recall detector + slower high-precision reasoner
   evaluation: real conversations + synthetic (tau-bench) + SIMULATIONS against mock personas pre-launch
```

#### Key decisions and why

- **Bounded error rates instead of perfect adherence.** "At scale, a one-in-ten-thousand hallucination rate is a daily occurrence" [official post]. Instructions are bucketed by tolerance: adversarial and sensitive content gets the lowest tolerance and may be robotic; brand rules get high adherence with nuance; SOPs are medium ("adhere to the spirit"); tone is medium-high.
- **Supervisors are separate, independently evaluable agents** with controllable agency and possibly different models. This is the guardrail layer treated as a first-class system. See [Chapter 9](#chapter-9).
- **A constellation of models** because no single model meets the low-latency tool-calling (voice), high-precision classification, long-context policy reasoning, and on-brand tone constraints at once. Modular tasks let Sierra swap models without touching sensitive guardrails.
- **tau-bench measures reliability, not just capability.** A simulated user converses over multiple turns with domain tools and policy documents; success means the final database state equals the goal state. The new metric pass^k means all k independent trials succeed.

#### Numbers

In the paper, gpt-4o succeeded on under 50% of tasks across domains (about 61% pass^1 in retail, about 35% in airline), and pass^8 fell below 25% in retail [paper, 2024-06-17; I did not collect newer-model results]. Sierra's "$100M ARR in 7 quarters" appears as a related-post blurb [vendor claim, snippet-level].

#### Interview lessons

In customer-facing agents, the guardrail layer is its own agent system. Report pass^k and end-state correctness, not only pass@1. See [Chapter 8](#chapter-8).

### 10.13 Decagon

**Evidence:** [official post] [Why Decagon built Agent Operating Procedures](https://decagon.ai/blog/why-we-built-aop) (2025-04-08) and [Engineering fast, performant AI agents through fine-tuning](https://decagon.ai/blog/fine-tuning-ai-agents) (2025-11-20), both read. I found no published performance numbers.

#### Architecture sketch

```text
conversation --> [intent model] --> [AOP selection model, fine-tuned] --> AOP executor
                    (natural-language instructions + code-based logic)
                    +-- validation steps executed IN CODE (refunds, identity verification)
                    +-- hallucination detector, escalation model, ... (network of specialized models)
                    +-- SFT first, then RL (GRPO, GSPO, DPO) per model
```

The post names the models (intent interpretation, workflow execution, hallucination detection, escalation) but not their order; the sequence above is [my inference].

#### Key decisions and why

- **Agent Operating Procedures replace decision trees.** Natural-language procedures mix flexible steps with code for critical actions, "executing key validation steps in code." Business users can edit the natural-language parts.
- **A network of small fine-tuned models, not one monolith.** Off-the-shelf models lack domain knowledge (for example, picking the right AOP) and trade latency against instruction following. Decagon claims fine-tuned small models outperform larger frontier models on their targeted tasks, with no numbers [vendor claim]. It uses supervised fine-tuning for predictability and RL where a measurable reward exists, noting instability, reward-model difficulty, and compute cost. Training data is PII-filtered and the architecture stays model-agnostic.

#### Interview lessons

Same pattern as Sierra and Intercom: a decomposed model system with deterministic guardrails. The differentiator is production data and the eval harness.

### 10.14 Intercom Fin

**Evidence:** [official post] the [Fin AI Engine page](https://fin.ai/ai-engine) and [Announcing Fin Apex](https://www.intercom.com/blog/announcing-fin-apex-the-age-of-vertical-models-is-here) (2026-03-26), both read. Other Fin pages were seen only as search snippets and are not used.

#### Architecture sketch

This is explicitly a pipeline, not a free-form loop.

```text
1 Refine query   (safety and relevance, comprehension, check Workflows, check Custom Answers)
2 Retrieve       (own retrieval model over help center, past conversations, snippets, integrated systems)
3 Rerank         (own reranker: relevance, accuracy, usefulness; down-rank outdated or low-confidence)
4 Generate       (Fin Apex: grounded in knowledge base, applies configured policy, ANSWERS OR ESCALATES)
5 Validate       (accuracy and safety checks on the output) --> respond
always on: engine optimization, analytics, OWASP LLM Top 10 security, zero data retention with LLM providers
```

#### Key decisions and why

- **Own the stack's models** (retrieval, reranker, answer model Apex post-trained on Fin's production data) rather than wrapping a general LLM. The core answer model had been GPT versions and then Sonnet 4.0 before Apex 1.0.
- **A data flywheel:** billions of human and agent customer-service data points feed domain evals, then training on the edge of system ability. The post cites a 60-person AI group.
- **A fixed pipeline** gives predictable cost, latency, and safety for a narrow, high-volume domain.

#### Numbers [vendor claims]

| Claim | Value |
|---|---|
| Average resolution rate (fin.ai, 2026) | 76% across 12,000+ customers, some above 85% |
| Apex 2.0 vs Apex 1.0 | 16.5% fewer hallucinations |
| One large gaming customer after Apex | resolution 68% to 75% overnight |
| Scale | almost 2M customer issues resolved per week; nearly $100M recurring revenue |
| Uptime | 99.97% |

The post also claims Apex beats the best general models on resolution, speed, and cost, in charts I could not read as text.

#### Interview lessons

For narrow high-volume domains, a fixed pipeline plus specialized models plus a validation step can beat a general agent loop on cost, latency, and safety. Resolution rate is the business metric; guard it with hallucination and escalation-quality metrics.

### 10.15 Harvey (legal AI)

**Evidence:** [official post] [3 Principles That Helped us Scale Agent Development](https://www.harvey.ai/blog/principles-that-helped-us-scale-agent-development) (2025-11-03), [How We Rebuilt Playbook Review as a Multi-Agent System](https://www.harvey.ai/blog/rebuilding-playbook-review-as-a-multi-agent-system) (2026-09-02), and [Why we Built our own Cloud Agent Infrastructure](https://www.harvey.ai/blog/why-we-built-our-own-cloud-agent-infrastructure) (2026-06-01), all read in full.

#### Architecture sketch

```text
Assistant: ONE agent framework (OpenAI Agents SDK; deliberately no custom orchestration code)
   agent = system prompt + TOOL BUNDLES
   (file-system bundle = grep-like + open + semantic search + instructions;
    drafting bundle = edit tool + drafting sub-agent)
   deploy gate: leave-one-out eval gates per bundle and per system-prompt change

Playbook review (contract vs playbook rules):
   v1: pipeline of prompts (classification waterfall standard -> acceptable -> unacceptable;
       separate retrieval; separate redline call)
   v2: Orchestrator ("lead lawyer") --> dozens of parallel rule-subagents, each on its OWN BRANCH
       of a versioned document model
       subagent files a memo (classification, edits, rationale)
       --> reconciliation merges branches; conflicts escalate to the lead --> final validation pass
       agent state persisted so follow-up questions reuse relevant agents

Runtime: own cloud-agent infrastructure: multi-model routing, zero data retention, cost control;
         harness and sandbox normalized across providers
```

#### Key decisions and why

- **"No custom orchestration."** Calling tools in a loop is what the newest models are good at; bespoke deterministic orchestration blocks interoperability and needs a central team. The pain point they name: "You're no longer merging unit-testable code, you're merging English." Engineers collide in the system prompt (one says call all tools, another says take the fastest path).
- **Tool bundles plus eval gates** let the work scale from one team to four. Named risks: prompt-to-bundle conflicts, bundle-to-prompt conflicts, and context rot.
- **A real trade study for playbook review** [official post]:

| Architecture | Quality | Latency | Complexity |
|---|---|---|---|
| Rule-based workflow | moderate | excellent | low |
| Single agent | excellent | unacceptable | moderate |
| Orchestrator plus subagents | excellent | good | high |

- **Concurrency-safe writes through branch and merge of document edits.** Dozens of agents editing one document is chaos, the same lesson as Cursor's custom version control.
- **Production hardening:** timeouts specific to model, phase, and document size with targeted per-rule retries; concurrency limits with exponential backoff; prefix-cache-friendly prompts because each rule re-reads the same document; streaming per-rule results; per-phase model choice. See [Chapter 7](#chapter-7).
- **Own the runtime** for three reasons: customers that build models forbid competitor models, zero data retention is not the same as retention followed by deletion and managed runtimes persist agent state, and cost.

#### Numbers [official post, vendor claims]

| Metric | v1 to v2 or value |
|---|---|
| Risk classification | 59% to 77% |
| Redline rubric score | 53% to 87% |
| Average latency | 2.6 to 3.8 minutes (up 47%) |
| Cloud-agent infrastructure cost | "3 to 5x" cheaper than frontier-only, depending on model and workload |

The playbook benchmark was built with Harvey's in-house legal team and scored by a three-model LLM-judge committee. Harvey also reports in a search-result excerpt, which I did not open, that frontier models finish under 10% of tasks end to end under strict all-pass grading on its Legal Agent Benchmark; treat that as unverified.

#### Interview lessons

Orchestrator-workers works when units are independent and you add isolation (branches) and a reconciler. Accept a 47% latency increase when users value correctness over speed. Regulated customers force multi-model support and zero data retention, and you end up owning the runtime.

### 10.16 Cross-system comparison

#### Architecture at a glance

| System | Control flow | Agents | Environment | Context strategy | Verification |
|---|---|---|---|---|---|
| Claude Code | Model loop | One main plus context-isolating subagents | Local (or cloud VM) | CLAUDE.md, lazy skills, compaction, subagent summaries | Tests, hooks, fresh-subagent review |
| Codex | RL-trained loop | One per task, many tasks in parallel | Per-task cloud sandbox | AGENTS.md, repo preloaded | Test logs and citations, human PR review |
| Deep Research | End-to-end RL policy | One, as described | OpenAI-hosted browser and Python | Long trajectory with citations | Citations |
| Anthropic Research | Orchestrator-workers | Lead, 3 to 10+ subagents, citation agent | Hosted | Plan in memory, filesystem artifacts | LLM judge plus humans |
| Cursor | Loop; swarm in research | Local single, cloud agents, planner/worker swarms | Local or per-agent VM | Grep plus semantic search, Field Guide | Offline bench, online A/B, review lenses |
| Devin | Single-threaded loop plus compression model | One per session, fleets across repos | Cloud devbox (secondhand) | Compressed history | Human PR review, merge rate |
| Replit | Manager, editors, verifier | Multi | Replit cloud | LLM-compressed memory, git commits | Verifier asks the user |
| Copilot cloud agent | Loop | One per task | Actions runner or cloud sandbox | Custom instructions, MCP | PR plus required human review |
| Manus | Model loop with logit masking | Single, in the post | VM sandbox | KV-cache discipline, filesystem, todo.md | Not stated |
| Perplexity | Retrieval pipeline, then code-composed search | Model plus sandbox | Own index plus sandboxes | Sub-document spans, filesystem serialization | Own benchmarks |
| Sierra | Composed tasks plus supervisors | Model constellation | Customer systems | Modular tasks | Simulations, tau-bench, post-turn review |
| Decagon | AOP: natural language plus code | Network of fine-tuned models | Customer systems | AOP selection | Code-validated critical steps |
| Intercom Fin | Fixed five-phase pipeline | Own retrieval, rerank, answer models | Intercom | Knowledge base plus past conversations | Validation phase |
| Harvey | Tool loop; orchestrator-workers for playbooks | Lead plus dozens of subagents | Own cloud runtime | Document IDs, branches | Eval gates, LLM committee |

#### Parallelism and its price

| System | Parallel unit | Disclosed cost or risk | Mitigation |
|---|---|---|---|
| Anthropic Research | Subagents, tool calls | About 15x tokens vs chat | Effort-scaling rules, high-value tasks only |
| Harvey playbook | One subagent per rule | Latency up 47% vs v1, token growth | Prefix caching, concurrency limits, streaming |
| Cursor swarm | Planner/worker trees, about 1,000 commits per second | Split-brain, contention, megafiles, ossification | Design docs, reconciler, merge agent, review lenses |
| Devin | Whole sessions (fleet) | None within a task | Scope tasks tightly upfront |
| Codex, Cursor cloud, Copilot | Separate tasks | Environment fidelity, review load | Environment setup, PR gate |

#### Numbers to remember

| Number | Meaning | Source, date, evidence label |
|---|---|---|
| 90.2% | Multi-agent vs single Opus 4 on internal research eval | Anthropic, 2025-06-13 [official post, vendor claim] |
| 80% / 95% | BrowseComp variance explained by tokens / tokens plus calls plus model | Anthropic, 2025-06-13 [official post] |
| 4x / 15x | Token multiplier, agent / multi-agent vs the same chat baseline | Anthropic, 2025-06-13 [official post] |
| up to 90% | Research time cut by parallelism | Anthropic, 2025-06-13 [official post, vendor claim] |
| 40% | Task time cut after tool-description rewrite | Anthropic, 2025-06-13 [official post, vendor claim] |
| about 20 queries | Enough to start an eval | Anthropic, 2025-06-13 [official post, practitioner advice] |
| 100 : 1 | Input to output tokens, Manus | Manus, 2025-07-18 [official post] |
| $0.30 vs $3 per M tokens | Cached vs uncached input, Claude Sonnet as cited | Manus, 2025-07-18 [official post] |
| about 50 tool calls | Typical Manus task | Manus, 2025-07-18 [official post] |
| 67% vs 34% | Devin PR merge rate, 2025 vs 2024 | Cognition, 2025-11-14 [vendor claim] |
| +12.5% (6.5% to 23.5%) | Accuracy gain from Cursor semantic search | Cursor, 2025-11-06 [official post, vendor claim] |
| about 1,000 tok/s, 13x | Cursor fast-apply speed and speedup over vanilla 70B | Cursor, 2024-05-14 [official post, vendor claim] |
| one nine to two nines; 50M actions per day; 7M workflows; over 40% of PRs | Cursor cloud agents on Temporal | Cursor, 2026-06-02 [official post] |
| $1,339 vs $10,565 | Cursor swarm cost, split planner/worker vs one frontier model | Cursor, 2026-07-20 [official post, vendor claim] |
| 59% to 77%; 53% to 87%; 2.6 to 3.8 min | Harvey playbook risk classification, redline rubric, latency | Harvey, 2026-09-02 [vendor claim] |
| 3 to 5x | Harvey cost reduction vs frontier-only | Harvey, 2026-06-01 [vendor claim] |
| under 50%; about 61% / about 35% pass^1; pass^8 below 25% | gpt-4o on tau-bench: all domains; retail / airline; retail | tau-bench paper, 2024-06-17 [paper] |
| 15+ models | Models in one Sierra agent | Sierra, 2025-12-03 [official post] |
| 76% (12,000+ customers); 16.5% fewer hallucinations | Fin average resolution; Apex 2.0 vs 1.0 | Intercom, 2026 [vendor claim] |
| p50 358 ms / p95 763 ms; 200M per day | Perplexity Search API | Perplexity, 2025-09-25 [vendor benchmark] |
| down 85.1% tokens | Search as Code on a CVE task | Perplexity, 2026-06-01 [vendor claim] |
| 26.6% HLE; 67.36% GAIA | Deep Research at launch | OpenAI, 2025-02-02 [vendor claim] |
| 1 to 30 minutes; $1.50 / $6 per M; 75% cache discount | Codex task time; codex-mini pricing | OpenAI, 2025-05-16 [official post] |
| 59 minutes; 28 days | Copilot Actions session cap; chat retention | GitHub docs, 2026-11 [docs] |
| 8 | Consecutive Stop-hook blocks before the harness overrides | Claude Code docs, 2026-11 [docs] |

### 10.17 Patterns that recur

Put the reference architecture next to this list. The runtime, policy and approval, sandbox, memory, model router, and observability boxes are where these patterns land.

<figure class="diagram" data-diagram="reference-architecture"></figure>

1. **The environment is the product.** Cursor (silent degradation from a bad environment), Codex (setup scripts and AGENTS.md), Copilot (runner versus sandbox), Devin (devbox). If tests cannot run, nothing is verified.
2. **Verification outside the author.** Codex citations, Claude Code's Stop hook and fresh-subagent review, Replit's verifier, Sierra's supervisors, Devin Review's clean-context reviewer, Harvey's eval gates. Self-claims are the weakest evidence.
3. **Enforce in code, advise in prose.** Claude Code hooks and deny rules, Decagon's code-validated refunds, Sierra's supervisors, Copilot's firewall and branch protection. Anything with no exceptions leaves the prompt.
4. **Context is a managed budget.** Manus's append-only prefix and filesystem, Claude Code's subagent summaries and lazy skills, Anthropic's artifacts-by-reference, Perplexity's filesystem serialization. All move bulk data out of the window. See [Chapter 5](#chapter-5).
5. **Parallelism is for readers; writers need isolation and a reconciler.** Anthropic (readers), Harvey (branches), Cursor (custom version control, merge agent), Devin (single-threaded writes). See [Chapter 4](#chapter-4).
6. **Durable execution once runs are long.** Replit and Cursor on Temporal, Anthropic's checkpoints and rainbow deploys, Harvey's per-rule retries. See [Chapter 7](#chapter-7).
7. **A model constellation beats one model at scale.** Planner expensive and workers cheap (Cursor), specialists for narrow tasks (Sierra, Decagon, Intercom, Cursor Tab), but only after prompting and routing are exhausted and you own production data.
8. **Cost is architecture.** Anthropic's 15x, Cursor's roughly 8x swarm cost gap, Manus's cache discipline, Perplexity's 85% token cut, Harvey's 3 to 5x. Track tokens per successful task and cache hit rate.
9. **Human gate at the irreversible step.** One PR per task (Copilot, Codex), reversible checkpoints (Replit, Claude Code rewind), approval modes (Claude Code), and a human in the loop on the verifier (Replit).
10. **Outcome metrics from production.** PR merge rate, code retention, resolution rate, pass^k and end-state grading. Offline benches are necessary and never sufficient. See [Chapter 8](#chapter-8).
11. **Fixed pipeline for the narrow high-volume case, loop for the open-ended one, and hybrids in between.** Fin and Harvey v1 are pipelines; Claude Code and Codex are loops; Decagon and Sierra are hybrids.

### 10.18 Interview angle: using case studies well

> **Interview angle:** Cite one system per claim, state its evidence label, and give the tradeoff it paid. For example: "Anthropic got +90.2% on its own eval with a lead and parallel subagents, at about 15 times chat's tokens. That is a vendor claim on an internal benchmark, so I would only use that shape when the task is read-heavy, breadth-first, and high value. For coding in one repository I would keep writes single-threaded, like Claude Code and Devin, and use subagents for read-only exploration."

Stock questions and the systems that answer them:

| Question | Lead with |
|---|---|
| Single agent or multi-agent? | Anthropic (readers), Cognition (writers), Harvey and Cursor (isolation plus reconciler) |
| Design a background coding agent | Per-task sandbox (Codex, Cursor), Temporal (Replit, Cursor), egress firewall (Copilot), PR gate, merge rate and retention metrics |
| RAG vs agentic search | Claude Code (grep, staleness), Cursor (+12.5%, +2.6% on large repos) |
| Make a support agent safe | Sierra (bounded error, supervisors, pass^k), Decagon (critical steps in code), Fin (grounded pipeline with validate and escalate) |
| Cut cost on a multi-agent system | Cursor planner/worker split, Manus cache hit rate, Perplexity code orchestration, Harvey prefix caching |
| Build or buy the runtime | Buy durable execution (Temporal); build routing, compliance, and cost control (Harvey) |
| What kills agents in production | Silent environment misconfiguration, compounding errors in long runs (Replit), bad tool descriptions (Anthropic), prompt collisions among teams (Harvey), mid-task requirement changes (Devin) |

### 10.19 Common mistakes

- Quoting a vendor's headline number without its label, baseline, or date.
- Treating a multi-agent result on read-only research as proof for multi-agent coding.
- Copying the pattern without the isolation. Parallel writers with no branches and no reconciler reproduce Cursor's old-harness numbers (70,000 conflicts in two hours).
- Reporting only pass@1 for an agent that handles the same intent millions of times.
- Skipping the environment. A background agent without a faithful dev environment degrades silently.
- Putting a no-exceptions rule in a prompt instead of a hook, firewall, or code path.
- Citing the Cognition and Anthropic posts as a debate without noting that both agree read-only parallelism is the safe zone.
- Assuming a product described in 2025 still works that way. Cursor's apply models, Codex's no-internet default, and Copilot's naming have all changed.

### 10.20 Self-check

<details><summary>Why did Claude Code drop vector search for glob and grep, and when does Cursor's data argue the other way?</summary>

Claude Code's reported reasons are operational: indexes go stale, add privacy and permission complexity, and the loop is simpler without them. Cursor trained its own embedding model on agent traces and measured +12.5% accuracy on average and +2.6% code retention on repositories of 1,000 or more files, while still using grep heavily. So start with grep, and add embeddings when repository size or vocabulary mismatch makes lexical search take many iterations, and when you can handle index freshness and access control.

</details>

<details><summary>Reconcile "don't build multi-agents" with Anthropic's 90.2% result.</summary>

They address different task classes. Cognition's concern is parallel writers making conflicting implicit decisions without full context. Anthropic's subagents are parallel readers compressing information, with a lead that integrates results and an artifact store to limit telephone-game loss. Anthropic says most coding fits poorly, and Cognition's 2026 follow-up says parallel-writer swarms still fail while extra agents can add intelligence if writes stay single-threaded. The cost side matters: roughly 15 times chat's tokens.

</details>

<details><summary>What did Cursor learn about swarms, and what would you copy?</summary>

Planners never implement and workers never plan, which gives context efficiency. Swarms then hit split-brain, planner contention, merge conflicts, megafiles, and ossification, and Cursor added design docs, a reconciler, a neutral merge agent, and a custom version-control system. Cost: an expensive planner with cheap workers cost $1,339 against $10,565 for one frontier model on both roles, because workers carry most tokens. Copy the ownership rules, isolation, reconciler, and planner/worker split. All numbers are vendor-reported.

</details>

<details><summary>Why did both Replit and Cursor move agent loops onto Temporal?</summary>

Long-running agents fail mid-run, and custom orchestration lost everything on a crash (Replit) or reached only about one nine of reliability (Cursor). Temporal gives replay from recorded step results, retries, and long waits for human approval. Replit used a unique workflow ID to guarantee one live agent per session, with LLM and tool calls as Activities. Cursor reported two nines at over 50 million actions per day. The cost is determinism constraints and history-size limits you must design around.

</details>

<details><summary>How does Manus justify "mask, do not remove" for tools?</summary>

Tool definitions sit near the front of the context, so changing them invalidates the KV cache for everything after them. Cached input is roughly 10 times cheaper in the example (about $0.30 versus $3 per million tokens, which matches the teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x), and Manus sees about 100 input tokens per output token. Removed tools also leave past calls that reference tools the model can no longer see. Masking logits with a state machine keeps the prefix stable and still constrains the action space.

</details>

<details><summary>Intercom Fin is a fixed pipeline and Claude Code is a loop. When is each right?</summary>

A pipeline fits a narrow, high-volume domain where the decomposition is known: refine, retrieve, rerank, generate or escalate, validate. It is predictable, cheap, and debuggable, and it lets you specialize each model. A loop fits open-ended work where the steps cannot be known upfront or later steps depend on earlier results, such as coding. Hybrids are common: Decagon's procedures with code-validated steps, Sierra's supervisors, and Claude Code's hooks. Harvey's playbook review moved from pipeline to orchestrator-workers when per-rule quality mattered more than latency.

</details>

<details><summary>Why report pass^k instead of pass@1 for a support agent?</summary>

A deployed agent handles the same kind of request millions of times, so consistency matters more than best-of-k. tau-bench defines pass^k as all k independent trials succeeding; gpt-4o succeeded on under 50% of tasks across domains (about 61% pass^1 in retail, about 35% in airline), and pass^8 fell below 25% in retail. Sierra frames it as bounded error rates: a one-in-ten-thousand failure is a daily event at scale. Also grade the end state (database matches goal) rather than the path.

</details>

<details><summary>How do you defend Harvey's 47% latency increase on playbook review?</summary>

Harvey measured a rebuilt orchestrator-workers design against its v1 pipeline: risk classification 59% to 77%, redline rubric 53% to 87%, at 2.6 to 3.8 minutes average latency, a 47% increase. A single agent had excellent quality but unacceptable latency. Defend the choice by who the user is (a lawyer who values correctness), by the mitigation (prefix caching, streaming per-rule results, concurrency limits), and by the isolation that makes it safe (per-rule branches plus a reconciler). These are vendor numbers on an internal benchmark.

</details>
