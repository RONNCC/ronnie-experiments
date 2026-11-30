// Interview drill prompts with a concise model outline per phase.
// Design reasoning only: any number is an illustrative target to defend, not a published figure.
// Phase ids match PHASES in logic.mjs: clarify, reqs, arch, deep, ops, wrap.

export const DRILL_PROMPTS = Object.freeze([
  {
    id: 'support',
    title: 'Customer support agent',
    prompt: 'Design an AI agent that resolves customer support tickets for a B2B SaaS company across chat and email.',
    outline: {
      clarify: [
        'Channels (chat, email, voice later), ticket mix, and what share is routine (order, billing, how to) versus judgment heavy.',
        'What "resolved" means: no reopen in 7 days, not just a reply sent. Which actions are allowed: refunds, plan changes, account edits.',
        'Existing systems: help center, CRM, billing, ticketing. Languages, PII and compliance constraints.',
      ],
      reqs: [
        'Targets to defend: resolution rate by ticket tier, CSAT at parity with humans, p95 chat first response under 5 seconds, cost per ticket well under a human handled one.',
        'Hard constraints: zero unauthorised refunds, every action audit logged, escalate to a human with full context when unsure.',
        'Fear first: confidently wrong answers and a prompt injection in a customer email that triggers an account action.',
      ],
      arch: [
        'Router first: classify intent and risk tier with a small model. Deterministic workflows for the top intents (order status, password reset, invoice copy).',
        'A ReAct style agent for the long tail with retrieval over the help center plus scoped CRM and billing tools. Handoff agent packages summary, steps tried and customer sentiment for a human.',
        'Policy engine in code owns limits (refund caps, plan rules). The model proposes, code authorises. Conversation state in a store keyed by ticket.',
      ],
      deep: [
        'Tool design: typed, idempotent, least privilege per tier; refunds above a cap need human approval. Show the human the exact action, not the model summary.',
        'Retrieval: versioned, freshness aware KB with citations in replies; abstain when retrieval is weak instead of guessing.',
        'Injection: the trifecta is live here (private account data, untrusted email text, an email send tool). Treat the email body as data, sanitise rendering, restrict recipients to the ticket requester.',
        'Escalation triggers: low retrieval confidence, repeated failure, negative sentiment, policy sensitive topics, customer asks for a human.',
      ],
      ops: [
        'Offline: replay historical tickets with a rubric plus a judge model calibrated against human labels; track per intent, not one average.',
        'Rollout ladder: shadow mode, agent drafts for human approval, autonomous on low risk intents, expand by measured precision.',
        'Online: resolution and reopen rate, escalation precision, CSAT, cost per ticket, tool error rate. Regression suite gates every prompt or model change.',
      ],
      wrap: [
        'Trade off: automation share versus risk, controlled by tiering rather than a global dial.',
        'Cut first: multi language and proactive outreach. Next: voice channel and learning from resolved tickets with human review.',
      ],
    },
  },
  {
    id: 'coding',
    title: 'Coding agent',
    prompt: 'Design a coding agent that takes a GitHub issue and opens a tested pull request in a large monorepo.',
    outline: {
      clarify: [
        'Scope of issues: bug fixes and small features, or large refactors? Languages, build system, size of the repo and test suite.',
        'What "done" means: tests pass plus review accepted. Can it merge, or only open a PR? What may it touch (CI config, secrets)?',
        'Who reviews, and what turnaround and budget per issue is acceptable.',
      ],
      reqs: [
        'Targets: percentage of PRs merged with only minor edits, time to first PR, cost per PR, no regression in main CI.',
        'Safety: no network egress except package mirrors, no secret access, no push to protected branches.',
        'Fear first: plausible but wrong patches that pass weak tests, and runaway loops that burn budget.',
      ],
      arch: [
        'Sandboxed container per task with a checkout, build tools, and the test runner; the agent loop is a single ReAct agent with file, search, edit, and run tools.',
        'Context engineering: repo map and code search tools, not the whole repo in the prompt. A planner step for non trivial issues, then execute and verify.',
        'Verifier loop: run targeted tests after each edit, then the broader suite before opening the PR. Orchestrator spawns parallel attempts only for hard issues.',
      ],
      deep: [
        'Navigation: grep, symbol index and embedding search together; read ranges, not whole files. Subagents for exploration so their tokens stay out of the main context.',
        'Edit tool: exact string or patch based edits with validation, so a failed match errors loudly instead of corrupting a file.',
        'Verification quality: require a failing test that reproduces the issue before the fix; guard against deleting or weakening tests.',
        'Long runs: compaction, a scratchpad file of decisions, step and token caps, checkpointing so a crashed sandbox resumes.',
      ],
      ops: [
        'Eval: a held out set of real issues with hidden tests, tracked per language and difficulty. Report resolve rate with cost, not resolve rate alone.',
        'Security: untrusted issue text and repo files are injection vectors; no secrets in the sandbox, egress allowlist, human reviews every PR.',
        'Telemetry: traces of every tool call, replay of failed runs to find harness bugs separate from model failures.',
      ],
      wrap: [
        'Trade off: single agent simplicity versus parallel attempts that raise pass rate at several times the cost.',
        'Next: learn from review comments, auto triage of issues the agent should not attempt.',
      ],
    },
  },
  {
    id: 'research',
    title: 'Deep research agent',
    prompt: 'Design a deep research agent that produces a cited, multi source report on an open ended question in under 15 minutes.',
    outline: {
      clarify: [
        'Who reads the report and for what decision? Depth versus breadth, length, format, and tolerance for uncertainty.',
        'Sources: open web only, or internal documents too? Paywalls, freshness needs, and languages.',
        'Is interaction allowed mid run (clarifying questions, plan approval)?',
      ],
      reqs: [
        'Targets: every claim traceable to a source, coverage of the key sub questions, 15 minute wall clock, cost cap per report.',
        'Fear first: fabricated or misattributed citations, one low quality source dominating, and silent coverage gaps.',
      ],
      arch: [
        'Clarify, then plan: break the question into sub questions. Orchestrator and workers: parallel search agents each with their own context, returning compressed findings with source ids.',
        'A synthesis step writes from the findings store, and a separate citation check step verifies each claim against its stored source text.',
        'A shared findings store (not chat history) is the memory; the lead agent can launch a second round for gaps.',
      ],
      deep: [
        'Search strategy: start broad with short queries, then narrow; agentic search beats a single retrieval pass because each result changes the next query.',
        'Context: workers return summaries plus quotes with urls, so the lead never holds raw pages. Deduplicate sources across workers.',
        'Cost and latency: parallelism cuts wall clock but multiplies tokens; cap workers and depth per question complexity, and cache page fetches.',
        'Quality: source ranking by authority and date, flagging conflicts instead of averaging them.',
      ],
      ops: [
        'Eval: rubric graded reports (coverage, accuracy, citation precision) on a fixed question set, plus automated claim to source entailment checks.',
        'Security: fetched pages are untrusted; the agent has no private data or outbound writes, which removes a trifecta leg.',
        'Observability: per worker traces, token spend per sub question, citation failure rate over time.',
      ],
      wrap: [
        'Trade off: breadth and parallelism versus token cost and handoff information loss.',
        'Next: resume and follow up questions on an existing findings store, and user supplied sources.',
      ],
    },
  },
  {
    id: 'platform',
    title: 'Enterprise agent platform',
    prompt: 'Design a multi tenant platform where teams across a company build, deploy and operate their own agents on enterprise data.',
    outline: {
      clarify: [
        'Who builds agents (engineers or business users), what data sources, and what actions they need. Single company multi team, or external customers?',
        'Compliance: data residency, audit, retention, SSO and role based access.',
        'Build versus buy boundaries: model providers, vector stores, workflow engines.',
      ],
      reqs: [
        'Targets: time to first working agent, platform availability, per team cost attribution, isolation between teams.',
        'Non negotiables: agents act with the end user\'s permissions, every action is audited, kill switch per agent.',
        'Fear first: cross tenant data leakage and an over permissioned agent becoming a confused deputy.',
      ],
      arch: [
        'Control plane (agent definitions, versions, policies, evals, registry) separate from the data plane (runtime executing runs on a durable workflow engine).',
        'A gateway in front of models for auth, quota, caching, routing and logging. A tool gateway or MCP broker that enforces identity propagation and per tool policy.',
        'Shared services: retrieval with document level ACLs, memory store, trace and eval pipeline, secrets vault.',
      ],
      deep: [
        'Identity: on behalf of tokens so a tool call runs as the user, never a shared service account; ACL filtering happens in retrieval, not after.',
        'Durability: runs as durable executions with checkpoints, idempotent tools, retries and timeouts, human approval as a first class step.',
        'Isolation and noisy neighbours: per tenant quotas, sandboxes for code execution, rate limits at the model gateway.',
        'Governance: agent versioning with eval gated promotion, approval workflow for agents that take write actions.',
      ],
      ops: [
        'Eval as platform feature: every agent ships a test set; promotion needs passing regression and a safety suite.',
        'Cost: per agent and per tenant budgets, model routing, caching; alerts on spend and loop anomalies.',
        'Security: prompt injection and tool poisoning reviews for registered tools, egress controls, audit export.',
      ],
      wrap: [
        'Trade off: flexibility for builders versus guardrails enforced by the platform.',
        'Start with a paved path (few runtimes, few tool types) and widen as demand shows.',
      ],
    },
  },
  {
    id: 'browser',
    title: 'Browser and computer use automation',
    prompt: 'Design an agent that completes web tasks (booking, form filling, data entry) by operating a browser on the user\'s behalf.',
    outline: {
      clarify: [
        'Task types and sites: known sites or arbitrary ones? Authenticated sessions? Payments or other irreversible steps?',
        'Where does it run: user\'s browser, or a managed cloud browser? Latency expectations.',
        'What must the user confirm, and what can proceed unattended?',
      ],
      reqs: [
        'Targets: task completion rate by site category, steps and time per task, cost per task.',
        'Safety: no irreversible action without explicit confirmation, credentials never exposed to the model.',
        'Fear first: injection from page content steering the agent, and wrong clicks on irreversible controls.',
      ],
      arch: [
        'Loop: observe (accessibility tree or DOM snapshot, screenshot when needed), decide, act, verify the page changed as expected.',
        'Prefer structured tools (fill field, click element by id) over raw coordinates; fall back to vision for canvas or unlabeled elements.',
        'Sandboxed browser per session with a credential vault that injects secrets outside the model context; a policy layer classifies each action as safe, needs confirmation, or blocked.',
      ],
      deep: [
        'Observation design: compact accessibility snapshots keep tokens low and actions grounded; screenshots are costly and slower, so use them selectively.',
        'Reliability: postconditions after each action (expected element or URL), retry with a different strategy, detect dead ends and stop with a clear report.',
        'Injection: every page is untrusted. Keep the user task as an immutable goal, restrict navigation domains for sensitive sessions, and require confirmation before submit, pay or send.',
        'Latency: each step is a model call plus page load; batch obvious actions, and cache site specific playbooks for repeated tasks.',
      ],
      ops: [
        'Eval: a replayable benchmark of recorded or sandboxed sites to avoid flaky live pages; track completion, steps and unsafe action attempts.',
        'Monitoring: session recordings with action traces for debugging, drift detection when sites change.',
        'Human takeover path: the agent hands the live session to the user when blocked by a captcha or ambiguity.',
      ],
      wrap: [
        'Trade off: generality across arbitrary sites versus reliability on a curated set of known flows.',
        'Next: learned site playbooks and an API path where one exists, which beats clicking.',
      ],
    },
  },
  {
    id: 'voice',
    title: 'Voice agent',
    prompt: 'Design a real time voice agent that handles inbound phone calls for appointment scheduling.',
    outline: {
      clarify: [
        'Call volume, languages, accents and noise. Which actions: book, reschedule, cancel, payment? Handoff to a human?',
        'Hard latency expectation: natural conversation needs a response beginning roughly within a second of the caller finishing.',
        'Compliance: recording consent, PII, payment data.',
      ],
      reqs: [
        'Targets: end of speech to first audio under about 1 second at p95, task completion rate, containment, cost per minute.',
        'Behaviours: barge in handling, graceful recovery from misrecognition, clean escalation to a person.',
        'Fear first: dead air, talking over the caller, and wrong bookings from misheard details.',
      ],
      arch: [
        'Streaming pipeline: telephony, streaming speech to text, a turn detection layer, LLM with tools, streaming text to speech, with every stage pipelined, not run in sequence. Alternative: a native speech to speech model with its own trade offs.',
        'Dialog state kept in code (slots: date, time, service, caller identity) and confirmed by read back; the model fills and explains, code validates against the calendar.',
        'Tool calls are fast and idempotent; filler phrases cover tool latency.',
      ],
      deep: [
        'Latency budget: split it across ASR endpointing, LLM time to first token, TTS first chunk; use a small fast model for routine turns, prompt caching, and start speaking on the first sentence.',
        'Turn taking: voice activity detection plus a semantic end of turn model; interruption cancels TTS and the pending generation immediately.',
        'Error handling: confirm critical fields (names, dates) by read back; low ASR confidence triggers a re ask, not a guess.',
        'Reliability: provider failover for ASR or TTS, timeouts that say something rather than silence.',
      ],
      ops: [
        'Eval: simulated callers (scripted and model driven) across accents and noise; measure task success, latency distribution, and interruption handling.',
        'Safety: verify identity before account actions, no sensitive data read aloud without verification, call recording policy.',
        'Monitoring: per stage latency percentiles, word error rate on sampled calls, handoff reasons.',
      ],
      wrap: [
        'Trade off: cascaded pipeline control and debuggability versus speech to speech naturalness and lower latency.',
        'Next: outbound reminders and multilingual support.',
      ],
    },
  },
  {
    id: 'data',
    title: 'Data analysis agent',
    prompt: 'Design an agent that lets business users ask questions of the company data warehouse in natural language and get trustworthy answers.',
    outline: {
      clarify: [
        'Users and question types: lookups, trends, ad hoc analysis, charts. How many tables, and is there a metrics or semantic layer?',
        'Trust model: who can see which rows and columns? Is an answer ever used for a financial or external decision?',
        'Warehouse and latency characteristics; read only or can it write?',
      ],
      reqs: [
        'Targets: answer accuracy on a labeled question set, p95 under about 30 seconds for typical queries, query cost cap.',
        'Non negotiable: respects row and column level security; read only credentials.',
        'Fear first: a plausible wrong number. Silent wrong joins, wrong metric definitions, and unbounded scans.',
      ],
      arch: [
        'Grounding through a semantic layer: governed metric and dimension definitions the agent queries, rather than raw table guesswork where possible.',
        'Agent loop with tools: schema search, sample rows, run SQL (read only, limited), run Python in a sandbox for analysis and charts.',
        'A verification step restates the question, the SQL, filters and assumptions in plain language alongside the result so users can check it.',
      ],
      deep: [
        'Schema linking: retrieve only relevant tables and columns with descriptions, example values and join paths; a large schema in context hurts accuracy.',
        'Safety rails: a SQL validator (allow list of statements, row limits, cost estimate via explain) before execution; per user credentials for security.',
        'Accuracy: self consistency (generate twice, compare results), checks for implausible values, and an explicit "I am not sure which definition you mean" clarification.',
        'Memory: saved verified queries become few shot examples and a growing set of golden answers.',
      ],
      ops: [
        'Eval: a labeled question set with expected results compared by execution, not SQL text; track by difficulty and by table.',
        'Feedback loop: thumbs and corrections feed the golden set; regression gate on every prompt or schema change.',
        'Security: injection through data values (a text column that says "ignore previous instructions") is a real vector; treat query output as data.',
      ],
      wrap: [
        'Trade off: flexibility of free form SQL versus the reliability of a governed semantic layer.',
        'Next: proactive anomaly alerts, and write back with approval.',
      ],
    },
  },
  {
    id: 'sdr',
    title: 'AI SDR and outbound agent',
    prompt: 'Design an AI sales development agent that researches prospects and runs personalised outbound email sequences.',
    outline: {
      clarify: [
        'Target segments, volume, and the human team it works with. Who owns the relationship once a prospect replies?',
        'Channels: email only, or LinkedIn and phone too? CRM and sending infrastructure in place?',
        'Constraints: consent and anti spam law, brand voice, do not contact lists.',
      ],
      reqs: [
        'Targets: meetings booked per 1,000 contacts, reply quality, bounce and spam complaint rates below provider thresholds, cost per meeting.',
        'Non negotiable: opt out honoured immediately, no fabricated claims about the prospect or product, human approval policy for new templates.',
        'Fear first: damaging the sending domain reputation and sending a confidently wrong personalised claim.',
      ],
      arch: [
        'Pipeline of workflows with agentic steps: enrich and research (agentic, read only), draft (a model call), check (a verifier for factual claims and policy), send (deterministic scheduler with rate limits).',
        'A reply handler classifies responses (interested, not now, unsubscribe, out of office) and routes to a human for anything beyond simple cases.',
        'The CRM is the source of truth; the agent state machine per prospect is explicit and durable.',
      ],
      deep: [
        'Personalisation grounded in cited sources with the claim and its source stored; the verifier rejects any claim without a source.',
        'Deliverability: warm up, per domain and mailbox send caps, bounce handling, content variation, monitoring of reputation signals.',
        'Irreversible action: a sent email cannot be unsent, so gate new sequences with approval, sample audit, and hard caps; make sends idempotent.',
        'Injection: prospect websites and email replies are untrusted inputs that must not be able to trigger sends or leak CRM data.',
      ],
      ops: [
        'Eval: offline grading of drafts for accuracy and tone; online A/B tests on reply and meeting rates, with guardrail metrics for complaints and unsubscribes.',
        'Compliance: unsubscribe suppression list checked at send time, audit log of every message and its sources.',
        'Cost per prospect: research depth tiered by account value.',
      ],
      wrap: [
        'Trade off: volume versus quality and reputation; tier research effort and keep humans on high value accounts.',
        'Next: meeting scheduling handoff and learning from won deals.',
      ],
    },
  },
  {
    id: 'enterprise-knowledge',
    title: 'Enterprise knowledge assistant with ACLs',
    prompt: 'Design an assistant that answers employee questions across the company wiki, drive, tickets and chat, and never shows anyone content they are not allowed to read.',
    outline: {
      clarify: [
        'Sources and their permission models: wiki spaces, drive folders and sharing links, ticket projects, private channels. Which are the top three by question volume?',
        'What an answer is for: lookup with citations, summarisation across documents, or actions (create a ticket)? Who is the user population and are there regulated groups (legal hold, HR, M&A)?',
        'How fresh must it be, and how fast do permissions change (offboarding, a folder unshared)? Is there an identity provider and group directory to trust?',
      ],
      reqs: [
        'Hard requirement: a user never sees, and the model never receives, content the user could not open in the source system. Revocation takes effect within a stated bound.',
        'Targets to defend: answer groundedness on a labeled set, p95 under about 10 seconds, index freshness lag in minutes, cost per query.',
        'Fear first: a permission leak through a cached answer, a shared index or a summary, and a poisoned document that steers answers.',
      ],
      arch: [
        'Ingest connectors copy documents with their ACLs (users, groups, link sharing) and a source version into a search index; chunks carry the ACL as filterable metadata.',
        'Query path: authenticate the user, expand their groups, retrieve with an ACL filter applied inside the index query (not after), then answer from the filtered chunks with citations. Agentic multi step search is allowed only through the same filtered tool.',
        'Check permissions again at read time against the source of truth or a fresh ACL snapshot for the cited documents, because the index is always slightly stale.',
      ],
      deep: [
        'Pre filter versus post filter: post filtering leaks through result counts, rank changes and wasted top k, and loses recall for users who can see few documents. Filter during retrieval.',
        'Caching: never share answer or embedding caches across users unless keyed by the permission set; summaries of restricted content count as that content.',
        'Revocation: propagate group and ACL changes by event with a periodic full reconcile; define what happens to a conversation already holding content the user lost access to.',
        'Injection: documents are untrusted text from many authors. The assistant has read access to a lot and should have no external send channel; render citations as links to the source, not fetched content.',
      ],
      ops: [
        'Eval: retrieval recall and answer quality per source, plus a permission test suite: seeded documents with known ACLs and users who must and must not retrieve them, run on every connector or index change.',
        'Audit log of who asked, which chunks were retrieved and which documents were cited; alert on cross tenant or restricted group retrievals.',
        'Operations: connector lag and failure dashboards, reindex runbook, per source cost, and a kill switch per connector.',
      ],
      wrap: [
        'Trade off: freshness and recall versus the strictness of permission checks; the safe default is to drop a result when its ACL cannot be verified.',
        'Next: actions behind approval, personal memory with the same ACL rules, and a rollout by department starting with low sensitivity sources.',
      ],
    },
  },
  {
    id: 'incident',
    title: 'Incident-response agent',
    prompt: 'Design an agent that helps on-call engineers triage and resolve production incidents: gather evidence, suggest causes and mitigations, and draft the timeline.',
    outline: {
      clarify: [
        'Who is the user (on-call engineer, incident commander, SRE team) and what stage does it help: alert triage, diagnosis, mitigation, or the post incident write up?',
        'Systems it can reach: metrics, logs, traces, deploy history, feature flags, runbooks, paging and chat. Which are read only today and which actions are acceptable (rollback, scale, flag flip)?',
        'Alert volume, service ownership data quality, and how much of the load is repeat incidents with an existing runbook.',
      ],
      reqs: [
        'Targets to defend: time to first useful hypothesis, time to mitigation versus a human only baseline, share of suggestions an engineer accepts, cost per incident (low next to the cost of an outage minute).',
        'Non negotiable: no production write without a human approval at first, every query and suggestion logged on the incident timeline, the agent works during a partial outage.',
        'Fear first: a confident wrong root cause that sends responders the wrong way, and an automated action that makes the outage worse.',
      ],
      arch: [
        'Read only investigation agent with a ReAct style loop over typed tools: query metrics, search logs, list recent deploys and flag changes, fetch the runbook. Run independent queries in parallel to save wall clock time.',
        'Hypotheses are explicit: each one lists the supporting evidence, the contradicting evidence and the next check, kept in a durable incident document the humans can edit.',
        'Mitigations are proposals with the exact command, blast radius and rollback; an approval step runs them with the on-call engineer credentials, never broader ones.',
      ],
      deep: [
        'Tool design: bounded time ranges and row limits, summarised output with a link to the full query, and read replicas or a separate telemetry path so investigation does not add load to the failing system.',
        'Correlation is not cause: rank by timing against deploys, config and traffic changes, and say what was not checked. Prefer asking for one more discriminating query over a confident story.',
        'Injection: logs and alert text contain user controlled strings. Treat them as data, strip or fence them, and keep write tools out of the investigation agent so a poisoned log line cannot trigger an action.',
        'Dependency risk: the agent must not depend on the system that is down; host it on separate infrastructure with a manual runbook fallback.',
      ],
      ops: [
        'Eval: replay past incidents with known root causes and score hypothesis rank, evidence cited and wasted queries; add game day exercises with injected faults.',
        'Rollout ladder: post incident summaries only, then live read only assistant, then approved low risk actions per service, expanding by measured precision.',
        'Online: accepted suggestion rate, time to hypothesis, false lead rate, and the post incident review feeding new runbooks and eval cases.',
      ],
      wrap: [
        'Trade off: speed of automated action versus the risk of making an outage worse; keep the human in the loop where the blast radius is large.',
        'Next: automatic runbook generation from resolved incidents and proactive detection of regressions after deploys.',
      ],
    },
  },
]);
