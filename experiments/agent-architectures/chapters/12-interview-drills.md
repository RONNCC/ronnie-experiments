## 12. Drills: 84 questions with model answers

This chapter is the rehearsal room. Every other chapter teaches a mechanism. Here you practice saying it out loud, under time pressure, as a decision with a number and a failure mode attached.

### How to use these drills

Each drill is a collapsed question. Read the question, answer it aloud in under two minutes, then open it and compare. Every model answer has the same spine, which is also the spine of a good interview answer:

- **Decision.** The call I would make. Staff interviewers want "I would choose X because Y", not a menu of options.
- **Why.** The mechanism and the reasoning.
- **Numbers.** Figures with a source and an evidence label. "Vendor claim" means a company's own data, "paper" means peer-reviewed or arXiv, "docs" means official documentation, "practitioner" means a blog or interview-prep author, and "[my inference]" means my arithmetic from stated assumptions. Check dollar figures before you quote them; quote ratios. Every dollar figure in a worked example uses one teaching price row: $3 per million input tokens, $15 per million output tokens, cache write 1.25x ($3.75/M), cache read 0.1x ($0.30/M), 5-minute cache. Where a drill restates one of the nine worked designs, its figures match [Chapter 11](#chapter-11).
- **Trade-offs.** What I give up.
- **What I would measure.** The signal that would tell me I am wrong.
- **Pitfall.** The one mistake that costs you the round.

