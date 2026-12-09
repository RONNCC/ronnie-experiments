import test from "node:test";
import assert from "node:assert/strict";
import figures, {
  labPlacement, rss, measuredError, labelSigma, grade, scaleFromReference, poseErrorFromScale, logHistogram,
  scaleSamples, fitSimilarity2, applySim2, rmsResidual, meanOffset, simToMatrix, funnel, hash01, makePlaces,
  assignSplit, leakage, COREG,
} from "../figures/c-data.mjs";
import chapter from "../content/c-data.mjs";

test("one figure per lesson, in lesson order, with valid shape", () => {
  assert.deepEqual(figures.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figures) {
    assert.ok(f.title.trim() && !f.title.endsWith("."), f.lesson);
    assert.ok(f.caption.trim(), f.lesson);
    assert.ok(f.steps.length >= 4 && f.steps.length <= 6, `${f.lesson}: 4 to 6 steps`);
    assert.ok(f.steps.every((s) => s.length <= 140 && !/\s-\s/.test(s)), `${f.lesson}: step length`);
    assert.equal(typeof f.mount, "function");
  }
  assert.deepEqual(Object.keys(labPlacement), chapter.labs.map((l) => l.id));
  assert.ok(Object.values(labPlacement).every((id) => chapter.lessons.some((l) => l.id === id)));
});

test("label error adds in quadrature and caps what a benchmark can measure", () => {
  assert.equal(rss(3, 4), 5);
  assert.ok(Math.abs(labelSigma(5, 5) - 7.07) < 0.01); // the lesson's 0.05 m + 0.05 m example
  assert.ok(measuredError(0, 7) === 7); // a perfect method still scores at the label error
  assert.ok(measuredError(10, 7) < 10 + 7 && measuredError(10, 7) > 10);
  assert.ok(measuredError(3, 20) / measuredError(10, 20) > 0.9); // heavy label noise hides a 3 cm vs 10 cm gap
  assert.deepEqual([grade(4), grade(10), grade(30)], ["gold", "silver", "bronze"]);
});

test("scale: reference size gives meters per unit, and scale error grows with distance", () => {
  assert.equal(scaleFromReference(1.2, 2), 2 / 1.2);
  assert.throws(() => scaleFromReference(0, 2), RangeError);
  assert.ok(Math.abs(poseErrorFromScale(0.03, 20) - 0.6) < 1e-12); // the lesson's check question
  assert.ok(Math.abs(poseErrorFromScale(-1 / 3, 3) - 1) < 1e-12);
});

test("log histogram clamps to edge bins and keeps every value", () => {
  const counts = logHistogram([0.01, 0.25, 1, 1.01, 4, 100], 0.25, 4, 8);
  assert.equal(counts.reduce((a, b) => a + b, 0), 6);
  assert.equal(counts[0], 2);
  assert.equal(counts[7], 2);
  const { metric, arbitrary } = scaleSamples();
  assert.ok(metric.every((v) => v > 0.9 && v < 1.1), "metric captures cluster near 1");
  assert.ok(arbitrary.some((v) => v < 0.6 || v > 1.7), "arbitrary scale captures spread out");
  assert.deepEqual(scaleSamples(), { metric, arbitrary }, "deterministic");
});

test("fitSimilarity2 recovers a known similarity and rejects degenerate input", () => {
  const T = { s: 1.3, theta: 0.6, tx: 4, ty: -2 };
  const src = [[0, 0], [3, 1], [-2, 5], [4, -3]];
  const dst = src.map((p) => applySim2(T, p));
  const fit = fitSimilarity2(src, dst);
  for (const k of ["s", "theta", "tx", "ty"]) assert.ok(Math.abs(fit[k] - T[k]) < 1e-9, k);
  assert.ok(rmsResidual(fit, src, dst) < 1e-9);
  assert.ok(meanOffset(fit, src, dst) < 1e-9);
  assert.throws(() => fitSimilarity2([[1, 1]], [[2, 2]]), RangeError);
  assert.throws(() => fitSimilarity2([[1, 1], [1, 1]], [[0, 0], [3, 3]]), RangeError);
});

