# Part I — Foundations

## 1. Foundations: what an agent actually is

Everything in the rest of this book is a variation on one small loop: a model reads a context, emits an action, the harness executes it, and the result is appended to the context. If you can explain that loop precisely (what is in the context, what is on the wire, what can fail, what it costs), you can derive most architecture choices on a whiteboard instead of reciting them. This chapter builds that foundation.

By the end you should be able to:

- Define an agent in one sentence without hand-waving, and say where on the autonomy spectrum a given design sits.
- Write the agent loop from memory, including stop conditions and budgets.
- Describe what a tool call looks like on the wire, and why a missing `tool_result` or a modified thinking block breaks the next request.
- Explain why an agent is a distributed system with a non-deterministic component, and what that implies for retries and side effects.
- Say what temperature 0 does and does not guarantee, and how to pin, record and replay model behavior for evals and incident analysis.
- Estimate cost, latency, and end-to-end success rate of a loop on the back of an envelope.

### 1.1 The LLM as a policy over a token context

Start from the smallest honest model. A language model is a function that maps a sequence of tokens to a probability distribution over the next token. Sample from it repeatedly and you get a completion. Nothing else is happening inside the model: no memory between calls, no hidden process running while you are away, no ability to touch the outside world.

An agent system gives that function a job to do over many calls. In reinforcement-learning vocabulary:

- The state the model conditions on is the entire context window: system prompt, tool definitions, conversation so far, tool results.
- The action is a chunk of generated tokens. Some chunks are plain text for the user. Some are structured tool-call requests. Some are hidden reasoning tokens.
- The policy is the model itself plus the prompt: it maps context to the next action.
- The environment is everything the harness connects the model to: file systems, APIs, databases, browsers, humans. The environment transitions only when the harness executes an action.

Two consequences matter immediately.

