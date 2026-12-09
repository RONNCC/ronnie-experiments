# Rebuild Vega

A static, bottom-up field guide for someone interviewing to rebuild Niantic Spatial's Vega localization world model from the ground up. It climbs from camera geometry, through the research lineage, the data engine, sampling, architecture, training and systems, to evaluation and the whiteboard answer. Every lesson says what you would have to build and what Niantic has actually said. Niantic has published no Vega paper, so every claim is labeled by source.

The earlier compiled 10-minute explainer is kept as `explainer.html` and linked from the home page.

## Routes

Open `index.html` through a static HTTP server. The reader is a hash router.

| Route | Page |
|---|---|
| `#home` | Cover and pitch, cards (Blueprint, Vega, Labs, Team, explainer, text edition), the A to H ladder with progress, resume |
| `#blueprint` | Data-flow strip and the bottom-up stack of layers; each layer expands to builds, decisions, evidence and lesson links |
| `#vega` | Vega profile: facts, timeline, capabilities, benchmark table, map-free leaderboard, what is not published |
| `#chapter/<A-H>` | Intro, lesson list, the chapter's labs |
| `#lesson/<id>` | One lesson: optional predict gate, definition, why, example, What we know about Vega, How a team builds it, Sketch in code, trap, deeper, check, interview question, sources |
| `#labs`, `#lab/<id>` | All labs by chapter, one lab full width |
| `#team`, `#team/<id>` | Illustrative team design (not Niantic's org): org map, one role in detail |
| `#glossary` | Searchable, copyable glossary of every lesson term |
| `#sources` | Sources by chapter, and clear local data |
| `#review` | Up to five flagged or recently studied checks again |

`TEXTBOOK.md` is the full offline text edition (blueprint, Vega profile, every lesson with code blocks and answer keys, team, glossary, sources; labs by title only).

## Maintain

Content lives in `content/`: one module per chapter (`a-geometry`, `b-lineage`, `c-data`, `d-sampling`, `e-architecture`, `f-training`, `g-systems`, `h-evaluation`), plus `vega.mjs` (profile), `team.mjs` and `blueprint.mjs`. Labs live in `labs/`. `content/book.mjs` assembles them; a module that is missing or throws is skipped and reported in `problems`, so the reader still opens. The schema is enforced by `tests/book.test.mjs`.

From the repository root:

```sh
node experiments/vega-localization/build-text.mjs
node --test experiments/vega-localization/tests/*.test.mjs
node scripts/build-pagefind.mjs
```

Regenerate `TEXTBOOK.md` after any content change; the tests check it matches. Lab logic tests go in `tests/labs-<x>-<slug>.test.mjs`. Rebuild the Pagefind bundle after the experiment changes.

## Evidence policy

- Every real number, date, benchmark result or paper claim names a source in the chapter's `sources`, referenced from the lesson's `refs`. If a number cannot be confirmed it is left out. Vega profile sources use the `v-` prefix; chapter sources use the lowercase chapter letter.
- Each Vega claim carries one label: **Niantic says** (stated in a Niantic post), **Published research** (a paper, not stated to be inside Vega), **Reported** (third-party press), **Inferred** (a reasoned design guess) or **Illustrative** (made-up teaching numbers, which say so in the text and in lab UI).
- Design guesses in lesson prose are phrased as options ("a rebuild would likely..."), never as facts about Vega.
- The team page is an illustrative design, not Niantic's organization.
- Progress, answers and review flags live in browser storage under the single key `rebuild-vega-v1`. No accounts, no telemetry. Clear it from Sources, or Review.
- All assets, including the Geist font and its license, are local.
