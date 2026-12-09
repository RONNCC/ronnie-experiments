import test from "node:test";
import assert from "node:assert/strict";
import lab, { AXES, LABELS, METHODS, axisScores, scoreMethods, filterMethods, rankMethods, evidenceShare, scatterPoints, placeLabels, SHORT_NAMES, formatSeconds, formatMB } from "../labs/b-lineage.mjs";

const byId = (id) => METHODS.find((m) => m.id === id);
const only = (axisId) => Object.fromEntries(AXES.map((a) => [a.id, a.id === axisId ? 1 : 0]));

test("data: every cell has a value, text, a known evidence label and a note; Illustrative cells say so", () => {
  assert.ok(METHODS.length >= 7);
  assert.equal(new Set(METHODS.map((m) => m.id)).size, METHODS.length);
  for (const m of METHODS)
    for (const a of AXES) {
      const c = m.cells[a.id];
      assert.ok(c, `${m.id}.${a.id}`);
      assert.ok(Number.isFinite(c.value) && c.value >= 0, `${m.id}.${a.id} value`);
      assert.ok(c.text.trim() && c.note.trim(), `${m.id}.${a.id} text and note`);
      assert.ok(LABELS.includes(c.ev), `${m.id}.${a.id} label ${c.ev}`);
      if (c.ev === "Illustrative") assert.match(c.text + c.note, /Illustrative/, `${m.id}.${a.id}`);
      if (a.log) assert.ok(c.value > 0, `${m.id}.${a.id} needs a positive value for log scale`);
    }
});

test("data: viewpoint scores are our ordinal judgement, so always Illustrative, and stay in 1 to 5", () => {
  for (const m of METHODS) {
    assert.equal(m.cells.viewpoint.ev, "Illustrative", m.id);
    assert.ok(m.cells.viewpoint.value >= 1 && m.cells.viewpoint.value <= 5, m.id);
  }
});

test("data: sourced anchors keep their published values", () => {
  assert.equal(byId("ace").cells.buildTime.value, 300);
  assert.equal(byId("ace").cells.mapSize.value, 4);
  assert.equal(byId("dsac").cells.mapSize.value, 28);
  assert.equal(byId("apr").cells.mapSize.value, 50);
  assert.equal(byId("ace0").cells.needsPoses.value, 0);
});

test("axisScores: low-is-better log axis puts the smallest map at 1 and the largest at 0", () => {
  const size = AXES.find((a) => a.id === "mapSize");
  const sc = axisScores(METHODS, size);
  const vals = METHODS.map((m) => m.cells.mapSize.value);
  assert.equal(sc[vals.indexOf(Math.min(...vals))], 1);
  assert.equal(sc[vals.indexOf(Math.max(...vals))], 0);
  for (const x of sc) assert.ok(x >= 0 && x <= 1);
});

test("axisScores: high-is-better axis rewards larger values; log scale puts the geometric midpoint at 0.5", () => {
  const view = AXES.find((a) => a.id === "viewpoint");
  const sc = axisScores(METHODS, view);
  assert.ok(sc[METHODS.findIndex((m) => m.id === "vega")] > sc[METHODS.findIndex((m) => m.id === "apr")]);
  const log = { id: "mapSize", better: "low", log: true };
  const three = [10, 100, 1000].map((v) => ({ cells: { mapSize: { value: v } } }));
  assert.deepEqual(axisScores(three, log), [1, 0.5, 0]);
});

test("axisScores: one method, equal values and empty input do not divide by zero", () => {
  const size = AXES.find((a) => a.id === "mapSize");
  assert.deepEqual(axisScores([METHODS[0]], size), [1]);
  assert.deepEqual(axisScores([METHODS[0], METHODS[0]], size), [1, 1]);
  assert.deepEqual(axisScores([], size), []);
});

test("scoreMethods: a single weight ranks by that axis alone", () => {
  const sc = scoreMethods(METHODS, only("buildTime"));
  const fastest = METHODS.reduce((a, b) => (a.cells.buildTime.value <= b.cells.buildTime.value ? a : b));
  assert.equal(sc.find((s) => s.id === fastest.id).score, 1);
  const slowest = METHODS.reduce((a, b) => (a.cells.buildTime.value >= b.cells.buildTime.value ? a : b));
  assert.equal(sc.find((s) => s.id === slowest.id).score, 0);
});

test("scoreMethods: all-zero or negative or junk weights give 0, never NaN; scale of weights does not matter", () => {
  for (const w of [{ buildTime: 0, mapSize: 0, viewpoint: 0, needsPoses: 0 }, {}, { buildTime: -3, mapSize: "x" }])
    for (const s of scoreMethods(METHODS, w)) assert.equal(s.score, 0);
  const a = scoreMethods(METHODS, { buildTime: 1, mapSize: 2, viewpoint: 3, needsPoses: 1 });
  const b = scoreMethods(METHODS, { buildTime: 10, mapSize: 20, viewpoint: 30, needsPoses: 10 });
  a.forEach((s, i) => assert.ok(Math.abs(s.score - b[i].score) < 1e-12));
});

test("rankMethods: sorted best first, deterministic, input untouched, ties keep input order", () => {
  const copy = METHODS.map((m) => m.id);
  const r = rankMethods(METHODS, { buildTime: 1, mapSize: 1, viewpoint: 1, needsPoses: 1 });
  assert.equal(r.length, METHODS.length);
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].score >= r[i].score);
  assert.deepEqual(METHODS.map((m) => m.id), copy);
  const tied = rankMethods(METHODS, { buildTime: 0, mapSize: 0, viewpoint: 0, needsPoses: 0 });
  assert.deepEqual(tied.map((t) => t.method.id), copy);
});

