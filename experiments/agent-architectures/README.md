# AI Agent Architectures — A Staff-Level System Design Field Guide

An interactive, source-linked textbook for the staff-level AI agent system design interview. It covers ReAct and its alternatives, workflow patterns, multi-agent designs, memory and context, tools and MCP, production runtimes, evaluation, security, case studies and an interview playbook, with six in-browser labs and 31 diagrams.

- **Read online:** `index.html` (GitHub Pages path `experiments/agent-architectures/`). Static: no network calls, no CDNs, no runtime dependencies.
- **Printable source:** `TEXTBOOK.md`, generated from the chapters. Interactive embeds become one line pointers.
- **Canonical chapters:** `chapters/00-*.md` through `chapters/13-*.md`.

## Files

| File | Owner | Purpose |
|---|---|---|
| `chapters/NN-*.md` | chapter writers | Content. The only files edited by hand for the book text. |
| `build.py`, `template.html` | platform | Generate `index.html` and `TEXTBOOK.md`. |
| `styles.css` | platform | One typeface, flat backgrounds, one accent, light and dark by `prefers-color-scheme`, print styles. |
| `app.mjs`, `logic.mjs`, `drill-data.mjs` | platform | Lab UI, pure tested lab models, interview drill prompts. Also the sticky contents, scroll spy and search. |
| `diagrams.mjs` | diagrams | Inline SVG diagrams. Self mounts. Reads the CSS variables `--fg --muted --border-strong --surface --accent`. |
| `tests/` | platform | `logic.test.mjs` (node) and `test_book.py` (unittest). |

## Chapter contract

- Files are `chapters/NN-name.md`, numbered from `00` with no gaps.
- The first file may open with a single `# Book title` line. No other file may contain a top level heading except `# Part X — Name` lines, which group the chapters after them (Part I before 01, II before 02, III before 05, IV before 10).
- The first `## N. Title` line outside a code fence in each file is the chapter heading. It gets the anchor `#chapter-N`. Link with `[Chapter 2](#chapter-2)`.
- Headings get GitHub style ids (`### 1.13 Self-checks` becomes `#113-self-checks`). Duplicate headings get a `_1` suffix.
- Embeds are raw HTML on their own line with blank lines around:
  - Lab: `<div class="lab" data-lab="NAME"></div>` with NAME one of `trace-player`, `reliability-cost`, `context-budget`, `arch-picker`, `injection-sim`, `interview-drill`. The first use of each lab gets an id (`#lab-NAME`) so the home page can link to it.
  - Diagram: `<figure class="diagram" data-diagram="NAME"></figure>`. NAME must exist in `diagrams.mjs`.
  - Self check: `<details><summary>Question</summary>` then a blank line, then Markdown, then `</details>`. The body is rendered as Markdown (links, bold, code, lists).
- Anything inside a code fence is ignored by the build.

## The labs

All deterministic, offline, and labelled illustrative. Math lives in `logic.mjs` and is unit tested.

1. **trace-player**: one task (Tool A vs Tool B monthly cost for 3 seats, with a EUR to USD conversion) replayed under ReAct, Plan-and-Execute, ReWOO, LLMCompiler, Reflexion and tree search. Step or play, swimlane timeline (LLM, tools, executor), live counters, editable prices, and an inject failure toggle (stale exchange rate) that shows which designs catch it.
2. **reliability-cost**: per step success, retries, verifier catch rate, k trials, parallel subagents, token multiplier, cache hit rate and latency inputs. Outputs end to end success, silent versus loud failures, pass@k versus pass^k, cost and latency, and single agent versus orchestrator. Formulas are shown.
3. **context-budget**: 30 turn simulation of window composition with compaction, tool search, subagent offload, clearing old results and prompt caching. Cache reuse is computed from the real prefix match, so edits to the prefix cost you.
4. **arch-picker**: eight questions, ranked architectures with reasons, the main risk, chapter links, and the add ons you need regardless.
5. **injection-sim**: lethal trifecta toggles and five mitigations against a fetch a web page and email the secrets attack, with a stage by stage explanation and what each defence does not fix.
6. **interview-drill**: ten prompts (the nine worked designs plus a voice agent), a 45 minute timer with six phases and cues, a staff signal checklist saved in `localStorage`, and a model outline per prompt.

## Build and validate

```bash
python3 -m pip install -r experiments/agent-architectures/requirements-build.txt
python3 experiments/agent-architectures/build.py
python3 experiments/agent-architectures/build.py --check
node --test experiments/agent-architectures/tests/logic.test.mjs
python3 -m unittest discover -s experiments/agent-architectures/tests -p 'test_*.py'
```

Without a local Python environment, run the Python steps in Docker:

```bash
docker run --rm -v "$PWD":/w -w /w python:3.12-slim sh -c \
  'pip -q install Markdown==3.9 && python experiments/agent-architectures/build.py'
```

Serve the repository root (`python3 -m http.server 8000`) and open `/experiments/agent-architectures/`. After changing chapters, rebuild, then refresh the site search index with `node scripts/build-pagefind.mjs`.

## Caveats

A synthesis of public sources, not inside knowledge of any company. Numbers in the labs are illustrative teaching values. Verify current APIs, papers and prices before relying on them.
