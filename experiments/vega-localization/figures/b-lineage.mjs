// Chapter B (research lineage) figures. Pure logic is exported for tests; DOM is built only inside mount().
import { h, put, slider, chips, evidence } from "./ui.mjs";
import { METHODS, formatMB } from "../labs/b-lineage.mjs";

export const labPlacement = { "b-method-map": "b-lgm" };

// ---------------------------------------------------------------- shared drawing helpers
const W = 560, H = 440;
const INK = "var(--ink)", MUTED = "var(--muted)", LINE = "var(--line)", ACCENT = "var(--accent)", BAD = "var(--bad)";
const M = Object.fromEntries(METHODS.map((m) => [m.id, m.cells])); // cells carry sourced build time and map size text
const deg = (r) => (r * 180) / Math.PI;

const sty = (o) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(";");
const HALO = { "paint-order": "stroke", stroke: "var(--bg)", "stroke-width": "4px", "stroke-linejoin": "round" };
const txt = (x, y, text, { size = 14.5, anchor = "start", fill = MUTED, weight, halo } = {}) =>
  h("text", { x, y, "text-anchor": anchor, style: sty({ "font-size": `${size}px`, fill, ...(weight ? { "font-weight": weight } : {}), ...(halo ? HALO : {}) }) }, text);
const ln = (x1, y1, x2, y2, style) => h("line", { x1, y1, x2, y2, style });
const dot = (x, y, r, style) => h("circle", { cx: x, cy: y, r, style });
const camIcon = (x, y, rotate, style, scale = 1) =>
  h("polygon", { points: "0,10 -7,-6 7,-6", transform: `translate(${x} ${y}) rotate(${rotate}) scale(${scale})`, style });
const frame = (x, y, w, hh) => h("rect", { x, y, width: w, height: hh, rx: 6, style: `fill:none;stroke:${LINE};stroke-width:1` });
const box = (x, y, w, hh, lines, hot = false) =>
  h("g", {},
    h("rect", { x, y, width: w, height: hh, rx: 4, style: `fill:var(--surface);stroke:${hot ? ACCENT : LINE};stroke-width:${hot ? 2 : 1}` }),
    lines.map((l, i) => txt(x + w / 2, y + hh / 2 + 4 + (i - (lines.length - 1) / 2) * 18, l, { anchor: "middle", fill: INK })));
const arrow = (x, y) => txt(x, y, "→", { anchor: "middle", size: 16, fill: INK });
const bar = (labelX, barX, y, width, label, value, hot = false) => {
  const w = Math.max(3, width);
  return h("g", {},
    txt(labelX, y + 12, label, { fill: INK }),
    h("rect", { x: barX, y, width: w, height: 16, style: `fill:${hot ? ACCENT : MUTED}` }),
    txt(barX + w + 6, y + 12, value, { fill: INK }));
};

function scaffold(root, label0) {
  const svg = h("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label0, style: "width:100%;height:auto;max-height:100%;display:block" });
  const say = h("div", { class: "small", style: "min-height:3.2em;margin-top:8px" });
  const controls = h("div", { class: "fig-controls" });
  root.append(svg, say, controls);
  return { svg, say, controls, label: (t) => svg.setAttribute("aria-label", t), fit: (hh) => svg.setAttribute("viewBox", `0 0 ${W} ${hh}`) };
}
const note = (say, rows) => put(say, rows.map(([ev, t]) => h("div", {}, evidence(ev), " ", t)));
const setSlider = (field, v) => { const i = field.querySelector("input"); i.value = v; i.dispatchEvent(new Event("input")); };
const setChip = (group, idx) => group.querySelectorAll("button")[idx].click();
const fade = (reduced) => (reduced ? "" : "transition:opacity 500ms var(--ease),transform 500ms var(--ease);");
const pct = (v) => `${v}%`;

// ================================================================ B1  SfM point-cloud maps
const SFM = { cx: 280, cy: 205, R: 170, fov: 32, range: 300 };
const SFM_ORDER = [-45, 45, 0, -22, 22, -65, 65, -33, 33, -11, 11, -55]; // camera slots, added in this order

export function makeCamera(thetaDeg, { cx, cy, R } = SFM) {
  const t = (thetaDeg * Math.PI) / 180;
  const x = cx + R * Math.sin(t), y = cy + R * Math.cos(t);
  return { theta: thetaDeg, x, y, hx: (cx - x) / R, hy: (cy - y) / R };
}

export const SFM_POINTS = (() => {
  const out = [];
  for (let x = 228; x <= 332; x += 16) { out.push({ x, y: 260, nx: 0, ny: 1 }); out.push({ x, y: 150, nx: 0, ny: -1 }); }
  for (let y = 170; y <= 242; y += 24) { out.push({ x: 220, y, nx: -1, ny: 0 }); out.push({ x: 340, y, nx: 1, ny: 0 }); }
  return out;
})();

/** A facade point is visible when it faces the camera, lies inside the field of view and is in range. Top view, no occlusion beyond facing. */
export function visibleFrom(cam, p, { fov, range } = SFM) {
  const dx = p.x - cam.x, dy = p.y - cam.y, d = Math.hypot(dx, dy);
  if (d === 0 || d > range) return false;
  if (-(p.nx * dx + p.ny * dy) <= 0) return false;
  return deg(Math.acos(Math.max(-1, Math.min(1, (dx * cam.hx + dy * cam.hy) / d)))) <= fov;
}

export function sfmModel(n) {
  const cams = SFM_ORDER.slice(0, n).map((t) => makeCamera(t));
  const points = SFM_POINTS.map((p) => {
    const seen = [];
    cams.forEach((c, i) => { if (visibleFrom(c, p)) seen.push(i); });
    return { ...p, seen, triangulated: seen.length >= 2 };
  });
  return { cams, points, triangulated: points.filter((p) => p.triangulated).length };
}

export const QUERY_BEHIND = makeCamera(180);
/** Triangulated map points a query camera can see. */
export const coVisible = (query, model) => model.points.filter((p) => p.triangulated && visibleFrom(query, p)).length;
export const pairCount = (n) => (n * (n - 1)) / 2;

/** Image pairs to match. "all": every pair. "near": each image against its next `window` neighbors in capture (angle) order. */
export function matchPairs(n, mode = "all", window = 2) {
  const idx = [...Array(n).keys()].sort((a, b) => SFM_ORDER[a] - SFM_ORDER[b]);
  const out = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n && (mode === "all" || j - i <= window); j++) out.push([idx[i], idx[j]]);
  return out;
}
/** Illustrative storage: each drawn dot stands for perDot real points of 12 bytes xyz plus a 128 byte descriptor. */
export const mapMB = (dots, perDot = 10000, bytes = 140) => (dots * perDot * bytes) / 1e6;

