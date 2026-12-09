import test from "node:test";
import assert from "node:assert/strict";
import figures, {
  labPlacement, patchGrid, encoderFlops, IMAGES_PER_SECOND, patchTones, pluckerRay, cameraRays, fourierInputs,
  compilerReadout, decodePixel, queryPoints, summarizeConfidence, makeCorrespondences, ransacSamples, solveSummary,
  route, routerLogits, mixtralSplit, activeParamsB, EXPERTS, TOKEN_KINDS,
} from "../figures/e-architecture.mjs";
import chapter from "../content/e-architecture.mjs";

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test("one valid figure per lesson, in lesson order, and every lab is placed on a lesson", () => {
  assert.deepEqual(figures.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figures) {
    assert.ok(f.steps.length >= 1 && f.steps.length <= 6, f.lesson);
    assert.ok(f.steps.every((s) => s.length <= 140), `${f.lesson} step too long`);
    assert.equal(typeof f.mount, "function");
    assert.ok(!f.title.endsWith("."));
  }
  const ids = new Set(chapter.lessons.map((l) => l.id));
  for (const lab of chapter.labs) assert.ok(ids.has(labPlacement[lab.id]), lab.id);
});

test("patch grid counts tokens and rejects patches that do not tile the image", () => {
  assert.deepEqual(patchGrid({ width: 512, height: 384, patch: 16 }), { cols: 32, rows: 24, tokens: 768 });
  assert.equal(patchGrid({ width: 1024, height: 768, patch: 16 }).tokens, 3072);
  assert.throws(() => patchGrid({ width: 500, height: 384, patch: 16 }), RangeError);
  assert.throws(() => patchGrid({ width: 512, height: 384, patch: 0 }), RangeError);
});

test("encoder cost matches the lesson example and the 1,667 images per second budget", () => {
  near(encoderFlops({ tokens: 768 }), 4.608e11, 1);
  near(IMAGES_PER_SECOND, 1666.67, 0.01);
  const tflops = (encoderFlops({ tokens: 768 }) * IMAGES_PER_SECOND) / 1e12;
  assert.ok(tflops > 760 && tflops < 780);
});

test("patch tones are one value per patch and stay in 0..1", () => {
  const tones = patchTones({ cols: 8, rows: 6 });
  assert.equal(tones.length, 48);
  assert.ok(tones.every((t) => t >= 0 && t <= 1));
});

test("Plücker ray reproduces the lesson example and ignores where on the ray the origin sits", () => {
  const code = pluckerRay([2, 0, 1.5], [0, 1, 0]);
  [0, 1, 0, -1.5, 0, 2].forEach((v, i) => near(code[i], v));
  const slid = pluckerRay([2, 5, 1.5], [0, 1, 0]);
  code.forEach((v, i) => near(slid[i], v));
  const long = pluckerRay([2, 0, 1.5], [0, 7, 0]);
  near(long[1], 1);
  assert.throws(() => pluckerRay([0, 0, 0], [0, 0, 0]), RangeError);
});

test("camera rays fan out over the field of view and keep the moment independent of origin slides", () => {
  const rays = cameraRays({ x: 2, yawDeg: 0 });
  assert.equal(rays.length, 5);
  near(rays[2].dir[0], 0);
  near(rays[0].dir[0], -Math.sin(Math.PI / 6));
  near(rays[4].dir[0], Math.sin(Math.PI / 6));
  const [dx, dy] = rays[0].dir;
  const a = pluckerRay([2 + 3 * dx, 3 * dy, 1.5], [dx, dy, 0]);
  rays[0].plucker.slice(3).forEach((v, i) => near(a[3 + i], v));
  assert.equal(fourierInputs(6, 8), 102);
});

