# Rebuild Vega

A static, bottom-up field guide for someone interviewing to rebuild Niantic Spatial's Vega localization world model from the ground up. It climbs from camera geometry, through the research lineage, the data engine, sampling, architecture, training and systems, to evaluation and the whiteboard answer. Every lesson says what you would have to build and what Niantic has actually said. Niantic has published no Vega paper, so every claim is labeled by source.

The earlier compiled 10-minute explainer is kept as `explainer.html` and linked from the title page.

## Routes

Open `index.html` through a static HTTP server. The reader is a hash router over a linear, numbered book. Every page ends with previous and next links that walk the whole book in order (`bookSpine` in `logic.mjs`).

| Route | Page |
|---|---|
| `#home` | Title page: about, resume reading, then the full contents (Preface, Chapters 1 to 8 with every lesson numbered N.M and its figure title, Appendices, back matter) |
| `#blueprint` | Preface: the data-flow strip and the bottom-up stack of layers; each layer expands to builds, decisions, evidence and lesson links |
| `#vega` | Preface: Vega profile with facts, timeline, capabilities, benchmark table, map-free leaderboard, what is not published |
| `#ch/<A-H>` | Chapter 1 to 8 as one long scroll: opener and "In this chapter", then each lesson as a two-column section (prose left, sticky figure right) with the chapter's labs as full-width "Try it" interludes |
| `#ch/<A-H>/<lessonId>`, `#ch/<A-H>/lab-<labId>` | The same chapter, scrolled to a lesson or a lab (the form the contents uses) |
| `#team`, `#team/<id>` | Appendix A: illustrative team design (not Niantic's org), one role in detail |
| `#glossary` | Appendix B: searchable, copyable glossary of every lesson term |
| `#sources` | Appendix C: sources by chapter, and clear local data |
| `#labs` | List of labs, each linking to its place in its chapter |
| `#review` | Up to five flagged or recently studied checks again |
| `#chapter/<X>`, `#lesson/<id>`, `#lab/<id>` | Older links; they redirect to the matching `#ch/...` route |

Inside a lesson the prose blocks are numbered steps: 0 definition, 1 why it matters, 2 example, 3 what we know about Vega, 4 how a team builds it with the code sketch, 5 trap, going deeper, notes, check, interview question and sources. One `IntersectionObserver` per chapter finds the block under the middle of the viewport and calls that lesson's figure `setStep(i)`; figures mount lazily about a viewport before they are needed. A lesson becomes studied when the reader reaches its last block after reading into it. With no figure module for a lesson, the right panel shows its key points instead. On phones the figure is sticky at the top and the prose scrolls beneath it; in print figures are static.

`TEXTBOOK.md` is the full offline text edition, numbered like the reader (Chapter 1, 1.1, with a `Figure N.M` line per lesson). It has the blueprint, Vega profile, every lesson with code blocks and answer keys, team, glossary and sources; labs by title only.

## Maintain

Content lives in `content/`: one module per chapter (`a-geometry`, `b-lineage`, `c-data`, `d-sampling`, `e-architecture`, `f-training`, `g-systems`, `h-evaluation`), plus `vega.mjs` (profile), `team.mjs` and `blueprint.mjs`. Labs live in `labs/`. `content/book.mjs` assembles them; a module that is missing or throws is skipped and reported in `problems`, so the reader still opens. The schema is enforced by `tests/book.test.mjs`.

Figures live in `figures/`: one module per chapter, one figure per lesson, with `labPlacement` saying which lesson each lab follows. `figures/CONTRACT.md` is the module shape, step mapping, style and evidence rules; `figures/ui.mjs` holds the shared helpers; `figures/index.mjs` is the registry (a missing or broken module is reported in `figureProblems` and skipped). Open `figures/preview.html` through a static server to try every figure and its steps (`?ch=A` filters). `tests/figures.test.mjs` checks the registry against the content.

From the repository root:

```sh
node experiments/vega-localization/build-text.mjs
node --test experiments/vega-localization/tests/*.test.mjs
node scripts/build-pagefind.mjs
```

Regenerate `TEXTBOOK.md` after any content or figure change; the tests check it matches. Lab logic tests go in `tests/labs-<x>-<slug>.test.mjs`, figure logic tests in `tests/figures-<x>-<slug>.test.mjs`. Rebuild the Pagefind bundle after the experiment changes.

## Evidence policy

- Every real number, date, benchmark result or paper claim names a source in the chapter's `sources`, referenced from the lesson's `refs`. If a number cannot be confirmed it is left out. Vega profile sources use the `v-` prefix; chapter sources use the lowercase chapter letter.
- Each Vega claim carries one label: **Niantic says** (stated in a Niantic post), **Published research** (a paper, not stated to be inside Vega), **Reported** (third-party press), **Inferred** (a reasoned design guess) or **Illustrative** (made-up teaching numbers, which say so in the text and in lab UI).
- Design guesses in lesson prose are phrased as options ("a rebuild would likely..."), never as facts about Vega.
- The team page is an illustrative design, not Niantic's organization.
- Progress, answers and review flags live in browser storage under the single key `rebuild-vega-v1`. No accounts, no telemetry. Clear it from Sources, or Review.
- All assets, including the Geist font and its license, are local.
