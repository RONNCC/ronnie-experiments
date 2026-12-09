import test from "node:test";
import assert from "node:assert/strict";
import chapter from "../content/b-lineage.mjs";
import figures, * as fig from "../figures/b-lineage.mjs";

test("one valid figure per lesson, in lesson order", () => {
  assert.deepEqual(figures.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figures) {
    assert.equal(typeof f.mount, "function");
    assert.ok(f.steps.length >= 4 && f.steps.length <= 6, f.lesson);
    for (const s of f.steps) assert.ok(s.length <= 140 && !s.includes("—"), `${f.lesson}: ${s}`);
    assert.ok(!f.title.endsWith("."), f.lesson);
  }
  assert.deepEqual(Object.values(fig.labPlacement).filter((id) => !chapter.lessons.some((l) => l.id === id)), []);
  assert.deepEqual(chapter.labs.map((l) => l.id).sort(), Object.keys(fig.labPlacement).sort());
});

test("sfm: more images never lose points, and nothing is triangulated behind the building", () => {
  let prev = 0;
  for (let n = 2; n <= 12; n++) {
    const m = fig.sfmModel(n);
    assert.ok(m.triangulated >= prev, `n=${n}`);
    prev = m.triangulated;
    assert.equal(fig.coVisible(fig.QUERY_BEHIND, m), 0);
  }
  assert.ok(prev > 0);
  assert.ok(fig.sfmModel(12).points.some((p) => p.ny === 1 && p.triangulated));
});

test("sfm pairs: all pairs grow quadratically, neighbor windows linearly", () => {
  assert.equal(fig.pairCount(12), 66);
  assert.equal(fig.matchPairs(12, "all").length, 66);
  assert.equal(fig.matchPairs(12, "near", 2).length, 21);
  assert.equal(fig.matchPairs(2, "near", 2).length, 1);
  assert.equal(new Set(fig.matchPairs(8, "all").map((p) => p.join())).size, 28);
  assert.ok(fig.mapMB(24) > fig.mapMB(12));
});

test("retrieval: the aliased query ranks a wrong place first and the truth enters at k = 4", () => {
  const q = fig.RETRIEVAL_QUERIES.alias, db = fig.RETRIEVAL_DB;
  assert.equal(fig.topK(q, db, 1)[0].place, "L");
  assert.equal(fig.rankOfTruth(q, db), 4);
  assert.equal(fig.recallAt(q, db, 3), false);
  assert.equal(fig.recallAt(q, db, 4), true);
  assert.equal(fig.topK(q, db, 5).length, 5);
  assert.equal(fig.recallAt(fig.RETRIEVAL_QUERIES.clear, db, 1), true);
});

test("retrieval: verification keeps the true place and rejects the alias", () => {
  const q = fig.RETRIEVAL_QUERIES.alias;
  for (const p of fig.RETRIEVAL_DB) {
    const ok = fig.inlierCount(q, p) >= fig.MIN_INLIERS;
    assert.equal(ok, p.place === q.place, `id ${p.id}`);
  }
  assert.equal(fig.descriptorBytes(500000, 1024, 2), 1_024_000_000);
});

test("apr: predictions stay on the training path while error grows with the query offset", () => {
  const dense = Array.from({ length: 201 }, (_, i) => fig.apr.path(i / 200));
  const meanErr = (off) => {
    const qs = fig.aprQueries(off);
    return qs.reduce((a, q) => {
      const p = fig.predictPose(q, fig.TRAIN_POSES);
      assert.ok(Math.min(...dense.map((d) => Math.hypot(d.x - p.x, d.y - p.y))) < 12);
      return a + Math.hypot(q.x - p.x, q.y - p.y);
    }, 0) / qs.length;
  };
  assert.ok(meanErr(0) < 8);
  assert.ok(meanErr(90) > meanErr(45) && meanErr(45) > meanErr(10));
});

test("scr: curriculum threshold falls from 50 to 1 and failures nest", () => {
  assert.equal(fig.tauAt(0), 50);
  assert.equal(fig.tauAt(1), 1);
  for (let t = 0.05; t <= 1; t += 0.05) assert.ok(fig.tauAt(t) < fig.tauAt(t - 0.05));
  const count = (s) => Array.from({ length: fig.SCR_N }, (_, i) => fig.isWrong(i, s)).filter(Boolean).length;
  assert.equal(count(0), 0);
  assert.equal(count(0.5), Math.round(0.5 * fig.SCR_N));
  for (let i = 0; i < fig.SCR_N; i++) if (fig.isWrong(i, 0.3)) assert.ok(fig.isWrong(i, 0.5));
});

test("scr: ransac reports failure once too few patches agree", () => {
  assert.equal(fig.ransacOutcome(fig.SCR_N, 0.1).ok, true);
  assert.equal(fig.ransacOutcome(fig.SCR_N, 0.92).ok, false);
  const [x, y, z] = fig.sceneCoord(0.5, 0.2);
  assert.ok(x === 0.5 && y > 0.5 && z === 1);
  assert.match(fig.coordColor([0, 0, 0]), /^rgb\(40,40,40\)$/);
});

test("feed-forward: rays hit the scene, confidence is lower on glass, and frames are consistent", () => {
  const hits = fig.castRays(fig.FF_CAMS[0]);
  assert.ok(hits.length > 10 && hits.every((p) => p.range > 0 && p.conf > 0 && p.conf <= 1));
  const glass = hits.filter((p) => p.glass), solid = hits.filter((p) => !p.glass);
  assert.ok(glass.length > 0 && solid.length > 0);
  assert.ok(Math.max(...glass.map((p) => p.conf)) < Math.min(...solid.map((p) => p.conf)));
  const cam = fig.FF_CAMS[0], o = fig.toFrame(cam, cam);
  assert.ok(Math.abs(o.r) < 1e-9 && Math.abs(o.f) < 1e-9);
  const ahead = fig.toFrame({ x: cam.x, y: cam.y + 50 }, cam);
  assert.ok(Math.abs(ahead.r) < 1e-9 && Math.abs(ahead.f - 50) < 1e-9);
  const right = fig.toFrame({ x: cam.x + 10, y: cam.y }, cam);
  assert.ok(right.r > 9.9);
});

test("scale: error in meters is distance times the relative scale error", () => {
  assert.equal(fig.scaleErrorM(10, 25), 2.5);
  assert.equal(fig.scaleErrorM(5, -50), 2.5);
  assert.equal(fig.scaleErrorM(5, 0), 0);
  const t = fig.queryPose(10), e = fig.scaledPose(t, 100);
  assert.ok(Math.abs(Math.hypot(t.x, t.y) - 10) < 1e-9);
  assert.ok(Math.abs(Math.hypot(e.x - t.x, e.y - t.y) - 10) < 1e-9);
});

test("lgm: folding interpolates, milestones are ordered and labeled, parameter average is 3 million", () => {
  const home = { x: 0, y: 100 }, c = { x: 100, y: 0 };
  assert.deepEqual(fig.foldPosition(home, c, 0), home);
  assert.deepEqual(fig.foldPosition(home, c, 1), c);
  assert.deepEqual(fig.foldPosition(home, c, 0.5), { x: 50, y: 50 });
  assert.equal(fig.avgParams(150e12, 50e6), 3e6);
  const ev = ["Niantic says", "Published research", "Reported", "Inferred", "Illustrative"];
  for (let i = 0; i < fig.MILESTONES.length; i++) {
    assert.ok(ev.includes(fig.MILESTONES[i].ev));
    if (i) assert.ok(fig.MILESTONES[i].t > fig.MILESTONES[i - 1].t);
  }
});