**The context is the only working memory.** The weights are frozen at inference time. Anything the agent "knows" about this task is either in its weights (general knowledge), in the context (this task), or in an external store the harness reads into the context (memory, retrieval; see [Chapter 5](#chapter-5)). Every memory technique in this book is a way of deciding what gets into that window and what stays out.

**The model never executes anything.** It proposes. A tool call is text that a program interprets. Every safety property, every retry guarantee, every audit log lives in the code around the model, not in the model. This is the single most useful sentence for the security and runtime chapters ([Chapter 7](#chapter-7), [Chapter 9](#chapter-9)).

A caution about the RL framing: it is a useful lens, not a claim that deployed agents are trained with RL. Most are prompted, frozen models. Some vendors do train tool use with reinforcement learning. OpenAI says it trained o3 and o4-mini to use tools through reinforcement learning, including reasoning about when to use them (vendor claim, [OpenAI, April 2025](https://openai.com/index/introducing-o3-and-o4-mini)). Either way, the inference-time structure is the same loop.

### 1.2 The augmented LLM

Anthropic's "Building effective agents" calls the basic building block the augmented LLM: a model enhanced with retrieval, tools, and memory, where the model generates its own search queries, selects tools, and decides what information to retain ([Anthropic, December 2024](https://www.anthropic.com/engineering/building-effective-agents), vendor claim, widely adopted vocabulary). Every pattern in [Chapter 2](#chapter-2) and [Chapter 3](#chapter-3) assumes each model call is augmented this way.

<figure class="diagram" data-diagram="augmented-llm"></figure>

Three augmentations, each solving a different limit of a bare model:

| Augmentation | Limit it addresses | What it adds to the context | Where it is covered |
|---|---|---|---|
| Retrieval | Stale or private knowledge; context too small for the corpus | Selected documents, search results, file contents | [Chapter 5](#chapter-5) |
| Tools | No ability to act or to compute exactly | Structured results of actions: API responses, code output, file diffs | [Chapter 6](#chapter-6) |
| Memory | No persistence across context windows or sessions | Notes, summaries, facts, learned procedures read back in | [Chapter 5](#chapter-5) |

Note what is common: each one works by changing the tokens in the context for the next call. There is no other channel. That is why "context engineering" has become the dominant skill: if the next action is wrong, either the model lacked the right tokens or had too many wrong ones.

Anthropic's practical advice is to invest in "an easy, well-documented interface" for the model to use these capabilities (vendor claim). Chapter 6 treats that as agent-computer interface design.

> **Interview angle:** If asked "what is an agent," do not start with a framework. Say: "A model with tools in a loop, where the model chooses the next action and the harness executes it and feeds the result back. Everything else is how you bound, observe, and pay for that loop." Then immediately ask what the task's path variability and error cost are, because that decides whether you want the loop at all.

### 1.3 Workflows versus agents, and the autonomy spectrum

The most quoted distinction in the field comes from Anthropic ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), vendor claim):

- Workflows are "systems where LLMs and tools are orchestrated through predefined code paths."
- Agents are "systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks."
- Both are "agentic systems."

OpenAI draws the line in a different place. In its [practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) (vendor claim), an agent uses the model "to manage workflow execution and make decisions." Applications that call an LLM but do not let it control execution, such as simple chatbots, single-turn LLMs, and classifiers, "are not agents." Dex Horthy's practitioner view in [12-factor agents](https://github.com/humanlayer/12-factor-agents) (practitioner opinion) is blunter: many products labeled agents are "mostly deterministic code, with LLM steps sprinkled in at just the right points."

These are three vocabularies for one underlying question, and it is the question to carry into every design discussion: at each node of the system, who owns the control flow, code or model?

Treat "agentic" as a dial per decision, not a binary property of the system. Code may fix the order of phases while the model chooses the tools inside one phase. A human may approve one specific action. A verifier may decide when the task is done.

[My inference] A useful ordering of designs from code-owned to model-owned control:

| Design | Who picks the next step | LLM calls | Chapter |
|---|---|---|---|
| Single call with retrieval or few-shot examples | Nobody; one step | 1 | this one |
| Prompt chain with gates | Code | N, sequential | [3](#chapter-3) |
| Router | A classifier picks a branch, code runs it | 1 cheap plus a handler | [3](#chapter-3) |
| Parallel fan-out (sectioning, voting) | Code | k, concurrent | [3](#chapter-3) |
| Orchestrator-workers | A model plans subtasks, code runs them | 1 plus W plus 1, times rounds | [3](#chapter-3), [4](#chapter-4) |
| Evaluator-optimizer | Code loop, model critique | 2 per iteration, bounded | [3](#chapter-3) |
| Single-agent tool loop | The model, every turn | T, unbounded unless capped | [2](#chapter-2) |
| Multi-agent (manager, handoff, swarm) | Models, nested or peer-to-peer | loops of loops | [4](#chapter-4) |

As you move down, you gain the ability to handle open-ended path length and unforeseen states. You pay in predictability, cost bound, and testability. Anthropic's own framing is that agentic systems "trade latency and cost for better task performance," and that you should be "finding the simplest solution possible, and only increasing complexity when needed" (vendor claim).

When is a real agent loop justified? Anthropic's criteria: open-ended problems where it is "difficult or impossible to predict the required number of steps," plus an environment you can trust (sandbox, tests) and enough task value to pay for the tokens. OpenAI's screen is similar: choose an agent for nuanced judgment with exceptions (refund approval), rule sets too unwieldy to maintain (vendor security reviews), or heavy unstructured-data interpretation (insurance claims). "Otherwise, a deterministic solution may suffice."

Horthy reports a recurring journey among "at least 100" SaaS builders he talked to: grab a framework, reach a 70-80% quality bar, find that 80% is not good enough for customer-facing features, discover that getting past it means reverse-engineering the framework's prompts and flow, and start over (practitioner anecdote from conversations, not a measurement). He also says good agents do not follow the "here's your prompt, here's a bag of tools, loop until you hit the goal" pattern. The staff-level answer is not "agents are bad." It is that the interesting systems are deterministic skeletons with bounded autonomous cells inside them, and that you can say where each boundary sits and why.

> **Interview angle:** Frame every design as an allocation of control. "Code owns the phase order, retries, budgets, and approvals. The model owns tool selection and arguments inside a phase, and I verify its output with something it did not write." That sentence shows you understand both the capability and the leash.

### 1.4 The canonical agent loop

Here is the loop with the parts that toy examples usually omit: budgets, stop conditions, and an explicit termination reason. This is Python-ish pseudo-code, not a library.

```python
def run_agent(task, tools, limits):
    messages = [system(PROMPT, tools=tools), user(task)]
    spent = Budget(limits)                       # steps, tokens, dollars, wall-clock

    while True:
        # --- stop conditions the harness owns ---
        if spent.exceeded():
            return Result("budget_exceeded", messages)

        # --- one policy step ---
        resp = llm(messages, tools=tools)        # model call: prefill, then decode
        spent.add(resp.usage)
        messages.append(resp.as_assistant_message())   # verbatim, incl. thinking blocks

        # --- stop conditions the model owns ---
        calls = resp.tool_calls()
        if not calls:
            return Result("done", resp.text)     # no tool requested: model says it is finished
        if resp.stop_reason == "max_tokens":
            return Result("truncated", messages) # tool-call JSON may be cut off mid-object

        # --- act, then observe ---
        results = []
        for call in calls:                       # parallel if read-only, serial if side effects
            if not allowed(call):                # policy / approval gate BEFORE execution
                results.append(error_result(call.id, "denied by policy"))
                continue
            try:
                out = execute(call, idempotency_key=key(run_id, call.id))
                results.append(ok_result(call.id, truncate(out)))
            except ToolError as e:
                results.append(error_result(call.id, str(e)))   # model can read and adapt

        messages.append(user_message(results))   # exactly one tool_result per tool call
```

<figure class="diagram" data-diagram="agent-loop"></figure>

Read the loop as five cooperating mechanisms.

**1. Messages are the state.** The list `messages` is the entire memory of the run. Chat-completion style APIs are stateless: the client re-sends the full history every call. Some APIs can hold the history server-side (for example OpenAI's Responses API with a previous-response reference), but the model still receives the whole thing as input tokens; server-side storage changes who stores it, not what is prefilled or billed.

**2. One step, many possible tool calls.** A step is one model call. The model may request zero, one, or several tool calls in that step. Latency is paid per step, not per tool, so parallel tool calls collapse a fan-out into a single round.

**3. Stop conditions come from two owners.** The model signals done by returning a response without a tool call. OpenAI's agent guide lists common exit conditions as tool calls, a certain structured output, errors, or a maximum number of turns, and says its Agents SDK runner loops until a final-output tool is invoked or the model returns a response with no tool calls ([guide](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf), vendor claim). The harness enforces everything else: step cap, token cap, dollar cap, wall-clock deadline, cancellation, human rejection. A loop with only model-owned stop conditions is a loop that will eventually run forever or spend your budget.

**4. Budgets are non-negotiable.** Real failure patterns are loops (repeating the same action), early stopping, and runaway spend. In the ReAct paper's error analysis (50 sampled HotpotQA failures, PaLM-540B prompting), 47% fell in a "reasoning error" bucket that includes failing to recover from repetitive steps. The paper also caps ReAct at 7 steps on HotpotQA and 5 on FEVER because more steps did not help: of trajectories with correct answers, only 0.84% (HotpotQA) and 1.33% (FEVER) used that many steps (paper, [Yao et al.](https://arxiv.org/abs/2210.03629)). A hard step cap is cheap insurance. Cap steps, tokens, and dollars; log the termination reason.

**5. Errors are observations.** When a tool fails, the harness returns the error as a result the model can read, rather than crashing the run. Anthropic's `tool_result` block has an `is_error` flag; OpenAI's `function_call_output` carries an `output` string, so the error text goes there. Compact error messages that tell the model what to do next ("order not found; valid statuses are ...") recover far more runs than stack traces (my inference from practice). Compacting errors into the context window is also factor 9 of 12-factor agents (practitioner opinion).

Horthy's framework-free version of the same loop, useful because it shows the loop is a reducer over an event log:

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

If you treat the agent as `new_state = f(event_log, next_event)`, then pause, resume, replay, and testing become properties of the log rather than of a framework. This idea returns in [Chapter 7](#chapter-7).

#### Loop variants worth naming now

- **ReAct** interleaves a reasoning step with each action ([Chapter 2](#chapter-2)). On modern reasoning models the "thought" is native, hidden, and trained, so you no longer prompt for a literal `Thought:` line.
- **Plan-first loops** write the plan once and execute it (ReWOO, LLMCompiler, Plan-and-Execute), trading adaptivity for fewer calls and parallelism ([Chapter 2](#chapter-2)).
- **Code-as-action** lets the action be a program, so loops and conditionals happen inside one action instead of across model turns ([Chapter 2](#chapter-2), [Chapter 6](#chapter-6)).
- **Outer loops with critics** (Reflexion, evaluator-optimizer) wrap whole episodes ([Chapter 2](#chapter-2), [Chapter 3](#chapter-3)).

### 1.5 Function calling on the wire

Most agent-design arguments dissolve once you know exactly what travels over the network. The model does not "call" a function. It emits a structured request; your code runs it; you send back a result tied to the request by an ID.

#### Anthropic Messages API shape

The request declares tools with a name, a description, and a JSON Schema for the input:

```json
{
  "model": "...",
  "max_tokens": 1024,
  "tools": [{
    "name": "get_order",
    "description": "Look up an order by ID. Returns status and line items.",
    "input_schema": {
      "type": "object",
      "properties": {"order_id": {"type": "string"}},
      "required": ["order_id"]
    }
  }],
  "messages": [{"role": "user", "content": "Where is order 1042?"}]
}
```

The response is an assistant message whose content is a list of blocks. A block may be text, a tool request, or (with reasoning enabled) thinking. The stop reason tells you why generation stopped:

```json
{
  "role": "assistant",
  "stop_reason": "tool_use",
  "content": [
    {"type": "text", "text": "Let me look that up."},
    {"type": "tool_use", "id": "toolu_01A", "name": "get_order",
     "input": {"order_id": "1042"}}
  ]
}
```

The next request appends that assistant message verbatim, then a user message carrying the result:

```json
{"role": "user", "content": [
  {"type": "tool_result", "tool_use_id": "toolu_01A",
   "content": "{\"status\": \"shipped\", \"eta\": \"2026-12-02\"}"}
]}
```

#### OpenAI shapes

In the Responses API, tool requests are output items of type `function_call` with a `call_id`, a function `name`, and `arguments` as a JSON string. You answer with an input item of type `function_call_output` carrying the same `call_id` and an `output`. In the older Chat Completions API, the assistant message has a `tool_calls` list (each with an `id` and `function.name` and `function.arguments`), and you reply with messages of role `tool` and a `tool_call_id`. Different spelling, same protocol: request with an ID, result referencing that ID ([OpenAI function-calling guide](https://platform.openai.com/docs/guides/function-calling)).

Two practical points from the OpenAI shapes: the arguments arrive as a string you must parse, and a string is not guaranteed to be valid JSON or match your schema unless you use strict (constrained) decoding. Constrained decoding masks tokens so only schema-valid output is sampled. In OpenAI's own eval of complex JSON-schema following, `gpt-4o-2024-08-06` with Structured Outputs scored 100%, against under 40% for `gpt-4-0613` and 93% for the new model without constrained decoding (vendor claim, [OpenAI, August 2024](https://openai.com/index/introducing-structured-outputs-in-the-api/)). The same post notes that Structured Outputs was not compatible with parallel function calls at launch, so check current docs before combining them. Strict mode removes shape errors, not semantic ones: a valid JSON object can still carry the wrong order ID. Validate server-side regardless.

#### Rules that cause real bugs

These come from Anthropic's tool-use documentation ([docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use)) and match the general protocol elsewhere.

1. **Every tool request needs exactly one result.** Each `tool_use` block must be answered by a `tool_result` with the matching ID. A missing result is a request error, not a soft warning.
2. **All results for one assistant turn go back in one user message.** Not one message per result. And in Anthropic's format, `tool_result` blocks come before any text in that message.
3. **Skipped calls still get a result.** If you refuse or cannot run a call (an earlier call in the batch failed and the rest depend on it), return an error result such as "not executed." Silence is not allowed.
4. **Preserve the assistant turn verbatim.** Append exactly what the model returned, including any thinking blocks.
5. **Tool definitions are part of the prompt.** They are tokens, billed on every call (cached or not), and they sit at the front of the context. Changing them mid-run invalidates the prompt cache ([Chapter 5](#chapter-5)) and can leave earlier turns referring to tools that no longer exist.

#### Parallel calls

A model may emit several tool requests in one step. You choose how to execute them. The safe policy: independent read-only calls run concurrently; anything with side effects or ordering dependencies runs serially in the model's order, stopping at the first failure (with error results returned for the skipped ones). Parallel calls save wall-clock time and model rounds, not tokens. Their pitfalls are wrong dependency assumptions, partial failure semantics, shared-state write conflicts, and bursts that hit rate limits. Deterministic replay engines need a stable execution order, which concurrent completion can break (see [Chapter 7](#chapter-7)).

#### Reasoning and thinking blocks

Reasoning models produce hidden or summarized reasoning between tool calls (interleaved thinking). This turns the reasoning state into protocol state:

- Anthropic: thinking blocks must be passed back unmodified within a tool-use turn; altering them causes an API error. Thinking tokens are billed as output tokens even when the visible text is omitted or summarized, so "omitting reduces latency, not cost" ([thinking docs](https://platform.claude.com/docs/en/build-with-claude/thinking), docs).
- OpenAI: reasoning items from the previous response should be passed back with function-call outputs when a turn includes a tool call. OpenAI reports about a 3% SWE-bench improvement from passing reasoning items back, and cache utilization rising from 40% to 80% when moving from Chat Completions to the Responses API (vendor claim from an archived cookbook recipe, May 2025, [OpenAI cookbook](https://developers.openai.com/cookbook/examples/responses_api/reasoning_items)).
- Depth is now a knob (effort level or thinking budget) rather than the number of ReAct steps you allow. Hidden reasoning tokens occupy context and count as output, so effort multiplied by steps is where cost goes.

Treat the above as "check current docs for exact error behavior." The durable design rule is: the transcript you store must be the transcript the model produced, not a prettified copy of it.

> **Interview angle:** Be able to narrate one tool call end to end in 20 seconds. "The model returns a tool-use block with an ID and JSON arguments. My harness validates the arguments against the schema, checks policy, executes with an idempotency key derived from the run and call ID, truncates the output, and returns a result block with the same ID in the next message. The model never executes anything." Then name the three places it breaks: invalid arguments, valid but wrong arguments, and a side effect that landed before the result was recorded.

### 1.6 The agent as a distributed system

Once the loop talks to real systems, it stops being an LLM problem and becomes a distributed-systems problem with an unusually unreliable component in the middle. An agent is a long-running, stateful, non-deterministic, side-effecting, expensive loop. Take each adjective as a design constraint.

**State lives in several places, and they can disagree.** At minimum:

| State | Where it lives | Lifetime | Failure if it is lost or stale |
|---|---|---|---|
| Prompt and message history | The harness (and maybe the provider) | One run | Agent forgets what it did and repeats it |
| Tool-call ledger | Harness storage | One run | Replays re-execute side effects |
| Business state | The authoritative database | Permanent | The agent acts on a stale view of the world |
| Cache (provider KV prefix) | Provider | Minutes to hours | Not a correctness failure; a cost and latency spike |
| Long-term memory | Memory store | Cross-session | Wrong or poisoned facts persist |

12-factor agents factor 5 argues for unifying execution state and business state where you can, so there is one source of truth (practitioner opinion). Whatever you choose, be able to answer: if the process dies after step 17, what is the minimum state needed to resume? A reasonable answer is `{task id, plan or todo list, message-history reference, tool-call ledger with status and idempotency keys, budgets consumed, pending approvals, model and prompt versions}` (my inference).

**Side effects make retries dangerous.** Retrying a failed read is free. Retrying "charge the card" is not. A tool call can succeed on the remote system and the harness can crash before recording the result. On restart the run cannot know. This is the at-least-once problem. LangGraph states plainly that a retry re-runs the whole node, so its semantics are at-least-once, shows a payment example, and tells you to derive idempotency keys from durable state; a lost acknowledgement is "unknown," so query the provider rather than assuming failure ([LangGraph fault tolerance docs](https://docs.langchain.com/oss/python/langgraph/fault-tolerance.md), docs). The standard defense is a stable idempotency key per logical operation, for example `hash(run_id, step_index, tool_call_id)`, sent to the downstream API in the style of a payment API's idempotency header (my inference of general practice; the same-key-different-params-is-an-error semantics are from [Stripe's documentation](https://docs.stripe.com/api/idempotent_requests)). [Chapter 7](#chapter-7) classifies tools by retry safety: read-only, idempotent write, non-idempotent write, irreversible. [Chapter 6](#chapter-6) covers risk tiers.

**Non-determinism is a first-class property.** Two runs on the same input can diverge at step 2 and never meet again. Consequences:

- You cannot unit-test an agent run against a golden transcript. You evaluate outcomes over many trials ([Chapter 8](#chapter-8)).
- Replaying "the same run" after a crash must reuse the recorded model outputs and tool results, not call the model again. This is what durable execution engines do. LangGraph's own docs note that replay re-executes nodes after the checkpoint, including LLM calls and API requests, so results may differ; replay is not a cache read ([LangGraph time travel docs](https://docs.langchain.com/oss/python/langgraph/use-time-travel.md)). Reuse of recorded results is a feature you must configure, not a default assumption.
- A node that restarts from its beginning on resume will re-run any side effects placed before an interrupt ([LangGraph interrupts docs](https://docs.langchain.com/oss/python/langgraph/interrupts.md)). Put side effects after the pause or make them idempotent.

**Partial failure is normal.** A batch of four parallel tool calls can return two successes, one timeout, and one error. A subagent can die while its siblings finish. The model provider can return 429 or 529 halfway through a 30-step run. Design for it: per-step recorded results, retries with jitter, per-tool timeouts, circuit breakers, fallback to a tested equivalent model, and an explicit decision about whether to cancel siblings or return partial results.

**Cost and time are part of the state.** A loop that is correct but unbounded is a production incident. Budgets (steps, tokens, dollars, wall-clock) belong in the state you persist and enforce, not in the prompt.

**Humans are asynchronous dependencies.** Waiting for approval can take hours. Holding a process open for that wait loses it on restart, and the provider's cache TTL (five minutes by default on Anthropic's API) will have expired when you resume, so expect a cold-cache cost on return. Approval belongs between tool selection and tool invocation, which Horthy points out many frameworks cannot interrupt (factor 8, practitioner opinion).

> **Interview angle:** When a design has any write tool, volunteer the failure story before being asked. "The tool call can land and the worker can die before I record the result. So each call carries an idempotency key derived from run ID and tool-call ID, the ledger records intent before execution and result after, and on resume I reconcile unknown calls by querying the downstream system." That paragraph separates senior from staff answers.

### 1.7 Vocabulary used in this book

Words in this field are used loosely, and interviewers notice. These are the definitions this book holds fixed. Where vendors use a term differently, the table says so.

| Term | Definition in this book | Notes |
|---|---|---|
| Policy | The mapping from context to next action: the model plus its prompt | From RL; often a frozen model |
| Context window | The tokens the model conditions on for one call | The only working memory |
| Action | One output of the policy that the harness interprets: a tool call, a final answer, or an escalation | Reasoning tokens are generated but are not actions |
| Observation | What comes back after an action: tool result, error, user reply | Appended to the context |
| Step | One model call and the execution of the tool calls it requested | Latency and cost accrue per step |
| Turn | One user-initiated exchange, which may contain many steps | Vendor SDKs often say "turn" for what this book calls a step; check which is meant |
| Trajectory | The full ordered record of a run: messages, actions, observations, usage | Also called trace or transcript; the unit of debugging and grading |
| Run | One execution of the agent on one task, start to termination | Has a termination reason |
| Session | A series of runs sharing conversation or state | |
| Harness | The code around the model that runs the loop: prompt assembly, tool execution, context management, budgets, permissions, logging | Many sources use harness and scaffold interchangeably |
| Scaffold | Often a synonym for harness; this book uses it for the prompt-and-tool structure the harness assembles | Do not fight about it in an interview; state your definition |
| Environment | Everything the agent acts on: sandbox, repo, database, web, users | Where side effects happen |
| Task | A single test case with defined inputs and success criteria | Eval vocabulary |
| Trial | One attempt at a task | Run each task several times, since runs are non-deterministic |
| Grader | Logic that scores a trial: code check, state diff, rubric, model judge, human | [Chapter 8](#chapter-8) |
| Outcome versus trajectory grading | Outcome checks the final state of the world; trajectory checks how the agent got there | Prefer outcome as the primary signal |
| Workflow | Code-owned control flow with LLM calls as steps | Anthropic's definition |
| Agent | Model-owned control flow: the model chooses actions in a loop | Anthropic's definition |

The task, trial, and grader terms follow Anthropic's agent-eval write-up ([Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), vendor docs).

### 1.8 The six design axes used throughout

Rather than memorize twenty named architectures, this book scores every design on six axes. When you meet an unfamiliar system in an interview, run it through the same six questions and you will have something coherent to say within a minute.

| Axis | Question | Typical options | Main chapters |
|---|---|---|---|
| Control flow | Who picks the next step, code or model? Fixed path, plan, graph, or free loop? | Chain, router, DAG, state machine, ReAct loop, plan-first, search | [2](#chapter-2), [3](#chapter-3) |
| State and memory | What must survive a call, a window, a crash, a session? | Message log, scratchpad files, summaries, vector or graph stores, checkpoints | [5](#chapter-5), [7](#chapter-7) |
| Tool surface | What can the agent do and how is that described to it? | Few atomic tools, many tools with search, code execution, MCP servers, computer use | [6](#chapter-6) |
| Topology | How many model-driven loops, and how do they communicate? | Single agent, manager with subagents, handoffs, blackboard, swarm | [4](#chapter-4) |
| Runtime and durability | What survives failure, and what bounds cost and time? | In-process loop, durable workflow engine, queue plus workers, background agents | [7](#chapter-7) |
| Verification and safety | How do we know a step or the result is right and permitted? | Tests, schemas, judges, approvals, sandboxes, policy engines, evals | [8](#chapter-8), [9](#chapter-9) |

Two usage tips.

**Every axis has a cheap default and an expensive upgrade.** The cheap default for control flow is a workflow with one agentic cell. For state it is an append-only message log plus files. For tools it is a handful of well-described tools. For topology it is a single agent. For runtime it is a retry wrapper with budgets. For verification it is a programmatic check plus a human gate on irreversible actions. Staff-level answers name the default, say what evidence would justify upgrading each axis, and refuse to upgrade five axes at once.

**The axes interact.** Adding tools (tool surface) grows the prefix (cost, state) and degrades selection accuracy. Adding agents (topology) multiplies tokens and moves failure to the handoffs (verification). Adding durability (runtime) forces determinism and idempotency discipline on control flow. When you change one axis, say out loud which others move.

### 1.9 First-principles cost and latency

You can estimate most of what matters about an agent loop from five facts.

#### Fact 1: prefill and decode are different workloads

Each model call has two phases. In prefill, the provider processes all input tokens, which can be done largely in parallel, to build the key-value (KV) cache for the prompt. In decode, the model generates output tokens one at a time, each depending on the previous (standard description of transformer inference; not specific to one vendor). Practical consequences:

- Time to first token (TTFT) is dominated by prefill, so long prompts mean slow starts and cache hits mean fast ones.
- Generation time is roughly output tokens divided by decode speed. Output tokens are the slowest tokens you will ever buy.
- Providers typically price output tokens several times higher than input. Every worked example in this chapter uses one teaching price row: $3 per million input tokens, $15 per million output tokens, cache write 1.25x ($3.75 per million), cache read 0.1x ($0.30 per million), 5-minute cache. It matches the Sonnet 4.5 and 4.6 rows of Anthropic's [pricing table](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) (docs). The Sonnet 5 and 5.5 rows list $2 and $10 (docs, as of the source date); output is 5 times input in both pairs, so ratios carry over and dollar figures scale by 2/3. Quote ratios in an interview and check current price lists; these numbers date quickly.

#### Fact 2: an agent loop is input-heavy

The loop re-sends its whole context at every step. Manus reports an average input-to-output ratio of about 100 to 1 in its agent loops (practitioner report, [Manus, July 2025](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)). Work out what that ratio does to the bill (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x, so output weighs 5 times input; arithmetic is mine):

- Uncached: 100 input tokens at weight 1 versus 1 output token at weight 5 means input is about 20 times the output cost.
- With cached reads at 0.1 times the input price: input costs 10 units against 5 for output, so about 2 to 1. Input is still the larger part, and it is the part you can optimize.

This is why Manus calls KV-cache hit rate "the single most important metric for a production-stage AI agent," and why prompt caching is the first optimization to reach for (practitioner opinion; [Chapter 5](#chapter-5) has the rules).

#### Fact 3: context grows linearly per step, so cumulative input grows quadratically

With a fixed prefix of `S0` tokens and `d` tokens appended per step, step `i` (i = 1..N) sends `S0 + d*(i-1)` input tokens. Summing over `N` steps gives

```
total input tokens = N*S0 + d * N*(N-1)/2
```

Worked example (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x; arithmetic mine): S0 = 10k, d = 2k, N = 50. Then N(N-1)/2 = 50 times 49 divided by 2 = 1,225, so total input is 50 times 10k plus 2k times 1,225, which is 500k + 2,450k = 2,950k, about 2.95M tokens. Uncached, that is 2.95 times $3 = $8.85.

With caching, assume every step reads the whole earlier context from cache and writes only the newly appended tokens, and steps arrive within the 5-minute TTL. Written tokens are S0 + d*(N-1) = 10k + 2k times 49 = 108k. Read tokens are 2,950k minus 108k = 2,842k. Cost is 2.842 times $0.30 = $0.85 for reads plus 0.108 times $3.75 = $0.41 for writes, about $1.26 for input. That is $8.85 / $1.26, about 7 times cheaper. Output tokens are extra in both cases. The last request carries about 108k tokens, deep enough that quality may have degraded ([Chapter 5](#chapter-5) on context rot). Caching fixes cost. It does not fix quality.

Anthropic's cache pricing multipliers (5-minute write 1.25 times, read 0.1 times base input) are from its [prompt caching docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) (docs). Newer Anthropic models list lower read multipliers (0.05 times on Sonnet 5.5 and Opus 5.5 per those docs, read 2026-11-29), which makes caching savings larger. With reads at 0.05 times ($0.15 per M) and the write price unchanged (my assumption), the same run costs 2.842 times $0.15 = $0.43 plus $0.41 = $0.83, about 10.7 times cheaper than uncached. Quote ratios rather than dollars, and say "as of the source date". OpenAI has an analogous automatic mechanism with its own multipliers.

#### Fact 4: latency is a serial sum

For a serial chain, `T_run = sum over steps of (queue + network + TTFT + output_tokens / decode_speed + tool_time)`. Illustrative numbers, to be replaced with your own measurements: 30 steps, each with 0.8 s TTFT, 300 output tokens at 70 tokens per second (about 4.3 s), and 1 s of tool time, is about 6.1 s per step and about 3 minutes end to end (arithmetic mine, illustrative). Output generation is about 70% of each step, which tells you where to cut: shorter outputs, smaller models for mechanical steps, parallel tool calls, streaming progress, and fewer steps. At the tail, a 30-step chain's p95 is dominated by whichever step has a bad day, so set timeouts and hedge at a few times p50.

Anthropic reports that agents typically use about 4 times the tokens of chat, and multi-agent systems about 15 times (vendor claim, [multi-agent research system, June 2025](https://www.anthropic.com/engineering/multi-agent-research-system)). The same post found token usage alone explained 80% of the variance in BrowseComp performance. Quality is partly bought with tokens, which is why the right comparison is always value per task against cost per successful task.

#### Fact 5: reliability compounds

If each step succeeds independently with probability `p`, a run of `n` steps succeeds with probability `p^n`. This is arithmetic, not a measurement of real agents, but it is the right first-order warning.

| Per-step success p | n = 10 | n = 20 | n = 30 | n = 50 |
|---|---|---|---|---|
| 0.999 | 0.990 | 0.980 | 0.970 | 0.951 |
| 0.99 | 0.904 | 0.818 | 0.740 | 0.605 |
| 0.95 | 0.599 | 0.358 | 0.215 | 0.077 |
| 0.90 | 0.349 | 0.122 | 0.042 | 0.005 |

Real systems differ from the independent model in both directions. Errors are correlated (one bad assumption poisons later steps), which is worse than independence on a bad run. Agents also recover (a failed test prompts a fix), which is better. So use the table to see the shape of the problem, and then reduce it with these levers:

- Fewer steps: better tools, macro-actions, code-as-action, plan caching.
- A verifier after risky steps, so errors are caught at distance one rather than distance twenty. Use executable checks over model judgment where possible.
- Idempotent retries, checkpointing and rollback, so a failed step does not require a restart from scratch.
- Human gates on irreversible actions.
- Measuring consistency, not just best-case success. The tau-bench paper defines pass^k, the probability that all k trials of a task succeed, and reports that GPT-4o function-calling agents succeeded on under 50% of tasks with pass^8 under 25% in retail (paper, [Yao et al., 2024](https://arxiv.org/abs/2406.12045)). Note that pass^8 is far above 0.61 to the eighth power, about 2%, because tasks differ in difficulty; pass^k measures a distribution across tasks, not one probability. [Chapter 8](#chapter-8) covers this in depth.

Play with the numbers yourself in the lab below. It models independent steps with a fixed token count per step, so it does not show the context growth from Fact 3. Set per-step success, steps, retries, verifier catch rate, trials k, parallel subagents, token counts, prices, and cache hit rate, and read end-to-end success, silent versus loud failures, pass@k versus pass^k, cost per task and per success, sequential versus parallel latency, and a single-agent versus orchestrator comparison.

<div class="lab" data-lab="reliability-cost"></div>

> **Interview angle:** Interviewers love the back-of-envelope. Have this ready: "Assume 30 steps, 20k-token prefix, 2k tokens added per step. Input is N*S0 + d*N(N-1)/2 = 600k + 2k times 435 = 1.47M tokens, so roughly $4.41 at $3 per million uncached. With prompt caching and an append-only context I write 20k + 2k times 29 = 78k tokens and read about 1.39M, which is $0.29 + $0.42, about $0.71, so around 6x cheaper. At 95% per-step reliability a 30-step run only completes about 21% of the time, so I would shorten the chain, add a verifier after the risky steps, and measure pass^k on a fixed task set rather than eyeballing demos." Then state which numbers you would measure first: cache hit rate, steps per task, cost per successful task, and termination reasons.

### 1.10 Sampling, determinism and model versions

A model call returns a probability distribution over the next token, and the sampler turns it into a token. Temperature rescales the logits before the softmax: values near 0 approach greedy argmax, higher values flatten the distribution. Top-p (nucleus sampling, [Holtzman et al., 2019](https://arxiv.org/abs/1904.09751), paper) keeps the smallest set of tokens whose cumulative probability reaches p, and top-k keeps the k most likely. For agents the useful rule is: low randomness for tool arguments and code, some randomness only where you want diversity (brainstorming, parallel attempts). Do not build your design on these knobs. Anthropic's API version `2026-10-21` returns a 400 error if a request sends `temperature`, `top_p` or `top_k`, and Claude 4.7 and later models accept only the defaults, so on those models you cannot lower temperature at all ([migration guide](https://platform.claude.com/docs/en/api/migration-2026-10-21), docs).

#### Why temperature 0 is still not deterministic

Greedy sampling is deterministic given identical logits. The logits are what vary.

- Floating point is not associative: summing the same numbers in a different order can give a different result. That is the root of the numerical differences, but the popular explanation (concurrent GPU threads racing, atomic adds) is mostly wrong for LLM inference. The Thinking Machines write-up argues that a transformer forward pass uses essentially no atomic adds and is run-to-run deterministic for a fixed batch ([Defeating Nondeterminism in LLM Inference](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/), Sep 2025, practitioner research with code).
- The real culprit they identify is missing batch invariance. Kernels for RMSNorm, matrix multiplication and attention pick a different reduction strategy when the batch size changes, and the batch size depends on how many other requests the server happens to be handling. From your side, other users' load is a hidden input. This applies to CPUs and TPUs too.
- Evidence from that post: 1,000 completions of one prompt at temperature 0 on Qwen3-235B-A22B-Instruct produced 80 unique completions, identical for the first 102 tokens and diverging at token 103 (992 said "Queens, New York", 8 said "New York City"). With batch-invariant kernels all 1,000 were identical, at a cost: in their vLLM test of 1,000 sequences, 26 s for default versus 42 s with their improved deterministic mode, about 1.6 times slower (my arithmetic; they say the kernels are unoptimized).
- Sparse mixture-of-experts (MoE) models add another source. The Soft MoE paper ([Puigcerver et al.](https://arxiv.org/abs/2308.00951), paper, as quoted by the blog below) says that under capacity constraints tokens from different sequences compete for expert buffer spots, so the model "is no longer deterministic at the sequence-level, but only at the batch-level". A [practitioner blog](https://152334h.github.io/blog/non-determinism-in-gpt-4/) used this to explain GPT-4 API variance, but that is a hypothesis, not a vendor-confirmed cause (practitioner).
- It shows up in measured quality. Atil et al. ran five LLMs on eight tasks over 10 runs at "deterministic" settings and saw accuracy vary by up to 15% across runs, with a best-to-worst gap up to 70%; none of the models was repeatable on every task ([paper](https://arxiv.org/abs/2408.04667)).

Why this hurts agents more than chat: the output is fed back as input. One flipped token changes every later context, so two runs can take different tool paths after step 2 and never reconverge (my inference, consistent with the divergence at token 103 above).

#### Seeds and fingerprints

Some providers offer a `seed`. OpenAI's (archived, 2023 beta) cookbook describes it as best effort: same seed, same parameters and same `system_fingerprint` give mostly identical output, and the fingerprint changes when OpenAI alters the serving stack, which it says can happen a few times a year ([cookbook](https://developers.openai.com/cookbook/examples/reproducible_outputs_with_the_seed_parameter), vendor claim). Treat a seed as a way to reduce variance, never as a guarantee, and check each provider's API reference before assuming one exists.

#### Pinning snapshots and deprecation

Pin the exact model ID your evals passed on, preferably a dated snapshot rather than a moving alias, and record it with every trace. Pinning buys time, not permanence. Anthropic promises at least 60 days' notice before retiring a publicly released model; for example `claude-sonnet-4-5-20250929` was deprecated September 30, 2026 with retirement November 30, 2026 (61 days), and a retired ID returns a 404 `not_found_error`. Undated IDs carry tentative retirement dates too, and Bedrock and Google-managed deployments set their own schedules ([Anthropic deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations), docs). OpenAI states at least 6 months for generally available models and as little as 2 weeks for previews, and exposes `shutdown_date` on `GET /v1/models` so you can monitor it in code ([OpenAI deprecations](https://developers.openai.com/api/docs/deprecations), docs). Treat a model change as a deployment: run the eval suite on the replacement, canary it, and keep the old ID as a rollback until the shutdown date.

#### What it means for evals and replay

| Need | Do this | Residual risk |
|---|---|---|
| Compare two prompts or models | Same task set, k trials each, report pass rate with spread, not one run | Provider-side drift between runs |
| Regression gate | Measure noise first: run the unchanged baseline twice (A/A) and set the gate above that noise | Gate too loose for small regressions |
| Reproduce a production failure | Replay the recorded trajectory, reusing stored model outputs and tool results | A fresh model call may not reproduce it |
| Exact reproducibility | Self-host with batch-invariant kernels, pinned weights and fixed serving config | About 1.6 times slower in the test above; you own the infrastructure |

Log per call: model ID, sampling parameters, any fingerprint the provider returns, request and response bodies (or hashes plus blob references), and timestamp. The recorded response is the reproducible artifact, not the model ([Chapter 7](#chapter-7) on durable replay, [Chapter 8](#chapter-8) on trials and pass^k).

> **Interview angle:** "Is your agent deterministic?" Strong answer: "No, and temperature 0 does not make it so. Hosted inference varies with server batching, and on Anthropic's newest models you cannot even lower the temperature. So I make the harness deterministic where I can, with recorded model outputs for replay, pinned dated model IDs, and idempotent tools, and I treat the model as a noisy component: k trials per task, an A/A run to measure noise before setting a regression gate, and model upgrades shipped like deploys."

### 1.11 Numbers to remember

| Number | What it is | Source | Label |
|---|---|---|---|
| 4x | Agent token use versus chat | [Anthropic multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system), June 2025 | Vendor claim |
| 15x | Multi-agent system token use versus chat | Same | Vendor claim |
| about 100:1 | Input to output tokens in agent loops | [Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus), July 2025 | Practitioner report |
| 1.25x / 0.1x | Anthropic cache write (5 min) and read multipliers on base input price (0.05x read on Sonnet 5.5 / Opus 5.5, as of 2026-11-29) | [Prompt caching docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) | Docs |
| 0.99^30 = 0.74; 0.95^30 = 0.21 | End-to-end success of a 30-step chain at per-step 99% and 95% | Arithmetic | My inference |
| 80 unique of 1,000 | Completions of one prompt at temperature 0 on Qwen3-235B (identical for 102 tokens) | [Thinking Machines](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/) | Practitioner research |
| under 50%; pass^8 under 25% | GPT-4o function-calling agent success on tau-bench retail | [tau-bench](https://arxiv.org/abs/2406.12045) | Paper |
| 0.84% / 1.33% | Share of correct-answer ReAct trajectories that used the full step cap (HotpotQA at 7 steps / FEVER at 5 steps) | [ReAct paper](https://arxiv.org/abs/2210.03629) | Paper |
| 47% | ReAct failures on HotpotQA (50 sampled) labeled reasoning error, including failing to recover from repetitive steps | Same | Paper |
| about 70-80% | Quality bar where framework-built agents reportedly stall, from the author's conversations with at least 100 SaaS builders | [12-factor agents](https://github.com/humanlayer/12-factor-agents) | Practitioner anecdote |
| 3-10x | Multi-agent versus single-agent token use for equivalent tasks | [Anthropic, January 2026](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them) | Vendor claim |

Do not merge the 4x, 15x, and 3-10x figures. They come from different posts, different baselines (chat versus single-agent), and different dates.

### 1.12 Common mistakes

- Defining an agent as "an LLM with tools" and stopping there. That also describes a single function-calling request. The defining feature is the loop in which the model chooses the next action based on observations.
- Treating the autonomy dial as a goal. More autonomy is a cost to justify, not a feature to maximize. Start from a workflow and add a loop only where the path cannot be predicted.
- Letting only the model decide when to stop. Always enforce step, token, dollar, and wall-clock limits in the harness and log the termination reason.
- Re-sending a rewritten history. Editing earlier turns (timestamps, reformatted JSON, "cleaned" tool output) breaks the cache prefix and can break reasoning continuity. Append, do not rewrite, and compact only at deliberate points.
- Returning results for some tool calls but not others, or one message per result. Both break the protocol on several APIs.
- Dropping thinking blocks or reasoning items between tool calls to save tokens.
- Retrying a failed write without an idempotency key.
- Assuming a replay is a cache read. Replaying a model call may produce a different answer unless the recorded result is reused.
- Putting side effects before an interrupt in a resumable node.
- Judging an agent by one successful demo. Non-determinism means you need many trials per task and an end-state check.
- Believing `temperature=0` makes a run reproducible, or pinning nothing. Record the model ID and responses, and expect retirement dates.
- Quoting framework API names as if they were concepts. APIs churn (AutoGen is archived; Google's ADK deprecated its Sequential, Parallel, and Loop agents in favor of graph and dynamic workflows, per the vendors' own docs). Quote the mechanism and the trade-off.

### 1.13 Self-checks

<details>
<summary>1. In one sentence each, define workflow and agent, then give a task where each is the right choice.</summary>

A workflow is a system where LLMs and tools are orchestrated through predefined code paths; an agent is a system where the LLM dynamically directs its own process and tool use (Anthropic's definitions). Workflow fits a task that decomposes cleanly into fixed steps, for example generate marketing copy, then validate, then translate. An agent fits an open-ended task whose step count cannot be predicted and where the environment gives reliable feedback each step, for example fixing a failing test suite in a sandboxed repo.
</details>

<details>
<summary>2. Your agent made four parallel tool calls; the second one failed. What must the next request contain?</summary>

An assistant turn is preserved verbatim, followed by one user message containing exactly four tool results, one per tool-call ID, with result blocks before any text on Anthropic's API. The second is an error result. If a later call depended on the second and was not run, still return an error result saying it was not executed. Whether to execute the remaining calls at all depends on side effects: read-only calls can run concurrently, but writes should run serially and stop at first failure.
</details>

<details>
<summary>3. A teammate removes the thinking blocks from stored history "to save tokens" in a reasoning-model agent. What can go wrong?</summary>

On Anthropic's API, modifying or omitting thinking blocks during a tool-use turn can produce an error, and in general reasoning continuity breaks. OpenAI reports about a 3% SWE-bench gain from passing reasoning items back and better cache utilization with the Responses API (vendor claim). Also, rewriting history changes the prefix and invalidates the prompt cache. Savings are small compared with the failure and cost risks; compact at deliberate points with a defined policy instead.
</details>

<details>
<summary>4. An agent loop averages 50 steps per task with a 10k-token prefix and 2k tokens appended per step. Roughly how many input tokens does one task consume uncached, and what is the single biggest lever?</summary>

About 2.95 million input tokens (N*S0 + d*N(N-1)/2 = 500k + 2k times 1,225 with S0 = 10k, d = 2k, N = 50), roughly $8.85 at $3 per million (teaching price row). The biggest lever is prompt caching with an append-only context, which cut input cost about 7 times in the worked example ($1.26 versus $8.85). Next levers are fewer steps, smaller models for mechanical steps, and clearing stale tool output at deliberate points. Caching reduces cost and latency but not context-rot quality problems at 100k+ tokens.
</details>

<details>
<summary>5. Per-step success is 98% and the task needs 25 steps. Estimate end-to-end success, name two reasons the estimate is wrong, and name three mitigations.</summary>

0.98 to the 25th is about 0.60. It is wrong because errors are correlated (a wrong assumption at step 3 poisons later steps, making bad runs worse than independence suggests) and because agents can recover (a failing test prompts a fix, making good runs better). Mitigations: fewer steps through better tools or code-as-action, a verifier after risky steps, idempotent retries with checkpoints, human approval on irreversible actions, and measuring pass^k on a fixed task set.
</details>

<details>
<summary>6. After a worker crash mid-run, your harness replays the run from the log. Why can this double-charge a customer, and how do you prevent it?</summary>

The charge tool may have succeeded remotely before the crash, and the result was never recorded; on replay the harness calls it again. At-least-once execution plus a non-idempotent write equals duplicates. Prevent it with an idempotency key derived from stable identifiers (run ID and tool-call ID) sent to the payment API, a ledger that records intent before execution and result after, reconciliation of unknown calls by querying the downstream system, and approval gates plus compensating actions for irreversible steps. Also reuse recorded model outputs on replay rather than calling the model again, since a fresh call may choose differently.
</details>

<details>
<summary>7. Why is an agent loop input-dominated, and why does that make "KV-cache hit rate" the first metric to watch?</summary>

Each step re-sends the whole context while generating only a short output, so input tokens outnumber output tokens by roughly 100 to 1 in Manus's reported loops. Even with output priced about 5 times higher per token than input, uncached input dominates the bill, and prefill also dominates time to first token. Cached reads cost a fraction of base input (0.1 times on Anthropic's standard tiers) and skip prefill compute, so hit rate drives both cost and latency. Anything that edits the prefix (timestamps, changing tool lists, rewriting history) lowers it.
</details>

<details>
<summary>8. Place these on the control spectrum from code-owned to model-owned: router, single-agent tool loop, prompt chain, orchestrator-workers, evaluator-optimizer. What question determines the placement?</summary>

Prompt chain, router, orchestrator-workers (the model plans, code runs workers), evaluator-optimizer (code loop, model critic, bounded iterations), single-agent tool loop. The determining question is who picks the next step at each node, code or model, and what is given up (predictability, cost bound, testability) when the model owns it. Orchestrator-workers can be a workflow or an agent depending on who writes and enforces the plan; say so.
</details>

<details>
<summary>9. You set temperature to 0 and fixed the seed, yet two runs of the same eval task took different tool paths. Give three causes, and say what you change in the eval design.</summary>

Hosted inference is not batch invariant: kernels choose different reduction orders as the server's batch size changes with other users' load, so logits differ in the last digits and a near-tie token flips (Thinking Machines saw 80 unique completions in 1,000 runs at temperature 0). Sparse MoE routing can couple a request to others in its batch. The provider may also have changed the serving stack (the fingerprint changes) or silently moved an alias to a new snapshot; a seed is best effort. The flipped token then compounds because the output re-enters the context. In the eval design: run k trials per task and report spread, pin a dated model ID, log the model ID and any fingerprint per call, grade on end state rather than exact strings, and measure run-to-run noise with an A/A baseline before trusting a delta.
</details>

<details>
<summary>10. Your provider announces the retirement of the model ID you pinned in 60 days. What is the plan?</summary>

Treat it as a deployment. Run the full eval suite (k trials per task) and cost and latency comparisons on the replacement and one alternative, review traces for behavior changes such as tool-call format, verbosity and refusal rates, and re-tune prompts if needed. Canary a small traffic share with rollback to the old ID while it still works, watch cost per successful task and termination reasons, then flip and delete the old ID from config. Also check that cached prefixes will be cold after the switch and that parameters such as temperature are still accepted by the new model. Set an alert on the provider's shutdown date so the next retirement is not a surprise.
</details>
