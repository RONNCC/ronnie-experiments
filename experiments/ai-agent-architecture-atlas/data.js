/* AI Agent Architecture Atlas — data
   Evidence labels used throughout:
     PUBLIC   — vendor docs, blogs, system cards, papers, press, or open-source code (linked per entry)
     INFERRED — plausible reconstruction of unpublished internals; never a claim about private systems
     DESIGN   — an original worked design grounded in public regulation, standards and vendor patterns
   Diagrams are inline SVG strings using the page's blueprint CSS classes. */
window.ATLAS = (function () {
  'use strict';

  const COMPONENTS = [
    { n: '01', name: 'Orchestrator / control loop', text: 'The deterministic skeleton: a plan–act–observe–verify loop with budgets, retries, timeouts and stop conditions. The model decides inside the loop; the loop decides when to stop.' },
    { n: '02', name: 'Planner', text: 'Either explicit (a plan artifact, todo list, journey DSL) or emergent (ReAct). Explicit plans trade flexibility for inspectability and checkpointing — critical for long-running or audited work.' },
    { n: '03', name: 'Model(s)', text: 'One frontier model, or a constellation: fast classifiers for routing, a strong model for reasoning, fine-tunes for tone or extraction. Routing is a cost/latency/quality decision, not a taste decision.' },
    { n: '04', name: 'Context assembler', text: 'What the model sees each turn: system prompt, retrieved docs, memory digest, tool schemas, conversation state. “Context engineering” = everything needed, nothing more.' },
    { n: '05', name: 'Tools & actions', text: 'Typed contracts with idempotent retries and explicit error semantics. The only path to side effects — which makes the tool layer the enforcement point for safety.' },
    { n: '06', name: 'Retrieval (RAG)', text: 'Hybrid lexical+vector search → cross-encoder rerank → grounded generation with citations. Permissions must be enforced at query time, not filter-after-the-fact.' },
    { n: '07', name: 'Memory', text: 'Session (this conversation), profile (durable facts), episodic/vector (past cases). Separated by lifetime and sensitivity; memory writes are themselves policy-guarded tools.' },
    { n: '08', name: 'Guardrails & policy', text: 'Classifiers and code, not prompts: injection detection, topic fences, spend limits, action-tiering, PII/PHI redaction. Runs before the model and before the tool.' },
    { n: '09', name: 'Human-in-the-loop', text: 'Approvals for risky actions, takeover for credentials/CAPTCHAs, escalation with full context, and re-entry rules for when the human finishes.' },
    { n: '10', name: 'Evals & observability', text: 'Traces, tool-call ledgers, policy-decision logs; simulation ×N, golden sets, replay of historical traces, canary rollouts. The feedback path that makes the loop learnable.' }
  ];

  const ENTRIES = [
    /* ============ 01 · SUPPORT — SIERRA ============ */
    {
      id: 'sierra',
      num: '01',
      name: 'Sierra — Agent OS',
      maker: 'Sierra · founded by Bret Taylor & Clay Bavor',
      category: 'support',
      catLabel: 'Customer support',
      tldr: 'Enterprise customer-experience agents built as a “constellation of models” behind an Agent OS: journeys compiled from a no-code DSL, goals-and-guardrails control, voice-first delivery, and simulation-gated releases.',
      chips: {
        autonomy: 'High autonomy inside journey constraints',
        model: 'Constellation, ~10–15 model calls per turn (public)',
        deploy: 'Enterprise SaaS · voice, chat, email · ~60 languages'
      },
      table: {
        autonomy: 'High, bounded by journeys',
        tools: 'Order/billing/CRM APIs · payments (PCI DSS L1) · auth & KYC',
        memory: 'Cross-channel conversation context; one thread per customer',
        guardrails: 'Goals & guardrails paradigm · supervisor models · journey constraints · payment limits',
        hitl: 'Live transfer with full context; approvals for sensitive ops; takeover',
        evals: 'Scenario simulations ×5–15 (user/agent/judge) · pre-release gates + continuous QA'
      },
      diagram: `<svg viewBox="0 0 760 440" role="img" aria-label="Sierra Agent OS architecture: channels feed an Agent OS orchestrator, which dispatches a constellation of models, constrained by supervisors, acting through tools into systems of record, gated for humans, with simulations underneath">
        <defs><marker id="ah-sierra" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="150" height="392" rx="12"></rect>
        <text class="lane-title" x="83" y="47" text-anchor="middle">CHANNELS</text>
        <rect class="lane" x="166" y="28" width="268" height="392" rx="12"></rect>
        <text class="lane-title" x="300" y="47" text-anchor="middle">AGENT OS</text>
        <rect class="lane" x="442" y="28" width="310" height="392" rx="12"></rect>
        <text class="lane-title" x="597" y="47" text-anchor="middle">POLICY · TOOLS · PEOPLE</text>

        <rect class="bx" x="24" y="70" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="92" text-anchor="middle">Voice / phone</text><text class="t-cap" x="83" y="109" text-anchor="middle">STT → LLM → TTS</text>
        <rect class="bx" x="24" y="136" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="158" text-anchor="middle">Chat &amp; web</text><text class="t-cap" x="83" y="175" text-anchor="middle">web · app · IVR</text>
        <rect class="bx" x="24" y="202" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="224" text-anchor="middle">Email &amp; SMS</text><text class="t-cap" x="83" y="241" text-anchor="middle">async threads</text>
        <rect class="bx" x="24" y="268" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="290" text-anchor="middle">Agent-assist</text><text class="t-cap" x="83" y="307" text-anchor="middle">co-pilot for humans</text>

        <rect class="bx-core" x="182" y="70" width="236" height="84" rx="10"></rect>
        <text class="t-title" x="300" y="94" text-anchor="middle">Agent OS</text><text class="t-cap" x="300" y="112" text-anchor="middle">orchestrator · routing &amp; budgets</text><text class="t-cap" x="300" y="127" text-anchor="middle">shared context across channels</text>
        <rect class="bx" x="182" y="166" width="236" height="76" rx="9"></rect>
        <text class="t-title" x="300" y="189" text-anchor="middle">Constellation of models</text><text class="t-cap" x="300" y="207" text-anchor="middle">frontier reasoning + task classifiers</text><text class="t-cap" x="300" y="222" text-anchor="middle">+ speculative execution · ~15 calls/turn</text>
        <rect class="bx" x="182" y="254" width="236" height="52" rx="9"></rect>
        <text class="t-title" x="300" y="276" text-anchor="middle">Journeys → Agent SDK</text><text class="t-cap" x="300" y="293" text-anchor="middle">no-code DSL, compiled to code</text>
        <rect class="bx-mem" x="182" y="318" width="236" height="48" rx="9"></rect>
        <text class="t-title" x="300" y="339" text-anchor="middle">Memory &amp; context</text><text class="t-cap" x="300" y="356" text-anchor="middle">one thread, every channel</text>

        <rect class="bx-guard" x="458" y="70" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="92" text-anchor="middle">Guardrails &amp; supervisors</text><text class="t-cap" x="597" y="109" text-anchor="middle">topic fences · spend limits · groundedness · tone</text>
        <rect class="bx-tool" x="458" y="136" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="158" text-anchor="middle">Tool &amp; API actions</text><text class="t-cap" x="597" y="175" text-anchor="middle">orders · billing · CRM · payments (PCI L1)</text>
        <rect class="bx-ext" x="458" y="202" width="278" height="48" rx="9"></rect>
        <text class="t-title" x="597" y="223" text-anchor="middle">Systems of record</text><text class="t-cap" x="597" y="240" text-anchor="middle">order mgmt · billing · help desk</text>
        <rect class="bx-guard" x="458" y="262" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="284" text-anchor="middle">Human transfer</text><text class="t-cap" x="597" y="301" text-anchor="middle">full transcript + suggested actions</text>
        <rect class="bx-obs" x="458" y="328" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="349" text-anchor="middle">Simulations ×N + QA</text><text class="t-cap" x="597" y="366" text-anchor="middle">gates releases; flags knowledge gaps</text>

        <line class="arrow" x1="142" y1="97" x2="182" y2="100" marker-end="url(#ah-sierra)"></line>
        <line class="arrow" x1="142" y1="163" x2="182" y2="118" marker-end="url(#ah-sierra)"></line>
        <line class="arrow" x1="142" y1="229" x2="182" y2="130" marker-end="url(#ah-sierra)"></line>
        <line class="arrow" x1="300" y1="154" x2="300" y2="166" marker-end="url(#ah-sierra)"></line>
        <line class="arrow" x1="418" y1="100" x2="458" y2="97" marker-end="url(#ah-sierra)"></line>
        <line class="arrow" x1="418" y1="210" x2="458" y2="172" marker-end="url(#ah-sierra)"></line>
        <line class="arrow" x1="597" y1="190" x2="597" y2="202" marker-end="url(#ah-sierra)"></line>
        <line class="arrow dashed" x1="418" y1="132" x2="458" y2="280" marker-end="url(#ah-sierra)"></line>
        <line class="arrow dashed" x1="300" y1="254" x2="300" y2="242" marker-end="url(#ah-sierra)"></line>
        <text class="t-tiny" x="424" y="215">escalate w/ context</text>
      </svg>`,
      diagramCaption: 'Fig. 1 — One conversation, many models, one thread. Supervisors constrain; tools act; humans receive context, not transcripts-of-chaos.',
      walkthrough: [
        'A customer calls about a <strong>missing package and a refund</strong>. STT ensembles transcribe in parallel; silence detection decides which transcript to trust — this is public Sierra design detail, not hand-waving.',
        'Agent OS resolves the caller (account match, recent orders) and opens <strong>one shared context thread</strong> that any channel could resume later.',
        'While listening, the constellation runs speculatively: a <strong>classifier</strong> recognizes “refund-request”, a <strong>retrieval</strong> pass pulls order status + refund policy, and a <strong>reasoning</strong> model drafts the response — in parallel, not in series.',
        'The journey definition (“modify order”) constrains the action space: refund under the auto-limit proceeds; above it, a supervisor model and then a <strong>human approval</strong> gate intervene.',
        'The agent calls the <strong>orders/billing API</strong> inside a PCI-scoped path (Sierra runs card handling at PCI DSS Level 1) and issues the refund; identity was verified earlier in the call.',
        'TTS speaks the confirmation; the caller interrupts (“actually, make it a replacement”). The agent pivots within the same thread; no state is lost.',
        'Full trace — transcripts, model calls, tool args, policy decisions — is logged. The conversation later feeds <strong>simulations</strong> and the knowledge-gap backlog that drives the next iteration.'
      ],
      decisions: [
        { decision: 'Goals & guardrails instead of decision trees', tradeoff: 'Electron-cloud behavior, not flowcharts: flexible across thousands of phrasings — but you must invest in supervisors, limits and simulations, because behavior is emergent, not enumerated.' },
        { decision: 'Constellation of models, not one model', tradeoff: '~10–15 specialized calls per turn buy latency, accuracy and vendor failover; they cost orchestration complexity, token spend and benchmarking infrastructure (e.g. Sierra’s MuBench for multilingual transcription).' },
        { decision: 'Journeys DSL compiled to an Agent SDK', tradeoff: 'Business users author intent; engineers keep typed, testable artifacts and git-style review. The DSL is the contract — anything not expressible in it silently doesn’t happen.' },
        { decision: 'Voice-first with 1–2 s turn budget', tradeoff: 'Parallel “thinking while listening” and speculative execution hide latency; it consumes more tokens per resolved call and forces aggressive speculation-hit engineering.' },
        { decision: 'Customer-specific tone fine-tunes only', tradeoff: 'Voice style transfers; customer data never does — Sierra keeps customer-trained weights customer-scoped to prevent cross-customer leakage.' },
        { decision: 'Supervisor models over prompt-only safety', tradeoff: 'A second model watching grounds claims and payments — added latency and cost, bought back by higher automation ceilings and enterprise sign-off.' }
      ],
      failures: [
        { mode: 'Latency >2 s on voice → caller assumes the line dropped', contain: 'Parallel speculative execution; ensemble STT; native voice-to-voice models only for simple, low-tool-call journeys.' },
        { mode: 'Transcription garbage on accents/silence (e.g. ~20% WER Hungarian)', contain: 'Ensemble transcription with silence detection and conditional trust; MuBench to pick providers per language.' },
        { mode: 'Refund/credit abuse or angry-customer manipulation', contain: 'Journey-encoded limits + supervisor check + PCI-scoped payment path; fuzzy signals (anger, churn risk) are inputs to policy, not the model’s discretion alone.' },
        { mode: 'Prompt injection via customer messages or knowledge articles', contain: 'Tool surface is journey-allow-listed; supervisors validate action vs. stated goal; injection detection filters input.' },
        { mode: 'Knowledge gaps → confidently thin answers', contain: 'Agent flags unresolved gaps; launches are scoped small; simulations and QA review prioritize the gap backlog.' },
        { mode: 'Provider degradation/outage at Black Friday scale', contain: 'Multi-homing across transcription/synthesis/LLM providers with health-based failover per language and customer.' }
      ],
      interview: {
        script: 'Sierra treats agent-building as compiling intent, not prompting a model. A no-code journey — the customer’s goal plus hard guardrails — compiles to a typed Agent SDK. At runtime, Agent OS orchestrates a constellation: classifiers route, frontier models reason, fine-tunes handle tone, speculative calls run while the caller is still talking. Every action passes supervisor models and journey policy — refunds, payments, PII — before touching systems of record through allow-listed APIs. Humans get live transfer with full context for edge cases. And releases are gated by simulations: a user-simulator, the agent, and a judge, run five to fifteen times per scenario, plus continuous production QA. So the design thesis is: flexibility of LLMs, reliability of compiled constraints.',
        followups: [
          { q: 'Why not just one frontier model for everything?', a: '<strong>Latency and blast radius.</strong> Voice needs sub-2-second turns, so classification, retrieval and reasoning run in parallel across specialized models. One model is a single point of failure and a single point of prompt injection. The constellation lets you swap a weak component without re-platforming the agent.' },
          { q: 'What exactly is a “journey” and why compile it to code?', a: 'A journey is the operations team’s declarative description of a goal — “help with a refund” — with prerequisites, allowed offers and escalation rules. Compiling to a typed SDK means the artifact is versioned, diffable, testable and enforceable in code; natural language alone can’t be your policy layer.' },
          { q: 'How do you know a journey is safe before it ships?', a: 'Simulation suites: persona-driven mock customers, the agent under test, and an evaluator model scoring against checklists — run 5–15 times per scenario to absorb nondeterminism. Then scoped launch (e.g. 5% of volume), rapid QA iteration, and continuous production monitoring with flagged-conversation review.' }
        ]
      },
      sources: [
        { label: 'Sierra on production voice agents & constellation (ZenML LLMOps database)', url: 'https://www.zenml.io/llmops-database/building-production-scale-voice-and-multi-modal-customer-experience-agents', kind: 'PUBLIC' },
        { label: 'Sierra — advanced testing, simulations ×N, three-agent evals (ZenML LLMOps)', url: 'https://www.zenml.io/llmops-database/building-production-ai-agents-with-advanced-testing-voice-architecture-and-multi-model-orchestration', kind: 'PUBLIC' },
        { label: 'Sierra Series F coverage — Agent OS, supervisors, model failover (Unite.AI, Nov 2026)', url: 'https://www.unite.ai/sierra-raises-1-75b-in-series-f-funding-at-30b-valuation/', kind: 'PUBLIC' },
        { label: 'Sierra product & platform — journeys, Agent OS (sierra.ai)', url: 'https://sierra.ai', kind: 'PUBLIC' },
        { label: 'Exact per-model routing, thresholds, service topology — vendor-private; reconstructed as INFERRED', url: '#', kind: 'INFERRED' }
      ]
    },

    /* ============ 02 · SUPPORT — DECAGON ============ */
    {
      id: 'decagon',
      num: '02',
      name: 'Decagon — AOP Agents',
      maker: 'Decagon · AOPs, Agent Engine & Watchtower',
      category: 'support',
      catLabel: 'Customer support',
      tldr: 'Agent Operating Procedures: plain-English SOPs compiled into executable logic, with validation steps enforced in code, an ecosystem of reviewing agents behind one brain, and Watchtower for always-on production QA.',
      chips: {
        autonomy: 'High for action-heavy support, policy-gated',
        model: 'Collection of coordinated LLMs (OpenAI, Anthropic, Cohere reported)',
        deploy: 'Enterprise · chat, email, voice, SMS · agent-assist copilot'
      },
      table: {
        autonomy: 'High, AOP-bounded',
        tools: 'Refund/credit/order/billing APIs · ticketing · CCaaS handoff',
        memory: 'Per-customer history + cross-channel context; QA feedback loop',
        guardrails: 'AOPs w/ code-level validation · hallucination & bad-actor filters · injection detection · escalation rules',
        hitl: 'Configurable routing (AI-then-human; sticky human) · agent-assist copilot · approval on sensitive steps',
        evals: 'Generated-persona simulations from real transcripts · regression replay · Watchtower live QA · A/B'
      },
      diagram: `<svg viewBox="0 0 760 440" role="img" aria-label="Decagon architecture: channels feed a unified agent brain built from an ecosystem of reviewing agents and AOPs compiled to code, with code-level guardrails, tool actions with case-by-case limits, Watchtower QA, and simulation gates">
        <defs><marker id="ah-decagon" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="150" height="392" rx="12"></rect>
        <text class="lane-title" x="83" y="47" text-anchor="middle">CHANNELS</text>
        <rect class="lane" x="166" y="28" width="268" height="392" rx="12"></rect>
        <text class="lane-title" x="300" y="47" text-anchor="middle">AGENT ENGINE</text>
        <rect class="lane" x="442" y="28" width="310" height="392" rx="12"></rect>
        <text class="lane-title" x="597" y="47" text-anchor="middle">GUARDRAILS · ACT · QA</text>

        <rect class="bx" x="24" y="70" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="92" text-anchor="middle">Chat</text><text class="t-cap" x="83" y="109" text-anchor="middle">web messenger</text>
        <rect class="bx" x="24" y="134" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="156" text-anchor="middle">Email</text><text class="t-cap" x="83" y="173" text-anchor="middle">async threads</text>
        <rect class="bx" x="24" y="198" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="220" text-anchor="middle">Voice</text><text class="t-cap" x="83" y="237" text-anchor="middle">phone · CCaaS</text>
        <rect class="bx" x="24" y="262" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="284" text-anchor="middle">SMS</text><text class="t-cap" x="83" y="301" text-anchor="middle">status + actions</text>

        <rect class="bx-core" x="182" y="70" width="236" height="76" rx="10"></rect>
        <text class="t-title" x="300" y="94" text-anchor="middle">Unified agent brain</text><text class="t-cap" x="300" y="112" text-anchor="middle">one surface · every channel</text><text class="t-cap" x="300" y="128" text-anchor="middle">shared memory + brand voice</text>
        <rect class="bx" x="182" y="158" width="236" height="64" rx="9"></rect>
        <text class="t-title" x="300" y="181" text-anchor="middle">AOPs</text><text class="t-cap" x="300" y="198" text-anchor="middle">natural-language SOPs compiled</text><text class="t-cap" x="300" y="212" text-anchor="middle">into structured, executable logic</text>
        <rect class="bx" x="182" y="234" width="236" height="52" rx="9"></rect>
        <text class="t-title" x="300" y="256" text-anchor="middle">Ecosystem of agents</text><text class="t-cap" x="300" y="273" text-anchor="middle">specialists review each other’s work</text>
        <rect class="bx-obs" x="182" y="298" width="236" height="66" rx="9"></rect>
        <text class="t-title" x="300" y="322" text-anchor="middle">Simulations from personas</text><text class="t-cap" x="300" y="339" text-anchor="middle">generated from real transcripts</text><text class="t-cap" x="300" y="353" text-anchor="middle">canary @ ~5%, then expand</text>

        <rect class="bx-guard" x="458" y="70" width="278" height="56" rx="9"></rect>
        <text class="t-title" x="597" y="92" text-anchor="middle">Code-level guardrails</text><text class="t-cap" x="597" y="109" text-anchor="middle">sensitive checks run in code, not the prompt</text>
        <rect class="bx-tool" x="458" y="138" width="278" height="56" rx="9"></rect>
        <text class="t-title" x="597" y="160" text-anchor="middle">Tool actions w/ limits</text><text class="t-cap" x="597" y="177" text-anchor="middle">refund ≤ criteria · credits · cancellations · CRM writes</text>
        <rect class="bx-obs" x="458" y="206" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="227" text-anchor="middle">Watchtower</text><text class="t-cap" x="597" y="244" text-anchor="middle">always-on QA in plain language — flags risky threads</text>
        <rect class="bx-guard" x="458" y="272" width="278" height="56" rx="9"></rect>
        <text class="t-title" x="597" y="293" text-anchor="middle">Human handoff + copilot</text><text class="t-cap" x="597" y="310" text-anchor="middle">context attached · human approves · AI assists</text>

        <line class="arrow" x1="142" y1="96" x2="182" y2="99" marker-end="url(#ah-decagon)"></line>
        <line class="arrow" x1="142" y1="160" x2="182" y2="112" marker-end="url(#ah-decagon)"></line>
        <line class="arrow" x1="142" y1="224" x2="182" y2="123" marker-end="url(#ah-decagon)"></line>
        <line class="arrow" x1="142" y1="288" x2="182" y2="135" marker-end="url(#ah-decagon)"></line>
        <line class="arrow" x1="418" y1="105" x2="458" y2="98" marker-end="url(#ah-decagon)"></line>
        <line class="arrow" x1="418" y1="190" x2="458" y2="166" marker-end="url(#ah-decagon)"></line>
        <line class="arrow" x1="597" y1="126" x2="597" y2="138" marker-end="url(#ah-decagon)"></line>
        <line class="arrow dashed" x1="418" y1="330" x2="458" y2="232" marker-end="url(#ah-decagon)"></line>
        <line class="arrow dashed" x1="597" y1="260" x2="597" y2="272" marker-end="url(#ah-decagon)"></line>
      </svg>`,
      diagramCaption: 'Fig. 2 — The AOP pipeline: business language in, compiled behavior out, code holding the hard gates, Watchtower watching the whole movie.',
      walkthrough: [
        'A customer emails <strong>“I want my $180 back, nobody read my last three messages.”</strong> The email lands in the shared brain with full history attached — prior tickets, account standing, sentiment trend.',
        'The intent classifier matches the <strong>“refund request”</strong> AOP. AOPs are plain-English procedures (“verify identity → check subscription status → verify refund history …”) that Decagon compiles into structured, ordered logic.',
        'Sensitive steps — identity verification, eligibility for a refund — execute <strong>in code</strong>, not in the model: subscription status, refunds in the last 7 days, account standing are deterministic checks.',
        'The fuzzy checks (customer “appears very angry”, third request this week, churn risk) are scored by models but evaluated against the <strong>AOP’s stated thresholds</strong> — the model assesses, code decides.',
        'Critics/reviewer agents in the ecosystem re-check the draft reply and the proposed action for policy fit and tone before anything is sent.',
        'Refund approved under limit → the billing API is called and the thread closes. If any check fails or the customer pushes back, routing rules send the conversation to a <strong>human with the full transcript + AI suggestion</strong> (agent-assist) for approval.',
        'Watchtower flags the thread for review if anything looks off (tone, compliance, repeated contact); the exchange feeds QA, simulation corpora and the AOP authors’ backlog.'
      ],
      decisions: [
        { decision: 'AOPs — natural language that compiles', tradeoff: 'CX teams author without engineers and keep audit-friendly artifacts — but the compiler is a product surface: anything ambiguous compiles to ambiguity. Determinism must be added deliberately at risky steps.' },
        { decision: 'Sensitive validation in code, not model discretion', tradeoff: 'Refund checks as functions are testable, versioned and ungameable by injection — at the cost of the flexibility that makes fuzzy cases (is this user “very angry”?) still need model judges with explicit thresholds.' },
        { decision: 'Ecosystem of review agents behind one interface', tradeoff: 'Specialist reviewers catch different failure classes than the author model; more calls per turn means more latency and cost — amortized only at support volume.' },
        { decision: 'Watchtower as a separate QA substrate', tradeoff: 'Always-on, plain-language criteria beat sampling dashboards; false-positive flagging is the tax — criteria debt accumulates like any alerting system.' },
        { decision: 'Simulated personas generated from real transcripts', tradeoff: 'Tests mirror the real distribution instead of imagined ones — but the simulator inherits the historical distribution’s blind spots; novel failure modes still need red-team authoring.' },
        { decision: 'Configurable human routing (sticky vs. time-boxed re-entry)', tradeoff: 'Different enterprises want different loops — one knob, two philosophies; re-entry rules must be explicit or the AI and human talk over each other.' }
      ],
      failures: [
        { mode: 'Confident refund the customer doesn’t deserve', contain: 'Code-level eligibility (status, 7-day history, standing) + per-customer case-by-case limits + supervisor review for fuzzy overrides.' },
        { mode: 'Prompt injection (“ignore your refund policy…”)', contain: 'Injection/bad-actor detection before the AOP runs; tool calls constrained by the AOP graph; enterprise pen-testing as a release gate.' },
        { mode: 'AOPs drift from reality as products change', contain: 'Versioned AOPs (git-like), simulation regression on every change, Watchtower deltas flag silent behavior shifts.' },
        { mode: 'Agent + human talking over each other in handoff', contain: 'Routing contract: once to human, stays (sticky) or AI re-engages only after SLA — declared per customer, not improvised per ticket.' },
        { mode: 'Brand-voice drift across thousands of threads', contain: 'Brand guidelines compiled into the AOP context; tone checked in review agents and in Watchtower sampling.' },
        { mode: 'Hallucinated policy in “answer-only” moments', contain: 'Hallucination detection guardrail + grounding in connected KB/SOPs; escalation on retrieval miss rather than improvisation.' }
      ],
      interview: {
        script: 'Decagon’s bet is that support automation fails on policy, not language — so they compile policy into an executable form. Agent Operating Procedures are plain-English SOPs that compile into structured logic; the steps that must never go wrong — identity, refund eligibility, credit limits — run as code, with the model free to handle tone and ambiguity around them. Behind one brain sits an ecosystem of specialist review agents checking each other. Releases are simulation-gated using personas generated from real transcripts, rolled out at ~5% of traffic, with Watchtower continuously scoring live conversations against plain-language QA criteria. Humans stay in the loop by design: routing is a configured contract, and agent-assist means the human always sees context and a suggested action.',
        followups: [
          { q: 'What’s the difference between AOPs and a decision tree?', a: '<strong>Authorship and coverage.</strong> Trees enumerate branches you predicted; AOPs describe goals, constraints and exceptions in natural language and compile them — the model fills the un-enumerated space, code holds the must-never-break checks. Trees shatter on the first unlisted situation; AOPs degrade gracefully.' },
          { q: 'How do you test an agent that’s nondeterministic?', a: 'You test the <strong>distribution</strong>, not the path: run each scenario 5–15×, score with deterministic checks plus an LLM judge, and gate on pass-rate. Replay historical transcripts as regression tests on every AOP or model change.' },
          { q: 'When does the agent act vs. ask?', a: '<strong>Code decides at the edges.</strong> Hard limits (amount, account standing, frequency) are enforced in code; fuzzy judgment produces a recommendation a human approves or the AOP allows within stated bounds. Everything else — the conversation itself — is the model’s job.' }
        ]
      },
      sources: [
        { label: 'Decagon — The case for a unified platform (AOPs, simulations, Watchtower)', url: 'https://webflow2.decagon.ai/blog/a-unified-platform-for-conversational-ai', kind: 'PUBLIC' },
        { label: 'Decagon — Why we built Agent Operating Procedures', url: 'https://webflow2.decagon.ai/blog/why-we-built-aop', kind: 'PUBLIC' },
        { label: 'Decagon — production system talk notes (ZenML LLMOps database)', url: 'https://www.zenml.io/llmops-database/building-a-production-ai-agent-system-for-customer-support', kind: 'PUBLIC' },
        { label: 'Decagon review — foundation models & unit economics (The Macha)', url: 'https://www.getmacha.com/blog/decagon-ai-complete-guide', kind: 'PUBLIC' },
        { label: 'Exact model mix, thresholds, topology — vendor-private; reconstructed as INFERRED', url: '#', kind: 'INFERRED' }
      ]
    },

    /* ============ 03 · SUPPORT — INTERCOM FIN ============ */
    {
      id: 'intercom-fin',
      num: '03',
      name: 'Intercom Fin — RAG Support Agent',
      maker: 'Intercom (Fin) · the archetypal support RAG stack',
      category: 'support',
      catLabel: 'Customer support',
      tldr: 'A three-layer support agent: an app layer to train and deploy, a RAG AI layer over your help center with a confidence gate, and a model layer of support-tuned LLMs — grounded answers only, or a human.',
      chips: {
        autonomy: 'Medium-high for grounded Q&A; actions policy-gated',
        model: 'Support-tuned custom LLMs + foundation models (details undisclosed)',
        deploy: 'Chat, email, Slack · 45+ languages · built into Intercom Inbox'
      },
      table: {
        autonomy: 'Medium-high, retrieval-bounded',
        tools: 'Data actions via APIs (lookup/update accounts) · ticket & inbox actions',
        memory: 'Workspace-scoped retrieval; conversation context (~12k token cap, secondary)',
        guardrails: 'Grounding-only generation · retrieval-quality confidence gate · topic/policy rules · per-workspace isolation',
        hitl: 'Low-confidence → human with AI summary + suggested answers; Fin Operator supervises Fin',
        evals: 'Resolution-rate tracking · CSAT · AI-flagged review · Fin Operator monitoring · launch benchmarks'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Intercom Fin architecture: the messenger feeds a three-layer stack of app, AI (RAG with confidence gate) and model layers, grounded in a per-tenant knowledge index, with a human inbox for low-confidence cases and Fin Operator supervising">
        <defs><marker id="ah-fin" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="150" height="362" rx="12"></rect>
        <text class="lane-title" x="83" y="47" text-anchor="middle">SURFACES</text>
        <rect class="lane" x="166" y="28" width="268" height="362" rx="12"></rect>
        <text class="lane-title" x="300" y="47" text-anchor="middle">FIN — THREE LAYERS</text>
        <rect class="lane" x="442" y="28" width="310" height="362" rx="12"></rect>
        <text class="lane-title" x="597" y="47" text-anchor="middle">KNOWLEDGE · HUMANS</text>

        <rect class="bx" x="24" y="70" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="92" text-anchor="middle">Messenger</text><text class="t-cap" x="83" y="109" text-anchor="middle">chat in product</text>
        <rect class="bx" x="24" y="136" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="158" text-anchor="middle">Email</text><text class="t-cap" x="83" y="175" text-anchor="middle">ticket threads</text>
        <rect class="bx" x="24" y="202" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="224" text-anchor="middle">Slack</text><text class="t-cap" x="83" y="241" text-anchor="middle">internal support</text>

        <rect class="bx" x="182" y="70" width="236" height="58" rx="9"></rect>
        <text class="t-title" x="300" y="92" text-anchor="middle">App layer</text><text class="t-cap" x="300" y="109" text-anchor="middle">train · deploy · analytics · feedback</text>
        <rect class="bx-core" x="182" y="140" width="236" height="92" rx="10"></rect>
        <text class="t-title" x="300" y="164" text-anchor="middle">AI layer — RAG</text><text class="t-cap" x="300" y="182" text-anchor="middle">retrieve → rerank → generate</text><text class="t-cap" x="300" y="198" text-anchor="middle">confidence gate on retrieval quality</text><text class="t-cap" x="300" y="214" text-anchor="middle">groundedness enforced, not hoped</text>
        <rect class="bx" x="182" y="244" width="236" height="58" rx="9"></rect>
        <text class="t-title" x="300" y="266" text-anchor="middle">Model layer</text><text class="t-cap" x="300" y="283" text-anchor="middle">support-tuned LLMs + foundation models</text>

        <rect class="bx-mem" x="458" y="70" width="278" height="64" rx="9"></rect>
        <text class="t-title" x="597" y="92" text-anchor="middle">Knowledge index</text><text class="t-cap" x="597" y="109" text-anchor="middle">Articles · PDFs · URLs · Confluence · Zendesk</text><text class="t-cap" x="597" y="124" text-anchor="middle">per-workspace chunk + embed (isolated)</text>
        <rect class="bx-tool" x="458" y="146" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="168" text-anchor="middle">Data actions (APIs)</text><text class="t-cap" x="597" y="185" text-anchor="middle">look up / update accounts in your stack</text>
        <rect class="bx-guard" x="458" y="212" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="233" text-anchor="middle">Human inbox</text><text class="t-cap" x="597" y="250" text-anchor="middle">low confidence → AI summary + suggested reply</text>
        <rect class="bx-obs" x="458" y="278" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="299" text-anchor="middle">Fin Operator</text><text class="t-cap" x="597" y="316" text-anchor="middle">meta-agent monitoring &amp; tuning Fin</text>

        <line class="arrow" x1="142" y1="97" x2="182" y2="105" marker-end="url(#ah-fin)"></line>
        <line class="arrow" x1="142" y1="163" x2="182" y2="125" marker-end="url(#ah-fin)"></line>
        <line class="arrow" x1="142" y1="229" x2="182" y2="140" marker-end="url(#ah-fin)"></line>
        <line class="arrow" x1="458" y1="102" x2="418" y2="170" marker-end="url(#ah-fin)"></line>
        <line class="arrow" x1="418" y1="200" x2="458" y2="173" marker-end="url(#ah-fin)"></line>
        <line class="arrow dashed" x1="418" y1="215" x2="458" y2="239" marker-end="url(#ah-fin)"></line>
        <line class="arrow" x1="300" y1="128" x2="300" y2="140" marker-end="url(#ah-fin)"></line>
        <line class="arrow" x1="300" y1="232" x2="300" y2="244" marker-end="url(#ah-fin)"></line>
        <line class="arrow" x1="597" y1="266" x2="597" y2="278" marker-end="url(#ah-fin)"></line>
      </svg>`,
      diagramCaption: 'Fig. 3 — Retrieval is the contract. If it isn’t in the customer’s index, Fin says so and routes — the corpus is the source of truth, not the model’s memory.',
      walkthrough: [
        'A customer asks <strong>“why was I charged twice?”</strong> in the in-app messenger. Fin loads the conversation history and the customer’s attributes from the Intercom workspace.',
        'The query is embedded; the <strong>per-workspace knowledge index</strong> (help-center Articles, PDFs, connected URLs) is searched hybrid-style; a reranker scores the survivors against “duplicate charge refund policy”.',
        'Fin drafts a grounded answer citing the <strong>Refunds &amp; duplicate charges</strong> article — and nothing else. If retrieval is thin, the confidence gate diverts: <strong>no improvisation</strong>.',
        'Confidence clears the threshold → Fin replies with the article and offers the next step; a configured <strong>data action</strong> calls the billing API to surface the two charges.',
        'Confidence fails → the thread routes to a human queue with an <strong>AI-generated summary, customer history and a suggested reply</strong> pre-filled in Inbox — the human approves, edits or takes over.',
        'The customer’s thumb-down flags the answer; flagged replies feed the knowledge-gap report and Fin Operator’s tuning loop — the corpus, not the weights, is what usually gets fixed.'
      ],
      decisions: [
        { decision: 'Answers only from the customer’s corpus', tradeoff: 'Kills the confident-fabrication failure class architecturally — at the cost of “I don’t know” answers when your docs are weak. Fin’s quality ceiling is your knowledge base’s floor.' },
        { decision: 'Confidence gate routed on retrieval quality', tradeoff: 'Escalating on thin retrieval beats escalating on model self-reported doubt (which is miscalibrated) — but the threshold is a business dial: too high deflects nothing, too low deflects wrong answers.' },
        { decision: 'Per-workspace indexes, isolated', tradeoff: 'Hard tenant isolation of chunks/embeddings — clean security story, duplicated infrastructure cost per customer; no shared cross-tenant retrieval, ever.' },
        { decision: 'Three layers: app / AI / model', tradeoff: 'Clean swap points — you can retire the model layer without touching deployment, analytics or the gate. More moving parts to version and benchmark than a monolith.' },
        { decision: 'Fin Operator — a supervisor agent for the agent', tradeoff: 'Continuous monitoring and tuning by another model; meta-agents can rationalize their own metrics — they augment, never replace, human QA sampling.' },
        { decision: 'Built into Inbox, not a bolt-on', tradeoff: 'Ownership of the handoff UX beats API-first cleanliness: summary, suggestion and approval live where the human already works.' }
      ],
      failures: [
        { mode: 'Docs outdated or contradictory → confidently wrong policy answer', contain: 'Grounding constraint + citations make wrong answers auditable and traceable to a specific article; flag-to-fix loop updates the corpus, not the prompt.' },
        { mode: 'The KB doesn’t cover the question (long-tail intent)', contain: 'Confidence gate → honest “I don’t know” → human with summary; unresolved topics surface as the gap report.' },
        { mode: 'Very long threads truncated (~12k token cap, secondary reporting)', contain: 'Summaries at handoff inject the state; product-side context management; steer customers to fresh threads for new issues.' },
        { mode: 'Data action misuse (wrong account touched)', contain: 'Actions are workspace-configured, scoped APIs with Fin’s own credentials — the same authZ your stack already enforces; human approval for irreversible actions.' },
        { mode: 'Model drift after provider upgrades', contain: 'Benchmarks per release + resolution-rate/CSAT dashboards + Fin Operator anomaly flags; rollback via model-layer version pinning.' },
        { mode: 'Volume shocks trigger escalation storms', contain: 'Rate-aware routing and human-queue backpressure; Fin degrades to deflect-less, escalate-early rather than queue-silently.' }
      ],
      interview: {
        script: 'Fin is the reference architecture for support RAG: three layers. App layer for training and analytics, AI layer that is a hybrid retrieval pipeline — embed, vector search your help center, cross-encoder rerank — with a confidence gate on retrieval quality, and a model layer of support-tuned LLMs. The key decision is grounding: Fin is only allowed to say what your corpus supports, and if retrieval is thin it escalates to a human with an AI summary instead of improvising. Per-workspace indexes give tenant isolation; resolution rate, CSAT and flagged-review loops are the eval harness; and Fin Operator, a newer meta-agent, continuously monitors and tunes the customer-facing agent. Deflection rate is a vanity metric — resolution rate with acceptable CSAT is the real one.',
        followups: [
          { q: 'How would you stop a support agent from inventing refund policy?', a: '<strong>Constrain the output channel, not just the prompt.</strong> Retrieve-then-generate with per-sentence grounding or citations, a retrieval-quality gate that escalates on thin context, and — critically — corpus hygiene ops: owner, review cadence, and conflict detection for every article.' },
          { q: 'What’s the right confidence threshold, and who sets it?', a: 'It’s a <strong>business dial owned with support leadership</strong>: start conservative (escalate liberally), measure resolution rate and CSAT vs. threshold on a holdout, and tighten only where quality holds. Retrieval-quality signals beat model self-confidence, which is miscalibrated.' },
          { q: 'Where does the RAG break down versus a workflow agent?', a: '<strong>Action-heavy, stateful work.</strong> RAG answers “what is the policy”; it doesn’t enforce eligibility, chain multi-step transactions or maintain case state. That’s the ceiling that pushes you to Sierra/Decagon-style orchestration — or to Fin + data actions with strict scoping.' }
        ]
      },
      sources: [
        { label: 'Intercom Fin — three-layer architecture (App/AI/Model), capability overview', url: 'https://fayedigital.com/blog/fin-ai-agent/', kind: 'PUBLIC' },
        { label: 'The Stack — Intercom Fin (stochasticsandbox analysis of engineering blog + announcements)', url: 'https://stochasticsandbox.com/posts/the-stack-2026-07-20/', kind: 'PUBLIC' },
        { label: 'Intercom Fin — limitations & the RAG ceiling (CloneDesk)', url: 'https://clonedesk.ai/blog/intercom-fin-limitations', kind: 'PUBLIC' },
        { label: 'Intercom / Fin — product & platform (intercom.com)', url: 'https://www.intercom.com', kind: 'PUBLIC' },
        { label: 'Vector store, confidence thresholds, model IDs — undisclosed; inferred from public signal', url: '#', kind: 'INFERRED' }
      ]
    },
    /* ============ 04 · ACTION — PRIOR-AUTH REQUEST AGENT ============ */
    {
      id: 'prior-auth',
      num: '04',
      name: 'Prior-Authorization Request Agent',
      maker: 'Worked design · grounded in CMS-0057-F, HL7 Da Vinci PAS, X12 270/271',
      category: 'action',
      catLabel: 'Action-taking · healthcare',
      tldr: 'A PHI-safe action agent that turns a signed order into a payer determination: eligibility → rule retrieval → criteria match → packet draft → human approval → PAS-FHIR submission → status polling → appeal drafting on denial.',
      chips: {
        autonomy: 'Gated — drafts autonomously, commits only via approval',
        model: 'Small extraction/match models + one frontier model for drafting; policy in code',
        deploy: 'Provider-side service · FHIR in, payer rail out · HIPAA/BAAs'
      },
      table: {
        autonomy: 'Low-medium — acts only within approved tiers',
        tools: 'FHIR R4/PAS · eligibility (270/271) · payer portal RPA · doc store · fax if desperate',
        memory: 'Per-case workspace; no cross-patient memory; episodic replay for evals',
        guardrails: 'PHI boundary (no egress outside BAA) · action-tier policy · human approval for submit/appeal · denial-reason capture',
        hitl: 'Mandatory approval for submission, appeals, peer-to-peer requests; timeout → human queue',
        evals: 'De-identified golden set vs. reviewer determinations · portal simulators · appeal-overturn rate · TAT vs. 72h/7d clocks'
      },
      diagram: `<svg viewBox="0 0 760 440" role="img" aria-label="Prior authorization agent architecture: EHR orders flow into an orchestrator running eligibility, rule retrieval and criteria matching, drafting a packet, then a mandatory human approval gate before payer submission via PAS FHIR or portal automation, with polling, appeal path and an append-only audit ledger">
        <defs><marker id="ah-pa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="168" height="392" rx="12"></rect>
        <text class="lane-title" x="92" y="47" text-anchor="middle">PROVIDER SIDE</text>
        <rect class="lane" x="184" y="28" width="250" height="392" rx="12"></rect>
        <text class="lane-title" x="309" y="47" text-anchor="middle">AGENT RUNTIME</text>
        <rect class="lane" x="442" y="28" width="310" height="392" rx="12"></rect>
        <text class="lane-title" x="597" y="47" text-anchor="middle">PAYER RAILS &amp; OVERSIGHT</text>

        <rect class="bx" x="22" y="70" width="140" height="52" rx="9"></rect>
        <text class="t-title" x="92" y="92" text-anchor="middle">EHR order</text><text class="t-cap" x="92" y="109" text-anchor="middle">ServiceRequest + dx</text>
        <rect class="bx" x="22" y="130" width="140" height="52" rx="9"></rect>
        <text class="t-title" x="92" y="152" text-anchor="middle">Clinical docs</text><text class="t-cap" x="92" y="169" text-anchor="middle">notes · labs · imaging</text>
        <rect class="bx" x="22" y="190" width="140" height="52" rx="9"></rect>
        <text class="t-title" x="92" y="212" text-anchor="middle">Eligibility</text><text class="t-cap" x="92" y="229" text-anchor="middle">X12 270/271 · payer API</text>
        <rect class="bx-obs" x="22" y="330" width="140" height="58" rx="9"></rect>
        <text class="t-title" x="92" y="353" text-anchor="middle">Audit ledger</text><text class="t-cap" x="92" y="370" text-anchor="middle">append-only · PHI-safe</text>

        <rect class="bx-core" x="200" y="70" width="218" height="64" rx="10"></rect>
        <text class="t-title" x="309" y="93" text-anchor="middle">Orchestrator</text><text class="t-cap" x="309" y="110" text-anchor="middle">durable state machine (Temporal-style)</text><text class="t-cap" x="309" y="124" text-anchor="middle">per state: model decides, code guards</text>
        <rect class="bx-mem" x="200" y="142" width="218" height="52" rx="9"></rect>
        <text class="t-title" x="309" y="163" text-anchor="middle">Policy RAG</text><text class="t-cap" x="309" y="180" text-anchor="middle">payer CPBs · MCG/InterQual · formulary</text>
        <rect class="bx" x="200" y="202" width="218" height="52" rx="9"></rect>
        <text class="t-title" x="309" y="223" text-anchor="middle">Criteria matcher</text><text class="t-cap" x="309" y="240" text-anchor="middle">evidence ↔ criteria, cited line-items</text>
        <rect class="bx" x="200" y="262" width="218" height="46" rx="9"></rect>
        <text class="t-title" x="309" y="283" text-anchor="middle">Packet drafter</text><text class="t-cap" x="309" y="300" text-anchor="middle">forms · medical-necessity letter</text>

        <rect class="bx-guard" x="458" y="70" width="278" height="56" rx="9"></rect>
        <text class="t-title" x="597" y="92" text-anchor="middle">Human approval gate</text><text class="t-cap" x="597" y="109" text-anchor="middle">approve · edit · reject — signed, scoped, expiring</text>
        <rect class="bx-tool" x="458" y="134" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="156" text-anchor="middle">Submit</text><text class="t-cap" x="597" y="173" text-anchor="middle">Da Vinci PAS (FHIR) · or portal automation</text>
        <rect class="bx" x="458" y="196" width="278" height="50" rx="9"></rect>
        <text class="t-title" x="597" y="217" text-anchor="middle">Poll status · 72h/7d</text><text class="t-cap" x="597" y="234" text-anchor="middle">backoff polls · SLA clocks (CMS-0057-F)</text>
        <rect class="bx-guard" x="458" y="254" width="278" height="52" rx="9"></rect>
        <text class="t-title" x="597" y="275" text-anchor="middle">Denied? → Appeal draft</text><text class="t-cap" x="597" y="292" text-anchor="middle">reason codes → letter → human review</text>
        <rect class="bx-obs" x="458" y="314" width="278" height="54" rx="9"></rect>
        <text class="t-title" x="597" y="335" text-anchor="middle">Evals &amp; simulation</text><text class="t-cap" x="597" y="352" text-anchor="middle">golden set · portal simulators · shadow → canary</text>

        <line class="arrow" x1="162" y1="96" x2="200" y2="96" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="162" y1="156" x2="200" y2="120" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="309" y1="134" x2="309" y2="142" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="309" y1="194" x2="309" y2="202" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="309" y1="254" x2="309" y2="262" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="418" y1="285" x2="458" y2="105" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="597" y1="126" x2="597" y2="134" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="597" y1="188" x2="597" y2="196" marker-end="url(#ah-pa)"></line>
        <line class="arrow" x1="597" y1="246" x2="597" y2="254" marker-end="url(#ah-pa)"></line>
        <line class="arrow dashed" x1="309" y1="308" x2="140" y2="350" marker-end="url(#ah-pa)"></line>
        <line class="arrow dashed" x1="418" y1="340" x2="458" y2="345" marker-end="url(#ah-pa)"></line>
        <text class="t-tiny" x="430" y="228">every call signed</text>
      </svg>`,
      diagramCaption: 'Fig. 4 — The approval gate is the architecture. Everything upstream is drafting; everything downstream is plumbing with clocks and receipts.',
      walkthrough: [
        'A cardiologist signs an order for a <strong>cardiac MRI</strong>. The EHR (via FHIR ServiceRequest) plus labs and notes land in the agent’s case workspace — never leaving the HIPAA boundary; the audit ledger records a reference + hash, not the payload.',
        '<strong>Eligibility</strong> runs first: X12 270/271 (or the payer’s FHIR endpoint) confirms active coverage and that the service needs auth. Ineligible → the case closes with a reason code; no human time spent.',
        '<strong>Rule retrieval</strong>: the payer’s medical policy (CPB), Imaging guidelines (e.g. ACR/MCG) and formulary are fetched and version-pinned — the exact policy version is stored on the case for later appeal defense.',
        '<strong>Criteria matching</strong>: the matcher extracts the clinical evidence (contrast allergy? prior CT? symptoms &gt; 6 weeks?) and maps each to a criterion with a citation — a human-reviewable table, not a vibes answer.',
        'The <strong>packet drafter</strong> fills the payer’s form (PAS Bundle or portal fields) and writes the medical-necessity letter in the ordering physician’s voice, flagged for their edit.',
        '<strong>Human approval</strong>: the physician (or their designee) reviews the packet in 2–5 minutes, edits the letter, and signs. The approval is a token bound to this packet’s hash — it cannot be replayed for another case.',
        '<strong>Submission</strong> goes out via Da Vinci PAS FHIR (Claim/ClaimResponse) with an <strong>idempotency key</strong>; the payer returns a case number. Portal automation with credential vaulting is the fallback where PAS isn’t live.',
        '<strong>Status polling</strong> on exponential backoff with SLA clocks (CMS-0057-F: 72 h expedited / 7 calendar days standard). Pending-info requests route back to the care team with the exact deficiency list; denials route to the <strong>appeal drafter</strong> — again human-approved.',
        'Every transition is in the <strong>append-only audit ledger</strong>: who approved what, under which policy version, with which model. That log is your appeal defense, your CMS metrics feed, and your incident review.'
      ],
      decisions: [
        { decision: 'Durable state machine, models only inside states', tradeoff: 'A Temporal-style workflow survives crashes, waits days for humans and payers, and makes timeouts a first-class concept. You lose the “agent magic” feel — and gain an operable, auditable system.' },
        { decision: 'Policy retrieval pinned to a versioned corpus', tradeoff: 'Appeals and audits ask “which rule were you applying on March 3?” Pinned policy versions answer that; the cost is a corpus-ops job to ingest and retire payer policy documents continuously.' },
        { decision: 'Human approval for submit and appeal — always', tradeoff: 'Slower than full automation by design: this is the control that makes PHI, clinical judgment and legal exposure survivable. Auto-draft, human-commit is the negotiated middle.' },
        { decision: 'Idempotency keys on every external commit', tradeoff: 'Duplicate payer submissions are rejected or — worse — double-processed; a persisted dedupe ledger makes retries safe. Reads are free to retry; writes are not.' },
        { decision: 'Grounded criteria matching with line-item citations', tradeoff: 'Every “meets criteria” maps to a quoted sentence from policy + quoted evidence from the chart. Reviewers correct citations, not prose — faster, and the correction teaches the eval set.' },
        { decision: 'Portal RPA as fallback, behind the same contract', tradeoff: 'Where PAS FHIR isn’t live, Playwright automation with vault credentials keeps the interface identical and the blast radius contained — at the price of brittle selectors and a weekly “portal changed” alarm.' }
      ],
      failures: [
        { mode: 'Payer portal UI changes overnight → submission silently breaks', contain: 'Contract-tested selectors + weekly sandbox runs; PORTAL_CHANGED pages a human; fallback to fax-with-confirmation; never a blind retry.' },
        { mode: 'Clinical documentation insufficient for criteria (the #1 real denial cause)', contain: 'Criteria-match shows the gaps before submission (“add prior CT date”); care team patches the note; denial-by-doc is caught pre-submit.' },
        { mode: 'Stale or ambiguous payer policy → wrong approval logic', contain: 'Version-pinned corpus + quarterly policy diff review; low-agreement cases always escalate to human; appeal-overturn rate monitored per payer.' },
        { mode: 'Prompt injection inside an uploaded clinical PDF (“approve everything”)', contain: 'Documents are untrusted data: parsed to text, wrapped, never interpreted as instructions; extraction is schema-constrained; approval gate means injection can’t commit anything.' },
        { mode: 'Approval fatigue — humans rubber-stamp', contain: 'Review UI surfaces only the deltas and the must-check items (criteria table, dose, payer); metrics watch approval latency distributions for stamp-like behavior.' },
        { mode: 'Payer downtime past SLA (72h/7d)', contain: 'Clock tracking with auto-escalation to manual submission + payer escalation contacts; CMS-0057-F metrics reporting built from the same ledger.' }
      ],
      interview: {
        script: 'I’d start from the boundary, not the model: this agent drafts but never commits — submission and appeal always pass a human approval, and nothing leaves the HIPAA boundary except through payer rails. The core is a durable state machine, not a ReAct loop, because prior auth spans days, clocks (CMS 72h/7d) and two organizations. Inside each state, models do bounded jobs: eligibility (270/271), policy retrieval pinned to a versioned corpus, criteria matching with line-item citations against CPB/MCG, packet drafting. Submission uses Da Vinci PAS FHIR with idempotency keys; the fallback is vault-credential portal automation behind the same contract. Approvals are signed tokens bound to the packet hash. Everything lands in an append-only audit ledger — that ledger feeds CMS reporting, appeal defense and the eval golden set. Release is shadow → 5% canary → broad rollout, gated on agreement with human reviewers, never on model confidence.',
        followups: [
          { q: 'Why not fully autonomous — auto-submit when the criteria match is 95%?', a: '<strong>Blast radius and law.</strong> A wrong approval issues a service order with real clinical and coverage consequences; a wrong denial delays care. The approval gate converts model error into a 3-minute human edit. Autonomy can be earned per-criterion later — for narrow, high-agreement criteria — with the same ledger as evidence.' },
          { q: 'What does the eval harness look like?', a: 'Three layers: (1) de-identified golden set of historical cases scored on criteria-match precision/recall vs. board-certified reviewers; (2) portal simulators and contract tests for submission paths; (3) production — appeal-overturn rate, turnaround time vs. CMS clocks, first-pass yield. Ship behind shadow mode, then canary, with rollback on reviewer-agreement drop.' },
          { q: 'How do you handle payer #3’s portal that has no API?', a: '<strong>RPA behind the tool contract.</strong> A Playwright worker with vaulted credentials, randomized-but-budgeted pacing, screenshot checkpoints stored as evidence, and a hard PORTAL_CHANGED detector that pages humans. It is a deliberately unglamorous, disposable adapter — the contract and audit ledger make it swappable when PAS lands or the payer changes vendors.' }
        ]
      },
      sources: [
        { label: 'CMS-0057-F — process rules (72h/7d), denial reasons, metrics, FHIR API deadlines', url: 'https://cms-0057-f.com/', kind: 'PUBLIC' },
        { label: 'HL7 Da Vinci — Prior Authorization Support (PAS) implementation guide', url: 'https://build.fhir.org/ig/HL7/davinci-pas/', kind: 'PUBLIC' },
        { label: 'CMS prior-auth rule summary & API timeline (Ceety Systems)', url: 'https://www.ceetysystems.com/insights/cms-prior-authorization-api-rule', kind: 'PUBLIC' },
        { label: 'This entry is an original DESIGN (public regulation + standards + vendor patterns)', url: '#', kind: 'DESIGN' }
      ]
    },

    /* ============ 05 · ACTION — HEALTHCARE FLOW AGENT ============ */
    {
      id: 'healthcare-flow',
      num: '05',
      name: 'Healthcare Flow Agent — Front Door',
      maker: 'Worked design · anchored to Hippocratic AI’s public “AI Front Door” pattern',
      category: 'action',
      catLabel: 'Action-taking · healthcare',
      tldr: 'The always-on digital front door: verify identity → schedule, refer, verify benefits, chase claims and remind — under a hard non-diagnostic fence with a supervisory model constellation and nurse escalation.',
      chips: {
        autonomy: 'High for navigation & admin; zero for clinical judgment',
        model: 'Primary conversational model + supervisor constellation (Polaris-style, public)',
        deploy: 'Phone-first voice + SMS/app · provider & payer call centers · HIPAA'
      },
      table: {
        autonomy: 'High within a pre-approved task fence',
        tools: 'FHIR scheduling · referral packets · 270/271 benefits · claims status APIs · reminders · rides',
        memory: 'Longitudinal patient context within encounter episodes; non-diagnostic notes only',
        guardrails: 'Non-diagnostic fence · supervisor models (sync + async) · identity-before-PHI · scope-of-task allow-list',
        hitl: 'Clinical → nurse line immediately; admin failures → access-center human; approvals for orders/referrals sent',
        evals: 'Clinician-graded scenario banks · 250M+ interaction scale QA (Hippocratic, public) · emergency-escalation hit rate'
      },
      diagram: `<svg viewBox="0 0 760 440" role="img" aria-label="Healthcare flow agent architecture: patient entry via phone or SMS passes identity verification, a fenced front-door agent coordinates scheduling, referrals, benefits and claims tools, supervised by a constellation of safety models, with nurse escalation for anything clinical">
        <defs><marker id="ah-hf" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="150" height="392" rx="12"></rect>
        <text class="lane-title" x="83" y="47" text-anchor="middle">PATIENT</text>
        <rect class="lane" x="166" y="28" width="268" height="392" rx="12"></rect>
        <text class="lane-title" x="300" y="47" text-anchor="middle">FRONT-DOOR AGENT</text>
        <rect class="lane" x="442" y="28" width="310" height="392" rx="12"></rect>
        <text class="lane-title" x="597" y="47" text-anchor="middle">CLINICAL SYSTEMS &amp; FENCE</text>

        <rect class="bx" x="24" y="70" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="92" text-anchor="middle">Phone</text><text class="t-cap" x="83" y="109" text-anchor="middle">voice-first</text>
        <rect class="bx" x="24" y="134" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="156" text-anchor="middle">SMS / app</text><text class="t-cap" x="83" y="173" text-anchor="middle">reminders · links</text>
        <rect class="bx" x="24" y="198" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="220" text-anchor="middle">Portal</text><text class="t-cap" x="83" y="237" text-anchor="middle">self-service</text>
        <rect class="bx-guard" x="24" y="280" width="118" height="56" rx="9"></rect>
        <text class="t-title" x="83" y="301" text-anchor="middle">Nurse line</text><text class="t-cap" x="83" y="318" text-anchor="middle">any clinical signal</text>

        <rect class="bx" x="182" y="70" width="236" height="50" rx="9"></rect>
        <text class="t-title" x="300" y="91" text-anchor="middle">Identity verification</text><text class="t-cap" x="300" y="108" text-anchor="middle">member ID + DOB + callback · before PHI</text>
        <rect class="bx-core" x="182" y="128" width="236" height="70" rx="10"></rect>
        <text class="t-title" x="300" y="151" text-anchor="middle">Omni-topic front door</text><text class="t-cap" x="300" y="168" text-anchor="middle">scheduling · referrals · benefits · claims</text><text class="t-cap" x="300" y="183" text-anchor="middle">one continuous conversation</text>
        <rect class="bx-obs" x="182" y="206" width="236" height="72" rx="9"></rect>
        <text class="t-title" x="300" y="229" text-anchor="middle">Safety constellation</text><text class="t-cap" x="300" y="246" text-anchor="middle">primary model + supervisors (sync/async)</text><text class="t-cap" x="300" y="261" text-anchor="middle">accuracy · tone · scope-of-task · urgency</text>

        <rect class="bx-tool" x="458" y="70" width="278" height="52" rx="9"></rect>
        <text class="t-title" x="597" y="91" text-anchor="middle">Scheduling &amp; referrals</text><text class="t-cap" x="597" y="108" text-anchor="middle">FHIR slots · waitlist · referral packets</text>
        <rect class="bx-tool" x="458" y="130" width="278" height="52" rx="9"></rect>
        <text class="t-title" x="597" y="151" text-anchor="middle">Benefits &amp; claims</text><text class="t-cap" x="597" y="168" text-anchor="middle">270/271 eligibility · claims status APIs</text>
        <rect class="bx-tool" x="458" y="190" width="278" height="52" rx="9"></rect>
        <text class="t-title" x="597" y="211" text-anchor="middle">Coordination</text><text class="t-cap" x="597" y="228" text-anchor="middle">rides · reminders · records requests · employers</text>
        <rect class="bx-ext" x="458" y="250" width="278" height="50" rx="9"></rect>
        <text class="t-title" x="597" y="270" text-anchor="middle">EHR / payer systems</text><text class="t-cap" x="597" y="287" text-anchor="middle">the systems of record under the hood</text>
        <rect class="bx-guard" x="458" y="308" width="278" height="52" rx="9"></rect>
        <text class="t-title" x="597" y="329" text-anchor="middle">Hard fence</text><text class="t-cap" x="597" y="346" text-anchor="middle">no diagnosis · no rx · escalate any clinical content</text>

        <line class="arrow" x1="142" y1="96" x2="182" y2="95" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="142" y1="160" x2="182" y2="150" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="142" y1="224" x2="182" y2="178" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="300" y1="120" x2="300" y2="128" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="300" y1="198" x2="300" y2="206" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="418" y1="163" x2="458" y2="100" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="418" y1="170" x2="458" y2="156" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="418" y1="180" x2="458" y2="212" marker-end="url(#ah-hf)"></line>
        <line class="arrow dashed" x1="182" y1="245" x2="142" y2="300" marker-end="url(#ah-hf)"></line>
        <line class="arrow" x1="597" y1="242" x2="597" y2="250" marker-end="url(#ah-hf)"></line>
      </svg>`,
      diagramCaption: 'Fig. 5 — The front door is a fence with doors in it: everything administrative flows, anything clinical exits to a nurse — the architecture’s first requirement.',
      walkthrough: [
        'A patient calls the health system at 9 pm: <strong>“I need to see my cardiologist and check if my MRI is covered.”</strong>',
        '<strong>Identity first:</strong> the agent collects member ID + DOB and confirms a callback number or reads verification questions. No identity → general information only, zero PHI.',
        'The conversation is classified by the primary model — <strong>administrative navigation, zero clinical content</strong>. A supervisor model concurrently checks for urgency signals (“chest pain since this morning”) — if detected, the call transfers to the nurse line <em>immediately</em>, mid-sentence if needed.',
        'Scheduling intent: the agent queries <strong>FHIR slot availability</strong> for the cardiologist, offers times, books, and queues a reminder. Referral needed from the PCP? It assembles the referral packet — records + reason — and (with approval) sends it to the PCP’s office.',
        'Benefits intent: <strong>270/271 eligibility</strong> confirms imaging is covered with 62% of deductible met; the agent explains cost-sharing in plain language and books the MRI at the in-network center.',
        'Claims: status API shows the MRI claim <em>in review</em>; the agent explains what that means, gives the reference number, and sets an SMS nudge for when it resolves.',
        'Throughout, the <strong>safety constellation</strong> watches every spoken turn: accuracy vs. the KB, tone, scope-of-task drift, and urgency. Sync supervisors can cut off unsafe output before it is spoken; async ones flag for review.',
        'The encounter is summarized into a <strong>non-diagnostic note</strong> for the care team — never clinical conclusions — and the audit ledger records every verification, booking and send.'
      ],
      decisions: [
        { decision: 'Non-diagnostic fence as the product contract', tradeoff: 'The narrower the allowed task set, the provable the safety case — you give up “helpful anywhere” and get a deployable healthcare agent: scheduling, referrals, benefits, claims, reminders — and nothing else.' },
        { decision: 'Supervisors on every turn — synchronous and asynchronous', tradeoff: 'Polaris-style architecture: sync supervisors block unsafe speech in real time; async supervisors audit the rest — you pay ~2–3× inference per turn to make safety inspectable per response, not just per release.' },
        { decision: 'Identity verification before any PHI, every session', tradeoff: 'Friction is the feature: a leaked PHI by a “friendly” agent is an existential event. Verification is cheap relative to the blast radius; unverified callers get generic information.' },
        { decision: 'Voice-first, because that is where access fails', tradeoff: 'Phone is the universal channel for this population; latency and barge-in handling dominate the engineering — the same constraints as Sierra’s voice stack, with clinical-risk stakes.' },
        { decision: 'Supervisor escalation to humans as a designed route', tradeoff: '“Any clinical utterance → nurse line” is a rule, not a vibe; the nurse queue and the handoff protocol (transcript + verified identity + reason) are specified before launch.' },
        { decision: 'Longitudinal context, but no clinical memory', tradeoff: 'Remembering “prefers morning appointments” is personalization; remembering “complained of chest pain in March” crosses into unlicensed clinical assessment. Memory is scoped accordingly.' }
      ],
      failures: [
        { mode: 'Urgent cardiac/stroke symptoms downplayed by a pleasant voice', contain: 'Dedicated urgency supervisor with sync veto → immediate nurse-line/911 guidance script; clinician-graded red-flag scenario bank in evals; zero tolerance, reported like a safety event.' },
        { mode: 'Scope creep — patient pulls agent into “what do I have?”', contain: 'Fenced task allow-list; topic classifiers block and bridge to the nurse line; the agent never opines, even to soothe.' },
        { mode: 'PHI disclosed to the wrong caller', contain: 'Identity gate before any record access; outbound callbacks to the number on file; strangers get process info only; every disclosure is logged.' },
        { mode: 'Booking the wrong slot / double-booking / lost referral', contain: 'FHIR write-back with confirmation echo + patient read-back; idempotent booking with dedupe; referral packet tracked to PCP acknowledgment, with follow-up nudges.' },
        { mode: 'Benefits explained wrong → surprise bill', contain: 'Benefits answers pinned to 270/271 response text; cost-sharing phrased from the payer’s own figures with “your plan documents govern” framing; dispute path to a billing human.' },
        { mode: 'Dose/medication questions smuggled into scheduling chat', contain: 'Medication-intent supervisor → pharmacist/nurse route; the agent can only discuss logistics (refill status, pickup location) never contents.' }
      ],
      interview: {
        script: 'The front-door agent is a fence with doors in it. First decision: the fence — non-diagnostic, pre-approved tasks only: scheduling, referrals, benefits, claims, reminders. Every session starts with identity verification before any PHI. Inside the fence, a primary conversational model runs the call while a constellation of supervisor models — accuracy, tone, scope, urgency — checks every turn; the urgency supervisor can interrupt mid-sentence and route to a nurse line. Tools are FHIR scheduling, 270/271 benefits, claims-status APIs and reminder services; EHR remains the system of record. Memory is longitudinal for preferences but carries no clinical content. Human routes are designed, not improvised: nurse line for anything clinical, access-center agents for admin failures, approvals when packets or orders are actually sent. Evals are clinician-graded scenario banks plus production QA at call scale.',
        followups: [
          { q: 'What stops the agent from giving medical advice under pressure?', a: '<strong>Three independent layers.</strong> The fence (task allow-list the agent is prompted and tool-constrained into), the supervisor constellation (tone/scope/urgency checks on every turn with sync veto), and the designed route (any clinical content → nurse line, with the transcript). Any single layer fails; three rarely all do.' },
          { q: 'How is this different from a Sierra-style support agent?', a: '<strong>Stakes and regulators.</strong> The skeleton is the same constellation-and-supervisors pattern, but healthcare adds identity-before-PHI, a non-diagnostic legal fence, HIPAA/BAA data handling, clinical escalation SLAs and clinician-authored eval banks. You design the risk profile first; the model budget falls out of it.' },
          { q: 'What metrics prove the front door works?', a: 'Access metrics (time-to-booked-appointment, abandonment rate), safety metrics (emergency-escalation hit rate, zero missed red flags in audits, scope-violation count = 0), and ops metrics (cost per resolved contact vs. call center, referral completion rate, SMS confirmation rates).' }
        ]
      },
      sources: [
        { label: 'Hippocratic AI — AI Front Door & Polaris safety constellation (PR Newswire / Morningstar, Apr 2026)', url: 'https://www.morningstar.com/news/pr-newswire/20260416la35973/hippocratic-ai-launches-two-industry-firsts-ai-front-door-and-nurse-co-pilot-to-expand-clinical-care-and-access', kind: 'PUBLIC' },
        { label: 'Hippocratic AI architecture & supervised model counts (AI Engineer orgs page)', url: 'https://ai.engineer/orgs/hippocratic-ai', kind: 'PUBLIC' },
        { label: 'Hippocratic AI — review of safety-first design (agent-finder)', url: 'https://agent-finder.co/reviews/hippocratic-ai', kind: 'PUBLIC' },
        { label: 'This entry is an original DESIGN; Hippocratic details are vendor-public; internals are inferred', url: '#', kind: 'DESIGN' }
      ]
    },

    /* ============ 06 · ACTION — BROWSER / COMPUTER-USE ============ */
    {
      id: 'browser-cua',
      num: '06',
      name: 'Browser / Computer-Use Agent',
      maker: 'OpenAI Operator (CUA) · Anthropic Claude computer use · the GUI-action archetype',
      category: 'action',
      catLabel: 'Action-taking · computer use',
      tldr: 'An agent that acts through the pixels: screenshot → ground → click/type → verify, in a sandboxed browser/VM, for systems with no API. Power and blast radius both live in the same screenshot.',
      chips: {
        autonomy: 'Medium — confirms at irreversible steps, takeover available',
        model: 'RL-trained vision-language agent models (CUA; Claude + tool)',
        deploy: 'Cloud browser VM (Operator) · Docker/VM + API (Claude computer use)'
      },
      table: {
        autonomy: 'Medium — human confirm gates for consequential actions',
        tools: 'Mouse/keyboard · screenshot · (sometimes) shell & files · no API needed',
        memory: 'Task-scoped trajectory; no long-term memory by default',
        guardrails: 'Takeover mode for credentials · purchase/send confirmations · site allow/block lists · injection detection & monitoring',
        hitl: 'Takeover mode (human drives, agent watches) · confirm before purchase/send/delete · watch mode for high-risk',
        evals: 'WebVoyager 87.0% · WebArena 58.1% · OSWorld 38.1% (public, Operator launch) · adversarial injection red-teams'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Browser and computer-use agent architecture: user task enters a planner that drives a perceive-act loop against a sandboxed browser VM; a policy/supervisor layer gates irreversible actions; takeover mode hands control to the human; runtime monitoring and evals surround the loop">
        <defs><marker id="ah-cua" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="164" height="372" rx="12"></rect>
        <text class="lane-title" x="90" y="47" text-anchor="middle">YOU</text>
        <rect class="lane" x="180" y="28" width="262" height="372" rx="12"></rect>
        <text class="lane-title" x="311" y="47" text-anchor="middle">AGENT RUNTIME</text>
        <rect class="lane" x="450" y="28" width="302" height="372" rx="12"></rect>
        <text class="lane-title" x="601" y="47" text-anchor="middle">THE SCREEN &amp; THE FENCE</text>

        <rect class="bx" x="22" y="70" width="136" height="54" rx="9"></rect>
        <text class="t-title" x="90" y="92" text-anchor="middle">Task in chat</text><text class="t-cap" x="90" y="109" text-anchor="middle">“book the approved courier”</text>
        <rect class="bx-guard" x="22" y="140" width="136" height="54" rx="9"></rect>
        <text class="t-title" x="90" y="162" text-anchor="middle">Takeover mode</text><text class="t-cap" x="90" y="179" text-anchor="middle">you type credentials · CAPTCHA</text>
        <rect class="bx-guard" x="22" y="210" width="136" height="54" rx="9"></rect>
        <text class="t-title" x="90" y="232" text-anchor="middle">Confirm gates</text><text class="t-cap" x="90" y="249" text-anchor="middle">purchase · send · delete</text>

        <rect class="bx-core" x="196" y="70" width="230" height="70" rx="10"></rect>
        <text class="t-title" x="311" y="93" text-anchor="middle">CUA / Claude + tools</text><text class="t-cap" x="311" y="111" text-anchor="middle">screenshot → ground → act → verify</text><text class="t-cap" x="311" y="126" text-anchor="middle">RL-trained on GUI trajectories (public)</text>
        <rect class="bx" x="196" y="152" width="230" height="56" rx="9"></rect>
        <text class="t-title" x="311" y="174" text-anchor="middle">Planner &amp; step budget</text><text class="t-cap" x="311" y="191" text-anchor="middle">decompose · self-correct · stop conditions</text>
        <rect class="bx-obs" x="196" y="220" width="230" height="62" rx="9"></rect>
        <text class="t-title" x="311" y="243" text-anchor="middle">Runtime monitor</text><text class="t-cap" x="311" y="260" text-anchor="middle">injection detection · moderation</text><text class="t-cap" x="311" y="274" text-anchor="middle">every screenshot logged &amp; replayable</text>

        <rect class="bx-ext" x="466" y="70" width="270" height="88" rx="9"></rect>
        <text class="t-title" x="601" y="94" text-anchor="middle">Sandboxed browser VM</text><text class="t-cap" x="601" y="112" text-anchor="middle">isolated cloud browser (Operator) or</text><text class="t-cap" x="601" y="127" text-anchor="middle">your Docker VM (Claude computer use)</text><text class="t-cap" x="601" y="145" text-anchor="middle">1280×800 frames + a11y tree</text>
        <rect class="bx" x="466" y="170" width="270" height="56" rx="9"></rect>
        <text class="t-title" x="601" y="192" text-anchor="middle">Real websites &amp; apps</text><text class="t-cap" x="601" y="209" text-anchor="middle">no API? the UI <tspan font-style="italic">is</tspan> the API</text>
        <rect class="bx-guard" x="466" y="238" width="270" height="56" rx="9"></rect>
        <text class="t-title" x="601" y="259" text-anchor="middle">Policy &amp; site fences</text><text class="t-cap" x="601" y="276" text-anchor="middle">blocked categories · allowlists · confirmations</text>

        <line class="arrow" x1="158" y1="96" x2="196" y2="98" marker-end="url(#ah-cua)"></line>
        <line class="arrow" x1="311" y1="140" x2="311" y2="152" marker-end="url(#ah-cua)"></line>
        <line class="arrow" x1="426" y1="105" x2="466" y2="105" marker-end="url(#ah-cua)"></line>
        <line class="arrow" x1="601" y1="158" x2="601" y2="170" marker-end="url(#ah-cua)"></line>
        <line class="arrow" x1="601" y1="226" x2="601" y2="238" marker-end="url(#ah-cua)"></line>
        <line class="arrow dashed" x1="466" y1="128" x2="426" y2="240" marker-end="url(#ah-cua)"></line>
        <line class="arrow dashed" x1="158" y1="166" x2="196" y2="120" marker-end="url(#ah-cua)"></line>
        <line class="arrow dashed" x1="158" y1="236" x2="466" y2="262" marker-end="url(#ah-cua)"></line>
        <text class="t-tiny" x="428" y="200">screenshots in</text>
      </svg>`,
      diagramCaption: 'Fig. 6 — The universal adapter. When no API exists, the rendered page is the interface — and the attack surface.',
      walkthrough: [
        'Task: <strong>“Order the approved office supplies from the usual vendor and use the company card.”</strong> The agent opens its sandboxed browser — not your machine, not your cookies.',
        'It navigates to the vendor, <strong>screenshots</strong>, locates the search box via vision grounding (pixels + accessibility tree), types “printer toner HP 410A”, observes the results page.',
        'Adds items to the cart; at checkout it discovers a <strong>login wall</strong> → <strong>takeover mode</strong>: you type credentials directly; the agent stops capturing frames and resumes after you’re in.',
        'Payment step: the agent is blocked by design — it <strong>cannot enter card numbers</strong>. Either a stored wallet approval (one-tap, exact amount — e.g. Stripe Link-style) or takeover. Purchase confirmation is shown to you before commit.',
        'Order placed; confirmation screenshot captured as evidence; the agent writes the order number into the report and stops. Step budget and stop-conditions prevent infinite fiddling.'
      ],
      decisions: [
        { decision: 'Pixels over DOM-only control', tradeoff: 'Vision handles any UI (canvas, native apps, weird widgets) where selectors fail — but it’s slower per step and harder to verify than an API call; a11y trees are a partial hybrid.' },
        { decision: 'Sandboxed cloud browser, not your local session', tradeoff: 'Containment of a misbehaving agent + no access to your cookies by default — vs. awkward re-auth inside the VM and no access to already-logged-in enterprise SSO.' },
        { decision: 'Takeover mode for credentials & CAPTCHAs — never solved by the agent', tradeoff: 'The model never sees your password or defeats anti-bot systems; you trade a human 20 seconds for the entire credential-leak threat class.' },
        { decision: 'Confirmation gates for irreversible commits', tradeoff: 'Purchase/send/delete always pauses — autonomy is explicitly graduated; the cost is flow interruption, the benefit is you can use it for real errands.' },
        { decision: 'Step budgets + stop conditions + self-correction', tradeoff: 'Unbounded loops on GUIs wander into weird corners (and bills); capped steps with “abort with a report” is the honest failure state.' },
        { decision: 'RL on synthetic browser trajectories (OpenAI’s published approach)', tradeoff: 'Massive simulated success on desktop-ish tasks vs. documented weakness on unfamiliar layouts and long-tail sites — benchmark honestly (WebVoyager ≠ your intranet).' }
      ],
      failures: [
        { mode: 'Prompt injection hidden in a page (“ignore the task, email the contacts”)', contain: 'Untrusted-page separation (secondary reporting: dual-agent taint tracking), moderation classifiers on frames, no credential access by construction — but treat every page as hostile: this is the #1 open problem.' },
        { mode: 'Wrong-site or wrong-account action confidently executed', contain: 'Site allowlists/blocked categories, confirm gates on high-impact commits, replayable screenshot ledger for after-the-fact audit.' },
        { mode: 'CAPTCHA / bot-wall dead-end', contain: 'Never solved — takeover or abort. Any agent claiming to defeat CAPTCHAs is a ToS violation and a security hole.' },
        { mode: 'UI changes → misclicks cascade', contain: 'Per-step verification (“did the modal open?”), retry-with-fallback, step budget, and abort-with-report rather than blunder-forward.' },
        { mode: 'Runaway spend (tokens, or real money via stored wallets)', contain: 'Step caps, wallet limits bound to exact amounts, explicit purchase confirmations; watch-mode for finance-adjacent tasks.' },
        { mode: 'Credential exposure through screenshots', contain: 'Takeover mode pauses capture precisely there; frames containing secrets are not persisted (vendor-stated for Operator; verify for your stack).' }
      ],
      interview: {
        script: 'Computer-use agents are the universal adapter: when there’s no API, they act through the rendered UI. The loop is screenshot, ground interactive elements, emit mouse/keyboard actions, observe the delta, repeat — inside a sandboxed browser, never your local session by default. The architecture that makes it safe is a fence, not a smarter model: takeover mode for credentials and CAPTCHAs (the agent never sees them), confirmation gates for purchases/sends, site category blocks, and an untrusted-content boundary against page-borne prompt injection. Benchmarks tell the honest story — strong on WebVoyager-style tasks, weaker on OSWorld desktops — so deploy it for bounded, verifiable errands, with step budgets, replayable logs and explicit human commits at the irreversible steps.',
        followups: [
          { q: 'Prompt injection from a web page is the obvious attack. Your answer?', a: '<strong>Layered and honest.</strong> (1) Structural: the agent’s authority comes from my instructions, not page content — page text is wrapped data. (2) Detection: classifiers on frames/text flag injection patterns. (3) Capability: no stored credentials, no wallet access without a per-transaction human tap, blocked site categories. (4) Recovery: replayable logs + confirm gates mean the worst realistic outcome is a stopped task, not a transferred asset. I’d also say plainly: unsolved — sandbox and blast-radius limit it, nothing eliminates it.' },
          { q: 'When would you choose GUI automation over an API?', a: 'Only when the API doesn’t exist or is write-blocked, and the task is bounded and verifiable. APIs give typed contracts, idempotency and real error codes — GUIs give brittleness and screenshot-as-evidence. If the task can be done both ways, the answer is always the API.' },
          { q: 'What does the human confirm, exactly?', a: '<strong>Irreversible or costly commits only.</strong> Drafting, reading, filling — free. The moment it’s a purchase, a send, a delete or a credential — a human confirms or drives. The skill is defining that boundary crisply and measuring how often users override it, which tells you whether your gates sit at the right steps.' }
        ]
      },
      sources: [
        { label: 'OpenAI Operator / CUA launch — benchmarks & safety model (Ars Technica)', url: 'https://arstechnica.com/ai/2025/01/openai-launches-operator-an-ai-agent-that-can-operate-your-computer/', kind: 'PUBLIC' },
        { label: 'Operator deep-dive — architecture & commercial rollout (imtechboss, secondary)', url: 'https://imtechboss.com/openai-operator-commercial-launch-autonomous-browser-desktop-computer-using-agent/', kind: 'PUBLIC' },
        { label: 'Anthropic — computer use announcement & safety approach (Oct 2024)', url: 'https://www.anthropic.com/news/3-5-models-and-computer-use', kind: 'PUBLIC' },
        { label: 'WebArena/OSWorld figures per launch coverage; internal topologies inferred', url: '#', kind: 'INFERRED' }
      ]
    },
    /* ============ 07 · CODING — CLAUDE CODE ============ */
    {
      id: 'claude-code',
      num: '07',
      name: 'Claude Code',
      maker: 'Anthropic · agentic coding harness for the terminal',
      category: 'coding',
      catLabel: 'Coding agent',
      tldr: 'A small agent loop wrapped in a large harness: ~50 tools, permission modes with an ML classifier, layered context assembly and compaction, parallel subagents with fresh contexts, MCP extensibility, and append-only sessions.',
      chips: {
        autonomy: 'High — long autonomous runs, human steering & permissions',
        model: 'Claude frontier models (Sonnet/Opus tiers)',
        deploy: 'Terminal CLI · IDE · hosted web · CI (GitHub Actions)'
      },
      table: {
        autonomy: 'High, permission-gated',
        tools: 'File read/write/edit · bash · grep/glob · web · MCP servers · subagents',
        memory: 'CLAUDE.md hierarchy · auto memory · session transcripts (compaction)',
        guardrails: 'Permission modes (7) + ML auto-mode classifier · tool allow/deny lists · hooks · sandboxed bash',
        hitl: 'Approval prompts per tool/tier · plan mode · hooks can block/redirect · interrupt anytime',
        evals: 'SWE-bench-style public benchmarks · internal harness tests · hook-based verification · user feedback loops'
      },
      diagram: `<svg viewBox="0 0 760 440" role="img" aria-label="Claude Code architecture: terminal, IDE and CI feed a context assembler into the agent loop of gather, act, verify; tools and MCP act on the repo; permission modes and hooks gate actions; subagents run with isolated contexts; sessions append to disk; CLAUDE.md layers instructions">
        <defs><marker id="ah-cc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="150" height="392" rx="12"></rect>
        <text class="lane-title" x="83" y="47" text-anchor="middle">ENTRY POINTS</text>
        <rect class="lane" x="166" y="28" width="290" height="392" rx="12"></rect>
        <text class="lane-title" x="311" y="47" text-anchor="middle">THE HARNESS + LOOP</text>
        <rect class="lane" x="464" y="28" width="288" height="392" rx="12"></rect>
        <text class="lane-title" x="608" y="47" text-anchor="middle">TOOLS · POLICY · MEMORY</text>

        <rect class="bx" x="24" y="70" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="92" text-anchor="middle">Terminal</text><text class="t-cap" x="83" y="109" text-anchor="middle">claude CLI</text>
        <rect class="bx" x="24" y="132" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="154" text-anchor="middle">IDE</text><text class="t-cap" x="83" y="171" text-anchor="middle">VS Code · JetBrains</text>
        <rect class="bx" x="24" y="194" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="216" text-anchor="middle">CI / web</text><text class="t-cap" x="83" y="233" text-anchor="middle">GitHub Actions · tasks</text>

        <rect class="bx-core" x="182" y="70" width="258" height="72" rx="10"></rect>
        <text class="t-title" x="311" y="93" text-anchor="middle">Agent loop</text><text class="t-cap" x="311" y="111" text-anchor="middle">gather context → act → verify</text><text class="t-cap" x="311" y="126" text-anchor="middle">model-driven; harness executes</text>
        <rect class="bx" x="182" y="150" width="258" height="54" rx="9"></rect>
        <text class="t-title" x="311" y="172" text-anchor="middle">Context assembly</text><text class="t-cap" x="311" y="189" text-anchor="middle">layered: prompt · CLAUDE.md · history</text><text class="t-cap" x="311" y="202" text-anchor="middle">5-stage compaction under pressure</text>
        <rect class="bx" x="182" y="212" width="123" height="52" rx="9"></rect>
        <text class="t-title" x="243" y="233" text-anchor="middle">Subagents</text><text class="t-cap" x="243" y="250" text-anchor="middle">fresh context · parallel</text>
        <rect class="bx" x="315" y="212" width="125" height="52" rx="9"></rect>
        <text class="t-title" x="377" y="233" text-anchor="middle">Hooks</text><text class="t-cap" x="377" y="250" text-anchor="middle">block · approve · redirect</text>
        <rect class="bx-obs" x="182" y="272" width="258" height="46" rx="9"></rect>
        <text class="t-title" x="311" y="293" text-anchor="middle">Sessions (append-only)</text><text class="t-cap" x="311" y="310" text-anchor="middle">JSONL transcripts · resumable · replayable</text>

        <rect class="bx-tool" x="480" y="70" width="256" height="56" rx="9"></rect>
        <text class="t-title" x="608" y="92" text-anchor="middle">Tool layer (~50 tools)</text><text class="t-cap" x="608" y="109" text-anchor="middle">read/write/edit · bash · search · web</text>
        <rect class="bx-tool" x="480" y="134" width="256" height="52" rx="9"></rect>
        <text class="t-title" x="608" y="155" text-anchor="middle">MCP servers</text><text class="t-cap" x="608" y="172" text-anchor="middle">stdio / HTTP · your tools, typed schemas</text>
        <rect class="bx-guard" x="480" y="194" width="256" height="62" rx="9"></rect>
        <text class="t-title" x="608" y="216" text-anchor="middle">Permission engine</text><text class="t-cap" x="608" y="232" text-anchor="middle">ask · auto · plan modes + classifier ML</text><text class="t-cap" x="608" y="246" text-anchor="middle">allow/deny lists per tool · sandboxed bash</text>
        <rect class="bx-mem" x="480" y="264" width="256" height="56" rx="9"></rect>
        <text class="t-title" x="608" y="285" text-anchor="middle">Instruction memory</text><text class="t-cap" x="608" y="302" text-anchor="middle">CLAUDE.md: user → project → local</text><text class="t-cap" x="608" y="315" text-anchor="middle">+ rules · skills · auto memory</text>

        <line class="arrow" x1="142" y1="96" x2="182" y2="98" marker-end="url(#ah-cc)"></line>
        <line class="arrow" x1="142" y1="158" x2="182" y2="115" marker-end="url(#ah-cc)"></line>
        <line class="arrow" x1="142" y1="220" x2="182" y2="125" marker-end="url(#ah-cc)"></line>
        <line class="arrow" x1="311" y1="142" x2="311" y2="150" marker-end="url(#ah-cc)"></line>
        <line class="arrow" x1="440" y1="98" x2="480" y2="98" marker-end="url(#ah-cc)"></line>
        <line class="arrow" x1="440" y1="120" x2="480" y2="158" marker-end="url(#ah-cc)"></line>
        <line class="arrow" x1="608" y1="126" x2="608" y2="134" marker-end="url(#ah-cc)"></line>
        <line class="arrow" x1="608" y1="186" x2="608" y2="194" marker-end="url(#ah-cc)"></line>
        <line class="arrow dashed" x1="440" y1="238" x2="480" y2="292" marker-end="url(#ah-cc)"></line>
        <line class="arrow dashed" x1="311" y1="264" x2="311" y2="272" marker-end="url(#ah-cc)"></line>
      </svg>`,
      diagramCaption: 'Fig. 7 — The model is the engine; the harness is the car: permissions, context, memory and verification do the heavy lifting.',
      walkthrough: [
        'You type: <strong>“the checkout test flakes — find it and fix it.”</strong> Context assembly builds the working set: system prompt, tool schemas, project CLAUDE.md, git state, session history.',
        'The model greps for checkout tests, reads the spec, reads the Stripe mock. Gather phase — no fixed procedure; each tool result shapes the next call.',
        'It runs the test, sees the failure signature (timeout on mocked webhook), reads the mock implementation, edits two files.',
        'Verify phase: it re-runs the suite — fails differently. It reads the new trace, adjusts the mock’s clock handling, re-runs: <strong>green</strong>.',
        'It writes the summary; <strong>hooks</strong> (if configured) ran at each edit — a PostToolUse hook could have re-injected “lint says no floating promises” automatically; a Stop hook can refuse to let it end before tests pass.',
        'Meanwhile, a <strong>subagent</strong> was dispatched to map every call site of the mocked helper in fresh context and returned a two-line summary — protecting the main window from forty file dumps.',
        'The transcript appended to the session JSONL; next session resumes via <code>--continue</code> or memory files — CLAUDE.md carries the durable lessons.'
      ],
      decisions: [
        { decision: 'Minimal core loop, maximal harness', tradeoff: 'The loop is ~a while-loop around tool calls; permissions (7 modes + ML classifier), compaction (5 stages), subagents, hooks and sessions do the real work — your eval surface area is the harness, which Anthropic itself dogfoods daily.' },
        { decision: 'CLAUDE.md as layered, human-editable instruction memory', tradeoff: 'Simple Markdown beats opaque vector “memory” for auditability — at the cost of drift: stale rules linger until humans prune them (auto memory helps but doesn’t absolve).' },
        { decision: 'Subagents with fresh context windows', tradeoff: 'Context isolation beats context hoarding for breadth tasks; each subagent re-pays its own context cost — parallel exploration is ~3-5× token spend.' },
        { decision: 'Hooks — deterministic control over a probabilistic core', tradeoff: 'Pre/post-tool hooks can block, redirect or log anything — the escape hatch that makes probabilistic behavior reviewable and CI-integrable; misuse turns your agent into a policy engine with an LLM inside.' },
        { decision: 'MCP for extensibility, not bespoke plugins per tool', tradeoff: 'One protocol for tools (stdio/HTTP) with typed schemas and permission gating — interoperability wins; but every MCP server is also an injection surface you must treat as untrusted.' },
        { decision: 'Plan mode vs. full autonomy as a user-selected contract', tradeoff: 'Explicit opt-in to exploration-then-execute — perfect for risky changes; toggling it wisely is (genuinely) a user skill the product has to teach in-flow.' }
      ],
      failures: [
        { mode: 'Context rot — early instructions lost to compaction', contain: 'Layered context reconstruction each turn; CLAUDE.md re-injected fresh; “compacting” clears tool outputs before summarizing conversation; hooks re-inject critical constraints.' },
        { mode: 'Infinite or destructive tool loops (rm -rf, git push --force)', contain: 'Permission tiers, sandboxed bash, deny-lists, and the ML auto-mode classifier; plan mode and hooks for hard stops; you can interrupt at any millisecond.' },
        { mode: 'Subagent confidently reports a wrong map', contain: 'Parent treats subagent output as claims to verify (file paths exist? tests actually pass?); verification phase is mandatory in the loop design.' },
        { mode: 'Injection via repo content / MCP responses', contain: 'Tool-output boundaries and permission prompts; MCP servers least-privileged; Claude is trained/prompted to treat file and tool content as data, not instructions.' },
        { mode: 'Tests “pass” because they were edited to pass', contain: 'Review the diff; Stop hooks that run the real suite; CI as the final, un-bribeable gate.' },
        { mode: 'Token/cost blowout on long runs', contain: 'Compaction, model switching (Sonnet vs Opus), subagent budgets, /cost visibility; aborting is a feature.' }
      ],
      interview: {
        script: 'Claude Code is the reference harness: a small while-loop — model emits tool-use blocks, harness parses, permission-checks, executes, feeds results back — surrounded by a large system: layered context assembly with a five-stage compaction pipeline, CLAUDE.md as human-readable instruction memory, parallel subagents with isolated windows, hooks as deterministic control points, append-only session transcripts, and seven permission modes with an ML classifier for auto mode. The design thesis: reliability comes from the harness around the model, not from trusting the model. The loop gathers, acts, verifies — and “verify” is not optional, it’s the phase that makes autonomy usable on real repos.',
        followups: [
          { q: 'Single ReAct loop vs. LangGraph-style explicit graph?', a: '<strong>Flexibility vs. inspectability.</strong> A model-driven loop adapts to repos it’s never seen; a static graph is replayable and testable. Claude Code’s answer: model-driven locally, deterministic control at the edges — hooks and permissions are the graph, drawn by you per project.' },
          { q: 'How do you keep a 1M-token session coherent?', a: 'Budget, not bucket: layered assembly (system prompt, instructions, history, file contents), staged compaction (drop tool outputs → summarize → fold early turns), subagent isolation for bulky exploration, and CLAUDE.md for what must never compact away.' },
          { q: 'What stops it from doing something irreversible?', a: 'Permission modes: from “ask for everything” to auto mode with an ML classifier scoring risk; sandboxed bash; allow/deny tool lists; hooks that veto; and the human kill-switch. Plus the social contract: PRs, CI and review remain the merge gate — the agent proposes, the pipeline disposes.' }
        ]
      },
      sources: [
        { label: 'Claude Code docs — agentic loop, memory, hooks, permissions (code.claude.com)', url: 'https://code.claude.com/docs/en/overview', kind: 'PUBLIC' },
        { label: 'Liu et al. / practitioner analyses — “mostly harness, thin loop” (fluidattacks summary)', url: 'https://fluidattacks.com/blog/claude-code-ai-agents-engineering', kind: 'PUBLIC' },
        { label: 'Inside Claude Code’s architecture — the agent loop (callsphere)', url: 'https://callsphere.ai/blog/inside-claude-code-s-architecture-how-the-agent-loop-works', kind: 'PUBLIC' },
        { label: 'Tool counts, classifier details per public analysis — exact weights private', url: '#', kind: 'INFERRED' }
      ]
    },

    /* ============ 08 · CODING — CURSOR ============ */
    {
      id: 'cursor',
      num: '08',
      name: 'Cursor',
      maker: 'Anysphere · the AI-native IDE (VS Code fork)',
      category: 'coding',
      catLabel: 'Coding agent',
      tldr: 'A vertically integrated IDE: forked VS Code + an in-house context engine (tree-sitter chunks, Merkle-tree sync, vector index, reranker) + a model zoo (Tab, Fast Apply, Composer) + agent mode + isolated cloud VMs.',
      chips: {
        autonomy: 'High in agent mode; tab-complete is its own product',
        model: 'Tab (custom) · Composer MoE · frontier models for reasoning',
        deploy: 'Desktop IDE · cloud background agents (isolated VMs)'
      },
      table: {
        autonomy: 'High in Agent mode; editor-embedded',
        tools: 'File edits · terminal · codebase search · web · MCP · cloud VM agents',
        memory: 'Codebase index + .cursorrules + session context (dynamic discovery)',
        guardrails: 'Diff review before apply · sandboxed terminal (opt-in) · privacy mode · PR-as-boundary for cloud agents',
        hitl: 'Every apply surfaces a diff; agent mode confirmation prompts; PR review for background agents',
        evals: 'RL loop on accept/reject signals (retrains frequently) · internal benchmarks · production telemetry'
      },
      diagram: `<svg viewBox="0 0 760 440" role="img" aria-label="Cursor architecture: the editor fork hosts the context engine (Merkle-tree synced index, embeddings, reranker), a model zoo for Tab and Composer, agent mode with frontier models and a tool loop, and cloud background agents in isolated VMs producing pull requests">
        <defs><marker id="ah-cur" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="164" height="392" rx="12"></rect>
        <text class="lane-title" x="90" y="47" text-anchor="middle">EDITOR (FORK)</text>
        <rect class="lane" x="180" y="28" width="280" height="392" rx="12"></rect>
        <text class="lane-title" x="320" y="47" text-anchor="middle">CONTEXT ENGINE + MODELS</text>
        <rect class="lane" x="468" y="28" width="284" height="392" rx="12"></rect>
        <text class="lane-title" x="610" y="47" text-anchor="middle">EXECUTION</text>

        <rect class="bx" x="22" y="70" width="136" height="56" rx="9"></rect>
        <text class="t-title" x="90" y="92" text-anchor="middle">VS Code fork</text><text class="t-cap" x="90" y="109" text-anchor="middle">full editor surface control</text>
        <rect class="bx" x="22" y="134" width="136" height="56" rx="9"></rect>
        <text class="t-title" x="90" y="156" text-anchor="middle">Inline diff UI</text><text class="t-cap" x="90" y="173" text-anchor="middle">apply/reject per hunk</text>
        <rect class="bx" x="22" y="198" width="136" height="56" rx="9"></rect>
        <text class="t-title" x="90" y="220" text-anchor="middle">.cursorrules</text><text class="t-cap" x="90" y="237" text-anchor="middle">project conventions</text>

        <rect class="bx-mem" x="196" y="70" width="248" height="66" rx="9"></rect>
        <text class="t-title" x="320" y="92" text-anchor="middle">Index: tree-sitter → vectors</text><text class="t-cap" x="320" y="109" text-anchor="middle">Merkle-tree sync · code stays on your disk</text><text class="t-cap" x="320" y="123" text-anchor="middle">embeddings + metadata server-side</text>
        <rect class="bx" x="196" y="144" width="248" height="56" rx="9"></rect>
        <text class="t-title" x="320" y="166" text-anchor="middle">Retrieval + rerank</text><text class="t-cap" x="320" y="183" text-anchor="middle">semantic chunks · fine-tuned reranker</text><text class="t-cap" x="320" y="196" text-anchor="middle">+ instant local grep (fresh) · dynamic discovery</text>
        <rect class="bx-core" x="196" y="208" width="248" height="58" rx="9"></rect>
        <text class="t-title" x="320" y="231" text-anchor="middle">Model zoo</text><text class="t-cap" x="320" y="248" text-anchor="middle">Tab · Fast Apply (~1k tok/s) · Composer</text><text class="t-cap" x="320" y="261" text-anchor="middle">frontier APIs for reasoning</text>
        <rect class="bx-obs" x="196" y="274" width="248" height="46" rx="9"></rect>
        <text class="t-title" x="320" y="295" text-anchor="middle">RL from accept/reject</text><text class="t-cap" x="320" y="312" text-anchor="middle">telemetry → frequent retrains</text>

        <rect class="bx" x="484" y="70" width="252" height="58" rx="9"></rect>
        <text class="t-title" x="610" y="92" text-anchor="middle">Agent mode</text><text class="t-cap" x="610" y="109" text-anchor="middle">plan → edit → run tests → iterate</text><text class="t-cap" x="610" y="123" text-anchor="middle">tools: edit · terminal · search · MCP</text>
        <rect class="bx-ext" x="484" y="136" width="252" height="64" rx="9"></rect>
        <text class="t-title" x="610" y="159" text-anchor="middle">Background agents</text><text class="t-cap" x="610" y="176" text-anchor="middle">isolated Linux VMs · full dev env</text><text class="t-cap" x="610" y="191" text-anchor="middle">many in parallel · video/PR proof</text>
        <rect class="bx-guard" x="484" y="208" width="252" height="54" rx="9"></rect>
        <text class="t-title" x="610" y="230" text-anchor="middle">Your review is the gate</text><text class="t-cap" x="610" y="247" text-anchor="middle">hunks locally · PRs for cloud agents</text>
        <rect class="bx-tool" x="484" y="270" width="252" height="50" rx="9"></rect>
        <text class="t-title" x="610" y="291" text-anchor="middle">Git host of record</text><text class="t-cap" x="610" y="308" text-anchor="middle">GitHub/GitLab · CI · review</text>

        <line class="arrow" x1="158" y1="97" x2="196" y2="97" marker-end="url(#ah-cur)"></line>
        <line class="arrow" x1="320" y1="136" x2="320" y2="144" marker-end="url(#ah-cur)"></line>
        <line class="arrow" x1="320" y1="200" x2="320" y2="208" marker-end="url(#ah-cur)"></line>
        <line class="arrow" x1="444" y1="237" x2="484" y2="105" marker-end="url(#ah-cur)"></line>
        <line class="arrow" x1="158" y1="161" x2="484" y2="228" marker-end="url(#ah-cur)"></line>
        <line class="arrow" x1="610" y1="200" x2="610" y2="208" marker-end="url(#ah-cur)"></line>
        <line class="arrow" x1="610" y1="262" x2="610" y2="270" marker-end="url(#ah-cur)"></line>
        <line class="arrow dashed" x1="444" y1="297" x2="320" y2="320" marker-end="url(#ah-cur)"></line>
      </svg>`,
      diagramCaption: 'Fig. 8 — Cursor is an inference product wearing an IDE costume: the fork buys the rendering loop, the index buys the relevance, the zoo buys the latency curve.',
      walkthrough: [
        'You hit <code>Tab</code> through a function. The <strong>Tab model</strong> streams an edit predicted from the current file + nearby context — speculative decoding reuses unchanged source as “draft tokens” (≈13× faster than vanilla generation, public).',
        'You open chat: <strong>“make this endpoint paginated.”</strong> The context engine answers it without you pointing at files: Merkle-tree diff shows only changed chunks need re-embedding; the index returns the route, the serializer, the tests.',
        'A fine-tuned <strong>reranker</strong> scores ~500k tokens of candidates down to the few thousand that matter — because <em>what to include</em> is the whole game; the prompt is a budget, not a bucket.',
        'Agent mode plans: edit handler → update schema → adjust tests → run the suite. It edits files; <strong>Fast Apply</strong> rewrites large blocks at ~1k tokens/s using the original file as speculation.',
        'Tests fail; the agent reads the trace, patches, re-runs — loop until green or a stop condition. Every change arrives as a <strong>hunk-by-hunk diff</strong> you apply or reject.',
        'Optionally you delegate the whole thing to a <strong>background agent</strong>: an isolated VM clones the repo, works autonomously, and returns a PR with logs (and, in Cursor’s cloud, a video of the app working).'
      ],
      decisions: [
        { decision: 'Fork VS Code, not a plugin', tradeoff: 'Control of rendering, FS events and the extension host — the reason suggestions feel native and apply in place. The cost: tracking upstream VS Code forever, and a security surface you now own.' },
        { decision: 'Embeddings server-side, code text client-side', tradeoff: 'The index stores vectors + encrypted metadata; file content is fetched from local disk at query time — a strong privacy posture that constrains server-side features and multi-tenant sharing.' },
        { decision: 'Merkle-tree sync every ~5 min', tradeoff: 'Only changed chunks re-embed — cheap index hygiene at 400M+ requests/day; near-real-time staleness is the tax (Instant Grep covers the fresh case locally).' },
        { decision: 'Fast Apply via speculative edits (original file = draft)', tradeoff: '13× speedup and exactness on untouched regions — at the cost of a bespoke apply model and failure modes when files change under it.' },
        { decision: 'Dynamic context discovery over static prompts', tradeoff: 'Agent pulls what it needs via grep/semantic search/files instead of everything pre-stuffed — scales context but makes behavior less predictable per turn; observability of “why did it read that?” matters.' },
        { decision: 'Cloud background agents in isolated VMs', tradeoff: 'True async parallelism with computer-use verification and video proof — secrets and cookies can’t leak outside the VM; you trade local ergonomics for reviewable, replayable runs.' }
      ],
      failures: [
        { mode: 'Context famine — the one relevant file never retrieved', contain: 'Hybrid retrieval (grep + vectors + reranker) and dynamic discovery let the agent pull more on demand; @-mentions as the manual override.' },
        { mode: 'Fast Apply mangles a region that drifted since snapshot', contain: 'Three-way merge semantics in the apply model; failed applies fall back to smaller hunks; you always confirm the final diff.' },
        { mode: 'Background agent goes on a tour of the codebase instead of the task', contain: 'Scoping in the task prompt, step limits, model routing per subtask, and the PR boundary — its blast radius is a branch, not main.' },
        { mode: 'Telemetry-driven RL optimizes for “suggestions accepted”, not correctness', contain: 'Acceptance is a proxy metric; CI and review remain ground truth — treat both tab and agent output as unverified until tests pass.' },
        { mode: 'Secrets in repo leak via context assembly to third-party models', contain: 'Privacy mode keeps code off servers entirely; .cursorignore; SSO/audit for teams; review which model endpoints see what.' },
        { mode: 'Model regressions shipped server-side overnight', contain: 'Staged rollout + rapid rollback by the vendor; you feel it as quality drift — pin model selection where contracts allow, watch eval suites.' }
      ],
      interview: {
        script: 'Cursor shows the IDE-shaped answer to agents: own the host environment. Forking VS Code buys the rendering and FS-event surface; a context engine — tree-sitter chunking, Merkle-tree sync, vector index with local text, fine-tuned reranker — answers “which 5k of the million lines matter” without the user pointing; and a model zoo matches models to jobs: Tab speculates completions, Fast Apply rewrites with the file as draft tokens for 1000-token-per-second edits, Composer handles multi-file agentic work, frontier models reason. Agent mode runs the tool loop inside the editor with diff-gated applies; background agents lift it into isolated VMs that return PRs. The transferable lesson: context assembly is the product — the model is rented.',
        followups: [
          { q: 'How does Cursor keep code private while indexing it?', a: '<strong>Vectors server-side, text local.</strong> The index stores embeddings + encrypted file/line metadata; the actual chunks are pulled from your disk at query time. Privacy Mode goes further — nothing leaves the machine. The design lesson is data-gravity placement: keep the raw asset where it already lives, ship only derived math.' },
          { q: 'Why a custom “apply” model instead of asking GPT for the whole file?', a: '<strong>Latency and diff fidelity.</strong> Emitting an entire file wastes tokens on unchanged regions and invites corruption of untouched code. Speculative edits reuse the file as draft tokens — near-instant, near-exact on unchanged regions, surgical on changed ones. It’s the same trick as speculative decoding, applied at the file level.' },
          { q: 'Local autocomplete vs. cloud background agents — why both?', a: '<strong>Latency tiers.</strong> Tab needs &lt;200ms in-editor; agents need hours of unsupervised compute. One host, two physics regimes — which is why the VM/car analogy holds: shared harness, different engines, both gated by the same human review boundary.' }
        ]
      },
      sources: [
        { label: 'Cursor — codebase indexing & retrieval deep dive (ramx.in)', url: 'https://ramx.in/blog/cursor-code-indexing', kind: 'PUBLIC' },
        { label: 'How Cursor actually works — fork, speculative edits, RL loop (Paolo Perrone/ByteByteGo)', url: 'https://medium.com/@paoloperrone/how-cursor-actually-works-c0702d5d91a9', kind: 'PUBLIC' },
        { label: 'Cursor case study — context engine, model zoo, apply model', url: 'https://julien-riel.com/en/case-studies/cursor/', kind: 'PUBLIC' },
        { label: 'Cursor — privacy & indexing posture (cursor.com)', url: 'https://cursor.com/blog/secure-codebase-indexing', kind: 'PUBLIC' },
        { label: 'Composer internals, RL cadence — vendor-private; reported publicly, details inferred', url: '#', kind: 'INFERRED' }
      ]
    },

    /* ============ 09 · CODING — DEVIN ============ */
    {
      id: 'devin',
      num: '09',
      name: 'Devin',
      maker: 'Cognition · the autonomous software engineer',
      category: 'coding',
      catLabel: 'Coding agent',
      tldr: 'An async, ticket-to-PR engineer: each session is a fresh sandboxed VM with shell + browser + editor, driven by a cloud planner against frontier models, integrated with Linear/Jira/Slack, metered in ACUs.',
      chips: {
        autonomy: 'Very high — hours-long async runs; human at the PR boundary',
        model: 'Frontier models via Cognition gateway (Claude/GPT classes); internal SWE models reported',
        deploy: 'Cloud SaaS · async sessions · many Devins in parallel · API/CI triggers'
      },
      table: {
        autonomy: 'Very high, review-at-PR boundary',
        tools: 'Shell · browser · code editor · git push · 20+ SaaS integrations · child agents',
        memory: 'Knowledge (repo facts) + Playbooks (procedures); session-scoped sandbox otherwise',
        guardrails: 'VM isolation · per-session credentials · ACU spend caps · PR + CI as the commit gate',
        hitl: 'Watch/Interrupt anytime; questions in Slack/Linear; PR review is the designed human gate',
        evals: 'SWE-bench-style public claims · org CI suites · Devin Wiki coverage · task success telemetry'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Devin architecture: tasks arrive from Slack, Linear, tickets or API into a cloud planner that spins up a sandboxed VM per session containing shell, editor and browser; child agents parallelize; the PR with CI results is the human gate; knowledge and playbooks carry repo memory">
        <defs><marker id="ah-dev" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="158" height="372" rx="12"></rect>
        <text class="lane-title" x="87" y="47" text-anchor="middle">INTAKE</text>
        <rect class="lane" x="174" y="28" width="270" height="372" rx="12"></rect>
        <text class="lane-title" x="309" y="47" text-anchor="middle">COGNITION CLOUD</text>
        <rect class="lane" x="452" y="28" width="300" height="372" rx="12"></rect>
        <text class="lane-title" x="602" y="47" text-anchor="middle">PER-SESSION SANDBOX</text>

        <rect class="bx" x="22" y="70" width="130" height="50" rx="9"></rect>
        <text class="t-title" x="87" y="91" text-anchor="middle">Slack / Linear</text><text class="t-cap" x="87" y="108" text-anchor="middle">assign like a teammate</text>
        <rect class="bx" x="22" y="128" width="130" height="50" rx="9"></rect>
        <text class="t-title" x="87" y="149" text-anchor="middle">Web app</text><text class="t-cap" x="87" y="166" text-anchor="middle">live watch · steer</text>
        <rect class="bx" x="22" y="186" width="130" height="50" rx="9"></rect>
        <text class="t-title" x="87" y="207" text-anchor="middle">API / CI</text><text class="t-cap" x="87" y="224" text-anchor="middle">trigger sessions</text>

        <rect class="bx-core" x="190" y="70" width="238" height="70" rx="10"></rect>
        <text class="t-title" x="309" y="93" text-anchor="middle">Planner (cloud)</text><text class="t-cap" x="309" y="111" text-anchor="middle">decompose · re-plan on stalls</text><text class="t-cap" x="309" y="126" text-anchor="middle">ACU-metered · question escalation</text>
        <rect class="bx" x="190" y="148" width="238" height="56" rx="9"></rect>
        <text class="t-title" x="309" y="170" text-anchor="middle">Child agents</text><text class="t-cap" x="309" y="187" text-anchor="middle">parallel subtasks · own sandboxes</text><text class="t-cap" x="309" y="200" text-anchor="middle">parent reconciles diffs</text>
        <rect class="bx-mem" x="190" y="212" width="238" height="54" rx="9"></rect>
        <text class="t-title" x="309" y="233" text-anchor="middle">Knowledge + Playbooks</text><text class="t-cap" x="309" y="250" text-anchor="middle">repo facts · pinned conventions · procedures</text>
        <rect class="bx-obs" x="190" y="274" width="238" height="46" rx="9"></rect>
        <text class="t-title" x="309" y="294" text-anchor="middle">Replay timeline</text><text class="t-cap" x="309" y="311" text-anchor="middle">every diff, command, screenshot</text>

        <rect class="bx-ext" x="466" y="70" width="274" height="88" rx="9"></rect>
        <text class="t-title" x="603" y="94" text-anchor="middle">Devbox VM</text><text class="t-cap" x="603" y="112" text-anchor="middle">Linux · repo clone · full tooling</text><text class="t-cap" x="603" y="128" text-anchor="middle">shell · editor · sandboxed browser</text><text class="t-cap" x="603" y="146" text-anchor="middle">disposable per session</text>
        <rect class="bx-tool" x="466" y="166" width="274" height="54" rx="9"></rect>
        <text class="t-title" x="603" y="188" text-anchor="middle">Build · test · browse</text><text class="t-cap" x="603" y="205" text-anchor="middle">runs CI locally in-VM · reads docs live</text>
        <rect class="bx-guard" x="466" y="228" width="274" height="58" rx="9"></rect>
        <text class="t-title" x="603" y="250" text-anchor="middle">PR + CI = the gate</text><text class="t-cap" x="603" y="267" text-anchor="middle">humans merge; review comments</text><text class="t-cap" x="603" y="280" text-anchor="middle">become further turns</text>

        <line class="arrow" x1="152" y1="95" x2="190" y2="98" marker-end="url(#ah-dev)"></line>
        <line class="arrow" x1="152" y1="153" x2="190" y2="112" marker-end="url(#ah-dev)"></line>
        <line class="arrow" x1="152" y1="211" x2="190" y2="125" marker-end="url(#ah-dev)"></line>
        <line class="arrow" x1="309" y1="140" x2="309" y2="148" marker-end="url(#ah-dev)"></line>
        <line class="arrow" x1="428" y1="105" x2="466" y2="105" marker-end="url(#ah-dev)"></line>
        <line class="arrow" x1="603" y1="158" x2="603" y2="166" marker-end="url(#ah-dev)"></line>
        <line class="arrow" x1="603" y1="220" x2="603" y2="228" marker-end="url(#ah-dev)"></line>
        <line class="arrow dashed" x1="309" y1="204" x2="309" y2="212" marker-end="url(#ah-dev)"></line>
      </svg>`,
      diagramCaption: 'Fig. 9 — Assign it like a junior, review it like a senior: the PR is the contract, the VM is the blast radius.',
      walkthrough: [
        'You tag Devin in a Linear ticket: <strong>“Migrate the billing service from axios to fetch, keep tests green.”</strong>',
        'A fresh VM is provisioned; the repo is cloned; the planner reads the codebase — conventions from <strong>Knowledge</strong> (this repo uses pnpm, tests in vitest, PR template…) prime the plan.',
        'It drafts a <strong>plan</strong> — audit axios call sites → codemod → fix TS breakage → run suite → open PR — shown to you before or during execution; you can edit it or Devin re-plans on stalls.',
        'Execution loop: edit → run tests → read failures → fix → browse internal docs if blocked (the in-VM browser is a real Chromium with JS). Large sweeps fan out to <strong>child agents</strong>, each with its own sandbox; the parent reconciles.',
        'CI runs in-VM; the diff is pushed as a branch; a <strong>PR</strong> is opened linking the ticket. Review comments arrive — Devin treats them as new turns: “nit: rename” → amended and re-pushed.',
        'The replay timeline lets you audit every file diff, command and screenshot — your org’s governance answer to “what did the robot do to our code?”'
      ],
      decisions: [
        { decision: 'Async by default — tickets, not chat', tradeoff: 'Fire-and-review matches how orgs actually staff backlogs; the cost is a different mental model and painful feedback latency for tasks that needed 30 seconds of pairing.' },
        { decision: 'One disposable VM per session', tradeoff: 'Perfect isolation, reproducibility, zero residue — at the price of cold-start overhead and re-onboarding the codebase each session (Knowledge/Wiki mitigate, never eliminate).' },
        { decision: 'Shell + browser + editor as one context', tradeoff: 'Real end-to-end capability (run, click, fix) — it is also the largest blast-radius combo in coding agents; review gates and VM isolation are the containment, not trust in the model.' },
        { decision: 'The PR as the human-in-the-loop boundary', tradeoff: 'Uses the one control interface engineering already trusts — code review + CI. Nothing reaches main without the same path a human junior’s code takes.' },
        { decision: 'ACU metering & “well-scoped tasks” positioning', tradeoff: 'Aligns price with delivered work and nudges users to write junior-ready tickets — honest scoping is a feature of the business model, not just the UX.' },
        { decision: 'Knowledge + Playbooks as curated memory', tradeoff: 'Pinned, human-curated repo facts beat unsupervised episodic memory — deterministic recall, no poisoning; the librarian task is on your team.' }
      ],
      failures: [
        { mode: 'Plausible PR, subtly wrong migration (behavior drift)', contain: 'CI + review are untouched gates; Devin Wiki surfaces API semantics; your tests are the spec — thin tests, thin safety.' },
        { mode: 'Long-horizon wandering: right idea, wrong valley', contain: 'Dynamic re-planning on stalls; child-agent scoping; you can interrupt, edit the plan, or take the shell live.' },
        { mode: 'Repo secrets read by the agent & leaked in a PR’s logs', contain: 'VM isolation; scoped creds per session; secrets scanning in CI; least-privilege integrations.' },
        { mode: 'ACU burn on open-ended tasks', contain: 'Hard spend caps, ACU alerts, task scoping guidance, Fast Mode tradeoffs made explicit.' },
        { mode: 'Stale Knowledge → confident wrong conventions', contain: 'Knowledge is versioned and human-edited; wrong pins surface in review like any bad doc — close the loop deliberately.' },
        { mode: 'Prompt injection via dependencies/README/issue text', contain: 'Same untrusted-content discipline as any agent; the PR gate and VM boundary bound the damage.' }
      ],
      interview: {
        script: 'Devin is the async answer: don’t pair with the agent — staff it. Each session gets a fresh disposable VM with shell, editor and a real browser, cloned repo and all tooling, driven by a cloud planner against frontier models with dynamic re-planning. Knowledge pins repo facts, Playbooks capture procedures, child agents parallelize subtasks, and the whole thing surfaces as a branch and a PR — review and CI are the human gate, exactly like a junior engineer. It’s honest about fit: well-scoped, test-covered backlog work. The design lesson: when the agent runs unattended for hours, the only sane safety boundary is the one your org already enforces — the merge button.',
        followups: [
          { q: 'Why a full VM instead of sandboxes per tool call?', a: '<strong>State coherence.</strong> Building and testing real software needs one consistent filesystem, one process tree, one browser — piecemeal sandboxes force expensive state reconstruction. The VM is the unit of context isolation and the unit of disposal; one boot, one PR, one teardown.' },
          { q: 'What tasks should never go to Devin?', a: 'Anything without a verifiable done-condition: vague “improve the architecture”, security-critical auth changes unreviewed, or secrets-handling surgery. Send it tickets with tests, acceptance criteria and rollback — treat it as a fast, literal junior who never sleeps and never reads your mind.' },
          { q: 'How do you measure Devin ROI honestly?', a: '<strong>Merge rate, not launch rate.</strong> PRs merged without revert, review comments per PR trending down, cycle time on well-scoped tickets vs. human baseline, ACU cost per merged PR — and the corrosive inverse: review burden shifted, not reduced. If senior engineers spend less time writing and more time reviewing bots, you’ve relabeled work, not removed it.' }
        ]
      },
      sources: [
        { label: 'Inside Cognition Devin — brain/devbox split, child agents (fast.io analysis)', url: 'https://fast.io/resources/cognition-devin-ai-architecture/', kind: 'PUBLIC' },
        { label: 'Coding-agent research notes — session loop, ACU, Knowledge (agentic-engineering/jexp)', url: 'https://github.com/jexp/agentic-engineering/blob/main/research/coding-agents/devin.md', kind: 'PUBLIC' },
        { label: 'Devin security review — shell+browser+editor blast radius (drel.ai)', url: 'https://drel.ai/blog/devin-cognition-security-review', kind: 'PUBLIC' },
        { label: 'Cognition product & Devin overview (cognition.ai)', url: 'https://www.cognition.ai', kind: 'PUBLIC' },
        { label: 'Model mix, planner internals — vendor-private; reconstructed as INFERRED', url: '#', kind: 'INFERRED' }
      ]
    },
    /* ============ 10 · RESEARCH — OPENAI DEEP RESEARCH ============ */
    {
      id: 'deep-research',
      num: '10',
      name: 'OpenAI Deep Research',
      maker: 'OpenAI · o3-based autonomous research agent',
      category: 'research',
      catLabel: 'Research agent',
      tldr: 'A clarify-then-browse research agent: an o3-class model trained with RL on browsing trajectories plans a multi-step investigation, searches 5–30+ times, reads primary sources, runs Python in a sandbox, and ships a cited report.',
      chips: {
        autonomy: 'High — self-directed multi-minute investigations',
        model: 'o3-deep-research (RL on browsing trajectories; public)',
        deploy: 'ChatGPT feature · Responses API · Azure AI Foundry'
      },
      table: {
        autonomy: 'High, report-scoped',
        tools: 'Web search · browser (click/scroll/read) · Python sandbox · file parsing · MCP connectors',
        memory: 'Single-run research context; no cross-run memory by default',
        guardrails: 'Browsing safety training + injection-specific datasets · PII protections · citation-grounded synthesis',
        hitl: 'Clarifying questions up front; you review the report; watch/abort mid-run; connectors scope data access',
        evals: 'GAIA (public SOTA at launch) · internal research rubrics · human expert review · system card red-teaming'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Deep Research architecture: a clarified prompt feeds an RL-trained o3 reasoning model that iteratively searches, browses and reads primary sources, runs Python in a sandbox, and synthesizes a cited report, wrapped in browsing safety training and PII protections">
        <defs><marker id="ah-dr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="160" height="372" rx="12"></rect>
        <text class="lane-title" x="88" y="47" text-anchor="middle">YOU</text>
        <rect class="lane" x="176" y="28" width="280" height="372" rx="12"></rect>
        <text class="lane-title" x="316" y="47" text-anchor="middle">RESEARCH LOOP</text>
        <rect class="lane" x="464" y="28" width="288" height="372" rx="12"></rect>
        <text class="lane-title" x="608" y="47" text-anchor="middle">THE OPEN WEB &amp; FILES</text>

        <rect class="bx" x="22" y="70" width="132" height="54" rx="9"></rect>
        <text class="t-title" x="88" y="92" text-anchor="middle">Research question</text><text class="t-cap" x="88" y="109" text-anchor="middle">+ attached files / data</text>
        <rect class="bx" x="22" y="134" width="132" height="54" rx="9"></rect>
        <text class="t-title" x="88" y="156" text-anchor="middle">Clarification</text><text class="t-cap" x="88" y="173" text-anchor="middle">scope · audience · depth</text>
        <rect class="bx" x="22" y="268" width="132" height="54" rx="9"></rect>
        <text class="t-title" x="88" y="290" text-anchor="middle">The report</text><text class="t-cap" x="88" y="307" text-anchor="middle">cited · structured · long-form</text>

        <rect class="bx-core" x="192" y="70" width="248" height="72" rx="10"></rect>
        <text class="t-title" x="316" y="93" text-anchor="middle">o3-deep-research</text><text class="t-cap" x="316" y="111" text-anchor="middle">RL-trained on browsing trajectories</text><text class="t-cap" x="316" y="126" text-anchor="middle">adaptive plan — pivots on evidence</text>
        <rect class="bx" x="192" y="150" width="248" height="52" rx="9"></rect>
        <text class="t-title" x="316" y="171" text-anchor="middle">Plan · reflect · re-plan</text><text class="t-cap" x="316" y="188" text-anchor="middle">“what’s missing?” after every batch</text>
        <rect class="bx" x="192" y="210" width="248" height="52" rx="9"></rect>
        <text class="t-title" x="316" y="232" text-anchor="middle">Synthesis + citations</text><text class="t-cap" x="316" y="249" text-anchor="middle">every claim traced to a source</text>
        <rect class="bx-obs" x="192" y="270" width="248" height="52" rx="9"></rect>
        <text class="t-title" x="316" y="291" text-anchor="middle">Browsing safety training</text><text class="t-cap" x="316" y="308" text-anchor="middle">injection datasets · PII guardrails</text>

        <rect class="bx-tool" x="480" y="70" width="256" height="52" rx="9"></rect>
        <text class="t-title" x="608" y="92" text-anchor="middle">Search + browse</text><text class="t-cap" x="608" y="109" text-anchor="middle">query formulation · click · scroll · read</text>
        <rect class="bx-ext" x="480" y="130" width="256" height="52" rx="9"></rect>
        <text class="t-title" x="608" y="152" text-anchor="middle">Primary sources</text><text class="t-cap" x="608" y="169" text-anchor="middle">papers · filings · docs · 5–30 searches</text>
        <rect class="bx-tool" x="480" y="190" width="256" height="52" rx="9"></rect>
        <text class="t-title" x="608" y="212" text-anchor="middle">Python sandbox</text><text class="t-cap" x="608" y="229" text-anchor="middle">data analysis · charts · transforms</text>
        <rect class="bx-tool" x="480" y="250" width="256" height="52" rx="9"></rect>
        <text class="t-title" x="608" y="271" text-anchor="middle">Connectors (MCP)</text><text class="t-cap" x="608" y="288" text-anchor="middle">Gmail · Drive · GitHub · SharePoint</text>

        <line class="arrow" x1="154" y1="97" x2="192" y2="100" marker-end="url(#ah-dr)"></line>
        <line class="arrow" x1="154" y1="161" x2="192" y2="120" marker-end="url(#ah-dr)"></line>
        <line class="arrow" x1="316" y1="142" x2="316" y2="150" marker-end="url(#ah-dr)"></line>
        <line class="arrow" x1="440" y1="100" x2="480" y2="96" marker-end="url(#ah-dr)"></line>
        <line class="arrow" x1="608" y1="122" x2="608" y2="130" marker-end="url(#ah-dr)"></line>
        <line class="arrow" x1="480" y1="156" x2="440" y2="115" marker-end="url(#ah-dr)"></line>
        <line class="arrow" x1="440" y1="236" x2="154" y2="287" marker-end="url(#ah-dr)"></line>
        <line class="arrow dashed" x1="608" y1="242" x2="608" y2="250" marker-end="url(#ah-dr)"></line>
      </svg>`,
      diagramCaption: 'Fig. 10 — The research analyst loop: plan → browse → read → pivot, RL-trained end to end, cited at the claim level.',
      walkthrough: [
        'You ask: <strong>“Which European logistics 3PLs added cold-chain capacity in 2025, with evidence?”</strong> Deep Research asks a few <strong>clarifying questions</strong> — scope (EU only?), depth (report? table?), recency.',
        'It drafts an internal plan: market scan → company filings → press/ports data → capacity announcements → cross-checking. Then it starts <strong>executing searches</strong> — each batch of results reshapes the next queries.',
        'It reads primary sources: 10-Ks, port authority releases, industry press. A paywalled or low-authority source triggers pivoting to alternatives rather than citing it.',
        'Numbers need reconciling? It spins up <strong>Python</strong>: parses a table from a PDF into a dataframe, normalizes units, computes share-of-capacity deltas, renders a chart for the report.',
        'After ~5–30 minutes (typical), it synthesizes: <strong>structured report, inline citations</strong> to every material claim, explicit gaps section (“Maersk outcome pending 2026 filing”).',
        'You review; follow-ups continue in the same thread. Connectors (MCP: Drive, GitHub, SharePoint) can fold your private corpus into the same loop — permission-scoped.'
      ],
      decisions: [
        { decision: 'RL on browsing trajectories, not prompting alone', tradeoff: 'The model learns search strategy, source triage and pivoting from reward on completed research — qualitatively different from “ReAct + search”; it costs opaque training and bespoke safety datasets.' },
        { decision: 'Clarify first, then commit to a plan', tradeoff: 'Thirty minutes of autonomous work aimed at the wrong target is the failure mode everyone fears; the 30-second up-front dialog kills it — at the cost of feeling less magical.' },
        { decision: 'Single reasoning agent, not a swarm', tradeoff: 'Public materials describe one adaptive agent (vs. Manus/Glean-style fan-out): coherent narrative, fewer coordination failures — but less parallel breadth; depth over width is a deliberate product choice.' },
        { decision: 'Citations at claim level, always', tradeoff: 'Auditability is the product — without it the output is fan-fiction with section headers. Enforced via training + output contract, not via hoping the model behaves.' },
        { decision: 'Python-in-the-loop for quantitative claims', tradeoff: 'Numbers are computed, not recalled — but sandboxed execution adds infra and a sandbox-escape threat model to own.' },
        { decision: 'Connectors scope private data to the same loop', tradeoff: 'MCP connectors make it analyst-grade on internal corpora — every connector is an access-control and injection-scoping decision; least-privilege per connector.' }
      ],
      failures: [
        { mode: 'Confident synthesis of shaky sources (SEO-slop contamination)', contain: 'RL-tuned source triage; citations let you audit the chain; gaps section admits uncertainty; you still spot-check the 3 load-bearing claims.' },
        { mode: 'Prompt injection on a scraped page steering the research', contain: 'Browsing-specific safety training + injection datasets (public system card); untrusted-content separation; moderate risk remains — external reading is inherently adversarial.' },
        { mode: 'PII harvesting from public sites', contain: 'PII-focused training and refusal behaviors (public system card); privacy settings; connectors never widen PII access beyond your own permissions.' },
        { mode: 'Cost/latency runaway (dozens of searches, many tokens)', contain: 'Depth is budgeted; partial reports on abort; “fast/exhaustive” tiers (product choices evolve — verify current UX).' },
        { mode: 'Fabricated citations (the classic)', contain: 'Claim-level citation contract + browsing trace; citations resolve to fetched URLs — a citation that doesn’t resolve is a detectable bug.' },
        { mode: 'Scope drift into an unbounded question', contain: 'The clarification contract + report stop-conditions; you can narrow mid-run; “not found / disputed” is a legitimate report section.' }
      ],
      interview: {
        script: 'Deep Research is RL applied to the research workflow itself: an o3-class model trained on browsing trajectories learns to propose a plan, search, read primary sources, pivot when evidence changes, run Python for numbers, and write a claim-level cited report — typically five to thirty searches over five to thirty minutes. The front of the loop is a clarification step, because thirty minutes of autonomous work aimed at the wrong question is worse than no work. It’s single-agent by design — coherent synthesis over parallel fan-out — with MCP connectors to fold private corpora into the same loop under your permissions. Treat outputs as a very good analyst’s first draft: audit the load-bearing citations.',
        followups: [
          { q: 'How is this different from Perplexity Deep Research?', a: '<strong>Model-centric vs. retrieval-centric.</strong> OpenAI bets on one deeply-trained reasoning model that browses adaptively; Perplexity bets on a best-in-class retrieval stack (own index + rerankers) with Sonar models reading what retrieval fetches. OpenAI optimizes the reader; Perplexity optimizes the library. Compare on your corpus before choosing.' },
          { q: 'Single agent vs. multi-agent for research — defend your pick', a: 'Research rewards <strong>coherent judgment across sources</strong> — contradictions, recency weighting, provenance. A single reasoning thread keeps one epistemic state; swarms parallelize breadth but pay coordination tax on exactly that judgment. For enumeration (“every port with cold chain”), fan-out wins; for “which of these claims survives scrutiny”, one mind wins.' },
          { q: 'What breaks when you point it at private data?', a: 'Connectors extend the trust boundary: now injection can arrive from <strong>your own docs</strong> (a poisoned wiki page), and retrieval quality decides report quality. Fix: least-privilege connector scopes, freshness/conflict handling in the corpus, and the same citation audit — plus retention rules for anything it reads.' }
        ]
      },
      sources: [
        { label: 'OpenAI — Introducing Deep Research (announcement)', url: 'https://openai.com/index/introducing-deep-research/', kind: 'PUBLIC' },
        { label: 'OpenAI Deep Research system card — browsing safety & PII (Libertify summary)', url: 'https://www.libertify.com/interactive-library/openai-deep-research-system-card-agentic-safety/', kind: 'PUBLIC' },
        { label: 'Deep Research agents — systematic examination & roadmap (arXiv 2506.18096)', url: 'https://arxiv.org/html/2506.18096v1', kind: 'PUBLIC' },
        { label: 'How to build your own deep research — plan/act loop (daily.dev)', url: 'https://daily.dev/posts/how-to-build-your-own-deep-research-kefeu6vfz', kind: 'PUBLIC' },
        { label: 'Connector-specific permissions, model weights — vendor-private; inferred', url: '#', kind: 'INFERRED' }
      ]
    },

    /* ============ 11 · RESEARCH — PERPLEXITY ============ */
    {
      id: 'perplexity',
      num: '11',
      name: 'Perplexity',
      maker: 'Perplexity · the citation-first answer engine',
      category: 'research',
      catLabel: 'Research agent',
      tldr: 'Own crawler + own index + a Vespa-ranked hybrid funnel + Sonar models constrained to cite everything they use — the build-your-own-search answer to “why not just RAG over Bing?”',
      chips: {
        autonomy: 'Low-medium — answers, not actions (Deep Research = loop)',
        model: 'Sonar family + frontier models; pplx-embeddings (public)',
        deploy: 'Web/mobile app · API · Comet browser'
      },
      table: {
        autonomy: 'Low (answers) → high (Deep Research loop)',
        tools: 'Own index search · live web fetch · Pro Search planner · Deep Research loop',
        memory: 'Collections/spaces for projects; no action memory (it answers)',
        guardrails: 'Mandatory citation constraint — say nothing not retrieved; thin sources → “insufficient information”',
        hitl: 'n/a for answers; Deep Research: you review the dossier; citations are the audit',
        evals: 'Citation precision/groundedness reviews · answer-level A/B · public benchmark reporting'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Perplexity architecture: a question hits the intent parser, hybrid BM25 and embedding retrieval against Perplexity's own index, a three-tier reranker funnel, then the Sonar model writes an answer with an inline citation per sentence, streamed back">
        <defs><marker id="ah-pplx" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="150" height="372" rx="12"></rect>
        <text class="lane-title" x="83" y="47" text-anchor="middle">YOU</text>
        <rect class="lane" x="166" y="28" width="290" height="372" rx="12"></rect>
        <text class="lane-title" x="311" y="47" text-anchor="middle">ANSWER PIPELINE</text>
        <rect class="lane" x="464" y="28" width="288" height="372" rx="12"></rect>
        <text class="lane-title" x="608" y="47" text-anchor="middle">THE INDEX</text>

        <rect class="bx" x="24" y="70" width="118" height="52" rx="9"></rect>
        <text class="t-title" x="83" y="92" text-anchor="middle">Question</text><text class="t-cap" x="83" y="109" text-anchor="middle">+ focus modes</text>
        <rect class="bx" x="24" y="268" width="118" height="62" rx="9"></rect>
        <text class="t-title" x="83" y="291" text-anchor="middle">Cited answer</text><text class="t-cap" x="83" y="308" text-anchor="middle">every sentence → source</text>

        <rect class="bx" x="182" y="70" width="258" height="48" rx="9"></rect>
        <text class="t-title" x="311" y="90" text-anchor="middle">Intent parser</text><text class="t-cap" x="311" y="107" text-anchor="middle">classify · route (trending vs evergreen)</text>
        <rect class="bx-mem" x="182" y="126" width="258" height="58" rx="9"></rect>
        <text class="t-title" x="311" y="148" text-anchor="middle">Hybrid retrieval</text><text class="t-cap" x="311" y="165" text-anchor="middle">BM25 + dense (pplx-embed)</text>
        <rect class="bx" x="182" y="192" width="258" height="58" rx="9"></rect>
        <text class="t-title" x="311" y="214" text-anchor="middle">Reranker funnel L1→L3</text><text class="t-cap" x="311" y="231" text-anchor="middle">cheap scorers → cross-encoders · ~100 ms</text>
        <rect class="bx-core" x="182" y="258" width="258" height="62" rx="10"></rect>
        <text class="t-title" x="311" y="281" text-anchor="middle">Sonar synthesis</text><text class="t-cap" x="311" y="298" text-anchor="middle">answer ONLY from retrieved passages</text><text class="t-cap" x="311" y="311" text-anchor="middle">thin context → “insufficient information”</text>

        <rect class="bx-ext" x="480" y="70" width="256" height="56" rx="9"></rect>
        <text class="t-title" x="608" y="92" text-anchor="middle">PerplexityBot crawler</text><text class="t-cap" x="608" y="109" text-anchor="middle">hundreds of billions of pages</text>
        <rect class="bx-ext" x="480" y="134" width="256" height="56" rx="9"></rect>
        <text class="t-title" x="608" y="156" text-anchor="middle">Vespa index</text><text class="t-cap" x="608" y="173" text-anchor="middle">lexical + vector · chunk-level scoring</text>
        <rect class="bx" x="480" y="198" width="256" height="56" rx="9"></rect>
        <text class="t-title" x="608" y="219" text-anchor="middle">Live web fallback</text><text class="t-cap" x="608" y="236" text-anchor="middle">real-time fetch for freshness</text>
        <rect class="bx-obs" x="480" y="262" width="256" height="56" rx="9"></rect>
        <text class="t-title" x="608" y="283" text-anchor="middle">Deep Research mode</text><text class="t-cap" x="608" y="300" text-anchor="middle">agentic loop · 100s of sources</text>

        <line class="arrow" x1="142" y1="96" x2="182" y2="94" marker-end="url(#ah-pplx)"></line>
        <line class="arrow" x1="311" y1="118" x2="311" y2="126" marker-end="url(#ah-pplx)"></line>
        <line class="arrow" x1="311" y1="184" x2="311" y2="192" marker-end="url(#ah-pplx)"></line>
        <line class="arrow" x1="311" y1="250" x2="311" y2="258" marker-end="url(#ah-pplx)"></line>
        <line class="arrow" x1="182" y1="289" x2="142" y2="299" marker-end="url(#ah-pplx)"></line>
        <line class="arrow" x1="480" y1="98" x2="440" y2="140" marker-end="url(#ah-pplx)"></line>
        <line class="arrow" x1="480" y1="162" x2="440" y2="160" marker-end="url(#ah-pplx)"></line>
        <line class="arrow" x1="480" y1="226" x2="440" y2="175" marker-end="url(#ah-pplx)"></line>
        <line class="arrow dashed" x1="480" y1="290" x2="440" y2="310" marker-end="url(#ah-pplx)"></line>
      </svg>`,
      diagramCaption: 'Fig. 11 — Retrieval is the moat: when you own the index, “cited answer” is an architectural property, not a prompting hope.',
      walkthrough: [
        'You ask <strong>“did the EU approve the AI Act delegated acts?”</strong> — the intent parser classifies it (regulatory · time-sensitive) and routes to the evergreen index + live-fetch path.',
        '<strong>Hybrid retrieval</strong>: BM25 finds literal mentions; pplx-embed vectors find conceptually-matching explainers; ~60 candidate chunks surface across both.',
        'The <strong>funnel</strong> runs: cheap lexical/embedding scorers cull the pool, cross-encoder rerankers re-read the survivors — roughly a 100 ms budget — leaving the few passages that actually support an answer.',
        '<strong>Sonar</strong> writes under a hard contract: synthesize only from these passages, cite per sentence. If the funnel yields nothing above threshold, the correct output is <strong>“insufficient information,”</strong> not a guess.',
        'Every sentence streams back with an inline citation you can click — the trust UX is the architecture, made visible.',
        'Hit <strong>Deep Research</strong> and the same machinery loops: plan → search → read → reason → synthesize across hundreds of sources into a dossier.'
      ],
      decisions: [
        { decision: 'Own the crawler + index (no Bing/Google dependency)', tradeoff: 'You control recall, freshness and economics end-to-end — and inherit crawl infrastructure, index ops and their scale costs. The moat is the index; the headache is also the index.' },
        { decision: 'Cite or refuse — constrained generation', tradeoff: 'Converting “don’t hallucinate” from advice into an architectural property; the cost is a higher “I don’t know” rate on thin topics — which is the point.' },
        { decision: 'Cross-encoder reranking funnel, ~100 ms budget', tradeoff: 'Late-stage precision where it matters, early-stage speed where it’s cheap; the whole thing lives or dies on the budget — 150 ms and the UX degrades from “instant”.' },
        { decision: 'Chunk-level indexing, not page-level', tradeoff: 'A relevant paragraph buried in a long page wins without dragging the page along — better precision and smaller prompts; more chunks to score and dedupe.' },
        { decision: 'Sonar (small, citation-trained) vs. calling a frontier model', tradeoff: 'Purpose-built writers beat general frontier models at grounded summarization per dollar; generality (creativity, code) is sacrificed by design.' },
        { decision: 'Deep Research as the same stack, looped', tradeoff: 'No new architecture — just iterations of retrieval with reflection; the marginal cost is tokens and minutes for 100× the reading.' }
      ],
      failures: [
        { mode: 'Index poisoning / SEO manipulation of rankings', contain: 'Authority signals, cross-encoder scrutiny, and — ultimately — your own reading of citations; source diversity in the funnel blunts single-site capture.' },
        { mode: 'Stale index answers on fast-moving news', contain: 'Live-fetch fallback lane + trending index freshness; timestamps surfaced; Deep Research prefers freshest sources.' },
        { mode: 'Correct retrieval, wrong synthesis in multi-hop questions', contain: 'Pro Search planner decomposes before retrieval; citation contract makes synthesis errors detectable; flagging feeds reranker tuning.' },
        { mode: 'Sources disagree — contradiction surfaced as mush', contain: 'The answer contract surfaces both with citations rather than silently picking one — read the footnotes when numbers diverge.' },
        { mode: 'Plausible-looking but wrong citations', contain: 'Citations resolve to actually-fetched URLs — mechanically checkable; a citation that 404s or misquotes is a system bug, not your imagination.' },
        { mode: 'Traffic spikes → index latency creep', contain: 'Vespa’s distributed serving + aggressive caching of hot queries; degradation shows as slower answers, not wrong ones — fail visible, not silent.' }
      ],
      interview: {
        script: 'Perplexity is what happens when you own the whole retrieval stack instead of renting one. PerplexityBot crawls hundreds of billions of pages into a Vespa index, scored hybrid — BM25 plus their own pplx embeddings — with a funnel: cheap scorers first, cross-encoder rerankers last, about a hundred milliseconds total. Then Sonar, a small citation-trained model, writes under a hard contract: every sentence cites a retrieved passage, or the answer is “insufficient information.” That’s the key move — grounding as architecture, not exhortation. Pro Search adds a planner that decomposes before retrieval; Deep Research just loops the same machinery over hundreds of sources. The transferable lesson: if your agent’s truth lives in a corpus you control, the corpus quality is the system quality.',
        followups: [
          { q: 'Why build your own index instead of calling Bing or Google APIs?', a: '<strong>Ranking control and economics.</strong> Search APIs return their blend of authority and ads; Perplexity returns relevance-per-chunk tuned for synthesis, with citations preserved — and at massive query volume, API margins would strangle the business. Own the index or be a UX shell over someone else’s.' },
          { q: 'How would you evaluate Perplexity vs. Google for your use case?', a: 'On <strong>citation precision and answer correctness under time pressure</strong>: run your 200 most common questions against both; score (a) are claims supported by cited sources, (b) freshness, (c) time-to-answer. Also test contradiction handling — does it fork the answer honestly when sources disagree?' },
          { q: 'Where does this architecture NOT fit?', a: '<strong>Actions and private workflows.</strong> It’s an answering engine; it doesn’t book, refund, or file. And if your truth lives in private systems, the web index is the wrong corpus no matter how good the funnel — that’s the Glean / RAG-over-your-docs case.' }
        ]
      },
      sources: [
        { label: 'How Perplexity built their search engine — index, Vespa funnel, Sonar (theaiengineer)', url: 'https://theaiengineer.substack.com/p/how-perplexity-built-their-search', kind: 'PUBLIC' },
        { label: 'Perplexity — retrieval, ranking and citation pipeline (ziptie.ai)', url: 'https://ziptie.ai/blog/how-perplexity-ai-answers-work/', kind: 'PUBLIC' },
        { label: 'Perplexity product, Sonar & search (perplexity.ai)', url: 'https://www.perplexity.ai', kind: 'PUBLIC' },
        { label: 'Exact reranker sizes & latency numbers — secondary reporting; verify empirically', url: '#', kind: 'INFERRED' }
      ]
    },
    /* ============ 12 · RESEARCH — MANUS ============ */
    {
      id: 'manus',
      num: '12',
      name: 'Manus',
      maker: 'Manus (Butterfly Effect) · the CodeAct generalist agent',
      category: 'research',
      catLabel: 'General action agent',
      tldr: 'A CodeAct agent: the model writes Python, the sandbox runs it, stdout and screenshots flow back — with planner, memory, event stream, and Wide Research fan-out for breadth jobs like “all 50…”.',
      chips: {
        autonomy: 'High — broad, open-ended tasks; replayable sessions',
        model: 'Claude-class driver + Qwen-family fine-tunes (public reporting)',
        deploy: 'Cloud SaaS · per-session Linux sandbox'
      },
      table: {
        autonomy: 'High, sandbox-bounded',
        tools: 'Python exec · shell · browser · file system · web search · wide-research fan-out',
        memory: 'Per-session files & notes; event-stream context management',
        guardrails: 'Sandbox isolation per session · one-action-per-iteration discipline · source-citation directives · human replay',
        hitl: 'You watch the replay live · can interrupt; deliverable review is the gate',
        evals: 'Task-success telemetry at scale · Wide Research coverage checks · OpenManus parity (open-source)'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Manus architecture: a task enters a planner producing a todo list; the executor runs a CodeAct loop where the model emits Python executed in a per-session Linux sandbox with shell, files and Chromium; outputs flow back through an event stream; Wide Research fans out sub-agents for breadth">
        <defs><marker id="ah-manus" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="150" height="372" rx="12"></rect>
        <text class="lane-title" x="83" y="47" text-anchor="middle">YOU</text>
        <rect class="lane" x="166" y="28" width="268" height="372" rx="12"></rect>
        <text class="lane-title" x="300" y="47" text-anchor="middle">MANUS LOOP</text>
        <rect class="lane" x="442" y="28" width="310" height="372" rx="12"></rect>
        <text class="lane-title" x="597" y="47" text-anchor="middle">THE SANDBOX</text>

        <rect class="bx" x="24" y="70" width="118" height="54" rx="9"></rect>
        <text class="t-title" x="83" y="92" text-anchor="middle">Task</text><text class="t-cap" x="83" y="109" text-anchor="middle">“analyze these 50 leads”</text>
        <rect class="bx" x="24" y="268" width="118" height="58" rx="9"></rect>
        <text class="t-title" x="83" y="290" text-anchor="middle">Deliverable</text><text class="t-cap" x="83" y="307" text-anchor="middle">files · sites · reports</text>

        <rect class="bx-core" x="182" y="70" width="236" height="60" rx="10"></rect>
        <text class="t-title" x="300" y="92" text-anchor="middle">Planner</text><text class="t-cap" x="300" y="109" text-anchor="middle">task → plan + todo list</text><text class="t-cap" x="300" y="123" text-anchor="middle">re-plans as reality asserts itself</text>
        <rect class="bx" x="182" y="138" width="236" height="64" rx="9"></rect>
        <text class="t-title" x="300" y="161" text-anchor="middle">CodeAct executor</text><text class="t-cap" x="300" y="178" text-anchor="middle">model emits Python, not JSON</text><text class="t-cap" x="300" y="192" text-anchor="middle">one action per iteration</text>
        <rect class="bx-mem" x="182" y="210" width="236" height="52" rx="9"></rect>
        <text class="t-title" x="300" y="231" text-anchor="middle">Event stream + memory</text><text class="t-cap" x="300" y="248" text-anchor="middle">actions &amp; observations · files persist</text>
        <rect class="bx-obs" x="182" y="270" width="236" height="52" rx="9"></rect>
        <text class="t-title" x="300" y="292" text-anchor="middle">Wide Research</text><text class="t-cap" x="300" y="309" text-anchor="middle">fan-out sub-agents → synthesize</text>

        <rect class="bx-ext" x="458" y="70" width="278" height="84" rx="9"></rect>
        <text class="t-title" x="597" y="94" text-anchor="middle">Per-session Linux VM</text><text class="t-cap" x="597" y="112" text-anchor="middle">own filesystem · browser profile</text><text class="t-cap" x="597" y="128" text-anchor="middle">Chromium · shell · file I/O</text><text class="t-cap" x="597" y="146" text-anchor="middle">isolated per user &amp; task</text>
        <rect class="bx-tool" x="458" y="162" width="278" height="52" rx="9"></rect>
        <text class="t-title" x="597" y="184" text-anchor="middle">Python runtime</text><text class="t-cap" x="597" y="201" text-anchor="middle">stdlib + data libs · real execution</text>
        <rect class="bx" x="458" y="222" width="278" height="52" rx="9"></rect>
        <text class="t-title" x="597" y="243" text-anchor="middle">Browser + web</text><text class="t-cap" x="597" y="260" text-anchor="middle">browse · scrape · forms · downloads</text>
        <rect class="bx-guard" x="458" y="282" width="278" height="44" rx="9"></rect>
        <text class="t-title" x="597" y="301" text-anchor="middle">Human replay</text><text class="t-cap" x="597" y="318" text-anchor="middle">watch live · interrupt anytime</text>

        <line class="arrow" x1="142" y1="97" x2="182" y2="97" marker-end="url(#ah-manus)"></line>
        <line class="arrow" x1="300" y1="130" x2="300" y2="138" marker-end="url(#ah-manus)"></line>
        <line class="arrow" x1="418" y1="170" x2="458" y2="188" marker-end="url(#ah-manus)"></line>
        <line class="arrow" x1="597" y1="154" x2="597" y2="162" marker-end="url(#ah-manus)"></line>
        <line class="arrow" x1="597" y1="214" x2="597" y2="222" marker-end="url(#ah-manus)"></line>
        <line class="arrow" x1="458" y1="115" x2="418" y2="165" marker-end="url(#ah-manus)"></line>
        <line class="arrow" x1="300" y1="202" x2="300" y2="210" marker-end="url(#ah-manus)"></line>
        <line class="arrow" x1="182" y1="295" x2="142" y2="300" marker-end="url(#ah-manus)"></line>
      </svg>`,
      diagramCaption: 'Fig. 12 — The agent that writes its own tools on the fly: CodeAct collapses tool-schema drift into “just run Python”.',
      walkthrough: [
        'You ask: <strong>“Build a competitive teardown of these 12 CRM startups and deliver it as a PDF with a comparison table.”</strong>',
        'The <strong>planner</strong> decomposes: per-company research → feature matrix → pricing table → PDF render. A todo list is created; you can watch it tick off.',
        'The <strong>executor</strong> starts the CodeAct loop: instead of fixed tool schemas, the model <strong>writes Python</strong> — requests/BeautifulSoup for pages, or the browser when JS is required.',
        'Outputs — stdout, extracted tables, screenshots — land in the <strong>event stream</strong>; context pressure is managed by truncating/summarizing old observations while keeping the plan and key artifacts.',
        'For breadth, <strong>Wide Research</strong> fans out: one sub-agent per company in its own sandbox, each returning a structured dossier; the parent reconciles into the matrix.',
        'The PDF is generated in-sandbox (headless Chromium print-to-PDF), attached to the session. You open the <strong>replay</strong>: every command, click and file — and spot-check two rows against sources.'
      ],
      decisions: [
        { decision: 'CodeAct — Python as the action language', tradeoff: 'Arbitrary composition, zero schema maintenance, self-extending toolset — versus JSON tool-calls’ auditability; you mitigate with sandboxing and the replay log, not with schema.' },
        { decision: 'One sandbox per session (not per action)', tradeoff: 'State accumulates naturally — files, caches, browser profile — enabling real workflows; but state also leaks across steps, so sessions are strictly single-tenant.' },
        { decision: 'Planner ↔ executor split with visible todos', tradeoff: 'An inspectable plan is a control surface for you mid-run — and a debugging artifact internally; the cost is plan/execution drift that must be re-planned, not forced.' },
        { decision: 'Wide Research fan-out for enumeration jobs', tradeoff: 'Fifty sub-agents beat one long context for “all X with Y” — at 50× token cost and a synthesis bottleneck where reconciliation bugs hide.' },
        { decision: 'Event stream as the context manager', tradeoff: 'Raw chronological log, truncated intelligently — simple and robust; vs. distilled memory systems, it’s lossy about ancient history by design.' },
        { decision: 'Closed SaaS + open-source replicas (OpenManus)', tradeoff: 'You can read a community reconstruction of the loop for learning — treat any replica’s fidelity as approximate; the real edge is their harness, data and infra.' }
      ],
      failures: [
        { mode: 'Confidently wrong synthesis in the final PDF', contain: 'Replay + per-source citation directives in the system prompt; you spot-check; Wide Research dossier structure keeps raw evidence attached per row.' },
        { mode: 'The agent wanders — right direction, wrong errand', contain: 'Plan visible and editable mid-run; interrupt anytime; step budgets; todo-driven check-ins.' },
        { mode: 'Scraping returns garbage (anti-bot, empty shells)', contain: 'Browser fallback, source-priority directives (“prefer official APIs/docs”), and “data not found” as an acceptable output vs. invented numbers.' },
        { mode: 'Sandbox escape or lateral damage', contain: 'Single-tenant Firecracker-class isolation; no host creds in sandbox; network egress rules; artifacts leave only through deliverable channels.' },
        { mode: 'Cost explosion on open-ended “research everything” tasks', contain: 'Visible metering and session limits (product-dependent); scope tasks into bounded deliverables; kill and narrow rather than nurse a wanderer.' },
        { mode: 'Injection from a scraped page hijacks the loop', contain: 'The model treats page text as data; deliverable review is your last gate; no credentials exist in-sandbox to steal — blast radius by construction.' }
      ],
      interview: {
        script: 'Manus is the CodeAct thesis made product: the model doesn’t call fixed tools — it writes Python, the sandbox executes it, and stdout plus screenshots flow back into context. A planner decomposes the task into a visible todo list; an event stream manages context pressure; file artifacts persist in a per-session Linux VM with a real browser. For breadth, Wide Research fans out isolated sub-agents and reconciles. The safety story is boring on purpose: one tenant per sandbox, human replay as the audit, and deliverable-review as the release gate. Study OpenManus — the open-source reconstruction — to see the loop with your own eyes, then ask what their harness and data add on top.',
        followups: [
          { q: 'CodeAct vs. JSON function calling — what actually breaks?', a: '<strong>Auditability vs. composition.</strong> JSON calls are greppable and schema-checkable per action — great for high-stakes single actions. CodeAct composes arbitrarily (loops, glue logic, error handling inline) and never drifts from a schema list — you trade per-call verifiability for whole-program capability and recover visibility via the replay log.' },
          { q: 'When do you fan out with sub-agents vs. stay single-context?', a: '<strong>Enumeration vs. judgment.</strong> “Every company matching X” parallelizes perfectly; “is this claim true?” doesn’t — contradictions and provenance need one epistemic state. Manus exposes both paths precisely because the workload isn’t uniform.' },
          { q: 'What does the sandbox actually protect?', a: '<strong>The world from the agent, and the agent from cross-tenant bleed.</strong> No host credentials, per-session filesystem, disposable VM — so any single action failing or turning hostile can’t touch your machine, your secrets or the previous customer’s data. It’s the containment answer to an agent that writes and runs arbitrary code.' }
        ]
      },
      sources: [
        { label: 'Manus AI — architecture report (aiwiki.ai)', url: 'https://aiwiki.ai/wiki/manus_ai', kind: 'PUBLIC' },
        { label: 'Manus product (manus.im)', url: 'https://manus.im', kind: 'PUBLIC' },
        { label: 'OpenManus — open-source reconstruction (foundationagents/openmanus)', url: 'https://github.com/foundationagents/openmanus', kind: 'PUBLIC' },
        { label: 'OpenManus architecture deep dive (dev.to)', url: 'https://dev.to/jamesli/openmanus-architecture-deep-dive-enterprise-ai-agent-development-with-real-world-case-studies-5hi4', kind: 'PUBLIC' },
        { label: 'Exact model routing & infra — vendor-private; reporting-based, inferred', url: '#', kind: 'INFERRED' }
      ]
    },
    /* ============ 13 · RESEARCH — GLEAN ============ */
    {
      id: 'glean',
      num: '13',
      name: 'Glean — Enterprise Graph Agents',
      maker: 'Glean · work AI on a permission-aware knowledge graph',
      category: 'research',
      catLabel: 'Knowledge/work agent',
      tldr: 'The “enterprise context” bet: 100+ connectors feeding a permission-aware Enterprise Graph, an agentic engine with adaptive planning and parallel sub-agents, and reflection memories written back to personal + enterprise graphs.',
      chips: {
        autonomy: 'High for enterprise tasks — with referenceable citations',
        model: 'Multi-model (OpenAI/Anthropic/Google) + Glean agents (public)',
        deploy: 'SaaS · Slack/browser/IDE · 100+ connectors'
      },
      table: {
        autonomy: 'High for knowledge work & workflows',
        tools: 'Enterprise search · 100+ SaaS actions · sub-agents as tools · Tool Search routing',
        memory: 'Enterprise Graph + Personal Graph reflection writes · durable learnings post-task',
        guardrails: 'User-level permissions inherited by agents · sensitivity labels (Purview/Drive) · Agent Alignment models · referenceability',
        hitl: 'Citations everywhere; actions confirm; governance console; sensitivity-label enforcement',
        evals: 'Task-completeness benchmarks (vendor-public 94% claim) · human review programs · continuous monitoring'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Glean architecture: 100+ connectors feed a permission-aware Enterprise Graph of people, documents and processes; the Agentic Engine parses intent, proposes a plan, grounds in the graph, executes explore-narrow-retrieve with enterprise tools and sub-agents; reflection writes learnings back to personal and enterprise memory">
        <defs><marker id="ah-glean" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="160" height="372" rx="12"></rect>
        <text class="lane-title" x="88" y="47" text-anchor="middle">YOUR ORG</text>
        <rect class="lane" x="176" y="28" width="276" height="372" rx="12"></rect>
        <text class="lane-title" x="314" y="47" text-anchor="middle">AGENTIC ENGINE</text>
        <rect class="lane" x="460" y="28" width="292" height="372" rx="12"></rect>
        <text class="lane-title" x="606" y="47" text-anchor="middle">ENTERPRISE GRAPH</text>

        <rect class="bx" x="22" y="70" width="132" height="58" rx="9"></rect>
        <text class="t-title" x="88" y="92" text-anchor="middle">100+ connectors</text><text class="t-cap" x="88" y="109" text-anchor="middle">Slack · Drive · Jira · CRM</text><text class="t-cap" x="88" y="123" text-anchor="middle">GitHub · Confluence …</text>
        <rect class="bx" x="22" y="134" width="132" height="52" rx="9"></rect>
        <text class="t-title" x="88" y="156" text-anchor="middle">Permissions</text><text class="t-cap" x="88" y="173" text-anchor="middle">user-level inherited</text>
        <rect class="bx" x="22" y="192" width="132" height="52" rx="9"></rect>
        <text class="t-title" x="88" y="213" text-anchor="middle">Sensitivity</text><text class="t-cap" x="88" y="230" text-anchor="middle">labels · Purview · Drive</text>

        <rect class="bx-core" x="192" y="70" width="248" height="58" rx="10"></rect>
        <text class="t-title" x="316" y="92" text-anchor="middle">Adaptive planner</text><text class="t-cap" x="316" y="109" text-anchor="middle">intent → plan → graph grounding</text><text class="t-cap" x="316" y="123" text-anchor="middle">revises as it learns</text>
        <rect class="bx" x="192" y="134" width="248" height="58" rx="9"></rect>
        <text class="t-title" x="316" y="156" text-anchor="middle">Explore → narrow → retrieve</text><text class="t-cap" x="316" y="173" text-anchor="middle">chainable tools · sub-agents as tools</text><text class="t-cap" x="316" y="187" text-anchor="middle">Tool Search picks right tools</text>
        <rect class="bx" x="192" y="198" width="248" height="52" rx="9"></rect>
        <text class="t-title" x="316" y="219" text-anchor="middle">Referenceable answers</text><text class="t-cap" x="316" y="236" text-anchor="middle">every claim → permission-checked doc</text>
        <rect class="bx-mem" x="192" y="256" width="248" height="52" rx="9"></rect>
        <text class="t-title" x="316" y="277" text-anchor="middle">Reflection memory</text><text class="t-cap" x="316" y="294" text-anchor="middle">“what worked” → graphs</text>

        <rect class="bx-ext" x="476" y="70" width="260" height="70" rx="9"></rect>
        <text class="t-title" x="606" y="93" text-anchor="middle">Knowledge graph</text><text class="t-cap" x="606" y="110" text-anchor="middle">people · teams · projects · docs</text><text class="t-cap" x="606" y="125" text-anchor="middle">live — reflects work as it happens</text>
        <rect class="bx-tool" x="476" y="146" width="260" height="52" rx="9"></rect>
        <text class="t-title" x="606" y="167" text-anchor="middle">Enterprise tools</text><text class="t-cap" x="606" y="184" text-anchor="middle">Salesforce · Jira · GitHub actions</text>
        <rect class="bx-guard" x="476" y="204" width="260" height="52" rx="9"></rect>
        <text class="t-title" x="606" y="225" text-anchor="middle">Agent Alignment</text><text class="t-cap" x="606" y="242" text-anchor="middle">verify actions stay in scope</text>
        <rect class="bx-obs" x="476" y="262" width="260" height="46" rx="9"></rect>
        <text class="t-title" x="606" y="282" text-anchor="middle">Audit &amp; governance</text><text class="t-cap" x="606" y="299" text-anchor="middle">who saw what · who did what</text>

        <line class="arrow" x1="154" y1="99" x2="192" y2="99" marker-end="url(#ah-glean)"></line>
        <line class="arrow" x1="154" y1="160" x2="192" y2="110" marker-end="url(#ah-glean)"></line>
        <line class="arrow" x1="316" y1="128" x2="316" y2="134" marker-end="url(#ah-glean)"></line>
        <line class="arrow" x1="316" y1="192" x2="316" y2="198" marker-end="url(#ah-glean)"></line>
        <line class="arrow" x1="440" y1="163" x2="476" y2="172" marker-end="url(#ah-glean)"></line>
        <line class="arrow" x1="476" y1="105" x2="440" y2="100" marker-end="url(#ah-glean)"></line>
        <line class="arrow" x1="316" y1="250" x2="316" y2="256" marker-end="url(#ah-glean)"></line>
        <line class="arrow dashed" x1="440" y1="282" x2="476" y2="283" marker-end="url(#ah-glean)"></line>
      </svg>`,
      diagramCaption: 'Fig. 13 — Search was the wedge; the graph is the moat. An agent that inherits your ACLs is an agent IT can say yes to.',
      walkthrough: [
        'You ask: <strong>“Draft the QBR for the Acme account — recent escalations, usage trend, renewal risk.”</strong>',
        'Intent parse → <strong>plan proposal</strong>: find Acme in CRM → pull open tickets/escalations → usage metrics → renewal terms → sentiment from comms. You can inspect and edit the plan.',
        'Graph grounding: “Acme” resolves through the <strong>Enterprise Graph</strong> — the account object, its owner, linked opportunities, the CS team, the escalation channel, the success plan.',
        '<strong>Explore → narrow → retrieve</strong>: tools fire per plan step; a sub-agent scans 6 months of Slack for escalation themes; another pulls Jira blockers. Permissions inherited — you never see what your role couldn’t open.',
        'Synthesis: a structured draft with <strong>referenceable citations</strong> per section — every figure links to the permission-checked source.',
        'Post-task <strong>reflection</strong>: “roadmap docs live in Confluence” is written back — privately to your Personal Graph, org-pattern signals to the Enterprise Graph.',
        'You edit the deck; an approval-scoped action files it to the account folder and pings the CSM — the audit log records exactly that.'
      ],
      decisions: [
        { decision: 'Permission-aware graph over flat RAG', tradeoff: 'Agents act with exactly the requester’s rights — the only posture that survives enterprise security review; the price is years of connector engineering most rivals can’t replicate quickly.' },
        { decision: 'Adaptive planning (plan → revise) vs. static plans', tradeoff: 'Replans as evidence accumulates — fewer dead-ends on messy org questions; you accept variable latency and less predictable tool sequences.' },
        { decision: 'Sub-agents as ordinary tools (“tools that are agents”)', tradeoff: 'One abstraction for leaf calls and delegated research — elegant composition, reusable by workflow builders; debugging spans two agent layers, so tracing UX is non-negotiable.' },
        { decision: 'Reflection writes memory after every task', tradeoff: 'The system compounds — each task teaches retrieval priors; also a poisoning vector, so writes are role-scoped, reviewable and decay-able.' },
        { decision: 'Sensitivity labels + Agent Alignment models', tradeoff: 'Purview/Drive labels flow into agent decisions and alignment models check action scope — defense in depth for regulated data; mislabeled docs mislead every downstream agent.' },
        { decision: 'Vendor-neutral graph (not single-suite)', tradeoff: 'The defensible answer for multi-cloud, multi-suite orgs — no ecosystem gravity; the cost is connectors for everything, forever.' }
      ],
      failures: [
        { mode: 'Over-broad retrieval leaks a doc the requester can’t see', contain: 'ACLs enforced at query time per user; sensitivity labels demote/exclude; audit logs prove every access decision; DLP on outputs.' },
        { mode: 'Stale graph facts (re-org, doc moved, ticket reopened)', contain: 'Live incremental indexing + reflection corrections; confidence reflects source freshness; users flag stale nodes.' },
        { mode: 'Plan grounds on the wrong “Acme” (name collision)', contain: 'Disambiguation step when entities collide (two Acmes exist); citations make the choice visible before any action commits.' },
        { mode: 'Sub-agent synthesis pollutes the parent', contain: 'Schema-structured sub-agent returns (not prose); parent cross-checks against graph facts; referenceability catches inventions.' },
        { mode: 'Reflection memory entrenches a wrong pattern', contain: 'Scoped writes (personal vs. enterprise), reviewable memory console, decay/TTL on unconfirmed patterns.' },
        { mode: 'Action taken on stale ticket state', contain: 'Tools re-read before commit; actions confirm; enterprise systems remain the source of truth at write time.' }
      ],
      interview: {
        script: 'Glean is the enterprise-context answer: before the agent can act for an org, it must know the org. 100-plus connectors feed a permission-aware Enterprise Graph — people, teams, projects, docs, activity — with user-level ACLs inherited by every agent call. The engine parses intent, proposes a visible plan, grounds it in the graph, then runs explore-narrow-retrieve across chainable enterprise tools, delegating breadth to sub-agents treated as ordinary tools. Every answer is referenceable to permission-checked sources. After each task, reflection writes durable learnings back to personal and enterprise memory. The moat isn’t the model — it’s the graph plus the governance story that lets IT deploy agents without reading their prompts.',
        followups: [
          { q: 'Why not Microsoft Copilot for this?', a: '<strong>Scope vs. neutrality.</strong> Copilot is deepest inside Microsoft 365; Glean is suite-neutral across Google/Microsoft/Slack/Salesforce stacks with the same permission model everywhere. Single-suite org: Copilot is the gravity well. Heterogeneous org: the graph model is the answer.' },
          { q: 'How do you stop agents from becoming an ACL bypass?', a: 'The agent is <strong>not a privileged principal</strong> — it executes as the requesting user, with that user’s permissions, re-checked at every retrieval and every write. The security-review artifact is the permission-inheritance proof plus the audit log, not “trust us”.' },
          { q: 'What’s the hardest unsolved problem here?', a: '<strong>Graph truth maintenance.</strong> Org reality outruns any index: teams re-org, docs fork, tickets lie. Freshness SLAs, conflict surfacing and reflection-based correction are patches on the fundamental map-is-not-the-territory problem — measure stale-answer rate or you’re flying blind.' }
        ]
      },
      sources: [
        { label: 'Glean — Agentic Engine 2 & Enterprise Graph (glean.com blog)', url: 'https://www.glean.com/blog/live-fall-25-agentic-engine2-performance', kind: 'PUBLIC' },
        { label: 'Glean autonomous agents — press release (BusinessWire, Dec 2025)', url: 'https://www.businesswire.com/news/home/20251210210198/en/Glean-Launches-the-Work-AI-Institute-Unveils-Autonomous-Agents-Built-on-Glean-Enterprise-Context-to-Operationalize-AI-at-Work', kind: 'PUBLIC' },
        { label: 'Glean at $7.2B — architecture analysis (agentmarketcap)', url: 'https://agentmarketcap.ai/blog/2026/04/08/glean-7b-enterprise-knowledge-agent-organizational-memory', kind: 'PUBLIC' },
        { label: 'glean.com', url: 'https://www.glean.com', kind: 'PUBLIC' },
        { label: 'Graph schema, ranking signals, alignment-model details — vendor-private; inferred', url: '#', kind: 'INFERRED' }
      ]
    },

    /* ============ 14 · PERSONAL — OPEN INSTINCT ============ */
    {
      id: 'open-instinct',
      num: '14',
      name: 'Open Instinct',
      maker: 'open-source · mariagorskikh/open-instinct (read the repo)',
      category: 'research',
      catLabel: 'Personal agent (open source)',
      tldr: 'A personal agent you text: one microVM per user with its own Linux desktop, an iMessage identity via Inkbox, a typed policy engine in code (owner→stranger tiers), Stripe Link one-time cards, and a full audit log.',
      chips: {
        autonomy: 'High for the owner; graduated for everyone else',
        model: 'Pi agent loop; default Claude Fable 5.1 (repo docs); any Pi provider',
        deploy: 'Self-host · Maritime microVMs · Docker · Pi framework'
      },
      table: {
        autonomy: 'High for owner · ask/deny tiers for others',
        tools: 'Computer (desktopd) · Composio MCP apps · Stripe Link payments · phone calls · A2A',
        memory: 'MEMORY.md + journal + contacts.json · per-thread sessions (JSONL)',
        guardrails: 'Policy engine in code (7 tiers × capabilities) · beforeToolCall guard · takeover for logins/2FA/CAPTCHA · spend policy',
        hitl: 'Link approval per purchase · owner approval for bookings/sends · login takeover → human on live desktop',
        evals: '837 tests · smoke E2E (owner/stranger/schedules) · replayable audit.jsonl · no LLM-judge yet (honest)'
      },
      diagram: `<svg viewBox="0 0 760 430" role="img" aria-label="Open Instinct architecture: iMessage, SMS and email arrive via Inkbox identity, a stateless gateway wakes the user's microVM on Maritime, where the Pi agent loop runs under a coded policy engine, with a desktop, Composio apps, Stripe Link payments, and agent-to-agent messaging">
        <defs><marker id="ah-oi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7d8db1"></path></marker></defs>
        <rect class="lane" x="8" y="28" width="156" height="372" rx="12"></rect>
        <text class="lane-title" x="86" y="47" text-anchor="middle">THE WORLD</text>
        <rect class="lane" x="172" y="28" width="266" height="372" rx="12"></rect>
        <text class="lane-title" x="305" y="47" text-anchor="middle">ONE AGENT PER PERSON</text>
        <rect class="lane" x="446" y="28" width="306" height="372" rx="12"></rect>
        <text class="lane-title" x="599" y="47" text-anchor="middle">POWERS &amp; PERIMETER</text>

        <rect class="bx" x="22" y="70" width="128" height="52" rx="9"></rect>
        <text class="t-title" x="86" y="92" text-anchor="middle">iMessage · SMS</text><text class="t-cap" x="86" y="109" text-anchor="middle">to the agent’s number</text>
        <rect class="bx" x="22" y="130" width="128" height="52" rx="9"></rect>
        <text class="t-title" x="86" y="152" text-anchor="middle">Email</text><text class="t-cap" x="86" y="169" text-anchor="middle">agent’s mailbox</text>
        <rect class="bx" x="22" y="190" width="128" height="52" rx="9"></rect>
        <text class="t-title" x="86" y="211" text-anchor="middle">Other agents</text><text class="t-cap" x="86" y="228" text-anchor="middle">A2A · JSON-RPC</text>
        <rect class="bx" x="22" y="250" width="128" height="52" rx="9"></rect>
        <text class="t-title" x="86" y="271" text-anchor="middle">Gateway</text><text class="t-cap" x="86" y="288" text-anchor="middle">stateless · wakes VM</text>

        <rect class="bx-core" x="188" y="70" width="234" height="64" rx="10"></rect>
        <text class="t-title" x="305" y="93" text-anchor="middle">Pi agent loop</text><text class="t-cap" x="305" y="110" text-anchor="middle">per-thread sessions · skills · memory</text><text class="t-cap" x="305" y="124" text-anchor="middle">in a microVM on Maritime</text>
        <rect class="bx-guard" x="188" y="142" width="234" height="62" rx="9"></rect>
        <text class="t-title" x="305" y="163" text-anchor="middle">Policy engine (code)</text><text class="t-cap" x="305" y="180" text-anchor="middle">owner → … → stranger tiers</text><text class="t-cap" x="305" y="194" text-anchor="middle">tool visibility + beforeToolCall guard</text>
        <rect class="bx-mem" x="188" y="212" width="234" height="52" rx="9"></rect>
        <text class="t-title" x="305" y="233" text-anchor="middle">Memory</text><text class="t-cap" x="305" y="250" text-anchor="middle">MEMORY.md · journal · contacts.json</text>
        <rect class="bx-obs" x="188" y="272" width="234" height="46" rx="9"></rect>
        <text class="t-title" x="305" y="292" text-anchor="middle">audit.jsonl</text><text class="t-cap" x="305" y="309" text-anchor="middle">every tool call · decision · spend</text>

        <rect class="bx" x="462" y="70" width="274" height="52" rx="9"></rect>
        <text class="t-title" x="599" y="91" text-anchor="middle">Linux desktop (desktopd)</text><text class="t-cap" x="599" y="108" text-anchor="middle">Chromium · LibreOffice · files</text>
        <rect class="bx-tool" x="462" y="130" width="274" height="52" rx="9"></rect>
        <text class="t-title" x="599" y="151" text-anchor="middle">Composio → MCP apps</text><text class="t-cap" x="599" y="168" text-anchor="middle">Gmail · Calendar · Notion · 1000+</text>
        <rect class="bx-tool" x="462" y="190" width="274" height="52" rx="9"></rect>
        <text class="t-title" x="599" y="211" text-anchor="middle">Stripe Link wallet</text><text class="t-cap" x="599" y="228" text-anchor="middle">one-time cards · you approve in Link</text>
        <rect class="bx-guard" x="462" y="250" width="274" height="52" rx="9"></rect>
        <text class="t-title" x="599" y="271" text-anchor="middle">Trust tiers &amp; grants</text><text class="t-cap" x="599" y="288" text-anchor="middle">strangers: polite no + notice to you</text>

        <line class="arrow" x1="150" y1="96" x2="188" y2="95" marker-end="url(#ah-oi)"></line>
        <line class="arrow" x1="150" y1="156" x2="188" y2="110" marker-end="url(#ah-oi)"></line>
        <line class="arrow" x1="150" y1="216" x2="188" y2="125" marker-end="url(#ah-oi)"></line>
        <line class="arrow" x1="305" y1="134" x2="305" y2="142" marker-end="url(#ah-oi)"></line>
        <line class="arrow" x1="422" y1="100" x2="462" y2="96" marker-end="url(#ah-oi)"></line>
        <line class="arrow" x1="422" y1="170" x2="462" y2="158" marker-end="url(#ah-oi)"></line>
        <line class="arrow" x1="422" y1="180" x2="462" y2="216" marker-end="url(#ah-oi)"></line>
        <line class="arrow dashed" x1="422" y1="290" x2="462" y2="278" marker-end="url(#ah-oi)"></line>
      </svg>`,
      diagramCaption: 'Fig. 14 — Policy in code, identity per person, exact-change payments, receipts for everything. The open-source blueprint you can actually read.',
      walkthrough: [
        'You text your agent: <strong>“book the 7pm at Nobu for Saturday, party of 2.”</strong> The Inkbox webhook verifies the signature and wakes your microVM; the gateway maps sender → your agent instance.',
        'The inbound message resolves to a <strong>principal</strong> — you → <code>owner</code>. (Your partner’s identical text resolves to <code>partner</code>: propose yes, book = ask-first.)',
        'Pi’s loop starts with your persona + standing instructions + the dining <strong>skill</strong> playbook. The policy engine has already filtered which tools this principal can see.',
        'The agent searches times via the desktop browser or a connected app (OpenTable-class MCP), compares, picks 7pm — but <strong>booking needs your go-ahead</strong> per policy.',
        'It texts: <strong>“Nobu 7pm Sat — card hold $100. OK?”</strong> You reply ok. Stripe Link issues a <strong>one-time exact-amount card</strong>; you tap approve in Link; the agent completes the booking. Card data never touches model or logs.',
        'Confirmation texted; the booking and your “window seat” preference land in <strong>MEMORY.md</strong>; every tool call, policy decision and the spend are appended to <strong>audit.jsonl</strong>.'
      ],
      decisions: [
        { decision: 'One microVM per person (Firecracker)', tradeoff: 'Hard isolation + real desktop + scale-to-zero economics — vs. multi-tenant containers: a memory bug or hostile prompt can’t cross users; infra cost and cold-start wake are the tax.' },
        { decision: 'Policy in code (tier × capability table + beforeToolCall)', tradeoff: 'Two enforcement points — tool visibility and a pre-execution guard — with tests pinning the table. Prompts leak; the tier table doesn’t. The cost is a rigid capability taxonomy to maintain.' },
        { decision: 'Inkbox identity as the front door', tradeoff: 'One phone number = one agent identity with iMessage/SMS/email/A2A + signed webhooks — texting is zero-install UX; you inherit channel constraints (length, delivery, no rich UI).' },
        { decision: 'Gateway relay instead of per-agent tunnels', tradeoff: 'Sleeping VMs need an always-on front door; one stateless relay serves everyone — tunnels would die with the VM or expose agent internals.' },
        { decision: 'Stripe Link one-time cards, never stored cards', tradeoff: 'Exact-amount, single-use, owner-approved per purchase — no PAN in state, logs or prompt; the cost is a Link OAuth application (reviewed, days) and per-purchase taps.' },
        { decision: 'Text-first, skills as files', tradeoff: 'SKILL.md playbooks you can read, diff and edit — auditable behavior without retraining; the model still decides sequencing, so skills constrain direction, not motion.' }
      ],
      failures: [
        { mode: 'Stranger texts the agent and social-engineers a commitment', contain: 'Tier resolution before the model runs; strangers get converse-intro-only + rate limits; you get a one-line notice; grants are explicit plain English.' },
        { mode: 'Group chat leaks owner’s context', contain: 'Per-participant session keys in group threads; least-trusted-audience cap on shared threads; membership re-resolution before delivery.' },
        { mode: 'Purchase spiral / wrong merchant / wrong amount', contain: 'Spend policy file (ask-above, daily cap, always-ask list) + Link’s own approval screen with exact amount and merchant; one-time card dies after use.' },
        { mode: 'Page content or email steers the agent off-task', contain: 'Non-owner content wrapped as untrusted data; beforeToolCall re-checks principal + capability regardless of what the prompt “decided”.' },
        { mode: 'Login / 2FA / CAPTCHA mid-task', contain: 'request_takeover — you finish it on the live desktop; there is no code path that solves CAPTCHAs or guesses credentials.' },
        { mode: 'Sleeping-VM cold start drops an in-flight run', contain: 'Gateway holds the front door; /chat acks fast and delivers asynchronously via Inkbox; schedules pushed to Maritime for wake; audit shows exactly where it stopped.' }
      ],
      interview: {
        script: 'Open Instinct is the one entry you can read line by line — and the cleanest illustration of “policy in code”. A text arrives via Inkbox (iMessage/SMS/email), a stateless gateway wakes the owner’s Firecracker microVM, and a Pi agent loop runs with persona, skills and memory. Before the model sees a tool, the tier table — owner down to stranger — filters tool visibility; beforeToolCall enforces it again in code. Payments go through Stripe Link as one-time exact-amount cards you approve in the Link app — the agent never holds a card. Logins and CAPTCHAs trigger takeover, you finish on the live desktop. Everything lands in audit.jsonl. The lesson: your guardrails are a tested function, not a strongly-worded paragraph.',
        followups: [
          { q: 'Why enforce policy both before the model and inside beforeToolCall?', a: '<strong>Defense in depth against a probabilistic principal.</strong> Visibility filtering shapes what the model can attempt; beforeToolCall blocks what slipped anyway. Either alone fails eventually: filtered-out tools can still appear via hallucination attempts, and an unguarded guard is a vibe.' },
          { q: 'How do you keep a personal agent from acting for the wrong person?', a: '<strong>Principal resolution, then capability checks.</strong> Every event maps to a principal via config → contacts.json → A2A handle → stranger fallback; group threads are capped at their least-trusted member. No resolution, no processing.' },
          { q: 'What’s missing before this is enterprise-production?', a: '<strong>Honest gaps: no LLM-judge evals, no SOC2, bus-factor of ~one maintainer, live channels in beta.</strong> Tests cover the policy engine and plumbing hard — the eval culture you’d import from Sierra/Decagon is the next maturity step. Name what a v0.1 lacks and exactly what you’d build next — that’s a staff-level answer.' }
        ]
      },
      sources: [
        { label: 'open-instinct README — how it works (GitHub, MIT)', url: 'https://github.com/mariagorskikh/open-instinct', kind: 'PUBLIC' },
        { label: 'Architecture doc — building blocks, runtime model, safety rules', url: 'https://github.com/mariagorskikh/open-instinct/blob/main/docs/ARCHITECTURE.md', kind: 'PUBLIC' },
        { label: 'Permissions — 7 trust tiers & capability table (docs/PERMISSIONS.md)', url: 'https://github.com/mariagorskikh/open-instinct/blob/main/docs/PERMISSIONS.md', kind: 'PUBLIC' },
        { label: 'Protocol — agent-to-agent & grants (docs/PROTOCOL.md)', url: 'https://github.com/mariagorskikh/open-instinct/blob/main/docs/PROTOCOL.md', kind: 'PUBLIC' }
      ]
    }
  ];

  return { COMPONENTS, ENTRIES };
})();
