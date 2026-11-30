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