test("co registration scene: raw frames disagree, a fit shrinks the residual, a shifted fit leaves a bias", () => {
  const raw = { s: 1, theta: 0, tx: 0, ty: 0 };
  const fit = fitSimilarity2(COREG.landmarksB, COREG.landmarksA);
  const before = rmsResidual(raw, COREG.landmarksB, COREG.landmarksA);
  const after = rmsResidual(fit, COREG.landmarksB, COREG.landmarksA);
  assert.ok(before > 5 && after < 1, `${before} -> ${after}`);
  assert.ok(Math.abs(fit.s - 1 / 1.08) < 0.05);
  const wrong = { ...fit, tx: fit.tx - 1.5, ty: fit.ty + 1 };
  assert.ok(meanOffset(wrong, COREG.landmarksB, COREG.landmarksA) > 1.5, "same shift on every point");
  assert.ok(meanOffset(fit, COREG.landmarksB, COREG.landmarksA) < 0.3);
});

test("simToMatrix moves drawing coordinates exactly like the transform does", () => {
  const T = { s: 0.92, theta: -0.49, tx: -5, ty: 1.2 };
  const O = [280, 215], k = 14;
  const [a, b, c, d, e, f] = simToMatrix(T, O, k);
  for (const w of [[0, 0], [3, -2], [-9, 6]]) {
    const p = [O[0] + k * w[0], O[1] + k * w[1]];
    const got = [a * p[0] + c * p[1] + e, b * p[0] + d * p[1] + f];
    const q = applySim2(T, w);
    assert.ok(Math.abs(got[0] - (O[0] + k * q[0])) < 1e-9 && Math.abs(got[1] - (O[1] + k * q[1])) < 1e-9);
  }
});

test("funnel reproduces the lesson's privacy arithmetic and the cost of deleting hard frames", () => {
  const f = funnel({ total: 300_000_000 });
  assert.ok(Math.abs(f.missedFaces - 300_000) < 1e-6); // 10 percent faces, 99 percent recall
  assert.ok(f.captured >= f.deduped && f.deduped >= f.scored);
  assert.equal(f.hardLost, 0);
  assert.equal(f.scored, f.deduped, "tagging keeps every frame");
  const del = funnel({ total: 300_000_000, deleteFlagged: true });
  assert.ok(del.hardLost > 0 && del.scored < f.scored);
  assert.ok(funnel({ total: 1e6, recall: 1 }).missedFaces === 0);
  assert.throws(() => funnel({ total: 1e6, recall: 1.2 }), RangeError);
  assert.throws(() => funnel({ total: 0 }), RangeError);
});

test("hash split: a place keeps its split when other places appear, and never straddles splits", () => {
  assert.equal(hash01("v1:3:2"), hash01("v1:3:2"));
  const u = Array.from({ length: 200 }, (_, i) => hash01(`v1:${i}`));
  assert.ok(u.every((v) => v >= 0 && v < 1));
  const share = u.filter((v) => v < 0.2).length / u.length;
  assert.ok(share > 0.1 && share < 0.3, `test share ${share}`);
  const small = makePlaces(10, 7);
  const big = makePlaces(10, 9);
  const a = assignSplit("place", small, 0.2);
  const b = assignSplit("place", big, 0.2);
  small.forEach((p, i) => assert.deepEqual(b[big.findIndex((q) => q.id === p.id)], a[i]));
  assert.ok(a.every((s) => new Set(s).size === 1));
  assert.equal(leakage(small, a).leakPct, 0);
});

test("random image split leaks places into both splits, region split does not", () => {
  const places = makePlaces(10, 7);
  const random = leakage(places, assignSplit("random", places, 0.2));
  const region = leakage(places, assignSplit("region", places, 0.2));
  const place = leakage(places, assignSplit("place", places, 0.2));
  assert.ok(random.leakPct > 50, `random leak ${random.leakPct}`);
  assert.equal(region.leakPct, 0);
  assert.equal(place.leakPct, 0);
  assert.ok(region.neighborPct < place.neighborPct, "a contiguous region has fewer test places next to training");
  assert.equal(assignSplit("region", places, 0.2).flat().filter((s) => s === "test").length, 14 * 6);
  assert.throws(() => assignSplit("nope", places, 0.2), RangeError);
});
