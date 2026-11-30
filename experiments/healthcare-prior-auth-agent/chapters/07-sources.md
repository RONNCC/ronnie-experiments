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
