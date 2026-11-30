## 3. Workflow patterns and orchestration frameworks

[Chapter 2](#chapter-2) covered the single-agent loop, where the model decides every next step. This chapter covers the other end of the spectrum and the middle: systems where your code decides the next step, or where code and model share the decision. Then it covers the frameworks that package these ideas, and when you should not use them.

If you only remember one thing from this chapter: **the design question is not "agent or not". It is "at each node of the system, who owns the control flow, code or model, and what do I give up when the model owns it?"** Most strong production systems are a deterministic skeleton with a few bounded agentic cells.

Evidence labels used below: **vendor claim** (vendor blog, docs, or self-reported eval), **paper** (peer-reviewed or arXiv), **docs** (official documentation, a statement of behavior rather than a result), **practitioner opinion**, and **author's inference** (my synthesis, not stated in a source). Framework APIs move fast. In the interview, quote concepts, not method names.

### 3.1 Workflows versus agents

#### The definition everyone quotes

Anthropic's ["Building effective agents"](https://www.anthropic.com/research/building-effective-agents) (published 2024-12-19, page modified 2026-10-09) draws the line that interviewers now assume you know:

- **Workflows** are "systems where LLMs and tools are orchestrated through predefined code paths."
- **Agents** are "systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks."
- Both are "agentic systems."

Anthropic's advice (vendor claim): "we recommend finding the simplest solution possible, and only increasing complexity when needed," because agentic systems "often trade latency and cost for better task performance." The page now carries a 2026 banner saying much of the tooling landscape has changed since the original post. The taxonomy is still what people quote.

OpenAI's [practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) draws the line slightly differently. An agent uses the LLM "to manage workflow execution and make decisions." Applications that integrate LLMs without using them to control execution (simple chatbots, single-turn LLMs, classifiers) "are not agents." A single-agent system runs in a loop until an exit condition: a final-output tool is called, the model replies with no tool calls, an error occurs, or max turns is hit.

The practitioner view comes from Dex Horthy of HumanLayer, in [12-Factor Agents](https://github.com/humanlayer/12-factor-agents) (practitioner opinion). Most products billing themselves as agents "are not all that agentic." A lot of them are "mostly deterministic code, with LLM steps sprinkled in at just the right points." He says the good ones do not follow the "here's your prompt, here's a bag of tools, loop until you hit the goal" pattern. Separately, he reports (an anecdote, covered in 3.14) that teams who grab a framework hit a 70-80% quality bar and then stall.

#### The control-flow spectrum

Author's inference. Left is more deterministic; right is more model-driven:

```
single LLM call -> prompt chain -> router -> parallel fan-out -> orchestrator-workers
   -> evaluator-optimizer loop -> single-agent tool loop -> multi-agent (manager / handoff / swarm)
   ^ code decides the next step                              ^ model decides the next step
```

Moving right buys you handling of open-ended path length and recovery from states nobody anticipated. It costs you predictability, a bound on cost and latency, and testability. A staff-level answer names both sides of that trade at every node, not just the product as a whole.

#### When to use an agent: the screens

OpenAI's guide gives three screens for when a workflow is not enough (vendor claim):

1. Decisions that need nuanced judgment or handle exceptions (refund approval).
2. Rulesets so large and tangled that they have become unwieldy to maintain (vendor security reviews).
3. Heavy interpretation of unstructured data (processing an insurance claim).

"Otherwise, a deterministic solution may suffice." Anthropic's "Building effective agents" adds that agents suit open-ended problems where it is hard or impossible to predict the number of steps, in an environment you trust, with ground truth from the environment at each step. Its two examples are coding with tests and customer support with tool access and a clear resolution metric. Anthropic's multi-agent research post adds the economic screen: the value of the task must be high enough to pay for the extra tokens.

Microsoft's Agent Framework docs say it most bluntly: "If you can write a function to handle the task, do that instead of using an AI agent."

> **Interview angle:** Start from path predictability and error cost, not from the technology. "If I can enumerate the steps, I use a workflow: bounded cost, unit-testable steps, gates between them. I give the model control only where the path cannot be enumerated, the environment gives ground truth each step, and the task is worth roughly 4x or more chat-level tokens. I build the single-call baseline first and show a number that justifies each added layer."

### 3.2 The building block: the augmented LLM

Every pattern below assumes an LLM call that is already augmented with retrieval, tools, and memory. The model generates its own search queries, selects tools, and decides what to retain. Anthropic recommends investing in "an easy, well-documented interface for your LLM" and cites MCP as one integration route ([Chapter 6](#chapter-6)).

A single augmented call with good retrieval and few-shot examples is, per Anthropic, "usually enough" for many applications (vendor claim). Treat it as the baseline that every more elaborate pattern must beat on your eval set ([Chapter 8](#chapter-8)). If you cannot show the delta, you have not earned the complexity.

### 3.3 Prompt chaining

**Mechanism.** Decompose the task into a fixed sequence of subtasks. Each LLM call consumes the previous output. Optional programmatic **gates** between steps check that the run is on track before spending more tokens.

<figure class="diagram" data-diagram="chaining"></figure>

```python
outline = llm("outline", task)
if not gate(outline):          # deterministic check: schema, length, required sections
    return fail("bad outline")
draft = llm("write", outline)
final = llm("translate_and_polish", draft)
return final
```

**Why it works.** Each call is an easier problem than the whole task, so accuracy goes up. Anthropic frames it as trading latency for accuracy. Steps are individually testable, and a cheap gate catches drift early before you pay for the later calls.

**Cost shape.** N calls, strictly sequential. Latency is the sum of the N latencies; cost is roughly linear in N.

**Failure modes.**

- Errors compound with no gate. Plain arithmetic: if each step is independently 95% reliable, a 5-step chain succeeds 0.95^5, about 77% of the time, and a 10-step chain about 60%. Gates and retries are how you push the per-step number up.
- Brittleness. The fixed decomposition breaks on inputs that do not fit it.
- Lossy hand-offs. If you pass summaries between steps, later steps are conditioned on whatever the summary dropped (author's inference).

**Use when** the task decomposes "easily and cleanly" into fixed subtasks: generate marketing copy then translate it; write an outline, validate it, then write the document. **Do not use when** the number or shape of steps depends on the input.

**Neighbors.** A chain is the degenerate case of a DAG. Add a loop back from a later step and it becomes evaluator-optimizer.

**Measure.** Per-step pass rate, gate rejection rate, end-to-end success, cost per task.

### 3.4 Routing

**Mechanism.** Classify the input, then dispatch to a specialized prompt, model, or tool set. Anthropic's stated benefits (vendor claim): separation of concerns, because "without this workflow, optimizing for one kind of input can hurt performance on other inputs," and cost routing, sending easy queries to a small model and hard ones to a larger one. The classifier can be an LLM or a traditional classification model.

<figure class="diagram" data-diagram="routing"></figure>

```python
label = classify(query)                      # small model or classic classifier
handler = ROUTES.get(label, fallback_flow)   # explicit fallback, never a KeyError
return handler(query)
```

**Cost shape.** One cheap classifier call plus one handler, which may itself be a chain. Latency overhead is the classifier latency.

**Failure modes.**

- Misclassification is a silent single point of failure. Nothing downstream knows the input was misrouted unless you build a fallback or escalation path.
- Category drift as the product grows (author's inference). New input types appear that no route fits.
- Confidently wrong routing to a route that happily answers the wrong question.

**Measure.** Router accuracy and the confusion matrix, plus a per-route eval. A router that is 95% accurate but misroutes the highest-risk category is worse than the number suggests, so weight by consequence.

**Relation to other patterns.** The OpenAI Agents SDK handoff is routing implemented as a tool call the model makes. In a manager pattern the routing decision is an agent-as-tool call ([Chapter 4](#chapter-4)).

> **Interview angle:** "I would route with the cheapest component that is accurate enough: a rules or embedding classifier first, a small model second. I'd always include an 'other' route that escalates, log the router's confidence, and review the confusion matrix weekly. The route also decides which model tier and which tool set the handler gets, so routing is both my cost lever and my blast-radius lever."

### 3.5 Parallelization: sectioning and voting

Two different ideas share one name.

**Sectioning.** Independent subtasks run in parallel and code aggregates the results. Anthropic's examples (vendor claim): one instance answers the user while another screens for inappropriate content (a guardrail), and automated evals where each call scores a different aspect. Its claim is that LLMs "generally perform better when each consideration is handled by a separate LLM call."

**Voting.** The same task runs k times, or with k different prompts, and code aggregates by majority or threshold. Anthropic's examples are code vulnerability review and content moderation, with tunable thresholds to balance false positives against false negatives.

<figure class="diagram" data-diagram="parallelization"></figure>

```python
results = await asyncio.gather(*[llm(p, x) for p in prompts])   # k calls in parallel
return aggregate(results)                                       # majority, threshold, merge
```

**Cost shape.** k calls. Wall-clock latency is roughly the slowest call plus aggregation, and cost is k times a single call. The real constraints are provider rate limits and tail latency: the p99 of the maximum of k calls is much worse than the p99 of one call (author's inference).

**Failure modes.**

- Correlated errors. Same model, same prompt, same wrong answer: voting buys cost, not accuracy. The arithmetic: if errors were independent and each vote were 70% accurate, a majority of 5 would be right about 84% of the time. Real votes from one model are correlated, so the real gain is smaller. Diversify the prompts, the models, or the evidence given to each voter.
- Aggregation logic is where the bugs live: ties, one voter failing, disagreement thresholds.

**Guardrail latency is this pattern, productized.** OpenAI Agents SDK input guardrails default to running in parallel with the agent. That is the best latency, but "the agent may have already consumed tokens and executed tools before being cancelled." Blocking mode means the agent never starts. Use blocking for destructive intents and parallel for chat-like ones.

**Measure.** Per-aspect quality for sectioning. For voting, agreement rate against accuracy, since high agreement with low accuracy means correlated errors.

### 3.6 Orchestrator-workers

**Mechanism.** A central LLM dynamically decomposes the task, delegates to worker LLMs, and synthesizes their results. The difference from sectioning is that "subtasks aren't pre-defined, but determined by the orchestrator based on the specific input." Anthropic's examples are multi-file code changes and multi-source search.

<figure class="diagram" data-diagram="orchestrator-workers"></figure>

```python
plan = orchestrator.plan(task)                    # LLM emits subtasks as structured output
results = await gather(*[worker(s) for s in plan.subtasks])
answer = orchestrator.synthesize(task, results)   # optionally replan if gaps remain
```

Who is the "agent" here depends on who writes the plan. If code fixes the sub-agents and the LLM only fills in the briefs, it is a workflow. If the LLM can spawn arbitrary workers and loop, it is an agent. This is why the pattern sits on the boundary.

**Cost shape.** One plan call, W workers in parallel, one synthesis call, multiplied by the number of replanning rounds. Latency is roughly plan plus the slowest worker plus synthesis.

**Strengths.** It scales breadth, and each worker gets a clean context window. Context isolation is the real benefit, not parallelism alone.

**Failure modes.** The orchestrator-to-worker brief is the weak link. Anthropic's multi-agent research system ([post, 2025-06-13](https://www.anthropic.com/research/multi-agent-research-system), vendor claim) saw early agents spawn 50 subagents for simple queries, duplicate work, and leave gaps when briefs were short (a brief like "research the semiconductor shortage" led to subagents exploring overlapping topics). Their fixes:

- Each brief carries an objective, an output format, guidance on tools and sources, and task boundaries.
- Effort-scaling rules in the lead prompt: simple fact-finding uses 1 agent and 3-10 tool calls; comparisons use 2-4 subagents with 10-15 calls each; complex research uses 10 or more subagents.
- Subagents write artifacts to external storage and return lightweight references, which avoids a "game of telephone" through the lead's context.

**The counter-argument.** Cognition's ["Don't Build Multi-Agents"](https://cognition.ai/blog/dont-build-multi-agents) (2025-06-12, practitioner opinion from a coding-agent vendor) argues that parallel workers that write or act make conflicting implicit decisions. Its illustration: two subagents build a mismatched game background and bird. The shared principle with Anthropic is context sharing. The reconciliation (author's inference): parallelize reads and verification, serialize writes unless the interfaces between workers are strictly contracted. [Chapter 4](#chapter-4) takes this further.

**Case study: Harvey playbook review.** Harvey's engineering post "How We Rebuilt Playbook Review as a Multi-Agent System" (2026-09-02, vendor claim, covered in [Chapter 10](#chapter-10)) is a clean pipeline-to-orchestrator migration. Version 1 was a pipeline of prompts. Version 2 is a lead "lawyer" orchestrator with dozens of parallel rule subagents, each editing its own branch of a versioned document model, followed by a reconciliation step that merges branches and escalates conflicts to the lead. Harvey reports risk classification going from 59% to 77% and the redline rubric from 53% to 87%, at a cost of average latency rising from 2.6 to 3.8 minutes (+47%). The benchmark is internal: built with Harvey's in-house legal team and scored by a committee of three frontier-model LLM judges. Its trade study rated a rule-based workflow as moderate quality with excellent latency, a single agent as excellent quality with unacceptable latency, and orchestrator plus subagents as excellent quality with good latency and high complexity. The lesson is the isolation mechanism: branches plus a reconciler are what make parallel writers safe.

### 3.7 Evaluator-optimizer

**Mechanism.** A generator produces; an evaluator critiques against explicit criteria; the loop repeats until the output passes or a budget runs out. Anthropic says it fits when "LLM responses can be demonstrably improved when a human articulates their feedback" and the LLM can supply that feedback.

<figure class="diagram" data-diagram="evaluator-optimizer"></figure>

```python
feedback = None
for i in range(MAX_ITERS):                    # always bounded
    out = generate(task, feedback)
    verdict = evaluate(out, rubric)           # tests / schema / compiler beat an LLM judge
    if verdict.ok:
        return out
    feedback = verdict.critique
return best_so_far_or_escalate()
```

**Cost shape.** Two calls per iteration, sequential, bounded by MAX_ITERS. The expected number of iterations is your real cost number, so track the distribution, not the mean.

**Failure modes.**

- Rubber-stamp evaluators. Anthropic's multi-agent systems post (2026-01-23) describes an "early victory problem" in verification subagents: the verifier runs a couple of tests and declares success. Mitigations: concrete criteria, comprehensive checks, negative tests, and explicit instructions to run the full suite.
- Self-preferential bias when generator and evaluator share context (named as a single-context failure mode in Anthropic's dynamic-workflows post, vendor claim; no rate is given). Give the evaluator a fresh context.
- Oscillation. The critique flips the output between two states and never converges.

**Design rule (author's inference).** The evaluator is only as good as its ground truth. Prefer executable verifiers: unit tests, a type checker, a schema validator, a SQL `EXPLAIN`, a link checker. Reach for an LLM judge only when no executable check exists, and then give it a narrow rubric. This is the same point as in [Chapter 2](#chapter-2): self-critique without external grounding often does not help.

**Measure.** Pass rate by iteration number (if iteration 3 rarely rescues anything, cap at 2), and evaluator agreement with human labels on a sample.

### 3.8 The autonomous agent loop

Anthropic's definition of the agent end of the spectrum is "typically just LLMs using tools based on environmental feedback in a loop." It needs ground truth from the environment at each step (tool results, code execution), may pause for human checkpoints, and has stop conditions such as a maximum number of iterations. It is for "open-ended problems where it's difficult or impossible to predict the required number of steps." The costs Anthropic names: "higher costs, and the potential for compounding errors." Test in sandboxes with guardrails.

The 12-factor version of the loop is framework-free and worth memorizing:

```python
context = [initial_event]
while True:
    next_step = await llm.determine_next_step(context)   # structured output = tool call
    context.append(next_step)
    if next_step.intent == "done":
        return next_step.final_answer
    result = await execute_step(next_step)               # deterministic code
    context.append(result)
```

**Cost shape.** N sequential steps, with N unbounded unless you cap it. Each step re-sends a growing context. Step i (i = 1..N) sends S0 + d*(i-1) input tokens, where S0 is the fixed prefix (system prompt, tool definitions, task) and d is the tokens added per step. Total input = N*S0 + d*N(N-1)/2, so cost grows quadratically in steps without prompt caching or compaction. With N=30, N(N-1)/2 = 435; with N=50, it is 1,225 (author's inference; arithmetic, not a measured result). Anthropic measured that agents "typically use about 4x more tokens than chat interactions" (vendor claim, June 2025; the 15x multi-agent figure in the same post uses the same chat baseline).

Everything about reasoning loops (ReAct, plan-and-execute, ReWOO, Reflexion, tree search, CodeAct) is in [Chapter 2](#chapter-2). Everything about when to add more agents is in [Chapter 4](#chapter-4). The point to carry from this chapter: the loop is one node type among several, not the whole architecture.

### 3.9 Pattern comparison

| Pattern | Who decides the flow | Calls and latency shape | Best signal for use | Typical failure | Key metric |
|---|---|---|---|---|---|
| Single call plus retrieval | N/A | 1 call | "Usually enough" (Anthropic) | Missing information | Quality vs baseline |
| Prompt chain | Code | N sequential; sum of latencies | Clean fixed decomposition | Error compounding; no gates | Per-step pass rate |
| Routing | Classifier | 1 cheap plus 1 handler | Distinct input categories | Misroute | Router accuracy, confusion matrix |
| Sectioning | Code | k parallel; max latency | Independent aspects | Aggregation bugs | Per-aspect quality |
| Voting | Code | k parallel; k times cost | Need confidence | Correlated errors | Agreement vs accuracy |
| Orchestrator-workers | LLM plans, code runs | 1 plus W plus 1, times rounds | Unknown subtasks, breadth | Vague briefs, over-spawning | Coverage, token spend |
| Evaluator-optimizer | Code loop, LLM critique | 2 per iteration, bounded | Clear criteria, feedback helps | Rubber-stamp or oscillation | Pass rate vs iterations |
| Single agent loop | LLM | N sequential, growing context | Open-ended, trusted environment | Runaway, compounding error | Task success, cost per task, turns |
| Manager (agent-as-tool) | LLM | Nested loops | One owner of the answer | Context duplication, 3-10x tokens vs a single agent (January 2026 Anthropic post; a different baseline from the 4x and 15x chat figures) | Delegation accuracy |
| Handoff | LLM per hop | Hops times a loop | Triage to specialists | Lost context, ping-pong | Routing accuracy, loops per task |
| Swarm | LLM, emergent | Unbounded without limits | Exploration | Non-termination | Handoff counts |

### 3.10 Dynamic workflows: the 2026 twist

Anthropic's ["A harness for every task: dynamic workflows in Claude Code"](https://claude.com/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code) (2026-06-02, vendor claim) describes the model writing a small JavaScript harness on the fly. The harness uses primitives like `agent(prompt, opts)`, `parallel()`, and `pipeline()`. `agent()` accepts a `schema` for validated JSON output, a `model`, and an `isolation` option (worktree or remote). The post lists six composable patterns:

1. Classify and act.
2. Fan out and synthesize.
3. Adversarial verification.
4. Generate and filter.
5. Tournament, using pairwise comparisons because "comparative judgment is more reliable than absolute scoring."
6. Loop until done.

The stated rationale is three single-context failure modes: agentic laziness, self-preferential bias, and goal drift caused by lossy compaction. Interrupted workflows resume where they left off. The post's own caveat: this costs more tokens and is for "complex, high value tasks."

The convergence across vendors is notable (author's inference). Google ADK 2.0 has code-driven "dynamic workflows" with automatic checkpointing. Microsoft Agent Framework has an experimental Python functional `@workflow` API with per-step caching. The industry is moving from static graph DSLs toward "ordinary code plus durable checkpoints," with the model optionally writing that code. The DAG moves from design time to run time, trading predictability for fit. The risk: model-generated orchestration code is harder to test and audit and needs sandboxing.

### 3.11 Deterministic DAG, state machine, or LLM-driven loop

Pick the control-flow substrate for each region of your system.

| Dimension | Deterministic DAG / pipeline | State machine / cyclic graph | LLM-driven loop (agent) |
|---|---|---|---|
| Who picks the next step | Code (static edges) | Code (conditional edges); LLM output feeds the predicates; a node may route itself | The model, each turn |
| Cycles | None, by definition | Explicit and bounded | Implicit and unbounded unless capped |
| Typical implementations | Airflow, Prefect, Dagster, Inngest (named in 12-factor), Strands Workflow, ADK Sequential/Parallel | LangGraph `StateGraph`, Strands Graph, Microsoft Agent Framework graph, ADK 2.0 Workflow graph, pydantic-graph | OpenAI Agents SDK Runner, Claude Agent SDK, Strands Agent, smolagents, a raw `while` loop |
| Failure recovery | Retry the node or step | Resume from checkpoint; fork from an earlier state | The error goes into context and the model adapts (12-factor factor 9) |
| Testability | Unit-test each step; golden outputs | Test nodes and routing predicates; replay checkpoints | Outcome and end-state evals; non-deterministic |
| Cost and latency bound | Known in advance | Bounded by graph plus loop caps | Unknown; enforce max turns, tokens, and cost |
| Observability | Per step | Per node, per super-step | Per turn, per span |
| Best for | Known, stable procedures | Known skeleton with a few model-decided branches, human gates, long-running durability | Open-ended path length in a trusted environment |

A history lesson that comes up in interviews: 12-factor agents says the promise of agents was that "you get to throw the DAG away," and then argues "it turns out this doesn't quite work." It recommends owning your control flow and wrapping the loop in a stateless reducer. OpenAI's guide criticizes declarative graphs as "cumbersome" once workflows get dynamic and prefers code-first orchestration. That is vendor positioning against LangGraph (author's inference), though ADK shipping code-first dynamic workflows next to graphs partly validates the point.

#### A decision procedure you can say out loud

1. Write the single augmented call baseline and measure it on 20-50 realistic cases.
2. Can you list the steps? Yes: build a chain or DAG with gates. No: continue.
3. Are there distinct input classes with different handling? Add a router.
4. Are there independent subtasks? Parallelize them. Is a second opinion worth k times the cost? Vote, with diverse voters.
5. Is the decomposition input-dependent but the work read-only and breadth-first? Orchestrator-workers.
6. Is there an executable or well-defined quality check and does feedback measurably help? Evaluator-optimizer, bounded.
7. Is path length truly unpredictable, the environment trustworthy, and the task valuable? An agent loop, inside a sandbox, with max turns, token and cost caps, and gates on irreversible actions.
8. Do you need to pause for humans or survive restarts? Add durable state ([Chapter 7](#chapter-7)) and put the approval between tool selection and tool invocation.

Try the picker below. It asks eight questions (step predictability, parallel breadth, latency budget, what the agent can change in the world, task length, tool count, budget per task, and whether you can check answers automatically) and ranks twelve architectures from this chapter and Chapters 2 and 4. You get the top three with a score, reasons it fits, a "Watch" note and a main risk, plus add-ons such as approval gates and a durable runtime. It is a scoring heuristic, not a verdict: use it to rehearse the reasoning above, then defend the pick out loud.

<div class="lab" data-lab="arch-picker"></div>

### 3.12 Case studies: the skeleton-plus-cells shape

Three production systems show how real teams combine these patterns. Details are in [Chapter 10](#chapter-10).

- **Intercom Fin** (official posts, vendor claims). An explicit fixed pipeline, not a free-form loop: refine the query, retrieve, rerank, generate with a policy-aware answer model that answers or escalates, then validate before responding. Intercom reports an average resolution rate of 76% across 12,000+ customers ([intercom.com/fin](https://www.intercom.com/fin)). Author's inference: for a narrow, high-volume domain a fixed pipeline with specialized models and a validation step is a defensible fit on cost, latency, and safety; Intercom does not publish a comparison against a general loop.
- **Decagon Agent Operating Procedures** (official post). Natural-language procedures mix flexible steps with validation executed in code (refunds, identity verification). The guardrail is code, not prompt text.
- **Harvey** (official posts). The Assistant is one agent with tool bundles and "no custom orchestration," because newer models are good at calling tools in a loop and bespoke orchestration blocks interoperability. The Playbook review, by contrast, moved from a pipeline to orchestrator-workers because quality mattered more than latency. Same company, two architectures, because the tasks differ.

The pattern across all three (author's inference): decide per task, keep side effects and policy checks in code, and accept model-driven control only where the path really varies.

### 3.13 The framework landscape

#### Why this section is short on API details

The APIs below changed repeatedly during 2025-2026 (Google ADK deprecated its fixed workflow agents; AutoGen was archived). Learn each framework's core abstraction, its control-flow model, and its sharp edge. Those transfer. Method names do not. Evidence below comes from official documentation read in November 2026, not from running the code.

#### LangGraph (LangChain)

Positioning (docs): a "low-level orchestration framework and runtime for long-running, stateful agents" that "does not prescribe prompts or agent architecture." Higher-level options (LangChain agents, Deep Agents) are built on top. You can mix deterministic and LLM-driven steps in one graph.

Core model:

- **State, nodes, edges.** A `StateGraph` has a typed state schema (each key is a channel), nodes that are functions returning partial updates, and fixed or conditional edges.
- **Reducers.** Each state key has a binary reducer, `new = reducer(current, update)`. The default overwrites; `operator.add` and `add_messages` append (`add_messages` also updates by message ID, which human-in-the-loop edits need). Parallel branches writing the same key must have a reducer. Choosing the reducers is the main design decision in a LangGraph state schema.
- **Super-steps.** Execution is Pregel-style message passing in discrete super-steps. Parallel nodes share a super-step, and the run ends when every node is inactive.
- **Send and Command.** `Send` does dynamic fan-out (the orchestrator-workers map-reduce). `Command` updates state and routes, and is also the type you resume with.
- **Checkpointers.** State is persisted at super-step boundaries, keyed by `thread_id`. Stores hold cross-thread long-term memory. In production, use Postgres. The in-memory saver loses state on restart, checkpoints grow without bound (you must prune), and `thread_id` must be under 255 characters for the Postgres saver.
- **Interrupts.** `interrupt(value)` pauses anywhere in a node, persists state, and waits indefinitely. You resume with `Command(resume=...)` on the same `thread_id`.
- **Time travel.** Replay from a prior checkpoint re-executes later nodes, including LLM calls, so results may differ. It is not a cache read. Fork creates a new branch through `update_state`, and the original history stays intact. Interrupts always re-fire.
- **Fault tolerance.** Per-node `RetryPolicy` (defaults: 3 attempts, 0.5 s initial interval, backoff factor 2, 128 s cap, jitter), per-node timeouts, and error handlers after retries.

The two semantics that decide whether you ship a bug:

1. **The node restarts from its beginning on resume.** Code before `interrupt()` runs again. Any side effect before it must be idempotent.
2. **Retries are at-least-once, not exactly-once.** The docs use a payment example and tell you to derive idempotency keys from durable state. A lost acknowledgement is "unknown," so query the provider rather than assuming failure.

```python
def refund_node(state):
    # Everything above interrupt() re-runs on resume: keep it pure or idempotent.
    key = f"refund:{state['order_id']}"              # idempotency key from durable state
    decision = interrupt({"action": "refund", "amount": state["amount"]})
    if decision["approved"]:
        payments.refund(state["order_id"], state["amount"], idempotency_key=key)
    return {"status": "done" if decision["approved"] else "denied"}
```

This is pseudo-code for the idea, not a verified snippet. The side effect sits after the interrupt and carries an idempotency key, so a rerun or retry cannot charge twice.

When it earns its place: durable, resumable, human-gated, branching workflows, with the most complete durable-execution and approval story among the open-source frameworks I checked (author's inference). When it does not: a short single-agent loop, where schema boilerplate buys nothing. Typical bugs: side effects before `interrupt()`, a missing reducer on a parallel-written key, unbounded checkpoint growth, assuming replay is deterministic.

#### OpenAI Agents SDK

Positioning (docs): "very few abstractions." Agents (instructions, tools, handoffs, guardrails), agents-as-tools, handoffs, guardrails, sessions, tracing, human-in-the-loop, MCP tools, sandbox agents, and realtime or voice. It is the production successor of Swarm, and the pitch is "Python-first": orchestrate with native language features, not a graph DSL. The docs say to use the raw Responses API when you want to own the loop and state, and the SDK when you want a runtime for turns, tools, guardrails, handoffs, and sessions.

Orchestration, per the docs: LLM-orchestrated (agents-as-tools or handoffs) or code-orchestrated (structured output to classify, chain agents, a `while` loop with an evaluator, `asyncio.gather`). "Orchestrating via code makes tasks more deterministic and predictable, in terms of speed, cost and performance." Mix freely.

**Handoffs** are tools named `transfer_to_<agent>`. You can add `input_type` for model-provided metadata, an `on_handoff` callback, and `input_filter` or opt-in nested history to control what the next agent sees. By default the new agent sees the full conversation. Nested history "does not redact sensitive data."

**Guardrail scoping is the footgun** (docs):

| Guardrail type | Where it runs |
|---|---|
| Input guardrail | Only for the first agent in the chain |
| Output guardrail | Only for the agent producing the final output |
| Tool guardrail | Around function-tool calls, including local MCP tools; not handoffs, hosted tools, or `Agent.as_tool()` directly |

So a guardrail attached to a mid-chain specialist will not run. A tripwire raises an exception and halts. Input guardrails run in parallel by default (latency over safety) or in blocking mode.

Also: sessions are client-side conversation memory with many backends; tracing is on by default and `trace_include_sensitive_data` defaults to true; tracing is unavailable under Zero Data Retention. There is no built-in durable-execution engine comparable to LangGraph checkpointers (pause and resume goes through `RunState` and sessions, not a replayable per-step log) (author's inference). Strands' comparison page lists it as "OpenAI-first; others via LiteLLM," a competitor's claim to verify.

#### Google ADK

Docs state three composition styles as of ADK 2.0. Template workflow agents (Sequential, Parallel, Loop) run deterministically with no LLM consulted for orchestration, and are now marked **deprecated** in the Python, TypeScript, Go, and Kotlin docs, "superseded by more flexible workflow structures": graph-based workflows (`Workflow(edges=[...])`, nodes can be LLM agents, plain functions, tools, or human input, with typed schemas) and dynamic workflows (programmatic orchestration with `ctx.run_node(...)`, ordinary loops and conditionals, automatic checkpointing so successful sub-nodes are skipped on resume).

The lesson for the interview (author's inference): fixed composition primitives did not survive contact with real control-flow needs. That is API churn risk you inherit when you build on a framework.

#### Microsoft Agent Framework, AutoGen, and Semantic Kernel

Microsoft Agent Framework (MAF) is described in its docs as the direct successor of AutoGen and Semantic Kernel: AutoGen's agent abstractions plus Semantic Kernel's enterprise features (session state, type safety, middleware, telemetry) plus graph-based workflows for explicit multi-agent control. It supports Python and .NET, with Go in public preview. Workflows come in two forms: a graph builder with typed executors, edges, fan-out and fan-in, and super-step checkpoints; and an experimental Python functional `@workflow` API with native control flow and per-step result caching. Its docs reserve agents for open-ended, conversational, or autonomous tool use and workflows for well-defined steps or explicit ordering.

**AutoGen is archived.** Its README says Microsoft is providing no bug fixes, security fixes, new features, or support, directs new users to MAF, and says that as it transitions to archived they "continue to advise against production use." Takeaway (author's inference): the group-chat style of multi-agent that AutoGen popularized lost to explicit graphs and workflows at the vendor that created it, and the framework went from the v0.2 API to a redesigned Core and AgentChat architecture to archived. That is lifecycle risk.

#### CrewAI

Two layers (docs, vendor claims): **Flows**, the event-driven backbone with state management and conditional logic, and **Crews**, teams of role-playing autonomous agents with goals, tools, and delegation. Official advice: "For any production-ready application, start with a Flow," and use a Crew inside a Flow step when you need a team to handle a specific complex task that needs autonomy. This is the same deterministic outer skeleton plus autonomous inner cell shape as everywhere else (author's inference). I did not verify CrewAI's marketing claims; treat them as vendor claims.

#### Pydantic AI

Docs describe five levels of complexity: a single agent; agent delegation (an agent calls another inside a tool, the parent regains control, and usage should be threaded through so limits apply); programmatic hand-off (application code picks the next agent and passes message history); a graph-based state machine (`pydantic-graph`); and Deep Agents. Control levers include `UsageLimits` (request, tool-call, token, and cost limits), Temporal durable execution, and Logfire (OpenTelemetry) tracing. Its stance on graphs is a good quote: they are "a nail gun," and "if you're not confident a graph-based approach is a good idea, it might be unnecessary"; for most agents, plain Python and the multi-agent patterns are the shorter road.

#### smolagents (Hugging Face)

A minimal library, with agent logic in roughly a thousand lines (docs). The first-class `CodeAgent` emits its actions as Python code, which gives "natural composability (function nesting, loops, conditionals)" within one step. It is secured through sandboxed executors (Modal, Blaxel, E2B, Docker). `ToolCallingAgent` does conventional JSON tool calls. Code-as-action collapses several chained tool-call turns into one generated program. The trade-off (author's inference) is a mandatory sandbox and harder auditing of intent ([Chapter 9](#chapter-9)).

#### DSPy and GEPA

DSPy is on a different axis: it is not an orchestrator but a programming and optimization model. "Program, don't prompt." You declare **Signatures** (typed input and output), compose **Modules** (`Predict`, `ChainOfThought`, `ReAct`, custom modules), write a **Metric** as a plain Python function, and an **Optimizer** compiles the program against that metric by tuning instructions, demonstrations, or weights.

Optimizer menu from the docs: `BootstrapFewShot` (start here), `MIPROv2` (Bayesian search over instructions and demos), `GEPA` (reflective evolutionary instruction search; the metric must return a score plus textual feedback), `BootstrapFinetune` (weights), and others. `.compile()` returns a copy; compile once, save, and serve cheaply. Docs warn GEPA and MIPROv2 "can spend hundreds of dollars in LM calls on a single run." Demo tuning "tends to overfit; instruction-tuning tends to generalize," which the docs flag as not a universal law. Most teams start prompt-only and graduate to finetuning only when prompt-only plateaus.

Numbers (paper, authors' own benchmarks, and the authors overlap): the [DSPy paper](https://arxiv.org/abs/2310.03714) reports that, for GPT-3.5 and llama2-13b-chat respectively, compiled pipelines beat standard few-shot prompting "generally by over 25% and 65%," and pipelines with expert-written demonstrations by up to 5-46% and 16-40%. The [GEPA paper](https://arxiv.org/abs/2507.19457) reports that, across six tasks, GEPA outperforms GRPO by 6% on average (up to 20%) while using up to 35 times fewer rollouts, and outperforms the prompt optimizer MIPROv2 by over 10% (for example +12% accuracy on AIME-2025).

Use it when you have a dataset and a trustworthy metric, several LLM steps whose prompts you would otherwise hand-tune, or a need to port across models (recompile instead of re-prompting). Avoid it when you have no reliable metric, when the behavior is open-ended agentic, or when your team needs to read and own prompt text line by line, since the optimizer rewrites it (author's inference). DSPy is orthogonal to LangGraph or the Agents SDK: those handle runtime and orchestration, DSPy tunes the prompts inside the steps.

#### AWS Strands Agents

"A library, not a platform": in-process, no control plane, Bedrock by default but any provider, Python and TypeScript. A model-driven agent loop with limits, stop reasons, and cancellation; multi-agent via agents-as-tools, Workflow (your code), Graph (developer-defined edges, conditional edges, cycles), Swarm (emergent handoffs through shared context), and A2A; hooks with an interrupt gate for approvals; OpenTelemetry-native observability. One documented caveat: in a Graph, a conditional edge routes on a returned result, and execution errors are not routed to another node (in Python an exception ends the run).

Strands' ["Choosing an agent foundation"](https://strandsagents.com/docs/user-guide/migrate/choosing-an-agent-foundation/) page is the most candid framework-versus-loop analysis I found, though it is written by a framework vendor. Almost every agent starts as a `while` loop, which then grows turn and token counters, cancellation, structured output with retries, multi-provider support, tracing, then routing and handoffs, "a framework you did not set out to write." Keep your own loop for one model and provider, a handful of tools, one agent, short scoped runs, minimal dependencies, or research on a novel control flow. "When you catch yourself writing the second token counter or the second provider adapter, that is the signal to reconsider."

#### Claude Agent SDK and Managed Agents

The Agent SDK is "Claude Code as a library" (docs): the same tools, agent loop, and context management, with built-in file, shell, and web tools, hooks, subagents, MCP, permissions, sessions that can resume or fork, and skills or plugins. It sits against the plain Client SDK (you write the tool loop), the CLI, and **Managed Agents**, where Anthropic hosts the loop and sandbox.

The Managed Agents design ([Anthropic, 2026-04-08](https://www.anthropic.com/research/managed-agents), vendor claim) virtualizes three components so each can be swapped: the **session** (an append-only event log stored outside the context window), the **harness** (a stateless loop, treated as cattle rather than a pet, rebooted with `wake(sessionId)` after a crash), and the **sandbox and tools** ("hands," each exposed as `execute(name, input) -> string`). Anthropic reports that decoupling the brain from the hands cut p50 time-to-first-token by about 60% and p95 by more than 90%, because sessions no longer wait on container provisioning. Credentials are never reachable from the sandbox where generated code runs. Its thesis: "harnesses encode assumptions about what Claude can't do on its own," and those assumptions "go stale as models improve." Context resets that helped on one model generation became dead weight on the next. Implication (author's inference): keep orchestration layers thin and replaceable, and keep durable state in a log that outlives any harness. See [Chapter 7](#chapter-7).

#### Framework comparison

| Framework | Core abstraction | Control-flow model | Durable state and resume | Human-in-the-loop | Multi-agent primitives | Sharp edge |
|---|---|---|---|---|---|---|
| LangGraph | StateGraph: state plus reducers, nodes, edges, super-steps | Cyclic graph, plus a functional API | Checkpointer per thread, time travel, stores | `interrupt()` and `Command(resume)`; node reruns | Subgraphs, `Send`, supervisor and handoff via `Command` | At-least-once; idempotency is yours; node reruns on resume |
| OpenAI Agents SDK | Agent plus Runner loop | LLM loop; code orchestration in plain Python | Sessions with many backends; `RunState` resume | Approvals through interruptions | Handoffs, agents-as-tools | Guardrail scoping; handoff history not redacted |
| Google ADK 2.0 | Workflow graph, dynamic workflows, LLM agent | Graph, or ordinary code with `ctx.run_node` | Automatic checkpoints of node executions | Human-input nodes | Sub-agents; template agents deprecated | API churn |
| Microsoft Agent Framework | Agent, Harness Agent, Workflow (graph or functional) | Graph super-steps or native Python | Super-step checkpoints; per-step caching in functional form | Request-info executors | Orchestrations, agent-as-executor | Successor to AutoGen and Semantic Kernel; Python functional API is experimental |
| CrewAI | Flow (state, events) plus Crew (role agents) | Event-driven flow around autonomous crews | Flow state persistence (claimed, not verified) | Not verified | Crews, delegation | Role-play crews invite unneeded agents |
| Pydantic AI | Typed agent, dependencies, output types | Plain Python by default; optional graph state machine | Message history; Temporal capability | Not verified | Delegation, programmatic hand-off | Anti-graph by default, so build your own durability |
| smolagents | CodeAgent (code as action) | LLM loop emitting code | Not verified | Not verified | Managed sub-agents | Needs a sandbox; auditing intent |
| DSPy | Signature, Module, Metric, Optimizer | Imperative program of modules | Saved compiled artifact | N/A | Composes modules | Needs a metric; compile cost |
| Strands | Agent loop; Graph, Swarm, Workflow | Model-driven loop; graph with conditional edges | Session managers | Interrupt in hooks | Graph, Swarm, A2A | Graph errors are not routed |
| Claude Agent SDK | Claude Code loop as a library | LLM loop; dynamic workflows | Sessions resume and fork | Permissions, hooks | Subagents, dynamic workflows | Harness assumptions expire with models |

Cells marked "not verified" are cases where I did not find a primary-source statement. Do not claim them in an interview.

### 3.14 12-factor agents

[12-Factor Agents](https://github.com/humanlayer/12-factor-agents) (practitioner opinion) is less a framework than a checklist for owning your own. The factors: (1) natural language to tool calls; (2) own your prompts; (3) own your context window; (4) tools are just structured outputs; (5) unify execution state and business state; (6) launch, pause, and resume with simple APIs; (7) contact humans with tool calls; (8) own your control flow; (9) compact errors into the context window; (10) small, focused agents; (11) trigger from anywhere; (12) make your agent a stateless reducer. A bonus factor 13 says to pre-fetch context.

What a staff candidate should extract:

- **The agent is a reducer.** `new_state = f(thread_events, next_event)`. The loop is a pure function over an append-only event log, so pause, resume, replay, and testing are straightforward. It is the same shape as Anthropic's Managed Agents log-plus-stateless-harness design (author's inference).
- **Own your control flow (factor 8).** Some tool calls should break the loop and wait (a human clarification, a human approval for something like `deploy_backend`). Others should continue straight back to the model. The key complaint: frameworks often cannot interrupt between tool selection and tool invocation, which is exactly where approval belongs. Without that you either block in memory (a `while ... sleep` that dies on restart), restrict the agent to low-stakes calls, or hope.
- **Humans are tool calls (factor 7).** Asking a human is one more structured output the loop can emit, which makes approvals and clarifications first-class and resumable.
- **The framework journey anecdote.** Horthy reports, from conversations with at least 100 SaaS builders, that teams pick a framework, hit a 70-80% quality bar, discover that going further requires reverse-engineering the framework's prompts and flow, and start over. Treat it as an anecdote, not a measured result. His conclusion is to pull small modular concepts into existing products rather than rewrite greenfield.

```python
# factor 12 in miniature: the agent as a reducer over an event log
def step(events: list[Event]) -> Event:
    action = llm_decide(render(events))           # pure given the events
    return action

def run(thread_id):
    events = store.load(thread_id)
    while True:
        action = step(events)
        events.append(action); store.append(thread_id, action)
        if action.kind == "done":
            return action.answer
        if action.kind == "ask_human":            # break the loop; resume later via API
            return Paused(thread_id, action)
        events.append(execute(action))            # deterministic code; idempotent
```

### 3.15 When frameworks hurt

Evidence-backed reasons, roughly in order of how often they bite:

1. **Opaque prompts and responses.** Anthropic: frameworks "often create extra layers of abstraction that can obscure the underlying prompts and responses, making them harder to debug" and "make it tempting to add complexity when a simpler setup would suffice." "Incorrect assumptions about what's under the hood are a common source of customer error." It recommends starting with raw APIs, since "many patterns can be implemented in a few lines of code" (vendor claim).
2. **The 80% wall.** The 12-factor anecdote above: framework to 70-80% quality, then reverse-engineer it, then restart.
3. **Control-flow granularity.** A framework that cannot pause between tool selection and invocation makes approval of risky tools awkward.
4. **API churn and abandonment.** AutoGen archived with no fixes; ADK deprecated Sequential, Parallel, and Loop agents in 2.0. Budget for migration, or keep orchestration behind your own thin interface.
5. **Semantics you must know or you ship bugs.** LangGraph nodes re-run from the top on resume and retries are at-least-once. OpenAI SDK input guardrails run only on the first agent, output guardrails only on the last, and tool guardrails do not cover handoffs. Strands Graph errors are not routed to error nodes. Handoff history is not redacted.
6. **Accretion in your own loop.** The Strands advice cuts both ways: a hand-written loop is fine until you write the second token counter or provider adapter, and then you are maintaining a bad framework.
7. **Multi-agent abstractions invite unneeded complexity.** The [MAST paper](https://arxiv.org/abs/2503.13657) (paper) annotated 1,600+ traces across 7 multi-agent frameworks and found 14 failure modes in 3 categories (system design, inter-agent misalignment, task verification). The taxonomy was built from 150 traces with inter-annotator kappa of 0.88. Its abstract notes that performance gains on popular benchmarks are often minimal. Anthropic reports teams that "invest months building elaborate multi-agent architectures only to discover that improved prompting on a single agent achieved equivalent results" (vendor claim). Strands' decision guide answers "Do you need more than one agent?" with "Most tasks do not."
8. **Harness assumptions go stale as models improve.** Anthropic's Managed Agents example: context resets built for "context anxiety" on one model became dead weight on the next.
9. **Lock-in and data constraints.** OpenAI tracing is unavailable under Zero Data Retention. Regulated customers can force you to own your runtime (Harvey's stated reason for building its own cloud agent infrastructure includes ZDR and client restrictions on model providers).

When a framework earns its place (consensus across sources): durable execution and human-in-the-loop (LangGraph or MAF checkpoints), uniform tracing, many integrations, several engineers needing a shared vocabulary, and long-running stateful agents where you would otherwise reimplement checkpoints, interrupt and resume, cancellation, timeouts, and retries.

### 3.16 Build versus buy for a startup

A defensible position (author's inference): **own the loop and the state; borrow durable execution, tracing, and tool or MCP plumbing; use a graph runtime only where you need resumable, branching, human-gated workflows; keep agent autonomy inside bounded cells.**

A practical decision table:

| Situation | Lean toward | Why |
|---|---|---|
| One model, a few tools, one agent, short runs | Raw API plus your own 30-line loop | Minimal dependencies; you learn the failure modes |
| Need pause, resume, approval, long-running jobs | A durable runtime: LangGraph checkpointers, MAF, or Temporal under your own loop | Reimplementing durability badly is the common mistake ([Chapter 7](#chapter-7)) |
| Many engineers, multiple agents, need uniform tracing | A framework with built-in tracing (OpenAI SDK, Strands, Pydantic AI plus Logfire) | Shared vocabulary and traces beat per-team conventions |
| Multi-model, multi-provider, data-retention constraints | Thin own-adapter layer over providers | Lock-in and ZDR constraints |
| Metric plus dataset, multi-step prompt pipeline | DSPy-style optimization inside whatever orchestrates | Compile per model instead of hand-tuning |
| Code execution as actions | smolagents-style CodeAct inside a sandbox | Composition in one step; sandbox mandatory |
| Rapid prototype to find the product | Whatever is fastest; plan to rewrite | Do not engineer the harness before the product exists |

Three rules that survive framework churn:

1. **Write the loop once yourself.** Knowing where it breaks is how you evaluate frameworks.
2. **Put your own interface around model, tools, and state.** A thin adapter means swapping orchestration costs days, not quarters.
3. **Keep the log.** Durable, append-only session state outlives every harness and is the thing you will wish you had when debugging in production.

> **Interview angle:** "I would write the loop first to learn the failure modes. Then I'd adopt a framework only for what I would rebuild badly: durable checkpoints, tracing, MCP plumbing, streaming, evals. I'd keep it behind a thin interface because the landscape churns. AutoGen is archived and ADK 2.0 deprecated its fixed workflow agents. Decision inputs are number of agents and tools, long-running or human-in-the-loop needs, model portability, team size, and compliance such as ZDR."

### 3.17 Numbers to remember

| Number | What it is | Source | Label |
|---|---|---|---|
| About 4x | Agent token use vs chat | Anthropic, [multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system), 2025-06-13 | Vendor claim |
| About 15x | Multi-agent system token use vs chat | Same post, same chat baseline as the 4x figure | Vendor claim |
| 3-10x | Multi-agent vs single-agent tokens for equivalent tasks | Anthropic, [multi-agent systems post](https://claude.com/resources/articles/building-multi-agent-systems-when-and-how-to-use-them), 2026-01-23 | Vendor claim; baseline is a single agent, not chat, so do not merge with the 4x and 15x figures |
| +90.2% | Opus 4 lead plus Sonnet 4 subagents vs single Opus 4 on a breadth-first research eval | Anthropic research post | Vendor claim; internal eval |
| 80% / 95% | Token usage alone explains 80% of BrowseComp variance; tokens, tool calls, and model choice explain 95% | Same | Vendor claim |
| 1 agent / 3-10 calls; 2-4 agents / 10-15 calls; 10+ agents | Effort-scaling rules in the lead prompt | Same | Vendor claim |
| About 20 queries | Starting eval set size; one prompt tweak can move success 30% to 80% | Same | Vendor claim |
| More than 15 distinct tools OK; fewer than 10 overlapping tools struggle | OpenAI notes even fewer than 10 overlapping tools can confuse a model | OpenAI practical guide | Vendor claim |
| 20+ tools | Anthropic's signal that you may need to split or search tools | Anthropic multi-agent systems post | Vendor claim |
| Tool count is the wrong unit | Overlap between tools and the token cost of their definitions drive failures. Practical triggers: defer-load or tool search once definitions pass about 10K tokens; selection accuracy reported to degrade past roughly 30-50 tools | Synthesis of the two rows above and practitioner reports | Author's inference; thresholds are rules of thumb |
| More than 1,000 tokens | Subtask output volume at which context isolation pays off | Same | Vendor claim |
| 59% to 77%, 53% to 87%, 2.6 to 3.8 min | Harvey playbook review, v1 pipeline to v2 orchestrator | Harvey engineering post, 2026-09-02 | Vendor claim; internal benchmark |
| 76% | Intercom Fin average resolution rate across 12,000+ customers | intercom.com/fin | Vendor claim |
| 1,600+ traces, 7 frameworks, 14 failure modes, kappa 0.88 | MAST taxonomy; kappa measured on the 150 traces used to build it | arXiv 2503.13657 | Paper |
| Over 25% and 65% | DSPy compiled vs standard few-shot (GPT-3.5, llama2-13b-chat) | arXiv 2310.03714 | Paper; authors' benchmarks |
| +6% average, up to 35x fewer rollouts | GEPA vs GRPO | arXiv 2507.19457 | Paper; authors' benchmarks |
| 3 attempts, 0.5 s, factor 2, 128 s cap | LangGraph default `RetryPolicy` | LangGraph docs | Docs |
| 70-80% | Quality bar at which framework-built agents stall, per at least 100 SaaS builders | 12-Factor Agents | Anecdote |
| 0.95^5 is about 0.77; 0.95^10 is about 0.60 | Success of an N-step chain at 95% per step | Arithmetic | Not a measurement |

### 3.18 Interview Q&A

> **Interview angle: "When do you use a workflow rather than an agent?"** Start from path predictability and error cost. Steps known and stable means a workflow: bounded cost and latency, unit-testable, gated. Use a loop where the path cannot be enumerated, the environment provides ground truth each step, and the task value covers the token multiplier. Say what you would measure: success against the workflow baseline, cost per task, p95 latency, the turns distribution, and the fraction of tasks hitting the cap.

> **Interview angle: "Compare chaining, routing, parallelization, orchestrator-workers, evaluator-optimizer."** Give the call shape (N sequential; one cheap plus one; k parallel at max latency; one plus W plus one with rounds; two per bounded iteration), who decides the flow, the failure mode (missing gates, misrouting, correlated votes, vague briefs and over-spawning, rubber-stamp evaluators), and the metric for each.

> **Interview angle: "Handoffs or agents-as-tools?"** Agents-as-tools: one agent owns the conversation and the final answer, specialists run bounded subtasks, shared guardrails live in one place; costs are context copying and extra tokens. Handoff: the specialist takes over and talks to the user with a focused prompt, ideal for triage; costs are full history by default (privacy and tokens, so use input filters) and narrower guardrail scope. Both are tool calls underneath. Measure routing accuracy, ping-pong rate, and tokens per resolved task.

> **Interview angle: "How do you add human approval for a destructive tool call?"** Break the loop between selection and invocation. Persist the pending call, return a paused state, resume with the decision. LangGraph does it with `interrupt()` before execution, the OpenAI SDK with interruptions and `state.approve()`, Strands with an interrupt in a hook. Make the resume idempotent, record the approver, and re-validate the arguments after approval. Rate tools by reversibility and financial impact to choose which ones gate. Measure approval latency, approval rate, and post-approval failure rate.

> **Interview angle: "How do you bound a runaway agent?"** Layer the limits: max turns, token and cost and tool-call caps (Pydantic AI `UsageLimits`), per-node and overall timeouts, cancellation, effort-scaling rules in prompts, a circuit breaker on repeated failing tool calls, and escalation to a human on failure thresholds or high-risk actions (OpenAI's two escalation triggers). Trace every turn and alert on p99 turns and cost per task.

> **Interview angle: "Walk me through LangGraph."** State is typed channels. Nodes return partial updates merged by per-key reducers (overwrite by default; `add_messages` appends and updates by ID). Parallel writes to one key need a reducer. Execution runs in super-steps with checkpoints at the boundaries, keyed by `thread_id`. `interrupt()` persists and pauses; resume re-enters the same node from the top, so pre-interrupt side effects must be idempotent. Retries are at-least-once; derive idempotency keys from durable state. Choose it for durable, resumable, human-gated, branching workflows; skip it for a short single-agent loop. Name the pitfalls: checkpoint growth, a missing reducer, assuming deterministic replay.

### 3.19 Common mistakes

- Reaching for an agent loop because it is the interesting option, with no workflow baseline to compare against.
- Splitting into multiple agents before measuring a bottleneck (context pollution, tool overload, parallelizable breadth).
- No gates between chain steps, so one bad step silently poisons the rest.
- A router with no fallback route and no confusion matrix.
- Voting with one model and one prompt and calling it accuracy.
- An evaluator-optimizer loop with no iteration cap, or an LLM judge where a test would do.
- Letting parallel workers write to shared state with no isolation or reconciler.
- Putting policy checks (refund limits, identity verification) in the prompt instead of in code.
- Assuming a framework guardrail covers every agent in the graph (OpenAI SDK guardrail scope).
- Side effects before `interrupt()` in a node that will rerun on resume.
- Treating "checkpointed" as "exactly once."
- Building deep on a framework with no thin adapter, then discovering the framework is deprecated.
- Quoting framework method names in an interview instead of the underlying concept.

### 3.20 Self-checks

<details><summary>1. Define workflow and agent in one sentence each. Which one is a chain with an LLM-written plan?</summary>
A workflow orchestrates LLMs and tools through predefined code paths; an agent lets the LLM dynamically direct its own process and tool use. An orchestrator-workers system where the orchestrator writes the plan sits on the boundary: it is a workflow if code fixes the worker types and the loop shape, and an agent if the LLM can spawn arbitrary workers and loop.
</details>

<details><summary>2. A 6-step prompt chain has 92% per-step reliability and no gates. What is end-to-end success, and what is the cheapest fix?</summary>
About 0.92^6, which is roughly 61%. The cheapest fix is a deterministic gate (schema, length, required fields) after the steps that fail most, plus retry on gate failure, which raises the effective per-step reliability. Measure per-step pass rate to find where to put the gates.
</details>

<details><summary>3. You vote with 5 samples from the same model and prompt. Accuracy barely moves. Why, and what do you change?</summary>
Errors are correlated, so extra votes repeat the same mistake. The independent-vote arithmetic (about 84% for a 5-vote majority at 70% per vote) does not apply. Diversify: different prompts, different models, different evidence or retrieval for each voter, or replace voting with an executable check.
</details>

<details><summary>4. In LangGraph, a node calls a payment API, then calls interrupt() for approval, and the user approves. The payment is charged twice. Why?</summary>
On resume the node restarts from its beginning, so everything before interrupt() runs again, and retries are at-least-once. Fix: put the interrupt first, then the side effect, and use an idempotency key derived from durable state such as the order ID. If an acknowledgement is lost, query the provider instead of assuming failure.
</details>

<details><summary>5. Your OpenAI Agents SDK system has triage, billing, and refunds agents chained by handoffs. You attach an input guardrail to the refunds agent. Does it run?</summary>
No. Input guardrails run only for the first agent in the chain, output guardrails only for the agent producing the final output, and tool guardrails do not cover handoffs or Agent.as_tool() calls directly. Put the input check on the triage agent, add a tool guardrail on the refund tool, or enforce the policy in code at the refund function.
</details>

<details><summary>6. Why did Google ADK deprecate Sequential, Parallel, and Loop agents, and what is the lesson?</summary>
Per the ADK 2.0 docs they were superseded by more flexible graph-based and dynamic (code-driven) workflows. The lesson, as an inference: fixed composition primitives do not survive real control-flow needs, and building on a framework carries churn risk. Keep a thin adapter around orchestration.
</details>

<details><summary>7. Anthropic says multi-agent research beat single-agent by 90.2%. Cognition says do not build multi-agents. State the reconciliation and the number that tempers the Anthropic result.</summary>
Anthropic's gain is on breadth-first, read-only, parallel research where subagents return compressed findings; Cognition's concern is parallel writers making conflicting implicit decisions with narrow context. Parallelize reads and verification; serialize writes unless interfaces are contracted. The tempering numbers: multi-agent used about 15x chat tokens (the same post's chat baseline as the 4x agent figure; the 3-10x multi-agent-vs-single-agent figure is from the separate January 2026 post), and in a separate BrowseComp analysis token usage alone explained 80% of the variance, so much of the gain is plausibly just spending more tokens in parallel. The 90.2% is Anthropic's internal eval (Opus 4 lead with Sonnet 4 subagents vs single Opus 4), not a public benchmark.
</details>

<details><summary>8. When should a startup adopt a framework instead of its own loop?</summary>
When you would otherwise rebuild durable checkpoints, pause and resume, cancellation, timeouts, retries, uniform tracing, or MCP plumbing; or when several engineers need a shared vocabulary. Not for a single-agent loop with a handful of tools. Keep the framework behind a thin interface for model, tools, and state, because the landscape churns, and keep an append-only session log that outlives any harness.
</details>