function mountSfm(root, { reducedMotion }) {
  const { svg, say, controls, label } = scaffold(root, "Top view of a building with cameras around it.");
  let step = 0, n = 3, mode = "all";
  const rays = h("g"), pairsG = h("g"), pts = h("g"), cams = h("g"), stats = h("g");
  const qg = h("g", { style: `${fade(reducedMotion)}opacity:0` });
  const a0 = 90 - SFM.fov, a1 = 90 + SFM.fov, tip = (a) => `${QUERY_BEHIND.x + 150 * Math.cos((a * Math.PI) / 180)},${QUERY_BEHIND.y + 150 * Math.sin((a * Math.PI) / 180)}`;
  qg.append(
    h("polygon", { points: `${QUERY_BEHIND.x},${QUERY_BEHIND.y} ${tip(a0)} ${tip(a1)}`, style: `fill:none;stroke:${BAD};stroke-width:1.5;stroke-dasharray:5 4` }),
    camIcon(QUERY_BEHIND.x, QUERY_BEHIND.y, 0, `fill:${BAD}`),
    txt(QUERY_BEHIND.x + 14, QUERY_BEHIND.y + 4, "query from behind", { fill: BAD }));
  svg.append(
    h("rect", { x: 220, y: 150, width: 120, height: 110, style: `fill:var(--surface);stroke:${INK};stroke-width:1.5` }),
    txt(280, 210, "building", { anchor: "middle" }),
    rays, pairsG, pts, cams, qg, stats,
    dot(28, 410, 4.5, `fill:${ACCENT};stroke:${ACCENT}`), txt(40, 414, "triangulated: seen by 2 or more images"),
    dot(318, 410, 4.5, `fill:var(--bg);stroke:${MUTED};stroke-width:1.5`), txt(330, 414, "seen by fewer than 2"));

  const render = () => {
    const m = sfmModel(n), cov = coVisible(QUERY_BEHIND, m), pairs = matchPairs(n, mode);
    label(`Top view: ${n} cameras around a building, ${m.triangulated} of ${m.points.length} facade points triangulated, ${pairs.length} image pairs to match.${step >= 5 ? ` A query camera behind the building sees ${cov} mapped points.` : ""}`);
    put(rays, n <= 4 && m.points.filter((p) => p.triangulated).flatMap((p) => p.seen.map((i) => ln(m.cams[i].x, m.cams[i].y, p.x, p.y, `stroke:${LINE};stroke-width:1`))));
    put(pairsG, step === 4 && pairs.map(([a, b]) => ln(m.cams[a].x, m.cams[a].y, m.cams[b].x, m.cams[b].y, `stroke:${MUTED};stroke-width:1;opacity:.5`)));
    put(pts, m.points.map((p) => dot(p.x, p.y, 4.5, p.triangulated ? `fill:${ACCENT};stroke:${ACCENT}` : `fill:var(--bg);stroke:${MUTED};stroke-width:1.5`)));
    put(cams, m.cams.map((c) => camIcon(c.x, c.y, deg(Math.atan2(c.hy, c.hx)) - 90, `fill:${INK}`)));
    put(stats,
      txt(20, 26, `images ${n}   points ${m.triangulated}`, { fill: INK, weight: 600 }),
      txt(20, 44, `pairs to match ${pairs.length}`, { fill: INK, weight: 600 }),
      step >= 2 && txt(20, 62, `Illustrative map size ${formatMB(mapMB(m.triangulated))}`),
      step >= 5 && txt(20, 98, `query sees ${cov} mapped points`, { fill: BAD, weight: 600 }));
    qg.style.opacity = step >= 5 ? "1" : "0";
  };

  const nField = slider("b1-images", "Images", { min: 2, max: SFM_ORDER.length, step: 1, value: n }, (v) => { n = v; render(); });
  const modeChips = chips("Pairs to match", [["all", "All pairs"], ["near", "Neighbors only"]], mode, (v) => { mode = v; render(); });
  controls.append(nField, modeChips);

  const STEP_N = [3, 6, 12, 6, 8, 8];
  const NOTES = [
    [],
    [],
    [["Published research", `ACE paper, 7-Scenes: hLoc maps take ${M.sfm.buildTime.text} and ${M.sfm.mapSize.text}. Size readout is a teaching number.`]],
    [["Niantic says", "Classical maps are sparse 3D point clouds: interpretable, but costly to build and bulky to store."]],
    [],
    [],
  ];
  const apply = (i) => { step = i; setSlider(nField, STEP_N[i]); note(say, NOTES[i]); render(); };
  apply(0);
  return { setStep: apply };
}

// ================================================================ B2  retrieval
export const RETRIEVAL_DB = [
  { id: 0, place: "L", x: 43, y: 33 }, { id: 1, place: "L", x: 52, y: 35 }, { id: 2, place: "L", x: 50, y: 47 },
  { id: 3, place: "T", x: 56, y: 36 }, { id: 4, place: "T", x: 38, y: 52 }, { id: 5, place: "T", x: 22, y: 22 }, { id: 6, place: "T", x: 66, y: 58 },
  { id: 7, place: "D1", x: 12, y: 72 }, { id: 8, place: "D1", x: 20, y: 80 }, { id: 9, place: "D1", x: 10, y: 86 },
  { id: 10, place: "D2", x: 84, y: 15 }, { id: 11, place: "D2", x: 76, y: 24 }, { id: 12, place: "D2", x: 90, y: 28 },
  { id: 13, place: "D3", x: 70, y: 78 }, { id: 14, place: "D3", x: 82, y: 85 }, { id: 15, place: "D3", x: 75, y: 70 },
  { id: 16, place: "D4", x: 30, y: 48 }, { id: 17, place: "D4", x: 24, y: 60 },
];
// "alias" sits in the middle of place L, a wrong place that looks similar; its true place is T.
export const RETRIEVAL_QUERIES = { alias: { x: 46, y: 40, place: "T" }, clear: { x: 78, y: 76, place: "D3" } };
export const MIN_INLIERS = 12;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const topK = (q, db, k) => [...db].sort((a, b) => dist(q, a) - dist(q, b) || a.id - b.id).slice(0, k);
export const rankOfTruth = (q, db) => topK(q, db, db.length).findIndex((p) => p.place === q.place) + 1;
export const recallAt = (q, db, k) => rankOfTruth(q, db) <= k;
/** Illustrative geometric verification: the true place yields many inliers, any other place few. */
export const inlierCount = (q, p) => (p.place === q.place ? 30 + (p.id % 7) * 3 : 3 + (p.id % 5));
export const descriptorBytes = (n, dim, bytesPer) => n * dim * bytesPer;

function mountRetrieval(root) {
  const { svg, say, controls, label } = scaffold(root, "Descriptor space with mapping images and a query.");
  let step = 0, k = 5, qk = "alias";
  const PX = (x) => 20 + x * 3.4, PY = (y) => 36 + y * 3.6;
  const layer = h("g"), panel = h("g");
  svg.append(
    frame(20, 36, 340, 360),
    txt(190, 418, "descriptor space (2D stand-in)", { anchor: "middle" }),
    layer, panel);

  const render = () => {
    const q = RETRIEVAL_QUERIES[qk], top = topK(q, RETRIEVAL_DB, k), inTop = new Set(top.map((p) => p.id));
    const rank = rankOfTruth(q, RETRIEVAL_DB), hit = recallAt(q, RETRIEVAL_DB, k), reveal = step >= 1;
    const far = top.length ? dist(q, top[top.length - 1]) : 0;
    label(`Descriptor space with ${RETRIEVAL_DB.length} mapping images. The top ${k} neighbors of the ${qk === "alias" ? "aliased" : "clear"} query form the shortlist. The true place first appears at rank ${rank}, so recall at ${k} is a ${hit ? "hit" : "miss"}.`);
    put(layer,
      step >= 2 && step <= 3 && h("rect", { x: 22, y: 38, width: 336, height: 356, style: `fill:none;stroke:${MUTED};stroke-dasharray:5 4` }),
      step >= 2 && step <= 3 && txt(30, 56, "all mapping images stay in memory"),
      reveal && qk === "alias" && h("ellipse", { cx: PX(48), cy: PY(38.3), rx: 34, ry: 40, style: `fill:none;stroke:${BAD};stroke-dasharray:3 3` }),
      reveal && qk === "alias" && txt(PX(48), PY(38.3) - 46, "similar looking place", { anchor: "middle", fill: BAD, halo: true }),
      h("ellipse", { cx: PX(q.x), cy: PY(q.y), rx: far * 3.4, ry: far * 3.6, style: `fill:none;stroke:${ACCENT};stroke-dasharray:4 4` }),
      top.map((p) => ln(PX(q.x), PY(q.y), PX(p.x), PY(p.y), `stroke:${ACCENT};stroke-width:1;opacity:.6`)),
      RETRIEVAL_DB.map((p) => {
        const x = PX(p.x), y = PY(p.y), same = p.place === q.place;
        const style = `fill:${same && reveal ? INK : "var(--bg)"};stroke:${INK};stroke-width:1.5`;
        return same && reveal
          ? h("polygon", { points: `${x},${y - 6.5} ${x + 6.5},${y} ${x},${y + 6.5} ${x - 6.5},${y}`, style })
          : dot(x, y, 5, style);
      }),
      top.map((p) => dot(PX(p.x), PY(p.y), 10, `fill:none;stroke:${ACCENT};stroke-width:2`)),
      h("rect", { x: PX(q.x) - 6, y: PY(q.y) - 6, width: 12, height: 12, style: `fill:${ACCENT};stroke:${INK};stroke-width:1.5` }),
      txt(PX(q.x) - 12, PY(q.y) + 4, "query", { anchor: "end", fill: INK, weight: 600, halo: true }));
    put(panel,
      txt(376, 52, `shortlist, top ${k}`, { fill: INK, weight: 600 }),
      top.map((p, i) => {
        const y = 76 + i * 22, same = p.place === q.place, inl = inlierCount(q, p);
        const icon = same && reveal
          ? h("polygon", { points: `390,${y - 11} 397,${y - 4} 390,${y + 3} 383,${y - 4}`, style: `fill:${INK};stroke:${INK}` })
          : dot(390, y - 4, 5, `fill:var(--bg);stroke:${INK};stroke-width:1.5`);
        const text = step >= 4 ? `#${i + 1}  ${inl} inliers  ${inl >= MIN_INLIERS ? "pass" : "reject"}` : reveal ? `#${i + 1}  ${same ? "same place" : "other place"}` : `#${i + 1}`;
        return h("g", {}, icon, txt(404, y, text, { fill: INK }));
      }),
      txt(376, 350, `${k} matching jobs per query`),
      txt(376, 376, `recall at ${k}: ${hit ? "hit" : "miss"}`, { fill: hit ? INK : BAD, weight: 600 }),
      txt(376, 394, `true place first at rank ${rank}`));
  };

  const kField = slider("b2-k", "Shortlist length k", { min: 1, max: 12, step: 1, value: k }, (v) => { k = v; render(); });
  const qChips = chips("Query", [["alias", "Aliased query"], ["clear", "Clear query"]], qk, (v) => { qk = v; render(); });
  controls.append(kField, qChips);

  const gb = (descriptorBytes(500000, 1024, 2) / 1e9).toFixed(1);
  const STEP_K = [5, 3, 6, 3, 6, 3];
  const NOTES = [
    [],
    [],
    [["Illustrative", `500,000 images at 1,024 float16 dimensions need about ${gb} GB of descriptors alone.`]],
    [["Niantic says", "Retrieval needs every mapping image kept in memory. Vega compiles a neural map once instead."]],
    [["Illustrative", "Inlier counts are teaching numbers; the 12 inlier gate follows the code sketch."]],
    [],
  ];
  const apply = (i) => { step = i; setSlider(kField, STEP_K[i]); setChip(qChips, 0); note(say, NOTES[i]); render(); };
  apply(0);
  return { setStep: apply };
}

