// Chapter H figures: one scroll-driven figure per lesson. See figures/CONTRACT.md.
// Pure data and math are exported for Node tests; all DOM work happens inside mount().
import { h, put, slider, chips, clampStep } from "./ui.mjs";
import { generateAttempts, metricsAt, mulberry32 } from "../labs/h-evaluation.mjs";
import vega from "../content/vega.mjs";

export const labPlacement = { "h-calibration": "h-failures" };

// ---------- pure data and math ----------

export const BENCH_KEYS = ["7-Scenes", "Cambridge", "Indoor6", "Wayspots", "RIO10", "avg"];

/** Mean position error in cm for one row of Niantic's table. key is a dataset name or "avg". */
export const benchValue = (row, key) => Number(key === "avg" ? row.avg : row.sets[BENCH_KEYS.indexOf(key)]);

/** Rows sorted by error, lowest first. The sort is stable, so ties keep table order. */
export const rankedBy = (rows, key) => [...rows].sort((a, b) => benchValue(a, key) - benchValue(b, key));

/** 1 plus the number of methods with a strictly lower error. */
export function rankOf(rows, method, key) {
  const row = rows.find((r) => r.method === method);
  if (!row) throw new RangeError(`unknown method ${method}`);
  return 1 + rows.filter((r) => benchValue(r, key) < benchValue(row, key)).length;
}

/** Bar length on a log(1 + v) scale, so 1 cm and 484 cm both stay readable. */
export const logLen = (v, max, len) => (Math.log1p(v) / Math.log1p(max)) * len;

/** Standard error of a success rate p measured on n queries. */
export const standardError = (p, n) => Math.sqrt((p * (1 - p)) / n);

/** True when a delta is no bigger than the seed noise floor. */
export const isNoise = (delta, floor) => Math.abs(delta) <= floor;

export const SLICES = [
  ["all", "All queries"],
  ["easy", "Easy sets"],
  ["night", "Night and years apart"],
];

// Illustrative deltas in median error (cm) against the base run, per slice. Never Vega data.
export const ABLATION_ROWS = [
  {
    id: "tokens", label: "Map token budget",
    cells: [
      { setting: "64", delta: { all: 17, easy: 7, night: 30 }, note: "Median 31 cm and a 0.2 MB map, against 14 cm and 0.8 MB at base." },
      { setting: "256", base: true, note: "Base: median 14 cm, map 0.8 MB. The knee of the curve." },
      { setting: "1,024", delta: { all: -2, easy: -1, night: -3 }, note: "Buys 2 cm for four times the storage: a 3.1 MB map." },
    ],
  },
  {
    id: "pose", label: "Pose conditioning",
    cells: [
      { setting: "posed only", delta: { all: 1, easy: 0, night: 2 }, note: "Close to base, but it cannot map from unposed images." },
      { setting: "mixed", base: true, note: "Base: one model serves posed and unposed mapping." },
      { setting: "unposed only", delta: { all: 4, easy: 1, night: 7 }, note: "Loses the benefit of known poses when they exist." },
    ],
  },
  {
    id: "gap", label: "Min time gap",
    cells: [
      { setting: "0 days", delta: { all: 3, easy: 1, night: 9 }, note: "No time gap data: costs 1 cm on easy sets, 9 cm at night." },
      { setting: "30 days", base: true, note: "Base: episodes pair captures at least a month apart." },
      { setting: "365 days", delta: { all: -1, easy: 0, night: -2 }, note: "Helps the years apart slice, but fewer episodes qualify." },
    ],
  },
  {
    id: "abstain", label: "Abstention head",
    cells: [
      { setting: "off", delta: { all: 0, easy: 0, night: 0 }, note: "Median error is unchanged. Wrong but accepted rises from 3% to 9% at 90% coverage." },
      { setting: "on", base: true, note: "Base: a learned reject option. Compare accuracy of accepted at fixed coverage." },
      null,
    ],
  },
  {
    id: "lod", label: "LOD levels",
    cells: [
      { setting: "1 level", delta: { all: 2, easy: 0, night: 4 }, note: "No coarse to fine step: harder at night and across large areas." },
      { setting: "3 levels", base: true, note: "Base: coarse localization, then a fine map." },
      null,
    ],
  },
];

/** Delta in cm of a grid cell on a slice; the base cell is 0 by definition. */
export const cellDelta = (cell, slice) => (cell.base ? 0 : cell.delta[slice]);

export const MODES = [
  { id: "all", label: "All scenes", diff: "mixed", seed: 7, g: 1, w: 1 },
  { id: "repeat", label: "Repetitive texture", diff: "hard", seed: 21, g: 1, w: 0.35 },
  { id: "night", label: "Night", diff: "hard", seed: 22, g: 1, w: 0.8 },
  { id: "construction", label: "Construction", diff: "hard", seed: 23, g: 1, w: 0.6 },
  { id: "glass", label: "Glass", diff: "hard", seed: 24, g: 2, w: 1 },
];

const ERR_BOUND_CM = 25;

/**
 * Illustrative errors for synthetic attempts: correct ones land in 1.5 to 24 cm, wrong ones in 30 to 600 cm.
 * Deterministic for a given seed.
 */
export function withErrors(attempts, seed = 11) {
  const rng = mulberry32(seed);
  return attempts.map((a) => ({
    ...a,
    err: a.correct ? 1.5 * Math.exp(rng() * Math.log(16)) : 30 * Math.exp(rng() * Math.log(20)),
  }));
}

/**
 * Synthetic attempts for one failure mode. The score is raised to g (a glass wall makes the model
 * honestly unsure) and, for wrong answers, to g * w (w < 1 makes wrong answers look more confident,
 * as perceptual aliasing does). Illustrative, from the chapter lab's generator.
 */
export function modeAttempts(modeId, n = 300) {
  const m = MODES.find((x) => x.id === modeId);
  if (!m) throw new RangeError(`unknown failure mode ${modeId}`);
  const tuned = generateAttempts({ n, seed: m.seed, difficulty: m.diff }).map((a) => ({
    ...a,
    score: a.score ** (a.correct ? m.g : m.g * m.w),
  }));
  return withErrors(tuned, m.seed + 100);
}

/** Query funnel for n queries: each rate in [0, 1] applies to the survivors of the stage before it. */
export function funnel({ answer, correct, onTime }, n = 1000) {
  const answered = n * answer;
  const right = answered * correct;
  const placed = right * onTime;
  return {
    queries: n, answered, correct: right, placed,
    abstained: n - answered, falseAccepted: answered - right, successRate: placed / n,
  };
}

/** Lower bounds from "images (and m²) mapped in under `seconds`". */
export const throughput = (images, m2, seconds) => ({ imagesPerSecond: images / seconds, m2PerSecond: m2 / seconds });

/** Illustrative cost of one district build: gpus * dollars per GPU hour * minutes / 60. */
export const buildCost = (gpus, dollarsPerHour, minutes) => gpus * dollarsPerHour * (minutes / 60);

/** Illustrative cost per million queries when each query holds one GPU for `ms`. */
export const costPerMillionQueries = (dollarsPerHour, ms) => (dollarsPerHour / 3600) * (ms / 1000) * 1e6;

export const lognormalPdf = (x, mu, sigma) =>
  x <= 0 ? 0 : Math.exp(-((Math.log(x) - mu) ** 2) / (2 * sigma * sigma)) / (x * sigma * Math.sqrt(2 * Math.PI));

