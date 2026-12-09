// Chapter F (Training) figures. One per lesson, see figures/CONTRACT.md.
// Pure functions are exported for tests; DOM is touched only inside mount().
// Every number is a teaching value unless a step or caption names a source.

import { h, put, slider, chips, evidence, clampStep } from "./ui.mjs";
import { LOSS_LABEL, weight } from "../labs/f-training.mjs";

export const labPlacement = { "f-robust-loss": "f-objectives" };

// ---------- drawing helpers (DOM only when called) ----------

const W = 560;
const H = 500;
const n1 = (v) => Math.round(v * 10) / 10;
const fmtInt = (v) => Math.round(v).toLocaleString("en-US");

const svgRoot = (label) =>
  h("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label, style: "width:100%;height:auto;max-height:100%;display:block" });

const T = (x, y, s, { size = 13, anchor = "start", fill = "var(--ink)", weight: fw = 400, op } = {}) =>
  h("text", {
    x: n1(x), y: n1(y), "text-anchor": anchor,
    style: `font-size:${Math.max(size, 14)}px;font-weight:${fw};fill:${fill};${op == null ? "" : `opacity:${op};`}`,
  }, s);

const L = (x1, y1, x2, y2, { c = "var(--line)", w = 1, dash, op } = {}) =>
  h("line", {
    x1: n1(x1), y1: n1(y1), x2: n1(x2), y2: n1(y2),
    style: `stroke:${c};stroke-width:${w};${dash ? `stroke-dasharray:${dash};` : ""}${op == null ? "" : `opacity:${op};`}`,
  });

const R = (x, y, w, hh, { fill = "none", c = "var(--line)", sw = 1, rx = 4, dash, op } = {}) =>
  h("rect", {
    x: n1(x), y: n1(y), width: n1(Math.max(0, w)), height: n1(Math.max(0, hh)), rx,
    style: `fill:${fill};stroke:${c};stroke-width:${sw};${dash ? `stroke-dasharray:${dash};` : ""}${op == null ? "" : `opacity:${op};`}`,
  });

const C = (cx, cy, r, { fill = "none", c = "var(--ink)", sw = 1.5 } = {}) =>
  h("circle", { cx: n1(cx), cy: n1(cy), r, style: `fill:${fill};stroke:${c};stroke-width:${sw}` });

const pathOf = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${n1(x)} ${n1(y)}`).join(" ");

const P = (pts, { c = "var(--ink)", w = 2, dash, op } = {}) =>
  h("path", {
    d: pathOf(pts),
    style: `fill:none;stroke:${c};stroke-width:${w};stroke-linejoin:round;stroke-linecap:round;${dash ? `stroke-dasharray:${dash};` : ""}${op == null ? "" : `opacity:${op};`}`,
  });

const arrow = (x1, y1, x2, y2, o = {}) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const tip = (da) => [x2 - 8 * Math.cos(a + da), y2 - 8 * Math.sin(a + da)];
  return [L(x1, y1, x2, y2, { c: "var(--muted)", w: 1.5, ...o }),
    P([tip(0.45), [x2, y2], tip(-0.45)], { c: o.c ?? "var(--muted)", w: 1.5 })];
};


/** Greedy word wrap into lines of at most max characters. */
export function wrap(text, max) {
  const lines = [];
  let cur = "";
  for (const word of String(text).split(" ")) {
    if (cur && cur.length + 1 + word.length > max) { lines.push(cur); cur = word; }
    else cur = cur ? `${cur} ${word}` : word;
  }
  if (cur) lines.push(cur);
  return lines;
}

// chips() redraws its buttons on click but keeps the group node, so sync by index
const pressChip = (group, values, value) =>
  [...group.children].forEach((b, i) => b.setAttribute("aria-pressed", String(values[i] === value)));
const legendNote = (text) =>
  h("p", { class: "small muted", style: "margin:6px 0 0" }, evidence("Illustrative"), " ", text);

const setField = (field, v, fmt) => {
  field.querySelector("input").value = String(v);
  field.querySelector(".fig-readout").textContent = fmt(v);
};

// ---------- 6.1 objectives: residual in the image plane and the pull of a loss ----------

export const OBJ_LOSSES = ["l2", "l1", "huber", "gm", "tanh"];
export const OBJ_C = 10; // kernel width and tanh threshold, in pixels
export const OBJ_REF = 2; // a good pixel, in pixels

/** Gradient of the loss with respect to the residual, up to a constant: how hard one residual pulls. */
export function influence(loss, r, c = OBJ_C) {
  if (loss === "tanh") {
    const t = Math.tanh(r / c); // rho = c tanh(r/c), so rho' = 1 - tanh^2
    return 1 - t * t;
  }
  return r * weight(loss, r, c); // psi = r * IRLS weight
}

/** Pull of a residual of r pixels, as a multiple of the pull of a ref pixel residual. */
export const relativePull = (loss, r, c = OBJ_C, ref = OBJ_REF) => influence(loss, r, c) / influence(loss, ref, c);

export function fmtPull(v) {
  if (v >= 10) return String(Math.round(v));
  if (v >= 1) return v.toFixed(2);
  if (v >= 0.001) return v.toPrecision(2);
  return "under 0.001";
}

const OBJ_LABEL = { ...LOSS_LABEL, tanh: "Tanh clamp (ACE)" };
const OBJ_SHORT = { l2: "L2", l1: "L1", huber: "Huber", gm: "Geman-McClure", tanh: "Tanh clamp" };
const OBJ_DASH = { l2: undefined, l1: "6 4", huber: "2 3", gm: "10 3 2 3", tanh: "14 4" };

const OBJ_STEPS = [
  "A reprojection residual is the pixel gap between where a predicted point lands and where it should.",
  "Under squared error a pixel 400 px off pulls 200 times harder than a pixel 2 px off, so bad pixels dominate.",
  "A tanh clamp with a 10 px threshold lets a 40 px miss pull almost nothing next to a 2 px pixel.",
  "ACE clamps reprojection error with tanh and shrinks the threshold from 50 px to 1 px. Vega's own loss is not published.",
  "Test the loss on a synthetic camera: inside the threshold a residual keeps most of its pull.",
  "Barron's family runs from L2 to Geman-McClure. Softer kernels forgive outliers but are not convex, so start soft.",
];
const OBJ_STATE = [
  { loss: "l2", r: 40 }, { loss: "l2", r: 400 }, { loss: "tanh", r: 40 },
  { loss: "tanh", r: 100 }, { loss: "tanh", r: 8 }, { loss: "gm", r: 40 },
];

function mountObjectives(root) {
  const s = { ...OBJ_STATE[0] };
  const svg = svgRoot("");
  const IX = 20, IY = 20, IS = 0.375; // image 640 x 480 px drawn at 240 x 180
  const PX0 = 70, PX1 = 540, PY0 = 262, PY1 = 424;
  const lx = (r) => PX0 + (Math.log10(r) / Math.log10(500)) * (PX1 - PX0);
  const ly = (v) => PY1 - ((Math.log10(Math.min(Math.max(v, 1e-4), 1e3)) + 4) / 7) * (PY1 - PY0);
  const ticks = [[1e-4, "0.0001"], [1e-2, "0.01"], [1, "1"], [100, "100"]];
  const xs = Array.from({ length: 70 }, (_, i) => 500 ** (i / 69));

  const draw = () => {
    const pull = relativePull(s.loss, s.r);
    const tx = IX + 120 * IS, ty = IY + 100 * IS;
    const px = IX + (120 + s.r * 0.866) * IS, py = IY + (100 + s.r * 0.5) * IS;
    const mx = (tx + px) / 2, my = (ty + py) / 2;
    const curves = OBJ_LOSSES.filter((l) => l !== s.loss).concat(s.loss).map((l) =>
      P(xs.map((r) => [lx(r), ly(relativePull(l, r))]),
        { c: l === s.loss ? "var(--accent)" : "var(--muted)", w: l === s.loss ? 3 : 1.5, dash: OBJ_DASH[l], op: l === s.loss ? 1 : 0.7 }));
    svg.setAttribute("aria-label",
      `Predicted point ${Math.round(s.r)} pixels from the asked pixel. Under ${OBJ_LABEL[s.loss]} it pulls ${fmtPull(pull)} times as hard as a 2 pixel residual.`);
    put(svg,
      R(IX, IY, 240, 180, { fill: "var(--surface)" }),
      T(IX + 6, IY + 172, "Image, 640 by 480 px", { size: 12, fill: "var(--muted)" }),
      L(tx, ty, px, py, { c: "var(--bad)", w: 2 }),
      C(tx, ty, 4.5, { fill: "var(--ink)" }),
      C(px, py, 6, { c: "var(--accent)", sw: 2.5 }),
      T(tx, ty - 12, "asked pixel", { size: 12, anchor: "middle" }),
      T(Math.min(px, 232), py + 22, "prediction", { size: 12, anchor: "middle", fill: "var(--accent)", weight: 600 }),
      s.r > 24 ? T(s.r > 60 ? mx + 12 : px + 12, s.r > 60 ? my + 1 : py + 5, `${fmtInt(s.r)} px`, { size: 12, fill: "var(--bad)", weight: 600 }) : null,
      T(290, 40, "Loss", { size: 12, fill: "var(--muted)" }),
      T(290, 62, OBJ_LABEL[s.loss], { size: 15, weight: 600 }),
      T(290, 100, "Residual", { size: 12, fill: "var(--muted)" }),
      T(290, 124, `${fmtInt(s.r)} px`, { size: 20, weight: 600 }),
      T(290, 160, "Pull next to a 2 px pixel", { size: 12, fill: "var(--muted)" }),
      T(290, 190, `${fmtPull(pull)}${pull >= 0.001 ? "×" : ""}`, { size: 24, weight: 600, fill: "var(--accent)" }),
      T(PX0, 240, "Pull of one pixel against a 2 px pixel, both axes log", { size: 12, fill: "var(--muted)" }),
      ticks.map(([v, t]) => [L(PX0, ly(v), PX1, ly(v), { op: 0.7 }), T(PX0 - 8, ly(v) + 4, t, { size: 12, anchor: "end", fill: "var(--muted)" })]),
      [1, 10, 100].map((r) => [L(lx(r), PY0, lx(r), PY1, { op: 0.7 }), T(lx(r), PY1 + 18, String(r), { size: 12, anchor: "middle", fill: "var(--muted)" })]),
      T((PX0 + PX1) / 2, PY1 + 40, "Residual in pixels", { size: 12, anchor: "middle", fill: "var(--muted)" }),
      L(lx(OBJ_C), PY0, lx(OBJ_C), PY1, { c: "var(--muted)", dash: "4 4" }),
      T(lx(OBJ_C) + 6, PY0 + 14, "threshold 10 px", { size: 12, fill: "var(--muted)" }),
      curves,
      L(lx(s.r), PY0, lx(s.r), PY1, { c: "var(--accent)", w: 1, op: 0.6 }),
      C(lx(s.r), ly(pull), 6, { fill: "var(--accent)", c: "var(--ink)", sw: 1.5 }));
  };

  const resFmt = (v) => `${fmtInt(10 ** v)} px`;
  const resField = slider("f-obj-res", "Outlier residual", { min: 0.3, max: 2.7, step: 0.01, value: Math.log10(s.r) },
    (v) => { s.r = 10 ** v; draw(); }, resFmt);
  const lossChips = chips("Loss", OBJ_LOSSES.map((l) => [l, OBJ_SHORT[l]]), s.loss, (v) => { s.loss = v; draw(); });
  const lossBox = h("div", { class: "fig-controls" }, lossChips, resField);
  put(root, svg, legendNote("Residuals and kernel width are teaching values, not Vega data."), lossBox);
  draw();

  return {
    setStep(i) {
      Object.assign(s, OBJ_STATE[clampStep(i, OBJ_STATE.length)]);
      setField(resField, Math.log10(s.r), resFmt);
      pressChip(lossChips, OBJ_LOSSES, s.loss);
      draw();
    },
  };
}

// ---------- 6.2 confidence: reliability diagram and temperature ----------

export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/** Expected calibration error: bin weighted gap between accuracy and mean confidence. */
export const ece = (bins) => bins.reduce((sum, b) => sum + b.weight * Math.abs(b.acc - b.conf), 0);

/** The three bins of the lesson example. ECE = 0.6 x 0.05 + 0.3 x 0.13 + 0.1 x 0.10 = 0.079. */
export const EXAMPLE_BINS = [
  { weight: 0.6, conf: 0.95, acc: 0.9 },
  { weight: 0.3, conf: 0.75, acc: 0.62 },
  { weight: 0.1, conf: 0.3, acc: 0.2 },
];

const POP_N = 400;
const popZ = (i, zMin, zMax) => zMin + ((i + 0.5) / POP_N) * (zMax - zMin);

/**
 * Toy population of raw logits z with more mass at high confidence (weight exp(z/2)).
 * True accuracy is sigmoid(z / k): k above 1 means the model is overconfident, k = 1 calibrated.
 * Temperature scaling shows confidence sigmoid(z / T), so T = k is the perfect fix.
 */
export function reliability({ T = 1, k = 2, bins = 10, zMin = -3, zMax = 5 } = {}) {
  if (!(T > 0) || !(k > 0)) throw new RangeError("T and k must be above 0");
  const w = Array(bins).fill(0), conf = Array(bins).fill(0), acc = Array(bins).fill(0);
  let total = 0;
  for (let i = 0; i < POP_N; i++) {
    const z = popZ(i, zMin, zMax), wt = Math.exp(0.5 * z), q = sigmoid(z / T);
    const b = Math.min(bins - 1, Math.floor(q * bins));
    w[b] += wt; conf[b] += wt * q; acc[b] += wt * sigmoid(z / k); total += wt;
  }
  const out = [];
  for (let b = 0; b < bins; b++) {
    if (w[b] > 0) out.push({ lo: b / bins, hi: (b + 1) / bins, weight: w[b] / total, conf: conf[b] / w[b], acc: acc[b] / w[b] });
  }
  return {
    bins: out, ece: ece(out),
    meanConf: out.reduce((s, b) => s + b.weight * b.conf, 0),
    meanAcc: out.reduce((s, b) => s + b.weight * b.acc, 0),
  };
}

/** Share of predictions at or above the threshold, and how often those are right. */
export function acceptStats({ T = 1, k = 2, thr = 0.9, zMin = -3, zMax = 5 } = {}) {
  let wAll = 0, wKeep = 0, right = 0;
  for (let i = 0; i < POP_N; i++) {
    const z = popZ(i, zMin, zMax), wt = Math.exp(0.5 * z);
    wAll += wt;
    if (sigmoid(z / T) >= thr) { wKeep += wt; right += wt * sigmoid(z / k); }
  }
  return { share: wKeep / wAll, accuracy: wKeep > 0 ? right / wKeep : 0 };
}

const CONF_K = { over: 2, cal: 1 };
const SLICE_K = 1.8; // the hard slice is this much more overconfident than the rest
const CONF_STEPS = [
  "A confidence is only useful if it matches how often the model is right. Bars below the dashed line mean overconfident.",
  "The solver and the failure report act on a confidence cutoff. At 0.9 an overconfident model accepts answers right under 90% of the time.",
  "In the lesson example three bins give ECE 0.079: the model claims 0.95 and is right 0.90 of the time, and so on.",
  "Temperature scaling fits one number on held out places so confidence matches accuracy. How Vega decides to fail is not published.",
  "A good overall ECE can hide a bad slice. Draw the reliability diagram per condition, such as night.",
  "The raw head ranks predictions but is not a probability until you fit and check it on places the model never trained on.",
];
const CONF_STATE = [
  { mode: "model", model: "over", T: 1, thr: false, slice: false },
  { mode: "model", model: "over", T: 1, thr: true, slice: false },
  { mode: "example" },
  { mode: "model", model: "over", T: 2, thr: true, slice: false },
  { mode: "model", model: "over", T: 2, thr: false, slice: true },
  { mode: "model", model: "over", T: 1, thr: false, slice: false },
];

function mountConfidence(root) {
  const s = { ...CONF_STATE[0] };
  const svg = svgRoot("");
  const X0 = 62, Y0 = 34, S = 320;
  const gx = (c) => X0 + c * S, gy = (a) => Y0 + (1 - a) * S;
  const HB = 58, HY = 476; // histogram max bar height and baseline

  const draw = () => {
    const k = CONF_K[s.model];
    const ex = s.mode === "example";
    const main = ex ? null : reliability({ T: s.T, k });
    const bins = ex ? EXAMPLE_BINS : main.bins;
    const e = ex ? ece(EXAMPLE_BINS) : main.ece;
    const slice = !ex && s.slice ? reliability({ T: s.T, k: k * SLICE_K }) : null;
    const acc = !ex && s.thr ? acceptStats({ T: s.T, k, thr: 0.9 }) : null;
    const meanConf = ex ? 0.6 * 0.95 + 0.3 * 0.75 + 0.1 * 0.3 : main.meanConf;
    const meanAcc = ex ? 0.6 * 0.9 + 0.3 * 0.62 + 0.1 * 0.2 : main.meanAcc;
    const gap = meanConf - meanAcc;
    svg.setAttribute("aria-label",
      `Reliability diagram. ECE ${e.toFixed(3)}. Mean confidence ${meanConf.toFixed(2)}, mean accuracy ${meanAcc.toFixed(2)}.${ex ? " Lesson example with three bins." : ` Temperature ${s.T.toFixed(1)}.`}`);
    const mark = (b, c) => ex
      ? [L(gx(b.conf), gy(b.acc), gx(b.conf), gy(b.conf), { c: "var(--bad)", w: 3 }),
        C(gx(b.conf), gy(b.acc), 8, { fill: "var(--accent)", c: "var(--ink)", sw: 1.5 })]
      : [R(gx(b.lo) + 2, gy(b.acc), S * (b.hi - b.lo) - 4, S * b.acc, { fill: "var(--accent-soft)", c, sw: 1.5, rx: 2 }),
        L(gx(b.conf), gy(b.acc), gx(b.conf), gy(b.conf), { c: "var(--bad)", w: 3 })];
    put(svg,
      T(X0, 20, "Actual accuracy", { size: 12, fill: "var(--muted)" }),
      R(X0, Y0, S, S, { fill: "var(--surface)", rx: 0 }),
      [0, 0.5, 1].map((v) => [
        L(gx(v), Y0, gx(v), Y0 + S, { op: 0.6 }), L(X0, gy(v), X0 + S, gy(v), { op: 0.6 }),
        v === 0 ? null : T(gx(v), Y0 + S + 16, v.toFixed(1), { size: 12, anchor: "middle", fill: "var(--muted)" }),
        T(X0 - 8, gy(v) + 4, v.toFixed(1), { size: 12, anchor: "end", fill: "var(--muted)" })]),
      T(X0 + S / 2, Y0 + S + 32, "Predicted confidence", { size: 12, anchor: "middle", fill: "var(--muted)" }),
      L(gx(0), gy(0), gx(1), gy(1), { c: "var(--muted)", w: 1.5, dash: "5 4" }),
      bins.map((b) => mark(b, "var(--accent)")),
      slice ? [P(slice.bins.map((b) => [gx(b.conf), gy(b.acc)]), { c: "var(--ink)", w: 2, dash: "6 4" }),
        slice.bins.map((b) => R(gx(b.conf) - 4, gy(b.acc) - 4, 8, 8, { fill: "var(--ink)", c: "var(--ink)", rx: 1 }))] : null,
      s.thr && !ex ? [L(gx(0.9), Y0, gx(0.9), Y0 + S, { c: "var(--ink)", w: 1.5, dash: "2 3" }),
        T(gx(0.9) - 4, Y0 + 14, "cutoff 0.9", { size: 12, anchor: "end" })] : null,
      // histogram of how many predictions fall in each bin
      T(X0, HY - HB - 8, "Share of predictions", { size: 12, fill: "var(--muted)" }),
      L(X0, HY, X0 + S, HY),
      bins.map((b) => {
        const wd = ex ? S * 0.1 : S * (b.hi - b.lo);
        const x = ex ? gx(b.conf) - wd / 2 : gx(b.lo);
        const bh = (b.weight / Math.max(...bins.map((q) => q.weight))) * HB;
        return R(x + 2, HY - bh, wd - 4, bh, { fill: "var(--accent-soft)", c: "var(--accent)", rx: 2 });
      }),
      // right column
      T(412, 50, "ECE", { size: 12, fill: "var(--muted)" }),
      T(412, 82, e.toFixed(3), { size: 28, weight: 600, fill: "var(--accent)" }),
      T(412, 112, `Mean confidence ${meanConf.toFixed(2)}`, { size: 12.5 }),
      T(412, 132, `Mean accuracy ${meanAcc.toFixed(2)}`, { size: 12.5 }),
      T(412, 152, Math.abs(gap) <= 0.005 ? "Calibrated" : gap >= 0 ? "Overconfident" : "Underconfident", { size: 12.5, weight: 600, fill: Math.abs(gap) > 0.02 ? "var(--bad)" : "var(--good)" }),
      Math.abs(gap) <= 0.005 ? null : T(412, 170, `by ${Math.abs(gap * 100).toFixed(0)} points`, { size: 12.5, weight: 600, fill: Math.abs(gap) > 0.02 ? "var(--bad)" : "var(--good)" }),
      ex ? null : T(412, 190, `Temperature ${s.T.toFixed(1)}`, { size: 12.5 }),
      acc ? [T(412, 218, "At cutoff 0.9", { size: 12, fill: "var(--muted)" }),
        T(412, 236, `${(acc.share * 100).toFixed(0)}% accepted`, { size: 12.5 }),
        T(412, 254, `${(acc.accuracy * 100).toFixed(0)}% of those right`, { size: 12.5, weight: 600, fill: acc.accuracy < 0.88 ? "var(--bad)" : "var(--good)" })] : null,
      slice ? [T(412, 282, "Night slice", { size: 12, fill: "var(--muted)" }),
        T(412, 300, `ECE ${slice.ece.toFixed(3)}`, { size: 12.5, weight: 600, fill: slice.ece > 0.03 ? "var(--bad)" : "var(--good)" })] : null,
      // legend, each mark has a shape or dash as well as a color
      R(412, 330, 14, 14, { fill: "var(--accent-soft)", c: "var(--accent)", rx: 2 }), T(432, 342, ex ? "Accuracy of a bin" : "Accuracy in bin", { size: 12 }),
      L(412, 362, 426, 362, { c: "var(--bad)", w: 3 }), T(432, 366, "Gap to confidence", { size: 12 }),
      L(412, 384, 426, 384, { c: "var(--muted)", w: 1.5, dash: "5 4" }), T(432, 388, "Perfect calibration", { size: 12 }),
      slice ? [L(412, 406, 426, 406, { c: "var(--ink)", w: 2, dash: "6 4" }), T(432, 410, "Night slice", { size: 12 })] : null);
  };

  const modelChips = chips("Model", [["over", "Overconfident model"], ["cal", "Calibrated model"]], s.model, (v) => { s.model = v; draw(); });
  const tFmt = (v) => v.toFixed(1);
  const tField = slider("f-conf-t", "Temperature", { min: 0.5, max: 4, step: 0.1, value: 1 }, (v) => { s.T = v; draw(); }, tFmt);
  put(root, svg, legendNote("The model, its accuracy curve and the cutoff are toy values, not Vega data."), h("div", { class: "fig-controls" }, modelChips, tField));
  draw();

  return {
    setStep(i) {
      const next = CONF_STATE[clampStep(i, CONF_STATE.length)];
      Object.assign(s, { mode: "model", ...next });
      if (s.mode === "model") setField(tField, s.T, tFmt);
      put(modelChips, ...Object.keys(CONF_K).map((m) =>
        h("button", {
          type: "button", class: "chip", "aria-pressed": String(m === s.model),
          onclick: () => {
            s.model = m;
            for (const [j, b] of [...modelChips.children].entries()) b.setAttribute("aria-pressed", String(Object.keys(CONF_K)[j] === m));
            draw();
          },
        }, m === "over" ? "Overconfident model" : "Calibrated model")));
      draw();
    },
  };
}

// ---------- 6.3 auxiliary tasks: shared trunk, heads and loss weights ----------

export const HEADS = [
  { id: "pose", label: "Pose", loss: "Pose loss", main: true },
  { id: "point", label: "Pointmap", loss: "3D regression" },
  { id: "match", label: "Matching", loss: "InfoNCE" },
  { id: "retr", label: "Retrieval", loss: "Multi similarity" },
  { id: "sem", label: "Semantic", loss: "Text alignment" },
];

/** Loss weight per active head: the main head keeps 1, every auxiliary head gets lambda. */
export const headWeights = (active, lambda) =>
  HEADS.map((hd) => (active.includes(hd.id) ? (hd.main ? 1 : lambda) : 0));

/** Share of the summed loss weight, which is a proxy for each head's pull on the shared encoder. */
export function headShares(active, lambda) {
  const w = headWeights(active, lambda);
  const total = w.reduce((a, b) => a + b, 0);
  return w.map((x) => (total > 0 ? x / total : 0));
}

const ALL_HEADS = HEADS.map((x) => x.id);
const AUX_STEPS = [
  "One encoder feeds several heads. Each head adds a loss term, and the weights decide how hard each one pulls.",
  "A pose is 6 numbers per image. Dense heads supervise thousands of values, which is the signal the pose loss never gives.",
  "MASt3R reports median rotation error 10.8 degrees with matching alone and 3.0 degrees once 3D regression is added.",
  "Niantic describes a map that decodes to a point cloud and answers text queries. Which heads train together is not published.",
  "Log a metric per head and watch gradient conflict. If two heads disagree for long, lower a weight or stop a gradient.",
  "More heads are not free: each costs compute and takes encoder capacity. Keep an ablation switch for every one.",
];
const AUX_STATE = [
  { active: ALL_HEADS, lambda: 0.5, view: "share", note: "Auxiliary weight lambda scales every extra head. The pose head stays at 1.", sub: {} },
  { active: ALL_HEADS, lambda: 0.5, view: "share", note: "Values supervised per image or pair. The 4,096 is MASt3R's sample per pair (published research).",
    sub: { pose: "6 numbers", point: "3 per pixel", match: "4,096 per pair", retr: "1 vector", sem: "text queries" } },
  { active: ["point", "match"], lambda: 1, view: "ablation", note: "", sub: { match: "beta = 1", point: "paired with it" } },
  { active: ["pose", "point", "retr", "sem"], lambda: 0.5, view: "share", note: "Niantic says the map decodes to points, searches by text and beat a retrieval baseline. Matching is not stated.",
    sub: { point: "Niantic says", retr: "Niantic says", sem: "Niantic says" } },
  { active: ALL_HEADS, lambda: 0.2, view: "share", note: "A small weight and a warm up keep a noisy head from hurting the encoder early.", sub: {} },
  { active: ALL_HEADS, lambda: 1, view: "share", note: "At weight 1 the pose loss is one voice in five. Add a head only with an ablation that proves it.", sub: {} },
];

function mountAux(root) {
  const s = { ...AUX_STATE[0] };
  const svg = svgRoot("");
  const BW = 98, GAP = 7.5, X0 = 20;
  const cx = (i) => X0 + i * (BW + GAP) + BW / 2;

  const draw = () => {
    const w = headWeights(s.active, s.lambda), sh = headShares(s.active, s.lambda);
    svg.setAttribute("aria-label",
      `Shared encoder feeding ${s.active.length} active heads at auxiliary weight ${s.lambda.toFixed(2)}. Pose head share ${s.active.includes("pose") ? Math.round(sh[0] * 100) : 0} percent.`);
    let sx = 20;
    const auxNote = wrap(s.note, 72).length === 2 ? wrap(s.note, Math.ceil(s.note.length / 2) + 6) : wrap(s.note, 72);
    put(svg,
      R(190, 8, 180, 30, { fill: "var(--surface)" }),
      T(280, 28, "Image or image pair", { size: 13, anchor: "middle" }),
      arrow(280, 38, 280, 62),
      R(20, 64, 520, 46, { fill: "var(--accent-soft)", c: "var(--accent)", sw: 1.5 }),
      T(280, 92, "Shared encoder (trunk)", { size: 15, anchor: "middle", weight: 600 }),
      HEADS.map((hd, i) => {
        const on = s.active.includes(hd.id);
        const x = X0 + i * (BW + GAP);
        return [
          on ? L(cx(i), 110, cx(i), 148, { c: "var(--accent)", w: 1 + 3 * w[i] }) : L(cx(i), 110, cx(i), 148, { c: "var(--muted)", dash: "3 4", op: 0.5 }),
          R(x, 150, BW, 62, { fill: on ? "var(--surface)" : "none", c: on ? "var(--ink)" : "var(--muted)", sw: on ? 1.5 : 1, dash: on ? undefined : "4 4", op: on ? 1 : 0.55 }),
          T(cx(i), 172, hd.label, { size: 13, anchor: "middle", weight: 600, op: on ? 1 : 0.55 }),
          wrap(hd.loss, 13).map((ln, j, all) => T(cx(i), (all.length > 1 ? 189 : 194) + j * 16, ln, { size: 12, anchor: "middle", fill: "var(--muted)", op: on ? 1 : 0.55 })),
          s.sub[hd.id] && on ? T(cx(i), 232, s.sub[hd.id], { size: 12, anchor: "middle", fill: "var(--accent)", weight: 600 }) : null,
          on ? [R(cx(i) - 20, 330 - 56 * w[i], 40, 56 * w[i], { fill: "var(--accent)", c: "var(--accent)", rx: 2, op: hd.main ? 1 : 0.65 }),
            T(cx(i), 348, `weight ${w[i].toFixed(2)}`, { size: 12, anchor: "middle" })] : null,
        ];
      }),
      L(20, 330, 540, 330),
      T(20, 262, "Loss weight per head", { size: 12, fill: "var(--muted)" }),
      s.view === "share"
        ? [T(20, 382, "Share of the summed loss weight", { size: 12, fill: "var(--muted)" }),
          HEADS.map((hd, i) => {
            if (sh[i] <= 0) return null;
            const wd = sh[i] * 520, x = sx;
            sx += wd;
            return [R(x, 392, wd, 28, { fill: hd.main ? "var(--accent)" : "var(--accent-soft)", c: "var(--surface)", sw: 2, rx: 0 }),
              wd > 44 ? T(x + wd / 2, 411, `${Math.round(sh[i] * 100)}%`, { size: 12, anchor: "middle", weight: 600, fill: hd.main ? "var(--bg)" : "var(--ink)" }) : null];
          }),
          T(20, 440, auxNote[0], { size: 12.5, fill: "var(--muted)" })]
        : [T(20, 382, "Median rotation error in degrees, Map free validation set", { size: 12, fill: "var(--muted)" }),
          T(20, 400, "Published research, MASt3R ablation", { size: 12, fill: "var(--muted)" }),
          [["Matching loss only", 10.8], ["Matching plus 3D regression", 3.0]].map(([name, deg], i) => [
            T(20, 430 + i * 36, name, { size: 12.5 }),
            R(210, 414 + i * 36, (deg / 12) * 280, 26, { fill: i ? "var(--accent)" : "var(--accent-soft)", c: "var(--accent)", rx: 2 }),
            T(210 + (deg / 12) * 280 + 8, 432 + i * 36, `${deg.toFixed(1)} degrees`, { size: 12.5, weight: 600 })])]);
    if (s.view === "share") svg.append(...auxNote.slice(1).map((line, i) => T(20, 458 + i * 18, line, { size: 12.5, fill: "var(--muted)" })));
  };

  const fmt = (v) => v.toFixed(2);
  const lamField = slider("f-aux-lam", "Auxiliary loss weight", { min: 0, max: 1, step: 0.05, value: s.lambda }, (v) => { s.lambda = v; draw(); }, fmt);
  put(root, svg, legendNote("Weights and shares are toy values. The 10.8 and 3.0 degrees are reported by MASt3R."), h("div", { class: "fig-controls" }, lamField));
  draw();

  return {
    setStep(i) {
      Object.assign(s, AUX_STATE[clampStep(i, AUX_STATE.length)]);
      setField(lamField, s.lambda, fmt);
      draw();
    },
  };
}

// ---------- 6.4 teachers: pseudo labels, student and its ceiling ----------

export const RANDOM_C = 0.25; // random teacher errors: the student reproduces a quarter of them
export const BLIND_C = 1; // teacher blind spots: the student copies every one
export const FILTER = { keep: 0.6, wrongLeft: 0.3 }; // illustrative: keeps 6M of 10M, rejects 70% of wrong labels
const FLOOR = 0.03; // error left by limited data, whatever the teacher says

export const filterEps = (eps, on) => (on ? eps * FILTER.wrongLeft : eps);

/**
 * Student accuracy per round of self training. Round 0 is the teacher (error floor + eps).
 * Each round the student keeps a fraction c of the teacher's label errors.
 * agree is how often the round k student matches round k-1 labels, which is what a teacher graded test would report.
 */
export function studentCurve({ eps, c, rounds = 4, floor = FLOOR }) {
  if (!(eps >= 0 && eps <= 1) || !(c >= 0 && c <= 1)) throw new RangeError("eps and c must be in [0, 1]");
  return Array.from({ length: rounds + 1 }, (_, k) => ({
    round: k,
    acc: 1 - floor - eps * c ** k,
    agree: k === 0 ? null : 1 - floor - (1 - c) * eps * c ** (k - 1),
  }));
}

// fixed scatter of 40 label slots so wrong ones stay put while the slider moves
const SCATTER = [7, 22, 13, 35, 2, 28, 18, 39, 10, 31, 5, 24, 15, 37, 0, 26, 20, 33, 9, 12, 29, 4, 38, 16, 23, 1, 34, 8, 27, 19, 36, 11, 30, 6, 25, 14, 32, 3, 21, 17];

const TEACH_STEPS = [
  "A teacher labels images and a student trains on those pseudo labels. Wrong labels are crosses.",
  "If the teacher's errors are blind spots, the student copies them and extra rounds add nothing.",
  "Filter pseudo labels on independent signals. Illustratively, keeping 6M of 10M images drops most wrong labels.",
  "Niantic has not published where Vega's labels come from. Noisy Student and ACE0 show the loop in public work.",
  "Grade the student on clean labels. Agreement with the teacher alone says little about the teacher's errors.",
  "A student graded by its teacher looks near perfect while the clean score stays flat. Keep an independent test.",
];
const TEACH_STATE = [
  { eps: 0.2, kind: "random", filter: "off", rounds: 1, agree: false },
  { eps: 0.2, kind: "blind", filter: "off", rounds: 3, agree: false },
  { eps: 0.2, kind: "random", filter: "on", rounds: 2, agree: false },
  { eps: 0.15, kind: "random", filter: "on", rounds: 4, agree: false },
  { eps: 0.2, kind: "random", filter: "on", rounds: 2, agree: true },
  { eps: 0.2, kind: "blind", filter: "off", rounds: 4, agree: true },
];

function mountTeachers(root) {
  const s = { ...TEACH_STATE[0] };
  const svg = svgRoot("");
  const CX0 = 70, CX1 = 520, CY0 = 296, CY1 = 436;
  const cxr = (k) => CX0 + (k / 4) * (CX1 - CX0);
  const cyr = (a) => CY1 - ((a - 0.5) / 0.5) * (CY1 - CY0);

  const draw = () => {
    const c = s.kind === "blind" ? BLIND_C : RANDOM_C;
    const eff = filterEps(s.eps, s.filter === "on");
    const curve = studentCurve({ eps: eff, c, rounds: 4 });
    const shown = curve.slice(0, s.rounds + 1);
    const wrong = Math.round(eff * 40);
    const last = shown[shown.length - 1];
    svg.setAttribute("aria-label",
      `Teacher labels with ${Math.round(eff * 100)} percent wrong. After ${s.rounds} round${s.rounds === 1 ? "" : "s"} the student is ${(last.acc * 100).toFixed(1)} percent accurate on clean labels, the teacher is ${(curve[0].acc * 100).toFixed(1)} percent.`);
    // fixed slots: slot i is wrong when its rank in SCATTER is below the wrong count
    put(svg,
      R(20, 50, 110, 80, { fill: "var(--accent-soft)", c: "var(--accent)", sw: 1.5 }),
      T(75, 86, "Teacher", { size: 15, anchor: "middle", weight: 600 }),
      T(75, 108, "labels images", { size: 12, anchor: "middle", fill: "var(--muted)" }),
      arrow(134, 90, 176, 90),
      T(190, 24, "Pseudo labels, 40 shown", { size: 12, fill: "var(--muted)" }),
      R(180, 32, 200, 130, { fill: "var(--surface)" }),
      Array.from({ length: 40 }, (_, i) => {
        const x = 197 + (i % 10) * 18.5, y = 52 + Math.floor(i / 10) * 29;
        return SCATTER.indexOf(i) < wrong
          ? [L(x - 5, y - 5, x + 5, y + 5, { c: "var(--bad)", w: 2.5 }), L(x - 5, y + 5, x + 5, y - 5, { c: "var(--bad)", w: 2.5 })]
          : C(x, y, 5, { fill: "var(--accent)", c: "var(--accent)" });
      }),
      T(280, 182, `${wrong} of 40 wrong${s.filter === "on" ? ", kept 6M of 10M images" : ""}`, { size: 12, anchor: "middle" }),
      arrow(384, 90, 426, 90),
      R(430, 50, 110, 80, { fill: "var(--surface)", c: "var(--ink)", sw: 1.5 }),
      T(485, 86, "Student", { size: 15, anchor: "middle", weight: 600 }),
      T(485, 108, "trains on them", { size: 12, anchor: "middle", fill: "var(--muted)" }),
      s.rounds > 1 ? [P([[485, 132], [485, 204], [75, 204], [75, 134]], { c: "var(--muted)", w: 1.5, dash: "5 4" }),
        T(280, 222, "Next round: the student becomes the teacher", { size: 12, anchor: "middle", fill: "var(--muted)" })] : null,
      T(CX0, 258, "Accuracy on clean labels", { size: 12, fill: "var(--muted)" }),
      T(CX1, 258, `${last.round === 0 ? "Teacher" : `Round ${last.round}`}: ${(last.acc * 100).toFixed(1)}%`, { size: 12.5, anchor: "end", weight: 600 }),
      [0.5, 0.75, 1].map((a) => [L(CX0, cyr(a), CX1, cyr(a), { op: 0.7 }), T(CX0 - 8, cyr(a) + 4, `${Math.round(a * 100)}%`, { size: 12, anchor: "end", fill: "var(--muted)" })]),
      [0, 1, 2, 3, 4].map((k) => T(cxr(k), CY1 + 26, k === 0 ? "Teacher" : `Round ${k}`, { size: 12, anchor: "middle", fill: "var(--muted)" })),
      T((CX0 + CX1) / 2, CY1 + 50, "Rounds of self training", { size: 12, anchor: "middle", fill: "var(--muted)" }),
      L(CX0, cyr(curve[0].acc), CX1, cyr(curve[0].acc), { c: "var(--muted)", w: 1.5, dash: "3 4" }),
      T(CX0 + 8, cyr(curve[0].acc) + 16, "teacher level", { size: 12, fill: "var(--muted)" }),
      s.agree ? [P(shown.filter((p) => p.agree != null).map((p) => [cxr(p.round), cyr(p.agree)]), { c: "var(--ink)", w: 2, dash: "6 4" }),
        shown.filter((p) => p.agree != null).map((p) => R(cxr(p.round) - 4.5, cyr(p.agree) - 4.5, 9, 9, { fill: "var(--ink)", c: "var(--ink)", rx: 1 })),
        T(cxr(4), cyr(curve[4].agree) + (s.kind === "blind" ? 18 : -12), "Agreement with the teacher", { size: 12, anchor: "end" })] : null,
      P(shown.map((p) => [cxr(p.round), cyr(p.acc)]), { c: "var(--accent)", w: 3 }),
      shown.map((p) => C(cxr(p.round), cyr(p.acc), 5.5, { fill: "var(--accent)", c: "var(--accent)" })),
      T(cxr(4), s.agree && s.kind !== "blind" ? cyr(curve[0].acc) + 20 : cyr(curve[4].acc) - 16, "Student on clean labels", { size: 12, anchor: "end", fill: "var(--accent)", weight: 600 }));
  };

  const epsFmt = (v) => `${Math.round(v)}%`;
  const epsField = slider("f-teach-eps", "Wrong pseudo labels", { min: 0, max: 40, step: 1, value: Math.round(s.eps * 100) }, (v) => { s.eps = v / 100; draw(); }, epsFmt);
  const kindChips = chips("Kind of teacher error", [["random", "Random errors"], ["blind", "Teacher blind spots"]], s.kind, (v) => { s.kind = v; draw(); });
  const filterChips = chips("Filter", [["off", "No filter"], ["on", "Filter on"]], s.filter, (v) => { s.filter = v; draw(); });
  put(root, svg, legendNote("Error rates, the 6M of 10M filter and the error floor are toy values."), h("div", { class: "fig-controls" }, kindChips, filterChips, epsField));
  draw();

  return {
    setStep(i) {
      Object.assign(s, TEACH_STATE[clampStep(i, TEACH_STATE.length)]);
      setField(epsField, Math.round(s.eps * 100), epsFmt);
      pressChip(kindChips, ["random", "blind"], s.kind);
      pressChip(filterChips, ["off", "on"], s.filter);
      draw();
    },
  };
}

// ---------- 6.5 scaling: error against budget, dense against experts ----------

export const CURVES = {
  dense: { E: 0.5, A: 8, alpha: 0.5 },
  moe: { E: 0.4, A: 6.5, alpha: 0.5 },
  images: { E: 1.5, A: 8, alpha: 0.6 },
  places: { E: 0.4, A: 8, alpha: 0.5 },
  borrowed: { E: 0, A: 8, alpha: 0.5 },
};

/** Illustrative error E + A x^-alpha. x is the budget relative to 1,000 GPU hours (or to one unit of data). */
export function scalingError(kind, x) {
  const c = CURVES[kind];
  if (!c) throw new RangeError(`unknown curve: ${kind}`);
  if (!(x > 0)) throw new RangeError("x must be above 0");
  return c.E + c.A * x ** -c.alpha;
}

/** Equal scaling, Chinchilla style: compute is about model size times data, so each grows by the square root. */
export const splitBudget = (x) => ({ model: Math.sqrt(x), data: Math.sqrt(x) });

/** Least squares line through (log x, log y). Returns y = scale * x^slope. */
export function fitLogLog(points) {
  if (points.length < 2) throw new RangeError("need at least 2 points");
  const lx = points.map((p) => Math.log(p.x)), ly = points.map((p) => Math.log(p.y));
  const n = points.length, mx = lx.reduce((a, b) => a + b, 0) / n, my = ly.reduce((a, b) => a + b, 0) / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (lx[i] - mx) ** 2; sxy += (lx[i] - mx) * (ly[i] - my); }
  const slope = sxy / sxx;
  return { slope, scale: Math.exp(my - slope * mx) };
}

export const STUDY_X = [1, 2.5, 6.3]; // three small runs
const STUDY_NOISE = [1.04, 0.97, 1.02]; // run to run scatter

export const studyRuns = () => STUDY_X.map((x, i) => ({ x, y: scalingError("dense", x) * STUDY_NOISE[i] }));

/** Fit the reducible error (error minus the floor) of the small runs and extrapolate to x. */
export function studyPredict(x) {
  const fit = fitLogLog(studyRuns().map((p) => ({ x: p.x, y: p.y - CURVES.dense.E })));
  return CURVES.dense.E + fit.scale * x ** fit.slope;
}

const VGGT_X = (64 * 9 * 24) / 1000; // 13,824 GPU hours against a 1,000 GPU hour unit
const SCALE_STEPS = [
  "Compute is about model size times data. For compute optimal training both grow together, double the model and double the data.",
  "Count places, not just images. Ten thousand images of one street teach less than ten each of a thousand streets.",
  "Reported anchor: VGGT used 64 A100 GPUs for nine days, 13,824 GPU hours. The error axis here is illustrative.",
  "Niantic says Vega is a mixture of experts and scales with compute. Experts add parameters at similar cost per query.",
  "Run three small sizes first, fit the reducible error against compute, then extrapolate before spending big.",
  "Language scaling laws are not a promise for 3D vision. Real curves can flatten where a borrowed law keeps falling.",
];
const SCALE_STATE = [
  { mode: "compute", curves: ["dense"], vggt: false, study: false, v: 1 },
  { mode: "data", curves: ["images", "places"], vggt: false, study: false, v: 2 },
  { mode: "compute", curves: ["dense"], vggt: true, study: false, v: Math.log10(VGGT_X) },
  { mode: "compute", curves: ["dense", "moe"], vggt: false, study: false, v: 2 },
  { mode: "compute", curves: ["dense"], vggt: false, study: true, v: 2.5 },
  { mode: "compute", curves: ["dense", "borrowed"], vggt: false, study: false, v: 2.8 },
];
const SCALE_STYLE = {
  dense: { name: "Dense model", c: "var(--accent)", w: 3 },
  moe: { name: "Mixture of experts", c: "var(--ink)", w: 3, dash: "9 4" },
  images: { name: "More images, same places", c: "var(--bad)", w: 3, dash: "6 4" },
  places: { name: "More places", c: "var(--accent)", w: 3 },
  borrowed: { name: "Borrowed language law", c: "var(--muted)", w: 2, dash: "2 4" },
};

function mountScaling(root) {
  const s = { ...SCALE_STATE[0] };
  const svg = svgRoot("");
  const PX0 = 70, PX1 = 540, PY0 = 34, PY1 = 316;
  const lx = (x) => PX0 + (Math.log10(x) / 3) * (PX1 - PX0);
  const ly = (v) => PY1 - ((Math.log10(Math.min(Math.max(v, 0.1), 10)) + 1) / 2) * (PY1 - PY0);
  const xs = Array.from({ length: 60 }, (_, i) => 1000 ** (i / 59));
  const xTicks = () => (s.mode === "compute"
    ? [[1, "1K"], [10, "10K"], [100, "100K"], [1000, "1M"]]
    : [[1, "1×"], [10, "10×"], [100, "100×"], [1000, "1000×"]]);
  const vFmt = (v) => (s.mode === "compute" ? `${fmtInt(1000 * 10 ** v)} GPU hours` : `${fmtInt(10 ** v)}× data`);

  const vShort = (v) => (s.mode === "compute" ? fmtInt(1000 * 10 ** v) : `${fmtInt(10 ** v)}×`);

  const draw = () => {
    const x = 10 ** s.v;
    const rows = s.curves.map((k) => ({ k, y: scalingError(k, x), ...SCALE_STYLE[k] }));
    const split = splitBudget(x);
    svg.setAttribute("aria-label",
      `Log log scaling curves, illustrative. At ${vFmt(s.v)} the error is ${rows.map((r) => `${r.name} ${r.y.toFixed(2)}`).join(", ")}.`);
    put(svg,
      T(PX0, 20, "Error, illustrative units, log scale", { size: 12, fill: "var(--muted)" }),
      [[0.1, "0.1"], [1, "1"], [10, "10"]].map(([v, t]) => [L(PX0, ly(v), PX1, ly(v), { op: 0.7 }), T(PX0 - 8, ly(v) + 4, t, { size: 12, anchor: "end", fill: "var(--muted)" })]),
      xTicks().map(([v, t]) => [L(lx(v), PY0, lx(v), PY1, { op: 0.7 }), T(lx(v), PY1 + 18, t, { size: 12, anchor: "middle", fill: "var(--muted)" })]),
      T((PX0 + PX1) / 2, PY1 + 38, s.mode === "compute" ? "Training compute in GPU hours, log scale" : "Training data, relative, log scale", { size: 12, anchor: "middle", fill: "var(--muted)" }),
      s.vggt && s.mode === "compute" ? [L(lx(VGGT_X), PY0, lx(VGGT_X), PY1, { c: "var(--ink)", w: 1.5, dash: "2 3" }),
        T(lx(VGGT_X) + 6, PY0 + 14, "VGGT, 13,824 GPU hours (reported)", { size: 12 })] : null,
      s.curves.map((k) => P(xs.map((xx) => [lx(xx), ly(scalingError(k, xx))]), SCALE_STYLE[k])),
      s.study ? [studyRuns().map((p) => R(lx(p.x) - 5, ly(p.y) - 5, 10, 10, { fill: "var(--ink)", c: "var(--ink)", rx: 1 })),
        P(xs.filter((xx) => xx >= STUDY_X[2]).map((xx) => [lx(xx), ly(studyPredict(xx))]), { c: "var(--ink)", w: 2, dash: "2 3" })] : null,
      L(lx(x), PY0, lx(x), PY1, { c: "var(--accent)", w: 1.5, op: 0.6 }),
      rows.map((r) => C(lx(x), ly(r.y), 6, { fill: r.c, c: "var(--ink)", sw: 1.5 })),
      rows.map((r, i) => [
        L(PX0, 372 + i * 20, PX0 + 28, 372 + i * 20, { c: r.c, w: r.w, dash: r.dash }),
        T(PX0 + 36, 376 + i * 20, `${r.name}: error ${r.y.toFixed(2)}`, { size: 12.5 })]),
      s.study ? [R(PX0 + 6, 372 + rows.length * 20 - 5, 10, 10, { fill: "var(--ink)", c: "var(--ink)", rx: 1 }),
        T(PX0 + 36, 376 + rows.length * 20, `Three small runs and the dotted fit: predicts ${studyPredict(x).toFixed(2)} here`, { size: 12.5 })] : null,
      s.mode === "compute"
        ? T(PX0, 480, `Budget ×${x.toFixed(x < 10 ? 1 : 0)}: model ×${split.model.toFixed(1)} and data ×${split.data.toFixed(1)} under equal scaling`, { size: 12.5, fill: "var(--muted)" })
        : T(PX0, 480, "More places keep paying where more images of the same places flatten out", { size: 12.5, fill: "var(--muted)" }));
  };

  const vField = slider("f-scale-v", "Budget", { min: 0, max: 3, step: 0.05, value: s.v }, (v) => { s.v = v; draw(); }, vShort);
  const modeChips = chips("Scale what", [["compute", "Compute"], ["data", "Data"]], s.mode, (v) => {
    s.mode = v;
    s.curves = v === "compute" ? ["dense", "moe"] : ["images", "places"];
    s.vggt = false; s.study = false;
    setField(vField, s.v, vShort);
    draw();
  });
  put(root, svg, legendNote("The error curves are toy power laws. Only the VGGT GPU hours are a reported number."), h("div", { class: "fig-controls" }, modeChips, vField));
  draw();

  return {
    setStep(i) {
      Object.assign(s, SCALE_STATE[clampStep(i, SCALE_STATE.length)]);
      pressChip(modeChips, ["compute", "data"], s.mode);
      setField(vField, s.v, vShort);
      draw();
    },
  };
}

// ---------- 6.6 infrastructure: loader, GPUs and checkpoints ----------

export const DATASET = { images: 1e8, kb: 150, shardGb: 1 };
export const datasetSize = ({ images, kb, shardGb } = DATASET) => {
  const tb = (images * kb) / 1e9;
  return { tb, shards: Math.round((tb * 1000) / shardGb) };
};

/** Throughput of one pass: the GPUs want demand images a second, the loader supplies loaderRate. */
export function throughput({ gpus, perGpu, loaderRate, images = DATASET.images }) {
  if (!(gpus > 0) || !(perGpu > 0) || !(loaderRate > 0)) throw new RangeError("gpus, perGpu and loaderRate must be above 0");
  const demand = gpus * perGpu;
  const rate = Math.min(demand, loaderRate);
  const util = rate / demand;
  const passHours = images / rate / 3600;
  return { demand, rate, util, wait: 1 - util, passHours, gpuHours: passHours * gpus };
}

const INFRA_STAGES = [
  ["Shards", "15,000 × 1 GB"],
  ["Loader", "decode, shuffle"],
  ["GPUs", "FSDP, bfloat16"],
  ["Checkpoints", "sharded, async"],
];
const INFRA_STEPS = [
  "Three systems problems: feeding images fast enough, fitting the model across GPUs, and keeping half precision stable.",
  "A GPU that waits on the loader costs the same per hour as a busy one. Here a slow loader leaves 40% of the GPUs idle.",
  "15 TB in 15,000 shards of 1 GB. 64 GPUs at 100 images a second need 4.3 hours for one pass.",
  "Reported anchor: VGGT trained on 64 A100 GPUs for nine days. Niantic has not published Vega's hardware.",
  "Save sharded checkpoints without stalling, test a restore, and evaluate every checkpoint on held out places.",
  "Profile loader wait before touching the model. If it passes a few percent, add workers or prefetch.",
];
const INFRA_STATE = [
  { gpus: 64, perGpu: 100, loader: 8000, hi: [1, 2], note: "Pack images into tar shards, read each one sequentially, and give each rank its own shards." },
  { gpus: 64, perGpu: 100, loader: 3800, hi: [2], note: "Idle GPUs are wasted money. Compare what the GPUs want with what the loader supplies." },
  { gpus: 64, perGpu: 100, loader: 8000, hi: [0], note: "100M images at about 150 KB: 15 TB. 6,400 images a second needs 100,000,000 / 6,400, about 15,600 seconds." },
  { gpus: 64, perGpu: 100, loader: 8000, hi: [2], note: "VGGT, reported: 64 GPUs × 9 days × 24 hours = 13,824 GPU hours. The 4.3 hour pass here is a toy number." },
  { gpus: 64, perGpu: 100, loader: 8000, hi: [3], note: "Eight checkpoints per pass is a toy schedule. Each one gets a quick evaluation, not only the final model." },
  { gpus: 64, perGpu: 100, loader: 5000, hi: [1], note: "Loader wait above about 3% of step time means too few workers, small reads or one slow shard." },
];

function mountInfra(root) {
  const s = { ...INFRA_STATE[0] };
  const svg = svgRoot("");

  const draw = () => {
    const t = throughput({ gpus: s.gpus, perGpu: s.perGpu, loaderRate: s.loader });
    const { tb, shards } = datasetSize();
    const dom = Math.max(t.demand, s.loader);
    const bw = (v) => (v / dom) * 520;
    const flag = t.wait > 0.03;
    svg.setAttribute("aria-label",
      `Training pipeline with ${s.gpus} GPUs wanting ${fmtInt(t.demand)} images a second and a loader supplying ${fmtInt(s.loader)}. GPU utilization ${Math.round(t.util * 100)} percent. One pass takes ${t.passHours.toFixed(1)} hours.`);
    const note = wrap(s.note, 66);
    put(svg,
      T(20, 22, `100 million images at about 150 KB each: ${tb} TB in ${fmtInt(shards)} shards`, { size: 12, fill: "var(--muted)" }),
      INFRA_STAGES.map(([name, sub], i) => {
        const x = 20 + i * 136, on = s.hi.includes(i);
        return [R(x, 36, 112, 62, { fill: on ? "var(--accent-soft)" : "var(--surface)", c: on ? "var(--accent)" : "var(--line)", sw: on ? 2 : 1 }),
          T(x + 56, 62, name, { size: 14, anchor: "middle", weight: 600 }),
          T(x + 56, 82, sub, { size: 12, anchor: "middle", fill: "var(--muted)" }),
          i < 3 ? arrow(x + 114, 67, x + 134, 67) : null];
      }),
      T(20, 134, `GPUs want ${fmtInt(t.demand)} images a second`, { size: 12.5 }),
      R(20, 142, bw(t.demand), 24, { fill: "var(--accent-soft)", c: "var(--accent)" }),
      T(20, 192, `Loader supplies ${fmtInt(s.loader)} images a second`, { size: 12.5 }),
      R(20, 200, bw(s.loader), 24, { fill: "var(--surface)", c: "var(--ink)", sw: 1.5 }),
      t.wait > 0 ? R(20 + bw(s.loader), 200, bw(t.demand) - bw(s.loader), 24, { c: "var(--bad)", dash: "4 3", sw: 1.5 }) : null,
      t.wait > 0 ? T(20 + bw(s.loader) + 8, 217, "GPUs wait", { size: 12, weight: 600, fill: "var(--bad)" }) : null,
      T(20, 254, "GPU utilization", { size: 12.5 }),
      R(20, 262, 520, 20, { fill: "var(--surface)" }),
      R(20, 262, 520 * t.util, 20, { fill: "var(--accent)", c: "var(--accent)" }),
      T(20 + Math.max(520 * t.util - 8, 48), 277, `${Math.round(t.util * 100)}%`, { size: 12.5, anchor: "end", weight: 600, fill: "var(--bg)" }),
      [["Loader wait", `${(t.wait * 100).toFixed(0)}%`, flag ? "var(--bad)" : "var(--good)", flag ? "above 3%" : "under 3%"],
        ["One pass over the data", `${t.passHours.toFixed(1)} h`, "var(--ink)", `${fmtInt(t.rate)} images a second`],
        ["GPU hours for one pass", fmtInt(t.gpuHours), "var(--ink)", `${s.gpus} GPUs`]].map(([label, val, col, sub], i) => {
        const x = 20 + i * 190;
        return [T(x, 304, label, { size: 12, fill: "var(--muted)" }), T(x, 338, val, { size: 26, weight: 600, fill: col }), T(x, 360, sub, { size: 12, fill: "var(--muted)" })];
      }),
      T(20, 396, "One pass, with checkpoints", { size: 12, fill: "var(--muted)" }),
      L(20, 414, 540, 414, { c: "var(--ink)", w: 1.5 }),
      Array.from({ length: 9 }, (_, i) => {
        const x = 20 + (i / 8) * 520, on = s.hi.includes(3);
        return i === 0 || i === 8
          ? L(x, 406, x, 422, { c: "var(--ink)", w: 1.5 })
          : [L(x, 404, x, 424, { c: on ? "var(--accent)" : "var(--muted)", w: on ? 3 : 1.5 })];
      }),
      T(20, 440, "0 h", { size: 12, fill: "var(--muted)" }),
      T(540, 440, `${t.passHours.toFixed(1)} h`, { size: 12, anchor: "end", fill: "var(--muted)" }),
      note.map((line, i) => T(20, 462 + i * 18, line, { size: 12.5, fill: "var(--muted)" })));
  };

  const f1 = slider("f-infra-gpus", "GPUs", { min: 8, max: 256, step: 8, value: s.gpus }, (v) => { s.gpus = v; draw(); }, (v) => String(v));
  const f2 = slider("f-infra-per", "Images per second per GPU", { min: 20, max: 300, step: 10, value: s.perGpu }, (v) => { s.perGpu = v; draw(); }, (v) => String(v));
  const f3 = slider("f-infra-load", "Loader supply, images per second", { min: 1000, max: 40000, step: 200, value: s.loader }, (v) => { s.loader = v; draw(); }, fmtInt);
  put(root, svg, legendNote("Throughput, loader supply and checkpoint spacing are toy values. VGGT's GPU hours are reported."), h("div", { class: "fig-controls" }, f1, f2, f3));
  draw();

  return {
    setStep(i) {
      Object.assign(s, INFRA_STATE[clampStep(i, INFRA_STATE.length)]);
      setField(f1, s.gpus, String); setField(f2, s.perGpu, String); setField(f3, s.loader, fmtInt);
      draw();
    },
  };
}

// ---------- registry ----------

export default [
  {
    lesson: "f-objectives",
    title: "A capped loss stops hopeless pixels from steering the model",
    caption: "Illustrative. The curve shows how hard one residual pulls on the network compared with a good 2 px pixel, for five loss shapes. Drag the residual and pick a loss.",
    steps: OBJ_STEPS,
    mount: (root) => mountObjectives(root),
  },
  {
    lesson: "f-confidence",
    title: "Confidence is useful only if it matches how often the model is right",
    caption: "Illustrative. Each bar is the real accuracy of predictions that share a confidence. **Temperature** stretches or squeezes confidence until the bars meet the dashed line.",
    steps: CONF_STEPS,
    mount: (root) => mountConfidence(root),
  },
  {
    lesson: "f-aux-tasks",
    title: "Extra heads give the shared encoder more to learn from",
    caption: "Illustrative weights. Raise the **auxiliary weight** to see the pose loss become one voice among several. The ablation numbers come from MASt3R.",
    steps: AUX_STEPS,
    mount: (root) => mountAux(root),
  },
  {
    lesson: "f-teachers",
    title: "A student can pass its teacher only if the errors are not shared",
    caption: "Illustrative. Random label errors average out over rounds. **Blind spots** are copied, and grading by the teacher hides them.",
    steps: TEACH_STEPS,
    mount: (root) => mountTeachers(root),
  },
  {
    lesson: "f-scaling",
    title: "Diversity and experts bend the scaling curve",
    caption: "Illustrative power laws on log log axes. Slide the **budget** along each curve. Only the VGGT GPU hours are a reported number.",
    steps: SCALE_STEPS,
    mount: (root) => mountScaling(root),
  },
  {
    lesson: "f-infra",
    title: "The loader decides whether the GPUs stay busy",
    caption: "Illustrative. Make the loader slower than the GPUs and watch utilization, pass time and GPU hours move. The 15 TB sum is the lesson example.",
    steps: INFRA_STEPS,
    mount: (root) => mountInfra(root),
  },
];
