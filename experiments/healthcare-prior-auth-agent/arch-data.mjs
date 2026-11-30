// Architecture data (pure exports: components, edges, stages). Rendered by arch.mjs.
// A prior-authorization (PA) agent for a health system's specialty pharmacy, built up in 11 stages (0..10).
// Declaration order inside a zone decides the grid slot, so order is chosen for clean edge routing, not for reading.
// Limits: label <= 18 chars, sublabel <= 22, edge label <= 16 (see logic.mjs LIMITS).
export const components = [
  // Clinic and EHR
  { id: 'ehr', label: 'EHR + prescriber', sublabel: 'orders, chart, scans', zone: 'ehr', since: 0 },

  // Ingest
  { id: 'ocr', label: 'OCR + doc parser', sublabel: 'pages, spans, types', zone: 'ingest', since: 3 },
  { id: 'chart', label: 'Chart connector', sublabel: 'FHIR, HL7v2 adapters', zone: 'ingest', since: 3 },
  { id: 'intake', label: 'Intake service', sublabel: 'order event to case', zone: 'ingest', since: 1 },
  { id: 'index', label: 'Retrieval index', sublabel: 'BM25 + vectors, tenant', zone: 'ingest', since: 3 },
  { id: 'kafka', label: 'Event bus', sublabel: 'Kafka, per-tenant keys', zone: 'ingest', since: 9 },
  { id: 'casestore', label: 'Case store', sublabel: 'Postgres, per tenant', zone: 'ingest', since: 1 },

  // Agent
  { id: 'verifier', label: 'Citation verifier', sublabel: 'span must back claim', zone: 'agent', since: 3 },
  { id: 'coverage', label: 'Coverage check', sublabel: 'PA needed? skip/go', zone: 'agent', since: 2 },
  { id: 'extract', label: 'Evidence extractor', sublabel: 'LLM, cites source span', zone: 'agent', since: 3 },
  { id: 'packet', label: 'Packet builder', sublabel: 'forms, letter, codes', zone: 'agent', since: 4 },
  { id: 'evaluator', label: 'Criteria evaluator', sublabel: 'MET/NOT_MET/UNKNOWN', zone: 'agent', since: 4 },
  { id: 'agent1', label: 'Single LLM call', sublabel: 'v0: draft the packet', zone: 'agent', since: 1, removedAt: 4 },

  // Knowledge
  { id: 'cache', label: 'Policy cache', sublabel: 'hot criteria, TTL', zone: 'knowledge', since: 9 },
  { id: 'evidence', label: 'Evidence store', sublabel: 'facts + source spans', zone: 'knowledge', since: 3 },
  { id: 'rules', label: 'Coverage rules', sublabel: 'formulary, PA lists', zone: 'knowledge', since: 2 },
  { id: 'checklists', label: 'Checklists', sublabel: 'compiled per version', zone: 'knowledge', since: 4 },
  { id: 'policies', label: 'Policy corpus', sublabel: 'versioned payer policy', zone: 'knowledge', since: 4 },

  // Humans
  { id: 'router', label: 'Confidence router', sublabel: 'auto, review, escalate', zone: 'human', since: 6 },

  // Submission
  { id: 'workflow', label: 'Case workflow', sublabel: 'Temporal, one per case', zone: 'submission', since: 5 },
  { id: 'epa', label: 'ePA adapter', sublabel: 'NCPDP / FHIR network', zone: 'submission', since: 5 },
  { id: 'subsvc', label: 'Submission service', sublabel: 'idempotency, outbox', zone: 'submission', since: 5 },
  { id: 'portal', label: 'Portal agent', sublabel: 'browser, scripted+LLM', zone: 'submission', since: 5 },
  { id: 'manual', label: 'Manual submission', sublabel: 'staff re-key to portal', zone: 'submission', since: 1, removedAt: 5 },
  { id: 'fax', label: 'Fax adapter', sublabel: 'BAA fax API, receipts', zone: 'submission', since: 5 },

  // Payer
  { id: 'payer', label: 'Payer / PBM', sublabel: 'decision, pend, denial', zone: 'payer', since: 0 },

  // Platform
  { id: 'learn', label: 'Outcome loop', sublabel: 'denials feed evals', zone: 'platform', since: 10 },
  { id: 'goldset', label: 'Gold set', sublabel: 'cases + outcomes', zone: 'platform', since: 7 },
  { id: 'llmgw', label: 'LLM gateway', sublabel: 'BAA, tiers, budgets', zone: 'platform', since: 8 },
  { id: 'evalh', label: 'Eval harness', sublabel: 'offline + shadow runs', zone: 'platform', since: 7 },
  { id: 'tenant', label: 'Tenant config', sublabel: 'autonomy dial, limits', zone: 'platform', since: 9 },
  { id: 'audit', label: 'Audit log', sublabel: 'append-only events', zone: 'platform', since: 8 },
  { id: 'traces', label: 'Traces + metrics', sublabel: 'PHI-free, every step', zone: 'platform', since: 7 },

  // Humans
  { id: 'reviewui', label: 'Reviewer UI', sublabel: 'queue, citations, gate', zone: 'human', since: 1 },
  { id: 'workq', label: 'PA work queue', sublabel: 'specialists today', zone: 'human', since: 0, removedAt: 1 },

  // Submission
  { id: 'appeal', label: 'Appeal drafter', sublabel: 'denial to cited letter', zone: 'submission', since: 10 },
  { id: 'status', label: 'Status tracker', sublabel: 'poll, pend, denial', zone: 'submission', since: 5 },
];