// Whiteboard boxes. basis: "niantic" boxes follow Niantic's description, "inferred" boxes are our reconstruction.
export const BOXES = [
  { id: "req", group: "all", from: 0, basis: "niantic", x: 8, y: 4, w: 538, h: 70, title: "1 Requirements and SLAs",
    lines: ["Query under 100 ms on average · a few MB per street", "500,000 images mapped in under 5 minutes · pose or failure"], metric: "" },
  { id: "data", group: "data", from: 0, basis: "niantic", x: 8, y: 100, w: 170, h: 106, title: "2 Data engine",
    lines: ["Same places, several", "times, co-registered,", "split by place"], metric: "metric: pGT error" },
  { id: "episodes", group: "data", from: 1, basis: "inferred", x: 192, y: 100, w: 170, h: 106, title: "3 Episodes",
    lines: ["Mapping + query sets,", "overlap and time gap", "sizing: ~55,000 tokens"], metric: "metric: place splits" },
  { id: "model", group: "mapping", from: 1, basis: "inferred", x: 376, y: 100, w: 170, h: 106, title: "4 to 6 Model",
    lines: ["Encoder, compiler,", "decoder, solver", ""], metric: "metric: median error" },
  { id: "mapper", group: "mapping", from: 2, basis: "niantic", x: 8, y: 220, w: 170, h: 106, title: "7 Mapping service",
    lines: ["Images to a neural", "map in seconds", "sizing: ~220 TFLOP/s"], metric: "metric: build time" },
  { id: "store", group: "mapping", from: 2, basis: "niantic", x: 192, y: 220, w: 170, h: 106, title: "8 Map store",
    lines: ["A few MB per street,", "LOD, versioned", "sizing: ~3.1 MB a map"], metric: "metric: MB/street" },
  { id: "query", group: "serving", from: 3, basis: "niantic", x: 376, y: 220, w: 170, h: 106, title: "Query service",
    lines: ["Image to pose in", "under 100 ms, or fail", "15+20+15+30+20 ms"], metric: "metric: p95 latency" },
  { id: "eval", group: "eval", from: 4, basis: "inferred", x: 8, y: 356, w: 360, h: 90, title: "9 Evaluation loop",
    lines: ["Five datasets, ablations, calibration", "Per slice, nightly, false accept gate"], metric: "metric: false accepts" },
  { id: "fallback", group: "serving", from: 4, basis: "inferred", x: 376, y: 356, w: 170, h: 90, title: "Fallback",
    lines: ["Retrieval baseline,", "hloc style, shippable"], metric: "metric: gap to model" },
];

export const ARROWS = [
  { from: "data", to: "episodes", path: [[178, 153], [192, 153]] },
  { from: "episodes", to: "model", path: [[362, 153], [376, 153]] },
  { from: "model", to: "query", path: [[461, 206], [461, 220]] },
  { from: "mapper", to: "store", path: [[178, 273], [192, 273]] },
  { from: "store", to: "query", path: [[362, 273], [376, 273]] },
  { from: "query", to: "eval", path: [[430, 326], [430, 331], [190, 331], [190, 356]] },
  { from: "fallback", to: "query", path: [[490, 356], [490, 326]] },
  { from: "eval", to: "data", path: [[8, 401], [3, 401], [3, 153], [8, 153]] },
];

export const GROUPS = [
  ["all", "All"], ["data", "Data engine"], ["mapping", "Mapping"], ["serving", "Serving"], ["eval", "Eval loop"],
];

/** Boxes on the whiteboard at a scroll step. */
export const visibleBoxes = (step) => BOXES.filter((b) => b.from <= step);

/** Arrows whose two boxes are both on the whiteboard at a scroll step. */
export const visibleArrows = (step) => {
  const ids = new Set(visibleBoxes(step).map((b) => b.id));
  return ARROWS.filter((a) => ids.has(a.from) && ids.has(a.to));
};

export const RISKS = [
  { id: "rights", chip: "Rights", label: "Data rights", from: 0, to: 30, fix: "Provenance manifest, consent per source, opt out handling" },
  { id: "labels", chip: "Labels", label: "Ground truth quality", from: 0, to: 60, fix: "Measure pGT error per source and down weight the worst" },
  { id: "scale", chip: "Scale", label: "Scale", from: 30, to: 90, fix: "Run small scale curves early, then choose what to scale" },
  { id: "leak", chip: "Leakage", label: "Leakage", from: 0, to: 90, fix: "Split by place and time, exclude benchmark places" },
  { id: "calib", chip: "Calibration", label: "Abstention calibration", from: 60, to: 90, fix: "Make a false accept budget a release gate" },
];

// ---------- SVG helpers (DOM only when called) ----------

const W = 560;
const H = 440;
const INK = "var(--ink)";
const MUTED = "var(--muted)";
const LINE = "var(--line)";
const fmtInt = (n) => Math.round(n).toLocaleString("en-US");
const pct1 = (v) => `${(v * 100).toFixed(1)}%`;

const txt = (x, y, s, { size = 13, weight = 400, fill = INK, anchor = "start" } = {}) =>
  h("text", { x, y, "text-anchor": anchor, style: `font-size:${Math.max(14, size)}px;font-weight:${weight};fill:${fill}` }, String(s));

const rect = (x, y, w, hh, { fill = "none", stroke = LINE, dash, sw = 1, rx = 6, op } = {}) =>
  h("rect", {
    x, y, width: w, height: hh, rx,
    style: `fill:${fill};stroke:${stroke};stroke-width:${sw};${dash ? `stroke-dasharray:${dash};` : ""}${op != null ? `opacity:${op};` : ""}`,
  });

const line = (x1, y1, x2, y2, { stroke = LINE, sw = 1, dash } = {}) =>
  h("line", { x1, y1, x2, y2, style: `stroke:${stroke};stroke-width:${sw};${dash ? `stroke-dasharray:${dash};` : ""}` });

/** Polyline with an arrowhead at the last point. */
function arrow(pts, { dash, stroke = INK } = {}) {
  const [a, b] = pts.slice(-2);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const head = [[0, 0], [-8, -4], [-8, 4]]
    .map(([dx, dy]) => `${(b[0] + dx * Math.cos(ang) - dy * Math.sin(ang)).toFixed(1)},${(b[1] + dx * Math.sin(ang) + dy * Math.cos(ang)).toFixed(1)}`)
    .join(" ");
  return h("g", {},
    h("polyline", { points: pts.map((p) => p.join(",")).join(" "), style: `fill:none;stroke:${stroke};stroke-width:1.5;${dash ? `stroke-dasharray:${dash};` : ""}` }),
    h("polygon", { points: head, style: `fill:${stroke}` }));
}

// Evidence labels drawn in the SVG, styled like the book's .tag-ev chips.
const TAG_STYLE = {
  "Niantic says": { fill: "var(--accent)", stroke: "var(--accent)", ink: "#fff" },
  "Published research": { fill: "none", stroke: INK, ink: INK, sw: 2 },
  Reported: { fill: INK, stroke: INK, ink: "var(--bg)" },
  Inferred: { fill: "none", stroke: MUTED, ink: MUTED, dash: "4 3" },
  Illustrative: { fill: "var(--accent-soft)", stroke: "var(--accent)", ink: "var(--accent)", dash: "2 2" },
};
function tag(x, y, label) {
  const s = TAG_STYLE[label];
  const w = Math.round(label.length * 8.4 + 16);
  return [
    rect(x, y, w, 18, { fill: s.fill, stroke: s.stroke, dash: s.dash, sw: s.sw ?? 1, rx: 9 }),
    txt(x + w / 2, y + 13, label, { size: 12, fill: s.ink, anchor: "middle", weight: 600 }),
  ];
}

/** Text lines on an opaque patch, so labels stay readable over plotted points. */
function note(x, y, lines, { anchor = "start" } = {}) {
  const w = Math.max(...lines.map((l) => l.length)) * 8.4 + 14;
  const left = anchor === "end" ? x - w : x;
  return [
    rect(left, y, w, lines.length * 16 + 8, { fill: "var(--surface)", stroke: LINE, rx: 4 }),
    lines.map((l, i) => txt(anchor === "end" ? x - 7 : x + 7, y + 17 + i * 16, l, { size: 12, anchor })),
  ];
}

/** Fade a node in with a CSS transition on opacity. */
function appear(node) {
  node.style.opacity = "0";
  node.style.transition = "opacity 500ms var(--ease)";
  requestAnimationFrame(() => requestAnimationFrame(() => { node.style.opacity = "1"; }));
}

/**
 * Shared scaffold: an SVG redrawn by draw(step), plus optional controls below.
 * draw returns { label, nodes }. setStep is idempotent; redraw() repaints after a control changes.
 */
function build(root, reducedMotion, controls, draw) {
  const svg = h("svg", {
    viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "",
    style: "width:100%;height:auto;max-height:100%;display:block",
  });
  const layer = h("g");
  svg.append(layer);
  put(root, svg, controls.length ? h("div", { class: "fig-controls" }, controls) : null);
  let step = 0;
  const paint = (fade) => {
    const { label, nodes, height } = draw(step);
    svg.setAttribute("viewBox", `0 0 ${W} ${height ?? H}`);
    put(layer, nodes);
    svg.setAttribute("aria-label", label);
    if (fade && !reducedMotion) appear(layer);
  };
  paint(false);
  return {
    setStep(i) { if (i !== step) { step = i; paint(true); } },
    redraw() { paint(false); },
    get step() { return step; },
  };
}

// ---------- figure 1: benchmarks ----------

