import test from "node:test";
import assert from "node:assert/strict";
import ransacLab, {
  scaleLab, mulberry32, applyModel, fitRigid2D, residual, modelError, makeScene,
  ransacIterations, successProbability, ransac, projectPoint, scaleWorld, renderViews,
  maxPixelDiff, unitBaseline, metricTranslation, depthFromSize,
} from "../labs/a-geometry.mjs";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("labs import without a DOM and carry prefixed ids", () => {
  assert.equal(ransacLab.id, "a-ransac");
  assert.equal(scaleLab.id, "a-scale");
  assert.equal(typeof ransacLab.mount, "function");
  assert.equal(typeof scaleLab.mount, "function");
});

test("mulberry32 is deterministic and stays in [0, 1)", () => {
  const a = mulberry32(42), b = mulberry32(42), c = mulberry32(43);
  const xs = Array.from({ length: 50 }, a);
  assert.deepEqual(xs, Array.from({ length: 50 }, b));
  assert.notDeepEqual(xs, Array.from({ length: 50 }, c));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
});

test("fitRigid2D recovers an exact transform from two points and rejects degenerate samples", () => {
  const m = { theta: -2.5, tx: 1.5, ty: -0.75 };
  const src = [[0.2, 0.1], [-0.6, 0.9]];
  const fit = fitRigid2D(src, src.map((p) => applyModel(m, p)));
  close(fit.theta, m.theta); close(fit.tx, m.tx); close(fit.ty, m.ty);
  assert.equal(fitRigid2D([[1, 1], [1, 1]], [[0, 0], [2, 2]]), null);
  assert.equal(fitRigid2D([[1, 1]], [[0, 0]]), null);
});

test("modelError wraps rotation across the +-180 degree seam", () => {
  const e = modelError({ theta: Math.PI - 0.01, tx: 0, ty: 0 }, { theta: -Math.PI + 0.01, tx: 3, ty: 4 });
  close(e.rotDeg, (0.02 * 180) / Math.PI, 1e-9);
  close(e.trans, 5);
});

test("makeScene plants exactly round(n * ratio) outliers and clean points follow the true model", () => {
  const sc = makeScene({ seed: 5, n: 60, outlierRatio: 0.35, noise: 0 });
  assert.equal(sc.isOutlier.filter(Boolean).length, 21);
  sc.src.forEach((p, i) => { if (!sc.isOutlier[i]) close(residual(sc.truth, p, sc.dst[i]), 0); });
  assert.deepEqual(makeScene({ seed: 5 }), makeScene({ seed: 5 }));
  assert.throws(() => makeScene({ outlierRatio: 1.2 }), RangeError);
});

test("ransacIterations matches the textbook formula and edge cases", () => {
  assert.equal(ransacIterations(0.99, 0.5, 3), 35);
  assert.equal(ransacIterations(0.99, 0.2, 3), 574);
  assert.equal(ransacIterations(0.99, 0.1, 3), 4603);
  assert.equal(ransacIterations(0.99, 1, 4), 1);
  assert.equal(ransacIterations(0.99, 0, 4), Infinity);
  assert.ok(ransacIterations(0.99, 0.3, 4) > ransacIterations(0.99, 0.3, 3));
  assert.ok(ransacIterations(0.999, 0.3, 3) > ransacIterations(0.99, 0.3, 3));
  assert.throws(() => ransacIterations(1, 0.5, 3), RangeError);
  assert.throws(() => ransacIterations(0.99, 1.5, 3), RangeError);
  assert.throws(() => ransacIterations(0.99, 0.5, 0), RangeError);
});

test("the iteration count it gives reaches the requested success probability", () => {
  for (const [w, s] of [[0.5, 2], [0.3, 3], [0.2, 4]]) {
    const n = ransacIterations(0.99, w, s);
    assert.ok(successProbability(w, s, n) >= 0.99);
    assert.ok(successProbability(w, s, n - 1) < 0.99);
  }
});

