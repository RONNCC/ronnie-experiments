## 4. How the architecture evolves

A strong design answer is not a finished diagram. It is a **sequence of upgrades, each forced by a named problem**. This chapter replays the sequence the simulator uses: eleven stages, from "who is involved" to "the system learns from denials". Move the slider to see each change; the sections below give the reason for each one.

<div class="lab" data-lab="arch-evolution"></div>

How to read each stage: **added** (what appears on the diagram), **removed** (what the new piece replaces), **why now** (the requirement or question that forced it), **cost** (what you pay for it), and **alternative rejected** (what you could have done and why you did not). Say all four out loud in the interview, even briefly. Tool names (Postgres, Temporal, Kafka) are my choices, picked because they are common and, where public, match what Latent says it uses (TypeScript, Postgres, Redis, Kafka, Temporal, AWS, Kubernetes). They are not requirements.

### Stage 0. Problem framing: who is involved

<figure class="diagram" data-arch-stage="0"></figure>

**Added.** Only the actors: the prescriber and EHR (electronic health record) where the order is written, the PA work queue where specialists work it today, and the payer (the insurer or its pharmacy benefit manager, PBM) that decides. There is no software of ours yet.

**Why now.** The first question in the interview is "who are the users and who is accountable?". Drawing the manual flow first gives you a baseline to beat and a place to point when you later say "this box replaces that step".

**Cost.** Nothing built. The risk is spending five minutes on it; keep it to one minute.

**Alternative rejected.** Starting with the model. It invites the interviewer to ask "what does the model do?" before you have a problem to answer.

### Stage 1. v0 skeleton: one LLM call, human submits

<figure class="diagram" data-arch-stage="1"></figure>

**Added.** An intake service that turns an EHR order event into a case, a Postgres case store, a single LLM call that drafts a packet, a reviewer UI, and manual submission by staff. The manual work queue is replaced by the reviewer UI.

**Removed.** The manual PA work queue. Staff no longer build the packet from scratch; they review a draft and re-key it.

**Why now.** The interview asks for a v0 you could ship in a month, safely. You need the smallest loop that is safe (a person reads and submits everything) and that **produces data**: every prompt, output, edit and outcome logged by case id. That log becomes the gold set in stage 7.

**Cost.** v0 is wrong in obvious ways and saves only preparation time. That is intended: it teaches you which failures matter.

**Alternative rejected.** Building the final architecture first, or auto-submitting from day one. The first delays learning by months; the second risks a wrong submission before you can measure anything.

### Stage 2. Coverage check: does this even need PA?

<figure class="diagram" data-arch-stage="2"></figure>

**Added.** A coverage check step and a coverage rules store (formulary, PA lists, plan quirks), placed between the case store and the draft step.

**Removed.** The direct link from the case store to the single LLM call; cases now pass through the check first.

**Why now.** The interviewer asks what goes wrong first with v0. The first thing v0 teaches you is that many orders need no authorization, so effort is wasted on them and some real PAs are missed. It is the cheapest filter, so it goes first.

**Cost.** Rules go stale. Every answer carries its source and a time-to-live, and **unknown is a first-class result**. A wrong "no PA needed" is the expensive error, so the check is conservative.

**Alternative rejected.** Asking the LLM to guess coverage from the chart, or hard-coding a boolean. The first is unreliable and unauditable; the second hides uncertainty. Also rejected: building a competing coverage-discovery product when the EHR vendor may ship one. Use theirs as one source.

### Stage 3. Chart evidence with citations

<figure class="diagram" data-arch-stage="3"></figure>

**Added.** A chart connector (FHIR, the health-data web standard, plus HL7 version 2 event feeds), OCR (optical character recognition) and a document parser for scans and faxes, a retrieval index, an evidence store, an evidence extractor, and a citation verifier. The single LLM call now receives cited facts instead of the raw chart.

**Removed.** The coverage check's direct link to the LLM call; it now triggers the chart pull instead.