const DATASETS = [
  { id: "7-Scenes", level: 1, name: "easy", what: "Seven small indoor rooms, handheld Kinect, KinectFusion tracks", claim: "Tests: a regression guard on static, well mapped rooms" },
  { id: "Cambridge", level: 1, name: "easy", what: "Five outdoor urban scenes with traffic and weather change, SfM poses", claim: "Tests: a regression guard outdoors, with people and weather" },
  { id: "Indoor6", level: 2, name: "medium", what: "Six larger indoor scenes filmed over several days, COLMAP poses", claim: "Tests: change over several days indoors" },
  { id: "Wayspots", level: 3, name: "hard", what: "Ten small outdoor places, two phone scans each: one maps, one queries", claim: "Tests: sparse coverage from one scan to another" },
  { id: "RIO10", level: 3, name: "hard", what: "Long term indoor change, adapted from 3RScan", claim: "Tests: long term change, which is still unsolved" },
];
const EXTRA_DATASETS = [
  { id: "Map-free", claim: "Add for a rebuild: the one image claim, with a confidence estimate" },
  { id: "Aachen Day-Night", claim: "Add for a rebuild: the night claim" },
];

function benchDraw(step, state) {
  const rows = vega.benchmarks;
  const nodes = [];
  const key = state.key;
  const sel = DATASETS.find((d) => d.id === key);
  let label;

  if (step <= 1) {
    const strip = [["Mapping", "images"], ["Query", "images"], ["Reference", "from an algorithm"], ["Metric", "agreement"]];
    strip.forEach(([a, b], i) => {
      const x = 4 + i * 142;
      nodes.push(rect(x, 6, 126, 52, { stroke: i === 2 ? "var(--accent)" : LINE, sw: i === 2 ? 2 : 1 }),
        txt(x + 63, 27, a, { size: 15, weight: 600, anchor: "middle" }),
        txt(x + 63, 47, b, { size: 14, fill: MUTED, anchor: "middle" }));
      if (i < 3) nodes.push(arrow([[x + 126, 32], [x + 142, 32]]));
    });
    const list = step === 0 ? DATASETS : [...DATASETS, ...EXTRA_DATASETS];
    const pitch = step === 0 ? 70 : 49;
    list.forEach((d, i) => {
      const y = 70 + i * pitch;
      const hh = pitch - 5;
      const on = d.id === key;
      nodes.push(rect(4, y, 552, hh, { stroke: on ? "var(--accent)" : d.level ? LINE : MUTED, sw: on ? 2 : 1, dash: d.level ? undefined : "4 3" }));
      nodes.push(txt(14, y + hh / 2 - 3, d.id, { size: 15, weight: 600 }));
      if (d.level) {
        for (let k = 0; k < 3; k++) {
          nodes.push(h("circle", { cx: 440 + k * 16, cy: y + hh / 2 - 8, r: 5, style: `fill:${k < d.level ? INK : "none"};stroke:${INK};stroke-width:1` }));
        }
        nodes.push(txt(546, y + hh / 2 - 3, d.name, { size: 14, fill: MUTED, anchor: "end" }));
      }
      nodes.push(txt(14, y + hh / 2 + 16, step === 0 ? d.what : d.claim, { size: 14, fill: d.level ? MUTED : INK }));
    });
    label = step === 0
      ? `A benchmark is mapping images, query images, reference poses from an algorithm and a metric. Five datasets are listed with their difficulty${sel ? `; ${sel.id} is selected` : ""}.`
      : "Each dataset tests a different claim. Map-free and Aachen Day-Night are added for a rebuild.";
  } else if (step <= 3) {
    const ranked = rankedBy(rows, key);
    const rank = rankOf(rows, "Vega", key);
    nodes.push(
      txt(8, 20, key === "avg" ? "Average over five datasets" : `${key}${sel ? `, ${sel.name}` : ""}`, { size: 16, weight: 600 }),
      txt(8, 40, `Mean position error in cm, lower is better. Vega ranks ${rank} of ${rows.length}.`, { size: 14, fill: MUTED }),
      txt(8, 62, "Method", { size: 14, fill: MUTED }),
      txt(140, 62, "Maps in", { size: 14, fill: MUTED }),
      txt(212, 62, "Error, log scale", { size: 14, fill: MUTED }));
    [1, 10, 100].forEach((t) => {
      const x = 212 + logLen(t, 500, 250);
      nodes.push(line(x, 68, x, 342, { dash: "2 3" }), txt(x, 360, String(t), { size: 14, fill: MUTED, anchor: "middle" }));
    });
    ranked.forEach((r, i) => {
      const y = 70 + i * 30;
      const isVega = r.method === "Vega";
      const v = benchValue(r, key);
      nodes.push(
        txt(8, y + 17, r.method.replace(" (ALIKED + LightGlue)", ""), { size: 14, weight: isVega ? 600 : 400 }),
        txt(140, y + 17, r.mapping, { size: 14, fill: MUTED }),
        rect(212, y + 3, Math.max(2, logLen(v, 500, 250)), 18, { fill: isVega ? "var(--accent)" : MUTED, stroke: isVega ? "var(--accent)" : MUTED, rx: 2, op: isVega ? 1 : 0.55 }),
        txt(212 + logLen(v, 500, 250) + 6, y + 17, `${v} cm`, { size: 14, weight: isVega ? 600 : 400 }));
    });
    nodes.push(tag(8, 372, "Niantic says"));
    const lines = step === 2
      ? ["Failures use an image retrieval pose, so abstaining needs", "its own report. ACE: 1 cm on 7-Scenes, 441 cm on RIO10."]
      : ["Vega: mean 17 cm, median 11 cm. MASt3R + Kapture: mean 27 cm,", "median 12 cm, and it needs hours to map."];
    lines.forEach((l, i) => nodes.push(txt(8, 410 + i * 20, l, { size: 14 })));
    label = `Bar chart of mean position error for nine methods on ${key === "avg" ? "the five dataset average" : key}. Vega ranks ${rank} of ${rows.length}.`;
  } else if (step === 4) {
    const who = key === "avg" ? "each dataset" : key;
    const boxes = [
      [`One adapter for ${who}`, "Image, intrinsics K, reference pose, split, scene id"],
      ["Run the whole suite nightly", "Store per frame errors, not just medians"],
      ["Slice the errors", "By scene, lighting and failure"],
      ["State the failure policy", "Retrieval pose as in Niantic's table, or abstain"],
    ];
    boxes.forEach(([a, b], i) => {
      const y = 12 + i * 94;
      nodes.push(rect(8, y, 544, 66, { stroke: i === 3 ? "var(--accent)" : LINE, sw: i === 3 ? 2 : 1 }),
        txt(24, y + 27, a, { size: 16, weight: 600 }), txt(24, y + 51, b, { size: 14, fill: MUTED }));
      if (i < 3) nodes.push(arrow([[280, y + 66], [280, y + 94]]));
    });
    nodes.push(txt(8, 408, "Log mapping time and map size next to every accuracy number.", { size: 14 }));
    label = `Evaluation pipeline: an adapter for ${who}, a nightly suite run, slicing, and a stated failure policy.`;
  } else {
    const bars = [["Against SfM reference poses", 0.971], ["Against depth SLAM reference poses", 0.808]];
    nodes.push(txt(8, 26, "ACE on 7-Scenes, the same predictions", { size: 16, weight: 600 }),
      txt(8, 48, "Share of frames within 5 cm and 5 degrees", { size: 14, fill: MUTED }));
    bars.forEach(([a, v], i) => {
      const y = 100 + i * 100;
      nodes.push(txt(8, y, a, { size: 15 }),
        rect(8, y + 12, 470 * v, 48, { fill: i === 0 ? MUTED : "var(--accent)", stroke: i === 0 ? MUTED : "var(--accent)", rx: 3, op: i === 0 ? 0.55 : 1 }),
        txt(8 + 470 * v + 8, y + 44, pct1(v), { size: 16, weight: 600 }));
    });
    nodes.push(
      txt(8, 330, "16.3 points apart: the reference algorithm is part of the benchmark.", { size: 14, weight: 600 }),
      txt(8, 354, "Report results under more than one reference algorithm when you can.", { size: 14, fill: MUTED }),
      tag(8, 376, "Published research"));
    label = "Two bars: ACE scores 97.1% against SfM reference poses and 80.8% against depth SLAM reference poses on 7-Scenes.";
  }
  return { label, nodes };
}

function mountBenchmarks(root, { reducedMotion }) {
  const state = { key: "RIO10" };
  const holder = h("div");
  let fig;
  const options = [...BENCH_KEYS.slice(0, 5).map((k) => [k, k]), ["avg", "Average"]];
  const drawChips = () => put(holder, chips("Dataset", options, state.key, (v) => { state.key = v; fig.redraw(); }));
  fig = build(root, reducedMotion, [holder], (step) => benchDraw(step, state));
  drawChips();
  const prev = fig.setStep;
  return {
    setStep(i) {
      if (i === 3 && fig.step !== 3) { state.key = "avg"; drawChips(); }
      prev(i);
    },
  };
}

