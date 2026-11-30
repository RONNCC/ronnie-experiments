## 13. Sources and further reading

This is the annotated bibliography for the whole book. Every link below was opened by the research pass behind the chapters (some only to the abstract, noted where known). Nothing here was added from memory. The snapshot date is 2026-11-29.

How to read an entry: linked title, author or organization, date as displayed on the page, an evidence label, and one line on why to read it.

Evidence labels:

- [paper] peer-reviewed or arXiv research. Claims are as strong as the method.
- [docs] product, protocol, or specification documentation. Authoritative for what the product does on the read date, not for whether it is a good idea.
- [vendor post] a company describing its own system or results. Numbers are self-reported.
- [practitioner] an independent engineer, educator, or interview-prep author. Opinion with experience behind it.
- [aggregator] a secondary site that relays official boards or vendor claims. Use only to find the primary.

### Read these 10 first

If you have one evening before the interview, read these in this order. Each one backs a large part of what the chapters teach.

1. [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (Anthropic, 2024-12-19). The workflow-versus-agent vocabulary that interviewers quote back at you. See [Chapter 3](#chapter-3).
2. [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/pdf/2210.03629) (Yao et al., 2022, ICLR 2023). The loop everything else is a variation of. See [Chapter 2](#chapter-2).
3. [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (Anthropic, 2025-06-13). The best public account of a production orchestrator-worker system, with token multipliers and eval lessons. See [Chapter 4](#chapter-4).
4. [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents) (Cognition, 2025-06-12). The counter-argument you must be able to state. See [Chapter 4](#chapter-4).
5. [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (Anthropic, 2025-09-29). Context rot, compaction, notes, subagents in one read. See [Chapter 5](#chapter-5).
6. [Writing effective tools for AI agents — with agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (Anthropic, 2025-09-11). Tool design as an eval-driven loop. See [Chapter 6](#chapter-6).
7. [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (Anthropic, 2026-01-09). Task, trial, grader vocabulary and pass@k versus pass^k. See [Chapter 8](#chapter-8).
8. [τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045) (Yao et al., 2024-06-17). Where pass^k comes from and why agent reliability numbers look worse than demos. See [Chapter 8](#chapter-8).
9. [The lethal trifecta for AI agents](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (Simon Willison, 2025-06-16). The shortest correct threat model for an agent. See [Chapter 9](#chapter-9).
10. [Design Patterns for Securing LLM Agents against Prompt Injections](https://arxiv.org/html/2506.08837) (Beurer-Kellner, Tramèr et al., 2025-06, v3). The defense patterns you can name and draw. See [Chapter 9](#chapter-9).

If you have another hour, add: [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus), [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657), and the Temporal documentation on [Durable AI](https://docs.temporal.io/ai).

---

### Foundations and patterns (Chapters 1 and 3)

- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents). Anthropic, 2024-12-19 (page modified 2026-10-09). [vendor post] Defines workflows versus agents and five workflow patterns; the page carries a 2026 banner saying the tooling landscape has changed, but the taxonomy is still the vocabulary of the field.
- [A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf). OpenAI, 2025 (PDF is undated). [vendor post] When to build an agent at all, single versus multi-agent, manager versus decentralized, guardrails, human intervention. Some PDF pages extracted incompletely.
- [12-Factor Agents README](https://raw.githubusercontent.com/humanlayer/12-factor-agents/main/README.md). Dex Horthy, HumanLayer. [practitioner] An opinionated production checklist; read it for the argument that you should own your prompts, context, and control flow.
- [12-Factor Agents, Factor 8: Own your control flow](https://raw.githubusercontent.com/humanlayer/12-factor-agents/main/content/factor-08-own-your-control-flow.md). HumanLayer. [practitioner] The idea of interrupting between tool selection and tool invocation, which underlies most approval designs.
- [Scaling Managed Agents: Decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents). Anthropic, 2026-04-08. [vendor post] Separates the model loop from disposable sandboxes and a credential vault; reports time-to-first-token reductions (self-reported). Also used in [Chapter 6](#chapter-6) and [Chapter 7](#chapter-7).
- [Building multi-agent systems: When and how to use them](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them). Anthropic, 2026-01-23. [vendor post] A decision guide for when a single agent is enough; pairs with the Cognition posts in the multi-agent section.
- [Cognitive Architectures for Language Agents (CoALA)](https://arxiv.org/abs/2309.02427). Sumers, Yao, Narasimhan, Griffiths, 2023-09. [paper] The vocabulary of memory types and internal versus external actions that structured agent-design discussions borrow.

### Single-agent reasoning and acting loops (Chapter 2)

Core papers:

- [Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903). Wei et al., 2022-01. [paper] The baseline: intermediate reasoning steps in the prompt. Abstract read.
- [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/pdf/2210.03629). Yao et al., 2022-10 (ICLR 2023). [paper] Interleaved thought, action, observation. Full text read; the failure-mode tables are the useful part.
- [MRKL Systems](https://arxiv.org/abs/2205.00445). Karpas et al. (AI21), 2022-05. [paper] The early modular neuro-symbolic router idea. Abstract only.
- [Measuring and Narrowing the Compositionality Gap in Language Models (Self-Ask)](https://arxiv.org/pdf/2210.03350). Press et al., 2022-10. [paper] Explicit follow-up questions as a precursor to tool-driven decomposition. Partial read.
- [Toolformer](https://arxiv.org/pdf/2302.04761). Schick et al., 2023-02. [paper] Self-supervised tool use; the limitations section explains why prompting loops won in practice. Limitations section read.
- [Plan-and-Solve Prompting](https://arxiv.org/pdf/2305.04091). Wang et al., 2023-05. [paper] Plan first, then solve, as a prompting pattern. Abstract and self-consistency results read.
- [ReWOO](https://arxiv.org/pdf/2305.18323). Xu et al., 2023-05. [paper] Plan all tool calls up front to cut token cost. Table 2 verified against the PDF: HotpotQA 40.8 (ReAct) vs 42.4 (ReWOO) accuracy, 9,795 vs 1,986 tokens, $19.59 vs $3.97; TriviaQA 80.6 Direct / 59.4 ReAct / 66.6 ReWOO.
- [An LLM Compiler for Parallel Function Calling (LLMCompiler)](https://arxiv.org/pdf/2312.04511). Kim et al., 2023-12 (ICML 2024). [paper] Planner, task-fetching unit, and executor for parallel tool calls; reports latency and cost gains over ReAct.
- [Reflexion](https://arxiv.org/pdf/2303.11366). Shinn et al., 2023-03. [paper] Learning across attempts through written self-reflection. Includes limitations and a WebShop failure.
- [Self-Refine](https://arxiv.org/pdf/2303.17651). Madaan et al., 2023-03. [paper] Generate, critique, revise with one model; per-task gains in Table 1.
- [CRITIC](https://arxiv.org/pdf/2305.11738). Gou et al., 2023-05. [paper] External tools as the source of the critique signal.
- [Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/pdf/2310.01798). Huang et al., 2023-10 (ICLR 2024). [paper] The counter-evidence: self-correction without external feedback often hurts. Read it before you recommend a reflection loop.
- [Tree of Thoughts](https://arxiv.org/pdf/2305.10601). Yao et al., 2023-05. [paper] Search over reasoning branches; the appendix cost table shows the price.
- [Graph of Thoughts](https://arxiv.org/abs/2308.09687). Besta et al., 2023-08. [paper] Arbitrary thought graphs with merge and refine. Abstract only.
- [Language Agent Tree Search (LATS)](https://arxiv.org/pdf/2310.04406). Zhou et al., 2023-10. [paper] Monte Carlo tree search over agent trajectories; tables and limitations read.
- [Executable Code Actions Elicit Better LLM Agents (CodeAct)](https://arxiv.org/pdf/2402.01030). Wang et al., 2024-02 (ICML 2024). [paper] Code as the action space; M3ToolEval table. API-Bank result verified against the PDF: gpt-4-1106 scores 76.7 with CodeAct vs 82.7 with JSON vs 73.4 with text actions.
- [Voyager](https://arxiv.org/pdf/2305.16291). Wang et al., 2023-05. [paper] A growing skill library of verified code; the ablation shows what matters.
- [Agentless](https://arxiv.org/abs/2407.01489). Xia et al., 2024-07. [paper] A non-agentic baseline reported at 32.00% on SWE-bench Lite at $0.70 per task. Abstract only.
- [Plan-and-Execute Agents](https://www.langchain.com/blog/planning-agents). LangChain, page dated 2024-02-13. [vendor post] Plan-and-execute, ReWOO, and LLMCompiler as LangGraph recipes; no benchmarks.

Reasoning models and how they change the loop:

- [Thinking](https://platform.claude.com/docs/en/build-with-claude/thinking) and [Extended thinking (legacy)](https://platform.claude.com/docs/en/build-with-claude/extended-thinking). Anthropic docs, read 2026-11-29. [docs] Thinking billing, preserving thinking blocks across tool turns, interleaved and adaptive thinking.
- [Reasoning models](https://developers.openai.com/api/docs/guides/reasoning). OpenAI docs, read 2026-11-29. [docs] Effort levels, reasoning tokens billed and occupying context, guidance to reserve output budget.
- [Introducing OpenAI o3 and o4-mini](https://openai.com/index/introducing-o3-and-o4-mini). OpenAI, 2025-04-16. [vendor post] RL-trained tool use; the claims are the vendor's.
- [o3/o4-mini Function Calling Guide](https://developers.openai.com/cookbook/examples/o-series/o3o4-mini_prompting_guide). OpenAI Cookbook, 2025-05-26 (archived). [docs] Prompt guards against fabricated tool results and tool-count guidance.
- [Better performance from reasoning models using the Responses API](https://developers.openai.com/cookbook/examples/responses_api/reasoning_items). OpenAI Cookbook, 2025-05-11 (archived). [docs] Why reasoning items must be passed back on tool turns; reports a SWE-bench gain and a cache hit-rate improvement (vendor numbers).
- [Investigating truthfulness in a pre-release o3 model](https://transluce.org/investigating-o3-truthfulness). Transluce, 2025-04-16. [practitioner] Third-party red-team evidence of fabricated tool actions.
- [The "think" tool](https://www.anthropic.com/research/claude-think-tool). Anthropic, 2025-03-20 (updated 2025-12-15). [vendor post] A scratchpad tool with τ-bench numbers; the update notes when extended thinking is preferred.

### Workflows and orchestration frameworks (Chapter 3)

- [LangGraph documentation](https://docs.langchain.com/oss/python/langgraph/overview.md). LangChain, fetched 2026-11. [docs] Graph model and persistence. Sub-pages: [Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api.md), [Persistence](https://docs.langchain.com/oss/python/langgraph/persistence.md), [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts.md), [Time travel](https://docs.langchain.com/oss/python/langgraph/use-time-travel.md), [Fault tolerance](https://docs.langchain.com/oss/python/langgraph/fault-tolerance.md). Also used in [Chapter 7](#chapter-7).
- [OpenAI Agents SDK (Python)](https://openai.github.io/openai-agents-python/). OpenAI, accessed 2026-11-29. [docs] Minimal primitives. Sub-pages: [Orchestration](https://openai.github.io/openai-agents-python/multi_agent/), [Handoffs](https://openai.github.io/openai-agents-python/handoffs/), [Guardrails](https://openai.github.io/openai-agents-python/guardrails/), [Sessions](https://openai.github.io/openai-agents-python/sessions/), [Tracing](https://openai.github.io/openai-agents-python/tracing/).
- [Google ADK workflow agents](https://google.github.io/adk-docs/agents/workflow-agents/). Google, 2026-11. [docs] Template workflow agents (carries a deprecation notice). Also [graph-based workflows](https://adk.dev/graphs/) and [dynamic workflows](https://adk.dev/graphs/dynamic/).
- [Microsoft Agent Framework overview](https://learn.microsoft.com/en-us/agent-framework/overview/) (updated 2026-10-28) and [workflow concepts](https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/). Microsoft. [docs] The successor to AutoGen and Semantic Kernel; graph versus functional workflows.
- [AutoGen README](https://raw.githubusercontent.com/microsoft/autogen/main/README.md). Microsoft. [docs] Carries the archived notice; read it to know what to say about AutoGen today.
- [CrewAI introduction](https://docs.crewai.com/en/introduction). CrewAI (fetched as v1.15.45). [docs] Flows versus Crews. Vendor documentation; marketing claims were not verified.
- [Pydantic AI multi-agent applications](https://ai.pydantic.dev/multi-agent-applications/) and [graphs](https://ai.pydantic.dev/graph/). Pydantic. [docs] Typed agents and an explicit graph option.
- [smolagents](https://huggingface.co/docs/smolagents/index). Hugging Face. [docs] Code-writing agents with a small codebase.
- [DSPy: Program, don't prompt](https://dspy.ai/learn/) (v3.5.0 page dated 2026-10-27), [choosing an optimizer](https://dspy.ai/current/diving-deeper/choosing-an-optimizer/), [DSPy paper](https://arxiv.org/abs/2310.03714) (Khattab et al., 2023-10), and [GEPA](https://arxiv.org/abs/2507.19457) (Agrawal et al., 2025-07-25). [docs] and [paper] Treat prompts as optimizable programs. Papers: abstracts read.
- [Strands Agents SDK quickstart](https://strandsagents.com/latest/documentation/docs/), [multi-agent patterns decision guide](https://strandsagents.com/docs/user-guide/sdk/multi-agent/multi-agent-patterns/index.md), and [choosing an agent foundation](https://strandsagents.com/docs/user-guide/migrate/choosing-an-agent-foundation/). AWS. [docs] A clear decision guide; its competitor comparison table is written by Strands, so treat competitor cells as unverified.
- [Claude Agent SDK overview](https://platform.claude.com/docs/en/agent-sdk/overview). Anthropic, fetched 2026-11. [docs] The harness behind Claude Code as a library.
- [A harness for every task: dynamic workflows in Claude Code](https://claude.com/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code). Shihipar and Bidasaria, Anthropic, 2026-06-02. [vendor post] Workflows generated at run time instead of fixed in advance.

### Multi-agent systems (Chapter 4)

- [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system). Anthropic, 2025-06-13. [vendor post] Orchestrator-worker design, 4x and 15x token multipliers, +90.2% on an internal eval (not a public benchmark), rainbow deploys.
- [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents). Walden Yan, Cognition, 2025-06-12. [vendor post] Share full traces; actions carry implicit decisions. An opinion from a coding-agent vendor.
- [Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working). Cognition, 2026-04-22. [vendor post] The follow-up: review loops and a manager pattern that did work.
- [Why Do Multi-Agent LLM Systems Fail? (MAST)](https://arxiv.org/abs/2503.13657). Cemri et al., 2025-03 (v3 2025-10-26, NeurIPS 2025 Datasets and Benchmarks). [paper] 14 failure modes over 1,642 traces. Category percentages differ between figures and versions.
- [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296). Kim et al., arXiv 2025-12-09, v3 2026-04-08 (Google-affiliated authors with academic co-authors). [paper] Controlled single-agent versus multi-agent comparison across 260 configurations, error amplification. The [blog version](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) (2026-01-28) cites 180 configurations; v3 says 260. The chapters use v3. Read through section 4.3.
- [Improving Factuality and Reasoning in Language Models through Multiagent Debate](https://arxiv.org/abs/2305.14325). Du et al., 2023-05. [paper] Debate numbers, rounds, agents, and sycophancy.
- [Should we be going MAD?](https://arxiv.org/abs/2311.17371). Smit et al., 2023-11 (ICML 2024). [paper] Debate does not reliably beat self-consistency. Abstract only.
- [CAMEL](https://arxiv.org/abs/2303.17760). Li et al., 2023-03. [paper] Role-play and inception prompting, plus four named failure modes.
- [ChatDev](https://arxiv.org/abs/2307.07924). Qian et al., 2023-07. [paper] Chat chain and communicative dehallucination. Abstract only.
- [MetaGPT](https://arxiv.org/abs/2308.00352). Hong et al., 2023-08 (ICLR 2024). [paper] SOPs and a pub-sub message pool as structure for agent teams.
- [Magentic-One](https://arxiv.org/abs/2411.04468). Fourney et al., Microsoft, 2024-11. [paper] Task and progress ledgers, stall counter, ablations, cost limits.
- [AutoGen](https://arxiv.org/abs/2308.08155). Wu et al., 2023-08. [paper] Conversable agents. Abstract only. Companion: [AutoGen group chat design pattern](https://microsoft.github.io/autogen/stable/user-guide/core-user-guide/design-patterns/group-chat.html) [docs], accessed 2026-11-29.
- [Scaling long-running autonomous coding](https://cursor.com/blog/scaling-agents). Wilson Lin, Cursor, 2026-01-14. [vendor post] Locks and optimistic concurrency versus planners, workers, and a judge.
- [Building a C compiler with a team of parallel Claudes](https://www.anthropic.com/engineering/building-c-compiler). Carlini, Anthropic, 2026-02-05. [vendor post] 16 agents, git-based locking, an oracle, and a stated cost of $20,000 in API costs over nearly 2,000 sessions.
- [Create custom subagents](https://code.claude.com/docs/en/sub-agents.md) and [Orchestrate teams of Claude Code sessions](https://code.claude.com/docs/en/agent-teams.md). Claude Code docs, accessed 2026-11-29. [docs] Subagents as context isolation; agent teams are experimental. Second half of the agent-teams page was not read.
- [OpenAI Swarm README](https://github.com/openai/swarm). OpenAI, accessed 2026-11-29. [docs] The handoff loop in its simplest form; labeled educational and superseded by the Agents SDK.
- [A2A Protocol specification](https://a2a-protocol.org/latest/specification/) (v1.0.0) and [A2A and MCP](https://a2a-protocol.org/latest/topics/a2a-and-mcp/). Linux Foundation, accessed 2026-11-29. [docs] Agent Card, task lifecycle, opaque execution, and why A2A and MCP are horizontal and vertical. Also used in [Chapter 6](#chapter-6).
- [LLM-Based Multi-Agent Blackboard System for Information Discovery in Data Science](https://arxiv.org/abs/2510.01285). Salemi et al., 2025-09-30. [paper] Blackboard with volunteering agents. Abstract only.
- [Multi-agent (LangChain docs)](https://docs.langchain.com/oss/python/langchain/multi-agent.md). LangChain, accessed 2026-11-29. [docs] Subagents, handoffs, skills, and router patterns with counted model calls and tokens.

### Memory and context engineering (Chapter 5)

Context behavior:

- [Context Rot: How Increasing Input Tokens Impacts LLM Performance](https://research.trychroma.com/context-rot). Hong, Troynikov, Huber, Chroma, 2025-07-14. [vendor post] 18 models, distractors, focused versus full context. Percentages are in charts only.
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172). Liu et al., 2023 (v3 2023-11). [paper] The position effect: information in the middle is used worst.
- [How Contexts Fail — and How to Fix Them](https://www.dbreunig.com/2025/06/22/how-contexts-fail-and-how-to-fix-them.html). Drew Breunig, 2025-06-22. [practitioner] Poisoning, distraction, confusion, clash.
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents). Anthropic, 2025-09-29. [vendor post] Attention budget, just-in-time retrieval, compaction, notes, subagents.
- [Context Engineering for Agents](https://www.langchain.com/blog/context-engineering-for-agents). Lance Martin et al., LangChain, mid-2025 (date not captured). [vendor post] The write, select, compress, isolate taxonomy used to organize the chapter.
- [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus). Yichao "Peak" Ji, 2025-07-18. [vendor post] KV-cache discipline, mask instead of remove, filesystem as context, recitation, keep errors in context.
- [Context Engineering in Manus](http://rlancemartin.github.io/2025/10/15/manus). Lance Martin, 2025-10-15. [practitioner] Notes from a webinar with Manus; second-hand.

Caching and compaction (also [Chapter 7](#chapter-7)):

- [Prompt caching (Claude API)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching). Anthropic, read 2026-11-29. [docs] Write and read multipliers, breakpoints, minimum lengths, invalidation, isolation.
- [Prompt caching (OpenAI)](https://developers.openai.com/api/docs/guides/prompt-caching). OpenAI, read 2026-11-29. [docs] Multipliers, lifetimes, routing, `prompt_cache_key`. Also served at platform.openai.com/docs/guides/prompt-caching.
- Claude API docs: [Memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool), [Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing), [Compaction](https://platform.claude.com/docs/en/build-with-claude/compaction). Anthropic, read 2026-11-29. [docs] Client-side memory, tool-result clearing, server-side compaction. Partial reads.
- [Compaction (OpenAI)](https://developers.openai.com/api/docs/guides/compaction). OpenAI, read 2026-11-29. [docs] Server-side compaction with an opaque encrypted item.
- [Managing context on the Claude Developer Platform](https://claude.com/resources/articles/context-management). Anthropic, 2025-09-29. [vendor post] Context editing plus memory tool; reports +29%, +39%, and -84% token claims (vendor numbers).
- [Auditing Prompt Caching in Language Model APIs](https://arxiv.org/abs/2502.07776). Gu et al., 2025-02. [paper] A timing side channel that can reveal cached prompts across users. Abstract only.

Retrieval:

- [Introducing Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval). Anthropic, 2024-09. [vendor post] Retrieval-failure reductions from context-prefixed chunks and reranking; the "just stuff it in if under about 200k tokens" rule of thumb.
- [Retrieval Augmented Generation or Long-Context LLMs?](https://arxiv.org/abs/2407.16833). Li et al., Google DeepMind, 2024-07. [paper] Self-Route hybrid; over 60% identical predictions between RAG and long context.
- [Building Claude Code with Boris Cherny](https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny). Gergely Orosz, The Pragmatic Engineer, 2026-03-04. [practitioner] Glob plus grep beat RAG and vector indexes for code. Read as a published summary of an interview.
- [Why Cline Doesn't Index Your Codebase (And Why That's a Good Thing)](https://cline.bot/blog/why-cline-doesnt-index-your-codebase-and-why-thats-a-good-thing). Nick Baumann, Cline, 2025-05-27. [vendor post] Chunking, staleness, and security arguments against indexing.
- [How Claude remembers your project](https://code.claude.com/docs/en/memory) and [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works). Claude Code docs, read 2026-11-29. [docs] CLAUDE.md versus auto memory, size caps, fresh context per session.

Long-term memory systems:

- [Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442). Park et al., 2023-04. [paper] Memory stream with recency, importance, and relevance scoring plus reflection.
- [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560). Packer et al., 2023-10. [paper] Virtual context with main and external memory managed by the model.
- [Letta: Agent Memory](https://letta.com/blog/agent-memory) (2025-07-07) and [context hierarchy docs](https://docs.letta.com/guides/core-concepts/memory/context-hierarchy). Letta. [vendor post] and [docs] Core, recall, and archival memory; the context hierarchy page is a legacy V1 SDK page. See also the [v1 SDK index](https://docs.letta.com/v1-sdk/index.md).
- [Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory](https://arxiv.org/abs/2504.19413). Chhikara et al., 2025-04. [paper] Extraction and update pipeline, LOCOMO results. Authored by the vendor.
- [Zep: A Temporal Knowledge Graph Architecture for Agent Memory](https://arxiv.org/abs/2501.13956). Rasmussen et al., 2025-01. [paper] Graphiti and the bi-temporal model. Authored by the vendor.
- [Is Mem0 Really SOTA in Agent Memory?](https://blog.getzep.com/lies-damn-lies-statistics-is-mem0-really-sota-in-agent-memory). Zep blog, 2025 (date not captured). [vendor post] A vendor rebuttal of another vendor; read it to learn how contested these benchmarks are.
- [LangMem conceptual guide](https://langchain-ai.github.io/langmem/concepts/conceptual_guide/). LangChain. [docs] Semantic, episodic, and procedural memory; profile versus collection.
- [LongMemEval](https://arxiv.org/abs/2410.10813). Wu et al., 2024-10. [paper] 500 questions across five memory abilities. Abstract only.
- [Memory Injection Attacks on LLM Agents via Query-Only Interaction (MINJA)](https://arxiv.org/abs/2503.03704). Dong et al., 2025-03. [paper] Poisoning agent memory through normal queries. Abstract only. Also see [MemoryDojo](https://arxiv.org/abs/2611.09721) (Yang et al., 2026-11-06), abstract only.

### Tools, protocols, and environments (Chapter 6)

Tool design:

- [Writing effective tools for AI agents — with agents](https://www.anthropic.com/engineering/writing-tools-for-agents). Anthropic, 2025-09-11. [vendor post] Tool design principles, an eval loop, response-size caps, and a token comparison between concise and detailed responses.
- [SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793). Yang et al., 2024-05 (NeurIPS 2024). [paper] The ACI idea with an ablation table.
- [Introducing advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use). Anthropic, 2025-11-24. [vendor post] Tool search, programmatic tool calling, input examples, with vendor numbers.
- [Code execution with MCP](https://www.anthropic.com/engineering/code-execution-with-mcp). Anthropic, 2025-11-04. [vendor post] Tools as a filesystem of code APIs so intermediate data stays out of context.
- [Code Mode: the better way to use MCP](https://blog.cloudflare.com/code-mode/). Cloudflare, 2025 (page undated in the read). [vendor post] MCP converted to a TypeScript API run in V8 isolates.
- [RAG-MCP: Mitigating Prompt Bloat in LLM Tool Selection](https://arxiv.org/abs/2505.03275). Gan and Sun, 2025-05-06. [paper] Retrieving tools instead of listing all of them. Abstract only.
- [Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills). Anthropic, 2025-10-16 (updated 2025-12-18). [vendor post] Progressive disclosure. Specification: [Agent Skills specification](https://agentskills.io/specification) [docs], accessed 2026-11-29.
- [Introducing Structured Outputs in the API](https://openai.com/index/introducing-structured-outputs-in-the-api/). OpenAI, 2024-08-06. [vendor post] Constrained decoding and its limitations.
- [Function calling guide](https://developers.openai.com/api/docs/guides/function-calling). OpenAI, accessed 2026-11-29. [docs] The five-step flow, custom tools, tool search, strict mode.
- Claude API tool-use docs, accessed 2026-11-29. [docs] [Define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools), [Parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use), [Tool search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool), [Computer use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool), [Strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use).
- [Berkeley Function-Calling Leaderboard V4](https://gorilla.cs.berkeley.edu/leaderboard.html). UC Berkeley, last updated 2026-04-12. [docs] AST-based and multi-turn function-calling eval. The page content had no scores readable by the research pass.
- [Idempotent requests](https://docs.stripe.com/api/idempotent_requests). Stripe API docs, accessed 2026-11-29. [docs] The reference semantics for idempotency keys on write tools.

MCP specification (versioned; the dossier treats 2026-07-28 as current):

- Changelogs: [2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/changelog) and [2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog). [docs] What changed when: client ID metadata documents, URL elicitation, tasks, stateless MCP.
- [Transports (2025-06-18)](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports) and [Authorization (2025-06-18)](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization). [docs] stdio and Streamable HTTP; OAuth 2.1 and related RFCs; no token passthrough.
- [Authorization (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization). [docs] Current revision: OAuth 2.1 profile, protected resource metadata (RFC 9728), client ID metadata documents preferred with dynamic client registration deprecated, resource indicators (RFC 8707), and issuer validation (RFC 9207). Opened 2026-11-29; first 300 of 453 lines read.
- [Tools (2025-11-25)](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [Resources](https://modelcontextprotocol.io/specification/2025-11-25/server/resources), [Prompts](https://modelcontextprotocol.io/specification/2025-11-25/server/prompts), and [Tasks](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/tasks). [docs] Server primitives and the async task state machine (moved to an extension by the 2026-07-28 revision).
- [Sampling (2025-06-18)](https://modelcontextprotocol.io/specification/2025-06-18/client/sampling) and [Elicitation (2025-06-18)](https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation). [docs] Client-side primitives and their human-in-the-loop requirements.
- [MCP Security Best Practices (2025-11-25)](https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices). [docs] Confused deputy and token passthrough. Only the first 300 of about 900 lines were read.

Computer use, browsers, and sandboxes:

- [Computer-Using Agent](https://openai.com/index/computer-using-agent/). OpenAI, 2025-01-23. [vendor post] OSWorld, WebArena, and WebVoyager numbers plus safety layers. The numbers are early and have been superseded.
- [Firecracker: Lightweight Virtualization for Serverless Applications](https://www.usenix.org/conference/nsdi20/presentation/agache) ([PDF](https://www.usenix.org/system/files/nsdi20-paper-agache.pdf)). Agache et al., NSDI 2020. [paper] Boot-time, memory-overhead, jailer, and seccomp figures for microVM isolation, the design that microVM-based agent sandboxes build on.
- Isolation options, accessed 2026-11-29: [gVisor](https://gvisor.dev/docs/), [E2B](https://e2b.dev/docs), [Modal Sandboxes](https://modal.com/docs/guide/sandboxes), [Daytona](https://www.daytona.io/docs/en/). [docs] Feature and isolation-model claims are each vendor's own.
- [Beyond permission prompts: Claude Code sandboxing](https://www.anthropic.com/engineering/claude-code-sandboxing). Anthropic, 2025-10-20. [vendor post] Filesystem and network isolation with a credential proxy; reports 84% fewer permission prompts (self-reported).
- [Agent sandboxes: vendors quote 25ms, benchmarks measure 0.27s to 5.06s](https://readhandoff.com/agent-sandbox-isolation-compared/). Handoff, 2026-09-16. [aggregator] A reminder that vendor cold-start figures are best cases.
- [Comparing AI agent sandbox platforms](https://blog.logrocket.com/comparing-ai-agent-sandbox-platforms-e2b-modal-daytona-and-more). LogRocket, 2026-08-04. [practitioner] Measured create and resume times and isolation tiers.
- [Browser Agents in 2026](https://www.ajayk.sh/blog/browser-agents-computer-use-2026). Ajay Kumar, 2026-10-05. [practitioner] Benchmark table and hosting notes. The author operates a commercial product in this space and many claims are secondary.

### Production runtime and infrastructure (Chapter 7)

Durable execution:

- [Durable AI](https://docs.temporal.io/ai) (updated 2026-10-29), [Events and Event History](https://docs.temporal.io/workflow-execution/event) (2026-06-25), [OpenAI Agents SDK integration for Python](https://docs.temporal.io/develop/python/integrations/openai-agents) (2026-11-23), and [Approval pattern](https://docs.temporal.io/design-patterns/approval) (2026-07-29). Temporal. [docs] The reference design for durable agent loops and human approval. Exact payload and history byte limits were not verified.
- [Workflows (DBOS Python)](https://docs.dbos.dev/python/tutorials/workflow-tutorial). DBOS. [docs] Workflow ID idempotency, determinism, durable sleep.
- [Durable Workflows (Inngest)](https://www.inngest.com/docs/durable-execution/durable-workflows). Inngest. [docs] Step checkpoints, replay, and the at-least-once caveat.
- [AI / Agents with Restate](https://docs.restate.dev/ai.md) and [Durable Agents](https://docs.restate.dev/ai/patterns/durable-agents.md). Restate. [docs] Journal-based durable execution with durable LLM middleware.
- LangGraph [Persistence](https://docs.langchain.com/oss/python/langgraph/persistence.md) and [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts.md) are listed in the frameworks section; they are also the fastest way to see checkpointing and human-in-the-loop in code.

Cost, latency, rate limits, routing, caching:

- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Rate limits](https://platform.claude.com/docs/en/api/rate-limits), and [Reducing latency](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency). Anthropic docs, read 2026-11-29. [docs] Prices, token-bucket limits with cache-aware accounting, and latency levers. Quote ratios, not dollar figures; both change.
- [FrugalGPT](https://arxiv.org/abs/2305.05176). Chen et al., 2023-05-09. [paper] Cascades, approximation, and prompt adaptation; reports up to 98% cost reduction at matched quality on its tasks.
- [RouteLLM: Learning to Route LLMs with Preference Data](https://arxiv.org/abs/2406.18665) (2024-06-26) and the [LMSYS blog post](https://www.lmsys.org/blog/2024-07-01-routellm/) (2024-07-01). [paper] and [vendor post] Learned routers between a strong and a weak model; per-benchmark savings in the blog.
- [vCache: Verified Semantic Prompt Caching](https://arxiv.org/html/2502.03771). v5, 2026-02-21. [paper] Why a static similarity threshold for semantic caching is unreliable.
- [Stop Trusting Your Cache Hit Rate. 7 Tests Show Why.](https://www.actian.com/blog/developer/stop-trusting-your-cache-hit-rate-7-tests-show-why) Actian, 2026-11-13. [vendor post] Semantic-cache false-positive tests on a small sample; read as illustration only.

Observability:

- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai). OpenTelemetry. [docs] Agent spans and metrics. Stability is "Development"; field names may change.
- [Langfuse observability overview](https://langfuse.com/docs/observability/overview.md), [LangSmith observability concepts](https://docs.langchain.com/langsmith/observability-concepts.md), [Braintrust: observe your application](https://docs.braintrust.dev/observe.md), and [Arize Phoenix](https://arize.com/docs/phoenix.md). [docs] The four common tracing and eval platforms; compare their trace, thread, and online-scoring models.

### Evaluation and reliability (Chapter 8)

- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents). Anthropic, 2026-01-09 (modified 2026-10). [vendor post] Task, trial, grader, transcript, outcome, harness; pass@k versus pass^k; a roadmap.
- [τ-bench](https://arxiv.org/abs/2406.12045) (the [HTML version](https://arxiv.org/html/2406.12045) was read in full by the evaluation research pass; the case-study pass read only the abstract). Yao et al., Sierra, 2024-06-17. [paper] Reward by database state plus required outputs, pass^k, failure analysis. See [Chapter 8](#chapter-8) for the definition to use in the room.
- [τ²-Bench](https://arxiv.org/abs/2506.07982). Barres et al., 2025-06. [paper] Dual-control environments where the user also acts. Abstract only.
- [Tau-Bench 2026](https://benchmarkingagents.com/tau-bench/). Benchmarking Agents Review, verified 2026-06. [aggregator] Leaderboard state. Some of its claims about policy scoring differ from the paper; prefer the paper.
- [GAIA](https://arxiv.org/abs/2311.12983) (Mialon et al., 2023-11), [WebArena](https://arxiv.org/abs/2307.13854) (Zhou et al., 2023-07), [OSWorld](https://arxiv.org/abs/2404.07972) (Xie et al., 2024-04), and [BrowseComp](https://arxiv.org/abs/2504.12516) (Wei et al., OpenAI, 2025-04). [paper] The agent benchmarks interviewers name. Abstracts only.
- [OSWorld Computer-Use Leaderboard 2026](https://presenc.ai/research/osworld-computer-use-leaderboard-2026). Presenc AI, 2026-10-01. [aggregator] OSWorld-Verified versus 2.0 numbers; relies on official boards and vendor claims.
- [Terminal-Bench 2.0 Leaderboard](https://llmbenchmark.ai/benchmarks/terminal-bench-2-0). LLMBenchmark.ai, read 2026-11-29. [aggregator] A mirror of the Terminal-Bench board.
- [BrowseComp leaderboard](https://tensorfeed.ai/benchmarks/browsecomp). TensorFeed, 2026-11-28. [aggregator] All scores vendor-reported; no official board.
- [Why SWE-bench Verified no longer measures frontier coding capabilities](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (2026-02-23) and [Separating signal from noise in coding evaluations](https://openai.com/index/separating-signal-from-noise-coding-evaluations/) (2026-07-08). OpenAI. [vendor post] The first says Verified is increasingly contaminated and recommends SWE-bench Pro; the second audits SWE-bench Pro, estimates about 30% of its tasks are broken, and retracts that recommendation. Vendor claims; the lesson is that coding benchmarks decay.
- [Measuring AI Ability to Complete Long Software Tasks](https://arxiv.org/abs/2503.14499). Kwa et al., METR, 2025-03. [paper] The task time-horizon metric. Abstract only.
- [AI R&D-relevant model capabilities are improving rapidly and are getting harder to measure](https://metr.org/blog/2026-11-20-q4-2026-capability-update). METR, 2026-11-20. [practitioner] An independent evaluator's Q4 2026 update, not peer reviewed; only the first part of a very long page was read. Secondary summary with point estimates: [METR clocks frontier AI at 40-hour tasks](https://topfive.ai/2026/11/21/metr-time-horizon-40-hours-gpt-6-astra-opus-5-5/) (TopFive, 2026-11-21) [aggregator].
- [Why is error analysis so important in LLM evals, and how is it performed?](https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html). Hamel Husain and Shreya Shankar, 2025-06 (modified 2026-09). [practitioner] Build evals from observed failures, not from imagined ones.
- [Using LLM-as-a-Judge For Evaluation: A Complete Guide](https://hamel.dev/blog/posts/llm-judge/). Hamel Husain, 2024-10 (modified 2026-09). [practitioner] Calibrating a judge against human labels. Read through step 6.
- [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685). Zheng et al., 2023-06. [paper] The documented judge biases (position, verbosity, self-preference). Abstract only.
- [Patterns for Building LLM-based Systems & Products](https://eugeneyan.com/writing/llm-patterns). Eugene Yan, 2023-07-30. [practitioner] Evals and RAG patterns; only the first third was read.
- [LongMemEval](https://arxiv.org/abs/2410.10813) and [Agentless](https://arxiv.org/abs/2407.01489) are listed under memory and single-agent loops respectively.

### Security (Chapter 9)

- [Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173). Greshake et al., 2023-02. [paper] The foundational indirect-prompt-injection paper. Abstract only.
- [The lethal trifecta for AI agents](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/). Simon Willison, 2025-06-16. [practitioner] Private data, untrusted content, and an exfiltration channel together are the vulnerability.
- [New prompt injection papers: Agents Rule of Two and The Attacker Moves Second](https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/) (Willison, 2025-11-02) and [CaMeL offers a promising new direction for mitigating prompt injection attacks](https://simonwillison.net/2025/Apr/11/camel/) (Willison, 2025-04-11). [practitioner] Summaries of two papers the research pass did not open directly.
- [Agents Rule of Two: A Practical Approach to AI Agent Security](https://ai.meta.com/blog/practical-ai-agent-security/). Meta AI, 2025-10-31. [vendor post] An agent should have at most two of: untrusted input, sensitive access, outward action.
- [Defeating Prompt Injections by Design (CaMeL)](https://arxiv.org/abs/2503.18813). Debenedetti et al., Google DeepMind, 2025-03-24. [paper] A capability-based design that separates control flow from untrusted data; the abstract reports 77% versus 84% on AgentDojo. Abstract only.
- [Design Patterns for Securing LLM Agents against Prompt Injections](https://arxiv.org/html/2506.08837). Beurer-Kellner, Tramèr et al., 2025-06-10 (v3). [paper] Six named defense patterns, applied in ten case studies. Sections 1 to 4.1 were read (the patterns and the OS-assistant case study); the other case studies were not.
- [Practical LLM Security Advice from the NVIDIA AI Red Team](https://developer.nvidia.com/blog/practical-llm-security-advice-from-the-nvidia-ai-red-team). NVIDIA, 2025-10-02. [vendor post] Concrete controls: sandboxing, exfiltration channels, secrets.
- [OWASP Top 10 for Agentic Applications (announcement)](https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/) and the [2026 archive page](https://genai.owasp.org/agentic-applications-2026/). OWASP GenAI Security Project, 2025-12-09. [docs] ASI01 to ASI10 titles and summaries were read from the archive page. A third OWASP page, the [resource page](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/), held only a cover and download link.
- [MCP Security Notification: Tool Poisoning Attacks](https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks). Invariant Labs, 2025-04-01. [vendor post] Poisoning, rug-pull, and shadowing proofs of concept for MCP.
- [Customizing or disabling the firewall for GitHub Copilot](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-the-firewall). GitHub, read 2026-11. [docs] An egress firewall in a shipped agent, and its stated limitations.
- [Choose a permission mode](https://code.claude.com/docs/en/permission-modes.md). Claude Code docs, read 2026-11. [docs] A concrete autonomy ladder and what no mode auto-approves. Only the first 300 of 1,085 lines were read.
- Related: [Auditing Prompt Caching in Language Model APIs](https://arxiv.org/abs/2502.07776), [MINJA](https://arxiv.org/abs/2503.03704), [MemoryDojo](https://arxiv.org/abs/2611.09721) (memory section), [MCP authorization](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization) and [MCP security best practices](https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices) (tools section), [Claude Code sandboxing](https://www.anthropic.com/engineering/claude-code-sandboxing) (tools section).

### Case studies (Chapter 10)

Coding agents:

- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices.md), [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works.md), and [Create custom subagents](https://code.claude.com/docs/en/sub-agents.md). Anthropic, read 2026-11. [docs] The agentic loop, compaction, checkpoints, permissions, hooks. The subagents page was read for its first 300 of 1,516 lines.
- [Introducing Codex](https://openai.com/index/introducing-codex/). OpenAI, 2025-05-16. [vendor post] Cloud sandbox agent and AGENTS.md. The page carries an outdated banner.
- Cursor: [Editing Files at 1000 Tokens per Second](https://cursor.com/blog/instant-apply) (2024-05-14), [Composer: Building a fast frontier model with RL](https://cursor.com/blog/composer) (2025-10-29), [Improving agent with semantic search](https://cursor.com/blog/semsearch) (2025-11-06), [What we've learned building cloud agents](https://cursor.com/blog/cloud-agent-lessons) (2026-06-02), and [Agent swarms and the new model economics](https://cursor.com/blog/agent-swarm-model-economics) (2026-07-20; first 300 of 461 lines read). [vendor post] A rare run of detailed posts covering apply models, RL-trained agents, retrieval, durable cloud agents, and swarms.
- [Devin's 2025 Performance Review](https://cognition.ai/blog/devin-annual-performance-review-2025). Cognition, 2025-11-14. [vendor post] PR merge rate and where the agent fits; self-reported.
- [Replit Agent case study](https://www.langchain.com/breakoutagents/replit) (LangChain, 2024) [vendor post] and [Replit uses Temporal to power Replit Agent reliably at scale](https://temporal.io/resources/case-studies/replit-uses-temporal-to-power-replit-agent-reliably-at-scale) (Temporal, 2025-09-15) [vendor post]. Manager, editor, and verifier agents; durable execution in production.
- [GitHub Copilot on GitHub.com and GitHub Mobile](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github). GitHub, read 2026-11. [docs] The cloud agent's environments, session time limit, and retention.
- Also in earlier sections: [multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system), [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents), [Manus context engineering](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus), and [Building Claude Code with Boris Cherny](https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny).

Research and search agents:

- [Introducing deep research](https://openai.com/index/introducing-deep-research/). OpenAI, 2025-02-02 (updated to 2026-02-10). [vendor post] An end-to-end RL-trained browsing agent with HLE and GAIA numbers.
- [Architecting and Evaluating an AI-First Search API](https://www.perplexity.ai/hub/blog/architecting-and-evaluating-an-ai-first-search-api) (2025-09-25) and [Rethinking Search as Code Generation](https://www.perplexity.ai/hub/blog/rethinking-search-as-code-generation) (2026-06-01). Perplexity. [vendor post] Retrieval design and eval for a search backend.

Customer-facing and vertical agents:

- [Constellation of models: the architecture powering Sierra's agents](https://sierra.ai/blog/constellation-of-models) (2025-12-03) and [From LLMs to enterprise-grade agents](https://sierra.ai/blog/enterprise-grade-agents) (2025-10-02). Sierra. [vendor post] Multi-model routing, supervisors, and tolerance buckets.
- [Why Decagon built Agent Operating Procedures](https://decagon.ai/blog/why-we-built-aop) (2025-04-08) and [Engineering fast, performant AI agents through fine-tuning](https://decagon.ai/blog/fine-tuning-ai-agents) (2025-11-20). Decagon. [vendor post] Natural-language procedures compiled to structure; a network of fine-tuned models.
- [The Fin AI Engine](https://fin.ai/ai-engine) (read 2026-11) and [Announcing Fin Apex](https://www.intercom.com/blog/announcing-fin-apex-the-age-of-vertical-models-is-here) (2026-03-26). Intercom. [vendor post] A five-phase pipeline and a vertical model. The resolution-rate figures are vendor-reported.
- Harvey: [3 Principles That Helped us Scale Agent Development](https://www.harvey.ai/blog/principles-that-helped-us-scale-agent-development) (2025-11-03), [How We Rebuilt Playbook Review as a Multi-Agent System](https://www.harvey.ai/blog/rebuilding-playbook-review-as-a-multi-agent-system) (2026-09-02), and [Why we Built our own Cloud Agent Infrastructure](https://www.harvey.ai/blog/why-we-built-our-own-cloud-agent-infrastructure) (2026-06-01). [vendor post] Tool bundles, eval gates, multi-model use, and zero data retention constraints in a regulated domain.

### Interview preparation (Chapters 11 and 12)

Public prep material (all [practitioner]; none proves a particular company's rubric):

- [AI Agent System Design Interview Questions](https://www.joinai.com/blog/ai-agent-system-design-interview). JoinAI, 2026-08-25. Twelve questions, a 0 to 2 rubric, a support-agent exercise.
- [AI Agent System Design Interview: Planning, Tool Execution, Memory, and Human Approval](https://prachub.com/resources/ai-agent-system-design-interview-planning-tool-execution-memory-and-human-approval). PracHub, 2026-08-31 (modified 2026-10-15). A four-part framework and eight questions.
- [The AI Agent Design Interview Framework](https://www.datainterview.com/courses/ai-agent-system-design/playbook-framework). DataInterview, 2026-03. Five phases, scripts, and common mistakes.
- [What the agent system design interview really tests](https://www.techinterview.org/post/3233476823/agent-system-design-interview). techinterview.org, 2026-07-23. Loop pseudo-code, failure surfaces, a memory table.
- [GenAI System Design Interviews: A 9-Step Framework](https://www.aimlinterviews.io/blog/genai-system-design-interview). Alireza Dirafzoon, AIMLInterviews, 2026-11-23. Autonomy ladder, metrics table, senior versus staff.
- [How Would You Design an AI Coding Agent in a System Design Interview?](https://codemia.io/blog/path/How-Would-You-Design-an-AI-Coding-Agent-in-a-System-Design-Interview). Codemia, 2026-08-31. A full coding-agent design.
- [Agentic Systems Interview Guide: AI Agents on the Cloud](https://cloudinterviewprep.com/agentic-systems-interview). CloudInterviewPrep, 2026-10-24. Identity, gateway, sandbox, durable execution, cost, and a refund-agent design.
- [Designing AI agent systems: a system design guide](https://sysdesignprep.com/guides/ai-agents). SysDesignPrep, updated 2026-10-24. A checklist.
- [Agentic System Design Interview Playbook (Appendix D)](https://vikrantsingh01.github.io/Agentic_System_Design/agentic-system-design-interviews.html). Undated. A seven-step method and eleven designs; the page says it makes no claim about any company's question bank.
- [Building A Generative AI Platform](https://huyenchip.com/2024/07/25/genai-platform.html). Chip Huyen, 2024-07-25. The platform layering of context, guardrails, router, cache, and write actions.

Staff-level expectations:

- [5 Keys to Staff-Level System Design Interviews](https://www.hellointerview.com/blog/staff-level-system-design). Stefan Mai, Hello Interview, undated. [practitioner] The author claims over 2,000 interviews conducted; that claim is self-reported.
- [System Design Interview Rubric by Level](https://prachub.com/resources/system-design-interview-rubric-by-level-mid-level-vs-senior-vs-staff). PracHub, 2026-08-24. [practitioner] Mid versus senior versus staff; the page itself says it is practice material, not a universal scorecard.

Domain-specific designs (voice, outbound email):

- [Voice agent latency optimization](https://elevenlabs.io/blog/voice-agent-latency-optimization). ElevenLabs, 2026-06-23 (updated 2026-11-17). [vendor post] Time-to-first-audio budget; figures are illustrative.
- [The voice agent latency budget: where your 800ms goes](http://soniox.com/wiki/voice-agent-latency-budget). Soniox, 2026-07-02. [vendor post] A component-by-component budget.
- [Email sender guidelines](https://support.google.com/mail/answer/81126). Gmail Help. [docs] The February 2024 bulk-sender requirements that constrain an AI SDR design.
- [CAN-SPAM Act: A Compliance Guide for Business](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business). US Federal Trade Commission, modified 2025-07-22. [docs] Legal requirements for commercial email in the US.
- [12-factor-agents repository](https://github.com/humanlayer/12-factor-agents). HumanLayer. [practitioner] The repo front page for the factors cited above; start here before the raw README links.
- [Function calling guide](https://platform.openai.com/docs/guides/function-calling). OpenAI (redirects to developers.openai.com/api/docs/guides/function-calling; undated, read 2026-11-29). [docs] The reference for the tool-call request, result, and strict-schema contract in Chapter 1.
- [The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751). Holtzman et al., 2019-04. [paper] Introduces nucleus (top-p) sampling; read it for why greedy and pure sampling both fail and what top-p fixes.
- [Defeating Nondeterminism in LLM Inference](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference). Thinking Machines Lab, 2025-09-10. [vendor post] Argues batch-size-dependent kernels, not floating-point races alone, cause run-to-run variation at temperature 0; the strongest explanation for why "deterministic" settings are not.
- [Non-determinism in GPT-4 is caused by Sparse MoE](https://152334h.github.io/blog/non-determinism-in-gpt-4). 152334H, 2023-08-05. [practitioner] An early hypothesis that expert routing explains GPT-4 variation; a guess about a closed model, not a confirmed cause.
- [From Sparse to Soft Mixtures of Experts](https://arxiv.org/abs/2308.00951). Puigcerver et al., 2023-08. [paper] The MoE routing background that the Sparse MoE nondeterminism hypothesis relies on.
- [Non-Determinism of "Deterministic" LLM Settings](https://arxiv.org/abs/2408.04667). Atil et al., 2024-08. [paper] Measures output variation across repeated runs at temperature 0; use it as an empirical anchor.
- [How to make your completions outputs consistent with the new seed parameter](https://developers.openai.com/cookbook/examples/reproducible_outputs_with_the_seed_parameter). OpenAI cookbook (read 2026-11-29). [docs] Documents seed and system_fingerprint as best-effort reproducibility, not a guarantee.
- [Migrating to API version 2026-10-21](https://platform.claude.com/docs/en/api/migration-2026-10-21). Anthropic (read 2026-11-29). [docs] Example of a dated API migration; evidence that sampling and model behavior change under you and need pinning and regression tests.
- [Model deprecations (Claude)](https://platform.claude.com/docs/en/about-claude/model-deprecations) and [Deprecations (OpenAI)](https://developers.openai.com/api/docs/deprecations). Anthropic and OpenAI (read 2026-11-29). [docs] Retirement schedules; read them to justify pinned model versions and eval gates before upgrades.
- URL variants used in chapters for pages already listed above (same posts): [building-effective-agents](https://anthropic.com/research/building-effective-agents), [multi-agent-research-system](https://anthropic.com/research/multi-agent-research-system), [managed-agents](https://anthropic.com/research/managed-agents), [demystifying-evals](https://anthropic.com/research/demystifying-evals-for-ai-agents), [effective-context-engineering](https://anthropic.com/research/effective-context-engineering-for-ai-agents), [Cognition: Don't Build Multi-Agents](https://cognition.com/blog/dont-build-multi-agents), [Anthropic multi-agent guide](https://claude.com/resources/articles/building-multi-agent-systems-when-and-how-to-use-them) (title "When to use multi-agent systems (and when not to)", 2026-01-23), and [Intercom Fin](https://intercom.com/fin) (redirects to fin.ai). All resolved on 2026-11-29 and show the same titles and dates as the entries above.
- [A New Chapter for A2A: Joining the Agentic AI Foundation](https://a2a-protocol.org/latest/blog/2026/08/27/a-new-chapter-for-a2a-joining-the-agentic-ai-foundation). A2A Protocol project, 2026-08-27 (date from the URL path). [vendor post] Governance move of A2A into the Agentic AI Foundation; cite it for protocol stewardship, not adoption.
- [Is Semantic Chunking Worth the Computational Cost?](https://arxiv.org/abs/2410.13070). Qu et al., 2024-10. [paper] Finds semantic chunking's gains over fixed-size chunks inconsistent; read before paying for fancy chunkers.
- [Evaluating Chunking Strategies for Retrieval](https://research.trychroma.com/evaluating-chunking). Chroma, 2024. [vendor post] A chunk-level retrieval evaluation (redirects to trychroma.com/research/evaluating-chunking); a vendor benchmark.
- [Drift-Adapter](https://arxiv.org/abs/2509.23471). Vejendla, 2025-09. [paper] Adapter approach to upgrading embedding models without re-embedding a whole index; supports the re-embedding-cost discussion.
- [BEIR](https://arxiv.org/abs/2104.08663). Thakur et al., 2021-04. [paper] Zero-shot retrieval benchmark where BM25 stays a strong baseline; the evidence for hybrid retrieval.
- Cormack, Clarke, Buettcher, "Reciprocal rank fusion outperforms Condorcet and individual rank learning methods", [SIGIR 2009](https://doi.org/10.1145/1571941.1572114). [paper] The RRF paper. The publisher blocked automated fetch (HTTP 403); title and venue are from the chapter's citation, not opened.
- [Hybrid Search Scoring (RRF)](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking). Microsoft Learn, page dated 2026-11-09. [docs] A production description of RRF with its constant k; read for the formula.
- [Passage Re-ranking with BERT](https://arxiv.org/abs/1901.04085). Nogueira and Cho, 2019-01. [paper] The origin of cross-encoder reranking over first-stage retrieval.
- [Precise Zero-Shot Dense Retrieval without Relevance Labels (HyDE)](https://arxiv.org/abs/2212.10496). Gao et al., 2022-12. [paper] Embed a hypothetical answer instead of the query; one query-transformation technique.
- [Query Rewriting for Retrieval-Augmented Large Language Models](https://arxiv.org/abs/2305.14283). Ma et al., 2023-05. [paper] Rewrite-Retrieve-Read: rewrite the query before retrieving.
- [Interleaving Retrieval with Chain-of-Thought Reasoning (IRCoT)](https://arxiv.org/abs/2212.10509). Trivedi et al., 2022-12. [paper] Multi-hop retrieval interleaved with reasoning; the paper behind iterative retrieve-reason loops.
- [Docling Technical Report](https://arxiv.org/abs/2408.09869). Auer et al., 2024-08. [paper] Open-source document conversion (layout, tables) for ingestion pipelines.
- [ColPali](https://arxiv.org/abs/2407.01449). Faysse et al., 2024-06. [paper] Retrieve over page images with late-interaction embeddings instead of OCR plus text chunking.
- [pgvector README](https://github.com/pgvector/pgvector). pgvector project (read 2026-11-29). [docs] Index types (HNSW, IVFFlat) and distance operators for Postgres vector search.
- Järvelin and Kekäläinen, "Cumulated gain-based evaluation of IR techniques", [ACM TOIS 2002](https://doi.org/10.1145/582415.582418). [paper] The nDCG definition. The publisher blocked automated fetch (HTTP 403); title and venue are from the chapter's citation, not opened.
- [Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217). Es et al., 2023-09. [paper] Reference-free faithfulness and relevance metrics for RAG; an LLM-judge approach with that approach's biases.
- [Enabling Large Language Models to Generate Text with Citations (ALCE)](https://arxiv.org/abs/2305.14627). Gao et al., 2023-05. [paper] Benchmark for citation quality in generated answers.
- [MemFS](https://docs.letta.com/concepts/memfs). Letta docs (read 2026-11-29). [docs] Letta's filesystem-style memory; a vendor description, not benchmarked.
- [RFC 6585: Additional HTTP Status Codes](https://rfc-editor.org/rfc/rfc6585). IETF, 2012-04-30. [spec] Defines 429 Too Many Requests and the Retry-After usage that tool clients must honor.
- [RFC 9110: HTTP Semantics](https://rfc-editor.org/rfc/rfc9110). IETF, 2022-06-06. [spec] Section 10.2.3 defines Retry-After; also the idempotency semantics of methods.
- [Rate limits](https://docs.slack.dev/apis/web-api/rate-limits). Slack Developer Docs (read 2026-11-29). [docs] A concrete API with tiered limits and Retry-After; use as a worked rate-limit example.
- [Exponential Backoff and Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter). AWS Architecture Blog (page shows 2026-11-10). [vendor post] Why full jitter beats plain backoff; the standard retry reference.
- [RFC 6749: The OAuth 2.0 Authorization Framework](https://rfc-editor.org/rfc/rfc6749). IETF, 2012-10-13. [spec] Section 5.2 lists token error responses (invalid_grant and others) agents must handle.
- [RFC 9700: Best Current Practice for OAuth 2.0 Security](https://rfc-editor.org/rfc/rfc9700). IETF, 2025-01-30. [spec] Current OAuth hardening guidance (PKCE, refresh token handling).
- [RFC 7009: OAuth 2.0 Token Revocation](https://rfc-editor.org/rfc/rfc7009). IETF, 2013-08-22. [spec] The revocation endpoint used when an agent's credential must be killed.
- [Receive Stripe events in your webhook endpoint](https://docs.stripe.com/webhooks). Stripe Documentation (read 2026-11-29). [docs] Signature verification, retries, and idempotent event handling.
- [Best practices for using webhooks](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks). GitHub Docs (read 2026-11-29). [docs] Secret validation, redelivery, and responding fast; a second webhook reference.
- [Pact documentation](https://docs.pact.io). Pact (read 2026-11-29). [docs] Consumer-driven contract testing for keeping tool schemas and agents in sync.
- [PDF support](https://platform.claude.com/docs/en/build-with-claude/pdf-support) and [Vision](https://platform.claude.com/docs/en/build-with-claude/vision). Anthropic (read 2026-11-29). [docs] Limits and token costs for document and image inputs.
- [Interpret and improve model accuracy and confidence scores](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/concept/accuracy-confidence). Microsoft Learn, page dated 2026-04-08. [docs] Field-level confidence for document extraction; basis for routing low-confidence fields to review.
- [Human loop activation conditions with Amazon Textract](https://docs.aws.amazon.com/sagemaker/latest/dg/a2i-json-humantaskactivationconditions-textract-example.html). AWS (read 2026-11-29). [docs] Confidence-threshold triggers for human review.
- [Prompt caching](https://platform.openai.com/docs/guides/prompt-caching). OpenAI (redirects to developers.openai.com/api/docs/guides/prompt-caching; read 2026-11-29). [docs] Automatic prefix caching rules; the counterpart to Anthropic's explicit cache controls.
- [Cancellation and Termination](https://docs.temporal.io/encyclopedia/workflow/cancellation-and-termination). Temporal, page dated 2026-11-06. [docs] Cancel versus terminate semantics for workflows.
- [Timers and Start Delays](https://docs.temporal.io/workflow-execution/timers-delays). Temporal, page dated 2026-07-07. [docs] Durable timers for approval timeouts and backoff.
- [Testing - Python SDK](https://docs.temporal.io/develop/python/testing-suite). Temporal, page dated 2026-10-28. [docs] Replay and time-skipping tests for durable workflows.
- [Postmortem Culture](https://sre.google/sre-book/postmortem-culture). Google SRE book (read 2026-11-29). [practitioner] The blameless postmortem practice for agent incident reviews.
- [VCR.py usage](https://vcrpy.readthedocs.io/en/latest/usage.html). vcrpy 9.4.2 docs. [docs] Record and replay HTTP for deterministic tool-call tests.
- [Principles of Chaos Engineering](https://principlesofchaos.org). Netflix-originated community site (read 2026-11-29). [practitioner] Fault-injection method for resilience testing.
- [Toxiproxy](https://github.com/Shopify/toxiproxy). Shopify (read 2026-11-29). [docs] A TCP proxy that injects latency and failures; a concrete tool for tool-failure tests.
- [Stateful tests](https://hypothesis.readthedocs.io/en/latest/stateful.html). Hypothesis docs (read 2026-11-29). [docs] Property-based state-machine testing for agent and tool state.
- [Flaky Tests at Google and How We Mitigate Them](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html). Google Testing Blog, 2016-05. [practitioner] Flake rates and handling; relevant to nondeterministic agent evals.
- [The Attacker Moves Second](https://arxiv.org/abs/2510.09023). Nasr, Carlini et al., 2025-10. [paper] Adaptive attacks bypass published prompt-injection and jailbreak defenses; the reason to rely on architecture over detectors.
- [Piloting Claude in Chrome](https://anthropic.com/news/claude-for-chrome). Anthropic, 2025-08-25 (redirects to claude.com/resources/articles/claude-for-chrome). [vendor post] Browser-agent pilot with reported prompt-injection attack success rates; vendor numbers.
- [API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention), [Data controls in the OpenAI platform](https://developers.openai.com/api/docs/guides/your-data), and [Data retention (Amazon Bedrock)](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html). Anthropic, OpenAI, AWS (read 2026-11-29). [docs] Provider retention and zero-retention terms; confirm per contract.
- [SOC suite of services](https://aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services). AICPA and CIMA (page shows 2026-11-25). [docs] What SOC 1, 2, and 3 reports cover.
- [45 CFR 164.504](https://ecfr.gov/current/title-45/section-164.504) and [45 CFR 164.514](https://ecfr.gov/current/title-45/section-164.514). US HHS, via eCFR. [law] HIPAA business associate contract requirements and de-identification rules. The eCFR site returned an access-gate page to automated fetch, so section text was not re-read here.
- [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj). EU, 2016-04-27. [law] The primary text. The fetch returned HTTP 202 with no readable page, so it was not re-read here.
- [EDPB opinion on AI models](https://edpb.europa.eu/news/news/2024/edpb-opinion-ai-models-gdpr-principles-support-responsible-ai_en). European Data Protection Board, 2024. [law] How GDPR principles apply to AI models (the page redirected to a shorter edpb.europa.eu URL).
- [Right to erasure](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-erasure). UK ICO (read 2026-11-29). [law] Regulator guidance on erasure requests, relevant to memory deletion.
- [Boris Cherny on X: early Claude Code used RAG and a local vector db](https://x.com/bcherny/status/2017824286489383315). Boris Cherny, 2026-02-01. [practitioner] First-hand statement from the Claude Code lead on moving away from vector retrieval to agentic search; a single social post.
- [Speech-to-speech models vs cascaded pipelines for voice agents](https://soniox.com/wiki/speech-to-speech-models-vs-pipelines). Soniox Voice AI Wiki, 2026-06-22. [vendor post] Tradeoffs for voice-agent architecture questions; written by a speech-to-text vendor.
- [FireAct: Toward Language Agent Fine-tuning](https://arxiv.org/abs/2310.05915). Chen et al., 2023-10. [paper] Fine-tuning small models on agent trajectories; evidence for the distill-the-loop option.
- [Distilling the Knowledge in a Neural Network](https://arxiv.org/abs/1503.02531). Hinton et al., 2015-03. [paper] The origin of distillation; background for training a cheaper worker model from a stronger one.
- [Direct Preference Optimization](https://arxiv.org/abs/2305.18290). Rafailov et al., 2023-05. [paper] Preference tuning without a separate reward model.
- [Tulu 3: Pushing Frontiers in Open Language Model Post-Training](https://arxiv.org/abs/2411.15124). Lambert et al., 2024-11. [paper] An open post-training recipe (SFT, DPO, RL with verifiable rewards).
- [DeepSeek-R1](https://arxiv.org/abs/2501.12948). DeepSeek-AI, 2025-01. [paper] Reasoning via reinforcement learning; the reference for RL-trained reasoning models.
- [Model optimization](https://developers.openai.com/api/docs/guides/model-optimization), [Supervised fine-tuning](https://developers.openai.com/api/docs/guides/supervised-fine-tuning), and [Direct preference optimization](https://developers.openai.com/api/docs/guides/direct-preference-optimization). OpenAI (read 2026-11-29). [docs] The vendor's fine-tuning options and when it recommends each.
- [Efficient Memory Management for LLM Serving with PagedAttention (vLLM)](https://arxiv.org/abs/2309.06180). Kwon et al., 2023-09. [paper] The KV-cache paging behind most self-hosted serving.
- [AWQ: Activation-aware Weight Quantization](https://arxiv.org/abs/2306.00978). Lin et al., 2023-06. [paper] 4-bit weight quantization; the cost and quality tradeoff for self-hosting.
- [Orca: A Distributed Serving System for Transformer-Based Generative Models](https://usenix.org/conference/osdi22/presentation/yu). Yu et al., USENIX OSDI 2022. [paper] Continuous (iteration-level) batching.
- [Data residency](https://platform.claude.com/docs/en/manage-claude/data-residency). Anthropic (read 2026-11-29). [docs] Regional inference controls and their limits.
- [Saga design pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga). Microsoft Azure Architecture Center, page dated 2025-02-25. [docs] Compensating transactions for multi-step side effects; the basis for undoing agent actions.
- [Interactive mode](https://code.claude.com/docs/en/interactive-mode). Claude Code docs, page dated 2026-11-23. [docs] Queueing and interrupting behavior of messages sent during a running turn.
- Inngest flow control: [debounce](https://inngest.com/docs/guides/debounce), [singleton](https://inngest.com/docs/durable-execution/flow-control/singleton), [concurrency](https://inngest.com/docs/durable-execution/flow-control/concurrency), and [priority](https://inngest.com/docs/durable-execution/flow-control/priority). Inngest (read 2026-11-29). [docs] Concrete concurrency-control primitives for agent runs.
- [Agentforce pricing](https://salesforce.com/agentforce/pricing). Salesforce (page dated 2024-10-29; prices change, read 2026-11-29). [vendor claim] A per-action pricing example.
- [Updates to Ultra and Pro](https://cursor.com/blog/new-tier). Cursor, 2025-06-16. [vendor post] A usage-based pricing change; an example of vendors repricing as agent costs grow.
- [Fin AI Agent outcomes](https://intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes). Intercom Help, page dated 2026-11-26. [vendor claim] Outcome-based billing definition.
- [Requests in GitHub Copilot (legacy)](https://docs.github.com/en/copilot/concepts/billing/copilot-requests). GitHub Docs (read 2026-11-29). [docs] Premium-request billing, marked legacy by the page.
- [LLM10:2025 Unbounded Consumption](https://genai.owasp.org/llmrisk/llm10:2025-unbounded-consumption). OWASP GenAI, 2025-04-28. [practitioner] Denial-of-wallet and resource-exhaustion risks; the argument for hard budgets.
- [Run experiments in CI/CD](https://docs.braintrust.dev/evaluate/run-in-ci). Braintrust, page dated 2026-11-04. [docs] Eval gates in CI; a vendor product page.
- [Philosophy](https://openpolicyagent.org/docs/philosophy). Open Policy Agent (read 2026-11-29). [docs] Policy as code decoupled from the service; the model for an agent policy layer.
- [BIRD: A Big Bench for Large-Scale Database Grounded Text-to-SQLs](https://arxiv.org/abs/2305.03111). Li et al., 2023-05. [paper] Text-to-SQL benchmark with execution and efficiency scoring; the realistic-database counterpart to Spider.
- [Spider 2.0](https://arxiv.org/abs/2411.07763). Lei et al., 2024-11. [paper] Enterprise-scale text-to-SQL workflows where models score far below older benchmarks.
- [Pervasive Annotation Errors Break Text-to-SQL Benchmarks and Leaderboards](https://arxiv.org/abs/2601.08778). Jin et al., 2026-01. [paper] Label errors in popular text-to-SQL benchmarks; a reason to distrust leaderboard numbers.
- [Semantic Evaluation for Text-to-SQL with Distilled Test Suites](https://arxiv.org/abs/2010.02840). Zhong et al., 2020-10. [paper] Why exact-match and single-execution scoring mislead, and the test-suite fix.
- [Semantic Layer vs. Text-to-SQL: 2026 Benchmark Update](https://docs.getdbt.com/blog/semantic-layer-vs-text-to-sql-2026). dbt Labs, 2026-04-07. [vendor post] Compares governed semantic-layer queries with raw text-to-SQL; written by a semantic-layer vendor.
- PostgreSQL documentation: [Row Security Policies](https://postgresql.org/docs/current/ddl-rowsecurity.html), [Client Connection Defaults](https://postgresql.org/docs/current/runtime-config-client.html) (statement and lock timeouts), and [EXPLAIN](https://postgresql.org/docs/current/sql-explain.html). PostgreSQL project (pages show 2026-11-19; version 19 docs). [docs] Per-user row filters, query timeouts, and plan inspection for a safe SQL agent.
- [Document-Level Access Control](https://learn.microsoft.com/en-us/azure/search/search-document-level-access-overview?view=azure-search-docs). Microsoft Learn, page dated 2026-11-23. [docs] Filtering retrieval results by the caller's permissions.
- GDPR [Article 17 (right to erasure)](https://gdpr-info.eu/art-17-gdpr) and [Article 12 (transparent communication and modalities)](https://gdpr-info.eu/art-12-gdpr). gdpr-info.eu, an unofficial reproduction of the regulation text. [law] Erasure and response-deadline rules; cross-check the official EUR-Lex text above.
- [Global Alert Grouping](https://docs.pagerduty.com/ai-automation/aiops/noise-reduction/alert-grouping/global-alert-grouping). PagerDuty Docs (read 2026-11-29). [docs] Alert grouping and noise reduction; context for an incident-response agent.
- [ITBench: Evaluating AI Agents across Diverse Real-World IT Automation Tasks](https://arxiv.org/abs/2502.05352). Jha et al., 2025-02. [paper] SRE, security, and FinOps agent benchmark.
- [Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region](https://aws.amazon.com/message/41926). AWS post-event summary of the February 2017 outage (page metadata date not used). [vendor post] A real mistyped-command incident; the case for rate-limited, blast-radius-limited operator tools.
- [Incident Management: Key to Restore Operations](https://sre.google/sre-book/managing-incidents). Google SRE book (read 2026-11-29). [practitioner] Incident command roles and structure for an incident-agent design.
- [AssumeRole](https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRole.html). AWS STS API reference (read 2026-11-29). [docs] Short-lived scoped credentials for agent actions.

---

### Caveats and staleness

Snapshot. The research behind this book was gathered on 2026-11-29. Anything described as current, latest, or the default is true of that day only. Model names, context sizes, prices, rate limits, cache lifetimes, MCP revisions, and product limits change quickly. Quote ratios and mechanisms in an interview; re-check dollar figures and version numbers.

Vendor numbers are self-reported. Where a chapter says "Anthropic reports" or "Cursor reports," the figure comes from the vendor's own post, on the vendor's own eval, with no independent replication. This includes the +90.2% result for Anthropic's research system (an internal eval, not a public benchmark), Anthropic's token multipliers (the 4x agent-versus-chat and 15x multi-agent-versus-chat figures come from the same June 2025 post and both use chat as the baseline; the 3-10x figure comes from a January 2026 post and compares multi-agent with single-agent, so do not merge them), Cognition's merge-rate figures, Intercom's resolution rates, Mem0 and Zep accuracy numbers (which the two vendors dispute), and sandbox cold-start times. Aggregator sites relay vendor claims and some disagree with the primary source.

Model names such as the Nov 2026 frontier models cited by the METR and leaderboard sources are as given by those sources; the research pass could not independently verify them.

Known gaps flagged by the research passes:

- Foundations and single-agent loops: MRKL, Graph of Thoughts, and Agentless were read at abstract level only. ReWOO's Table 2 and CodeAct's API-Bank figures were later checked against the PDFs and are verified. No independent benchmark compared a reasoning model against a ReAct loop at equal compute; statements that some older patterns are becoming obsolete are inference, not measurement.
- Workflows and frameworks: Google ADK, Strands, Pydantic AI, DSPy, Microsoft Agent Framework, and CrewAI were read at the overview and pattern-doc level, not in source code. Claims about their human-in-the-loop, persistence, and tracing beyond the cited pages are unverified. The Claude Agent SDK loop page, ADK dynamic-workflow checkpoint internals, and CrewAI Flow persistence were not read in depth. Cognition's article is an opinion from a coding-agent vendor and the research pass did not check whether their position later changed.
- Multi-agent: ChatDev's full paper, the numbers in Smit et al., and the Google paper beyond section 4.3 were not read. The Google paper's "34% overlap after 10 interactions" and similar figures are second-hand citations inside it. MAST's category percentages vary across its figures and versions. One ACM listing on deterministic blackboard pipelines was only a search result and is not cited. The OpenAI practical guide PDF is undated.
- Memory and context: Chroma's exact percentages are in charts only. Exact MemGPT paging thresholds were not verified. Whether the cached-prefix timing side channel is exploitable at a given provider today is unknown (the paper is from 2025-02; providers have since documented isolation). Manus's architecture beyond the October 2025 webinar notes is unknown. There was no first-hand benchmark of Mem0, Zep, or Letta; every accuracy number is vendor-reported or vendor-versus-vendor.
- Tools and protocols: MCP tool-annotation field names were not verified. Adoption of the 2026-07-28 MCP revision by clients and SDKs is unknown. The Online-Mind2Web paper, BeyondTrust's AgentCore research, Meta's Rule of Two, and CaMeL were reached through secondary sources. Exact chart values for Anthropic's tool-optimization results were not captured. It is unknown whether OpenAI structured outputs now work with parallel tool calls. A2A real-world adoption is unverified, and A2A spec sections 7 onward (authentication detail) were not read. MCP security best practices were read for only the first 300 of about 900 lines.
- Runtime: exact Temporal payload and history byte limits, and the hard limits of Restate, Inngest, and DBOS, were not verified. Tokens-per-second and time-to-first-token figures in the chapters are illustrative; measure your own. OpenTelemetry GenAI conventions are still in Development status. Hedged requests and speculative decoding are described from general knowledge, not a source that was opened. Anthropic's prompt cache being per-model is inferred (OpenAI states it explicitly).
- Evaluation and security: the Greshake paper body, the CaMeL paper body, the "Attacker Moves Second" paper itself, the OWASP LLM Top 10 2026 list, the official OSWorld, WebArena, and GAIA leaderboards, and the original SWE-bench paper were not opened. Their numbers come from abstracts or aggregators as labeled. The section of Anthropic's evals article on computer-use agents was not captured. Beurer-Kellner et al. were read through section 4.1 only. The OWASP agentic Top 10 resource page held only a cover and download link, so the ten items were taken from the archive page.
- Case studies: several posts were opened only in part (see the line counts above). Some pages seen only as search snippets were not relied on: a Boris Cherny post on RAG versus agentic search, Intercom's Fin 3 resolution claim and retrieval fine-tuning post, a Harvey legal agent benchmark post, Decagon's AOP and MCP posts, Sierra Agent OS 2.0, and Cursor's cloud agents docs. The case-study posts describe a fast-moving surface; re-verify any number you plan to quote as current.
- Interview: no source proves a specific startup's rubric. The staff-level bar in the playbook is a synthesis of the Hello Interview and PracHub rubrics and the AIMLInterviews framework. Dollar figures in the worked designs use a Sonnet-class row of a pricing table dated 2026-11-29; sizing numbers marked as inference are assumption-driven arithmetic. Browser-agent benchmark figures are from 2023 and 2024 and are stale. AI SDR per-mailbox send caps, EU consent law, and voice-call recording-consent law are not sourced; verify them.

<details><summary>Self-check: you want to quote a benchmark number from a vendor post. What do you say, and what do you check first?</summary>Say who reported it and on what eval, for example "Anthropic reports this on an internal eval." Check whether a public benchmark or a third-party replication exists, whether the page date still matches the model you are discussing, and whether an aggregator is relaying a different number than the primary source.</details>

<details><summary>Self-check: two sources disagree on a detail, such as a paper's configuration count or a benchmark's scoring rule. Which do you trust?</summary>The primary source at its latest version. For example, use the arXiv v3 of the Google scaling paper over its blog post, and the τ-bench paper's reward definition over an aggregator's description. In the room, say which version you are citing.</details>

<details><summary>Self-check: which sources in this chapter are opinion rather than evidence, and how should you present them?</summary>Practitioner posts such as 12-Factor Agents and the interview-prep sites, plus vendor opinion pieces such as Cognition's multi-agent posts. Present them as arguments with named authors ("Cognition argues...") and pair each with the measured evidence on the other side, such as Anthropic's research system or the Google scaling study.</details>
