// Chapter A figures: one scroll driven, interactive figure per lesson. See figures/CONTRACT.md.
// Pure geometry first (Node testable, no DOM at import), figures after. DOM only inside mount().

import { h, put, slider, chips, evidence, clampStep } from "./ui.mjs";
import {
  mulberry32, applyModel, fitRigid2D, residual, modelError, makeScene, ransac, ransacIterations,
  renderViews, scaleWorld, maxPixelDiff, unitBaseline, metricTranslation, depthFromSize,
} from "../labs/a-geometry.mjs";

export const labPlacement = { "a-ransac": "a-pnp-ransac", "a-scale": "a-scale-ambiguity" };

// ---------- pure helpers shared by the figures ----------

/** Greedy word wrap to at most `max` characters per line. */
export function wrapLines(s, max) {
  const out = [];
  let cur = "";
  for (const w of String(s).split(/\s+/).filter(Boolean)) {
    if (cur && cur.length + 1 + w.length > max) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) out.push(cur);
  return out;
}

// ---------- 1. what is localization: plaza geometry ----------

export const PLAZA = {
  // x east, y north, meters. Yaw is degrees clockwise from north.
  landmarks: [
    { id: "lion", label: "Stone lion", p: [-8, 6] },
    { id: "fountain", label: "Fountain", p: [0, -1] },
    { id: "steps", label: "Steps", p: [13, 7] },
    { id: "lamp", label: "Lamp", p: [-13, -9] },
    { id: "tree", label: "Tree", p: [9, -11] },
  ],
  mapCams: [
    { p: [-16, -12], yaw: 40 }, { p: [-4, -15], yaw: 10 }, { p: [10, -14], yaw: -30 }, { p: [17, -2], yaw: -80 },
    { p: [14, 12], yaw: -140 }, { p: [2, 15], yaw: 180 }, { p: [-12, 12], yaw: 130 }, { p: [-17, 2], yaw: 70 },
  ],
  gps: { center: [5, -7], radiusM: 15 },
  fov: 90,
  range: 22,
};

const angDiff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;

/** Can a camera at cam.p with heading cam.yaw see the world point p? */
export function sees(cam, p, fov = PLAZA.fov, range = PLAZA.range) {
  const dx = p[0] - cam.p[0], dy = p[1] - cam.p[1];
  const d = Math.hypot(dx, dy);
  if (d === 0 || d > range) return false;
  return Math.abs(angDiff((Math.atan2(dx, dy) * 180) / Math.PI, cam.yaw)) <= fov / 2;
}

/** The landmarks the query sees, and the status a result record would carry. */
export function localize(query, landmarks = PLAZA.landmarks) {
  const seen = landmarks.filter((l) => sees(query, l.p));
  return { seen, status: seen.length >= 3 ? "ok" : seen.length > 0 ? "low confidence" : "failed" };
}

/** Indices of the k mapping cameras closest to the query in position and heading (0.1 m per degree). */
export function retrieve(query, cams = PLAZA.mapCams, k = 3) {
  const score = (c) => Math.hypot(c.p[0] - query.p[0], c.p[1] - query.p[1]) + 0.1 * Math.abs(angDiff(c.yaw, query.yaw));
  return cams.map((c, i) => [i, score(c)]).sort((a, b) => a[1] - b[1]).slice(0, k).map(([i]) => i);
}

/** Triangle (apex, left corner, right corner) of a camera's field of view, in meters. */
export function frustumPoints(cam, len, fov = PLAZA.fov) {
  const corner = (d) => {
    const a = ((cam.yaw + d) * Math.PI) / 180;
    return [cam.p[0] + len * Math.sin(a), cam.p[1] + len * Math.cos(a)];
  };
  return [cam.p, corner(-fov / 2), corner(fov / 2)];
}

// ---------- 2. camera model ----------

const IMG_W = 4032, IMG_H = 3024, CX = IMG_W / 2, CY = IMG_H / 2;

/** Pinhole: pixel column of a point X meters sideways and Z meters ahead. */
export const projectU = (f, X, Z, cx = CX) => (f * X) / Z + cx;

/** Horizontal field of view in degrees for an image w pixels wide. */
export const hfovDeg = (f, w = IMG_W) => (2 * Math.atan(w / (2 * f)) * 180) / Math.PI;

/** Angle between the rays a pixel back projects to under the true focal length and a wrong guess. */
export const rayAngleErrorDeg = (u, f, fGuess, cx = CX) =>
  (Math.abs(Math.atan((u - cx) / f) - Math.atan((u - cx) / fGuess)) * 180) / Math.PI;

/** Resizing an image by k scales fx, fy, cx and cy by k. Distortion coefficients do not change. */
export const scaleK = (K, k) => ({ fx: K.fx * k, fy: K.fy * k, cx: K.cx * k, cy: K.cy * k });

// ---------- 3. poses ----------

const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const mul3 = (A, v) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);

/** Rotation about the vertical y axis by deg degrees. */
export function rotY(deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
}

/** World to camera transform {R, t} for a camera centered at C turned by yawDeg: t = -R C. */
export function worldToCamera(C, yawDeg) {
  const R = rotY(yawDeg);
  return { R, t: mul3(R, C).map((v) => -v) };
}

/** Inverse of {R, t}: rotation R^T, translation -R^T t. */
export function invertRigid({ R, t }) {
  const Rt = R[0].map((_, j) => R.map((row) => row[j]));
  return { R: Rt, t: mul3(Rt, t).map((v) => -v) };
}

/** Camera center in the world for a world to camera transform: C = -R^T t. */
export const cameraCenter = (T) => invertRigid(T).t;

/** 4x4 homogeneous matrix [R t; 0 1]. */
export const homogeneous = ({ R, t }) => [...R.map((r, i) => [...r, t[i]]), [0, 0, 0, 1]];

export function matMul(A, B) {
  return A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0)));
}

/** How far the stored translation t sits from the true camera center: the classic reading bug. */
export const confusedOffset = (C, yawDeg) => Math.hypot(...worldToCamera(C, yawDeg).t.map((v, i) => v - C[i]));

export function det3(M) {
  return (
    M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
    M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
    M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  );
}

/** det of the entry by entry average of the identity and a yaw rotation: 1 only when yaw is 0. */
export const averageRotationDet = (yawDeg) => det3(rotY(yawDeg).map((r, i) => r.map((v, j) => (v + I3[i][j]) / 2)));

// ---------- 4. RANSAC trace ----------

/**
 * Per iteration record of the same sampling loop ransac() runs (same seed, same draws):
 * the sampled pair, its model, which matches agree, and the best count so far.
 */
export function ransacTrace(scene, { iterations = 64, threshold = 0.05, seed = 7 } = {}) {
  const { src, dst } = scene, n = src.length, rng = mulberry32(seed);
  const trace = [];
  let best = -1, bestAt = -1;
  for (let it = 0; it < iterations; it++) {
    const i = Math.floor(rng() * n);
    let j = Math.floor(rng() * (n - 1));
    if (j >= i) j++;
    const model = fitRigid2D([src[i], src[j]], [dst[i], dst[j]]);
    const mask = model ? src.map((p, k) => residual(model, p, dst[k]) < threshold) : src.map(() => false);
    const count = mask.filter(Boolean).length;
    if (model && count > best) { best = count; bestAt = it; }
    trace.push({ i, j, model, mask, count, best, bestAt });
  }
  return trace;
}

// ---------- 5. scale ambiguity ----------

export const BASE_POINTS = [[-3.5, -1, 10], [-1.5, 1, 9], [0.5, -1.5, 12], [2, 0.5, 9.5], [3.5, 1.2, 12.5], [-2.5, 1.4, 12], [0, 0.2, 10.5], [1, -0.8, 9]];
export const BASE_CAMS = [{ c: [0, 0, 0], yaw: 0 }, { c: [2, 0, 0.3], yaw: -0.1 }];
export const VIEW_INTR = { f: 200, cx: 160, cy: 120 };

