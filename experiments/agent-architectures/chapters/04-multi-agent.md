## 4. Multi-agent architectures

This is the chapter where interviewers separate people who have read the blog posts from people who have thought about the failure modes. The topic is crowded with vocabulary (supervisor, swarm, network, blackboard, group chat, teams) and with strong, contradictory opinions (Anthropic's research system versus Cognition's "Don't Build Multi-Agents"). The goal here is a small set of mechanisms you can reason from, the numbers that bound them, and a decision procedure you can say out loud.

Evidence labels used throughout: **paper** (arXiv or peer-reviewed), **vendor claim** (a company's blog about its own system, usually on an internal eval), **docs** (official documentation), **practitioner** (an opinion or experience report), and **inference** (my synthesis, not sourced).

### 4.1 The one-paragraph answer

A multi-agent system is several LLM loops with separate context windows plus a coordination mechanism. It wins when the work is breadth-first, parallelizable, read-heavy, larger than one context window, and valuable enough to pay roughly 15x the tokens of a chat. Anthropic reports +90.2% over a single Opus 4 on its internal research eval ([vendor claim](https://www.anthropic.com/engineering/multi-agent-research-system)), and Google's controlled study finds +80.8% on a decomposable finance task ([paper](https://arxiv.org/abs/2512.08296)). It loses when the work is sequential, tightly coupled, write-heavy, or the single-agent baseline is already decent: the same Google study finds every multi-agent variant worse on sequential planning (-39% to -70%) and on SWE-bench Verified, and multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks). Much of the "multi-agent win" is really a token-budget win and a context-isolation win: Anthropic reports that token usage alone explains 80% of the variance on BrowseComp. The converged 2026 position, which both Anthropic and Cognition now state in different words, is: parallelize reads and reviews, keep writes single-threaded, centralize orchestration, make verification a first-class role, and pass artifacts by reference instead of by summary.

> **Interview angle:** Open every multi-agent answer with "I start with one agent and a measured baseline. I add agents only for breadth-first parallelism, context isolation, an independent verifier, or distinct permission domains, and I check that at matched token budget the multi-agent version actually wins." That one sentence signals you know the Google result, the Anthropic result, and the cost.

### 4.2 Why split an agent at all

People conflate five different motivations. Each has a cheaper alternative you should name before reaching for multiple agents.

| Motivation | What you actually get | Cheaper alternative to try first |
|---|---|---|
| Context isolation | A subagent can spend tens of thousands of tokens exploring and return a 1-2k-token summary (illustrative sizes); the parent stays clean | Context compaction or a summarization tool inside one agent (see [Chapter 5](#chapter-5)) |
| Parallelism | N independent searches at once; Anthropic reports up to 90% less research time on complex queries (vendor claim) | Parallel tool calls inside one agent |
| Specialization | Different prompt, tools, or model per role; fewer tools per decision | Dynamic tool loading, skills (see [Chapter 6](#chapter-6)) |
| Verification by independence | A reviewer with a clean context sees what the author cannot | Self-critique (weaker, because it shares the author's context and bias) |
| Org or ownership boundaries | Teams ship agents independently and talk over a protocol such as A2A | A monolith |

OpenAI's practical guide gives a concrete signal for splitting on specialization: its guidance (vendor docs) is that tool count alone is not the trigger, since more than 15 distinct tools can work fine while fewer than 10 overlapping ones can fail ([OpenAI guide](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf)). Synthesis (author's inference): count is the wrong unit, since overlap between tools and the token cost of their definitions drive failures. Practical triggers: defer-load or tool search once definitions pass about 10K tokens; selection accuracy reported to degrade past roughly 30-50 tools; OpenAI notes even fewer than 10 overlapping tools can confuse a model. Anthropic's January 2026 guidance (vendor claim) lists three situations where multi-agent pays: context pollution (a subtask produces over about 1,000 tokens of mostly irrelevant output), parallelizable work, and specialization; it also reports that teams spend months on elaborate multi-agent designs and then find better prompting of a single agent achieves the same result, and that multi-agent implementations typically use 3-10x the tokens of single-agent ones, a different baseline from the 4x and 15x chat figures below ([Anthropic](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them)). LangChain's docs say it plainly: a single agent with the right tools and prompt can often achieve similar results ([docs](https://docs.langchain.com/oss/python/langchain/multi-agent)).

Two axes organize every pattern below:

- Control transfer or result transfer. In a handoff, control moves to another agent, which then continues the conversation. In an orchestrator-worker call, a result moves back and the caller keeps control.
- Who decides the next step. A central coordinator, a fixed pipeline, the agents themselves, or a shared workspace.

### 4.3 Orchestrator-worker (supervisor)

<figure class="diagram" data-diagram="supervisor"></figure>

One lead agent plans, decomposes, spawns workers with scoped briefs, collects results, synthesizes, and decides whether to spawn more. Workers do not talk to each other. This single shape appears under many names: Anthropic's Research system, OpenAI's "manager" pattern (agents as tools), LangChain "subagents," Claude Code's subagent tool, the "centralized" topology in Google's study, and Cursor's planner-to-worker trees. [Chapter 3](#chapter-3) covers the fixed-decomposition version (parallelization workflow: sectioning and voting). The multi-agent version differs because the lead decides the subtasks dynamically from the input ([Anthropic](https://www.anthropic.com/research/building-effective-agents)).

```python
def lead_loop(query):
    plan = think(query)                    # extended thinking; persist plan to memory/file
    findings = []
    while True:
        briefs = decompose(plan, findings) # objective, output format, tools, boundaries
        refs = parallel_map(run_subagent, briefs)   # 3-5 in parallel in Anthropic's system
        findings += refs                   # artifact references, not transcripts
        if lead.judge(findings) == "done": # spawn more? refine the strategy?
            break
        plan = lead.replan(plan, findings)
    return synthesize(findings)            # plus a separate citation pass
```

#### Call and latency shape

Calls are roughly 1 plan call, plus the sum of every worker loop (each with k tool steps), plus r synthesis rounds. Wall-clock is plan plus the slowest worker per round plus synthesis. Google's complexity table gives LLM calls as `O(r*n*k) + O(r)` for the centralized topology: n workers, k steps each, r rounds ([paper](https://arxiv.org/abs/2512.08296)). The centralization has a price in hops. LangChain counted calls for a one-shot task: subagents need 4 model calls versus 3 for handoffs, skills, or a router, because results flow back through the main agent. On a three-domain comparison, subagents needed 5 calls and about 9K tokens, handoffs 7+ calls and 14K+ tokens, and skills 3 calls and about 15K tokens ([docs](https://docs.langchain.com/oss/python/langchain/multi-agent)). No pattern wins everywhere.

#### Strengths

- A single control point is a natural validation bottleneck. In Google's study the centralized topology contained error amplification to 4.4x, versus 17.2x for independent agents that do not communicate (paper).
- One place to enforce budget, termination, guardrails, and tracing.
- Workers are stateless and swappable, and can run a cheaper model than the lead.

#### Failure modes seen in practice

- Vague delegation produces duplicate and missing work. Anthropic's example: told only to "research the semiconductor shortage," one subagent studied the 2021 auto chip crisis while two others duplicated the 2025 supply chains (vendor claim).
- Effort misjudgment. Early versions spawned 50 subagents for a simple query. The fix was explicit scaling rules in the lead prompt: one agent with 3-10 tool calls for a fact lookup, 2-4 subagents with 10-15 calls each for a comparison, and more than 10 subagents for complex research (vendor claim).
- The lead is a context and latency bottleneck. Synchronous waves block on the slowest subagent, and the lead cannot steer workers that are running (vendor claim).
- Game of telephone. When every finding is routed through the lead's context and re-summarized, fidelity drops and tokens are wasted. Anthropic's fix is to have subagents write outputs to a filesystem or store and pass lightweight references.
- Single point of failure. If the lead's context overflows, the run dies; Anthropic saves the plan to external memory because the context truncates past about 200k tokens.
- Over-prescriptive managers that lack leaf-level context, and children wrongly assumed to share state with the parent (Cognition's report on manager Devin, practitioner).

#### Writing the brief

The brief is the interface. Anthropic's lesson is to teach the orchestrator to delegate: each worker gets an objective, an output format, guidance on tools and sources, and explicit task boundaries (vendor claim). Treat it like an API contract between humans on different teams who cannot ask follow-up questions.

```text
Objective:   Find 2025 lead times for DRAM, by manufacturer. Do not cover NAND.
Output:      JSON list of {source_url, manufacturer, lead_time_weeks, date}. Max 10 items.
Sources:     Prefer manufacturer filings and trade press; skip aggregator/SEO pages.
Boundaries:  Stop after 15 tool calls. Another worker covers 2021-2023 data.
Return:      Write full notes to /scratch/dram.md; return the path plus a 100-word summary.
```

> **Interview angle:** If asked to design a deep-research agent, give this skeleton: lead with extended thinking, classify complexity using explicit scaling rules, persist the plan, spawn 3-5 parallel subagents with structured briefs, have them write artifacts and return references, then synthesize and run a separate citation pass. Add resumable checkpoints and tracing. Mention that subagents are synchronous today and why async is hard (result coordination, state consistency, error propagation).

### 4.4 Case: Anthropic's research system (vendor claim, 2025-06-13)

The architecture: a LeadResearcher (Opus 4) saves its plan to memory and spawns 3-5 subagents (Sonnet 4) in parallel. Each subagent uses 3 or more tools in parallel with interleaved thinking, and returns findings. The lead iterates, then a CitationAgent post-processes for source attribution ([Anthropic](https://www.anthropic.com/engineering/multi-agent-research-system)).

| Reported number | What it means |
|---|---|
| +90.2% | Multi-agent (Opus 4 lead, Sonnet 4 subagents) versus single-agent Opus 4, on an internal research eval |
| about 15x / about 4x | Tokens of multi-agent versus chat / of a single agent versus chat (same June 2025 post, same chat baseline; not comparable to the 3-10x multi-agent-versus-single-agent figure from the January 2026 post) |
| 80% | Share of BrowseComp performance variance explained by token usage alone (tokens, tool calls, and model choice together: 95%) |
| up to 90% | Research-time reduction from parallel subagents and parallel tool calls |
| 40% | Task-completion-time reduction after a tool-testing agent rewrote tool descriptions |
| about 20 | Number of queries the eval started with; one LLM-judge call (0-1 score and pass/fail) beat multi-judge setups |

Read the table skeptically. The 90.2% is on Anthropic's own eval, and if token usage explains most of the variance, then a large part of the gain is spending more tokens in parallel contexts. Also note that upgrading to a stronger model (Sonnet 3.7 to Sonnet 4) beat doubling the token budget on the older model; model quality matters more than agent count.

Production lessons from the same post: runs are stateful and errors compound, so you need resumable execution with checkpoints and model-aware retries; trace decision patterns without logging contents; use rainbow deployments so in-flight agents are not broken by a new version; evaluate end state, not each turn, for agents that mutate state. The post names the non-fit explicitly: domains where all agents must share the same context or that involve many dependencies, and it says most coding tasks have fewer truly parallelizable pieces than research. See [Chapter 7](#chapter-7) and [Chapter 8](#chapter-8) for the runtime and eval details.

### 4.5 Hierarchical teams

<figure class="diagram" data-diagram="hierarchical"></figure>

Hierarchy is recursion of the supervisor pattern: a top planner delegates to mid-level managers, who delegate to workers.

```python
def manage(goal, depth):
    tasks = plan(goal)
    results = []
    for t in tasks:
        if t.is_large and depth < MAX_DEPTH:
            results.append(manage(t.goal, depth + 1))   # sub-planner
        else:
            results.append(worker(t))
    return synthesize(results)
```

Real examples: AutoGen allows nested group chats; Cursor's planners can spawn sub-planners so that planning itself is parallel and recursive; Cognition's manager Devin spawns child Devins that coordinate through an internal MCP server; Magentic-One flattens the hierarchy by having specialist agents hide low-level actions, so the orchestrator only chooses which broad capability to invoke ([paper](https://arxiv.org/abs/2411.04468)).

Costs. Latency adds per level (roughly depth times plan-plus-synthesis). Tokens multiply per level because each level re-summarizes, and each hop loses information, so the telephone problem compounds. Errors travel up the tree.

Cursor's report is instructive. Its first designs had flat agents coordinating through a shared file with locks, and they degraded badly (next section). Separating planners, workers, and a judge "solved most of our coordination problems", but an extra "integrator" role to merge work "created more bottlenecks than it solved" and was removed (vendor claim, [Cursor, Jan 2026](https://cursor.com/blog/scaling-agents)). Their July 2026 swarm write-up goes further: planners never implement and workers never plan, and they suspect the scaling comes from this context efficiency more than from parallelism itself; it is their hypothesis, not a measured result ([Cursor](https://cursor.com/blog/agent-swarm-model-economics), vendor claim).

Cognition's practical summary is that the working shape is map-reduce-and-manage, and that the spectacular demos (a browser with roughly 200k lines, a 100k-line C compiler, an LLM-training-script optimization run with 10k+ iterations; Cognition's figures) all share a simple, verifiable success criterion that most real software lacks ([Cognition 2026](https://cognition.com/blog/multi-agents-working), practitioner).

When to use: large decomposable projects (migrations, whole-repo builds) with mechanical verification. When not: anything needing a global view, or where one level of delegation already fits the work.

### 4.6 Handoff and swarm

<figure class="diagram" data-diagram="swarm-handoff"></figure>

A handoff transfers control. It is implemented as a tool call (for example `transfer_to_refund_agent`) that changes the active agent. The conversation history persists; the system prompt and tool set change. OpenAI's Swarm (educational, now superseded by the Agents SDK) spells out the loop: get a completion from the current agent, execute tools, switch agent if a tool returned an agent, update context variables, return if there were no tool calls ([Swarm README](https://github.com/openai/swarm)).

```python
active = triage
while True:
    resp = llm(active.system_prompt, history, active.tools)
    for call in resp.tool_calls:
        out = run(call)
        if isinstance(out, Agent):
            active = out                 # control transfers
    if not resp.tool_calls:
        return resp
```

In the Agents SDK, after a handoff the new agent sees the entire previous conversation unless you apply an input filter or nested-history option; handoffs stay within one run; input guardrails apply only to the first agent and output guardrails only to the last ([docs](https://openai.github.io/openai-agents-python/handoffs/)). The docs also warn that nested handoff history does not redact sensitive data.

Shape. It is a single sequential thread: one LLM call per step, no parallelism, and cost that grows with history because each agent re-reads the thread. In LangChain's counted examples, handoffs shine on repeat requests (state persists, so roughly 40-50% fewer calls on the second request) and on direct user interaction, and lose on multi-domain synthesis (7+ calls and 14K+ tokens versus 5 and about 9K for subagents) ([docs](https://docs.langchain.com/oss/python/langchain/multi-agent)).

Failure modes: ping-pong loops between agents; context lost when the history is filtered; sensitive data leaking through forwarded history; no verification step; and guardrails that silently do not run on mid-chain agents. Put authorization checks in `on_handoff` or tool-level guardrails, not in an agent-level input guardrail (see [Chapter 9](#chapter-9)).

Use handoffs for support triage, routing, and stage-gated flows where the user talks to the specialist directly. Avoid them for parallel research or work that needs several specialists' output at once.

> **Interview angle:** "What is a handoff versus a subagent call?" A handoff moves control: the receiving agent becomes active, keeps the thread, and usually talks to the user. A subagent call returns a result and the caller keeps control. Handoffs are sequential and cheap on repeat; subagents are parallel, isolated, and stateless. Add the guardrail-scope footgun and you have covered it.

### 4.7 Peer networks and group chat

In a network (decentralized, all-to-all) topology agents message each other freely. Google's study defines it as all-to-all communication over d sequential debate rounds, with memory `O(d*n*k)` and communication overhead `d*n` ([paper](https://arxiv.org/abs/2512.08296)).

Results from that study: the decentralized topology was best on dynamic web navigation (+9.2% on BrowseComp-Plus) and tool-heavy Workbench (+5.6%), but poor on planning (-41.5% on PlanCraft), with 7.8x error amplification and +263% coordination overhead.

Cursor's first design was a flat set of agents on a shared file with locks; its report is that twenty agents slowed to the throughput of two or three, and that without hierarchy agents became risk-averse and made small, safe changes (vendor claim). Cognition calls arbitrary networks of negotiating agents "mostly a distraction" (practitioner).

Claude Code agent teams are the productized peer network. Teammates each have their own context, message each other through file-based mailboxes, share a task list, and claim tasks with file locking. The docs mark the feature experimental, say it adds coordination overhead and uses significantly more tokens than a single session (more than subagents), and list research and review (teammates challenge each other's findings), new modules with separate owners, competing-hypothesis debugging, and cross-layer changes as the strongest uses ([docs](https://code.claude.com/docs/en/agent-teams)).

#### AutoGen-style group chat

A group chat puts participants on one shared thread with a manager that picks the next speaker (round-robin or an LLM selector). Only one agent works at a time; termination is decided at the manager (for example the editor says "APPROVED"); chats can be nested ([docs](https://microsoft.github.io/autogen/stable/user-guide/core-user-guide/design-patterns/group-chat.html)).

```python
while not terminated(thread):
    speaker = manager.select(thread, participants)   # round-robin or LLM selector
    thread.append(speaker.reply(thread))
```

Cost shape: one call per turn plus one per selection when an LLM selects, context equal to the full thread, and zero parallelism. Total input over N turns is N*S0 + d*N(N-1)/2 (S0 = prefix, d = tokens added per turn), so token growth is quadratic in turns: N=30 gives N(N-1)/2 = 435. It is a good prototyping model and a good human-in-the-loop model (a human can be a participant), and a weak production one: MAST traces show step repetition and unawareness of termination conditions as top failure modes. Microsoft's own successor framework favors explicit graph workflows (see [Chapter 3](#chapter-3)), which is a signal about where the industry went.

### 4.8 Blackboard

<figure class="diagram" data-diagram="blackboard"></figure>

The blackboard is a classic AI pattern (Hearsay-II). A shared workspace holds the problem state; independent knowledge sources watch it and contribute when they can; a controller decides who goes next. LLM variants:

- Salemi et al. (UMass Amherst and Google Cloud AI Research, 2025): a central agent posts requests to a blackboard and subordinate agents, each responsible for a partition of a data lake or for web retrieval, volunteer based on capability. The central agent no longer needs to know who knows what. They report 13-57% relative improvement in end-to-end success over baselines on KramaBench and modified versions of DSBench and DA-Code ([paper](https://arxiv.org/abs/2510.01285); abstract and setup read, not the full results).
- MetaGPT's shared message pool with publish/subscribe is a blackboard with subscription filters: agents publish structured messages, subscribe by role, and act only when their prerequisites arrive ([paper](https://arxiv.org/abs/2308.00352)).
- Anthropic's "subagents write to a filesystem and return references" is an artifact blackboard. Claude Code teams' shared task list and Anthropic's C-compiler harness (a git repo with lock files) are the same idea.

```python
board = {"requests": [], "facts": [], "artifacts": {}}
while not controller.satisfied(board):
    for agent in agents:                                # independent, event-driven
        new = board.items_matching(agent.subscription)
        if agent.can_help(new):
            board.post(agent.contribute(new))
```

Strengths: producers and consumers are decoupled; agent count scales without N-squared channels; heterogeneous experts fit naturally; the board is the audit trace. Weaknesses: consistency problems (concurrent writes, stale reads, conflicting facts; see section 4.15), information overload without subscription filters, and opportunistic scheduling that is non-deterministic and hard to evaluate. Google's taxonomy paper notes classical blackboards assume structured messages, which limits direct applicability to natural-language agents. Use it when many heterogeneous knowledge sources exist and no coordinator can know which expert applies; skip it for fixed pipelines or small N.

### 4.9 Debate

<figure class="diagram" data-diagram="debate"></figure>

Du et al. (2023): N copies of a model answer independently, each reads the others' answers, critiques and revises, repeat for R rounds, then take the consensus or a majority vote ([paper](https://arxiv.org/abs/2305.14325)).

```python
answers = [llm(q) for _ in range(N)]
for _ in range(R):
    answers = [llm(q + " Using other agents' solutions as advice, update: " + others(answers, i))
               for i in range(N)]
return majority(answers)
```

Calls are `N*(R+1)`; latency is R+1 sequential rounds, each parallel over N; context grows with the number of answers shown per round.

The paper's numbers (ChatGPT, 3 agents, 2 rounds): arithmetic 67.0 to 81.8; GSM8K 77.0 to 85.0 (majority vote alone 81.0, reflection 75.0); chess move validity 29.3 to 45.2; MMLU 63.9 to 71.1; biography factuality 66.0 to 73.8. Gains plateaued around four rounds. The authors observed that agents were agreeable, and that prompting them to be stubborn lengthened debates and improved answers.

The critique matters just as much. Smit et al. (ICML 2024) find multi-agent debate does not reliably outperform self-consistency or ensembling, is sensitive to hyperparameters, and is costly ([paper, abstract read](https://arxiv.org/abs/2311.17371)). Failure modes: sycophantic convergence on a wrong answer (same model, correlated errors), cost, and consensus mistaken for correctness. Google's study finds decentralized debate-like topologies degrade sequential tasks and amplify errors.

Use it for closed-ended reasoning or factual QA with no verifier, and for adversarial review of plans. Do not use it when you have a programmatic verifier (tests, compiler, oracle): use the verifier. Cognition reports that its code review loop works best when the reviewer shares no context with the coder (practitioner); my inference is that this clean context, not "debate" as such, is the active ingredient.

### 4.10 Role-play and SOP pipelines

#### CAMEL (role-play with inception prompts, 2023)

Two agents, an AI user (instructor) and an AI assistant (executor), cooperate in a loop. A task-specifier expands the human's idea; inception prompts fix roles, forbid role flipping, require a response format, and define termination (a done token) ([paper](https://arxiv.org/abs/2303.17760)). Cost is two calls per turn, strictly sequential, quadratic in conversation length, so the authors cap conversations at 40 messages. They name four failure modes: role flipping, the assistant repeating the instruction, flake replies ("I will..." without doing the thing), and infinite loops of thanks and goodbyes. In the paper's human evaluation CAMEL beat a single gpt-3.5-turbo response in 76.3% of comparisons (10.4% losses, 13.3% draws); that baseline is weak and old, so do not quote it as evidence that role-play beats a modern single agent (inference). Its legacy is the lesson that every later system adds explicit termination, structure, and orchestrator control.

#### MetaGPT (SOPs as pipelines)

MetaGPT encodes human Standard Operating Procedures as an assembly line of roles (product manager, architect, project manager, engineer, QA). Agents hand over structured artifacts (PRD, design documents, interface specs) rather than chat, through a shared pool with publish/subscribe, and the engineer gets executable feedback with up to three debug retries ([paper](https://arxiv.org/abs/2308.00352), ICLR 2024).

Reported numbers: HumanEval 85.9% and MBPP 87.7% Pass@1 with GPT-4; on its SoftwareDev benchmark, executability 3.75 of 4 versus 2.25 for ChatDev, with human revision cost 0.83 versus 2.5. In the role ablation, an engineer alone scored 1.0 executability at $0.915 and all four roles scored 4.0 at $1.385, so roles raised quality at about 1.5x cost (small sample). ChatDev uses a "chat chain" of waterfall phases and "communicative dehallucination" (agents ask for specifics before answering); I read only its [abstract](https://arxiv.org/abs/2307.07924).

Why SOPs help: typed intermediate artifacts reduce telephone distortion, fixed order removes coordination uncertainty, and each stage is verifiable. Why they disappoint: in the MAST traces, MetaGPT failed 60.0% and ChatDev 66.7% of ProgramDev tasks with GPT-4o; MetaGPT had 60-68% fewer design and inter-agent failures than ChatDev but 1.56x more task-verification failures ([paper](https://arxiv.org/abs/2503.13657)). Structurally an SOP pipeline is prompt chaining with persona names ([Chapter 3](#chapter-3)): good when the human process is known and stable, brittle when the plan must change.

### 4.11 Magentic-One: a ledger-based orchestrator

Magentic-One (Microsoft, Nov 2024) is an orchestrator with four specialists (WebSurfer, FileSurfer, Coder, ComputerTerminal) and two nested loops ([paper](https://arxiv.org/abs/2411.04468)):

- Outer loop: maintains a task ledger of facts (given, to look up, to derive), educated guesses, and a plan. The plan is a hint, not a contract. Agent contexts are cleared on each re-plan.
- Inner loop: updates a progress ledger by answering five questions: is the request satisfied, are we looping, is forward progress being made, who speaks next, what is the instruction. A stall counter (threshold 2) triggers reflection and a re-plan.

```python
# outer loop
ledger = facts + guesses + plan(team_descriptions)
reset_all_agents()
# inner loop
stalls = 0
while True:
    q = orchestrator.answer_five_questions(ledger, conversation)
    if q.done: return q.answer
    stalls = stalls + 1 if (q.looping or not q.progress) else 0
    if stalls > 2:
        ledger = reflect_and_replan(ledger); break   # back to outer loop
    agents[q.next].act(q.instruction)
```

Numbers from the paper: GAIA test 38.0% (GPT-4o plus o1-preview; 32.3% with GPT-4o only), AssistantBench 27.7%, WebArena 32.8%, described as competitive with state of the art (human GAIA performance 92%). Ablations on GAIA validation: removing the ledgers (plain AutoGen group-chat orchestrator) cost 31%; removing any one agent cost 21% (Coder, Terminal) to 39% (FileSurfer). The authors state the runs take dozens of LLM calls, several US dollars, and tens of minutes per task; team membership is fixed and idle agents distract the orchestrator; there is no cross-task learning. Its stall detection is itself an LLM judgment. In MAST, Magentic-One traces failed 62.0% on GAIA.

The lesson to carry: structure beats free-form conversation. Replace "an LLM picks the next speaker" with an explicit plan, explicit progress questions, and an explicit stall trigger.

### 4.12 Anthropic versus Cognition, and how to reconcile them

#### The 2025 argument

Cognition's "Don't Build Multi-Agents" (2025-06-12, practitioner/vendor) rests on two principles: share full agent traces, not just messages; and actions carry implicit decisions, so conflicting decisions carry bad results. The illustration is a Flappy Bird task split in two: one subagent builds a Mario-style background, another builds a bird in a different style, and neither can see the other's actions. Their recommendation is a single-threaded linear agent, plus a context-compression model for very long tasks. They note Claude Code's subagents are the purposefully simple case: they do not work in parallel with the main agent and mostly answer well-defined questions ([Cognition](https://cognition.ai/blog/dont-build-multi-agents)).

#### The 2026 update

In April 2026 Cognition published "Multi-Agents: What's Actually Working" ([post](https://cognition.com/blog/multi-agents-working), vendor claim). Parallel-writer swarms still do not work. What does is multiple agents contributing intelligence while writes stay single-threaded:

1. Clean-context review loop. Devin Review catches an average of 2 bugs per PR, about 58% of them severe (vendor claim). It works best when the coder and reviewer share no context beforehand, because the reviewer reasons backward from the diff; a communication bridge lets the coder filter the reviewer's findings against user intent.
2. "Smart friend." A small, fast primary model calls a frontier model as a tool, sharing a fork of its full context and asking broad questions. With a weak primary model it did not work well, since the ceiling is the primary's ability to know when to escalate; across frontier models it works as a capability router.
3. Manager Devin spawning child Devins. Managers over-prescribe, children assume shared state that does not exist, and cross-agent messaging does not happen by default.

Their summary: multi-agent systems work best when writes stay single-threaded and the extra agents contribute intelligence rather than actions.

#### Reconciliation

| Question | Anthropic Research | Cognition (2025) |
|---|---|---|
| What do subagents produce? | Findings to read (read-only) | Code and edits (write) |
| Do outputs need to be mutually consistent? | Mostly no; the lead reconciles in a synthesis step | Yes: style, interfaces, assumptions |
| Where is the cost of a wrong implicit decision? | One weaker finding among many | A broken merged artifact |
| What does each worker see? | Its own brief; the lead reconciles results in a synthesis step | Its own brief; siblings cannot see each other's actions |

Both sides agree on the mechanism, which is context. A parallel reader's decisions are inputs that a synthesizer can weigh; a parallel writer's decisions are commitments that must compose. Anthropic's own post says coding has fewer parallelizable pieces and that shared-context domains fit poorly, and the Cognition footnote says both reached similar conclusions about read-only agents being the first area of applicability. Both sources are vendors describing their own products, so treat the framing as informed opinion, not a neutral measurement; the neutral evidence is the Google and MAST studies below.

> **Interview angle:** "Anthropic says multi-agent wins; Cognition says don't. Who is right?" Both, in different regimes. Parallelize reads (research, search, review) where each worker's output is an input to a synthesizer. Keep writes single-threaded, or partition ownership with strict interface contracts and mechanical verification. Then add that token spend is the biggest driver in Anthropic's data, so multi-agent is partly a way to spend more tokens usefully.

### 4.13 Subagents as context isolation

The safest sliver of multi-agent is the subagent as a context firewall. In Claude Code a subagent has a separate context window, its own system prompt, a tool allowlist, permissions, and optionally a different model (for example a cheaper one for exploration). It can spend a long exploration (tens of thousands of tokens, as an illustration) and return only a summary, so the parent context stays clean. Built-ins include Explore (read-only search) and Plan (read-only research in plan mode), which start without the project instructions file to stay cheap ([docs](https://code.claude.com/docs/en/sub-agents)).

What it costs:

- It saves context, not tokens. Each subagent sends its own requests, which count toward the same usage limits (docs).
- Lossy summary. The parent cannot see what the subagent looked at or ignored, so it may re-verify.
- Statelessness. LangChain notes subagents are stateless by design: repeat calls cost the same (4 calls each) but isolation is strong.
- Description bloat. Claude Code warns when subagent descriptions exceed 15,000 tokens combined.
- Write conflicts unless isolated; worktree isolation gives a subagent its own repo copy.

Design rule (inference): use subagents for read-only question answering and verification; make the returned artifact a reference plus a short summary; run a dedicated verifier with minimal context that tests black-box. Anthropic's January 2026 guidance recommends exactly that verification-subagent shape for coding, and recommends decomposing by context rather than by problem type, since a planner/implementer/tester/reviewer split loses context at every handoff. For why context hygiene matters, see [Chapter 5](#chapter-5).

### 4.14 What controlled evidence says

#### Google's scaling study (paper)

Kim et al. compare single-agent systems (SAS) with four multi-agent architectures under controlled conditions ([arXiv 2512.08296](https://arxiv.org/abs/2512.08296); v3 reports 260 configurations over six benchmarks, while the earlier blog reported 180 over four; I use v3). Benchmarks include Finance-Agent, BrowseComp-Plus, PlanCraft, Workbench, Terminal-Bench, and SWE-bench Verified.

| Architecture | Coordination overhead vs SAS (paper's overhead metric) | Error amplification (vs SAS = 1.0x) | Best result | Worst result |
|---|---|---|---|---|
| Independent (no talking, outputs concatenated) | +58% | 17.2x | +1.7% Terminal-Bench | -70.0% PlanCraft; -14.9% SWE-bench Verified |
| Centralized (orchestrator) | +285% | 4.4x | +80.8% Finance-Agent | -50.3% PlanCraft; -19.2% Terminal-Bench |
| Decentralized (all-to-all) | +263% | 7.8x | +74.5% Finance; +9.2% BrowseComp-Plus | -41.5% PlanCraft |
| Hybrid | +515% | 5.1x | +73.1% Finance | -39.1% PlanCraft; collapse on the 16-tool Workbench |

Further findings from the same paper:

- Mean MAS delta over all benchmarks is -0.3% with a 95% confidence interval from -58.7% to +77.2%. Averages hide that multi-agent is a high-variance bet.
- Baseline paradox: multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks). Reported coefficient -0.236, p=0.004.
- Coordination efficiency: SAS 0.466 versus 0.074-0.234 for multi-agent systems (a 2-6x penalty). Tool-heavy tasks suffer a coordination tax (interaction coefficient -0.096, p=0.002).
- A predictor built from task features picked the best architecture for 87% of held-out configurations (random 20%, capability-only 54%); cross-validated R-squared is 0.373 in v3 (0.413 with an alternative capability metric; the blog reported 0.513 on the earlier set).
- The overhead column is the paper's coordination overhead per topology; the paper translates it to 1.6x-6.2x the single-agent token budget at matched performance, while the experiments themselves matched total reasoning-token budget across systems. Read "+263%" as coordination cost, not as an extra bill you would pay on top of an equal-budget baseline.

How to read it: errors in independent agents are never checked, so they add up; an orchestrator is a verification chokepoint, which is why centralized contains amplification. Communication overhead is paid in tokens whether or not it helps. Sequential tasks lose because splitting a chain among agents inserts lossy handoffs into every step. These are my interpretation of why (inference); the numbers are the paper's.

#### MAST: why multi-agent systems fail (paper)

Cemri et al. (Berkeley, NeurIPS 2025 Datasets and Benchmarks) annotated 1,642 traces from 7 frameworks (ChatDev, MetaGPT, HyperAgent, AppWorld, AG2, Magentic-One, OpenManus) with GPT-4o, Claude 3.7, Qwen, and CodeLlama. The taxonomy came from 150 traces by grounded theory (inter-annotator kappa 0.88; LLM judge kappa 0.77). Failure rates of the studied systems ranged 41% to 86.7% on different benchmarks (AG2 41.0% on OlympiadBench; MetaGPT 60.0%; Magentic-One 62.0% on GAIA; ChatDev 66.7%; HyperAgent 74.7% on SWE-bench Lite; AppWorld 86.7%), so the numbers are not comparable across systems ([paper](https://arxiv.org/abs/2503.13657)).

There are 14 failure modes in three categories. The paper's percentages differ slightly across figures and versions, so remember the shape: roughly 40% / 35% / 25%.

| Category | Modes (share where I verified it) |
|---|---|
| FC1 System design and specification (~40-44%) | Disobeying the task spec (11.8%), disobeying the role spec (1.5%), step repetition (15.7%), loss of conversation history (2.8%), unaware of termination conditions (12.4%) |
| FC2 Inter-agent misalignment (~32-35%) | Conversation reset (2.2%), failing to ask for clarification (6.8%), task derailment (7.4%), information withholding (0.85%), ignoring another agent's input (1.9%), reasoning-action mismatch (13.2%) |
| FC3 Task verification (~24%) | Premature termination (6.2%), no or incomplete verification (8.2%), incorrect verification (9.1%) |

Three takeaways. First, failures are design problems, not only model weakness: with the same model, better ChatDev role specifications and a final-say role gave +9.4%, and adding a high-level objective verification step gave +15.6%. Second, the authors argue FC2 failures are not a wire-format problem: MCP and A2A standardize message formats, yet the same errors occur when agents in one framework talk in natural language, which they attribute to a collapse of theory of mind (agents cannot model what peers need); this is their interpretation, not a test of those protocols. Third, verification must be multi-level; a compile-only check passes a buggy chess game. The authors also claim the gains of multi-agent systems over single-agent or best-of-N baselines often remain minimal. Caveat (inference): most traces come from 2024-25 GPT-4o-era frameworks and code-generation benchmarks, so newer frontier models may shift the distribution.

### 4.15 Shared state: locks, OCC, and ownership

Frame multi-agent coordination as a distributed-systems problem, with one twist: LLM agents are non-deterministic, lossy, and do not know when their view is stale (inference). Interviewers like this section because it is where your systems background shows.

| Problem | Multi-agent form | Mitigations reported in sources |
|---|---|---|
| Lost update, write conflict | Two agents edit the same file or decide the same question | Single writer (Cognition 2026); worktree isolation per subagent (Claude Code docs); partitioned ownership; merge agents |
| Locking | Agents claim tasks or files | Carlini's compiler: lock files in a `current_tasks/` directory synced via git; Claude Code teams: file locking on task claims; Cursor: locks held too long or never released, agents failing while holding locks |
| Optimistic concurrency (OCC) | A write fails if state changed since it was read | Cursor replaced locks with OCC, which it called simpler and more robust, but that did not fix risk aversion |
| Stale reads | Agent acts on an old view of the world | Magentic-One clears all agent contexts on re-plan; Google cites divergent world states between agents (second-hand, not verified by me) |
| Hot spot | All agents hit the same non-parallelizable bug | Carlini's fix was oracle decomposition: GCC compiled most files while the new compiler handled the rest, so each agent tested a different slice |
| Lossy replication | State passes via summaries | Pass artifact references through a filesystem or store; typed artifacts (MetaGPT); share full traces when affordable |
| Ordering and causality | B depends on A's decision | Task DAGs that unblock dependents (agent teams); SOP stage gates |
| Idempotency and side effects | A retry repeats an external action | Container isolation; resume from checkpoint, not restart; Magentic-One authors report agents repeating a failed login until the account was temporarily suspended |
| Durability | Crash mid-run | Checkpoints, resume, rainbow deploys; A2A tasks with IDs, polling, and push notifications (see [Chapter 7](#chapter-7)) |
| Consensus | Sub-agents return conflicting facts | Orchestrator arbitration; an independent clean-context verifier; do not use debate-to-consensus for truth |
| Schema drift on a shared board | Free-text posts | Typed messages and subscription filters (MetaGPT) |

Cursor's data points (vendor claims; [Jan 2026 post](https://cursor.com/blog/scaling-agents) and [swarm post](https://cursor.com/blog/agent-swarm-model-economics)): lock-based coordination collapsed 20 agents to the throughput of 2-3; OCC was simpler and more robust but did not fix risk aversion; separating planners, workers, and a judge solved most of the coordination problems. In the later swarm design the failure modes became split-brain (two subtrees deciding the same question; fixed by prompting planners to make design decisions themselves), planner contention (shared design documents, compile-checked references, a reconciler), merge conflicts (a neutral third-party merge agent), and oversized files that stall everyone (flag, block commits, decompose). They also report building a custom version-control system because Git's coarse locks became the bottleneck, and a cost result on a build-SQLite-from-its-manual task: an Opus 4.8 planner with Composer 2.5 workers cost $1,339 against $10,565 for GPT-5.5 in both roles, every model mix reached similar quality, and workers carried at least 69% of tokens. I checked these figures against the post but could not reproduce them, so treat them as a vendor claim that illustrates asymmetric model assignment (see section 4.17).

Anthropic's C compiler experiment (Carlini, [2026-02-05](https://www.anthropic.com/engineering/building-c-compiler), vendor claim): 16 parallel agents across nearly 2,000 Claude Code sessions over two weeks, just under $20k, about 2B input and 140M output tokens, producing a 100,000-line compiler. It is a fair picture of both what is possible when the task has a strong oracle (tests plus a reference compiler) and what it costs.

Rule of thumb (inference): make the shared artifact the source of truth, make the owner unique, and make verification mechanical. If two agents must write the same thing, you want one agent.

> **Interview angle:** "How do you keep parallel coding agents from stepping on each other?" Prefer not to have parallel writers on one artifact. If you must: partition ownership by file or module, isolate each agent in a git worktree, serialize merges through a merge step, gate merges on tests and CI, and use optimistic concurrency or task claims rather than long-held locks. Cite the Cursor finding that lock-based coordination collapsed throughput, and that moving to planners, workers, and a judge solved most of the coordination problems (vendor claim).

### 4.16 A2A: agent-to-agent across organizations

<figure class="diagram" data-diagram="a2a"></figure>

The Agent2Agent protocol (a Linux Foundation project; specification 1.0.0; accepted into the Agentic AI Foundation as a Growth Stage project in August 2026) is an open standard for interoperability between independent, opaque agent systems from different vendors or organizations ([spec](https://a2a-protocol.org/latest/specification/), [AAIF announcement](https://a2a-protocol.org/latest/blog/2026/08/27/a-new-chapter-for-a2a-joining-the-agentic-ai-foundation/)). It builds on HTTP, JSON-RPC 2.0, and server-sent events, with gRPC and REST bindings. Principles: enterprise-ready (auth, tracing), async-first (long-running and human-in-the-loop), modality-agnostic, and opaque execution: agents collaborate without sharing internal thoughts, plans, or tool implementations.

Core objects:

- Agent Card: discovery document with identity, skills, endpoint, and auth requirements.
- Task: a stateful unit of work with a lifecycle: SUBMITTED, WORKING, COMPLETED, FAILED, CANCELED, REJECTED, plus interrupted states INPUT_REQUIRED and AUTH_REQUIRED (written TASK_STATE_* in the 1.0 spec).
- Message, Part, Artifact: the content exchanged; `contextId` groups related tasks.
- Operations: send message, streaming, get task, list tasks, cancel task, with push notifications via webhooks.

Relation to MCP: MCP is vertical (agent to tools and resources, structured and often stateless); A2A is horizontal (agent to agent, stateful and multi-turn). They are complementary: A2A between agents, MCP inside each ([A2A and MCP](https://a2a-protocol.org/latest/topics/a2a-and-mcp/)). See [Chapter 6](#chapter-6) for MCP.

The tension to mention (inference, grounded in the Cognition and MAST results): A2A is opaque by design, which is the opposite of "share full traces." That is right across organizational boundaries, where you cannot share traces with a vendor. But it means A2A delegation inherits the unshared-context and implicit-decision problems, and MAST argues that standardized message formats do not address semantic misalignment. Use A2A for cross-team or cross-vendor delegation and long-running delegated tasks with IDs, polling, and push. Inside one product, use in-process subagents: lower latency and full control of context.

### 4.17 Cost, latency, and reliability

<div class="lab" data-lab="reliability-cost"></div>

Use the lab above to see how per-step success, step count, retries, and a verifier compound. Its sliders cover per-step success, steps, retries per step, verifier catch rate, trials k, parallel subagents m, the orchestrator token multiplier and plan-and-synthesis success, plus token, price, cache, and latency inputs. It reports end-to-end success, silent wrong answers versus loud failures, pass@k versus pass^k, cost per task and per success, and latency, and it compares a single agent with an orchestrator (success multiplied by plan-and-synthesis success, cost multiplied by the token multiplier, latency with m workers). It models independent steps and does not model the extra verification a multi-agent design can add, so treat it as intuition. Set retries and verifier catch rate to 0 to reproduce the arithmetic below; the defaults (one retry, 70% catch rate) lift the 20-step chain at p = 0.95 from 36% to about 71%. The arithmetic behind it is worth knowing cold.

#### Reliability compounds along a chain

If each step succeeds independently with probability p, a chain of n steps succeeds with p to the n. With p = 0.95: 10 steps give 0.60, 20 steps give 0.36. With p = 0.99: 10 steps give 0.90, 20 steps give 0.82. (These are arithmetic illustrations, not measurements; real steps are correlated.) Multi-agent systems can raise this by adding independent verification (fan-out then check), or lower it by inserting more lossy handoffs into the chain. Google's error amplification numbers (4.4x with an orchestrator check, 17.2x without) are the empirical version of this argument. Anthropic makes the stateful version: errors compound over long runs, so you need checkpoint-and-resume instead of restart.

#### Cost multipliers

| Source | Number | Label |
|---|---|---|
| Agent versus chat | about 4x tokens | Anthropic June 2025 (vendor claim) |
| Multi-agent versus chat | about 15x tokens | Anthropic June 2025, same post and same chat baseline as the 4x (vendor claim) |
| Multi-agent versus single agent, equivalent task | 3-10x tokens | Anthropic Jan 2026 (vendor claim); different post and baseline, do not merge with the rows above |
| Coordination overhead by topology (paper's metric, roughly extra token budget) | +58% / +285% / +263% / +515% (independent / centralized / decentralized / hybrid) | Google (paper) |
| Claude Code agent teams | significantly more than a single session, and more than subagents | docs |
| Magentic-One | several USD and tens of minutes per task (authors' statement) | paper |
| C compiler (16 agents) | about $20k, 2B input tokens | Anthropic (vendor claim) |

Illustration with made-up round numbers (inference): if a chat answer is 5k tokens, an agent run is about 20k at 4x, and a multi-agent run is about 75k at 15x. If multi-agent quality improves 1.9x on a hard research query but the query is worth cents, the economics fail; if the query is worth a consultant hour, they pass. Tokens scale roughly linearly in agents times steps for fan-out work, but you pay duplication: briefs, tool definitions repeated per worker, and shared files re-read by many.

#### Levers for controlling cost

- Scaling rules in the lead prompt, so trivial queries do not spawn a team.
- Hard caps on subagent count, tool calls, and wall-clock, per task.
- Cheaper models for workers and routers, a strong model for planning and judging (Cursor reports $1,339 for an Opus 4.8 planner with Composer 2.5 workers versus $10,565 for GPT-5.5 in both roles, vendor claim).
- Return summaries plus artifact references, not transcripts.
- Share cacheable prefixes across workers where the provider supports prompt caching.
- Measure cost per successful task, not cost per call.
- Capability routing, as in the "smart friend" pattern: escalate to an expensive model only when needed.

The latency picture: parallelism cuts wall-clock for independent work (Anthropic reports up to 90% for research), but every sequential hop adds latency, and synchronous waves wait for the slowest worker. A support triage that hands off twice is slower than one agent with two tools.

### 4.18 Decision rules

Run these in order.

1. Is a single agent with good tools and prompt plus a workflow (chain, route, parallelize; [Chapter 3](#chapter-3)) enough? Measure it. If it scores above roughly 45% on the task, Google's regression found returns from adding agents tend to turn negative (a coefficient across normalized configurations, not a law), so default to stopping here unless the task decomposes cleanly.
2. Is the work parallelizable and read-heavy (research, search, analysis, review)? Use orchestrator-worker, read-only workers, artifact references, 3-5 workers, explicit scaling rules.
3. Would exploration pollute the main context (subtasks producing over about 1,000 tokens of mostly irrelevant output)? Use a subagent as a context firewall that returns a summary.
4. Do you need independent verification? Use a fresh-context reviewer, and prefer a programmatic verifier over an LLM one when possible.
5. Is it staged routing with the user talking to the specialist? Use handoffs, and put authorization in tool or handoff hooks.
6. Does the work write to a shared artifact? Keep writes single-threaded. If you must parallelize, partition ownership, isolate in worktrees or branches, use OCC rather than long locks, serialize merges, and gate on mechanical verification.
7. Many heterogeneous knowledge sources with no coordinator that knows who knows what? Consider a blackboard with typed messages and subscription filters.
8. High-entropy exploration with no verifier (dynamic web navigation, competing hypotheses)? A peer topology or debate is defensible, at roughly 3.6x the single-agent token budget in the paper's framing (decentralized, +263% overhead).
9. Cross-organization boundary? A2A.
10. Is the process known and stable? An SOP-style pipeline, which is a workflow by another name.

Always set a stop condition (max turns, budget, stall detection), put a verifier at the end, and instrument per-trace failure-mode tags, loop and stall counters, termination reasons, tool-call duplication rate, tokens and calls per task, p50 and p95 wall-clock, and the ratio of multi-agent error rate to single-agent error rate.

#### Comparison table

| Pattern | Control | Parallel? | Call shape | Best at | Typical failure |
|---|---|---|---|---|---|
| Single agent | one loop | tool-level only | O(k) | sequential, coupled, tool-heavy tasks | context overflow, long-horizon drift |
| Orchestrator-worker | central | yes | `O(r*n*k)+O(r)` | breadth-first research, read-only | vague briefs, duplicate work, lead bottleneck, telephone |
| Hierarchical | tree | per level | multiplied by depth | large decomposable projects | compounding summary loss, manager without leaf context |
| Handoff and swarm | active-agent switch | no | 1 per step, history grows | support triage, stage-gated flows | ping-pong, filtered-context loss, guardrail gaps |
| Peer network and debate | none (consensus) | within rounds | `O(d*n*k)` | high-entropy exploration, closed-form reasoning | sycophantic convergence, 7.8x error amplification |
| Blackboard | opportunistic or controller | yes | event-driven | many heterogeneous experts | stale or conflicting state, non-determinism |
| SOP pipeline | fixed order | no | sum of stages plus retries | stable human workflows | brittleness, verification gaps |
| Ledger orchestrator | central plus stall detection | no | dozens of calls | general web, file, and code tasks | inefficient actions, cost per task |
| Group chat | manager picks speaker | no | turn plus selection | prototypes, human in the loop | repetition, termination failures |

### 4.19 Numbers to remember

| Number | Meaning | Source and label |
|---|---|---|
| about 15x / about 4x | Tokens of multi-agent / agent versus chat | [Anthropic](https://www.anthropic.com/engineering/multi-agent-research-system), vendor claim |
| +90.2% | Opus 4 lead plus Sonnet 4 subagents versus single Opus 4, internal research eval | Anthropic, vendor claim |
| 80% | BrowseComp variance explained by token usage | Anthropic, vendor claim |
| up to 90% | Research-time cut from parallelism | Anthropic, vendor claim |
| 3-5 subagents, 3+ parallel tools each | Anthropic's parallelism | Anthropic |
| 50 | Subagents spawned for a trivial query in early versions | Anthropic |
| +80.8% / -70.0% | Best / worst multi-agent delta versus single agent | [Google](https://arxiv.org/abs/2512.08296), paper |
| 17.2x vs 4.4x | Error amplification: independent versus centralized | Google, paper |
| about 45% | Single-agent accuracy above which multi-agent returns tend to turn negative (regression coefficient across normalized configurations, not a law) | Google, paper |
| 41%-86.7% | Failure rates of 7 open-source multi-agent systems | [MAST](https://arxiv.org/abs/2503.13657), paper |
| 1,642 traces, 14 modes, 3 categories | MAST scale | MAST, paper |
| +9.4% / +15.6% | Same-model gains from a role-spec fix / a high-level verification step | MAST, paper |
| -31% | Magentic-One without ledgers | [Magentic-One](https://arxiv.org/abs/2411.04468), paper |
| 85.9% / 87.7% | MetaGPT HumanEval / MBPP Pass@1 | [MetaGPT](https://arxiv.org/abs/2308.00352), paper |
| GSM8K 77 to 85 | Debate versus single agent, 3 agents, 2 rounds | [Du et al.](https://arxiv.org/abs/2305.14325), paper |
| 2 bugs/PR, about 58% severe | Devin Review | [Cognition 2026](https://cognition.com/blog/multi-agents-working), vendor claim |
| 20 agents to throughput of 2-3 | Lock-based coordination | [Cursor](https://cursor.com/blog/scaling-agents), vendor claim |
| 16 agents, about $20k, 2B input tokens | C compiler | [Anthropic](https://www.anthropic.com/engineering/building-c-compiler), vendor claim |
| 13-57% | Blackboard relative gain | [Salemi et al.](https://arxiv.org/abs/2510.01285), paper |
| 40 | CAMEL message cap | [CAMEL](https://arxiv.org/abs/2303.17760), paper |

### 4.20 Common mistakes

- Reaching for multi-agent before measuring a strong single-agent baseline.
- Parallel writers to one artifact with no ownership, merge, or verification story.
- Vague briefs ("research X") with no objective, output format, or boundaries.
- Routing every result through the lead's context instead of passing artifact references.
- No stop condition, no per-task budget, no scaling rules; the lead spawns a crowd for a trivial query.
- Using debate or "agents agree" as a verifier when a test, compiler, or oracle exists.
- Assuming the protocol (MCP, A2A) fixes misalignment. It fixes the wire format, not what agents understand about each other.
- Putting an authorization guardrail on a mid-chain agent in a handoff design, where it does not run.
- Evaluating turn by turn. For agents that mutate state, evaluate the end state, and add failure-mode tagging so you get a histogram, not just a success rate (see [Chapter 8](#chapter-8)).
- Comparing multi-agent to single-agent at unequal token budgets, which credits architecture for what spending bought.
- Role personas as a substitute for capability; roles help mostly by structuring artifacts and verification.

### 4.21 Interview playbook for this chapter

Questions you should be able to answer in two minutes each (see [Chapter 11](#chapter-11) for the delivery format):

- Single versus multi-agent: the five legitimate reasons to split (section 4.2), the roughly 45% baseline hedge (a regression coefficient, not a law), matched-budget measurement.
- Design a deep-research agent: lead, scaling rules, parallel subagents, artifact references, citation pass, checkpoints, rubric-based LLM judge plus human spot checks starting from about 20 queries.
- Why multi-agent systems fail: MAST categories and the two interventions that helped.
- Orchestrator versus peer: validation bottleneck and the 4.4x versus 7.8x versus 17.2x numbers.
- Parallel coding agents: ownership, worktrees, OCC, hierarchy, mechanical gates, Carlini's oracle decomposition.
- Cost control: scaling rules, caps, cheap workers, references, cost per successful task.
- If a model gets 3x better next year, does multi-agent matter? Parallelism and context isolation are structural and persist; teams of personas that compensate for weak models fade. Google's blog post (not the paper) says smarter models do not replace the need for multi-agent systems but accelerate it, only when the architecture is right; the paper itself shows a capability ceiling. Anthropic observed a model upgrade beat doubling the token budget. Frame as a trend, not a fact (inference).

### 4.22 Self-checks

<details><summary>1. Name the legitimate reasons to use more than one agent (section 4.2 lists five), and the cheaper alternative to try first for each.</summary>
Context isolation (try compaction or a summarization tool), parallelism (parallel tool calls in one agent), specialization (dynamic tool loading or skills), independent verification (self-critique is the weaker option), and organizational boundaries (monolith). A good answer also says to measure a single-agent baseline first.
</details>

<details><summary>2. Your single-agent baseline scores 70% on a sequential, tightly coupled task. Should you add agents? Why?</summary>
No, not by default. Google's controlled study finds multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks), and all multi-agent variants lost on sequential planning (-39% to -70%). Splitting a chain inserts lossy handoffs and communication overhead into every step, and you pay +58% to +515% coordination overhead depending on topology, with a 2-6x coordination-efficiency penalty. Improve the single agent, add a verifier, or use a workflow instead.
</details>

<details><summary>3. Explain how Anthropic's research system and Cognition's "Don't Build Multi-Agents" can both be right.</summary>
Anthropic's workers are parallel readers whose outputs are inputs to a synthesizer, so mild inconsistencies are tolerable and the lead reconciles them. Cognition's objection is to parallel writers, whose actions carry implicit decisions (style, interfaces, assumptions) that must compose; siblings cannot see each other's actions, so they conflict. Both converge on read-only parallelism, single-threaded writes, and clean-context review; Anthropic itself says coding has fewer parallelizable parts. Add that token spend explains 80% of Anthropic's BrowseComp variance.
</details>

<details><summary>4. What are the three MAST failure categories, and which two interventions improved the same model?</summary>
System design and specification (roughly 40%: step repetition, termination, spec violations), inter-agent misalignment (roughly 35%: reasoning-action mismatch, derailment, not asking for clarification), and task verification (roughly 25%: premature, missing, or incorrect verification). On the same model, better role specifications gave +9.4% and a high-level objective verification step gave +15.6%.
</details>

<details><summary>5. Two coding agents must edit the same codebase in parallel. List the mechanisms you would use and one thing from the evidence that argues against locks.</summary>
Partition ownership by file or module, give each agent its own git worktree, merge through a serialized step, gate merges on tests and CI, use optimistic concurrency or short task claims, and keep a hierarchy so planners resolve design questions. Against locks: Cursor reported that lock-based coordination collapsed 20 agents to the throughput of 2-3 (locks held too long, never released), and that optimistic concurrency was simpler and more robust (vendor claim).
</details>

<details><summary>6. What is the difference between a handoff and a subagent call, and what guardrail footgun does the OpenAI Agents SDK handoff have?</summary>
A handoff transfers control: the new agent becomes active, keeps the conversation (full history unless filtered), and usually talks to the user. A subagent call returns a result to a caller that keeps control. In the Agents SDK, input guardrails run only on the first agent and output guardrails only on the last, so a check on a mid-chain specialist will not run; enforce authorization in handoff callbacks or tool guardrails. Nested history also does not redact sensitive data.
</details>

<details><summary>7. Why does a centralized topology contain error amplification better than an independent one, and what does it cost?</summary>
In Google's study, centralized amplified errors 4.4x versus 17.2x for independent agents (decentralized 7.8x). The orchestrator is a validation bottleneck that can catch and reconcile worker outputs; independent agents' outputs are concatenated unchecked. The cost is +285% coordination overhead (independent: +58%), orchestrator-bound latency, and a single point of failure.
</details>

<details><summary>8. A2A already standardizes messages between agents. Why does that not solve multi-agent misalignment?</summary>
MAST argues that inter-agent misalignment failures (reasoning-action mismatch, ignored input, withheld information) are not fixed by standardized message formats such as MCP or A2A, because they occur even when agents in one framework communicate in natural language: agents cannot model what peers need. This is the authors' interpretation, not a test of those protocols. A2A also executes opaquely by design, so delegated work does not share the caller's context or traces, which reintroduces Cognition's unshared-context problem. It is the right tool across organizational boundaries, not a fix for coordination quality.
</details>
