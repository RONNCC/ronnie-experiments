# The Flavor Business

A static, bottom-up textbook of the food and beverage flavor and ingredient industry, for a future management consultant with no industry background. It climbs from the value chain, history and food science, through plant operations, selling and money, to industry structure and a consultant's first two weeks. Amoretti, a family-owned California maker of flavors, extracts, syrups and nut pastes, is the running case study.

## Routes

Open `index.html` through a static HTTP server. The reader is a hash router.

| Route | Page |
|---|---|
| `#home` | Cover, Amoretti teaser, how to read, the A to H ladder with progress, resume |
| `#chapter/<A-H>` | Intro, lesson list, the chapter's labs |
| `#lesson/<id>` | One lesson: optional predict gate, definition through check and ask, sources |
| `#labs`, `#lab/<id>` | All labs by chapter, one lab full width |
| `#amoretti` | Company profile with evidence labels, timeline, products, channels, open questions |
| `#people`, `#people/<id>` | Org map and role atlas, one role in detail |
| `#glossary` | Searchable, copyable glossary of every lesson term |
| `#sources` | Sources by chapter, and clear local data |
| `#review` | Up to five flagged or recently studied checks again |

`TEXTBOOK.md` is the full offline text edition (every lesson, answer keys, people, glossary, sources; labs by title only).

## Maintain

Content lives in `content/` (one module per chapter, plus `amoretti.mjs` and `roles.mjs`), labs in `labs/`. `content/book.mjs` assembles them; a module that is missing or throws is skipped and reported, so the reader still opens. The schema is enforced by `tests/book.test.mjs`.

From the repository root:

```sh
node experiments/flavor-industry-textbook/build-text.mjs
node --test experiments/flavor-industry-textbook/tests/*.test.mjs
node scripts/build-pagefind.mjs
```

Regenerate `TEXTBOOK.md` after any content change; the tests check it matches. Lab logic tests go in `tests/labs-<id>-<slug>.test.mjs`. Rebuild the Pagefind bundle after the experiment changes.

## Evidence policy

- Every real number, date, deal or regulation names a source in the chapter's `sources`, referenced from the lesson's `refs`. If a number cannot be confirmed it is left out.
- Amoretti is private. Each claim carries one label: Company says, Public record, Reported or Inferred. Made-up teaching numbers are labeled Illustrative and say so in the text and in lab UI.
- Progress, answers and review flags live in browser storage under the single key `flavor-business-v1`. No accounts, no telemetry. Clear it from Sources, or Review.
- All assets, including the Geist font and its license, are local.