/** Largest pixel difference between the base world and the same world scaled by s. Zero up to rounding. */
export function scaleViewDiff(s) {
  const w = scaleWorld(BASE_POINTS, BASE_CAMS, s);
  return maxPixelDiff(renderViews(BASE_POINTS, BASE_CAMS, VIEW_INTR), renderViews(w.points, w.cams, VIEW_INTR));
}

/** The lesson's statue: true height 2 m at 6 m, focal 2933 px, against a size prior guessH. */
export function statueExample(guessH, trueH = 2, trueZ = 6, f = 2933) {
  const pixels = (f * trueH) / trueZ;
  return { pixels, depthTrue: depthFromSize(f, trueH, pixels), depthGuess: depthFromSize(f, guessH, pixels), factor: guessH / trueH };
}

// ---------- 6. metrics ----------

// Illustrative error groups from the lesson's example: count, translation error (m), rotation error (degrees).
export const ERR_GROUPS = [
  { n: 800, t: 0.04, r: 0.6, label: "800 at about 4 cm" },
  { n: 100, t: 0.2, r: 1.2, label: "100 at about 20 cm" },
  { n: 60, t: 1.5, r: 4, label: "60 at about 1.5 m" },
  { n: 40, t: 30, r: 40, label: "40 at about 30 m" },
];

/** 1,000 invented queries: each group's errors spread 0.75 to 1.2 times its base value. */
export function makeErrors(seed = 11) {
  const rng = mulberry32(seed);
  const jitter = () => 0.75 + 0.45 * rng();
  const trans = [], rot = [], group = [];
  ERR_GROUPS.forEach((g, gi) => {
    for (let k = 0; k < g.n; k++) { trans.push(g.t * jitter()); rot.push(g.r * jitter()); group.push(gi); }
  });
  return { trans, rot, group };
}

/** Share of queries with BOTH errors strictly below the limits. */
export function recallAt({ trans, rot }, tMeters, rDeg) {
  let ok = 0;
  for (let i = 0; i < trans.length; i++) if (trans[i] < tMeters && rot[i] < rDeg) ok++;
  return ok / trans.length;
}

const sorted = (xs) => [...xs].sort((a, b) => a - b);
export const median = (xs) => { const s = sorted(xs), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Nearest rank percentile, p in (0, 1]. */
export const percentile = (xs, p) => { const s = sorted(xs); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };

// ---------- drawing helpers (DOM, used only inside mount) ----------

const INK = "var(--ink)", MUTED = "var(--muted)", LINE = "var(--line)", ACC = "var(--accent)", ASOFT = "var(--accent-soft)", BAD = "var(--bad)", GOOD = "var(--good)", SURF = "var(--surface)";
const minus = (s) => s.replace("-", "\u2212");
/** Fixed decimals with a real minus sign and no negative zero. */
const fx = (v, d = 1) => minus((Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d));

const dashStyle = (o) => (o.dash ? `stroke-dasharray:${o.dash};` : "");
const text = (x, y, s, o = {}) =>
  h("text", { x, y, style: `font-size:${o.size ?? 14}px;fill:${o.fill ?? INK};text-anchor:${o.anchor ?? "start"};font-weight:${o.weight ?? 400};${o.mono ? "font-family:var(--mono);" : ""}` }, s);
const line = (x1, y1, x2, y2, o = {}) =>
  h("line", { x1, y1, x2, y2, style: `stroke:${o.stroke ?? INK};stroke-width:${o.w ?? 1.5};${dashStyle(o)}${o.op != null ? `opacity:${o.op};` : ""}` });
const circle = (cx, cy, r, o = {}) =>
  h("circle", { cx, cy, r, style: `fill:${o.fill ?? "none"};stroke:${o.stroke ?? "none"};stroke-width:${o.w ?? 1.5};${dashStyle(o)}${o.op != null ? `opacity:${o.op};` : ""}` });
const rect = (x, y, w, hh, o = {}) =>
  h("rect", { x, y, width: w, height: hh, rx: o.rx ?? 0, style: `fill:${o.fill ?? "none"};stroke:${o.stroke ?? "none"};stroke-width:${o.w ?? 1.5};${dashStyle(o)}${o.op != null ? `opacity:${o.op};` : ""}` });
const poly = (pts, o = {}) =>
  h("polygon", { points: pts.map((p) => p.join(",")).join(" "), style: `fill:${o.fill ?? "none"};stroke:${o.stroke ?? "none"};stroke-width:${o.w ?? 1.5};${dashStyle(o)}${o.op != null ? `opacity:${o.op};` : ""}` });
const cross = (x, y, r, o = {}) => h("g", {}, line(x - r, y - r, x + r, y + r, o), line(x - r, y + r, x + r, y - r, o));
function arrow(x1, y1, x2, y2, o = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1), s = o.head ?? 7;
  const head = [[x2, y2], [x2 - s * Math.cos(a - 0.4), y2 - s * Math.sin(a - 0.4)], [x2 - s * Math.cos(a + 0.4), y2 - s * Math.sin(a + 0.4)]];
  return h("g", {}, line(x1, y1, x2 - s * 0.6 * Math.cos(a), y2 - s * 0.6 * Math.sin(a), o), poly(head, { fill: o.stroke ?? INK }));
}
/** Word wrapped text block. items: string | {t, weight, fill, mono}. Returns the group. */
function block(x, y, items, max, size = 14) {
  const g = h("g");
  let yy = y;
  for (const it of items) {
    const o = typeof it === "string" ? { t: it } : it;
    for (const ln of wrapLines(o.t, max)) { g.append(text(x, yy, ln, { size, weight: o.weight, fill: o.fill, mono: o.mono })); yy += size + 5; }
    yy += 3;
  }
  return g;
}

/** An SVG that holds opacity transitions for its layers, plus the note and controls rows under it. */
function frame(root, H, reducedMotion) {
  const svg = h("svg", { viewBox: `0 0 560 ${H}`, role: "img", "aria-label": "", style: "width:100%;height:auto;max-height:100%;display:block" });
  const note = h("div", { class: "small muted", style: "min-height:2.6em;margin-top:8px" });
  const controls = h("div", { class: "fig-controls" });
  put(root, svg, note, controls);
  const layer = () => svg.appendChild(h("g", { style: `transition:${reducedMotion ? "none" : "opacity 500ms var(--ease)"}` }));
  return { svg, note, controls, layer };
}
const vis = (g, on) => { g.style.opacity = on ? "1" : "0"; };
const setNote = (note, label, s) => put(note, evidence(label), " ", s);
function setSlider(field, v, fmt = String) {
  field.querySelector("input").value = v;
  field.querySelector(".fig-readout").textContent = fmt(v);
}

// ---------- figures ----------

const fig1Steps = [
  "A query photo and a finished map: the answer is six numbers, a position and an orientation in the map frame.",
  "GPS only says the camera is somewhere in a circle. A pose is exact to centimeters and degrees.",
  "Retrieval finds similar mapping images. Matching landmarks such as the stone lion then gives the full pose.",
  "Vega replaces the stored images with a learned map. The contract stays: a pose plus a failure signal.",
  "The contract as types: pose, confidence and a status. Turn the camera away from everything to see it fail.",
  "Place recognition only names the place. It cannot say where the camera is inside it.",
];
// gps circle, pose ring, landmark matches, retrieved cameras, dimmed mapping cameras, neural label, place label, status shown
const F1 = [
  { gps: 0, ring: 0, match: 0, ret: 0, dim: 0, neural: 0, place: 0, status: 0 },
  { gps: 1, ring: 1, match: 0, ret: 0, dim: 0, neural: 0, place: 0, status: 0 },
  { gps: 1, ring: 1, match: 1, ret: 1, dim: 0, neural: 0, place: 0, status: 0 },
  { gps: 0, ring: 1, match: 1, ret: 0, dim: 1, neural: 1, place: 0, status: 0 },
  { gps: 0, ring: 1, match: 1, ret: 0, dim: 0, neural: 0, place: 0, status: 1 },
  { gps: 0, ring: 0, match: 0, ret: 1, dim: 0, neural: 0, place: 1, status: 0 },
];

// label offsets that keep landmark names off the mapping-camera frustums
const LABEL_AT = { tree: { dx: 0, dy: -12, anchor: "middle" }, steps: { dx: 0, dy: 24, anchor: "middle" } };

