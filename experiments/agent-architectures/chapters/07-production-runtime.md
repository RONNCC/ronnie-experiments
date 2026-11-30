## 7. Production runtime: durability, latency, cost and scale

A prototype agent is a `while` loop in one process. A production agent is a long-running, stateful, non-deterministic, side-effecting, expensive loop that thousands of users start at once, that must survive deploys and provider outages, and that someone has to pay for. Everything in this chapter exists to answer five questions:

1. **Survive.** When the process dies at step 17 of 30, how do we continue without re-paying for the 16 finished LLM calls or repeating the 4 emails already sent? (durable execution, idempotency)
2. **Bound.** What stops a run, a tenant, or a bug from spending unbounded money, time, or authority? (budgets, rate limits, approvals, isolation)
3. **Cheap.** How do we cut the cost of a 30-step run by 5-10x without cutting quality? (prompt caching, routing, batch)
4. **Fast.** Where does the wall-clock time go, and which levers move it? (streaming, parallelism, latency budget)
5. **Change safely.** How do we debug a non-deterministic run, and ship a new prompt while 10,000 runs are mid-flight? (tracing, versioning, canaries, rainbow deploys)

Anthropic's engineering team states the underlying problem plainly in [their multi-agent research write-up](https://www.anthropic.com/research/multi-agent-research-system): agents are stateful and "errors compound", so "we can't just restart from the beginning"; they resume from where the agent was, and combine the model's adaptability with deterministic safeguards such as retries and regular checkpoints (vendor description of their own system).

Evidence labels in this chapter: **[paper]** peer-reviewed or arXiv, **[docs]** official documentation, **[vendor]** a company describing its own system or results, **[inference]** arithmetic or engineering judgment derived by the author from sourced numbers. Prices and limits were read from the Anthropic and OpenAI docs on 2026-11-29 and change often. Memorize the ratios and shapes, not the dollar values.

Sections 7.16 to 7.20 cover the layer around the loop: model strategy, interruptibility, event-driven agents, pricing and margins, and prompt and policy change management.

### 7.1 Why agents break ordinary service assumptions

A normal request handler is short, mostly deterministic, and safe to retry. An agent run violates all three:

| Property | Ordinary service | Agent run | Consequence |
|---|---|---|---|
| Duration | Milliseconds | Seconds to hours, sometimes days (approvals) | Cannot hold a worker or a connection for the whole run |
| Determinism | Same input, same path | A re-run takes a different path | "Retry" is not "resume" |
| Side effects | Few, transactional | Emails, refunds, commits, shell commands, mid-run | Repeating a step can repeat the effect |
| Cost | Fractions of a cent | Cents to tens of dollars | A retry loop is a billing incident |
| State | Row in a DB | Growing message history, plan, tool ledger, approvals | Needs a checkpoint design |
| Change | Deploy replaces old code | Old runs are mid-trajectory when code and prompts change | Needs version pinning |

#### Compound reliability

If each step succeeds independently with probability p, a run of N steps succeeds with probability p to the N. This is arithmetic [inference], not an empirical claim about any model:

| Per-step success | 10 steps | 30 steps | 100 steps |
|---|---|---|---|
| 0.999 | 0.990 | 0.970 | 0.905 |
| 0.99 | 0.904 | 0.740 | 0.366 |
| 0.95 | 0.599 | 0.215 | 0.006 |

