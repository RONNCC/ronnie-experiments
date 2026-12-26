# Composition Lab

A cinematic, beginner-first field guide to ten composition techniques for photography and cinematography. It is a static page: no build step, accounts, trackers, cookies, or external runtime requests.

## Contents

- Ten long-form lessons: off-center composition, triangle composition, leading lines, figure and scale, frame within a frame, diagonal composition, repetition, negative space, rule of thirds, and one-point perspective.
- Ten photo-specific, animated dashed SVG overlays, hidden initially and independently toggleable. The guide buttons and lesson prose remain available without animation; reduced-motion preferences are respected.
- A draggable/keyboard-operable figure in a self-hosted desert scene with live thirds, centering, lead-room, and negative-space feedback.
- A three-question quiz using photographs different from the lessons, with feedback, a score, and replay.
- Self-hosted optimized JPEGs and Geist fonts; author and license credits appear beside the photos and in the credits section.

## Files

- `index.html`: semantic lessons, photo credits, guide SVGs, playground markup, and quiz shell.
- `styles.css`: responsive editorial layout; no scroll-reveal or hidden content.
- `app.js`: guide toggles, viewfinder, chapter navigation, and quiz.
- `assets/photos/`: 16 optimized JPEGs (including a mobile hero crop and three separate quiz photos).
- `assets/fonts/`: self-hosted Geist and its SIL Open Font License.
- `tests/browser.mjs`: optional Playwright smoke, accessibility, interaction, and mobile-visibility checks.

## Photo sources and licenses

All photographs are self-hosted; the linked originals are the source of the author and license information. Images were cropped and resized for teaching. The Creative Commons adaptations retain their stated licenses; SVG guides are separate overlays. The playground figure is an original SVG illustration.

| Asset | Photographer / source | License |
|---|---|---|
| `hero.jpg`, `hero-mobile.jpg`, `leading.jpg` | [Gerson Repreza — Forrest Gump Point](https://unsplash.com/photos/road-toward-monument-valley-sandstone-buttes-hniuowbXbBY) | [Unsplash License](https://unsplash.com/license) |
| `off-center.jpg` | [Dave Hoefler — A Tree in the Field](https://unsplash.com/photos/a-foggy-field-with-a-lone-tree-in-the-foreground-s0tMO-1nIXA) | [Unsplash License](https://unsplash.com/license) |
| `triangle.jpg` | [Tiia Monto — Lago Blu – Matterhorn / Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lago_Blu_-_Matterhorn.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `scale.jpg` | [Benoît Deschasaux — A lone person explores vast desert dunes at sunset](https://unsplash.com/photos/a-lone-person-explores-vast-desert-dunes-at-sunset-qYvcpEBLB1c) | [Unsplash License](https://unsplash.com/license) |
| `frame.jpg` | [Danny Fowler — Frame within a Frame / Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Frame_within_a_Frame_(17172861300).jpg) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| `diagonal.jpg` | [Dmytro Yarish — Concrete stairs cast long shadows in sunlight](https://unsplash.com/photos/concrete-stairs-cast-long-shadows-in-sunlight-FOwxFQCTtfU) | [Unsplash License](https://unsplash.com/license) |
| `repetition.jpg` | [Sebastian Schuster — Modern building facade with repeating windows](https://unsplash.com/photos/modern-building-facade-with-repeating-windows-a9PusdT_WXQ) | [Unsplash License](https://unsplash.com/license) |
| `negative.jpg` | [Patrycja Chociej — A lone sailboat in the middle of the ocean](https://unsplash.com/photos/a-lone-sailboat-in-the-middle-of-the-ocean-GrGVfGuUiGg) | [Unsplash License](https://unsplash.com/license) |
| `thirds.jpg` | [Nathan Dumlao — Rule of thirds photography of lighthouse](https://unsplash.com/photos/rule-of-thirds-photography-of-lighthouse-OMKGsRGJEVQ) | [Unsplash License](https://unsplash.com/license) |
| `perspective.jpg` | [Maxim Tolchinskiy — A long hallway with many arches and railings](https://unsplash.com/photos/a-long-hallway-with-many-arches-and-railings-m0OIkiMctGY) | [Unsplash License](https://unsplash.com/license) |
| `viewfinder.jpg` | [Mari Helin — Landscape photography of empty desert](https://unsplash.com/photos/landscape-photography-of-empty-desert-LPJ5zPGIP8A) | [Unsplash License](https://unsplash.com/license) |
| `quiz-road.jpg` | [Dietmar Rabich — Amboy (California, USA), Hist. Route 66 — 2012 — 5705 / Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Amboy_(California,_USA),_Hist._Route_66_--_2012_--_5705.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `quiz-spiral.jpg` | [Fabian Fauth — Spiral staircase](https://unsplash.com/photos/RiWvn39cZSQ) | [Unsplash License](https://unsplash.com/license) |
| `quiz-frame.jpg` | [Georgii Eletskikh — Ancient stone arches form a long corridor](https://unsplash.com/photos/ancient-stone-arches-form-a-long-corridor-f3FDDbA2YkA) | [Unsplash License](https://unsplash.com/license) |

## Local checks

From the repository root:

```bash
python3 -m http.server 8000 --bind 0.0.0.0
node --check experiments/composition-lab/app.js
node scripts/build-pagefind.mjs
```

With Playwright installed and Chromium available, run:

```bash
node experiments/composition-lab/tests/browser.mjs
```

`BASE_URL` defaults to `http://127.0.0.1:8000/` for a repository-root server; set it to `http://127.0.0.1:8000/ronnie-experiments/` if your static server mounts the repository under that prefix. `PLAYWRIGHT_MODULE` can point at an external Playwright installation; `CHROMIUM_EXECUTABLE` can point at an existing Chromium. `SCREENSHOT_DIR` optionally captures desktop, 390px mobile, and overlay screenshots outside the repository.
