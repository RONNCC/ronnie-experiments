import test from "node:test";
import assert from "node:assert/strict";
import lab, {
  NIANTIC,
  H3,
  DEFAULTS,
  requiredThroughput,
  mapBuildSeconds,
  mapSecondsForArea,
  registrationRate,
  expectedTilesHit,
  tileMB,
  lodStorageMB,
  lodCoverageKm2,
  lodTable,
  retrievalIndexMB,
  queryLatency,
} from "../labs/g-systems.mjs";

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("lab is well formed and imports without a DOM", () => {
  assert.equal(typeof document, "undefined");
  assert.equal(lab.id, "g-latency-budget");
  assert.ok(lab.title && lab.blurb);
  assert.equal(typeof lab.mount, "function");
});

test("Niantic's district example needs at least 1,667 images per second", () => {
  const rate = requiredThroughput(NIANTIC.images, NIANTIC.buildSeconds);
  near(rate, 5000 / 3);
  assert.equal(Math.ceil(rate), 1667);
  assert.ok(mapBuildSeconds(NIANTIC.images, 1667) <= NIANTIC.buildSeconds);
  assert.ok(mapBuildSeconds(NIANTIC.images, 1666) > NIANTIC.buildSeconds);
});

test("area scaling is linear and gives seconds for hundreds of square meters", () => {
  near(mapSecondsForArea(NIANTIC.areaM2), NIANTIC.buildSeconds);
  near(mapSecondsForArea(500), 1.5);
  near(registrationRate(2000, 60), 2000 / 60);
});

test("build functions reject zero and negative inputs", () => {
  assert.throws(() => requiredThroughput(0, 10), RangeError);
  assert.throws(() => requiredThroughput(10, 0), RangeError);
  assert.throws(() => mapBuildSeconds(10, -1), RangeError);
  assert.throws(() => mapSecondsForArea(NaN), RangeError);
});

test("tiles: expected hits grow with GPS error and shrink with bigger tiles", () => {
  near(expectedTilesHit(10, 0), 1);
  assert.ok(expectedTilesHit(10, 60) > expectedTilesHit(10, 30));
  assert.ok(expectedTilesHit(9, 30) < expectedTilesHit(10, 30));
  assert.ok(expectedTilesHit(8, 200) >= 1);
  assert.throws(() => expectedTilesHit(7, 10), RangeError);
  assert.throws(() => expectedTilesHit(10, -1), RangeError);
});

test("H3 resolution 9 tile is about Niantic's 100,000 m2 district", () => {
  const m2 = H3[9].areaKm2 * 1e6;
  assert.ok(m2 > NIANTIC.areaM2 && m2 < 1.1 * NIANTIC.areaM2);
});

test("LOD: each coarser level keeps a quarter of the bytes and covers 4x the area", () => {
  near(tileMB(150, 10, 1), tileMB(150, 10, 0) / 4);
  near(lodStorageMB(100, 150, 2), (100 * 150) / 16);
  near(lodCoverageKm2(3, 150, 0), 0.02);
  near(lodCoverageKm2(3, 150, 3), 0.02 * 64);
  const rows = lodTable(100, 150);
  assert.equal(rows.length, 5);
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].coverageKm2 > rows[i - 1].coverageKm2);
    assert.ok(rows[i].areaMB < rows[i - 1].areaMB);
  }
  near(rows[0].areaMB, 15000);
});

test("retrieval index: one 8,448-number 16-bit descriptor per image", () => {
  near(retrievalIndexMB(1, 1), 8448 * 2 / 1e6);
  near(retrievalIndexMB(50000, 100), (50000 * 100 * 16896) / 1e6);
  assert.equal(retrievalIndexMB(0, 100), 0);
});

test("server latency adds the stage times by hand", () => {
  const r = queryLatency({ placement: "server", rttMs: 40, uplinkMbps: 20, imageKB: 100, encodeMs: 10, decodeMs: 10, solverMs: 20, hitRate: 1 });
  near(r.stages.upload, 40 + (100 * 8) / 20); // 80 ms
  near(r.hitMs, 80 + 10 + 10 + 20 + 1);
  near(r.meanMs, r.hitMs);
  assert.equal(r.p50Ms, r.hitMs);
  assert.equal(r.p95Ms, r.hitMs);
});

test("mean lies between the hit path and the miss path and moves with hit rate", () => {
  const lo = queryLatency({ hitRate: 0 });
  const mid = queryLatency({ hitRate: 0.5 });
  const hi = queryLatency({ hitRate: 1 });
  near(lo.meanMs, lo.missMs);
  near(hi.meanMs, hi.hitMs);
  assert.ok(hi.meanMs < mid.meanMs && mid.meanMs < lo.meanMs);
  assert.ok(mid.meanMs >= mid.hitMs && mid.meanMs <= mid.missMs);
  near(mid.meanMs, (mid.hitMs + mid.missMs) / 2);
});

test("quantiles of the two-point model", () => {
  const r = queryLatency({ hitRate: 0.9 });
  assert.equal(r.p50Ms, r.hitMs);
  assert.equal(r.p95Ms, r.missMs);
  const cold = queryLatency({ hitRate: 0.3 });
  assert.equal(cold.p50Ms, cold.missMs);
  assert.ok(r.p95Ms >= r.p50Ms);
});

test("on-device placement has no upload and pays for downloads on a miss", () => {
  const d = queryLatency({ placement: "device", rttMs: 80, hitRate: 0 });
  const s = queryLatency({ placement: "server", rttMs: 80, hitRate: 0 });
  assert.equal(d.stages.upload, 0);
  assert.ok(s.stages.upload > 0);
  assert.ok(d.missFetchMs > s.missFetchMs);
  assert.ok(d.missFetchMs >= 80); // at least one round trip to the tile server
});

test("bigger tiles make a miss slower", () => {
  const small = queryLatency({ h3Res: 11, hitRate: 0 });
  const big = queryLatency({ h3Res: 9, hitRate: 0 });
  assert.ok(big.missMB > small.missMB);
  assert.ok(big.missFetchMs > small.missFetchMs);
});

test("defaults are inside Niantic's 100 ms average and the budget flag follows the mean", () => {
  const r = queryLatency(DEFAULTS);
  assert.ok(r.withinBudget);
  assert.ok(r.meanMs < NIANTIC.queryMs);
  const slow = queryLatency({ rttMs: 250 });
  assert.equal(slow.withinBudget, false);
});

test("queryLatency rejects bad input and does not mutate DEFAULTS", () => {
  assert.throws(() => queryLatency({ hitRate: 1.5 }), RangeError);
  assert.throws(() => queryLatency({ uplinkMbps: 0 }), RangeError);
  assert.throws(() => queryLatency({ placement: "edge" }), RangeError);
  assert.throws(() => queryLatency({ rttMs: -1 }), RangeError);
  assert.equal(Object.isFrozen(DEFAULTS), true);
  assert.equal(DEFAULTS.hitRate, 0.9);
});