// ================================================================ B3  absolute pose regression
export const apr = {
  path: (t) => ({ x: 50 + 460 * t, y: 215 - 80 * Math.sin(Math.PI * t) }),
  tangentDeg: (t) => deg(Math.atan2(-80 * Math.PI * Math.cos(Math.PI * t), 460)),
  normal: (t) => { const dx = 460, dy = -80 * Math.PI * Math.cos(Math.PI * t), l = Math.hypot(dx, dy); return { x: -dy / l, y: dx / l }; },
};
export const TRAIN_T = Array.from({ length: 15 }, (_, i) => i / 14);
export const TRAIN_POSES = TRAIN_T.map((t) => ({ ...apr.path(t), t }));
const QUERY_T = [0.08, 0.19, 0.31, 0.42, 0.53, 0.64, 0.75, 0.9];
const QUERY_F = [0.4, -0.7, 1, -0.5, 0.8, -1.1, 0.6, -0.9]; // offset factor; the sign picks the side of the path

export const aprQueries = (offset) => QUERY_T.map((t, i) => {
  const p = apr.path(t), n = apr.normal(t);
  return { x: p.x + n.x * offset * QUERY_F[i], y: p.y + n.y * offset * QUERY_F[i] };
});
/** Stand-in for a regressor: blend the k nearest training poses, weighted by inverse squared distance. Never leaves the training views. */
export function predictPose(q, train, k = 2) {
  const near = train.map((p) => ({ p, d: dist(q, p) })).sort((a, b) => a.d - b.d).slice(0, k);
  const w = near.map(({ d }) => 1 / (d * d + 1)), s = w.reduce((a, b) => a + b, 0);
  return { x: near.reduce((a, { p }, i) => a + p.x * w[i], 0) / s, y: near.reduce((a, { p }, i) => a + p.y * w[i], 0) / s };
}
export const nearestDistance = (q, train) => Math.min(...train.map((p) => dist(q, p)));

function mountApr(root) {
  const { svg, say, controls, label } = scaffold(root, "Scene top view with training poses along a path.");
  let step = 0, offset = 20, shown = "on";
  const world = h("g"), bottom = h("g");
  svg.append(frame(20, 30, 520, 280), world, bottom);

  const render = () => {
    const qs = aprQueries(offset), preds = qs.map((q) => predictPose(q, TRAIN_POSES));
    const errs = qs.map((q, i) => dist(q, preds[i])), mean = errs.reduce((a, b) => a + b, 0) / errs.length;
    label(`Eight test queries ${offset} units off a training path with ${shown === "on" ? "training poses shown" : "training poses hidden"}. Network outputs stay near the path. Mean error ${mean.toFixed(0)} units.`);
    put(world,
      h("polyline", { points: TRAIN_T.map((t) => { const p = apr.path(t); return `${p.x},${p.y}`; }).join(" "), style: `fill:none;stroke:${LINE};stroke-width:1.5;stroke-dasharray:2 4` }),
      shown === "on" && TRAIN_POSES.map((p) => camIcon(p.x, p.y, apr.tangentDeg(p.t) - 90, `fill:${MUTED}`, 0.7)),
      qs.map((q, i) => ln(q.x, q.y, preds[i].x, preds[i].y, `stroke:${BAD};stroke-width:1.5;stroke-dasharray:4 3`)),
      qs.map((q) => dot(q.x, q.y, 5.5, `fill:var(--bg);stroke:${INK};stroke-width:2`)),
      preds.map((p) => h("rect", { x: p.x - 4.5, y: p.y - 4.5, width: 9, height: 9, style: `fill:${ACCENT};stroke:${INK};stroke-width:1` })),
      shown === "on" ? txt(30, 50, "▲ training poses") : txt(30, 50, "training poses hidden"),
      txt(30, 68, "○ true position"), txt(30, 86, "■ network output"), txt(30, 104, "┄ error", { fill: BAD }));
    const pts = qs.map((q, i) => ({ nn: nearestDistance(q, TRAIN_POSES), err: errs[i] })), top = Math.max(1, ...pts.map((p) => Math.max(p.nn, p.err)));
    put(bottom,
      step === 2 && [
        txt(20, 334, "Cambridge Landmarks, average median position error", { fill: INK, weight: 600 }),
        bar(20, 100, 346, 267 * 0.7, "PoseNet17", `267 cm, ${M.apr.buildTime.text}, ${M.apr.mapSize.text}`),
        bar(20, 100, 372, 25 * 0.7, "ACE", `25 cm, ${M.ace.buildTime.text}, ${M.ace.mapSize.text}`, true),
      ],
      step === 4 && [
        h("line", { x1: 60, y1: 415, x2: 320, y2: 415, style: `stroke:${LINE}` }),
        h("line", { x1: 60, y1: 415, x2: 60, y2: 332, style: `stroke:${LINE}` }),
        txt(60, 432, "distance to nearest training pose"), txt(66, 328, "error"),
        pts.map(({ nn, err }) => h("g", {},
          dot(60 + (nn / top) * 250, 415 - (nn / top) * 75, 5, `fill:none;stroke:${INK};stroke-width:1.5`),
          h("rect", { x: 60 + (nn / top) * 250 - 4, y: 415 - (err / top) * 75 - 4, width: 8, height: 8, style: `fill:${ACCENT};stroke:${INK}` }))),
        txt(352, 360, "■ network error", { fill: INK }), txt(352, 380, "○ retrieval baseline:", { fill: INK }), txt(352, 398, "nearest training pose", { fill: INK }),
      ]);
  };

  const oField = slider("b3-offset", "Query offset from training path", { min: 0, max: 100, step: 5, value: offset }, (v) => { offset = v; render(); });
  const tChips = chips("Training poses", [["on", "Poses shown"], ["off", "Poses hidden"]], shown, (v) => { shown = v; render(); });
  controls.append(oField, tChips);

  const STEP_OFF = [20, 45, 60, 95, 60, 60];
  const NOTES = [
    [],
    [],
    [["Published research", "ACE paper, Cambridge Landmarks: PoseNet17 averages 267 cm, ACE 25 cm."]],
    [["Published research", "Sattler et al. 2019: pose regression behaves like image retrieval, not 3D estimation."]],
    [["Illustrative", "A toy regressor blending the nearest training poses, not PoseNet itself."]],
    [],
  ];
  const apply = (i) => { step = i; setSlider(oField, STEP_OFF[i]); setChip(tChips, i === 5 ? 1 : 0); note(say, NOTES[i]); render(); };
  apply(0);
  return { setStep: apply };
}