Real steps are not independent, and an agent can notice and repair a failed step, which is why [Anthropic reports](https://www.anthropic.com/research/multi-agent-research-system) that telling the model a tool is failing and letting it adapt "works surprisingly well" (vendor claim). But the table explains why production work focuses on per-step recovery (retries, verifiers, checkpoints) more than on raw model accuracy as horizons grow. Replit's agent team says the same thing in product terms: in a long trajectory the first few steps tend to be most successful and reliability drops in later steps, so they auto-commit at every major step and let users revert ([LangChain case study](https://www.langchain.com/breakoutagents/replit), vendor-partner write-up).

Use the lab below to set per-step success, step count, retries, verifier catch rate, trials, parallel subagents, token counts, prices and cache hit rate, and read off end-to-end success, silent wrong answers versus loud failures, pass@k versus pass^k, cost per successful task, latency, and a single-agent versus orchestrator comparison. It assumes independent steps, so treat it as intuition, not a measurement.

<div class="lab" data-lab="reliability-cost"></div>

### 7.2 Durable execution

#### Mechanism

You write the agent loop as ordinary code. A durable-execution runtime records the result of every non-deterministic or side-effecting operation (each LLM call, each tool call, each sleep, each wait for a human) in a durable store. If the process dies, the runtime restarts the function on another worker and replays it: your code runs again from the top, but each recorded operation returns its stored result instead of executing. Completed LLM calls are not re-billed and completed tool effects are not repeated; the run "picks up exactly where it left off" (behavior described in the [Temporal](https://docs.temporal.io/ai), [Restate](https://docs.restate.dev/ai.md), [DBOS](https://docs.dbos.dev/python/tutorials/workflow-tutorial) and [Inngest](https://www.inngest.com/docs/durable-execution/durable-workflows) docs).

```python
# engine-agnostic sketch
workflow agent(task_id, input):                 # orchestration code: must be deterministic
    state = init(input)
    for step in range(MAX_STEPS):               # budget lives in code, not in the prompt
        msg = durable_step(f"llm_{step}", call_llm, state.ctx_ref)     # recorded, retried, NOT re-run on replay
        if msg.final:
            return msg.text
        if needs_approval(msg.tool_calls):
            decision = wait_for_signal("approval", timeout="24h")      # compute released while waiting
            if decision != "approved":
                return escalate_or_abort(decision)
        results = parallel(
            durable_step(f"tool_{step}_{i}", run_tool, tc, idem_key=hash(task_id, step, tc.id))
            for i, tc in enumerate(msg.tool_calls)
        )
        state = append(state, msg, results)
        if state.event_count > HISTORY_SOFT_LIMIT:
            state = continue_as_new(compact(state))                    # bound the history
    raise BudgetExceeded
```

Durability adds almost no extra LLM calls. It adds one persisted write per step (single-digit to tens of milliseconds on a DB-backed engine [inference]), one extra network hop through the engine, and a CPU-only replay cost on recovery.

<figure class="diagram" data-diagram="durable-runtime"></figure>

#### The engines

| Engine | Durable unit | Facts from the docs | Notes for agents |
|---|---|---|---|
| Temporal | Workflow plus Activities; append-only Event History; replay | Warning at 10,240 events, execution terminated at 51,200 events (also more than 2,000 Updates or 10,000 Signals); Continue-As-New rolls to a fresh history; Reset forks a new execution from a chosen history point; three activity timeouts plus a Retry Policy; Task Queue Priority and Fairness ([events](https://docs.temporal.io/workflow-execution/event), [AI page](https://docs.temporal.io/ai)) | In the [OpenAI Agents SDK integration](https://docs.temporal.io/develop/python/integrations/openai-agents) the agent loop runs in the Workflow and each model call is an Activity (default 60 s start-to-close, 10 s heartbeat) |
| Restate | Handler wrapped in durable execution; journal kept by a server in front of your services | `ctx.run()` persists a step; LLM middleware persists model responses so they are not re-fetched on recovery; pause/resume approvals; "pause, cancel, kill, or roll back stuck agents" ([Restate AI docs](https://docs.restate.dev/ai.md)) | Its own example disables parallel tool calls for the OpenAI model, a hint that journaled steps need a deterministic order [inference] |
| Inngest | Function run of named steps; each `step.run` result is a checkpoint | Replays the handler and returns saved step results; `step.waitForEvent` with a timeout pauses with no compute running; docs warn to make `refundOrder` idempotent because a refund can succeed before Inngest saves the step result and retries the step | At-least-once in effect, per that warning. Code outside `step.run` re-executes on replay |
| DBOS | Library in your process; state in Postgres | Workflow ID is an idempotency key (same ID runs once); steps must be deterministic given recorded results or you get `DBOSStepNondeterminismError`; durable timeouts cancel the workflow and all children; durable sleep; queues with concurrency control | Fits when you already run Postgres and want no separate orchestrator service [inference] |
| LangGraph checkpointer | Snapshot of graph state per `thread_id` at super-step boundaries | `interrupt()` saves state and waits indefinitely; resume with `Command(resume=...)`; the node restarts from its beginning on resume, so code before `interrupt()` runs again; checkpoints grow unboundedly and need pruning ([persistence](https://docs.langchain.com/oss/python/langgraph/persistence.md), [interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts.md)) | State resume, not event-sourced replay. Does not by itself supervise crashed workers; run it under a durable engine or the LangGraph Agent Server [inference] |

Pick by situation (reasoning is [inference]; the docs support the individual facts):

- **Prototype or single-service agent:** LangGraph checkpointer, because it gives HITL pause, time travel and thread memory with little code.
- **Org-wide platform, strict SLAs, polyglot, very long-lived runs:** Temporal.
- **Small team already on Postgres:** DBOS.
- **Event-driven product team, serverless:** Inngest.
- **Fine-grained durable handlers and agent-native patterns (sessions, racing, kill switches):** Restate.
- **They compose.** Temporal's docs list integrations with LangGraph, the OpenAI Agents SDK, the Vercel AI SDK, Pydantic AI, Google ADK and the Claude Agent SDK.

A homegrown Postgres state machine works until you need timers, fan-in and fan-out, versioning of in-flight runs, and idempotent resume. At that point you have rebuilt a workflow engine badly.

#### Failure modes of durable execution

1. **Non-determinism in orchestration code.** Random numbers, `now()`, iterating an unordered map, or a dynamic tool list inside the workflow make replay diverge from history and the engine raises an error. Rule: orchestration code decides control flow from recorded results only; anything that can vary goes inside a recorded step.
2. **In-flight runs plus a code or prompt change.** Replaying old history against new code breaks. Mitigation is version pinning (Temporal Worker Versioning) or rainbow deploys (section 7.14).
3. **History bloat.** Temporal's documented hard cap is 51,200 events. The docs say a completed Activity writes three events (Scheduled, Started, Completed), and each Workflow Task adds its own three, so an agent step with 2-4 activities is roughly 8-18 events: expect the warning in the high hundreds to low thousands of steps and termination at roughly 3,000-6,000 steps [inference from the documented event model]. Keep the growing message list outside the engine (blob store or DB) and pass a reference. Use Continue-As-New with a compacted summary. The docs say both count and size are bounded; exact byte limits were not verified.
4. **At-least-once side effects.** Replay protects recorded results, but a tool can succeed and the worker can die before the result is recorded. This is the idempotency problem below.
5. **Replay latency.** Recovering a 1,000-step run replays 1,000 recorded results. That costs CPU and I/O, not LLM money [inference].

**When to use:** any run longer than about a minute, any run with human approval, any run with non-idempotent tools, any run that costs more than about fifty cents [rule of thumb, inference]. **When not to:** sub-second single-shot calls, or chat turns where the client can simply resend the request.

#### Event sourcing versus snapshots

Two ways to persist a trajectory:

- **Event log (append-only).** Store each event: LLM response received, tool called, tool result, human decision. Derive state by folding the log. Temporal's Event History and Restate's journal are exactly this.
- **Snapshot.** Store the whole state after each step. LangGraph's checkpointer does this.

What you get from the log: exact replay and resume; audit ("who approved this"; Temporal can stamp the authenticated principal on events, a pre-release feature that needs a custom Authorizer); time travel and fork (Temporal Reset, LangGraph time travel); production traces promoted into offline eval datasets; and cost attribution by folding usage events. Costs of the log: unbounded growth that needs compaction, and determinism discipline. Costs of snapshots: writing the full message list at every step is O(N squared) bytes over a run [inference], which is why LangGraph's docs list unbounded checkpoint growth in their troubleshooting section, and you lose the "why" of each transition.

Recommended hybrid [inference]: an event log of small records plus a content-addressed blob store for large payloads (prompts, tool outputs), with events carrying hashes or URIs. OpenTelemetry's GenAI conventions encode the same split: message content is opt-in and has `*_ref` attributes pointing to external storage ([semantic-conventions-genai](https://github.com/open-telemetry/semantic-conventions-genai)).

#### What to checkpoint

Minimum resumable state for an agent [inference]:

```text
task_id
plan / todo list
message-history reference (not the messages themselves)
tool-call ledger: call_id -> {status, result_ref, idempotency_key}
budgets consumed: steps, tokens, dollars, wall clock
pending approvals
release bundle: model id, prompt version, tool schema version
```

Checkpoint at every side-effect boundary, before and after each tool call, not only after each LLM turn. Anthropic's lead researcher saves its plan to external memory because its context may be truncated beyond 200,000 tokens, and subagents write outputs to a filesystem and pass lightweight references back to avoid a "game of telephone" (vendor description).

#### Idempotency keys

At-least-once delivery means every effectful tool must tolerate duplicate execution. Two levels:

- **Run level.** The workflow or run ID is the key: submitting the same ID twice runs once (DBOS documents this behavior). This handles double-clicks, webhook redeliveries and client retries. Replit uses a unique workflow ID so that at most one agent runs per user session ([Temporal case study](https://temporal.io/resources/case-studies/replit-uses-temporal-to-power-replit-agent-reliably-at-scale), vendor).
- **Step level.** Derive `key = hash(run_id, step_index, tool_call_id)`, which is stable across retries and replays and unique per logical operation, and send it to the downstream API (the Stripe-style `Idempotency-Key` header) [inference, standard practice]. Generate keys in code. Model-proposed IDs are untrusted.

LLM calls are not idempotent but they are recorded, so do not re-call them on replay. A retry of a mid-stream failure pays again for the partial output.

Tool taxonomy drives the policy [inference]:

| Class | Example | Policy |
|---|---|---|
| Read-only | search, file read | Retry freely; cache by arguments and data version |
| Idempotent write | set status to X | Retry with key |
| Non-idempotent write | send email, create invoice | Key plus dedupe table at the tool, or approval |
| Irreversible | wire transfer, delete production data | Approval plus saga with compensating actions (Temporal documents the saga pattern) |

A lost acknowledgement means "unknown", not "failed", so query the provider for the state of the operation instead of assuming failure [inference]. LangGraph's docs give related advice: after a long interrupt, re-read external state instead of assuming the pre-pause world, and deduplicate writes in the external system.

> **Interview angle:** "Why not wrap the loop in a retry decorator?" Say: retrying the whole loop re-pays every finished LLM call and repeats side effects; the model is non-deterministic so a re-run takes a different path, which means retry is not resume; the fix is per-step recording (durable execution), idempotency keys on every effectful tool (because the effect can land before the checkpoint does), and hard budgets so retries are bounded. Name your metrics: duplicate-side-effect rate (target zero), tokens wasted on restarts, mean time to recover a killed worker.

#### Case study: durable execution at Cursor and Replit

Two vendors report the same migration. Cursor's [cloud-agent post](https://cursor.com/blog/cloud-agent-lessons) (2026-06-02, official) says their early cloud agents, built on a work-stealing worker design, "often operated at one 9 of reliability", and that migrating the agent loop to Temporal "alone took us past two 9s of reliability". They report Temporal handling more than 50 million actions per day across more than 7 million unique workflows, and more than 40% of their internal PRs coming from cloud agents. They kept three components decoupled: the agent loop (in Temporal), the machine state (the VM with a full development environment) and the conversation state (an append-only store streamed to clients). They also moved from long-lived "eternal" workflows to multiple shorter workflows that exit after a single task, because version upgrades are easier. Their other lesson is not about durability but is worth stating in an interview: "the development environment is the product", and a missing environment often shows up as a subtle degradation in output quality rather than a crash or error.

Replit's agent started with custom orchestration, worried about a "catastrophic error" that would lose everything, and moved to Temporal in about two weeks (per the [Temporal case study](https://temporal.io/resources/case-studies/replit-uses-temporal-to-power-replit-agent-reliably-at-scale) and [LangChain write-up](https://www.langchain.com/breakoutagents/replit), both vendor-partner accounts). Each agent is a Workflow with a unique workflow ID; failure-prone LLM and tool calls are Activities; human consent travels as Workflow Updates.

Treat the "one nine to two nines" figure as a vendor claim with an undefined measurement, but the architecture is the takeaway: loop in the durable engine, LLM and tool calls as recorded activities, state outside the worker. See [Chapter 10](#chapter-10) for the wider case studies.

### 7.3 Retries, timeouts and budgets

#### Retry classes

| Failure | Action |
|---|---|
| Transient: 429 with `retry-after`, 5xx, connection reset | Exponential backoff with jitter; honor `retry-after` |
| Spend-limit 429 with no `retry-after` (Anthropic `enforced_spend_limit_reached`) | Do not retry; Anthropic's docs say SDK auto-retries fail until access resumes. A user-set spend limit returns HTTP 400 |
| Ramp-limit 429 (`ramp_limit_exceeded`) | Hold traffic and increase gradually (docs: at most one step per minute) |
| 4xx validation error | Do not retry; fix the request |
| Context overflow | Compact, then retry |
| Safety refusal or stop | Surface to the caller, do not retry |
| Semantic tool failure (bad args, 404) | Return the error to the model so it adapts |

Two layers of recovery: deterministic retry for infrastructure errors, and model-level adaptation for semantic errors. Cap retries as a fraction of traffic (a common SRE budget is around 10%) so an outage does not become a retry storm [practitioner opinion].

#### Timeouts at three layers

1. **Per LLM call.** Temporal's OpenAI-Agents model activity defaults to 60 s start-to-close with a 10 s heartbeat for streaming liveness.
2. **Per tool.** Use heartbeats on long tools so a hung worker is detected in seconds rather than at the full timeout.
3. **Per run.** DBOS's durable workflow timeout cancels the workflow and all child workflows, and its timer starts at dequeue, not enqueue.

#### Budgets in code, not in prompts

Hard caps: `max_steps`, `max_wall_clock`, `max_tokens_total`, `max_cost_usd`, `max_tool_errors`, and a loop detector on `max_identical_calls` (same tool with same arguments N times). Anthropic's early research agents "spawn[ed] 50 subagents for simple queries" and "scour[ed] the web endlessly for nonexistent sources"; their fix was effort-scaling rules in the prompt (one agent with 3-10 tool calls for simple lookups, 2-4 subagents with 10-15 calls each for comparisons, more than 10 subagents for complex research; vendor). The prompt nudges; code enforces. When a budget trips, return a partial result with an explicit termination reason (`done`, `budget`, `error`, `human_reject`) rather than spinning.

Frameworks expose the same idea: Pydantic AI's `UsageLimits` bounds requests, tool calls, tokens and cost (see [Chapter 3](#chapter-3)).

### 7.4 Human-in-the-loop approval and async resumption

Mechanism: the agent reaches a gated action, persists state, releases compute, notifies a human, and on the human's response resumes with the decision as the return value. Every durable engine has a primitive for it:

- Temporal: a Signal plus `wait_condition(timeout)`; the timeout path means reject or escalate ([approval pattern](https://docs.temporal.io/design-patterns/approval)).
- DBOS: `recv(topic, timeout)`; with `suspend=True` (an Enterprise feature) a waiting workflow uses no memory, threads or queue capacity, but must re-queue for capacity on wake.
- Inngest: `step.waitForEvent` with a timeout; compute is not running during the wait.
- LangGraph: `interrupt()` then `Command(resume=...)` on the same `thread_id`.
- Restate: pause and resume approvals that survive restarts.

<figure class="diagram" data-diagram="hitl-approval"></figure>

Design points [inference unless noted]:

1. **Approval is a ledger entry.** Record `{request_id, proposed_action, args_hash, approver, decision, timestamp}`. Approve the exact arguments hash, not "the next action". Otherwise the model can change the arguments after approval (time-of-check to time-of-use).
2. **Always a timeout and a default.** Default to deny or escalate, with an escalation chain for the loop (Temporal documents a multi-level approval pattern).
3. **Gate by risk tier.** Approving every call produces approval fatigue and rubber-stamping. Use read/write and reversibility classes, batch approvals, and scoped "approve similar for this session" policies. OpenAI's practical guide uses the same two triggers for human handoff: failure thresholds and high-risk actions.
4. **Resume must not depend on the original process.** No in-memory objects and no assumption that tokens are still valid after a two-day wait. Re-mint short-lived credentials on resume and re-validate preconditions, because the world may have changed.
5. **Do not hold a worker or a DB transaction during the wait.**
6. **Expect a cold prompt cache after the wait** (Anthropic's default TTL is 5 minutes; OpenAI's default minimum lifetime is 30 minutes for GPT-5.6 and later), so budget one prefix re-write.
7. **LangGraph gotcha:** the node restarts from its start on resume, so a side effect placed before `interrupt()` runs twice. Put side effects after the interrupt or make them idempotent.

Worked flow for a refund agent whose approvals can take two days: agent proposes `{action: refund, args}` → persist an approval request keyed by args hash → release compute and start a 48-hour timer with an escalation at 24 hours → approver UI shows the exact proposal plus evidence → decision recorded with identity and time → on resume, re-validate that the order is still refundable, re-mint credentials, and call the refund tool with an idempotency key derived from run ID and step. Measure approval latency, approve/reject/timeout ratio, and post-approval failure rate. See [Chapter 9](#chapter-9) for why approvals are also a security control.

> **Interview angle:** Interviewers use HITL to test whether you understand that "pause" is a persistence problem. Say the sentence "the human wait is a durable timer plus a signal, not a blocked thread," then list: args-hash binding, timeout default, credential re-minting, cold cache, and risk-tiered gating.

### 7.5 Background agents and queues

Pattern: the API accepts a task, returns a `task_id` immediately (HTTP 202), workers pull runs from a queue, and the client polls, streams, or receives a webhook. Queue-level controls matter more than they look:

- **Concurrency limits and priorities.** DBOS queues, Inngest concurrency controls and Temporal Task Queue Priority and Fairness all let urgent work run ahead of bulk work and stop one tenant from starving the rest.
- **Batch API for non-interactive work.** Anthropic's [pricing](https://platform.claude.com/docs/en/about-claude/pricing) gives a 50% discount on both input and output tokens, stackable with caching multipliers, with its own separate rate limits. Batch is not available together with fast mode. Use it for overnight evals, bulk enrichment and re-indexing, not for a user waiting.
- **Separate pools by risk.** High-risk or enterprise tenants can get dedicated task queues and worker pools to limit blast radius.

Anthropic's lead researcher runs subagents synchronously because async adds "result coordination, state consistency, and error propagation" complexity (vendor). Start synchronous inside a run and asynchronous across runs.

### 7.6 Streaming UX

Perceived latency is time to first useful token, not total time. Stream tokens and progress events: plan created, tool X running, subagent 3 of 5 done. LangGraph exposes stream modes for this (for example `messages` for token deltas, `values` for state snapshots, `updates` and `custom` for progress events). Anthropic's [latency docs](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency) say streaming "can significantly improve the perceived responsiveness of your application".

Design rules [inference]:

1. **Stream from the durable run through a resumable channel**: server-sent events with `Last-Event-ID`, or a pub/sub topic keyed by `run_id`, so a dropped client reconnects without losing events. Temporal's model activity supports a `streaming_topic` and batch interval for this purpose.
2. **Separate tool-progress events from answer tokens.**
3. **Show partial artifacts and citations** as they become available.
4. **For HITL, put the interrupt payload in the stream** so the UI can render the approval form.
5. **Guardrails versus streaming:** if you validate output, you either buffer or accept that a violation may already be on screen. Stream-then-retract is a product decision. See [Chapter 9](#chapter-9).

Interactive targets (convention [inference]): first visible progress under 1-2 seconds, first answer token under about 3 seconds for chat. Tasks that run past 10 seconds need a progress UI, and tasks past 30-60 seconds should become background tasks with notification.

### 7.7 Rate limits and multi-tenancy

#### Provider side

[Anthropic's rate limits](https://platform.claude.com/docs/en/api/rate-limits) (docs) are token buckets, continuously replenished rather than fixed windows, on three dimensions per model class: requests per minute (RPM), input tokens per minute (ITPM) and output tokens per minute (OTPM). Short bursts can trip a limit even when the per-minute average is fine (60 RPM may be enforced as one per second). Three details matter for agents:

- **Cache-aware ITPM.** `cache_read_input_tokens` do not count toward ITPM; uncached `input_tokens` and `cache_creation_input_tokens` do. Anthropic's own example: 2M ITPM at an 80% cache hit rate handles about 10M total input tokens per minute.
- **OTPM counts real output**, not `max_tokens`.
- **Ramp limits** cap how fast usage can grow after a sharp increase (`ramp_limit_exceeded`); the docs advise starting low and spreading load evenly.

Limits can be carved per workspace so one workload cannot exhaust the organization's quota. Limits are shared across `inference_geo` values, so adding a "global" route does not add capacity within the same organization and tier.

#### Your side: two-level admission [inference]

1. **Per-tenant bucket** with capacity and refill per resource: concurrent runs, requests per second, estimated tokens per minute, and dollars per day. Admit on an estimate (prompt tokens plus expected output), then reconcile with actual usage afterwards (refund or charge the delta). Anthropic describes adjusting its own ITPM estimate during a request the same way.
2. **Global bucket** mirroring the provider's limits, with weighted-fair queuing so one tenant's burst cannot consume the whole quota. Reserve a slice for interactive traffic and push bulk work to a low-priority queue or Batch.

Rules: return 429 with `Retry-After` to tenants instead of queueing without bound; shed lowest priority first; never let retries bypass the tenant bucket.

#### Sizing with Little's law

Little's law: in-flight work equals arrival rate times latency. Fifty LLM calls per second at 6 seconds each means 300 concurrent streams. For agents: LLM RPM is roughly concurrent agents times 60 divided by seconds per step.

Worked example [inference using Anthropic's published limit shapes]: 200 concurrent agents at about 6 s per step gives 2,000 RPM. Average prompt is 50k tokens, of which about 2k are new each step, with 300 output tokens per step.

| Case | Counted ITPM | OTPM | Verdict |
|---|---|---|---|
| No caching | 2,000 x 50k = 100M per minute | 600k | About 20 times over the 5M ITPM that the Build tier lists for Sonnet 5.5 (with 10,000 RPM and 1M OTPM): constant 429s |
| With caching | 2,000 x 2k = 4M per minute | 600k | Fits under the same 5M ITPM, 1M OTPM and 10,000 RPM |

Prompt caching is a rate-limit multiplier as well as a cost lever.

#### Isolation layers

Tenancy is more than quota. Layers [mostly inference, sourced points marked]:

1. **Data.** Tenant ID in every row and key; per-tenant memory and vector namespaces; access control on traces (anyone with read-only access to a Temporal namespace sees event history, including principals [docs]).
2. **Compute and tools.** Run untrusted code in microVM or container sandboxes with egress allow-lists and no ambient credentials. Temporal's integration explicitly does not support local-shell or computer-use tools because they assume a single long-lived local process.
3. **Identity.** Act as the user with delegated, short-lived, per-run scoped credentials. A shared super-credential means a prompt injection inherits it. See [Chapter 9](#chapter-9).
4. **Fairness.** Per-tenant concurrency, token buckets, dollar caps, queue fairness.
5. **Cache isolation.** OpenAI documents an optional separate `prompt_cache_key` per customer, which gives per-customer cache accounting and helps prevent cache-hit probing across users. Provider caches are not shared across organizations.
6. **Blast-radius tiers.** Dedicated queues and workers for high-risk tenants.
7. **Noisy-neighbor metrics.** Per-tenant p95 queue wait, 429 rate and tokens per minute.

> **Interview angle:** "Design multi-tenant rate limiting on one provider key." Draw two token buckets (per tenant, then global), say "admit on estimate, reconcile on actuals", mention cache reads do not count toward Anthropic ITPM so caching is capacity, mention ramp limits when scaling, treat spend-cap 429s as non-retryable, and give the SLO: per-tenant queue-wait p95 and 429 rate.

### 7.8 Caching

Three different things are called caching. They have different risk.

| Layer | What it skips | Correctness risk | Savings | Use for agents? |
|---|---|---|---|---|
| Provider prompt cache (KV prefix) | Prefill of a repeated prefix | None: same model, same tokens | Reads at a fraction of input price; lower TTFT; ITPM relief | Yes, always |
| Exact-match tool-result cache | The tool call | Staleness | Tool latency and cost | Yes, with TTL and data-version key |
| Semantic cache (embedding similarity) | The whole LLM call | High | 100% of the call | Almost never for agent steps |
| Batch API | The latency SLA | None | 50% | Offline work |

#### Provider prompt caching

Mechanism: the provider stores computed key-value state for a prefix; a later request with an identical prefix skips prefill. Prefix order is tools, then system, then messages. Any change before a breakpoint invalidates everything after it ([Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), [OpenAI docs](https://platform.openai.com/docs/guides/prompt-caching)).

Anthropic (docs, 2026-11-29): a 5-minute cache write costs 1.25 times base input, a 1-hour write costs 2 times, a read costs 0.1 times (0.05 times on Sonnet 5.5 and Opus 5.5 as listed). Break-even: the 5-minute cache pays off after one read (1.25 + 0.1 = 1.35 versus 2.0 for two uncached uses); the 1-hour cache after two reads. Each hit refreshes the TTL for free, and lifetime is measured from request start, so a 4-minute stream leaves about one minute for the next call.

Newer models list lower read multipliers (0.05 times on Sonnet 5.5 and Opus 5.5 per the prompt-caching docs read 2026-11-29), which makes caching savings larger than the 0.1 times used in this book's worked examples. Quote ratios, not dollars, and date them to the source.

OpenAI (docs): caching is on by default; for GPT-5.6 and later a write costs 1.25 times with a 30-minute default minimum lifetime (2.5 times for a 12-hour lifetime) and reads cost 0.1 times on most models (0.05 times on some). OpenAI's worked example: one write plus nine reads is 2.15 times a single uncached request versus 10 times uncached. Minimum cacheable prefix is 1,024 tokens on GPT-5.6 and later (it varies by request settings on earlier models); routing hashes the initial tokens; traffic above about 15 requests per minute can lead to overflow routing; caches are not shared across organizations and cannot be reused across regional processing boundaries. Settings such as `tools`, `reasoning.effort`, `text.verbosity` and compaction can invalidate the prefix.

Rules for agents [inference from the above]:

1. **Static first, dynamic last:** tools, system prompt, reference documents, history, new turn. No timestamps or user IDs in the prefix.
2. **Append-only history.** Summarizing, truncating or compacting rewrites the prefix and resets the cache. Compact rarely, at deliberate points (for example on crossing 70% of the context window), and eat one write. See [Chapter 5](#chapter-5).
3. **Stable tool definitions in a stable order.** Tools are first in the prefix, so a changed tool list invalidates everything.
4. **Log the hit ratio** `cache_read / (cache_read + cache_creation + input)` per run. Target above 80% on steady agent loops and alert on drops (usually a dynamic string leaked into the prefix).
5. **Match TTL to step cadence.** If steps are more than 5 minutes apart (human waits, slow tools), use the 1-hour TTL or accept a re-write.
6. **Warm before fan-out.** When N subagents share a large preamble, send one warm-up call first; otherwise parallel requests may each pay the write.
7. **Model switches break the cache.** OpenAI lists `model` as cache-affecting; Anthropic's cache is per model prefix [inference]. Switch models at sub-agent boundaries, not mid-context.

#### Semantic caching and why it is dangerous for agents

Mechanism: embed the incoming prompt, search past prompts by approximate nearest neighbor, and if cosine similarity exceeds a threshold tau return the stored response without calling the model. A wrong hit is a wrong answer delivered at zero latency.

Evidence:

- **[Paper]** [vCache](https://arxiv.org/html/2502.03771) (Schroeder et al., arXiv 2502.03771, v5 Feb 2026): static thresholds "do not give formal correctness guarantees", and correct and incorrect hits have "highly overlapping similarity distributions". Per-embedding thresholds learned online against a user-set error bound delivered up to 12.5 times the hit rate and 26 times lower error than static-threshold and fine-tuned-embedding baselines. The paper describes semantic caches as effective for single-turn interactions with short to medium context.
- **[Vendor, illustrative sample]** An [Actian blog test](https://www.actian.com/blog/developer/stop-trusting-your-cache-hit-rate-7-tests-show-why) on a Banking77 sample (MiniLM embeddings, simulated tenants, templated negation and number pairs): tau 0.80 gave a 79.2% hit rate with a 6.4% false-positive rate; tau 0.83 gave 70.1% and 4.8%. Negated queries were wrongly served 98.7% of the time (74 of 75), and negated pairs had higher median similarity (0.946) than true paraphrases (0.936). All 38 changed-number or date pairs were served ("$2500" versus "$250" at 0.962; "21 June" versus "21 July" at 0.964). Without tenant filters, 67.1% of hits crossed tenants. It is a vendor test on constructed pairs, so read it as a demonstration of failure classes, not a measured rate for your traffic.

Pitfalls checklist:

1. Hit rate is not correctness. Measure the false-positive rate on labeled data.
2. Negations, numbers, dates and entity swaps embed close together.
3. The cache key must include tenant, permission scope, locale, model, and system-prompt and tool versions, or you leak data across tenants.
4. Staleness: TTLs and source-version invalidation.
5. Context dependence: an agent turn's correct output depends on the whole trajectory and tool state, not on the last user sentence. Do not semantically cache agent steps.
6. Personalized or time-sensitive answers (balances, weather) must bypass.
7. Do not cache refusals, errors or partial streams.

What to use instead: provider prompt caching, exact-match memoization of `(tool, normalized_args, data_version)` with a TTL, and deterministic sub-result caching keyed on content hashes [inference]. Semantic caching can be defensible for public, read-only, single-turn FAQ-style entry queries, with per-tenant partitioning, versioned invalidation, exact checks for negation, numbers and dates, and a measured false-positive rate.

> **Interview angle:** "Would you add a semantic cache to the agent?" Answer: "At the step level, no. The right answer depends on trajectory and tool state, and a false hit is a wrong answer at zero latency. I would use prompt caching, which is exact, and memoize tool results with a data-version key. At the front door, for public read-only FAQ traffic, maybe, and I would gate it on a measured false-positive rate, tenant-scoped keys and numeric and negation checks."

### 7.9 Cost per task

General formula for one LLM call:

```text
C_call = p_in * U + p_cw * W + p_cr * R + p_out * O
U = uncached input tokens      W = cache-write tokens
R = cache-read tokens          O = output tokens, including thinking tokens
Task cost = sum(C_call) + tool costs (search per query, sandbox per minute, embeddings)
            + judge, guardrail and router calls + retries + observability storage
```

#### Why input cost grows quadratically

Each step resends the whole history. Step i (i = 1..N) sends S0 + d(i-1) input tokens, where S0 is the fixed prefix and d the tokens added per step, so total input is `N*S0 + d*N(N-1)/2`. N = 30 gives N(N-1)/2 = 435; N = 50 gives 1,225. Caching keeps the reads quadratic but prices them at a tenth or less of base, and only the delta is written each step.

#### Worked example (arithmetic by the author; teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x)

Setup: S0 = 20k tokens (system, tools, docs), d = 2k tokens added per step, N = 30 steps, 500 output tokens per step.

| Item | Uncached | With prompt cache |
|---|---|---|
| Input tokens priced | 30 x 20k + 2k x 435 = 1.47M at $3/M = $4.41 | Writes: 20k + 29 x 2k = 78k at $3.75/M = $0.2925; reads: 29 x 20k + 2k x 406 = 1.392M at $0.30/M = $0.4176; input $0.710 |
| Output | 15k at $15/M = $0.225 | $0.225 |
| Total | $4.635 | $0.935 |

That is about 6.2 times cheaper on input (4.41 / 0.710) and about 5.0 times end to end (4.635 / 0.935). With the 0.05x read multiplier Anthropic lists for Sonnet 5.5 and Opus 5.5 (as of 2026-11-29), reads cost 1.392M x $0.15/M = $0.209, cached input is $0.501 (about 8.8 times cheaper on input) and the total is $0.726 (about 6.4 times). Further levers: halve again with Batch if the work is not interactive; route mechanical steps to a model at roughly one twentieth of the token price (the 2026-11-29 pricing page lists Haiku 5.5 at $0.10 in and $0.50 out against Sonnet 5.5 at $2 and $10, a 1/20 ratio on both sides); cap steps and output tokens; compact at deliberate points.

Use the context lab to see, over 30 turns, what fills the window (system prompt, tool definitions, history, tool results, retrieved docs) as you set window size, tool count and tokens per tool, average tool result size, retrieved docs per turn and input price. Toggle compaction (with a threshold), tool search, subagent offload of tool results, clearing old tool results and prompt caching, and read the peak size, the turn where the window is hit, compactions, tokens processed, cost with and without caching and subagent cost. Its cache model fixes reads at 0.1 times and writes at 1.25 times the input price, which is not the 0.05 times read price Anthropic lists for Sonnet 5.5.

<div class="lab" data-lab="context-budget"></div>

#### The multi-agent multiplier

Anthropic measured agents using about 4 times the tokens of chat and multi-agent systems about 15 times (vendor). Token usage alone explained 80% of the variance in BrowseComp performance in their analysis (tokens, tool calls and model choice together explained 95%; vendor). Quality is partly purchased with tokens. Break-even rule [inference]: spend more only if `task_value x P(success uplift) > extra cost`.

#### Unit economics to track

- **Cost per successful task** (total spend divided by successes; failures are paid for), with p50 and p95.
- Cost per tenant, and by step type.
- Tokens-per-step slope over a run (growth means unbounded context).
- Cache hit ratio, retry overhead percentage, spend on abandoned runs.
- Tokenizer drift: Anthropic notes the Claude 4.7 and later tokenizer produces about 30% more tokens for the same text, so cross-generation price comparisons must be normalized.
- Fixed overhead: enabling tools adds a tool-use system prompt of roughly 286-675 tokens depending on model, plus schema tokens (docs).

> **Interview angle:** "Walk me through cost per task for a 30-step agent and how you would cut it." State the formula, say input grows quadratically, show the 5x end-to-end caching result (6.2x on input) with your own numbers, then list levers in order: caching with append-only history, routing mechanical steps to a small model, deliberate compaction, step and output caps, Batch for offline, and parallelism only for wall-clock (it does not reduce tokens). Close with the metric: cost per successful task.

### 7.10 Model routing and cascades

Two published approaches, both on benchmarks:

- **FrugalGPT** ([paper](https://arxiv.org/abs/2305.05176), Chen, Zaharia, Zou, 2023) names three cost strategies: prompt adaptation, LLM approximation (such as a completion cache) and the LLM cascade (try a cheap model, let a learned scorer judge the answer, escalate if unreliable). It reports matching GPT-4 with up to 98% cost reduction, or 4% higher accuracy at the same cost.
- **RouteLLM** ([paper](https://arxiv.org/abs/2406.18665), [LMSYS blog](https://www.lmsys.org/blog/2024-07-01-routellm/)) trains an a priori router, picking strong or weak model before generation, on Chatbot Arena preference data. Reported against using only GPT-4: more than 85% cost reduction on MT-Bench, 45% on MMLU and 35% on GSM8K while keeping 95% of GPT-4 quality (the blog's evaluation routes between GPT-4 Turbo and Mixtral 8x7B). On MT-Bench the best router (matrix factorization) needed 26% of calls to go to GPT-4 (14% with LLM-judge data augmentation). On MMLU, routers trained only on Arena data performed near random because most questions were out of distribution; about 1,500 in-domain labeled samples (under 2% of the training data) fixed that, after which the best router needed 54% GPT-4 calls for 95% quality. The MMLU saving therefore depends on in-domain augmentation.

#### Router versus cascade

| | Router (pre-hoc) | Cascade (post-hoc) |
|---|---|---|
| Decides | Before generating | After a weak attempt |
| Extra cost | Tiny classifier | Weak call plus verifier, always paid |
| Latency | Single hop | Two hops on escalation |
| Risk | Misrouting | Weak verifier passes a wrong answer |

Break-even for a two-tier cascade [inference]: cost per task is `c_weak + c_verify + q * c_strong`, which beats always using the strong model when:

```text
q < 1 - (c_weak + c_verify) / c_strong        # q = escalation rate
```

Example: weak model at 1/20 of strong price, verifier call as large as the weak call: `1 - (0.05 + 0.05)/1 = 0.90`. Even escalating 70% of tasks wins on cost. That formula covers cost only. It assumes the weak model's accepted answers are as good as the strong model's, which is the claim that fails in practice.

#### Routing for agents

Route at the right granularity [inference]:

- **Per role:** strong planner or lead, cheaper workers. Anthropic's research system used a stronger lead with cheaper subagents and reports 90.2% better results than single-agent Opus 4 on its internal research eval (vendor). Cursor's [swarm post](https://cursor.com/blog/agent-swarm-model-economics) reports $1,339 for an Opus 4.8 planner plus Composer 2.5 worker swarm versus $10,565 with GPT-5.5 as both planner and worker, with workers carrying at least 69% of tokens and similar quality across model mixes (vendor, model names as printed in the post).
- **Per step type:** argument extraction, summarization and classification to a small model; planning and hard reasoning to a big one.
- **Escalate on difficulty signals:** tool errors, repeated loops, low verifier score, very long context.
- **Switch at sub-agent boundaries.** Mid-run model switches break the prompt cache and risk behavior drift.

Failure modes: a router trained on chat preferences misroutes tool-use and coding workloads (RouteLLM's own MMLU result shows the out-of-distribution collapse); a cheap model that is confidently wrong passes a weak verifier. Mitigation: evaluate routing on your own task suite and shadow a sample of weak-model answers against the strong model, tracking agreement ([Chapter 8](#chapter-8)).

> **Interview angle:** "Router, cascade, or one strong model?" Give the break-even inequality, cite that the published evidence is benchmark-based and degrades out of distribution, say you would route by step type and escalate on difficulty signals, switch models only at sub-agent boundaries to protect the cache, and shadow-test weak answers. Metrics: quality delta on a held-out set, escalation rate, cost per successful task, cache hit rate.

### 7.11 Latency: parallelism and budgets

#### Where the time goes

```text
T_step = T_queue + T_network + TTFT + (output_tokens / tokens_per_second) + T_tool
T_run  = sum of T_step for a serial chain; critical path for fan-out
```

TTFT (time to first token) is dominated by prefill, so prompt caching reduces both cost and TTFT. OpenTelemetry's GenAI metrics standardize `gen_ai.server.time_to_first_token` and `gen_ai.server.time_per_output_token`, and agent metrics `gen_ai.invoke_agent.duration`, `.inference_calls` and `.tool_calls` (docs, status Development).

Worked example [inference; the throughput and TTFT figures are illustrative, measure your own]: 30 steps, each 0.8 s TTFT plus 300 output tokens at 70 tokens per second (about 4.3 s) plus 1.0 s of tool time is about 6.1 s per step and about 3 minutes end to end. Output generation is about 70% of each step, so the levers in order are: shorter outputs and structured arguments; a smaller model for mechanical steps; fast mode for the user-facing step (Anthropic lists up to 2.5 times output speed at premium price, for example 2 times the base price on Opus 5.5, and not available with Batch); parallel tool calls; streaming. Budget by p95 of each segment, not the mean, because the end-to-end p95 of a 30-step chain is dominated by the tail of any one step. Time out or hedge at roughly 2-3 times p50.

#### Parallel tool calls and planning

- **Parallel tool calls.** The model emits several independent calls in one turn and the runtime executes them concurrently. Anthropic's research system spins up 3-5 subagents in parallel, each using 3 or more tools in parallel, and reports cutting research time by up to 90% on complex queries (vendor).
- **LLMCompiler** ([paper](https://arxiv.org/abs/2312.04511), Kim et al.): a planner emits a DAG of function calls, a fetching unit dispatches ready tasks, and executors run in parallel. Reported against ReAct: up to 3.7 times lower latency, 6.7 times lower cost and about 9% higher accuracy, depending on the benchmark. See [Chapter 2](#chapter-2) for the architecture.

Sequential latency is the sum of call latencies; parallel latency is the critical path of the dependency DAG. With fan-out width w, speedup is at most w. Parallelism saves wall-clock, not tokens.

Pitfalls: ordering dependencies the model misjudges; partial-failure semantics (cancel siblings or return partial results); bursts of width times concurrency tripping RPM and ramp limits; durable engines need a deterministic order for journaled steps; write conflicts on shared state (use "write artifacts to storage, return references"). Design: bounded fan-out width, per-branch timeouts, a cancel-on-fatal policy, results appended in deterministic order.

Speculative execution, in two senses [general knowledge, not from a source opened for this book]: provider-side speculative decoding raises tokens per second and you buy it as a faster tier; client-side hedging fires a duplicate idempotent read to a second route after the p95 and takes the first response, trading extra tokens for tail latency.

#### Interactive budget

For a chat-like product with a 3-second first-token target and a 60-second deadline for the whole turn: reserve about 1 s for queue and network, use prompt caching to keep TTFT near 1 s, cap the loop at the number of steps the deadline allows at p95, and stream progress. For anything that cannot meet the deadline, convert to a background task (section 7.5).

### 7.12 Provider failover

Failure classes: provider outage, regional capacity, 429s, 529 overloaded, brown-out (degraded latency), model deprecation.

Layers [inference]:

1. Retry the same provider with jittered backoff.
2. A **circuit breaker** per (provider, model, region) that opens on error rate or p95 latency.
3. **Fail over to an equivalent route**: for example first-party API, Amazon Bedrock, Google Vertex (Anthropic lists these and Foundry; partner clouds price and limit independently, and regional endpoints carry a 10% premium over global per the pricing docs).
4. **Degrade**: smaller model, shorter horizon, or queue as a background task.

Failover is not free:

- Caches are per provider, organization and region, so every in-flight agent restarts with a cold prefix. The per-agent cost is small (50k tokens at 1.25 times $3 per million is 50,000 x $3.75 / 1,000,000 = $0.1875, about $0.19, on the teaching price row), but the burst of cache-creation tokens counts toward the destination's ITPM and ramp limits. Shift traffic by percentages, not all at once.
- A different model has different tool-calling behavior and format drift. Pin a tested fallback pair, run both in your eval suite, and prefer failing over at run and sub-agent boundaries. Idempotent tools make mid-run failover safe.
- Self-hosted GPUs: autoscaling lags by minutes, KV-cache locality matters (prefix-aware routing), keep a warm pool, and spill to an API on saturation.

Because runs are durable, steps stuck in activities are retried by the engine with backoff, so an outage mostly becomes latency and a burst of resumed work at recovery. Measure failover time, error-budget burn, quality delta on the fallback model and cost delta.

### 7.13 Observability

#### Standards and platforms

OpenTelemetry's GenAI semantic conventions (now in [semantic-conventions-genai](https://github.com/open-telemetry/semantic-conventions-genai); status Development, meaning unstable) define:

- **Spans:** `invoke_agent` (internal for in-process agents, client for remote agent services), `invoke_workflow` (application-defined control flow such as a LangGraph StateGraph, versus `invoke_agent` where the LLM drives control flow), `create_agent`, `plan`, `chat` or `generate_content` for inference, `execute_tool`, `embeddings`, `retrieval`.
- **Attributes:** `gen_ai.operation.name`, `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens` and `output_tokens`, `gen_ai.response.finish_reasons`, `gen_ai.conversation.id` (only if you have a real conversation ID), `gen_ai.agent.name` (low cardinality), `error.type`. Set sampling-relevant attributes at span creation.
- **Content** (input and output messages, system instructions, tool definitions) is opt-in because of PII and size, with external-storage `*_ref` variants.

| Platform | Strengths (per docs) | Notes |
|---|---|---|
| [Langfuse](https://langfuse.com/docs/observability/overview.md) | Open source and self-hostable; nested traces, cost tracking, LLM-as-judge, prompt management, datasets and experiments; SDK sends asynchronously in batches so response time is not affected | Good default when you need self-hosting or data residency |
| [LangSmith](https://docs.langchain.com/langsmith/observability-concepts.md) | Run, trace, thread and trajectory model; at most 25,000 runs per trace; environments; datasets persist after trace deletion | Deep LangGraph integration |
| [Braintrust](https://docs.braintrust.dev/observe.md) | Logs and experiments share a data model; Patterns cluster recurring failures; online scoring; alerts to Slack, PagerDuty, webhooks | Strong eval-in-production loop |
| [Arize Phoenix](https://arize.com/docs/phoenix.md) | Open source on OTel and OpenInference; evals, prompt versioning with playground, span replay, datasets and experiments | OpenInference has its own attribute schema; map to and from `gen_ai.*` [inference] |

#### What to log per run (minimum viable)

`run_id`, tenant, user, agent and prompt and tool versions (the release bundle), model per step, tokens (input, cache read, cache write, output), dollar cost, latency per step (TTFT, decode, tool), tool name, arguments hash, result status and idempotency key, retries, approvals, termination reason, and an outcome label.

Metrics that matter: task success rate (outcome-based; for state-mutating agents check end state, as Anthropic recommends), cost per successful task, steps per task distribution, tool error rate by tool, loop-detector trips, cache hit percent, escalation rate, p50 and p95 wall-clock, approval wait time, abandonment, and 429 and 5xx rates by provider. Anthropic monitors "agent decision patterns and interaction structures" without reading conversation contents, to preserve privacy (vendor).

#### Pitfalls

- Unbounded span count in long runs (LangSmith's 25,000-run cap, Temporal's history cap): trace per turn, linked by conversation or thread ID, or use span links across Continue-As-New.
- High-cardinality metric labels (user ID, agent name) blow up metrics cost.
- Raw prompts in traces leak PII and secrets. Redact, or store content by reference with tenant-scoped access control.
- Tracing overhead on the hot path: use asynchronous batch exporters.
- Non-determinism makes bugs hard to reproduce. Keep the recorded trajectory as the repro artifact and replay with recorded results.

The loop that makes this pay: production trace, then dataset, then offline regression gate, then canary comparison. See [Chapter 8](#chapter-8).

### 7.14 Rollout: versioning, shadow, canary, rainbow

#### The problem

[Anthropic](https://www.anthropic.com/research/multi-agent-research-system) describes agent systems as "highly stateful webs of prompts, tools, and execution logic that run almost continuously", so whenever you deploy, agents may be anywhere in their process. Their answer is rainbow deployments: old and new versions run side by side and traffic shifts gradually (vendor). Temporal's equivalent is Worker Versioning, where a pinned workflow completes on the Worker Deployment Version where it started (docs). The rule: in-flight runs finish on the version they started on; new runs go to the new version.

#### Pieces

1. **Release bundle.** Version the prompt, tool schemas, model ID, routing policy and guardrails as one bundle, and record the bundle ID in every trace (OTel has `gen_ai.agent.version` on `create_agent` spans). Prompt registries in Langfuse and Phoenix provide versions and labels such as `production` and `staging`. Pin model snapshot IDs.
2. **Offline gate.** A regression suite built from production failures, end-state checks, and an LLM judge with a rubric. Anthropic found a single judge call outputting a 0-1 score and pass/fail most consistent with humans, and found human spot checks caught problems evals missed, such as a bias toward SEO-farm sources (vendor). They also advise starting with about 20 realistic queries when effect sizes are large (a prompt tweak moved success from 30% to 80%). See [Chapter 8](#chapter-8).
3. **Shadow mode.** Run the candidate on a copy of live traffic with side effects stubbed or read-only, and compare outcome, cost and step count. Irreversible tools cannot be shadowed; use recorded tool results (replay) for those [inference].
4. **Canary.** Move 1%, then 5%, 25%, 100%, sticky by user or tenant so a thread does not flip versions mid-conversation. Auto-roll back on guardrail metrics: success rate drop, cost per task increase, p95 latency, error and loop rate, human override rate. Compare on matched task mix. Agent variance is high, so plan on hundreds or more samples per arm [inference].
5. **Model upgrades are deployments.** Tokenizer changes (about 30% more tokens in Claude 4.7 and later), price changes and behavior drift all deserve a canary.
6. **Kill switches and flags.** Per-tool disable, per-tenant disable, a global no-write mode, budget clamps. Restate and others expose cancel and kill for runaway agents.

> **Interview angle:** "10,000 agents are mid-run and you need to deploy." Treat it as versioning: pin in-flight runs to their start version (Worker Versioning or rainbow), keep orchestration code thin and change-tolerant and put logic in steps, record the release bundle in the trace, shift new traffic gradually, and watch runs per version, drain time, replay-error count and success and cost deltas by version.

### 7.15 Putting it together: reference architecture

<figure class="diagram" data-diagram="reference-architecture"></figure>

The diagram shows the whole system. Read it left to right as a request path:

1. **Edge.** Auth, tenant resolution, per-tenant admission (token buckets), request idempotency key. Returns `202` plus `run_id` for anything long.
2. **Run service.** Starts a durable workflow with the run ID as the idempotency key and the release bundle pinned.
3. **Durable agent loop.** The loop runs in the workflow engine; each LLM call and tool call is a recorded step with retries, timeouts and heartbeats; budgets are enforced in code; approvals are signals; large payloads go to a blob store by reference.
4. **Model gateway.** Routing and cascade policy, provider failover with circuit breakers, global rate-limit bucket, prompt-cache hygiene, cost metering per tenant.
5. **Tool layer.** Tools behind a policy check, idempotency keys, per-tool timeouts, sandboxes with egress allow-lists and short-lived scoped credentials ([Chapter 6](#chapter-6), [Chapter 9](#chapter-9)).
6. **Streaming channel.** Resumable event stream keyed by run ID to the client.
7. **Observability and eval loop.** OTel traces, cost and cache metrics, traces promoted to datasets, offline gates, shadow and canary.

Memory and retrieval sit beside the loop ([Chapter 5](#chapter-5)); evaluation closes the loop ([Chapter 8](#chapter-8)).

### 7.16 Model strategy: prompt vs fine-tune vs RL vs distill vs self-host

Start with the cheapest reversible lever and move down only when an eval proves the gap. OpenAI's [model optimization guide](https://developers.openai.com/api/docs/guides/model-optimization) describes the same order: write evals, prompt, fine-tune "for some use cases", re-run evals, repeat [docs].

| Lever | What changes | Beats prompting when | Data you need | Main risk |
|---|---|---|---|---|
| Prompt, context and tools | Instructions, examples, tool descriptions | Almost always first; revert in minutes | A dozen to a few hundred eval cases | Prompt grows past what the model follows |
| SFT (supervised fine-tuning) | Weights, from example trajectories | Format, tool-call schema, style, classification, repeated instruction-following failures (OpenAI lists these as SFT use cases [docs](https://developers.openai.com/api/docs/guides/supervised-fine-tuning)) | Hundreds to thousands of verified trajectories [inference] | Tied to one base model; stale when tools change |
| DPO (direct preference optimization) | Weights, from preferred versus rejected pairs | Preferences that are hard to specify but easy to compare, such as tone or which of two plans is better ([Rafailov et al.](https://arxiv.org/abs/2305.18290) [paper]; [OpenAI DPO docs](https://developers.openai.com/api/docs/guides/direct-preference-optimization)) | Pairs from the same distribution as production | Learns the labeler's bias |
| RLVR (reinforcement learning with verifiable rewards) | Weights, from a programmatic reward | The task has a checkable end state: tests pass, ticket in the right status, answer matches. [Tulu 3](https://arxiv.org/abs/2411.15124) names RLVR and [DeepSeek-R1](https://arxiv.org/abs/2501.12948) reports reasoning gains from RL on verifiable tasks such as math and coding [paper] | A verifier you trust plus a rollout environment | Reward hacking; heavy infrastructure [inference] |
| Distillation | A small model trained on a strong model's outputs or trajectories ([Hinton et al.](https://arxiv.org/abs/1503.02531) [paper]) | You need the strong model's behavior on a narrow task at lower cost or latency | Teacher trajectories, verified | Student fails off-distribution; teacher terms of service [inference: check them] |
| Self-host open weights | Who runs inference | Data residency, air-gap, or steady high utilization (below) | A serving team | You own capacity, patching and failover |

#### What the evidence says

- **[Paper]** [FireAct](https://arxiv.org/abs/2310.05915) fine-tuned Llama2-7B on 500 GPT-4-generated agent trajectories for search-augmented question answering and reports a 77% HotpotQA performance increase; diverse trajectories from several tasks and prompting methods helped further. It is one narrow setting (question answering with a search tool), so read it as proof that trajectory SFT can move a small model, not as a promise for your task.
- **[Docs]** Platform risk is real. OpenAI's fine-tuning pages (read 2026-11-29) say the platform is being wound down and is closed to new users, eligible customers can create training jobs until December 15, 2026, and fine-tuned models stay available only until their base model shuts down (gpt-4.1-nano on October 23, 2026; gpt-4.1 and gpt-4.1-mini on January 14, 2027). Your fine-tune has the lifetime of its base model and of the vendor's program.

Decision rule [inference]: fine-tune only if (1) an eval shows a gap that prompts, tools and a workflow cannot close, (2) the task distribution is stable, (3) you can produce at least hundreds of verified trajectories, and (4) the gain pays for itself in cost, latency, privacy or quality. Otherwise improve prompts and tool descriptions, which migrate across model upgrades for free.

#### Mining production trajectories into training data

The logging in [section 7.13](#chapter-7) is the raw material. Pipeline [inference]:

```text
traces (full trajectories, tool schema version, outcome label)
  -> keep: end-state verified success, no human override, no policy flag
  -> redact PII and secrets; drop tenants without training consent
  -> dedupe near-identical trajectories; cap per-tenant share
  -> split by time: the newest weeks are the held-out set, never trained on
  -> negatives: failed runs plus the human-corrected version = DPO pairs
  -> train -> offline eval gate -> shadow -> canary (section 7.14)
```

Pitfalls: survivorship bias (only easy tasks succeed, so the model learns easy tasks); feedback loops (the dataset is the old model's own habits); stale tool schemas baked into the weights; eval leakage when the held-out set overlaps training data; and retention or consent limits on customer data.

#### Retrain cadence when the base model changes

The weights are disposable; the dataset, the recipe and the eval suite are the assets [inference]. Every adopted base-model upgrade is a rerun of the pipeline. Retrain triggers: a base-model change, a tool-schema change, an eval score drifting below the gate, or the verified dataset doubling. Prompt-only systems carry none of this tax, which is the strongest argument for staying on prompts until the gap is proven.

#### Open-weights serving basics

- **Continuous batching.** A GPU is efficient only with a large batch, and agents finish at different times. [Orca](https://www.usenix.org/conference/osdi22/presentation/yu) schedules per iteration rather than per request, so finished requests leave and new ones join every step; on GPT-3 175B it reports 36.9 times the throughput of FasterTransformer at the same latency [paper].
- **KV cache is the memory bill.** Per token the cache stores `2 x layers x kv_heads x head_dim x bytes`. For an assumed 8B-class shape (32 layers, 8 KV heads, head dimension 128, 2 bytes): 2 x 32 x 8 x 128 x 2 = 131,072 bytes, 128 KiB per token [inference]. A 20k-token agent context is 20,000 x 131,072 = 2.62 GB, so 20 concurrent agents hold about 52 GB of cache before the weights. Agents are long-context, so serving is memory-bound before it is compute-bound.
- **PagedAttention and prefix reuse.** [vLLM](https://arxiv.org/abs/2309.06180) stores the cache in pages to reach near-zero waste and shares cache across requests; it reports 2-4 times the throughput of FasterTransformer and Orca at the same latency [paper]. Agents with a shared system prompt and tools benefit from prefix-aware routing, as in [section 7.12](#chapter-7).
- **Quantization.** Weight-only schemes such as [AWQ](https://arxiv.org/abs/2306.00978) [paper] shrink weights, which frees memory for cache and a larger batch. Re-run your tool-call and multi-step evals after quantizing; long-horizon accuracy can fall faster than single-turn benchmarks show [inference].

#### API versus GPU cost: a utilization threshold

Let `C` be the node's cost per hour, `F` the per-node hourly share of operations overhead, `T` the node's sustained tokens per second at your latency target with a full batch, `P` the API price per token for a like-for-like model, and `u` average utilization. Self-hosting cost per token is `(C + F) / (T x 3600 x u)`, so it beats the API when:

```text
u > u* = (C + F) / (T x 3600 x P)
```

Worked example (all inputs are assumptions chosen for arithmetic, not quotes): C = $4.00 per hour, T = 2,500 tokens per second blended, P = $1.00 per million tokens.

- Tokens per hour at 100% utilization: 2,500 x 3,600 = 9.0M. Cost per million at 100%: 4.00 / 9.0 = $0.444. Threshold with F = 0: u* = 0.444 / 1.00 = 44%.
- With F = $2.00 per hour of amortized platform and on-call cost: (4.00 + 2.00) / 9.0 = $0.667 per million at 100%, so u* = 67%.
- Traffic shape: interactive agent load with a 3:1 peak-to-average ratio, provisioned for peak, averages 1/3 = 33% utilization, below both thresholds, so the API wins. Flat or batchable load, or bulk jobs filling the valleys (section 7.18), can clear them.

Caveats: compare cost per successful task, not per token, since the open model may be weaker; API prices fall faster than GPU prices [inference]; and the break-even ignores the engineering time to build evals for a new model.

#### Data residency

Residency is a routing constraint, not a pricing detail. Anthropic's [data residency docs](https://platform.claude.com/docs/en/manage-claude/data-residency) separate inference geo (per request, `global` by default or `us`) from workspace geo (where data is stored at rest) [docs]. Consequences for design: pin the geography in the gateway config, treat cross-region failover as a policy change rather than an operational detail ([section 7.12](#chapter-7)), remember caches are not shared across regional boundaries (section 7.8), and note that self-hosting is the answer when a contract forbids any third-party processing.

> **Interview angle:** "Would you fine-tune?" Answer: "Not first. I would build the eval, exhaust prompts, tools and workflow changes, then fine-tune only for a measured gap on a stable task, with verified trajectories from production, a held-out time split, and the dataset and recipe versioned so I can re-run it on the next base model. For RL I need a verifier I trust. I would self-host only for residency or when utilization stays above the break-even, which I would compute from node cost, throughput and API price." Metrics: cost per successful task, eval delta, retrain cost per base-model upgrade.

### 7.17 Interruptibility, steering and a changing world

Users change their minds and the world changes under a running agent. A durable run that cannot be stopped, redirected or reconciled with new facts is a liability.

#### Cooperative cancellation and compensation

Temporal separates the two stops precisely: cancellation is cooperative, the workflow decides what to do and can "release resources, compensate for completed steps"; termination closes the execution with no cleanup ([docs](https://docs.temporal.io/encyclopedia/workflow/cancellation-and-termination)). Cleanup that calls activities must run outside the canceled scope, and an activity learns of cancellation when it heartbeats. Apply the same split to any runtime:

```text
loop:
  check cancel_token            # between steps and between tool calls
  if cancelled: run compensations (in a non-cancelled scope); mark CANCELLED; stop
  call model (abort the stream on cancel)
  for tool in calls: check cancel_token before each side-effecting call
```

Aborting the model stream stops further generation on your side; confirm with your provider whether output tokens generated before the disconnect are billed [inference, unverified].

The [Saga pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga) gives the vocabulary: compensable transactions can be undone by an opposite action, and a pivot transaction is the point of no return after which the remaining steps must complete [docs]. Classify every tool:

| Tool class | Examples | On cancel |
|---|---|---|
| Read-only | search, read file | Nothing to undo |
| Compensable | create draft, reserve slot, open ticket, write to a run-private branch | Run the compensation and log it |
| Pivot | send email, charge card, deploy, merge | Stop before it; if already done, tell the user what cannot be undone |

Design rule: put approval gates in front of pivots ([section 7.4](#chapter-7)) and order plans so compensable work comes first.

#### Mid-run steering

Claude Code is a concrete example ([docs](https://code.claude.com/docs/en/interactive-mode)): Esc interrupts the current response or tool call and Claude "keeps the work done so far"; a message queued while tools run is passed to the model as soon as those tool calls finish, within the same turn. Generalize into an inbox [inference]:

| Steering action | Semantics | Implementation |
|---|---|---|
| Append | New instruction joins the run | Signal or event into the run's inbox; read at the next step boundary and appended to history (append-only keeps the prompt cache, section 7.8) |
| Interrupt | Stop what is happening now, keep finished work | Cancel the in-flight model call or tool, keep completed tool results, resume with the user's message |
| Replace | Different goal | Cancel with compensation, start a new run seeded with the old run's state by reference |

Deliver at step boundaries, never in the middle of a journaled step, so replay stays deterministic. Keep every tool call paired with its tool result in history; most provider APIs reject unmatched calls [inference, check your provider].

#### Ask versus assume

| Situation | Policy |
|---|---|
| Reversible, cheap, low ambiguity | Assume; record the assumption in the final summary |
| Ambiguity changes the result materially but the work is parallelizable | Park the question, keep working independent branches (LangGraph's `interrupt()` pauses and waits until resumed, [docs](https://docs.langchain.com/oss/python/langgraph/interrupts)) |
| Irreversible, costs money, or exercises authority | Ask, with an approval gate |
| Low risk but unanswered | Default with timeout: "I will do X in 10 minutes unless you say otherwise" |

Batch questions into one message, state the default you will use, and measure question rate per run and the share of answers that changed the plan; a high rate with few plan changes means you ask too much.

#### The user edits state while the agent works

The agent read version v, planned from it, and the user saved v+1. A blind write loses the user's edit. Use optimistic concurrency control (OCC) [inference]:

1. Every read of a mutable resource returns a version token (etag, revision number, row version).
2. Every write sends it back as a condition. HTTP has the mechanism: `If-Match` makes the method conditional on the current strong entity tag matching, and a mismatch fails the request ([RFC 9110 section 13.1.1](https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1)) [docs].
3. On conflict, re-read and re-plan only the steps whose inputs changed; for text, three-way merge against the base version; otherwise show both versions to the user.
4. Prefer a run-private branch or draft that merges at the end, so the user's live data is touched once, at the pivot.
5. Re-validate before pivots: compare-and-swap the precondition the plan assumed (balance, status, assignee) at the moment of the irreversible call.

#### Undo and notification policy

Undo is the journal read backwards: the per-run action log lists what happened, and compensations run in reverse order. For irreversible actions use a delay: hold outgoing email in an outbox for a short window so cancel still works [inference]. Claude Code ships a rewind for its own edits (documented under the Esc-Esc shortcut).

| Event | Notify? | Channel |
|---|---|---|
| Needs input or approval | Yes, immediately, with a resume link | Push or chat |
| Completed | Yes, once | In-app, or email if the user left |
| Failed or budget stopped | Yes, with reason and next step | Same channel as the request |
| Progress and retries | No; show in the live stream only | None |
| Anomaly (cost, loop, policy) | Operators, not the user | Pager |

Dedupe by run, rate-limit per user, and send digests for bulk and background work.

> **Interview angle:** "A user hits Stop, or edits the doc, while the agent is mid-run." Say: cooperative cancel checked at step boundaries; classify tools as read-only, compensable or pivot; compensate in reverse and report what is irreversible; steering is an inbox read at step boundaries, append-only to keep the cache; OCC with version tokens for user edits and a compare-and-swap before pivots; ask only when irreversible or ambiguous, otherwise assume and log.

### 7.18 Event-driven and proactive agents

Not every run starts with a chat message. Webhooks, schedules, inbound email and database changes start agents that nobody is watching, so duplicates and storms are the main risks.

#### Trigger intake

GitHub's [webhook guidance](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks) is the template: respond with 2XX within 10 seconds or the delivery counts as failed, so enqueue and acknowledge, then process asynchronously; a redelivery keeps the same `X-GitHub-Delivery` header, which makes it a dedupe key [docs]. Intake pipeline [inference]:

```text
verify signature -> compute dedupe key (provider event ID, else hash of entity + payload)
  -> insert into dedupe table (TTL longer than the provider's retry window); duplicate -> ack, stop
  -> ack 2xx -> enqueue with entity key and priority
  -> start run with workflow ID = dedupe key (durable engine rejects a second start)
```

#### Debounce, coalesce, single-flight

- **Debounce.** Inngest's [debounce](https://www.inngest.com/docs/guides/debounce) waits until events for a key stop arriving, restarting the quiet period on each new event and processing the latest; its example uses a five-minute period and a ten-minute `timeout` so a continuous stream cannot postpone the run forever [docs]. Use it for edited documents and pushed commits.
- **Single-flight per entity.** Inngest's [singleton](https://www.inngest.com/docs/durable-execution/flow-control/singleton) keeps one active run per key and either skips or replaces new arrivals [docs]; it is run-level, unlike a concurrency limit of one, which limits executing steps. Skipping loses information and replacing needs safe cancellation (section 7.17). A third option is a dirty flag [inference]: events arriving during a run set a flag on the entity, and when the run ends it runs once more on the latest state, or the new event is appended to the running agent's inbox.
- **Loop guard.** The agent comments on a pull request, the comment fires a webhook, the webhook starts the agent. Filter events authored by the agent's own identity and enforce a per-entity run budget per hour [inference].

#### Backpressure and priority

Admission control from [section 7.7](#chapter-7) applies: bounded queues, per-tenant concurrency, and a shed policy (drop or coalesce low-priority work first, then delay, then reject with a retry hint) [inference]. Inngest's [concurrency](https://www.inngest.com/docs/durable-execution/flow-control/concurrency) counts executing steps, and sleeping or waiting runs do not hold a slot [docs], which is how thousands of waiting agents coexist with a small worker pool. For priority, Inngest's [priority](https://www.inngest.com/docs/durable-execution/flow-control/priority) changes which queued run starts next; it does not interrupt a running step, add capacity or guarantee a start time [docs]. So reserve capacity for interactive work [inference]: a separate queue or a protected share of the provider's rate-limit bucket, bulk work on the Batch API at its 50% discount, and bulk runs that yield at step boundaries via cooperative cancel. Add aging so bulk work is delayed, not starved.

#### Durable timers

"Follow up in 3 days if no reply" must survive deploys and cost nothing while waiting. Durable engines persist timers: Temporal's [Timers](https://docs.temporal.io/workflow-execution/timers-delays) keep workflow code deterministic about time, and Inngest's `step.sleep` and `step.waitForEvent` hold no concurrency slot [docs]. Pair every wait with an event and a timeout, whichever comes first.

#### Proactive agents: triage before action

Most events need no action, so put a cheap filter in front of the expensive agent. Worked example [inference]: 10,000 inbound events per day. Using the 7.9 task as a stand-in, a full agent run costs $0.935 (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x). Running it on every event costs 10,000 x $0.935 = $9,350 per day. A triage call on a model priced at 1/20 of the teaching row ($0.15 and $0.75 per million) with 2,000 input and 100 output tokens costs 2,000 x $0.15/M + 100 x $0.75/M = $0.0003 + $0.000075 = $0.000375, or $3.75 per day for all events. If 8% need the agent: 800 x $0.935 = $748, for a total of about $752 per day, a 92% reduction. The cost of the filter is its false-negative rate, so sample the rejected events and audit them. Act-versus-propose is the second gate: proactive agents should propose by default and act only on pre-approved, reversible classes of work.

> **Interview angle:** "Design an agent triggered by incoming email or webhooks." Cover: signed webhook, ack in seconds, dedupe on provider ID, debounce bursts, one run per entity with a dirty flag, per-tenant concurrency and bounded queues, durable timers for follow-ups, reserved capacity and Batch for bulk, a loop guard for self-triggered events, and a triage filter with sampled audits.

### 7.19 Pricing, margins and denial-of-wallet

Agents cost more per request than software and the cost is variable per run. Pricing is therefore a runtime design problem.

#### Three pricing shapes

| Shape | Example (docs, read 2026-11-29) | Fits | Failure mode |
|---|---|---|---|
| Seat | Agentforce user license at $5 per user per month, which still requires Flex Credits ([Salesforce](https://www.salesforce.com/agentforce/pricing)) | Assistants used daily by people | Heavy users cost more than the seat; light users churn |
| Usage | Agentforce Flex Credits at $500 per 100,000 credits (half a cent per credit); Cursor Pro moving from request limits to compute limits with at least $20 of inference at API prices per month ([Cursor](https://cursor.com/blog/new-tier), 2025-06-16) | Variable, developer-facing work | Bill shock; hard to forecast |
| Outcome | Intercom Fin at $0.99 per resolution, one outcome charged per conversation, with usage reminders and hard limits available ([Intercom](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes)); Agentforce Conversations at $2 each | Support and sales work with a clear success event | You carry the cost of failures; the outcome definition is contested |

GitHub's legacy premium-request billing shows the mismatch seat-style pricing creates: only prompts the user sends count, and autonomous tool calls do not ([docs](https://docs.github.com/en/copilot/concepts/billing/copilot-requests)). Price scales with prompts while cost scales with steps.

#### Gross margin per successful task

Failed runs are paid for. With cost per run `c` (including retries and judges), success rate `s`, and price `p` charged only on success:

```text
cost per successful task = c / s
gross margin = (p - c / s) / p
if humans handle failures: cost per conversation = c + (1 - s) x c_human
```

Worked example (price is Intercom's list $0.99; `c` and `s` are my assumptions): c = $0.20, s = 55%.

- Revenue per conversation: 0.55 x 0.99 = $0.5445. Margin: 0.5445 - 0.20 = $0.3445, a 63.3% gross margin. Check: c/s = $0.364, (0.99 - 0.364)/0.99 = 63.3%.
- Resolution falls to 35%: revenue 0.3465, margin 0.1465, 42.3%.
- Cost rises to $0.40 at 55%: margin 0.1445, 26.5%.
- Break-even resolution rate: 0.20 / 0.99 = 20.2%.
- Human fallback at an assumed $3.00 per handled conversation: 0.20 + 0.45 x 3.00 = $1.55 per conversation versus $3.00 all-human, a 48% saving; this is the number the buyer compares against.

Seat example [inference]: a $30 seat and a 7.9-style task at $0.935. A median user running 20 tasks per month costs $18.70, a 38% margin ((30 - 18.70)/30). A heavy user at 200 tasks costs $187, margin (30 - 187)/30 = -523%. Seats need an included allowance, overage, or cost-aware routing by plan.

#### Agent loops as economic denial of service

[OWASP LLM10:2025 Unbounded Consumption](https://genai.owasp.org/llmrisk/llm10:2025-unbounded-consumption) names Denial of Wallet: an attacker exploits the cost-per-use model to cause unsustainable bills [docs]. Agents add a self-inflicted version: a bug or injected instruction makes the loop run on. Input grows quadratically with steps (section 7.9), so cost is superlinear. With S0 = 20k, d = 2k and 500 output tokens per step, uncached on the teaching price row (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x), assuming a window large enough:

| N steps | N(N-1)/2 | Input tokens = N x S0 + d x N(N-1)/2 | Input cost | Output cost | Total |
|---|---|---|---|---|---|
| 30 | 435 | 0.60M + 0.87M = 1.47M | $4.41 | $0.225 | $4.635 |
| 50 | 1,225 | 1.00M + 2.45M = 3.45M | $10.35 | $0.375 | $10.725 |
| 100 | 4,950 | 2.00M + 9.90M = 11.9M | $35.70 | $0.75 | $36.45 |

Going from 30 to 100 steps is 3.3 times the steps and 7.9 times the cost (36.45 / 4.635). One thousand stuck runs at N = 100 is $36,450.

Controls (cap in code, as in [section 7.3](#chapter-7)) [inference]:

1. Per-run step, token and dollar caps; loop detection; retry caps.
2. Per-tenant budget ledger: admit on an estimate, debit actuals, soft alert at 80%, hard stop at 100%. Make exhaustion a pause with resume, not a failure, so durable runs are not lost.
3. Per-user and per-IP rate limits; verification before free-tier access.
4. Fan-out caps (multi-agent systems use about 15 times chat tokens, vendor, section 7.9).
5. Spend-rate alerting per tenant (tokens per minute) and a provider-side spend cap as the last line, treated as non-retryable (section 7.7).
6. Prepaid credits or hard limits for customers, as Intercom offers.

> **Interview angle:** "How do you price and protect an agent product?" Pick the pricing shape from the success event, compute gross margin per successful task including failures and human fallback, show the quadratic cost table for a runaway loop, then list controls: per-run caps in code, per-tenant budgets with pause not fail, rate limits, spend-rate alerts, provider caps.

### 7.20 Prompt and policy change management

A prompt edit is a production deploy. Treat the release bundle of [section 7.14](#chapter-7) as the unit of change.

#### Prompt as code, gated by evals

- Store prompts, tool descriptions, routing rules and guardrail config in the repository (or a registry with immutable versions and a movable `production` label, as Langfuse and Phoenix provide).
- Review them like code, with a rendered-prompt snapshot in the diff so reviewers see what the model sees, tools included.
- Braintrust's [CI docs](https://docs.braintrust.dev/evaluate/run-in-ci) describe running evals on every pull request, gating merges on the results and posting scores, duration and cost back as a comment [docs]. Equivalent tooling exists elsewhere; the design is what matters [inference]:

```text
on pull_request touching prompts/ tools/ routing/ policy/ models/:
  smoke suite (20-50 cases, minutes)   -> score >= absolute floor AND no drop vs main beyond noise
  k trials per case (agent variance)   -> compare means with a confidence band, not one run
  gated metrics: success, cost per task, p95 latency, tool-error rate, safety suite
  nightly or pre-release: full suite, then shadow and canary (section 7.14)
```

Changing a tool description, the model ID or a routing threshold is a behavior change and takes the same gate.

#### Ownership per bundle

| Component | Owner | Required reviewers | Gate |
|---|---|---|---|
| System prompt | Product engineering | Domain expert | Eval suite |
| Tool schema and descriptions | Platform | Tool owner | Contract tests plus eval; breaking change is a new version |
| Policy rules | Security or compliance | Security | Policy tests, audit log |
| Model ID and routing | ML or infrastructure | Cost owner | Eval, cost, latency, canary |
| Eval set | Eval owner, independent of prompt authors | Product and support | Review of every case removed |

Encode it in a `CODEOWNERS`-style file so the review request is automatic.

#### The emergency path

Define it before the incident. Allowed without the full gate [inference]: roll back to the last known good bundle (move the label), disable a tool, switch on a global no-write mode, or add a deny rule. Not allowed: new prompt prose. A forward fix takes an abbreviated gate (the regression case that reproduces the incident plus the safety suite), a named approver, a time limit, and the full evaluation within a day, with the break-glass use logged.

#### Policy registry versus prompt

A prompt is advisory; a model can be talked out of it (see [Chapter 9](#chapter-9)). Rules that must hold belong in code that runs at the tool-call boundary. [Open Policy Agent](https://www.openpolicyagent.org/docs/philosophy) states the case for decoupling policy from the service so the people responsible can "read, write, analyze, version, distribute" it separately [docs].

| | Prompt | Policy registry |
|---|---|---|
| Enforced by | The model, probabilistically | Code, deterministically |
| Holds | Behavior, tone, how to use tools, what limits exist (so the model does not try) | Allowed tools per role and tenant, spend and approval thresholds, egress rules, data scopes |
| Change path | Eval-gated release bundle | Policy tests, security review, audit log, fast rollout |
| Failure | Ignored or injected away | A wrong rule denies work (visible and testable) |

```text
decision = policy.evaluate(
  subject = {tenant, user, role, run_id},
  action  = tool_name, resource = args_summary,
  context = {run_cost_so_far, step_count, approvals, data_labels})
-> allow | deny(reason) | require_approval(who)
```

Keep the prompt and the policy consistent by generating the prompt's "limits" paragraph from the registry rather than hand-copying it. In-flight runs: apply tightening immediately (revoking a permission cannot wait for drain) and pin loosening to the bundle the run started on [inference].

> **Interview angle:** "Who can change the prompt, and how do you stop a bad change?" Answer: prompts live in version control with CODEOWNERS, every behavior-affecting change passes an eval gate with k trials and cost and latency metrics, rollout is shadow then canary, the emergency path is rollback or a kill switch rather than new prose, and anything that must hold is enforced in a policy engine at the tool boundary, not in the prompt.

### Numbers to remember

| Number | Meaning | Source and label |
|---|---|---|
| 4x, 15x | Agent versus chat tokens, multi-agent versus chat tokens | [Anthropic, 2025-06-13](https://www.anthropic.com/research/multi-agent-research-system) [vendor] |
| 80% (of 95%) | Share of BrowseComp variance explained by token usage (tokens, tool calls and model together: 95%) | same [vendor] |
| 90.2% | Multi-agent (Opus 4 lead, Sonnet 4 subagents) over single-agent Opus 4 on internal research eval | same [vendor] |
| up to 90% | Research time cut by parallel subagents and tools | same [vendor] |
| 1.25x / 2x / 0.1x | Anthropic cache write (5 min), write (1 h), read (0.05x on Sonnet 5.5 and Opus 5.5); break-even after 1 read or 2 reads | [Anthropic caching and pricing docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), 2026-11-29 [docs] |
| 2.15x versus 10x | OpenAI one write plus nine reads versus uncached | [OpenAI caching docs](https://platform.openai.com/docs/guides/prompt-caching) [docs] |
| 50% | Batch API discount, input and output | Anthropic pricing [docs] |
| 10M versus 2M | Effective input tokens per minute at an 80% cache hit rate versus counted ITPM | [Anthropic rate limits](https://platform.claude.com/docs/en/api/rate-limits) [docs] |
| 10,240 / 51,200 | Temporal Event History warning and hard-kill thresholds | [Temporal docs](https://docs.temporal.io/workflow-execution/event) [docs] |
| 60 s / 10 s | Temporal OpenAI-Agents model activity default start-to-close and heartbeat | [Temporal docs](https://docs.temporal.io/develop/python/integrations/openai-agents) [docs] |
| 25,000 | Maximum runs per LangSmith trace | LangSmith docs [docs] |
| up to 98% / +4% | FrugalGPT cost cut at GPT-4 accuracy; accuracy gain at equal cost | [arXiv 2305.05176](https://arxiv.org/abs/2305.05176) [paper] |
| 85% / 45% / 35% | RouteLLM cost reduction at 95% of GPT-4 quality: MT-Bench, MMLU, GSM8K | [arXiv 2406.18665](https://arxiv.org/abs/2406.18665) [paper] |
| 3.7x / 6.7x / ~9% | LLMCompiler latency, cost, accuracy versus ReAct | [arXiv 2312.04511](https://arxiv.org/abs/2312.04511) [paper] |
| 12.5x / 26x | vCache hit-rate gain and error reduction versus static thresholds | [arXiv 2502.03771](https://arxiv.org/html/2502.03771) [paper] |
| 98.7% | Negated queries wrongly served by a similarity-0.80 semantic cache in one vendor test | Actian blog, 2026-11-13 [vendor, sample] |
| 0.99^30 = 0.74; 0.95^30 = 0.21 | End-to-end success of a 30-step chain at 99% and 95% per step | arithmetic [inference] |
| $4.635 to $0.935 | 30-turn, S0 = 20k, d = 2k, teaching price row ($3/$15 per M, write 1.25x, read 0.1x), uncached versus cached: about 5.0x end to end, 6.2x on input | derived in section 7.9 [inference] |
| one nine to past two nines; 50M actions per day | Cursor cloud agents after moving to Temporal | [Cursor, 2026-06-02](https://cursor.com/blog/cloud-agent-lessons) [vendor] |
| about 30% | Extra tokens from the Claude 4.7 and later tokenizer for the same text | Anthropic pricing [docs] |
| 2-4x; 36.9x | vLLM throughput versus FasterTransformer and Orca; Orca versus FasterTransformer on GPT-3 175B, same latency | [arXiv 2309.06180](https://arxiv.org/abs/2309.06180), [OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/yu) [paper] |
| 128 KiB per token | KV cache for an assumed 8B-class shape: 2 x 32 x 8 x 128 x 2 bytes | arithmetic [inference] |
| $0.99 per resolution | Intercom Fin chat and email outcome price | [Intercom](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes), 2026-11-29 [docs] |
| 3.3x steps, 7.9x cost | 30 versus 100 steps at S0 = 20k, d = 2k, uncached teaching row ($4.635 vs $36.45) | derived in section 7.19 [inference] |

### Common mistakes

1. Retrying the whole run instead of resuming from recorded steps.
2. Idempotency keys generated by the model, or none on non-idempotent tools.
3. Side effects before `interrupt()` in a LangGraph node, which run twice on resume.
4. Non-deterministic code (clock, randomness, dynamic tool list) in workflow orchestration.
5. Putting the full message list in the workflow engine's history instead of a reference.
6. Budgets only in the prompt. Models ignore them; code must enforce them.
7. Timestamps, user IDs or a reordered tool list in the cached prefix, which collapse the cache hit rate.
8. Compacting or summarizing history on every turn, which rewrites the prefix.
9. Semantic caching of agent steps, or a semantic cache shared across tenants.
10. Routing mid-run between models and losing the cache plus tool-calling behavior.
11. Measuring cost per request instead of cost per successful task.
12. Failing over 100% of traffic at once and tripping ramp limits on the secondary.
13. Logging raw prompts and tool outputs into traces with broad read access.
14. Deploying a new prompt or tool schema under in-flight runs with no version pinning.
15. Adding multi-agent fan-out without checking that task value justifies roughly 15 times the tokens.

### Self-checks

<details><summary>A worker dies after the refund API succeeds but before the step result is recorded. What happens on resume and how do you make it safe?</summary>The engine re-executes the step, so the refund is called again (at-least-once). Safety comes from an idempotency key derived in code from run ID, step index and tool call ID and sent to the refund API, plus querying the provider for the operation state when the outcome is unknown. The workflow engine alone cannot give exactly-once effects.</details>

<details><summary>Temporal's history cap is 51,200 events and an agent step writes roughly 8-18 events. What do you do for a 10,000-step run?</summary>Do not keep the growing message list in history; store it in a blob store or DB and pass a reference. Use Continue-As-New well before the cap (the warning starts at 10,240 events), passing a compacted summary and the reference. Trace per turn and link spans across the continuation.</details>

<details><summary>Cache hit rate fell from 85% to 20% after a deploy. List your first five suspects.</summary>A dynamic string (timestamp, user ID) in the system prompt; a changed or reordered tool list; a config change that affects the cache (reasoning effort, verbosity); compaction or truncation rewriting history; a model switch or a TTL shorter than the step cadence. Check cache creation versus cache read tokens per request, diff the rendered prompts, and bisect by release bundle. Costs and 429s rise because cache reads do not count toward ITPM.</details>

<details><summary>A cascade has weak cost 0.05, verifier cost 0.05 and strong cost 1.0 (relative units). What escalation rate is the break-even, and what does the number not tell you?</summary>q below 1 minus (0.05 + 0.05) divided by 1.0, so q below 0.90. It tells you nothing about quality: if the weak model passes wrong answers through the verifier, the cost saving is paid for in failures. Measure quality and agreement with the strong model on your own tasks.</details>

<details><summary>Why is a per-tenant token bucket admitted on an estimate and then reconciled?</summary>Actual token usage is known only after the response. Admitting on an estimate (prompt plus expected output) prevents overload up front; reconciling by charging or refunding the difference keeps the bucket accurate. It mirrors how the provider itself adjusts ITPM estimates during a request.</details>

<details><summary>200 agents each take 6 seconds per step. What is the LLM request rate, and why does prompt caching change whether you hit the limit?</summary>2,000 requests per minute by Little's law style sizing (200 x 60 / 6). With a 50k-token prompt and no caching, counted ITPM is 100M per minute; with caching and 2k new tokens per step, the counted input is about 4M per minute because cache reads do not count toward Anthropic ITPM.</details>

<details><summary>Why can parallel tool calls break a replay-based durable engine, and how do you design around it?</summary>Replay needs the journaled steps to occur in a deterministic order; concurrent steps with nondeterministic completion order can diverge from history. Use the engine's parallel primitives, append results in a fixed order, bound fan-out width, give each branch its own timeout, and have branches write artifacts to storage and return references.</details>

<details><summary>How do you canary a new prompt for an agent with irreversible tools?</summary>Offline gate first (regression set from production failures, end-state checks, rubric judge). Shadow with side effects stubbed or using recorded tool results. Then a sticky 1-5% canary with automatic rollback on success rate, cost per task, p95 latency, loop rate and human override rate, compared on matched task mix with enough samples per arm. In-flight runs stay on their original version.</details>

<details><summary>Your agent mislabels 6% of support tickets after a base-model upgrade. Walk through prompt, SFT, DPO and RLVR in order and say what evidence moves you to the next one.</summary>Prompt and tool descriptions first, because a fix ships in minutes and survives the next upgrade. SFT if the errors are format or routing mistakes you can show with verified trajectories. DPO if the errors are preference-like (which of two plans is better) and you have pairs. RLVR only if you have a trustworthy verifier, such as the ticket's final category confirmed by a human, and rollout infrastructure. Each step needs an eval showing the previous one cannot close the gap, and the dataset and recipe must be versioned for the next base model.</details>

<details><summary>A node costs $5 per hour and sustains 2,000 tokens per second; the API sells a comparable model at $1.50 per million tokens. What is the break-even utilization with no ops overhead, and does traffic with a 4:1 peak-to-average ratio clear it?</summary>Tokens per hour at full batch: 2,000 x 3,600 = 7.2M. Cost per million at 100%: 5 / 7.2 = $0.694. Break-even u* = 0.694 / 1.50 = 46%. Provisioned for peak, a 4:1 ratio averages 25% utilization, so the API wins unless bulk work fills the valleys.</details>

<details><summary>The user presses Stop after the agent has drafted an email and created a calendar hold, but before it sent the email. What does cancellation do?</summary>It runs compensations for the compensable steps (delete the hold, discard or keep the draft as the user prefers) in a non-cancelled scope, never reaches the pivot (the send), marks the run CANCELLED and reports what it undid. If the send had already happened, it would say so, because a pivot cannot be compensated.</details>

<details><summary>The user edits a document while the agent is rewriting it. How do you avoid overwriting the edit?</summary>Return a version token (etag or revision) with every read and require it on the write, as If-Match does in HTTP. On a conflict, re-read, re-plan only the steps whose inputs changed, three-way merge text against the base version, or show both versions to the user. Better, work in a private draft and compare-and-swap at the final write.</details>

<details><summary>A webhook source retries on timeout and your agent takes 40 seconds. What goes wrong and what is the fix?</summary>The source sees a timeout (GitHub allows 10 seconds), redelivers, and you start duplicate runs with duplicate side effects. Acknowledge within seconds after enqueueing, dedupe on the provider's delivery ID (stable across redeliveries), and start the run with a workflow ID derived from that key so a second start is rejected.</details>

<details><summary>The agent comments on pull requests and every comment triggers a webhook that starts the agent. How do you stop the loop?</summary>Filter events authored by the agent's own identity, keep one active run per pull request with a dirty flag for new events, and cap runs per entity per hour so a loop trips a budget instead of a bill.</details>

<details><summary>With a $0.99 price per resolution, $0.20 cost per conversation and a 55% resolution rate, what is gross margin, and at what resolution rate do you break even?</summary>Revenue per conversation 0.55 x 0.99 = $0.5445; margin 0.5445 - 0.20 = $0.3445, or 63.3%. Break-even resolution rate is 0.20 / 0.99 = 20.2%. Failures are paid for but not billed, so cost per successful task is 0.20 / 0.55 = $0.364.</details>

<details><summary>Why does a runaway 100-step loop cost about 7.9 times a 30-step run rather than 3.3 times?</summary>Each step resends the history, so input is N x S0 + d x N(N-1)/2. With S0 = 20k and d = 2k: 30 steps is 1.47M input tokens and 100 steps is 11.9M, and with output included the uncached cost is $36.45 versus $4.635 on the teaching price row. Per-run step and dollar caps enforced in code stop it.</details>

<details><summary>An engineer wants a hotfix to the system prompt at 2 a.m. Which changes may skip the full eval gate, and which may not?</summary>Rollback to the last known good bundle, a tool disable, a no-write mode or a deny rule may ship immediately because they only remove behavior. New prompt prose may not: it needs at least the regression case that reproduces the incident plus the safety suite, a named approver, and the full evaluation within a day, with the break-glass use logged.</details>

<details><summary>Why is "never refund more than $100" in the system prompt not a control, and where does it belong?</summary>The model can ignore it or be injected out of it. Enforce it in a policy check at the tool-call boundary that returns allow, deny or require-approval from tenant, role and amount. The prompt may still state the limit so the model does not attempt it.</details>
