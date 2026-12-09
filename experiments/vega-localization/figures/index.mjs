// Figure registry: one scroll-driven figure per lesson. See figures/CONTRACT.md.
// A chapter module that is missing or throws is reported in `figureProblems` and skipped, so the book still opens.

const FILES = {
  A: () => import("./a-geometry.mjs"),
  B: () => import("./b-lineage.mjs"),
  C: () => import("./c-data.mjs"),
  D: () => import("./d-sampling.mjs"),
  E: () => import("./e-architecture.mjs"),
  F: () => import("./f-training.mjs"),
  G: () => import("./g-systems.mjs"),
  H: () => import("./h-evaluation.mjs"),
};

export const figureProblems = [];
export const figures = new Map(); // lesson id -> figure object
export const labPlacement = {}; // lab id -> lesson id it follows

const valid = (f) =>
  f && typeof f.lesson === "string" && typeof f.title === "string" && typeof f.caption === "string" &&
  Array.isArray(f.steps) && f.steps.length >= 1 && f.steps.length <= 6 && typeof f.mount === "function";

const mods = await Promise.all(
  Object.entries(FILES).map(([id, load]) =>
    load().then(
      (m) => [id, m],
      (err) => { figureProblems.push(`figures ${id}: ${err.message}`); return [id, null]; },
    )),
);
for (const [id, m] of mods) {
  if (!m) continue;
  for (const f of Array.isArray(m.default) ? m.default : []) {
    if (!valid(f)) { figureProblems.push(`figures ${id}: skipped a figure with bad shape`); continue; }
    if (figures.has(f.lesson)) { figureProblems.push(`figures ${id}: duplicate figure for ${f.lesson}`); continue; }
    figures.set(f.lesson, f);
  }
  Object.assign(labPlacement, m.labPlacement ?? {});
}