// ================================================================ B4  scene coordinate regression
export const SCR_COLS = 12, SCR_ROWS = 9, SCR_N = SCR_COLS * SCR_ROWS;
/** Ground truth scene coordinates for a pixel (u, v in [0, 1], v = 0 at the top): a back wall above a floor ramp. */
export function sceneCoord(u, v) {
  if (v < 0.55) return [u, 0.15 + 0.85 * (1 - v / 0.55), 1];
  const s = (v - 0.55) / 0.45;
  return [u, 0.1, 1 - 0.8 * s];
}
export const coordColor = ([x, y, z]) => `rgb(${Math.round(40 + 215 * x)},${Math.round(40 + 215 * y)},${Math.round(40 + 215 * z)})`;
/** Deterministic corrupted-cell test; the wrong set at a lower share is a subset of the set at a higher share. */
export const isWrong = (i, share, n = SCR_N) => (i * 37) % n < Math.round(share * n);
const wrongCoord = (i) => [((i * 7919) % 101) / 100, ((i * 104729) % 97) / 96, ((i * 31) % 89) / 88];
export function ransacOutcome(n, share, minInliers = MIN_INLIERS) {
  let wrong = 0;
  for (let i = 0; i < n; i++) if (isWrong(i, share, n)) wrong++;
  return { wrong, inliers: n - wrong, ok: n - wrong >= minInliers };
}
/** ACE style circular curriculum: the reprojection threshold falls from tauMax to tauMin as progress t goes 0 to 1. */
export const tauAt = (t, tauMax = 50, tauMin = 1) => Math.sqrt(Math.max(0, 1 - t * t)) * (tauMax - tauMin) + tauMin;

function mountScr(root) {
  const { svg, say, controls, label } = scaffold(root, "Image patches colored by predicted scene coordinates.");
  let step = 0, share = 10, view = "seen", prog = 50;
  const grid = h("g"), top = h("g"), status = h("g"), bottom = h("g");
  const TX = (x) => 296 + x * 244, TY = (z) => 240 - z * 180;
  svg.append(
    frame(296, 40, 244, 222), grid, top, status, bottom,
    txt(140, 240, "image patches", { anchor: "middle" }), txt(418, 40 - 6, "scene coordinates, top view", { anchor: "middle" }),
    arrow(278, 134));

  const render = () => {
    const eff = view === "unseen" ? Math.max(share / 100, 0.92) : share / 100;
    const out = ransacOutcome(SCR_N, eff);
    label(`${SCR_N} image patches, each with a predicted 3D coordinate. ${out.wrong} are wrong. PnP with RANSAC ${out.ok ? `finds a pose from ${out.inliers} inliers` : "finds no consistent pose and reports failure"}.`);
    const cells = Array.from({ length: SCR_N }, (_, i) => {
      const c = i % SCR_COLS, r = Math.floor(i / SCR_COLS);
      const truth = sceneCoord((c + 0.5) / SCR_COLS, (r + 0.5) / SCR_ROWS), wrong = isWrong(i, eff), p = wrong ? wrongCoord(i) : truth;
      return { c, r, wrong, p };
    });
    put(grid, cells.map(({ c, r, wrong, p }) => h("g", {},
      h("rect", { x: 20 + c * 20, y: 40 + r * 20, width: 20, height: 20, style: `fill:${coordColor(p)};stroke:var(--bg);stroke-width:1` }),
      wrong && h("path", { d: "M-4,-4L4,4M4,-4L-4,4", transform: `translate(${30 + c * 20} ${50 + r * 20})`, style: `stroke:${INK};stroke-width:1.5;fill:none` }))));
    put(top,
      h("polygon", { points: `418,252 ${TX(0)},${TY(1)} ${TX(1)},${TY(1)}`, style: `fill:none;stroke:${LINE};stroke-dasharray:4 4` }),
      cells.map(({ wrong, p }) => wrong
        ? h("path", { d: "M-3,-3L3,3M3,-3L-3,3", transform: `translate(${TX(p[0])} ${TY(p[2])})`, style: `stroke:${BAD};stroke-width:1.5;fill:none` })
        : dot(TX(p[0]), TY(p[2]), 3.2, `fill:${coordColor(p)};stroke:${INK};stroke-width:.5`)),
      camIcon(418, 250, 180, out.ok ? `fill:${INK}` : `fill:none;stroke:${BAD};stroke-width:1.5;stroke-dasharray:3 2`));
    put(status, txt(280, 284, out.ok ? `PnP RANSAC: ${out.inliers} of ${SCR_N} inliers, pose found` : `PnP RANSAC: only ${out.inliers} of ${SCR_N} inliers, report failure`, { anchor: "middle", fill: out.ok ? INK : BAD, weight: 600 }));
    const tau = tauAt(prog / 100), cx = (t) => 40 + t * 260, cy = (v) => 410 - ((v - 1) / 49) * 80;
    put(bottom,
      step === 0 && [
        box(20, 316, 112, 54, ["image"]), arrow(144, 347), box(156, 316, 112, 54, ["head predicts", "XYZ per patch"]),
        arrow(280, 347), box(292, 316, 112, 54, ["PnP in RANSAC", "2D to 3D pairs"]), arrow(416, 347), box(428, 316, 112, 54, ["camera pose"]),
        txt(20, 400, "color = position: red is x, green is y, blue is z"),
      ],
      step === 1 && [
        box(20, 316, 112, 54, ["image patches"]), arrow(144, 347), box(156, 316, 112, 54, ["frozen backbone", "shared"]),
        arrow(280, 347), box(292, 316, 112, 54, ["MLP head", "one per scene"], true), arrow(416, 347), box(428, 316, 112, 54, ["XYZ per patch"]),
      ],
      step === 2 && [
        bar(20, 130, 316, (M.dsac.buildTime.value / M.dsac.buildTime.value) * 260, "DSAC* time", M.dsac.buildTime.text),
        bar(20, 130, 340, (M.ace.buildTime.value / M.dsac.buildTime.value) * 260, "ACE time", M.ace.buildTime.text, true),
        bar(20, 130, 372, (M.dsac.mapSize.value / M.dsac.mapSize.value) * 260, "DSAC* map", M.dsac.mapSize.text),
        bar(20, 130, 396, (M.ace.mapSize.value / M.dsac.mapSize.value) * 260, "ACE map", M.ace.mapSize.text, true),
      ],
      step === 3 && [
        txt(20, 322, "ACE: one network per scene", { fill: INK }), txt(340, 322, "Vega: one model, many places", { fill: INK }),
        [0, 1, 2].map((i) => box(20 + i * 100, 336, 92, 54, [`scene ${i + 1}`, "head"])), arrow(332, 363), box(344, 336, 196, 54, ["one foundation model", "(Niantic says)"], true),
      ],
      step >= 4 && step < 5 && [
        h("line", { x1: 40, y1: 410, x2: 300, y2: 410, style: `stroke:${LINE}` }), h("line", { x1: 40, y1: 410, x2: 40, y2: 330, style: `stroke:${LINE}` }),
        h("polyline", { points: Array.from({ length: 41 }, (_, i) => `${cx(i / 40)},${cy(tauAt(i / 40))}`).join(" "), style: `fill:none;stroke:${INK};stroke-width:2` }),
        dot(cx(prog / 100), cy(tau), 6, `fill:${ACCENT};stroke:${INK};stroke-width:1.5`),
        txt(34, 334, "50 px", { anchor: "end" }), txt(34, 414, "1 px", { anchor: "end" }), txt(170, 430, "training progress", { anchor: "middle" }),
        txt(330, 352, "reprojection threshold now", { fill: INK }), txt(330, 376, `${tau.toFixed(0)} px`, { fill: INK, weight: 600, size: 16 }),
      ],
      step === 5 && txt(20, 340, view === "unseen" ? "View never seen while mapping: coordinates are unconstrained." : "View seen while mapping: coordinates agree.", { fill: view === "unseen" ? BAD : INK, weight: 600, size: 14.5 }));
  };

  const sField = slider("b4-wrong", "Wrong coordinates", { min: 0, max: 90, step: 1, value: share }, (v) => { share = v; render(); }, pct);
  const vChips = chips("Query view", [["seen", "Seen while mapping"], ["unseen", "Never seen"]], view, (v) => { view = v; render(); });
  const pField = slider("b4-progress", "Training progress", { min: 0, max: 100, step: 1, value: prog }, (v) => { prog = v; render(); }, pct);
  controls.append(sField, vChips, pField);

  const NOTES = [
    [],
    [],
    [["Published research", "ACE paper, 7-Scenes: 5 min and 4 MB, against 15 h and 28 MB for DSAC*. Bars are linear."]],
    [["Niantic says", "ACE is the ancestor of Vega's neural map; Vega is one model for many places."]],
    [["Published research", "ACE tightens a reprojection threshold as training goes on, a curriculum, instead of end to end RANSAC."]],
    [["Niantic says", "ACE saw one scene only, so night queries likely fail without night mapping images."]],
  ];
  const apply = (i) => { step = i; setChip(vChips, i === 5 ? 1 : 0); if (i === 4) setSlider(pField, 50); note(say, NOTES[i]); render(); };
  apply(0);
  return { setStep: apply };
}

