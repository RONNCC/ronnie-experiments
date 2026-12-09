import test from "node:test";
import assert from "node:assert/strict";
import lab, {
  DEFAULT_KNOBS, NEG_MAX_OVERLAP, mulberry32, makePlace, visibleMask, overlap, queryCoverage, buildWorld,
  validateKnobs, sampleEpisode, sampleEpisodes, difficulty, histogram, wedgePoints,
} from "../labs/d-sampling.mjs";

const world = buildWorld({ seed: 7, places: 24, frames: 16 });
const place = makePlace(5, 72, mulberry32(3));
const at = (x, y, yaw) => ({ x, y, yaw });
// Camera 10 units out on the +x axis looking at the object, and its mirror on the -x axis.
const east = at(10, 0, Math.PI);
const west = at(-10, 0, 0);

test("lab imports without a DOM", () => {
  assert.equal(lab.id, "d-episode-sampler");
  assert.equal(typeof lab.mount, "function");
});

test("the seeded generator repeats and differs by seed", () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const xs = Array.from({ length: 5 }, a);
  assert.deepEqual(xs, Array.from({ length: 5 }, b));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.notDeepEqual(xs, Array.from({ length: 5 }, mulberry32(43)));
});

test("overlap: self is 1, mirror camera is 0, a camera looking away sees nothing", () => {
  assert.equal(overlap(east, east, place), 1);
  assert.equal(overlap(east, west, place), 0);
  const away = at(10, 0, 0);
  assert.equal(visibleMask(away, place).reduce((s, v) => s + v, 0), 0);
  assert.equal(overlap(away, away, place), 0);
});

test("overlap is symmetric and falls as the camera moves round the object", () => {
  const ring = (deg) => {
    const phi = (deg * Math.PI) / 180;
    return at(10 * Math.cos(phi), 10 * Math.sin(phi), phi + Math.PI);
  };
  const ovs = [0, 30, 60, 120].map((d) => overlap(ring(0), ring(d), place));
  assert.ok(ovs[0] === 1);
  assert.ok(ovs[1] > 0 && ovs[1] < 1);
  for (let i = 1; i < ovs.length; i++) assert.ok(ovs[i] <= ovs[i - 1] + 1e-9, `non-increasing at ${i}`);
  assert.equal(overlap(ring(0), ring(30), place), overlap(ring(30), ring(0), place));
});

test("range limits what a camera sees", () => {
  const near = { ...east, range: 4 };
  assert.equal(visibleMask(near, place).reduce((s, v) => s + v, 0), 0);
});

test("query coverage is 1 when a map image sees all the query sees, 0 when none does", () => {
  assert.equal(queryCoverage(east, [east], place), 1);
  assert.equal(queryCoverage(east, [west], place), 0);
  assert.equal(queryCoverage(east, [], place), 0);
});

test("world building is deterministic and validated", () => {
  const strip = (w) => JSON.stringify(w.places.map((p) => p.captures.map((c) => [c.id, c.t, c.night, c.cams.length])));
  assert.equal(strip(buildWorld({ seed: 7 })), strip(buildWorld({ seed: 7 })));
  assert.notEqual(strip(buildWorld({ seed: 7 })), strip(buildWorld({ seed: 8 })));
  assert.throws(() => buildWorld({ places: 0 }), RangeError);
  assert.throws(() => buildWorld({ frames: 1 }), RangeError);
  for (const p of world.places) assert.ok(p.captures.length >= 2 && p.captures.length <= 4);
});

test("knob validation rejects impossible settings and fills defaults", () => {
  assert.deepEqual(validateKnobs({}), DEFAULT_KNOBS);
  assert.throws(() => validateKnobs({ minOverlap: 0.9, maxOverlap: 0.2 }), RangeError);
  assert.throws(() => validateKnobs({ mapSize: 0 }), RangeError);
  assert.throws(() => validateKnobs({ mapSize: 2.5 }), RangeError);
  assert.throws(() => validateKnobs({ nightFraction: 1.5 }), RangeError);
  assert.throws(() => validateKnobs({ negativeFraction: -0.1 }), RangeError);
  assert.throws(() => validateKnobs({ minGapDays: -1 }), RangeError);
});

test("sampling is deterministic under a seed and changes with the seed", () => {
  const strip = (r) => JSON.stringify({ e: r.episodes, h: r.histogram, s: r.stats });
  const a = sampleEpisodes(world, {}, 200, 11);
  const b = sampleEpisodes(world, {}, 200, 11);
  const c = sampleEpisodes(world, {}, 200, 12);
  assert.equal(strip(a), strip(b));
  assert.notEqual(strip(a), strip(c));
  assert.equal(JSON.stringify(sampleEpisode(world, {}, mulberry32(5))), JSON.stringify(sampleEpisode(world, {}, mulberry32(5))));
});

test("positive episodes respect map size, overlap band and time gap", () => {
  const knobs = { mapSize: 4, minOverlap: 0.3, maxOverlap: 0.8, minGapDays: 200, negativeFraction: 0 };
  const r = sampleEpisodes(world, knobs, 300, 1);
  assert.ok(r.episodes.length > 0);
  for (const ep of r.episodes) {
    assert.equal(ep.kind, "positive");
    assert.ok(ep.map.length >= 1 && ep.map.length <= knobs.mapSize);
    assert.equal(ep.underfilled, ep.map.length < knobs.mapSize);
    for (const ov of ep.overlaps) assert.ok(ov >= knobs.minOverlap && ov <= knobs.maxOverlap, `overlap ${ov}`);
    for (const m of ep.map) assert.ok(Math.abs(m.t - ep.query.t) >= knobs.minGapDays, "gap");
    assert.ok(ep.gapDays >= knobs.minGapDays);
    assert.ok(ep.coverage >= 0 && ep.coverage <= 1);
  }
});

