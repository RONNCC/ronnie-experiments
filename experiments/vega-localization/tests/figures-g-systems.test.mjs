import test from "node:test";
import assert from "node:assert/strict";
import figures, {
  labPlacement,
  pipelineRates,
  perImageMs,
  buildHours,
  registrationOrder,
  registrationSpeedup,
  hexCover,
  waterfall,
  STAGE_IDS,
  focalPx,
  fovDeg,
  reprojectionRms,
  bestAxialShift,
  successTimeline,
  TRIGGER,
  PEAK,
} from "../figures/g-systems.mjs";
import chapter from "../content/g-systems.mjs";
import { H3, queryLatency, expectedTilesHit } from "../labs/g-systems.mjs";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("module imports without a DOM and matches the chapter's lessons in order", () => {
  assert.equal(typeof document, "undefined");
  assert.deepEqual(figures.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figures) {
    assert.equal(typeof f.mount, "function");
    assert.ok(f.steps.length >= 4 && f.steps.length <= 6, f.lesson);
    for (const text of [f.title, f.caption, ...f.steps]) assert.ok(!/\w-\w/.test(text), `hyphen in: ${text}`);
    assert.ok(f.steps.every((x) => x.length <= 140), `${f.lesson}: step caption too long`);
    assert.ok(!f.title.endsWith("."), f.title);
  }
  const labIds = chapter.labs.map((l) => l.id);
  assert.deepEqual(Object.keys(labPlacement), labIds);
  assert.ok(chapter.lessons.some((l) => l.id === labPlacement["g-latency-budget"]));
});

test("pipeline: the slowest stage sets the rate and eight GPUs just clear Niantic's floor", () => {
  const ok = pipelineRates({ gpus: 8, cores: 17, storageGBps: 1 });
  assert.equal(ok.bottleneck, "encode");
  near(ok.rate, 1680);
  near(ok.seconds, 500000 / 1680);
  assert.ok(ok.meetsBudget);
  assert.ok(!pipelineRates({ gpus: 7, cores: 17, storageGBps: 1 }).meetsBudget);
  assert.equal(pipelineRates({ gpus: 16, cores: 10, storageGBps: 1 }).bottleneck, "decode");
  assert.equal(pipelineRates({ gpus: 16, cores: 32, storageGBps: 0.25 }).bottleneck, "read");
});

test("per image budget and slow encoder hours match the lesson", () => {
  near(perImageMs(500000 / 300, 1), 0.6);
  near(perImageMs(500000 / 300, 8), 4.8);
  near(buildHours(50), 6.944444, 1e-5);
});

test("registration order follows edges, honors the accept test and stops at gaps", () => {
  const chain = [[0, 1], [1, 2], [2, 3]];
  assert.deepEqual(registrationOrder(4, chain), [0, 1, 2, 3]);
  assert.deepEqual(registrationOrder(5, chain), [0, 1, 2, 3]); // node 4 has no edges
  assert.deepEqual(registrationOrder(4, chain, 0, (i) => i !== 2), [0, 1]); // a rejected image cannot link the rest
  assert.deepEqual(registrationOrder(4, chain, 0, (i) => i !== 0), []);
});

test("Vega style registration is about 12 times ACE0's published rate", () => {
  const { ace, vega, ratio } = registrationSpeedup();
  near(ace, 10000 / 3600);
  near(vega, 2000 / 60);
  assert.equal(Math.round(ratio), 12);
});

test("hexCover: radius 0 finds one cell and the average matches the H3 tile formula", () => {
  const edge = H3[10].edgeKm * 1000;
  assert.equal(hexCover({ edge }, 3, 4, 0).length, 1);
  const a1 = [Math.sqrt(3) * edge, 0];
  const a2 = [(Math.sqrt(3) * edge) / 2, 1.5 * edge];
  const mean = (grid, radius) => {
    const n = 24;
    let total = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = (i + 0.5) / n;
      const v = (j + 0.5) / n;
      const [x, y] = [u * a1[0] + v * a2[0], u * a1[1] + v * a2[1]];
      const a = ((grid.rotDeg ?? 0) * Math.PI) / 180; // sample the rotated lattice's own fundamental domain
      total += hexCover(grid, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), radius).length;
    }
    return total / (n * n);
  };
  near(mean({ edge }, 30), expectedTilesHit(10, 30), 0.06);
  near(mean({ edge, rotDeg: 19.1, ox: 0, oy: 0 }, 60), expectedTilesHit(10, 60), 0.1);
});

