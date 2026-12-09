import test from "node:test";
import assert from "node:assert/strict";
import lab, { LOSSES, TRUTH, rng, makeData, weight, rho, irls, fitError, compare, errorTable } from "../labs/f-training.mjs";

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sorted = (a) => [...a].sort((x, y) => x - y);

test("lab imports without a DOM and carries a prefixed id", () => {
  assert.equal(lab.id, "f-robust-loss");
  assert.equal(typeof lab.mount, "function");
  assert.deepEqual(LOSSES, ["l2", "l1", "huber", "gm"]);
});

test("seeded data is deterministic and honors the outlier fraction", () => {
  const a = makeData({ dim: 2, n: 100, outlierFrac: 0.3, seed: 5 });
  const b = makeData({ dim: 2, n: 100, outlierFrac: 0.3, seed: 5 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, makeData({ dim: 2, n: 100, outlierFrac: 0.3, seed: 6 }));
  assert.equal(a.filter((p) => p.outlier).length, 30);
  assert.equal(makeData({ n: 10, outlierFrac: 0 }).filter((p) => p.outlier).length, 0);
  assert.equal(makeData({ n: 10, outlierFrac: 1 }).filter((p) => p.outlier).length, 10);
  const r1 = rng(3), r2 = rng(3);
  assert.equal(r1(), r2());
});

test("makeData rejects bad input", () => {
  assert.throws(() => makeData({ dim: 3 }), RangeError);
  assert.throws(() => makeData({ n: 2 }), RangeError);
  assert.throws(() => makeData({ outlierFrac: 1.2 }), RangeError);
  assert.throws(() => makeData({ outlierFrac: -0.1 }), RangeError);
  assert.throws(() => makeData({ noise: -1 }), RangeError);
});

test("weights: L2 flat, others downweight large residuals, never NaN at zero", () => {
  assert.equal(weight("l2", 100, 1), 1);
  assert.equal(weight("huber", 0.5, 1), 1);
  assert.equal(weight("huber", 4, 1), 0.25);
  assert.ok(weight("gm", 0.1, 1) > weight("gm", 3, 1) * 50);
  for (const l of LOSSES) assert.ok(Number.isFinite(weight(l, 0, 1)), l);
  assert.ok(weight("l1", 5, 1) < weight("l1", 0.5, 1));
  assert.throws(() => weight("nope", 1, 1), RangeError);
});

test("rho: Huber is continuous at the knee, GM saturates at 1", () => {
  const k = 1.3;
  assert.ok(Math.abs(rho("huber", k - 1e-9, k) - rho("huber", k + 1e-9, k)) < 1e-6);
  assert.ok(Math.abs(rho("gm", 1e6, 1) - 1) < 1e-9);
  assert.equal(rho("l2", 2, 1), 2);
});

test("IRLS under L2 equals closed-form least squares", () => {
  const pts = makeData({ dim: 2, n: 50, outlierFrac: 0, seed: 2 });
  const { fit } = irls(pts, { dim: 2, loss: "l2" });
  const n = pts.length, sx = pts.reduce((s, p) => s + p.x, 0), sy = pts.reduce((s, p) => s + p.y, 0);
  const sxx = pts.reduce((s, p) => s + p.x * p.x, 0), sxy = pts.reduce((s, p) => s + p.x * p.y, 0);
  const a = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  assert.ok(Math.abs(fit.a - a) < 1e-9);
  assert.ok(Math.abs(fit.b - (sy - a * sx) / n) < 1e-9);
});

test("IRLS under L1 in 1D lands near the median, L2 on the mean", () => {
  const pts = makeData({ dim: 1, n: 101, outlierFrac: 0.3, seed: 4 });
  const ys = pts.map((p) => p.y);
  const med = sorted(ys)[50];
  assert.ok(Math.abs(irls(pts, { dim: 1, loss: "l1", iters: 300 }).fit.b - med) < 0.05);
  assert.ok(Math.abs(irls(pts, { dim: 1, loss: "l2" }).fit.b - mean(ys)) < 1e-9);
});

test("with no outliers every loss recovers the truth", () => {
  for (const dim of [1, 2]) {
    const { fits } = compare({ dim, n: 200, outlierFrac: 0, seed: 3 });
    for (const l of LOSSES) assert.ok(fits[l].error < 0.15, `${dim}D ${l} error ${fits[l].error}`);
  }
});

test("at 30% one-sided outliers the robust fits beat L2 on average, in 1D and 2D", () => {
  for (const dim of [1, 2]) {
    const [row] = errorTable({ dim, fracs: [0.3], seeds: 20 });
    assert.ok(row.l2 > 1, `${dim}D L2 should be pulled off by the outliers, got ${row.l2}`);
    for (const l of ["l1", "huber", "gm"]) assert.ok(row[l] < row.l2 / 2, `${dim}D ${l} ${row[l]} vs L2 ${row.l2}`);
    assert.ok(row.gm < 0.2, `${dim}D GM error ${row.gm}`);
  }
});

test("L2 error grows with the outlier fraction, robust fits stay flat until 30%", () => {
  const rows = errorTable({ dim: 1, fracs: [0, 0.1, 0.3], seeds: 20 });
  assert.ok(rows[0].l2 < rows[1].l2 && rows[1].l2 < rows[2].l2);
  assert.ok(rows[2].gm < 0.25);
});

test("Geman-McClure from a least-squares start is worse than from the L1 start", () => {
  const data = makeData({ dim: 1, n: 60, outlierFrac: 0.4, seed: 9 });
  const fromLs = irls(data, { dim: 1, loss: "gm", scale: 1 });
  const fromL1 = irls(data, { dim: 1, loss: "gm", scale: 1, init: irls(data, { dim: 1, loss: "l1", iters: 300 }).fit });
  assert.ok(fitError(fromL1.fit, 1) <= fitError(fromLs.fit, 1) + 1e-9);
});

test("fitError is zero at the truth and uses the line RMS in 2D", () => {
  assert.equal(fitError(TRUTH, 2), 0);
  assert.equal(fitError({ a: 0, b: TRUTH.b + 0.5 }, 1), 0.5);
  // constant offset of 0.5 on a line has RMS 0.5
  assert.ok(Math.abs(fitError({ a: TRUTH.a, b: TRUTH.b + 0.5 }, 2) - 0.5) < 1e-12);
});

test("irls rejects too few points and bad scale", () => {
  assert.throws(() => irls([{ x: 0, y: 0 }], {}), RangeError);
  assert.throws(() => irls(makeData({ n: 5 }), { scale: 0 }), RangeError);
});
