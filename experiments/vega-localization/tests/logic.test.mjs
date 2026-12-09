import test from "node:test";
import assert from "node:assert/strict";
import {
  KEY,
  emptyState,
  sanitizeState,
  readState,
  writeState,
  clearState,
  toggle,
  chapterProgress,
  bookProgress,
  bookSpine,
  spineAround,
  redirectFor,
  resumeLesson,
  filterGlossary,
  mergeGlossary,
  glossaryText,
  boldTokens,
  reviewPicks,
  parseRoute,
  EVIDENCE,
  FLOW,
} from "../logic.mjs";

const mem = (init) => {
  const m = new Map(init ? [[KEY, init]] : []);
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
};
const chapters = [
  { id: "A", lessons: [{ id: "a-one" }, { id: "a-two" }] },
  { id: "B", lessons: [{ id: "b-one" }] },
];
const flat = chapters.flatMap((c) => c.lessons);

test("corrupt, hostile or missing storage falls back to a clean state", () => {
  assert.deepEqual(readState(mem()), emptyState());
  assert.deepEqual(readState(mem("{not json")), emptyState());
  assert.deepEqual(readState(mem("[1,2]")), emptyState());
  assert.deepEqual(
    readState({ getItem: () => { throw new Error("blocked"); } }),
    emptyState(),
  );
  const s = sanitizeState({
    studied: ["a-one", "a-one", 7, null],
    flagged: "no",
    answers: { "a-one": 2, x: 5, y: "1" },
    predicts: [1],
    last: 4,
  });
  assert.deepEqual(s, { ...emptyState(), studied: ["a-one"], answers: { "a-one": 2 } });
});

test("write and clear survive a throwing store and round trip otherwise", () => {
  const store = mem();
  const state = { ...emptyState(), studied: ["a-one"], last: "a-one" };
  assert.equal(writeState(store, state), true);
  assert.deepEqual(readState(store), state);
  assert.equal(clearState(store), true);
  assert.deepEqual(readState(store), emptyState());
  const bad = { setItem: () => { throw new Error("quota"); }, removeItem: () => { throw new Error("x"); } };
  assert.equal(writeState(bad, state), false);
  assert.equal(clearState(bad), false);
});

test("toggle adds and removes without duplicates", () => {
  assert.deepEqual(toggle(["a"], "a", true), ["a"]);
  assert.deepEqual(toggle(["a"], "b", true), ["a", "b"]);
  assert.deepEqual(toggle(["a", "b"], "a", false), ["b"]);
  assert.deepEqual(toggle(["a"], "z", false), ["a"]);
});

test("progress per chapter and for the book", () => {
  const state = { ...emptyState(), studied: ["a-one", "b-one", "gone"] };
  assert.deepEqual(chapterProgress(chapters[0], state), { done: 1, total: 2, pct: 50 });
  assert.deepEqual(chapterProgress({ lessons: [] }, state), { done: 0, total: 0, pct: 0 });
  assert.deepEqual(bookProgress(chapters, state), { done: 2, total: 3, pct: 67 });
});

test("resume picks last visited, else first unstudied, else first", () => {
  const base = emptyState();
  assert.equal(resumeLesson(flat, { ...base, last: "a-two" }).id, "a-two");
  assert.equal(resumeLesson(flat, { ...base, last: "gone", studied: ["a-one"] }).id, "a-two");
  assert.equal(resumeLesson(flat, { ...base, studied: ["a-one", "a-two", "b-one"] }).id, "a-one");
  assert.equal(resumeLesson([], base), null);
});

test("glossary merges case-insensitively keeping the first, sorted, with lesson ids", () => {
  const g = mergeGlossary([
    { id: "a-1", terms: [["Flavor", "first"], ["acid", "sour stuff"]] },
    { id: "b-1", terms: [["FLAVOR", "dup"], ["Brix", "sugar scale"]] },
  ]);
  assert.deepEqual(
    g.map((x) => [x.term, x.lesson]),
    [["acid", "a-1"], ["Brix", "b-1"], ["Flavor", "a-1"]],
  );
  assert.equal(g[2].meaning, "first");
  assert.equal(filterGlossary(g, "  SUGAR ").length, 1);
  assert.equal(filterGlossary(g, "").length, 3);
  assert.equal(filterGlossary(g, "zzz").length, 0);
  assert.equal(glossaryText(g.slice(0, 1)), "acid: sour stuff");
});

test("bold tokens interpret only paired double asterisks", () => {
  assert.deepEqual(boldTokens("a **b** c"), [
    { text: "a ", bold: false },
    { text: "b", bold: true },
    { text: " c", bold: false },
  ]);
  assert.deepEqual(boldTokens("<b>x</b> **open"), [{ text: "<b>x</b> **open", bold: false }]);
  assert.deepEqual(boldTokens(undefined), []);
});

test("review picks flagged first, then recent studied, capped", () => {
  const ids = ["l1", "l2", "l3", "l4", "l5", "l6", "l7"].map((id) => ({ id }));
  const state = { ...emptyState(), flagged: ["l7", "ghost"], studied: ["l1", "l2", "l3", "l7", "l4", "l5"] };
  assert.deepEqual(reviewPicks(state, ids).map((l) => l.id), ["l7", "l5", "l4", "l3", "l2"]);
  assert.deepEqual(reviewPicks(emptyState(), ids), []);
});

