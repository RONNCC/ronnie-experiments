# Part I — Context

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