test("waterfall rows are contiguous and add up to the lab's latencies", () => {
  const lat = queryLatency();
  const [hit, miss, mean] = waterfall(lat);
  near(hit.total, lat.hitMs);
  near(miss.total, lat.missMs);
  near(mean.total, lat.meanMs);
  for (const row of [hit, miss, mean]) {
    assert.deepEqual(row.segments.map((s) => s.stage), STAGE_IDS);
    row.segments.slice(1).forEach((s, i) => near(s.start, row.segments[i].start + row.segments[i].ms));
  }
  near(hit.segments[2].ms, 1); // cache hit costs 1 ms
});

test("focal length: 60 degrees on an 1,800 px scan gives 1,559 px and a 50 degree guess is 24% long", () => {
  const f = focalPx(1800, 60);
  assert.equal(Math.round(f), 1559);
  near(fovDeg(1800, f), 60, 1e-9);
  assert.equal(Math.round((focalPx(1800, 50) / f - 1) * 100), 24);
});

test("a wrong focal length on a flat scene is fully hidden by sliding the camera, so the pose is wrong", () => {
  const f = focalPx(1800, 60);
  const g = focalPx(1800, 50);
  const flat = [{ X: -3, Y: 1, Z: 20 }, { X: 2, Y: -1, Z: 20 }, { X: 4, Y: 2, Z: 20 }];
  const d = bestAxialShift(flat, f, g);
  near(d, 20 * (g / f - 1), 1e-3);
  assert.ok(reprojectionRms(flat, f, g, d) < 1e-3);
  assert.ok(reprojectionRms(flat, f, g, 0) > 50);
});

test("with depth variation the shift helps but cannot hide the error, and a right guess needs no shift", () => {
  const f = focalPx(1800, 60);
  const g = focalPx(1800, 50);
  const deep = [{ X: -3, Y: 1, Z: 12 }, { X: 2, Y: -1, Z: 20 }, { X: 4, Y: 2, Z: 28 }, { X: -2, Y: -2, Z: 16 }];
  const d = bestAxialShift(deep, f, g);
  const fitted = reprojectionRms(deep, f, g, d);
  assert.ok(fitted > 1 && fitted < reprojectionRms(deep, f, g, 0));
  near(bestAxialShift(deep, f, f), 0, 1e-3);
});

test("success timeline: decay without refresh, restore with refresh, events last until a rescan", () => {
  const none = successTimeline({ intervalWeeks: Infinity, tauWeeks: 26 });
  near(none.points[0].rate, PEAK);
  assert.ok(none.points.every((p, i) => i === 0 || p.rate < none.points[i - 1].rate));
  assert.equal(none.refreshes, 0);

  const weekly = successTimeline({ intervalWeeks: 1, tauWeeks: 26 });
  assert.equal(weekly.refreshes, 52);
  assert.ok(weekly.mean > none.mean && weekly.min > 0.96);
  assert.equal(successTimeline({ intervalWeeks: 13 }).refreshes, 4);
  assert.equal(successTimeline({ intervalWeeks: 52 }).refreshes, 0);

  const event = { week: 30, drop: 0.15 };
  const at = (res, w) => res.points.find((p) => p.week === w).rate;
  const hurt = successTimeline({ intervalWeeks: Infinity, events: [event] });
  assert.ok(at(none, 29.75) - at(hurt, 30.25) > 0.14);
  const rescanned = successTimeline({ intervalWeeks: 13, events: [event] });
  assert.ok(at(rescanned, 39.25) > 0.95); // refresh at week 39 cures the demolition
});

test("trigger policy refreshes only when a tile goes stale", () => {
  const t = successTimeline({ triggerBelow: TRIGGER, tauWeeks: 26 });
  assert.ok(t.refreshes >= 4 && t.refreshes <= 6, `refreshes ${t.refreshes}`);
  assert.ok(t.min > TRIGGER - 0.02);
  const slow = successTimeline({ triggerBelow: TRIGGER, tauWeeks: 52 });
  assert.ok(slow.refreshes < t.refreshes); // slower change, fewer refreshes
});