// ================================================================ B5  feed-forward 3D
export const FF_SEGMENTS = [
  { a: [-90, 130], b: [90, 130] },
  { a: [-90, 40], b: [-90, 130], glass: true },
  { a: [90, 60], b: [90, 130] },
  { a: [10, 80], b: [40, 80] }, { a: [40, 80], b: [40, 100] }, { a: [40, 100], b: [10, 100] }, { a: [10, 100], b: [10, 80] },
];
export const FF_CAMS = [{ x: -30, y: 0, h: 90 }, { x: 30, y: -5, h: 84 }, { x: 70, y: 5, h: 100 }];
const FF_SC = 1.9;

/** One ray per image column, nearest hit. conf is an Illustrative confidence: lower at grazing angles, long range and on glass. */
export function castRays(cam, segments = FF_SEGMENTS, n = 21, fov = 70) {
  const hits = [];
  for (let k = 0; k < n; k++) {
    const a = ((cam.h - fov / 2 + (fov * k) / (n - 1)) * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)];
    let best = null;
    for (const s of segments) {
      const r = [s.b[0] - s.a[0], s.b[1] - s.a[1]], den = d[0] * r[1] - d[1] * r[0];
      if (Math.abs(den) < 1e-9) continue;
      const ox = s.a[0] - cam.x, oy = s.a[1] - cam.y;
      const t = (ox * r[1] - oy * r[0]) / den, u = (ox * d[1] - oy * d[0]) / den;
      if (t > 0.01 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, s, r };
    }
    if (!best) continue;
    const rl = Math.hypot(best.r[0], best.r[1]), cosInc = Math.abs((-d[0] * best.r[1] + d[1] * best.r[0]) / rl);
    const inc = deg(Math.acos(Math.min(1, cosInc)));
    const conf = Math.max(0.05, (1 - (inc / 90) * 0.7) * (1 - (Math.min(best.t, 300) / 300) * 0.5) * (best.s.glass ? 0.3 : 1));
    hits.push({ x: cam.x + d[0] * best.t, y: cam.y + d[1] * best.t, range: best.t, conf, glass: !!best.s.glass });
  }
  return hits;
}
/** World point in a camera's frame: r to the right, f forward. */
export function toFrame(p, cam) {
  const dx = p.x - cam.x, dy = p.y - cam.y, a = (cam.h * Math.PI) / 180;
  return { r: dx * Math.sin(a) - dy * Math.cos(a), f: dx * Math.cos(a) + dy * Math.sin(a) };
}

function mountFeedforward(root, { reducedMotion }) {
  const { svg, say, controls, label, fit } = scaffold(root, "Pointmaps of two images in a shared frame.");
  let step = 0, pair = "0,1", thr = 0, N = 8;
  const segs = h("g"), pointsG = h("g", { style: `${fade(reducedMotion)}opacity:1` }), camsG = h("g"), bottom = h("g");
  const msg = txt(280, 96, "No images, no pointmap", { anchor: "middle", size: 16, fill: INK, weight: 600 });
  msg.style.cssText += `;${fade(reducedMotion)}opacity:0`;
  svg.append(h("clipPath", { id: "b5-clip" }, h("rect", { x: 20, y: 30, width: 520, height: 284 })), frame(20, 30, 520, 284), segs, pointsG, camsG, msg, bottom);
  segs.setAttribute("clip-path", "url(#b5-clip)"); pointsG.setAttribute("clip-path", "url(#b5-clip)");
  const P = (p, a) => { const q = toFrame(p, a); return { x: 270 + q.r * FF_SC, y: 300 - q.f * FF_SC }; };

  const render = () => {
    fit(step >= 2 && step <= 4 ? 440 : 330);
    const [ia, ib] = pair.split(",").map(Number), A = FF_CAMS[ia], B = FF_CAMS[ib];
    const ha = castRays(A), hb = castRays(B), keep = (p) => p.conf >= thr / 100;
    const total = ha.length + hb.length, kept = ha.filter(keep).length + hb.filter(keep).length;
    label(`Pointmaps of images ${ia + 1} and ${ib + 1} in the frame of image ${ia + 1}. ${kept} of ${total} points pass the confidence filter.${step >= 5 ? " Without the images nothing remains to localize against." : ""}`);
    const fill = (c, hollow) => (hollow ? "var(--bg)" : c);
    put(segs,
      FF_SEGMENTS.map((s) => {
        const p = P({ x: s.a[0], y: s.a[1] }, A), q = P({ x: s.b[0], y: s.b[1] }, A);
        return ln(p.x, p.y, q.x, q.y, `stroke:${MUTED};stroke-width:1;stroke-dasharray:${s.glass ? "1 3" : "5 4"}`);
      }),
      txt(26, 252, "┄ scene, ··· glass", { fill: MUTED }));
    put(pointsG,
      ha.filter(keep).map((p) => { const q = P(p, A); return dot(q.x, q.y, 3.6, `fill:${fill(ACCENT, p.conf < 0.5)};stroke:${ACCENT};stroke-width:1.5;opacity:${(0.4 + 0.6 * p.conf).toFixed(2)}`); }),
      hb.filter(keep).map((p) => { const q = P(p, A); return h("rect", { x: q.x - 3.5, y: q.y - 3.5, width: 7, height: 7, style: `fill:${fill(INK, p.conf < 0.5)};stroke:${INK};stroke-width:1.5;opacity:${(0.4 + 0.6 * p.conf).toFixed(2)}` }); }));
    pointsG.style.opacity = step >= 5 ? "0.2" : "1";
    msg.style.opacity = step >= 5 ? "1" : "0";
    const bp = P(B, A);
    put(camsG,
      step >= 1 && ln(270, 300, bp.x, bp.y, `stroke:${INK};stroke-width:1;stroke-dasharray:3 3`),
      step >= 1 && txt((270 + bp.x) / 2, Math.min(300, bp.y) - 12, "relative pose", { anchor: "middle", fill: INK, halo: true }),
      camIcon(270, 300, 180, `fill:${INK}`), txt(256, 306, `image ${ia + 1}`, { anchor: "end", fill: INK }),
      camIcon(bp.x, bp.y, 180 - (B.h - A.h), `fill:${INK}`), txt(bp.x + 14, bp.y + 6, `image ${ib + 1}`, { fill: INK }),
      dot(30, 273, 3.6, `fill:${ACCENT};stroke:${ACCENT}`), txt(42, 278, `pointmap of image ${ia + 1}`, { fill: INK }),
      h("rect", { x: 26.5, y: 290.5, width: 7, height: 7, style: `fill:${INK};stroke:${INK}` }), txt(42, 298, `pointmap of image ${ib + 1}`, { fill: INK }),
      txt(250, 252, "hollow: low confidence"));
    const xN = (v) => 60 + ((v - 2) / 38) * 460;
    put(bottom,
      step === 2 && [
        txt(20, 336, "VCRE AUC on the Map-free test set, percent", { fill: INK, weight: 600 }),
        bar(20, 130, 348, 93 * 3.0, "MASt3R", "over 93", true), bar(20, 130, 372, 63.4 * 3.0, "LoFTR + KBR", "63.4"),
        txt(20, 420, "VGGT reconstructs its input images in under one second."),
      ],
      (step === 3 || step === 4) && [
        h("line", { x1: 60, y1: 415, x2: 520, y2: 415, style: `stroke:${LINE}` }),
        txt(290, 432, step === 3 ? "images in one pass" : "images in the set", { anchor: "middle" }),
        step === 3 && [
          ln(xN(24), 330, xN(24), 415, `stroke:${MUTED};stroke-dasharray:4 4`), txt(xN(24) - 6, 346, "GPU limit", { anchor: "end" }),
          h("polyline", { points: Array.from({ length: 39 }, (_, i) => `${xN(i + 2)},${415 - ((i + 2) / 40) * 85}`).join(" "), style: `fill:none;stroke:${INK};stroke-width:2` }),
          dot(xN(N), 415 - (N / 40) * 85, 6, `fill:${N > 24 ? BAD : ACCENT};stroke:${INK};stroke-width:1.5`),
          txt(60, 334, `${N} images: ${N > 24 ? "out of memory" : "fits in memory"}`, { fill: N > 24 ? BAD : INK, weight: 600 }),
        ],
        step === 4 && [
          h("polyline", { points: Array.from({ length: 39 }, (_, i) => `${xN(i + 2)},${415 - (pairCount(i + 2) / 780) * 85}`).join(" "), style: `fill:none;stroke:${INK};stroke-width:2` }),
          dot(xN(N), 415 - (pairCount(N) / 780) * 85, 6, `fill:${ACCENT};stroke:${INK};stroke-width:1.5`),
          txt(60, 334, `${N} images: up to ${pairCount(N)} pairs`, { fill: INK, weight: 600 }),
        ],
      ]);
  };

  const pChips = chips("Image pair", [["0,1", "Images 1 and 2"], ["0,2", "Images 1 and 3"], ["1,2", "Images 2 and 3"]], pair, (v) => { pair = v; render(); });
  const tField = slider("b5-conf", "Confidence filter", { min: 0, max: 90, step: 5, value: thr }, (v) => { thr = v; render(); }, pct);
  const nField = slider("b5-images", "Images in the set", { min: 2, max: 40, step: 1, value: N }, (v) => { N = v; render(); });
  controls.append(pChips, tField, nField);

  const NOTES = [
    [],
    [["Published research", "DUSt3R regresses a pointmap per image with no calibration or poses; pose is read from the maps."]],
    [["Published research", "MASt3R: over 93 percent VCRE AUC on Map-free; the next best published is 63.4. VGGT: under 1 s."]],
    [["Niantic says", "On its large benchmark no other feed-forward model ran; all ran out of memory. The GPU limit is a teaching number."]],
    [["Illustrative", "Pairs are exact, N(N-1)/2. Glass and grazing views get low confidence, so filter on it."]],
    [],
  ];
  const apply = (i) => { step = i; setSlider(tField, i === 4 ? 40 : 0); setSlider(nField, i === 3 ? 30 : i === 4 ? 12 : 8); note(say, NOTES[i]); render(); };
  apply(0);
  return { setStep: apply };
}

