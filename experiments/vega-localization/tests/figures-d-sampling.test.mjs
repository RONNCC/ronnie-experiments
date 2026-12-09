import test from "node:test";
import assert from "node:assert/strict";
import figs, {
  labPlacement, figureWorld, pickPlace, fit, episodeFor, frustumMask, maskStats, scoreMatrix, edgesAbove, graphNodes,
  mapOrder, coverageCurve, budgetScene, BUDGET_SEEDS, sizeShares, MIXES, BUCKETS, mixSummary, confidence, outcome,
  episodeOfKind, scheduleMix, headShare,
} from "../figures/d-sampling.mjs";
import chapter from "../content/d-sampling.mjs";
import { visibleMask, overlap, DEFAULT_KNOBS, NEG_MAX_OVERLAP } from "../labs/d-sampling.mjs";

const world = figureWorld();
const place = pickPlace(world);
const sum = (xs) => xs.reduce((s, x) => s + x, 0);

test("one figure per lesson, in order, each with 1 to 6 short steps", () => {
  assert.deepEqual(figs.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figs) {
    assert.ok(f.steps.length >= 1 && f.steps.length <= 6, f.lesson);
    assert.ok(f.steps.every((s) => s.length <= 140), f.lesson);
    assert.equal(typeof f.mount, "function");
  }
});

test("every lab of the chapter has a placement on one of its lessons", () => {
  for (const lab of chapter.labs) assert.ok(chapter.lessons.some((l) => l.id === labPlacement[lab.id]), lab.id);
});

test("fit keeps every point inside the box and uses one scale for both axes", () => {
  const pts = [{ x: -10, y: 0 }, { x: 10, y: 5 }, { x: 0, y: -5 }];
  const box = { x: 20, y: 30, w: 200, h: 100 };
  const t = fit(pts, box, 10);
  for (const p of pts) {
    assert.ok(t.x(p.x) >= box.x + 10 - 1e-9 && t.x(p.x) <= box.x + box.w - 10 + 1e-9);
    assert.ok(t.y(p.y) >= box.y + 10 - 1e-9 && t.y(p.y) <= box.y + box.h - 10 + 1e-9);
  }
  assert.ok(Math.abs((t.x(10) - t.x(0)) / 10 - t.k) < 1e-9 && Math.abs((t.y(5) - t.y(0)) / 5 - t.k) < 1e-9);
  assert.throws(() => fit([], box), RangeError);
});

test("the figure place has a day and a night capture and two captures apart in time", () => {
  assert.ok(place.captures.length >= 3);
  assert.ok(place.captures.some((c) => c.night) && place.captures.some((c) => !c.night));
});

test("across episodes draw the map from other captures, far enough in time, and repeat from a seed", () => {
  const ep = episodeFor(place, "across", 3);
  assert.equal(ep.map.length, DEFAULT_KNOBS.mapSize);
  assert.ok(ep.map.every((m) => m.cap !== ep.query.cap));
  assert.ok(ep.gapDays >= DEFAULT_KNOBS.minGapDays);
  assert.ok(ep.bestOverlap >= DEFAULT_KNOBS.minOverlap && ep.bestOverlap <= DEFAULT_KNOBS.maxOverlap);
  assert.deepEqual(episodeFor(place, "across", 3), ep);
  assert.notDeepEqual(episodeFor(place, "across", 4).query, ep.query);
});

test("same capture and pair episodes stay in one capture, nearest frames first", () => {
  const same = episodeFor(place, "same", 5);
  const pair = episodeFor(place, "pair", 5);
  assert.equal(same.map.length, 5);
  assert.equal(pair.map.length, 1);
  assert.ok(same.map.every((m) => m.cap === same.query.cap && m.frame !== same.query.frame));
  assert.equal(same.gapDays, 0);
  const d = (e) => e.map.map((m) => Math.abs(m.frame - e.query.frame));
  assert.ok(Math.max(...d(pair)) <= Math.min(...d(same)) + 1);
  assert.equal(Math.abs(pair.map[0].frame - pair.query.frame), 1);
  assert.throws(() => episodeFor(place, "nope", 1), RangeError);
});

test("a view cone test sees every point a visibility test sees, and more", () => {
  let strictly = false;
  for (const cam of place.captures[0].cams) {
    const v = visibleMask(cam, place);
    const f = frustumMask(cam, place);
    for (let i = 0; i < v.length; i++) assert.ok(f[i] >= v[i]);
    if (f.reduce((s, x) => s + x, 0) > v.reduce((s, x) => s + x, 0)) strictly = true;
  }
  assert.ok(strictly);
});