test("ransac finds the true transform at 50 percent outliers with enough iterations", () => {
  const sc = makeScene({ seed: 11, outlierRatio: 0.5, noise: 0.01 });
  const r = ransac(sc, { iterations: 100, threshold: 0.05, seed: 1 });
  const e = modelError(r.model, sc.truth);
  assert.ok(e.rotDeg < 1.5 && e.trans < 0.05, `rot ${e.rotDeg} trans ${e.trans}`);
  assert.ok(r.inlierCount >= 28 && r.inlierCount <= 33);
  // Outliers are almost never accepted as inliers.
  const falseIn = r.inliers.filter((ok, i) => ok && sc.isOutlier[i]).length;
  assert.ok(falseIn <= 3);
});

test("least squares on all points is wrecked by outliers that RANSAC survives", () => {
  const sc = makeScene({ seed: 4, outlierRatio: 0.6, noise: 0.01 });
  const naive = modelError(fitRigid2D(sc.src, sc.dst), sc.truth);
  const robust = modelError(ransac(sc, { iterations: 200, threshold: 0.05, seed: 2 }).model, sc.truth);
  assert.ok(robust.trans < 0.05);
  assert.ok(naive.trans > 3 * robust.trans);
});

test("ransac is deterministic and one iteration with no clean pair can fail", () => {
  const sc = makeScene({ seed: 2, outlierRatio: 0.5 });
  assert.deepEqual(ransac(sc, { iterations: 20, seed: 9 }), ransac(sc, { iterations: 20, seed: 9 }));
  const none = ransac({ src: [[0, 0]], dst: [[0, 0]] }, { iterations: 5 });
  assert.equal(none.model, null);
  assert.equal(none.inlierCount, 0);
});

test("ransac with zero outliers keeps every point as an inlier", () => {
  const sc = makeScene({ seed: 8, outlierRatio: 0, noise: 0.005 });
  const r = ransac(sc, { iterations: 20, threshold: 0.05, seed: 3 });
  assert.equal(r.inlierCount, sc.src.length);
});

const POINTS = [[-1, 0, 5], [1, 0, 5], [0, -1.2, 6], [2, 0.3, 8]];
const CAMS = [{ c: [0, 0, 0], yaw: 0 }, { c: [0.8, 0, 0.1], yaw: -0.08 }];

test("scaling the world and the camera motion together leaves every pixel unchanged", () => {
  const base = renderViews(POINTS, CAMS, {});
  for (const s of [0.1, 0.5, 2, 7.3]) {
    const w = scaleWorld(POINTS, CAMS, s);
    assert.ok(maxPixelDiff(base, renderViews(w.points, w.cams, {})) < 1e-8, `s=${s}`);
  }
});

test("scaling only the points, not the cameras, does change the image", () => {
  const base = renderViews(POINTS, CAMS, {});
  const bad = renderViews(scaleWorld(POINTS, CAMS, 2).points, CAMS, {});
  assert.ok(maxPixelDiff(base, bad) > 1);
});

test("points behind the camera are invisible and visibility changes are reported", () => {
  assert.equal(projectPoint([0, 0, -1], { c: [0, 0, 0], yaw: 0 }), null);
  const a = [[[10, 10]]], b = [[null]];
  assert.equal(maxPixelDiff(a, b), Infinity);
  assert.equal(maxPixelDiff(b, b), 0);
});

test("two-view translation is a unit vector; a known baseline supplies the metric scale", () => {
  const u1 = unitBaseline([0, 0, 0], [0.8, 0, 0.1]);
  const u2 = unitBaseline([0, 0, 0], [8, 0, 1]);
  assert.deepEqual(u1.map((v) => +v.toFixed(12)), u2.map((v) => +v.toFixed(12)));
  close(Math.hypot(...u1), 1);
  const t = metricTranslation(u1, 0.5);
  close(Math.hypot(...t), 0.5);
  assert.throws(() => unitBaseline([1, 1, 1], [1, 1, 1]), RangeError);
});

test("a wrong size prior scales monocular depth by the same ratio", () => {
  const z = depthFromSize(2933, 2, 977);
  close(z, 6.004, 0.01);
  close(depthFromSize(2933, 1.5, 977) / z, 0.75, 1e-12);
  assert.throws(() => depthFromSize(2933, 2, 0), RangeError);
});
