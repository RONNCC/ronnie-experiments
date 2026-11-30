# Designing a Prior Authorization AI Agent

## 0. Orientation: what this page is and how to use it tonight

### What this page is

This is a study guide and a simulator for one interview: a staff-level (or senior-staff) AI-agent system design round, set in healthcare, at a company that sells to health systems (Latent Health, latenthealth.com). The interviewer's opening prompt, which this book assumes, is:

> Design an AI agent that handles prior authorizations for a health system's specialty pharmacy (a GLP-1 weight-loss drug or a biologic, for example), from the moment a prescription is written to the payer's decision.

**Prior authorization** (PA, also "prior auth") means: before an insurer pays for a drug or procedure, the provider must send proof that it is medically necessary, and wait for a decision. Chapter 1 explains the rest in ten minutes.

The most important framing in this book: **this is a general AI-agent system design interview that happens to be set in healthcare.** You are not being tested on healthcare trivia. A reasonable interviewer knows you may be new to the domain. What wins is the same thing that wins in any staff-level design round:

- You state assumptions out loud ("I'll assume X; tell me if that's wrong") and ask the interviewer to confirm domain facts instead of reciting them.
- You design for requirements and non-functional requirements (NFRs: latency, reliability, cost, safety), with back-of-envelope numbers.
- You choose a workflow-versus-agent shape on purpose, with durable orchestration, human review, evaluation, safety and cost handled as first-class parts of the design.
- You evolve the design in stages and say what you would not build yet.

Domain facts in this book appear as light "nice to know" asides. You never need to recall them to pass.

### Evidence labels (used everywhere in this book)

Every non-obvious fact carries a label so you know how hard to lean on it.

| Label | Meaning |
|---|---|
| **[primary]** | The company's, regulator's or court's own words or data. |
| **[docs]** | Standards documents, vendor docs, or a customer story hosted by a vendor. |
| **[press]** | Independent journalism or a secondary summary. |
| **[paper]** | A paper or preprint. |
| **[inference]** | The author's reasoning or general industry knowledge with no source fetched. |
| **vendor-reported** | A number a company published about itself. Treat as unaudited marketing. |
| **[unverified]** / **snippet** | Seen only in a search snippet or a search-engine summary; verify before quoting. |

All research was compiled on 2026-11-29. Anything the research could not find is marked **unknown**; the book never fills such gaps with guesses about Latent.

### The route for tonight (60 to 90 minutes)

