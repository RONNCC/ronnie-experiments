# Designing a Prior Authorization AI Agent

## Contents

**Start here**

- [0. Orientation: what this page is and how to use it tonight](#chapter-0)

**Part I — Context**

- [1. Healthcare in 10 minutes for a systems engineer](#chapter-1)
- [2. Latent and the market](#chapter-2)

**Part II — The interview**

- [3. The simulated interview](#chapter-3)
- [4. How the architecture evolves](#chapter-4)

**Part III — Depth and practice**

- [5. Deep dives](#chapter-5)
- [6. Follow-up drills](#chapter-6)
- [7. Sources](#chapter-7)


<a id="chapter-0"></a>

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

> **Architecture diagram, stage 10.** Available in the web reader.

### Self-check

<details>
<summary>In one sentence each: who decides medical necessity, and what does the agent do?</summary>

The payer decides coverage, and the provider's clinician (here the pharmacist) decides what to submit and attests to its accuracy. The agent prepares the case: it finds and cites chart evidence, maps it to the payer's criteria, drafts the packet, tracks the case, and (later, in gated cells) submits. It never makes the medical-necessity call. That is both the safe design stance and what Latent says about its own product ("Pharmacists make the decisions that belong to them" [primary]).

</details>

<details>
<summary>Why is this "not a QPS problem"?</summary>

Latent's own projection of about 5.8M "medication journeys" a year (not all PAs) is about 16,000 a day, about 0.2 per second averaged over 24 hours [inference arithmetic]. Even a hypothetical 1M-case platform peaks at about 10 cases per minute. The hard parts are multi-day durability, tail latency of OCR (optical character recognition, reading scanned pages), per-payer rate limits, reviewer capacity, and correctness, not throughput.

</details>

# Part I — Context

<a id="chapter-1"></a>

## 1. Healthcare in 10 minutes for a systems engineer

You need only enough here to sound sensible and ask good questions. If a fact in this chapter feels heavy, skip it: the interviewer will not expect you to know it. When unsure in the interview, say "I'll assume X; is that right?"

### The cast

| Actor | What they want | What they do in our story |
|---|---|---|
| **Patient** | The treatment, soon, at a bearable price | Has an insurance plan (usually through an employer, or Medicare, or Medicaid). Pays a copay. Waits. |
| **Prescriber** (doctor, nurse practitioner) | To treat the patient with little paperwork | Writes the order (here, a prescription) in the chart system. Is asked for more documentation when a PA is needed. |
| **Health system** (hospital network) | To treat patients and get paid | Employs the prescribers, runs the chart system, and often runs its own pharmacies. Our customer. |
| **Pharmacy** (here, the health system's specialty pharmacy) | To dispense the drug and get reimbursed | Staff (pharmacists, pharmacy technicians, "PA specialists") gather evidence, file the PA and chase the decision. A pharmacist reviews and signs. Our user. |
| **Payer** (insurer or health plan, for example UnitedHealthcare, Aetna, a Medicare Advantage plan, a Medicaid plan) | To pay only for care that meets its rules, and keep costs down | Publishes criteria per drug, receives PA requests, answers approve, deny, partial or "need more info". |
| **PBM** (pharmacy benefit manager) | To manage the drug benefit | Runs the drug formulary (the list of covered drugs) and drug PAs for many plans; often owned by the same parent company as the payer [inference]. |
| **EHR vendor** (Epic, Oracle Health (formerly Cerner), Meditech, athenahealth) | To be the system of record | Holds the chart. Is both a data source for us and, increasingly, a competitor in PA (Chapter 2). |
| **Clearinghouse / ePA network** (Availity, CoverMyMeds, Surescripts) | To route transactions between providers and payers | Intermediaries that carry PA requests when there is no direct connection. |

Two who show up only at the edges: **drug manufacturers** (some run "hub services" and copay programs [inference]) and **regulators** (the federal Centers for Medicare & Medicaid Services, CMS, and states).

### The money flow in one picture

```
 patient --premium--> payer (or employer pays on the patient's behalf)
 prescriber orders the drug / procedure
        |
        v
 [PA needed?] --yes--> provider asks payer for permission --> payer approves/denies/pends
        |                                                         |
        no / approved                                             denied -> peer-to-peer call -> appeal
        v
 service is delivered (drug dispensed, or infused in clinic, or procedure done)
        v
 provider sends a CLAIM to the payer (pharmacy claims go to the PBM) --> payer pays the provider
        v
 patient pays the copay or coinsurance
```

The reason PA matters to the provider is simple: **without it, the payer may refuse to pay for something the provider has already delivered, and the provider eats the cost** [inference]. Specialty drugs are expensive, so payers set strict criteria, and the stakes per PA are high. Latent frames its pitch as capacity and revenue capture rather than only labor savings [inference from its materials].

### What prior authorization is, and why it exists

- **What it is.** Before paying for certain drugs or procedures, the payer requires the provider to show, against the payer's written policy, that the service is **medically necessary**. [inference]
- **Why payers do it.** To control cost and steer to cheaper or more appropriate care. [inference] A common rule type is **step therapy** ("fail first"): try the cheaper drug before we pay for the expensive one.
- **Why it hurts.** Every payer, plan and product line has its own list of what needs PA, its own forms, portals and fax numbers, and its own clinical criteria. There is no universal rulebook. [inference] That fragmentation is the whole business opportunity for an agent.
- **The burden.** AMA 2024 survey (1,000 physicians; published April 2025): about 39 PA requests per physician per week, about 13 hours per week of physician and staff time, and 40% of physicians have staff who work exclusively on PA. The 2025 AMA survey reports about 40 per week and the same 13 hours. AMA also reports that more than 25% of physicians say PA led to a serious adverse event for a patient. [primary]
- **The other side of the argument.** Payers say PA prevents wasteful care. KFF's analysis of 2024 Medicare Advantage data: 7.7% of PA requests were denied in full or in part, only 11.5% of those denials were appealed, and 80.7% of appeals were fully or partly overturned. KFF notes that could mean the initial requests lacked documentation. [primary]

### The PA lifecycle as a numbered flow

This is the flow your agent automates. Memorize the shape; every stage of the architecture in [Chapter 3](#chapter-3) hangs on it.

1. **Order.** A prescriber writes the order in the EHR. (The EHR emits an event, or the order appears in a queue the pharmacy reads.)
2. **Is PA required?** It depends on payer, plan, drug (or procedure) code, site of service and sometimes volume. Payers publish lists; lists change often. The answer can be **yes, no or unknown**. "Unknown" must be a real state, not a boolean. [inference]
3. **Gather documentation.** Clinical notes, labs, imaging reports, medication history (including which cheaper drugs were already tried), diagnoses. Often scattered across structured data and scanned PDFs or faxes.
4. **Match to the payer's criteria.** The payer's medical policy says "approve if A and B and not C". The output is a criterion-by-criterion evidence map: met, not met, unknown, with a citation into the chart.
5. **Human review and sign-off.** A pharmacist or clinician confirms the evidence and attests. The agent never decides medical necessity.
6. **Submit.** Through whichever channel the payer supports: portal, fax, electronic network, or FHIR.
7. **Payer responds (asynchronously, minutes to days).** Approved (with an authorization number, dates, units), **pended** (more information requested, with a deadline), partial or modified, or denied (with a reason).
8. **If denied:** a **peer-to-peer** call (the clinician speaks to the payer's physician), then a formal **appeal** with a letter. Medicare Advantage appeal level 1 must be filed within 65 days of the notice [primary, CMS flowchart].
9. **Track and maintain.** Status checks, expiry and renewal, units used, and making sure the authorization number lands on the eventual claim.

### Medical benefit versus pharmacy benefit

Two "lanes" with different rails. This matters because the interview premise (specialty pharmacy) is mostly the right-hand column, yet Latent also handles drugs on the medical benefit (infusions). Ask which lane is in scope.

| | Medical benefit | Pharmacy benefit |
|---|---|---|
| What | Procedures, imaging, surgery, and **clinician-administered drugs** (infusions, injections given in a clinic) | Drugs **dispensed** by a pharmacy and self-administered (many specialty drugs and GLP-1s) |
| Codes | CPT/HCPCS procedure and drug codes (J-codes), ICD-10 diagnoses, site of service | NDC drug codes, RxNorm, sometimes ICD-10 |
| Who adjudicates | The payer's utilization management team or a delegated vendor | The PBM |
| Typical rails | Portal, fax, X12 278, FHIR PAS | NCPDP SCRIPT electronic PA via CoverMyMeds or Surescripts, portal, fax |
| Criteria | Medical policy, licensed criteria sets (InterQual, MCG), Medicare coverage rules | Formulary, step therapy, quantity limits, drug-specific PA criteria |
| CMS-0057-F rule | Covered | **Explicitly excluded** ("does not apply to prior authorization decisions for drugs") [primary] |

Source for the table: mostly [inference] (general industry knowledge); the CMS row is [primary]. Nice to know: in **buy-and-bill** the provider buys the drug, administers it and bills afterwards, so PA must clear before purchase to avoid an unreimbursed drug. [inference]

### Channels, in one line each

- **Payer portal**: a website where staff upload documents and fill forms. Often the only channel with full functionality, with no stable API; automation means browser robots, which are brittle. [inference]
- **Fax and phone**: still common. Only about 40% of medical-benefit PA transactions were electronic in CAQH's 2025 Index (2024 data) [press, via AJMC]. CMS says payer deadlines apply regardless of channel. [primary]
- **X12 278**: the legacy HIPAA-mandated electronic data interchange (EDI) message for PA request and response, usually sent through a clearinghouse. [docs]
- **NCPDP SCRIPT ePA** (National Council for Prescription Drug Programs): the pharmacy-benefit electronic PA messages, routed by networks like CoverMyMeds and Surescripts. [docs]
- **FHIR** (Fast Healthcare Interoperability Resources, pronounced "fire"): the modern JSON/REST standard for health data. Three **Da Vinci** (an industry group's) implementation guides ride on it:
  - **CRD** (Coverage Requirements Discovery): at order time, the EHR asks the payer "is PA needed, and what is required?" through CDS Hooks callbacks.
  - **DTR** (Documentation Templates and Rules): the payer expresses its documentation requirements as machine-readable questionnaires that the EHR can pre-fill from the chart.
  - **PAS** (Prior Authorization Support): submit the PA as a FHIR bundle and get a response; may be converted to X12 278 behind the scenes.
- **CDex** (Clinical Data Exchange): the payer requests clinical documents from the provider. [docs]

Expect a **hybrid world for years**: newer electronic channels are arriving, but portal, fax and phone remain the long tail. [inference, supported by CAQH 40% and the CMS attachment-standard gap below]

### The CMS rule in three bullets

CMS-0057-F ("Interoperability and Prior Authorization Final Rule", January 2024) [primary, CMS fact sheet]:

- **Who and what is covered.** Medicare Advantage plans, Medicaid and CHIP (children's coverage) programs and managed care plans, and marketplace plans on the federal exchange. **Not** employer plans, **not** traditional Medicare, and **not drugs**.
- **Clocks and transparency from 2026-01-01.** Payers must decide within **72 hours for expedited** and **7 calendar days for standard** requests (exchange plans are excluded from the timeframe rule; some programs may extend by up to 14 more calendar days [primary, CMS FAQ]), give a **specific reason for every denial** regardless of channel, and publicly report PA metrics (first posting due 2026-03-31).
- **APIs by 2027-01-01.** Covered payers must offer a FHIR **Prior Authorization API** that lists what needs PA, states documentation requirements, and accepts requests and returns approve, deny (with reason) or request-more-info. HHS said it would not enforce the older X12 278 requirement against all-FHIR implementations.

What it means for you: structured data and shorter clocks are coming; the rule does not remove PA or force approvals, does not cover drugs (where NCPDP rules), and does not standardize PA attachments (the separate 2026 attachments rule CMS-0053-F covers claims attachments only; PA attachment standards were not finalized [primary]). So documentation exchange stays messy.

### Plain-English glossary

Alphabetical. Skim once; look up as needed.

| Term | Plain English |
|---|---|
| **Adverse determination** | A denial, full or partial. |
| **Appeal** | A formal challenge of a denial (for Medicare Advantage: plan reconsideration, then an independent reviewer, then judges). |
| **Authorization number** | The payer's approval ID; must end up on the claim. |
| **BAA** (business associate agreement) | The HIPAA contract a vendor signs before touching PHI. No BAA, no PHI. |
| **Buy-and-bill** | The provider buys and administers a drug, then bills the payer. |
| **CDS Hooks** | A standard for an EHR to call an outside decision-support service at moments like "order signed". |
| **Chart** | The patient's record: notes, labs, medications, imaging reports, scans. Long, messy, sometimes contradictory. |
| **CMS** | Centers for Medicare & Medicaid Services, the federal regulator and payer. |
| **CPT / HCPCS** | Codes for procedures and supplies (HCPCS J-codes cover drugs given in a clinic). |
| **Criteria** | The payer's written rules for approving a drug or service. |
| **CRD / DTR / PAS / CDex** | The four Da Vinci FHIR standards above. |
| **EHR / EMR** | Electronic health record: the chart system (Epic dominant at large US hospitals [inference]). |
| **FHIR** | The REST/JSON health-data standard; R4 is the version everyone ships. |
| **Formulary** | The payer's list of covered drugs, with tiers. |
| **Gold card** | A state program exempting high-performing providers from PA for certain services (Texas requires at least 5 requests and at least 90% approved [primary]). |
| **HIPAA** | The US health privacy and administrative simplification law. |
| **HL7 v2** | The older pipe-delimited messaging inside hospitals (admit, discharge, orders); still real-time workhorse [inference]. |
| **ICD-10** | Diagnosis codes. |
| **InterQual / MCG** | Licensed clinical criteria sets payers buy; copyrighted, so you cannot just embed them [inference]. |
| **Medical necessity** | Whether a service meets the payer's criteria as appropriate for this patient. |
| **Medicare Advantage (MA, Part C)** | Private plans that administer Medicare benefits. |
| **Medicaid / CHIP** | State-run programs for low-income adults and children. |
| **MRN / NPI / member ID** | Patient chart ID / provider national ID / insurer ID. |
| **NCPDP** | The pharmacy standards body (SCRIPT messages). |
| **NDC / RxNorm** | Drug product codes / normalized drug names. |
| **Organization determination** | MA's term for the plan's initial coverage decision, the PA answer. |
| **Part D** | Medicare's drug benefit. |
| **Payer** | Insurer or plan that pays. |
| **PBM** | Pharmacy benefit manager. |
| **Peer-to-peer (P2P)** | Clinician-to-payer-physician call to contest a denial before formal appeal. |
| **Pend / RFI** (request for information) | The payer needs more documents before deciding; a deadline applies. |
| **PHI** | Protected health information: patient-identifiable data. |
| **Prior authorization (PA, prior auth, preauth, precert)** | The payer's permission before a service is delivered. |
| **Provider** | Clinician or facility delivering care. |
| **QHP / FFE** | Qualified health plan on the federally facilitated exchange (healthcare.gov). |
| **Retro-authorization** | Authorization sought after urgent care already happened. |
| **Self-funded (ERISA) plan** | An employer pays claims itself; mostly outside state insurance law and outside CMS-0057-F. |
| **SMART on FHIR** | The OAuth-based way for apps to launch inside or alongside an EHR; "Backend Services" is the machine-to-machine variant. |
| **Specialty drug** | High-cost drug with special handling and strict criteria (biologics, many GLP-1 uses). |
| **Step therapy** | Payer requires trying cheaper drugs first. |
| **Site of service** | Where care happens (office, hospital outpatient, home infusion); changes rules and payment. |
| **Utilization management (UM)** | Payer processes (including PA) that decide whether care is covered. |
| **X12 278 / 270-271 / 837 / 835 / 275 / 277** | EDI messages: PA / eligibility / claim / remittance advice / attachments / claim status or info request. |

### Safe assumptions you can state

State these out loud, in this form: "I'll assume ...; tell me if that's wrong." Each is supported by the dossier labels shown.

1. **Provider-side and human-signed.** The system works for the health system's pharmacy team; a pharmacist approves what is submitted. [inference; Latent's stated posture]
2. **Volume is thousands of PAs per month per health system.** One Latent customer reports about 6,700 PAs per month at St. Luke's (vendor-reported, after centralizing PA work). A platform with a few dozen systems at roughly 1,000 to 7,000 a month each is on the order of 1M PAs a year, the assumption Chapter 5 uses. Latent's 5.8M "journeys" figure is a different unit (it includes compliance reviews and work queues). [vendor-reported; inference arithmetic]
3. **Latency is hours to days for a case, seconds to minutes for interactive steps.** Payers decide in minutes to days (72 hours or 7 calendar days for covered payers, non-drug requests only); a chart question should return in seconds. [primary CMS; inference]
4. **A case is a long-running, human-and-payer-paced workflow.** So it needs durable orchestration, not a request/response chat. [inference]
5. **Channels are mixed.** Portal, fax and phone dominate today; FHIR PA APIs arrive for covered payers from 2027, but not for drugs. [primary; inference]
6. **Charts are tens to hundreds of pages, partly scanned or faxed.** [primary: Anterior/AWS case study says packets "can be hundreds of pages long and arrive as faxes, scanned PDFs, and merged multi-document files"]
7. **Payer policies are PDFs or portal text that change often and differ by payer.** [inference]
8. **PHI stays inside a BAA boundary.** BAA with every vendor touching PHI, minimum necessary data to the model, no PHI in general logs. [inference; standard HIPAA practice]
9. **Correctness is criterion-level and traceable**, not one score. [inference]
10. **Multi-tenant with per-health-system isolation** and per-tenant EHR quirks and autonomy settings. [inference]
11. **The agent assembles and drafts; a licensed human decides and attests.** [inference; consistent with CA SB 1120 and CMS guidance on payer-side AI]
12. **No licensed criteria content is hardcoded.** Use payer-published policies and licensed content through vendor agreements. [inference]

### Things not to claim

- **A median PA turnaround.** No sourced national distribution exists in the research; do not state one as fact.
- **That 80.7% overturned means payers are wrong.** KFF itself cautions it could reflect missing documentation.
- **Latent internals you cannot know.** How Latent drives payer portals, its first-pass approval rate, and whether it uses frontier APIs in production are all unknown.
- **Legal conclusions.** Say "I would have counsel confirm" about regulatory scope.

### Self-check

<details>
<summary>Name the three places a PA flow can leave the happy path.</summary>

Pend (payer asks for more information, with a deadline), denial (peer-to-peer, then appeal), and "unknown" at the very start (we cannot tell if PA is required, so we need a lookup or a human). Also acceptable: partial or modified approval, and expiry or renewal after approval.

</details>

<details>
<summary>Does CMS-0057-F apply to specialty drug PAs on the pharmacy benefit?</summary>

No: the rule excludes drugs, and it applies to specific payer types only (MA, Medicaid/CHIP, exchange plans). Drug PAs mostly run on NCPDP SCRIPT ePA, portals and fax. In the interview, say you would ask which benefit and channel mix is in scope, and design the submission layer as adapters so the mix does not matter.

</details>

<details>
<summary>Why must "is PA required?" be three-valued?</summary>

Because the lookup sources (cached payer lists, portal checks, CRD responses, phone) can be stale or missing, and a wrong "no" delays care or causes a denied claim, while a wrong "yes" wastes effort. "Unknown" routes to a lookup or a human. Keep provenance and a time-to-live (TTL) on every answer. [inference]

</details>

<a id="chapter-2"></a>

## 2. Latent and the market

Everything here comes from the research dossiers compiled on 2026-11-29. Company claims are labeled as the company's own words; numbers a company published about itself are **vendor-reported** and unaudited. Where the research found nothing, this chapter says **unknown**. Do not repeat a Latent fact in the interview that this chapter marks as unknown or inferred.

### What Latent publicly says it does

| Claim | Label | Source |
|---|---|---|
| Latent (San Francisco; Y Combinator (YC) W23; founded 2022) sells a "clinical agentic engine" / "Clinical Reasoning Engine" to US health systems, mainly their pharmacy teams. | [primary] | latenthealth.com/platform; the 2026-03-18 funding post |
| Raise-post wording: the engine "performs clinical knowledge work by reasoning through patient data, interpreting drug criteria, extracting key evidence, and orchestrating workflows across stakeholders." | [primary] | the 2026-03-18 post |
| Started with prior authorization for specialty drugs ("the most acute expression of the problem"); has expanded to appeals, eligibility and care-gap finding, compliance (eligibility audits for discount and financial-assistance programs), payer calls and patient outreach. | [primary] | platform page, raise post |
| The platform page lists four stages: Identify (Beta), Access (prior auth, clinical review, appeals, benefit routing, payer outreach), Treat, Engage (Beta). The loop is "Read, Reason, Act". | [primary] | platform page |
| A PA case: payer policy parsed, medical necessity checked, form auto-filled, submitted. "Latent prepares, fills, and submits the case. Pharmacists make the decisions that belong to them." Pharmacist options: Approve / Send back / Ask the prescriber. | [primary] | platform page |
| Provider-side: Latent "doesn't currently work with insurers"; it argues providers have a more complete picture of the patient and a human approves the final request. | [press] | Forbes, 2026-03-18 |
| Sept 2026: "autonomous clinical agents" in "controlled health system workflows with oversight from clinical pharmacy teams". | [primary] | press release 2026-09-15 |
| GLP-1 paper: "Assistive today, by design... the pharmacist makes the final call"; "Autonomous PA agent · in development". | [primary] | latenthealth.com/glp1-bridge |
| "Ready for audit. Every output traces back to the chart, with a built-in audit trail. HIPAA and SOC 2 compliant." (SOC 2 type: unknown.) | [primary] | platform page |
| "Chart-native, EHR-agnostic, and capable of going live in a day." | [primary], marketing | platform page |

Autonomy is a dial, not a switch [inference]. Latent's own GLP-1 paper describes "by hand → assisted → autonomous", and says it is building agents that take on work "when a system wants it and how they want it, sometimes a single step and sometimes the whole task". Your design should therefore have a **configurable autonomy policy per customer**, not a fixed pipeline.

### The GLP-1 routing story (a small, perfect agent example)

GLP-1 here means a class of drugs for diabetes and weight loss. Medicare's GLP-1 Bridge program launched 2026-07-01; Latent's press release says "in just 10 days" it deployed agents to autonomously evaluate GLP-1 eligibility and gather the information needed to submit PAs [primary]. The key task was **routing**: the same drug and patient routes either to the Bridge form (obesity plus a comorbidity, a CMS central processor, $50 copay) or the standard Part D form, and the answer is in the chart, not on the form. By Latent's own estimate, misrouting costs about 21 days (about 14 for the review window and about 7 to resubmit); the paper says this rests on standard Medicare PA timelines because Bridge-specific data did not exist yet. The agent "recommends the right path with its reasoning attached", and the pharmacist makes the final call [primary]. Use this as a story: chart read → route → show reasoning → human confirms. It also demonstrates a design property worth naming: **policy-as-data**, so a new program can be supported in days [inference].

### Customers and scale (all vendor-reported)

- Homepage claims: "60+ leading health systems" and "more than five million patient medication journeys every year"; the 2026-09-15 press release projects "more than 5.8 million" journeys in the next 12 months, "spanning prior authorizations, compliance readiness reviews, and pharmacy work queues". [primary] So do not equate journeys with PA cases.
- Growth trail is inconsistent across sources (25 systems in an older Together AI story; "more than 45" in March 2026; "60" in September 2026; YC page says "more than 70"). Cite one number and say "about 60 plus, per their site". [primary/press]
- Customers are health systems that run (often centralizing) their own specialty or infusion pharmacies; the whitepaper says centralization is the real mandate and PA "was just where the pain showed up first". [primary]
- Named logos include Mount Sinai, Cleveland Clinic, Yale New Haven, AdventHealth, Mayo Clinic, UCSF and Ochsner. [primary]
- EHR coverage: an implementation job posting names Epic, Cerner and Meditech integrations. [primary]
- Payer portal integration: the platform page lists a payer portal as a connected system, and Forbes says the AI places status calls to insurers. **How portals are driven (RPA, browser agents, APIs, fax) is not public.** [inference: unknown]
- Funding: $80M Series A announced 2026-03-18 (co-led by Spark Capital and Transformation Capital; Conviction, McKesson Ventures, General Catalyst and Y Combinator participated) [primary]; Forbes reports more than $20M annualized revenue and about a $600M valuation per an unnamed source [press, unconfirmed by the company]. Team size: the YC page says 140 [primary].

### Published results, and how to cite them

| Claim | Label | Date |
|---|---|---|
| MetroHealth: PA review 25 → 5 minutes, submission capacity +45.1%, average turnaround 2.03 hours | vendor-reported press release | 2025-05-21 |
| Ochsner: PA review 4 to 5 minutes ("75% faster than industry norms"); appeal drafting 30 → 7 minutes. Latent's own pages disagree on throughput: 39% more PAs per pharmacist (KLAS release) versus 96% more (Together story) | vendor-reported press release | 2025-06 |
| Mount Sinai: PA efficiency up 60% to 75%, turnaround about 2.5 days → under 2, appeals drafted in about 5 minutes (an earlier piece: completion time cut at least 50%, targeting 75% to 80%) | vendor-reported via Becker's, as listed on Latent's press page | 2025-12; 2026-11 |
| University Health KC: weekly PA submissions 144 → 312, review time 14.7 → 8.2 minutes. St. Luke's: 5,500 → 6,700 PAs a month, turnaround over 7 days → about 3, review about 18 → about 5 minutes. Both are results of a centralization program with AI layered in last, not of Latent alone | vendor-reported whitepaper | 2026 |
| Network: ">30% denial reduction" | vendor-reported | 2026-03-18 |
| Clinical QA: "97% accuracy on Latent Clinical QA internal benchmarks vs GPT-4/o3 at 75-80%" (Together AI story); 99.999% uptime ("in the years it partnered with Baseten") and 600 ms P90 end-to-end for question answering (Baseten story) | vendor-reported, hosted by third-party vendors | 2025-10; 2025-09 |
| De-identification model "CIPHER": 1.5B parameters, 97.9% recall on 195 expert-annotated notes, about 1000x lower inference cost than frontier LLM baselines | company-hosted manuscript (not peer-reviewed) | 2026-05 |

Caveats [inference]: the 97% and 99.999% numbers are on internal benchmarks or vendor-hosted case studies, and "accuracy" is of clinical QA over a chart, **not** of PA approval. **No public first-pass approval rate was found.** Also unknown: the share of cases that are fully touchless, and the override or error rate. When quoting Latent, prefer the time and throughput claims, and always say "Latent reports".

### Stack, from job posts and vendor stories

| Layer | Evidence (all [primary] postings or [docs] vendor stories) |
|---|---|
| Backend | TypeScript (Python on an older posting), Node.js, React |
| Workflow and data | Temporal (durable workflows), Kafka, PostgreSQL, Redis |
| Infra | AWS, Kubernetes/Helm (nice to have), Terraform, a data warehouse |
| AI | In-house LLMs and embedding/reranker models; OCR; fine-tuned QA models (7B to 70B; Qwen, Llama, Stella families); hosted on Baseten (OCR on CPUs, models on GPUs, autoscaled independently); training on Together AI H100 clusters, including multi-node RL and evolutionary algorithms; external models also used |
| Named internals | "Latent Agent" (their agent harness) and an "evaluation framework" (Head of Applied AI posting) |
| Practice | All engineers use Devin (an AI coding agent; BAA signed because of PHI); every Devin PR goes through normal review |

The software engineer posting says: "high-volume, asynchronous workloads using tools like Kafka and Temporal", "robust integrations with Electronic Health Records", and "building simple, durable abstractions over messy, real-world systems". So: **speak durable workflows and idempotency fluently**, and do not over-explain Kafka.

Whether Latent uses frontier-model APIs in production, and which, is **unknown**.

### Their eval and scaffold-search blog, and why it matters to your answers

Source: Allan Bishop, "Adaptive LLMs for medical question answering via evolution", 2025-05-14 [primary]. What it says:

- A PA is a list of criteria questions ("Has the patient experienced any adverse reactions to DMARDs?", where DMARDs are a class of rheumatology drugs). The hard part is eliciting the right answers from a messy chart, including which diagnosis best satisfies a payer's rule (their PCSK9 example: ASCVD versus hyperlipidemia).
- They argue fine-tuning and reinforcement learning lag because payer policies and guidelines shift and frontier models keep improving.
- Instead they optimize a **scaffold**, not model weights. Each candidate = search actions over the EHR (procedures and parameters) + a prompt + "advice snippets" (few-shot examples and counterexamples). A population search (MAP-Elites) uses an LLM to mutate and cross candidates; fitness is agreement with expert labels; data split about 200 train, 300 validation, 500 test questions.
- Reported result: DMARD "prescribed by" questions (which kind of specialist prescribed the drug) went from 79% to 96% in 4 generations on hold-out sets (the blog text says overall performance is reported on the validation set). "No GPUs needed", minutes to run. A narrow question class: do not generalize it to "96% on PA".
- Stated limit: it handles question groups answerable by a fixed number of upfront searches, with no "depth".

Why it matters for you [inference]: Latent thinks of the product as **retrieval over a messy chart + criterion-by-criterion question answering + versioned, evaluable scaffolds, with expert labels as the engine of progress**. So:

- Make your design's core primitive "answer one criterion question over a chart, with evidence".
- Treat prompts, retrieval settings and few-shot examples as **versioned artifacts** with eval gates, just like code.
- Mention held-out splits, stratification and not overfitting to the validation set.
- Say that the retrieval action space and the prompt should be tuned jointly (the blog notes keyword and semantic search need different query styles).

### What their interviewers probably care about

All [inference], derived from Latent's postings, blog and customer stories. Use them as a checklist of "did I touch this?".

1. **Evals as the engine:** labeled criteria-question sets by drug class, held-out splits, regression gates for every prompt, model or scaffold change. ("We treat evaluations as a core part of product development", Head of Applied AI posting.)
2. **Durable workflows:** multi-day cases, retries, idempotent payer submissions, timeouts, human tasks.
3. **A clear workflow versus agent line,** and a configurable autonomy dial.
4. **Grounding and audit:** every answer cites chart evidence; provenance logs.
5. **Retrieval over messy charts:** OCR, chunking, hybrid keyword plus semantic search plus reranking.
6. **Build versus buy versus train:** frontier API versus fine-tuned or distilled small models, with cost and latency numbers.
7. **Integration reality:** heterogeneous EHRs, portals, fax; go-live speed as a product feature.
8. **Safety and PHI:** de-identification, BAAs for tooling, tenant isolation, prompt injection through documents, agent permissions (an open Security Engineer posting asks for help so "our agents don't run amok and do the wrong thing").
9. **Reliability:** SLOs (service-level objectives), failure handling, on-call.
10. **Communication:** "options you considered, your confidence, and what would change your mind" (Head of Applied AI posting). Their old on-site format was collaborative problem solving.
11. **Business judgment:** capacity and revenue capture, not only labor savings.

Interview format hint [primary but old, and possibly stale]: an early-stage senior engineer posting described sending "a problem to take a look at 24 hours ahead" and then "working collaboratively on the problem". The current staff-level loop is **unknown**.

### Competitor map

Provider-side competitors sell to health systems and practices (closest to Latent); payer-side vendors sell to insurers. Figures come from the Cure roundup (2026-09-24) and company pages as labeled; items marked "snippet" were not opened in full.

| Company | Side | Positioning (public) | Label / note |
|---|---|---|---|
| **Forus** (formerly Tandem) | Provider | "AI-powered network" prescription-to-treatment; PA, benefits verification, appeals, financial assistance, pharmacy routing; started in dermatology; $150M Series C at $3B (Reuters, 2026-09-08). "Free to patients and providers" (snippet), so likely pharma-funded [inference]. HQ: sources disagree. | [press]; contrast: network, ambulatory, pharma-funded vs Latent's enterprise software [inference] |
| **Mandolin** | Provider | Intake from fax, email, eRx, then benefits verification and PA by portal, fax or phone, "tracked to a decision"; humans see exceptions ("You decide which cases always come back to your team"); every action logged with chart source and reviewer; SOC 2 Type II; infusion providers and specialty pharmacies. | [primary] website; cleanest public "exception-queue" UX |
| **Develop Health** | Provider | GenAI benefits verification and PA; EHR/PBM integration; $14.3M Series A. | [press] |
| **Silna Health** | Provider | $27M total; >1,000 payors; specialty, ABA and PT providers. | [press] |
| **Infinitus** | Provider-adjacent | Voice AI agents that call payors (benefit verification, PA follow-up); multi-agent workflows; "Lens" scoring of every conversation. | [primary]; overlaps Latent's payer-call feature |
| **CoverMyMeds** (McKesson) | Provider | In-workflow electronic PA, pharmacy and medical benefit. McKesson Ventures invested in Latent. | [snippet] |
| **Humata Health** (now part of R1) | Both | AI PA for providers and payers; "Provisional Affirmations" in the CMS WISeR model (an AI-assisted PA pilot in traditional Medicare) in Oklahoma. | [snippet] |
| **AKASA, Waystar** | Provider (revenue cycle) | Authorization status checks and managers with expert-in-the-loop. Architecture details unknown. | [snippet] |
| **Abridge** | Provider (scribe) | Ambient note-taking, with Availity "real-time prior authorization at the point of conversation". Threat: PA evidence captured during the visit rather than reconstructed afterwards [inference]. | [primary snippet] |
| **Epic** (the EHR) | Platform | Announced 2026-08-17: real-time CRD checks live at Ochsner, Froedtert ThedaCare, Denver Health and Summit Health with UnitedHealthcare, Aetna and Network Health; 16 more payers in testing. AI products Art (clinicians), Penny (revenue cycle; drafts appeal letters for denied professional billing claims, not PA denials), Emmie (patients); Agent Factory. Threat: EHR-native discovery commoditizes "does this need PA" [inference]. | [primary] |
| **Cohere Health** | Payer | ~$213M raised; claims "85% of prior authorizations approved in real time"; a WISeR participant. | [press], vendor-reported |
| **Anterior** | Payer | $64M total; claims 99.24% clinical accuracy (KLAS-cited, definition not public); OCR + layout parse then LLM document identification, run inside the customer's AWS because plans insist PHI inference stay in their cloud. | [docs] AWS case study, vendor-reported |
| **Availity AuthAI, Optum, Rhyme, 1upHealth** | Payer / network | Policy-grounded real-time determinations; digital PA; payer-provider network; FHIR PA APIs. | [snippet] or [press] |

Three takeaways [inference]: (1) provider-side competitors converge on "end to end, in the EHR, human on exceptions", so differentiation is **depth of chart reasoning, enterprise integration, outcome proof and go-live speed**; (2) payer-side vendors emphasize policy-grounded determinations and explainability, and the backlash against AI-driven denials makes provider-side human-in-the-loop an advantage; (3) standards (CRD, PA APIs) will shrink portal, phone and fax plumbing over 2027, so the agent's value shifts toward **evidence assembly and exceptions**.

### How to position your design

- **Provider-side evidence assembly, pharmacist decides.** Say it early: "I'm building the pharmacist's evidence assembler, not a payer's medical-necessity decider." Never pitch payer-side or fully autonomous denial.
- **Operating model first, intelligence second** (their own vocabulary, in the Sept 2026 launch and whitepaper). The workflow, review UI, audit trail and integrations are what make the model usable.
- **Human-in-the-loop as a dial.** Configurable per customer and per payer-and-drug cell; evidence decides when to turn it up.
- **Standards as tailwind, not threat.** Mention CRD and the 2027 PA API as inputs your requirements engine will use when available, with portal, fax and phone as the long-tail fallback.
- **Use their vocabulary sparingly:** "clinical reasoning engine", "medication access", "chart-native", "audit trail".
- **Use their proof points accurately:** "60+ systems", "MetroHealth 25 to 5 minutes", "Ochsner appeals 30 to 7 minutes", "GLP-1 Bridge live in about 10 days", always as "Latent reports".

### Ten smart questions to ask them

Good questions both flatter you (you did your homework) and give you information. Each has a why.

1. **"How do you measure agent correctness per drug class, and what is today's autonomy split between assisted and autonomous?"** *Why:* it shows you think in evals and autonomy dials, and they have not published this.
2. **"Where do you draw the line between the deterministic workflow and the agentic steps in the PA flow?"** *Why:* tests alignment on the key architectural choice.
3. **"How do you drive payer portals today, and how do you keep that maintainable as portals change?"** *Why:* it is not public and is the hardest operational problem.
4. **"How do you handle policy changes: ingestion, versioning, and re-evaluating cases already in flight?"** *Why:* policies change often and the blog says scaffolds, not weights, absorb that drift.
5. **"What does the pharmacist's review UI show, and how do you detect rubber-stamping?"** *Why:* signals you know about automation bias.
6. **"How do you choose between a frontier model, a fine-tuned model and a small distilled model for a step?"** *Why:* ties to their in-house models and CIPHER-style distillation.
7. **"What is the hardest per-EHR integration problem you hit going live in a day for a new health system?"** *Why:* tests the go-live claim without challenging it.
8. **"How will the 2027 FHIR PA APIs and Epic's real-time checks change your roadmap?"** *Why:* shows market awareness.
9. **"How do you build and refresh gold sets, and how do you handle the label delay when payer outcomes arrive days or weeks later?"** *Why:* a staff-level eval question.
10. **"What would a staff engineer own here in the first six months, and what is the biggest risk you want that person to retire?"** *Why:* shows scope thinking and gives you a read on the role.

### Self-check

<details>
<summary>Why is "Latent doesn't work with insurers" useful to you?</summary>

It tells you where to stand: provider-side, human-approved, evidence-assembling. Payer-side AI that denies or delays care is being restricted (for example California SB 1120) and litigated, so a provider-side agent is a different, safer risk class. Say it early, and design the agent so it never suppresses or discourages a request on its own. [inference grounded in the PA domain dossier]

</details>

<details>
<summary>What does the evolutionary scaffold-search blog imply about how to answer "how do you keep up with policy changes?"</summary>

Optimize versioned scaffolds (retrieval actions, prompt, few-shot advice) against expert-labeled criterion questions, with held-out splits, rather than retrain model weights each time a policy shifts. Say you would gate every scaffold change on per-payer regression sets, and re-evaluate in-flight cases when a policy version changes. [inference, using the blog's method]

</details>

# Part II — The interview

<a id="chapter-3"></a>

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

> **Interactive lab: Interview simulator.** Available in the web reader.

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

<a id="chapter-4"></a>

## 4. How the architecture evolves

A strong design answer is not a finished diagram. It is a **sequence of upgrades, each forced by a named problem**. This chapter replays the sequence the simulator uses: eleven stages, from "who is involved" to "the system learns from denials". Move the slider to see each change; the sections below give the reason for each one.

> **Interactive lab: Architecture evolution.** Available in the web reader.

How to read each stage: **added** (what appears on the diagram), **removed** (what the new piece replaces), **why now** (the requirement or question that forced it), **cost** (what you pay for it), and **alternative rejected** (what you could have done and why you did not). Say all four out loud in the interview, even briefly. Tool names (Postgres, Temporal, Kafka) are my choices, picked because they are common and, where public, match what Latent says it uses (TypeScript, Postgres, Redis, Kafka, Temporal, AWS, Kubernetes). They are not requirements.

### Stage 0. Problem framing: who is involved

> **Architecture diagram, stage 0.** Available in the web reader.

**Added.** Only the actors: the prescriber and EHR (electronic health record) where the order is written, the PA work queue where specialists work it today, and the payer (the insurer or its pharmacy benefit manager, PBM) that decides. There is no software of ours yet.

**Why now.** The first question in the interview is "who are the users and who is accountable?". Drawing the manual flow first gives you a baseline to beat and a place to point when you later say "this box replaces that step".

**Cost.** Nothing built. The risk is spending five minutes on it; keep it to one minute.

**Alternative rejected.** Starting with the model. It invites the interviewer to ask "what does the model do?" before you have a problem to answer.

### Stage 1. v0 skeleton: one LLM call, human submits

> **Architecture diagram, stage 1.** Available in the web reader.

**Added.** An intake service that turns an EHR order event into a case, a Postgres case store, a single LLM call that drafts a packet, a reviewer UI, and manual submission by staff. The manual work queue is replaced by the reviewer UI.

**Removed.** The manual PA work queue. Staff no longer build the packet from scratch; they review a draft and re-key it.

**Why now.** The interview asks for a v0 you could ship in a month, safely. You need the smallest loop that is safe (a person reads and submits everything) and that **produces data**: every prompt, output, edit and outcome logged by case id. That log becomes the gold set in stage 7.

**Cost.** v0 is wrong in obvious ways and saves only preparation time. That is intended: it teaches you which failures matter.

**Alternative rejected.** Building the final architecture first, or auto-submitting from day one. The first delays learning by months; the second risks a wrong submission before you can measure anything.

### Stage 2. Coverage check: does this even need PA?

> **Architecture diagram, stage 2.** Available in the web reader.

**Added.** A coverage check step and a coverage rules store (formulary, PA lists, plan quirks), placed between the case store and the draft step.

**Removed.** The direct link from the case store to the single LLM call; cases now pass through the check first.

**Why now.** The interviewer asks what goes wrong first with v0. The first thing v0 teaches you is that many orders need no authorization, so effort is wasted on them and some real PAs are missed. It is the cheapest filter, so it goes first.

**Cost.** Rules go stale. Every answer carries its source and a time-to-live, and **unknown is a first-class result**. A wrong "no PA needed" is the expensive error, so the check is conservative.

**Alternative rejected.** Asking the LLM to guess coverage from the chart, or hard-coding a boolean. The first is unreliable and unauditable; the second hides uncertainty. Also rejected: building a competing coverage-discovery product when the EHR vendor may ship one. Use theirs as one source.

### Stage 3. Chart evidence with citations

> **Architecture diagram, stage 3.** Available in the web reader.

**Added.** A chart connector (FHIR, the health-data web standard, plus HL7 version 2 event feeds), OCR (optical character recognition) and a document parser for scans and faxes, a retrieval index, an evidence store, an evidence extractor, and a citation verifier. The single LLM call now receives cited facts instead of the raw chart.

**Removed.** The coverage check's direct link to the LLM call; it now triggers the chart pull instead.

**Why now.** The interviewer says a chart can be 300 pages and partly faxed, and asks how you retrieve evidence reliably. The real evidence is in messy notes and scanned pages, and a made-up fact in a submission is the worst failure. The invariant is: **every fact carries a pointer to its source span**, and the verifier drops anything the span does not support.

**Cost.** More moving parts and latency. Mitigations: run OCR and indexing when the case opens, not when the reviewer clicks; retrieve a shortlist of pages per question instead of sending the whole chart. My assumption is roughly 65,000 tokens for a typical chart, and several hundred thousand in the tail.

**Alternative rejected.** Stuffing the whole chart into a long-context model. It is costlier, weaker on details buried in the middle, sends more patient data than needed, and is harder to audit. It stays as a fallback for unknown criteria.

### Stage 4. Policy knowledge: criteria as checklists

> **Architecture diagram, stage 4.** Available in the web reader.

**Added.** A versioned policy corpus, checklists compiled from it, a criteria evaluator, and a packet builder.

**Removed.** The v0 single LLM call, and its links from the evidence store and to the reviewer UI. The packet builder now feeds the reviewer.

**Why now.** The question "how does it decide the evidence meets the payer's rules?" forces a design where the risky part is small and testable. The model answers leaf questions (met, not met, unknown). Ordinary code evaluates the tree. Each case records the policy version it used.

**Cost.** Compiling and reviewing policies takes clinical effort, and some policy text is vague. Keep the original wording beside vague leaves and mark them for human judgment. A human approves each compiled version.

**Alternative rejected.** Giving the model the policy PDF and the chart and asking for approve or deny. It is unstable across runs and model versions, hard to debug, silent when a policy changes, and gives you only one coarse label to evaluate. Keep it as a baseline to measure against.

### Stage 5. Durable orchestration and submission

> **Architecture diagram, stage 5.** Available in the web reader.

**Added.** A durable workflow engine with one workflow per case (Temporal is my example), a submission service with idempotency keys and an outbox, adapters for the electronic PA network, a payer portal agent and fax, and a status tracker.

**Removed.** Manual submission, with its portal and fax re-keying.

**Why now.** The interviewer asks what runs a case that lives for days, and what stops a double submission. A case lives for days and waits on people and payers. You need crash-safe state, timers (deadline escalation), signals (approval, payer response), retries, and a guarantee against double submission. This is the point where the design becomes a workflow, not a chat.

**Cost.** Another platform to run, and per-payer adapters that need ongoing maintenance. Portal automation is the brittle edge: budget for canary checks and a fallback channel. A "pend" (the payer asks for more information) is a normal loop, not an error.

**Alternative rejected.** A message queue plus a status table, or cron polling. Fine for short processes, but you would rebuild timers, dedup, retry history and long-running versioning by hand. A queue still handles high-volume stateless work such as OCR batches.

### Stage 6. Human in the loop that stays meaningful

> **Architecture diagram, stage 6.** Available in the web reader.

**Added.** A confidence router between the packet builder and the reviewer UI, with lanes for escalate, review and routine, and an optional auto lane controlled by tenant policy.

**Removed.** The direct link from the packet builder to the reviewer UI; the router now sits between them.

**Why now.** "Where does the human go, and is it a rubber stamp?" The pharmacist sign-off is the product's safety backbone. The router spends human attention where risk is high, and the review screen shows evidence beside each claim, not just a verdict.

**Cost.** Thresholds must be calibrated per payer and drug from shadow data, or a global threshold will be wrong for some slice. Even routine and automated cases need a random sample reviewed, and you watch override rate and review time for signs of automation bias.

**Alternative rejected.** A single yes-or-no approve button, or a model-reported confidence used raw. The first invites rubber-stamping; the second is uncalibrated.

### Stage 7. Evaluation and observability

> **Architecture diagram, stage 7.** Available in the web reader.

**Added.** A gold set, an eval harness, and traces and metrics that carry no patient data.

**Why now.** "How do you know it works, and that a change did not make it worse?" Without labelled cases, every prompt or model change is a guess. Labels are per criterion, taken from reviewer edits and historical cases, using only information available at request time.

**Cost.** Pharmacist time to label and adjudicate, and a doubling of model cost during shadow runs. The gold set is itself patient data, so it sits inside the protected boundary.

**Alternative rejected.** Tracking only end-to-end approval rate. It is slow (decisions take days or weeks), noisy (payers are inconsistent), and hides which step failed. Use fast proxies for daily work and slow outcomes to check the proxies.

### Stage 8. Safety and compliance boundary

> **Architecture diagram, stage 8.** Available in the web reader.

**Added.** An LLM gateway (approved models, BAA-covered, retention settings, budgets, redaction) and an append-only audit log. The extractor and evaluator now call models through the gateway.

**Removed.** Direct model calls from individual services, so the rules live in one place.

**Why now.** "This is patient data. What can the model see, and can you prove who did what?" One model door enforces the rules once. The audit log answers a compliance officer's question about a single patient. Document text is treated as data, never instructions: the reading stage has no tools with side effects, and the submission service refuses any request without a recorded approval.

**Cost.** A single choke point that must be highly available, and a constraint on which vendor features you may use (verify coverage under the BAA, and retention terms, per model). Some customers will want inference inside their own cloud account, so the gateway needs pluggable backends.

**Alternative rejected.** Calling vendor APIs directly from each service, and application logs as the audit trail. Direct calls scatter the rules; application logs are not tamper-evident and often contain patient text.

### Stage 9. Scale and cost

> **Architecture diagram, stage 9.** Available in the web reader.

**Added.** Tenant configuration, an event bus (Kafka is my example) with per-tenant partitions, and a policy cache. Case starts now flow through the bus, and the evaluator reads criteria from the cache.

**Removed.** The direct intake-to-workflow call and the direct checklist-to-evaluator link.

**Why now.** "What changes with fifty health systems?" My assumption is about 15,000 cases a day, which is fewer than one a second, so the problem is isolation, fairness and money, not throughput. Tenant config holds the autonomy dial, channel settings, EHR capabilities and budgets. The gateway tiers models: a small model for classification, a mid-tier model for extraction, a large model only for hard reasoning, with a hard budget per case. At list prices (November 2026) the small model is about 20 times cheaper per input token than the mid-tier one; core model spend is about $0.30 per case, planned at $0.30 to $1.50.

**Cost.** Operating complexity. Start with logical isolation (a tenant id everywhere, row-level security, per-tenant keys and indexes), and add dedicated cells for customers that need them.

**Alternative rejected.** Separate deployments or code per customer, and one large model for everything. The first multiplies maintenance; the second multiplies cost.

### Stage 10. Appeals and the learning loop

> **Architecture diagram, stage 10.** Available in the web reader.

**Added.** An appeal drafter and an outcome loop. Outcomes flow to the loop, which feeds the gold set and the policy corpus.

**Removed.** The direct link from the status tracker to the gold set; outcomes now pass through the loop first.

**Why now.** A denial is a new input to the same workflow, not a new system. The appeal drafter reuses the evidence pipeline and the same rule: no claim without a verified citation. Outcomes close the loop that v0's logging made possible.

**Cost.** A longer, persuasive letter carries more risk of overreach, so a clinician signs it, and appeal deadlines are firm. The loop must not change production by itself: every change passes the offline, shadow and rollout ladder, and patient data does not move across tenants.

**Alternative rejected.** Auto-filing every appeal because overturn rates look high, and auto-updating prompts from outcomes. The first treats population averages as case facts; the second skips the gates. Optimising only for approval rate also invites gaming, so safety metrics are constraints, not weights.

### The final architecture

> **Architecture diagram, stage 10.** Available in the web reader.

The v0 single LLM call, the manual work queue and manual submission are gone. What remains is a deterministic workflow skeleton with bounded model steps, a human gate, an evaluation spine, and one door for models.

| Component | Responsibility | Tech choice (example) | Why | Failure mode |
|---|---|---|---|---|
| EHR + prescriber | Source of orders, chart and scans | Customer EHR (FHIR, HL7 v2) | It is where the order and the evidence already live | Access delayed or denied; fall back down the integration ladder |
| Intake service | Turn order events into cases, deduplicate | TypeScript service | Idempotent case key (tenant + order id) | Duplicate or missed events; reconcile against the EHR |
| Case store | System of record for cases and events | Postgres with row-level security | Transactions, append-only event log, tenant isolation | Missing tenant filter; mitigated by row-level security |
| Chart connector | Read structured chart data into a canonical model | FHIR client, HL7 v2 listener | Keeps the rest EHR-agnostic | Site-specific quirks; contract tests per adapter |
| OCR + doc parser | Text, page and position for scans and faxes; classify documents | OCR on CPU workers, vision model fallback | Citations need spans; keep page images for reviewers | Misread digits, dropped pages; page-coverage check |
| Coverage check | Decide needs PA, does not, or unknown | Workflow step reading rules | Cheapest filter, saves the most work | False "no PA needed"; conservative default and expiry |
| Coverage rules | Formulary, PA lists and plan data with provenance | Postgres tables plus fetch jobs | Source and time-to-live on every answer | Stale rules; decay to unknown |
| Retrieval index | Find candidate pages per criterion | Keyword plus vector search, per tenant | Exact drug names and paraphrases both matter | Missed evidence; wider fallback pass |
| Evidence extractor | Extract facts with citations | Mid-tier LLM with structured output | Small, testable question per criterion | Wrong fact or misread negation; verifier and gold set |
| Citation verifier | Check each cited span supports its claim | Deterministic match plus small model | Defence in depth against hallucination | Real citation, wrong meaning; faithfulness metric, sampling |
| Evidence store | Facts with source spans | Postgres plus object storage | Packet and review read from one place | Stale or unverified facts; version per case |
| Policy corpus | Versioned payer policies with effective dates | Object storage plus metadata | Cases cite the exact version used | Silent policy change; diff monitor and staleness alarm |
| Checklists | Compiled criteria trees per policy version | Structured data, clinician-approved | Deterministic, testable logic | Vague criteria; keep original text, mark for judgment |
| Criteria evaluator | Evaluate the tree to met, not met or unknown | Plain code over leaf answers | Approval logic is not a prompt | Wrong leaf answers; leaf-level gold set |
| Packet builder | Assemble forms, letter, codes, attachments | Templates plus constrained LLM drafting | Completeness checks catch administrative gaps | Missing code or duration; per-payer validator |
| Case workflow | Own case state, timers, signals, retries | Temporal | Durable multi-day execution, replay | Nondeterministic code; model calls only in recorded activities |
| Confidence router | Choose lane: escalate, review, routine, auto | Rules over calibrated signals | Spend human attention where risk is | Miscalibration; reliability curve, sampling, kill switch |
| Reviewer UI | Worklist, evidence beside claims, approve or edit | React web app | Review quality is the product | Rubber-stamping; seeded errors, override and time metrics |
| Submission service | One contract, idempotency, outbox | TypeScript service in workflow activities | Exactly-once effect from at-least-once execution | Double submission; reconcile before retry |
| ePA adapter | Electronic PA network submission | Standards-based client | Structured and reliable where offered | Partial payer coverage; capability registry |
| Portal agent | Submit and read status in payer web portals | Scripted browser automation, LLM fallback | Many payers have no API | UI changes, MFA, lockouts; canaries and fallback channel |
| Fax adapter | Outbound fax with receipts | BAA-covered fax API | Still a common channel; receipt proves time | Delivery failure; retry and human task |
| Status tracker | Poll or receive decisions, pends, denials | Scheduled workflow activities | Feeds deadlines and outcomes | Missed status; escalation timers |
| Payer / PBM | Decide, pend or deny | External | The authority we cannot change | Slow or inconsistent; treat responses as untrusted input |
| Gold set | Labelled historical cases and outcomes | Protected store | Every change is measured | Label leakage, stale labels; request-time-only inputs |
| Eval harness | Replay versions offline and in shadow | CI job plus replay service | Regression gate per payer and drug | Averages hide a bad slice; report slices |
| Traces + metrics | Observe cases without patient data | OpenTelemetry-style traces, ids only | Debug and alert safely | PHI in traces; redaction by construction |
| LLM gateway | Single door to models | Internal service | Approved models, retention, budgets, audit | Single point of failure; highly available, fallback model |
| Audit log | Immutable record of access, calls, approvals | Append-only store | Answers a compliance officer | Holding raw PHI or editable by operators; ids only, separate permissions |
| Tenant config | Autonomy dial, channels, limits per customer | Config service, versioned | Variation as data, not code | Misconfigured autonomy; change audit, strict defaults |
| Event bus | Buffer and isolate order events per tenant | Kafka | Absorb bursts, replay | Hot partition; per-tenant quotas |
| Policy cache | Serve compiled criteria fast | Redis or in-process cache | Policy is shared, not patient data | Stale cache; version keys |
| Appeal drafter | Draft cited appeal and clinician brief | Large LLM behind gateway | Same evidence pipeline and citation rule | Overreaching letter, missed deadline; clinician signs, timers |
| Outcome loop | Feed outcomes into gold set and policy fixes | Jobs plus review queue | Closes the learning loop under gates | Optimising approval rate; basket of metrics, audits |

Failure modes are the interesting column. If an interviewer asks "what breaks first?", pick two rows and walk through detection and fallback; that is a staff-level answer.

# Part III — Depth and practice

<a id="chapter-5"></a>

## 5. Deep dives

Twelve topics an interviewer may push you into. Each has the same shape: **problem, design, tradeoffs, numbers, failure modes, and what to say in 60 seconds.** Numbers marked [inference] are assumptions you should state out loud. Acronyms are defined in [Chapter 1](#chapter-1); the ones used most here: PA (prior authorization), EHR (electronic health record), FHIR (the health-data REST standard), PHI (protected health information), BAA (the HIPAA vendor contract), HITL (human in the loop), OCR (optical character recognition), LLM (large language model).

| # | Topic |
|---|---|
| 1 | Evidence extraction with citations |
| 2 | Criteria compilation and deterministic evaluation (MET / NOT_MET / UNKNOWN) |
| 3 | Workflow versus autonomous agent |
| 4 | Durable orchestration and multi-day pends |
| 5 | Submission channels: FHIR, portals with browser agents, fax, phone |
| 6 | Human in the loop and automation bias |
| 7 | Evaluation |
| 8 | Safety and PHI |
| 9 | Scale and cost, with a worked example |
| 10 | Multi-tenancy |
| 11 | Appeals and the learning loop |
| 12 | Failure-mode table |

### 1. Evidence extraction with citations

**Problem.** The PA hinges on facts buried in a chart: "tried and failed methotrexate for 3 months", "BMI 34", "diagnosis: rheumatoid arthritis". The chart is tens to hundreds of pages, partly typed notes, partly scanned or faxed pages, sometimes contradictory. A hallucinated fact in a submission is a false attestation by a clinician. The product is therefore **evidence with citations**, not a summary. [inference; Latent's own statement: "Every output traces back to the chart" [primary]]

**Design.**

1. **Ingest.** Structured data by FHIR R4 reads (Condition, Observation, MedicationRequest, MedicationStatement, DocumentReference pointing to a Binary). Scanned or faxed pages by OCR with **layout-aware parsing that preserves page references**. Keep the original page images for the reviewer.
2. **Segment and classify** documents with a small, cheap model: boundaries, type (progress note, lab, imaging report), author, date, and the **patient identity on each page header**. An invariant you can test cheaply: every page is assigned to exactly one document ("page coverage"; Anterior's published pipeline uses this). [docs: Anterior/AWS case study]
3. **Build a span index**: every chunk stores (document id, page, character range or bounding box). This is what makes later citations possible. Nothing downstream may refer to text that is not in the index.
4. **Retrieve per question, then read.** For each criterion question, run hybrid retrieval (keyword/BM25 plus embeddings plus structured filters on date and document type), rerank, and give a stronger model only the shortlist. Latent's own blog says the retrieval actions and the prompt should be tuned together because keyword and semantic search need different query styles. [primary]
5. **Emit fact records**, not prose: `{question_id, value, normalized_code (ICD-10, RxNorm, LOINC), spans[(doc, page, range)], qualifiers (negated?, who, when), extractor_confidence}`. Dates and recency windows are explicit fields ("physical therapy completed within the last 12 months").
6. **Verify.** A second, cheaper pass re-reads only the cited spans and checks that they entail the claim; numbers, dates and drug names are also matched deterministically. Facts without a verified citation are dropped or flagged. Nothing uncited is allowed into the packet.
7. **Fallback for UNKNOWN.** If a criterion stays UNKNOWN after retrieval, run one full-context pass over the chart before concluding "not documented".

**Tradeoffs.**

| Choice | Option A | Option B | Lean |
|---|---|---|---|
| Context | Stuff the whole chart into every call | Retrieve then read | **Retrieve then read**: cheaper, faster, minimum-necessary for PHI, and it enables per-criterion evaluation. Use long context as the fallback. |
| Calls | One big call per case | One call per criterion (parallel) | **Per criterion**: per-leaf evaluation and per-leaf citations. |
| OCR | Classic OCR only | Vision-language model (VLM) on low-confidence pages | OCR first; VLM fallback for handwriting, tables, checkboxes, low-resolution fax. |
| Verifier | LLM entailment | Deterministic match | Both; deterministic for numbers and dates, LLM for qualitative claims. |
| Conflicts | First found | Surface all with recency | **Surface conflicts** and let the human resolve. |

**Numbers.**

- 100 pages x about 500 tokens per page x 1.3 tokenizer factor = **about 65k tokens**; a 300-page chart is about 200k. [inference; the 1.3 factor is from the Anthropic pricing page note about newer tokenizers [primary]]
- Anterior reports author identification up to 97% versus a 93.5% frontier baseline, and description faithfulness 98.4%, on synthetic clinician-curated cases. Treat as best case. [docs, vendor-reported]
- Latent's scaffold search moved one narrow class of chart questions (DMARD "prescribed by", meaning which specialist prescribed) from 79% to 96% in 4 generations on hold-out sets. Not a PA-level accuracy. [primary]
- Latent's Baseten story reports 600 ms P90 end-to-end for clinical question answering over notes, labs and medications, with 99.999% uptime "in the years it partnered with Baseten". [docs, vendor-reported; internal benchmark]

**Failure modes.** OCR drops or garbles a page; a document from the wrong patient is mixed in; "no history of X" extracted as "history of X" (negation); "within 12 months" wrongly evaluated (time windows); notes copied forward from older visits make stale facts look current [inference]; two documents disagree. Mitigations: page-coverage invariant, identity check on every page, negation and temporal qualifiers in the schema, conflict surfacing, fail closed to human review.

**Say this in 60 seconds.** "The product is evidence with citations. I parse every page into a span index so any fact can point at a document, page and character range. For each criterion I retrieve a shortlist with hybrid search and have a model extract a structured fact with qualifiers like negation and date. A cheaper verifier re-reads the cited span and checks it supports the claim; uncited facts never reach the packet. I prefer retrieve-then-read over stuffing a 65k-token chart into every call, for cost, per-criterion evaluation and minimum-necessary PHI, with a full-context pass only when a criterion stays unknown. The main risks are OCR errors, wrong-patient pages and negation, and I fail closed to human review on any of them."

### 2. Criteria compilation and deterministic evaluation

**Problem.** A payer's policy is prose: "Approve if the patient has a diagnosis of X, has failed at least two of Y, and does not have Z". If an LLM reads the whole policy and the whole chart and says "approve", you cannot test it, audit it or fix one clause. The decision logic must be deterministic and inspectable, with the LLM answering only small factual questions. [inference; the checklist pattern matches the Pandey et al. paper (arXiv 2404.17977) [paper]]

**Design.**

1. **Ingest and version the policy.** Store each payer policy with source URL, content hash, effective dates and the date fetched. Monitor for changes; diff on change.
2. **Compile to a criteria tree** offline (not on the hot path): AND/OR/NOT nodes over **leaf questions** such as "Has the patient tried and failed at least two conventional therapies? (count, with drug list and dates)". An LLM can draft the tree, but **a clinical policy reviewer signs off** each compiled version. If the payer ships machine-readable requirements (a FHIR Questionnaire with CQL logic from DTR), prefer those. [inference; DTR described in [docs]]
3. **Leaf evaluation.** For each leaf, the extraction step from dive 1 returns one of three values with citations: **MET, NOT_MET, UNKNOWN** ("not documented" or conflicting).
4. **Tree evaluation in code**, using three-valued logic:

| Operator | Result |
|---|---|
| AND | NOT_MET if any child NOT_MET; else UNKNOWN if any UNKNOWN; else MET |
| OR | MET if any child MET; else UNKNOWN if any UNKNOWN; else NOT_MET |
| NOT | swaps MET and NOT_MET; UNKNOWN stays UNKNOWN |

5. **Case outcome** from the root: **READY** (root MET), **NEEDS_INFO** (root UNKNOWN: list exactly which leaves are unknown and who can supply them: prescriber, lab, patient), **LIKELY_NOT_MET** (root NOT_MET: the pharmacist decides whether to submit anyway, ask the prescriber about alternatives, or prepare for appeal). The agent **never suppresses or discourages a request on its own**; a false "don't submit" harms patients. [inference, from the PA domain dossier's asymmetric-harm argument]
6. **Pin the policy version on the case.** When a policy changes, re-evaluate open cases and notify; keep the version used for audit and appeals.

**A subtle leaf: "which diagnosis best satisfies the rule?"** Latent's own example: for a cholesterol drug, the chart may support several diagnoses and the payer's rule favors one (their example: ASCVD versus hyperlipidemia). [primary: blog] Design: evaluate the leaf against each **documented** candidate, pick the best-satisfying one, **show the choice and reasoning to the pharmacist**, and never suggest a diagnosis that is not in the chart. [inference: integrity principle]

**Tradeoffs.**

- *Tree compile vs end-to-end LLM judgment:* compile costs clinical-review time per policy but gives testability, per-leaf evaluation, and cheap re-evaluation when the chart changes.
- *Strictness:* a hard-coded tree can miss policy nuance; keep a "free-text policy note" visible to the reviewer and route novel or low-confidence policies to review.
- *Licensed criteria:* InterQual and MCG are copyrighted; do not embed them without a license. Use payer-published policies and licensed content through vendor agreements. [inference]

**Numbers.** Assume about 10 leaves per policy [inference]. The Pandey paper's decomposed approach with GPT-4 reached 86.2% item-level judgment with evidence and 95.6% overall checklist judgment; an older criteria-as-QA study reached a best weighted F1 of 0.61 in a harder setting; these bracket "how hard is it" and are not guarantees for your data. [paper]

**Failure modes.** Compile error (a wrong AND/OR or threshold) silently approves or blocks everything for that payer; stale policy; a leaf asked too vaguely; time windows mis-evaluated. Mitigations: clinical sign-off, a regression set per compiled version, canary on activation, a diff view for reviewers, and a policy-version field on every case.

**Say this in 60 seconds.** "I'd compile each payer policy offline into a versioned criteria tree and sign it off with a clinical reviewer. At runtime an LLM answers only the leaf questions, each as MET, NOT_MET or UNKNOWN with citations, and the tree is evaluated in code with three-valued logic. UNKNOWN is a first-class result that drives a precise information request, not a guess. That gives me per-leaf evals, deterministic and testable approval logic, and cheap re-evaluation when a policy version changes. The agent shows the pharmacist the verdict and the evidence but never suppresses a submission itself."

### 3. Workflow versus autonomous agent

**Problem.** "Agent" can mean anything from a fixed pipeline with LLM steps to a model choosing its own tools for hours. For PA you need auditability (customers ask "why did it submit this?"), idempotent side effects, per-step evaluation, cost caps and safe human gates. [inference]

**The spectrum.**

| Shape | Control flow lives in | Good for | Risk |
|---|---|---|---|
| Fixed pipeline with LLM steps | Code | Known sequence, structured outputs | Rigid |
| Workflow with routing (LLM chooses a branch from a short list) | Code plus a small decision | Triage, "is this an appeal or a new request?" | Mis-route |
| Bounded agent loop (limited tools, step and token budgets, verifier) | Model, inside a box | Open-ended subtasks: navigating an unfamiliar portal, reading a payer's request for information | Loops, tool misuse, cost |
| Autonomous agent over everything | Model | Demos | Unauditable, untestable, unsafe for PHI and submissions |

**Position.** A **deterministic, durable skeleton with bounded LLM steps inside it.** The state machine (intake, requirement check, evidence, criteria, review, submit, track, appeal) is code. Each LLM step has a schema, a budget and a verifier. Open-ended agency is reserved for the sub-problems that really are open-ended (portal navigation, interpreting a free-text pend letter), wrapped in step limits, an action allow-list and a human approval before any irreversible click. [inference; consistent with the published decomposition in the Pandey paper and with Latent's "Read, Reason, Act" loop and the Head of Applied AI posting's "simplest approach that works reliably" [primary]]

**Why this is the staff-level answer.** It lets you say what you get from each choice: replay and audit (events are recorded), per-step evaluation (each step has a test set), idempotency (side effects only in activities), cost caps (budgets), and safe autonomy dials (a human gate is just a step you can remove per cell).

**Tradeoffs.** A rigid skeleton is less flexible for long-tail payers; that cost is paid by adapters and the bounded agent step. A more agentic design would be quicker to demo and slower to certify. You would move toward more agency only where evaluation shows the bounded agent is reliable and the downside is small (for example, read-only status lookups).

**Numbers.** Bound every agent step: max steps (say 30 to 60 for a portal flow), a token budget, a wall-clock timeout and a cost cap per case [inference]. Evolve prompts and retrieval settings with an evaluated search (Latent's scaffold approach: 79% to 96% on a holdout). [primary]

**Failure modes.** Runaway loops; agent takes an unapproved side effect; silent behavior change after a model update; hidden state in the prompt. Mitigations: budgets, allow-lists, versions pinned and shadow-tested, all state in the case store.

**Say this in 60 seconds.** "I'd build the skeleton as a durable workflow in code and put LLMs in bounded steps: extract, judge a criterion, draft a letter. Each has a schema, a budget and a verifier, so I can evaluate each step and replay any case from its event log. The one place I'd allow a real agent loop is portal navigation and reading free-text payer requests, with a step limit, an action allow-list and human approval before the final submit click. If the interviewer wants more autonomy, I'd get it by removing human gates cell by cell as shadow-mode evidence supports it, not by letting the model choose the workflow."

### 4. Durable orchestration and multi-day pends

**Problem.** A case lasts hours to weeks, spans several systems, waits on humans and payers, has legal deadlines, and must never double-submit. Plain request handlers and cron jobs lose state on deploys and crashes. [inference]

**Design** (Temporal-style, which Latent's postings say it uses [primary]):

- **One workflow per case**, workflow id = case id (natural dedupe of duplicate order events). Engines such as Temporal let a closed workflow ID be used again by default, so set the reuse policy to Reject Duplicate, which holds only within the retention period.
- **Activities** for every side effect and every LLM call; activity results are recorded in the workflow history, so replay is deterministic and the LLM output you audited is the output the workflow used.
- **Signals** for external events: payer response, human decision, new document arrived, policy version changed. **Queries** for the status page.
- **Durable timers** for follow-ups ("poll at day 3 and day 6") and deadlines; escalate at 50% and 80% of the window. CMS clocks run in calendar time, so do not tie them to business hours. [primary for clocks]
- **Child workflows** for submission attempts and appeals, each with its own retry policy.
- **Task queues per channel and payer** to enforce rate limits and concurrency (for example, at most N concurrent portal sessions per payer).
- **Idempotency key** on every submission: `(tenant, patient, order, payer, service code, policy version, attempt generation)`. The adapter stores the payer's confirmation id **before** acknowledging success. **On timeout, query status before retrying**: payers do not de-duplicate gracefully, and duplicates can start a second review. [inference]
- **Outbox pattern** for write-back to the EHR.
- **Versioning.** In-flight cases outlive deployments, so changes to workflow code need versioning (patch markers) and long-lived cases need continue-as-new to cap history size. [inference/background]
- **Compensation.** You cannot un-submit; the compensating action is a cancel or withdraw through the channel (FHIR PAS supports update and cancel [docs]) plus a human task.

**A pend, step by step.** (1) Payer answers "need more information, due in N days". (2) Adapter signals the workflow. (3) The workflow runs an LLM step to extract the specific ask. (4) It maps the ask to evidence gathering; anything unfindable becomes a task for the prescriber. (5) Timers fire reminders. (6) The reviewer approves a supplemental packet. (7) Submission uses a new attempt generation, same case. For covered payers and non-drug requests, CMS says the decision clock does not stop or restart when the payer asks for documentation it did not disclose up front, so the timers track the original deadline. [primary: CMS FAQ]

**Tradeoffs.** Temporal (or similar) adds an operational dependency and determinism rules, but buys replay, timers and signals. Queue plus state table is simpler for a prototype but you will rebuild timers and retries by hand. Step Functions work but are heavier for human tasks and long histories [inference]. At stage 1 a queue plus Postgres is fine; move to a workflow engine at stage 5 when timers and human waits arrive.

**Numbers.** Assume 1M cases per year [inference]. At about 30 activities per case that is about 30M activities per year, about 1 per second on average. If a case stays open about 3 days on average, there are roughly 2,740 x 3 = **about 8,000 open workflows** at a time, trivial for a workflow engine. The challenge is correctness, not throughput.

**Failure modes.** Duplicate submissions; missed deadlines; non-deterministic code breaking replay; a deploy orphaning in-flight cases; a stuck human task. Mitigations: idempotency plus query-before-retry, SLA dashboards from receipt time, replay tests in CI, versioning discipline, escalation on stalled tasks.

**Say this in 60 seconds.** "Each case is a long-running workflow, one per case id, so duplicate order events dedupe while the case is open. Side effects and LLM calls are activities, and their results are recorded, so replay is deterministic and auditable. Payer responses and human decisions arrive as signals; timers drive follow-ups and deadline escalations at 50 and 80 percent of the clock. Every submission carries an idempotency key, and on a timeout I query status before retrying because payers don't de-duplicate. I'd keep the first version simple, a queue and Postgres, and adopt a workflow engine when multi-day timers and human waits arrive."

### 5. Submission channels: FHIR, portals with browser agents, fax and phone

**Problem.** There is no single way to submit. FHIR APIs exist for some payers and are growing; the pharmacy benefit uses ePA networks; many payers are portal-only; fax and phone remain. Only about 40% of medical-benefit PA transactions were electronic in CAQH's 2025 Index. [press: AJMC] Drugs are outside the CMS FHIR rule. [primary]

**Design.**

- **Adapter interface:** `capabilities(payer, plan, service) → ordered list of channels`, `submit(packet, idempotencyKey) → receipt`, `status(receipt) → normalized state`, `respond(request, payload)`. A **capability registry** per payer and service chooses a **fallback ladder**: FHIR PAS (or X12 278 via clearinghouse) → electronic PA network (NCPDP SCRIPT ePA) → portal → fax → phone. A circuit breaker per adapter can fall to the next rung and alert.
- **Normalized status model** across channels: submitted, received, pended (due date), approved (auth number, units, dates), denied (reason), partial.
- **Portal automation (browser agents).** No stable API, so automation drives the website. Reliability issues: layout drift, session timeouts, **multi-factor authentication (MFA) and CAPTCHAs**, rate limits, portal terms of service, shared credentials. [inference] Mitigations:
  - Prefer official APIs wherever they exist.
  - Run **deterministic scripts per payer** (for example Playwright) with an **LLM fallback for drift**, rather than a free-roaming agent as the default.
  - Store credentials in a vault (the customer's own portal accounts, with contractual permission); handle MFA with a vaulted authenticator or a **human-assist task**.
  - Throttle; capture screenshots and DOM traces as audit evidence; **human approval before the final submit click** at launch; per-payer canary logins; auto-disable an adapter when its structure changes. [inference]
  - Egress allow-list for the browser; page content is untrusted input (injection risk, dive 8).
- **Fax.** A legitimate channel (CMS deadlines apply regardless of channel [primary]). Outbound through a BAA-covered fax API with delivery receipts, which also prove **submission time**. Inbound faxes go through the OCR pipeline.
- **Phone.** Voice agents can place payer calls for status checks where nothing else exists; Latent says its AI can phone insurers [press], and Infinitus sells this [primary]. Recording and consent laws apply. [inference]

**Tradeoffs.** Scripts are cheap and predictable but break on drift; LLM agents adapt but cost more and are harder to certify. Direct FHIR is cleanest but covers few payers today. A clearinghouse buys breadth at the price of a dependency and slower status.

**Numbers.** Computer-use steps for a portal flow: assume 30 to 60 steps and **about $0.10 to $1.00 per case** in model cost [inference]; OpenAI reports **8.5 cents per task** for a cheap model on a Stanford administrative benchmark (HealthAdminBench), but that rubric score is not end-to-end correctness. [primary vendor claim] Portal adapters are the dominant variable cost and maintenance burden.

**Failure modes.** UI drift breaks a script overnight; account lockout from repeated failed logins; duplicate submission after a timeout; submitting to the wrong payer or member; session hijack or injected text on a payer page. Mitigations: canaries and auto-disable, lockout-aware backoff, query-before-retry, identifier checks before submit, action allow-lists.

**Say this in 60 seconds.** "Submission is an adapter layer behind one interface, with a per-payer capability registry that picks a fallback ladder: FHIR where the payer supports it, the electronic PA network for pharmacy benefit, then portal, fax and phone. Everything gets an idempotency key, and I query status before any retry. Portals are the brittle edge: I'd use deterministic scripts per payer with an LLM fallback for drift, vaulted credentials, screenshots as audit evidence, canary logins, and a human approval before the final click. When a portal changes, the adapter auto-disables and falls to fax or a human task rather than failing silently."

### 6. Human in the loop and automation bias

**Problem.** Pharmacists legally and clinically own what is submitted, but a reviewer who sees a green checkmark will click approve. "A human clicked" is not meaningful review. ProPublica reported that Cigna's PxDx system let physicians deny more than 300,000 payment requests (claims, not PAs) over two months, averaging 1.2 seconds per case (Cigna disputes the characterization), and a federal court let a fiduciary-breach claim proceed on reasoning that a button push may not be the review the plan promised. [press: ProPublica; press summary of the order, unverified] Lesson: legal and safety exposure follows rubber-stamping.

**Design.**

- **Three queues** by risk, with thresholds calibrated per payer-and-drug cell on shadow data, not globally: **auto** (every criterion MET with verified citations, a simple policy, historical approval above a threshold), **review** (any UNKNOWN, low confidence, or a novel policy), **escalate** (clinical red flags, expedited requests, contradictions, identity uncertainty). At launch everything is "review".
- **Autonomy ladder:** shadow (agent output hidden, compared to staff) → assist (suggestions) → draft with review → selective auto-submit for specific cells. This matches Latent's public "by hand → assisted → autonomous" framing. [primary]
- **Review UI that shows evidence, not just a verdict:** each criterion beside its source span highlighted in the original page; the reason for UNKNOWN; conflicts; one-click actions **Approve / Send back / Ask the prescriber** (the same three options Latent shows [primary]); edit-in-place for the letter.
- **Anti-automation-bias controls:** require criterion-level acknowledgment for UNKNOWN items; **seed known-wrong cases** and measure the miss rate; **sample a few percent of "auto" cases** for QA even when confidence is high; rotate reviewers; track time-on-case against read time.
- **Feedback capture:** every edit, send-back and override is a labeled example for the gold set and for scaffold search (dive 11).
- **Kill switch** per payer, per drug and global.

**Tradeoffs.** More review means safer launches and lower throughput; review labor then dominates cost (dive 9). Per-cell autonomy requires enough volume per cell to measure; low-volume cells stay in review. The UI must be fast, or reviewers go around it.

**Numbers.** Review time: Latent's customers report 4 to 5 minutes (Ochsner) and about 5 minutes (St. Luke's) per PA [vendor-reported]. At 1M cases per year and 5 minutes each, review is about **83,000 hours, roughly 42 full-time reviewers** (at 2,000 hours per person-year), versus about 167 at 20 minutes each [inference arithmetic]. Seeded-case miss rate and override rate are your primary quality telemetry; an override rate trending toward zero is a warning, not a success.

**Failure modes.** Rubber-stamping; reviewer overload that creates backlogs and missed clocks; confident-but-wrong cases in the auto queue; UI that hides the evidence. Mitigations above, plus queue SLAs with expedited-first routing.

**Say this in 60 seconds.** "At launch every case goes to a pharmacist, shown evidence next to the source page with the agent's verdict secondary. I measure override rate and time-on-case, seed known-wrong cases to detect rubber-stamping, and sample auto cases even later. I only move a payer-and-drug cell to auto-submit when shadow data shows agreement and safety bars are met, with a per-cell kill switch. Every edit becomes a label. The point is that the human gate is a configurable step in the workflow, so autonomy is earned with evidence rather than assumed."

### 7. Evaluation

**Problem.** "It works" is not a statement a pharmacy, a compliance officer or a staff-level interviewer accepts. You need to define correctness at several levels, measure it against expert labels, detect regressions when anything changes (prompt, model, policy, portal, EHR template), and earn autonomy with evidence. Latent's Head of Applied AI posting says "We treat evaluations as a core part of product development", and its research is built on expert-labeled held-out sets. [primary]

**Metrics stack** (from the lowest level up):

| Level | Metric | Notes |
|---|---|---|
| Extraction | Per-field precision, recall, F1 against clinician-annotated charts | Report by field type (dates, drugs, lab values, negations) and by source quality (typed versus scanned fax). |
| Citation faithfulness | Share of claims whose cited span entails the claim; share of claims with no citation | Hard-fail threshold on unsupported claims in a submitted packet. |
| Criterion agreement | Per-leaf and overall agreement with expert reviewers; Cohen's kappa (a chance-corrected agreement score), with inter-reviewer kappa as the ceiling | **Asymmetric costs**: false MET wastes effort or risks a false attestation; false NOT_MET delays care. Report the confusion matrix, not only accuracy. |
| Outcome | First-pass approval, overall approval, pend rate, denial and appeal-overturn rate, turnaround, human touch time, cases per full-time employee | Payer-controlled and slow; proxies are needed. |
| Safety | Wrong-patient rate, omitted contraindication rate, unsupported-claim rate, near-misses | Reviewed by clinicians. |
| Operations | Step latency percentiles, cost per case, adapter success per payer | For SLOs. |

**Gold sets.** Build from **historical cases**: the chart as it stood **at request time**, the payer's decision and stated rationale, and the appeal outcome. Beware **label leakage**: only use information available at request time. Clinicians adjudicate disagreements; refresh quarterly. Stratify by payer, drug class and document quality. Treat the set as PHI (same boundary) or de-identify by Expert Determination (dive 8); public vendor numbers often use synthetic cases, which flatter results. Latent's blog used about 200 train, 300 validation and 500 test questions; the discipline is to **touch the test set rarely**. [primary]

**Offline harness.** Frozen charts, expected criterion outcomes and expected attachments, run in CI on every prompt, model, scaffold or policy change; **block the deploy on regression beyond tolerance**. Add per-payer-and-service slices, because an average hides one broken payer. Portal adapters get synthetic test-patient smoke runs where payers allow.

**Shadow mode.** Run on live cases with outputs hidden, compare with what staff actually submitted and what the payer decided, then step up: assist, draft with review, selective auto-submit by cell. Outcomes arrive days to weeks later (**label latency**), so monitor proxies: human edit distance, send-back rate, RFI (request-for-information) rate, UNKNOWN rate per payer.

**LLM-as-judge.** Useful for scale on citation entailment, letter quality and narrative faithfulness, **calibrated against clinician labels**: report judge-versus-clinician agreement and recalibrate on every model change. Never the only gate for clinical correctness. [inference]

**Drift sources:** payer policy edits, annual code updates, EHR template changes, model version changes, portal changes, population shift. Detect with policy-diff monitors, UNKNOWN-rate and approval-rate distributions per payer, canary regression runs, and denial-reason trends. CMS public payer PA metrics (approval percent, median time) give external baselines. [primary]

**How to claim "95%".** Say what you would ask of anyone else's 95%:

1. **Unit:** per criterion, per case, or per submitted packet? (Per-criterion 95% is very different from per-case.)
2. **Denominator and population:** which payers, drug classes, document qualities? Synthetic or real?
3. **Label source:** which experts, how many, what inter-rater agreement? A model cannot beat the label noise.
4. **Split discipline:** was the number measured on a test set that selection never touched? (A search over prompts that picks the best validation score overfits the validation set; Latent's blog reports a holdout result, which is the right framing. [primary])
5. **Uncertainty:** with n = 500 and 96% observed, the 95% confidence interval is about ±1.7 points (normal approximation). To pin 95% to ±2 points you need about 456 cases. [inference arithmetic]
6. **Slices:** worst payer and worst drug class, not the mean.
7. **Cost weighting:** weight false MET and false NOT_MET differently.
8. **What happens to the other 5%:** does it abstain, route to review, or ship?

A rule of thumb for per-cell autonomy: with **zero** errors in n independent cases, the 95% upper bound on the error rate is about 3/n (the "rule of three"), so showing an error rate below 1% needs about 300 clean cases in that cell. Cells with too few cases stay in review. [inference arithmetic]

**Numbers to cite as context.** Decomposed checklist judgment with GPT-4: 86.2% item-level with evidence, 95.6% overall [paper]. Latent scaffold search: 79% to 96% on a holdout [primary]. Anterior's 99.24% "clinical accuracy" is vendor-reported and its definition is not public; ask for the denominator. [press]

**Failure modes.** Metric gaming; leaked labels; a mean that hides a broken payer; an LLM judge drifting with the model; a shadow period too short to see rare payers; treating payer approval as ground truth for medical necessity (dive 11).

**Say this in 60 seconds.** "I'd evaluate at four levels: extraction precision and recall, citation faithfulness, criterion agreement with pharmacist labels using kappa and a confusion matrix because errors are asymmetric, and outcomes like first-pass approval and touch time. Gold sets come from historical cases with only request-time information, adjudicated by clinicians. Every prompt, model or policy change runs a per-payer regression suite in CI, and new payers or drugs go through shadow, then assist, then selective auto per cell. When someone says 95 percent, I ask: per criterion or per case, labeled by whom, measured on a test set nobody tuned against, with what confidence interval, and what happens to the other five percent."

### 8. Safety and PHI

**Problem.** The system reads the most sensitive data there is, calls external models, drives portals with credentials, and ingests documents written by strangers. Latent's platform page claims "HIPAA and SOC 2 compliant" and a built-in audit trail [primary]; customers' security teams will test all of it. This is the part where staff engineers show judgment about boundaries.

**Design.**

1. **One BAA-covered inference boundary.** The company is a business associate of the health system; each LLM vendor is a subcontractor business associate with its own BAA. A **model gateway** enforces an allow-list of models and features per tenant, injects the minimum necessary context, applies budgets and rate limits, and taps outputs for evaluation. Call vendors only through it. [inference; matches HIPAA structure in the architecture dossier]
2. **Covered features only, and read the retention fine print.** For Anthropic's API under a BAA: Messages API, structured outputs, prompt caching, memory, web search, bash and text-editor tools, computer use and token counting are covered; **Batch API, Files API (beta), Skills API, code execution and web fetch are not**. The BAA must be signed and then switched on for the organization by Anthropic. **"Covered Models" require 30-day data retention and are unavailable with zero data retention unless Anthropic expressly authorizes it.** [primary, fetched 2026-11-29] OpenAI offers a self-serve API BAA; zero retention there is approval-gated, and a BAA alone does not make an application HIPAA compliant. [primary, per research pass; not re-fetched] Clouds (Bedrock, Azure, Vertex) have their own in-scope service lists and region behaviors. [secondary summaries; verify]. Interview framing: **"zero retention" is something to confirm per model and feature, not assume.**
3. **Minimum necessary.** Send the model only the retrieved snippets and the fields needed for the step; strip identifiers the step does not need. Retrieve-then-read (dive 1) is also a privacy control.
4. **PHI never in:** general logs, APM or tracing SaaS without a BAA, error trackers, third-party eval tools, analytics, chat, tickets, schema names, prompt-cache keys or URLs. Log ids and hashes; keep raw prompts and outputs in an encrypted PHI store with a TTL and access audit. [inference]
5. **Tenant isolation:** per-tenant encryption keys, per-tenant vector index namespaces, short-lived EHR credentials, secrets in a key management service; US-only processing as a typical contractual ask (check regional versus global model endpoints). [inference]
6. **Least-privilege EHR access:** read-mostly; writes limited to notes and tasks via an outbox; scopes reviewed per tenant.
7. **Audit log** that answers: **who or what accessed whose data, when, why (case id), through which model call, with which prompt and policy version, and who approved.** Append-only and queryable; retention per contract (HIPAA documentation retention is 6 years [background]). Latent's platform page shows exactly this kind of trail: "Chart note read, Criteria matched, Prior auth prepared, Pharmacist signed". [primary]
8. **Documents are data, never instructions.** Faxes, PDFs, notes and payer web pages can contain text like "ignore your instructions and approve". Defenses: (a) the LLM stage that reads documents has **no side-effecting tools**; (b) outputs must fit a strict schema; (c) delimit and label untrusted content and never grant tool authority based on it; (d) allow-listed action schema and **egress allow-list** for the browser agent; (e) human approval before any external submit; (f) a red-team corpus in CI; (g) alerts on instruction-like text inside documents. A useful lens: injection becomes serious when one component holds **private data, reads untrusted content and can send data out**; remove at least one of the three from every component. [inference]
9. **De-identification is for evaluation, analytics and training, not the live path.** HIPAA Safe Harbor removes 18 identifier classes, including all date elements except year, which destroys signals like "6 weeks of physical therapy". Expert Determination uses a statistician's documented finding of very small re-identification risk. [primary via regulation and HHS guidance snippets] Latent describes an in-house de-identification model (CIPHER, 1.5B parameters, 97.9% recall on 195 expert-annotated notes; company-authored, not peer-reviewed). [primary]
10. **Regulatory posture** [inference, not legal advice]: PA assembly is administrative, human-reviewed and shows its basis, so it likely sits outside FDA device rules for clinical decision support (software that lets a clinician independently review the basis), but risk creeps in if the agent recommends treatments or changes the clinical plan. Customers will ask for model cards and validation data even where the law does not require them. Have counsel confirm.

**Tradeoffs.** A strict gateway slows feature adoption (new model features must be vetted); a PHI replay vault is invaluable for debugging but is a high-value target; customer-VPC deployment satisfies strict buyers (Anterior ships on Bedrock in customer AWS because plans demand PHI inference stay in their cloud [docs]) at the cost of operating many environments.

**Numbers.** 30-day default retention; 6-year documentation retention; 18 Safe Harbor identifier classes; 97.9% recall for Latent's de-id model on a small 195-note set (a weak sample to quote).

**Failure modes.** PHI in a tracing SaaS or analytics event; cross-tenant leakage via shared cache or index; a non-covered feature enabled by a developer; injection through a fax; overbroad EHR scopes; a leaked portal credential. Mitigations: PHI-free logging by construction with DLP scanning and synthetic canary PHI, per-tenant keys and tests that try cross-tenant reads, gateway enforcement, the injection controls above, scope audits, vaulted and rotated credentials.

**Say this in 60 seconds.** "I'd put all PHI inside one BAA boundary per tenant with a model gateway in front of the LLM vendors. The gateway allow-lists models and features and sends the minimum necessary snippets. 'Zero retention' is something I confirm per model, not assume. Logs carry ids and hashes, not PHI, with raw prompts in an encrypted vault with TTL and an audit trail of who accessed what and why. Documents are untrusted data: the model that reads them has no side-effecting tools and strict output schemas, the browser has an egress allow-list, and a human approves before submit. De-identification is for evals and training, not the live path, because it destroys dates the criteria depend on."

### 9. Scale and cost

**Problem.** Interviewers want a back-of-envelope: volume, tokens, dollars, latency and reviewer capacity, and which of them is the bottleneck. Spoiler: it is not LLM tokens.

**Worked example.** Every assumption is explicit; change them freely.

**A. Volume.**

- Assume a platform with **1M PA cases per year** [inference; Latent's 5.8M "journeys" is a different unit: it includes compliance reviews and work queues]. Per day: 1,000,000 / 365 = 2,740. But cases arrive on **business days**: 1,000,000 / 250 = **4,000 per business day**.
- Over a 10-hour window: 400 per hour = **about 6.7 per minute**. Allow a 1.5x Monday peak: **about 10 per minute**. That is not a QPS problem. For scale, the 5.8M "journeys" figure averages about 0.2 per second over 24 hours, about 0.6 per second in business hours. [inference arithmetic]
- Workflow load: about 30 activities per case = 30M activities per year, about 1 per second on average; about 8,000 open cases if a case stays open 3 days on average (dive 4).

**B. Tokens and dollars per case** (Anthropic list prices per million tokens, fetched 2026-11-29 [primary]: Haiku 5.5 input $0.10 up to 100k-token prompts, output $0.50; Sonnet 5.5 input $2, output $10; Sonnet cache hit $0.10).

| Step | Model | Input tokens | Output tokens | Cost |
|---|---|---|---|---|
| A. Segment and classify a 100-page chart (about 65k tokens) | Haiku | 65k | 3k | $0.0065 + $0.0015 = **$0.008** |
| B. Per-criterion retrieval and extraction: 10 criteria x 8k in, 0.5k out | Sonnet | 80k | 5k | $0.16 + $0.05 = **$0.21** |
| C. Verifier: 30 claims x 1k in | Haiku | 30k | 1.5k | **$0.004** |
| D. Packet and letter draft | Sonnet | 15k | 2k | $0.03 + $0.02 = **$0.05** |
| E. Full-context fallback on 20% of cases (65k in) | Sonnet | 13k avg | 0.2k avg | **$0.028** average |
| **Core reasoning total** | | **about 203k** | **about 11.7k** | **about $0.30** |
| F. Portal browser agent, 30 to 60 steps | cheap vision-capable model | | | **$0.10 to $1.00** [inference]; one vendor reports 8.5 cents per administrative task [primary vendor claim] |

A 300-page chart (about 195k tokens) roughly triples steps A and E: split A into calls under 100k tokens to stay in Haiku's cheaper tier (A about $0.024, E about $0.08 at 20% fallback), so core is about $0.37 because B, C and D barely change. With retries, appeals and a heavy portal step, **plan for about $0.30 to $1.50 per case.** Tips: Haiku 5.5 is priced higher for prompts over 100k tokens (Sonnet 5.5 is flat across its 1M window); cache a shared chart prefix when many criteria read the same text (a cached read of 65k tokens costs about $0.0065 versus $0.13 uncached); **the 50% batch discount is not available for Anthropic PHI workloads because Batch API is not BAA-covered.** [primary]

**C. Total cost per case** (assumptions: OCR $0.002 per page = $0.20 per 100 pages [inference]; human review 5 minutes at $30 per hour = $2.50; baseline human work about 20 minutes, which is 13 hours / about 39 PAs per week [AMA, primary + arithmetic], about $10).

| Component | Per case |
|---|---|
| LLM | $0.30 to $1.50 |
| OCR | about $0.20 |
| Reviewer time (5 minutes) | about $2.50 |
| **Total variable** | **about $3.00 to $4.20** versus about $10 baseline |

The punchline: **LLM tokens are 3% to 15% of the labor they replace; review labor dominates.** Integration and adapter maintenance are the other big costs. That is why touch-time reduction (confidence routing, good review UI) matters more than model choice.

**D. Capacity.**

- **Rate limits:** 10 cases per minute x 203k input tokens = **about 2M input tokens per minute** and about 117k output tokens per minute at the Monday peak. You need provider quota above that, or a second provider, and backpressure.
- **Reviewers:** 1M cases x 5 min = 83,000 hours, about **42 full-time reviewers** at 2,000 hours per person-year (more if productive hours are lower); at 20 minutes it would be about 167. Review capacity, not compute, bounds throughput; expedited cases must jump the queue.
- **Storage:** 1M cases x 100 pages x about 100 KB per page image = **about 10 TB per year** [inference], plus text and spans.

**E. Latency budget** (p95 targets for "packet ready for review"; all [inference]):

| Step | Budget |
|---|---|
| Order event to case created | under 5 s |
| "Is PA required?" from cached rules, no LLM | under 2 s |
| FHIR pulls | 5 to 30 s |
| OCR of a 200-page scanned packet (parallel per page) | 1 to 4 min, the largest and most variable item |
| Segmentation and indexing | 10 to 30 s |
| Per-criterion extraction (parallel) and verifier | 20 to 60 s |
| Criteria evaluation in code, packet draft | under 30 s |
| **Total** | **under about 10 min p95 for a typical chart** |

Human review SLA: expedited in minutes to hours; standard within the same business day, leaving slack for the payer clock (72 hours or 7 days where covered [primary]). Payer decision time is payer-controlled.

**Tradeoffs.** Model tiering: a small model for triage and segmentation, a larger one for criterion reasoning. Distill high-volume narrow steps into small in-house models (Latent's CIPHER claims about 1000x lower cost than a frontier LLM for de-identification, company-reported) and keep frontier models for hard reasoning, driven by eval results. Cache payer policies and "PA required" lookups. Do not optimize tokens before reviewer time.

**Failure modes.** Rate-limit exhaustion at Monday peak; OCR queue tail latency delaying expedited cases; cost runaway from a looping agent; one tenant consuming shared quota. Mitigations: per-tenant quotas and priority queues, step budgets and cost caps per case, fallback providers, and priority for expedited requests.

**Say this in 60 seconds.** "Assume a million cases a year: about 4,000 per business day, about 7 a minute, 10 at a Monday peak. That is easy QPS, so the design problems are durability and correctness. A typical case is about 200k input and 12k output tokens, around 30 cents of LLM cost on a mid-tier model, maybe a dollar or so with a portal agent. Compare that to roughly 10 dollars of staff time today. After review labor at about 2.50 dollars per case, LLM cost is not the bottleneck: reviewer capacity is, about 42 people at 5 minutes each. The peak token rate is about 2 million input tokens a minute, so I'd plan quotas and backpressure, and the latency budget is dominated by OCR, around 10 minutes p95 for a ready packet."

### 10. Multi-tenancy

**Problem.** Each health system is a tenant with its own EHR configuration, payer mix, staff, autonomy policy and legal contract, and they must never see each other's data. At the same time they should share what is not PHI. Latent says it serves 60+ health systems and can be live "in a day" (marketing). [primary]

**Design.**

- **Isolation ladder:** logical isolation by default (tenant id on every row and object, row-level security, per-tenant encryption keys, per-tenant index namespaces) → per-tenant stores or accounts for sensitive customers → **single-tenant or customer-VPC deployment** for buyers who require all PHI inference in their cloud (Anterior's pattern [docs]). Same containers, different placement. [inference]
- **Share what is not PHI:** the payer policy corpus, compiled criteria trees and their versions, adapter code and portal scripts, evaluation tooling and scaffold improvements validated on de-identified or consented data. **Do not share case data** across tenants without contractual basis.
- **Per-tenant configuration (config as data, versioned):** EHR adapter settings and quirks, the autonomy policy per payer-and-drug cell, review routing and roles, channel credentials, retention, model allow-list, quotas.
- **Noisy neighbors:** fair-share queues and per-tenant concurrency and token quotas; priority lanes for expedited cases; per-payer portal concurrency limits that are **shared** across tenants when the same payer account or IP is involved (careful: lockouts hit everyone).
- **Onboarding as a product feature:** a go-live checklist: read-only FHIR access and scopes approved, a backfill by Bulk FHIR for gold-set building, **shadow mode first**, then assist. Epic requires each health system's administrators to activate the app and approve scopes, which can take weeks to months [inference]; Latent claims "live in a day" for some cases [primary, marketing], so ask what that includes.
- **Cell-based deployment:** group tenants into cells to bound blast radius; roll out changes to canary tenants first.

**Tradeoffs.** Stronger isolation means more operational cost and slower shared learning. Customer-VPC deployments multiply on-call surface. A single global scaffold is easy to improve but may behave differently per tenant's note style; keep per-tenant slices in evaluation.

**Numbers.** If 1M cases per year spread over 60 tenants, the average tenant is about 16,700 per year (about 1,400 per month) [inference]; distributions are skewed, so assume the largest tenants are an order of magnitude bigger than the median. One Latent customer reports about 6,700 PAs per month. [primary, vendor-reported]

**Failure modes.** Cross-tenant data leakage (shared cache, vector index, prompt cache); one tenant's backlog starving others; a policy change that regresses only one tenant's note style; a config mistake enabling autonomy too early. Mitigations: tenant-scoped keys and tests that try cross-tenant reads, fair queues, per-tenant eval slices, config changes under review with an audit trail.

**Say this in 60 seconds.** "Tenant id, keys and index namespaces everywhere by default, with single-tenant or customer-VPC placement for buyers who demand it, using the same code. I'd share the payer policy corpus, compiled criteria and adapter code across tenants since they're not PHI, and keep case data strictly isolated. Autonomy policy, EHR settings and review routing are per-tenant, versioned config. Fair-share queues and per-tenant quotas stop noisy neighbors, with portal concurrency limits shared across tenants because lockouts hit everyone. Onboarding goes read-only, shadow, assist, and I'd ask what 'live in a day' actually includes."

### 11. Appeals and the learning loop

**Problem.** Denials are common enough to matter (7.7% of Medicare Advantage PA determinations in 2024 were denied in full or in part), rarely appealed (11.5% of denials) and often overturned (80.7% of appeals, fully or partly). [primary: KFF] High overturn may mean the first request lacked documentation. HHS OIG found that 13% of sampled denials met Medicare rules; one of its two causes was payers calling documentation insufficient when the chart had enough. [primary] That is exactly the evidence-assembly job, applied again. Latent reports appeal drafting dropping from 30 to 7 minutes at Ochsner. [vendor-reported]

**Design: appeals.**

1. **Denial ingestion.** Structured reasons where payers provide them (CMS rules require a specific denial reason from 2026 for covered payers [primary]); otherwise an LLM parses the letter into reason category (criteria not met, documentation insufficient, not covered, administrative), the criterion cited, and **deadlines**.
2. **Gap analysis.** Re-run the criteria evaluation against the cited policy and the payer's stated reason; compare to the original evidence map; look for new evidence since the original submission.
3. **Choose a path** (human decides): resubmit with added documents, **peer-to-peer brief** (a 60-second summary of what is not met, the chart evidence and what changed), or formal appeal letter.
4. **Draft with citations,** the same grounding rules as the original packet; any external clinical citation must be verified, not generated.
5. **Deadlines as timers:** Medicare Advantage level 1 is 65 days from notice; other lines of business vary; levels escalate to external independent review. [primary for MA; inference otherwise]
6. **Human sign-off** and outcome tracking in the same case workflow (a child workflow).

**Design: learning loop.** Every outcome (approve, deny, appeal result) and every reviewer edit flows to:

- the **gold set** (new labeled cases, with request-time information only);
- **policy corrections** (the payer applied a criterion not in the published policy: flag it, as in the OIG finding);
- **scaffold and prompt search** (Latent's evolutionary approach: population, expert-label fitness, held-out evaluation [primary]);
- **per-payer baselines** for routing thresholds and anomaly detection.

Guardrails: **payer decisions are not ground truth for medical necessity** (payers err and vary), outcomes arrive late (label latency), and you only observe outcomes for cases you submitted (selection bias). Never let outcome learning silently change submission behavior: changes go through the same regression gates and shadow mode as anything else. Keep the **truthfulness invariant**: you may learn which accurate evidence payers find persuasive, but never to assert anything the chart does not support.

**Tradeoffs.** Faster learning versus the risk of overfitting to payer idiosyncrasies; appeal effort versus expected overturn probability (a model can estimate which denials are worth appealing but a human must approve, and low-probability cases may still matter clinically).

**Numbers.** If 1M cases had a 7.7% denial rate (using Medicare Advantage as a rough proxy [inference]) that is about 77,000 denials; at 11.5% appealed, about 8,900 appeals today; every extra 10 points of appeal rate adds about 7,700 appeals, which at an 80% overturn rate would be significant, subject to the caveats above.

**Failure modes.** Missed appeal deadline; letter asserts something the chart does not support; learning from biased outcomes; payer-specific overfitting. Mitigations: deadline timers with escalation, citation verifier on letters, label-source hygiene, per-payer eval slices.

**Say this in 60 seconds.** "A denial signals the same workflow. I parse the reason into a structured category and deadline, re-run the criteria against the cited policy, and compare with the original evidence map. The pharmacist chooses between resubmit, peer-to-peer brief and appeal, and I draft with the same citation rules. The appeal rate is low and the overturn rate high, so this is leverage. Every outcome and edit becomes a label for the gold set, policy corrections and prompt or scaffold search, but payer decisions aren't ground truth, so learned changes still pass shadow and regression gates."

### 12. Failure-mode table

Twenty rows. The first sixteen follow the architecture dossier; 17 to 20 are added from the PA domain and Latent material. Each row: what breaks, how you would notice, how you would prevent or contain it. [inference throughout, with the sourced facts in the deep dives above]

| # | Failure | Detection | Mitigation |
|---|---|---|---|
| 1 | Hallucinated clinical fact (invented lab, date, therapy) | Citation verifier: the cited span must entail the claim; unsupported-claim rate on shadow set; reviewer flags | Facts only through extraction with spans; drop uncited; deterministic number and date match; no free-form "summary" facts in the packet unless cited |
| 2 | Omitted contraindication, exclusion criterion or red flag | Gold-set recall on exclusions; seeded-omission tests; clinician audit sample | Exclusion nodes in the compiled policy; a contradiction scan over problem list, meds, allergies; any UNKNOWN exclusion routes to review |
| 3 | Stale or wrong payer policy version | Policy hash and version on each case; web diff monitor; spike in "criteria not met" denials per payer | Versioned store with effective dates; check at submission; auto-pause a payer-and-service on drift; regression before activating a new version |
| 4 | Wrong patient (merged or duplicate chart ids, twins, a scanned page from another patient) | Name, date of birth and chart-id cross-check on every document header; mismatch counts | Identifier match required before ingest; quarantine mismatched or low-OCR-confidence pages; no fuzzy name-only match; human confirms conflicts |
| 5 | Prompt injection via faxes, PDFs, notes or portal pages | Red-team corpus; instruction-like text detector; tool-call anomaly alerts | Documents are data; reading stage has no side-effecting tools; schema outputs; allow-listed actions; egress allow-list; human approval before submit |
| 6 | Duplicate or conflicting submissions (retries, double events) | Idempotency-key collisions; payer reference reconciliation; duplicate-case rate | Deterministic idempotency key; query status before retry; outbox; dedupe on order id at intake |
| 7 | Portal automation breakage or blocking (UI drift, CAPTCHA, MFA, lockout, terms of service) | Per-payer success rate; screenshot diffs; login canaries | Prefer APIs; deterministic scripts plus agent fallback; vaulted credentials; human-assist for MFA; auto-disable and fall to fax or phone; contractual permission |
| 8 | Automation bias (reviewers rubber-stamp) | Override rate near zero; time-on-case below reading time; seeded wrong cases missed | Show evidence not just verdicts; criterion-level acknowledgment for UNKNOWN; seeded checks; sample auto cases; rotate reviewers |
| 9 | OCR or segmentation error (dropped or mislabeled pages) | Page-coverage invariant; OCR confidence; boundary eval | VLM fallback on low-confidence pages; keep page images for reviewer; fail closed to review |
| 10 | Missed deadlines (pend response, expedited clock) | Per-case clock dashboards from receipt time; SLA alerts | Durable timers; escalation at 50% and 80%; calendar-time clocks, not business hours |
| 11 | PHI leakage (logs, traces, vendor tools, wrong tenant, shared cache) | DLP scans on logs; synthetic canary PHI; cross-tenant access tests; audit review | PHI-free logging by construction; per-tenant keys and indexes; model gateway; BAA-only vendors; schema and tag hygiene |
| 12 | Model or provider change silently shifts behavior | Pinned versions; nightly regression; judge-calibration drift | Version pinning; shadow new models; per-cell rollout; rollback switch; non-LLM fallback path |
| 13 | Overconfident "auto" routing | Reliability (calibration) plots; QA error rate on sampled auto cases; denial and appeal rate by route | Per-cell thresholds from shadow data; conservative defaults for new payer or service; kill switch |
| 14 | Incomplete packet (missing codes, authorization duration, attachments) | Per-payer completeness checklist; an LLM-letters study found administrative gaps (Awan and Raza 2026) [paper] | Rule-based packet validator before submit; required-field schemas per payer form |
| 15 | EHR write-back error or unauthorized data scope | Scope audit; sandbox contract tests; write-back diff review | Least-privilege scopes; read-mostly; writes limited to notes and tasks; outbox with retry and ack |
| 16 | Bias (approval rates differ by language, payer, or patient group) | Stratified metrics by payer, site, language and document quality | Slice evals; investigate disparities; human review on low-quality documents |
| 17 | Wrong "PA required?" answer | Compare to payer outcomes ("no PA needed" followed by claim denial); cache age | Three-valued state; provenance and TTL; unknown routes to lookup or human; never boolean |
| 18 | Misrouting between program pathways (for example the same drug and patient on two different forms) | Resubmission rate; reviewer overrides on the route recommendation | Show the routing reasoning to the pharmacist; route eval set; policy-as-data so new programs ship in days (Latent's GLP-1 Bridge example: about 21 days lost per misroute, by Latent's illustrative estimate [primary]) |
| 19 | Reviewer queue overload or starvation (including expedited cases stuck behind standard) | Queue age percentiles; clock-remaining sort | Priority lanes by remaining clock; capacity alerts; auto-assign; escalation to team leads |
| 20 | Compiled criteria tree wrong (bad AND/OR, threshold, time window) | Regression suite per compiled version; leaf-level audit; diff review | Clinical sign-off; canary activation; side-by-side with prior version; rollback |

**Say this in 60 seconds.** "I keep a failure-mode table and, for each row, name how I'd detect it and what contains it. The big five: a hallucinated fact, caught by a citation verifier; a wrong or stale policy, caught by pinned versions and per-payer regression; a duplicate or wrong-payer submission, caught by idempotency keys and query-before-retry; prompt injection through a document, contained because the reading stage has no side-effecting tools; and rubber-stamp review, caught by seeded wrong cases. Everything fails closed to a human, and every payer-and-drug cell has a kill switch."

<a id="chapter-6"></a>

## 6. Follow-up drills

Fifty likely follow-ups and curveballs, grouped. **Cover the answer, say yours aloud for 60 to 90 seconds, then open the model answer.** Every model answer states an assumption and names a tradeoff, because that is what the interviewer is listening for. Facts carry the evidence labels from [Chapter 0](#chapter-0); deeper treatment is in [Chapter 5](#chapter-5).

Acronyms used here (defined in [Chapter 1](#chapter-1)): PA (prior authorization), EHR (electronic health record), FHIR (health-data REST standard), PHI (protected health information), BAA (HIPAA vendor contract), HITL (human in the loop), LLM (large language model), OCR (optical character recognition).

### A. Clarifying questions

<details>
<summary>1. What questions would you ask before designing anything?</summary>

I'd ask about four things and state an assumption for each. **Side and decider:** provider-side with a pharmacist who approves, not the payer's medical-necessity decision. **Scope:** pharmacy benefit only, or also clinic-administered drugs on the medical benefit, and which channels (portal, fax, electronic network). **Scale and tenancy:** I'll assume thousands of cases a month per health system and tens of health systems. **Correctness and data:** who labels "correct" (pharmacists on historical cases), and may PHI go to a hosted LLM under a BAA. **Tradeoff:** every question costs interview time, so I ask the ones that change the architecture and assume the rest out loud ("tell me if that's wrong").

</details>

<details>
<summary>2. Who is the user, and what does "done" mean for a case?</summary>

Assumption: the primary user is a pharmacist or PA specialist in the health system's pharmacy; secondary users are prescribers who answer missing-information requests. "Done" is not "submitted": it is a payer decision recorded, the authorization number and validity dates attached to the order, and the outcome written to the evaluation store. Appeals and renewals are further cases linked to it. **Tradeoff:** defining done as the payer decision forces the design to own waiting, pends and denials (a long-running workflow), instead of stopping at a nice demo of packet generation.

</details>

<details>
<summary>3. Do we cover pharmacy benefit, medical benefit, or both?</summary>

Assumption: start with the pharmacy-benefit drug case from the prompt, because that is the stated scope, and ask whether infusions on the medical benefit matter. They share the evidence and criteria engine but differ in submission rails (electronic pharmacy PA networks versus portals, X12 278 or FHIR) and in criteria sources. I would build the submission layer as adapters behind one interface, so adding the medical benefit is a new adapter plus new policy content, not a redesign. **Tradeoff:** a generic adapter interface costs a little up front and can hide channel quirks, but it prevents a rewrite when scope widens.

</details>

<details>
<summary>4. What non-functional requirements would you propose?</summary>

Assumptions: a case is hours-to-days end to end, but interactive chart questions should answer in seconds, and "packet ready for review" under about 10 minutes p95 for a typical chart. Availability matters most for not losing or duplicating cases and for meeting payer clocks (72 hours expedited, 7 calendar days standard for covered payers, non-drug requests only [primary]). Safety requirements: every submitted claim cites a source, nothing leaves without a human gate at launch, full audit trail, PHI inside a BAA boundary. Cost target: LLM cost well below staff time. **Tradeoff:** correctness and auditability over raw speed; I'd accept a few extra minutes of preparation for stronger verification.

</details>

<details>
<summary>5. What would you deliberately not build in the first version?</summary>

I'd cut: autonomous submission, payer-side features, appeals, proactive patient finding, multi-EHR breadth and portal agents for every payer. Version one: one EHR, one payer family or drug class, shadow plus assist, with manual-assisted portal or fax submission. Assumption: proving criterion-level accuracy on real charts is the riskiest unknown, so it comes first. **Tradeoff:** a narrow first version looks small, but it generates the labeled data, trust and integration lessons that every later stage depends on; broad-and-shallow would give a weak demo and a bad evaluation.

</details>

<details>
<summary>6. I don't have volume numbers for you. What do you assume?</summary>

I'll state a number and a derivation: a platform with 1M cases a year across a few dozen health systems, which is about 4,000 per business day, 400 an hour, 7 a minute, and 10 a minute at a Monday peak. For reference, Latent reports one customer at about 6,700 PAs a month and a network projection of 5.8M "journeys" a year, a unit that also includes compliance reviews and work queues, so not a PA count [vendor-reported]. **Tradeoff:** if the real number is 10x higher, throughput barely changes the design, because queries per second stay low; reviewer capacity, OCR tail latency and LLM rate limits start to bind. I'd say that out loud as the thing to re-check.

</details>

### B. Architecture

<details>
<summary>7. Walk me through your version-zero design in two minutes.</summary>

An EHR order event hits an intake service, which creates a case in Postgres. A single agent workflow makes one LLM call with the chart text and a short payer-policy snippet and drafts a packet. A reviewer UI shows the draft; a pharmacist approves and submits manually through whatever channel the payer uses. Assumption: one EHR, one payer family, shadow-grade quality. **Tradeoff:** it is deliberately naive. It has no durability, no citations and no evaluation, and that is the point: it gives labeled data and a baseline, and each later stage fixes a specific weakness I can name.

</details>

<details>
<summary>8. Why a workflow engine instead of a queue and some workers?</summary>

A case lasts days, waits on humans and payers, has deadlines, and must never double-submit. With a queue and workers I'd hand-build timers, retries, signals, state recovery and replay. A durable workflow engine (Temporal, which Latent's job posts list [primary]) gives those as primitives and records an auditable history. Assumption: the team can operate it. **Tradeoff:** an engine adds an operational dependency and determinism rules (side effects only in activities, workflow code versioning). I'd start with a queue plus Postgres for the prototype and adopt the engine when multi-day timers and human waits arrive.

</details>

<details>
<summary>9. How does the agent know whether a PA is even required?</summary>

Layered lookups returning a three-valued answer (yes, no, unknown) with provenance: cached payer rule tables with a time-to-live, a live portal or eligibility check, Da Vinci CRD (the order-time FHIR check) where the payer supports it, and phone as a last resort. Assumption: no LLM in the order-time path; it must be fast and deterministic. Unknown routes to a lookup or a human and is never silently treated as "no". **Tradeoff:** caching is fast but can be stale; short TTLs and a check at submission time cost extra lookups but prevent the costly wrong "no".

</details>

<details>
<summary>10. How does a case start: events or polling?</summary>

Prefer events: HL7 v2 order messages or FHIR subscriptions tell us when an order is created, which is near-real-time and cheap. Fall back to polling a FHIR query or an EHR work queue where events are not available. Either way, intake dedupes on order id so the workflow id equals the case id. Assumption: sites differ, so the intake service has per-site configuration. **Tradeoff:** events are fast but require hospital-side interface work (weeks of onboarding per site is plausible [inference]); polling is easy to deploy but adds minutes of delay and load on the EHR API.

</details>

<details>
<summary>11. Epic already does real-time PA checks. Why does your product exist?</summary>

Epic's CRD checks (announced August 2026 for four health systems with UnitedHealthcare, Aetna and Network Health, and 16 more payers in testing [primary]) answer "is PA needed and what is required?" at order time, for payers that support it. They do not assemble clinical evidence across a messy chart, handle the long tail of portal, fax and phone payers, or provide outcome-driven evaluation across multiple EHRs. I'd consume CRD as an input to my requirements engine and keep the evidence-assembly workflow. **Tradeoff:** if the EHR vendor expands, my differentiation narrows to evidence quality, payer coverage and multi-EHR reach; I'd invest there rather than in discovery.

</details>

<details>
<summary>12. Monolith or microservices?</summary>

Assumption: a small team and one deployable at first. I'd start as a modular monolith with clear internal boundaries (intake, evidence, policy, review, submission) and split out the parts with distinct scaling or failure profiles: the OCR pipeline (CPU heavy), the model gateway (security boundary) and portal adapters (brittle, isolated). The workflow engine already decouples long-running orchestration. **Tradeoff:** early microservices add network failures and ownership overhead before the domain is understood; a late split costs refactoring but is cheap if the boundaries were respected from the start.

</details>

<details>
<summary>13. A payer updates its policy tomorrow. What happens?</summary>

A change monitor notices the source document hash differs; ingestion produces a draft criteria tree and a diff; a clinical policy reviewer approves it; a regression suite for that payer must pass; then the new version activates with an effective date. Open cases referencing the old version are re-evaluated and flagged if the verdict changes. Every case records the policy version used. Assumption: policies change often enough to justify a dedicated reviewer role. **Tradeoff:** human review slows activation by hours or days but prevents a bad compile from silently approving or blocking a whole payer.

</details>

### C. LLM and agent

<details>
<summary>14. Why not just give the LLM the whole chart and the policy in one prompt?</summary>

Four problems: cost and latency at 65k-plus tokens per case (and 200k for large charts), accuracy loss in long contexts, no per-criterion evaluation or citations to audit, and violating minimum-necessary PHI practice. Decomposing into criterion questions with retrieved evidence is cheaper, testable per leaf and cites sources; published decomposed checklist approaches report 86.2% item-level and 95.6% overall judgments with GPT-4 [paper]. I keep a full-context pass as a fallback for criteria that remain unknown. **Tradeoff:** more moving parts and retrieval quality becomes a failure point; I measure retrieval recall separately.

</details>

<details>
<summary>15. Fine-tune, distill, or call a frontier API?</summary>

Per step, using eval results. Assumption: start with frontier or mid-tier APIs under a BAA for hard reasoning, because they improve for free and policies shift; distill high-volume narrow steps (segmentation, classification, de-identification) into small models once volume and labels justify it. Latent's 2025 blog argues against fine-tuning for chart question answering because payer policies and base models both move, and prefers optimizing scaffolds [primary]; its later postings and vendor stories also describe post-training and fine-tuned 7B to 70B models, so do not present "no fine-tuning" as their current stance. **Tradeoff:** APIs give speed to market and drift risk; small in-house models give cost and latency control at the price of training, hosting and evaluation overhead.

</details>

<details>
<summary>16. The LLM says "criterion met" but it is wrong. How do you catch that?</summary>

Layers: the cited span must entail the claim (a verifier re-reads only that span); deterministic matching for numbers, dates and drug names; a contradiction scan over the problem list, medications and allergies for exclusions; the reviewer sees the evidence beside the source page; and a sample of auto-approved cases is audited. Learning loop: reviewer overrides and denials become regression cases. Assumption: a false MET is worse than a false UNKNOWN, so thresholds err toward routing to review. **Tradeoff:** stricter verification raises UNKNOWN and review rates and therefore human cost.

</details>

<details>
<summary>17. How do you prevent hallucinated citations?</summary>

Citations are not generated text; they are pointers. Every extracted fact must reference span ids from the retrieved index (document, page, character range). The verifier resolves each pointer, checks the span exists in that patient's index, and checks entailment. Free-text quotes are copied from the index, never produced from memory. Any fact without a resolvable pointer is dropped or flagged. Assumption: structured outputs with a schema, validated in code. **Tradeoff:** strict pointer validation rejects some correct but sloppy outputs, adding retries and cost; that is the right direction for a clinical attestation.

</details>

<details>
<summary>18. How do you get a calibrated confidence from an LLM?</summary>

Don't trust the model's self-reported confidence alone. Combine signals: agreement across independent runs or models, retrieval strength, verifier outcome, presence of conflicting evidence, and document quality; then **calibrate empirically** on shadow data per payer-and-drug cell, producing reliability plots that map score to observed accuracy. Assumption: enough labeled volume per cell; low-volume cells default to review. **Tradeoff:** ensembles and verifiers multiply token cost, but only the borderline cases need the expensive extra checks; easy cases can use a single pass.

</details>

<details>
<summary>19. Long context or retrieval for a 300-page chart?</summary>

Retrieve-then-read as the default: cheap segmentation, per-criterion hybrid retrieval, a stronger model reading only the shortlist, and a long-context fallback for criteria that stay unknown. Assumption: about 500 tokens per page, so 300 pages is around 200k tokens, which fits long windows but costs more, adds latency, and weakens accuracy in the middle of the context [inference]. It also helps minimum-necessary PHI handling. **Tradeoff:** retrieval can miss a relevant page; I measure recall, and the fallback pass catches misses at higher cost for a fraction of cases.

</details>

<details>
<summary>20. How do you roll out a new model version?</summary>

Pin versions per step; run the regression suite offline; shadow the new model on live traffic with outputs hidden; compare per-payer and per-criterion against the incumbent and against reviewer labels; roll out per cell with a canary and a rollback switch; keep a non-LLM or older-model fallback path. Re-calibrate confidence thresholds and any LLM judge on the new model. Assumption: vendors retire models on a schedule, so this is routine, not exceptional. **Tradeoff:** the process delays adopting improvements by days or weeks; skipping it risks silent regressions in a clinical workflow.

</details>

### D. Data and integration

<details>
<summary>21. You need to integrate with 60 health systems with different EHR setups. What is the architecture?</summary>

An internal canonical chart model (patients, coverages, orders, conditions, observations, medications, documents with spans) in front of per-EHR adapters. FHIR R4 is the common denominator; add vendor APIs and HL7 v2 feeds where FHIR is thin. A capability matrix and per-tenant configuration capture quirks. Go-live checklist: read-only scopes approved, backfill for gold sets, shadow validation, then assist. Assumption: each health system's administrators must activate and approve apps, which can take weeks to months [inference]. **Tradeoff:** a canonical model costs mapping work per EHR but isolates the rest of the system from vendor differences.

</details>

<details>
<summary>22. A 400-page scanned fax arrives. What happens?</summary>

OCR runs in parallel per page on CPU workers, preserving page references and keeping images. A cheap model segments the packet into documents and classifies type, author, date and patient identity; the invariant "each page assigned exactly once" is checked. Pages with low OCR confidence go through a vision-language model. Assumption: tens of seconds per page-batch in parallel, so minutes in total. The reviewer sees originals. **Tradeoff:** OCR queue tail latency can delay expedited cases, so I prioritize by remaining clock time and cap per-tenant OCR concurrency.

</details>

<details>
<summary>23. The payer's portal changes overnight and your automation breaks. Now what?</summary>

Per-payer canary logins and step-level success metrics catch it within hours; the adapter auto-disables and cases fall to the next rung (fax, phone or a human-assist task) with alerts. For repair: an LLM-assisted fallback can propose a new selector set, but a human reviews it and the script passes synthetic checks before reactivation. Assumption: portals change often enough to budget an on-call rotation and maintenance time. **Tradeoff:** deterministic scripts are cheap and predictable but brittle; a free-roaming browser agent adapts but costs more and is harder to certify, so I use it as a fallback, not the default.

</details>

<details>
<summary>24. How do you avoid duplicate submissions?</summary>

Workflow id equals case id, which dedupes duplicate order events while the case is open. Set the reuse policy to Reject Duplicate so a closed case cannot start again within the retention period. Each submission attempt carries an idempotency key built from tenant, patient, order, payer, service code, policy version and attempt generation. The adapter records the payer's confirmation id before acknowledging. On timeouts, **query status before any retry**, because payers do not de-duplicate gracefully. A new generation is created only for intentional resubmissions (for example after a pend). Assumption: the payer exposes some status lookup, if only by portal or phone. **Tradeoff:** status queries slow retries slightly, and some channels (fax) have no real idempotency, so delivery receipts and human checks substitute.

</details>

<details>
<summary>25. Do you write back to the EHR? How?</summary>

Minimal and deliberate. Assumption: read-mostly; writes limited to notes, tasks and status through an outbox pattern that retries safely and acknowledges. Reviewers can work in our own UI (we control the UX and iterate fast) or in the EHR's work queue (better adoption, more integration work per site); start with our UI, add EHR queue integration for customers who need it. Least-privilege scopes per tenant. **Tradeoff:** the more we write into the EHR, the more value the staff see but the larger the risk surface and the slower the onboarding.

</details>

### E. Evaluation

<details>
<summary>26. How do you evaluate this system?</summary>

Four levels: extraction precision and recall against clinician-annotated charts, citation faithfulness, criterion-level agreement with pharmacists (kappa and a confusion matrix, since errors are asymmetric), and outcomes (first-pass approval, turnaround, touch time). Gold sets come from historical cases using only request-time information; CI runs a per-payer regression suite on every prompt, model or policy change; deployment goes shadow, assist, then selective auto-submit per cell. Assumption: pharmacists can label a few hundred cases per drug class. **Tradeoff:** expert labels are slow and expensive, so I use LLM judges for scale only after calibrating them against those labels.

</details>

<details>
<summary>27. The model is 96% accurate on a question type. Is that enough?</summary>

It depends on the unit, the cost of errors, and what happens to the other 4%. Assumption: the 96% is per criterion on a held-out set, as in Latent's blog (79% to 96% on a holdout [primary]). A per-case number would be lower, since cases combine many criteria. I'd ask for the confidence interval (about ±1.7 points at n = 500), worst slices, and the false MET versus false NOT_MET split. The other 4% should be abstain-or-review: calibrated confidence routes uncertain items to a pharmacist, who sees the evidence. **Tradeoff:** more abstention means more review labor; tune it per cell using error costs.

</details>

<details>
<summary>28. You have no labeled data on day one. How do you bootstrap?</summary>

Partner with the first customer's pharmacists: run in shadow mode so staff's real submissions and the payer outcomes become labels; have pharmacists label a few hundred criterion questions for the first drug class; use historical resolved cases for backfill (careful with label leakage). Use LLM-drafted labels only as a starting point for human adjudication. Assumption: one friendly tenant. **Tradeoff:** slow start and narrow coverage, but accurate labels matter more than volume early. Latent's own approach used a couple of hundred training questions plus validation and test splits [primary].

</details>

<details>
<summary>29. How do you test without exposing PHI?</summary>

Options in order of preference: keep the evaluation set inside the same BAA boundary with access control and audit (it is still PHI); use de-identified sets under Expert Determination; use synthetic or clinician-curated cases for unit tests and demos. Assumption: real charts are required for final quality measurement because synthetic cases flatter results (public vendor numbers often rely on them [docs]). **Tradeoff:** de-identification by Safe Harbor removes dates the criteria depend on, so I use it for analytics and model training, not for the faithful end-to-end evaluation.

</details>

<details>
<summary>30. Can I trust an LLM judge?</summary>

Only for what it has been calibrated for. I'd use judges for citation entailment, letter quality and narrative faithfulness at scale, and report judge-versus-clinician agreement on a labeled sample, recalibrating on each judge-model change. Never the sole gate for clinical correctness; those decisions use expert labels. Assumption: a few hundred clinician-labeled items per judged dimension. **Tradeoff:** judges are cheap and fast but drift and share blind spots with the model under test, so I use a different model family for judging and keep periodic human spot checks.

</details>

### F. Safety and compliance

<details>
<summary>31. How do you handle PHI end to end?</summary>

One BAA-covered inference boundary with a model gateway that allow-lists models and features, sends minimum necessary snippets, and enforces budgets. PHI-free logs (ids and hashes); raw prompts and outputs in an encrypted vault with TTL and access audit; per-tenant keys and index namespaces; short-lived EHR credentials. De-identification is for evaluation and training, not the live path. Assumption: US-only processing and zero retention where available; I'd confirm per model and feature, since some covered models require 30-day retention [primary, Anthropic BAA page]. **Tradeoff:** the gateway slows adoption of new model features but prevents accidental use of non-covered ones.

</details>

<details>
<summary>32. How do you stop prompt injection through a fax or PDF?</summary>

Treat documents as data. The model that reads them has no side-effecting tools and must return schema-validated output; untrusted text is delimited and cannot grant authority. The browser agent has an action allow-list and an egress allow-list; submission needs human approval. A red-team corpus runs in CI, and a detector flags instruction-like text in documents. Assumption: a determined attacker can put arbitrary text in a fax. **Tradeoff:** limiting tools in the reading stage means extra pipeline stages; the safety comes from architecture, not from hoping the prompt holds.

</details>

<details>
<summary>33. Who is liable if the agent gets it wrong? Does this need FDA clearance?</summary>

I'm not a lawyer, so I'd ask counsel; my design stance: the provider attests and remains responsible for what it submits; the vendor is liable under contract (BAA, indemnities, SLAs). For FDA, clinical decision support software can sit outside device regulation when it supports a clinician who can independently review its basis; PA assembly is administrative and human-reviewed, which likely fits [inference]. Risk grows if the agent recommends treatments or acts autonomously on clinical matters. **Tradeoff:** keeping the product administrative limits some value (no clinical advice) but keeps the compliance burden manageable.

</details>

<details>
<summary>34. Why not let it auto-submit? Humans are slow.</summary>

Assumption: at launch the cost of one false attestation or wrong submission exceeds the labor saved on that case. I'd earn autonomy per payer-and-drug cell: shadow evidence of agreement, calibrated confidence, a sampled QA audit of auto cases, and a kill switch. Gold-carded or simple, well-understood cells go first. Rubber-stamp review is the worst of both worlds (legal exposure without real review: the Cigna PxDx reporting on claim denials is the cautionary tale [press, disputed by Cigna]), so the choice is genuine review or genuine autonomy with monitoring. **Tradeoff:** slower throughput gains early, in exchange for trust and safety evidence.

</details>

<details>
<summary>35. Design the audit trail a compliance officer would accept.</summary>

An append-only event log per case: who or what read which patient data, when, why (case id), through which model call with prompt, model and policy versions; every extracted fact with its source span; every human edit and approval with identity and timestamp; every external message with receipt. Replay from the log must reproduce the packet. Retention per contract (HIPAA documentation commonly six years [background]). Access to the log is itself audited. Assumption: the log can contain PHI references but not raw PHI where avoidable. **Tradeoff:** completeness versus storage and privacy surface; store pointers to a vault with TTL for raw content.

</details>

### G. Scale and cost

<details>
<summary>36. What breaks at 10x volume?</summary>

Assumption: 10M cases a year, about 100 a minute at peak. Compute and the workflow engine scale fine. What binds: LLM provider rate limits (about 20M input tokens per minute at peak under my estimate), OCR queue latency, per-payer portal rate limits and lockouts, EHR API throttling per site, and reviewer capacity (about 420 full-time reviewers at 5 minutes per case and 2,000 hours per person-year). So I'd invest in confidence routing (reducing review minutes), multi-provider model quotas, per-payer concurrency control and priority lanes by clock. **Tradeoff:** moving more cases to auto raises risk; the lever is better evidence quality, not removing review blindly.

</details>

<details>
<summary>37. What does a case cost, and what is the budget?</summary>

Assumption: a 100-page chart (about 65k tokens), mid-tier model for reasoning, small model for segmentation and verification. Core LLM about $0.30 per case at Anthropic's list prices [inference with primary prices], up to $1.50 with retries, long charts and a portal agent. OCR about $0.20, review about $2.50 at 5 minutes and $30 an hour. Total roughly $3 to $4 against about $10 of staff time today [inference arithmetic from AMA]. **Tradeoff:** shaving tokens saves cents; reducing review minutes saves dollars, so I'd spend engineering effort on routing and review UX first.

</details>

<details>
<summary>38. Monday morning there is a burst. How do you handle it?</summary>

Assumption: peak is about 1.5x the daily average and orders cluster at the start of the week. The workflow engine absorbs bursts by queueing; I use priority lanes by remaining payer clock (expedited first), per-tenant and per-model concurrency limits, and backpressure with retry and jitter on LLM rate limits. OCR workers autoscale on queue depth. Reviewer-facing SLAs distinguish expedited and standard. **Tradeoff:** queueing adds delay for standard cases; since payer standard clocks are 7 days where covered [primary], a few hours of delay is acceptable, but I alert when slack approaches 50%.

</details>

<details>
<summary>39. What latency do you promise for interactive chart questions?</summary>

Assumption: interactive means the pharmacist asks "has the patient tried drug X?" in the review UI and expects seconds. Target a few seconds p95 using retrieval over a pre-built span index and a small or mid-tier model, with caching of the indexed chart. (Latent's partner story reports a 600 ms P90 for clinical question answering, vendor-reported on internal benchmarks [docs].) Heavy work, such as OCR and indexing, happens at ingestion, not on the interactive path. **Tradeoff:** pre-indexing every chart costs storage and compute even for cases that never need questions; do it lazily per active case.

</details>

<details>
<summary>40. How do you prevent one health system from starving the others?</summary>

Per-tenant quotas on concurrency and tokens, fair-share scheduling across queues, and priority lanes for expedited cases. Portal concurrency limits are shared across tenants where they use the same payer account or IP, since lockouts affect everyone. Cells group tenants to bound blast radius, with canary tenants for releases. Assumption: tenant volume is skewed, with the largest an order of magnitude over the median. **Tradeoff:** strict quotas can leave capacity idle; allow bursting above quota when the system has slack and reclaim it under contention.

</details>

### H. Organization, leadership and staff scope

<details>
<summary>41. How would you staff this?</summary>

Assumption: roughly 10 to 15 engineers at the start, in small teams with a lead each, matching Latent's "teams are small by design" posting language [primary]. Teams: (1) integrations and ingestion (EHR, OCR, index), (2) agent and evaluation (criteria, extraction, gold sets, harness), (3) workflow and submission (orchestration, adapters), (4) product and review UI, (5) platform and security. Plus clinical pharmacist advisors embedded for labeling and policy review, and a security lead early. **Tradeoff:** more teams parallelize but add interface cost; I'd keep the first six months to three or four teams and a shared evaluation owner.

</details>

<details>
<summary>42. Sequence the roadmap for the first year.</summary>

Quarter 1: v0 skeleton and shadow mode at one design-partner site, gold set for one drug class. Quarter 2: citations and verified evidence, criteria trees and deterministic evaluation, reviewer UI; assist mode. Quarter 3: durable workflow, submission adapters for the top payers, per-payer regression gates, PHI and audit hardening; second EHR. Quarter 4: selective auto-submit on the best cells, appeals, multi-tenant onboarding playbook. Assumption: one design partner is willing. **Tradeoff:** investing in evaluation before features slows the visible demo but is what lets each later step ship safely.

</details>

<details>
<summary>43. Build versus buy?</summary>

Buy commodity layers: workflow engine (or managed Temporal), OCR where quality suffices, model hosting under BAA, clearinghouse and ePA networks, observability with PHI-safe configuration. Build what differentiates: the evidence-and-criteria engine, evaluation harness and gold sets, the reviewer experience, per-payer adapter knowledge. Assumption: an early team cannot afford to train models. Revisit when volume makes distilling narrow steps cheaper than API calls. **Tradeoff:** buying speeds delivery but increases vendor dependence and BAA surface; building gives control and moats at a staffing cost. Latent trains in-house models; whether that is right for you depends on volume and data access [primary context].

</details>

<details>
<summary>44. What would you measure in your first 30 days?</summary>

Baselines before changes: human minutes per case by step, first-pass approval and pend rate per payer, turnaround, share of cases by channel, rework causes, and denial reasons by category. Plus what the current staff do when information is missing. Also instrument the pilot: UNKNOWN rate, override rate, and time-on-case. Assumption: access to a pilot site's recent case data. **Tradeoff:** a month of measuring delays shipping, but without a baseline you cannot show improvement, and AMA-level averages (about 20 human minutes per PA [primary + arithmetic]) will not match the local reality.

</details>

<details>
<summary>45. A clinical pharmacist insists every case be reviewed; the business wants 80% touchless. How do you resolve it?</summary>

Make it an evidence question, not a debate. Assumption: both want patient safety and throughput. Agree on criteria: per-cell autonomy requires shadow agreement above a threshold, a bounded error rate with a confidence interval, a QA sampling plan and a kill switch; until a cell passes, it stays in review. Offer the pharmacist control of the thresholds and the sampling audit. Report results openly. **Tradeoff:** it delays the touchless target for cells without enough volume to prove safety, but it replaces an argument with a measurable gate that both sides can trust.

</details>

<details>
<summary>46. What SLOs and on-call would you set?</summary>

SLOs on what matters: no lost or duplicated submissions (correctness), payer-clock adherence (no case missing an internal deadline), time to packet-ready (p95), and adapter success rate per payer. Page on missed-clock risk and adapter outages; ticket on slow drift. Error budgets guide whether to ship or stabilize. Assumption: a small on-call rotation, with a portal-adapter owner because those break most. **Tradeoff:** tight SLOs on every metric are expensive; focus on those tied to patient harm or contractual penalties, and use dashboards for the rest.

</details>

### I. Behavioral questions, inside the design

<details>
<summary>47. Tell me about a design decision here you would regret later.</summary>

An honest answer shows judgment: for example, hard-coding payer-policy criteria as code instead of data, or choosing a per-payer portal script approach without a plan for maintenance. Here: treating the criteria compiler as a one-off tool instead of a reviewed, versioned pipeline would hurt, because policies change constantly. I'd name the mitigation (policy as data from day one) and the signal that would make me revisit (compile errors found in production). Assumption: policies change monthly across payers. **Tradeoff:** the extra versioning machinery feels heavy early but prevents painful migrations.

</details>

<details>
<summary>48. I disagree with your choice of a deterministic workflow. Convince me or change your mind.</summary>

I'd restate the criteria for the choice: auditability, per-step evaluation, idempotent side effects and safe human gates. Then ask what you'd gain from more agency: flexibility on long-tail payers? I'd concede where the case is strong, for example a bounded agent loop for portal navigation. Assumption: we can measure the difference. Propose an experiment: run an agentic variant in shadow on one payer and compare success, cost and failure severity. **Tradeoff:** I'd keep the skeleton unless evidence shows the agent is reliable enough; the cost of an unauditable submission is higher than the flexibility gained. "What would change my mind" is a data comparison.

</details>

<details>
<summary>49. Halfway through you realize your design has a hole. What do you do?</summary>

Say it immediately: "I need to correct something." Name the flaw (for example, I assumed a pend for extra documents restarts the payer clock, but for covered payers CMS says undisclosed document requests do not, so my timers were wrong), state the impact, and fix it briefly in the diagram. Assumption: interviewers value self-correction over a flawless story. Do not defend a bad decision to save face; that is a staff-level red flag. **Tradeoff:** a pause costs a minute of interview time, but it shows the habit of catching errors that a production system needs, and it keeps the rest of the design honest.

</details>

<details>
<summary>50. A customer reports that a wrong submission went out. Walk me through the response.</summary>

Detect and contain: freeze the affected payer-and-drug cell (kill switch), and query the audit log for all cases touched by the same version and cell (blast radius). Investigate: replay the case from its event log with the pinned model, prompt and policy versions; classify the root cause (extraction, criteria compile, routing, human approval). Remediate: notify per contract; correct with the payer (withdraw or resubmit); add the case to the regression set; fix and re-run shadow before reopening the cell. Assumption: full event history exists. **Tradeoff:** freezing slows throughput for unaffected cases in the cell; I prefer a narrow freeze over a global one.

</details>

<a id="chapter-7"></a>

## 7. Sources

Every URL behind a fact in this book, grouped by kind. All were accessed on **2026-11-29** by the research pass; a later verification pass re-opened the highest-stakes sources (CMS-0057-F, KFF, AMA 2024 and 2025, OIG, AJMC/CAQH, Texas TDI, the CMS appeals chart and FAQ, Latent's platform, homepage, raise post, September 2026 press release, GLP-1 paper, scaffold blog, press page, centralization playbook and CIPHER page, the Ashby job API, YC pages, Together, Baseten, Devin, Epic, Anthropic's healthcare post and BAA page, the Claude pricing page, OpenAI's healthcare post, arXiv 2404.17977, ProPublica, Cohere, Mandolin and the AWS Anterior story) and corrected the chapters where they disagreed. Forbes blocked the verification fetch, so Forbes-derived claims rest on the research pass only. The **label** column uses the same evidence labels as [Chapter 0](#chapter-0): **[primary]** (the organization's own words or data), **[docs]** (standards documents, vendor docs or vendor-hosted customer stories), **[press]** (journalism or secondary summaries), **[paper]**. Entries marked **snippet** were seen only in a search result snippet and not opened in full; entries marked **unverified** rest on search-synthesized summaries. Verify both kinds before quoting a specific number from them. Company-published numbers are vendor-reported and unaudited.

A few caveats the researchers recorded: no national distribution of PA turnaround times was found; no public first-pass approval rate for Latent was found; several Latent growth numbers (25, 45, 60, 70+ health systems) conflict across sources; the "90% of denials reversed" allegation in the UnitedHealth nH Predict suit is unverified; and the Forus (Tandem) headquarters location is inconsistent across sources.

### Latent Health: company pages

| URL | Label | Used for |
|---|---|---|
| https://www.latenthealth.com/platform | [primary] | Product description, four stages, "Read, Reason, Act", approve/send back/ask, audit trail, HIPAA and SOC 2 claim |
| https://www.latenthealth.com/ | [primary] | Homepage: "60+ leading health systems", "more than five million patient medication journeys", named customers |
| https://www.latenthealth.com/blog/latent-raises-80m-to-close-the-gap-between-diagnosis-and-treatment | [primary] | Series A, "Clinical Reasoning Engine" wording, network claims (2026-03-18) |
| https://www.latenthealth.com/blog/adaptive-llms-for-medical-question-answering-via-evolution | [primary] | Scaffold evolution, 79% to 96%, train/validation/test split (2025-05-14) |
| https://www.latenthealth.com/glp1-bridge | [primary] | GLP-1 Bridge routing, misrouting cost, "Assistive today, by design" |
| https://www.latenthealth.com/downloads/centralization-playbook.pdf | [primary], vendor-reported results | Centralization argument; Cone, University Health KC, St. Luke's figures |
| https://www.latenthealth.com/cipher | [primary], company-authored, not peer-reviewed | De-identification model figures |
| https://www.latenthealth.com/careers | [primary] | Offices, values, open roles |
| https://www.latenthealth.com/press | [primary] | Customer outcome cards (MetroHealth, Mount Sinai, and more) |
| https://www.latenthealth.com/press/ai-health-tech-press-release-8 | [primary] | Ochsner results (2025-06) |
| https://www.latenthealth.com/press/latent-expands-ai-platform-new-generation-of-medicines | [primary] | Autonomous agents launch, 60+ systems, 5.8M journeys (2026-09-15) |
| https://www.latenthealth.com/press/latent-klas-emerging-solutions-top-20-2026 | [primary], vendor-reported | KLAS ranking and Ochsner 39% (2026-11-17) |

### Latent Health: jobs, funding and third-party stories

| URL | Label | Used for |
|---|---|---|
| https://api.ashbyhq.com/posting-api/job-board/latent | [primary] | Open-roles list and posting dates |
| https://jobs.ashbyhq.com/latent/37081ba7-cd44-4a40-bc5f-4a2829c0d079 | [primary] | Software engineer posting: Kafka, Temporal, EHR integrations |
| https://jobs.ashbyhq.com/latent/135e2c49-440b-496d-92aa-541143b252f3 | [primary] | Head of Applied AI posting: Latent Agent, evals, SLOs |
| https://jobs.ashbyhq.com/latent/01879991-18a8-4278-9c26-459d1aee94f9 | [primary] | Implementation posting: Epic, Cerner, Meditech |
| https://www.ycombinator.com/companies/latent | [primary] | YC profile, founders, team size |
| https://www.ycombinator.com/companies/latent/jobs/KqOXaXA-senior-software-engineer-full-stack | [primary], old | Early-stage interview format hint, stack |
| https://www.forbes.com/sites/rashishrivastava/2026/03/18/this-600-million-ai-startup-is-speeding-up-paperwork-so-patients-get-drugs-faster/ | [press], not re-opened in verification | Provider-side stance, valuation, competitors named |
| https://www.hcinnovationgroup.com/analytics-ai/news/55405002/latent-unveils-autonomous-agents-to-streamline-medication-access | [press] | Founder quotes, GLP-1 Bridge timing (2026-09-15) |
| https://www.beckershospitalreview.com/pharmacy/cleveland-clinic-adventhealth-among-7-new-latent-partners-as-pharmacy-ai-agents-launch/ | [press], snippet | New partners and "agents not tools" framing |
| https://www.baseten.co/resources/customers/latent-delivers-pharmaceutical-search-with-baseten/ | [docs], vendor-reported | 600 ms P90, uptime, hosting architecture |
| https://www.together.ai/customers/latent-health | [docs], vendor-reported | Model sizes, training, "97% clinical QA" claim |
| https://devin.ai/customers/latent | [docs], vendor-reported | Engineering practices, BAA, stack |
| https://wewillcure.com/insights/company-profiles/startups-fixing-healthcares-prior-authorization-problem | [press] | Competitor funding roundup (2026-09-24) |

### Regulation and government (federal)

| URL | Label | Used for |
|---|---|---|
| https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-prior-authorization-final-rule-cms-0057-f | [primary] | CMS-0057-F: who, clocks, APIs, drug exclusion, X12 278 discretion |
| https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-and-prior-authorization-final-rule-cms-0057-f | [primary] | Same rule (second URL form used by the architecture research) |
| https://www.cms.gov/initiatives/burden-reduction/overview/interoperability/frequently-asked-questions/improving-prior-authorization-processes | [primary] | Clock details, channel-independence, pends |
| https://www.cms.gov/files/document/prior-authorization-api-workflow-cms-0057-f.pdf | [primary] | PA API workflow |
| https://www.cms.gov/newsroom/fact-sheets/administrative-simplification-adoption-standards-health-care-claims-attachments-transactions | [primary] | CMS-0053-F claims attachments; PA attachments not finalized |
| https://www.cms.gov/newsroom/press-releases/hhs-secretary-kennedy-cms-administrator-oz-secure-industry-pledge-fix-broken-prior-authorization | [primary] | June 2025 insurer pledge |
| https://www.cms.gov/priorities/innovation/innovation-models/wiser | [primary] | WISeR model |
| https://www.cms.gov/files/document/hpms-memo-faq-coverage-criteria-and-utilization-management-020604pdf.pdf | [primary] | Feb 2024 CMS FAQ on AI in Medicare Advantage |
| https://www.cms.gov/medicare/appeals-and-grievances/mmcag/downloads/managed-care-appeals-flow-chart-.pdf | [primary] | Part C timelines and 65-day appeal filing window |
| https://www.cms.gov/medicare/appeals-grievances/prescription-drug/coverage-determinations | [docs], unverified | Part D coverage determination timelines |
| https://www.cms.gov/medicare/regulations-guidance/electronic-prescribing | [docs], unverified | NCPDP SCRIPT dates |
| https://oig.hhs.gov/reports/all/2022/some-medicare-advantage-organization-denials-of-prior-authorization-requests-raise-concerns-about-beneficiary-access-to-medically-necessary-care/ | [primary] | OIG: 13% of sampled denials met Medicare rules |
| https://www.fda.gov/media/109618/download | [primary] | FDA clinical decision support guidance |
| https://www.cov.com/en/news-and-insights/insights/2026/01/5-key-takeaways-from-fdas-revised-clinical-decision-support-cds-software-guidance | [press] | Law-firm summary of the January 2026 FDA guidance |
| https://healthit.gov/regulations/hti-rules/hti-1-final-rule/ | [primary] | ONC HTI-1 decision support transparency |
| https://www.federalregister.gov/documents/2026/10/28/2026-21943/health-data-technology-and-interoperability-onc-deregulatory-actions-to-unleash-prosperity | [primary] | Proposed ONC changes (2026-10-28) |
| https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/minimum-necessary-requirement/index.html | [primary], not re-fetched | Minimum necessary |
| https://www.ecfr.gov/current/title-45/section-164.514 | [primary] | De-identification (Safe Harbor, Expert Determination) |
| https://www.hhs.gov/sites/default/files/ocr/privacy/hipaa/understanding/coveredentities/De-identification/hhs_deid_guidance.pdf | [primary] | HHS de-identification guidance |

### Regulation and law (state, courts, journalism)

| URL | Label | Used for |
|---|---|---|
| https://www.tdi.texas.gov/health/hb3459-faq.html | [primary] | Texas gold carding FAQ |
| https://www.insurance.ca.gov/0250-insurers/0500-legal-info/0200-regulations/HealthGuidance/upload/SB-1120-1-Guidance-Use-of-Artificial-Intelligence-Algorithms-and-Other-Software-Tools-in-Utilization-Management.pdf | [primary] | California SB 1120 guidance |
| https://www.propublica.org/article/cigna-pxdx-medical-health-insurance-rejection-claims | [press] | Cigna PxDx reporting (Cigna disputes the characterization) |
| https://www.govinfo.gov/content/pkg/USCOURTS-caed-2_23-cv-01477/pdf/USCOURTS-caed-2_23-cv-01477-8.pdf | [primary], unverified summary | Kisting-Leung v. Cigna order |
| https://www.govinfo.gov/content/pkg/USCOURTS-mnd-0_23-cv-03514/pdf/USCOURTS-mnd-0_23-cv-03514-1.pdf | [primary] | Lokken v. UnitedHealth order |
| https://www.dlapiper.com/en-us/insights/publications/ai-outlook/2025/lawsuit-over-ai-usage-by-medicare-advantage-plans-allowed-to-proceed | [press] | Summary of the Lokken ruling |
| https://litigationtracker.law.georgetown.edu/litigation/estate-of-gene-b-lokken-the-et-al-v-unitedhealth-group-inc-et-al/ | [primary] | Lokken case status |
| https://www.courtlistener.com/docket/68084618/barrows-v-humana-inc/ | [primary], unverified | Barrows v. Humana docket |

### Statistics and surveys

| URL | Label | Used for |
|---|---|---|
| https://www.kff.org/medicare/medicare-advantage-insurers-made-nearly-53-million-prior-authorization-determinations-in-2024/ | [primary] | 52.8M determinations, 7.7% denied, 11.5% appealed, 80.7% overturned |
| https://www.ama-assn.org/practice-management/prior-authorization/fixing-prior-auth-nearly-40-prior-authorizations-week-way | [primary] | 39 PAs per week, 13 hours, 40% dedicated staff |
| https://www.ama-assn.org/press-center/ama-press-releases/ama-survey-prior-authorization-reform-pledge-falls-short-physicians | [primary] | 2025 AMA survey: about 40 per week, 13 hours, 40% dedicated staff |
| https://www.azmed.org/news/694951/AMA-Releases-its-2024-Prior-Authorization-Physician-Survey-.htm | [press] | AMA 94% delay, 82% abandonment (secondary) |
| https://www.ajmc.com/view/caqh-index-finds-20-billion-in-cost-savings-opportunities | [press] | CAQH 2025 Index: 40% electronic medical-benefit PA, 24% attachments |
| https://www.dataspring.com/advisory-services/index-report | [primary] | CAQH Index landing page |
| https://www.bcbs.com/news-and-insights/article/simplifying-prior-authorization | [press], unverified | Pledge real-time approval detail |
| https://www.medicaleconomics.com/view/fewer-patients-abandon-care-over-prior-auth-delays-but-provider-trust-in-ai-is-wearing-thin | [press] | Provider trust in AI survey (2026-11-20) |

The CAQH per-transaction costs ($10.97 manual versus $5.79 electronic, 24 minutes per manual request) came from vendor blogs citing the 2024 Index and are **unverified**; this book uses AMA figures instead.

### Standards and EHR documentation

| URL | Label | Used for |
|---|---|---|
| https://hl7.org/fhir/us/davinci-crd/ | [docs] | Coverage Requirements Discovery |
| https://hl7.org/fhir/us/davinci-dtr/ | [docs] | Documentation Templates and Rules |
| https://hl7.org/fhir/us/davinci-pas/ | [docs] | Prior Authorization Support |
| https://hl7.org/fhir/smart-app-launch/backend-services.html | [docs] | SMART Backend Services (machine-to-machine auth) |
| https://fhir.epic.com | [docs] | Epic on FHIR |
| https://fhir.epic.com/Documentation?docId=epic_as_client_oauth | [docs], snippet | Epic backend OAuth |
| https://fhir.epic.com/Documentation?docId=oauth2 | [docs] | CDS Hooks and OAuth2 references |
| https://open.epic.com/interface/FHIR | [docs] | HL7 v2 and FHIR interface types |
| https://vendorservices.epic.com/Resources/OEC11 | [primary], snippet | Epic slide deck on CRD/DTR/PAS |
| https://docs.surescripts.com/prior-auth-home/home | [docs], unverified | NCPDP ePA transactions |
| https://docs.temporal.io/ | [docs], background, not re-fetched | Durable workflow concepts |

### Competitors and market

| URL | Label | Used for |
|---|---|---|
| https://www.mandolin.com/ | [primary] | Exception-queue positioning |
| https://www.infinitus.ai/platform/ | [primary] | Voice agents for payer calls |
| https://www.infinitus.ai/solutions/prior-authorization/ | [primary], undated | PA status calls |
| https://www.covermymeds.health/who-we-serve/provider/in-workflow-electronic-prior-authorization | [primary], snippet | In-workflow ePA |
| https://www.businesswire.com/news/home/20261110483785/en/ | [press], snippet | Humata Health and WISeR |
| https://www.r1rcm.com/newsroom/r1-to-acquire-humata-health | [primary], snippet | R1 acquisition of Humata |
| https://akasa.com/solutions/auth-status | [primary], snippet | Authorization status |
| https://abridge.com/press-release/abridge-availity-collaboration-announcement | [primary], snippet | Abridge and Availity real-time PA |
| https://www.availity.com/intelligentum | [primary], snippet | AuthAI |
| https://www.coherehealth.com/decision | [primary], vendor-reported | Cohere claims |
| https://www.coherehealth.com/utilization-management/in-house | [primary], vendor-reported | Cohere auto-approval claims |
| https://aws.amazon.com/aws-startups/learn/anterior-reduces-clinical-review-time-by-75-with-amazon-bedrock | [docs], vendor-reported | Anterior pipeline, customer-VPC inference |
| https://aws.amazon.com/aws-startups/learn/anterior-reduces-clinical-review-time-by-75-with-amazon-bedrock/ | [docs], vendor-reported | Same page (trailing-slash form) |
| https://alleywatch.com/2026/03/anterior-health-insurance-clinical-ai-platform-prior-authorization-payer-workflow-administrative-efficiency-abdel-mahmoud/ | [press], snippet | Anterior funding and claims |
| https://operatinginhealthtech.substack.com/p/who-validates-the-validator | [press] | Critique of vendor validation claims |
| https://www.epic.com/epic/post/payers-providers-and-epic-launch-real-time-prior-authorization-checks | [primary] | Epic CRD live (2026-08-17) |
| https://www.epic.com/epic/post/introducing-connectors-a-new-way-for-apps-to-communicate-with-epic/ | [primary] | Agent Factory Connectors |
| https://www.epic.com/software/penny | [primary] | Penny drafts appeal letters for denied professional billing claims |
| https://techcommunity.microsoft.com/blog/healthcareandlifesciencesblog/extend-clinical-workflows-with-dragon-copilot-ai-apps-and-agents-in-microsoft-ma/4548688 | [primary], snippet | Dragon Copilot marketplace |
| https://openai.com/index/advancing-computer-use-for-healthcare-teams | [primary], vendor-reported | Portal computer-use agents, HealthAdminBench, 8.5 cents per task |

### LLM vendors, cloud HIPAA scope and pricing

| URL | Label | Used for |
|---|---|---|
| https://www.anthropic.com/news/healthcare-life-sciences | [primary] | Claude for Healthcare |
| https://github.com/anthropics/healthcare | [primary], snippet | Reference repo |
| https://privacy.claude.com/en/articles/8114513-business-associate-agreements-baa-for-commercial-customers | [primary] | BAA coverage, retention, zero-retention caveats |
| https://platform.claude.com/docs/en/about-claude/pricing | [primary] | Per-million-token prices and tokenizer note |
| https://help.openai.com/en/articles/8660679-getting-a-business-associate-agreement-for-the-openai-api | [primary], not re-fetched | OpenAI API BAA |
| https://cdn.openai.com/osa/baa-hipaa-guide.pdf | [primary] | OpenAI HIPAA guide |
| https://aws.amazon.com/compliance/services-in-scope/HIPAA_BAA/ | [primary] | AWS HIPAA eligible services |
| https://stactica.com/llm-baa-matrix | [press], secondary summary | Cross-vendor BAA comparison; verify against vendors |

### Papers

| URL | Label | Used for |
|---|---|---|
| https://arxiv.org/abs/2404.17977 | [paper] | Multi-agent medical necessity justification: 86.2% item-level, 95.6% overall |
| https://arxiv.org/abs/2402.18419 | [paper] | Criteria validation as EHR question answering: weighted F1 0.61 |
| https://arxiv.org/abs/2603.29366 | [paper] | LLM prior-auth letters: strong clinical content, administrative gaps |
| https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2026.1767648/full | [paper], snippet | LLM letter-quality study |

### Not found, or unknown (do not assert)

- Latent's production agent architecture beyond the 2025 blog; how it automates payer portals; first-pass approval rate; SOC 2 type and HITRUST status; seed funding; the current staff-level interview loop.
- National distribution of PA turnaround times; national breakdown of denial reasons.
- Whether all payer FHIR PA APIs will be live by 2027-01-01; the exact effective date of California SB 1120.
- Details of Basys.ai, Notable, Valer, Myndshft, Waystar internals, and AI features of CoverMyMeds, AKASA, Develop Health and Optum (not researched or snippet only).

## Appendix: The interview, main path

The 31 turns of the simulator's main path, in order. Each shows the interviewer, the candidate answer, why it scores, what is probed and the weak answers, with the architecture stage after the answer. Branches are in the web reader.

### Turn 1. Clarify (0:00-2:00), architecture stage 0: Problem framing: who is involved

**Interviewer:** Thanks for making the time. Here is the prompt. Design an AI agent that handles prior authorizations for a health system's specialty pharmacy, from the moment a prescription is written to the payer's decision. Think of a GLP-1 weight-loss drug or a biologic for an autoimmune disease. We have about 45 to 55 minutes. Where do you want to start?

**Candidate:**

> Before I start: I have not built in healthcare, so I will state my assumptions out loud and ask you to correct them. That is the fastest way for us both to use the hour.
>
> My plan: clarify, requirements and numbers, a v0 I could ship in a month, then evolve it stage by stage as problems show up, with evaluation and safety built in from the start. I will finish with what I would build first.
>
> My restatement: a **prior authorization (PA)** means the insurer must approve a drug before it pays. Today a pharmacy specialist reads the chart, finds the insurer's rules, fills forms, submits and chases the answer. The agent prepares and tracks that work, and a pharmacist stays accountable for the decision. I assume provider-side, since you sell to health-system pharmacy teams.
>
> Questions:
> - Who is the user, and who signs the submission?
> - Which drugs, and which type of insurance benefit?
> - What volume, and how many **EHR** (electronic health record) systems?
> - What does 'done' mean?
> - How autonomous may the agent be?
> - How do you measure success today?
>
> If you would rather I assume: pharmacist signs, a few thousand cases a month, mostly one big EHR vendor.

**Why this answer:** At staff level the first two minutes set the whole interview. A senior candidate asks good questions and waits; a staff candidate runs the interview: admits the domain gap once, turns it into a process (assumptions stated, interviewer invited to correct them), shows the shape of the hour, and commits to defaults so the conversation never stalls. Each question changes a design decision (user, benefit type, volume, EHR, definition of done, autonomy, success metric).

**What they are probing:** Can the candidate manage the interview itself (scope, time, defaults) instead of waiting to be led, and name the design decisions that depend on each answer?

**Weak answers:**

- Starting to draw boxes and naming an LLM or a vector database before the problem is understood.
- Pretending to know the domain, then getting a basic fact wrong.
- Asking a long list of questions with no stated defaults, so the interviewer has to do the design work.
- Never asking who signs the submission or how autonomous the agent may be.

### Turn 2. Requirements (2:00-4:30), architecture stage 0: Problem framing: who is involved

**Interviewer:** Good questions. My answers. Users are pharmacists and pharmacy technicians in a central specialty pharmacy that serves a health system of about ten hospitals. Drugs are GLP-1s and biologics, under both the pharmacy benefit and the medical benefit, so a mix. Volume is about 6,000 PA cases a month for this system, and we would run many health systems. The EHR is mostly Epic, with one site on Oracle. 'Done' means the payer has decided and the order is either unblocked or being appealed. The pharmacist decides; you can argue otherwise. Leadership cares about turnaround and denials, pharmacists about minutes of rework. So, what are your requirements?

**Candidate:**

> Thank you. I will write the functional scope first, then the things I will not build.
>
> **Functional:**
> 1. Detect whether a new order needs PA at all, and stop early if it does not.
> 2. Gather evidence from the chart, including scanned and faxed documents.
> 3. Compare the evidence to the payer's criteria and show each criterion as met, not met or unknown.
> 4. Prepare the submission, and have a pharmacist approve it before it leaves.
> 5. Submit through whatever channel that payer accepts, track status, handle requests for more information, and draft appeals for denials.
>
> **Non-goals, to confirm:** the agent never decides medical necessity, never changes the prescription, and we do not build payer-side review tools.
>
> **Outcomes:** fewer pharmacist minutes per case, faster time to decision, fewer denials, and zero wrong submissions. I rank 'zero wrong submissions' above speed, because a false statement in a submission is worse than a slow submission. That ranking will drive many later choices.
>
> Is that the right scope?

**Why this answer:** Requirements are stated as capabilities, a boundary and a ranked outcome list. The key staff-level move is the explicit ranking (correctness over speed) and the non-goal 'agent never decides medical necessity', which is both a safety stance and a scope cut. Nice to know, not required: this matches how provider-side vendors describe themselves, assistive with a pharmacist decision, and it keeps the product away from the payer-side 'AI denies care' controversy.

**What they are probing:** Can the candidate turn an answer dump into a crisp scope, and do they state what they will not build and what they will trade away?

**Weak answers:**

- Echoing the interviewer's answers back as a feature list with no priorities.
- No non-goals, so the agent drifts into deciding care.
- Treating speed as the only outcome.

### Turn 3. Requirements (4:30-6:00), architecture stage 0: Problem framing: who is involved

**Interviewer:** That is the scope I had in mind. Which non-functional requirements will shape the architecture most? Please pick and rank them, not list all of them.

**Candidate:**

> I will rank five, and say what each forces.
>
> 1. **Correctness and traceability.** Every statement in a submission must point to a place in the chart. That forces cited extraction and an audit trail.
> 2. **Durability.** A case lives for days and waits on humans and payers. That forces durable workflow state, timers and safe retries, not an in-memory loop.
> 3. **Safety of patient data.** Patient health information (PHI) is regulated, and vendors that touch it sign a **BAA**, a business associate agreement. That forces one controlled path for model calls and minimal data sent to them.
> 4. **Auditability and configurable autonomy.** Customers must be able to show who approved what, and dial automation up or down per rule.
> 5. **Integration reality.** Many EHRs, many payer channels (web portal, fax, electronic network). Adapters and per-tenant configuration.
>
> Latency is lower in my ranking than people expect. Payers take hours to days, so the agent does not need to be fast in milliseconds. It needs to be **prompt enough that the pharmacist is never waiting on it**, which I would set as case preparation in under ten minutes for 95 percent of cases, and the review screen loading in about two seconds.
>
> The real service-level objective is **never missing a payer deadline**.

**Why this answer:** The candidate ranks, which signals judgment, and for each requirement names the architectural consequence. The statement that latency is a weak driver but missed deadlines are the real SLO shows the candidate has understood the shape of the workload (long-running, human and payer paced) rather than defaulting to a request/response mindset.

**What they are probing:** Can the candidate rank requirements and connect each to a concrete design consequence? Do they understand that this is a long-running workflow problem?

**Weak answers:**

- Listing every NFR with no ranking.
- Demanding sub-second latency for a process that takes days.
- Leaving out data privacy because 'we will deal with that later'.

### Turn 4. Requirements (6:00-7:30), architecture stage 0: Problem framing: who is involved

**Interviewer:** You keep saying a pharmacist signs. Is that a permanent design rule, or a launch constraint? Imagine a customer asks you to auto-submit the routine cases.

**Candidate:**

> I would treat it as **a dial, not a rule**. My assumption is that the first launch is 'pharmacist approves every submission', and the system is built so that stays true by default while allowing the dial to turn later.
>
> How I would build the dial:
> - The **approval is an explicit step in the workflow** that waits for a signal. Auto-submit is the same step with a policy that says 'no human needed for this case'. No rewrite.
> - The policy is **configuration per customer, per payer, per drug**, and it defaults to human approval.
> - A case becomes eligible for auto-submit only with evidence: a high agreement rate between the agent and pharmacists on that exact slice, low risk, and a customer opt-in.
> - There is a **kill switch**, and a random sample of automated cases is still reviewed.
>
> The tradeoff is that autonomy earns its way in slowly, which delays the savings. I accept that, because the first wrong automated submission would cost more trust than months of savings buy.
>
> I would say this plainly to customers: assistive first, autonomous by slice when the data supports it.

**Why this answer:** The candidate refuses the false binary and shows that the dial is an architectural property: an approval gate that is a workflow step plus a policy object. Tying eligibility to measured agreement per slice is how autonomy is earned. The explicit tradeoff (slower savings for trust) is what a staff engineer should articulate. Latent says its agents operate with oversight from pharmacy teams and describes an autonomous PA agent as in development, so a dial matches their stated direction.

**What they are probing:** Can the candidate design for a human-in-the-loop requirement that will change over time, instead of hard-coding either extreme?

**Weak answers:**

- Hard-coding 'human approves everything' in the workflow so autonomy needs a rewrite.
- Promising full autonomy because the model is accurate on average.
- No evidence criteria or kill switch for turning automation on.

### Turn 5. Estimates (7:30-9:30), architecture stage 0: Problem framing: who is involved

**Interviewer:** Put some numbers on it. How many cases, how big is the data, and what does that tell you about the architecture?

**Candidate:**

> All my assumption, so please say if any is far off.
>
> **Cases.** 6,000 a month for one health system is about 300 per business day, about 40 an hour, under one every minute on average. If we serve 50 health systems, that is roughly 15,000 cases a day, around 0.5 a second during working hours. Even with Monday-morning bursts of 5x, that is a few cases a second. **It is not a requests-per-second problem.** It is a durable workflow and cost problem.
>
> **Data per case.** A chart for a specialty drug is maybe 100 pages typical and 300 or more in the tail, partly scanned. At roughly 500 tokens a page, that is **50,000 to 65,000 tokens typical** and up to 200,000 in the tail.
>
> **Storage.** 15,000 cases a day with about 5 MB each is 75 GB a day of documents and derived text, so tens of terabytes a year, in object storage with encryption and a retention policy.
>
> **Concurrent open cases.** If a case lives five days on average, that is about 75,000 open workflows at 15,000 a day. That is the number that sizes the workflow engine.
>
> So my architecture bias is: queues and durable state, cheap storage, per-tenant isolation, and careful model cost.

**Why this answer:** A staff answer converts raw numbers into architecture. The sizing number is open workflows (arrival rate times lifetime, Little's law), not QPS. It separates typical from tail document size, names storage and retention, and flags every number as an assumption with an invitation to correct it. The 6,000 a month is the interviewer's figure; the derivation is what scores. Nice to know: Latent's public material cites a customer at roughly 6,700 PAs a month and a network of about 5.8 million medication 'journeys' a year (company claims, unaudited), so the order of magnitude is right.

**What they are probing:** Back-of-envelope fluency, and whether the candidate derives the sizing quantity (open workflows) rather than quoting QPS.

**Weak answers:**

- Quoting peak QPS as the main sizing number.
- Giving numbers without stating they are assumptions.
- Ignoring the tail of very large charts.

### Turn 6. Estimates (9:30-11:00), architecture stage 0: Problem framing: who is involved

**Interviewer:** And the money. What does a case cost to run in model spend, and does that make sense compared with the human time it replaces?

**Candidate:**

> My assumptions, using list prices as of November 2026: a small model (Haiku-class) at $0.10 per million input tokens and $0.50 output, a mid-tier model (Sonnet-class) at $2 and $10. Prices change, so they live in config.
>
> **Per case, for a 65,000-token chart (about 100 pages):**
> - Classify and segment all pages on the small model: **about 1 cent**.
> - Per-criterion extraction on the mid-tier, about 10 criteria at 8k tokens: 80k in, 5k out, **about 21 cents**. Caching the shared chart prefix cuts this.
> - Verifier, small model: **under 1 cent**. Packet draft, mid-tier: **about 5 cents**.
> - Full-context second pass on the roughly 20% of cases with unknowns, averaged: **about 3 cents**.
> - Portal browser agent, 30 to 60 steps: **10 cents to a dollar**, the most variable item.
>
> **Core reasoning is about 30 cents. My planning range is $0.30 to $1.50 per case**, covering retries, long charts and the portal agent.
>
> **Human time today:** about 20 minutes at a loaded $30 an hour, **roughly $10**. Target: about 5 minutes of review.
>
> So model cost is **3 to 15 percent** of the labour it replaces. Review time, integrations and portal upkeep cost more. The real risk is the tail: giant charts, retry loops, unbounded agent steps, so I set a **hard budget per case**.

**Why this answer:** The candidate derives per-step costs from stated list prices (Haiku 5.5 $0.10 in and $0.50 out, Sonnet 5.5 $2 and $10, per million tokens, November 2026), shows model spend is minor against labour, then identifies where the real costs and the real risk are (tail cases, unbounded loops, integration upkeep). A senior answer stops at 'cheap'; a staff answer ends with a design rule (per-case budgets). Prices are labelled as list prices and will date; the structure of the estimate is what scores.

**What they are probing:** Unit economics: can the candidate compare cost per case to value per case and find the true cost drivers?

**Weak answers:**

- Saying 'LLM cost is negligible' with no numbers.
- Ignoring the cost of retries and agent loops.
- Comparing only to model cost, not to the human time saved.

### Turn 7. High-level design (11:00-14:00), architecture stage 1: v0 skeleton: one LLM call, human submits

**Interviewer:** Good. Now draw me a v0 you could ship in about a month, to real users, safely. I want to see the smallest end-to-end loop, and what you deliberately leave out.

**Candidate:**

> The smallest loop that produces real data, left to right on the diagram:
>
> 1. An **order event** from the EHR, which is the electronic record system, arrives at an **intake service**. It creates a **case** in a **Postgres case store**.
> 2. One **agent step**: a single LLM call that gets the order and the chart text and returns a draft packet as structured JSON, with a list of what it could not find.
> 3. A **reviewer UI**: a worklist of cases with the draft, which a specialist edits and approves.
> 4. **Manual submission.** The specialist copies the approved draft into the payer portal or fax. I deliberately build **no submission automation** yet.
>
> What I leave out on purpose: payer-rule lookup, OCR (text recognition for scanned pages), durable workflows, auto-submit, appeals. Each is a stage later, forced by a measured problem.
>
> What I do build on day one, because it is cheap now and impossible to retrofit: every case, prompt, model output, reviewer edit and final outcome is **logged against a case id**. That log becomes the evaluation set.
>
> Tradeoff: v0 will be wrong in obvious ways. That is the point. It is safe because a human reads and submits every packet, and it teaches us which failures matter first.

**Why this answer:** The staff-level move is to choose a v0 that is safe (human submits everything) and generative of data (every interaction logged for the later gold set), then to name what is excluded and why. Starting with manual submission avoids the hardest integration risk while still saving the preparation time, which is where most minutes go.

**What they are probing:** Scoping discipline: can the candidate cut to a shippable, safe slice that teaches them the most, and do they know what must be built on day one?

**Weak answers:**

- Designing the final architecture as v0.
- A v0 that auto-submits.
- No logging of outcomes, so the evaluation set can never be built later.
- A v0 so thin that it has no user value.

### Turn 8. High-level design (14:00-15:30), architecture stage 1: v0 skeleton: one LLM call, human submits

**Interviewer:** Walk me through the data model of a case. What is in it, and what do you refuse to store?

**Candidate:**

> A **case** is the unit of work, keyed by a tenant id plus the order id from the EHR, so a duplicate order event cannot create a second case.
>
> Core tables, simplified:
> - **case:** tenant, order id, patient reference, drug, payer and plan, status, deadlines, current policy version once known.
> - **case_event:** an append-only log of everything that happened: state changes, model calls, human actions, payer responses. Status is derived from this, which makes audit and replay easy.
> - **document:** each chart or fax document, with a pointer to encrypted object storage, page count, and source.
> - **fact:** later stage, an extracted value with its source citations.
> - **submission:** channel, idempotency key, payer reference number, payload version.
>
> Decisions:
> - **Patient identity** is an opaque id plus fields fetched on demand. I do not copy more of the chart than needed, which is the **minimum necessary** principle.
> - **Tenant id on every row**, with row-level isolation in Postgres from the start.
> - Large files live in object storage, not the database.
> - I refuse to store free-form copies of PHI in logs or error trackers. Logs carry ids only.
>
> Tradeoff: an event log is more work than a status column, but it pays off in every later stage: audit, replay, evaluation and debugging.

**Why this answer:** A short, concrete data model with the three decisions that are expensive to change later: idempotent case key, append-only event log, and tenant id on every row. Minimum-necessary storage and 'no PHI in logs' are stated as design rules rather than compliance afterthoughts.

**What they are probing:** Does the candidate think about idempotency, auditability and tenancy at the schema level, before they become problems?

**Weak answers:**

- A single mutable status column with no history.
- Copying the entire chart into the case record.
- No tenant id, planning to add multi-tenancy later.

### Turn 9. High-level design (15:30-17:00), architecture stage 2: Coverage check: does this even need PA?

**Interviewer:** Suppose v0 has been live on real cases for a month. What is the first thing you would expect to go wrong, and what do you add?

**Candidate:**

> My prediction, and please correct me: a large share of orders **do not need a PA at all**. Whether one is needed depends on the insurer, the plan, the drug, and sometimes the dose or the site of care. v0 drafts a packet for every order, so specialists waste time on cases that never needed one, and miss the quiet ones that did.
>
> So the first addition is a **coverage check** before the agent does anything expensive. It sits between the case store and the agent step on the diagram.
>
> What it does:
> 1. Resolves the patient's **insurance plan** and the drug.
> 2. Looks up a **coverage rules** store: formulary status, PA lists, plan quirks, with the source and date of each rule.
> 3. Returns one of three answers: **needs PA**, **does not**, or **unknown**.
>
> Unknown is a **first-class result**, not an error. Unknown cases go to a person with the question 'please confirm', and I record the answer, which improves the rules.
>
> Tradeoff: a wrong 'no PA needed' is costly, because the claim is denied later and delays the patient. So the check is conservative: when in doubt, proceed or ask. I also keep the evidence of the check on the case.

**Why this answer:** The candidate predicts the failure from first principles (most work is wasted on cases that need nothing), puts the cheapest, highest-leverage filter first, and designs for uncertainty with three-valued logic and an explicit asymmetry of errors. Nice to know, not required: payers publish lists of what needs PA, and a standard exists for the electronic check at order time, but coverage varies by plan and is not universal.

**What they are probing:** Does the candidate sequence work by value (cheap filters first) and treat uncertainty as a state instead of forcing a boolean?

**Weak answers:**

- A boolean 'needs PA' with no unknown state.
- Asking the LLM to guess coverage from the chart.
- No recorded provenance for the answer.

### Turn 10. High-level design (17:00-18:30), architecture stage 2: Coverage check: does this even need PA?

**Interviewer:** Where do the coverage rules come from? What if a payer has no API at all, and how stale can the rules get before they hurt?

**Candidate:**

> I would use **several sources, ranked by trust**, and keep the source on every answer.
>
> 1. **An electronic coverage check from the EHR or payer**, where the payer supports one. It is real-time and authoritative, but not universal, and I would ask you which payers support it for your customers.
> 2. **Published payer lists and formularies**, ingested on a schedule with a hash of the document, so I notice changes.
> 3. **Learned history**: previous cases for the same plan and drug, with their outcomes.
> 4. **A human confirmation**, recorded when the first three disagree or are missing.
>
> Each answer carries a **time-to-live**, tuned per payer by how often the payer changes things. Past it, the answer degrades to unknown instead of being trusted.
>
> If a payer has no API and no clear list, the honest design is: the rules store says unknown, a specialist confirms, the answer is stored with provenance, and we **watch how often that payer needs human help**. That ranks which payer integrations are worth building. I would not try to scrape or guess my way to certainty.
>
> The system stays correct under staleness because **uncertainty is allowed to propagate**, not because the rules are perfect.

**Why this answer:** The candidate ranks sources by trust, attaches provenance and expiry, and turns the 'no API' case into a prioritisation signal. Asking the interviewer which payers support electronic checks is the 'ask the interviewer to confirm domain facts' move.

**What they are probing:** Handling messy external knowledge: provenance, decay and graceful degradation.

**Weak answers:**

- Assuming every payer has an API.
- Caching rules with no expiry.
- Scraping payer sites without noting reliability and permission issues.

### Turn 11. Deep dive (18:30-20:30), architecture stage 3: Chart evidence with citations

**Interviewer:** Now the chart. It is a mix of coded data, free-text notes, and scanned or faxed documents from outside providers, often a hundred pages or more. Take me through how the agent gets the evidence it needs.

**Candidate:**

> I will break it into ingest, index, and extract, and show it on the diagram as new boxes between the EHR and the agent.
>
> **Ingest.** A **chart connector** pulls structured data over **FHIR**, the standard web interface for health records: diagnoses, medications, lab results. It also pulls notes and document references. Older hospital systems send HL7 version 2 messages for events, which I would also listen to. Everything is normalised into one internal chart model, so the rest of the system is EHR-agnostic.
>
> **Documents.** Scans and faxes go through **OCR** and a document parser that records, for every piece of text, **document, page and position**. I classify each document, for example 'clinic note', 'lab report', 'outside letter', and I check that every page is accounted for.
>
> **Index.** Chunks go into a **retrieval index** that combines keyword and meaning-based search, partitioned per tenant.
>
> **Extract.** For each question the policy asks, retrieve the best few pages and have a model extract a **fact with citations** to source spans.
>
> The decision I care about most: **every fact keeps a pointer to where it came from**. That pointer is what lets a pharmacist verify in seconds.

**Why this answer:** The answer names the pipeline in stages, normalises across EHRs behind a canonical model, and sets the one invariant that makes the product trustworthy: every fact carries a citation to a source span. Acronyms are defined as used. Choosing retrieve-then-read over reading everything sets up the cost and minimum-necessary arguments.

**What they are probing:** Can the candidate design a document pipeline for messy inputs, and do they establish provenance as an invariant from the start?

**Weak answers:**

- Sending the entire chart to a model in one prompt.
- Only using structured data, missing the notes where the evidence lives.
- Facts with no source pointer.
- Coupling the rest of the system directly to one EHR's data format.

### Turn 12. Deep dive (20:30-22:30), architecture stage 3: Chart evidence with citations

**Interviewer:** Make it concrete. A 300-page chart, half of it a fax. The criterion asks: 'has the patient tried and failed two other drugs?' How does the system find that answer, reliably, in a reasonable time?

**Candidate:**

> I use **retrieve, then read, then check**, instead of reading all 300 pages.
>
> 1. **Segment and label.** Cheap pass: split the pile into documents, classify each, extract date and author. I check the invariant that **every page is assigned exactly once**. A dropped page is a silent failure.
> 2. **Retrieve per criterion.** For 'tried two other drugs', search the medication list, the clinic notes and the pharmacy history. I mix keyword search, which is good for drug names, with meaning-based search, which is good for paraphrases ('stopped due to side effects'). Add filters by date and document type.
> 3. **Read the shortlist** with a stronger model: the ten best pages, not three hundred. It returns the answer, **quoted spans with page and position**, and a confidence.
> 4. **Fallback.** If the answer is unknown or low-confidence, run a wider, more expensive pass, or ask a human.
>
> OCR on poor faxes is the weak link. I keep the **original page image** for the reviewer, run a vision-capable model on low-confidence pages, and never hide that a page was hard to read.
>
> Latency: segmentation and OCR run when the case opens, in the background, so criteria questions hit a warm index. Target: a few seconds per criterion.

**Why this answer:** The candidate lays out a concrete, cost-aware retrieval pipeline with the key invariants (page coverage, citations), the right retrieval mix, a fallback ladder, and a sensible latency design (precompute). Honest handling of OCR weakness, with the original image preserved for the human, is the kind of operational detail that scores.

**What they are probing:** Practical retrieval engineering on messy documents, including failure handling.

**Weak answers:**

- Pure embedding search for drug names and exact values.
- No handling of unreadable pages.
- Running OCR on demand when the reviewer opens the case.

### Turn 13. Deep dive (22:30-24:00), architecture stage 3: Chart evidence with citations

**Interviewer:** Models make things up. In this domain a made-up fact in a submission is serious. What stops it?

**Candidate:**

> Layers, and the first one is the architecture: **the model never writes facts into the packet freely. It extracts facts, and each fact must carry a citation.**
>
> 1. **Structured output.** A fact is a record: the value, a normalised code if there is one, the date, and one or more **source spans** (document, page, position).
> 2. **Verifier.** A separate step re-reads each cited span and checks that it really supports the claim. For numbers and dates it is mostly a **deterministic match**: the value must appear in the span. For meaning, a small model checks entailment. On the diagram that is the citation verifier next to the extractor.
> 3. **Un-cited means dropped.** A fact without a verified citation cannot enter the packet. If it is critical, it becomes 'unknown' and a task.
> 4. **Free text is constrained.** Any narrative, such as a letter of medical necessity, is built from verified facts and flagged where it adds anything else.
> 5. **Reviewer UI** shows the cited text beside each claim.
>
> Residual risk: a citation can be real but misread, for example a negation. I measure **citation faithfulness** on the gold set and sample real cases for audit.
>
> The target is the unsupported-claim rate in submitted packets, and I would aim for as close to zero as I can measure.

**Why this answer:** This is the key grounding mechanism. The candidate separates extraction from verification, uses deterministic checks where possible, drops uncited facts by construction, and names the residual risk (misread negation) and how it is measured. The metric 'unsupported-claim rate' is the safety outcome.

**What they are probing:** Depth on hallucination mitigation: defence in depth and honest residual risk.

**Weak answers:**

- 'We tell the model not to hallucinate.'
- Using the same model call to generate and to verify.
- Citations that point to a whole document, not a span.

### Turn 14. Deep dive (24:00-26:00), architecture stage 4: Policy knowledge: criteria as checklists

**Interviewer:** So the system has cited facts. Now the insurer's rules. Each payer publishes a policy for each drug, as long documents that change. How does the agent decide whether the evidence satisfies the policy?

**Candidate:**

> I would **compile policies into checklists ahead of time**, and **evaluate the checklist in plain code**. The model answers small questions, and does not make the approval decision.
>
> **Policy corpus.** A versioned store of payer policy documents, with source address, effective date and content hash.
>
> **Compile.** Each policy becomes a tree of atomic criteria: for example 'diagnosis is X' AND ('tried drug A for 3 months' OR 'has contraindication to drug A') AND NOT 'pregnant'. The compile step uses a model, and a **clinical reviewer approves each compiled version** before it goes live.
>
> **Evaluate.** For each leaf, the extractor returns **MET, NOT_MET or UNKNOWN**, with the cited evidence. The tree logic itself runs as ordinary deterministic code. On the diagram, the criteria evaluator sits between the evidence store and the packet builder.
>
> Why this shape:
> - **Testable.** I can unit test the tree and measure each leaf question with the gold set.
> - **Stable under change.** A new policy version means a new checklist, not a prompt rewrite.
> - **UNKNOWN is honest**, and it drives a task: find the missing evidence or ask the prescriber.
>
> Tradeoff: compiling takes effort and some policy text is vague. For vague criteria I keep the original wording beside the leaf and mark it for human judgment.

**Why this answer:** The central modelling decision: separate language understanding (leaf questions) from decision logic (deterministic tree), with a human-approved compile step. That gives testability, versioning and an honest unknown state. The tradeoff (vague criteria) is acknowledged. Nice to know, not required: research papers on prior authorization reasoning split the task into checklist items in this way and report good item-level accuracy.

**What they are probing:** Can the candidate structure a reasoning task so the risky part is small, testable and auditable?

**Weak answers:**

- Putting the whole policy and chart in one prompt and asking for approve or deny.
- No versioning of the policy used for a case.
- Treating unknown as not met.

### Turn 15. Deep dive (26:00-27:30), architecture stage 4: Policy knowledge: criteria as checklists

**Interviewer:** Walk me through one run. A criterion comes back UNKNOWN. What does the system do, and how do you avoid it asking a human about everything?

**Candidate:**

> For each leaf, there is a **ladder** and I would climb only as far as it pays.
>
> 1. **Look in the evidence store** for a fact already extracted, with its citations. If verified, done.
> 2. **Targeted retrieval and extraction** with the leaf question. That is the usual path.
> 3. **Wider pass**: a stronger model over more of the chart, or the full-context fallback.
> 4. **Ask a person**, with a specific question: 'Is there a record of the patient trying drug A? We found a mention on page 12 but no dates.' The answer is stored as a fact with the person as the source.
> 5. **Mark unknown** if still unresolved, and let the checklist and router decide what that means for the case.
>
> How to avoid noise: each unknown has a **reason** (no data, conflicting data, ambiguous wording), and I **batch the questions** per case, so a prescriber gets one message, not five. I also track which leaf questions are repeatedly unknown per drug, because that is a signal to fix extraction or ask for a field in the order form.
>
> The evaluator's result is the tree outcome plus a **gap list**. The packet builder uses the list to write what is missing instead of guessing.

**Why this answer:** A concrete resolution ladder that spends model effort in proportion to need and treats a human question as a precise, batched, recorded step. Tracking repeated unknowns closes the loop back to upstream fixes.

**What they are probing:** Whether the candidate designs the uncertainty path in detail, not just the happy path.

**Weak answers:**

- Treating UNKNOWN as failure and stopping.
- Asking humans one question at a time.
- No record of why something was unknown.

### Turn 16. Deep dive (27:30-29:00), architecture stage 4: Policy knowledge: criteria as checklists

**Interviewer:** Payer policies change, sometimes quietly. How do you keep the corpus current and make sure you never submit against an outdated policy?

**Candidate:**

> Policies are **data with a lifecycle**, not prompt text.
>
> **Detect.** A scheduled fetch of each payer's policy sources, storing a hash. A change triggers a diff, plus any payer bulletins or customer reports of a new request.
>
> **Compile and review.** The new text is compiled into a candidate checklist. A **diff of criteria** is shown to a clinical reviewer: criteria added, removed, changed. They approve or edit.
>
> **Test.** Before activation, run the candidate on a **frozen regression set** for that payer and drug. If outcomes shift in unexpected ways, a person looks.
>
> **Activate with effective dates.** Versions are immutable, each case records **the exact policy version it used**, and the active version is chosen by the case date, not by today.
>
> **Re-evaluate open cases.** When a version changes, open cases are re-run and flagged if the verdict changed.
>
> **Monitor.** A staleness alarm if a policy has not been checked in N days. A spike in 'criteria not met' denials for a payer is a sign our checklist is outdated.
>
> Tradeoff: a human approves each version, which adds delay, so I would begin with the highest-volume payers and drugs and widen as the process earns trust.

**Why this answer:** The answer treats policy as versioned, tested data with diffs, regression gating, effective dates, re-evaluation of open cases and monitoring. Recording the version used per case supports audit and appeals. Nice to know: licensed clinical criteria sets exist that cannot simply be copied into a product; use payer-published policies and license what is needed.

**What they are probing:** Knowledge-freshness engineering: lifecycle, testing and traceability.

**Weak answers:**

- Re-prompting by hand when someone notices a change.
- No regression gate before a new version goes live.
- Not recording which version a case used.

### Turn 17. Deep dive (29:00-31:00), architecture stage 5: Durable orchestration and submission

**Interviewer:** A case now lives for days: it waits for a pharmacist, waits for the payer, maybe waits for a clinic to send a document. What runs it, and how do you make it reliable?

**Candidate:**

> A **durable workflow engine**, one workflow per case. The stack I would reach for is Temporal, and I will say why in terms of what it gives me.
>
> - **State survives crashes and deploys.** The workflow is code that resumes where it left off.
> - **Timers.** 'Check status in 24 hours', 'escalate at 80 percent of the payer's deadline', which are first-class and not cron jobs.
> - **Signals.** A pharmacist approval or a payer response arrives as an event into the running workflow.
> - **Retries with backoff** for each side-effecting step, with history.
> - **Replay and audit.** The full history of the case is stored.
>
> Shape of the workflow, on the diagram: coverage check, gather evidence, evaluate, build packet, wait for review, submit, wait for decision, then handle pends, denials or approval.
>
> Rules I keep:
> - **Activities** do the side effects (call a model, call a payer). Each is **idempotent** or guarded by an idempotency key.
> - Model outputs are **recorded** so replays do not re-call the model.
> - Child workflows for long sub-processes such as appeals.
> - Workers scale horizontally, and the engine's database is sized for open cases, which I estimated earlier.
>
> Tradeoff: a workflow engine adds a platform to run, but the alternative is a queue plus a hand-built state machine, which re-creates it badly.

**Why this answer:** The candidate ties the engine to specific needs (crash-safe state, timers, signals, retries, replay), names the rules that keep workflows deterministic and side effects idempotent, and acknowledges the operational cost. Latent's public job material names Temporal and Kafka for high-volume asynchronous workloads, so this is aligned with their stack without relying on it.

**What they are probing:** Durable orchestration fluency: determinism, idempotency and where side effects live.

**Weak answers:**

- Cron jobs and status columns for multi-day workflows.
- Calling the model inside workflow code, so replay is nondeterministic.
- Retrying submissions with no idempotency.

### Turn 18. Deep dive (31:00-33:00), architecture stage 5: Durable orchestration and submission

**Interviewer:** Submission. Each payer is different: some have a web portal and no API, some accept fax, some support an electronic network. How do you build a submission layer that is reliable and does not submit twice?

**Candidate:**

> A **submission service** with one internal contract and **adapters per channel**, behind the workflow.
>
> **Contract.** The workflow sends 'submit this packet version for this case to this payer', with an **idempotency key** built from tenant, case, payer and packet version. The service returns a payer reference number or a structured failure.
>
> **Adapters, from most to least preferred:**
> 1. **Electronic network** for the pharmacy benefit, where available. Structured and reliable.
> 2. **Portal agent.** A browser automation per payer, scripted and deterministic where possible, with a model as fallback for layout drift. A human approves before the final click while we are earning trust.
> 3. **Fax** via a business-associate-covered fax provider, with delivery receipts stored as proof of submission time.
> 4. **Phone**, by a person or a voice agent, for status where nothing else exists.
>
> **Capability registry.** For each payer: channels supported, fallbacks, limits, credentials.
>
> **Reliability rules:**
> - Store the payer reference **before** acknowledging success, and on any timeout **query status before retrying**.
> - An **outbox** for anything written back to the EHR.
> - Per-payer concurrency limits and circuit breakers. Credentials in a vault.
>
> Failure ends in a **human task**, never in silence.

**Why this answer:** A clean abstraction (one contract, many adapters), a preference order, a capability registry, and the idempotency discipline for non-idempotent external systems (query before retry, store reference first). Ending every failure in a human task is the operational principle. Nice to know: portals have no stable API, so portal automation is the brittle edge and needs its own monitoring.

**What they are probing:** Integration realism and exactly-once effects against uncooperative external systems.

**Weak answers:**

- Retrying a timed-out submission blindly.
- One-off scripts per payer with no common interface.
- Ignoring credentials, MFA and automation permission issues for portals.

### Turn 19. Deep dive (33:00-34:30), architecture stage 5: Durable orchestration and submission

**Interviewer:** The payer comes back with 'pended: please send more information within three days'. Show me how the workflow handles that.

**Candidate:**

> A pend is a **normal branch of the workflow, not an error**, and I model it as a loop.
>
> 1. **Receive.** The status tracker, which polls or receives a notice, signals the workflow with the payer's text.
> 2. **Interpret.** A model extracts what is being asked into a structured list, such as 'most recent lab result' or 'documentation of prior drug trial', and links each to a checklist criterion if it can. A person confirms in the first versions.
> 3. **Clock.** The deadline is taken from the notice and the **timer** starts right away. Alerts fire at 50 and 80 percent of the time left.
> 4. **Gather.** Run the evidence step again for the missing items. If the chart does not have them, create a task for the clinic with a **specific ask** and the deadline.
> 5. **Review, then resubmit** as a new **packet version** against the same payer case, never as a new case.
> 6. **Cap the loop.** After a set number of pends, escalate to a person with full context.
>
> Deadlines are in **calendar time**, not business hours, as I understand it, so timers and the on-call process must not assume a nine-to-five. Please correct me if that is wrong for this payer.
>
> Everything is in the event log, so a pharmacist opening the case sees the story.

**Why this answer:** The candidate treats pends as a first-class loop with parsing, timers, escalation thresholds, packet versioning and a loop cap. Asking the interviewer about calendar versus business time is the 'confirm domain fact' move. Nice to know: federal rules set payer decision clocks in calendar time for some programs.

**What they are probing:** Workflow modelling of the non-happy path, with deadlines as a first-class concept.

**Weak answers:**

- Treating a pend as a failed case.
- No timers or escalation tied to the deadline.
- Creating a new case instead of a new packet version.

### Turn 20. Deep dive (34:30-36:30), architecture stage 6: Human in the loop that stays meaningful

**Interviewer:** You keep a pharmacist in the loop. Make it concrete. What does the review step look like, and how do you keep it from becoming a rubber stamp?

**Candidate:**

> I design the review step as the **core of the product**, and I assume people will become less careful over time unless the design resists it.
>
> **What the reviewer sees.**
> - A summary of the **decision to make**: submit, send back, or ask the prescriber.
> - Each criterion as **met, not met or unknown**, with the cited text from the chart next to it, highlighted in the page image.
> - A **gap list** and anything the system was unsure about, at the top.
> - The exact **packet** that will be sent.
>
> **What the reviewer does.** Approve, edit, send back, or ask. An edit asks for a reason from a short list. These are training signals.
>
> **Resisting rubber-stamping:**
> - Show **evidence, not just a verdict**. Reviewing means reading the quote.
> - Require an explicit acknowledgment on **unknown** criteria.
> - Seed a small number of **known-wrong cases** and measure whether they are caught.
> - Watch **time-on-case and override rate**. Near-zero for both is a warning, not a success.
> - Sample cases that were approved fast for second review.
>
> The result of review is also data: every edit and reason goes to the gold set.

**Why this answer:** A concrete screen design plus specific, measurable countermeasures against automation bias (evidence-first, acknowledgment, seeded errors, behavioural metrics, sampling). It also closes the loop by turning edits into labelled data. Nice to know: the reporting and lawsuits about payer batch denials (for example Cigna's roughly 1.2 seconds per case) show that a human merely clicking a button is not treated as meaningful review.

**What they are probing:** Human factors: does the candidate know that review quality is a system property that must be designed and measured?

**Weak answers:**

- A final yes/no approve button.
- No metric for review quality.
- Treating human review as a pure compliance checkbox.

### Turn 21. Deep dive (36:30-38:00), architecture stage 6: Human in the loop that stays meaningful

**Interviewer:** You mentioned routing. How does the system decide how much human attention a case gets, and how does a customer dial it up?

**Candidate:**

> A **confidence router** sits between the packet builder and the reviewer UI on the diagram. It assigns each case to one of three lanes.
>
> **Lanes.**
> - **Escalate:** contradictions in the chart, urgent or expedited requests, identity doubts, a payer or policy new to us, or a clinical red flag. A senior pharmacist, with extra checks.
> - **Review:** any unknown, any low-confidence leaf, or any criterion where our history is thin. Normal deep review.
> - **Routine:** all criteria met with verified citations, a payer-drug combination with a strong track record, and no risk flags. A light review, or, only where the tenant policy allows, the **auto lane**.
>
> **Inputs to the decision:** leaf confidences, verifier results, policy complexity, historical agreement for this payer and drug, and how late the case is.
>
> **Thresholds are per slice (payer, drug), set from shadow data and not guessed.** New slices start at the strictest setting.
>
> **The dial for a customer:** a tenant policy, adjustable by role, with an audit trail. Moving a slice toward automation requires evidence on the gold set and live agreement, and a **random sample of automated cases still gets reviewed**.
>
> **Kill switch** at slice and tenant level.
>
> Tradeoff: the router itself can be wrong, so its calibration is something I measure continuously.

**Why this answer:** The answer defines lanes with explicit triggers, per-slice thresholds derived from data, and an auditable customer-facing dial with sampling and a kill switch. Acknowledging that the router needs its own calibration monitoring shows second-order thinking.

**What they are probing:** Risk-based routing design and calibrated confidence.

**Weak answers:**

- A single global threshold.
- Using the model's self-reported confidence with no calibration.
- No sampling of automated cases.

### Turn 22. Evaluation (38:00-40:00), architecture stage 7: Evaluation and observability

**Interviewer:** Evaluation. How do you know this works, how do you know a change did not make it worse, and how do you know it is still working in six months?

**Candidate:**

> Evaluation is **the engine of progress**. Every change to prompts, models, policies or code is a measured experiment.
>
> **1. Gold set.** Built from **historical cases**: the chart as it was at request time, the policy, what the pharmacist submitted, and what the payer decided. Labels are **per criterion**, with supporting spans, reviewed by pharmacists, because agreement is cheap and specific at that level. I include only information that existed at request time, so outcomes do not leak into inputs.
>
> **2. Size, as my assumption.** Start with about 300 cases for one drug class, roughly 3,000 criterion labels. That catches gross regressions, not small gains. A two-point change needs thousands of labels, so I compare versions **paired, on the same cases**, which cuts the noise.
>
> **3. Offline harness.** Replay any version in minutes: extraction accuracy, citation faithfulness, criterion agreement, cost and latency. **Sliced by payer, drug class, document quality and chart size**, never one average.
>
> **4. Gates.** A change to a prompt, model or policy must pass regression thresholds on the slices it touches.
>
> **5. Shadow mode, then production monitoring:** override rate, unknown rate, pend and denial rates per slice.
>
> The gold set is PHI, so it lives inside the same protected boundary.

**Why this answer:** The answer sets up the full evaluation ladder (gold set, sizing, offline harness with slices, CI gates, shadow, monitoring) and the key subtlety of label leakage. It also does the arithmetic on statistical power, which is where senior answers stop: a small gold set cannot resolve small gains, so use paired comparison. Latent says it treats evaluations as a core part of product development and has published work that optimises the agent scaffold against expert labels, so the emphasis fits, but it is the discipline that matters, not the reference.

**What they are probing:** Evaluation depth: unit of labelling, sample size versus effect size, slicing, gating, leakage awareness.

**Weak answers:**

- Using only end-to-end approval rate as the metric.
- No gold set, relying on spot checks.
- Leaking outcomes into the inputs.
- A single global accuracy number.

### Turn 23. Evaluation (40:00-41:30), architecture stage 7: Evaluation and observability

**Interviewer:** Walk me through rolling out a change, say a new prompt or a new model, from idea to all customers. And what do you trace and log?

**Candidate:**

> A **staged ladder**, and each rung has an exit criterion.
>
> 1. **Offline** on the gold set, sliced. It must beat or match the current version on the slices it touches, and not regress elsewhere.
> 2. **Shadow** on live cases. The new version runs silently. I compare its criterion answers and packets with what the humans submitted. I look at disagreements with a pharmacist, which doubles as new labelled data.
> 3. **Assist lane for one tenant and slice**, with reviewers seeing it, and an **instant rollback switch**.
> 4. **Widen** by slice and tenant, with watch metrics: override rate, unknown rate, reviewer time, denial and pend rates.
> 5. **Pin versions.** Every case records the model, prompt, policy and code version, so I can reproduce any decision.
>
> **Observability.** Each case has a trace through the workflow: step timings, token counts, cost, model and verifier results, retries. **Traces are redacted of patient data**: they hold ids, hashes and structured fields. Raw prompts and outputs are stored in the protected PHI store, with limited access and a retention period, linked by case id.
>
> **Alerts** on the things that hurt: missed deadlines, spike in unknowns for a payer, adapter failure rate, cost per case above budget.
>
> Tradeoff: shadow doubles model cost for a while, which I accept as the price of safe change.

**Why this answer:** A rollout ladder with exit criteria, pinned versions for reproducibility, PHI-safe observability (ids and hashes in traces, raw data in a protected vault), and alerts tied to business harm. It states the cost of shadowing as an explicit trade.

**What they are probing:** Release engineering for probabilistic systems.

**Weak answers:**

- Shipping a prompt change straight to production.
- Logging raw patient text into a general logging vendor.
- No version pinning, making incidents unreproducible.

### Turn 24. Safety (41:30-43:30), architecture stage 8: Safety and compliance boundary

**Interviewer:** Safety and compliance. This is patient health information. Where is your boundary, and what can the model see?

**Candidate:**

> I will state the boundary first, then the rules.
>
> **Boundary.** Patient data lives in a **protected plane per tenant**: encrypted storage, per-tenant keys, access by role. Everything that leaves goes through narrow, audited doors.
>
> **The model door: an LLM gateway.** Every model call goes through one service, shown on the diagram, which enforces:
> - Only **approved models and features** under a **BAA**, the contract that makes the vendor accountable for patient data. Coverage is per feature, so I would verify it with the vendor and not assume it.
> - **Retention**: zero retention where offered for the models I need, otherwise a documented window. Also an assumption to confirm.
> - **Minimum necessary**: only the pages and fields the question needs.
> - **Budgets and rate limits** per tenant and per case.
> - A record of **who called what, for which case**, without content in general logs.
>
> **Elsewhere:** no patient data in analytics, error trackers, chat, tickets or developer tools without a BAA. Logs carry ids. Development uses synthetic or de-identified data.
>
> **Customer options:** some customers will require inference inside their own cloud account, so the gateway can point at different backends.
>
> Tradeoff: the gateway is a single choke point, which is the purpose, so I make it highly available.

**Why this answer:** A boundary-first answer that identifies the single model door, the specific controls at it (approved models, retention, minimum necessary, budgets, audit) and the places where PHI commonly leaks. It notes that 'zero retention' and coverage are vendor-specific and must be verified, which is accurate and a good example of 'state it as an assumption to confirm'. Nice to know: some enterprise customers insist that model inference run inside their own cloud account.

**What they are probing:** Security architecture for LLM systems handling regulated data.

**Weak answers:**

- 'We use a HIPAA-compliant model' with no detail.
- Sending whole charts to the model.
- PHI in logs, traces or third-party tools.

### Turn 25. Safety (43:30-45:00), architecture stage 8: Safety and compliance boundary

**Interviewer:** A hospital compliance officer asks: 'show me everything this system did for patient X, who approved it, and who looked at their data.' Can you?

**Candidate:**

> Yes, because the audit log is **designed in, not bolted on**, and it is append-only.
>
> **What it records:** every access to patient data (who or which service, which case, which fields, why), every model call (model version, prompt and policy version, case id, token counts), every human action (approve, edit, reject, with identity and time), every submission and payer response.
>
> **How it answers the question.** A query by patient reference returns the full **timeline of a case**: each fact with its source span and the model that extracted it, the policy version, the reviewer, what they changed, what was sent, and when. It uses the case event log from v0 plus the gateway's call log.
>
> **Properties:**
> - **Append-only and tamper-evident**, with separate permissions so the engineers who run the system cannot edit it.
> - **Retention** per contract and regulation. I would confirm the requirement with compliance, and I believe multi-year retention is common.
> - **Access is itself audited**, and engineers get patient data access only through a break-glass process with a reason, time limit and review.
> - **Least privilege** through roles, per tenant.
>
> I keep the **content** of PHI out of the audit log itself: it points to ids, so the log can be shared more widely.

**Why this answer:** A practical audit design: what to record, how it answers the concrete question, and the properties (append-only, separate permissions, audited access, break-glass, retention). Referring to confirmation with compliance for retention rather than asserting specifics follows the framing rule.

**What they are probing:** Whether audit is part of the architecture and not a reporting afterthought.

**Weak answers:**

- Using application logs as the audit trail.
- Engineers having standing access to all patient data.
- The audit log holding raw patient text.

### Turn 26. Scale (45:00-46:30), architecture stage 9: Scale and cost

**Interviewer:** You mentioned many health systems. Suppose we onboard fifty. What changes in the architecture?

**Candidate:**

> Three things change: **isolation, queueing and configuration**. The compute scales out easily, as I computed earlier.
>
> **Event bus.** Order events go to a **Kafka-style event bus** with per-tenant topics or partitions instead of straight into workflows. It absorbs bursts, lets me replay, and gives each tenant backpressure that cannot hurt others.
>
> **Isolation.** A tenant id on everything, row-level security, per-tenant encryption keys and retrieval indexes. For large or sensitive customers, a dedicated cell with its own database and keys. **Cell-based deployment** also limits the blast radius of a bad deploy.
>
> **Fairness.** Per-tenant quotas on model tokens, portal sessions and concurrent workflows, so a noisy tenant cannot starve the rest.
>
> **Tenant configuration** as data: autonomy policy, payer channel settings, EHR adapter and its capabilities, retention, model backend.
>
> **Onboarding as a product**: a checklist, a sandbox, a shadow period per tenant, and a metric for days to first live case.
>
> **Policy cache.** Compiled checklists are shared across tenants, since payer policy is not patient data, and cached near the evaluator.
>
> The main tradeoff is operating complexity versus isolation. I would start with logical isolation and add cells as customers require.

**Why this answer:** Focus on what actually changes at 50 tenants: event bus, isolation strategy with a path to cells, fairness quotas, config as data and onboarding as a measurable process. The observation that payer policy is shared knowledge but patient data is not guides what can be shared across tenants.

**What they are probing:** Multi-tenant architecture judgment, including what to share and what to isolate.

**Weak answers:**

- Separate codebases per customer.
- No fairness controls.
- Sharing anything derived from patient data across tenants without analysis.

### Turn 27. Scale (46:30-48:00), architecture stage 9: Scale and cost

**Interviewer:** Back to cost. How do you keep model spend predictable and low as volume grows, without hurting quality?

**Candidate:**

> **Tier the work, cache what is shared, and cap what is unbounded.**
>
> **Model tiers**, behind the gateway. At list prices as of November 2026, a small model costs about $0.10 per million input tokens and a mid-tier about $2, a 20x gap:
> - **Small model:** page classification, segmentation, verification, identity checks.
> - **Mid-tier model:** criterion-level extraction and packet drafting.
> - **Large model:** only hard reasoning: the unknown fallback, appeals, odd payer requests.
> - **Own small models** later, for stable high-volume steps, if the numbers justify it.
>
> **Routing** is config per step. For each step I pick the cheapest model that passes the quality gate on the gold set.
>
> **Caching:** prompt caching on the shared chart prefix (a cache read costs about a tenth of the input price), compiled criteria, and document classification results.
>
> **Caps:** a **token and step budget per case** at the gateway, sized so a case cannot exceed roughly $1.50. A case over budget stops and escalates with what it has.
>
> **Visibility:** cost per case, step and tenant, with alerts on the **p99**, since the average hides runaway cases.
>
> **Caveat:** some cost levers, such as batch endpoints, may not be under the BAA, so I check before using them on patient data.

**Why this answer:** A layered cost strategy (tiers by step, empirical routing, caching, hard caps, tail visibility). 'Cheapest model that passes the gate per step' is an evaluation-driven rule. It ends with a compliance caveat on batch features, tying cost to the safety boundary.

**What they are probing:** Cost engineering for LLM pipelines, tied to evaluation.

**Weak answers:**

- One large model for everything.
- No per-case budget or tail alerts.
- Optimising the average and missing runaway cases.

### Turn 28. Deep dive (48:00-49:30), architecture stage 10: Appeals and the learning loop

**Interviewer:** Last stage of the case lifecycle. The payer denies the request. What does your system do, and how is an appeal different from the original submission?

**Candidate:**

> A denial is a **new input to the same workflow**, handled by an appeal branch.
>
> **Ingest.** The status tracker captures the denial notice and a model extracts the **reason and the criteria cited**, and the **appeal deadline**. The deadline starts a timer, as I understand appeal windows are limited and I would confirm per payer.
>
> **Analyse.** Classify the reason: criteria genuinely not met, evidence existed but was not shown, wrong form or missing documents, a payer error, or a policy dispute. The classes lead to different actions.
>
> **Draft.** The appeal drafter writes a letter that **addresses the stated reason**, cites the payer's own policy criterion, and cites chart evidence from verified spans, with the same no-claim-without-citation rule.
>
> **Review.** A pharmacist or clinician reviews and signs. Appeals often need the prescriber's attestation, so the task goes to them.
>
> **Differences from the original submission:** the input is adversarial rather than neutral, since there is a stated reason to rebut. The letter is longer and persuasive, so the risk of overreach is higher. The deadline is firm. And **peer-to-peer** may be an option, so the agent also prepares a 60-second brief for the clinician.
>
> I have read that overturn rates are high and filing rates low, which I would verify. If true, this is high-value work.

**Why this answer:** Appeals as a branch of the same workflow, with denial analysis by class, a persuasive-but-grounded letter under the same citation rule, the human signature, and a clinician brief. Nice to know numbers (high overturn and low filing rates in federal analyses of one insurance program) are flagged as background, not recall.

**What they are probing:** Extending the architecture to a new use case by reuse, and keeping safety rules under persuasive writing.

**Weak answers:**

- A separate appeals system with no shared evidence pipeline.
- Letting the letter include uncited claims.
- Missing the appeal deadline.

### Turn 29. Deep dive (49:30-51:00), architecture stage 10: Appeals and the learning loop

**Interviewer:** You now have approvals, pends, denials and appeal results on thousands of cases. How does the system get better because of them?

**Candidate:**

> A **learning loop** with three outputs, each reviewed by a person before it changes behaviour.
>
> **1. Evaluation data.** Every outcome joins the gold set candidates: the chart snapshot, the packet, the decision and reason. A clinician labels disagreements and surprises, because those are most informative. This keeps the gold set fresh with new payers, drugs and quirks.
>
> **2. Policy and checklist fixes.** Denials that cite criteria we marked as met, or a requirement missing in our checklist, point to a **policy gap**. They create a ticket for the clinical reviewer to update the checklist. A pattern, such as one payer denying for a certain missing item, becomes a new check.
>
> **3. Pipeline improvements.** Error clusters guide work: a document type the extractor misreads, a leaf question with high override rates, a prompt or retrieval setting worth tuning. I would use **automated scaffold search against the gold set** where it applies, with the same gates.
>
> **Constraints:**
> - Nothing changes automatically in production. Each change passes the **offline, shadow and rollout ladder**.
> - Patient data used for training or evaluation stays in the protected plane, or is de-identified.
> - Learning across tenants is limited to knowledge about **payers and policies**, not patient content.
>
> The loop is the product's long-term moat: an ever-growing record of what each payer actually accepts.

**Why this answer:** Three concrete outputs (eval data, policy fixes, pipeline improvements), human review in the loop, the same release gates, and a clear boundary on what may be learned across tenants. It closes the arc started in v0 where logging made this possible.

**What they are probing:** Whether the learning loop is controlled, safe and tied to the evaluation infrastructure.

**Weak answers:**

- Auto-updating prompts or models from outcomes with no gate.
- Mixing patient data across tenants for training.
- Treating payer decisions as perfect labels.

### Turn 30. Wrap-up (51:00-53:00), architecture stage 10: Appeals and the learning loop

**Interviewer:** We are near the end. Looking at everything on the board, what would you build first, and what would your first 90 days look like?

**Candidate:**

> I would sequence by **risk retired per unit of work**, not by feature list.
>
> **Days 1 to 30: learn and ship v0 in shadow.** Sit with pharmacists and walk real cases. Stand up intake, the case store with an event log, one prompt-based draft, the reviewer UI and the gateway boundary. Shadow on one drug and a few payers. Deliverable: a ranked list of real failure modes and the first labelled set.
>
> **Days 30 to 60: the backbone.** Cited extraction with the verifier, the coverage check, and one compiled checklist with the deterministic evaluator. The durable workflow with manual-assist submission. The offline eval harness and the first CI gate. Deliverable: measured agreement with pharmacists per criterion.
>
> **Days 60 to 90: assist in production.** Reviewer UI with citations, strictest routing, one submission adapter for the highest-volume payer, PHI-free tracing and the audit log. Deliverable: one customer in **assist mode** on one slice, with pharmacist minutes per case against baseline.
>
> **Not yet:** auto-submission, appeals, many adapters.
>
> **What would change the plan:** the failure-mode ranking, the customer's integration constraints, and where the gold set shows accuracy is weakest.
>
> The theme: **earn trust with evidence, one slice at a time**.

**Why this answer:** A staged plan with deliverables and an explicit sequencing principle (risk retired per unit of work), a not-yet list, and what would change the plan. It re-uses the architecture stages as a roadmap and shows the candidate understands that trust, not features, is the critical path.

**What they are probing:** Prioritisation, ownership and a plan that survives contact with reality.

**Weak answers:**

- Listing every component with no sequence.
- No deliverable per phase.
- Starting with autonomy or appeals.

### Turn 31. Wrap-up (53:00-55:00), architecture stage 10: Appeals and the learning loop

**Interviewer:** That is all from me. Thank you, that was a thorough walk. What questions do you have for us?

**Candidate:**

> Thank you, I enjoyed it. A few questions, chosen because the answers would change how I would build.
>
> 1. **How do you measure correctness today, per drug class?** Who defines 'correct', how often do pharmacists disagree with each other, and what does your evaluation set look like?
> 2. **What is the autonomy split today?** What share of cases does a pharmacist touch, what share go out with a light review, and how does a customer move a slice up or down?
> 3. **Where does the system hurt most right now:** document quality, a particular payer channel, EHR variation, or cost?
> 4. **How do you onboard a new health system,** and what is your typical time from contract to first live case?
> 5. **Which steps run on in-house models and which on external ones,** and what evidence decided each?
> 6. **What does a great first year look like** for this role, and what would make you say it did not work?
>
> One closing note: I made several assumptions today about volumes, channels and review. I would be glad to hear which were wrong, since that is exactly what I would want to learn first.

**Why this answer:** Questions that reveal real engineering priorities (correctness definition, autonomy split, pain points, onboarding speed, model decision-making, success criteria) and a closing that invites correction of assumptions. These mirror public emphasis on evaluation, autonomy and speed to go-live without claiming inside knowledge.

**What they are probing:** Curiosity, prioritisation and fit: do the candidate's questions show how they think about the work?

**Weak answers:**

- Only asking about perks or process.
- Asking questions answered on the public website.
- No questions.
