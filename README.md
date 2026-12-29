# Ronnie's Experiments & Visualizations

Interactive prototypes, physics simulations, algorithmic visualizers, and learning sandboxes.

- **Live site:** [https://sghose.me/ronnie-experiments/](https://sghose.me/ronnie-experiments/)
- **Repository:** [https://github.com/RONNCC/ronnie-experiments](https://github.com/RONNCC/ronnie-experiments)
- **Local Path:** `~/src/ronnie/ronnie-experiments` (`~/src/priv/ronnie/ronnie-experiments`)

---

## Starter Experiments

| Experiment | Category | Description | Path |
|---|---|---|---|
| **Slurm from zero: how a workload scheduler thinks** | Education | A beginner-first interactive guide to how a workload scheduler works, for engineers who can code but have never booked a node. The whole system first, then an `sbatch` builder, a job you drive through its states, a FIFO versus backfill Gantt, priority weights, preemption, cgroup isolation, GPU sharing, and a Slurm versus Kubernetes versus Airflow comparison, with a glossary and a quiz. Every claim checked against the official Slurm docs and linked. | [`experiments/slurm-schedulers/`](experiments/slurm-schedulers/) |
| **Composition Lab — Make the frame mean something** | Education | Ten beginner-first photography and cinematography techniques with real credited photographs, animated SVG guides, phone tips, a draggable viewfinder, and a three-photo quiz. | [`experiments/composition-lab/`](experiments/composition-lab/) |
| **MAVLink, from wire to screen** | Education | A light technical field guide to the MAVLink vehicle protocol for software engineers new to aviation: what MAVLink is and is not, a simulated heartbeat/telemetry link (play, step, drop-heartbeat toggle, freshness vs health), a clickable byte-level MAVLink 1 vs 2 frame inspector, broadcast streams vs addressed workflows with feedback, dialects, and engineering tradeoffs. All data synthetic and in-browser only; linked to official mavlink.io, PX4, and ArduPilot docs. | [`experiments/mavlink/`](experiments/mavlink/) |
| **One File, Seven Loaders — How Cosmopolitan APE Works** | Education | A beginner-first visual textbook explaining Cosmopolitan Libc APE from the first byte up, for Python programmers: ELF magic, the DOS MZ stub, the polyglot header, assimilation, syscall dialects, the ZIP tail, and the 0.1 build recipe flag by flag. Ten chapters, six labs, glossary, printable TEXTBOOK.md. | [`experiments/cosmopolitan-ape-explained/`](experiments/cosmopolitan-ape-explained/) |
| **Rebuild Vega — How a Localization World Model Is Built** | Education | A bottom-up interview field guide to Niantic Spatial's Vega visual localization model, for someone asked to rebuild it from the ground up. Eight chapters: camera geometry and PnP-RANSAC, the research lineage (SfM, retrieval, ACE, MASt3R, FastForward), the data engine, training-episode sampling, a plausible architecture (encoder, map compiler, query decoder, solver), training objectives, systems and serving, and evaluation plus a whiteboard answer. A 12-layer blueprint, an evidence-labeled Vega profile (Niantic says / Published research / Reported / Inferred / Illustrative), ten labs, a team atlas and printable `TEXTBOOK.md`. The original quick explainer is kept as `explainer.html`. | [`experiments/vega-localization/`](experiments/vega-localization/) |
| **The Flavor Business — A Bottom-Up Field Guide to the Food and Flavor Ingredient Industry** | Education | An interactive textbook for someone dropped into a flavor company as a management consultant. Eight bottom-up chapters: value chain, history, flavor science and labeling rules, running a plant, selling flavor, the money, industry structure and M&A, and a consultant's first two weeks. Amoretti is the evidence-labeled running case. Ten labs, a 21-role people atlas, a glossary, a source ledger and printable `TEXTBOOK.md`. | [`experiments/flavor-industry-textbook/`](experiments/flavor-industry-textbook/) |
| **AI Agent Architecture Atlas — 14 Blueprints of Production Agents** | Education | An interactive, diagram-first field guide to how production AI agents are actually built, for agent-engineering interviews: 14 blueprints (Sierra, Decagon and Intercom Fin support agents, prior-auth and healthcare-flow action agents, computer-use agents, Claude Code, Cursor, Devin, Deep Research, Perplexity, Manus, Glean, Open Instinct). Each with an architecture SVG, end-to-end walkthrough, design decisions and tradeoffs, failure modes with containment, a 60-second interview script plus three follow-ups, and PUBLIC/INFERRED/DESIGN-labeled sources. Includes a generic reference architecture, a filterable comparison matrix, and a ground-up prior-auth action-agent design (state machine, tool contracts, idempotency, approvals, audit). | [`experiments/ai-agent-architecture-atlas/`](experiments/ai-agent-architecture-atlas/) |
| **Designing a Prior Authorization AI Agent — A Simulated Staff-Level Interview** | Education | A simulated staff-level system design interview for a healthcare AI agent, set in prior authorization: a 75-turn interview graph (a 31-turn main path plus 44 branches, including curveballs) with interviewer and candidate dialogue, why each answer scores, what is probed and the weak answers, shareable path links, and an architecture diagram that evolves across 11 stages with the reason for each change. Eight chapters (healthcare in 10 minutes for a systems engineer, the Latent Health market context, deep dives, 50 follow-up drills, an evidence-labeled source ledger), two interactive labs, 13 architecture figures, and a printable TEXTBOOK.md with the main-path transcript. | [`experiments/healthcare-prior-auth-agent/`](experiments/healthcare-prior-auth-agent/) |
| **AI Agent Architectures — A Staff-Level System Design Field Guide** | Education | An interactive textbook for the staff-level AI agent system design interview: ReAct, Plan-and-Execute, ReWOO, LLMCompiler, Reflexion and tree search, workflow and multi-agent patterns, memory and context, tools and MCP, durable runtimes, evaluation, injection security, case studies, and a model-answer drill bank. Six in-browser labs (trace player, reliability and cost, context budget, architecture picker, injection simulator, 45-minute interview drill), 31 diagrams, and printable `TEXTBOOK.md`. | [`experiments/agent-architectures/`](experiments/agent-architectures/) |
| **Startup Equity Offer Calculator** | Tools | Turn a grant (shares, percent, or dollar value) into ownership, dilution through future rounds and pool top ups, and a pretax payout after the liquidation preference waterfall. Payout curve, scenario table, break even exit versus salary elsewhere, exercise cost, and share links. Tested math in `logic.mjs`. | [`experiments/startup-comp-calculator/`](experiments/startup-comp-calculator/) |
| **Open vs Closed MRI — A Visual Field Guide** | Education | A picture first eight-chapter guide to how MRI works, how open and closed scanners differ, and what to expect from an exam. Eight figures including a scanner cutaway and a visit timeline, two interactive diagrams, myth cards, a five question practice quiz, and a filterable plain-language glossary. | [`experiments/open-vs-closed-mri-textbook/`](experiments/open-vs-closed-mri-textbook/) |
| **Three Kingdoms and Warring States — A Cultural Field Guide** | Education | An illustrated 23-chapter beginner’s textbook with 16 figure profiles, famous stories, stratagems, pinyin idiom callouts, two territory diagrams and a modern-usage cheat sheet. Distinguishes history from the novel. | [`experiments/three-kingdoms-textbook/`](experiments/three-kingdoms-textbook/) |
| **The Multifamily Fieldbook — From Site Search to Underwriting** | Education | A Washington multifamily textbook with 31 lessons, twelve decision rehearsals, a River North case lab, a one-hour interview route, a copyable glossary and a downloadable full-text edition. | [`experiments/multifamily-fieldbook/`](experiments/multifamily-fieldbook/) |
| **Why Hold Music Sounds Terrible — The Phone Audio Lab** | Education | An interactive lab on the 300 to 3400 Hz telephone tunnel, 8 kHz sampling and Nyquist aliasing, mu-law companding and speech codecs, a live WebAudio listening lab with music and voice through simulated phone chains, the PSTN call path with jitter and loss, and the wideband and fullband fix. Includes spectrum, sampling, and codec visualizations, a quiz, and a glossary. | [`experiments/hold-music-lab/`](experiments/hold-music-lab/) |
| **The Relit Wave — Why Movements Come in Waves** | Education | Eleven movements that count their history in waves, from Martha Weinman Lear's second feminist wave in 1968 to DARPA's three waves of AI. Each label is dated to its first documented use and tagged by whether scholars coined it or marketers borrowed it, with the critiques that say the metaphor hides the work in between. An atlas of 39 waves, everyday scenes, a cross-field comparator, a spot-a-wave sandbox, and an interactive ocean swell versus radio frequency lab. | [`experiments/relit-waves/`](experiments/relit-waves/) |
| **Why Is Gravity So Weak?** | Physics | A beginner-first six-step interactive guide to the Randall-Sundrum model: magnet, dimensions, branes, warping, exponential scale lab, glossary and teaching quizzes. Carefully distinguishes hypotheses from established physics. | [`experiments/warped-gravity/`](experiments/warped-gravity/) |
| **Simple Spanish for SF Election Volunteers** | Education | An interactive, strictly nonpartisan English–Spanish study aid for San Francisco poll workers: 41 simple phrases across 6 polling-place sections (greeting & check-in, voter ID & registration, ballot help, accessibility & Spanish ballots, directions, and closing), with click-to-reveal practice, flashcards, and a scenario self-quiz. | [`experiments/spanish-election-phrases/`](experiments/spanish-election-phrases/) |
| **SF 94102 Voter Guide — November 3, 2026** | Education | A neutral, mobile-first guide to every contest and measure listed for the 94102 area: ballot logistics and district caveats, statewide races and propositions, federal/state/local offices, judicial retention questions, RTM, San Francisco measures A–J, labeled endorsements, and a vested-interest money map. | [`experiments/sf-voter-guide-2026/`](experiments/sf-voter-guide-2026/) |
| **Chip Design, Beyond Verification — From RTL to Tapeout** | Education | Volume 2 of the chip series: how chips are actually designed for software and AI engineers — team pipelines and first-silicon reality, specs and microarchitecture, RTL, design for test, HLS (with LLM-for-HLS research), formal at scale, synthesis, physical design, tapeout and bring-up, foundries and nodes, chiplets and packaging, custom-silicon economics, and an honest read on agentic EDA. Four interactive demos (RTL playground with bug injection, pipeline cost explorer, HLS side-by-side, node economics), a 123-term glossary, three reading routes, and a labeled public source ledger. Companion to Chip Verification (Volume 1). | [`experiments/chip-design-textbook/`](experiments/chip-design-textbook/) |
| **Chip Verification — From Software to Silicon** | Education | A beginner-first 29,000+ word, 22-chapter textbook with a standalone 15-minute zero-background start route, a searchable 172-entry glossary, sticky reading shortcuts, and plain-English chapter guides for software/AI engineers, with annotated SV/SVA/UVM, deep CDC/RDC, four local labs (FIFO, hidden ordering bug, CDC pulse loss, agent budgets), formal/coverage/debug, safe agents, public Bronco role analysis, 25 answered drills, search, reading routes, glossary, and printable `TEXTBOOK.md`. Companion to the introductory Bronco guide. | [`experiments/chip-verification-textbook/`](experiments/chip-verification-textbook/) |
| **Coretsu — Company & Interview Field Guide** | Education | An evidence-labeled company overview and public-records investigation covering lobbying filings, people and entities, government AI context, interview drills, sources, and a locally saved prep plan. | [`experiments/coretsu-interview/`](experiments/coretsu-interview/) |
| **Bronco AI and Chip Verification: A Zero-Background Field Guide** | Education | A beginner-friendly chip verification field guide with three interactive debug/coverage/agent labs, evidence-labeled company research, a two-week study plan, and 20 interview drills. | [`experiments/bronco-chip-verification/`](experiments/bronco-chip-verification/) |
| **VLA Staff Engineer — From Pixels to Reliable Robot Action** | Education | A source-linked, project-based fieldbook for the Nidus Staff ML Engineer, VLA Training role: behavior cloning, multimodal and generative policies, robot data engineering, distributed training, evaluation, ROS 2/simulation, and on-robot validation. Seven cumulative pet projects, a 36-week roadmap, 30 interview drills, an evidence matrix, and interactive memory/mixture/uncertainty labs. | [`experiments/vla-staff-roadmap/`](experiments/vla-staff-roadmap/) |
| **AI Engineering Interviews — A Choice, Reason, Trade-off Textbook** | Education | Interactive interview-prep textbook with 25 original four-part model answers across RAG, agents, and evaluation; includes a RAG pipeline diagram, click-to-reveal self-tests, practice timer, and localStorage progress tracker. Question list transcribed from screenshots of a Bashiri Smith post (not independently verified). | [`experiments/ai-eng-interview-textbook/`](experiments/ai-eng-interview-textbook/) |
| **Finance Interview Textbook — Seven Career Tracks** | Education | Interactive finance interview textbook covering 70 topics across investment banking, private credit, private equity, hedge funds, sales & trading, equity research, and wealth management. Includes original explanations, formulas, checked worked examples, interview model answers, self-checks, search, and saved progress. | [`experiments/finance-interview-textbook/`](experiments/finance-interview-textbook/) |
| **How Financial Markets Work — A Visual Textbook** | Education | An eleven chapter beginner's book tracing claims, cash, collateral and risk through FX, central bank intervention, market execution, settlement plumbing, money creation, prime brokerage, leveraged risk and the Archegos case. Includes an opening systems map, original SVG figures in every chapter, linked glossary, worked ledgers, interactive FX and margin simulators, primary sources and clearly marked future topics. | [`experiments/financial-markets-textbook/`](experiments/financial-markets-textbook/) |
| **AI Agent Harnesses — A Systems Textbook** | Education | Research-edition, source-linked textbook analyzing agent harnesses through control allocation, feedback/observability, and state/time; tests and refines those perspectives against major open-source and proprietary systems, papers, and public research from Anthropic, OpenAI, and Thinking Machines. Connects runtime design to pre-training, SFT, preference optimization, RL/RLVR, evaluation, security, and systems. Includes interview drills, 48 annotated sources, an interactive reliability lab, and printable `TEXTBOOK.md`. | [`experiments/agent-harness-textbook/`](experiments/agent-harness-textbook/) |
| **Vision Models & ML Architecture — A Four-Lens Textbook** | Education | Source-linked deep dive on current vision-model architecture, answering "why transformers, and not CNNs?" through four named perspectives: inductive bias, optimization, expressivity and systems. Covers the data-scale crossover, hybrids and reverse migration, rank collapse and registers, self-supervised pre-training, RLVR and on-policy distillation, variable resolution, FlashAttention and the roofline, mobile silicon, dense prediction, VLMs, video DiTs, plus a four-lens reading of public research from Anthropic and Thinking Machines. Forty interview drills and a printable single-file `TEXTBOOK.md`. | [`experiments/vision-architecture-textbook/`](experiments/vision-architecture-textbook/) |
| **Applied AI Systems — A Design and Operations Textbook** | Education | Original, source-linked deep dive expanding a supplied agentic-engineering roadmap into model/inference mechanics, retrieval, typed tools, durable workflows, threat modeling, evaluation, economics, production, and voice. Eight hypothetical worked architectures, design-review drills, a printable single-file `TEXTBOOK.md`, and an interactive tradeoff/capacity lab. | [`experiments/ai-systems-textbook/`](experiments/ai-systems-textbook/) |
| **Private Markets & Opto — An Operator's Field Guide** | Education | How private markets actually run: major players first (pensions, sovereign funds, endowments, insurers, family offices, hedge funds, mega alternative managers, gatekeepers, infrastructure), then asset classes/vehicles, fund mechanics (J-curve simulator), metrics and pacing calculators — plus a full Opto Investments brief: Build/Fundraise/Manage platform, verified-vs-unverified claims, engineering blog (bitemporal data, backfilling, Fund Admin), operating-leverage model, recent developments, people, glossary and self-test. Printable TEXTBOOK.md + one-page brief included. | [`experiments/private-markets-opto/`](experiments/private-markets-opto/) |
| **Inside Legal AI — Systems Design Field Guide** | Education | Interactive, evidence-labeled systems-design deep dives for Docusign IAM, EveOS, Harvey, CoCounsel Legal, and Legora aOS: feature matrix, request traces, rough architecture diagrams, data / inference pipelines, evaluation plans, and interview-ready redesign prompts. | [`experiments/legal-ai-systems/`](experiments/legal-ai-systems/) |
| **Eliquis, Modern Blood Thinners & Alcohol: Inside Your Brain** | Education | Plain-English interactive brain cutaway, microscopic blood-vessel patch simulator, DOAC family tree, hangover-vs-bleed unmasker, and 48-hour body curve lab explaining how modern blood thinners and alcohol interact inside your brain and body. | [`experiments/brain-blood-thinners/`](experiments/brain-blood-thinners/) |
| **Thin Film Lab: ALD vs PVD** | Education | Zero-background on-ramp (why deposit nanometer-thin films at all — chips, lenses, implants, crisp packets) plus interactive labs on Atomic Layer Deposition vs. Physical Vapor Deposition: self-limiting reactions, trench conformality, and real growth curves. | [`experiments/ald-pvd-lab/`](experiments/ald-pvd-lab/) |
| **Tabby Slink** | Visualizations | A detailed 3D brown mackerel tabby on a low nocturnal stalk through a moonlit room. | [`experiments/tabby-slink/`](experiments/tabby-slink/) |
| **Particle Vector Field** | Visualizations | Real-time canvas flow field with trigonometric velocity vectors, gravitational cursor attraction, and palette controls. | [`experiments/particle-field/`](experiments/particle-field/) |
| **Sorting Visualizer** | Algorithms | Step-by-step visualizer for Tim Sort, Quicksort, Mergesort, Heapsort, Shell Sort, Radix Sort, Bubble, and Selection Sort. | [`experiments/sorting-visualizer/`](experiments/sorting-visualizer/) |
| **Cellular Automata Lab** | Simulations | Conway's Game of Life with interactive cell drawing and preset oscillators (Gosper Gun, Pulsar, Acorn). | [`experiments/cellular-automata/`](experiments/cellular-automata/) |
| **Lower Leg Circulation & DVT Visualizer** | Simulations | Interactive educational model of calf-muscle pumping, venous return, healthy vs damaged valves, and the ~3-month clot-healing window. | [`experiments/lower-leg-circulation/`](experiments/lower-leg-circulation/) |
| **Brake Heat Lab: Why Brakes Fade** | Simulations | Interactive lab on brake fade, heat soak, and vapor lock for every vehicle, not only race cars. Five simulations cover kinetic energy per stop, the thermal barrier from disc to fluid, fade over laps with clean versus blocked ducts, altitude and air density, and vapor lock pedal travel. | [`experiments/brake-heat-lab/`](experiments/brake-heat-lab/) |
| **Magnesium Forms: What's in the Capsule** | Education | A plain, diagram first public reference comparing five magnesium supplement forms by elemental magnesium percent, with the strength of each claim labeled, a small capsule weight to elemental magnesium calculator, a note on magnesium stearate, and linked sources. | [`experiments/magnesium-forms/`](experiments/magnesium-forms/) |

---

## Design system

New pages follow the vendored design skills in [`skills/`](skills/README.md), taken from
[elayadesign/ai-design-skills](https://github.com/elayadesign/ai-design-skills) and its companion
[redesign-skill](https://github.com/elayadesign/redesign-skill), both MIT. Short version: one
typeface, flat backgrounds, one accent, Tailwind spacing and type steps, no italics, motion on a
single easing curve with reduced motion handled, and no invented facts.

- [`skills/landing-page-design/SKILL.md`](skills/landing-page-design/SKILL.md) for anything built
  from scratch.
- [`skills/redesign-existing-projects/SKILL.md`](skills/redesign-existing-projects/SKILL.md) for
  auditing a page that already exists.

---

## How to Add a New Experiment

Adding a new experiment takes two simple steps:

1. **Create an experiment directory:**
   ```bash
   mkdir -p experiments/my-new-experiment
   # Add your index.html (and any js/css/assets)
   ```

2. **Register it in `experiments.json`:**
   Add a JSON entry to the array:
   ```json
   {
     "id": "my-new-experiment",
     "title": "My New Experiment",
     "description": "Short summary of what this tests or visualizes.",
     "path": "experiments/my-new-experiment/",
     "category": "Visualizations",
     "tags": ["WebGL", "Math", "Interactive"],
     "date": "2026-10-02"
   }
   ```

3. **Rebuild the Pagefind full-text search index:**
   ```bash
   node scripts/build-pagefind.mjs
   ```
   This regenerates `./pagefind/` across all experiments (HTML, Markdown, and interactive JS prose).

4. **Commit and push:**
   ```bash
   git add .
   git commit -m "feat: add my-new-experiment"
   git push origin main
   ```
   GitHub Pages updates automatically upon push.

---

## Local Development

Run any static HTTP server from the repository root:

```bash
# Python
python3 -m http.server 8000

# or Bun / Node
npx serve .
```

Then open `http://localhost:8000`.

---

## GitHub Pages Configuration

- **Source:** Deploy from branch
- **Branch:** `main`
- **Folder:** `/` (root)
- **Bypass Jekyll:** `.nojekyll` enabled in root
