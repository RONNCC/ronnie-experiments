# Part II — The interview

## 3. The simulated interview

The simulator below plays a full staff-level AI-agent system design interview, set in prior authorization (PA, the insurer's permission step before it pays for a drug). You play the **candidate**. The interviewer asks; you see a model answer, why it scores, what the interviewer is really testing, and the weak answers to avoid. The architecture diagram beside it grows as your design does.

### How to use the simulator

1. **Press Play main path first.** It runs the 31-turn spine, about 55 minutes of interview, from "Design an AI agent that handles prior authorizations..." to "Any questions for us?". Read it once start to finish before you branch.
2. **Say the answer out loud before you open it.** Read the interviewer's turn, talk for 90 seconds, then reveal. The model answers are 80 to 220 words because that is how long a good spoken answer runs. If yours was shorter, you probably skipped an assumption or a tradeoff.
3. **Check four things after every reveal.** Did I state an assumption? Did I make a decision? Did I name what it costs? Did I point at the diagram?
4. **Pick the follow-up the interviewer asks.** Each turn lists two or three follow-up questions as buttons. The first is the *likely* one (the main path). The others are *possible* follow-ups the interviewer might ask instead, and *curveballs* that test judgment under pressure. Practise the curveballs; they are where staff-level answers separate from senior ones.
5. **Read "Why this answer", "What they are probing" and "Weak answers" last.** They explain the hidden scoring. If you only read the answer you will memorise words; if you read the reasons you will be able to produce a new answer to a question not in the simulator.
6. **Share a path.** The address bar records your route (`#sim=...`), so you can send a colleague the exact branch you want to drill.

There are 75 turns: the 31-turn spine and 44 branches. Every branch ends by returning to the spine, so every path reaches the final turn.

Branches worth drilling for a role like this one, because a team that builds evaluation and workflow infrastructure will ask them:

- **Evaluation day to day** (after the evaluation question): the two-tier loop, paired comparisons, frozen test labels, who owns the labels.
- **In-house versus frontier models** and **scaffold optimisation** (after the cost question): a per-step rule, and a search that does not overfit.
- **Workflow specifics** (after the orchestration question): signals and timers for multi-day pends, determinism, history growth, versioning.
- **Edits to training and evaluation data** (after the human review question): triage before trust.
- **On-call** (after the scale question) and **splitting the system across three teams** (after the 90-day plan).

### Numbers used in the simulator

Prices are **list prices as of November 2026**, per million tokens: a small model at $0.10 input and $0.50 output, a mid-tier model at $2 input and $10 output. For a 100-page chart of about 65,000 tokens, core model spend is about **$0.30 per case** and the planning range is **$0.30 to $1.50** with retries, long charts and a portal agent. The human baseline is about 20 minutes, or **about $10**, at $30 an hour. Prices date quickly; if you quote them, say "list price as of this month" and that you would keep them in config.

### The 45-minute time plan

Real interviews rarely run to the clock. This table is the plan to hold in your head. The simulator's spine runs about 55 minutes, so for a 45-minute slot, drop the optional rows marked "skip if short".

| Minutes | Phase | What you do | Stage on the diagram | Skip if short? |
|---|---|---|---|---|
| 0 to 3 | Clarify | Restate the problem, admit the domain gap once, ask 5 to 7 questions with defaults | 0 | No |
| 3 to 8 | Requirements | Functional scope, non-goals, ranked non-functional requirements, autonomy dial | 0 | No |
| 8 to 12 | Estimates | Cases per day, open workflows, pages and tokens, cost per case versus human time | 0 | Shorten, never skip |
| 12 to 17 | v0 | The smallest safe end-to-end loop, the case data model, what you leave out | 1 | No |
| 17 to 20 | Coverage check | "Does this need PA?", rule sources, three-valued answers | 2 | Merge into v0 |
| 20 to 27 | Chart evidence | Ingest, OCR, retrieval, cited extraction, verifier | 3 | No |
| 27 to 32 | Policy knowledge | Versioned policies, checklists, deterministic evaluator, UNKNOWN handling | 4 | No |
| 32 to 37 | Orchestration and submission | Durable workflow, adapters, idempotency, pends | 5 | No |
| 37 to 40 | Human in the loop | Review screen, routing lanes, rubber-stamp defence | 6 | Shorten |
| 40 to 43 | Evaluation | Gold set, offline harness, shadow, rollout ladder | 7 | No |
| 43 to 45 | Safety and scale | PHI boundary, gateway, audit, tenants, cost tiers | 8 to 9 | Shorten; one sentence each if pressed |
| Last 3 | Wrap-up | 90-day plan, then your questions | 10 | Appeals and the learning loop: one sentence |

Two rules for the clock. First, **stop at the first checkpoint and ask "does this level of detail work for you?"** Interviewers redirect you toward what they care about, and a branch you were pulled into is still scored. Second, if you are behind schedule, **cut depth, not coverage**: it is better to name every stage in one sentence than to finish three stages perfectly.

<div class="lab" data-lab="interview-sim"></div>

### Making assumptions out loud: eight templates

This interview does not test healthcare knowledge. It tests whether you can build a sound design on top of facts you are not sure of, and say so. Use these eight phrasings, and fill in the blanks from the chapters.

1. **State and invite correction.** "I'll assume [fact] because [reason]. Tell me if that's wrong, because it would change [decision]."
2. **Ask instead of recite.** "I believe [domain fact], but I'd want you to confirm it, since I haven't worked with it directly."
3. **Give a default so you never stall.** "If you'd rather I assume, I'll take [default] and keep going."
4. **Label your numbers.** "This is my assumption, not a measured number: [number]. The conclusion holds unless it is off by more than [factor]."
5. **Separate what you know from what you infer.** "What I know: [x]. What I'm inferring: [y]. What I'd verify first: [z]."
6. **Name the decision the assumption drives.** "This matters because if [assumption] is false, I'd switch from [design A] to [design B]."
7. **Park a detail honestly.** "That's a regulation detail I'd confirm with counsel. For the design, what matters is [principle], and I'd build for that."
8. **Close the loop at the end.** "I made several assumptions today about [volumes, channels, review]. Which of them were wrong? That's what I'd learn first."

A box to copy onto your card: *assume, decide, cost, point.* Every answer states an assumption, makes a decision, names its cost, and points at a box on the diagram.
