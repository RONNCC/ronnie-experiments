import test from "node:test";
import assert from "node:assert/strict";
import { figures, labPlacement, figureProblems } from "../figures/index.mjs";
import { chapters, lessons, labs } from "../content/book.mjs";

const list = [...figures.values()];
const lessonIds = new Set(lessons.map((l) => l.id));

test("every figure module loaded and has the contract shape", () => {
  assert.deepEqual(figureProblems, []);
});

test("every lesson has exactly one figure, and every figure belongs to a lesson", () => {
  for (const l of lessons) assert.ok(figures.has(l.id), `no figure for lesson ${l.id}`);
  for (const f of list) assert.ok(lessonIds.has(f.lesson), `figure for unknown lesson ${f.lesson}`);
  assert.equal(list.length, lessons.length);
  assert.equal(new Set(list.map((f) => f.lesson)).size, list.length);
});

test("figures have 1 to 6 short steps and a caption", () => {
  for (const f of list) {
    assert.ok(f.steps.length >= 1 && f.steps.length <= 6, `${f.lesson}: ${f.steps.length} steps`);
    for (const [i, step] of f.steps.entries()) {
      assert.ok(typeof step === "string" && step.trim(), `${f.lesson}: step ${i} is empty`);
      assert.ok(step.length <= 140, `${f.lesson}: step ${i} is ${step.length} characters`);
    }
    assert.ok(f.caption.trim(), `${f.lesson}: caption`);
  }
});

test("figure titles are unique, in sentence case, without a trailing period", () => {
  const seen = new Set();
  for (const f of list) {
    assert.ok(f.title.trim() && !f.title.endsWith("."), `${f.lesson}: "${f.title}"`);
    assert.match(f.title, /^\p{Lu}/u, `${f.lesson}: starts with a capital`);
    // Title Case shows as every longer word after the first being capitalized.
    const rest = f.title.split(/\s+/).slice(1).filter((w) => w.length > 3);
    assert.ok(!(rest.length >= 2 && rest.every((w) => /^\p{Lu}/u.test(w))), `${f.lesson}: "${f.title}" is Title Case`);
    assert.ok(!seen.has(f.title), `duplicate title "${f.title}"`);
    seen.add(f.title);
  }
});

test("every lab is placed after a lesson of its own chapter, and placements name only known ids", () => {
  for (const lab of labs) {
    const at = labPlacement[lab.id];
    assert.ok(at, `lab ${lab.id} has no placement`);
    const chapter = chapters.find((c) => c.lessons.some((l) => l.id === at));
    assert.ok(chapter, `lab ${lab.id} placed after unknown lesson ${at}`);
    assert.equal(chapter.id, lab.chapter, `lab ${lab.id} is placed in chapter ${chapter.id}`);
  }
  const labIds = new Set(labs.map((l) => l.id));
  for (const [labId, lessonId] of Object.entries(labPlacement)) {
    assert.ok(labIds.has(labId), `placement for unknown lab ${labId}`);
    assert.ok(lessonIds.has(lessonId), `placement ${labId} -> unknown lesson ${lessonId}`);
  }
});
