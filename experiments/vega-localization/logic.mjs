// Pure helpers for the reader. No DOM access, importable from Node.
export const KEY = "rebuild-vega-v1";

export const emptyState = () => ({
  studied: [],
  flagged: [],
  answers: {}, // lessonId -> chosen check index
  predicts: {}, // lessonId -> chosen predict index
  last: "",
});

const strings = (v) =>
  Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))] : [];
const choices = (v) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).filter(([, n]) => [0, 1, 2].includes(n)))
    : {};

/** Validate any parsed value into a safe state; never throws. */
export function sanitizeState(s) {
  const fresh = emptyState();
  if (!s || typeof s !== "object" || Array.isArray(s)) return fresh;
  fresh.studied = strings(s.studied);
  fresh.flagged = strings(s.flagged);
  fresh.answers = choices(s.answers);
  fresh.predicts = choices(s.predicts);
  if (typeof s.last === "string") fresh.last = s.last;
  return fresh;
}

/** Read from a Storage-like object; corrupt data or a throwing store gives a fresh state. */
export function readState(store, key = KEY) {
  try {
    return sanitizeState(JSON.parse(store.getItem(key)));
  } catch {
    return emptyState();
  }
}

/** Returns true when the write succeeded. */
export function writeState(store, state, key = KEY) {
  try {
    store.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(store, key = KEY) {
  try {
    store.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function toggle(list, id, on) {
  const has = list.includes(id);
  if (on && !has) return [...list, id];
  if (!on && has) return list.filter((x) => x !== id);
  return list;
}

export function chapterProgress(chapter, state) {
  const total = chapter.lessons.length;
  const done = chapter.lessons.filter((l) => state.studied.includes(l.id)).length;
  return { done, total, pct: total ? Math.round((100 * done) / total) : 0 };
}

export function bookProgress(chapters, state) {
  let done = 0;
  let total = 0;
  for (const c of chapters) {
    const p = chapterProgress(c, state);
    done += p.done;
    total += p.total;
  }
  return { done, total, pct: total ? Math.round((100 * done) / total) : 0 };
}

/**
 * The book in reading order: title page, prefaces, chapters, appendices, back matter.
 * Chapter and lesson numbers come from position, so a chapter that failed to load does not leave a gap.
 */
export function bookSpine(chapters) {
  return [
    { path: "home", part: "front", kicker: "", title: "Title page and contents" },
    { path: "blueprint", part: "preface", kicker: "Preface", title: "The machine we are rebuilding" },
    { path: "vega", part: "preface", kicker: "Preface", title: "What we know about Vega" },
    ...chapters.map((c, i) => ({ path: `ch/${c.id}`, part: "chapter", kicker: `Chapter ${i + 1}`, title: c.topic, sub: c.title })),
    { path: "team", part: "appendix", kicker: "Appendix A", title: "The team" },
    { path: "glossary", part: "appendix", kicker: "Appendix B", title: "Glossary" },
    { path: "sources", part: "appendix", kicker: "Appendix C", title: "Sources" },
    { path: "labs", part: "back", kicker: "", title: "List of labs" },
    { path: "review", part: "back", kicker: "", title: "Review" },
  ];
}

/** Previous and next spine entries; null at either end or for a path off the spine. */
export function spineAround(spine, path) {
  const i = spine.findIndex((e) => e.path === path);
  return i < 0 ? { prev: null, next: null } : { prev: spine[i - 1] ?? null, next: spine[i + 1] ?? null };
}

/** The lesson to resume: last visited if it still exists, else first not studied, else first. */
export function resumeLesson(lessons, state) {
  return (
    lessons.find((l) => l.id === state.last) ??
    lessons.find((l) => !state.studied.includes(l.id)) ??
    lessons[0] ??
    null
  );
}

/** Case-insensitive filter over term and meaning; empty query keeps everything. */
export function filterGlossary(entries, query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return entries;
  return entries.filter(
    (g) => g.term.toLowerCase().includes(q) || g.meaning.toLowerCase().includes(q),
  );
}

/** Merge lesson terms: dedupe by term case-insensitively keeping the first, sort, attach lesson id. */
export function mergeGlossary(lessons) {
  const seen = new Map();
  for (const l of lessons)
    for (const [term, meaning] of l.terms ?? []) {
      const k = term.toLowerCase();
      if (!seen.has(k)) seen.set(k, { term, meaning, lesson: l.id });
    }
  return [...seen.values()].sort((a, b) =>
    a.term.localeCompare(b.term, "en", { sensitivity: "base" }),
  );
}

export function glossaryText(entries) {
  return entries.map((g) => `${g.term}: ${g.meaning}`).join("\n");
}

/** Split `**bold**` into safe tokens. Nothing else is interpreted. */
export function boldTokens(text) {
  const out = [];
  String(text ?? "")
    .split(/\*\*(.+?)\*\*/gs)
    .forEach((part, i) => {
      if (part) out.push({ text: part, bold: i % 2 === 1 });
    });
  return out;
}

/** Lessons to quiz again: flagged first, then most recently studied, up to n. */
export function reviewPicks(state, lessons, n = 5) {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const ids = [...state.flagged, ...[...state.studied].reverse()];
  return [...new Set(ids)]
    .filter((id) => byId.has(id))
    .slice(0, n)
    .map((id) => byId.get(id));
}

export const EVIDENCE = ["Niantic says", "Published research", "Reported", "Inferred", "Illustrative"];

const ONE = new Set(["home", "labs", "vega", "team", "blueprint", "glossary", "sources", "review"]);
// chapter, lesson and lab are the pre-book routes; redirectFor maps them onto ch.
const WITH_ID = new Set(["chapter", "lesson", "lab", "team"]);

/**
 * Parse a location hash into {name, id}. Unknown shapes give name "notfound".
 * `ch/<chapter>` and `ch/<chapter>/<anchor>` give {name: "ch", id, target}; the anchor is a lesson id or `lab-<id>`.
 */
export function parseRoute(hash) {
  const raw = String(hash ?? "").replace(/^#\/?/, "");
  const [name, ...rest] = raw.split("/");
  let parts;
  try {
    parts = rest.map(decodeURIComponent);
  } catch {
    return { name: "notfound", id: "" };
  }
  if (!name) return { name: "home", id: "" };
  if (name === "ch") {
    return parts.length >= 1 && parts.length <= 2 && parts[0]
      ? { name, id: parts[0], target: parts[1] ?? "" }
      : { name: "notfound", id: "" };
  }
  const id = parts.join("/");
  if (WITH_ID.has(name) && id) return { name, id };
  if (ONE.has(name) && !id) return { name, id: "" };
  return { name: "notfound", id: "" };
}

/** Hash (without #) a pre-book route should become, or "" when the route is current or its target is unknown. */
export function redirectFor(route, chapters) {
  if (route.name === "chapter") return `ch/${route.id}`;
  if (route.name === "lesson") {
    const c = chapters.find((x) => x.lessons.some((l) => l.id === route.id));
    return c ? `ch/${c.id}/${route.id}` : "";
  }
  if (route.name === "lab") {
    const c = chapters.find((x) => x.labs.some((l) => l.id === route.id));
    return c ? `ch/${c.id}/lab-${route.id}` : "";
  }
  return "";
}

/** The data flow of a localization query, in order. [step, evidence label]. */
export const FLOW = {
  mapTime: [
    ["Mapping images (+ poses)", "Niantic says"],
    ["Image encoder", "Inferred"],
    ["Map compiler", "Niantic says"],
    ["Neural map (a few MB per street)", "Niantic says"],
  ],
  queryTime: [
    ["Query image", "Niantic says"],
    ["Image encoder", "Inferred"],
    ["Query decoder reads the map", "Inferred"],
    ["Correspondences", "Inferred"],
    ["Pose solver", "Inferred"],
    ["Pose, or localization failure", "Niantic says"],
  ],
};