test("a one image map is allowed and the map never repeats an image", () => {
  const r = sampleEpisodes(world, { mapSize: 1, negativeFraction: 0 }, 100, 2);
  for (const ep of r.episodes) assert.equal(ep.map.length, 1);
  const r5 = sampleEpisodes(world, { mapSize: 6, negativeFraction: 0 }, 100, 2);
  for (const ep of r5.episodes) {
    const keys = ep.map.map((m) => `${m.cap}/${m.frame}`);
    assert.equal(new Set(keys).size, keys.length);
  }
});

test("night fraction 0 gives day queries, 1 gives night queries wherever a night capture exists", () => {
  const hasDay = (id) => world.places[id].captures.some((c) => !c.night);
  const hasNight = (id) => world.places[id].captures.some((c) => c.night);
  const day = sampleEpisodes(world, { nightFraction: 0, negativeFraction: 0 }, 300, 3);
  assert.ok(day.episodes.length > 0);
  for (const e of day.episodes) if (e.night) assert.equal(hasDay(e.placeId), false, "night only when the place has no day capture");
  const night = sampleEpisodes(world, { nightFraction: 1, negativeFraction: 0 }, 300, 3);
  assert.ok(night.episodes.length > 0);
  for (const e of night.episodes) assert.equal(e.night, hasNight(e.placeId));
});

test("negative fraction 0 gives none, 1 gives only negatives that really cannot be answered", () => {
  assert.equal(sampleEpisodes(world, { negativeFraction: 0 }, 200, 4).stats.negatives, 0);
  const all = sampleEpisodes(world, { negativeFraction: 1 }, 200, 4);
  assert.equal(all.stats.negatives, all.episodes.length);
  assert.ok(all.episodes.length > 0);
  assert.ok(all.episodes.some((e) => e.kind === "negative-out-of-map"));
  assert.ok(all.episodes.some((e) => e.kind === "negative-wrong-place"));
  for (const e of all.episodes) {
    assert.ok(e.bestOverlap <= NEG_MAX_OVERLAP);
    if (e.kind === "negative-wrong-place") assert.notEqual(e.queryPlaceId, e.placeId);
    else assert.equal(e.queryPlaceId, e.placeId);
  }
});

test("a single place world falls back from wrong-place negatives without crashing", () => {
  const one = buildWorld({ seed: 2, places: 1, frames: 16 });
  const r = sampleEpisodes(one, { negativeFraction: 1 }, 50, 1);
  assert.ok(r.stats.produced + r.stats.failed === 50);
  for (const e of r.episodes) assert.equal(e.kind, "negative-out-of-map");
});

test("knobs that leave no valid map report failures instead of throwing", () => {
  const r = sampleEpisodes(world, { minGapDays: 1e9, negativeFraction: 0 }, 20, 1);
  assert.equal(r.stats.produced, 0);
  assert.equal(r.stats.failed, 20);
  assert.equal(sampleEpisodes(world, {}, 0, 1).episodes.length, 0);
  assert.throws(() => sampleEpisodes(world, {}, -1, 1), RangeError);
});

test("difficulty rises with a night query, a longer gap and lower overlap; negatives have none", () => {
  const base = { kind: "positive", bestOverlap: 0.6, night: false, gapDays: 0 };
  assert.ok(Math.abs(difficulty(base) - 0.4) < 1e-9);
  assert.ok(difficulty({ ...base, night: true }) > difficulty(base));
  assert.ok(difficulty({ ...base, gapDays: 1000 }) > difficulty(base));
  assert.equal(difficulty({ ...base, gapDays: 1e6 }), difficulty({ ...base, gapDays: 1825 }));
  assert.ok(difficulty({ ...base, bestOverlap: 0.2 }) > difficulty(base));
  assert.equal(difficulty({ ...base, bestOverlap: 0, night: true, gapDays: 1825 }), 1);
  assert.equal(difficulty({ ...base, kind: "negative-wrong-place" }), null);
});

test("histogram counts every episode exactly once, top edge included", () => {
  const r = sampleEpisodes(world, { negativeFraction: 0.2 }, 300, 5);
  const total = r.histogram.bins.reduce((s, b) => s + b.count, 0) + r.histogram.negatives;
  assert.equal(total, r.episodes.length);
  assert.equal(r.histogram.negatives, r.stats.negatives);
  const edge = histogram([{ kind: "positive", bestOverlap: 0, night: true, gapDays: 1825 }]);
  assert.equal(edge.bins[4].count, 1);
  const low = histogram([{ kind: "positive", bestOverlap: 1, night: false, gapDays: 0 }]);
  assert.equal(low.bins[0].count, 1);
});

test("a tighter overlap band shifts the histogram toward harder episodes", () => {
  const mean = (r) => r.stats.meanBestOverlap;
  const wide = sampleEpisodes(world, { minOverlap: 0.5, maxOverlap: 1, negativeFraction: 0 }, 300, 6);
  const low = sampleEpisodes(world, { minOverlap: 0.05, maxOverlap: 0.3, negativeFraction: 0 }, 300, 6);
  assert.ok(mean(low) < mean(wide));
});

test("wedge points start at the camera and sit one length away", () => {
  const w = wedgePoints({ x: 1, y: 2, yaw: 0 }, 5);
  assert.deepEqual(w[0], { x: 1, y: 2 });
  assert.ok(Math.abs(Math.hypot(w[1].x - 1, w[1].y - 2) - 5) < 1e-9);
  assert.ok(w[1].y < 2 && w[2].y > 2);
});
