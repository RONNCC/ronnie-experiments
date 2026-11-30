# AI Agent Architectures — A Staff-Level System Design Field Guide

This guide teaches every major way to build an LLM agent (ReAct and its alternatives, workflows, multi-agent systems), then the machinery that makes one safe to run: memory, tools, durable runtime, evaluation, and security. It is written for one job: walking into a staff or senior-staff agent system design interview and making decisions out loud, with numbers, failure modes, and a rollout plan. The numbers table and the headline claims carry an evidence label, and the running prose names the source type wherever a figure could be mistaken for settled fact, so you know whether you are quoting a paper, a vendor, or an inference. [Chapter 13](#chapter-13) lists every source.

## 0. How to use this guide (and a plan for tomorrow)

### Who this is for

You are a strong engineer. You can already design a queue, a cache, and a sharded database. You may not have shipped an agent in production, or you have shipped one and want the vocabulary and the numbers that interviewers expect. The guide skips 101 material (what an LLM is, what an API is) and spends its words on mechanisms, failure modes, and tradeoffs.

The target is a 45-60 minute design round, where a staff-level answer differs from a senior one in four ways:

- You challenge the problem boundary instead of accepting it, and say what you are not building.
- You go deep on one or two cruxes (usually the authority boundary, context and state, or evaluation) and skip the easy parts out loud.
- You make the call ("I'd choose X because Y; here is what would flip me") instead of listing options.
- You validate your own evaluators and define rollout gates before launch.

The interview-prep sources behind this guide are coaching sites and practitioner writing, not employer statements. Treat their prompts as a distribution, not leaks.

### The one-page mental model

An agent is a model running in a loop, calling tools, inside a runtime that enforces limits. Seven parts, and every design question maps to one of them:

<figure class="diagram" data-diagram="agent-loop"></figure>

| Part | What it does | Typical failure | Chapter |
|---|---|---|---|
| Model | Proposes the next step (answer, tool call, plan) | Wrong argument, wrong decision, hallucinated citation | [Chapter 1](#chapter-1) |
| Loop | Turns proposals into observations and repeats until a stop condition | Infinite loops, compounding errors, early stopping | [Chapter 2](#chapter-2), [Chapter 3](#chapter-3), [Chapter 4](#chapter-4) |
| Tools | The only way the agent touches the world | Tool overload, bad descriptions, duplicate side effects | [Chapter 6](#chapter-6) |
| Context | What the model sees each step: prompt, history, retrieved data, memory | Context rot, stale retrieval, token blow-up | [Chapter 5](#chapter-5) |
| Runtime | Durable state, retries, budgets, scheduling, observability | Lost progress on crash, retry storms, cost runaway | [Chapter 7](#chapter-7) |
| Guardrails | Identity, authorization, sandboxing, approval gates, injection defenses | Prompt injection, confused deputy, data exfiltration | [Chapter 9](#chapter-9) |
| Evals | Measure outcome, trajectory, safety, and cost; gate releases | One-number accuracy, uncalibrated judges, no regression suite | [Chapter 8](#chapter-8) |

The sentence to internalize, which [Chapter 11](#chapter-11) builds the playbook around (the guide's synthesis, labeled inference): the model proposes; deterministic services authorize, execute, record, and stop. Control flow lives in the orchestrator, not in the prompt.

### Map of the book

| Part | Chapters | What you get |
|---|---|---|
| Front matter | 0 | This plan, the numbers, the tradeoffs |
| I. Foundations | 1 | Agent definitions, the augmented LLM, the workflow-versus-agent spectrum |
| II. Architectures | 2 single-agent loops, 3 workflow patterns, 4 multi-agent | ReAct, plan-execute, ReWOO, LLMCompiler, Reflexion, tree search, CodeAct; chaining, routing, parallelization, orchestrator-workers, evaluator-optimizer; supervisor, hierarchical, swarm, blackboard, debate |
| III. Making it real | 5 memory and context, 6 tools and protocols, 7 production runtime, 8 evaluation, 9 security | The machinery around the loop |
| IV. Proof and practice | 10 case studies, 11 interview playbook, 12 drills, 13 sources | Real systems, the answer framework and nine worked designs (support with refunds, coding, deep research, enterprise platform, browser and computer use, AI SDR, enterprise knowledge assistant with ACLs, data analyst and text-to-SQL, incident response) plus a voice agent, 84 practice questions with model answers, references |

Chapter 11 is the one to read if you read nothing else. Chapter 13 lists every primary source, so you can check any number before you quote it.

### Three study routes

Pick one now. Do not switch mid-way.

#### Route A: 90-minute cram (you have an evening)

| Minutes | Do | Why |
|---|---|---|
| 0-10 | This chapter: numbers table, tradeoffs, checklist | Vocabulary and the numbers you will quote |
| 10-28 | [Chapter 11](#chapter-11): framework, opening and closing scripts, red flags | The structure of the 45-minute answer |
| 28-40 | [Chapter 3](#chapter-3) and the comparison tables in [Chapter 2](#chapter-2) | Workflow-first judgment and the loop options |
| 40-54 | The "Numbers to remember" and reference-architecture sections of [Chapter 7](#chapter-7), [Chapter 8](#chapter-8), [Chapter 9](#chapter-9) | The three places staff answers win: runtime, eval, security |
| 54-62 | Design 1, the customer-support agent with refunds, in [Chapter 11](#chapter-11) | The most common prompt, end to end |
| 62-86 | The ten "(likely)" drills in [Chapter 12](#chapter-12): Drills 1, 2, 7, 16, 23, 30, 37, 41, 47, 55. Answer each aloud in about two minutes, then open it and compare | The prompt families that recur across public question banks; the follow-up is where the level is decided |
| 86-90 | Run the interview-drill lab once | Say an answer out loud |

#### Route B: 4-hour route (you have an afternoon)

| Minutes | Chapter | Focus |
|---|---|---|
| 10 | [0](#chapter-0) | Numbers, tradeoffs |
| 15 | [1](#chapter-1) | Definitions, the workflow-agent spectrum |
| 25 | [2](#chapter-2) | Every loop pattern; the cost and reliability tables |
| 20 | [3](#chapter-3) | The five workflow patterns and when each wins |
| 15 | [4](#chapter-4) | When multi-agent pays and when it fails |
| 20 | [5](#chapter-5) | Context budget, compaction, memory tiers |
| 15 | [6](#chapter-6) | Tool contracts, MCP, sandboxes |
| 20 | [7](#chapter-7) | Durable execution, caching, routing, observability |
| 20 | [8](#chapter-8) | Eval layers, pass^k, judge calibration, rollout |
| 15 | [9](#chapter-9) | Lethal trifecta, architectural defenses |
| 10 | [10](#chapter-10) | One case study of your choice |
| 25 | [11](#chapter-11) | Full playbook and one of its nine worked designs |
| 20 | [Chapter 12](#chapter-12) | The ten "(likely)" drills (1, 2, 7, 16, 23, 30, 37, 41, 47, 55), answered aloud before opening |
| 10 | Labs and self-checks | Do every lab once; answer self-checks without scrolling |

#### Route C: full read (you have days, not tonight)

Read in order. Do every lab and self-check. After each part, close the book and sketch the reference architecture from memory. Do not start Route C the night before: Route A done well beats Route C done halfway.

### Tomorrow, in the room

The 45-minute shape, from [Chapter 11](#chapter-11) (a synthesis of several published frameworks, labeled inference): frame 5 minutes, metrics 3, baseline then architecture 12, deep dive on the crux 10, eval and rollout 7, failure and safety and cost 5, close 3. Leave one artifact on the board per phase. The interview-drill lab uses a coarser six-phase clock (5, 5, 10, 15, 7, 3 minutes); both total 45, so pick one and stick to it.

> **Interview angle:** Open with scope, not boxes. Ask who the user is, what triggers the agent, what done looks like, and whether it answers, suggests, or acts. Name the worst irreversible action. Then say: "My starting design is a fixed workflow with one bounded model-driven step; I'd escalate to a real agent loop only where a runtime observation changes the next step."

### The night-before checklist

Tick each box. Anything unticked is the next thing to practice.

- [ ] I can state the autonomy ladder (a practitioner framework from AIMLInterviews, in [Chapter 11](#chapter-11)): L0 answer, L1 suggest, L2 act with approval, L3 act within limits, L4 long-running.
- [ ] I can draw the reference blueprint in under three minutes: admission, router, durable orchestrator, context builder, model gateway, tool gateway, validators, approval, idempotent executor, traces.
- [ ] I can say the opening script (about 90 seconds) and the closing script (about 90 seconds) without notes.
- [ ] I have one worked sizing example: tasks per day, peak factor, calls per task, tokens per call, and what that implies for quota, concurrency, and cost.
- [ ] I can explain why a timeout on a side-effecting tool is not a failure, and what idempotency key I would use.
- [ ] I can state three eval layers and one outcome-state grader for the system I am designing.
- [ ] I can explain pass^k and compute it: per-trial 75% gives 42% over three trials.
- [ ] I can state the lethal trifecta and one architectural way to break it.
- [ ] I have rehearsed three tradeoffs from the list below, each with the evidence that would reverse my choice.
- [ ] I have picked two cruxes I would deep-dive for each of: support agent, coding agent, research agent, platform.
- [ ] I know which numbers below are vendor claims and will say so when I quote them.
- [ ] I will sleep. A rested staff candidate decides crisply; a tired one lists options.

### The 25 numbers to memorize

Each number below has its evidence tag inside the row text, so you cannot quote it naked, and the headline figures were re-checked against the cited primary source on 2026-11-29. Vendor claims are the company's own measurements. Quote ratios and multipliers, not dollar prices, which change. Where this book computes dollars it uses one teaching price row: $3 per million input tokens, $15 per million output tokens, cache write 1.25x ($3.75/M), cache read 0.1x ($0.30/M), 5-minute cache. Benchmarks go stale fast: the point of the memorized figure is the shape of the tradeoff, not the leaderboard.

| # | Number | What it means | Source (label) |
|---|---|---|---|
| 1 | 4x / 15x | Vendor claim: in Anthropic's data, agents use about 4x the tokens of chat and multi-agent systems about 15x (same June 2025 post, shared chat baseline) | [Anthropic multi-agent research system, Jun 2025](https://www.anthropic.com/engineering/multi-agent-research-system) (vendor claim) |
| 2 | +90.2% | Vendor claim, internal eval: Opus 4 lead plus Sonnet 4 subagents versus single Opus 4 on Anthropic's internal research eval | Same (vendor claim, internal eval) |
| 3 | 80% / 95% | Vendor claim: token usage alone explains 80% of BrowseComp performance variance; tokens plus tool calls plus model choice explain 95% | Same (vendor claim) |
| 4 | 1,000-2,000 tokens | Vendor claim: typical condensed summary a subagent returns after exploring tens of thousands of tokens | [Anthropic, effective context engineering, Sep 2025](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (vendor claim) |
| 5 | pass^8 below 25% | Paper: gpt-4o succeeded on under 50% of tau-bench tasks across domains (about 61% pass^1 in retail, about 35% in airline), and pass^8 fell below 25% in retail | [Yao et al., tau-bench, Jun 2024](https://arxiv.org/abs/2406.12045) (paper) |
| 6 | 0.75^3 = 42% | Vendor claim (arithmetic): a 75% per-trial success rate gives about 42% if all three trials must pass | [Anthropic, demystifying evals, Jan 2026](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (vendor claim) |
| 7 | 0.95^30 = 0.21 | Inference: a 30-step chain at 95% per-step success completes about 21% of the time; at 99% per step, 0.74 (assumes independent steps) | Arithmetic (inference) |
| 8 | 20-50 tasks | Vendor claim: enough to start an agent eval, drawn from real failures; early effect sizes are large | Same Anthropic evals post, plus the multi-agent post above (vendor claim) |
| 9 | 1.25x / 2x / 0.1x | Docs: Anthropic prompt cache 5-minute write, 1-hour write, read, as multipliers of base input price. Newer models list lower read multipliers (0.05x on Opus 5.5 and Sonnet 5.5 as of the source date), which makes caching savings larger, so check the model and quote ratios, not dollars | [Anthropic prompt caching docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), read 2026-11-29 (docs; prices change) |
| 10 | 100 : 1 | Practitioner: average input-to-output token ratio in Manus agent loops, so input cost and caching dominate | [Manus, context engineering, Jul 2025](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) (practitioner) |
| 11 | more than 20% | Paper: GPT-3.5-Turbo multi-document QA performance can drop by more than 20% when the relevant document sits in the middle; at 20-30 documents it fell below its 56.1% closed-book score | [Liu et al., Lost in the Middle](https://arxiv.org/abs/2307.03172) (paper) |
| 12 | +29% / +39% / -84% | Vendor claim: context editing alone, context editing plus the memory tool (both over baseline on Anthropic's internal evaluation), and token reduction in a 100-turn web-search evaluation | [Anthropic, context management, Sep 2025](https://claude.com/resources/articles/context-management) (vendor claim) |
| 13 | 5.7% to 1.9% | Vendor claim: top-20 retrieval failure rate, baseline versus contextual embeddings plus BM25 plus reranking | [Anthropic, contextual retrieval, Sep 2024](https://www.anthropic.com/news/contextual-retrieval) (vendor claim) |
| 14 | 58 tools = 55K tokens; -85% | Vendor claim: five MCP servers (58 tools) cost about 55K tokens of definitions before the conversation starts; with a tool-search tool, total upfront context fell from about 77K to 8.7K | [Anthropic, advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use) (vendor claim) |
| 15 | 150,000 to 2,000 tokens (-98.7%) | Vendor claim, illustrative: an agent that loads only the tool definitions it needs and processes data in a code environment instead of passing everything through the model | [Anthropic, code execution with MCP](https://www.anthropic.com/engineering/code-execution-with-mcp) (vendor claim, illustrative) |
| 16 | 7 / 5 steps | Paper: ReAct backs off to CoT-SC after 7 steps on HotpotQA and 5 on FEVER because more steps did not help; correct trajectories at those lengths were only 0.84% and 1.33% of correct runs | [Yao et al., ReAct](https://arxiv.org/abs/2210.03629) (paper) |
| 17 | -64% tokens, +4.4% accuracy | Paper: ReWOO versus interleaved ReAct-style agents, average token reduction and absolute accuracy gain over six benchmarks, with gpt-3.5 | [Xu et al., ReWOO](https://arxiv.org/abs/2305.18323) (paper) |
| 18 | 3.7x / 6.7x / about 9% | Paper: LLMCompiler up to 3.7x latency speedup, up to 6.7x cost saving, up to about 9% accuracy gain versus ReAct (best case per metric; the accuracy gain is on LLaMA-2-70B, roughly equal on GPT models) | [Kim et al., LLMCompiler](https://arxiv.org/abs/2312.04511) (paper) |
| 19 | 17.2x vs 4.4x | Paper: trace-level error amplification, independent multi-agent versus centralized. Multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks) | [Google, scaling agent systems](https://arxiv.org/abs/2512.08296) (paper) |
| 20 | 41%-86.7% | Paper: failure rates across 7 popular multi-agent frameworks on different benchmarks (not comparable with each other); 14 failure modes in 3 categories | [MAST taxonomy](https://arxiv.org/abs/2503.13657) (paper) |
| 21 | 10,240 / 51,200 | Docs: Temporal workflow history warning at 10,240 events, termination above 51,200 (also above 2,000 Updates or 10,000 Signals) | [Temporal docs, workflow events](https://docs.temporal.io/workflow-execution/event), read 2026-11-29 (docs) |
| 22 | more than 85% | Paper, authors' own routers: RouteLLM cost reduction versus GPT-4 only, on MT-Bench, while keeping 95% of GPT-4 quality (45% on MMLU, 35% on GSM8K). Strong model GPT-4 Turbo, weak Mixtral 8x7B; MMLU routers were near random until trained with in-domain labels | [LMSYS RouteLLM, Jul 2024](https://www.lmsys.org/blog/2024-07-01-routellm/) (paper, authors' own routers) |
| 23 | 77% vs 84% | Paper: CaMeL solved 77% of AgentDojo tasks with provable security, versus 84% undefended | [Debenedetti et al., CaMeL](https://arxiv.org/abs/2503.18813) (paper) |
| 24 | more than 90% | Paper: attack success against most of 12 published prompt-injection and jailbreak defenses under adaptive attack; most had reported near 0% | [Nasr, Carlini et al., The Attacker Moves Second](https://arxiv.org/abs/2510.09023) (paper, abstract read 2026-11-29) |
| 25 | 59.4% of 138 | Vendor claim: share of SWE-bench Verified problems, among those o3 did not consistently solve, that OpenAI's audit found to have material test or description issues; one reason a leaderboard number is weak evidence | [OpenAI, Feb 2026](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (vendor claim) |

Two reading rules. First, rows 1-3 are one vendor's internal evaluation; the sound way to quote them is "Anthropic reports." Second, rows 5, 11, 16-20 are paper results from specific models and years; quote the mechanism (multiplied tokens, compounding error, reliability across trials), not the model name. Row 19's 45% is a fitted threshold, not a law: say "tends to," never "always."

### The 10 tradeoffs every staff answer must touch

For each: pick a side for the stated problem, say what evidence would flip you, and move on.

| # | Tradeoff | Lean A when | Lean B when | What flips you |
|---|---|---|---|---|
| 1 | Fixed workflow vs agent loop | Steps and rules are known, audit matters | The next step depends on a runtime observation | Long-tail failures the workflow cannot cover |
| 2 | Single agent vs multi-agent | One context and one permission set suffice; writes must stay consistent | Breadth-first, parallelizable reads that exceed one window | Quality gain per extra token below the task's value |
| 3 | Autonomy level vs risk | Irreversible or high-value actions: require approval | Reversible, low-value actions with limits and a kill switch | Wrong-action rate and approval fatigue from the eval data |
| 4 | Stuff, retrieve, compact, or remember | Small corpus: stuff and cache | Large or shifting corpus: retrieval, compaction, tiered memory | Retrieval recall, staleness, and rot at your context length |
| 5 | Quality vs latency vs cost | Quality-critical, asynchronous work: strongest model, more steps | Interactive work: small model routing, caching, parallel calls | Cost per successful task, p95 latency |
| 6 | Many narrow tools vs few general tools | Clear, distinct, well-described tools | Tool overload or large intermediate data: tool search, code execution | Tool-selection accuracy as the tool count grows |
| 7 | Control flow in code vs in the prompt | Anything involving money, permissions, or limits | Cheap, reversible, reviewable steps | A policy that changes daily and needs versioned data, not a prompt |
| 8 | Durable engine vs hand-rolled retries | Long-running, side-effecting, human-in-the-loop work | Short, idempotent, read-only calls | Operational cost of owning the engine |
| 9 | Automated evals vs human review | CI-gated regression, scale | Calibrating judges, new failure modes, high-stakes changes | Judge-versus-human agreement on a held-out set |
| 10 | Capability vs security | The agent lacks one leg of the lethal trifecta | It needs untrusted input, private data, and an outbound channel at once: isolate, split, or add a human | A defense that holds only against static attack sets |

> **Interview angle:** Never present a tradeoff as a list of options. Say "I'd choose a workflow with one model step because the refund rules are known and auditable. I'd switch to a bounded loop if more than N percent of tickets fall outside the top intents." That sentence, with a number the interviewer can disagree with, is the staff signal.

### How to use the labs

Six labs ship with the book and pair with the chapters below. Each runs in the page; none calls a network. All figures inside them are illustrative defaults you can change. Use them to build intuition for the numbers, not to memorize outputs.

| Lab | Use it to learn | Pairs with |
|---|---|---|
| trace-player | Replay one task under six architectures (ReAct, Plan-and-Execute, ReWOO, LLMCompiler, Reflexion, tree search): Play, Step, and Reset on a swimlane of LLM, tool, and executor events; toggle an injected stale tool value; edit token prices; compare calls, tokens, wall clock, and cost side by side | [Chapter 2](#chapter-2) |
| reliability-cost | Move per-step success, step count, retries, verifier catch rate, trials k, and parallel subagents; read end-to-end success, silent versus loud failures, pass@k versus pass^k, cost per success, latency, and single agent versus orchestrator | [Chapter 7](#chapter-7), [Chapter 8](#chapter-8) |
| context-budget | Watch 30 turns of context fill (system, tools, history, tool results, retrieved docs) against a window; toggle compaction, tool search, subagent offload, clearing old results, and prompt caching; read the turn where the window is hit and cost with and without caching | [Chapter 5](#chapter-5) |
| arch-picker | Answer eight questions about the problem and get a ranked shortlist with reasons, main risks, chapters to read, and overlays to add regardless of the pick | Below; [Chapter 2](#chapter-2), [Chapter 3](#chapter-3), [Chapter 4](#chapter-4) |
| injection-sim | Toggle the three legs of the lethal trifecta and five defenses against one fixed injection attack; see which stage is blocked, which exfiltration channels stay open, and what each defense does not fix | [Chapter 9](#chapter-9) |
| interview-drill | Pick one of ten prompts, run a 45-minute clock through six phases with cues, reveal the model outline after answering, and tick a 12-item staff-signal checklist (saved in your browser) | [Chapter 11](#chapter-11), [Chapter 12](#chapter-12) |

Start with the architecture picker now. Run it on three problems you might be asked tomorrow (a support agent, a coding agent, a research agent) and check that its recommendation matches the reasoning you would give out loud. When it disagrees with you, find out why before reading on: that gap is what to study.

<div class="lab" data-lab="arch-picker"></div>

### Evidence labels used in this book

Agent engineering moves fast, and much of the public evidence is vendor writing. Claims therefore carry a label:

| Label | Meaning | How to quote it |
|---|---|---|
| paper | Peer-reviewed or arXiv research | "The paper shows" |
| docs | Official documentation or a specification | "The docs state" |
| vendor claim | A company's own engineering post or internal measurement | "Anthropic reports" |
| practitioner | Blogs, interview-prep authors, and coaches | "One practitioner argues" |
| inference | The author's arithmetic or judgment | State your assumptions and show the math |
| stale | A benchmark or price that has likely moved | Quote the mechanism, not the figure |

Dates matter. Sources are dated in the text and in [Chapter 13](#chapter-13); figures were checked against the dossiers, and the numbers table against its primary sources, as of 2026-11-29. Where a source could not be opened or verified, the chapter says so. Two known cases: the original WebArena and OSWorld scores (14.41% and 12.24% best agent) are far below later reported results, which this guide did not re-verify, and prices and cache multipliers change, so re-check them before quoting dollars.

### Self-checks

<details><summary>You have 90 minutes to prepare. Which chapters do you read, and in what order?</summary>
Route A (90 minutes): this chapter's numbers and tradeoffs, then the interview playbook (Chapter 11), then workflow and loop comparisons (Chapter 3, Chapter 2), then the summary tables in runtime, evaluation, and security (Chapter 7, Chapter 8, Chapter 9), then Design 1 and the ten "(likely)" drills in Chapter 12. Skip breadth; protect the playbook and the three areas where staff answers win. The drills are not optional: saying answers aloud is what converts reading into interview performance.
</details>

<details><summary>Name the seven parts of an agent system and the failure each is most likely to cause.</summary>
Model (wrong decision or argument), loop (infinite or compounding errors), tools (overload, duplicate side effects), context (rot, stale retrieval, token blow-up), runtime (lost progress, retry storms, cost runaway), guardrails (injection, confused deputy, exfiltration), evals (one-number accuracy, uncalibrated judges, no regression suite).
</details>

<details><summary>Why is "75% success per trial" a weak reliability claim for an agent that must work every time?</summary>
Because pass^k multiplies: three required passes at 75% each gives 0.75^3, about 42% (assuming independent trials). Reliability metrics must reflect repeated trials, not a single average. The tau-bench paper makes the same point: gpt-4o succeeded on under 50% of tasks across domains (about 61% pass^1 in retail, about 35% in airline), and pass^8 fell below 25% in retail.
</details>

<details><summary>You are asked to quote "Multi-agent beats single-agent by 90%." What is the correct framing?</summary>
Anthropic reports a 90.2% gain for an Opus 4 lead with Sonnet 4 subagents versus single Opus 4, on its own internal research eval (vendor claim); in its data multi-agent systems use about 15x the tokens of chat. A separate Google study (paper) finds relative changes from +80.8% to -70.0% versus a single agent depending on task, and multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks). The staff answer is: parallel reads and compression can win; parallel writes and decisions conflict; gate by task value.
</details>
