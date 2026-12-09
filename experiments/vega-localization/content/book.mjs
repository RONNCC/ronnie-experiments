// Assembles the book from the chapter modules. Node imports this for tests and the text build.
// A module that is missing or throws is recorded in `problems` and skipped, so the reader still opens.
import { mergeGlossary } from "../logic.mjs";

const CHAPTER_FILES = {
  A: () => import("./a-geometry.mjs"),
  B: () => import("./b-lineage.mjs"),
  C: () => import("./c-data.mjs"),
  D: () => import("./d-sampling.mjs"),
  E: () => import("./e-architecture.mjs"),
  F: () => import("./f-training.mjs"),
  G: () => import("./g-systems.mjs"),
  H: () => import("./h-evaluation.mjs"),
};

export const problems = [];
const load = async (name, loader, fallback) => {
  try {
    return (await loader()).default ?? fallback;
  } catch (err) {
    problems.push(`${name}: ${err.message}`);
    return fallback;
  }
};

const results = await Promise.all([
  ...Object.entries(CHAPTER_FILES).map(([id, loader]) => load(`chapter ${id}`, loader, null)),
  load("vega", () => import("./vega.mjs"), null),
  load("team", () => import("./team.mjs"), []),
  load("blueprint", () => import("./blueprint.mjs"), []),
]);
const rawChapters = results.slice(0, 8);
export const vega = results[8];
export const team = Array.isArray(results[9]) ? results[9] : [];
export const blueprint = Array.isArray(results[10]) ? results[10] : [];

const text = (v) => typeof v === "string" && v.trim() !== "";
const validLesson = (l) => l && text(l.id) && text(l.title) && Array.isArray(l.terms);
const validLab = (l) => l && text(l.id) && typeof l.mount === "function";

export const chapters = rawChapters.flatMap((c, i) => {
  const id = Object.keys(CHAPTER_FILES)[i];
  if (!c || c.id !== id || !Array.isArray(c.lessons)) {
    if (c) problems.push(`chapter ${id}: bad shape`);
    return [];
  }
  const lessons = c.lessons.filter((l) => {
    const ok = validLesson(l);
    if (!ok) problems.push(`chapter ${id}: skipped a lesson with bad shape`);
    return ok;
  });
  const labs = (c.labs ?? []).flat().filter((l) => {
    const ok = validLab(l);
    if (!ok) problems.push(`chapter ${id}: skipped a lab with bad shape`);
    return ok;
  });
  return [{ ...c, lessons, labs, sources: c.sources ?? {} }];
});

export const lessons = chapters.flatMap((c) => c.lessons);
// Attach the chapter id without mutating the lab module's own object.
export const labs = chapters.flatMap((c) => c.labs.map((lab) => ({ ...lab, chapter: c.id })));
export const glossary = mergeGlossary(lessons);

export const sources = {};
for (const [owner, set] of [
  ...chapters.map((c) => [`chapter ${c.id}`, c.sources]),
  ["vega", vega?.sources ?? {}],
])
  for (const [key, value] of Object.entries(set)) {
    if (key in sources) throw new Error(`Duplicate source key "${key}" (in ${owner})`);
    sources[key] = value;
  }