const fig1 = {
  lesson: "a-what-localization",
  title: "Six numbers place the camera in the map",
  caption: "Illustrative. A plaza sketched from above with invented positions. The pose, matches and status are computed from what the query camera can see.",
  steps: fig1Steps,
  mount(root, { reducedMotion } = {}) {
    const { svg, note, controls, layer } = frame(root, 396, reducedMotion);
    const px = (x) => 280 + x * 12.5, py = (y) => 186 - y * 11;
    const q = { p: [0, -9], yaw: 0 };
    let step = 0;

    svg.append(
      rect(2, 2, 556, 366, { fill: SURF, stroke: LINE }),
      text(14, 22, "N", { size: 14, weight: 600 }), arrow(21, 40, 21, 28, { stroke: INK, w: 1.5 }),
      
    );
    const mapG = layer(), gpsG = layer(), qG = layer(), matchG = layer(), lmG = layer(), labelG = layer();
    const readG = layer();

    const camIcon = (c, o) => {
      const [a, b, d] = frustumPoints(c, 4.5);
      return h("g", {}, poly([a, b, d].map(([x, y]) => [px(x), py(y)]), { fill: o.fill ?? "none", stroke: o.stroke ?? MUTED, w: o.w ?? 1, dash: "3 3" }), circle(px(c.p[0]), py(c.p[1]), 3.5, { fill: o.stroke ?? MUTED }));
    };

    function draw() {
      const S = F1[step], { seen, status } = localize(q), side = px(q.p[0]) > 400 ? -1 : 1, retIdx = new Set(retrieve(q));
      put(mapG, PLAZA.mapCams.map((c, i) => camIcon(c, S.ret && retIdx.has(i) ? { stroke: ACC, w: 2, fill: ASOFT } : {})));
      vis(mapG, true); mapG.style.opacity = S.dim ? "0.3" : "1";
      put(gpsG,
        circle(px(PLAZA.gps.center[0]), py(PLAZA.gps.center[1]), PLAZA.gps.radiusM * 11, { stroke: MUTED, w: 2, dash: "6 5" }),
        text(px(PLAZA.gps.center[0]), py(PLAZA.gps.center[1]) - PLAZA.gps.radiusM * 11 - 7, "GPS hint: about 30 m wide", { size: 14, anchor: "middle", fill: MUTED }));
      vis(gpsG, S.gps);
      put(lmG, PLAZA.landmarks.map((l) => {
        const on = seen.includes(l);
        const o = LABEL_AT[l.id] ?? { dx: 9, dy: 4, anchor: "start" };
        return h("g", {}, rect(px(l.p[0]) - 5, py(l.p[1]) - 5, 10, 10, { fill: on ? INK : SURF, stroke: INK, w: 1.5 }), h("text", { x: px(l.p[0]) + o.dx, y: py(l.p[1]) + o.dy, style: `font-size:14px;fill:var(--ink);text-anchor:${o.anchor};stroke:var(--surface);stroke-width:4px;paint-order:stroke` }, l.label));
      }));
      put(matchG, seen.map((l) => line(px(q.p[0]), py(q.p[1]), px(l.p[0]), py(l.p[1]), { stroke: ACC, w: 1.5, dash: "5 3" })));
      vis(matchG, S.match);
      const [a, b, c] = frustumPoints(q, PLAZA.range);
      put(qG,
        poly([a, b, c].map(([x, y]) => [px(x), py(y)]), { fill: ASOFT, stroke: ACC, w: 1.5, op: 0.4 }),
        arrow(px(q.p[0]), py(q.p[1]), px(q.p[0] + 3.2 * Math.sin((q.yaw * Math.PI) / 180)), py(q.p[1] + 3.2 * Math.cos((q.yaw * Math.PI) / 180)), { stroke: INK, w: 2 }),
        circle(px(q.p[0]), py(q.p[1]), 5, { fill: INK }),
        S.ring ? circle(px(q.p[0]), py(q.p[1]), 11, { stroke: ACC, w: 2 }) : null,
        S.ring ? text(px(q.p[0]) + 16 * side, py(q.p[1]) - 10, "pose: centimeters", { size: 14, weight: 600, anchor: side > 0 ? "start" : "end" }) : null,
        text(px(q.p[0]) + 12 * side, py(q.p[1]) + 18, "query", { size: 14, anchor: side > 0 ? "start" : "end" }));
      put(labelG,
        S.neural ? h("g", {}, rect(100, 330, 360, 28, { fill: SURF, stroke: ACC, w: 1.5, rx: 6 }), text(280, 349, "Learned neural map, not stored images", { size: 14, anchor: "middle", weight: 600 })) : null,
        S.place ? h("g", {}, rect(110, 8, 340, 28, { fill: SURF, stroke: INK, w: 1.5, rx: 6 }), text(280, 27, "Place recognition: \u201Cthe plaza\u201D. No pose.", { size: 14, anchor: "middle", weight: 600 })) : null);
      vis(qG, true); qG.style.opacity = S.place ? "0.35" : "1";
      vis(lmG, true); vis(labelG, true);
      put(readG, rect(2, 368, 556, 28, { fill: SURF, stroke: LINE }),
        line(480, 382, 542.5, 382, { w: 2 }), text(470, 387, "5 m", { size: 14, anchor: "end", fill: MUTED }),
        text(12, 387, `x ${fx(q.p[0])}  y ${fx(q.p[1])}  yaw ${fx(q.yaw, 0)}\u00B0` + (S.match || S.status ? `  matched ${seen.length}` : "") + (S.status ? `  ${status}` : ""), { size: 14, mono: true }));
      vis(readG, true);
      const where = `camera at x ${fx(q.p[0])}, y ${fx(q.p[1])} meters, heading ${fx(q.yaw, 0)} degrees`;
      svg.setAttribute("aria-label", `Top view of a plaza with eight mapping cameras and one query camera. Query ${where}; ${seen.length} landmarks matched${S.status ? `, status ${status}` : ""}. ${fig1Steps[step]}`);
      setNote(note, step === 3 ? "Inferred" : "Illustrative", step === 3 ? "The learned map replaces the stored images. Niantic has not published the interface." : "Positions, the 30 m GPS circle and the three retrieved images are invented for teaching.");
    }

    controls.append(
      slider("f1-x", "Query east (m)", { min: -20, max: 20, step: 0.5, value: q.p[0] }, (v) => { q.p[0] = v; draw(); }, (v) => fx(v)),
      slider("f1-y", "Query north (m)", { min: -14, max: 14, step: 0.5, value: q.p[1] }, (v) => { q.p[1] = v; draw(); }, (v) => fx(v)),
      slider("f1-yaw", "Heading (degrees)", { min: -180, max: 180, step: 5, value: q.yaw }, (v) => { q.yaw = v; draw(); }, (v) => `${fx(v, 0)}\u00B0`),
    );
    draw();
    return { setStep(i) { step = clampStep(i, fig1Steps.length); draw(); } };
  },
};

// ---- figure 2: pinhole ----

const fig2Steps = [
  "A point in camera coordinates lands at u = f X / Z + cx. Move depth and focal length and watch the pixel.",
  "Dividing by Z throws depth away. Every point on one ray lands on one pixel, so a pixel is a ray.",
  "A focal length 10 percent too long sends the same pixel down a ray about half a degree off.",
  "The focal length fixes the field of view. Vega estimates it when photo metadata is missing.",
  "K holds fx, fy, cx and cy. A team stores it with every image, because zoom and crop change it.",
  "Resize the photo and K must shrink with it. The distortion coefficients stay as they are.",
];