// ---------- figure 2: ablations ----------

const COL_X = [150, 284, 418];
const COL_W = 130;

/** Greedy word wrap to at most `max` characters per line. */
const wrapText = (s, max) => s.split(" ").reduce((ls, w) => {
  if (ls.length && ls[ls.length - 1].length + 1 + w.length <= max) ls[ls.length - 1] += ` ${w}`; else ls.push(w);
  return ls;
}, []);

function ablationDraw(step, state) {
  const nodes = [];
  let label;
  if (step === 3) {
    nodes.push(txt(8, 26, "Two Niantic comparisons that act like ablations", { size: 16, weight: 600 }),
      txt(8, 56, "Success on 21 internal test scenes", { size: 15, weight: 600 }));
    [["Coarse to fine with Vega LOD maps", 95.3], ["MegaLoc retrieval picks the fine map area", 88.9]].forEach(([a, v], i) => {
      const y = 70 + i * 58;
      nodes.push(txt(8, y + 14, a, { size: 14 }),
        rect(8, y + 22, 4.2 * v, 24, { fill: i === 0 ? "var(--accent)" : MUTED, stroke: i === 0 ? "var(--accent)" : MUTED, rx: 2, op: i === 0 ? 1 : 0.55 }),
        txt(8 + 4.2 * v + 6, y + 41, `${v}%`, { size: 15, weight: 600 }));
    });
    nodes.push(txt(8, 202, "Map-free median position error", { size: 15, weight: 600 }));
    [["One reference image", 0.29], ["Burst of 9 frames", 0.23]].forEach(([a, v], i) => {
      const y = 214 + i * 58;
      nodes.push(txt(8, y + 14, a, { size: 14 }),
        rect(8, y + 22, 1200 * v, 24, { fill: i === 0 ? MUTED : "var(--accent)", stroke: i === 0 ? MUTED : "var(--accent)", rx: 2, op: i === 0 ? 0.55 : 1 }),
        txt(8 + 1200 * v + 6, y + 41, `${v.toFixed(2)} m`, { size: 15, weight: 600 }));
    });
    nodes.push(tag(8, 340, "Niantic says"),
      txt(8, 378, "Lower error is better for Map-free; higher success is better for LOD.", { size: 14 }),
      tag(8, 394, "Inferred"),
      txt(98, 408, "Niantic published no training ablations for Vega.", { size: 14 }));
    label = "Niantic's two ablation like comparisons: 95.3% against 88.9% success, and 0.29 m against 0.23 m median error.";
    return { label, nodes };
  }

  const showAll = step >= 1;
  const showDelta = step >= 2;
  const showNoise = step >= 4;
  nodes.push(txt(8, 20, "Change in median error vs base, cm", { size: 16, weight: 600 }),
    txt(8, 40, `Slice: ${SLICES.find(([v]) => v === state.slice)[1]}. Lower is better.`, { size: 14, fill: MUTED }));
  ["Variant", "Base", "Variant"].forEach((t, i) => nodes.push(txt(COL_X[i] + COL_W / 2, 62, t, { size: 14, fill: MUTED, anchor: "middle" })));
  ABLATION_ROWS.forEach((row, r) => {
    const y = 70 + r * 56;
    nodes.push(txt(8, y + 29, row.label, { size: 14, weight: 600 }));
    const baseSetting = row.cells.find((c) => c?.base).setting;
    row.cells.forEach((cell, c) => {
      const x = COL_X[c];
      if (!cell || (!showAll && !cell.base)) { nodes.push(rect(x, y, COL_W, 50, { dash: "3 3", op: 0.5 })); return; }
      const d = cellDelta(cell, state.slice);
      const live = showDelta && !cell.base;
      const noisy = live && showNoise && isNoise(d, state.floor);
      const chosen = state.sel[0] === r && state.sel[1] === c;
      const heat = Math.min(0.5, 0.08 + Math.abs(d) / 60);
      const g = h("g", {
        role: "button", tabindex: "0", style: "cursor:pointer",
        "aria-label": `${row.label}, ${cell.setting}${cell.base ? ", base" : live ? `, ${d > 0 ? "+" : ""}${d} cm` : ""}`,
        "aria-pressed": String(chosen),
        onclick: () => { state.sel = [r, c]; state.redraw(); },
        onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); state.sel = [r, c]; state.redraw(); } },
      });
      put(g,
        rect(x, y, COL_W, 50, {
          fill: live && !noisy && d !== 0 ? (d > 0 ? "var(--bad)" : "var(--good)") : "var(--surface)",
          op: live && !noisy && d !== 0 ? 0.08 + heat : 1,
          stroke: chosen ? INK : cell.base ? (step === 0 ? "var(--accent)" : MUTED) : LINE, sw: chosen || (cell.base && step === 0) ? 2 : 1, dash: (cell.base && step !== 0) || noisy ? "4 3" : null,
        }),
        txt(x + 8, y + 20, cell.setting, { size: 14, weight: cell.base ? 600 : 400 }),
        cell.base ? txt(x + 8, y + 40, "base", { size: 14, fill: MUTED })
          : live ? txt(x + 8, y + 41, `${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d)} cm`, { size: 16, weight: 600 })
            : txt(x + 8, y + 40, `vs ${baseSetting}`, { size: 14, fill: MUTED }),
        noisy ? txt(x + COL_W - 8, y + 41, "noise", { size: 14, fill: MUTED, anchor: "end" }) : null);
      nodes.push(g);
    });
  });
  const cell = ABLATION_ROWS[state.sel[0]].cells[state.sel[1]];
  const row = ABLATION_ROWS[state.sel[0]];
  const d = cellDelta(cell, state.slice);
  if (step >= 5) {
    const se = standardError(0.9, 98) * 100;
    nodes.push(tag(8, 360, "Illustrative"),
      txt(8, 398, `Night split of 98 queries at 90%: standard error about ${se.toFixed(0)} points.`, { size: 14 }),
      txt(8, 420, "A 2 point gain is noise. Report confidence intervals, not means.", { size: 14 }));
  } else if (showDelta) {
    nodes.push(txt(8, 366, `${row.label}, ${cell.setting}: ${cell.base ? "base run" : `${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d)} cm`}`, { size: 15, weight: 600 }),
      wrapText(cell.note, 66).map((l, i) => txt(8, 388 + i * 20, l, { size: 14, fill: MUTED })));
  } else if (step === 0) {
    nodes.push(txt(8, 366, "Start from a base configuration: one value per component.", { size: 15, weight: 600 }),
      txt(8, 390, "Hold fixed: data, compute and seeds.", { size: 14, fill: MUTED }),
      txt(8, 410, "Change one thing at a time, then read the delta.", { size: 14, fill: MUTED }));
  } else {
    nodes.push(txt(8, 366, "Every cell changes one setting and keeps the rest of the base.", { size: 15, weight: 600 }),
      txt(8, 390, "Each variant cell is compared with the base cell.", { size: 14, fill: MUTED }),
      txt(8, 410, "Pick a cell to see what it changes.", { size: 14, fill: MUTED }));
  }
  label = step >= 2
    ? `Heatmap of illustrative change in median error against base for five components. Selected: ${row.label}, ${cell.setting}, ${cell.base ? "base" : `${d} cm`}.`
    : "Ablation grid of five components and their settings, with the base configuration in the middle column.";
  return { label, nodes };
}

function mountAblations(root, { reducedMotion }) {
  const state = { slice: "all", floor: 2, sel: [0, 0], redraw: () => {} };
  const sliceChips = chips("Slice", SLICES, state.slice, (v) => { state.slice = v; fig.redraw(); });
  const floor = slider("fig-h-floor", "Seed noise floor, cm", { min: 0, max: 5, step: 1, value: state.floor }, (v) => { state.floor = v; fig.redraw(); }, (v) => `${v} cm`);
  const fig = build(root, reducedMotion, [sliceChips, floor], (step) => ablationDraw(step, state));
  state.redraw = fig.redraw;
  return fig;
}

// ---------- figure 3: failures ----------

const PX0 = 58, PX1 = 538, PY0 = 366, PY1 = 128; // plot box: x right edge, y bottom and top
const px = (score) => PX0 + score * (PX1 - PX0);
const py = (err) => PY0 - (Math.log10(err) / 3) * (PY0 - PY1);