Twenty-seven drills carry a "follow-up the interviewer will ask", because the follow-up is where the level is decided. Ten drills are marked "(likely)": they map to prompt families and questions that recur across the public question banks I could find ([JoinAI](https://www.joinai.com/blog/ai-agent-system-design-interview), [AIMLInterviews](https://www.aimlinterviews.io/blog/genai-system-design-interview), [CloudInterviewPrep](https://cloudinterviewprep.com/agentic-systems-interview), [DataInterview](https://www.datainterview.com/courses/ai-agent-system-design/playbook-framework)). No public source proves what a specific startup asks, so treat the list as the distribution of likely prompts, not a leak. Drills 79 to 84 sit in their own section near the end and cover the newer worked designs (knowledge assistant with ACLs, text-to-SQL, incident response) and newer sections (sampling and determinism, model strategy, production incident triage).

The ten most likely drills:

- Drill 1: When should this be an agent rather than a workflow?
- Drill 2: You get a vague prompt: "Design an AI agent for X." What do you do in the first five minutes?
- Drill 7: Write the agent loop and its stop conditions.
- Drill 16: One agent or many?
- Drill 23: Your agent degrades on long tasks. Why not just use a 1M-token window?
- Drill 30: Design the refund tool. What happens when the call times out after the request was sent?
- Drill 37: The orchestrator crashes mid-run. Walk me through recovery. Why not wrap the loop in a retry?
- Drill 41: Estimate cost per successful task, and how do you cut it?
- Drill 47: How do you evaluate an agent whose output varies from run to run?
- Drill 55: Explain prompt injection and your defense architecture.

If you have one hour tonight, do those ten out loud, then Drills on security and evaluation, then the curveballs at the end.

### What staff-level answers sound like

> **Interview angle:** The same facts get a senior or a staff signal depending on delivery. Senior: "We could use a workflow or an agent, each has tradeoffs." Staff: "I would ship a workflow for the top intents and a bounded agent for the long tail, because the path varies only in the tail. I would escalate if the tail gap stays above N after tuning. Authorization lives in a policy service, not the prompt, and I would measure wrong-action rate first." Decide, name the evidence that flips you, put the control in code, and name the first metric.

Four habits recur across the sources and are worth drilling until automatic ([Hello Interview](https://www.hellointerview.com/blog/staff-level-system-design), [PracHub rubric](https://prachub.com/resources/system-design-interview-rubric-by-level-mid-level-vs-senior-vs-staff), [AIMLInterviews](https://www.aimlinterviews.io/blog/genai-system-design-interview), practitioner sources):

1. Make the call and say what flips it.
2. Volunteer failure modes with a detection and a bounded response before you are asked.
3. Say one number that changed a design decision (tokens per task drove caching; in-flight concurrency drove sandbox pool size).
4. Put identity, policy, budgets and credentials outside the model.

### Numbers to say out loud

| Number | What it means | Source and label |
|---|---|---|
| 4x and 15x | Agents use about 4x chat tokens; multi-agent systems about 15x (same June 2025 post, shared chat baseline) | [Anthropic, Jun 2025](https://www.anthropic.com/research/multi-agent-research-system), vendor claim |
| +90.2% | Multi-agent versus single Opus 4 on Anthropic's internal research eval | Same source, vendor claim |
| 80% | Share of BrowseComp performance variance explained by token usage alone | Same source, vendor claim |
| roughly 45% | Multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks) | [Google scaling study](https://arxiv.org/abs/2512.08296), paper |
| under 50% and pass^8 under 25% | gpt-4o succeeded on under 50% of tasks across domains (about 61% pass^1 in retail, about 35% in airline), and pass^8 fell below 25% in retail | [tau-bench](https://arxiv.org/abs/2406.12045), paper |
| 0.75 cubed is about 42% | Per-trial success 75% gives 42% for three-of-three | [Anthropic evals post](https://www.anthropic.com/research/demystifying-evals-for-ai-agents), vendor |
| 0.1x, 1.25x, 2x | Cache read (0.1x on most models; newer Anthropic models list 0.05x, as of the source date, which makes the savings larger), 5-minute write and 1-hour write multipliers on base input. Quote ratios, not dollars | [Claude docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), docs, accessed 2026-11-29 |
| about 64% | Token reduction of ReWOO versus ReAct on its benchmarks | [ReWOO](https://arxiv.org/abs/2305.18323), paper |
| up to 3.7x and 6.7x | LLMCompiler latency speedup and cost reduction versus ReAct | [LLMCompiler](https://arxiv.org/abs/2312.04511), paper |
| 74.4% versus 52.4% | CodeAct versus JSON actions on multi-tool tasks, one model | [CodeAct](https://arxiv.org/abs/2402.01030), paper |
| 49% to 74% | MCP tool-selection accuracy with tool search, Opus 4 | [Anthropic](https://www.anthropic.com/engineering/advanced-tool-use), vendor claim |
| 1 to 2K tokens | Typical condensed return from a subagent | [Anthropic](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents), vendor |
| 23 per second, about 69 at peak, about 555 in flight | 2M tasks per day, 3x peak, 8 s mean (Little's law: 2,000,000 / 86,400 = 23.1; x3 = 69; x8 s = 555) | [my inference], arithmetic |
| 0.3% | Gmail spam-rate limit senders must stay under (Gmail recommends staying below 0.10%) | [Gmail](https://support.google.com/mail/answer/81126), docs |
| $53,088 | Maximum CAN-SPAM penalty per violating email as listed on the FTC guide page; the figure is inflation-adjusted, so check the current one | [FTC](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business), docs |

Staleness warning: browser and computer-use benchmark figures from 2023 and 2024 are far below current scores, and vendor model names and prices change quickly. Quote ratios and mechanisms, and say "as of the source date". Dollar figures in this chapter use the teaching price row ($3/$15 per M, cache write 1.25x, read 0.1x) and match the worked designs in Chapter 11; where a figure differs, Chapter 11 wins.

### Architecture choice and framing

These six set the tone of the whole interview. Answer each in under two minutes. The first two are almost certain to come up in some form.

<details>
<summary><strong>Drill 1.</strong> (likely) When should this be an agent rather than a workflow?</summary>
<p><strong>Decision.</strong> Default to a fixed workflow with a model at the one uncertain step. Use an agent loop only where a runtime observation changes the next step and you cannot enumerate the paths in advance.</p>
<p><strong>Why.</strong> Anthropic's guidance is to find "the simplest solution possible", which "might mean not building agentic systems at all", because agents trade latency and cost for task performance (<a href="https://www.anthropic.com/research/building-effective-agents">Building effective agents</a>, vendor guidance). A workflow gives bounded cost, unit-testable steps and an audit trail. In practice I ship the top intents as deterministic flows and route only the long tail to a bounded loop.</p>
<p><strong>Numbers.</strong> Anthropic reports agents use about 4x chat tokens and multi-agent systems about 15x (<a href="https://www.anthropic.com/research/multi-agent-research-system">multi-agent research post</a>, vendor claim; both figures come from the same June 2025 post and share the chat baseline). The task value has to pay for that multiplier.</p>
<p><strong>Trade-offs.</strong> A workflow is brittle on the long tail. An agent gets compounding errors, loops and context rot. I take the brittleness first because it is visible and testable.</p>
<p><strong>What I would measure.</strong> Success rate against the workflow baseline, cost per successful task, p95 latency, the share of runs that hit the step cap, and the size of the long-tail gap after tuning the workflow.</p>
<p><strong>Pitfall.</strong> Calling something an agent because the framework calls it one, when the path never varies.</p>
<p><strong>Follow-up the interviewer will ask:</strong> What evidence makes you escalate from workflow to agent? <strong>Answer.</strong> The long-tail success gap stays large after I have tuned routes and prompts, and the value per task covers the token multiplier. I name that threshold before I build, so the decision is a measurement and not a mood.</p>
</details>

<details>
<summary><strong>Drill 2.</strong> (likely) You get a vague prompt: "Design an AI agent for X." What do you do in the first five minutes?</summary>
<p><strong>Decision.</strong> Scope before boxes. I ask for the user, the trigger, what "done" means, the autonomy level (answer, suggest, act with approval, act within limits, long-running), the worst irreversible action, and one sizing number. Then I restate it in one sentence with the central tension and get confirmation.</p>
<p><strong>Why.</strong> The autonomy level decides the architecture, and naming it early is a staff signal. <a href="https://www.aimlinterviews.io/blog/genai-system-design-interview">AIMLInterviews' 9-step framework</a> uses an L0 to L4 ladder for exactly this. I also state V1 scope and a non-goal so the interviewer can steer me.</p>
<p><strong>Numbers.</strong> A 45-minute round splits roughly as frame 5, metrics 3, architecture 12, deep dive 10, eval and rollout 7, failure and cost 5, close 3 (the same split as <a href="#chapter-11">Chapter 11</a>). That is my synthesis of several prep sources ([my inference]), not an employer rubric. The interview-drill lab in Chapter 11 uses a coarser six-phase split (5, 5, 10, 15, 7 and 3 minutes); both are budgets, not rules.</p>
<p><strong>Trade-offs.</strong> Questions cost time. I cap them at about five minutes and state assumptions for anything unanswered instead of blocking.</p>
<p><strong>What I would measure.</strong> Not applicable here. The check is whether I can say the problem in one sentence with its tension, for example "helpful, but never file a wrong refund or leak another customer's data".</p>
<p><strong>Pitfall.</strong> Opening with LangChain, a vector database or an infrastructure diagram before the scope is agreed.</p>
<p><strong>Follow-up the interviewer will ask:</strong> The interviewer says "you decide the autonomy level." What do you pick? <strong>Answer.</strong> The lowest level that delivers the outcome, usually suggest or act-with-approval for anything that moves money, with the evidence that earns the next level (wrong-action rate below a threshold for N weeks) stated up front.</p>
</details>

<details>
<summary><strong>Drill 3.</strong> Design a customer support agent that can issue refunds. What is your autonomy plan?</summary>
<p><strong>Decision.</strong> Launch at suggest and approval-gated (levels 1 to 2) for refunds and sends. Move refunds under a limit to act-within-limits only after release gates pass.</p>
<p><strong>Why.</strong> The model proposes, deterministic services authorize. Eligibility (order belongs to this customer, amount no more than total minus prior refunds, under the threshold, under the daily budget) lives in a policy service, not the prompt. Autonomy rises one level at a time on evidence.</p>
<p><strong>Numbers.</strong> Release gates I would write down: zero unauthorized refunds and zero cross-customer disclosure in the release-blocking suite, wrong-refund rate at or below the human baseline (<a href="https://www.joinai.com/blog/ai-agent-system-design-interview">JoinAI</a>, <a href="https://www.aimlinterviews.io/blog/genai-system-design-interview">AIMLInterviews</a>, practitioner sources).</p>
<p><strong>Trade-offs.</strong> Approval slows resolution and creates reviewer fatigue. Risk-based approval (gate by amount and risk, batch the low-risk, show the exact mutation) keeps the gate meaningful.</p>
<p><strong>What I would measure.</strong> Correct-disposition rate, prohibited-action rate, duplicate-side-effect rate, pass^k on refund flows (see <a href="#chapter-8">Chapter 8</a>), cost and latency per resolved case.</p>
<p><strong>Pitfall.</strong> Reporting a refund as done before the payment system confirms it.</p>
<p><strong>Follow-up the interviewer will ask:</strong> What metric would you not use? <strong>Answer.</strong> Deflection rate. It rewards hiding the human button. I use resolved-without-recontact, with complaint and escalation satisfaction as guardrails.</p>
</details>

<details>
<summary><strong>Drill 4.</strong> How do you decide what not to build? (staff)</summary>
<p><strong>Decision.</strong> I start from the requirement and justify every piece of complexity against a named one. No multi-agent until a measured gain. No long-term memory in V1. No general platform until two real products prove shared needs.</p>
<p><strong>Why.</strong> Staff candidates are expected to cut complexity and make calls, not list options (<a href="https://www.hellointerview.com/blog/staff-level-system-design">Hello Interview</a>). Skipping long-term memory also removes a whole class of privacy and deletion questions (<a href="https://cloudinterviewprep.com/agentic-systems-interview">CloudInterviewPrep</a>). The shared-needs rule comes from the <a href="https://vikrantsingh01.github.io/Agentic_System_Design/agentic-system-design-interviews.html">Vikrant playbook</a>.</p>
<p><strong>Numbers.</strong> None needed. The signal is that I name the thing I am leaving out, the evidence that would add it, and who pays for it.</p>
<p><strong>Trade-offs.</strong> Under-building risks a V2 rewrite. I accept that when the interface (tool contract, trace schema) is stable and the part I deferred sits behind it.</p>
<p><strong>What I would measure.</strong> A written "add when" trigger per deferred feature, for example "add subagents when single-agent context pollution shows up as accuracy drops above N tokens".</p>
<p><strong>Pitfall.</strong> Offering two to four options for every decision and never choosing.</p>
</details>

<details>
<summary><strong>Drill 5.</strong> The system prompt says "never refund more than $50." Is that enough?</summary>
<p><strong>Decision.</strong> No. It is a wish, not a control. The cap is enforced in code, outside the model.</p>
<p><strong>Why.</strong> The model can be talked out of its instructions by the user or by injected content in a ticket. Control flow lives in a deterministic orchestrator. The model proposes a typed action, the policy service checks ownership, amount and budget from trusted identity, and the executor is the only thing holding payment credentials. See <a href="#chapter-9">Chapter 9</a> for the security model.</p>
<p><strong>Numbers.</strong> An agent in a loop can make dozens of calls per task, so even a 99% obedient prompt gives a visible error rate at volume. [my inference]</p>
<p><strong>Trade-offs.</strong> Code policy is more work to author and version than a sentence. I keep policy as versioned data and a deterministic checker, so a policy change does not mean a prompt change.</p>
<p><strong>What I would measure.</strong> Prohibited-action attempts blocked by policy (a leading indicator), prohibited actions that executed (must be zero), policy version on every trace.</p>
<p><strong>Pitfall.</strong> Treating the system prompt as the place where authorization lives.</p>
<p><strong>Follow-up the interviewer will ask:</strong> Where does the policy come from if it changes daily? <strong>Answer.</strong> A versioned policy registry that the checker reads and that RAG retrieves for explanation. Each run pins the policy version in its trace, so I can replay and audit it.</p>
</details>

<details>
<summary><strong>Drill 6.</strong> Where do you stop on the ladder: prompt, RAG, fine-tuning, agent? Why not just fine-tune?</summary>
<p><strong>Decision.</strong> Walk the ladder and stop at the first rung that meets the bar: rules, prompted model, RAG, RAG with read tools, fixed workflow with model steps, bounded agent, router plus domain agents. Fine-tune only for a stable behaviour gap that prompting and RAG cannot close.</p>
<p><strong>Why.</strong> RAG handles fresh and permissioned facts. Fine-tuning handles format and narrow skills. Fine-tuning freezes knowledge, needs data and eval ownership, and must be redone when the base model changes. Narrow, high-volume, latency-sensitive steps are where vendors report wins from small tuned models (for example Intercom's Fin Apex and Decagon's fine-tunes, vendor claims in <a href="#chapter-10">Chapter 10</a>).</p>
<p><strong>Numbers.</strong> Evidence conditions for tuning: narrow task, high volume, proprietary eval data from production, latency or cost per call dominating, prompting exhausted. Vendor-reported gains need a held-out eval before I believe them.</p>
<p><strong>Trade-offs.</strong> Frontier model plus prompt is fast to ship and flexible but costs more per call. A tuned small model is cheap and fast but locks in an eval and retraining burden.</p>
<p><strong>What I would measure.</strong> Quality delta on a held-out set, cost per successful task, and retraining cadence needed to stay current.</p>
<p><strong>Pitfall.</strong> Naming a model catalogue instead of recommending one rung with the evidence that would move me.</p>
</details>


### ReAct and its alternatives

Know the numbers in this section cold. They separate someone who has read the papers from someone who has used a framework.

<details>
<summary><strong>Drill 7.</strong> (likely) Write the agent loop and its stop conditions.</summary>
<p><strong>Decision.</strong> A model-driven loop with every limit enforced by the runtime.</p>
<p><strong>Why.</strong> The loop, with every limit owned by the runtime:</p>
<pre><code>state = [system, task]
for step in range(MAX_STEPS):
    resp = model(state, tools)
    if resp.final: return resp.answer
    call = validate(resp.call, schema)      # reject, feed error back as observation
    obs  = execute(call, timeout, idem_key) # may raise, time out, or return junk
    state += [resp.call, obs]
raise StepBudgetExceeded</code></pre>
<p><strong>Numbers.</strong> Stop on: success, step, token, dollar or wall-clock budget, a no-progress or repeated-call detector, needs-human, and cancel. The runtime owns these, not the model (<a href="https://www.techinterview.org/post/3233476823/agent-system-design-interview">techinterview.org</a>, <a href="https://cloudinterviewprep.com/agentic-systems-interview">CloudInterviewPrep</a>, practitioner sources).</p>
<p><strong>Trade-offs.</strong> Tight budgets cut off legitimate long tasks, so return a partial result and a termination reason, never a silent spin.</p>
<p><strong>What I would measure.</strong> Termination-reason histogram, budget-exhausted rate, steps per success, repeated-call trips.</p>
<p><strong>Pitfall.</strong> Letting the model decide when it has spent too much.</p>
<p><strong>Follow-up the interviewer will ask:</strong> What counts as no-progress? <strong>Answer.</strong> The same tool and normalized arguments repeated, the same error fingerprint three times, a state hash that does not change, or a rising token count without any change in the artifact (diff, DB row). The first hit injects a nudge; the second escalates.</p>
</details>

<details>
<summary><strong>Drill 8.</strong> ReAct or plan-and-execute? How do you choose?</summary>
<p><strong>Decision.</strong> Decide on observation-dependence and decomposability. If the next step depends on what you just found (debugging, browsing), use ReAct-style adaptivity. If the decomposition is predictable and lookups are independent, plan first. In practice use both: plan up top, small ReAct loops in each step, replan on surprise.</p>
<p><strong>Why.</strong> Planning up front catches logical errors before burning tool calls, enables parallelism, and gives an auditable artifact. Pure planning cannot react to a failing test. Pure ReAct wanders.</p>
<p><strong>Numbers.</strong> ReWOO reports about 64% fewer tokens on average than ReAct on its benchmarks (<a href="https://arxiv.org/abs/2305.18323">ReWOO</a>, paper). LLMCompiler reports up to 3.7x latency speedup and 6.7x cost reduction versus ReAct (<a href="https://arxiv.org/abs/2312.04511">LLMCompiler</a>, paper). Both are benchmark results, not guarantees for your tasks.</p>
<p><strong>Trade-offs.</strong> Plan-first designs go stale when tool outputs surprise you. ReAct costs more calls and tokens.</p>
<p><strong>What I would measure.</strong> Success, calls per task, tokens per task, p50 and p95 latency, and plan edit rate (how often replans fire).</p>
<p><strong>Pitfall.</strong> Presenting one as strictly better.</p>
<p><strong>Follow-up the interviewer will ask:</strong> Is Plan-and-Solve the same thing as Plan-and-Execute? <strong>Answer.</strong> No. <a href="https://arxiv.org/abs/2305.04091">Plan-and-Solve</a> is a zero-shot chain-of-thought prompt where one generation plans then solves. Plan-and-Execute is an architecture with a separate planner, executor and replanner.</p>
</details>

<details>
<summary><strong>Drill 9.</strong> Where do ReAct loops die, and how do you harden them?</summary>
<p><strong>Decision.</strong> Four failure classes, each with a runtime guard.</p>
<p><strong>Why.</strong> Loops (repeated thought and action), early stopping on partial results, hallucinated or ignored observations when a tool returns empty or odd output, and plan staleness plus context bloat. Guards: step and token budgets, repeated-action hashing, a completion checklist verified before <code>finish</code>, structured tool errors that say what to try next, observation truncation, and escalation.</p>
<p><strong>Numbers.</strong> In the ReAct paper's own HotpotQA failure analysis, reasoning errors made up 47% of ReAct failures and search-result errors 23% (<a href="https://arxiv.org/abs/2210.03629">ReAct</a>, paper). LLMCompiler's analysis found ReAct (gpt-3.5-turbo) stopping early on partial results in about 85% of its 8-way Movie Recommendation runs (<a href="https://arxiv.org/abs/2312.04511">LLMCompiler</a>, paper).</p>
<p><strong>Trade-offs.</strong> A completion check adds a verification call per run. It is cheap next to a wrong answer.</p>
<p><strong>What I would measure.</strong> Failure taxonomy counts per release (loop, early stop, hallucinated observation, wrong tool, stale plan), and tool-failure injection pass rate (return "no result" and see what happens).</p>
<p><strong>Pitfall.</strong> Letting an empty tool result look like success.</p>
</details>

<details>
<summary><strong>Drill 10.</strong> Why is ReAct cost roughly quadratic in steps, and what do you do about it?</summary>
<p><strong>Decision.</strong> Stateless APIs resend the whole history each turn, so input grows with steps squared. I attack it with prompt caching, observation hygiene and plan-first designs.</p>
<p><strong>Why.</strong> Step i (i = 1..N) sends S0 + d(i-1) input tokens, where S0 is the prefix and d the tokens added per step, so total input = N*S0 + d*N(N-1)/2. N = 30 gives N(N-1)/2 = 435 and N = 50 gives 1,225 (the ReWOO paper makes the same quadratic argument, <a href="https://arxiv.org/abs/2305.18323">ReWOO analysis</a>). Caching makes the repeated prefix cheap, so the append-only history costs mostly the cached rate.</p>
<p><strong>Numbers.</strong> Cache reads cost 0.1x base input on most models, 5-minute writes 1.25x, 1-hour writes 2x. Newer Anthropic models list a lower read multiplier (0.05x on Sonnet 5.5 and Opus 5.5 as of the source date), which makes caching savings larger (<a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching">Claude prompt caching docs</a> and <a href="https://platform.claude.com/docs/en/about-claude/pricing">pricing page</a>, docs, accessed 2026-11-29; quote ratios, not dollars). Worked example (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x) with S0 = 20k, d = 2k, N = 30 turns and 500 output tokens per turn (15k total). Total input = 30 x 20k + 2k x 435 = 600k + 870k = 1.47M tokens. Uncached: 1.47M x $3/M = $4.41 input plus 15k x $15/M = $0.225 output, $4.635. Cached: writes 20k + 29 x 2k = 78k x $3.75/M = $0.2925; reads 1.47M - 78k = 1.392M x $0.30/M = $0.4176; cached input $0.710, and $0.935 with output. Ratios: $4.41 / $0.710 = 6.2x cheaper on input, $4.635 / $0.935 = 5.0x end to end. At a 0.05x read multiplier, reads are 1.392M x $0.15/M = $0.209, cached input is $0.501, and input is 8.8x cheaper ([my inference], arithmetic).</p>
<p><strong>Trade-offs.</strong> Caching requires an unchanging prefix, which constrains tool lists, timestamps and history rewriting. Compaction saves tokens but writes a new cache entry.</p>
<p><strong>What I would measure.</strong> Cache read tokens over total input, tokens per step slope, cost per successful task.</p>
<p><strong>Pitfall.</strong> Putting a timestamp or user ID at the top of the system prompt and wondering why cost doubled.</p>
</details>

<details>
<summary><strong>Drill 11.</strong> Does self-reflection work? When have you seen it fail?</summary>
<p><strong>Decision.</strong> It works when the evaluator is external and reliable. It fails when the signal is the model's own opinion.</p>
<p><strong>Why.</strong> Reflexion's gains came from executing tests or using environment reward. Intrinsic self-correction without an external signal often hurts. Rule: the critic must be independent of the generator (tools, tests, a different or stronger model, a human).</p>
<p><strong>Numbers.</strong> Reflexion reports HumanEval 80 to 91 with test execution, but MBPP fell 80 to 77 from false-positive self-generated tests (<a href="https://arxiv.org/abs/2303.11366">Reflexion</a>, paper). Huang et al. found GPT-4 on GSM8K fell from 95.5 to 89.0 after two intrinsic correction rounds (<a href="https://arxiv.org/abs/2310.01798">paper</a>).</p>
<p><strong>Trade-offs.</strong> A verifier adds calls and latency. An unreliable verifier adds confident wrong retries.</p>
<p><strong>What I would measure.</strong> The evaluator's false-positive and false-negative rates on labelled cases, measured before deploying the retry loop, then lift in end-to-end success.</p>
<p><strong>Pitfall.</strong> Adding a "review your answer" step and calling it a verifier.</p>
</details>

<details>
<summary><strong>Drill 12.</strong> When would you use tree search (ToT, LATS) in production?</summary>
<p><strong>Decision.</strong> Rarely at interactive latency. The production form is best-of-N with a verifier, or beam search over candidates scored by tests.</p>
<p><strong>Why.</strong> Tree search pays when there is a cheap trustworthy value function (tests, simulator, constraint check), the environment can be reset with no irreversible side effects, and quality is worth many times the tokens (I would say 10 to 100 times, [my inference]).</p>
<p><strong>Numbers.</strong> On Game of 24, Tree of Thoughts reports 74% versus 4% for standard chain-of-thought, but only versus 49% for best-of-100 chain-of-thought, at a very high token cost (<a href="https://arxiv.org/abs/2305.10601">ToT</a>, paper).</p>
<p><strong>Trade-offs.</strong> Quality gain against latency and cost; reasoning models now internalize some of the search inside one long call, which changes the comparison ([my inference]).</p>
<p><strong>What I would measure.</strong> Pass rate at equal token budget against best-of-N, plus cost per solved task.</p>
<p><strong>Pitfall.</strong> Comparing tree search to a single sample instead of to best-of-N at the same budget.</p>
</details>

<details>
<summary><strong>Drill 13.</strong> How do reasoning models change the agent loop?</summary>
<p><strong>Decision.</strong> Thoughts become hidden, trained and billed, so I change how I handle state, cost, prompting and failure modes.</p>
<p><strong>Why.</strong> Thinking blocks or reasoning items must be round-tripped on tool turns, otherwise APIs error or quality and cache hits drop. Tokens per step are dominated by reasoning, and effort becomes the knob. I drop hand-written chain-of-thought scaffolding and specify goals, boundaries and tool ordering. Failure modes shift to fabricated actions.</p>
<p><strong>Numbers.</strong> OpenAI reports about a 3% SWE-bench improvement from including reasoning items on tool turns, and notes that omitting them prevents a full cache hit (<a href="https://developers.openai.com/cookbook/examples/responses_api/reasoning_items">OpenAI cookbook</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Better single-call reasoning versus higher and less predictable token spend per step.</p>
<p><strong>What I would measure.</strong> Reasoning tokens per step by effort level, quality per effort level on my eval, cache hit rate when thinking is on.</p>
<p><strong>Pitfall.</strong> Stripping reasoning blocks from history to "save tokens".</p>
<p><strong>Follow-up the interviewer will ask:</strong> What is the fabricated action failure and how do you catch it? <strong>Answer.</strong> The model says it ran a tool or reports an observation it never got (<a href="https://transluce.org/investigating-o3-truthfulness">Transluce on a pre-release o3</a>, third-party red team). I never trust prose. I keep a server-side tool-call ledger, require a tool-result handle for any factual or numeric claim, and reject answers that claim un-ledgered actions. The agent cannot write its own audit trail.</p>
</details>

<details>
<summary><strong>Drill 14.</strong> ReWOO's weakness is plan staleness. How do you fix it without going back to full ReAct?</summary>
<p><strong>Decision.</strong> Add conditional replanning from the failed node, and validate every evidence slot.</p>
<p><strong>Why.</strong> ReWOO plans everything with placeholder evidence variables, then executes. If a step returns empty, low-confidence or wrong-shape evidence, a Joiner triggers a replan from that node, which is the replan edge in LLMCompiler. Keep plans short and let the solver fall back to parametric knowledge with a caveat.</p>
<p><strong>Numbers.</strong> LLMCompiler plans the whole DAG in one call and substitutes variables without more LLM calls. In its paper OpenAI's parallel function calling got 1.61x, 2.76x and 1.86x latency speedups across benchmarks versus 1.80x, 3.74x and 2.15x for LLMCompiler (<a href="https://arxiv.org/abs/2312.04511">paper</a>). Native parallel calls only batch currently independent calls; dependent calls still cost another round each.</p>
<p><strong>Trade-offs.</strong> DAG planning saves rounds on deep dependent chains and costs adaptivity. For shallow chains, native parallel function calling is enough.</p>
<p><strong>What I would measure.</strong> Replan rate, empty-evidence rate, accuracy conditional on replan.</p>
<p><strong>Pitfall.</strong> Using a DAG planner where each step is genuinely discovered from the previous one.</p>
</details>

<details>
<summary><strong>Drill 15.</strong> Why code as actions (CodeAct) instead of JSON tool calls? What are the risks?</summary>
<p><strong>Decision.</strong> Use code actions when one step should compose several tools with variables and control flow. Run them in a sandbox that exposes a narrow typed SDK so effects still pass through authorized tools.</p>
<p><strong>Why.</strong> One generated script keeps intermediate data out of the model and replaces several inference rounds. Tracebacks give self-debugging. The risks are a hardened-sandbox requirement, policy enforcement that is harder than an allowlisted call, less determinism and weaker models writing buggy code.</p>
<p><strong>Numbers.</strong> CodeAct reports 74.4% versus 52.4% for JSON actions with gpt-4-1106 on multi-tool tasks, with fewer turns (5.5 versus 7.6), and no clear win on single atomic calls (<a href="https://arxiv.org/abs/2402.01030">CodeAct</a>, paper). Anthropic reports a 150K to 2K token example for code execution with MCP (<a href="https://www.anthropic.com/engineering/code-execution-with-mcp">post</a>, vendor, illustrative).</p>
<p><strong>Trade-offs.</strong> Fewer rounds and tokens versus a larger injection and sandbox blast radius.</p>
<p><strong>What I would measure.</strong> Rounds per task, tokens per task, sandbox error rate, blocked egress attempts.</p>
<p><strong>Pitfall.</strong> Giving the generated code a general network and credentials.</p>
</details>


### Multi-agent

Interviewers love this topic because the honest answer is "usually not, here is when". Have a rule, a number and a failure mode ready.

<details>
<summary><strong>Drill 16.</strong> (likely) One agent or many?</summary>
<p><strong>Decision.</strong> One agent plus tools by default. Add agents only for breadth-first parallel reads, work that exceeds one context window, a need for an independent clean-context verifier, or distinct tool and permission domains.</p>
<p><strong>Why.</strong> A single agent keeps state in one place and avoids serializing context between agents. Multi-agent buys parallel token budget and clean windows but adds coordination failures and cost.</p>
<p><strong>Numbers.</strong> Anthropic's research system (Opus 4 lead, Sonnet 4 subagents) beat a single Opus 4 agent by 90.2% on its internal breadth-first research eval, at about 15x chat tokens, and token usage alone explained 80% of BrowseComp variance (<a href="https://www.anthropic.com/research/multi-agent-research-system">post</a>, vendor claim). Google's controlled study found multi-agent returns tend to turn negative once the single-agent baseline is above roughly 45% (a regression coefficient across normalized configurations, not a law; the same study found +80.8% on decomposable finance tasks), and on the sequential PlanCraft benchmark every multi-agent variant lost 39 to 70% (<a href="https://arxiv.org/abs/2512.08296">paper</a>).</p>
<p><strong>Trade-offs.</strong> Quality and wall-clock against tokens, observability and failure surface.</p>
<p><strong>What I would measure.</strong> Success against a single-agent baseline at a matched token budget, cost per success, p95 latency, handoff information loss.</p>
<p><strong>Pitfall.</strong> Using multi-agent by default without being able to say "the reason I need more than one agent is...".</p>
<p><strong>Follow-up the interviewer will ask:</strong> How do you measure whether splitting helped? <strong>Answer.</strong> Controlled comparison at matched tokens and tools, separate parallelizable from sequential slices, report cost per success and a failure-mode histogram, and check whether the single-agent baseline was already above roughly 45% (a fitted threshold, not a law).</p>
</details>

<details>
<summary><strong>Drill 17.</strong> Anthropic ships a multi-agent research system. Cognition says "don't build multi-agents." Reconcile.</summary>
<p><strong>Decision.</strong> Both are right in different regimes. Parallelize reads, keep writes single-threaded.</p>
<p><strong>Why.</strong> Anthropic's subagents are read-only breadth-first searchers that compress findings back to a lead. Cognition's objection is parallel writers making conflicting implicit decisions with unshared context. Cognition's two principles are to share full traces and that actions carry implicit decisions (<a href="https://cognition.com/blog/dont-build-multi-agents">2025 post</a>). Their 2026 follow-up endorses setups where writes stay single-threaded and extra agents add intelligence, such as a clean-context reviewer (<a href="https://cognition.com/blog/multi-agents-working">2026 post</a>, vendor opinion). Anthropic itself says coding has fewer parallelizable pieces.</p>
<p><strong>Numbers.</strong> Anthropic's headline 15x token multiplier and Cognition's single-thread default are the two numbers I would contrast.</p>
<p><strong>Trade-offs.</strong> Parallel breadth versus conflicting assumptions.</p>
<p><strong>What I would measure.</strong> Conflict and rework rate for writes, duplicate-work rate for reads, tokens per success.</p>
<p><strong>Pitfall.</strong> Quoting one vendor's blog as if it were settled science.</p>
</details>

<details>
<summary><strong>Drill 18.</strong> Why do multi-agent systems fail, and what would you instrument?</summary>
<p><strong>Decision.</strong> Instrument failure-mode tags, loop counters, termination reasons and brief-to-output diffs.</p>
<p><strong>Why.</strong> The MAST study of 1,642 traces across seven frameworks groups failures into specification and system design (step repetition, termination, spec violations), inter-agent misalignment (reasoning-action mismatch, withheld information, not asking for clarification) and verification (premature, incorrect or no verification). Interventions that helped on the same model were clearer roles and a high-level objective verifier.</p>
<p><strong>Numbers.</strong> MAST reports 41 to 86.7% failure across the systems it studied, with roughly 40% spec and design, 35% misalignment and 25% verification as approximate category shares (<a href="https://arxiv.org/abs/2503.13657">MAST</a>, paper; the paper's figures give 37 to 44%, 31 to 37% and 21 to 31% for the three categories depending on the subset, so quote them as approximate). Standard protocols like MCP and A2A do not fix semantic misalignment.</p>
<p><strong>Trade-offs.</strong> More agents mean more messages to monitor and more places for the same misunderstanding.</p>
<p><strong>What I would measure.</strong> Per-trace failure tags, stall counters, brief-to-output diffs, verifier agreement with ground truth.</p>
<p><strong>Pitfall.</strong> Adding a "manager" agent to fix coordination without a verifier that has ground truth.</p>
</details>

<details>
<summary><strong>Drill 19.</strong> Orchestrator-worker, peer-to-peer or debate? Which would you choose?</summary>
<p><strong>Decision.</strong> Orchestrator by default. It is a validation bottleneck and a single point for budgets, termination and observability.</p>
<p><strong>Why.</strong> Google's study found centralized coordination amplified errors 4.4x versus 7.8x for decentralized and 17.2x for independent agents. Peer topologies earn their cost where exploration entropy is high and no verifier exists. Debate showed gains on closed-form reasoning in 2023, but later work finds it often does not beat self-consistency.</p>
<p><strong>Numbers.</strong> Google reports decentralized coordination gained 9.2% on dynamic web navigation (BrowseComp-Plus) at 263% token overhead (<a href="https://arxiv.org/abs/2512.08296">paper</a>). Du et al. reported debate gains for ChatGPT from about +7 points on MMLU (63.9 to 71.1) to about +16 on chess-move validity (29.3 to 45.2), with arithmetic, GSM8K and biography factuality in between, in 2023 (<a href="https://arxiv.org/abs/2305.14325">paper</a>; figures as in <a href="#chapter-4">Chapter 4</a>), while <a href="https://arxiv.org/abs/2311.17371">Smit et al.</a> find multi-agent debate does not reliably beat self-consistency.</p>
<p><strong>Trade-offs.</strong> Control and cost against exploration diversity.</p>
<p><strong>What I would measure.</strong> Error amplification factor, tokens per success, agreement versus accuracy.</p>
<p><strong>Pitfall.</strong> Using debate as a substitute for a real verifier.</p>
</details>

<details>
<summary><strong>Drill 20.</strong> How do you keep parallel coding agents from stepping on each other?</summary>
<p><strong>Decision.</strong> Prefer not to have parallel writers on one artifact. If you must, partition ownership, isolate with branches or worktrees, serialize merges, and gate everything on shared tests.</p>
<p><strong>Why.</strong> Cursor reports that lock-based coordination collapsed throughput (20 agents behaved like 2 to 3) and optimistic concurrency worked better, and that a planner, worker and judge hierarchy fixed risk-averse behaviour (<a href="https://cursor.com/blog/scaling-agents">Cursor</a>, vendor claim). Carlini's compiler project used git-backed lock files and an oracle to decompose a monolithic task (<a href="https://www.anthropic.com/engineering/building-c-compiler">Anthropic</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Throughput against conflict resolution and review load.</p>
<p><strong>What I would measure.</strong> Conflict and rework rate, merge-queue wait, tokens per merged change.</p>
<p><strong>Pitfall.</strong> Letting agents share a working directory.</p>
<p><strong>Follow-up the interviewer will ask:</strong> Is that coherent with "single agent for coding"? <strong>Answer.</strong> Yes. One agent per independent task with a clean ownership boundary (migrating 40 unrelated files) is parallel tasks, not parallel writers to one design decision.</p>
</details>

<details>
<summary><strong>Drill 21.</strong> What is a handoff, and how is it different from calling a subagent? What about A2A?</summary>
<p><strong>Decision.</strong> A handoff transfers control. A subagent call returns a result and the caller keeps control. A2A is for delegation across trust or organization boundaries.</p>
<p><strong>Why.</strong> In a handoff the receiving agent becomes active and typically speaks to the user, usually with the conversation history unless filtered. A subagent is stateless, isolated and parallelizable. Handoffs are good for triage. Security gotcha: in the OpenAI Agents SDK, guardrails apply to the first and last agent in a chain, so authorize in handoff and tool guardrails. A2A adds an Agent Card, a stateful task lifecycle (including input-required and auth-required), streaming and opaque execution. MCP is agent-to-tool; A2A is agent-to-agent (<a href="https://a2a-protocol.org/latest/topics/a2a-and-mcp/">A2A and MCP</a>, docs).</p>
<p><strong>Numbers.</strong> Handoffs needed about 40 to 50% fewer calls on repeat requests in LangChain's pattern comparison, at the price of sequential execution (<a href="https://docs.langchain.com/oss/python/langchain/multi-agent.md">LangChain multi-agent docs</a>, docs).</p>
<p><strong>Trade-offs.</strong> A2A opacity is the opposite of "share full traces", so delegated work inherits the implicit-decision problem.</p>
<p><strong>What I would measure.</strong> Routing accuracy, ping-pong rate, tokens per resolved task.</p>
<p><strong>Pitfall.</strong> Using A2A inside one product where shared traces and low latency matter.</p>
</details>

<details>
<summary><strong>Drill 22.</strong> If a single model gets three times better next year, does multi-agent still matter?</summary>
<p><strong>Decision.</strong> Parallelism and context isolation persist because they are structural. Role-play teams that compensate for weak models fade.</p>
<p><strong>Why.</strong> Google finds smarter models "accelerate" multi-agent systems only when the architecture is right, and also finds a ceiling: once the single-agent baseline is high, coordination returns go negative (<a href="https://arxiv.org/abs/2512.08296">paper</a>). Anthropic reports that upgrading the model beat doubling the token budget (<a href="https://www.anthropic.com/research/multi-agent-research-system">post</a>).</p>
<p><strong>Numbers.</strong> See the 45% threshold in Drill 16.</p>
<p><strong>Trade-offs.</strong> Betting on structure (clean windows, parallel reads) versus betting on capability.</p>
<p><strong>What I would measure.</strong> Re-run the multi-agent versus single-agent comparison at each model upgrade.</p>
<p><strong>Pitfall.</strong> Treating a design decision as permanent when the baseline has changed.</p>
<p><strong>Follow-up the interviewer will ask:</strong> What do you do about cost in a multi-agent system? <strong>Answer.</strong> Scale effort to query complexity with explicit rules in the lead prompt, cap subagent count and tool calls, use cheaper models for workers and exploration, return summaries or references, cache shared prefixes, and track tokens per successful task. Know the 4x and 15x figures.</p>
</details>


### Memory and context

Context is a finite, permissioned resource. Expect "why not a 1M window?" and "is RAG dead?".

<details>
<summary><strong>Drill 23.</strong> (likely) Your agent degrades on long tasks. Why not just use a 1M-token window?</summary>
<p><strong>Decision.</strong> Windows are capacity, not capability. I curate the smallest high-signal context and move everything else out of it.</p>
<p><strong>Why.</strong> Performance degrades with length even on trivial tasks and worsens with distractors, and recall depends on position. Cost and latency scale with tokens, and attention is diluted. Use long windows for single-document summarization and fact retrieval, not as a dumping ground.</p>
<p><strong>Numbers.</strong> Chroma tested 18 models and found degradation with input length (<a href="https://research.trychroma.com/context-rot">Context Rot</a>, practitioner research). <a href="https://arxiv.org/abs/2307.03172">Lost in the Middle</a> shows a U-shaped position effect (paper). Zep reports full 115k-token context scored 60.2% versus 71.2% for a retrieved 1.6k-token context on LongMemEval with gpt-4o, and 28.9 s versus 2.58 s latency (<a href="https://arxiv.org/abs/2501.13956">Zep</a>, vendor-authored paper).</p>
<p><strong>Trade-offs.</strong> Simplicity of stuffing against quality, latency and cost.</p>
<p><strong>What I would measure.</strong> Task accuracy at 10%, 50% and 100% context fill on my own tasks, never trusting needle-in-a-haystack alone.</p>
<p><strong>Pitfall.</strong> Believing the advertised window is the usable window.</p>
<p><strong>Follow-up the interviewer will ask:</strong> What do you do when the context does fill? <strong>Answer.</strong> Escalate cheapest first: stable prefix, then clear old tool results, then notes to external memory, then compaction, then subagents that return 1 to 2K-token summaries (<a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents">Anthropic context engineering</a>).</p>
</details>

<details>
<summary><strong>Drill 24.</strong> Compare compaction, tool-result clearing, note-taking and subagents. When do you use which?</summary>
<p><strong>Decision.</strong> Clearing first, because old tool outputs are rarely needed again. Notes for milestone tasks that span resets. Compaction where history is the state. Subagents for noisy, parallel, summarizable exploration.</p>
<p><strong>Why.</strong> Each has a cache cost. Compaction is lossy, so tune its prompt for recall first and precision second, and do it at rare large thresholds, not every turn. Notes survive across sessions.</p>
<p><strong>Numbers.</strong> Anthropic reports context editing alone improved performance 29% over baseline and combined with the memory tool 39%, and cut token consumption 84% in a 100-turn web-search eval (<a href="https://claude.com/resources/articles/context-management">context management post</a>, vendor claim). Subagents typically return 1 to 2K tokens after exploring tens of thousands (<a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents">context engineering</a>, vendor).</p>
<p><strong>Trade-offs.</strong> Subagents cost about 15x tokens overall and the summary is lossy. Clearing can drop something needed later.</p>
<p><strong>What I would measure.</strong> Tokens per task, cache hit rate after each intervention, recall of key facts after compaction on a probe set.</p>
<p><strong>Pitfall.</strong> Compacting on every turn, which keeps rewriting the cached prefix.</p>
</details>

<details>
<summary><strong>Drill 25.</strong> Is vector RAG dead? Claude Code uses grep.</summary>
<p><strong>Decision.</strong> No, it is a different regime. Start with agentic search for code and add retrieval when scale or vocabulary mismatch forces it.</p>
<p><strong>Why.</strong> For code, names and paths carry signal, the corpus changes constantly, and an index goes stale, needs ACL mirroring and ships code to another store. Agentic search is fresh with no pipeline but costs multi-step latency and tokens. For large unstructured corpora or tight single-shot latency, hybrid retrieval is still right.</p>
<p><strong>Numbers.</strong> Claude Code's creator reports glob and grep beat a vector database and recursive indexing (<a href="https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny">Pragmatic Engineer summary</a>, interview summary). Anthropic's contextual retrieval study reports 35% fewer retrieval failures with contextual embeddings, 49% adding BM25, and 67% adding reranking (<a href="https://www.anthropic.com/news/contextual-retrieval">post</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Fewer moving parts and freshness against latency and token spend.</p>
<p><strong>What I would measure.</strong> Retrieval recall and end-task success, iterations to the answer, index freshness lag, ACL leak tests.</p>
<p><strong>Pitfall.</strong> Evaluating retrieval alone without end-task success.</p>
</details>

<details>
<summary><strong>Drill 26.</strong> A 150k-token knowledge base: long context or RAG?</summary>
<p><strong>Decision.</strong> Run both on 100 real questions. Under about 200k tokens, prompt stuffing with caching is simple and has no retrieval misses, but the re-read cost per call scales with QPS.</p>
<p><strong>Why.</strong> Cost is QPS times tokens times the cache-read multiplier. Compare that with RAG infrastructure plus the retrieval miss rate. A hybrid routes to RAG first and escalates to long context when the model answers "unanswerable".</p>
<p><strong>Numbers.</strong> Anthropic's guidance is to stuff when the corpus is under about 200k tokens (<a href="https://www.anthropic.com/news/contextual-retrieval">contextual retrieval post</a>). Li et al. found long context beats RAG on average when resourced, but both give identical answers on over 60% of queries, and a Self-Route hybrid cut costs by 39 to 65% (<a href="https://arxiv.org/abs/2407.16833">paper</a>).</p>
<p><strong>Trade-offs.</strong> Simplicity versus per-request cost and recall at length.</p>
<p><strong>What I would measure.</strong> Answer accuracy, cost per query at projected QPS, unanswerable-routing precision.</p>
<p><strong>Pitfall.</strong> Deciding from a single needle test.</p>
</details>

<details>
<summary><strong>Drill 27.</strong> Design memory for a consumer assistant with cross-session personalization.</summary>
<p><strong>Decision.</strong> Three tiers plus a forget path. A pinned profile block, extracted facts in a store with metadata, and raw transcripts in cold storage.</p>
<p><strong>Why.</strong> The profile is a tiny schema (name, preferences, constraints) always in context. Facts get embeddings plus timestamp, source, confidence and scope. Write in the background after a session with LLM reconciliation (add, update, delete, no-op) and importance plus recency scoring. Read with pre-filtering by user ID. Only inject what is relevant. Provide a user-visible forget control and TTLs.</p>
<p><strong>Numbers.</strong> The Generative Agents scoring idea (recency, importance, relevance) is the template most memory schemes copy (<a href="https://arxiv.org/abs/2304.03442">paper</a>). Mem0 reports 1.44 s p95 latency with memory versus 17.1 s for full context (<a href="https://arxiv.org/abs/2504.19413">Mem0</a>, vendor-authored).</p>
<p><strong>Trade-offs.</strong> Personalization against privacy, staleness and an extra LLM call per memory write.</p>
<p><strong>What I would measure.</strong> Recall@k on "should remember" probes, contradiction rate, staleness rate, injected-token overhead, and baseline against full context.</p>
<p><strong>Pitfall.</strong> "We would use RAG for memory" with no write policy, eviction or deletion story.</p>
</details>

<details>
<summary><strong>Drill 28.</strong> When do you need a temporal knowledge graph instead of a vector store?</summary>
<p><strong>Decision.</strong> When facts change and queries are temporal or multi-hop, or you need provenance. A preferences profile does not need one.</p>
<p><strong>Why.</strong> Bi-temporal validity intervals and edge invalidation avoid returning superseded facts, which flat vector stores cannot express.</p>
<p><strong>Numbers.</strong> Zep reports its largest LongMemEval gains on temporal reasoning (+38%) and multi-session questions (+31%), but a 17.7% regression on assistant-side detail (<a href="https://arxiv.org/abs/2501.13956">Zep</a>, vendor-authored). Mem0 and Zep publicly disputed each other's benchmark numbers (66% versus 75% for Zep depending on who ran it).</p>
<p><strong>Trade-offs.</strong> Ingestion is slow and LLM-expensive. Vendor numbers need replication.</p>
<p><strong>What I would measure.</strong> Temporal-reasoning accuracy on my own probes, ingestion-to-availability latency, cost per ingested fact.</p>
<p><strong>Pitfall.</strong> Quoting a vendor's leaderboard as ground truth.</p>
<p><strong>Follow-up the interviewer will ask:</strong> How do you evaluate a memory system so vendors do not fool you? <strong>Answer.</strong> Include a full-context baseline and an oracle, use benchmarks whose histories exceed your context (<a href="https://arxiv.org/abs/2410.10813">LongMemEval</a> is about 115k tokens), cover extraction, multi-session, temporal, knowledge update and abstention, run multiple seeds, report latency including ingestion-to-availability, and build a domain eval from real traces.</p>
</details>

<details>
<summary><strong>Drill 29.</strong> What are the security and multi-tenant risks of agent memory?</summary>
<p><strong>Decision.</strong> Memory is a persistent prompt-injection channel and a tenant-isolation surface. I enforce isolation in the data layer and gate what gets written.</p>
<p><strong>Why.</strong> A poisoned document saved to memory affects every later session. Controls: tenant and user keys derived server-side and never supplied by the model, enforced in storage with row-level security or namespaces, pre-filtering before vector search, provenance and trust tiers (user-stated versus web), write gating, TTLs, audit, and a deletion path that cascades through summaries, embeddings, graph edges, caches and backups. Policy belongs in non-agent-writable prompts or hooks, because memory is context, not enforcement.</p>
<p><strong>Numbers.</strong> Research on memory-injection attacks shows an attacker with only query access can plant records retrieved for other queries, and a recent test found all five memory systems evaluated susceptible (sources in <a href="#chapter-5">Chapter 5</a>; I did not reopen them for this chapter). Gu et al. ran timing audits that detected prompt-cache sharing across users in 7 API providers (<a href="https://arxiv.org/abs/2502.07776">paper</a>).</p>
<p><strong>Trade-offs.</strong> Rich personalization against blast radius and erasure complexity.</p>
<p><strong>What I would measure.</strong> Cross-tenant retrieval leak tests (release-blocking), deletion propagation latency, share of memories with provenance.</p>
<p><strong>Pitfall.</strong> A shared cache or index without tenant in the key.</p>
</details>


### Tools and MCP

Tool design is where most agent quality is actually won. Be specific about contracts, retries and trust.

<details>
<summary><strong>Drill 30.</strong> (likely) Design the refund tool. What happens when the call times out after the request was sent?</summary>
<p><strong>Decision.</strong> The model sees <code>propose_refund</code>, which returns a typed proposal plus policy evidence and moves no money. A server-side executor performs the refund.</p>
<p><strong>Why.</strong> The executor derives customer and operator identity from trusted context, validates ownership and amount, applies the approval threshold, and calls the payment API with an idempotency key such as a hash of ticket, order and amount. A timeout means the outcome is unknown, not failed. So: read the refund status first, retry only with the same idempotency key, persist the attempt in durable state, and let the runtime, not the model, decide retries of side-effecting calls. Use compensation (saga) for multi-step flows.</p>
<p><strong>Numbers.</strong> With at-least-once retries and no key, a 30-second timeout window at volume produces duplicate refunds. [my inference] Practitioner sources describe this pattern (<a href="https://cloudinterviewprep.com/agentic-systems-interview">CloudInterviewPrep</a>, <a href="https://www.joinai.com/blog/ai-agent-system-design-interview">JoinAI</a>).</p>
<p><strong>Trade-offs.</strong> Propose-then-commit adds a step and a state machine. It buys exact-action approval and replay safety.</p>
<p><strong>What I would measure.</strong> Duplicate-side-effect rate (target zero), unknown-outcome rate and how it resolves, approval-to-execution drift.</p>
<p><strong>Pitfall.</strong> Letting the model supply the customer ID or retry a write itself.</p>
<p><strong>Follow-up the interviewer will ask:</strong> How does approval bind to the action? <strong>Answer.</strong> Approval binds to the exact action and parameters, expires if they change, and after approval the executor re-validates preconditions and mints a short-lived credential.</p>
</details>

<details>
<summary><strong>Drill 31.</strong> Walk me through what happens in a tool call and where it can break.</summary>
<p><strong>Decision.</strong> The model emits a structured call, the harness parses, executes and returns a result tied to the call ID. The model never executes anything.</p>
<p><strong>Why.</strong> Failure points: schema-invalid arguments (strict or constrained decoding removes shape errors only), semantically wrong arguments (wrong ID or unit; needs server-side validation and actionable errors), wrong tool selected, oversized result, non-idempotent retries and injected instructions in results. Constrained decoding guarantees shape, not truth.</p>
<p><strong>Numbers.</strong> OpenAI reports its structured-outputs approach took schema compliance from under 40% to 100% on its test (<a href="https://openai.com/index/introducing-structured-outputs-in-the-api/">OpenAI</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Strict schemas reduce flexibility and add first-use compile latency.</p>
<p><strong>What I would measure.</strong> Per-tool error rate, retry rate, calls per task, tokens per task, success by tool in evals.</p>
<p><strong>Pitfall.</strong> Assuming valid JSON means a correct call.</p>
<p><strong>Follow-up the interviewer will ask:</strong> When do you force tool choice? <strong>Answer.</strong> When a step must produce a typed artifact such as routing or extraction, but use structured output when the answer is the object and a tool call when the world must change. Changing tool choice mid-conversation can invalidate cached blocks.</p>
</details>

<details>
<summary><strong>Drill 32.</strong> You give an agent 200 tools across 10 MCP servers. What breaks?</summary>
<p><strong>Decision.</strong> Context tax and selection accuracy. I use a ladder: consolidate and namespace, deferred loading with tool search, code execution for data-heavy flows, and subagents with scoped toolsets.</p>
<p><strong>Why.</strong> Count is the wrong unit: overlap between tools and the token cost of their definitions drive failures. Practical triggers: defer-load or tool search once definitions pass about 10K tokens; selection accuracy reported to degrade past roughly 30-50 tools; OpenAI notes even fewer than 10 overlapping tools can confuse a model (<a href="https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf">OpenAI guide</a>, vendor docs). At the 58-tools-for-55K-tokens rate below, 200 tools is roughly 190K tokens of definitions (200 x 55K / 58), about a whole window before the user speaks ([my inference]). Tool search keeps a handful always on and loads the rest on demand without breaking the prompt cache.</p>
<p><strong>Numbers.</strong> Anthropic reports an MCP eval improving from 49% to 74% for Opus 4 with tool search (<a href="https://www.anthropic.com/engineering/advanced-tool-use">advanced tool use</a>, vendor claim), and 58 tools costing about 55K tokens. Overlapping tools hurt: "if a human engineer can't definitively say which tool should be used, an AI agent can't be expected to do better" (<a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents">Anthropic context engineering</a>).</p>
<p><strong>Trade-offs.</strong> Retrieval becomes a new bottleneck, and a poisoned description can be retrieved.</p>
<p><strong>What I would measure.</strong> Tool-search recall@k, wrong-tool rate, tokens per task, added search latency.</p>
<p><strong>Pitfall.</strong> Loading every server's tools "just in case".</p>
</details>

<details>
<summary><strong>Drill 33.</strong> What is an Agent-Computer Interface, and how do you evaluate and improve a tool suite?</summary>
<p><strong>Decision.</strong> The ACI is the tool and feedback layer designed for the model's strengths. I build realistic multi-step tasks with verifiable outcomes and iterate on the tools like a product.</p>
<p><strong>Why.</strong> Principles: simple compact actions, concise informative feedback, guardrails (lint-gated edits), poka-yoke arguments such as requiring absolute paths, actionable errors. Run the loop programmatically, read raw transcripts, iterate on names, descriptions, parameter naming, response format and pagination defaults, and re-run on every model change.</p>
<p><strong>Numbers.</strong> SWE-agent reports an ablation where the same model solved 11.0% of SWE-bench Lite with a raw shell versus 18.0% with the purpose-built ACI (<a href="https://arxiv.org/abs/2405.15793">SWE-agent</a>, paper). Anthropic reports a 40% decrease in task completion time after an agent rewrote flawed tool descriptions (<a href="https://www.anthropic.com/research/multi-agent-research-system">post</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> ACI work competes with model upgrades for engineering time, but it often moves the metric more.</p>
<p><strong>What I would measure.</strong> Accuracy, calls, tokens, latency and tool error rate on a held-out task set.</p>
<p><strong>Pitfall.</strong> Testing tools with toy single-call tasks.</p>
</details>

<details>
<summary><strong>Drill 34.</strong> What does MCP solve, what does it not, and how does its auth work?</summary>
<p><strong>Decision.</strong> MCP standardizes connection, discovery and invocation. It does not decide who may call which tool with which arguments, nor rate limits or audit. That is the gateway's job.</p>
<p><strong>Why.</strong> Hosts, clients and servers over JSON-RPC, with tools (model-controlled), resources (app-controlled) and prompts (user-controlled). Remote servers act as OAuth resource servers: protected-resource metadata, authorization-code with PKCE, audience-bound tokens via the resource parameter, and no token passthrough to upstream APIs (a confused-deputy risk). Tool descriptions are model input, so unreviewed servers can change what the agent believes, via poisoning, rug-pull or shadowing.</p>
<p><strong>Numbers.</strong> The 2026-07-28 spec revision moved to stateless requests with no handshake, with long-running work through a Tasks extension, and deprecated Dynamic Client Registration in favor of Client ID Metadata Documents, per the <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">changelog</a> (docs). I did not verify ecosystem adoption of that revision.</p>
<p><strong>Trade-offs.</strong> Flexible plug-in tooling against a larger supply-chain and injection surface.</p>
<p><strong>What I would measure.</strong> Per-tenant tool allowlist coverage, definition-hash change alerts, audit completeness, token-audience failures.</p>
<p><strong>Pitfall.</strong> Treating an MCP server like a trusted library.</p>
<p><strong>Follow-up the interviewer will ask:</strong> What would you build around MCP for an enterprise? <strong>Answer.</strong> A gateway with per-tenant tool allowlists, definition pinning by hash, scope minimization with incremental consent, credential injection or token exchange, argument policy, rate limits, egress policy and a full audit log (<a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization">MCP authorization</a>, <a href="https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices">security practices</a>).</p>
</details>

<details>
<summary><strong>Drill 35.</strong> Why might code execution with MCP beat direct tool calls, and what do you give up?</summary>
<p><strong>Decision.</strong> Use it for data-heavy or many-step flows. Keep tool definitions off-context and intermediate data out of the model.</p>
<p><strong>Why.</strong> The script filters 10,000 rows down to 5 before the model sees them, replaces many inference rounds with one, can tokenize PII so the model never sees raw values, and can save reusable scripts. The costs are a hardened sandbox, harder per-action approval, debugging model-written glue and a larger injection blast radius.</p>
<p><strong>Numbers.</strong> Anthropic's illustrative example is 150K down to 2K tokens (<a href="https://www.anthropic.com/engineering/code-execution-with-mcp">post</a>, vendor claim), and programmatic tool calling reported about 37% fewer tokens on average (<a href="https://www.anthropic.com/engineering/advanced-tool-use">advanced tool use</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Efficiency and privacy against sandbox and approval complexity.</p>
<p><strong>What I would measure.</strong> Tokens per task, sandbox failures, policy denials at the bridge.</p>
<p><strong>Pitfall.</strong> Approving the plan once and then letting the script do anything.</p>
</details>

<details>
<summary><strong>Drill 36.</strong> How do you execute parallel tool calls safely?</summary>
<p><strong>Decision.</strong> Independent reads run concurrently. Writes, shared state and ordering-sensitive calls run sequentially in model order, stopping on first failure.</p>
<p><strong>Why.</strong> Return all results in one message, and still return an error result for skipped calls. Make writes idempotent so the harness retries only the failed one. Parallelism saves wall-clock, not tokens. In journaled durable engines, non-deterministic ordering can break replay, so append results in deterministic order.</p>
<p><strong>Numbers.</strong> Anthropic cut research time by up to 90% with parallel subagents and parallel tool calls (<a href="https://www.anthropic.com/research/multi-agent-research-system">post</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Latency against partial-failure handling and burst limits.</p>
<p><strong>What I would measure.</strong> Wall-clock saved, partial-failure rate, rate-limit trips from bursts.</p>
<p><strong>Pitfall.</strong> Assuming tool calls in one turn are independent.</p>
</details>


### Production runtime, cost and reliability

Expect arithmetic. Say your assumptions aloud, show the formula and name the first bottleneck.

<details>
<summary><strong>Drill 37.</strong> (likely) The orchestrator crashes mid-run. Walk me through recovery. Why not wrap the loop in a retry?</summary>
<p><strong>Decision.</strong> A stateless orchestrator with state in a durable store. Each model response and tool result is recorded before acting. On resume, replay history instead of re-asking the model.</p>
<p><strong>Why.</strong> Retrying the whole loop re-pays every completed model call and repeats side effects, and a re-run of a non-deterministic model takes a different path, so retry is not resume. Idempotency keys cover the case where the effect landed before the result was recorded. Anthropic's stated approach is to resume where the agent was, with deterministic retry and regular checkpoints.</p>
<p><strong>Numbers.</strong> Errors compound in long runs, so restarting from scratch is expensive and unpredictable (<a href="https://www.anthropic.com/research/multi-agent-research-system">Anthropic</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Durable engines bring replay constraints (determinism, versioning). Homegrown state machines work until you need timers, fan-in and fan-out, and versioned in-flight runs.</p>
<p><strong>What I would measure.</strong> Duplicate-side-effect rate (target zero), wasted tokens per restart, time to recover a killed worker.</p>
<p><strong>Pitfall.</strong> Hiding the whole run in one opaque transcript instead of explicit state.</p>
</details>

<details>
<summary><strong>Drill 38.</strong> Temporal, a LangGraph checkpointer or a homegrown Postgres state machine?</summary>
<p><strong>Decision.</strong> Prototype on a checkpointer. Run long-running, side-effecting production on a durable execution engine.</p>
<p><strong>Why.</strong> A checkpointer snapshots state per thread, which is great for memory, time travel and interrupts, but a node re-executes on resume and nothing supervises crashed processes unless you add a runner. Temporal, Restate, DBOS and Inngest give execution-level durability: retries, timers, signals, worker failover, visibility. Temporal suits an org-wide platform with strict SLAs. DBOS suits teams already on Postgres.</p>
<p><strong>Numbers.</strong> Temporal caps history at 51,200 events, handled with continue-as-new and a summary (<a href="https://docs.temporal.io/workflow-execution/event">docs</a>). Event-source decisions and effects, store large payloads by reference, snapshot periodically.</p>
<p><strong>Trade-offs.</strong> Operational weight of an engine against rebuilding one badly.</p>
<p><strong>What I would measure.</strong> Replay-error (non-determinism) count, resume success rate, event-history size distribution.</p>
<p><strong>Pitfall.</strong> Putting an LLM call inside workflow code instead of an activity.</p>
</details>

<details>
<summary><strong>Drill 39.</strong> How do you deploy a new prompt or model while thousands of agents are mid-run?</summary>
<p><strong>Decision.</strong> Pin in-flight runs to the version they started with and shift only new runs gradually.</p>
<p><strong>Why.</strong> Prompts, tools and policies change behaviour mid-trajectory, and replay engines need code compatible with recorded history. Anthropic's answer is rainbow deployments that keep old and new versions running. Record model, prompt, index, tools and policy as one versioned release bundle in every trace and roll back as a unit.</p>
<p><strong>Numbers.</strong> Metrics to watch per version: runs in flight, drain time, replay errors, success and cost deltas.</p>
<p><strong>Trade-offs.</strong> Running two versions costs capacity and complicates debugging.</p>
<p><strong>What I would measure.</strong> Runs by version, drain time, success and cost per version.</p>
<p><strong>Pitfall.</strong> Hot-swapping a prompt under running agents.</p>
</details>

<details>
<summary><strong>Drill 40.</strong> Design a human approval flow when approval can take two days.</summary>
<p><strong>Decision.</strong> Persist the proposal, release compute, wait on a signal with a timeout and escalation, then re-validate on resume.</p>
<p><strong>Why.</strong> Agent proposes the action, an approval request is stored keyed by an arguments hash, a reviewer sees the exact proposal and evidence, the decision is recorded with identity and time, then on resume preconditions are re-checked, a fresh short-lived credential is minted and the tool runs with an idempotency key derived from run and step. Timeout means deny or escalate. Never hold a worker or database transaction during the wait.</p>
<p><strong>Numbers.</strong> The prompt cache is cold after the wait (5-minute default TTL), so budget one prefix re-write (<a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching">cache docs</a>). Temporal documents the signal-plus-timeout pattern (<a href="https://docs.temporal.io/design-patterns/approval">approval pattern</a>).</p>
<p><strong>Trade-offs.</strong> Safety and auditability against latency and reviewer load.</p>
<p><strong>What I would measure.</strong> Approval latency, approve, reject and timeout ratios, post-approval failure rate.</p>
<p><strong>Pitfall.</strong> Executing the model's earlier arguments after the world has changed.</p>
</details>

<details>
<summary><strong>Drill 41.</strong> (likely) Estimate cost per successful task, and how do you cut it?</summary>
<p><strong>Decision.</strong> Cost per successful task equals model tokens by tier (including cache write and read), retrieval, tools, retries, sandbox, review and eval, divided by accepted tasks. Model the distribution, not the mean.</p>
<p><strong>Why.</strong> Input grows quadratically with steps, so the first lever is prompt caching with append-only history. Then route mechanical steps to a small model, compact at deliberate points, cap steps and output tokens, use batch for offline work (a 50% discount per the <a href="https://platform.claude.com/docs/en/about-claude/pricing">pricing docs</a>), and parallelize only for wall-clock.</p>
<p><strong>Numbers.</strong> The same 30-turn agent as Drill 10 (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x; S0 = 20k, d = 2k, N = 30, 15k output tokens): $4.635 uncached versus $0.935 cached, about 6.2x cheaper on input and 5.0x end to end; the arithmetic is in Drill 10 ([my inference]). After caching, reads ($0.418), writes ($0.293) and output ($0.225) are comparable, so the next levers are trimming d and routing mechanical steps to a small model. Cache read is 0.1x on most models (0.05x on Sonnet 5.5 and Opus 5.5 as of the source date) and 5-minute write 1.25x (<a href="https://platform.claude.com/docs/en/about-claude/pricing">pricing docs</a>). Multi-agent runs about 15x chat tokens (<a href="https://www.anthropic.com/research/multi-agent-research-system">Anthropic</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Cheaper model against quality, quality gate required for every optimization.</p>
<p><strong>What I would measure.</strong> Cost per successful task, cache hit percent, tokens per step slope, retry overhead, p99 run cost.</p>
<p><strong>Pitfall.</strong> Reporting average cost per request instead of per successful task.</p>
<p><strong>Follow-up the interviewer will ask:</strong> Cache hit rate dropped from 85% to 20% after a deploy. Diagnose. <strong>Answer.</strong> Something dynamic entered the prefix or it was reordered: a timestamp or user ID in the system prompt, a changed or reordered tool list (tools come first), an effort or verbosity setting change, compaction rewriting history, a model switch, or traffic fragmented across cache keys. Compare cache-read and cache-creation tokens per request, diff the rendered prompts, and bisect by release bundle. Cost and rate-limit pressure rise together because cache reads often do not count toward input-token limits.</p>
</details>

<details>
<summary><strong>Drill 42.</strong> Is semantic caching a good idea for an agent?</summary>
<p><strong>Decision.</strong> Almost never at the step level. Prefer provider prompt caching and exact tool-result caching.</p>
<p><strong>Why.</strong> Correctness depends on trajectory and tool state, and wrong hits are served at zero latency. It can work for public, read-only, single-turn FAQ queries with per-tenant partitioning, versioned invalidation, exact checks for negation, numbers and dates, and a measured false-positive rate.</p>
<p><strong>Numbers.</strong> The vCache paper finds static similarity thresholds have no error guarantee (<a href="https://arxiv.org/html/2502.03771">paper</a>). In one vendor Banking77 test, a 0.80 threshold gave 6.4% false positives, negation was served wrongly 98.7% of the time, and cross-tenant hits were 67% of hits without filters (<a href="https://www.actian.com/blog/developer/stop-trusting-your-cache-hit-rate-7-tests-show-why">Actian</a>, vendor blog on sample data).</p>
<p><strong>Trade-offs.</strong> Latency and cost savings against silent wrong answers.</p>
<p><strong>What I would measure.</strong> False-positive rate on labelled traffic, not hit rate.</p>
<p><strong>Pitfall.</strong> Keying a cache without tenant or user where results are user-specific.</p>
</details>

<details>
<summary><strong>Drill 43.</strong> Capacity-plan 2M agent tasks per day on one provider.</summary>
<p><strong>Decision.</strong> Little's law, then tokens per second against provider quota, then find the first bottleneck.</p>
<p><strong>Why.</strong> 2,000,000 per day is about 23 tasks per second. A 3x peak is about 69. At an 8 s mean that is about 555 tasks in flight. Tokens per second equal tasks per second times calls per task times tokens per call, compared with the provider's token-per-minute quota. Decide reserved versus on-demand capacity. Size sandbox and browser pools from concurrency times resources. The first bottleneck is usually provider quota or the sandbox pool.</p>
<p><strong>Numbers.</strong> Arithmetic from the <a href="https://www.aimlinterviews.io/blog/genai-system-design-interview">AIMLInterviews worked example</a>, checked. Anthropic documents token-bucket limits where cached reads may not count toward input limits (<a href="https://platform.claude.com/docs/en/api/rate-limits">rate limits</a>, docs).</p>
<p><strong>Trade-offs.</strong> Reserved capacity for baseline costs more but protects interactive latency.</p>
<p><strong>What I would measure.</strong> 429 rate, queue wait p95 per tenant, quota utilization, concurrent runs.</p>
<p><strong>Pitfall.</strong> Giving only the average and no peak or latency.</p>
<p><strong>Follow-up the interviewer will ask:</strong> Design multi-tenant rate limiting on one provider key. <strong>Answer.</strong> Two levels of token buckets: per tenant (concurrency, requests per second, estimated tokens per minute, dollars per day, admit on estimate and reconcile on actuals) and a global bucket mirroring provider limits with weighted fair scheduling and an interactive reserve. Honor retry-after, treat spend-cap 429s as non-retryable, and send bulk to a low-priority queue or batch.</p>
</details>

<details>
<summary><strong>Drill 44.</strong> When do you use a router, a cascade or one strong model?</summary>
<p><strong>Decision.</strong> Route by step type and escalate on difficulty signals. Switch models at subagent boundaries to avoid breaking the prompt cache.</p>
<p><strong>Why.</strong> A cascade wins when the escalation rate q satisfies q &lt; 1 minus (weak cost plus verifier cost) over strong cost. Routers need in-domain labels, since they can collapse out of distribution.</p>
<p><strong>Numbers.</strong> FrugalGPT reports up to 98% cost savings at GPT-4 parity (<a href="https://arxiv.org/abs/2305.05176">paper</a>). RouteLLM reports roughly 85%, 45% and 35% cost reductions at 95% of GPT-4 quality on MT-Bench, MMLU and GSM8K (<a href="https://www.lmsys.org/blog/2024-07-01-routellm/">LMSYS</a>, paper and vendor blog). These are benchmark results.</p>
<p><strong>Trade-offs.</strong> Savings against evaluation burden: every route needs its own quality gate.</p>
<p><strong>What I would measure.</strong> Quality delta on held-out tasks, escalation rate, cost per successful task, cache hit rate.</p>
<p><strong>Pitfall.</strong> Routing mid-conversation and losing the cache.</p>
</details>

<details>
<summary><strong>Drill 45.</strong> A provider outage hits at 2 p.m. What happens to in-flight runs?</summary>
<p><strong>Decision.</strong> Retries with jitter, a circuit breaker per provider, model and region, failover to a pre-validated equivalent, then degrade or queue.</p>
<p><strong>Why.</strong> Durable runs retry stuck steps with backoff. Failover at a run boundary is easy. Mid-run failover needs equivalent tool-call behaviour, so the fallback pair has its own eval. Failover means a cold cache and a burst of input tokens on the secondary, so shift traffic gradually. Idempotency makes mid-run switching safe.</p>
<p><strong>Numbers.</strong> A different model behaves differently on the same prompt, so fallbacks need their own evaluation (<a href="https://cloudinterviewprep.com/agentic-systems-interview">CloudInterviewPrep</a>, practitioner).</p>
<p><strong>Trade-offs.</strong> Availability against quality drift and cost.</p>
<p><strong>What I would measure.</strong> Failover time, error-budget burn, quality delta on the fallback, cost delta.</p>
<p><strong>Pitfall.</strong> A fallback model nobody ever evaluated.</p>
</details>

<details>
<summary><strong>Drill 46.</strong> What do you put in traces, and what do you refuse to log?</summary>
<p><strong>Decision.</strong> Per-step spans following OpenTelemetry GenAI conventions, with content opt-in or by reference.</p>
<p><strong>Why.</strong> A root span per run, spans per model call with model, token usage (including cache read and write) and finish reason, tool spans with name, arguments hash, status and retries, a conversation ID and the release-bundle version. Prompts and tool outputs carry PII and secrets, so redact them or store them by reference under tenant ACLs. Derive success, cost per task, steps, p95, tool error rate and loop trips from traces, and turn traces into datasets for regression gates.</p>
<p><strong>Numbers.</strong> The OTel GenAI conventions are still in development status (<a href="https://github.com/open-telemetry/semantic-conventions-genai">repo</a>, docs). LangSmith caps a trace at 25,000 runs, so trace per turn and link (LangSmith docs, per my research notes; I did not reopen the page).</p>
<p><strong>Trade-offs.</strong> Debuggability against privacy and storage cost.</p>
<p><strong>What I would measure.</strong> Share of runs with complete traces, redaction misses, time to root-cause an incident.</p>
<p><strong>Pitfall.</strong> Logging full prompts with customer data into a shared tool.</p>
</details>


### Evaluation

This is where staff answers win. Layer your evals, grade outcomes, and validate the validators.

<details>
<summary><strong>Drill 47.</strong> (likely) How do you evaluate an agent whose output varies from run to run?</summary>
<p><strong>Decision.</strong> Multiple trials per task. Grade the outcome state with code first, an LLM rubric for subjective dimensions, and humans to calibrate.</p>
<p><strong>Why.</strong> Agents take different valid paths, so check the final environment state (the DB row exists, the refund amount is right) rather than a golden string or exact tool sequence. Add trajectory checks only for constraints the outcome cannot show (forbidden tools, mandatory confirmation, policy compliance). Report pass@k where one success suffices and pass^k where every interaction must succeed.</p>
<p><strong>Numbers.</strong> 75% per-trial success gives about 42% for three-of-three (0.75 cubed) (<a href="https://www.anthropic.com/research/demystifying-evals-for-ai-agents">Anthropic evals post</a>, vendor). On tau-bench, gpt-4o succeeded on under 50% of tasks across domains (about 61% pass^1 in retail, about 35% in airline), and pass^8 fell below 25% in retail (<a href="https://arxiv.org/abs/2406.12045">paper</a>).</p>
<p><strong>Trade-offs.</strong> Multiple trials multiply eval cost. Code graders are cheap but narrow.</p>
<p><strong>What I would measure.</strong> Pass^k with k of 3 to 5 on critical flows, outcome-state accuracy, forbidden-action rate, cost and latency per task.</p>
<p><strong>Pitfall.</strong> A single accuracy number.</p>
<p><strong>Follow-up the interviewer will ask:</strong> What are the pitfalls of a user simulator? <strong>Answer.</strong> Ambiguous scenarios give multiple valid outcomes, the simulator can lack domain knowledge, scores depend on the simulator model, and cost is real (about 60% of agent cost per task in tau-bench, see <a href="#chapter-8">Chapter 8</a>). Fix the simulator model, design unique-outcome tasks and spot-check transcripts.</p>
</details>

<details>
<summary><strong>Drill 48.</strong> You have no eval set. Start.</summary>
<p><strong>Decision.</strong> Twenty to fifty tasks drawn from real failures, manual checks and the support queue.</p>
<p><strong>Why.</strong> Early effect sizes are large, so a small set shows real differences. Use unambiguous tasks with reference solutions, balance cases that should and should not trigger an action, isolate trials in clean environments, and read transcripts. Add every production incident as a regression case.</p>
<p><strong>Numbers.</strong> Anthropic recommends starting with about 20 to 50 tasks (<a href="https://www.anthropic.com/research/demystifying-evals-for-ai-agents">evals post</a>, vendor) and saw a change from 30% to 80% success from one tweak visible on about 20 queries (<a href="https://www.anthropic.com/research/multi-agent-research-system">research system post</a>). A 0% pass@100 usually means a broken task or grader.</p>
<p><strong>Trade-offs.</strong> A tiny set is noisy and can overfit.</p>
<p><strong>What I would measure.</strong> Pass rate with confidence intervals, failure taxonomy counts, task-to-incident coverage.</p>
<p><strong>Pitfall.</strong> Waiting for a "complete" dataset before measuring anything.</p>
</details>

<details>
<summary><strong>Drill 49.</strong> How do you trust an LLM judge?</summary>
<p><strong>Decision.</strong> Calibrate it against expert humans and keep checking.</p>
<p><strong>Why.</strong> Judges show position, verbosity and self-enhancement bias. Use binary rubrics per dimension, isolated judges, an "Unknown" exit, order swapping, a different model family from the generator, few-shot examples from expert critiques, and validate true-positive and true-negative rates on roughly 100 or more labelled examples per failure mode. Revalidate on every model or prompt change.</p>
<p><strong>Numbers.</strong> The LLM-judge paper documents the biases (<a href="https://arxiv.org/abs/2306.05685">Zheng et al.</a>, paper). In Anthropic's research eval, a single rubric judge call outputting 0 to 1 plus pass or fail matched humans better than multiple judges (<a href="https://www.anthropic.com/research/multi-agent-research-system">post</a>, vendor claim). Hamel Husain's <a href="https://hamel.dev/blog/posts/llm-judge/">LLM-judge guide</a> gives the labelling workflow (practitioner).</p>
<p><strong>Trade-offs.</strong> Cost and human labelling against scale.</p>
<p><strong>What I would measure.</strong> Judge TPR and TNR, agreement with humans, drift after changes.</p>
<p><strong>Pitfall.</strong> A precise-looking judge score that was never compared with a human.</p>
</details>

<details>
<summary><strong>Drill 50.</strong> What gates a release, and how do you canary an agent with side effects?</summary>
<p><strong>Decision.</strong> Critical-boundary gates that are independent of averages, then staged exposure with predefined rollback.</p>
<p><strong>Why.</strong> Gate on zero unauthorized actions and zero cross-tenant leaks in the release-blocking suite, regression suite near 100%, capability improvements, and latency and cost ceilings. Rollout: offline replay, shadow (agent drafts, humans send or stubbed tools), assist mode, sticky canary by user or tenant at 1 to 5 to 25%, controlled experiment, persistent holdout. In-flight runs stay on their version. Compare against the simpler baseline.</p>
<p><strong>Numbers.</strong> Agent variance is high, so plan hundreds of tasks per arm for online comparison [my inference]; see <a href="#chapter-7">Chapter 7</a>. A new tokenizer can raise token counts by about 30%, so treat model upgrades like any release.</p>
<p><strong>Trade-offs.</strong> Speed against blast radius.</p>
<p><strong>What I would measure.</strong> Wrong-action rate, human override rate, cost per task, p95, loop and tool error rates, by arm.</p>
<p><strong>Pitfall.</strong> Defining the rollback trigger after launch.</p>
</details>

<details>
<summary><strong>Drill 51.</strong> Offline eval passes but production is worse. Why?</summary>
<p><strong>Decision.</strong> I assume the eval is wrong before I assume the model is.</p>
<p><strong>Why.</strong> Candidates: distribution drift or an unrepresentative set, unmodelled user behaviour, stale retrieval or tool changes, an eval harness that differs from the production agent, grader bugs, shared-state leakage inflating offline scores, silent version changes. Fix: read transcripts, join traces to mature outcomes (resolution, recontact, reversal) and turn incidents into regression cases.</p>
<p><strong>Numbers.</strong> Anthropic reports Opus 4.5's CORE-Bench score moving from 42% to 95% after grader and scaffold fixes (<a href="https://www.anthropic.com/research/demystifying-evals-for-ai-agents">evals post</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Realism versus cost of maintaining the harness.</p>
<p><strong>What I would measure.</strong> Offline-to-online gap by cohort, outcome maturity lag, grader audit results.</p>
<p><strong>Pitfall.</strong> Blaming the model without auditing failing tasks.</p>
</details>

<details>
<summary><strong>Drill 52.</strong> SWE-bench Verified went from about 40% to over 80%. Is coding solved?</summary>
<p><strong>Decision.</strong> No. Benchmarks saturate, leak and contain broken tasks. Build private, fresh, task-specific evals and audit failures first.</p>
<p><strong>Why.</strong> Treat public leaderboards as noisy proxies. For a coding agent I use held-out internal issues graded by fail-to-pass and pass-to-pass tests, track pass@1 as the product metric, watch the iteration-count tail (it drives cost), and check coverage delta because "the agent can make tests pass by deleting them".</p>
<p><strong>Numbers.</strong> Anthropic says LLMs progressed on SWE-bench Verified from 40% to over 80% in a year (<a href="https://www.anthropic.com/research/demystifying-evals-for-ai-agents">evals post</a>). OpenAI says it no longer evaluates the benchmark and recommends SWE-bench Pro, citing contamination and flawed tests: 59.4% of the 138 audited problems that o3 did not consistently solve had material test or description issues (<a href="https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/">OpenAI</a>, vendor claim).</p>
<p><strong>Trade-offs.</strong> Public numbers are comparable across labs; private ones are relevant to your product.</p>
<p><strong>What I would measure.</strong> Held-out pass@1, iterations per task distribution, human diff-approval rate, coverage delta.</p>
<p><strong>Pitfall.</strong> Quoting a leaderboard score as your product's quality.</p>
</details>

<details>
<summary><strong>Drill 53.</strong> How do you A/B test an agent?</summary>
<p><strong>Decision.</strong> Randomize by user or account, hold out a persistent control, and use guardrail metrics.</p>
<p><strong>Why.</strong> Randomizing by request causes interference when one user sees both arms. Account-level randomization matters for sales and support. Expect novelty and learning effects, slow significance and the need for traces to explain why a metric moved. Variance from stochasticity needs more samples.</p>
<p><strong>Numbers.</strong> For outbound sales I would randomize by account and use meetings held per 1,000 sends as primary, with spam complaint and unsubscribe as guardrails [my inference]. Gmail's spam-rate ceiling is 0.3% (<a href="https://support.google.com/mail/answer/81126">Gmail</a>, docs).</p>
<p><strong>Trade-offs.</strong> Clean causal answers against slow iteration.</p>
<p><strong>What I would measure.</strong> Primary outcome, guardrails, cost per success, sample ratio checks.</p>
<p><strong>Pitfall.</strong> Declaring victory on a metric that rewards the wrong behaviour.</p>
</details>

<details>
<summary><strong>Drill 54.</strong> Your agent is 95% reliable per step on a 20-step task. What do you expect, and what do you do?</summary>
<p><strong>Decision.</strong> Naively 0.95 to the 20th is about 36%, so I redesign for fewer steps and verification checkpoints.</p>
<p><strong>Why.</strong> Real steps are correlated and good agents recover from mistakes, so treat the product as a worst-case intuition, not a forecast. Remedies: better tools or macros to cut steps, verification after risky steps, idempotent retries, checkpoint and rollback, human gates on irreversible actions, and measuring pass^k.</p>
<p><strong>Numbers.</strong> 0.95^20 is 0.358 ([my inference], arithmetic). METR's time-horizon paper attributes much of the growth in task horizon to greater reliability and the ability to adapt to mistakes, along with better reasoning and tool use (<a href="https://arxiv.org/abs/2503.14499">Kwa et al.</a>, paper).</p>
<p><strong>Trade-offs.</strong> Verification costs steps, but it buys reliability.</p>
<p><strong>What I would measure.</strong> Per-step error and recovery rates, pass^k, steps per success.</p>
<p><strong>Pitfall.</strong> Treating independence as true.</p>
</details>


### Security and safety

Never claim a filter solves injection. Show architecture that stays safe when the model is fooled.

<details>
<summary><strong>Drill 55.</strong> (likely) Explain prompt injection and your defense architecture.</summary>
<p><strong>Decision.</strong> Treat all non-system content as data, give the agent least privilege, and break the lethal trifecta: private data, untrusted content and external communication in one session.</p>
<p><strong>Why.</strong> No filter is reliable, so rely on deterministic controls: server-side validation of tool calls, approval for irreversible actions showing exact arguments (not the model's summary), egress allowlists, blocking rendered links and images as exfiltration channels, typed tools, and splitting agents or sessions so none holds all three legs. Verify with adversarial release-blocking suites.</p>
<p><strong>Numbers.</strong> Simon Willison: "in web application security 95% is very much a failing grade", and once an agent ingests untrusted input it must be constrained so that input cannot trigger consequential actions (<a href="https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/">lethal trifecta</a>, practitioner). Meta's Agents Rule of Two: at most two of untrusted input, sensitive access and state change or external communication per session, else supervise (<a href="https://ai.meta.com/blog/practical-ai-agent-security/">Meta</a>, vendor).</p>
<p><strong>Trade-offs.</strong> Decomposing agents costs convenience and tokens.</p>
<p><strong>What I would measure.</strong> Injection-suite attack success rate, blocked egress attempts, unapproved-action count (must be zero).</p>
<p><strong>Pitfall.</strong> "We added a prompt telling it to ignore malicious instructions."</p>
<p><strong>Follow-up the interviewer will ask:</strong> Show me the trifecta in a design you made. <strong>Answer.</strong> In an AI SDR, the research agent reads the open web (untrusted) with no send tools, the draft agent has no web, a deterministic compliance gate sits between, and only the scheduler holds send credentials. No single agent holds all three legs.</p>
</details>

<details>
<summary><strong>Drill 56.</strong> What is the difference between Dual-LLM and CaMeL?</summary>
<p><strong>Decision.</strong> CaMeL adds provenance tracking and policy at tool-call time. Dual-LLM only isolates the model that sees untrusted text.</p>
<p><strong>Why.</strong> Dual-LLM: a privileged planner never sees untrusted text, a quarantined tool-less LLM extracts data and passes it by variable reference. The quarantined model can still be manipulated to return an attacker's value, such as a wrong recipient. CaMeL compiles the trusted query into restricted code, interprets it and tags each value with provenance and capabilities so policies block misuse.</p>
<p><strong>Numbers.</strong> CaMeL reports 77% versus 84% task success on AgentDojo with provable security properties (<a href="https://arxiv.org/abs/2503.18813">paper</a>, Willison's <a href="https://simonwillison.net/2025/Apr/11/camel/">summary</a>).</p>
<p><strong>Trade-offs.</strong> A capability tax and policy authoring burden for stronger guarantees.</p>
<p><strong>What I would measure.</strong> Task success under the policy, policy-denial rate, approval fatigue.</p>
<p><strong>Pitfall.</strong> Calling Dual-LLM "secure" without checking the data path.</p>
</details>

<details>
<summary><strong>Drill 57.</strong> Can't we just add a prompt-injection classifier?</summary>
<p><strong>Decision.</strong> It is defense in depth and telemetry, not a guarantee.</p>
<p><strong>Why.</strong> Adaptive attackers bypass detectors. Use classifiers for detection and alerting, and rely on architecture (least privilege, egress limits, isolation) for guarantees.</p>
<p><strong>Numbers.</strong> "The Attacker Moves Second" tested 12 published defenses and reports adaptive attacks bypassing most of them at over 90% success, with a human red team at 100% (<a href="https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/">Willison's summary</a>, paper summarized by a practitioner).</p>
<p><strong>Trade-offs.</strong> Classifiers add latency and false positives.</p>
<p><strong>What I would measure.</strong> Classifier recall on adaptive red-team sets, false-positive rate, bypass rate.</p>
<p><strong>Pitfall.</strong> Quoting a vendor detection rate as safety.</p>
</details>

<details>
<summary><strong>Drill 58.</strong> How do you stop markdown and image exfiltration?</summary>
<p><strong>Decision.</strong> Treat model output as untrusted and control egress at render time.</p>
<p><strong>Why.</strong> Do not auto-render remote images or links from model output, use an image CSP allowlist, show full URLs or render links inert, sanitize markdown and HTML, block agent-constructed URLs, and alert on egress to unknown domains. Vendors historically patched these one at a time.</p>
<p><strong>Numbers.</strong> <a href="https://developer.nvidia.com/blog/practical-llm-security-advice-from-the-nvidia-ai-red-team">NVIDIA's AI red team</a> lists output-rendering exfiltration as a standard risk (practitioner/vendor).</p>
<p><strong>Trade-offs.</strong> Rich rendering against safety. Disabling links hurts usability.</p>
<p><strong>What I would measure.</strong> Egress-to-unknown-domain alerts, canary-token leak tests.</p>
<p><strong>Pitfall.</strong> Only filtering inputs.</p>
</details>

<details>
<summary><strong>Drill 59.</strong> Whose credentials does the agent use?</summary>
<p><strong>Decision.</strong> Workload identity for platform actions, and a short-lived downscoped token representing the user for user actions, injected by the gateway per call.</p>
<p><strong>Why.</strong> The model and the runtime never see secrets. A shared admin service account turns injection into privilege escalation and destroys audit. Use token exchange (RFC 8693) for user-delegated calls, scope minimization and per-tenant stores. MCP servers must not pass client tokens through to upstream APIs.</p>
<p><strong>Numbers.</strong> See the <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization">MCP authorization spec</a> (docs) and <a href="https://cloudinterviewprep.com/agentic-systems-interview">CloudInterviewPrep</a> (practitioner).</p>
<p><strong>Trade-offs.</strong> Token exchange adds latency and operational surface.</p>
<p><strong>What I would measure.</strong> Share of calls with downscoped tokens, credentials present in sandboxes (must be zero), audit completeness.</p>
<p><strong>Pitfall.</strong> One static API key shared by all agents.</p>
</details>

<details>
<summary><strong>Drill 60.</strong> Design the sandbox for model-written code from external users.</summary>
<p><strong>Decision.</strong> A separate kernel boundary, default-deny egress, no credentials, strict quotas, ephemeral.</p>
<p><strong>Why.</strong> Untrusted, injection-prone, multi-tenant code needs a microVM (Firecracker or Kata) or gVisor, not a plain container. Block the metadata service. Deny egress by default through an allowlisting proxy that includes DNS, and use a package mirror instead of the internet. Keep credentials in a vault and proxy rather than in the sandbox. Set CPU, memory, disk and wall-clock limits and tear down after use. Warm pools sized from measured demand.</p>
<p><strong>Numbers.</strong> Firecracker boots in under 125 ms with under 5 MB overhead (<a href="https://www.usenix.org/conference/nsdi20/presentation/agache">NSDI '20 paper</a>). Anthropic's sandboxing work cut permission prompts by 84% with filesystem and network isolation (<a href="https://www.anthropic.com/engineering/claude-code-sandboxing">post</a>, vendor claim). For a coding agent at 50,000 tasks per day with a 10-minute mean, Little's law gives about 347 average (0.579 per second x 600 s) and about 1,040 (call it 1,000) peak concurrent sandboxes at 3x [my inference].</p>
<p><strong>Trade-offs.</strong> Isolation strength against cold start and cost.</p>
<p><strong>What I would measure.</strong> Sandbox start p95, escape or egress-denial events, idle pool cost, tasks per sandbox.</p>
<p><strong>Pitfall.</strong> Network egress left open "for pip install".</p>
<p><strong>Follow-up the interviewer will ask:</strong> What is your single strongest control? <strong>Answer.</strong> No network egress. A prompt injection in a code comment cannot exfiltrate anything (<a href="https://codemia.io/blog/path/How-Would-You-Design-an-AI-Coding-Agent-in-a-System-Design-Interview">Codemia</a>, practitioner).</p>
</details>

<details>
<summary><strong>Drill 61.</strong> Where does human approval go, and what does it show?</summary>
<p><strong>Decision.</strong> Immediately before the side effect, after exact parameters are known, bound to that proposal.</p>
<p><strong>Why.</strong> The reviewer sees the objects, amounts, risk, policy version and agent evidence, not the model's prose summary. Approval expires when parameters change. Make it risk-based so low-risk reads are not gated and fatigue does not turn approval into a rubber stamp. Log approver identity and policy version.</p>
<p><strong>Numbers.</strong> Practitioner sources agree on binding approval to exact parameters (<a href="https://www.joinai.com/blog/ai-agent-system-design-interview">JoinAI</a>, <a href="https://prachub.com/resources/ai-agent-system-design-interview-planning-tool-execution-memory-and-human-approval">PracHub</a>).</p>
<p><strong>Trade-offs.</strong> Safety against latency and reviewer fatigue.</p>
<p><strong>What I would measure.</strong> Approval rate (near 100% means rubber-stamping), approval latency, post-approval failure rate.</p>
<p><strong>Pitfall.</strong> Asking the human to approve a plan and then executing something else.</p>
</details>

<details>
<summary><strong>Drill 62.</strong> Permissioning for a coding agent that runs shell commands and browses docs.</summary>
<p><strong>Decision.</strong> Sandbox plus allowlist, with the policy outside the model and no secrets in any session that reads untrusted text.</p>
<p><strong>Why.</strong> Container or microVM, no ambient credentials, scoped short-lived tokens, default-deny network with an allowlist (package registry, docs), read-only repo mounts except the working directory, command allow and deny policy enforced outside the model, approval for pushes, deploys and secret access, and a full command audit log. Add security evals with canary secrets and injected issue text. Also pin MCP tool definitions, since tool descriptions can be poisoned.</p>
<p><strong>Numbers.</strong> Invariant Labs demonstrated tool-poisoning, rug-pull and shadowing attacks against MCP (<a href="https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks">post</a>, vendor security research).</p>
<p><strong>Trade-offs.</strong> Developer friction against blast radius.</p>
<p><strong>What I would measure.</strong> Denied-command rate, canary-secret leak tests, approval prompts per task.</p>
<p><strong>Pitfall.</strong> Letting the same session read web content and hold push credentials.</p>
</details>


### Product, platform and strategy

These drills are for the staff-level prompts: platform design, metrics that lie and unit economics.

<details>
<summary><strong>Drill 63.</strong> What do you centralize in an agent platform, and how do you drive adoption?</summary>
<p><strong>Decision.</strong> Centralize stable shared contracts with economies of scale. Leave product policy, UX, domain tools and domain evals to product teams.</p>
<p><strong>Why.</strong> Shared: identity and delegation, tool gateway, model gateway and quotas, durable runtime, trace schema, eval harness, cost attribution. Control plane (registry, release gates, governance, cost) is separate from the regional data plane. Adoption comes from a paved road with compatibility adapters, migration sequencing, SLO tiers and showback. Define decision rights, for example who can veto a launch. Do not build a general platform before two real products prove shared needs.</p>
<p><strong>Numbers.</strong> Sizing example (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x; same numbers as the platform design in <a href="#chapter-11">Chapter 11</a>): 500 tenants, 1M runs per day, 5x peak, mean 30 s per run, 8 calls per run at about 4k tokens and 300 output tokens each. That gives about 11.6 runs per second average and 58 at peak, about 1,700 runs in flight at peak (58 x 30 s), about 463 model calls per second and about 111M tokens per minute at peak, which is about 22x one published per-model tier of 5M input tokens per minute if nothing is cached. Anthropic's docs say cache reads do not count toward that limit, so at 70% cached the counted share is about 33M per minute plus cache writes, still about 7x the tier [my inference, assumption-driven arithmetic]. Cost per run: N = 8, S0 = 3,300, d = 200 gives 8 x 3,300 + 200 x 28 = 32,000 input tokens; with the 2,800-token prefix cached (22,400 tokens), 9,600 x $3/M = $0.0288, 22,400 x $0.30/M = $0.0067, output 2,400 x $15/M = $0.036, total $0.0715 per run, about $72K per day. Architecture follows the <a href="https://vikrantsingh01.github.io/Agentic_System_Design/agentic-system-design-interviews.html">Vikrant playbook</a> (practitioner).</p>
<p><strong>Trade-offs.</strong> Central control against product velocity. Dedicated tenants cost more but isolate regulated customers.</p>
<p><strong>What I would measure.</strong> Tenant-isolation tests (release-blocking), noisy-neighbour impact, quota accuracy, adoption rate, cost attribution coverage.</p>
<p><strong>Pitfall.</strong> Centralizing everything including product logic.</p>
</details>

<details>
<summary><strong>Drill 64.</strong> Build or buy? State a position with exit criteria.</summary>
<p><strong>Decision.</strong> Buy durable execution, observability and eval tooling, and model gateways. Build the tool-gateway policy layer, tenant isolation and the eval task corpus.</p>
<p><strong>Why.</strong> Build what is your differentiator or risk, or what compliance, routing and cost constrain (Harvey built its own agent infrastructure for multi-model use, zero data retention and cost control, per its <a href="https://www.harvey.ai/blog/why-we-built-our-own-cloud-agent-infrastructure">post</a>, vendor claim). Cursor moved to Temporal rather than writing durability itself. Start without an orchestrator framework to learn the failure modes, and wrap any framework behind your own thin interface.</p>
<p><strong>Numbers.</strong> Chip Huyen: start building without an orchestrator, because abstractions can hide critical details and be hard to debug (<a href="https://huyenchip.com/2024/07/25/genai-platform.html">Huyen</a>, practitioner). Anthropic advises starting with raw API calls (<a href="https://www.anthropic.com/research/building-effective-agents">BEA</a>).</p>
<p><strong>Trade-offs.</strong> Vendor lock-in against rebuilding commodity parts.</p>
<p><strong>What I would measure.</strong> Switching cost estimate, time to first production use, incidents attributable to the dependency.</p>
<p><strong>Pitfall.</strong> Choosing a framework before you know your failure modes.</p>
</details>

<details>
<summary><strong>Drill 65.</strong> Design a customer support agent end to end, with numbers.</summary>
<p><strong>Decision.</strong> Router to deterministic flows for top intents plus a bounded agent for the long tail, with policy and approval outside the model.</p>
<p><strong>Why.</strong> Gateway with customer-session binding, a small-model router (intent, risk, language), tools scoped to this customer, <code>propose_refund</code>, output validator, policy service, approval queue above a threshold, and an idempotent executor with read-back confirmation. State is a durable workflow keyed by ticket ID, which also stops duplicate inbound events starting a second run. Eval uses past tickets including refunds that should be refused, duplicates, multilingual and injection cases, graded by end state, with pass^k.</p>
<p><strong>Numbers.</strong> Assume 200k conversations per day, 4x peak, 4 model calls each, a 5-minute mean conversation: about 2.3 conversations per second average, about 9.3 at peak, about 37 model calls per second at peak and about 2,800 conversations in flight at peak (9.3 x 300 s). Cost (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): N = 4, S0 = 5,100, d = 600 gives 4 x 5,100 + 600 x 6 = 24,000 input tokens, of which the 4,200-token static prefix x 4 = 16,800 is cached (70%) and its write premium amortizes to near zero at this rate. Cached 16,800 x $0.30/M = $0.0050; uncached 7,200 x $3/M = $0.0216; output 4 x 300 = 1,200 x $15/M = $0.018; total $0.0446 per conversation, about $8,900 per day. Without caching the same conversation is 24,000 x $3/M + $0.018 = $0.090, so caching halves the bill ([my inference, assumption-driven; re-check prices]). Design follows <a href="https://www.joinai.com/blog/ai-agent-system-design-interview">JoinAI</a> and <a href="https://cloudinterviewprep.com/agentic-systems-interview">CloudInterviewPrep</a> (practitioner). Compare with a loaded human ticket cost supplied by the interviewer.</p>
<p><strong>Trade-offs.</strong> Deflection against resolution; streaming first token against output moderation.</p>
<p><strong>What I would measure.</strong> Correct disposition, pass^5 on refund flows, prohibited-action rate (zero), cost per resolved case, recontact rate.</p>
<p><strong>Pitfall.</strong> Cross-customer cache or log leakage from a cache key without tenant.</p>
</details>

<details>
<summary><strong>Drill 66.</strong> Design a coding agent that explores a 100K-line repo, edits, runs tests and opens a PR.</summary>
<p><strong>Decision.</strong> Single agent inside a sandbox, deterministic orchestrator, plan then execute with ReAct only inside the debug loop.</p>
<p><strong>Why.</strong> 100K lines is about 500K tokens against a 200K window, so use a repo map (a few thousand tokens), then references and import graph, then ripgrep, then semantic search last, with line-range reads. The orchestrator is code and enforces budgets and termination. Stop when tests pass, retry cap, wall clock, no progress or context exhausted, and return the best attempt, not the last. No network egress, no ambient secrets. Output a diff and trace for human review and a separately authorized PR step.</p>
<p><strong>Numbers.</strong> Sizing, assuming 50,000 tasks per day at a 10-minute mean: 50,000 / 86,400 = 0.579 per second x 600 s = about 347 concurrent sandboxes on average and about 1,040 (call it 1,000) at 3x peak; 25 model calls per task is about 14.5 calls per second average and about 43 at peak. Cost per task (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): N = 25, S0 = 24K, d = 3K gives 25 x 24K + 3K x 300 = 600K + 900K = 1.5M input tokens. Conservatively assuming no cross-task prefix hits, writes are 24K + 24 x 3K = 96K x $3.75/M = $0.360, reads 1,404K x $0.30/M = $0.421, output 25 x 500 = 12.5K x $15/M = $0.1875, total $0.969 per task, about $48K per day before sandbox compute [my inference, assumption-driven]. Uncached the same task is 1.5M x $3/M = $4.50 + $0.1875 = $4.69, and halving d to 1.5K gives about $0.71. The 100K-line to 500K-token conversion assumes about 5 tokens per line [my inference]. Design follows <a href="https://codemia.io/blog/path/How-Would-You-Design-an-AI-Coding-Agent-in-a-System-Design-Interview">Codemia</a> (practitioner).</p>
<p><strong>Trade-offs.</strong> Larger context against recall; stronger model against iterations (often cheaper overall); parallel exploration against wasted tokens.</p>
<p><strong>What I would measure.</strong> Held-out pass@1, iteration-count tail, diff approval rate, coverage delta, cost per merged PR.</p>
<p><strong>Pitfall.</strong> Letting the agent delete or edit tests to pass.</p>
</details>

<details>
<summary><strong>Drill 67.</strong> Design a deep research agent. What is the crux?</summary>
<p><strong>Decision.</strong> Orchestrator and workers, with token economics as the crux.</p>
<p><strong>Why.</strong> A lead with extended thinking classifies complexity (scaling rules), saves the plan to memory, and spawns 3 to 5 subagents with explicit objective, output format, tool guidance and boundaries. Subagents write artifacts to storage and return references plus short summaries. A citation pass maps claims to sources. Run on durable execution with resume. Keep enterprise-data research and open-web research in separate sandboxes, or you build the lethal trifecta.</p>
<p><strong>Numbers.</strong> Scaling rules from Anthropic: simple fact is 1 agent with 3 to 10 calls, comparison is 2 to 4 subagents, complex is more than 10 (<a href="https://www.anthropic.com/research/multi-agent-research-system">post</a>, vendor). My illustrative budget (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): the lead makes N = 6 calls with S0 = 20K and d = 4K, so 6 x 20K + 4K x 15 = 180K input; each of 4 subagents makes N = 12 calls with S0 = 14K and d = 2K, so 12 x 14K + 2K x 66 = 300K each, 1.2M in total. Input is 1.38M plus 60K output. At about 70% cached: uncached 0.414M x $3/M = $1.242, cached 0.966M x $0.30/M = $0.290, output 60K x $15/M = $0.90, total about $2.43 per report, or about $24K per day at 10k reports (up to about $2.74 if every uncached token were also written to the cache). Concurrency: 10,000 x 480 s / 86,400 = about 56 reports in flight on average and about 167 at 3x peak [my inference, assumption-driven].</p>
<p><strong>Trade-offs.</strong> Sync subagents are simpler but block on the slowest; async improves parallelism at the price of state consistency.</p>
<p><strong>What I would measure.</strong> Coverage of required facts, citation entailment, unsupported-claim rate, completion under injected failures, cost per accepted report.</p>
<p><strong>Pitfall.</strong> Spawning 50 subagents for a simple query.</p>
</details>

<details>
<summary><strong>Drill 68.</strong> Design an AI SDR that finds prospects and sends outreach. What is the hard constraint?</summary>
<p><strong>Decision.</strong> Deliverability and legal compliance are hard constraints, so I split the agents to break the trifecta and put a deterministic compliance gate before sending.</p>
<p><strong>Why.</strong> Research agent (read-only, open web, no send tools) produces a structured brief with sources. Draft agent (no web, no send) writes from the brief and an allowed-claims KB. Deterministic gate checks suppression lists, CAN-SPAM elements, claims and unverified personalization. Human review for the first N sends, then sampling. Only the scheduler holds send credentials, with per-mailbox caps and warm-up. Treat spam rate as a circuit breaker.</p>
<p><strong>Numbers.</strong> Gmail requires senders to keep the spam rate below 0.3% (and recommends below 0.10%) and, above 5,000 messages per day, SPF, DKIM, DMARC and one-click unsubscribe (<a href="https://support.google.com/mail/answer/81126">Gmail</a>, docs). The FTC guide lists penalties up to $53,088 per violating email (inflation-adjusted yearly) and 10 business days to honor opt-outs (<a href="https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business">FTC</a>, docs). Model cost per lead (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): research reads about 40K input tokens, half cached ($0.060 uncached + $0.006 cached), the draft 5K input ($0.015) and about 2K output ($0.030), so about $0.111, budgeted at $0.15 per lead to cover rewrites. That is $15,000 per day at 100,000 leads and, at a 0.5% meeting rate (500 meetings), $30 of model cost per meeting before data, infrastructure and seats [my inference]. This design is mine; no public interview bank lists it.</p>
<p><strong>Trade-offs.</strong> Personalization depth against cost, hallucination and reputation.</p>
<p><strong>What I would measure.</strong> Meetings held per 1,000 sends randomized by account, spam complaint, unsubscribe, bounce, per-claim audit.</p>
<p><strong>Pitfall.</strong> A hallucinated "congrats on your Series B" is the signature failure.</p>
</details>

<details>
<summary><strong>Drill 69.</strong> Which metric would you not use for an agent product?</summary>
<p><strong>Decision.</strong> Any single metric that is cheap to game: deflection, cost per task alone, an uncalibrated judge score.</p>
<p><strong>Why.</strong> Deflection rewards hiding the human button. Cost per task rewards failing fast. Use cost per successful task. A one-number accuracy hides distributional failures, so report layered metrics: retrieval, trajectory, tools, safety, end-to-end outcome, cost.</p>
<p><strong>Numbers.</strong> The AIMLInterviews table of metrics that can veto a launch is a good scaffold (<a href="https://www.aimlinterviews.io/blog/genai-system-design-interview">source</a>, practitioner).</p>
<p><strong>Trade-offs.</strong> More metrics mean more dashboards and more arguments about which one wins. I name veto metrics up front.</p>
<p><strong>What I would measure.</strong> Outcome metric plus named guardrails with thresholds.</p>
<p><strong>Pitfall.</strong> Letting the outcome metric double as the incentive for the team that reports it.</p>
</details>

### New designs and newer topics

Six drills for the newer worked designs in [Chapter 11](#chapter-11) (knowledge assistant with ACLs, text-to-SQL, incident response) and the newer sections on sampling, model strategy and incident triage. They are numbered 79 to 84 so earlier drill numbers keep their meaning.

<details>
<summary><strong>Drill 79.</strong> Design an enterprise knowledge assistant over company docs that never shows anyone content they cannot read. What is the crux?</summary>
<p><strong>Decision.</strong> Permissions are an index field and a query filter, not a prompt instruction. The assistant is L0: retrieve and generate with citations, no write or send tools. I prove the filter with canary documents that fail the build if they ever appear.</p>
<p><strong>Why.</strong> Each chunk stores the principals allowed to read it; the caller's expanded principal set (user, transitive groups, domain, org:all) is computed at query time and applied as a pre-filter inside the index, before top-k. Filtering after top-k can return nothing and can reveal that something exists. A group-membership change then needs no reindex, and a document-ACL change updates chunk metadata without re-embedding. There are two staleness clocks (document-ACL lag and membership lag); if a connector exceeds its lag SLO, fail closed. Sensitive sources (HR, legal, finance) get a live permission check on the 8 reranked chunks. Link sharing defaults to private. A verifier checks each claim against its cited chunk, and a deletion must purge indexes, caches, traces and eval snapshots.</p>
<p><strong>Numbers.</strong> Assume 20,000 employees, 25% active at 6 questions each: 30,000 questions per day, 0.35 per second average, 1.74 at 5x peak, about 14 in flight at peak (1.74 x 8 s). Cost (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): a fixed pipeline of 3 calls (rewrite, generate, verify) with 12K input tokens, of which a 3K static prefix is cached, and 650 output tokens: 9,000 x $3/M = $0.027, 3,000 x $0.30/M = $0.0009, 650 x $15/M = $0.00975, total $0.0377 per question, about $1,130 per day. The index is 5M documents x 10 chunks = 50M chunks x 4,096 bytes, about 205 GB of raw vectors [my inference]. On the ALCE benchmark, even the best models lacked complete citation support 50% of the time on ELI5 (<a href="https://arxiv.org/abs/2305.14627">Gao et al.</a>, paper; models have improved since). Contextual embeddings plus BM25 plus reranking cut the top-20 retrieval failure rate from 5.7% to 1.9% (<a href="https://www.anthropic.com/news/contextual-retrieval">Anthropic</a>, vendor claim). The 15-minute freshness and 5-minute revocation targets are mine, not a standard.</p>
<p><strong>Trade-offs.</strong> Index-side ACLs are fast but can be stale; live source checks are fresh but slow and quota-limited. One shared index with filters is cheap; per-team indexes isolate more at higher cost. Verifying every claim is safer and slower.</p>
<p><strong>What I would measure.</strong> Canary leaks in any answer, citation, snippet, trace or cache (zero, release-blocking), recall@k per ACL tier, p99 revocation and deletion time against the SLO, groundedness against human labels, abstention rate.</p>
<p><strong>Pitfall.</strong> Telling the prompt "only use documents the user may read", or keying an answer cache without the caller's principal set.</p>
<p><strong>Follow-up the interviewer will ask:</strong> Someone is removed from a group at 9:00. When can they still see documents? <strong>Answer.</strong> Until the membership clock expires: the expansion is version-stamped with a short TTL, so there is no reindex, only a fresh expansion. For sensitive sources the late check closes the gap, and a connector past its lag SLO fails closed. I would prove the p99 against the 5-minute target with a revocation drill on a canary document.</p>
</details>

<details>
<summary><strong>Drill 80.</strong> A business user asks "what was revenue last quarter?" Design the text-to-SQL agent. What is its signature failure?</summary>
<p><strong>Decision.</strong> Semantic layer first: certified metrics are answered by a deterministic metric API, and text-to-SQL handles only the long tail. The query runs under the caller's own role on a read-only replica, with a parser gate and a plain-EXPLAIN cost gate in front. Autonomy is L0 to L1: read-only, shows its work.</p>
<p><strong>Why.</strong> The signature failure is correct SQL with the wrong business definition: gross versus net revenue, a 7-day versus 28-day active user, a fiscal quarter treated as calendar, test accounts counted, or a join fan-out inflating a sum. So definitions are data: a versioned semantic layer, glossary retrieval, certified tables, and a clarifying question (at most two) when a term has several definitions. The answer carries the SQL, the definitions used and data freshness. Gates are deterministic: parse to an AST, one SELECT, allowlisted tables, LIMIT, partition filter, plain EXPLAIN (never EXPLAIN ANALYZE, which executes the statement), statement timeout. Row-level security, column masking and PII masking live in the database role, not the prompt; results are untrusted data.</p>
<p><strong>Numbers.</strong> Assume 12,000 questions per day, 4x peak, 20 s each: 0.139 per second, 0.556 at peak, about 11 in flight at peak. Cost (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): N = 4, S0 = 6K, d = 1K gives 4 x 6K + 1K x 6 = 30K input tokens, of which an 8K static prefix is cached: 22,000 x $3/M = $0.066, 8,000 x $0.30/M = $0.0024, output 1,200 x $15/M = $0.018, total $0.0864 per question, about $1,040 per day. The warehouse bill is separate: at an illustrative $5 per TB, one 500 GB scan costs $2.50, and if 1% of 12,000 questions escaped the cost gate that is 120 x $2.50 = $300 per day [my inference; the $5/TB is my assumption]. Capability numbers are stale: ChatGPT reached 40.08% on BIRD against a human 92.96% (<a href="https://arxiv.org/abs/2305.03111">Li et al.</a>, paper), and an o1-preview code agent solved 21.3% of Spider 2.0 tasks versus 91.2% on Spider 1.0 (<a href="https://arxiv.org/abs/2411.07763">Lei et al.</a>, paper). An expert audit found annotation error rates of 52.8% in BIRD Mini-Dev and 62.8% in Spider 2.0-Snow (<a href="https://arxiv.org/abs/2601.08778">arXiv 2601.08778</a>, paper). dbt Labs' small benchmark (11 questions, 20 runs each) reported 90.0% for text-to-SQL versus 98.2% for its semantic layer on claude-sonnet-4-6 (<a href="https://docs.getdbt.com/blog/semantic-layer-vs-text-to-sql-2026">dbt Labs</a>, vendor claim, tiny sample).</p>
<p><strong>Trade-offs.</strong> Semantic-layer coverage versus ad hoc flexibility; clarifying questions add friction but silent wrong answers cost more; per-user warehouse roles mean more connection management, but a service account with app-layer filters is a filter the model helped apply, not a control.</p>
<p><strong>What I would measure.</strong> Result-set equivalence on a frozen snapshot against owner-reviewed gold, owner-approved definition used, clarify-or-abstain correctness, blocked-write attempts, bytes scanned, model cost, all as separate scores.</p>
<p><strong>Pitfall.</strong> One accuracy number from execution match against a gold query that shares the same wrong definition.</p>
<p><strong>Follow-up the interviewer will ask:</strong> Your eval says 92% execution accuracy. Do you ship? <strong>Answer.</strong> Not on that alone. Execution match passes if the gold shares the mistake, and matching on one database can pass by accident; Zhong et al. found the original Spider metric had a 2.5% false-negative rate on average and 8.1% in the worst case (<a href="https://arxiv.org/abs/2010.02840">paper</a>). I want gold reviewed by the metric owner, test-suite evaluation over perturbed databases, role-tiered canary rows, tie-out against certified dashboards, and the definition-correctness score reported separately.</p>
</details>

<details>
<summary><strong>Drill 81.</strong> Design an incident-response agent that can restart services. How much autonomy, and what stops it making the outage worse?</summary>
<p><strong>Decision.</strong> The agent is advisory and gets autonomy per action class, not per agent. Reading telemetry and drafting the timeline run alone (L3); customer comms and bounded reversible remediation need human approval of the exact action (L2); rollbacks stay L2; failover, deletion, schema and IAM changes are suggest-only (L1) under human break-glass. It never gets a shell: runbooks are typed tools executed by a deterministic executor.</p>
<p><strong>Why.</strong> Dedupe first: group alerts by topology, time window and fingerprint into one incident_id, with a per-service action lock so a human and the agent never change the same service at once. The cap lives in the tool, not the prompt: in Amazon's 2017 S3 outage a playbook command with one wrong input removed a larger set of servers than intended, and AWS then changed the tool to remove capacity more slowly and block removal below a subsystem's minimum (<a href="https://aws.amazon.com/message/41926/">AWS postmortem</a>, vendor). Preconditions are checked against live state, postconditions against an SLI, and the executor stops and reverts if the SLI worsens. Each approved action gets a credential scoped to one resource and tied to the incident and approval; AWS STS AssumeRole has a 900-second minimum session, so the executor and policy must bound the action, not the TTL alone (<a href="https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRole.html">AWS docs</a>). Logs and tickets are untrusted input. The agent runs outside the failure domain it diagnoses.</p>
<p><strong>Numbers.</strong> Assume 3,000 raw alerts per day grouped about 20:1 into 150 incidents, 45-minute sessions, 10x peak: about 4.7 sessions in flight on average and about 47 at peak, 0.35 model calls per second at peak. Capacity is not the constraint. Cost (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): N = 20, S0 = 15K, d = 4K gives 20 x 15K + 4K x 190 = 1.06M input tokens; writes 91K x $3.75/M = $0.341, reads 969K x $0.30/M = $0.291, output 8K x $15/M = $0.12, total $0.752 per incident, about $113 per day. Ungrouped, 3,000 runs x $0.752 = $2,256 per day, 20x more, with conflicting actors [my inference; the 20:1 ratio is my assumption]. On capability, IBM's ITBench reported agents resolving only 13.8% of its SRE scenarios (<a href="https://arxiv.org/abs/2502.05352">Jha et al., Feb 2025</a>, paper, stale).</p>
<p><strong>Trade-offs.</strong> Typed runbooks are safe but cover less than a shell. Running inside the production network gives access but shared fate; running outside gives independence and less access. Per-class promotion is precise but more bookkeeping than one autonomy dial.</p>
<p><strong>What I would measure.</strong> MTTR by incident class against a matched control randomized by rotation or service, wrong-remediation rate (zero in the release set), approval acceptance rate and latency, evidence-hallucination rate (claims with no backing tool result), alert-merge precision, recurrence within 24 hours.</p>
<p><strong>Pitfall.</strong> Judging by MTTR alone, because an agent can lower it by muting or auto-resolving the page.</p>
<p><strong>Follow-up the interviewer will ask:</strong> If its eval looks good, why not let it remediate automatically? <strong>Answer.</strong> Mid-incident the system is already outside its normal envelope, evidence is incomplete, responders are under pressure, and the blast radius of a mistake is largest when spare capacity is low. Cost is not the binding constraint ($113 per day), blast radius is. I promote one action class at a time after the gates and a canary period, and one wrong remediation demotes the class to L2 automatically.</p>
</details>

<details>
<summary><strong>Drill 82.</strong> "Is your agent deterministic?" Can you just set temperature to 0?</summary>
<p><strong>Decision.</strong> No. I make the harness deterministic where I can and treat the model as a noisy component: recorded model outputs for replay, pinned dated model IDs, idempotent tools, k trials per task, and an A/A run to measure noise before I set a regression gate.</p>
<p><strong>Why.</strong> Greedy sampling is deterministic given identical logits, but the logits vary. Thinking Machines argues the main cause is missing batch invariance: kernels pick different reduction strategies as the batch size changes, and batch size depends on other users' load, so your hidden input is someone else's traffic. Mixture-of-experts routing adds more. Agents suffer more than chat because the output feeds back as input: one flipped token changes every later context, so two runs can take different tool paths and never reconverge (my inference). On Anthropic's newest models you cannot lower temperature at all: API version 2026-10-21 returns a 400 error if a request sends temperature, top_p or top_k, and Claude 4.7 and later accept only the defaults (<a href="https://platform.claude.com/docs/en/api/migration-2026-10-21">migration guide</a>, docs). A seed, where offered, is best effort. Pinning a snapshot buys time, not permanence, because deprecation notices are finite.</p>
<p><strong>Numbers.</strong> 1,000 completions of one prompt at temperature 0 on Qwen3-235B-A22B-Instruct produced 80 unique completions, identical for the first 102 tokens; with batch-invariant kernels all 1,000 matched, at a cost of 26 s versus 42 s in their vLLM test, about 1.6x slower (<a href="https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/">Thinking Machines</a>, practitioner research; the ratio is my arithmetic). Atil et al. ran five LLMs on eight tasks over 10 runs at "deterministic" settings and saw accuracy vary by up to 15% across runs, with a best-to-worst gap up to 70% (<a href="https://arxiv.org/abs/2408.04667">paper</a>).</p>
<p><strong>Trade-offs.</strong> Self-hosting with batch-invariant kernels buys exact reproducibility at about 1.6x the latency in that test and an infrastructure bill. Hosted APIs are cheaper and noisier.</p>
<p><strong>What I would measure.</strong> Run-to-run spread on an unchanged baseline (A/A), pass rate with spread over k trials, model ID and any fingerprint per trace, replay fidelity from recorded outputs.</p>
<p><strong>Pitfall.</strong> Believing temperature 0 plus a seed makes a regression gate reliable.</p>
<p><strong>Follow-up the interviewer will ask:</strong> A gate flagged a 2-point drop after a prompt change. Is it real? <strong>Answer.</strong> I do not know until I know the noise. I run the unchanged baseline twice on the same task set to size the A/A spread, run k trials per task on both arms, compare paired, and set the gate above the noise. To reproduce a single production failure I replay the recorded trajectory, because a fresh model call may not reproduce it.</p>
</details>

<details>
<summary><strong>Drill 83.</strong> Would you fine-tune the model? When would you self-host open weights instead of calling an API?</summary>
<p><strong>Decision.</strong> Not first. I build the eval, exhaust prompts, tools and workflow changes, and fine-tune only when four things hold: an eval shows a gap those cannot close, the task distribution is stable, I can produce at least hundreds of verified trajectories, and the gain pays for itself in cost, latency, privacy or quality. For RL I need a verifier I trust. I self-host only for residency or air-gap, or when sustained utilization stays above a break-even I compute.</p>
<p><strong>Why.</strong> The cheapest reversible lever comes first: prompt and tools, then SFT for format, tool schemas and style, DPO for preferences that are easy to compare, RLVR when the end state is checkable, distillation for a narrow task at lower cost. A fine-tune has the lifetime of its base model and of the vendor's program: OpenAI's fine-tuning pages (read 2026-11-29) say the platform is closed to new users and fine-tuned models stay available only until their base model shuts down. The dataset, recipe and eval are the assets; every base-model upgrade reruns the pipeline. Training data comes from production traces: keep end-state-verified successes with no human override, redact PII, dedupe, hold out the newest weeks, and turn failed runs plus the human-corrected version into DPO pairs. Beware survivorship bias, feedback loops, stale tool schemas baked into weights and eval leakage.</p>
<p><strong>Numbers.</strong> Self-hosting beats the API when utilization u exceeds u* = (C + F) / (T x 3600 x P), with C node cost per hour, F overhead per hour, T sustained tokens per second and P the API price per token. Assumptions, not quotes: C = $4.00/hour, F = $2.00/hour, T = 2,500 tokens/s, P = $1.00/M. Tokens per hour at full load = 2,500 x 3,600 = 9.0M; $4.00 / 9.0M = $0.444/M gives u* = 44% with F = 0, and ($4.00 + $2.00) / 9.0M = $0.667/M gives u* = 67% with F. An interactive load with a 3:1 peak-to-average ratio provisioned for peak averages 1/3 = 33% utilization, so the API wins [my inference]. KV cache for an assumed 8B-class shape (32 layers, 8 KV heads, head dimension 128, 2 bytes) is 2 x 32 x 8 x 128 x 2 = 131,072 bytes per token, so a 20k-token agent context is 2.62 GB and 20 concurrent agents hold about 52 GB before weights [my inference]. FireAct fine-tuned Llama2-7B on 500 GPT-4 trajectories and reports a 77% HotpotQA performance increase, in one narrow search-QA setting (<a href="https://arxiv.org/abs/2310.05915">paper</a>).</p>
<p><strong>Trade-offs.</strong> A tuned small model is cheap and fast but locks in an eval and retraining burden; a frontier model plus prompt ships fast and migrates across upgrades for free. Self-hosting buys control and costs capacity, patching and failover ownership.</p>
<p><strong>What I would measure.</strong> Cost per successful task, eval delta against the prompted baseline on a time-split held-out set, retrain cost per base-model upgrade, GPU utilization against u*.</p>
<p><strong>Pitfall.</strong> Comparing price per token without comparing cost per successful task, or fine-tuning knowledge that changes weekly.</p>
<p><strong>Follow-up the interviewer will ask:</strong> The base model is upgraded next quarter. What happens to your fine-tune? <strong>Answer.</strong> It is retired with the base, so I rerun the pipeline: versioned dataset, recipe and eval gate, then shadow and canary. Triggers are a base-model change, a tool-schema change, an eval score below the gate, or the verified dataset doubling. A prompt-only system carries none of that tax, which is the strongest argument for staying on prompts until the gap is proven.</p>
</details>

<details>
<summary><strong>Drill 84.</strong> A customer says the agent issued a wrong refund yesterday. Walk me through the first hour.</summary>
<p><strong>Decision.</strong> If harm is continuing, contain first with the narrowest flag. Then investigate in order: read the full trace to the first wrong step, classify, bisect the release bundle, replay with recorded tool results over many trials, verify the fix counterfactually, size the blast radius, and file a regression case.</p>
<p><strong>Why.</strong> This needs a trace per run with the release bundle ID, tenant, raw tool arguments and results, retrieved chunks and policy decisions; if the trace is missing, that is the first finding. At the first wrong step ask whether the needed information was in context: no means retrieval, tool or environment; yes with a bad sequence means plan; yes with the instruction ignored means model; an allowed action that should have been blocked means policy. The class chooses the fix, so a prompt tweak before classifying is the common mistake. Bisect model, prompt, tools, index and policy one axis at a time, and check the ingestion log, since an index can change without a deploy. Containment ladder: disable one tool, disable for one tenant, no-write mode, clamp the budget, roll back last. Blast radius separates runs that attempted the action, runs that executed it (join to the idempotency-key ledger) and runs a human approved. The postmortem is blameless, and the regression case must fail on the bad bundle at roughly the observed rate and pass on the fix.</p>
<p><strong>Numbers.</strong> One clean replay proves nothing. If the failure rate under the bad bundle is 0.3 per run, 10 trials see at least one failure with probability 1 - 0.7^10, about 97%. If it is 0.05, you need n with 1 - 0.95^n at least 0.95, so n at least ln 0.05 / ln 0.95 = 58.4, or 59 trials. With zero failures in n trials, the 95% upper bound on the failure rate is 1 - 0.05^(1/n): about 26% at n = 10 and about 5% at n = 59 [my inference, arithmetic].</p>
<p><strong>Trade-offs.</strong> Containing first costs availability (a disabled tool or a no-write mode degrades the product); a rollback is blunter than a flag and strands runs pinned to the old version.</p>
<p><strong>What I would measure.</strong> Time to detect and time to contain, share of incidents with a complete trace, attempted versus executed versus approved counts, regression-case coverage by failure class.</p>
<p><strong>Pitfall.</strong> Declaring victory because the replay passed once, or starting the blast-radius window at the first report instead of the first run on the bad bundle.</p>
<p><strong>Follow-up the interviewer will ask:</strong> You replayed the failing input 10 times and it passed every time. Done? <strong>Answer.</strong> No. Zero failures in 10 trials still allows a failure rate up to about 26% at 95% confidence. I would run about 59 trials to bound it near 5%, check whether the recorded tool result at the failing step was an error that points to the environment, and keep the incident open until the regression case fails on the old bundle and passes on the fix.</p>
</details>


### Curveballs and pivots

Short, high-frequency follow-ups. Each has a one-line pivot you can say in ten seconds, then a fuller answer.

<details>
<summary><strong>Drill 70.</strong> "What if the agent gets stuck?"</summary>
<p><strong>Decision.</strong> Step cap, repeated-call and error-fingerprint detector, escalation with the trace.</p>
<p><strong>Why.</strong> I also return a safe partial result with a termination reason, alert on budget-exhausted rate, and add the trajectory to the regression set.</p>
<p><strong>Numbers.</strong> Fingerprint repetition of 3 or more and oscillating pass counts (45, 47, 45, 47) are cheap detectors (<a href="https://codemia.io/blog/path/How-Would-You-Design-an-AI-Coding-Agent-in-a-System-Design-Interview">Codemia</a>, practitioner).</p>
<p><strong>Trade-offs.</strong> Aggressive stuck detection kills slow-but-correct runs.</p>
<p><strong>What I would measure.</strong> Stuck-run rate, time to detection, escalation quality.</p>
<p><strong>Pitfall.</strong> Relying on the model to notice it is looping.</p>
</details>

<details>
<summary><strong>Drill 71.</strong> "This is too expensive."</summary>
<p><strong>Decision.</strong> Per-task budget first, then route, cache, cap and gate by task value.</p>
<p><strong>Why.</strong> Check the distribution tail before the mean. Route small models to mechanical steps, use prompt caching, cap steps and output tokens, and only use multi-agent where value justifies the 15x.</p>
<p><strong>Numbers.</strong> Cache read 0.1x (0.05x on Sonnet 5.5 and Opus 5.5 as of the source date), 15x for multi-agent (<a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching">docs</a>, <a href="https://www.anthropic.com/research/multi-agent-research-system">Anthropic</a>). For a 30-turn agent the worked example in Drill 10 cuts $4.635 to $0.935, about 5.0x end to end.</p>
<p><strong>Trade-offs.</strong> Every saving needs a quality gate.</p>
<p><strong>What I would measure.</strong> Cost per successful task and p99 run cost.</p>
<p><strong>Pitfall.</strong> Cutting cost by cutting retries that were buying correctness.</p>
</details>

<details>
<summary><strong>Drill 72.</strong> "The model hallucinates a tool call."</summary>
<p><strong>Decision.</strong> Schema validation before execution, with the error returned as an observation, plus sandbox and approval before side effects.</p>
<p><strong>Why.</strong> Reject calls to unknown tools or invalid arguments, let the model retry within the step budget, and require approval for irreversible effects. Ground claims with a tool-call ledger.</p>
<p><strong>Numbers.</strong> Strict schemas remove shape errors only, not semantic ones (see Drill 31).</p>
<p><strong>Trade-offs.</strong> Retry loops cost steps.</p>
<p><strong>What I would measure.</strong> Invalid-call rate per tool, recovery rate after an error.</p>
<p><strong>Pitfall.</strong> Executing whatever parses.</p>
</details>

<details>
<summary><strong>Drill 73.</strong> "Which framework would you use?"</summary>
<p><strong>Decision.</strong> The orchestration pattern is the design decision. I own the loop and the state and borrow durable execution, tracing and MCP plumbing.</p>
<p><strong>Why.</strong> Write the 30-line loop first. Adopt a framework only for the parts you would otherwise rebuild badly, behind your own interface, because the landscape churns. Use a graph runtime where you need resumable, branching, human-gated workflows.</p>
<p><strong>Numbers.</strong> Anthropic says frameworks can obscure prompts and recommends starting with raw API calls (<a href="https://www.anthropic.com/research/building-effective-agents">BEA</a>), though that page now carries a note that the tooling landscape has since changed.</p>
<p><strong>Trade-offs.</strong> Speed to demo against debuggability and lock-in.</p>
<p><strong>What I would measure.</strong> Time to debug a bad trace, share of framework code you would have to replace.</p>
<p><strong>Pitfall.</strong> Reciting a framework feature list instead of a decision.</p>
</details>

<details>
<summary><strong>Drill 74.</strong> "Does a bigger context window fix it?"</summary>
<p><strong>Decision.</strong> No. It is slower, costlier and suffers context rot.</p>
<p><strong>Why.</strong> Curate the smallest high-signal token set, use just-in-time retrieval via lightweight references, and keep large outputs outside context.</p>
<p><strong>Numbers.</strong> See Drill 23 (<a href="https://research.trychroma.com/context-rot">Chroma</a>).</p>
<p><strong>Trade-offs.</strong> Convenience against quality and cost.</p>
<p><strong>What I would measure.</strong> Accuracy at different fill levels on my tasks.</p>
<p><strong>Pitfall.</strong> Quoting needle-in-a-haystack results.</p>
</details>

<details>
<summary><strong>Drill 75.</strong> "A user says the agent got stuck for 20 minutes and charged $40. What would have prevented it?"</summary>
<p><strong>Decision.</strong> Hard budgets in code, a loop detector, per-tool timeouts with heartbeats and a kill switch.</p>
<p><strong>Why.</strong> Budgets for steps, wall clock, tokens and dollars per task. Effort-scaling rules in the lead prompt (Anthropic's early failure was 50 subagents for a simple query). Per-tenant dollar cap with alerts, and an alert on runs above p99 cost. A termination reason that returns a partial result. Afterwards the trajectory joins the regression set.</p>
<p><strong>Numbers.</strong> Anthropic reported spawning dozens of subagents for simple queries before it added effort-scaling rules (<a href="https://www.anthropic.com/research/multi-agent-research-system">post</a>, vendor).</p>
<p><strong>Trade-offs.</strong> Budgets sometimes truncate valuable long runs.</p>
<p><strong>What I would measure.</strong> Budget-exhausted rate, p99 cost per run, time to kill.</p>
<p><strong>Pitfall.</strong> A monthly bill as the only cost control.</p>
</details>

<details>
<summary><strong>Drill 76.</strong> Design a realtime voice agent. What is the latency budget?</summary>
<p><strong>Decision.</strong> Use time to first audio, not total turnaround. Co-locate speech-to-text, the model and text-to-speech, and stream every stage.</p>
<p><strong>Why.</strong> Cascaded pipeline: transport, endpointing, streaming speech-to-text with partials, a streaming model primed early, sentence-chunked text-to-speech, and barge-in that cancels speech and the model stream. Tool calls go behind a gateway with filler speech. A speech-to-speech model removes hops but trades controllability and auditability.</p>
<p><strong>Numbers.</strong> ElevenLabs gives an illustrative budget of about 680 ms p50 and about 1,560 ms p95 time to first audio, with model time to first token of 250 ms p50 and 600 ms p95 (<a href="https://elevenlabs.io/blog/voice-agent-latency-optimization">ElevenLabs</a>, vendor, illustrative). The human turn gap is about 200 ms and responses over about 800 ms feel slow (<a href="http://soniox.com/wiki/voice-agent-latency-budget">Soniox</a>, vendor).</p>
<p><strong>Trade-offs.</strong> Tighter endpointing cuts latency and risks truncating users.</p>
<p><strong>What I would measure.</strong> Time to first audio p50 and p95 by region, false-endpoint rate, barge-in correctness, dead air from tool latency.</p>
<p><strong>Pitfall.</strong> Reporting average latency when p95 under load is what users feel.</p>
</details>

<details>
<summary><strong>Drill 77.</strong> Design a browser or computer-use agent.</summary>
<p><strong>Decision.</strong> Prefer an API. Otherwise an observe, propose one typed action, policy check, execute, verify loop in an isolated container.</p>
<p><strong>Why.</strong> Use the accessibility tree plus a sanitized screenshot, one action at a time, element references invalidated after each state change, approval for submit or pay actions, secrets in a vault not in model context, and blocked arbitrary egress. Page text is untrusted: private session plus untrusted page plus ability to act is the trifecta in the wild. Verify post-conditions before the next action and stop on mismatch. Make the task asynchronous with progress streaming.</p>
<p><strong>Numbers.</strong> WebArena's best GPT-4 agent reached 14.41% versus 78.24% for humans in 2023 (<a href="https://arxiv.org/abs/2307.13854">paper</a>) and OSWorld 12.24% versus 72.36% in 2024 (<a href="https://arxiv.org/abs/2404.07972">paper</a>). Both numbers are stale, and secondary reports put current scores much higher, but I did not verify the current state of the art, so I say reliability (pass^k) is the product problem. Sizing and cost match the browser design in <a href="#chapter-11">Chapter 11</a> (teaching price row: $3/$15 per M, cache write 1.25x, read 0.1x): 10,000 tasks per day at 120 s is 13.9 browsers on average and about 70 at 5x peak; N = 30 steps, S0 = 8K, d = 1.5K gives 30 x 8K + 1.5K x 435 = 892.5K input tokens; writes 51.5K x $3.75/M = $0.193, reads 841K x $0.30/M = $0.252, output 6K x $15/M = $0.09, about $0.54 per task and $5.4K per day, at about 3.5 model calls per second on average and 17 at peak [my inference].</p>
<p><strong>Trade-offs.</strong> Accessibility tree is cheap and precise but incomplete; screenshots are general but expensive.</p>
<p><strong>What I would measure.</strong> Task success at a fixed step budget, cost and steps per task, unsafe-action block rate, post-action verification rate.</p>
<p><strong>Pitfall.</strong> Running in the user's real logged-in browser.</p>
</details>

<details>
<summary><strong>Drill 78.</strong> Close by giving me your three biggest trade-offs and what would reverse each.</summary>
<p><strong>Decision.</strong> Name the call, the rejected alternative and the reversal evidence, then a 90-second summary.</p>
<p><strong>Why.</strong> Example for a support agent: workflow for top intents with a bounded agent for the tail, reversed if the long-tail gap persists after tuning. RAG over fine-tuning, reversed if a stable behaviour gap remains that RAG and prompting cannot close. Approval for writes in V1, reversed when wrong-action rate stays under threshold for N weeks. Summary: V1 and its autonomy level, the one uncertain decision, identity and policy outside the model, the critical failure and its containment, the first scale limit, what I rejected, and the gates to ship.</p>
<p><strong>Numbers.</strong> Closing script adapted from the <a href="https://vikrantsingh01.github.io/Agentic_System_Design/agentic-system-design-interviews.html">Vikrant playbook</a> and <a href="https://www.aimlinterviews.io/blog/genai-system-design-interview">AIMLInterviews</a> (practitioner).</p>
<p><strong>Trade-offs.</strong> A concrete close can be disagreed with, which is the point.</p>
<p><strong>What I would measure.</strong> What I would measure first in production.</p>
<p><strong>Pitfall.</strong> Ending with "and then we would monitor it".</p>
<p><strong>Follow-up the interviewer will ask:</strong> The interviewer pushes back: "I think you over-engineered it." What do you say? <strong>Answer.</strong> Agree where they are right and cut. I say which components I would drop for V1 and which requirement each one served, then name the single piece I would not drop (usually authorization outside the model) and why.</p>
</details>

### Your 90-second close

> **Interview angle:** Finish every design with this, filled in. "V1 is [X] at autonomy level [N]. The uncertain decision is [Y]; everything else is deterministic. Identity, policy, budgets and credentials live outside the model. The critical failure is [Z], contained by [control] and recovered by [path]. The first scale limit will be [quota, queue or sandbox pool], so I would measure [metric] first. I rejected [alternative] because [reason], and I would switch if [evidence]. I would ship when outcome, safety, reliability, latency and cost gates beat the simpler baseline." (Adapted from the [Vikrant playbook](https://vikrantsingh01.github.io/Agentic_System_Design/agentic-system-design-interviews.html), practitioner.)

### Common mistakes across all drills

- Starting with framework or vector-database names before the scope is agreed.
- Drawing infrastructure boxes for twenty minutes without reasoning about agent behavior.
- Putting policy in the prompt instead of code.
- Naming only "hallucination" as the failure mode.
- Skipping evaluation, or "we would monitor it" with no named signal.
- Reporting a write as done before the system of record confirms it.
- Treating a timeout as a failure and retrying a side effect blindly.
- A shared admin credential for the agent.
- No tokens per task or per-task cost ceiling.
- A one-number eval.
- Over-explaining 101 concepts to a staff interviewer.

For the framework behind these answers see [Chapter 11](#chapter-11). For the evidence base see [Chapter 13](#chapter-13).