export const edges = [
  // Stage 0: the manual world
  { from: 'ehr', to: 'workq', label: 'new orders', since: 0, removedAt: 1, style: 'human' },
  { from: 'workq', to: 'payer', label: 'forms, fax', since: 0, removedAt: 1, style: 'human' },

  // Stage 1: v0 skeleton
  { from: 'ehr', to: 'intake', label: 'order + chart', since: 1, style: 'async' },
  { from: 'intake', to: 'casestore', label: 'new case', since: 1, style: 'sync' },
  { from: 'casestore', to: 'agent1', label: 'case', since: 1, removedAt: 2, style: 'sync' },
  { from: 'agent1', to: 'reviewui', label: 'draft packet', since: 1, removedAt: 4, style: 'human' },
  { from: 'reviewui', to: 'manual', label: 'approve', since: 1, removedAt: 5, style: 'human' },
  { from: 'manual', to: 'payer', label: 'portal, fax', since: 1, removedAt: 5, style: 'human' },

  // Stage 2: coverage check
  { from: 'casestore', to: 'coverage', label: 'case', since: 2, style: 'sync' },
  { from: 'coverage', to: 'rules', label: 'lookup', since: 2, style: 'sync' },
  { from: 'coverage', to: 'agent1', label: 'PA needed', since: 2, removedAt: 3, style: 'sync' },

  // Stage 3: chart evidence
  { from: 'coverage', to: 'chart', label: 'pull chart', since: 3, style: 'sync' },
  { from: 'ehr', to: 'chart', label: 'FHIR', since: 3, style: 'sync' },
  { from: 'ehr', to: 'ocr', label: 'scans', since: 3, style: 'async' },
  { from: 'chart', to: 'index', label: 'notes, labs', since: 3, style: 'async' },
  { from: 'ocr', to: 'index', label: 'pages + spans', since: 3, style: 'async' },
  { from: 'index', to: 'extract', label: 'retrieve', since: 3, style: 'sync' },
  { from: 'extract', to: 'evidence', label: 'facts + cites', since: 3, style: 'sync' },
  { from: 'extract', to: 'verifier', label: 'check spans', since: 3, style: 'sync' },
  { from: 'evidence', to: 'agent1', label: 'cited facts', since: 3, removedAt: 4, style: 'sync' },

  // Stage 4: policy knowledge
  { from: 'policies', to: 'checklists', label: 'compile', since: 4, style: 'async' },
  { from: 'checklists', to: 'evaluator', label: 'criteria', since: 4, removedAt: 9, style: 'sync' },
  { from: 'evidence', to: 'evaluator', label: 'facts', since: 4, style: 'sync' },
  { from: 'evaluator', to: 'packet', label: 'verdicts', since: 4, style: 'sync' },
  { from: 'packet', to: 'reviewui', label: 'draft + gaps', since: 4, removedAt: 6, style: 'human' },

  // Stage 5: durable orchestration and submission
  { from: 'intake', to: 'workflow', label: 'start case', since: 5, removedAt: 9, style: 'async' },
  { from: 'reviewui', to: 'workflow', label: 'approved', since: 5, style: 'human' },
  { from: 'workflow', to: 'subsvc', label: 'submit step', since: 5, style: 'async' },
  { from: 'subsvc', to: 'epa', label: 'route', since: 5, style: 'async' },
  { from: 'subsvc', to: 'portal', label: 'route', since: 5, style: 'async' },
  { from: 'subsvc', to: 'fax', label: 'route', since: 5, style: 'async' },
  { from: 'epa', to: 'payer', label: 'ePA request', since: 5, style: 'sync' },
  { from: 'portal', to: 'payer', label: 'web forms', since: 5, style: 'sync' },
  { from: 'fax', to: 'payer', label: 'fax', since: 5, style: 'async' },
  { from: 'status', to: 'payer', label: 'poll status', since: 5, style: 'async' },
  { from: 'status', to: 'workflow', label: 'decision, pend', since: 5, style: 'async' },

  // Stage 6: human in the loop
  { from: 'packet', to: 'router', label: 'draft + scores', since: 6, style: 'sync' },
  { from: 'router', to: 'reviewui', label: 'needs review', since: 6, style: 'human' },
  { from: 'router', to: 'workflow', label: 'auto lane', since: 6, style: 'async' },

  // Stage 7: evaluation and observability
  { from: 'reviewui', to: 'goldset', label: 'edits, overrides', since: 7, style: 'async' },
  { from: 'status', to: 'goldset', label: 'outcomes', since: 7, removedAt: 10, style: 'async' },
  { from: 'goldset', to: 'evalh', label: 'cases', since: 7, style: 'sync' },
  { from: 'evalh', to: 'evaluator', label: 'replay', since: 7, style: 'async' },

  // Stage 8: safety and compliance boundary
  { from: 'extract', to: 'llmgw', label: 'prompts', since: 8, style: 'sync' },
  { from: 'evaluator', to: 'llmgw', label: 'leaf questions', since: 8, style: 'sync' },
  { from: 'llmgw', to: 'audit', label: 'who, what, why', since: 8, style: 'async' },
  { from: 'reviewui', to: 'audit', label: 'approvals', since: 8, style: 'async' },

  // Stage 9: scale and cost
  { from: 'intake', to: 'kafka', label: 'order events', since: 9, style: 'async' },
  { from: 'kafka', to: 'workflow', label: 'tenant topics', since: 9, style: 'async' },
  { from: 'checklists', to: 'cache', label: 'warm', since: 9, style: 'async' },
  { from: 'cache', to: 'evaluator', label: 'criteria', since: 9, style: 'sync' },
  { from: 'tenant', to: 'llmgw', label: 'budgets, tiers', since: 9, style: 'async' },

  // Stage 10: appeals and learning loop
  { from: 'status', to: 'appeal', label: 'denial reason', since: 10, style: 'async' },
  { from: 'appeal', to: 'reviewui', label: 'appeal draft', since: 10, style: 'human' },
  { from: 'status', to: 'learn', label: 'outcomes', since: 10, style: 'async' },
  { from: 'learn', to: 'goldset', label: 'new cases', since: 10, style: 'async' },
  { from: 'learn', to: 'policies', label: 'policy gaps', since: 10, style: 'async' },
];

