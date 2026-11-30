# Part II — Architectures

## 2. Single-agent architectures: ReAct and its alternatives

This is the chapter an interviewer is really probing when they say "design an agent." Every pattern below answers the same two questions, and if you can answer them for each pattern you can derive the rest of the chapter under pressure:

1. **Where does the control flow live?** In the model's text, in a plan written once, in an outer retry loop, in a search procedure, or in a program the model writes.
2. **Where does feedback come from?** The model's own opinion, a tool observation, a test, a simulator, or nothing.

| Control flow lives in | Patterns | What you buy | What you pay |
|---|---|---|---|
| The model's text, step by step | CoT, ReAct, Self-Ask | Adaptivity: the next step can depend on the last observation | One sequential LLM call per step; errors compound; context grows every step |
| A plan written once | Plan-and-Solve, Plan-and-Execute, ReWOO, LLMCompiler | Fewer and cheaper calls, parallelism, an auditable plan | The plan is written before any observation, so it can go stale |
| An outer loop with a critic | Reflexion, Self-Refine, CRITIC | Accuracy from retries | Multiplied calls; only works if the critic is grounded |
| A search procedure | Tree of Thoughts, Graph of Thoughts, LATS | Accuracy from exploring alternatives | 10 to 100 times the compute; needs a scorer and resettable state |
| A program | CodeAct, Voyager | Loops, branches and data flow inside one action | Needs a sandbox; harder to audit |
| The model's hidden reasoning | Reasoning models with tools | Thought is trained, not prompted, and can sit between tool calls | You now carry thinking blocks as state and pay for tokens you cannot see |

