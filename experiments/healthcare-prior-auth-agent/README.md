# Designing a Prior Authorization AI Agent — A Simulated Staff-Level Interview

A static, offline page that plays a full staff-level AI agent system design interview set in healthcare prior authorization: interviewer and candidate dialogue, a justification for every answer, branching follow-ups, and an architecture diagram that grows stage by stage. No network calls, no CDNs, no runtime dependencies.

- **Read online:** `index.html` (GitHub Pages path `experiments/healthcare-prior-auth-agent/`).
- **Printable source:** `TEXTBOOK.md`, generated from the chapters, with a linear transcript of the main-path interview as an appendix. Interactive embeds become one line pointers.

## Files

| File | Owner | Purpose |
|---|---|---|
| `chapters/NN-*.md` | content writers | Page text. `00` may open with `# Title`; `# Part X — Name` lines group chapters; the first `## N. Title` per file is the chapter heading (`#chapter-N`). |
| `interview-data.mjs` | content writers | `export const startId`, `export const nodes` (the interview graph). |
| `arch-data.mjs` | content writers | `export const components, edges, stages` (pure data). |
| `build.py`, `template.html` | platform | Generate `index.html` and `TEXTBOOK.md`. `--check` fails when they are stale. |
| `app.mjs` | platform | Mounts labs and figures; sticky contents, scroll spy, search. |
| `sim.mjs` | platform | Interview simulator UI. |
| `arch.mjs` | platform | Deterministic SVG renderer for the architecture at a stage. |
| `logic.mjs` | platform | Pure functions: path encoding, stage filtering, layout and routing, validation. |
| `dom.mjs`, `styles.css` | platform | DOM helper; one typeface, flat backgrounds, one accent, light and dark, print styles. |
| `export-transcript.mjs`, `transcript.json` | platform | Exports the main path for the printable edition; `build.py` reads the JSON because the Python container has no node. |
| `tests/` | platform | `logic.test.mjs` (node; validates the real data files) and `test_book.py` (unittest). |

## Embeds (in chapter Markdown, on their own line, blank lines around)

- `<div class="lab" data-lab="interview-sim"></div>`: the simulator. Required exactly where you want it. The first use gets `id="lab-interview-sim"`.
- `<div class="lab" data-lab="arch-evolution"></div>`: stage slider with the reason for each change.
- `<figure class="diagram" data-arch-stage="N"></figure>`: the architecture after stage N (must exist in `arch-data.mjs`).
- `<details><summary>Q</summary>` + blank line + Markdown + `</details>`: body renders as Markdown.

## Data schema

```js
// interview-data.mjs
export const startId = 'open';
export const nodes = { open: {
  id: 'open',                      // equals its key; /^[a-z0-9][a-z0-9-]*$/, no dots
  phase: 'clarify',                // clarify requirements estimates high-level deep-dive eval safety scale curveball wrap-up
  interviewer: 'text', candidate: 'markdown-lite: paragraphs, "- " and "1. " lists, **bold**, `code`',
  why: 'why this scores at staff level', probing: 'what the interviewer is testing',
  pitfalls: ['weak answer', '...'],  // at least one
  stage: 0,                        // architecture stage shown after this answer (a stage n in arch-data.mjs)
  next: [{ label: 'follow-up', to: 'other-id', likelihood: 'likely' }], // likely | possible | curveball; [] ends a path
  timeHint: '0:00-3:00',
} };
// arch-data.mjs
export const components = [{ id, label /*<=18*/, sublabel? /*<=22*/, zone, since, removedAt? }];
export const edges = [{ from, to, label? /*<=16*/, since, removedAt?, style?: 'sync'|'async'|'human', bow? }];
export const stages = [{ n, title, why, added: [ids with since===n], changed?: 'text' }];
```

Zones, top to bottom: `ehr ingest agent knowledge human submission payer platform`. Stages are consecutive and start at 0 or 1.

## Authoring notes

- The first `next` of every node is the main path (Play main path). Following first-nexts must end at a node with `next: []`, and the stage must not drop along it. Every node must be reachable from `startId`. Paths are shared as `#sim=id.id.id`, so renaming ids breaks old links.
- Components fill their zone band left to right, row by row, in declaration order (2 columns in the simulator panel, 3 in the reading column), and never move between stages. Order a zone's components deliberately.
- Edges route automatically: straight, then bowed, then through row gaps and side gutters. Avoid setting `bow`. Edge labels are placed at the first free spot; if the test says a label has no free spot, shorten or drop it. Long text overflows the fixed box, so the length limits are enforced.
- Components and edges with `since === n` are highlighted at stage n. `removedAt: m` hides them from stage m on.
- `node --test tests/*.test.mjs` validates the real data files; run it after every edit. After editing the interview or stage data, run `node export-transcript.mjs` (it rewrites `transcript.json`, the main-path transcript printed at the end of `TEXTBOOK.md`), then rebuild.

## Build and validate

```bash
python3 -m pip install -r experiments/healthcare-prior-auth-agent/requirements-build.txt
python3 experiments/healthcare-prior-auth-agent/build.py
python3 experiments/healthcare-prior-auth-agent/build.py --check
node --test experiments/healthcare-prior-auth-agent/tests/*.test.mjs
python3 -m unittest discover -s experiments/healthcare-prior-auth-agent/tests -p 'test_*.py'
```

Without a local Python environment, run the Python steps in Docker:

```bash
docker run --rm --name pa-agent-build -v "$PWD":/w -w /w python:3.12-slim sh -c \
  'pip -q install Markdown==3.9 && python experiments/healthcare-prior-auth-agent/build.py'
```

Serve the repository root (`python3 -m http.server 8000`) and open `/experiments/healthcare-prior-auth-agent/`. After changing chapters, rebuild, then refresh the site search with `node scripts/build-pagefind.mjs`.

## Caveats

A study guide synthesised from public sources, with no inside knowledge of any company. Verify regulations and vendor facts before relying on them.
