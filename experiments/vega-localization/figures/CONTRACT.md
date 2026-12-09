# Figure contract

The book reads like an O'Reilly chapter on the left and shows a sticky, interactive figure on the right
(the MLU-Explain pattern, https://mlu-explain.github.io/neural-networks/). Every lesson gets exactly one figure.
As the reader scrolls through the lesson's prose, the figure moves through its steps.

## Module shape

One module per chapter: `figures/<a-geometry|b-lineage|c-data|d-sampling|e-architecture|f-training|g-systems|h-evaluation>.mjs`.

```js
import { h, put, slider, chips, evidence, clampStep } from "./ui.mjs";

export const labPlacement = { "a-ransac": "a-pnp-ransac" }; // every lab of the chapter -> the lesson id it follows

export default [
  {
    lesson: "a-what-localization",            // must equal a lesson id in content/<chapter>.mjs
    title: "Six numbers place the camera",    // sentence case, no trailing period; the book prefixes "Figure 1.1"
    caption: "Illustrative. ...",             // 1-2 plain sentences shown under the figure; may use **bold**
    steps: ["...", "...", "..."],             // 1-6 short step captions (one sentence each, <= 140 chars)
    mount(root, { reducedMotion }) {          // root is an empty <div>; build everything inside it
      // ... build SVG + optional controls ...
      return { setStep(i) { /* i is already clamped to [0, steps.length - 1] */ } };
    },
  },
  // ... one entry per lesson, in lesson order
];
```

## Step mapping

The book renders each lesson's prose blocks in this fixed order and calls `setStep(i)` when block `i`
reaches the middle of the viewport:

| step | prose block |
|---|---|
| 0 | definition (the lesson opening) |
| 1 | Why it matters |
| 2 | Example |
| 3 | What we know about Vega (evidence-labeled claims) |
| 4 | How a team builds it (and the code sketch) |
| 5 | Common trap, Going deeper, check, interview question |

A figure with fewer steps simply stays on its last step. Design each step to illustrate the block it sits
beside: read the lesson in `content/<chapter>.mjs` first. `steps[i]` is shown as the live caption under the figure.
`setStep` may be called repeatedly, in any order, including before the figure is visible: it must be idempotent.
Animate between states with CSS transitions on `transform`/`opacity` only (500ms, `var(--ease)`), and skip
animation when `reducedMotion` is true.

## Rules

- **Import safety.** No DOM access at import time (Node imports these modules for tests). Pure math goes in
  exported functions; DOM only inside `mount`.
- **Reuse.** Import pure functions from `../labs/<chapter>.mjs` and helpers from `./ui.mjs` instead of copying them.
  Do not edit labs, content, app.mjs, styles.css or any other chapter's figure file.
- **Size.** The figure panel is about 560px wide and at most `100vh - 160px` tall on desktop, and about 38vh tall
  on phones. Draw in an SVG with a `viewBox` and `width:100%;height:auto;max-height:100%`; put at most 3
  controls (sliders, chips, buttons) below it. No fixed pixel widths.
- **Style.** Use only CSS variables: `--ink --muted --line --surface --bg --accent --accent-soft --good --bad --mono --ease`.
  Inline `style` attributes are fine. Class names available from the book: `fig-controls` (wrapper for controls),
  `fig-field`, `fig-readout`, `fig-chips`, `chip` (with `aria-pressed`), `tag-ev` (via `evidence()`), `small`, `muted`.
  One typeface (inherited), no italics, weights up to 600, no gradients or glows. Text in SVG at a font size that
  renders at least 12px at 560px wide.
- **Accessibility.** The SVG gets `role="img"` and an `aria-label` that describes the current state (update it in
  `setStep`). Never encode meaning by color alone: pair color with shape, dash or label. Every control is labeled.
- **Evidence.** Same policy as the book: a real number, date or benchmark appears only if the chapter's `sources`
  back it. Made-up teaching numbers say "Illustrative" in the caption (use `evidence("Illustrative")` inside the
  figure where numbers appear). Never state a design guess as a fact about Vega.
- **Copy.** Sentence case, plain words, no hyphens inside sentences, no filler words.
- **Interactivity.** Most figures should have at least one control that lets the reader poke the idea (drag,
  slider, chips); steps set the scene, controls let the reader explore. Controls keep working at every step.
