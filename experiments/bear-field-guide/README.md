# Meet the eight bears: a tiny field guide

All eight living bear species on one warm, mobile-friendly page. Each bear has:

- an original cartoon illustration and a real, openly licensed photo of that exact species, with photographer and licence credit
- range, typical adult size, diet, and a playful "You're this bear if…" line with a short reason
- four or more facts, each linked to a source (IUCN, Smithsonian National Zoo, Britannica, Guinness, USA Today)
- its IUCN Red List status

Also included: a five-question "Which bear are you?" quiz that explains its pick, a shared size chart,
and a bonus joke card for Cal Bear (clearly marked as a joke, not a ninth species, with original art and no
university logos or mascot artwork).

Files: `index.html`, `styles.css`, `data.js` (species facts, sources, photo metadata, quiz, Cal Bear),
`app.js` (rendering, tap-to-meet, quiz, and reveal-on-scroll), `assets/favicon.svg`, `assets/fonts/` (self-hosted Geist),
`assets/photos/` (eight optimised JPEGs, 800 px max, from Wikimedia Commons).

## Photo credits

Every photo's file page on Wikimedia Commons was checked for author and licence. The licence and credit are printed under each photo on the page.

## Updating

- Statuses reflect the latest IUCN assessments. Recheck <https://www.iucnredlist.org/> when updating.
- Add or change facts in `data.js` only, with a source key for each. Check every new fact against the source before publishing.
- Keep alt text and photo credits in step with any photo change.

No trackers, no cookies, no accounts, and no personal data. Works without a build step.