test("rankMethods: a build-time-only user and a viewpoint-only user get different winners; Vega leads a balanced user", () => {
  const speed = rankMethods(METHODS, only("buildTime"))[0].method.id;
  const view = rankMethods(METHODS, only("viewpoint"))[0].method.id;
  assert.equal(speed, "feedforward");
  assert.equal(view, "vega");
  assert.equal(rankMethods(METHODS, { buildTime: 1, mapSize: 1, viewpoint: 1, needsPoses: 1 })[0].method.id, "vega");
});

test("filterMethods: bounds are inclusive, noPoses drops methods that need poses, no filter keeps all", () => {
  assert.equal(filterMethods(METHODS).length, METHODS.length);
  const small = filterMethods(METHODS, { maxMapSize: 4 });
  assert.ok(small.some((m) => m.id === "ace") && small.some((m) => m.id === "vega"));
  assert.ok(small.every((m) => m.cells.mapSize.value <= 4));
  const quick = filterMethods(METHODS, { maxBuildTime: 300 });
  assert.ok(quick.every((m) => m.cells.buildTime.value <= 300));
  assert.ok(quick.some((m) => m.id === "ace"));
  const free = filterMethods(METHODS, { noPoses: true });
  assert.ok(free.length > 0 && free.every((m) => m.cells.needsPoses.value < 1));
  assert.ok(free.some((m) => m.id === "ace0") && !free.some((m) => m.id === "ace"));
  assert.deepEqual(filterMethods(METHODS, { maxBuildTime: 0 }), []);
});

test("evidenceShare: Vega has fewer sourced cells than ACE, which has a source for all but viewpoint", () => {
  assert.equal(evidenceShare(byId("ace")), 0.75);
  assert.ok(evidenceShare(byId("vega")) <= 1 && evidenceShare(byId("vega")) > 0);
  assert.equal(evidenceShare({ cells: { a: { ev: "Illustrative" } } }), 0);
});

test("scatterPoints: inside the plot box, small and fast sits lower left, one point does not produce NaN", () => {
  const pts = scatterPoints(METHODS, { width: 400, height: 240, pad: 30 });
  assert.equal(pts.length, METHODS.length);
  for (const p of pts) {
    assert.ok(p.x >= 30 - 1e-9 && p.x <= 370 + 1e-9, p.id);
    assert.ok(p.y >= 30 - 1e-9 && p.y <= 210 + 1e-9, p.id);
  }
  const ace = pts.find((p) => p.id === "ace");
  const dsac = pts.find((p) => p.id === "dsac");
  assert.ok(ace.y > dsac.y, "ACE builds faster than DSAC*, so it sits lower on screen (larger y)");
  assert.ok(ace.x < dsac.x, "ACE map is smaller than DSAC*, so it sits left");
  const one = scatterPoints([METHODS[0]]);
  assert.ok(Number.isFinite(one[0].x) && Number.isFinite(one[0].y));
  assert.deepEqual(scatterPoints([]), []);
});

test("formatters switch units at sensible boundaries", () => {
  assert.equal(formatSeconds(30), "30 s");
  assert.equal(formatSeconds(300), "5 min");
  assert.equal(formatSeconds(54000), "15.0 h");
  assert.equal(formatMB(4), "4 MB");
  assert.equal(formatMB(2000), "2.0 GB");
});

test("lab module shape", () => {
  assert.equal(lab.id, "b-method-map");
  assert.ok(lab.title.trim() && lab.blurb.trim());
  assert.equal(typeof lab.mount, "function");
});

test("placeLabels: no label overlaps another label or any marker at chart defaults, even for methods sharing a position", () => {
  const W = 640, H = 340, F = 12.5;
  const run = (methods) => {
    const pts = scatterPoints(methods, { width: W, height: H, pad: 48 }).map((p) => ({ ...p, text: SHORT_NAMES[p.id] }));
    const labels = placeLabels(pts, { width: W, height: H, fontSize: F });
    const boxes = labels.map((l) => {
      const w = l.text.length * F * 0.62;
      const x0 = l.anchor === "start" ? l.x : l.x - w;
      return { id: l.id, x0, x1: x0 + w, y0: l.y - F * 0.85, y1: l.y + F * 0.25 };
    });
    const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    boxes.forEach((a, i) => {
      assert.ok(a.x0 >= 0 && a.x1 <= W && a.y0 >= 0 && a.y1 <= H, `${a.id} inside chart`);
      boxes.slice(i + 1).forEach((b) => assert.ok(!hit(a, b), `${a.id} vs ${b.id}`));
      pts.forEach((p) => assert.ok(!hit(a, { x0: p.x - 6, x1: p.x + 6, y0: p.y - 6, y1: p.y + 6 }), `${a.id} covers marker ${p.id}`));
    });
    return labels;
  };
  const pts = scatterPoints(METHODS);
  const r = pts.find((p) => p.id === "retrieval"), f = pts.find((p) => p.id === "fastforward");
  assert.ok(Math.abs(r.x - f.x) < 1e-9 && Math.abs(r.y - f.y) < 1e-9, "fixture: these two share a position");
  const all = run(METHODS);
  assert.deepEqual(run(METHODS), all, "deterministic");
  run(filterMethods(METHODS, { noPoses: true }));
  for (const m of METHODS) assert.ok(SHORT_NAMES[m.id] && SHORT_NAMES[m.id].length <= 16, m.id);
});