**Why now.** The interviewer says a chart can be 300 pages and partly faxed, and asks how you retrieve evidence reliably. The real evidence is in messy notes and scanned pages, and a made-up fact in a submission is the worst failure. The invariant is: **every fact carries a pointer to its source span**, and the verifier drops anything the span does not support.

**Cost.** More moving parts and latency. Mitigations: run OCR and indexing when the case opens, not when the reviewer clicks; retrieve a shortlist of pages per question instead of sending the whole chart. My assumption is roughly 65,000 tokens for a typical chart, and several hundred thousand in the tail.

**Alternative rejected.** Stuffing the whole chart into a long-context model. It is costlier, weaker on details buried in the middle, sends more patient data than needed, and is harder to audit. It stays as a fallback for unknown criteria.

### Stage 4. Policy knowledge: criteria as checklists

<figure class="diagram" data-arch-stage="4"></figure>

**Added.** A versioned policy corpus, checklists compiled from it, a criteria evaluator, and a packet builder.

**Removed.** The v0 single LLM call, and its links from the evidence store and to the reviewer UI. The packet builder now feeds the reviewer.

**Why now.** The question "how does it decide the evidence meets the payer's rules?" forces a design where the risky part is small and testable. The model answers leaf questions (met, not met, unknown). Ordinary code evaluates the tree. Each case records the policy version it used.

**Cost.** Compiling and reviewing policies takes clinical effort, and some policy text is vague. Keep the original wording beside vague leaves and mark them for human judgment. A human approves each compiled version.

**Alternative rejected.** Giving the model the policy PDF and the chart and asking for approve or deny. It is unstable across runs and model versions, hard to debug, silent when a policy changes, and gives you only one coarse label to evaluate. Keep it as a baseline to measure against.

### Stage 5. Durable orchestration and submission

<figure class="diagram" data-arch-stage="5"></figure>

**Added.** A durable workflow engine with one workflow per case (Temporal is my example), a submission service with idempotency keys and an outbox, adapters for the electronic PA network, a payer portal agent and fax, and a status tracker.

**Removed.** Manual submission, with its portal and fax re-keying.

**Why now.** The interviewer asks what runs a case that lives for days, and what stops a double submission. A case lives for days and waits on people and payers. You need crash-safe state, timers (deadline escalation), signals (approval, payer response), retries, and a guarantee against double submission. This is the point where the design becomes a workflow, not a chat.

**Cost.** Another platform to run, and per-payer adapters that need ongoing maintenance. Portal automation is the brittle edge: budget for canary checks and a fallback channel. A "pend" (the payer asks for more information) is a normal loop, not an error.

**Alternative rejected.** A message queue plus a status table, or cron polling. Fine for short processes, but you would rebuild timers, dedup, retry history and long-running versioning by hand. A queue still handles high-volume stateless work such as OCR batches.

### Stage 6. Human in the loop that stays meaningful

<figure class="diagram" data-arch-stage="6"></figure>

**Added.** A confidence router between the packet builder and the reviewer UI, with lanes for escalate, review and routine, and an optional auto lane controlled by tenant policy.

**Removed.** The direct link from the packet builder to the reviewer UI; the router now sits between them.

**Why now.** "Where does the human go, and is it a rubber stamp?" The pharmacist sign-off is the product's safety backbone. The router spends human attention where risk is high, and the review screen shows evidence beside each claim, not just a verdict.

**Cost.** Thresholds must be calibrated per payer and drug from shadow data, or a global threshold will be wrong for some slice. Even routine and automated cases need a random sample reviewed, and you watch override rate and review time for signs of automation bias.

**Alternative rejected.** A single yes-or-no approve button, or a model-reported confidence used raw. The first invites rubber-stamping; the second is uncalibrated.

### Stage 7. Evaluation and observability

<figure class="diagram" data-arch-stage="7"></figure>