test("compiler readout matches the lesson example for one street", () => {
  const r = compilerReadout({ latents: 4096 });
  assert.equal(r.bytes, 4194304);
  assert.equal(r.verdict, "within");
  assert.equal(Math.round(r.ratio), 141);
  near(r.tokensPerM2, 4096 / 4000);
  assert.equal(r.coarseAreaM2, 65536);
  assert.equal(r.budgetTokens, 4882);
  assert.ok(r.flopsRatio > 180 && r.flopsRatio < 190);
  assert.equal(compilerReadout({ latents: 4096, bytesPerValue: 1 }).bytes, 2097152);
  assert.equal(compilerReadout({ latents: 256 }).verdict, "below");
  assert.equal(compilerReadout({ latents: 16384 }).verdict, "above");
});

test("decoder: sky above the roofline, ground below the horizon, wall at the street edge", () => {
  assert.equal(decodePixel(8, 0, 16, 12).kind, "sky");
  const ground = decodePixel(8, 11, 16, 12);
  assert.equal(ground.kind, "ground");
  assert.ok(ground.z > 0 && ground.z < 20 && Math.abs(ground.x) < 5);
  const wall = decodePixel(0, 7, 16, 12);
  assert.equal(wall.kind, "wall");
  near(Math.abs(wall.x), 5);
});

test("blocked patches get low confidence and the blocked count follows the share", () => {
  const clear = queryPoints({ blocked: 0 });
  const covered = queryPoints({ blocked: 0.25 });
  assert.equal(covered.filter((p) => p.blocked).length, 48);
  assert.equal(clear.filter((p) => p.blocked).length, 0);
  assert.ok(covered.filter((p) => p.blocked).every((p) => p.conf < 0.1));
  assert.ok(clear.filter((p) => p.kind === "sky").every((p) => p.conf < 0.1));
  assert.ok(summarizeConfidence(covered).share < summarizeConfidence(clear).share);
});

test("RANSAC sample count follows ln(1 - p) / ln(1 - w^4)", () => {
  assert.equal(ransacSamples({ inlierRatio: 0.38 }), 219);
  assert.ok(ransacSamples({ inlierRatio: 0.1 }) > 40000);
  assert.equal(ransacSamples({ inlierRatio: 1 }), 1);
  assert.equal(ransacSamples({ inlierRatio: 0 }), Infinity);
});

test("solver accepts a spread inlier set, abstains on a wrong place, and abstains when the filter keeps nothing", () => {
  const right = makeCorrespondences({ scenario: "right" });
  const wrong = makeCorrespondences({ scenario: "wrong" });
  assert.deepEqual(makeCorrespondences({ scenario: "right" }), right);
  assert.equal(right.filter((p) => p.inlier).length, 39);
  const ok = solveSummary(right, { threshold: 0 });
  assert.equal(ok.accept, true);
  assert.equal(ok.inliers, 39);
  assert.equal(solveSummary(wrong, { threshold: 0 }).accept, false);
  const none = solveSummary(right, { threshold: 1.01 });
  assert.equal(none.kept, 0);
  assert.equal(none.accept, false);
  assert.equal(none.reason, "too few inliers");
});

test("router returns k unique experts whose gate weights sum to one", () => {
  for (const k of [1, 2, 4]) {
    TOKEN_KINDS.forEach((kind, i) => {
      const picks = route(routerLogits(kind, i), k);
      assert.equal(picks.length, k);
      assert.equal(new Set(picks.map((p) => p.expert)).size, k);
      near(picks.reduce((s, p) => s + p.weight, 0), 1);
      assert.ok(picks.every((p) => p.expert >= 0 && p.expert < EXPERTS));
    });
  }
  assert.deepEqual(route([0.1, 0.9, 0.5], 1), [{ expert: 1, weight: 1 }]);
  assert.throws(() => route([1, 2], 3), RangeError);
});

test("Mixtral split recovers 47B total and 13B active and matches the lesson's 5.7B and 1.7B", () => {
  const split = mixtralSplit();
  near(split.expertB, 34 / 6);
  near(split.sharedB, 13 - 2 * (34 / 6));
  near(activeParamsB({ k: 2, ...split }), 13);
  near(activeParamsB({ k: 8, ...split }), 47);
  assert.equal(split.expertB.toFixed(1), "5.7");
  assert.equal(split.sharedB.toFixed(1), "1.7");
});