| Minutes | What | Why |
|---|---|---|
| 0 to 10 | This chapter. Read the one-paragraph answer and the ten signals twice. | It is the spine of everything. |
| 10 to 25 | [Chapter 1](#chapter-1): the cast, the PA lifecycle, the glossary (skim), "safe assumptions". | Enough domain to sound sensible and ask good questions. |
| 25 to 35 | [Chapter 2](#chapter-2): what Latent says it does, and the ten questions to ask them. | Position your design for this audience. |
| 35 to 65 | [Chapter 3](#chapter-3): the design walkthrough stage by stage. Say each stage out loud as if talking to the interviewer. | Rehearse the order of the design. |
| 65 to 90 | [Chapter 4](#chapter-4): the interview simulator. Play the candidate once, aloud, and read why weak answers score badly. | Practice the dialogue, not just the diagram. |

If you only have 60 minutes: do the first three rows quickly (25 minutes), then Chapter 3 at half speed, and skip the simulator. If you have extra time afterwards, read in this order: [Chapter 5](#chapter-5) sections 1 (evidence extraction), 2 (criteria and MET/NOT_MET/UNKNOWN), 3 (workflow versus agent), 7 (evaluation), 8 (safety); then skim 10 random drills from [Chapter 6](#chapter-6) and answer them aloud before opening them.

### The 15-minutes-before card

Read this and nothing else in the last quarter hour.

**Open with clarifying questions (ask 4 to 6, then state assumptions):**

1. Which side are we on: the health system (provider-side), or the insurer? *(I'll assume provider-side.)*
2. Who decides, and who signs? *(I'll assume a pharmacist reviews and approves; the agent prepares.)*
3. Which benefit and channels: pharmacy benefit only, or also medical benefit (clinic-administered drugs)? What is the mix of portal, fax, and electronic submission? *(Ask; do not assume.)*
4. What volume and how many tenants? *(I'll assume thousands of cases per month per health system.)*
5. What does "correct" mean here and who labels it? *(I'll assume pharmacist judgments on historical cases.)*
6. Is PHI (protected health information) allowed to go to a hosted LLM under a BAA (business associate agreement, the HIPAA contract for vendors who touch PHI)? *(I'll assume yes, zero retention where available.)*

**Then design in this order (the stage plan):** actors → v0 skeleton → coverage check ("does this even need PA?") → chart evidence with citations → payer policy as a checklist with deterministic evaluation → durable workflow plus submission adapters → human review gate → evaluation and observability → PHI and safety boundary → scale and cost → appeals and learning loop.

**Phrases to use:**

- "Deterministic skeleton, bounded LLM steps."
- "UNKNOWN is a first-class answer."
- "Every claim in the packet cites a source span, or it does not ship."
- "Shadow, then assist, then selective auto, per payer-and-drug cell."
- "Here is what would change my mind."

**Numbers to have ready:** about 20 human minutes per PA (AMA: 13 hours per physician per week for about 39 PAs; 13 x 60 / 39 = 20); LLM cost about $0.30 to $1.50 per case; reviewer time about $2.50 per case (5 minutes at $30 per hour); all-in variable cost about $3.00 to $4.20 versus about $10 of human time today. For 1M cases per year (assumption): about 7 cases per minute averaged over business hours, about 10 at a Monday peak, and about 42 full-time reviewers at 5 minutes each (2,000 hours per person-year). So this is a durability, cost and reviewer-capacity problem, not a queries-per-second problem.

**Do not:** claim the agent decides medical necessity; claim a number you cannot define; pitch fully autonomous submission on day one; recite regulations you are unsure of.

### The one-paragraph answer to "design a prior authorization agent"

I would treat a prior authorization as a long-running case, not a chat. An order event from the EHR (electronic health record, the hospital's chart system) creates a case record in Postgres and starts a durable workflow (Temporal-style) that owns the clock. The workflow's steps are code: check whether PA is required (a three-valued answer, yes, no or unknown, with provenance); assemble chart evidence (FHIR reads plus OCR for scanned documents, indexed so that every extracted fact keeps a pointer to its source span); compile the payer's policy into a versioned checklist of criteria; have an LLM answer each criterion with citations as MET, NOT_MET or UNKNOWN; and evaluate the checklist in code. LLM calls are bounded steps with schemas, budgets and verifiers; the only open-ended agent is the one that drives a payer portal, behind an action allow-list. A pharmacist reviews the evidence next to the source text and approves; at launch nothing leaves without that gate, and autonomy is dialled up later per payer-and-drug cell using shadow-mode evidence. Submission goes through channel adapters (FHIR, electronic PA network, portal, fax) with idempotency keys and query-before-retry; pends and denials arrive as signals to the same workflow, and denials feed an appeal drafter. I would measure criterion-level agreement with pharmacists, citation faithfulness, first-pass approval and human minutes per case, gate every prompt, model and policy change on per-payer regression sets, keep PHI inside a BAA boundary with a model gateway and audit log, and roll out in the order assist, shadow, selective auto-submit.

If you can say that paragraph in 90 seconds and then go deeper anywhere the interviewer points, you are most of the way there.

### Twelve numbers worth knowing

Say them with their labels; do not present marketing numbers as facts.

| # | Number | What it means | Label and source |
|---|---|---|---|
| 1 | **39 PAs per physician per week; 13 hours per week** of physician plus staff time | The pain that creates the market. Divide: about 20 human minutes per PA. | [primary] AMA 2024 survey (1,000 physicians, published 2025-04-24); the 2025 AMA survey press release says about 40 per week and the same 13 hours. Per-PA minutes are [inference] arithmetic. |
| 2 | **About 52.8M** PA determinations by Medicare Advantage (MA, the private-plan version of Medicare) in 2024, about 1.7 per enrollee | PA is massive and routine. | [primary] KFF, from CMS data |
| 3 | **7.7% denied (in full or part); 11.5% of denials appealed; 80.7% of appeals overturned (fully or partly)** (MA, 2024) | Appeals are rarely filed but usually win: an agent opportunity. KFF cautions the high overturn rate may mean initial requests lacked documentation, not that payers were wrong. | [primary] KFF |
| 4 | **13%** of sampled MA PA denials met Medicare coverage rules | In some of these the payer called documentation insufficient although the chart supported necessity (the other cause: payers used criteria beyond Medicare's). That is the evidence-assembly job. | [primary] HHS OIG, 250-denial sample from one week in 2019 |
| 5 | **About 40%** of medical-benefit PA transactions are electronic | Most of the world is still portal, fax and phone. Plan for all channels. | [press] AJMC on the CAQH 2025 Index (2024 data) |
| 6 | **72 hours expedited, 7 calendar days standard** payer decision clocks (from 2026-01-01; federal-exchange plans exempt from the clocks); FHIR PA APIs due **2027-01-01** | Cases are multi-day and clock-driven. The rule excludes drugs, employer plans and traditional Medicare. | [primary] CMS-0057-F fact sheet |
| 7 | **60+ health systems; about 5.8M "medication journeys" projected in 12 months** (Latent) | Latent defines journeys as spanning PAs, compliance readiness reviews and pharmacy work queues, so this is not a PA count. About 16,000 a day, about 0.2 per second averaged over 24 hours, about 0.6 per second in business hours. Still not a QPS problem. | [primary], vendor-reported. Per-day and per-second figures are [inference] arithmetic (5.8M / 365; 5.8M / 250 / 36,000 s). |
| 8 | **PA review 25 to 5 minutes** (MetroHealth, +45.1% submission capacity); **appeal drafting 30 to 7 minutes** (Ochsner) | Latent's headline proof points, about time and throughput. No public first-pass approval number was found. | vendor-reported, via Latent press pages |
| 9 | **79% to 96% in 4 generations** on one class of chart questions (which specialist prescribed a DMARD) | Latent's own evolutionary scaffold-search result on a hold-out set; shows they think in evals and versioned scaffolds. Narrow question class, so do not generalize. | [primary] Latent research blog, 2025-05-14 |
| 10 | **86.2% item-level, 95.6% overall** checklist judgment with GPT-4 | Decomposing a PA into checklist items works well enough to be a design basis. | [paper] Pandey et al., arXiv 2404.17977 (2024) |
| 11 | **LLM cost about $0.30 to $1.50 per case** versus **about $10** of human time at $30 per hour | LLM tokens are not the cost problem; review labor and integrations are. | [inference], prices from Anthropic's list as fetched 2026-11-29. Worked in [Chapter 5](#chapter-5). |
| 12 | **A 100-page chart is about 65k tokens** (100 pages x 500 tokens x 1.3 tokenizer factor) | Why you retrieve-then-read rather than stuff the whole chart into every call. | [inference] with explicit assumptions |

### Ten staff-level signals the interviewer looks for

Derived from Latent's own job postings and blog (see [Chapter 2](#chapter-2)) and from general staff-level expectations. All are [inference].

1. **You frame the problem before solving it.** You ask clarifying questions, state assumptions, and say what you are not building.
2. **You choose workflow versus agent deliberately.** A deterministic, durable skeleton with bounded LLM steps, and open-ended agency only where the problem truly is open-ended.
3. **You treat time as a first-class dimension.** Multi-day cases, timers, idempotent side effects, retries, deadlines.
4. **You define "correct" and measure it before scaling.** Criterion-level labels from experts, held-out sets, regression gates, shadow mode.
5. **You design the human as part of the system.** Confidence routing, a review UI that shows evidence, and a plan for automation bias (rubber-stamping).
6. **You build grounding and audit in from the start.** Every claim cites a source; every run is replayable.
7. **You name failure modes and blast radius.** Wrong patient, stale policy, double submission, injection through documents, with detection and mitigation and a kill switch.
8. **You do back-of-envelope math.** Volumes, tokens, dollars, latency, reviewer capacity.
9. **You sequence the build.** What you would cut for the first version, what comes next, and what evidence gates each step.
10. **You show staff scope.** Build versus buy, staffing, what you would measure in the first 30 days, and how you disagree with clinicians, with options, confidence and "what would change my mind".

### Map of the book

| Chapter | What it is | Use it when |
|---|---|---|
| [1. Healthcare in 10 minutes](#chapter-1) | Cast, lifecycle, channels, glossary, safe assumptions | You need just enough domain |
| [2. Latent and the market](#chapter-2) | What Latent says, stack, competitors, questions to ask | Positioning your answer |
| [3. The design, stage by stage](#chapter-3) | The architecture built up in eleven stages | Rehearsing the whole answer |
| [4. The interview simulator](#chapter-4) | Play the candidate against branching follow-ups | Practising dialogue |
| [5. Deep dives](#chapter-5) | Twelve topics with design, numbers, failure modes and a 60-second script | When the interviewer says "go deeper" |
| [6. Follow-up drills](#chapter-6) | 50 likely and curveball questions with model answers | Last-day practice |
| [7. Sources](#chapter-7) | Every URL cited, with evidence label | Verifying a fact before you say it |

### The final architecture

This is where the design ends up after all eleven stages (0 to 10). You will not draw all of it in 45 minutes; you will draw stages 0 to 6 and describe 7 to 10 verbally. Step through it stage by stage in [Chapter 3](#chapter-3).

<figure class="diagram" data-arch-stage="10"></figure>

### Self-check

<details>
<summary>In one sentence each: who decides medical necessity, and what does the agent do?</summary>

The payer decides coverage, and the provider's clinician (here the pharmacist) decides what to submit and attests to its accuracy. The agent prepares the case: it finds and cites chart evidence, maps it to the payer's criteria, drafts the packet, tracks the case, and (later, in gated cells) submits. It never makes the medical-necessity call. That is both the safe design stance and what Latent says about its own product ("Pharmacists make the decisions that belong to them" [primary]).

</details>

<details>
<summary>Why is this "not a QPS problem"?</summary>

Latent's own projection of about 5.8M "medication journeys" a year (not all PAs) is about 16,000 a day, about 0.2 per second averaged over 24 hours [inference arithmetic]. Even a hypothetical 1M-case platform peaks at about 10 cases per minute. The hard parts are multi-day durability, tail latency of OCR (optical character recognition, reading scanned pages), per-payer rate limits, reviewer capacity, and correctness, not throughput.

</details>