test("route parser accepts the book routes and rejects the rest", () => {
  assert.deepEqual(parseRoute(""), { name: "home", id: "" });
  assert.deepEqual(parseRoute("#"), { name: "home", id: "" });
  assert.deepEqual(parseRoute("#home"), { name: "home", id: "" });
  assert.deepEqual(parseRoute("#ch/C"), { name: "ch", id: "C", target: "" });
  assert.deepEqual(parseRoute("#/ch/C/c-data-sources"), { name: "ch", id: "C", target: "c-data-sources" });
  assert.deepEqual(parseRoute("#ch/F/lab-f-robust-loss"), { name: "ch", id: "F", target: "lab-f-robust-loss" });
  assert.deepEqual(parseRoute("#ch/C/"), { name: "ch", id: "C", target: "" });
  assert.deepEqual(parseRoute("#team"), { name: "team", id: "" });
  assert.deepEqual(parseRoute("#team/sre"), { name: "team", id: "sre" });
  for (const one of ["vega", "blueprint", "labs", "glossary", "sources", "review"])
    assert.deepEqual(parseRoute(`#${one}`), { name: one, id: "" });
  for (const bad of ["#ch", "#ch/", "#ch/A/b/c", "#nope", "#labs/x", "#glossary/x", "#blueprint/x", "#vega/x", "#people", "#ch/%E0%A4%A", "#lesson", "#chapter", "#lab"])
    assert.equal(parseRoute(bad).name, "notfound", bad);
});

test("pre-book routes still parse, and redirect to their chapter anchor", () => {
  const book = [
    { id: "A", lessons: [{ id: "a-one" }, { id: "a-two" }], labs: [{ id: "a-lab" }] },
    { id: "B", lessons: [{ id: "b-one" }], labs: [] },
  ];
  assert.deepEqual(parseRoute("#/lesson/a-pnp-ransac"), { name: "lesson", id: "a-pnp-ransac" });
  assert.deepEqual(parseRoute("#chapter/C"), { name: "chapter", id: "C" });
  assert.deepEqual(parseRoute("#lab/f-robust-loss"), { name: "lab", id: "f-robust-loss" });
  assert.equal(redirectFor(parseRoute("#chapter/B"), book), "ch/B");
  assert.equal(redirectFor(parseRoute("#lesson/a-two"), book), "ch/A/a-two");
  assert.equal(redirectFor(parseRoute("#lesson/b-one"), book), "ch/B/b-one");
  assert.equal(redirectFor(parseRoute("#lab/a-lab"), book), "ch/A/lab-a-lab");
  assert.equal(redirectFor(parseRoute("#lesson/gone"), book), "");
  assert.equal(redirectFor(parseRoute("#lab/gone"), book), "");
  assert.equal(redirectFor(parseRoute("#ch/A"), book), "");
  assert.equal(redirectFor(parseRoute("#glossary"), book), "");
});

test("the spine walks title page, prefaces, chapters, appendices, back matter, with positional numbers", () => {
  const spine = bookSpine([
    { id: "A", topic: "Geometry", title: "Long A" },
    { id: "B", topic: "Lineage", title: "Long B" },
  ]);
  assert.deepEqual(spine.map((e) => e.path), [
    "home", "blueprint", "vega", "ch/A", "ch/B", "team", "glossary", "sources", "labs", "review",
  ]);
  assert.deepEqual(spine.map((e) => e.part), [
    "front", "preface", "preface", "chapter", "chapter", "appendix", "appendix", "appendix", "back", "back",
  ]);
  assert.deepEqual(spine.filter((e) => e.part === "chapter").map((e) => e.kicker), ["Chapter 1", "Chapter 2"]);
  assert.deepEqual(spine.filter((e) => e.part === "appendix").map((e) => e.kicker), ["Appendix A", "Appendix B", "Appendix C"]);
  assert.equal(spine.find((e) => e.path === "ch/B").title, "Lineage");
  assert.equal(new Set(spine.map((e) => e.path)).size, spine.length);
});

test("spineAround stops at both ends and is empty off the spine", () => {
  const spine = bookSpine([{ id: "A", topic: "Geometry", title: "Long A" }]);
  assert.equal(spineAround(spine, "home").prev, null);
  assert.equal(spineAround(spine, "vega").next.path, "ch/A");
  assert.equal(spineAround(spine, "ch/A").prev.path, "vega");
  assert.equal(spineAround(spine, "ch/A").next.path, "team");
  assert.equal(spineAround(spine, "review").next, null);
  assert.deepEqual(spineAround(spine, "team/sre"), { prev: null, next: null });
});

test("storage key is the Rebuild Vega key, and the flow strip only uses known evidence labels", () => {
  assert.equal(KEY, "rebuild-vega-v1");
  const steps = [...FLOW.mapTime, ...FLOW.queryTime];
  assert.equal(FLOW.mapTime.at(-1)[0].startsWith("Neural map"), true);
  assert.equal(FLOW.queryTime.at(-1)[0], "Pose, or localization failure");
  for (const [name, label] of steps) assert.ok(name && EVIDENCE.includes(label), name);
});