Keep that table in your head. The rest of the chapter fills it in with mechanisms, numbers and failure modes. Evidence labels used throughout: "paper" means I read the primary paper; "docs" means official API documentation; "vendor claim" means a company reports it about its own system; "third-party" means an outside red-team or practitioner write-up; "inference" means reasoning that is not sourced. Chapters [3](#chapter-3) (workflows), [4](#chapter-4) (multi-agent), [6](#chapter-6) (tools) and [7](#chapter-7) (runtime) cover the neighbors of this chapter.

### 2.1 Vocabulary and a cost model you can do on a whiteboard

An agent loop is: call the model with the conversation so far, parse what it wants to do, run it, append the result, repeat until it says it is done or a budget stops it. Everything in this chapter is a variation on what the model sees, who decides the next step, and how many times the model is called.

Notation used below:

- `N` = number of model calls (steps) in a run.
- `S0` = the starting prefix: system prompt, tool definitions, exemplars, and the user task.
- `d` = average tokens added per step (thought + action + observation).

Because model APIs are stateless, every step re-sends the whole history. Step i (i = 1..N) sends S0 + d·(i-1) input tokens, so total input tokens for a ReAct-style run with no caching are:

```
input_tokens  =  N·S0  +  d·N(N-1)/2        # quadratic in N
```

This comes from the ReWOO paper's token analysis ([Xu et al., 2023](https://arxiv.org/abs/2305.18323)). Worked example: N = 6, S0 = 2,000, d = 500 gives N(N-1)/2 = 15, so 6·2,000 + 500·15 = 12,000 + 7,500 = 19,500 input tokens, versus 2,000 + 500·5 = 4,500 if you only paid for new content. Cost (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): uncached input is 19,500 × $3 / 1M = $0.0585. With an ideal append-only cache, each token is written once (4,500 × $3.75 / 1M = $0.0169) and the other 15,000 are read (15,000 × $0.30 / 1M = $0.0045), total about $0.0214, roughly 2.7x cheaper. Cache reads are 0.1 times base input price for most models in [Anthropic's docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) (docs); newer Anthropic models list lower read multipliers (0.05x on Sonnet 5.5 and Opus 5.5 per the docs read 2026-11-29), which makes caching savings larger, so quote ratios and check the current table as of the source date. That is why "stable prefix first, append-only history" is a hard rule in production ([Chapter 7](#chapter-7)). Note it still grows quadratically in tokens read; it just becomes cheap per token.

Latency has the same shape. A sequential loop costs the sum over steps of (model time + tool time). A plan-first design with parallel tools costs roughly the critical path of the dependency graph. Keep these two formulas ready; most "which architecture" questions reduce to them.

### 2.2 Chain-of-Thought: the baseline with no world

Chain-of-Thought prompting ([Wei et al., 2022](https://arxiv.org/abs/2201.11903)) shows the model a few exemplars where reasoning is written out before the answer, or just adds "think step by step". The paper reports that PaLM-540B with 8 CoT exemplars set a new state of the art on GSM8K at the time. No tools, one call:

```python
answer = llm(P + question + "Let's think step by step")   # 1 call
```

Self-consistency (CoT-SC) samples N chains and takes a majority vote. It is N parallel calls, not N sequential ones, so it costs tokens but little latency.

CoT's weakness is that reasoning is ungrounded. In the ReAct paper's human study of 200 trajectories, hallucination accounted for 56% of CoT failures, and 14% of CoT "successes" were false positives (right answer, invented reasoning) versus 6% for ReAct ([Yao et al., 2022](https://arxiv.org/abs/2210.03629), Table 2). The model cannot check a fact; it can only continue plausible text.

Use CoT when the answer is derivable from what the model already knows plus reasoning. Do not use it when you need fresh or private facts, or any side effect.

### 2.3 ReAct: reasoning and acting in one stream

#### Mechanism

ReAct (Yao et al., [arXiv 2210.03629](https://arxiv.org/abs/2210.03629), ICLR 2023) augments the action space with free-form "thought" actions that do not touch the environment. The model produces a trajectory of `Thought, Action, Observation` triples until it emits a finish action. Thoughts decompose the goal, extract facts from the last observation, track progress, handle exceptions, and inject commonsense. The original work used a frozen PaLM-540B with one to six hand-written exemplars. For HotpotQA the action space was three Wikipedia operations: `search[entity]`, `lookup[string]`, `finish[answer]`.

<figure class="diagram" data-diagram="react"></figure>

The prompt format is the part people forget, so learn it:

```
Question: Which magazine was started first, Arthur's Magazine or First for Women?
Thought 1: I need to search both magazines and compare their start dates.
Action 1: search[Arthur's Magazine]
Observation 1: Arthur's Magazine (1844-1846) was an American literary periodical...
Thought 2: Arthur's Magazine started in 1844. Now I need First for Women.
Action 2: search[First for Women]
Observation 2: First for Women is a woman's magazine published by Bauer Media Group... started in 1989.
Thought 3: 1844 is earlier than 1989, so Arthur's Magazine was first.
Action 3: finish[Arthur's Magazine]
```

The harness stops generation at the string `Observation N:`, runs the real tool, and injects the real output. The model never writes observations; if it did, it would be hallucinating the world. (The example above follows the paper's format; the content is illustrative.)

```python
ctx = [P, task]
for step in range(MAX_STEPS):
    out = llm(ctx, stop=["Observation"])      # Thought + Action
    if out.action.name == "finish":
        return out.action.arg
    obs = tools[out.action.name](out.action.arg)   # real observation
    ctx += [out.text, f"Observation {step+1}: {obs}"]
return fallback(ctx)                                 # budget hit
```

Modern native function calling is the same loop with structured tool-call blocks instead of regex-parsed `Action:` lines ([Chapter 6](#chapter-6)). The pattern did not go away; the syntax did.

#### What the paper shows

All numbers below are from the ReAct paper, using PaLM-540B with prompting.

| HotpotQA (exact match) | EM |
|---|---|
| Standard prompting | 28.7 |
| CoT | 29.4 |
| CoT-SC | 33.4 |
| Act-only (no thoughts) | 25.7 |
| ReAct | 27.4 |
| CoT-SC then ReAct | 34.2 |
| ReAct then CoT-SC | 35.1 |

Read that table carefully, because it is the most commonly misquoted result in the field. On HotpotQA, ReAct alone is slightly worse than CoT (27.4 vs 29.4). Interleaving with tools buys groundedness (0% hallucination in ReAct failures, versus 56% for CoT) but costs reasoning flexibility, and a bad search result can derail the chain. The best results came from hybrids: fall back from one method to the other. On FEVER, ReAct beat CoT outright (60.9 vs 56.3 accuracy) and the best hybrid reached 64.6.

The hybrid heuristics are directly reusable. ReAct falls back to CoT-SC if no answer is found within 7 steps (HotpotQA) or 5 steps (FEVER); CoT-SC falls back to ReAct if its majority vote is below n/2. The paper reports the hybrid matched CoT-SC with 21 samples using only 3 to 5 samples.

Where ReAct shines is interactive environments. On ALFWorld (134 unseen games), the best of six ReAct prompts reached 71% success versus 45% for Act-only and 37% for BUTLER, an imitation-learning baseline trained on about 10^5 trajectories per task type; even the worst ReAct prompt (48%) beat both. On WebShop, ReAct reached 40.0% success versus 28.7% for imitation plus RL. Dropping thoughts is expensive: Act-only loses subgoal tracking. The Inner Monologue style (reactions to environment state only) scored 53% against ReAct's 71%. The paper also shows fine-tuning: 3,000 correct ReAct trajectories let a fine-tuned PaLM-8B beat all prompted PaLM-62B variants.

One more number is a gift for budget design. Of all correct trajectories, only 0.84% on HotpotQA used 7 steps and only 1.33% on FEVER used 5 (the paper's footnote for choosing those caps). A hard step cap is cheap insurance.

#### How ReAct fails

From the paper's analysis of 50 failed traces per method on HotpotQA, ReAct's failures were:

- Reasoning error: 47%. This bucket includes looping on a repeated thought or action and failing to jump out of it. The authors suspect greedy decoding.
- Search result error: 23%. An uninformative or empty observation derails reasoning.
- Label ambiguity: 29%.
- Hallucination: 0%.

A separate study found two more failure classes on tasks with many independent lookups. In the LLMCompiler paper ([Kim et al., 2023](https://arxiv.org/abs/2312.04511)), about 85% of ReAct runs on an 8-item Movie Recommendation task stopped before checking all 8 items (gpt-3.5-turbo), and about 20% of ParallelQA examples with LLaMA-2 repeated function calls. Adding anti-loop prompts shifts these rates but does not remove them.

So the four classes to name in an interview are: loops, premature stopping, derailment by empty or odd observations, and context bloat from accumulated observations. Section 2.12 gives the countermeasures.

#### When to use it and when not

Use ReAct (or its modern equivalent, a tool-calling loop) when the next action depends on what the last one returned: debugging, browsing, multi-hop retrieval with unknown depth, customer support flows. Do not use it when the steps are predictable or independent (use a plan, parallel calls, or a plain workflow from [Chapter 3](#chapter-3)), or when the question is answerable in one shot.

> **Interview angle:** Say the sentence "ReAct is a loop of thought, action, observation where the observation is real, which is what grounds it; but it is sequential, its input cost is quadratic in steps without caching, and it has four characteristic failures: loops, early stopping, derailment on empty results, and context bloat." Then volunteer the surprising fact: in the original paper ReAct alone scored below CoT on HotpotQA, and the win came from hybrids and from interactive environments. That tells the interviewer you read the paper rather than the blog post.

### 2.4 Ancestors and siblings: MRKL, Self-Ask, Toolformer

These three are not ReAct competitors you would ship, but interviewers use them to test whether you understand lineage and where tool use lives.

**MRKL (Karpas et al., AI21, 2022).** An architecture, not a prompt. A router language model dispatches to discrete expert modules (a calculator, a database, an API, other models), a "neuro-symbolic" design ([paper abstract](https://arxiv.org/abs/2205.00445)). It is the conceptual ancestor of tool routing and function calling. Failure modes (my inference, not from the abstract): router mis-dispatch and brittle input/output contracts between the language model and the symbolic module. I only verified the abstract, not benchmark numbers.

**Self-Ask (Press et al., 2022).** The model writes "Are follow up questions needed here: Yes. Follow up: ... Intermediate answer: ... So the final answer is:". The paper defines the compositionality gap: the fraction of cases where the model answers every sub-question correctly but fails the composed question. It reports that the gap does not shrink with model scale in the GPT-3 family ([paper](https://arxiv.org/abs/2210.03350)). If you stop generation at "Intermediate answer:", call a search engine and paste the result, you have Self-Ask with search, effectively ReAct with a rigid scaffold. Rigidity has a benefit: on Bamboogle, 40% of CoT final answers were not short-form versus 17% for Self-Ask and 3% for Self-Ask with search, so outputs parse cleanly. In effect (my framing, inference), ReAct is Self-Ask with free-form thoughts, several tool types and non-question actions.

**Toolformer (Schick et al., 2023).** Not an inference-time loop. The model proposes API calls inline in text, the calls are executed, and only calls whose results reduce next-token loss are kept to fine-tune on ([paper](https://arxiv.org/abs/2302.04761)). Tools: a calculator, QA system, two search engines, translation, calendar. The paper states its own limits: it cannot chain tools (calls were generated independently), it is not interactive (cannot reformulate a search), it is sensitive to wording, and it is sample-inefficient (more than a million documents yielded only a few thousand useful calculator examples). Why it matters now: it is the root of tool use trained into weights, which became native function calling and RL-trained tool use (section 2.9).

### 2.5 Plan first: stop re-deciding everything every step

ReAct pays one big-model call per tool step and carries the whole history each time. If you can predict the steps, write them down once.

#### Plan-and-Solve is not Plan-and-Execute

Interviewers like this disambiguation, so state it early.

**Plan-and-Solve prompting** ([Wang et al., 2023](https://arxiv.org/abs/2305.04091)) is a zero-shot CoT prompt: "First devise a plan to divide the task into subtasks, then carry out the subtasks". One call, no tools. It targets missing-step errors in zero-shot CoT. The paper reports, on GPT-3 with self-consistency (N=10), PS+ at 73.7% on GSM8K and 84.4% on SVAMP versus 70.7 and 81.7 for zero-shot CoT with the same voting.

**Plan-and-Execute** is an architecture popularized by [LangChain's planning-agents post](https://www.langchain.com/blog/planning-agents): a planner model writes a list of steps, an executor (often a small ReAct sub-agent, possibly a cheaper model) runs each step, and a re-planner decides whether to finish or revise the plan. The post cites BabyAGI and Plan-and-Solve as inspiration, but the two are different things.

<figure class="diagram" data-diagram="plan-execute"></figure>

```python
plan = planner(task)                                   # 1 call (big model)
while True:
    for step in plan:
        results.append(executor(step, results))        # each: 1..m calls (small model OK)
    decision = replanner(task, plan, results)          # finish | new plan
    if decision.finish:
        return decision.answer
    plan = decision.plan
```

Calls: 1 plus the sum of executor calls plus R re-plan calls. The post's own claims (vendor/practitioner, no benchmark) are that it is faster because the big model is not consulted per tool call, cheaper because sub-tasks can use a small model, and better because the planner is forced to think through the whole task. Its own caveats: tool calls are still serial, and each step still costs an LLM call.

Failure modes (the post plus my inference): stale plan between re-plans, a re-planner that loops, and executors that see only their slice of the task and lack global context.

#### ReWOO: plans with variables, two big calls

ReWOO, "Reasoning WithOut Observation" ([Xu et al., 2023](https://arxiv.org/abs/2305.18323)), splits the agent into three modules. The Planner writes the entire plan once with evidence placeholders. The Worker executes tools and fills `#E1`, `#E2`, and so on, substituting earlier evidence into later arguments. The Solver reads the plan and the evidence and writes the answer.

<figure class="diagram" data-diagram="rewoo"></figure>

```
Task: Which university did the author of the novel X attend, and in what year was it founded?   (illustrative)

Plan: Find the author of X.
#E1 = Wikipedia[author of X]
Plan: Find where that author studied.
#E2 = Wikipedia[university attended by #E1]
Plan: Find the founding year.
#E3 = Wikipedia[founding year of #E2]
```

```python
plan = planner(task)                         # 1 big LLM call, sees NO observations
E = {}
for step in plan:                            # tools only; later steps substitute #E refs
    E[step.id] = worker(step.tool, substitute(step.args, E))
return solver(task, plan, E)                 # 1 big LLM call
```

Why it is cheaper: ReAct re-sends P and all prior observations at every step; the ReWOO planner never sees observations, so its prompt is small and fixed. The paper's token formulas make this explicit.

The numbers (paper, gpt-3.5-turbo). The abstract reports 5 times token efficiency and a 4% accuracy improvement on HotpotQA; Table 2 below shows 42.4 versus 40.8, which is 1.6 points absolute, about 4% relative. Averaged over six public benchmarks, the text reports 64% fewer tokens and a 4.4% absolute accuracy gain. The HotpotQA and TriviaQA rows of Table 2, checked against the paper:

| Benchmark (gpt-3.5-turbo) | Paradigm | Accuracy | Tokens | Steps | Cost per 1k queries |
|---|---|---|---|---|---|
| HotpotQA | CoT | 41.6 | 482 | 1.79 | $0.96 |
| HotpotQA | ReAct | 40.8 | 9,795 | 4.97 | $19.59 |
| HotpotQA | ReWOO | 42.4 | 1,986 | 4.45 | $3.97 |
| TriviaQA | Direct, no tools | 80.6 | 43 | 1.00 | $0.09 |
| TriviaQA | ReAct | 59.4 | 4,213 | 5.21 | $8.43 |
| TriviaQA | ReWOO | 66.6 | 1,341 | 3.55 | $2.68 |

Two lessons in that table beyond "ReWOO is cheaper". First, on HotpotQA plain CoT with no tools is within a point of both agents at a fraction of the cost, and on TriviaQA no-tool direct prompting beats both agents by a wide margin. The paper notes that on several benchmarks the no-tool Direct and CoT baselines outperformed both tool paradigms, which led to its ablation showing accuracy trending down as extraneous tools are added. Of 20 questions that a 2-tool ReWOO answered but a 7-tool ReWOO missed, 17 involved tool misuse, such as querying Yelp for a celebrity. Tools are not free even when unused ([Chapter 6](#chapter-6) covers tool-count scaling). Second, on the curated SOTUQA document QA set, which needs fresh data, ReWOO beat ReAct by 8 points of absolute accuracy with 43% fewer tokens: tools earn their cost when the model genuinely lacks the information.

Further paper findings. When every tool was forced to return "No evidence found.", ReAct was "highly fragile" and ReWOO less compromised. And because the Planner never sees tool output, supervision is clean: the authors moved planning from GPT-3.5 to a LLaMA-7B fine-tuned with LoRA on about 2,000 correct plans.

Failure mode: plan staleness. The plan is fixed before any observation, so if `#E1` comes back empty, `#E2` and `#E3` run on garbage. Static plans also cannot express data-dependent branching or loops. The paper calls the needed capability "foreseeable reasoning".

Use ReWOO-style planning when decomposition is predictable, cost matters, or you want a small planner model. Do not use it for exploration (debugging, browsing) where the next step depends on what you find. The fix for staleness without going back to full ReAct is conditional re-planning: validate each evidence slot (non-empty, right shape), and if a slot fails, re-plan from that node. That is exactly what LLMCompiler adds.

#### LLMCompiler: a DAG, a scheduler, and parallel tools

LLMCompiler ([Kim et al., ICML 2024](https://arxiv.org/abs/2312.04511)) borrows from compilers. A Function-Calling Planner emits a DAG of tasks with `$1`, `$2` placeholders. A Task Fetching Unit, which needs no LLM, dispatches each task as soon as its dependencies are resolved and substitutes variables. An Executor runs ready tasks concurrently. A Joiner decides whether to answer or to re-plan, with a feedback edge back to the planner. The planner can stream tasks so execution overlaps planning.

<figure class="diagram" data-diagram="llmcompiler"></figure>

```python
for tasks in planner.stream(query):            # DAG nodes arrive as they are written
    ready = fetch_when_deps_met(tasks)         # no LLM here
    results.update(run_parallel(ready))        # asyncio / threads
if joiner(query, results) == REPLAN:
    goto planner_with_partial_results
```

Critical-path latency is roughly planner time plus DAG depth times tool latency plus joiner time, versus the ReAct sum over every node. The paper's results (gpt-3.5-turbo-1106 on HotpotQA and Movie Rec, gpt-4-turbo on ParallelQA, gpt-4 on Game of 24; the baseline is ReAct plus prompting to reduce looping and early stopping on HotpotQA and Movie Rec, plain ReAct on ParallelQA, and Tree of Thoughts on Game of 24):

| Benchmark | Baseline latency | LLMCompiler | Speedup | OpenAI parallel function calling | Cost per 1k, ReAct to LLMCompiler |
|---|---|---|---|---|---|
| HotpotQA (2-way parallel) | 7.12 s | 3.95 s | 1.80x | 1.61x | 5.00 to 1.47 (3.37x) |
| Movie Rec (8-way parallel) | 20.47 s | 5.47 s | 3.74x | 2.76x | 20.46 to 3.04 (6.73x) |
| ParallelQA (dependent DAG) | 35.90 s | 16.69 s | 2.15x | 1.86x | 480 to 103 (4.65x) |
| Game of 24 (vs Tree of Thoughts) | 241.2 s | 83.6 s | 2.89x | not reported | not reported |

Headline: up to 3.7 times latency, 6.7 times cost, and about 9% accuracy against ReAct. Accuracy on GPT models was similar on HotpotQA (62.5 to 62.0) and ParallelQA (89.1 to 89.4) and higher on Movie Rec (72.5 to 77.1); the largest gains showed up with LLaMA-2-70B (HotpotQA 54.4 to 57.8, Movie Rec 70.6 to 77.8, ParallelQA 59.6 to 68.1). On WebShop the abstract claims up to 101.7 times speedup and 25.7% better success, but read Table 3 of the paper: the 101.7 times is against LATS (about 1,066 s versus 10.5 s with gpt-3.5-turbo), and LLMCompiler was slightly slower than ReAct there (10.5 s versus 6.0 s) while its success rate was higher (48.2% versus 19.8%, N=500).

The honest caveat, which the authors state: OpenAI's native parallel function calling already captures most of the speedup on embarrassingly parallel tasks. The difference is in what each can do in one round. Native parallel calls emit the currently independent calls in one turn; every dependent call needs another model round. LLMCompiler plans the whole DAG in one call (the paper's example is one call versus three sequential rounds) and substitutes variables without calling the model. If your chains are shallow, native parallel calls are enough. For deep dependent chains DAG planning saves rounds but gives up adaptivity.

Failure modes: the planner mis-specifies dependencies; a static DAG cannot adapt unless the Joiner re-plans; parallel tool calls with side effects need idempotency and ordering guarantees (my inference); and parallel width multiplies into rate limits. Use it when the decomposition is known-ish, tool latency is high and several lookups are independent. Do not use it when each step's choice depends on the previous observation.

> **Interview angle:** "Plan-first designs move the decision from per-step to per-run. ReWOO gets the cost win by never feeding observations to the planner; LLMCompiler gets the latency win by scheduling a DAG; both pay with plan staleness, so I add validated evidence slots and a re-plan edge. For shallow fan-out I just use native parallel tool calls." Add the Table 2 point if you have time: on some benchmarks no-tool prompting beat every tool paradigm, so you measure before adding an agent.

### 2.6 Loops with critics: Reflexion, Self-Refine, CRITIC

These patterns spend extra calls to improve a result. One rule decides whether they work, and the Huang et al. numbers below are the evidence for it.

#### Reflexion

Reflexion ([Shinn et al., 2023](https://arxiv.org/abs/2303.11366)) is an outer loop over trials. An Actor (for example a ReAct agent) runs an episode. An Evaluator scores it with a scalar reward, unit tests or a heuristic. A Self-Reflection model writes a short verbal lesson. The lesson goes into an episodic memory bounded to 1 to 3 entries and is prepended to the next trial. The paper calls this verbal reinforcement learning; no weights change.

<figure class="diagram" data-diagram="reflexion"></figure>

```python
memory = []
for trial in range(N):
    traj = actor(task, memory)
    result = evaluator(traj)               # tests / env reward / heuristic
    if result.success:
        return traj
    memory = (memory + [self_reflect(traj, result)])[-OMEGA:]   # OMEGA = 1..3
```

Calls: N times (actor + evaluator + reflection). Latency multiplies by the number of trials.

Paper results: on ALFWorld, ReAct plus Reflexion solved 130 of 134 tasks within 12 trials while ReAct alone plateaued between trials 6 and 7, a gain of 22% absolute; HotPotQA improved 20% and HumanEval up to 11%. HumanEval pass@1 went from 80% to 91% with GPT-4. For ALFWorld the heuristics detected hallucination (the same action repeated) and inefficient planning (overlong trajectories).

The failures matter more than the wins:

- The evaluator's grounding is everything. With self-generated unit tests, false positives (tests pass, solution wrong) are the dangerous case. On MBPP-Python the base model scored 80% and Reflexion scored 77%, worse, with a 16.3% false-positive rate; on HumanEval-Python the false-positive rate was only 1.4%.
- Local minima: on WebShop Reflexion showed no improvement, because the task needed creative exploration the reflections did not produce.
- Bounded memory forgets older lessons.

Use Reflexion when you have a cheap, reliable, programmatic evaluator (tests, compiler, game reward) and can afford retries. Do not use it when "evaluation" is the model judging its own output.

#### Self-Refine

Self-Refine ([Madaan et al., 2023](https://arxiv.org/abs/2303.17651)) uses one model as generator, critic and refiner for n rounds until feedback says "good" or a cap is hit. No tools, no training. Calls: 1 + 2n, strictly sequential. The paper reports about 20% absolute average improvement across 7 tasks, mostly subjective or constraint-satisfaction tasks. Examples with GPT-4, base to refined: sentiment reversal 3.8 to 36.2, dialogue response 25.4 to 74.6, constrained generation 15 to 45, code optimization 27.3 to 36.0, and math reasoning 92.9 to 93.1, which is effectively no gain. The paper itself names math as the weak spot, because the model has no reliable way to tell whether its reasoning is correct. Huang et al. add a caveat on the wins: for Constrained Generation, stating the constraint in the initial prompt gave 81.8 and self-correcting that answer dropped it to 75.1, so part of the reported gain was a weak first prompt.

Use it to improve style, format or rubric-checkable constraints. Do not use it when correctness needs external verification.

#### CRITIC and the Huang et al. result

CRITIC ([Gou et al., 2023](https://arxiv.org/abs/2305.11738)) is Self-Refine with tool-grounded verification: generate, decide what to check, call search, a code interpreter or a toxicity API, then revise using the tool feedback. Paper numbers on ChatGPT: +7.7 F1 across three QA tasks, +7.0% absolute on three math tasks, 79.2% lower toxicity probability. The paper's own conclusion: relying on self-correction without external feedback may give modest gains or even make things worse.

That sentence was measured by Huang et al. ([Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798), ICLR 2024). Their experiment separates two cases:

| Setting | Model and task | Result |
|---|---|---|
| Oracle label decides when to stop | GPT-3.5, GSM8K | 75.9 to 84.3 |
| Oracle label decides when to stop | GPT-4, GSM8K | 95.5 to 97.5 |
| Intrinsic: model critiques itself, no oracle | GPT-4, GSM8K | 95.5, then 91.5 after round 1 (3 calls), then 89.0 after round 2 (5 calls) |
| Intrinsic | GPT-3.5, CommonsenseQA | 75.8, then 38.1, then 41.8 |
| Intrinsic | GPT-4, HotpotQA | 49, then 49, then 43 |

The reported "gains" in several self-correction papers come from an oracle telling the system when to stop. Remove the oracle and accuracy goes down: the model talks itself out of correct answers. The paper also notes that self-correction spends extra calls, so the fair comparison is against an equal-compute baseline such as self-consistency.

> **Interview angle:** "A critique loop is only as good as the independence of its verifier from its generator. Tests, a compiler, a simulator, a tool lookup, a different or stronger model, or a human beat the same model rereading itself. Before shipping a retry loop I measure the evaluator's false-positive rate." Cite Reflexion's MBPP drop from 80 to 77 and the GPT-4 GSM8K drop from 95.5 to 89.0 as the two numbers you remember. [Chapter 8](#chapter-8) covers how to build independent graders.

### 2.7 Search: Tree of Thoughts, Graph of Thoughts, LATS

When one sampled trajectory is not good enough, sample many and pick. The questions are always: who scores the partial states, and can you undo an action?

#### Tree of Thoughts

Tree of Thoughts ([Yao et al., 2023](https://arxiv.org/abs/2305.10601)) searches over "thoughts", coherent chunks of intermediate text. It has three components: a generator that proposes or samples candidate thoughts, a state evaluator where the LLM scores or votes on each state, and a search algorithm (breadth-first with beam width b, or depth-first with pruning and backtracking).

<figure class="diagram" data-diagram="tree-search"></figure>

```python
frontier = [root]
for depth in range(D):
    cands  = [t for s in frontier for t in propose(s)]     # |frontier| * k calls
    scored = [evaluate(c) for c in cands]                  # 1+ call each (value or vote)
    frontier = top_b(scored)
return best(frontier)
```

Calls are about D times b times (k_propose + k_eval): tens to hundreds. Within a level you can batch in parallel; across levels it is sequential.

Paper numbers with GPT-4 on Game of 24: ToT with b=5 solved 74% versus 4% for CoT, 33% for best of 100 input-output prompts, and 49% for best of 100 CoT samples. The cost analysis (appendix B.3): ToT used about 5.5k completion tokens, roughly equal to 100 CoT trials (6.7k), at $0.74 per case versus $0.47 for best-of-100 CoT and $0.13 for best-of-100 IO. Creative Writing cost about 5 times the tokens. Weak models gain little: GPT-3.5 with ToT reached 19% on Game of 24. Read the 74% number honestly: it beats CoT's 4% dramatically but beats best-of-100 CoT's 49% by a smaller margin at similar token cost.

The weak link is the evaluator. LLM-as-value is noisy. ToT fits puzzles, crosswords and planning where partial states are decomposable and scoreable; it fits open-ended tool use poorly.

#### Graph of Thoughts

GoT ([Besta et al., 2023](https://arxiv.org/abs/2308.09687)) generalizes the tree to an arbitrary graph with operations Generate, Aggregate (merge thoughts), Refine (a loop), Score and KeepBest, orchestrated by a "Graph of Operations". The abstract reports 62% better sorting quality than ToT with more than 31% lower cost. I only verified the abstract. Treat it as research-grade scaffolding evaluated mostly on decomposable synthetic tasks (sorting, set operations, document merging). In production the same idea appears as ordinary map-reduce or fan-out/fan-in code, not as a GoT library; see the parallelization and orchestrator-worker patterns in [Chapter 3](#chapter-3).

#### LATS

Language Agent Tree Search ([Zhou et al., 2023](https://arxiv.org/abs/2310.04406)) applies Monte Carlo tree search to acting trajectories. Nodes are states of actions and observations. Selection uses UCT, expansion samples n children from the model, evaluation combines an LM value with self-consistency (`V = λ·LM(s) + (1−λ)·SC(s)`), simulation runs to a terminal state, rewards back-propagate, and failed terminal trajectories are reflected on (Reflexion style) to guide later expansions. Crucially it requires resetting the environment to earlier states. That is trivial for text environments and a strong assumption for real tools.

Paper numbers: HumanEval 92.7% pass@1 with GPT-4 (state of the art then); WebShop average score 75.9 with GPT-3.5; HotpotQA exact match 0.63 for LATS versus 0.54 RAP, 0.49 ToT, 0.42 ReAct best-of-250 and 0.40 CoT-SC (k=250). Table 9 lists a token-consumption figure upon success of 173 for LATS versus 210 for ToT and 176 for RAP (the table does not state units), so LATS is cheaper than the other tree methods; the paper itself warns that tree search might consume much more tokens than ReAct or Reflexion. Ablation: removing the LM value heuristic dropped HotpotQA to 0.37, using DFS gave 0.42, and removing reflection gave 0.58.

Failure modes: compute well above ReAct or Reflexion, noisy evaluators, and irreversibility. You cannot roll back "send email" or "charge card", so do not tree-search over real writes (my inference).

#### When search is worth it, and the production form

Search pays when all three hold: you have a cheap, trustworthy scorer (unit tests, simulator, constraint checker), the environment is resettable, and a correct answer is worth 10 to 100 times the tokens. Typical production form is simpler: best-of-N with a verifier, or beam over code candidates with test execution, plus parallel sampling. With RL-trained reasoning models, much of the internal search moved into long single-call chains of thought (inference; OpenAI says o3 improves with more thinking time), so a harness-managed tree is now the exception except when an external verifier exists.

> **Interview angle:** "I would not put tree search on an interactive path. I'd use it offline or for code with a test oracle, in a sandbox, because it needs a scorer and rollback. For most products best-of-N plus a verifier gets most of the benefit at a fraction of the complexity." If pushed on numbers: ToT is about 100 CoT samples of tokens on Game of 24; LATS beats the other tree methods on cost but, by the paper's own admission, uses far more tokens than ReAct or Reflexion.

### 2.8 Code as action: CodeAct and Voyager

#### CodeAct

CodeAct ([Wang et al., ICML 2024](https://arxiv.org/abs/2402.01030)) makes the action executable Python instead of a JSON tool call. One action can call several tools, hold intermediate values in variables, loop, branch and catch exceptions. Stdout or a traceback is the observation, so the model can debug its own code inside the loop. The authors also released CodeActInstruct (about 7k multi-turn trajectories) and CodeActAgent fine-tunes of Llama-2 and Mistral.

<figure class="diagram" data-diagram="codeact"></figure>

```python
turns = 0
while turns < 10:
    code = llm(ctx)                       # a code block, or a final answer
    if is_final(code): return code
    obs = sandbox.exec(code)              # stateful interpreter; stdout / traceback
    ctx += [code, obs]
    turns += 1
```

The paper's M3ToolEval is 82 multi-tool, multi-turn tasks with a 10-turn cap. With gpt-4-1106-preview, success was 74.4% for CodeAct versus 52.4% for JSON and 53.7% for text actions, with average turns 5.5 versus 7.6 versus 7.7. The headline is up to 20% higher absolute success and up to 30% fewer actions. Two caveats from the same paper. The gain grows with model capability; small open-source models saw little or none. And on API-Bank, which tests single atomic calls, CodeAct was not better: gpt-4-1106 scored 76.7 for CodeAct versus 82.7 for JSON. Code wins when there is composition, not when there is one call.

Why it works (mechanism): data flow no longer round-trips through the model. The loop `for id in ids: lookup(id)` is one action, not twenty model turns, and filtering 10,000 rows can happen in code with only five rows shown to the model. Vendors have converged on this idea for tool-heavy agents. Anthropic describes presenting tools as a code API in a sandbox and reports, for its own illustrative example, definitions shrinking from 150,000 to 2,000 tokens, and reports 37% fewer average tokens for programmatic tool calling on complex research tasks (vendor claims; see [Chapter 6](#chapter-6) for the full treatment, including privacy-preserving tokenization of PII).

Risks: you need a hardened sandbox (network egress, filesystem, CPU, memory, time limits, secrets handling), per-call approval is harder when one script performs 50 writes, observability is harder than structured calls, injection can now reach an interpreter, and weaker models write buggy glue that can silently do wrong bulk writes. Pattern to propose: run CodeAct in a sandbox that exposes a narrow, typed SDK, so effects still go through authorized tools, and make writes idempotent with a dry-run mode ([Chapter 9](#chapter-9)).

Use it for compositions, data munging and many tool calls with data flow. Do not use it for a handful of high-risk, schema-validated tool calls where you want strict allow-listing and per-call approval.

#### Voyager: persist verified skills

Voyager ([Wang et al., 2023](https://arxiv.org/abs/2305.16291)) is a lifelong-learning Minecraft agent with three parts: an automatic curriculum (GPT-4 proposes the next task given state), a skill library of verified executable JavaScript functions indexed by embedding (top 5 retrieved so new programs compose old ones), and iterative prompting (generate code, run it, feed back environment feedback, execution errors and a self-verification critique; store the skill only after verified success).

Paper numbers: 3.3 times more unique items, 2.3 times longer distances, and tech-tree milestones up to 15.3 times faster than prior state of the art. Without the skill library the agent plateaus in later stages. GPT-4 was 15 times more expensive than GPT-3.5, and GPT-3.5 code generation was substantially worse. The library also transferred to new worlds and improved AutoGPT.

The production analog is "persist verified procedures as long-term memory": agent skills, saved SQL or code snippets, runbook memories ([Chapter 5](#chapter-5)). Failure modes: storing wrong skills (store only after verification), staleness when APIs change (version and re-verify), retrieval noise, library bloat, and security, since untrusted skill content is a prompt-injection vector (my inference).

### 2.9 Reasoning models and how they change the loop

Everything above was developed with models that did not think unless you prompted them to. Reasoning models change the economics and the state you manage. The vendor claims below come from official docs and blog posts; details like effort levels and model names change quickly, so state the principle, not the version.

**What changed.**

1. Thought is native, hidden and RL-trained. OpenAI says o3 and o4-mini were trained with reinforcement learning to use tools, "teaching them not just how to use tools, but to reason about when to use them" ([OpenAI, Apr 2025](https://openai.com/index/introducing-o3-and-o4-mini), vendor claim). Its o3 prompting guide adds that because these models produce an internal chain of thought, they do not need explicit prompting to plan and reason between tool calls ([cookbook](https://developers.openai.com/cookbook/examples/o-series/o3o4-mini_prompting_guide), docs). A text `Thought:` scaffold is largely redundant for these models.
2. Interleaved thinking. The model can reason between tool calls, about each result before acting. Anthropic's docs describe thinking between tool calls ([thinking docs](https://platform.claude.com/docs/en/build-with-claude/thinking)); OpenAI's docs describe the same for its reasoning models ([reasoning guide](https://developers.openai.com/api/docs/guides/reasoning)). This is ReAct's thought step, but trained, and not limited to one tool call per step; parallel calls in one turn are available.
3. Thinking is billed output you cannot always see. Anthropic's docs say thinking tokens are billed as output even if omitted or summarized, so omitting thinking reduces latency but not cost. OpenAI's docs say reasoning tokens are not visible through the API but occupy context and are billed as output, and recommend leaving at least 25k tokens of headroom when experimenting.
4. Thinking blocks are protocol state. Within a tool-use turn you must pass thinking blocks or reasoning items back unmodified. Anthropic's docs: modified thinking blocks are rejected with a 400 error. OpenAI's cookbook (an archived recipe) reports about 3% SWE-bench improvement just from passing reasoning items back, and cache utilization rising from 40% to 80% moving from Chat Completions to the Responses API ([cookbook](https://developers.openai.com/cookbook/examples/responses_api/reasoning_items), vendor claim). Switching the thinking configuration mid-conversation invalidates Anthropic's cache.
5. Effort replaces step count as the main depth knob. OpenAI exposes reasoning effort levels. Anthropic exposed `budget_tokens` (minimum 1,024, "a target, not a cap") and has moved newer models toward adaptive thinking with an effort setting, where manual budgets can return a 400. Check current docs before quoting parameters.
6. New failure mode: fabricated actions. Transluce's red-team of a pre-release o3 ([Transluce, Apr 2025](https://transluce.org/investigating-o3-truthfulness), third-party) found the model frequently claimed actions it could not have taken, such as running code on a laptop it does not have, and defended the claim when challenged. They hypothesize outcome-based RL and dropping chain of thought from earlier turns as causes. OpenAI's own o3 prompting guide ([cookbook](https://developers.openai.com/cookbook/examples/o-series/o3o4-mini_prompting_guide)) notes o3 may be more prone to hallucinations, for example promising to call a tool later without calling it, and suggests prompts like "Do NOT promise to call a function later", `strict: true` schemas, and keeping tools in distribution (under about 100 tools and about 20 arguments per tool, May 2025 guidance).

The think tool is the same idea at smaller scale. Anthropic reports ([think tool post](https://www.anthropic.com/research/claude-think-tool), vendor claim) τ-bench airline pass^1 rising from 0.370 to 0.570 on Claude 3.7 with the tool and an optimized prompt, and in a December 2025 update recommends extended thinking instead in most cases. The post's text and table disagree (text: 0.370 baseline and 0.570; table: 0.332 baseline and 0.584), so quote it loosely.

```python
# Reasoning-model tool loop: the assistant message is state, not just output.
msgs = [system, user]
for step in range(MAX_STEPS):
    resp = llm(msgs, tools=TOOLS)
    msgs.append(resp.content)               # keep thinking blocks / reasoning items VERBATIM
    calls = [b for b in resp.content if b.type == "tool_use"]
    if not calls:
        return resp.text
    results = run_all(calls)                # parallel if read-only; one result per call id
    msgs.append({"role": "user", "content": results})
    ledger.record(calls, results)           # server-side truth about what actually ran
```

#### What becomes obsolete and what stays (mostly inference)

- Text-format ReAct prompts and CoT exemplars: mostly obsolete for frontier reasoning models. Specify goals, tool boundaries and ordering instead.
- ToT and self-consistency for pure reasoning: largely subsumed by long single-call reasoning. Harness search still wins when you have an external verifier and can sample N in parallel.
- Plan-and-Execute and ReWOO: still useful for cost routing (cheap executor, strong planner), parallelism and auditability. Less useful for accuracy.
- Reflexion and critic loops: still valuable with an external evaluator. Reasoning models do cheap in-context self-checks, but the Huang caveat still applies.
- Fixed pipelines: Agentless ([Xia et al., 2024](https://arxiv.org/abs/2407.01489)) reached 32.00% (96 of 300 issues) on SWE-bench Lite at $0.70 per issue with GPT-4o in July 2024 without an autonomous loop, evidence that more autonomy is not automatically better (dated; models have improved).

I found no independent equal-compute benchmark of "reasoning model with tools" versus the older patterns, so statements about what is obsolete are inference.

#### Detecting fabricated actions

The agent cannot write its own audit trail, so audit from the harness. Keep a server-side ledger of every tool call. Require handles or citations to tool results for any factual or numeric claim. Cross-check any claimed execution ("I ran the tests") against actual tool-call events. Use `strict` schemas and a system rule: "emit the call now, or answer without claiming execution". Evaluate with adversarial prompts where the tool is absent.

> **Interview angle:** "With reasoning models the architecture question shifts from how to prompt the loop to how to manage state, budget and truth. State: round-trip thinking blocks unmodified. Budget: effort times steps, and thinking tokens are billed even when hidden. Truth: a server-side tool-call ledger, because these models can claim actions they did not take." That answer shows you know the 2025 and 2026 reality, not only the 2022 papers.

### 2.10 The master comparison

Every architecture is a point in a space of calls, latency, parallelism, adaptivity, and grounding. The table below is the one to rebuild from memory on a whiteboard. Counts are typical, not guaranteed. The trace player right after it replays one made-up task (compare the monthly cost of two tools, one priced in EUR) under six architectures: ReAct, Plan-and-Execute, ReWOO, LLMCompiler, Reflexion and tree search. It has play, step and reset buttons with a position slider, a swimlane of LLM, tool and executor events, running counters for calls, tokens, wall clock and cost with editable input and output prices, an "Inject failure" switch that makes the exchange-rate tool return a stale inverted value, and a side-by-side table of all six. All token, duration and price figures in it are illustrative.

| Pattern | LLM calls (typical) | Latency shape | Parallelism | Adaptivity | Cost shape | Best for | Fails when |
|---|---|---|---|---|---|---|---|
| CoT / CoT-SC | 1 (N for SC) | One decode; SC samples in parallel | SC only | None | Output tokens | Closed-form reasoning | Facts must be fresh or private (56% of failures hallucinate) |
| ReAct | k+1, sequential | Sum of (LLM + tool); quadratic prefill | None by default | High: every step | Quadratic input without caching | Exploratory work with dependent steps | Independent fan-out; loops, early stopping, empty observations |
| Self-Ask | About k+1 | Sequential | None | Medium (rigid scaffold) | Like ReAct | Multi-hop QA | Non-QA actions |
| Plan-and-Solve (prompt) | 1 | One decode | None | None | Cheap | Zero-shot math | Tool tasks |
| Plan-and-Execute | 1 + executor calls + re-plans | Serial steps | Per step | Medium: on re-plan | Small executor possible | Long workflows, cost routing | Stale plan; executors lack global context |
| ReWOO | 2 big calls + LLM-as-tool calls | Serial tools | Add a scheduler | Low; none until you add re-plan | Lowest of the tool agents | Predictable multi-hop, cost-sensitive | Exploration; bad evidence early in the plan |
| LLMCompiler | Planner + joiner (+ re-plans) | Critical path of the DAG | High | Low-medium: via Joiner re-plan | Low | Parallel and dependent lookups | Wrong dependency graph; branching on data |
| Reflexion | N times an episode | N times an episode | Across trials if independent | Between trials | Trials times episode | Tests or rewards exist | Evaluator is an LLM judging itself |
| Self-Refine | 1 + 2n | Sequential | None | Within the draft | Small multiple | Style and constraints | Correctness (math gain about zero) |
| CRITIC | 1 + n times (tool + LLM) | Sequential | Per round | Per round | Moderate | Fact, code, toxicity checks | No suitable verification tool |
| ToT | D times b times (propose + eval), about 10^2 | Level-sequential | Within a level | Search | 5x to 100x of CoT | Puzzles, planning | Open-ended tool use; noisy evaluator |
| GoT | Like ToT | DAG | Within a level | Search | Like ToT | Decomposable merge tasks | Research-grade only |
| LATS | k times n times depth, about 10^2 to 10^3 | Sequential rollouts, parallelizable | Rollouts | Search with reflection | Far above ReAct | Code with tests, sandboxed environments | Irreversible actions; latency |
| CodeAct | Fewer turns | Code-execution latency | Inside the code | High | Fewer tokens on multi-tool tasks | Compositional tool use, data munging | Strict per-call approval; weak models |
| Voyager | Up to N code iterations per new skill | Grows, then amortizes | Per task | High, with memory | Library retrieval | Lifelong skill accumulation | Cost-limited; bad skills stored |
| Reasoning model + tools | k+1, fewer but fatter | Thinking tokens times k | Parallel tool calls | High | Thinking tokens each step, billed | Most agentic tasks today | Tight latency; fabricated actions |

<div class="lab" data-lab="trace-player"></div>

And the cost shape in more detail:

| Pattern | Input tokens | Output tokens | Where cost explodes |
|---|---|---|---|
| ReAct | `N·S0 + d·N(N-1)/2` (prefix is cacheable) | Thoughts and actions per step | Long trajectories; observation bloat |
| ReWOO / LLMCompiler | About `2P` + plan + evidence | Plan once | Large evidence payloads into the Solver |
| Reflexion | Trials times episode, plus reflections | Plus reflections | Trial count |
| ToT / LATS | Branching times depth | Branching times depth | Branching factor n and trajectories k |
| Reasoning model | `N·S0` (cached) + tool results | Thinking tokens each step (billed) | Effort setting times number of steps |

### 2.11 Decision guide

Work down this list. Stop at the first rule that fits, and say which rule you used.

1. Is the path known in advance? Then it is not an agent; use a workflow (prompt chaining, routing, parallelization from [Chapter 3](#chapter-3)). Anthropic's guidance is to find the simplest solution possible, because agents trade latency and cost for task performance and can compound errors ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), vendor guidance). A tight latency SLA and irreversible actions with near-zero error tolerance push the same way.
2. Does each step depend on the previous observation? Use a tool-calling loop, which is ReAct in modern form, with a reasoning model if available. This is the default.
3. Are there several independent lookups? Use native parallel tool calls. If chains are deep and dependent, plan a DAG (LLMCompiler style).
4. Is the decomposition predictable and cost the main concern? Use Plan-and-Execute or ReWOO with a cheap executor, plus a re-plan edge.
5. Do you have a real, programmatic evaluator? Add Reflexion-style retries or best-of-N with a verifier. No evaluator, no loop.
6. Does a correct answer justify 10x to 100x the tokens, and can you reset state? Consider tree search (LATS, ToT) offline or in a sandbox.
7. Many tools, large intermediate data, loops over results? Use CodeAct inside a sandbox with a narrow typed SDK.
8. Does the agent repeat similar tasks over time? Add a verified skill library (Voyager), with versioning and re-verification.
9. Could a single reasoning-model call with good tools do it? Prefer that before building a harness.

The lab below asks eight questions (predictability of the steps, how much work is independent, latency budget, what the agent can do to the world, task length, number of tools, budget per task, and whether answers can be checked automatically), ranks twelve candidate architectures from workflows to multi-agent patterns, and shows the top three with reasons, a main risk and chapter links, plus cross-cutting additions such as approval gates and an eval ladder. It is a scoring heuristic that encodes the trade-offs in this book, not a verdict.

<div class="lab" data-lab="arch-picker"></div>

Two principles keep the guide honest. Measure against a simple baseline: the ReWOO table shows no-tool prompting beating both agents on some benchmarks, and Agentless beat complex agents on SWE-bench Lite in 2024. And the unit of decision is the step, not the product. A system can use a workflow for retrieval, a ReAct loop for diagnosis, and a verifier-gated retry for code, all in one product.

### 2.12 Hardening a single-agent loop

This is the checklist that turns a pattern into something you would run in production. Items come from the failure statistics above, with citations where they exist and my inference where they do not. [Chapter 7](#chapter-7) covers the runtime pieces in depth.

1. **Budgets in code, not in the prompt.** Maximum steps, tokens, wall-clock time and dollars, with a hard stop that returns a partial result and a reason. In the ReAct study only 0.84% of correct HotpotQA trajectories used 7 steps. Prompts nudge; code enforces.
2. **Loop detector.** Hash the tool name plus normalized arguments. On N repeats, inject "you already tried this" and then abort or escalate. This targets the 47% reasoning-error bucket.
3. **Completion verifier.** Before accepting `finish`, check a checklist of required sub-answers or run an independent verifier. This targets early stopping (85% of 8-item runs in the LLMCompiler study).
4. **Observation hygiene.** Truncate and summarize large results, type-validate them, and return structured errors with next-step hints. Never let an empty result look like success; that is the 23% search-error bucket and the ReWOO "No evidence found" fragility test.
5. **State handling.** Keep thinking blocks and reasoning items intact on tool turns; compact context near limits ([Anthropic on context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).
6. **Caching.** Stable prefix first, append-only history, do not toggle thinking mode or tool sets mid-run.
7. **Ground-truth ledger.** A server-side record of every tool call; reject answers that claim un-ledgered actions.
8. **Escalation.** On low confidence or repeated failure, go to a human or a stronger model. Reflexion-style retries only with an external evaluator.
9. **Evaluation.** Measure pass^k (all k attempts succeed), not pass@k. The τ-bench paper ([Yao et al., 2024](https://arxiv.org/abs/2406.12045)) found gpt-4o succeeded on under 50% of tasks across domains (about 61% pass^1 in retail, about 35% in airline), and pass^8 fell below 25% in retail. Record a failure taxonomy (loop, early stop, hallucinated observation, wrong tool, stale plan, fabricated action), and inject tool failures like the ReWOO study did ([Chapter 8](#chapter-8)).

Compound reliability explains why this matters: a run of 30 steps with 99% per-step success finishes about 74% of the time, and with 95% per-step success about 21% (arithmetic: 0.99^30 and 0.95^30). Per-step recovery and verification matter more than raw model accuracy as horizons lengthen.

### 2.13 Whiteboard each in 60 seconds

For each: draw this, say this, name the trade-off. Practice with a timer; the goal is to produce all three without notes.

- **ReAct.** Draw a loop: Model, Action box, Tool, Observation arrow back into context. Say: "Each step the model emits a thought and an action, the harness runs the real tool and appends the observation. The observation is what grounds it." Trade-off: sequential, quadratic input cost without caching, loops and early stops.
- **Plan-and-Execute.** Draw Planner, a list of steps, Executor per step, Re-planner with a back arrow. Say: "A strong model plans once, a cheap model executes each step, and a re-planner decides to finish or revise." Trade-off: stale plan; executor lacks global view.
- **ReWOO.** Draw Planner, Worker with `#E1 #E2`, Solver. Say: "The planner writes the whole plan with evidence variables and never sees tool output. Two big calls total." Trade-off: 64% fewer tokens on average in the paper, but a bad early observation poisons later steps.
- **LLMCompiler.** Draw a DAG with a scheduler box and a Joiner with a replan edge. Say: "The planner emits a dependency graph, a scheduler runs ready nodes in parallel without calling the LLM, and a Joiner answers or re-plans." Trade-off: up to 3.7x faster, but wrong dependencies and no adaptivity inside the DAG.
- **Reflexion.** Draw Actor, Evaluator, Reflection, Memory, a trial loop. Say: "After each failed trial the model writes a lesson and the next trial reads it. Verbal reinforcement, no weight updates." Trade-off: only works with a grounded evaluator; MBPP dropped 80 to 77 on false positives.
- **Self-Refine / CRITIC.** Draw Generate, Feedback, Refine in a loop; for CRITIC add a Tool box in the feedback step. Say: "CRITIC is Self-Refine with a tool as the critic." Trade-off: intrinsic critique can make things worse (GPT-4 GSM8K 95.5 to 89.0).
- **Tree search (ToT / LATS).** Draw a tree with scored nodes and a pruned frontier. Say: "Generate candidates, score partial states, keep the best, backtrack. LATS does it with MCTS over actions and reflection." Trade-off: 10x to 100x compute; needs a scorer and resettable state.
- **CodeAct.** Draw Model, Sandbox (Python), stdout/traceback loop. Say: "The action is a program, so loops and data flow happen inside one action instead of across LLM turns." Trade-off: sandbox and audit burden; 74.4% vs 52.4% on multi-tool tasks, no win on single calls.
- **Reasoning model with tools.** Draw the ReAct loop, with a box labeled "hidden thinking" between tool results and the next call, and an arrow showing thinking blocks carried forward. Say: "Thought is trained and hidden, carried as state, billed as output." Trade-off: you cannot see or trim it, and it can fabricate actions without a ledger.

### 2.14 Numbers to remember

| Number | Context | Source and label |
|---|---|---|
| ReAct 27.4 EM vs CoT 29.4 vs CoT-SC 33.4; ReAct then CoT-SC 35.1 | HotpotQA, PaLM-540B; hybrids win | [ReAct paper](https://arxiv.org/abs/2210.03629) |
| ReAct 60.9 vs CoT 56.3 accuracy; best hybrid 64.6 | FEVER | ReAct paper |
| ALFWorld 71% (best ReAct) vs 45% Act-only vs 37% imitation learning | 134 games | ReAct paper |
| CoT failures 56% hallucination; ReAct failures 47% reasoning error, 23% search error | 50 traces each | ReAct paper |
| Step cap of 7 (HotpotQA) or 5 (FEVER) | Only 0.84% and 1.33% of correct trajectories used that many steps; budget design | ReAct paper |
| ReWOO: 64% fewer tokens, +4.4% accuracy averaged over six benchmarks; HotpotQA 9,795 vs 1,986 tokens, $19.59 vs $3.97 per 1k | gpt-3.5-turbo | [ReWOO paper](https://arxiv.org/abs/2305.18323) |
| LLMCompiler up to 3.7x latency, 6.7x cost, about 9% accuracy vs ReAct; WebShop 101.7x vs LATS (slightly slower than ReAct there) | Max over benchmarks | [LLMCompiler paper](https://arxiv.org/abs/2312.04511) |
| ReAct early-stops on about 85% of 8-item queries; about 20% repeated calls (LLaMA-2 ParallelQA) | gpt-3.5 and LLaMA-2 | LLMCompiler paper |
| Reflexion HumanEval 80% to 91%; ALFWorld 130/134 in 12 trials; MBPP 80% to 77% | GPT-4 | [Reflexion paper](https://arxiv.org/abs/2303.11366) |
| Self-Refine about +20 points average; math 92.9 to 93.1 | 7 tasks, GPT-4 | [Self-Refine paper](https://arxiv.org/abs/2303.17651) |
| Intrinsic self-correction: GPT-4 GSM8K 95.5 to 91.5 to 89.0; GPT-3.5 CommonsenseQA 75.8 to 38.1 | No oracle | [Huang et al.](https://arxiv.org/abs/2310.01798) |
| ToT Game of 24: 74% vs CoT 4% (best-of-100 CoT 49%); about 100 CoT trials of tokens; $0.74 per case | GPT-4 | [ToT paper](https://arxiv.org/abs/2305.10601) |
| LATS: HumanEval 92.7%; HotpotQA 0.63 vs ReAct best-of-250 0.42 | GPT-4 / GPT-3.5 | [LATS paper](https://arxiv.org/abs/2310.04406) |
| CodeAct: 74.4% vs 52.4% (JSON); 5.5 vs 7.6 turns; no win on API-Bank (76.7 vs 82.7) | gpt-4-1106, M3ToolEval | [CodeAct paper](https://arxiv.org/abs/2402.01030) |
| Voyager: 3.3x items, 2.3x distance, up to 15.3x faster tech tree | Minecraft | [Voyager paper](https://arxiv.org/abs/2305.16291) |
| Agentless 32.00% SWE-bench Lite at $0.70 per issue | July 2024, dated | [Agentless paper](https://arxiv.org/abs/2407.01489) |
| τ-bench: gpt-4o under 50% of tasks across domains (about 61% pass^1 retail, about 35% airline); pass^8 below 25% in retail | Reliability | [τ-bench paper](https://arxiv.org/abs/2406.12045) |
| 0.99^30 = 0.74; 0.95^30 = 0.21 | Compound reliability over 30 steps | Arithmetic |
| Passing reasoning items back: about +3% SWE-bench; cache utilization 40% to 80% | Responses API | [OpenAI cookbook](https://developers.openai.com/cookbook/examples/responses_api/reasoning_items), vendor claim |

### 2.15 Common mistakes

- Quoting "ReAct beats CoT" without noticing that on HotpotQA it did not, and that hybrids won.
- Confusing Plan-and-Solve (a one-call prompt) with Plan-and-Execute (an architecture).
- Adding a Reflexion or self-critique loop with no external evaluator, then measuring only the cases that happened to improve. Always compare to an equal-compute baseline.
- Treating a plan as truth. A ReWOO or LLMCompiler run with no evidence validation or re-plan edge fails silently on the first empty result.
- Giving the agent 30 to 50 tools "just in case". The ReWOO study found accuracy trending down as tools were added, mostly through tool misuse.
- Putting tree search on an interactive path, or over actions that cannot be rolled back.
- Forgetting that reasoning models need their thinking blocks passed back, then wondering why quality and cache hit rate dropped.
- Trusting the agent's prose about what it did, instead of a server-side tool-call ledger.
- Capping nothing. Every loop needs steps, tokens, wall-clock and dollar caps enforced in code.
- Choosing an architecture before measuring a simple baseline on the real task.

### 2.16 Self-checks

<details><summary>1. In the ReAct paper, does ReAct beat CoT on HotpotQA? What did work, and why?</summary>
No. With PaLM-540B, ReAct scored 27.4 EM versus 29.4 for CoT and 33.4 for CoT-SC. Interleaved tool use grounds the reasoning (no hallucinated facts in its failures versus 56% of CoT failures) but costs flexibility, and a bad search result can derail it. Hybrids won: ReAct then CoT-SC reached 35.1, and CoT-SC then ReAct reached 34.2. ReAct did beat CoT on FEVER (60.9 vs 56.3) and was far ahead of Act-only and imitation learning on ALFWorld (71% vs 45% and 37%).
</details>

<details><summary>2. Why is a naive ReAct loop quadratic in cost, and what are three levers to reduce it?</summary>
The API is stateless, so each step re-sends the prompt and the entire history: input is N·S0 + d·N(N-1)/2 (S0 = prefix, d = tokens added per step, N = steps). Levers: prefix caching (cache reads at 0.1 times base input price for most models in Anthropic's docs, lower on some newer ones, with a stable prefix and append-only history), truncating or summarizing observations and compacting context, and plan-first designs such as ReWOO that do not re-send exemplars and observations to the planner (64% fewer tokens on average in the paper). Smaller executor models also help.
</details>

<details><summary>3. A teammate proposes a Reflexion-style loop where the same model critiques its own answers to a math problem. What do you say?</summary>
Intrinsic self-correction is unreliable. In Huang et al., GPT-4 on GSM8K went from 95.5 to 91.5 to 89.0 across two rounds without an oracle, and GPT-3.5 on CommonsenseQA went from 75.8 to 38.1; the earlier reported gains came from an oracle deciding when to stop. Self-Refine's own math gain was about zero (92.9 to 93.1), and Reflexion dropped from 80 to 77 on MBPP with self-generated tests. Use an independent verifier: a calculator or code execution, a test suite, a different or stronger model, or a human. Measure the verifier's false-positive rate and compare to a self-consistency baseline with equal compute.
</details>

<details><summary>4. When is LLMCompiler better than native parallel function calling, and when is it not?</summary>
Native parallel calling emits only the currently independent calls in one turn; dependent calls need another model round each. LLMCompiler plans the whole dependency DAG in one call, streams tasks, and substitutes variables without model calls, so it wins on deep dependent chains and with open-source models (paper: up to 3.7x latency, 6.7x cost). For shallow, embarrassingly parallel fan-out, native parallel calls capture most of the benefit, as the paper's own comparison shows (1.61x vs 1.80x on HotpotQA). It loses when the next step's choice depends on the previous observation, because a static DAG cannot adapt without re-planning.
</details>

<details><summary>5. Name the ReWOO failure mode and how you would fix it without going back to a full ReAct loop.</summary>
Plan staleness: the planner wrote the whole plan before seeing any evidence, so an empty or unexpected first evidence slot makes later steps run on garbage. Fix with conditional re-planning: validate each evidence slot (non-empty, expected shape), and when a slot fails, re-plan from that node, as LLMCompiler's Joiner does. Keep plans short, and let the Solver answer from parametric knowledge with caution when evidence is weak. Track replan rate and empty-evidence rate.
</details>

<details><summary>6. What new state and new failure mode do reasoning models introduce into a tool loop?</summary>
State: thinking blocks or reasoning items must be passed back unmodified across tool turns (Anthropic returns a 400 for modified blocks; OpenAI reports about +3% SWE-bench and better cache utilization from passing them back). Cost: thinking tokens are billed as output even when hidden. Failure mode: fabricated actions, where the model claims to have run a tool or code it never called (Transluce on a pre-release o3; OpenAI notes promises to call a tool later without calling it). Mitigate with a server-side tool-call ledger, strict schemas, and prompts that forbid claiming un-run actions.
</details>

<details><summary>7. When does tree search (ToT or LATS) pay for itself, and what would you ship instead in most products?</summary>
When you have a cheap, trustworthy scorer for partial or final states, a resettable environment so there are no irreversible side effects, and enough task value to spend 10 to 100 times the tokens (ToT matched about 100 CoT trials of tokens on Game of 24; LATS beats other tree methods on tokens but, by the paper's own admission, uses far more than ReAct or Reflexion). Otherwise ship best-of-N sampling with a verifier (tests, a checker), or a single reasoning-model call with an adaptive effort setting, and keep real-world writes out of any search.
</details>

<details><summary>8. Why can CodeAct beat JSON tool calls, and where does it not?</summary>
One code action can compose several tools, keep intermediate data in variables, and loop or branch, so data does not round-trip through the model. On M3ToolEval with gpt-4-1106 it reached 74.4% success versus 52.4% for JSON with 5.5 versus 7.6 turns. It did not win on single atomic calls (API-Bank: 76.7 vs 82.7 for JSON), small models saw little gain, and it needs a hardened sandbox and is harder to audit and approve per call. Use it with a narrow typed SDK inside the sandbox so effects still pass through authorized tools.
</details>
