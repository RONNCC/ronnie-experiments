# Part III — Depth and practice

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