// ================================================================ B6  scene agnostic, map free
export const MAPFREE_AZIMUTH = 35, QUERY_YAW = 25;
/** Query position in meters in the reference frame, y forward. */
export const queryPose = (d, azimuth = MAPFREE_AZIMUTH) => ({ x: d * Math.sin((azimuth * Math.PI) / 180), y: d * Math.cos((azimuth * Math.PI) / 180) });
export const scaledPose = (t, scalePct) => ({ x: t.x * (1 + scalePct / 100), y: t.y * (1 + scalePct / 100) });
/** Translation error from a pure scale error: distance times the relative scale error. */
export const scaleErrorM = (d, scalePct) => (d * Math.abs(scalePct)) / 100;

function mountScale(root) {
  const { svg, say, controls, label } = scaffold(root, "Top view of a reference image and a query pose.");
  let step = 0, scalePct = 30, d = 5;
  const REF = { x: 120, y: 285 };
  const world = h("g"), bottom = h("g");
  svg.append(frame(20, 30, 520, 272), world, bottom);

  const render = () => {
    const k = 250 / (2 * d), t = queryPose(d), e = scaledPose(t, scalePct), err = scaleErrorM(d, scalePct);
    const tp = { x: REF.x + t.x * k, y: REF.y - t.y * k }, ep = { x: REF.x + e.x * k, y: REF.y - e.y * k };
    label(`Reference image at the origin. The query is ${d} m away. With a ${scalePct} percent scale error its estimated position is off by ${err.toFixed(2)} m.`);
    put(world,
      ln(24, 292, 24 + k, 292, `stroke:${INK};stroke-width:2`), txt(24 + k + 6, 296, "1 m"),
      ln(REF.x, REF.y, tp.x, tp.y, `stroke:${LINE};stroke-dasharray:2 4`),
      (step === 1 || step === 4) && Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 2 * Math.PI, x = REF.x + 28 * Math.sin(a), y = REF.y - 28 * Math.cos(a);
        return camIcon(x, y, 180 - deg(a), `fill:${MUTED}`, 0.6);
      }),
      (step === 1 || step === 4) && txt(REF.x + 44, REF.y - 34, "10 mapping images, known poses", { fill: MUTED }),
      err > 0.05 && ln(tp.x, tp.y, ep.x, ep.y, `stroke:${BAD};stroke-width:2`),
      camIcon(ep.x, ep.y, 180 + QUERY_YAW, `fill:none;stroke:${INK};stroke-width:1.5;stroke-dasharray:3 2`),
      txt(ep.x + 14, ep.y - 10, "estimated", { fill: INK }),
      camIcon(tp.x, tp.y, 180 + QUERY_YAW, `fill:${INK}`), txt(tp.x + 14, tp.y + 18, "true query pose", { fill: INK, weight: 600 }),
      camIcon(REF.x, REF.y, 180, `fill:${ACCENT};stroke:${INK}`), txt(REF.x + (step === 1 || step === 4 ? 40 : 14), REF.y - 4, "reference image", { fill: INK, weight: 600 }),
      txt(530, 112, "translation error", { anchor: "end", fill: INK }),
      txt(530, 148, `${err.toFixed(2)} m`, { anchor: "end", fill: err > 0.05 ? BAD : INK, weight: 600, size: 32 }),
      txt(530, 172, `${scalePct > 0 ? "+" : ""}${scalePct}% scale on ${d} m`, { anchor: "end" }));
    put(bottom,
      step === 0 && [
        txt(20, 340, "relative pose: rotation and translation", { fill: INK }), txt(20, 362, "metric scale comes from the model, there is no map", { fill: INK }),
        txt(20, 384, "plus a confidence the caller can trust", { fill: INK }),
      ],
      step === 1 && [
        box(20, 330, 112, 54, ["map features", "plus rays"]), arrow(144, 361), box(156, 330, 112, 54, ["transformer,", "cross attention"]),
        arrow(280, 361), box(292, 330, 112, 54, ["query 3D", "coordinates"]), arrow(416, 361), box(428, 330, 112, 54, ["PnP", "pose"]),
        txt(20, 410, "fixed budget: N = 3,000 features, so query cost stays flat"),
      ],
      step === 2 && [
        bar(20, 140, 322, (300 / 1500) * 300, "ACE", "5 min"), bar(20, 140, 346, (1500 / 1500) * 300, "GLACE", "25 min"), bar(20, 140, 370, 0, "FastForward", "seconds", true),
        txt(20, 410, "storage: ACE 4 MB, GLACE 9 MB. FastForward keeps images and descriptors."),
      ],
      step === 3 && [
        bar(20, 130, 330, (0.37 / 0.4) * 300, "MASt3R", "0.37 m"), bar(20, 130, 354, (0.29 / 0.4) * 300, "Vega, 1 image", "0.29 m", true),
        bar(20, 130, 378, (0.23 / 0.4) * 300, "Vega, 9 frames", "0.23 m", true),
        txt(20, 418, "MASt3R is the Ess.Mat + D.Scale entry on the Map-free leaderboard."),
      ],
      step === 4 && [
        box(20, 330, 150, 54, ["normalise scale", "by mapping cameras"]), arrow(190, 361), box(210, 330, 150, 54, ["predict query", "coordinates"]),
        arrow(380, 361), box(400, 330, 140, 54, ["multiply back", "to metric"]),
        txt(20, 410, "track scale error apart from shape error"),
      ],
      step >= 5 && [
        txt(140, 330, "Map-free task", { fill: INK, weight: 600 }), txt(330, 330, "FastForward", { fill: INK, weight: 600 }),
        txt(20, 358, "Mapping images"), txt(140, 358, "1 reference image", { fill: INK }), txt(330, 358, "10 to 20, with poses", { fill: INK }),
        txt(20, 384, "Retrieval index"), txt(140, 384, "not needed", { fill: INK }), txt(330, 384, "top 20 at query time", { fill: INK }),
        txt(20, 410, "Map lives in"), txt(140, 410, "one image", { fill: INK }), txt(330, 410, "the inputs, not weights", { fill: INK }),
      ]);
  };

  const sField = slider("b6-scale", "Scale error", { min: -50, max: 100, step: 5, value: scalePct }, (v) => { scalePct = v; render(); }, (v) => `${v > 0 ? "+" : ""}${v}%`);
  const dChips = chips("Query distance", [["2", "2 m"], ["5", "5 m"], ["10", "10 m"]], String(d), (v) => { d = Number(v); render(); });
  controls.append(sField, dChips);

  const NOTES = [
    [["Published research", "Map-free (ECCV 2022): 655 places, one reference image each, metric poses."]],
    [["Published research", "FastForward: 20 mapping images outdoors, 10 indoors, 20 percent of features sampled."]],
    [["Published research", "FastForward paper, Wayspots: ACE 5 min, GLACE 25 min, FastForward seconds. Bars are linear."]],
    [["Niantic says", "Vega ranks first on Map-free at 0.29 m, ahead of MASt3R at 0.37 m; a 9 frame burst gets 0.23 m."]],
    [["Published research", "FastForward normalises scale from the mapping cameras, then multiplies back to metric."]],
    [["Inferred", "Vega may go further by compiling the map so mapping images are unneeded. Architecture unpublished."]],
  ];
  const STEP_SCALE = [30, 0, 0, 0, 30, 0];
  const apply = (i) => { step = i; setSlider(sField, STEP_SCALE[i]); note(say, NOTES[i]); render(); };
  apply(0);
  return { setStep: apply };
}