export const stages = [
  {
    n: 0, title: 'Problem framing: who is involved',
    why: 'Forced by the opening questions: who is the user, and who is accountable? Before any box, name the actors. A prescriber writes an order in the EHR (electronic health record), a PA specialist or pharmacist works it from a queue, and the payer (insurer) decides. Today this is entirely manual, and that is the baseline to beat.',
    added: ['ehr', 'workq', 'payer'],
  },
  {
    n: 1, title: 'v0 skeleton: one LLM call, human submits',
    why: 'Forced by "draw a v0 you could ship in a month, safely". Ship the smallest end-to-end loop: an order event creates a case, one LLM call drafts a packet, a person reviews it and submits by hand. It is cheap, it produces real logged cases, and it makes every later stage a measured upgrade.',
    added: ['intake', 'casestore', 'agent1', 'reviewui', 'manual'],
    changed: 'The manual PA work queue gives way to a reviewer UI fed by cases. Staff now re-key an approved draft into the payer channel instead of building the packet from scratch.',
  },
  {
    n: 2, title: 'Coverage check: does this even need PA?',
    why: 'Forced by "what goes wrong first with v0?". Many orders need no authorization. Skipping them early saves the most work and avoids the costly wrong guess. The answer comes from rules about benefit, formulary and payer lists, with "unknown" as a first-class result.',
    added: ['coverage', 'rules'],
    changed: 'Nothing is removed, but the case store no longer feeds the single LLM call directly: cases pass through the coverage check first, so the LLM only sees cases that need PA.',
  },
  {
    n: 3, title: 'Chart evidence with citations',
    why: 'Forced by "a chart can be 300 pages and partly faxed: how do you retrieve evidence reliably?". The real input is a messy chart: coded data, free-text notes, and scanned or faxed pages. Read it through connectors and OCR, retrieve per question, and extract facts that each cite a source span so a human can check them.',
    added: ['chart', 'ocr', 'index', 'evidence', 'extract', 'verifier'],
    changed: 'The coverage check no longer feeds the single LLM call directly; it triggers the chart pull instead, and the LLM receives cited facts from the evidence store, not the raw chart.',
  },
  {
    n: 4, title: 'Policy knowledge: criteria as checklists',
    why: 'Forced by "how does it decide the evidence satisfies the payer\'s policy?" and by "a policy changed yesterday". Payer policies are long documents that change. Version them, compile each into a checklist of atomic criteria, and evaluate the checklist in plain code over the extracted facts. The LLM only answers small leaf questions; MET, NOT_MET and UNKNOWN are first-class results.',
    added: ['policies', 'checklists', 'evaluator', 'packet'],
    changed: 'The single LLM call is replaced by the extractor (stage 3), the deterministic criteria evaluator and the packet builder. Approval logic is testable code rather than one prompt, and the packet builder, not the LLM, feeds the reviewer UI.',
  },
  {
    n: 5, title: 'Durable orchestration and submission',
    why: 'Forced by "a case lives for days: what runs it, and what stops a double submission?". The case waits on humans and payers, retries, and must never be submitted twice. A workflow engine owns the state and timers, and per-channel adapters (ePA network, portal, fax) submit with idempotency keys.',
    added: ['workflow', 'subsvc', 'epa', 'portal', 'fax', 'status'],
    changed: 'Manual submission is replaced by adapters behind one idempotent service. Status polling and pend (request for information) handling now live in the workflow, and reviewer approvals reach it as signals.',
  },
  {
    n: 6, title: 'Human in the loop that stays meaningful',
    why: 'Forced by "where does the human fit, and how do you keep review meaningful?". A pharmacist approves before anything is submitted. A confidence router decides which cases need a deep review, which are routine, and which escalate, and reviewer edits become training signal.',
    added: ['router'],
    changed: 'The packet builder no longer feeds the reviewer UI directly; the confidence router sits between them and can open an auto lane only if the tenant policy allows it.',
  },
  {
    n: 7, title: 'Evaluation and observability',
    why: 'Forced by "how do you know it works, and that a change did not make it worse?". Without a gold set, every change is a guess. Build it from historical cases and outcomes, replay changes offline, run new versions in shadow mode, and trace each case without leaking patient data.',
    added: ['goldset', 'evalh', 'traces'],
    changed: 'Nothing removed. The evaluation platform sits beside the pipeline: reviewer edits and outcomes feed the gold set, and the harness replays the evaluator against it.',
  },
  {
    n: 8, title: 'Safety and compliance boundary',
    why: 'Forced by "where is your PHI boundary, and what can the model see?". All model traffic goes through one gateway under a business associate agreement (BAA, the HIPAA contract for vendors that touch patient data), with allowed models, budgets, redaction and an append-only audit log. Documents are data, never instructions.',
    added: ['llmgw', 'audit'],
    changed: 'Direct model calls from the extractor and evaluator are replaced by calls through the LLM gateway, which also records who called what in the audit log.',
  },
  {
    n: 9, title: 'Scale and cost',
    why: 'Forced by "suppose we onboard fifty health systems: what changes?" and "model spend is ten times budget". The load is workflow throughput, not requests per second, so the work is queueing, isolation and money: an event bus per tenant, small models for triage and large ones for reasoning, cached policy criteria, and per-tenant limits.',
    added: ['tenant', 'kafka', 'cache'],
    changed: 'Order events now flow through the event bus instead of a direct call into the workflow, and the evaluator reads criteria from the policy cache instead of the checklist store. Tenant config sets autonomy, caps and budgets.',
  },
  {
    n: 10, title: 'Appeals and the learning loop',
    why: 'Forced by "the payer denies the request: what now, and how does the system get better?". A denial is not the end. Parse the reason, draft a cited appeal for a human to sign, and feed every outcome back into the gold set and the policy corpus so the system improves.',
    added: ['appeal', 'learn'],
    changed: 'Outcomes no longer go straight from the status tracker to the gold set; they pass through the outcome loop, so denials can also trigger policy and checklist fixes.',
  },
];