function failureTile(mode, i, on) {
  const x = 6 + i * 138, y = 6;
  const g = [rect(x, y, 130, 88, { stroke: on ? "var(--accent)" : LINE, sw: on ? 2 : 1, fill: "var(--surface)" })];
  const ink = { fill: INK, stroke: "none" };
  const sty = (o) => `fill:${o.fill ?? "none"};stroke:${o.stroke ?? INK};stroke-width:${o.sw ?? 1.5}`;
  if (mode.id === "repeat") {
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) g.push(rect(x + 20 + a * 32, y + 10 + b * 22, 24, 16, { stroke: INK, rx: 1 }));
  } else if (mode.id === "night") {
    g.push(h("rect", { x: x + 12, y: y + 10, width: 104, height: 46, style: sty(ink) }),
      h("circle", { cx: x + 92, cy: y + 26, r: 8, style: "fill:var(--surface)" }),
      h("circle", { cx: x + 30, cy: y + 24, r: 1.5, style: "fill:var(--surface)" }),
      h("circle", { cx: x + 52, cy: y + 38, r: 1.5, style: "fill:var(--surface)" }));
  } else if (mode.id === "construction") {
    g.push(rect(x + 14, y + 30, 24, 26, { stroke: INK, rx: 1 }), rect(x + 44, y + 18, 24, 38, { stroke: INK, rx: 1 }),
      rect(x + 82, y + 38, 30, 18, { stroke: INK, rx: 1, dash: "3 3" }),
      line(x + 80, y + 10, x + 108, y + 10, { stroke: INK, sw: 1.5 }), line(x + 94, y + 10, x + 94, y + 32, { stroke: INK, sw: 1.5, dash: "2 2" }));
  } else if (mode.id === "glass") {
    g.push(rect(x + 20, y + 10, 88, 46, { stroke: INK, rx: 2 }),
      line(x + 38, y + 56, x + 62, y + 10, { stroke: INK }), line(x + 58, y + 56, x + 82, y + 10, { stroke: INK }), line(x + 78, y + 56, x + 102, y + 10, { stroke: INK }));
  }
  g.push(txt(x + 65, y + 80, mode.label.replace("Repetitive texture", "Repetitive"), { size: 14, weight: on ? 600 : 400, anchor: "middle" }));
  return g;
}