// ================================================================ B7  Large Geospatial Model
export const MILESTONES = [
  { id: "points", label: "Point clouds", year: "earlier", t: 2014.2, ev: "Published research", text: "COLMAP style structure from motion builds sparse point cloud maps: 3D points plus descriptors." },
  { id: "posenet", label: "PoseNet", year: "2015", t: 2015, ev: "Published research", text: "PoseNet regresses a pose from one image in about 5 ms." },
  { id: "sattler", label: "Sattler", year: "2019", t: 2019, ev: "Published research", text: "Sattler et al. show pose regression behaves like image retrieval, not 3D geometry." },
  { id: "mapfree", label: "Map-free", year: "2022", t: 2022, ev: "Niantic says", text: "Niantic's benchmark: 655 places, one reference image each, metric poses." },
  { id: "ace", label: "ACE", year: "2023", t: 2023, ev: "Published research", text: "ACE trains a small per scene head in about 5 minutes into a 4 MB map." },
  { id: "lgm", label: "LGM post", year: "Nov 2024", t: 2024.85, ev: "Niantic says", text: "Niantic describes the Large Geospatial Model: 50 million networks, 150 trillion parameters in total." },
  { id: "ff", label: "FastForward", year: "2026", t: 2026.3, ev: "Published research", text: "FastForward needs no per scene training; a fixed feature budget sets the query cost." },
  { id: "vega", label: "Vega", year: "Dec 2026", t: 2026.95, ev: "Niantic says", text: "Vega is a foundation model trained across hundreds of thousands of places; maps compile in seconds." },
];
export const foldPosition = (home, centre, t) => ({ x: home.x + (centre.x - home.x) * t, y: home.y + (centre.y - home.y) * t });
export const avgParams = (total, n) => total / n;

function mountLgm(root, { reducedMotion }) {
  const { svg, say, controls, label, fit } = scaffold(root, "Many local networks folding into one shared model.");
  let step = 0, fold = 0, ms = 5;
  const CENTRE = { x: 280, y: 130 };
  const tiles = Array.from({ length: 32 }, (_, i) => ({ x: 56 + (i % 8) * 64, y: 56 + Math.floor(i / 8) * 50 }));
  const tr = fade(reducedMotion);
  const tileEls = tiles.map((p) => h("circle", { cx: p.x, cy: p.y, r: 8, style: `${tr}fill:var(--surface);stroke:${INK};stroke-width:1.5` }));
  const nodeEl = h("circle", { cx: CENTRE.x, cy: CENTRE.y, r: 12, style: `fill:var(--accent-soft);stroke:${ACCENT};stroke-width:2` });
  const nodeText = txt(CENTRE.x, CENTRE.y + 4, "one model", { anchor: "middle", fill: INK, weight: 600 });
  const caption = txt(20, 22, "each circle: a block of local networks (Illustrative)");
  const extra = h("g"), line = h("g"), miles = h("div", { class: "small", style: "min-height:2.6em;margin-top:6px" });
  svg.append(caption, ...tileEls, nodeEl, nodeText, extra, line);
  root.insertBefore(miles, controls);

  const X = (t) => 80 + ((t - 2015) / 12) * 440, MX = (m) => (m.id === "points" ? 62 : X(m.t));
  const render = () => {
    fit(400);
    const f = fold / 100;
    tileEls.forEach((el, i) => {
      const p = foldPosition(tiles[i], CENTRE, f);
      el.style.transform = `translate(${p.x - tiles[i].x}px,${p.y - tiles[i].y}px)`;
      el.style.opacity = String(1 - 0.85 * f);
    });
    nodeEl.setAttribute("r", String(12 + f * 38));
    nodeText.style.cssText = `${tr}opacity:${f >= 0.7 ? 1 : 0};font-size:14.5px;fill:var(--ink);font-weight:600`;
    caption.style.opacity = String(1 - f);
    label(`${fold} percent of the local networks folded into one shared model. Timeline milestone: ${MILESTONES[ms].label}, ${MILESTONES[ms].year}.`);
    put(extra,
      step === 2 && txt(280, 248, "50 million networks over about 1 million locations: roughly 50 per location", { anchor: "middle", fill: INK, weight: 600 }),
      step === 5 && txt(280, 248, `150 trillion parameters over 50 million networks: about ${avgParams(150e12, 50e6) / 1e6} million each`, { anchor: "middle", fill: INK, weight: 600 }));
    put(line,
      ln(24, 345, 536, 345, `stroke:${LINE};stroke-width:2`),
      MILESTONES.map((m, i) => {
        const x = MX(m), up = i % 2 === 0, on = i === ms, ty = up ? 304 : 374;
        return h("g", {},
          dot(x, 345, on ? 8 : 5, on ? `fill:${ACCENT};stroke:${INK};stroke-width:2` : `fill:var(--surface);stroke:${MUTED};stroke-width:1.5`),
          txt(x, ty, m.label, { anchor: "middle", fill: on ? INK : MUTED, weight: on ? 600 : undefined }),
          txt(x, ty + 19, m.year, { anchor: "middle" }));
      }));
    const m = MILESTONES[ms];
    put(miles, evidence(m.ev), " ", `${m.year}: ${m.text}`);
  };

  const fField = slider("b7-fold", "Fold local networks into one", { min: 0, max: 100, step: 1, value: fold }, (v) => { fold = v; render(); }, pct);
  const SHORT = { points: "Early", lgm: "2024", ff: "2026", vega: "Vega" }; // the readout column is too narrow for full labels
  const mField = slider("b7-milestone", "Timeline milestone", { min: 0, max: MILESTONES.length - 1, step: 1, value: ms }, (v) => { ms = v; render(); }, (v) => SHORT[MILESTONES[v].id] ?? MILESTONES[v].year);
  controls.append(fField, mField);

  const STEP_FOLD = [0, 35, 0, 100, 60, 0], STEP_MS = [5, 5, 5, 7, 4, 5];
  const NOTES = [
    [["Niantic says", "In 2024 VPS had over 50 million local networks, 150 trillion parameters, over a million locations."]],
    [["Niantic says", "A local model only fits views it has seen. The LGM idea: distill what places share."]],
    [["Illustrative", "Naive arithmetic on Niantic's 2024 counts: about 50 networks per location."]],
    [["Niantic says", "Vega trains on hundreds of millions of images; each map stores only what is unique to its place."]],
    [],
    [["Illustrative", "Division of the 2024 totals: large came from many local networks, not one huge one."]],
  ];
  const apply = (i) => { step = i; setSlider(fField, STEP_FOLD[i]); setSlider(mField, STEP_MS[i]); note(say, NOTES[i]); miles.style.display = i === 4 ? "" : "none"; render(); };
  apply(0);
  return { setStep: apply };
}