**Added.** A gold set, an eval harness, and traces and metrics that carry no patient data.

**Why now.** "How do you know it works, and that a change did not make it worse?" Without labelled cases, every prompt or model change is a guess. Labels are per criterion, taken from reviewer edits and historical cases, using only information available at request time.

**Cost.** Pharmacist time to label and adjudicate, and a doubling of model cost during shadow runs. The gold set is itself patient data, so it sits inside the protected boundary.

**Alternative rejected.** Tracking only end-to-end approval rate. It is slow (decisions take days or weeks), noisy (payers are inconsistent), and hides which step failed. Use fast proxies for daily work and slow outcomes to check the proxies.

### Stage 8. Safety and compliance boundary

<figure class="diagram" data-arch-stage="8"></figure>

**Added.** An LLM gateway (approved models, BAA-covered, retention settings, budgets, redaction) and an append-only audit log. The extractor and evaluator now call models through the gateway.

**Removed.** Direct model calls from individual services, so the rules live in one place.

**Why now.** "This is patient data. What can the model see, and can you prove who did what?" One model door enforces the rules once. The audit log answers a compliance officer's question about a single patient. Document text is treated as data, never instructions: the reading stage has no tools with side effects, and the submission service refuses any request without a recorded approval.

**Cost.** A single choke point that must be highly available, and a constraint on which vendor features you may use (verify coverage under the BAA, and retention terms, per model). Some customers will want inference inside their own cloud account, so the gateway needs pluggable backends.

**Alternative rejected.** Calling vendor APIs directly from each service, and application logs as the audit trail. Direct calls scatter the rules; application logs are not tamper-evident and often contain patient text.

### Stage 9. Scale and cost

<figure class="diagram" data-arch-stage="9"></figure>

**Added.** Tenant configuration, an event bus (Kafka is my example) with per-tenant partitions, and a policy cache. Case starts now flow through the bus, and the evaluator reads criteria from the cache.

**Removed.** The direct intake-to-workflow call and the direct checklist-to-evaluator link.

**Why now.** "What changes with fifty health systems?" My assumption is about 15,000 cases a day, which is fewer than one a second, so the problem is isolation, fairness and money, not throughput. Tenant config holds the autonomy dial, channel settings, EHR capabilities and budgets. The gateway tiers models: a small model for classification, a mid-tier model for extraction, a large model only for hard reasoning, with a hard budget per case. At list prices (November 2026) the small model is about 20 times cheaper per input token than the mid-tier one; core model spend is about $0.30 per case, planned at $0.30 to $1.50.

**Cost.** Operating complexity. Start with logical isolation (a tenant id everywhere, row-level security, per-tenant keys and indexes), and add dedicated cells for customers that need them.

**Alternative rejected.** Separate deployments or code per customer, and one large model for everything. The first multiplies maintenance; the second multiplies cost.

### Stage 10. Appeals and the learning loop

<figure class="diagram" data-arch-stage="10"></figure>

**Added.** An appeal drafter and an outcome loop. Outcomes flow to the loop, which feeds the gold set and the policy corpus.

**Removed.** The direct link from the status tracker to the gold set; outcomes now pass through the loop first.

**Why now.** A denial is a new input to the same workflow, not a new system. The appeal drafter reuses the evidence pipeline and the same rule: no claim without a verified citation. Outcomes close the loop that v0's logging made possible.

**Cost.** A longer, persuasive letter carries more risk of overreach, so a clinician signs it, and appeal deadlines are firm. The loop must not change production by itself: every change passes the offline, shadow and rollout ladder, and patient data does not move across tenants.

**Alternative rejected.** Auto-filing every appeal because overturn rates look high, and auto-updating prompts from outcomes. The first treats population averages as case facts; the second skips the gates. Optimising only for approval rate also invites gaming, so safety metrics are constraints, not weights.

### The final architecture

<figure class="diagram" data-arch-stage="10"></figure>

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