function failureDraw(step, state) {
  const nodes = [];
  const mode = MODES.find((m) => m.id === state.mode);
  const data = state.data(state.mode);
  const t = step === 0 ? 0 : state.t;
  const m = metricsAt(data, t);
  MODES.slice(1).forEach((mm, i) => nodes.push(failureTile(mm, i, mm.id === state.mode)));
  let label;

  if (step === 4) {
    nodes.push(txt(8, 112, `Accuracy of accepted answers at threshold ${t.toFixed(2)}`, { size: 13, weight: 600 }));
    MODES.forEach((mm, i) => {
      const y = 124 + i * 44;
      const mt = metricsAt(state.data(mm.id), t);
      const acc = mt.accuracyOfAccepted;
      if (mm.id === state.mode) nodes.push(rect(4, y - 2, 552, 42, { stroke: "var(--accent)", sw: 2 }));
      nodes.push(txt(12, y + 16, mm.label, { size: 12, weight: mm.id === state.mode ? 600 : 400 }),
        rect(150, y + 3, 250, 14, { stroke: LINE, rx: 2 }),
        acc == null ? null : rect(150, y + 3, 250 * acc, 14, { fill: INK, stroke: INK, rx: 2, op: 0.8 }),
        txt(410, y + 15, acc == null ? "none accepted" : pct1(acc), { size: 12, weight: 600 }),
        rect(150, y + 23, 250, 8, { stroke: MUTED, dash: "3 2", rx: 2 }),
        rect(150, y + 23, 250 * mt.coverage, 8, { fill: MUTED, stroke: MUTED, rx: 2, op: 0.5 }),
        txt(410, y + 33, `${pct1(mt.coverage)} answered`, { size: 12, fill: MUTED }));
    });
    nodes.push(txt(8, 368, "Solid bar: right when accepted. Dashed bar: share of queries answered.", { size: 12, fill: MUTED }),
      txt(8, 388, "One global threshold suits some modes and wastes or endangers others.", { size: 12 }),
      tag(8, 400, "Illustrative"));
    label = `Accuracy of accepted answers and coverage per failure mode at threshold ${t.toFixed(2)}.`;
    return { label, nodes };
  }

  // scatter
  nodes.push(txt(PX0, 116, "Pose error in cm, log scale", { size: 12, fill: MUTED }));
  [1, 10, 100, 1000].forEach((e) => {
    nodes.push(line(PX0, py(e), PX1, py(e), { dash: "2 3" }), txt(PX0 - 6, py(e) + 4, String(e), { size: 12, fill: MUTED, anchor: "end" }));
  });
  [0, 0.25, 0.5, 0.75, 1].forEach((v) => nodes.push(txt(px(v), PY0 + 22, String(v), { size: 12, fill: MUTED, anchor: "middle" })));
  nodes.push(txt((PX0 + PX1) / 2, PY0 + 40, "Confidence the model reports", { size: 12, fill: MUTED, anchor: "middle" }),
    line(PX0, py(ERR_BOUND_CM), PX1, py(ERR_BOUND_CM), { stroke: INK, sw: 1.5, dash: "6 3" }),
    txt(PX0 + 4, py(ERR_BOUND_CM) - 5, `${ERR_BOUND_CM} cm bound`, { size: 12 }));

  if (step >= 1) {
    nodes.push(rect(px(t), PY1, PX1 - px(t), py(ERR_BOUND_CM) - PY1, { fill: "var(--bad)", stroke: "var(--bad)", op: 0.1, dash: "4 3", rx: 0 }));
  }
  if (step === 3 && t > 0) {
    nodes.push(rect(PX0, PY1, px(t) - PX0, PY0 - PY1, { fill: "var(--accent-soft)", stroke: "var(--accent)", op: 0.5, dash: "4 3", rx: 0 }));
  }
  for (const a of data) {
    const x = px(a.score), y = py(a.err), out = a.score < t;
    const op = out ? 0.3 : 0.9;
    nodes.push(a.correct
      ? h("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 3, style: `fill:var(--surface);stroke:var(--good);stroke-width:1.5;opacity:${op}` })
      : h("path", { d: `M${(x - 3.2).toFixed(1)},${(y - 3.2).toFixed(1)}L${(x + 3.2).toFixed(1)},${(y + 3.2).toFixed(1)}M${(x - 3.2).toFixed(1)},${(y + 3.2).toFixed(1)}L${(x + 3.2).toFixed(1)},${(y - 3.2).toFixed(1)}`, style: `fill:none;stroke:var(--bad);stroke-width:1.8;opacity:${op}` }));
  }
  if (step >= 1) nodes.push(line(px(t), PY1, px(t), PY0, { stroke: INK, sw: 2 }));
  if (step === 1 || step === 2) nodes.push(note(PX1 - 4, PY1 + 6, ["Confident and wrong:", "the silent failure"], { anchor: "end" }));
  if (step === 3) nodes.push(note(PX1 - 4, PY1 + 6, ["Left of the line Vega says", "localization failure"], { anchor: "end" }),
    tag(PX1 - 121, PY1 + 60, "Niantic says"));
  if (step === 5) nodes.push(note(PX1 - 4, PY1 + 6, ["Wrong costs 20: accept", "only above 20/21, 0.95"], { anchor: "end" }));

  const acc = m.accuracyOfAccepted;
  nodes.push(txt(8, 434, step === 0
    ? `No threshold: all ${m.n} answered, ${pct1(m.successRate)} right. Circle right, cross wrong.`
    : `Answered ${pct1(m.coverage)} · right when answered ${acc == null ? "n/a" : pct1(acc)} · wrong answers accepted ${m.wrongAccepted}`, { size: 13, weight: 600 }));
  label = step === 0
    ? `Scatter of confidence against pose error for ${mode.label.toLowerCase()}: circles are right answers, crosses are wrong. Four failure mode tiles above.`
    : `Scatter at threshold ${t.toFixed(2)}: ${pct1(m.coverage)} answered, ${acc == null ? "no" : pct1(acc)} right when answered, ${m.wrongAccepted} wrong answers accepted.`;
  return { label, nodes };
}

function mountFailures(root, { reducedMotion }) {
  const state = { mode: "all", t: 0.5, cache: new Map(), data(id) {
    if (!this.cache.has(id)) this.cache.set(id, modeAttempts(id));
    return this.cache.get(id);
  } };
  const modeChips = chips("Failure mode", MODES.map((m) => [m.id, m.label]), state.mode, (v) => { state.mode = v; fig.redraw(); });
  const thr = slider("fig-h-thr", "Abstain below confidence", { min: 0, max: 0.99, step: 0.01, value: state.t }, (v) => { state.t = v; fig.redraw(); }, (v) => v.toFixed(2));
  const setT = (v) => {
    state.t = v;
    thr.querySelector("input").value = v;
    thr.querySelector(".fig-readout").textContent = v.toFixed(2);
  };
  const fig = build(root, reducedMotion, [modeChips, thr], (step) => failureDraw(step, state));
  const prev = fig.setStep;
  return {
    setStep(i) {
      if (i === fig.step) return;
      if (i === 2) setT(0.9);
      if (i === 5) setT(0.95);
      prev(i);
    },
  };
}

// ---------- figure 4: product metrics ----------

const STAGES = ["Queries", "Answered, not abstained", "Correct within the bound", "AR content placed on time"];
const SLO = 0.8; // illustrative target

function productDraw(step, state) {
  const nodes = [];
  const f = funnel(state.rates);
  const counts = [f.queries, f.answered, f.correct, f.placed];
  const subs = ["", `abstain rate ${pct1(f.abstained / f.queries)}`, `false accepts ${fmtInt(f.falseAccepted)}`, `success rate ${pct1(f.successRate)}`];
  counts.forEach((c, i) => {
    const y = 6 + i * 46;
    nodes.push(txt(8, y + 18, STAGES[i], { size: 14, weight: 600 }), txt(8, y + 38, subs[i], { size: 14, fill: MUTED }),
      rect(222, y + 4, 240 * (c / f.queries), 28, { fill: i === 3 ? "var(--accent)" : MUTED, stroke: i === 3 ? "var(--accent)" : MUTED, rx: 2, op: i === 3 ? 1 : 0.55 }),
      txt(222 + 240 * (c / f.queries) + (step === 1 && i === 3 && Math.abs(c / f.queries - SLO) < 0.05 ? 14 : 6), y + 24, fmtInt(c), { size: 15, weight: 600 }));
  });
  nodes.push(txt(8, 208, "Per 1,000 queries. Illustrative rates.", { size: 14, fill: MUTED }));
  let label;
  const base = 222;
  if (step === 0) {
    nodes.push(txt(8, base + 24, "Three numbers a product reports", { size: 16, weight: 600 }),
      txt(8, base + 52, "Success rate at a threshold: 10 cm, 1 degree (LaMAR).", { size: 14 }),
      txt(8, base + 76, "Abstain rate and false accept rate.", { size: 14 }),
      txt(8, base + 100, "p50, p95 and p99 latency: an average hides the tail.", { size: 14 }),
      txt(8, base + 134, "Add map build time, map size per street and freshness.", { size: 14, fill: MUTED }));
    label = `Funnel of 1,000 queries: ${fmtInt(f.answered)} answered, ${fmtInt(f.correct)} correct, ${fmtInt(f.placed)} placed on time.`;
  } else if (step === 1) {
    const x = 222 + 240 * SLO;
    nodes.push(line(x, 4, x, 192, { stroke: INK, sw: 2, dash: "6 3" }), txt(x, 208, "SLO 80%", { size: 14, weight: 600, anchor: "middle" }));
    const ok = f.successRate >= SLO;
    nodes.push(txt(8, base + 32, ok ? `Success ${pct1(f.successRate)} meets the target.` : `Success ${pct1(f.successRate)} misses the target by ${((SLO - f.successRate) * 100).toFixed(1)} points.`, { size: 16, weight: 600 }),
      txt(8, base + 62, "An SLO is a measurable promise.", { size: 14 }),
      txt(8, base + 84, "Drag a slider to see which stage breaks it.", { size: 14 }),
      tag(8, base + 104, "Illustrative"));
    label = `Funnel with an illustrative 80% SLO line. Success is ${pct1(f.successRate)}, which ${ok ? "meets" : "misses"} the target.`;
  } else if (step === 2) {
    const tp = throughput(500000, 100000, 300);
    nodes.push(tag(8, base + 4, "Niantic says"),
      txt(134, base + 18, "500,000 images, over 100,000 m², in under 5 minutes", { size: 14 }),
      txt(8, base + 52, `500,000 ÷ 300 s ≥ ${fmtInt(tp.imagesPerSecond)} images per second`, { size: 15, weight: 600 }),
      txt(8, base + 76, `100,000 m² ÷ 300 s ≥ ${fmtInt(tp.m2PerSecond)} m² per second`, { size: 15, weight: 600 }),
      tag(8, base + 96, "Illustrative"),
      txt(8, base + 136, `8 GPUs at $3 an hour for 5 minutes: $${buildCost(8, 3, 5).toFixed(2)} a district`, { size: 14 }),
      txt(8, base + 160, `100 ms of one $3 GPU: about $${Math.round(costPerMillionQueries(3, 100))} per million queries`, { size: 14 }));
    label = "Arithmetic from Niantic's numbers: at least 1,667 images and 333 square metres per second, plus illustrative costs.";
  } else if (step === 3) {
    const mu = Math.log(90) - 0.125, sigma = 0.5;
    const x = (ms) => 20 + (ms / 400) * 520;
    const y = (d) => 400 - d * 7000; // the pdf peaks near 0.011
    const pts = [];
    for (let ms = 4; ms <= 400; ms += 4) pts.push(`${x(ms).toFixed(1)},${y(lognormalPdf(ms, mu, sigma)).toFixed(1)}`);
    nodes.push(h("polyline", { points: pts.join(" "), style: `fill:none;stroke:${INK};stroke-width:2` }),
      line(20, 400, 540, 400), line(x(100), 276, x(100), 400, { stroke: "var(--accent)", sw: 2 }),
      arrow([[x(100) - 4, 288], [x(100) - 54, 288]], { stroke: "var(--accent)" }),
      txt(x(100) + 6, 292, "average under 100 ms", { size: 14, weight: 600 }),
      rect(x(160), 336, x(400) - x(160), 56, { stroke: MUTED, dash: "4 3", rx: 3 }),
      txt((x(160) + x(400)) / 2, 360, "p95 and p99", { size: 14, anchor: "middle", weight: 600 }),
      txt((x(160) + x(400)) / 2, 380, "not published", { size: 14, anchor: "middle", fill: MUTED }),
      tag(20, 228, "Niantic says"), tag(144, 228, "Illustrative"),
      txt(20, 266, "Latency of one query. The curve shape is made up.", { size: 14, fill: MUTED }));
    [0, 100, 200, 300, 400].forEach((ms) => nodes.push(txt(x(ms), 418, `${ms}`, { size: 14, fill: MUTED, anchor: "middle" })));
    nodes.push(txt(x(400), 436, "ms", { size: 14, fill: MUTED, anchor: "end" }));
    label = "Illustrative latency curve with Niantic's average under 100 ms marked and p95 and p99 shown as not published.";
  } else if (step === 4) {
    const parts = [["Encode", 15], ["Cross attention", 20], ["Solve", 15], ["Network", 30], ["Headroom", 20]];
    let acc = 0;
    nodes.push(tag(8, base + 2, "Illustrative"), txt(132, base + 16, "A 100 ms budget split by stage", { size: 15, weight: 600 }));
    parts.forEach(([n, ms], i) => {
      const x0 = 20 + acc * 5;
      nodes.push(rect(x0, base + 34, ms * 5, 44, { fill: INK, stroke: "var(--surface)", op: 0.25 + i * 0.15, rx: 0 }),
        txt(x0 + (ms * 5) / 2, base + 62, String(ms), { size: 15, weight: 600, anchor: "middle", fill: i > 2 ? "var(--bg)" : INK }));
      nodes.push(txt(20 + (i % 2) * 280, base + 106 + Math.floor(i / 2) * 22, `${ms} ms ${n.toLowerCase()}`, { size: 14 }));
      acc += ms;
    });
    nodes.push(txt(8, base + 176, "Time each stage so the tail has an owner:", { size: 14, fill: MUTED }),
      txt(8, base + 196, "map fetch, encode, decode, solve, network.", { size: 14, fill: MUTED }));
    label = "Illustrative 100 ms query budget: encode 15, cross attention 20, solve 15, network 30, headroom 20.";
  } else {
    nodes.push(txt(8, base + 22, "Twenty queries, an average under 100 ms", { size: 16, weight: 600 }));
    for (let i = 0; i < 20; i++) {
      const slow = i === 13;
      nodes.push(rect(8 + i * 27, base + 44, 24, 28, { fill: slow ? "none" : MUTED, stroke: slow ? INK : MUTED, sw: slow ? 2 : 1, dash: slow ? "3 2" : null, rx: 2, op: slow ? 1 : 0.55 }));
    }
    nodes.push(line(8 + 13 * 27 + 12, base + 76, 8 + 13 * 27 + 12, base + 94, { stroke: INK, sw: 1.5 }),
      txt(8 + 13 * 27 + 12, base + 114, "slow: map fetch or a cold GPU", { size: 14, weight: 600, anchor: "middle" }),
      txt(8, base + 156, "Ask for p95 and p99, the hardware, and whether", { size: 14 }),
      txt(8, base + 176, "the map was already loaded.", { size: 14 }),
      tag(8, base + 192, "Illustrative"));
    label = "Twenty squares, nineteen fast and one slow, showing an average can hide a slow tail.";
  }
  return { label, nodes };
}

function mountProduct(root, { reducedMotion }) {
  const state = { rates: { answer: 0.92, correct: 0.95, onTime: 0.9 } };
  const pctFmt = (v) => `${v}%`;
  const make = (id, text, key) =>
    slider(`fig-h-${id}`, text, { min: 50, max: 100, step: 1, value: Math.round(state.rates[key] * 100) }, (v) => { state.rates[key] = v / 100; fig.redraw(); }, pctFmt);
  const fig = build(root, reducedMotion, [
    make("answer", "Answered, not abstained", "answer"),
    make("correct", "Correct when answered", "correct"),
    make("ontime", "On time when correct", "onTime"),
  ], (step) => productDraw(step, state));
  return fig;
}

// ---------- figure 5: system design ----------

function systemDraw(step, state) {
  const nodes = [];
  const boxes = visibleBoxes(step);
  const dim = (group) => state.group !== "all" && group !== "all" && group !== state.group;
  const showSizing = step >= 2;

  const bottom = Math.max(...boxes.map((b) => b.y + b.h));
  const ly = bottom + 26;
  if (step >= 1) nodes.push(txt(8, ly, "Solid box: Niantic says. Dashed box: our reconstruction.", { size: 14, fill: MUTED }));
  if (step >= 2) nodes.push(tag(430, ly - 14, "Illustrative"));
  visibleArrows(step).forEach((a) => {
    const from = BOXES.find((b) => b.id === a.from), to = BOXES.find((b) => b.id === a.to);
    const faded = dim(from.group) && dim(to.group);
    const g = arrow(a.path, { dash: from.basis === "inferred" || to.basis === "inferred" ? "5 3" : null });
    g.style.opacity = faded ? "0.25" : "1";
    nodes.push(g);
  });
  for (const b of boxes) {
    const g = h("g", { style: `opacity:${dim(b.group) ? 0.3 : 1}` });
    g.append(rect(b.x, b.y, b.w, b.h, { fill: "var(--surface)", stroke: b.basis === "niantic" ? INK : MUTED, sw: b.basis === "niantic" ? 1.5 : 1, dash: b.basis === "inferred" ? "5 3" : null }),
      txt(b.x + 10, b.y + 22, b.title, { size: 15, weight: 600 }));
    b.lines.forEach((l, i) => {
      const sizing = l.startsWith("sizing:") || l.startsWith("budget:");
      if (!l || (sizing && !showSizing)) return;
      g.append(txt(b.x + 10, b.y + 42 + i * 19, l.replace(/^sizing: /, ""), { size: 14, weight: 400, fill: sizing ? "var(--accent)" : INK }));
    });
    if (b.metric) g.append(txt(b.x + 10, b.y + b.h - 9, b.metric, { size: 14, fill: MUTED }));
    if (step >= 5 && b.basis === "inferred") g.append(...tag(b.x + 8, b.y - 22, "Inferred"));
    nodes.push(g);
  }
  const label = `Whiteboard design with ${boxes.length} boxes: ${boxes.map((b) => b.title.replace(/^\d+( to \d+)? /, "")).join(", ")}.${state.group === "all" ? "" : ` Highlighted group: ${GROUPS.find(([v]) => v === state.group)[1]}.`}`;
  return { label, nodes, height: ly + 8 };
}

function mountSystem(root, { reducedMotion }) {
  const state = { group: "all" };
  const groupChips = chips("Highlight", GROUPS, state.group, (v) => { state.group = v; fig.redraw(); });
  const fig = build(root, reducedMotion, [groupChips], (step) => systemDraw(step, state));
  return fig;
}

// ---------- figure 6: roadmap ----------

const dayX = (d) => 92 + (d * 460) / 90;
const LANES = ["Evaluation", "Data", "Model", "Serving"];
const TASKS = [
  { lane: 0, from: 0, to: 30, text: "Suite and 2 baselines", first: true },
  { lane: 0, from: 30, to: 60, text: "Calibration, grid" },
  { lane: 0, from: 60, to: 90, text: "Abstention eval" },
  { lane: 1, from: 0, to: 30, text: "Audit rights, labels", first: true },
  { lane: 1, from: 30, to: 60, text: "Sampler on a subset" },
  { lane: 1, from: 60, to: 90, text: "A tenth of the data" },
  { lane: 2, from: 30, to: 60, text: "Proxy scale model" },
  { lane: 2, from: 60, to: 90, text: "Tenth scale, unposed" },
  { lane: 3, from: 60, to: 90, text: "Prototype serving" },
];
const GATES = [
  { day: 30, x: 98, lines: ["Day 30 gate", "Baselines within 10%", "of published numbers", "Suite runs under 2 h"] },
  { day: 60, x: 251, lines: ["Day 60 gate", "Proxy beats ACE on", "Wayspots slice", "3 seeds per cell"] },
  { day: 90, x: 404, lines: ["Day 90 gate", "Within 1.5x target on", "RIO10 and Wayspots", "95% at 70% coverage", "p50 under 100 ms"] },
];

function roadmapDraw(step, state) {
  const nodes = [];
  let height = 446;
  [["Days 1 to 30", "Measure", 0], ["Days 31 to 60", "Build the loop", 30], ["Days 61 to 90", "Scale and decide", 60]].forEach(([a, b, d]) => {
    const x = dayX(d);
    nodes.push(rect(x + 1, 4, dayX(d + 30) - x - 2, 46, { fill: "var(--surface)" }),
      txt(x + 8, 22, a, { size: 14, fill: MUTED }), txt(x + 8, 42, b, { size: 15, weight: 600 }));
  });
  LANES.forEach((n, i) => {
    const y = 58 + i * 56;
    nodes.push(line(8, y, 552, y), txt(8, y + 31, n, { size: 14, weight: 600 }));
  });
  nodes.push(line(8, 282, 552, 282), line(dayX(30), 50, dayX(30), 282, { dash: "3 3" }), line(dayX(60), 50, dayX(60), 282, { dash: "3 3" }));
  for (const t of TASKS) {
    const y = 58 + t.lane * 56 + 4;
    const hot = step === 1 && t.first;
    nodes.push(rect(dayX(t.from) + 2, y, dayX(t.to) - dayX(t.from) - 4, 48, {
      fill: hot ? "var(--accent-soft)" : "var(--surface)", stroke: hot ? "var(--accent)" : LINE, sw: hot ? 2 : 1, op: step === 1 && !t.first ? 0.4 : 1,
    }), wrapText(t.text, 17).map((l, i) => txt(dayX(t.from) + 9, y + 20 + i * 18, l, { size: 14, weight: hot ? 600 : 400 })));
  }
  const risk = RISKS.find((r) => r.id === state.risk);
  if (risk) {
    nodes.push(rect(dayX(risk.from) + 1, 52, dayX(risk.to) - dayX(risk.from) - 2, 232, { fill: "var(--accent)", stroke: "var(--accent)", dash: "5 3", op: 0.1, rx: 4 }),
      txt(dayX(risk.from) + 6, 300, `Risk: ${risk.label}`, { size: 14, weight: 600 }));
  }

  let label = "Timeline of the first 90 days in three phases, with tasks for evaluation, data, model and serving.";
  const base = 322;
  if (step === 2) {
    GATES.forEach((g) => {
      const cx = dayX(g.day);
      nodes.push(h("polygon", { points: `${cx - 1},${base - 12} ${cx + 7},${base - 4} ${cx - 1},${base + 4} ${cx - 9},${base - 4}`, style: `fill:${INK}` }));
      g.lines.forEach((l, i) => nodes.push(txt(cx - 6, base + 24 + i * 19, l, { size: 14, weight: i === 0 ? 600 : 400, anchor: "end" })));
    });
    nodes.push(txt(8, 436, "Missed gate: ship the retrieval baseline and keep training.", { size: 14, weight: 600 }));
    nodes.push(tag(8, base - 14, "Illustrative"));
    label = "Three gates at days 30, 60 and 90 with illustrative criteria and a fallback if one is missed.";
  } else if (step === 3) {
    [["Niantic says", ["Available today through custom integrations.", "General availability planned for January 2027."]],
      ["Reported", ["Early access: Singapore's government, Rancho Cordova,", "and robotics pilots, through an API."]],
      ["Inferred", ["The gates and the 30/60/90 plan are our proposal,", "not Niantic's roadmap."]]].forEach(([t, ls], i) => {
      const y = base + 14 + i * 44;
      nodes.push(tag(8, y - 12, t), ls.map((l, k) => txt(136, y + k * 19, l, { size: 14 })));
    });
    label = "What is known about Vega's availability: custom integrations today, general availability planned for January 2027.";
  } else if (step === 4) {
    RISKS.forEach((r, i) => {
      const y = base + i * 22;
      const on = r.id === state.risk;
      nodes.push(txt(8, y + 12, r.chip, { size: 14, weight: on ? 600 : 400 }),
        rect(dayX(r.from) + 2, y + 2, dayX(r.to) - dayX(r.from) - 4, 14, { fill: on ? "var(--accent)" : MUTED, stroke: on ? "var(--accent)" : MUTED, rx: 2, op: on ? 1 : 0.4 }));
    });
    nodes.push(txt(8, 440, risk ? `Fix: ${risk.fix}` : "Pick a risk to see its mitigation.", { size: 14, weight: 600 }));
    label = risk ? `Risk overlay: ${risk.label}, days ${risk.from + 1} to ${risk.to}. Mitigation: ${risk.fix}.` : "Five risks shown as bars over the 90 days.";
  } else if (step === 5) {
    nodes.push(txt(8, 349, "Trap", { size: 15, weight: 600 }),
      rect(dayX(8), 328, dayX(90) - dayX(8), 30, { stroke: "var(--bad)", dash: "5 3", rx: 3 }),
      txt(dayX(8) + 8, 348, "Full training run from week two", { size: 14 }),
      line(dayX(8) + 4, 343, dayX(90) - 4, 343, { stroke: "var(--bad)", sw: 2 }),
      txt(8, 396, "No trusted harness and no data audit:", { size: 14 }),
      txt(8, 416, "an expensive number you cannot read.", { size: 14 }),
      txt(8, 440, "Baselines first. They are also your fallback.", { size: 15, weight: 600 }));
    label = "A crossed out bar for a full training run in week two, against the safer order of baselines first.";
  }
  if (step < 2) {
    height = 360;
    nodes.push(txt(8, 332, step === 1 ? "Measure before you model, and baseline before you bet." : "Order work by what removes the most uncertainty.", { size: 15, weight: 600 }),
      txt(8, 354, step === 1 ? "The suite, two baselines and a data audit come first." : "Pick a risk with the chips to see where it bites.", { size: 14, fill: MUTED }));
    height = 368;
  }
  if (risk && step !== 4) label += ` Risk overlay: ${risk.label}.`;
  return { label, nodes, height };
}

function mountRoadmap(root, { reducedMotion }) {
  const state = { risk: "none" };
  const riskChips = chips("Risk overlay", [["none", "None"], ...RISKS.map((r) => [r.id, r.chip])], state.risk, (v) => { state.risk = v; fig.redraw(); });
  const fig = build(root, reducedMotion, [riskChips], (step) => roadmapDraw(step, state));
  return fig;
}

// ---------- registry ----------

const wrap = (mount, n) => (root, opts) => {
  const fig = mount(root, opts);
  return { setStep: (i) => fig.setStep(clampStep(i, n)) };
};

const FIGURES = [
  {
    lesson: "h-benchmarks",
    title: "Five datasets, five different tests",
    caption: "Errors are from Niantic's table, read from a widget titled draft, so live numbers may differ. **Reference poses come from another algorithm**, not physical truth.",
    steps: [
      "A benchmark is mapping images, query images, reference poses from an algorithm, and a metric.",
      "Each dataset tests a different claim: easy sets guard against regressions, hard sets test coverage and change.",
      "Pick a dataset. Methods rank differently on each one, and ACE goes from 1 cm to 441 cm.",
      "On the average of five datasets Vega ranks first with 17 cm mean error, though not on every dataset.",
      "Convert every dataset to one record, store per frame errors, and state how failures are scored.",
      "The same predictions score 97.1% or 80.8% on 7-Scenes, depending on the reference algorithm.",
    ],
    mount: mountBenchmarks,
  },
  {
    lesson: "h-ablations",
    title: "One change at a time",
    caption: "Illustrative deltas, made up to show how to read a grid. Niantic has published **no training ablations** for Vega.",
    steps: [
      "An ablation changes one component of a base configuration and holds data and compute fixed.",
      "The grid lists each component's settings, so every cell is a diff against the base.",
      "Illustrative deltas: more tokens help until a knee, and the slice matters more than the average.",
      "Niantic shows two comparisons that act like ablations: LOD maps against retrieval, and one image against nine.",
      "Repeat the base run with different seeds. A delta inside the noise floor is not a finding.",
      "On a small slice the noise is large: 98 night queries at 90% give about 3 points of standard error.",
    ],
    mount: mountAblations,
  },
  {
    lesson: "h-failures",
    title: "Confident and wrong is the failure to fear",
    caption: "Illustrative. A seeded synthetic set of 300 attempts per mode, not Vega data. **Raise the threshold** to trade coverage for accuracy.",
    steps: [
      "Failures are structural: repetitive texture, night, construction and glass each break a different assumption.",
      "The dangerous zone is above the dashed line and right of the threshold: a wrong pose reported with high confidence.",
      "A higher threshold raises accuracy of accepted answers and lowers coverage.",
      "Niantic says Vega reports a localization failure when it cannot determine the pose. How it decides is unpublished.",
      "Report accuracy of accepted answers per failure mode, because one global threshold fits some modes and not others.",
      "If a wrong answer costs 20 times what a right one is worth, accept only above 0.95.",
    ],
    mount: mountFailures,
  },
  {
    lesson: "h-product-metrics",
    title: "From query to placed content",
    caption: "Rates and costs are illustrative; drag the sliders. Throughput and latency marked Niantic says are Niantic's own.",
    steps: [
      "A product reports success at a stated threshold, the abstain rate and the false accept rate, not a benchmark average.",
      "An SLO turns the funnel into a promise: here an illustrative 80% of queries must end in placed content.",
      "Niantic's numbers imply at least 1,667 images per second of mapping. The costs shown are illustrative.",
      "Niantic says under 100 ms on average. It does not publish p95 or p99, so the tail is unknown.",
      "Split latency by stage so the tail has an owner. These stage budgets are illustrative.",
      "An average under 100 ms can hide one slow query in twenty, and users remember it.",
    ],
    mount: mountProduct,
  },
  {
    lesson: "h-system-design",
    title: "Rebuild Vega on a whiteboard",
    caption: "Solid boxes follow what Niantic says. **Dashed boxes are our reconstruction**, an option to defend with an ablation, not a claim about Vega.",
    steps: [
      "Open with requirements anchored to Niantic's numbers, then the data engine that everything else depends on.",
      "Episodes and the model come next, and every box gets a metric.",
      "Mapping compiles images into a neural map of a few megabytes. The sizing lines are illustrative assumptions.",
      "Serving answers with a pose or an explicit failure, in under 100 ms on average (Niantic says).",
      "Close with the evaluation loop and a fallback baseline you could ship in month one.",
      "Mark every dashed box as a guess: say a rebuild would likely do this, never that Vega does.",
    ],
    mount: mountSystem,
  },
  {
    lesson: "h-roadmap",
    title: "Measure, build the loop, then scale",
    caption: "The plan and gates are an illustrative proposal for a rebuild like project. Niantic's availability is the only real date.",
    steps: [
      "Order work by what removes the most uncertainty: measure, build the loop, then scale and decide.",
      "Evaluation and the data audit come first, because every later number depends on them.",
      "Each phase ends in a gate with a named fallback: ship the retrieval baseline and keep training.",
      "Niantic says Vega is available through custom integrations, with general availability planned for January 2027.",
      "Five risks lead the list. Pick one to see where it bites and the mitigation.",
      "Starting the full training run in week two builds on unmeasured foundations.",
    ],
    mount: mountRoadmap,
  },
];

export default FIGURES.map((f) => ({ ...f, mount: wrap(f.mount, f.steps.length) }));
