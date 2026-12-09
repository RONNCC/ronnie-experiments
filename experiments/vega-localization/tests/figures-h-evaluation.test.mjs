import test from "node:test";
import assert from "node:assert/strict";
import figures, {
  labPlacement, BENCH_KEYS, benchValue, rankedBy, rankOf, logLen, standardError, isNoise,
  ABLATION_ROWS, SLICES, cellDelta, MODES, withErrors, modeAttempts, funnel, throughput,
  buildCost, costPerMillionQueries, lognormalPdf, BOXES, ARROWS, visibleBoxes, visibleArrows, RISKS,
} from "../figures/h-evaluation.mjs";
import { metricsAt } from "../labs/h-evaluation.mjs";
import chapter from "../content/h-evaluation.mjs";
import vega from "../content/vega.mjs";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("one figure per lesson, in lesson order, with valid shape", () => {
  assert.deepEqual(figures.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figures) {
    assert.ok(f.title && !f.title.endsWith("."), `${f.lesson}: title`);
    assert.ok(f.caption, `${f.lesson}: caption`);
    assert.ok(f.steps.length >= 4 && f.steps.length <= 6, `${f.lesson}: steps`);
    assert.ok(f.steps.every((s) => s.length <= 140), `${f.lesson}: step length`);
    assert.equal(typeof f.mount, "function");
  }
});

test("the chapter lab is placed after a lesson of the chapter", () => {
  for (const lab of chapter.labs) assert.ok(chapter.lessons.some((l) => l.id === labPlacement[lab.id]), lab.id);
});

test("benchmark ranking uses Niantic's table: Vega first on average, not everywhere", () => {
  const rows = vega.benchmarks;
  assert.equal(rankOf(rows, "Vega", "avg"), 1);
  assert.equal(rankedBy(rows, "7-Scenes")[0].method, "ACE");
  assert.equal(rankedBy(rows, "Cambridge")[0].method, "MASt3R + Kapture");
  assert.equal(rankOf(rows, "Vega", "7-Scenes"), 3);
  assert.equal(benchValue(rows[0], "RIO10"), 31);
  assert.equal(BENCH_KEYS.length, 6);
  assert.throws(() => rankOf(rows, "Nope", "avg"), RangeError);
});

test("log bar length is monotone and hits the full length at the max", () => {
  close(logLen(500, 500, 220), 220);
  assert.equal(logLen(0, 500, 220), 0);
  assert.ok(logLen(10, 500, 220) < logLen(100, 500, 220));
});

test("standard error and the noise floor", () => {
  close(standardError(0.9, 98), Math.sqrt(0.09 / 98));
  assert.equal(Math.round(standardError(0.9, 98) * 100), 3);
  assert.equal(isNoise(-2, 2), true);
  assert.equal(isNoise(3, 2), false);
});

test("ablation grid: base cells sit in the middle column and score zero, every slice is filled", () => {
  for (const row of ABLATION_ROWS) {
    assert.equal(row.cells.length, 3);
    assert.equal(row.cells[1].base, true, row.id);
    for (const cell of row.cells.filter(Boolean)) {
      for (const [slice] of SLICES) assert.equal(typeof cellDelta(cell, slice), "number", `${row.id} ${slice}`);
    }
    assert.equal(cellDelta(row.cells[1], "night"), 0);
  }
  // The lesson's example: the 64 token run is +17 cm against base on all queries.
  assert.equal(cellDelta(ABLATION_ROWS[0].cells[0], "all"), 17);
});

test("failure modes are deterministic and aliasing makes wrong answers look confident", () => {
  assert.deepEqual(modeAttempts("repeat", 50), modeAttempts("repeat", 50));
  const a = withErrors([{ score: 0.5, correct: true }, { score: 0.5, correct: false }]);
  assert.ok(a[0].err >= 1.5 && a[0].err < 25 && a[1].err >= 30 && a[1].err <= 600);
  const hi = (id) => metricsAt(modeAttempts(id), 0.9);
  assert.ok(hi("repeat").accuracyOfAccepted < hi("night").accuracyOfAccepted);
  assert.ok(hi("glass").coverage < hi("all").coverage);
  assert.throws(() => modeAttempts("nope"), RangeError);
  assert.equal(MODES[0].id, "all");
});

test("funnel multiplies stage rates and splits the losses", () => {
  const f = funnel({ answer: 0.9, correct: 0.8, onTime: 0.5 }, 1000);
  close(f.answered, 900);
  close(f.correct, 720);
  close(f.placed, 360);
  close(f.abstained, 100);
  close(f.falseAccepted, 180);
  close(f.successRate, 0.36);
});

test("throughput and cost arithmetic match the lesson's numbers", () => {
  const t = throughput(500000, 100000, 300);
  assert.equal(Math.round(t.imagesPerSecond), 1667);
  assert.equal(Math.round(t.m2PerSecond), 333);
  close(buildCost(8, 3, 5), 2);
  assert.equal(Math.round(costPerMillionQueries(3, 100)), 83);
});

test("lognormal pdf integrates to about 1", () => {
  let area = 0;
  for (let x = 0.5; x < 2000; x += 1) area += lognormalPdf(x, Math.log(90) - 0.125, 0.5);
  assert.ok(Math.abs(area - 1) < 0.02, String(area));
  assert.equal(lognormalPdf(0, 0, 1), 0);
});

test("whiteboard builds up monotonically and every arrow joins real boxes", () => {
  const ids = new Set(BOXES.map((b) => b.id));
  for (const a of ARROWS) assert.ok(ids.has(a.from) && ids.has(a.to), `${a.from} to ${a.to}`);
  let prev = 0;
  for (let s = 0; s < 6; s++) {
    const n = visibleBoxes(s).length;
    assert.ok(n >= prev, `step ${s}`);
    prev = n;
    const shown = new Set(visibleBoxes(s).map((b) => b.id));
    for (const a of visibleArrows(s)) assert.ok(shown.has(a.from) && shown.has(a.to));
  }
  assert.equal(visibleBoxes(5).length, BOXES.length);
  assert.ok(visibleBoxes(0).length < visibleBoxes(5).length);
});

test("risk windows sit inside the 90 days", () => {
  for (const r of RISKS) assert.ok(r.from >= 0 && r.to <= 90 && r.from < r.to, r.id);
});