const fig2 = {
  lesson: "a-camera-model",
  title: "A pixel is a ray through the optical center",
  caption: "Illustrative phone numbers: a 4032 px wide image. The sensor is drawn larger than the scene so the geometry stays readable.",
  steps: fig2Steps,
  mount(root, { reducedMotion } = {}) {
    const { svg, note, controls, layer } = frame(root, 396, reducedMotion);
    const O = [100, 190], kpx = 0.05, sw = 21.5, M = 1.5; // M stretches every sideways length equally, so rays stay straight
    const st = { f: 2933, Z: 10, X: 1 };
    let step = 0;
    const baseG = layer(), rayG = layer(), ghostG = layer(), fovG = layer(), panelG = layer();
    const readG = layer();

    function draw() {
      const { f, Z, X } = st;
      const u = projectU(f, X, Z), planeX = O[0] + f * kpx, half = CX * kpx * M;
      const P = [O[0] + Z * sw, O[1] + X * sw * M], pixY = O[1] + (u - CX) * kpx * M;
      const ext = (k) => [O[0] + (P[0] - O[0]) * k, O[1] + (P[1] - O[1]) * k];
      put(baseG,
        line(O[0], O[1], 548, O[1], { stroke: MUTED, w: 1, dash: "4 4" }),
        line(planeX, O[1] - half, planeX, O[1] + half, { w: 3 }),
        text(planeX, O[1] - half - 8, "image plane", { size: 14, anchor: "middle", weight: 600 }),
        circle(planeX, O[1], 3, { fill: MUTED }), text(planeX + 8, O[1] - 6, "cx", { size: 14, fill: MUTED }),
        circle(O[0], O[1], 5, { fill: INK }), text(O[0] - 11, O[1] - 2, "optical", { size: 14, anchor: "end" }), text(O[0] - 11, O[1] + 14, "center", { size: 14, anchor: "end" }),
        line(P[0], O[1] - 4, P[0], O[1] + 4, { w: 1.5 }));
      put(rayG,
        line(O[0], O[1], ...ext(Math.max(1.15, (540 - O[0]) / (P[0] - O[0]))), { stroke: ACC, w: 2 }),
        circle(P[0], P[1], 6, { fill: ACC, stroke: INK, w: 1.5 }), text(P[0], P[1] + (X >= 0 ? -13 : 24), "P", { size: 14, weight: 600, anchor: "middle" }),
        circle(planeX, pixY, 5, { fill: ACC, stroke: INK, w: 1.5 }),
        text(planeX - 8, pixY + (X >= 0 ? 18 : -10), `u ${Math.round(u)}`, { size: 14, anchor: "end", weight: 600 }));
      const wrong = f * 1.1;
      put(ghostG,
        step === 1 ? [0.65, 1.35].filter((k) => O[0] + Z * k * sw < 540).map((k) => circle(O[0] + Z * k * sw, O[1] + X * k * sw * M, 5, { stroke: INK, w: 1.5, fill: SURF })) : null,
        step === 1 ? text(Math.min(P[0], 490), O[1] - (X >= 0 ? 40 : -52), "same pixel", { size: 14, anchor: "middle", weight: 600 }) : null,
        step === 2 ? h("g", {}, line(O[0], O[1], O[0] + Z * sw, O[1] + ((u - CX) * Z * sw * M) / wrong, { stroke: BAD, w: 2, dash: "6 4" }),
          text(552, O[1] + (X >= 0 ? -118 : 130), `f 10% long: ${rayAngleErrorDeg(u, f, wrong).toFixed(1)}\u00B0 off, ${Math.abs(X * (1 - f / wrong) * 100).toFixed(0)} cm at P`, { size: 14, anchor: "end", fill: BAD, weight: 600 })) : null);
      const k = 1;
      put(fovG, step === 3 ? h("g", {},
        line(O[0], O[1], O[0] + (planeX - O[0]) * k, O[1] - half * k, { stroke: INK, w: 1.5 }),
        line(O[0], O[1], O[0] + (planeX - O[0]) * k, O[1] + half * k, { stroke: INK, w: 1.5 }),
        text(planeX + 14, O[1] - half + 16, `field of view ${hfovDeg(f).toFixed(1)}\u00B0`, { size: 14, weight: 600 })) : null);
      const K = { fx: f, fy: f, cx: CX, cy: CY };
      const half2 = scaleK(K, 0.5);
      put(panelG,
        step === 4 ? block(326, 56, [{ t: "K (pixels)", weight: 600 }, { t: `fx ${Math.round(K.fx)}  fy ${Math.round(K.fy)}`, mono: true }, { t: `cx ${K.cx}  cy ${K.cy}`, mono: true }, "Pixel to ray: x = (u \u2212 cx) / fx."], 30) : null,
        step === 5 ? block(326, 56, [{ t: "Image resized to half", weight: 600 }, { t: `fx ${Math.round(half2.fx)}  fy ${Math.round(half2.fy)}`, mono: true }, { t: `cx ${half2.cx}  cy ${half2.cy}`, mono: true }, "k1 and k2 do not change."], 30) : null);
      vis(baseG, true); vis(rayG, step < 4); vis(ghostG, true); vis(fovG, true); vis(panelG, true); vis(readG, true);
      put(readG, rect(2, 368, 556, 28, { fill: SURF, stroke: LINE }),
        text(12, 387, `X ${fx(X)}  Z ${fx(Z)}  u = ${Math.round(f)} \u00D7 X / Z + ${CX} = ${Math.round(u)}` + (u < 0 || u > IMG_W ? " off image" : ""), { size: 14, mono: true }));
      svg.setAttribute("aria-label", `Top view of a pinhole camera. A point ${fx(Z)} m ahead and ${fx(X)} m sideways lands at pixel column ${Math.round(u)} of ${IMG_W}, with focal length ${Math.round(f)} px. ${fig2Steps[step]}`);
      setNote(note, step === 3 ? "Niantic says" : step === 2 ? "Illustrative" : step === 5 ? "Published research" : "Illustrative",
        step === 3 ? "Vega estimates calibration when it is missing, as for postcards and photos from 1901 to 1990." :
          step === 5 ? "OpenCV documents scaling K with the image while distortion coefficients stay." : "Phone numbers from the lesson, invented for teaching.");
    }

    controls.append(
      slider("f2-f", "Focal length (px)", { min: 1000, max: 4000, step: 1, value: st.f }, (v) => { st.f = v; draw(); }, (v) => String(Math.round(v))),
      slider("f2-z", "Depth Z (m)", { min: 9, max: 20, step: 0.5, value: st.Z }, (v) => { st.Z = v; draw(); }, (v) => fx(v)),
      slider("f2-x", "Sideways X (m)", { min: -3, max: 3, step: 0.1, value: st.X }, (v) => { st.X = v; draw(); }, (v) => fx(v)),
    );
    draw();
    return { setStep(i) { step = clampStep(i, fig2Steps.length); draw(); } };
  },
};

// ---- figure 3: poses ----

const fig3Steps = [
  "T_cw takes a world point into the camera frame: R rotates, t translates. Turn the camera and watch the matrix.",
  "T_wc is the inverse. Data sources disagree on which one they store, and a flip corrupts every label.",
  "Read t as the camera position and the camera lands far from its real place, with perfect images.",
  "Fix one convention at the data boundary: one direction, meters, gravity aligned. Niantic has not published its own.",
  "Test that T_cw times T_wc is the identity, and name every transform by its direction.",
  "Never average rotation matrices entry by entry, and never read t as a position.",
];