test("score matrices are symmetric, agree with the lab overlap, and edges respect the threshold", () => {
  const cams = graphNodes(place).map((n) => n.cam);
  const m = scoreMatrix(cams, place, "points");
  assert.deepEqual(m, m[0].map((_, j) => m.map((row) => row[j])));
  assert.ok(Math.abs(m[0][1] - overlap(cams[0], cams[1], place)) < 1e-12);
  const s = maskStats(cams[0].mask, cams[1].mask);
  assert.equal(s.score, s.shared / s.union);
  const lo = edgesAbove(m, 0.2);
  const hi = edgesAbove(m, 0.5);
  assert.ok(hi.length <= lo.length && lo.every((e) => e.s >= 0.2 && e.i < e.j));
  assert.deepEqual(lo.map((e) => e.s), lo.map((e) => e.s).sort((a, b) => a - b));
  assert.ok(edgesAbove(scoreMatrix(cams, place, "frustum"), 0.2).length >= lo.length);
});

test("graph nodes are six frames from each of two captures", () => {
  const nodes = graphNodes(place);
  assert.equal(nodes.length, 12);
  assert.equal(new Set(nodes.map((n) => n.cam.cap)).size, 2);
  assert.equal(nodes.filter((n) => n.group === 0).length, 6);
});

test("map orders are permutations, repeat from a seed, and coverage never falls as the map grows", () => {
  const { maps, query } = budgetScene(place);
  assert.ok(maps.every((m) => m.cap !== query.cap));
  for (const policy of ["random", "spread"]) {
    const order = mapOrder(maps, policy, BUDGET_SEEDS[policy]);
    assert.deepEqual([...order].sort((a, b) => a.cap.localeCompare(b.cap) || a.frame - b.frame), [...maps].sort((a, b) => a.cap.localeCompare(b.cap) || a.frame - b.frame));
    assert.deepEqual(mapOrder(maps, policy, BUDGET_SEEDS[policy]), order);
    const curve = coverageCurve(query, order, place);
    assert.ok(curve.every((c, i) => i === 0 || c >= curve[i - 1]));
    assert.ok(curve.at(-1) >= 0.9);
  }
  assert.throws(() => mapOrder(maps, "nope", 1), RangeError);
});

test("map size shares sum to 1; uniform draws favor large maps, log uniform draws do not", () => {
  for (const k of ["log", "uniform"]) assert.ok(Math.abs(sum(sizeShares(k)) - 1) < 1e-12);
  assert.ok(sizeShares("uniform").at(-1) > 0.5 && sizeShares("log").at(-1) < 0.2);
});

test("bucket mixes sum to 100; random is easy heavy, hardest only carries the most unusable labels", () => {
  for (const mix of Object.values(MIXES)) {
    assert.equal(mix.length, BUCKETS.length);
    assert.equal(sum(mix), 100);
  }
  const r = mixSummary(MIXES.random);
  const q = mixSummary(MIXES.quota);
  const x = mixSummary(MIXES.hardest);
  assert.ok(r.hard < q.hard && q.hard < x.hard);
  assert.ok(r.noise < q.noise && q.noise < x.noise);
});

test("negative episodes are really unanswerable, and confidence follows the training", () => {
  const pos = episodeOfKind(world, "positive", 11);
  const oom = episodeOfKind(world, "negative-out-of-map", 11);
  const wrong = episodeOfKind(world, "negative-wrong-place", 11);
  assert.equal(pos.kind, "positive");
  assert.ok(oom.bestOverlap <= NEG_MAX_OVERLAP && oom.placeId === oom.queryPlaceId);
  assert.ok(wrong.bestOverlap === 0 && wrong.placeId !== wrong.queryPlaceId);
  // Trained on negatives: refuses the unanswerable, answers the answerable.
  assert.deepEqual(outcome("negative", confidence(oom.bestOverlap, true)), { answered: false, correct: true });
  assert.deepEqual(outcome("positive", confidence(pos.bestOverlap, true)), { answered: true, correct: true });
  // Never saw a refusal: answers everything, wrong on every negative.
  assert.deepEqual(outcome("negative", confidence(wrong.bestOverlap, false)), { answered: true, correct: false });
  assert.throws(() => episodeOfKind(world, "nope", 1));
});

test("schedule mixes sum to 1, start easy, end hard, and mirror each other", () => {
  for (const kind of ["constant", "easy-first", "hard-first"]) {
    for (const p of [0, 0.1, 0.5, 1]) assert.ok(Math.abs(sum(scheduleMix(kind, p)) - 1) < 1e-12, `${kind} ${p}`);
  }
  const start = scheduleMix("easy-first", 0);
  const end = scheduleMix("easy-first", 1);
  assert.ok(start[0] > end[0] && start[2] < end[2] && start[3] === 0 && end[3] > 0);
  assert.ok(scheduleMix("easy-first", 0.1)[3] === 0, "negatives wait for the warm up");
  const hf = scheduleMix("hard-first", 0);
  assert.ok(hf[2] > hf[0]);
  assert.throws(() => scheduleMix("nope", 0), RangeError);
});

test("head share reproduces the lesson example: 40 percent by image, 1 percent by place, in between at power 0.5", () => {
  assert.ok(Math.abs(headShare(1) - 0.4) < 1e-12);
  assert.ok(Math.abs(headShare(0) - 0.01) < 1e-12);
  const mid = headShare(0.5);
  assert.ok(mid > 0.01 && mid < 0.4 && headShare(0.7) > mid);
});
