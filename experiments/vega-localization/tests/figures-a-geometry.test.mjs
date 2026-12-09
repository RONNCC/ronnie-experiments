import test from "node:test";
import assert from "node:assert/strict";
import figures, {
  labPlacement, wrapLines, PLAZA, sees, localize, retrieve, frustumPoints, projectU, hfovDeg, rayAngleErrorDeg, scaleK,
  rotY, worldToCamera, invertRigid, cameraCenter, homogeneous, matMul, confusedOffset, averageRotationDet,
  ransacTrace, scaleViewDiff, statueExample, makeErrors, recallAt, median, mean, percentile,
} from "../figures/a-geometry.mjs";
import { makeScene, ransac } from "../labs/a-geometry.mjs";
import chapter from "../content/a-geometry.mjs";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("figures match the chapter lessons in order and respect the contract", () => {
  assert.deepEqual(figures.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figures) {
    assert.ok(f.steps.length >= 1 && f.steps.length <= 6, f.lesson);
    assert.ok(f.steps.every((s) => s.length <= 140), `${f.lesson}: step caption over 140 characters`);
    assert.equal(typeof f.mount, "function");
  }
  const labs = chapter.labs.map((l) => l.id).sort();
  assert.deepEqual(Object.keys(labPlacement).sort(), labs);
  assert.ok(Object.values(labPlacement).every((id) => figures.some((f) => f.lesson === id)));
});

test("wrapLines never exceeds the width and keeps every word", () => {
  const lines = wrapLines("one two three four five six seven", 9);
  assert.ok(lines.every((l) => l.length <= 9));
  assert.equal(lines.join(" "), "one two three four five six seven");
  assert.deepEqual(wrapLines("extraordinarily", 5), ["extraordinarily"]);
});

test("plaza: visibility honors range and the heading wrap, status follows the match count", () => {
  const cam = { p: [0, 0], yaw: 350 };
  assert.ok(sees(cam, [1, 10]), "10 degrees right of north is inside a 90 degree view even across the 360 seam");
  assert.ok(!sees(cam, [0, -10]), "behind the camera");
  assert.ok(!sees(cam, [0, PLAZA.range + 1]), "beyond range");
  assert.ok(!sees(cam, [0, 0]), "a point on the camera is not a landmark");
  const start = { p: [0, -9], yaw: 0 };
  assert.equal(localize(start).status, "ok");
  assert.equal(localize({ p: [0, -9], yaw: 180 }).status, "failed");
  assert.equal(localize({ p: [0, -9], yaw: 180 }).seen.length, 0);
});

test("retrieve ranks the nearest, best aligned mapping cameras first and frustum has the camera at its apex", () => {
  const top = retrieve({ p: [-4, -15], yaw: 10 }, PLAZA.mapCams, 1);
  assert.deepEqual(top, [1]);
  assert.equal(retrieve({ p: [0, 0], yaw: 0 }).length, 3);
  const [apex, l, r] = frustumPoints({ p: [2, 3], yaw: 0 }, 10, 90);
  assert.deepEqual(apex, [2, 3]);
  close(l[0], 2 - 10 * Math.SQRT1_2); close(r[0], 2 + 10 * Math.SQRT1_2); close(l[1], 3 + 10 * Math.SQRT1_2);
});

test("camera model reproduces the lesson example numbers", () => {
  close(projectU(2933, 1, 10), 2309.3, 1e-6);
  close(hfovDeg(2016 / Math.tan((34.5 * Math.PI) / 180)), 69, 1e-9);
  const err = rayAngleErrorDeg(2309, 2933, 3226);
  assert.ok(err > 0.45 && err < 0.6, `about half a degree, got ${err}`);
  assert.equal(rayAngleErrorDeg(2016, 2933, 3226), 0, "the principal point ray does not depend on f");
  assert.deepEqual(scaleK({ fx: 2933, fy: 2933, cx: 2016, cy: 1512 }, 0.5), { fx: 1466.5, fy: 1466.5, cx: 1008, cy: 756 });
});

test("poses: the lesson example gives t = (-2, 0, 4), C = -R^T t, and the reading bug is 6.3 m", () => {
  const T = worldToCamera([4, 0, 2], 90);
  T.t.forEach((v, i) => close(v, [-2, 0, 4][i], 1e-12));
  cameraCenter(T).forEach((v, i) => close(v, [4, 0, 2][i], 1e-12));
  close(confusedOffset([4, 0, 2], 90), Math.sqrt(40), 1e-12);
  assert.equal(confusedOffset([0, 0, 0], 90), 0, "at the origin t and C coincide");
});

test("poses: T times its inverse is the identity for any yaw and center", () => {
  for (const [C, yaw] of [[[4, 0, 2], 90], [[-3, 1, 5], -37], [[0, 0, 0], 180]]) {
    const T = worldToCamera(C, yaw);
    const I = matMul(homogeneous(T), homogeneous(invertRigid(T)));
    I.forEach((row, i) => row.forEach((v, j) => close(v, i === j ? 1 : 0, 1e-12)));
  }
  close(rotY(90)[0][2], 1, 1e-12);
});

test("averaging rotation matrices entry by entry leaves the rotation group", () => {
  close(averageRotationDet(0), 1);
  close(averageRotationDet(90), 0.5);
  close(averageRotationDet(180), 0, 1e-12);
});

test("ransacTrace replays ransac(): same best iteration, same best count", () => {
  const scene = makeScene({ seed: 5, n: 36, outlierRatio: 0.4 });
  const trace = ransacTrace(scene, { iterations: 64, threshold: 0.05 });
  const fit = ransac(scene, { iterations: 64, threshold: 0.05 });
  assert.equal(trace.length, 64);
  assert.equal(trace[63].bestAt, fit.bestAt);
  assert.equal(trace[63].best, trace[fit.bestAt].count);
  assert.ok(trace.every((r, k) => k === 0 || r.best >= trace[k - 1].best), "best so far never drops");
});

test("scaling the whole world leaves both images unchanged, and the statue prior scales translation", () => {
  for (const s of [0.5, 1, 2.5]) assert.ok(scaleViewDiff(s) < 1e-9, `s = ${s}`);
  const ex = statueExample(1.5);
  close(ex.pixels, (2933 * 2) / 6, 1e-9);
  close(ex.depthTrue, 6, 1e-9);
  close(ex.depthGuess, 4.5, 1e-9);
  close(ex.factor, 0.75);
});

test("illustrative errors reproduce the lesson example: median 4 cm, mean about 1.3 m, recall 80/90/96 percent", () => {
  const e = makeErrors();
  assert.equal(e.trans.length, 1000);
  assert.ok(median(e.trans) > 0.03 && median(e.trans) < 0.05);
  assert.ok(mean(e.trans) > 1.2 && mean(e.trans) < 1.4);
  close(recallAt(e, 0.05, 5), 0.8, 1e-12);
  close(recallAt(e, 0.25, 2), 0.9, 1e-12);
  close(recallAt(e, 5, 10), 0.96, 1e-12);
  assert.ok(percentile(e.trans, 0.99) > 20, "the worst 1 percent are the 30 m failures");
  assert.equal(recallAt(e, 5, 0.1), 0, "both thresholds must hold, not either");
});