const fig3 = {
  lesson: "a-poses-se3",
  title: "A pose is a rotation and a translation, and direction matters",
  caption: "Illustrative. Top view with y up: the camera turns about the vertical axis. The default is the lesson's example, C = (4, 0, 2) turned 90 degrees.",
  steps: fig3Steps,
  mount(root, { reducedMotion } = {}) {
    const { svg, note, controls, layer } = frame(root, 400, reducedMotion);
    const O = [160, 172], S = 17;
    const sx = (X) => O[0] + X * S, sz = (Z) => O[1] + Z * S;
    const st = { yaw: 90, cx: 4, cz: 2 };
    let step = 0;
    const gridG = layer(), worldG = layer(), camG = layer(), wrongG = layer(), mG = layer(), m2G = layer(), textG = layer();

    const matrix = (x0, y0, title, M) => {
      const g = h("g");
      g.append(text(x0, y0, title, { size: 14, weight: 600 }));
      M.forEach((row, r) => row.forEach((v, c) => g.append(text(x0 + 46 + 50 * c, y0 + 24 + 20 * r, fx(v, 2), { size: 14, mono: true, anchor: "end", weight: c === 3 && r < 3 ? 600 : 400, fill: r === 3 ? MUTED : INK }))));
      g.append(line(x0 + 206, y0 + 10, x0 + 206, y0 + 92, { w: 1.5 }), line(x0 - 4, y0 + 10, x0 - 4, y0 + 92, { w: 1.5 }), line(x0 + 150, y0 + 12, x0 + 150, y0 + 90, { stroke: LINE, w: 1 }));
      return g;
    };

    function draw() {
      const C = [st.cx, 0, st.cz], T = worldToCamera(C, st.yaw), Tinv = invertRigid(T);
      const a = (st.yaw * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const xc = [c, s], zc = [-s, c]; // camera axes in the world (x, z) plane: rows 0 and 2 of R
      const ray = (d) => { const r = ((d * Math.PI) / 180), co = Math.cos(r), si = Math.sin(r); return [zc[0] * co - zc[1] * si, zc[0] * si + zc[1] * co]; };
      const tip = (v, k) => [sx(C[0] + v[0] * k), sz(C[2] + v[1] * k)];
      const lab = (v, name) => (Math.abs(v[0]) > Math.abs(v[1])
        ? text(Math.max(40, Math.min(282, tip(v, 3.2)[0] + (v[0] < 0 ? 3 : 0))), tip(v, 3.2)[1] - 10, name, { size: 14, weight: 600, anchor: v[0] < 0 ? "start" : "middle" })
        : text(Math.max(40, Math.min(282, tip(v, 3.2)[0] + 10 * v[0])), Math.max(18, Math.min(352, tip(v, 3.2)[1] + 10 * v[1] + 4)), name, { size: 14, weight: 600, anchor: v[0] < -0.3 ? "end" : v[0] > 0.3 ? "start" : "middle" }));
      put(gridG, [-8, -4, 0, 4, 8].flatMap((m) => [
        line(sx(m), sz(-8), sx(m), sz(8), { stroke: LINE, w: 1 }), line(sx(-8), sz(m), sx(8), sz(m), { stroke: LINE, w: 1 }),
        text(sx(m), sz(8) + 15, m === 8 ? "8 m" : fx(m, 0), { size: 14, anchor: "middle", fill: MUTED }),
      ]));
      put(worldG,
        arrow(O[0], O[1], sx(3), O[1], { stroke: INK, w: 2 }), text(sx(3) + 5, O[1] + 4, "X_w", { size: 14, weight: 600 }),
        arrow(O[0], O[1], O[0], sz(3), { stroke: INK, w: 2 }), text(O[0], sz(3) + 19, "Z_w", { size: 14, weight: 600, anchor: "middle" }),
        circle(O[0], O[1], 3.5, { fill: INK }), text(O[0] - 8, O[1] - 8, "world origin", { size: 14, anchor: "end", fill: MUTED }));
      put(camG,
        poly([[sx(C[0]), sz(C[2])], tip(ray(-30), 4), tip(ray(30), 4)], { fill: ASOFT, stroke: ACC, w: 1, op: 0.45 }),
        arrow(sx(C[0]), sz(C[2]), ...tip(xc, 3.2), { stroke: ACC, w: 2 }), lab(xc, "x_c"),
        arrow(sx(C[0]), sz(C[2]), ...tip(zc, 3.2), { stroke: ACC, w: 2 }), lab(zc, "z_c"),
        circle(sx(C[0]), sz(C[2]), 5, { fill: ACC, stroke: INK, w: 1.5 }), text(sx(C[0]) + 9, sz(C[2]) - 9, "C", { size: 14, weight: 600 }));
      const wx = Math.max(14, Math.min(296, sx(T.t[0]))), wz = Math.max(14, Math.min(340, sz(T.t[2])));
      put(wrongG, step === 2 || step === 5 ? h("g", {},
        line(sx(C[0]), sz(C[2]), wx, wz, { stroke: BAD, w: 1.5, dash: "5 4" }),
        rect(wx - 6, wz - 6, 12, 12, { fill: SURF, stroke: BAD, w: 2 }),
        text(12, 366, `t read as position: ${confusedOffset(C, st.yaw).toFixed(1)} m off`, { size: 14, fill: BAD, weight: 600 })) : null);
      put(mG, matrix(322, 28, "T_cw (world to camera)", homogeneous(T)));
      put(m2G, step >= 1 ? matrix(322, 160, "T_wc = inverse of T_cw", homogeneous(Tinv)) : null);
      const I = matMul(homogeneous(T), homogeneous(Tinv));
      const err = Math.max(...I.flatMap((r, i) => r.map((v, j) => Math.abs(v - (i === j ? 1 : 0)))));
      put(textG,
        step === 3 ? block(322, 300, [{ t: "T_cam_from_world", weight: 600 }, "meters, y up (gravity)"], 30) : null,
        step === 4 ? text(12, 390, `T_cw \u00B7 T_wc = I, largest entry error ${err.toExponential(0)}`, { size: 14, mono: true, fill: GOOD }) : null,
        step === 5 ? text(12, 390, `average of 0\u00B0 and ${fx(st.yaw, 0)}\u00B0 rotations: det ${averageRotationDet(st.yaw).toFixed(2)}, need 1.00`, { size: 14, mono: true }) : null);
      [gridG, worldG, camG, wrongG, mG, m2G, textG].forEach((g) => vis(g, true));
      svg.setAttribute("aria-label", `Top view with world axes and a camera at X ${fx(C[0])}, Z ${fx(C[2])} turned ${fx(st.yaw, 0)} degrees. Stored translation t is (${T.t.map((v) => fx(v, 1)).join(", ")}). ${fig3Steps[step]}`);
      setNote(note, step === 3 ? "Inferred" : "Illustrative",
        step === 3 ? "Niantic says its outputs are metric. A single stored convention is a rebuild choice, not a published fact." :
          step === 4 ? "Composition chains the same way: T_a_from_c = T_a_from_b \u00B7 T_b_from_c." : "Rotation about the vertical axis only, so the 4x4 stays easy to read.");
    }

    controls.append(
      slider("f3-yaw", "Camera yaw (degrees)", { min: -180, max: 180, step: 5, value: st.yaw }, (v) => { st.yaw = v; draw(); }, (v) => `${fx(v, 0)}\u00B0`),
      slider("f3-x", "Camera X (m)", { min: -5, max: 5, step: 0.5, value: st.cx }, (v) => { st.cx = v; draw(); }, (v) => fx(v)),
      slider("f3-z", "Camera Z (m)", { min: -6, max: 6, step: 0.5, value: st.cz }, (v) => { st.cz = v; draw(); }, (v) => fx(v)),
    );
    draw();
    return { setStep(i) { step = clampStep(i, fig3Steps.length); draw(); } };
  },
};

// ---- figure 4: PnP and RANSAC ----

const fig4Steps = [
  "Each line joins a map point to its match in the query. Some matches are wrong. Move the outlier slider.",
  "RANSAC keeps the sample whose pose most matches agree with. That count doubles as a confidence.",
  "Samples needed grow fast as correct matches thin out: N = log(1 \u2212 p) / log(1 \u2212 w^s).",
  "ACE, the ancestor Niantic names, runs 64 hypotheses and a 10 px threshold, then refines on the inliers.",
  "Log the inlier count and ratio for every query. Too few inliers means abstain instead of guessing a pose.",
  "A threshold that is too tight throws away true inliers. RANSAC maximizes a count, not correctness.",
];
const F4 = [
  { t: 0, out: 40, thr: 0.05 }, { t: 64, out: 40, thr: 0.05 }, { t: 3, out: 80, thr: 0.05 },
  { t: 64, out: 40, thr: 0.05 }, { t: 64, out: 40, thr: 0.05 }, { t: 64, out: 40, thr: 0.01 },
];

const fig4 = {
  lesson: "a-pnp-ransac",
  title: "RANSAC finds the pose despite wrong matches",
  caption: "Illustrative. A 2D toy of PnP RANSAC with 36 matches: each sample is two matches. The iteration counts use the lesson's p = 0.99 formula.",
  steps: fig4Steps,
  mount(root, { reducedMotion } = {}) {
    const K = 64, n = 36;
    const { svg, note, controls } = frame(root, 396, reducedMotion);
    const st = { out: 40, thr: 0.05, t: 0 };
    let step = 0, cache = null;
    const sx = (u) => 281 + u * 84, sy = (v) => 143 - v * 84;
    const dyn = svg.appendChild(h("g")), bars = svg.appendChild(h("g")), stats = svg.appendChild(h("g"));
    const compute = () => {
      const key = `${st.out}|${st.thr}`;
      if (cache?.key !== key) {
        const scene = makeScene({ seed: 5, n, outlierRatio: st.out / 100, noise: 0.01 });
        cache = { key, scene, trace: ransacTrace(scene, { iterations: K, threshold: st.thr }), fit: ransac(scene, { iterations: K, threshold: st.thr }) };
      }
      return cache;
    };
    const squarePts = (m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((p) => applyModel(m, p)).map(([u, v]) => [sx(u), sy(v)]);

    function draw() {
      const { scene, trace, fit } = compute(), { src, dst, isOutlier, truth } = scene;
      const done = st.t === K, bestIdx = done ? trace[K - 1].bestAt : -1;
      const curIdx = done ? bestIdx : st.t - 1, cur = curIdx >= 0 ? trace[curIdx] : null;
      const agree = done ? fit.inliers : cur ? cur.mask : isOutlier.map((b) => !b);
      const wTrue = 1 - isOutlier.filter(Boolean).length / n;
      const final = st.t === K && fit.model;
      put(dyn,
        rect(146, 8, 270, 270, { stroke: LINE, fill: SURF }),
        poly(squarePts({ theta: 0, tx: 0, ty: 0 }), { stroke: LINE, w: 1 }),
        poly(squarePts(truth), { stroke: MUTED, w: 1, dash: "3 4" }),
        cur?.model ? poly(squarePts(cur.model), { stroke: ACC, w: 2, dash: "6 4" }) : null,
        final ? poly(squarePts(fit.model), { stroke: ACC, w: 2.5 }) : null,
        src.map((p, k) => line(sx(p[0]), sy(p[1]), sx(dst[k][0]), sy(dst[k][1]), agree[k] ? { stroke: ACC, w: 1, op: 0.5 } : { stroke: BAD, w: 1, dash: "3 3", op: 0.5 })),
        src.map((p) => circle(sx(p[0]), sy(p[1]), 2.5, { stroke: MUTED, w: 1.2 })),
        dst.map((p, k) => (agree[k] ? circle(sx(p[0]), sy(p[1]), 4, { fill: ACC, stroke: INK, w: 1 }) : cross(sx(p[0]), sy(p[1]), 3.5, { stroke: BAD, w: 2 }))),
        cur ? [cur.i, cur.j].map((k) => h("g", {}, line(sx(src[k][0]), sy(src[k][1]), sx(dst[k][0]), sy(dst[k][1]), { stroke: INK, w: 2.5 }), circle(sx(dst[k][0]), sy(dst[k][1]), 8, { stroke: INK, w: 2 }))) : null,
        text(8, 30, "\u25CB map point", { size: 14, fill: MUTED }), text(8, 50, "\u25CF agrees", { size: 14 }), text(8, 70, "\u2715 disagrees", { size: 14, fill: BAD }),
        text(8, 90, "dashed = true pose", { size: 14, fill: MUTED }),
        text(281, 300, done ? `best of ${K}: sample ${bestIdx + 1}, ${fit.inlierCount} of ${n} agree` : cur ? `sample ${st.t} of ${K}: ${cur.count} of ${n} agree, best ${cur.best}` : `${n} matches, ${isOutlier.filter(Boolean).length} wrong, no sample yet`, { size: 14, anchor: "middle", mono: true }));
      const showTable = step === 2;
      const bw = 520 / K;
      put(bars,
        showTable ? [[0.5, 3], [0.2, 3], [0.1, 3], [0.1, 4]].map(([w, s], r) =>
          text(20, 332 + r * 20, `w = ${Math.round(w * 100)}%  s = ${s}  \u2192  N = ${ransacIterations(0.99, w, s).toLocaleString("en-US")}`, { size: 14, mono: true, weight: r === 1 ? 600 : 400 })) :
          [
            trace.map((r, k) => rect(20 + k * bw, 364 - (r.count / n) * 50, bw - 1, (r.count / n) * 50, { fill: k === (cur?.bestAt ?? -1) && k < st.t ? ACC : MUTED, op: k < st.t ? 1 : 0.25 })),
            cur ? rect(20 + curIdx * bw - 1, 362 - (cur.count / n) * 50, bw + 1, (cur.count / n) * 50 + 3, { stroke: INK, w: 2 }) : null,
            text(20, 386, "agreeing matches per sample (best so far in accent)", { size: 14, fill: MUTED }),
          ]);
      const [n3, n4] = [3, 4].map((s) => ransacIterations(0.99, wTrue, s));
      put(stats,
        text(426, 30, "inlier share", { size: 14, fill: MUTED }), text(426, 50, `w = ${wTrue.toFixed(2)}`, { size: 14, mono: true }),
        text(426, 84, "samples needed", { size: 14, fill: MUTED }), text(426, 104, "at 99% confidence", { size: 14, fill: MUTED }),
        text(426, 128, `s = 3: ${Number.isFinite(n3) ? n3.toLocaleString("en-US") : "never"}`, { size: 14, mono: true }),
        text(426, 148, `s = 4: ${Number.isFinite(n4) ? n4.toLocaleString("en-US") : "never"}`, { size: 14, mono: true }));
      const me = final ? modelError(fit.model, truth) : null;
      svg.setAttribute("aria-label", `Toy RANSAC with ${n} matches, ${isOutlier.filter(Boolean).length} wrong. ${cur ? `Sample ${st.t} of ${K}, ${cur.count} matches agree.` : "No sample drawn yet."} ${fig4Steps[step]}`);
      const noteTexts = [
        ["Illustrative", "Toy 2D transform, 36 matches. The real solver is P3P or EPnP on 2D to 3D matches."],
        ["Illustrative", `After ${K} samples, ${fit.inlierCount} of ${n} matches agree with the refit pose${me ? `, off by ${me.rotDeg.toFixed(1)}\u00B0 and ${me.trans.toFixed(3)} units` : ""}.`],
        ["Published research", "Fischler and Bolles: N = log(1 \u2212 p) / log(1 \u2212 w^s). P3P has up to four solutions."],
        ["Published research", "ACE uses a PnP minimal solver in RANSAC with 64 hypotheses, a 10 px threshold and Levenberg Marquardt refinement."],
        ["Illustrative", `Log line for this query: inliers ${fit.inlierCount} of ${n}, ratio ${(fit.inlierCount / n).toFixed(2)}. Abstain below a tuned minimum such as 12.`],
        ["Illustrative", `Threshold ${st.thr}: ${fit.inlierCount} of ${n} matches agree. Noise is 0.01, so a threshold of 0.01 rejects true inliers.`],
      ][step];
      setNote(note, ...noteTexts);
    }

    const fOut = slider("f4-out", "Wrong matches (percent)", { min: 0, max: 90, step: 5, value: st.out }, (v) => { st.out = v; st.t = Math.min(st.t, K); draw(); }, (v) => `${v}%`);
    const fThr = slider("f4-thr", "Match tolerance (scene units)", { min: 0.005, max: 0.2, step: 0.005, value: st.thr }, (v) => { st.thr = v; draw(); }, (v) => v.toFixed(3));
    const next = h("button", { type: "button", class: "btn", onclick: () => { st.t = st.t >= K ? 1 : st.t + 1; draw(); } }, "Next sample");
    controls.append(fOut, fThr, next);
    draw();
    return {
      setStep(i) {
        step = clampStep(i, fig4Steps.length);
        Object.assign(st, { t: F4[step].t, out: F4[step].out, thr: F4[step].thr });
        setSlider(fOut, st.out, (v) => `${v}%`); setSlider(fThr, st.thr, (v) => v.toFixed(3));
        draw();
      },
    };
  },
};

// ---- figure 5: scale ambiguity ----

const fig5Steps = [
  "Scale the world and the camera motion by the same factor and both images stay identical. Move the slider.",
  "A metric product needs meters. Two views give the direction of motion, never its length.",
  "A 2 m statue seen from 6 m and a 1 m statue seen from 3 m cover the same pixels.",
  "With one reference image, Vega infers scale from image cues. Niantic says so.",
  "A known distance pins the scale: the unit direction times the measured baseline is metric translation.",
  "A size prior is only a guess: a prior 25 percent off gives a translation 25 percent off.",
];

const fig5 = {
  lesson: "a-scale-ambiguity",
  title: "The same pixels fit worlds of every size",
  caption: "Illustrative. Dots are the base world and rings are the same world scaled by s. Both render the same two images.",
  steps: fig5Steps,
  mount(root, { reducedMotion } = {}) {
    const { svg, note, controls, layer } = frame(root, 396, reducedMotion);
    const OX = 420, OY = 300, S = 8.5;
    const st = { s: 2, prior: 1.5 };
    let step = 0;
    const worldG = layer(), panelG = layer(), imgG = layer();
    const wx = (x) => OX + x * S, wz = (z) => OY - z * S;
    const camIcon = (c, o) => poly([[wx(c.c[0]), wz(c.c[2]) - 7], [wx(c.c[0]) - 5, wz(c.c[2]) + 4], [wx(c.c[0]) + 5, wz(c.c[2]) + 4]], o);

    function draw() {
      const { s, prior } = st;
      const B = scaleWorld(BASE_POINTS, BASE_CAMS, s);
      const intr = VIEW_INTR;
      const A = renderViews(BASE_POINTS, BASE_CAMS, intr), Bv = renderViews(B.points, B.cams, intr);
      const unit = unitBaseline(BASE_CAMS[0].c, BASE_CAMS[1].c);
      const b0 = Math.hypot(...BASE_CAMS[1].c);
      put(worldG,
        B.points.map((p) => line(wx(0), wz(0), wx(p[0]), wz(p[2]), { stroke: MUTED, w: 1, dash: "2 4" })),
        B.points.map((p) => circle(wx(p[0]), wz(p[2]), 4.5, { stroke: ACC, w: 2, fill: SURF })),
        BASE_POINTS.map((p) => circle(wx(p[0]), wz(p[2]), 3, { fill: INK })),
        B.cams.map((c) => camIcon(c, { stroke: ACC, w: 2, fill: SURF })),
        BASE_CAMS.map((c) => camIcon(c, { fill: INK })),
        text(wx(0) - 12, wz(0) + 6, "cam 1", { size: 14, anchor: "end" }),
        step === 0 ? arrow(wx(0), wz(0), wx(0) + 44 * unit[0], wz(0) - 44 * unit[2], { stroke: INK, w: 2.5 }) : null,
        step === 0 ? text(wx(0) + 10, wz(0) + 26, "direction of t", { size: 14 }) : null,
        text(548, 354, "rings: scaled world", { size: 14, anchor: "end", fill: ACC, weight: 600 }));
      const sttu = statueExample(prior), pct = Math.abs(Math.round((sttu.factor - 1) * 100));
      const mt = metricTranslation(unit, b0 * s);
      put(panelG,
        step === 0 ? block(12, 30, [{ t: "Essential matrix E = [t]x R", weight: 600 }, "Five numbers: rotation and the direction of t. The length of t is not in the images."], 32) : null,
        step === 1 ? block(12, 30, [{ t: "Baseline between the views", weight: 600 }, { t: `base world ${b0.toFixed(1)} m`, mono: true }, { t: `scaled world ${(b0 * s).toFixed(1)} m`, mono: true }, "Same pixels, different meters."], 32) : null,
        step === 2 ? block(12, 30, [{ t: "Two statues, same pixels", weight: 600 }, { t: `2 m tall at 6 m: ${Math.trunc(statueExample(2).pixels)} px`, mono: true }, { t: `1 m tall at 3 m: ${Math.trunc((2933 * 1) / 3)} px`, mono: true }, "Focal length 2933 px."], 32) : null,
        step === 3 ? block(12, 30, [{ t: "One reference image", weight: 600 }, "Is the statue 1.5 m or 2 m tall? Vega reads the size of plants and objects in the background."], 32) : null,
        step === 4 ? block(12, 30, [{ t: "t = unit \u00D7 known baseline", weight: 600 }, { t: `unit (${unit.map((v) => v.toFixed(2)).join(", ")})`, mono: true }, { t: `\u00D7 ${(b0 * s).toFixed(1)} m = (${mt.map((v) => v.toFixed(2)).join(", ")}) m`, mono: true }], 32) : null,
        step === 5 ? block(12, 30, [{ t: `Guess ${prior.toFixed(1)} m for a 2 m statue`, weight: 600 }, { t: `depth ${sttu.depthGuess.toFixed(1)} m, true ${sttu.depthTrue.toFixed(1)} m`, mono: true }, `Every translation is off by ${pct} percent.`, "A true 2.0 m shift is reported as " + (2 * sttu.factor).toFixed(1) + " m."], 32) : null);
      const diff = maxPixelDiff(A, Bv);
      put(imgG,
        rect(2, 368, 556, 28, { fill: SURF, stroke: LINE }),
        text(12, 387, `max pixel difference between worlds: ${diff.toFixed(3)} px`, { size: 14, mono: true }),
        [0, 1].map((v) => {
          const x0 = 8 + v * 160;
          return h("g", {},
            text(x0, 210, `camera ${v + 1} image`, { size: 14, fill: MUTED }),
            rect(x0, 220, 150, 112, { fill: SURF, stroke: LINE }),
            h("svg", { x: x0, y: 220, width: 150, height: 112, viewBox: "0 0 320 240" },
              Bv[v].map((p) => (p ? circle(p[0], p[1], 9, { stroke: ACC, w: 3, fill: "none" }) : null)),
              A[v].map((p) => (p ? circle(p[0], p[1], 5, { fill: INK }) : null))));
        }));
      [worldG, panelG, imgG].forEach((g) => vis(g, true));
      svg.setAttribute("aria-label", `Top view of two cameras and eight points, plus the base world scaled by ${s.toFixed(2)}. Both worlds render identical images, largest pixel difference ${diff.toFixed(3)}. ${fig5Steps[step]}`);
      setNote(note, step === 3 ? "Niantic says" : step === 4 ? "Inferred" : "Illustrative",
        step === 3 ? "Multiple query images with known distances between them let Vega estimate the scale more precisely." :
          step === 4 ? "Known baselines from device VIO or a metric map are the standard fix. Niantic has not described Vega's internals." : "Statue sizes and the two camera views are invented for teaching.");
    }

    controls.append(
      slider("f5-s", "World scale s", { min: 0.5, max: 2.5, step: 0.05, value: st.s }, (v) => { st.s = v; draw(); }, (v) => `${v.toFixed(2)}\u00D7`),
      slider("f5-p", "Statue height prior (m)", { min: 1, max: 3, step: 0.1, value: st.prior }, (v) => { st.prior = v; draw(); }, (v) => v.toFixed(1)),
    );
    draw();
    return { setStep(i) { step = clampStep(i, fig5Steps.length); draw(); } };
  },
};

// ---- figure 6: metrics ----

const fig6Steps = [
  "Pose error is two numbers per query. Recall counts the queries inside both limits of the box.",
  "The median shows typical quality. The mean is pulled up by a few huge failures.",
  "In this invented set 800 queries are close and 40 land 30 m away. Both facts are true.",
  "Niantic reports a mean of 17 cm and a median of 11 cm over five datasets, a different test from this set.",
  "Failed or abstained queries count as misses, and the abstain rate is reported next to recall.",
  "A median alone hides the worst cases. Read recall at several thresholds and the tail.",
];
const PRESETS = [["a", "5 cm, 5\u00B0", -1.3, 5], ["b", "25 cm, 2\u00B0", -0.6, 2], ["c", "5 m, 10\u00B0", 0.7, 10]];
const fmtM = (m) => (m < 1 ? `${(m * 100).toPrecision(2)} cm` : m < 10 ? `${m.toPrecision(2)} m` : `${Math.round(m)} m`);

const fig6 = {
  lesson: "a-metrics",
  title: "Recall at a threshold, not one median",
  caption: "Illustrative. 1,000 invented queries, each dot one query. The limits 5 cm and 5\u00B0, 25 cm and 2\u00B0, and 5 m and 10\u00B0 are the published operating points.",
  steps: fig6Steps,
  mount(root, { reducedMotion } = {}) {
    const { svg, note, controls, layer } = frame(root, 372, reducedMotion);
    const errs = makeErrors(), N = errs.trans.length;
    const X0 = 64, X1 = 490, YB = 250, YT = 24;
    const sx = (t) => X0 + (Math.log10(Math.max(t, 0.01)) + 2) * 106.5;
    const sy = (r) => YB - (Math.log10(Math.max(r, 0.1)) + 1) * 75;
    const st = { lt: -1.3, rot: 5 };
    let step = 0;
    const med = median(errs.trans), avg = mean(errs.trans), p99 = percentile(errs.trans, 0.99);
    const failIdx = (i) => errs.group[i] === 3;
    const axes = svg.appendChild(h("g"));
    put(axes,
      rect(X0, YT, X1 - X0, YB - YT, { stroke: LINE, fill: SURF }),
      [0.01, 0.1, 1, 10, 100].map((t) => h("g", {}, line(sx(t), YB, sx(t), YB + 5, { stroke: MUTED, w: 1 }), text(sx(t), YB + 19, t < 1 ? `${t * 100} cm` : `${t} m`, { size: 14, anchor: "middle", fill: MUTED }))),
      [0.1, 1, 10, 100].map((r) => h("g", {}, line(X0 - 5, sy(r), X0, sy(r), { stroke: MUTED, w: 1 }), text(X0 - 8, sy(r) + (r === 0.1 ? -2 : 4), `${r}\u00B0`, { size: 14, anchor: "end", fill: MUTED }))),
      text((X0 + X1) / 2, YB + 38, "translation error (log scale)", { size: 14, anchor: "middle", fill: MUTED }),
      text(X0, 18, "rotation error (log scale)", { size: 14, fill: MUTED }),
      rect(X1 + 14, YT, 42, YB - YT, { stroke: LINE, fill: SURF, dash: "3 3" }),
      text(X1 + 35, YT + 16, "failed", { size: 14, anchor: "middle", fill: MUTED }));
    const dots = errs.trans.map((t, i) => svg.appendChild(circle(sx(t), sy(errs.rot[i]), 2.2, {})));
    const boxG = layer(), refG = layer(), outG = layer();
    const chipBox = h("div");

    function vline(t, label, y, o = {}) {
      const x = sx(t);
      return h("g", {}, line(x, YT, x, YB, { stroke: o.stroke ?? INK, w: 2, dash: o.dash }), text(x + (o.left ? -6 : 6), y, label, { size: 14, weight: 600, anchor: o.left ? "end" : "start", fill: o.stroke ?? INK }));
    }

    function draw() {
      const tM = 10 ** st.lt, r = st.rot, S = step;
      const inside = (i) => errs.trans[i] < tM && errs.rot[i] < r;
      dots.forEach((d, i) => {
        const gutter = S === 4 && failIdx(i);
        d.setAttribute("cx", gutter ? X1 + 35 : sx(errs.trans[i]));
        d.setAttribute("style", inside(i) ? `fill:${ACC};stroke:${INK};stroke-width:0.6` : `fill:none;stroke:${gutter ? BAD : MUTED};stroke-width:1`);
      });
      put(boxG,
        rect(X0, sy(r), Math.max(0, sx(tM) - X0), Math.max(0, YB - sy(r)), { stroke: ACC, w: 2, dash: "6 4", fill: ASOFT, op: 0.35 }),
        h("text", { x: X0 + 6, y: YB - 24, style: "font-size:14px;font-weight:600;fill:var(--ink);stroke:var(--surface);stroke-width:4px;paint-order:stroke" }, `\u2264 ${fmtM(tM)}`),
        h("text", { x: X0 + 6, y: YB - 7, style: "font-size:14px;font-weight:600;fill:var(--ink);stroke:var(--surface);stroke-width:4px;paint-order:stroke" }, `\u2264 ${r}\u00B0`));
      put(refG,
        S === 1 ? [vline(med, `median ${fmtM(med)}`, 46, { left: false }), vline(avg, `mean ${fmtM(avg)}`, 64)] : null,
        S === 3 ? [vline(0.11, "median 11 cm", 46, { dash: "6 4", left: true }), vline(0.17, "mean 17 cm", 64, { dash: "6 4" })] : null,
        S === 5 ? [vline(med, `median ${fmtM(med)}`, 46, { left: false }), vline(p99, `worst 1%: ${fmtM(p99)}`, 110, { dash: "6 4", left: true })] : null,
        S === 2 ? ERR_GROUPS.map((g, gi) => (gi === 3
          ? text(sx(g.t) - 8, sy(g.r) + 26, g.label, { size: 14, weight: 600, anchor: "end" })
          : text(sx(g.t) + 16, sy(g.r) + 5, g.label, { size: 14, weight: 600 }))) : null);
      const failRate = ERR_GROUPS[3].n / N;
      put(outG,
        text(280, 322, `Recall at (${fmtM(tM)}, ${r}\u00B0): ${(recallAt(errs, tM, r) * 100).toFixed(1)}%`, { size: 20, anchor: "middle", weight: 600 }),
        text(280, 346, `median ${fmtM(med)}   mean ${fmtM(avg)}   worst 1% ${fmtM(p99)}`, { size: 14, anchor: "middle", mono: true }),
        text(280, 366, S === 4 ? `failed or abstained ${(failRate * 100).toFixed(1)}%: counted as misses, never dropped` : "inside the box: both errors under the limits", { size: 14, anchor: "middle", mono: true, fill: S === 4 ? BAD : MUTED }));
      [boxG, refG, outG].forEach((g) => vis(g, true));
      svg.setAttribute("aria-label", `Scatter of translation error against rotation error for ${N} invented queries. Limit ${fmtM(tM)} and ${r} degrees gives recall ${(recallAt(errs, tM, r) * 100).toFixed(1)} percent. ${fig6Steps[step]}`);
      setNote(note, S === 3 ? "Niantic says" : "Illustrative",
        S === 3 ? "Averaged over five public datasets. On the Map-free leaderboard Niantic reports a median of 0.29 m for one reference image and 0.23 m for a 9 frame burst." :
          S === 4 ? "A model must not look good by refusing the hard cases, so abstains are misses." : "All dots are invented. Only the three operating points come from published benchmarks.");
    }

    const fLt = slider("f6-t", "Translation limit", { min: -2, max: 2, step: 0.01, value: st.lt }, (v) => { st.lt = v; unpress(); draw(); }, (v) => fmtM(10 ** v));
    const fRot = slider("f6-r", "Rotation limit (degrees)", { min: 0.5, max: 20, step: 0.5, value: st.rot }, (v) => { st.rot = v; unpress(); draw(); }, (v) => `${v}\u00B0`);
    function pick(id) {
      const [, , lt, rot] = PRESETS.find((p) => p[0] === id);
      Object.assign(st, { lt, rot });
      setSlider(fLt, lt, (v) => fmtM(10 ** v)); setSlider(fRot, rot, (v) => `${v}\u00B0`);
      draw();
    }
    function showChips(value) { put(chipBox, chips("Operating point", PRESETS.map(([id, label]) => [id, label]), value, pick)); }
    function unpress() { showChips(null); }
    showChips("a");
    controls.append(chipBox, fLt, fRot);
    draw();
    return {
      setStep(i) {
        step = clampStep(i, fig6Steps.length);
        if (step === 2) { showChips("a"); pick("a"); } else draw();
      },
    };
  },
};

export default [fig1, fig2, fig3, fig4, fig5, fig6];
