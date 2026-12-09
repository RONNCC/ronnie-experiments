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
  neighbors,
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

test("neighbors cross chapter boundaries and stop at the ends", () => {
  assert.equal(neighbors(flat, "a-two").next.id, "b-one");
  assert.equal(neighbors(flat, "b-one").prev.id, "a-two");
  assert.equal(neighbors(flat, "a-one").prev, null);
  assert.equal(neighbors(flat, "b-one").next, null);
  assert.deepEqual(neighbors(flat, "nope"), { prev: null, next: null });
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

test("route parser accepts the contract routes and rejects the rest", () => {
  assert.deepEqual(parseRoute(""), { name: "home", id: "" });
  assert.deepEqual(parseRoute("#"), { name: "home", id: "" });
  assert.deepEqual(parseRoute("#home"), { name: "home", id: "" });
  assert.deepEqual(parseRoute("#/lesson/a-pnp-ransac"), { name: "lesson", id: "a-pnp-ransac" });
  assert.deepEqual(parseRoute("#chapter/C"), { name: "chapter", id: "C" });
  assert.deepEqual(parseRoute("#team"), { name: "team", id: "" });
  assert.deepEqual(parseRoute("#team/sre"), { name: "team", id: "sre" });
  assert.deepEqual(parseRoute("#vega"), { name: "vega", id: "" });
  assert.deepEqual(parseRoute("#blueprint"), { name: "blueprint", id: "" });
  assert.deepEqual(parseRoute("#lab/f-robust-loss"), { name: "lab", id: "f-robust-loss" });
  for (const bad of ["#lesson", "#nope", "#labs/x", "#glossary/x", "#blueprint/x", "#vega/x", "#people", "#lesson/%E0%A4%A"])
    assert.equal(parseRoute(bad).name, "notfound", bad);
});

test("storage key is the Rebuild Vega key, and the flow strip only uses known evidence labels", () => {
  assert.equal(KEY, "rebuild-vega-v1");
  const steps = [...FLOW.mapTime, ...FLOW.queryTime];
  assert.equal(FLOW.mapTime.at(-1)[0].startsWith("Neural map"), true);
  assert.equal(FLOW.queryTime.at(-1)[0], "Pose, or localization failure");
  for (const [name, label] of steps) assert.ok(name && EVIDENCE.includes(label), name);
});
