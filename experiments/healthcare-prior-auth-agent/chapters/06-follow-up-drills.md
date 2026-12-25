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