// ================================================================ registry
export default [
  {
    lesson: "b-sfm-maps",
    title: "Adding images grows a sparse map, but a query from behind finds nothing to match",
    caption: "Illustrative top view. Slide the image count to see points, pairs and bytes grow, then look from behind the building.",
    steps: [
      "Cameras around a building match features and triangulate a sparse point cloud. A dot turns solid once two images see it.",
      "Every added image adds points and also pairs to match. A rebuild needs to know exactly what this map costs to build and store.",
      "Each image adds points, bytes and hours. The ACE paper lists about 1.5 hours and hundreds of MB to GB for classical maps.",
      "Niantic calls these maps interpretable but expensive to compute and bulky to store.",
      "Do not match all pairs. Pick neighbors by capture order, GPS or retrieval, so pairs grow with N and not with N squared.",
      "Trap: a query from behind sees none of the mapped points, and a better matcher cannot match points that were never triangulated.",
    ],
    mount: mountSfm,
  },
  {
    lesson: "b-retrieval",
    title: "Retrieval shortlists images, and the shortlist caps everything after it",
    caption: "Illustrative. Each point is one image's global descriptor. Change k and the query to see when the true place makes the shortlist.",
    steps: [
      "Each mapping image becomes one point in descriptor space. The k nearest points to the query form the shortlist.",
      "Matching and PnP only see the shortlist, so recall at k caps the whole system. Diamonds mark the query's true place.",
      "hloc uses a top 50 shortlist on Aachen. Every extra image is another matching job, and all descriptors stay in memory.",
      "Niantic says other fast methods keep the whole image corpus for retrieval. Vega compiles a neural map and drops the images.",
      "Geometric verification counts inliers per candidate and rejects a wrong place that looks similar before it corrupts the pose.",
      "Trap: retrieval is not localization. A wrong place ranked first is harmless only if the true place is still in the top k.",
    ],
    mount: mountRetrieval,
  },
  {
    lesson: "b-apr",
    title: "Pose regression interpolates between training views",
    caption: "Illustrative toy regressor. Outputs stay near training poses, so error grows with the distance from them.",
    steps: [
      "An image goes in and a pose comes out. The network is the map, trained on views with known poses.",
      "Outputs land near training poses. Slide the queries away from the path and the error grows with the distance.",
      "On Cambridge Landmarks the ACE paper lists PoseNet17 at 267 cm and ACE at 25 cm, with a day against minutes of training.",
      "Sattler et al. find pose regression behaves like retrieval. A regressor always answers, even far from every training view.",
      "Insider check: bin queries by distance to the nearest training pose. If the regressor barely beats retrieval, it learned no geometry.",
      "Trap: end to end is not better by default. Hide the poses and the outputs still trace the training path.",
    ],
    mount: mountApr,
  },
  {
    lesson: "b-scr",
    title: "Scene coordinates turn the network into a map, and ACE trains it in minutes",
    caption: "Illustrative scene. Color encodes the predicted XYZ, and wrong predictions are marked with a cross as well as a color.",
    steps: [
      "A network predicts a 3D scene coordinate for every image patch. Here x, y and z are shown as red, green and blue.",
      "ACE splits the network: a frozen backbone shared by all scenes plus a small per scene head that holds the map.",
      "ACE paper: 5 minutes and a 4 MB map per scene on 7-Scenes, where DSAC* needs 15 hours and 28 MB.",
      "Niantic says ACE is the ancestor of Vega's neural map. Vega is one model trained across hundreds of thousands of places.",
      "The head trains with a reprojection loss whose threshold tightens from 50 px to 1 px, a curriculum, instead of end to end RANSAC.",
      "Trap: the head learns one scene. A view the mapping data never showed gets unconstrained coordinates and no consistent pose.",
    ],
    mount: mountScr,
  },
  {
    lesson: "b-feedforward-3d",
    title: "Feed-forward models read geometry from images in one pass",
    caption: "Illustrative top view. Two images give two pointmaps in the first camera's frame; confidence values are teaching numbers.",
    steps: [
      "A pointmap gives every pixel a 3D point. Two images give two pointmaps in the first image's frame, with no calibration.",
      "Relative pose and matches can be read from the pointmaps. These models are the nearest published cousins of what Vega describes.",
      "On Map-free, MASt3R reports over 93 percent VCRE AUC. VGGT reconstructs its input images in under one second.",
      "Niantic says earlier feed-forward models ran out of memory on its large scale benchmark. Memory grows with the image count.",
      "Pairwise models need up to N(N-1)/2 pairs. Filter by confidence, since glass and grazing views are confidently wrong.",
      "Trap: a pointmap model is not a map. It reconstructs the images you give it, and without them nothing remains.",
    ],
    mount: mountFeedforward,
  },
  {
    lesson: "b-scene-agnostic",
    title: "Scene-agnostic localizers need no per scene training, but metric scale still has to come from somewhere",
    caption: "Illustrative top view. Slide the scale error and the query distance to see how scale turns into meters of error.",
    steps: [
      "Map-free relocalization gives one reference image and asks for the query's metric pose relative to it.",
      "FastForward adds a real map: 10 to 20 mapping images with known poses feed a pretrained network, with no per scene training.",
      "On Wayspots ACE trains for 5 minutes and GLACE for 25. FastForward prepares maps in seconds from a fixed feature budget.",
      "Niantic says Vega ranks first on Map-free at 0.29 m against 0.37 m, and a 9 frame query reaches 0.23 m.",
      "Normalise scene scale from the mapping cameras, predict, then multiply back to metric. Track scale error apart from shape.",
      "Trap: scene-agnostic is not map-free. FastForward still needs mapping images, their poses and a retrieval index.",
    ],
    mount: mountScale,
  },
  {
    lesson: "b-lgm",
    title: "A million local models fold into one shared model",
    caption: "Illustrative layout. Counts come from Niantic's 2024 post; slide to fold the local networks and step through the timeline.",
    steps: [
      "Niantic's VPS held tens of millions of local networks, one ACE style map per place. Each circle stands for a block of them.",
      "Fold them into one model. A local network only positions views it has seen, so the plan was to share what places have in common.",
      "Arithmetic: 50 million networks over about a million locations is roughly 50 per place, so several networks can serve one place.",
      "Vega is a foundation model trained across hundreds of thousands of places. Each map keeps only what is unique to its location.",
      "Evaluate on the failure the model should fix: viewpoints and times far from the mapping data. Keep the per scene system as baseline.",
      "Trap: large did not mean one huge network. 150 trillion parameters over 50 million networks is about 3 million each.",
    ],
    mount: mountLgm,
  },
];
