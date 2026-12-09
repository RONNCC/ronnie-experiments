// Chapter E figures: the blueprint, one scroll-driven figure per lesson. See figures/CONTRACT.md.
// Pure math is exported for tests; all DOM work lives inside mount(). Every Vega design claim is labeled Inferred.
import { h, put, slider, chips, evidence, clampStep } from "./ui.mjs";
import {
  BYTES_PER_VALUE, FEW_MB_BAND, mapBytes, tokensPerM2, cellSizeM, areaAtCell, tokensForBytes,
  fewMbVerdict, formatBytes, formatCount, attentionCosts,
} from "../labs/e-architecture.mjs";

export const labPlacement = { "e-token-budget": "e-map-compiler", "e-attention-cost": "e-map-compiler" };

// ---------- pure logic ----------

/** ViT patch grid. Patch size must divide the image so every token covers a full square. */
export function patchGrid({ width, height, patch }) {
  if (![width, height, patch].every((n) => Number.isInteger(n) && n > 0) || width % patch || height % patch) {
    throw new RangeError("patch must be a positive integer that divides width and height");
  }
  const cols = width / patch;
  const rows = height / patch;
  return { cols, rows, tokens: cols * rows };
}

/** Linear-layer FLOPs for one image, attention excluded (2 x parameters x tokens). Illustrative ViT-L default. */
export const encoderFlops = ({ tokens, params = 300e6 }) => 2 * params * tokens;

/** Niantic: a 500,000 image district in under 5 minutes, so at least this many images per second. */
export const IMAGES_PER_SECOND = 500000 / 300;

/** Ink darkness 0..1 of a toy street scene at normalized (u, v). Tree beats road beats buildings beats sky. */
export function sceneTone(u, v) {
  if (((u - 0.5) / 0.1) ** 2 + ((v - 0.55) / 0.1) ** 2 < 1) return 0.9;
  if (v >= 0.72) return 0.22;
  if (u > 0.64 && v > 0.28) return 0.65;
  if (u < 0.38 && v > 0.12) return 0.5;
  return 0.06;
}

/** Mean scene tone of each patch (3 x 3 samples), row-major. */
export function patchTones({ cols, rows }) {
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) sum += sceneTone((c + (i + 0.5) / 3) / cols, (r + (j + 0.5) / 3) / rows);
      out.push(sum / 9);
    }
  }
  return out;
}

export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Plücker coordinates (d, m) of the ray through `origin` along `dir`; d is normalized, m = origin x d. */
export function pluckerRay(origin, dir) {
  const n = Math.hypot(...dir);
  if (!n) throw new RangeError("direction must be non-zero");
  const d = dir.map((v) => v / n);
  return [...d, ...cross(origin, d)];
}

/** Level camera at (x, 0, height) turned yawDeg from +y toward +x; rays spread over the horizontal field of view. */
export function cameraRays({ x, yawDeg, fovDeg = 60, count = 5, height = 1.5 }) {
  return Array.from({ length: count }, (_, i) => {
    const a = ((yawDeg + (count === 1 ? 0 : (i / (count - 1) - 0.5) * fovDeg)) * Math.PI) / 180;
    const origin = [x, 0, height];
    const dir = [Math.sin(a), Math.cos(a), 0];
    return { origin, dir, plucker: pluckerRay(origin, dir) };
  });
}

/** Inputs after Fourier encoding `values` numbers with `freqs` frequencies, plus the raw values. */
export const fourierInputs = (values = 6, freqs = 8) => values * 2 * freqs + values;

const MAPPING_IMAGES = 1000;
const RAW_BYTES_PER_IMAGE = 512 * 384 * 3;

/** Everything the map compiler figure reads out for one choice of latents, width and dtype. Illustrative sizes. */
export function compilerReadout({
  latents, dim = 512, bytesPerValue = 2, images = MAPPING_IMAGES, tokensPerImage = 768,
  encoderDim = 1024, areaM2 = 4000, coarseCellM = 4,
}) {
  const bytes = mapBytes({ tokens: latents, dim, bytesPerValue });
  const rawBytes = images * RAW_BYTES_PER_IMAGE;
  const costs = attentionCosts({ images, tokensPerImage, dim: encoderDim, latents });
  return {
    bytes,
    verdict: fewMbVerdict(bytes),
    rawBytes,
    ratio: rawBytes / bytes,
    tokensPerM2: tokensPerM2({ tokens: latents, areaM2 }),
    cellM: cellSizeM({ tokens: latents, areaM2 }),
    fullFlops: costs.fullFlops,
    compiledFlops: costs.compiledFlops,
    flopsRatio: costs.ratio,
    coarseAreaM2: areaAtCell({ tokens: latents, cellM: coarseCellM }),
    budgetTokens: tokensForBytes({ bytes: FEW_MB_BAND[1], dim, bytesPerValue }),
  };
}

// Toy street for the decoder: camera 1.5 m up, walls 5 m either side and 8 m tall, 60 degree horizontal field of view.
const TAN_H = Math.tan(Math.PI / 6);
const TAN_V = TAN_H * 0.75;
export const CAM_HEIGHT = 1.5;
export const WALL_X = 5;
export const WALL_TOP = 8;
export const MAX_RANGE = 20;

const hash2 = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

/** First thing the ray through patch (col, row) hits: ground, wall, far (beyond range) or sky. */
export function decodePixel(col, row, cols, rows) {
  const lat = (((col + 0.5) / cols) * 2 - 1) * TAN_H;
  const up = -((row + 0.5) / rows - 0.5) * 2 * TAN_V;
  const zWall = WALL_X / Math.abs(lat);
  const zGround = up < 0 ? CAM_HEIGHT / -up : Infinity;
  const z = Math.min(zWall, zGround);
  if (z > MAX_RANGE) return up < 0 ? { kind: "far", x: lat * MAX_RANGE, z: MAX_RANGE } : { kind: "sky" };
  if (z === zWall && CAM_HEIGHT + up * z > WALL_TOP) return { kind: "sky" };
  return { kind: z === zWall ? "wall" : "ground", x: lat * z, z };
}

const BASE_CONF = { ground: 0.92, wall: 0.88, far: 0.35, sky: 0.04 };

/** Per-patch decode of the toy street. `blocked` (0..1) covers that share of patches with an object that gets low confidence. */
export function queryPoints({ cols = 16, rows = 12, blocked = 0 } = {}) {
  const cells = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) cells.push({ col, row, ...decodePixel(col, row, cols, rows) });
  const hidden = new Set(
    cells
      .map((c) => [c, (c.col - cols * 0.68) ** 2 + (c.row - rows * 0.7) ** 2])
      .sort((a, b) => a[1] - b[1])
      .slice(0, Math.round(blocked * cols * rows))
      .map(([c]) => c),
  );
  return cells.map((c) => {
    const isBlocked = hidden.has(c);
    const near = c.kind === "sky" ? 0 : Math.min(c.z, MAX_RANGE) / MAX_RANGE;
    const raw = BASE_CONF[c.kind] * (1 - 0.5 * near) + (hash2(c.col, c.row) - 0.5) * 0.12;
    return { ...c, blocked: isBlocked, conf: isBlocked ? 0.06 : Math.max(0, Math.min(1, raw)) };
  });
}

export function summarizeConfidence(points, cut = 0.5) {
  const mean = points.reduce((s, p) => s + p.conf, 0) / points.length;
  return { mean, share: points.filter((p) => p.conf >= cut).length / points.length };
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Toy 2D-3D pairs with decoder confidence. "right": 65 percent inliers spread over the image.
 * "wrong": 5 percent inliers, all in one corner. Errors are reprojection pixels. Illustrative.
 */
export function makeCorrespondences({ n = 60, scenario = "right", seed = 7 } = {}) {
  const rand = rng(seed);
  const inliers = Math.round(n * (scenario === "right" ? 0.65 : 0.05));
  return Array.from({ length: n }, (_, i) => {
    const inlier = i < inliers;
    const corner = scenario === "wrong" && inlier;
    const x = corner ? 0.05 + rand() * 0.2 : 0.03 + rand() * 0.94;
    const y = corner ? 0.7 + rand() * 0.25 : 0.03 + rand() * 0.94;
    const conf = inlier ? 0.5 + rand() * 0.5 : 0.05 + rand() * 0.6;
    const err = inlier ? rand() * 2.5 : 8 + rand() * 80;
    return { x, y, conf, err, inlier, angle: rand() * 2 * Math.PI };
  });
}

/** Samples RANSAC needs to draw one all-inlier minimal set with the given confidence. */
export function ransacSamples({ inlierRatio, sampleSize = 4, confidence = 0.99 }) {
  if (inlierRatio >= 1) return 1;
  if (inlierRatio <= 0) return Infinity;
  return Math.ceil(Math.log(1 - confidence) / Math.log(1 - inlierRatio ** sampleSize));
}

/** Confidence filter, then an accept or abstain rule on inlier count, ratio and spread (3 x 3 cells). Illustrative thresholds. */
export function solveSummary(points, { threshold, tau = 4, minInliers = 12, minRatio = 0.3, minCells = 4 }) {
  const kept = points.filter((p) => p.conf >= threshold);
  const inl = kept.filter((p) => p.err < tau);
  const ratio = kept.length ? inl.length / kept.length : 0;
  const cells = new Set(inl.map((p) => `${Math.min(2, Math.floor(p.x * 3))},${Math.min(2, Math.floor(p.y * 3))}`)).size;
  let reason = "ok";
  if (inl.length < minInliers) reason = "too few inliers";
  else if (ratio < minRatio) reason = "low inlier ratio";
  else if (cells < minCells) reason = "inliers bunched together";
  return { kept: kept.length, inliers: inl.length, ratio, cells, accept: reason === "ok", reason, samples: ransacSamples({ inlierRatio: ratio }) };
}

export const EXPERTS = 8;
export const TOKEN_KINDS = [0, 1, 2, 3, 1, 0, 3, 2];

/** Fixed toy router scores: tokens of one region kind prefer the same experts, with a little per-token jitter. */
export function routerLogits(kind, token, experts = EXPERTS) {
  return Array.from({ length: experts }, (_, e) => 2 * Math.sin(kind * 1.7 + e * 2.3) + 0.4 * Math.sin(token * 12.9 + e * 7.1));
}

/** Top-k experts for one token with softmax gate weights over the chosen k (weights sum to 1). */
export function route(logits, k) {
  if (!Number.isInteger(k) || k < 1 || k > logits.length) throw new RangeError("k must be an integer from 1 to the expert count");
  const top = logits.map((v, e) => [e, v]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, k);
  const exps = top.map(([, v]) => Math.exp(v - top[0][1]));
  const sum = exps.reduce((s, v) => s + v, 0);
  return top.map(([expert], i) => ({ expert, weight: exps[i] / sum }));
}

/** Solve shared + k x expert = active and shared + experts x expert = total, from Mixtral's published 47B total, 13B active, top 2 of 8. */
export function mixtralSplit({ totalB = 47, activeB = 13, experts = 8, k = 2 } = {}) {
  const expertB = (totalB - activeB) / (experts - k);
  return { expertB, sharedB: activeB - k * expertB, totalB };
}

export const activeParamsB = ({ k, expertB, sharedB }) => sharedB + k * expertB;

// ---------- shared drawing helpers (DOM only inside functions) ----------

const W = 560;
const TRANS = "transition:opacity 500ms var(--ease)";

const txt = (x, y, text, o = {}) =>
  h("text", {
    x, y, text, "font-size": Math.max(o.size ?? 14, 13.5), "text-anchor": o.anchor, fill: o.fill ?? "var(--ink)",
    "font-weight": o.weight, "font-family": o.mono ? "var(--mono)" : null, style: o.style,
  });

/** Group that cross-fades by opacity unless the reader prefers reduced motion. */
const layer = (rm, props = {}) => h("g", { style: rm ? null : TRANS, ...props });
const vis = (el, on, dim = 0) => { el.style.opacity = on ? 1 : dim; };

function frame(root, height, label) {
  const svg = h("svg", { viewBox: `0 0 ${W} ${height}`, role: "img", "aria-label": label, style: "width:100%;height:auto;max-height:100%;display:block" });
  const note = h("div", { class: "small", style: "display:flex;gap:6px 8px;align-items:baseline;flex-wrap:wrap;margin-top:8px" });
  const controls = h("div", { class: "fig-controls" });
  put(root, svg, note, controls);
  return { svg, note, controls };
}

/** pairs: [[evidence label, sentence], ...] */
const setNote = (note, pairs) =>
  put(note, pairs.map(([label, text]) => [evidence(label), h("span", { class: "muted", text })]));

const field = (label, el) => h("div", { class: "fig-field" }, h("span", { class: "small muted", text: label }), el);

function arrowDefs(id) {
  return h("defs", {}, h("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" },
    h("path", { d: "M0 0L10 5L0 10z", fill: "var(--muted)" })));
}

const arrow = (id, x1, y1, x2, y2, dash) =>
  h("line", { x1, y1, x2, y2, stroke: "var(--muted)", "stroke-width": 1.5, "stroke-dasharray": dash ? "4 3" : null, "marker-end": `url(#${id})` });

const attr = (el, k, v) => (v == null ? el.removeAttribute(k) : el.setAttribute(k, v));

const lit = (el, on) => {
  el.setAttribute("fill", on ? "var(--accent-soft)" : "var(--surface)");
  el.setAttribute("stroke", on ? "var(--accent)" : "var(--line)");
  el.setAttribute("stroke-width", on ? 2 : 1);
};

const num = (n) => Math.round(n).toLocaleString("en-US");
const fmt2 = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);

// ---------- 1. overview ----------

const OV_STEPS = [
  "Five boxes in two phases: map the place once, then answer each query.",
  "The compiler is the new box: it makes the map small enough that the images can be discarded.",
  "Follow the tensors for one street: 1,000 images shrink to a map of a few megabytes.",
  "Niantic describes compile once, query many and the failure report, not the boxes inside.",
  "Build each box behind a fixed tensor contract so any one of them can be swapped and tested.",
  "Only the map crosses from mapping time to query time; the images are not kept.",
];
const OV_ALL = ["img", "enc", "rays", "comp", "map", "exp", "qimg", "qenc", "dec", "sol", "pose"];
const OV_NO_EXPERTS = OV_ALL.filter((id) => id !== "exp");
const OV_ACTIVE = [
  OV_ALL, ["comp", "map"], OV_NO_EXPERTS, ["comp", "map", "sol", "pose"], OV_NO_EXPERTS,
  ["map", "exp", "qimg", "qenc", "dec", "sol", "pose"],
];
const OV_NOTES = [
  [["Inferred", "A blueprint from public research, not Vega's published design."]],
  [["Inferred", "FastForward keeps sampled raw features; compiling them is the new step."]],
  [["Illustrative", "One street: 1,000 images at 512×384, 4,096 map tokens, width 512, fp16."]],
  [["Niantic says", "No images after compilation; under 100 ms per query; failures are reported."]],
  [["Inferred", "Keep the solver in plain code so failures can be debugged by dumping pairs."]],
  [["Niantic says", "After compilation the images are not needed for localization."]],
];

function overviewMount(root, { reducedMotion: rm }) {
  const BW = 96, BH = 80, X0 = 12, R1 = 44, R2 = 254, cx = (c) => X0 + c * (BW + 14) + BW / 2;
  const colX = (c) => X0 + c * (BW + 14);
  const { svg, note, controls } = frame(root, 430, "");
  const id = "e-arrow-overview";
  const row1 = layer(rm);
  const row2 = layer(rm);
  const boxes = {};
  const spec = [
    ["img", 0, R1, "Images", "N = 1,000"], ["enc", 1, R1, "Encoder", "tokens"], ["comp", 2, R1, "Compiler", "N·T → M"],
    ["map", 3, R1, "Neural map", "M × D"], ["exp", 4, R1, "Experts", "same map", true],
    ["qimg", 0, R2, "Query", "1 image"], ["qenc", 1, R2, "Encoder", "tokens"], ["dec", 2, R2, "Decoder", "3D + conf"],
    ["sol", 3, R2, "Solver", "RANSAC"], ["pose", 4, R2, "Pose", "or abstain"],
  ];
  for (const [bid, col, y, title, sub, dashed] of spec) {
    const rect = h("rect", { x: colX(col), y, width: BW, height: BH, rx: 6, "stroke-dasharray": dashed ? "4 3" : null });
    const t = txt(cx(col), y + 34, title, { anchor: "middle", weight: 600, size: 15 });
    (y === R1 ? row1 : row2).append(h("g", {}, rect, t, txt(cx(col), y + 60, sub, { anchor: "middle", mono: true, fill: "var(--muted)" })));
    boxes[bid] = { rect, t };
  }
  const rays = {
    rect: h("rect", { x: colX(1), y: R1 + BH + 14, width: BW, height: 32, rx: 16, "stroke-dasharray": "4 3" }),
    t: txt(cx(1), R1 + BH + 35, "+ ray tags", { anchor: "middle" }),
  };
  boxes.rays = rays;
  row1.append(rays.rect, rays.t, arrow(id, cx(1), R1 + BH + 14, cx(1), R1 + BH + 1));
  for (const c of [0, 1, 2]) row1.append(arrow(id, colX(c) + BW + 1, R1 + 40, colX(c + 1) - 1, R1 + 40));
  row1.append(arrow(id, colX(3) + BW + 1, R1 + 40, colX(4) - 1, R1 + 40, true));
  for (const c of [0, 1, 2, 3]) row2.append(arrow(id, colX(c) + BW + 1, R2 + 40, colX(c + 1) - 1, R2 + 40));
  const elbow = h("polyline", {
    points: `${cx(3)},${R1 + BH + 1} ${cx(3)},196 ${cx(2)},196 ${cx(2)},${R2 - 1}`, fill: "none",
    stroke: "var(--muted)", "stroke-width": 1.5, "marker-end": `url(#${id})`,
  });
  const c1 = txt(W / 2, 382, "", { anchor: "middle" });
  const c2 = txt(W / 2, 408, "", { anchor: "middle", fill: "var(--muted)" });
  svg.append(arrowDefs(id), txt(X0, 24, "Mapping time: once per place", { fill: "var(--muted)" }),
    txt(X0, 232, "Query time: every query", { fill: "var(--muted)" }), row1, row2, elbow, c1, c2);

  const bytes = mapBytes({ tokens: 4096, dim: 512, bytesPerValue: 2 });
  const raw = MAPPING_IMAGES * RAW_BYTES_PER_IMAGE;
  const callouts = [
    ["Mapping runs once per place and produces a map.", "Each query reads only that map."],
    ["Compile: N·T mapping tokens → M map tokens", "N images in, a fixed size map out"],
    [`${num(MAPPING_IMAGES)} images, ${formatBytes(raw)} of pixels`, `→ map ${formatBytes(bytes)}, about ${Math.round(raw / bytes)}× smaller`],
    ["Compile once, query many times", "No pose found: report a failure"],
    ["tokens [B, N·T, d], rays [B, N·T, 6], map [B, M, D]", "coordinates [B, T, 3], confidence [B, T]"],
    ["Images and their tokens are not kept", "The map is the only place-specific input"],
  ];
  let step = 0;
  let phase = "all";
  const render = () => {
    for (const [bid, b] of Object.entries(boxes)) {
      const on = OV_ACTIVE[step].includes(bid);
      lit(b.rect, on);
      b.t.setAttribute("fill", on ? "var(--ink)" : "var(--muted)");
    }
    row1.style.opacity = phase === "query" ? 0.3 : 1;
    row2.style.opacity = phase === "map" ? 0.3 : 1;
    c1.textContent = callouts[step][0];
    c2.textContent = callouts[step][1];
    setNote(note, OV_NOTES[step]);
    svg.setAttribute("aria-label", `Pipeline diagram, ${phase === "all" ? "both phases" : phase + " time"} emphasized. Highlighted boxes: ${OV_ACTIVE[step].map((b) => (boxes[b].t.textContent)).join(", ")}. ${OV_STEPS[step]}`);
  };
  const phaseChips = h("div");
  const drawChips = () => put(phaseChips, chips("Phase to emphasize", [["all", "Both phases"], ["map", "Mapping time"], ["query", "Query time"]], phase, (v) => { phase = v; render(); }));
  drawChips();
  controls.append(field("Emphasize", phaseChips));
  render();
  return { setStep(i) { step = clampStep(i, OV_STEPS.length); render(); } };
}

// ---------- 2. encoder ----------

const ENC_STEPS = [
  "Cut the image into square patches; each patch becomes one token.",
  "Tokens set the cost: attention pairs grow with the square of the token count.",
  "Illustrative: a ViT-L at 768 tokens costs about 4.6e11 FLOPs per image, so mapping speed needs a modest encoder.",
  "FastForward uses patch 16 and width 1,024; Niantic does not name Vega's encoder.",
  "Bucket images by aspect ratio, train at 512 on the long side, and track images per second.",
  "A bigger encoder is not automatically better: tokens times images times layers is the bill.",
];
const ENC_NOTES = [
  [["Published research", "A vision transformer cuts the image into patches and adds position information."]],
  [["Published research", "Self-attention cost grows with the square of the token count."]],
  [["Illustrative", "ViT-L, about 300M parameters, at 500,000 images in under 5 minutes."]],
  [["Published research", "FastForward: ViT, patch 16, width 1,024."], ["Niantic says", "Vega's encoder is not stated."]],
  [["Inferred", "Test at 512 and 768 to see the resolution trade."]],
  [["Inferred", "For a map built in seconds, the question is features per FLOP."]],
];
const PATCHES = [16, 32, 64];
const RESOLUTIONS = [[256, 192], [512, 384], [1024, 768]];

function encoderMount(root, { reducedMotion: rm }) {
  const IW = 250, IH = 187.5, IX = 20, MX = 290, TOP = 48;
  const { svg, note, controls } = frame(root, 380, "");
  const imageG = h("g", {});
  const scene = [
    h("rect", { x: IX, y: TOP, width: IW, height: IH, fill: "var(--ink)", "fill-opacity": 0.06 }),
    h("rect", { x: IX, y: TOP + 0.12 * IH, width: 0.38 * IW, height: 0.6 * IH, fill: "var(--ink)", "fill-opacity": 0.5 }),
    h("rect", { x: IX + 0.64 * IW, y: TOP + 0.28 * IH, width: 0.36 * IW, height: 0.44 * IH, fill: "var(--ink)", "fill-opacity": 0.65 }),
    h("rect", { x: IX, y: TOP + 0.72 * IH, width: IW, height: 0.28 * IH, fill: "var(--ink)", "fill-opacity": 0.22 }),
    h("ellipse", { cx: IX + 0.5 * IW, cy: TOP + 0.55 * IH, rx: 0.1 * IW, ry: 0.1 * IH, fill: "var(--ink)", "fill-opacity": 0.9 }),
  ];
  const gridPath = h("path", { fill: "none", stroke: "var(--accent)", "stroke-width": 1 });
  const pick = h("rect", { fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  imageG.append(...scene, gridPath, pick);
  const mosaic = h("g", {});
  const pickTok = h("rect", { fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  const heading1 = txt(IX, 38, "", { size: 13, weight: 600 });
  const heading2 = txt(MX, 38, "", { size: 13, weight: 600 });
  const id = "e-arrow-encoder";
  const bars = layer(rm);
  const barTok = h("rect", { x: 150, y: 246, height: 16, fill: "var(--accent)" });
  const barPairs = h("rect", { x: 150, y: 276, height: 16, fill: "var(--ink)", "fill-opacity": 0.7 });
  const valTok = txt(0, 259, "", { size: 12, mono: true });
  const valPairs = txt(0, 289, "", { size: 12, mono: true });
  bars.append(txt(20, 259, "tokens", { size: 12 }), txt(20, 289, "attention pairs", { size: 12 }), barTok, barPairs, valTok, valPairs,
    txt(150, 312, "log scale, one tick per factor of ten of length", { size: 12, fill: "var(--muted)" }));
  const flops = layer(rm);
  const f1 = txt(20, 342, "", { size: 13 });
  const f2 = txt(20, 364, "", { size: 13 });
  flops.append(f1, f2);
  svg.append(arrowDefs(id), heading1, heading2, imageG, mosaic, pickTok, bars, flops,
    arrow(id, IX + IW + 6, TOP + IH / 2, MX - 6, TOP + IH / 2));

  let patchIdx = 0, resIdx = 1, step = 0;
  const logLen = (v) => (Math.log10(v) / 7) * 300;
  const render = () => {
    const [w, hgt] = RESOLUTIONS[resIdx];
    const patch = PATCHES[patchIdx];
    const g = patchGrid({ width: w, height: hgt, patch });
    const cell = IW / g.cols;
    let d = "";
    for (let c = 1; c < g.cols; c++) d += `M${IX + c * cell} ${TOP}V${TOP + IH}`;
    for (let r = 1; r < g.rows; r++) d += `M${IX} ${TOP + r * cell}H${IX + IW}`;
    gridPath.setAttribute("d", d);
    const tones = patchTones(g);
    put(mosaic, tones.map((tone, i) => h("rect", {
      x: MX + (i % g.cols) * cell, y: TOP + Math.floor(i / g.cols) * cell, width: cell, height: cell,
      fill: "var(--ink)", "fill-opacity": tone, stroke: "var(--bg)", "stroke-width": 0.5,
    })));
    const pc = Math.floor(g.cols * 0.5), pr = Math.floor(g.rows * 0.55);
    for (const [el, ox] of [[pick, IX], [pickTok, MX]]) {
      el.setAttribute("x", ox + pc * cell); el.setAttribute("y", TOP + pr * cell);
      el.setAttribute("width", cell); el.setAttribute("height", cell);
    }
    heading1.textContent = `Image ${w}×${hgt}, ${patch} px patches`;
    heading2.textContent = `${num(g.tokens)} patch tokens`;
    const pairs = g.tokens ** 2;
    barTok.setAttribute("width", logLen(g.tokens));
    barPairs.setAttribute("width", logLen(pairs));
    valTok.setAttribute("x", 150 + logLen(g.tokens) + 6); valTok.textContent = num(g.tokens);
    valPairs.setAttribute("x", 150 + logLen(pairs) + 6); valPairs.textContent = num(pairs);
    const fl = encoderFlops({ tokens: g.tokens });
    const tflops = (fl * IMAGES_PER_SECOND) / 1e12;
    f1.textContent = `Linear layers: about ${(fl / 1e11).toFixed(1)}e11 FLOPs per image (ViT-L)`;
    f2.textContent = `At ${num(IMAGES_PER_SECOND)} images per second: about ${tflops >= 100 ? num(Math.round(tflops / 10) * 10) : tflops.toFixed(1)} TFLOP/s`;
    vis(bars, step >= 1, 0.35);
    vis(flops, step >= 2);
    setNote(note, ENC_NOTES[step]);
    svg.setAttribute("aria-label", `Image ${w} by ${hgt} pixels cut into ${g.tokens} patches of ${patch} pixels, ${num(pairs)} attention pairs. ${ENC_STEPS[step]}`);
  };
  put(controls,
    slider("e-encoder-patch", "Patch size", { min: 0, max: 2, step: 1, value: 0 }, (v) => { patchIdx = v; render(); }, (v) => `${PATCHES[v]} px`),
    field("Image size", chips("Image size", RESOLUTIONS.map(([w, hh], i) => [i, `${w}×${hh}`]), resIdx, (i) => { resIdx = i; render(); })));
  render();
  return { setStep(i) { step = clampStep(i, ENC_STEPS.length); render(); } };
}

// ---------- 3. pose conditioning ----------

const POSE_STEPS = [
  "Each patch looks along a ray from the camera center; the ray says where the patch was seen from.",
  "A Plücker ray is six numbers: the direction d and the moment m = p × d.",
  "Slide the point along the ray: m does not change, so each ray has one code.",
  "With poses the rays tag the tokens; without poses a camera head would have to predict them.",
  "Unit test it: sliding the origin along the ray must leave the moment unchanged.",
  "A ray says where a patch looked, not how far; depth still has to be learned.",
];
const POSE_NOTES = [
  [["Published research", "Cameras as Rays: a camera is a bundle of Plücker rays, one per patch."]],
  [["Published research", "Plücker (d, m), m = p × d, describes a ray; Light Field Networks use it."]],
  [["Illustrative", "Camera at p = (2, 0, 1.5) m facing (0, 1, 0): m = (−1.5, 0, 2); 6 values become 102."]],
  [["Published research", "FastForward adds a Fourier ray to each token."], ["Inferred", "Posed and unposed mapping likely share a model."]],
  [["Inferred", "Also test pixel-to-ray-to-pixel round trips and a few cm of pose noise."]],
  [["Published research", "A ray gives position and direction only; depth comes from appearance."]],
];

function poseMount(root, { reducedMotion: rm }) {
  const PX = (x) => 40 + (x + 2) * 46, PY = (y) => 288 - y * 30;
  const { svg, note, controls } = frame(root, 430, "");
  const clip = h("svg", { x: 10, y: 45, width: 540, height: 255, viewBox: "10 45 540 255", overflow: "hidden" });
  clip.append(h("rect", { x: 10, y: 45, width: 540, height: 255, fill: "var(--surface)" }));
  const rayLines = Array.from({ length: 5 }, () => h("line", { stroke: "var(--muted)", "stroke-width": 1.2 }));
  const patchSq = Array.from({ length: 5 }, () => h("rect", { width: 10, height: 10, fill: "var(--bg)", stroke: "var(--ink)", "stroke-width": 1.5 }));
  const cam = h("circle", { r: 5, fill: "var(--ink)" });
  const ghosts = layer(rm);
  const ghostCircles = [2, 4.5, 7].map(() => h("circle", { r: 6, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 1.5, "stroke-dasharray": "3 3" }));
  const ghostText = txt(0, 0, "depth unknown", { size: 12, fill: "var(--muted)", style: "paint-order:stroke;stroke:var(--surface);stroke-width:5px" });
  ghosts.append(...ghostCircles, ghostText);
  const point = h("circle", { r: 6, fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 1 });
  clip.append(...rayLines, ...patchSq, ghosts, cam, point);
  const pText = txt(20, 18, "", { size: 12, mono: true });
  const slideText = layer(rm);
  const slide = txt(20, 36, "", { size: 12 });
  slideText.append(slide);
  const camText = txt(0, 0, "camera, 1.5 m up", { size: 12, fill: "var(--muted)", anchor: "middle" });
  const cells = layer(rm);
  const cellText = [];
  ["dx", "dy", "dz", "mx", "my", "mz"].forEach((name, i) => {
    cells.append(txt(20 + i * 84 + 42, 338, name, { size: 12, mono: true, fill: "var(--muted)", anchor: "middle" }),
      h("rect", { x: 20 + i * 84 + 2, y: 346, width: 80, height: 30, rx: 4, fill: "var(--surface)", stroke: i < 3 ? "var(--accent)" : "var(--ink)", "stroke-width": 1.5, "stroke-dasharray": i < 3 ? null : "4 3" }));
    const t = txt(20 + i * 84 + 42, 366, "", { size: 13, mono: true, anchor: "middle" });
    cellText.push(t); cells.append(t);
  });
  cells.append(txt(146, 396, "direction d", { size: 12, anchor: "middle" }), txt(398, 396, "moment m = p × d", { size: 12, anchor: "middle" }));
  const fourier = layer(rm);
  fourier.append(txt(20, 420, `8 Fourier frequencies: 6 values → ${fourierInputs(6, 8)} inputs → MLP → token width d`, { size: 12, fill: "var(--muted)" }));
  svg.append(clip, pText, slideText, camText, cells, fourier);

  let cx = 2, yaw = 0, t = 3, step = 0;
  const render = () => {
    const rays = cameraRays({ x: cx, yawDeg: yaw });
    rays.forEach((r, i) => {
      const center = i === 2;
      const ln = rayLines[i];
      ln.setAttribute("x1", PX(cx)); ln.setAttribute("y1", PY(0));
      ln.setAttribute("x2", PX(cx + 12 * r.dir[0])); ln.setAttribute("y2", PY(12 * r.dir[1]));
      ln.setAttribute("stroke", center ? "var(--accent)" : "var(--muted)");
      ln.setAttribute("stroke-width", center ? 2.5 : 1.2);
      attr(ln, "stroke-dasharray", step === 3 ? "6 4" : null);
      const px = PX(cx + 1.3 * r.dir[0]), py = PY(1.3 * r.dir[1]);
      patchSq[i].setAttribute("x", px - 5); patchSq[i].setAttribute("y", py - 5);
      patchSq[i].setAttribute("transform", `rotate(${(Math.atan2(r.dir[0], r.dir[1]) * 180) / Math.PI} ${px} ${py})`);
    });
    const [dx, dy] = rays[2].dir;
    cam.setAttribute("cx", PX(cx)); cam.setAttribute("cy", PY(0));
    camText.setAttribute("x", PX(cx)); camText.setAttribute("y", 320);
    const p = [cx + t * dx, t * dy, 1.5];
    point.setAttribute("cx", PX(p[0])); point.setAttribute("cy", PY(p[1]));
    ghostCircles.forEach((c, i) => {
      const gt = [2, 4.5, 7][i];
      c.setAttribute("cx", PX(cx + gt * dx)); c.setAttribute("cy", PY(gt * dy));
    });
    ghostText.setAttribute("x", Math.min(PX(cx + 7 * dx) + 16, 440)); ghostText.setAttribute("y", PY(7 * dy) + 4);
    const pl = pluckerRay(p, [dx, dy, 0]);
    const base = pluckerRay([cx, 0, 1.5], [dx, dy, 0]);
    const drift = Math.hypot(pl[3] - base[3], pl[4] - base[4], pl[5] - base[5]);
    pl.forEach((v, i) => { cellText[i].textContent = fmt2(v); });
    pText.textContent = `p = (${fmt2(p[0])}, ${fmt2(p[1])}, 1.50) m`;
    slide.textContent = step === 4
      ? `Unit test: |m(p) − m(camera)| = ${drift.toFixed(2)}, ${drift < 1e-9 ? "pass" : "fail"}`
      : `Slide p along the ray: m changes by ${drift.toFixed(2)}`;
    vis(cells, step >= 1, 0.25);
    vis(slideText, step === 2 || step === 4);
    vis(fourier, step === 2 || step === 3);
    vis(ghosts, step === 5);
    setNote(note, POSE_NOTES[step]);
    svg.setAttribute("aria-label", `Top view of a camera at x = ${fmt2(cx)} m turned ${yaw} degrees with five patch rays. Center ray Plücker vector: ${pl.map(fmt2).join(", ")}. ${POSE_STEPS[step]}`);
  };
  put(controls,
    slider("e-pose-x", "Camera position", { min: -1, max: 6, step: 0.5, value: 2 }, (v) => { cx = v; render(); }, (v) => `x = ${v} m`),
    slider("e-pose-yaw", "Camera turn", { min: -40, max: 40, step: 5, value: 0 }, (v) => { yaw = v; render(); }, (v) => `${v}°`),
    slider("e-pose-t", "Point along the center ray", { min: 0, max: 8, step: 0.5, value: 3 }, (v) => { t = v; render(); }, (v) => `${v} m`));
  render();
  return { setStep(i) { step = clampStep(i, POSE_STEPS.length); render(); } };
}

// ---------- 4. map compiler ----------

const COMP_STEPS = [
  "Many mapping tokens cross-attend into a fixed set of latent tokens; the latents are the map.",
  "Map size is a byte budget: latents times width times bytes per value.",
  "On a street, area divided by latents sets how much ground one token covers.",
  "Niantic says a street fits in a few megabytes, and the same bytes can cover more area at lower precision.",
  "Pick the latent count from a byte budget first, then plot accuracy against bytes.",
  "A fixed token budget is not a fixed area: a coarser cell covers more ground for the same bytes.",
];
const COMP_NOTES = [
  [["Published research", "Perceiver: latents cross-attend to the input, linear cost."], ["Inferred", "Vega's compiler is probably like this."]],
  [["Illustrative", "Width 512, 1,000 images at 512×384; the few MB band reads Niantic's phrase."]],
  [["Illustrative", "Street 4,000 m², block 20,000 m², district 100,000 m²."]],
  [["Niantic says", "A street takes a few MB; the same bytes cover more area at lower precision."]],
  [["Inferred", "Train with random latent counts and areas so one model serves every budget."]],
  [["Niantic says", "Same storage can cover more area at lower precision."], ["Illustrative", "Tokens tile the area evenly."]],
];
const AREAS = [["street", "Street 4,000 m²", 4000], ["block", "Block 20,000 m²", 20000], ["district", "District 100,000 m²", 100000]];

function compilerMount(root, { reducedMotion: rm }) {
  const { svg, note, controls } = frame(root, 466, "");
  const id = "e-arrow-compiler";
  const blocks = h("g", {});
  for (let k = 0; k < 6; k++) {
    const bx = 20 + (k % 2) * 102, by = 36 + Math.floor(k / 2) * 72;
    blocks.append(h("rect", { x: bx, y: by, width: 90, height: 64, fill: "var(--surface)", stroke: "var(--line)" }));
    for (let i = 1; i < 4; i++) blocks.append(h("line", { x1: bx + i * 22.5, y1: by, x2: bx + i * 22.5, y2: by + 64, stroke: "var(--line)" }));
    for (let j = 1; j < 3; j++) blocks.append(h("line", { x1: bx, y1: by + j * (64 / 3), x2: bx + 90, y2: by + j * (64 / 3), stroke: "var(--line)" }));
  }
  blocks.append(txt(20, 266, "N images × T tokens"), txt(20, 284, "L = 768,000 tokens", { mono: true, fill: "var(--muted)" }));
  const GX = 320, GY = 36, CS = 13;
  const gridCells = Array.from({ length: 256 }, (_, i) => h("rect", { x: GX + (i % 16) * CS, y: GY + Math.floor(i / 16) * CS, width: CS - 1, height: CS - 1 }));
  const attn = Array.from({ length: 14 }, () => h("line", { stroke: "var(--ink)", "stroke-opacity": 0.35, "stroke-width": 1 }));
  const latentLabel = txt(GX, 266, "");
  svg.append(arrowDefs(id), blocks, ...attn, ...gridCells, latentLabel,
    txt(GX, 284, "each cell = 64 latents", { fill: "var(--muted)" }),
    txt(270, 28, "cross-attention", { anchor: "middle", fill: "var(--muted)" }));

  const A = layer(rm), B = layer(rm), C = layer(rm), D = layer(rm);
  const tA = txt(20, 314, "");
  const bandRect = h("rect", { x: 20 + (FEW_MB_BAND[0] / 20e6) * 520, y: 322, width: ((FEW_MB_BAND[1] - FEW_MB_BAND[0]) / 20e6) * 520, height: 22, fill: "var(--accent-soft)" });
  const bar = h("rect", { x: 20, y: 326, height: 14, fill: "var(--accent)" });
  A.append(tA, bandRect, h("rect", { x: 20, y: 322, width: 520, height: 22, fill: "none", stroke: "var(--line)" }), bar,
    txt(20, 364, "0", { fill: "var(--muted)" }),
    txt(20 + ((FEW_MB_BAND[0] + FEW_MB_BAND[1]) / 2 / 20e6) * 520, 364, "a few MB", { anchor: "middle" }),
    txt(540, 364, "20 MB", { anchor: "end", fill: "var(--muted)" }));
  const tB1 = txt(20, 390, "");
  const tB2 = txt(20, 410, "");
  B.append(tB1, tB2);
  const tC = txt(20, 432, "");
  C.append(tC);
  const tD = txt(20, 454, "", { weight: 600 });
  D.append(tD);
  svg.append(A, B, C, D);

  let exp = 12, dtype = "fp16", areaIdx = 0, step = 0;
  const render = () => {
    const latents = 2 ** exp;
    const area = AREAS[areaIdx];
    const r = compilerReadout({ latents, bytesPerValue: BYTES_PER_VALUE[dtype], areaM2: area[2] });
    const litCells = Math.round(latents / 64);
    gridCells.forEach((c, i) => {
      c.setAttribute("fill", i < litCells ? "var(--accent)" : "var(--surface)");
      c.setAttribute("stroke", i < litCells ? "var(--accent)" : "var(--line)");
    });
    attn.forEach((ln, k) => {
      const target = gridCells[(k * 53) % litCells];
      ln.setAttribute("x1", 214); ln.setAttribute("y1", 40 + ((k * 37) % 196));
      ln.setAttribute("x2", Number(target.getAttribute("x"))); ln.setAttribute("y2", Number(target.getAttribute("y")) + CS / 2);
    });
    latentLabel.textContent = `M = ${num(latents)} latents`;
    tA.textContent = `M × D × ${BYTES_PER_VALUE[dtype]} B = ${formatBytes(r.bytes)}, ${r.verdict} a few MB`;
    bar.setAttribute("width", Math.min(r.bytes, 20e6) / 20e6 * 520);
    tB1.textContent = `Raw pixels ${formatBytes(r.rawBytes)}: the map is about ${Math.round(r.ratio)}× smaller`;
    tB2.textContent = `Attention FLOPs per layer: full ${formatCount(r.fullFlops)}, cross ${formatCount(r.compiledFlops)} (${Math.round(r.flopsRatio)}× less)`;
    tC.textContent = `${area[1]}: ${r.tokensPerM2.toFixed(2)} tokens per m², one token per ${r.cellM.toFixed(1)} m cell`;
    tD.textContent = step === 3 ? `Same bytes at a 4 m cell cover ${num(r.coarseAreaM2)} m²`
      : step === 4 ? `A ${(FEW_MB_BAND[1] / 1e6).toFixed(0)} MB budget holds up to ${num(r.budgetTokens)} tokens at this width and dtype`
        : `Cell side ${r.cellM.toFixed(1)} m, not a fixed area`;
    vis(B, step >= 1, 0.3);
    vis(C, step >= 2, 0.3);
    vis(D, step >= 3, 0.3);
    setNote(note, COMP_NOTES[step]);
    svg.setAttribute("aria-label", `${num(latents)} map tokens of width 512 at ${dtype} take ${formatBytes(r.bytes)}, ${Math.round(r.ratio)} times smaller than the raw pixels. ${COMP_STEPS[step]}`);
  };
  put(controls,
    slider("e-compiler-latents", "Latent tokens M", { min: 8, max: 14, step: 1, value: 12 }, (v) => { exp = v; render(); }, (v) => num(2 ** v)),
    field("Bytes per value", chips("Bytes per value", Object.keys(BYTES_PER_VALUE).map((k) => [k, k]), dtype, (v) => { dtype = v; render(); })),
    field("Area", chips("Area", AREAS.map(([k, label]) => [k, label.split(" ")[0]]), AREAS[0][0], (v) => { areaIdx = AREAS.findIndex(([k]) => k === v); render(); })));
  render();
  return { setStep(i) { step = clampStep(i, COMP_STEPS.length); render(); } };
}

// ---------- 5. query decoder ----------

const DEC_STEPS = [
  "The decoder gives every query patch a 3D point in the map frame.",
  "Each point carries a confidence; sky, glass and blocked patches should score low.",
  "Illustrative: one query costs about 3e11 FLOPs in the decoder, a few milliseconds on a modern GPU.",
  "Niantic says outputs are metric and the map can be decoded to a point cloud on request.",
  "Debug by rendering the points as a cloud and shading pixels by confidence.",
  "A direct pose head would be simpler but gives no inliers to check and no natural place to say no.",
];
const DEC_NOTES = [
  [["Published research", "SACReg, FastForward: dense 3D from cross-attention."], ["Illustrative", "Toy street, not a real decode."]],
  [["Published research", "A DUSt3R style confidence loss trains the confidence output."]],
  [["Illustrative", "768 query tokens, 4,096 map tokens, width 1,024, 12 layers."]],
  [["Niantic says", "Outputs are metric; the map decodes to a point cloud."], ["Inferred", "Coordinates plus a solver is the likeliest path."]],
  [["Inferred", "Sky, glass and movers should score low; keep a gallery of worst queries."]],
  [["Inferred", "Absolute pose regression acts like retrieval and generalizes poorly."]],
];

function decoderMount(root, { reducedMotion: rm }) {
  const COLS = 16, ROWS = 12, CS = 15, GX = 14, GY = 62;
  const PXm = (x) => 434 + x * 20, PYm = (z) => 280 - z * 11.2;
  const { svg, note, controls } = frame(root, 362, "");
  const id = "e-arrow-decoder";
  const rects = Array.from({ length: COLS * ROWS }, (_, i) => h("rect", {
    x: GX + (i % COLS) * CS, y: GY + Math.floor(i / COLS) * CS, width: CS, height: CS, stroke: "var(--line)",
  }));
  const crosses = h("path", { fill: "none", stroke: "var(--bad)", "stroke-width": 1 });
  const sel = h("rect", { width: CS, height: CS, fill: "none", stroke: "var(--ink)", "stroke-width": 2.5 });
  const plan = h("g", {});
  plan.append(h("rect", { x: 322, y: 56, width: 224, height: 224, fill: "var(--surface)", stroke: "var(--line)" }),
    h("line", { x1: PXm(-5), y1: 56, x2: PXm(-5), y2: 280, stroke: "var(--muted)", "stroke-dasharray": "4 3" }),
    h("line", { x1: PXm(5), y1: 56, x2: PXm(5), y2: 280, stroke: "var(--muted)", "stroke-dasharray": "4 3" }),
    h("line", { x1: 322, y1: PYm(10), x2: 546, y2: PYm(10), stroke: "var(--line)" }),
    txt(PXm(-5) + 4, 272, "wall", { fill: "var(--muted)" }),
    h("polygon", { points: `${PXm(0)},${PYm(0) - 8} ${PXm(0) - 6},${PYm(0)} ${PXm(0) + 6},${PYm(0)}`, fill: "var(--ink)" }));
  const dots = Array.from({ length: COLS * ROWS }, () => h("circle", { r: 3.4, fill: "var(--accent)" }));
  const ring = h("circle", { r: 7, fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  const clip = h("svg", { x: 322, y: 56, width: 224, height: 224, viewBox: "322 56 224 224", overflow: "hidden" });
  clip.append(...dots, ring);
  const halo = "paint-order:stroke;stroke:var(--surface);stroke-width:5px";
  const axisLabels = [txt(PXm(-5) + 6, PYm(10) - 4, "10 m", { fill: "var(--muted)", style: halo }), txt(PXm(-5) + 6, 74, "20 m", { fill: "var(--muted)", style: halo })];
  const head2 = txt(322, 46, "", { weight: 600 });
  const mapBox = h("g", {});
  mapBox.append(h("rect", { x: 264, y: 160, width: 48, height: 30, rx: 4, fill: "var(--accent-soft)", stroke: "var(--accent)", "stroke-width": 2 }),
    txt(288, 180, "map", { anchor: "middle" }), arrow(id, 288, 159, 288, 148));
  const readout = txt(20, 306, "", { mono: true });
  const stats = layer(rm);
  const statLine = txt(20, 328, "");
  const legend = txt(20, 350, "dashed outline: confidence under 0.3.   ×: blocked by an object", { fill: "var(--muted)" });
  stats.append(statLine, legend);
  svg.append(arrowDefs(id), txt(GX, 46, "Query patches", { weight: 600 }), ...rects, crosses, sel, head2, plan, clip, ...axisLabels, mapBox,
    arrow(id, GX + COLS * CS + 6, 146, 320, 146), txt(288, 128, "decoder", { anchor: "middle" }), readout, stats);

  let blocked = 0, inspect = 132, step = 0;
  const render = () => {
    const pts = queryPoints({ cols: COLS, rows: ROWS, blocked });
    const heat = step >= 1;
    let cross = "";
    pts.forEach((p, i) => {
      const r = rects[i];
      const low = heat && p.conf < 0.3 && !p.blocked;
      r.setAttribute("fill", p.blocked ? "var(--bad)" : heat ? "var(--accent)" : "var(--ink)");
      r.setAttribute("fill-opacity", p.blocked ? 0.35 : heat ? 0.08 + 0.85 * p.conf : 0.08);
      r.setAttribute("stroke", low ? "var(--ink)" : "var(--line)");
      attr(r, "stroke-dasharray", low ? "2 2" : null);
      if (p.blocked) { const x = GX + p.col * CS, y = GY + p.row * CS; cross += `M${x + 2} ${y + 2}l${CS - 4} ${CS - 4}M${x + CS - 2} ${y + 2}l${4 - CS} ${CS - 4}`; }
      const d = dots[i];
      if (p.kind === "sky") d.style.display = "none";
      else {
        d.style.display = "";
        d.setAttribute("cx", PXm(p.x)); d.setAttribute("cy", PYm(p.z));
        d.setAttribute("fill-opacity", heat ? 0.15 + 0.85 * p.conf : 0.8);
      }
    });
    crosses.setAttribute("d", cross);
    const p = pts[inspect];
    sel.setAttribute("x", GX + p.col * CS); sel.setAttribute("y", GY + p.row * CS);
    ring.style.display = p.kind === "sky" ? "none" : "";
    if (p.kind !== "sky") { ring.setAttribute("cx", PXm(p.x)); ring.setAttribute("cy", PYm(p.z)); }
    readout.textContent = p.kind === "sky"
      ? `Patch (${p.col}, ${p.row}): sky, no coordinate`
      : `Patch (${p.col}, ${p.row}): X ${p.x.toFixed(1)} m, Z ${p.z.toFixed(1)} m, conf ${p.conf.toFixed(2)}`;
    const s = summarizeConfidence(pts);
    statLine.textContent = `Mean confidence ${s.mean.toFixed(2)}; ${Math.round(s.share * 100)}% of patches at 0.5 or more`;
    head2.textContent = step >= 3 ? "Decoded points, top view (m)" : "Decoded points, top view";
    vis(stats, heat);
    setNote(note, DEC_NOTES[step]);
    svg.setAttribute("aria-label", `A 16 by 12 grid of query patches and the top view of their decoded 3D points. ${Math.round(s.share * 100)} percent of patches have confidence of 0.5 or more. ${DEC_STEPS[step]}`);
  };
  put(controls,
    slider("e-decoder-blocked", "Blocked share of the image", { min: 0, max: 60, step: 5, value: 0 }, (v) => { blocked = v / 100; render(); }, (v) => `${v}%`),
    slider("e-decoder-inspect", "Inspect patch", { min: 0, max: COLS * ROWS - 1, step: 1, value: inspect }, (v) => { inspect = v; render(); }, (v) => `(${v % COLS}, ${Math.floor(v / COLS)})`));
  render();
  return { setStep(i) { step = clampStep(i, DEC_STEPS.length); render(); } };
}

// ---------- 6. pose solver ----------

const SOL_STEPS = [
  "Confident 2D to 3D pairs go to PnP inside RANSAC; low confidence pairs are dropped.",
  "A wrong pose delivered with confidence is worse than no pose, so the solver also decides when to abstain.",
  "Illustrative: a right place keeps a large, spread out inlier set; a wrong place keeps a few in one corner.",
  "Niantic says Vega reports a localization failure when it cannot determine the pose.",
  "Return diagnostics with every pose: inlier count, ratio, spread and confidence.",
  "RANSAC finds the largest consistent set, so a repeated facade can pass the inlier count and still be wrong.",
];
const SOL_NOTES = [
  [["Published research", "FastForward: confidence filter, 5,000 pairs max, PnP-RANSAC in about 0.1 s."]],
  [["Inferred", "A rebuild needs an explicit, calibrated rule for when to say no."]],
  [["Illustrative", "60 toy pairs, made-up thresholds; samples = ln(1 − 0.99) / ln(1 − w⁴)."]],
  [["Niantic says", "Vega reports a failure when it cannot find the pose."], ["Inferred", "The rule probably mixes inliers and confidence."]],
  [["Inferred", "Calibrate the threshold on held-out wrong-place and out-of-map queries."]],
  [["Inferred", "A safe rule needs independent signals: spread, confidence, coarse location."]],
];

function solverMount(root, { reducedMotion: rm }) {
  const IX = 20, IY = 40, IW = 300, IH = 255;
  const { svg, note, controls } = frame(root, 365, "");
  const spread = layer(rm);
  const cellRects = Array.from({ length: 9 }, (_, i) => h("rect", { x: IX + (i % 3) * IW / 3, y: IY + Math.floor(i / 3) * IH / 3, width: IW / 3, height: IH / 3, fill: "none", stroke: "var(--line)", "stroke-dasharray": "3 3" }));
  spread.append(...cellRects);
  const whiskers = layer(rm);
  const pointsG = h("g", {});
  const panel = h("rect", { x: 332, y: 44, width: 216, height: 146, rx: 6, fill: "var(--surface)", stroke: "var(--line)" });
  const statsG = layer(rm);
  const statLabels = ["Kept", "Inliers", "Inlier ratio", "Spread", "Samples"];
  const statVals = statLabels.map((label, i) => {
    const v = txt(538, 72 + i * 26, "", { mono: true, anchor: "end" });
    statsG.append(txt(344, 72 + i * 26, label), v);
    return v;
  });
  const verdict = layer(rm);
  const vBox = h("rect", { x: 332, y: 204, width: 216, height: 91, rx: 6, fill: "var(--surface)", "stroke-width": 2 });
  const vMain = txt(440, 238, "", { size: 16, weight: 600, anchor: "middle" });
  const vWhy = txt(440, 264, "", { anchor: "middle", fill: "var(--muted)" });
  verdict.append(vBox, vMain, vWhy);
  const legend = h("g", {});
  legend.append(h("circle", { cx: 26, cy: 322, r: 5, fill: "var(--accent)" }), txt(36, 327, "inlier"),
    h("path", { d: "M92 317l10 10M102 317l-10 10", stroke: "var(--bad)", "stroke-width": 2 }), txt(108, 327, "outlier"),
    h("circle", { cx: 188, cy: 322, r: 3.5, fill: "none", stroke: "var(--muted)", "stroke-dasharray": "2 2" }), txt(198, 327, "dropped by confidence"));
  const hint = layer(rm);
  hint.append(txt(20, 350, "Opacity shows decoder confidence; whiskers show reprojection error.", { fill: "var(--muted)" }));
  svg.append(txt(IX, 32, "Query image, decoded 2D to 3D pairs", { weight: 600 }),
    h("rect", { x: IX, y: IY, width: IW, height: IH, fill: "var(--surface)", stroke: "var(--line)" }), spread, whiskers, pointsG,
    panel, statsG, verdict, legend, hint);

  let threshold = 0.4, scenario = "right", step = 0;
  const render = () => {
    const pts = makeCorrespondences({ scenario });
    const s = solveSummary(pts, { threshold });
    const occupied = new Set(pts.filter((p) => p.conf >= threshold && p.err < 4).map((p) => Math.min(2, Math.floor(p.y * 3)) * 3 + Math.min(2, Math.floor(p.x * 3))));
    cellRects.forEach((r, i) => r.setAttribute("fill", step >= 5 && occupied.has(i) ? "var(--accent-soft)" : "none"));
    const px = (p) => IX + p.x * IW, py = (p) => IY + p.y * IH;
    put(pointsG, pts.map((p) => {
      if (p.conf < threshold) return h("circle", { cx: px(p), cy: py(p), r: 3.5, fill: "none", stroke: "var(--muted)", "stroke-dasharray": "2 2" });
      const op = 0.35 + 0.65 * p.conf;
      return p.inlier
        ? h("circle", { cx: px(p), cy: py(p), r: 5, fill: "var(--accent)", "fill-opacity": op })
        : h("path", { d: `M${px(p) - 5} ${py(p) - 5}l10 10M${px(p) + 5} ${py(p) - 5}l-10 10`, stroke: "var(--bad)", "stroke-width": 2, "stroke-opacity": op });
    }));
    put(whiskers, pts.filter((p) => p.conf >= threshold && !p.inlier).map((p) => {
      const len = Math.min(p.err, 60) * 0.8;
      return h("line", { x1: px(p), y1: py(p), x2: px(p) + Math.cos(p.angle) * len, y2: py(p) + Math.sin(p.angle) * len, stroke: "var(--bad)", "stroke-width": 1, "stroke-dasharray": "2 2" });
    }));
    const vals = [`${s.kept} of ${pts.length}`, String(s.inliers), `${Math.round(s.ratio * 100)}%`, `${s.cells} of 9 cells`,
      s.samples === Infinity ? "never" : s.samples > 10000 ? "over 10,000" : num(s.samples)];
    vals.forEach((v, i) => { statVals[i].textContent = v; });
    vBox.setAttribute("stroke", s.accept ? "var(--good)" : "var(--bad)");
    vMain.textContent = s.accept ? "✓ Accept: pose" : "× Abstain: failure";
    vWhy.textContent = s.accept ? "returned with diagnostics" : s.reason;
    panel.setAttribute("stroke", step === 4 ? "var(--accent)" : "var(--line)");
    panel.setAttribute("stroke-width", step === 4 ? 2 : 1);
    vis(spread, step >= 4);
    vis(whiskers, step >= 2);
    vis(statsG, step >= 1, 0.25);
    vis(verdict, step >= 1, 0.25);
    vis(hint, step >= 2);
    setNote(note, SOL_NOTES[step]);
    svg.setAttribute("aria-label", `${scenario === "right" ? "Right place" : "Wrong place"} query, ${pts.length} pairs, confidence threshold ${threshold}: ${s.kept} kept, ${s.inliers} inliers, ${s.accept ? "pose accepted" : "abstains, " + s.reason}. ${SOL_STEPS[step]}`);
  };
  put(controls,
    slider("e-solver-threshold", "Confidence threshold", { min: 0, max: 0.95, step: 0.05, value: 0.4 }, (v) => { threshold = v; render(); }, (v) => v.toFixed(2)),
    field("Query", chips("Query", [["right", "Right place"], ["wrong", "Wrong place"]], scenario, (v) => { scenario = v; render(); })));
  render();
  return { setStep(i) { step = clampStep(i, SOL_STEPS.length); render(); } };
}

// ---------- 7. mixture of experts ----------

const MOE_STEPS = [
  "A mixture of experts has a router and experts; Niantic's wording points at task experts that share one map.",
  "One map serves many jobs: scan once, ask again.",
  "Illustrative: a pose query runs the encoder, the localizer and the solver; the splat and semantic experts stay idle.",
  "Niantic says Vega's experts are learned sub-modules for spatial tasks that share a neural map.",
  "Version the map and ship experts separately, so a phone can carry only the localizer.",
  "Sparse experts are a different thing: a router picks the top k experts per token inside a layer.",
];
const MOE_NOTES = [
  [["Niantic says", "Vega works as a mixture of experts: learned sub-modules for spatial tasks."]],
  [["Niantic says", "Semantic answers come from the neural map: scan once, query again."]],
  [["Illustrative", "One 4.19 MB map feeds a localizer, a splat decoder and a semantic head."]],
  [["Niantic says", "The experts share one compact neural map."], ["Inferred", "Experts beyond localization and splats are not public."]],
  [["Inferred", "Stage training: localize, freeze the map, then train other heads as probes."]],
  [["Published research", "Mixtral: top 2 of 8 experts per layer; Switch routes each token to 1."]],
];
const SPLIT = mixtralSplit();
const TASKS = [
  ["pose", "Localizer", "pose + confidence", "Pose query"],
  ["splat", "Splat decoder", "Gaussians", "Splat query"],
  ["semantic", "Semantic head", "answers on demand", "Semantic query"],
];
const KIND_NAMES = ["facade", "ground", "foliage", "sign"];

function kindShape(kind, cx, cy, r) {
  const f = { fill: "var(--ink)", "fill-opacity": 0.75 };
  if (kind === 0) return h("rect", { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, ...f });
  if (kind === 1) return h("circle", { cx, cy, r, ...f });
  if (kind === 2) return h("polygon", { points: `${cx},${cy - r - 1} ${cx - r - 1},${cy + r} ${cx + r + 1},${cy + r}`, ...f });
  return h("polygon", { points: `${cx},${cy - r - 2} ${cx + r + 2},${cy} ${cx},${cy + r + 2} ${cx - r - 2},${cy}`, ...f });
}

function moeMount(root, { reducedMotion: rm }) {
  const { svg, note, controls } = frame(root, 404, "");
  const id = "e-arrow-moe";
  const taskG = layer(rm), sparseG = layer(rm);
  svg.append(arrowDefs(id), taskG, sparseG);

  // task level: one map, three experts
  taskG.append(h("rect", { x: 190, y: 40, width: 180, height: 70, rx: 6, fill: "var(--accent-soft)", stroke: "var(--accent)", "stroke-width": 2 }),
    txt(280, 69, "Neural map", { anchor: "middle", weight: 600, size: 15 }), txt(280, 94, `[4096, 512] · ${formatBytes(mapBytes({ tokens: 4096, dim: 512, bytesPerValue: 2 }))}`, { anchor: "middle", mono: true, fill: "var(--muted)" }));
  const taskBoxes = TASKS.map(([key, name, out], i) => {
    const x = 12 + i * 184;
    const rect = h("rect", { x, y: 200, width: 168, height: 80, rx: 6 });
    const tag = txt(x + 84, 306, "", { anchor: "middle" });
    taskG.append(arrow(id, 280, 111, x + 84, 199), rect, txt(x + 84, 229, name, { anchor: "middle", weight: 600, size: 15 }),
      txt(x + 84, 254, out, { anchor: "middle", fill: "var(--muted)" }), tag);
    return { key, rect, tag };
  });
  const taskLine = txt(20, 360, "");
  taskG.append(taskLine);

  // sparse: tokens -> router -> experts
  const tokX = (i) => 48 + i * 66, expX = (e) => 46 + e * 66.5;
  sparseG.append(txt(20, 33, "Token kinds:", { fill: "var(--muted)" }));
  KIND_NAMES.forEach((name, k) => {
    const x = 124 + k * 105;
    sparseG.append(kindShape(k, x, 28, 5), txt(x + 12, 33, name));
  });
  TOKEN_KINDS.forEach((k, i) => sparseG.append(kindShape(k, tokX(i), 72, 7)));
  const lines = h("g", {});
  const expRects = Array.from({ length: EXPERTS }, (_, e) => h("rect", { x: 18 + e * 66.5, y: 200, width: 56, height: 36, rx: 5 }));
  const loadBars = Array.from({ length: EXPERTS }, (_, e) => h("rect", { x: 18 + e * 66.5 + 14, width: 28, fill: "var(--ink)", "fill-opacity": 0.6 }));
  const loadTxt = Array.from({ length: EXPERTS }, (_, e) => txt(expX(e), 330, "", { mono: true, anchor: "middle" }));
  sparseG.append(lines, ...expRects, ...loadBars, ...loadTxt,
    txt(20, 130, "Router picks top k experts per token", { style: "paint-order:stroke;stroke:var(--bg);stroke-width:6px" }));
  EXPERT_LABELS.forEach((l, e) => sparseG.append(txt(expX(e), 223, l, { anchor: "middle", mono: true })));
  sparseG.append(txt(20, 352, "tokens sent to each expert", { fill: "var(--muted)" }));
  const sparse1 = txt(20, 374, "");
  const sparse2 = txt(20, 394, "", { fill: "var(--muted)" });
  sparseG.append(sparse1, sparse2);

  let mode = "task", task = "pose", k = 2, step = 0;
  const modeBox = h("div");
  const slot = h("div");
  const topK = slider("e-moe-k", "Top k experts per token", { min: 1, max: 4, step: 1, value: 2 }, (v) => { k = v; render(false); }, (v) => `${v} of ${EXPERTS}`);
  const render = (rebuild = true) => {
    const sparse = mode === "sparse";
    taskG.style.display = sparse ? "none" : "";
    sparseG.style.display = sparse ? "" : "none";
    taskBoxes.forEach((b) => {
      const on = b.key === task;
      lit(b.rect, on);
      attr(b.rect, "stroke-dasharray", on ? null : "4 3");
      b.tag.textContent = step === 4 ? (b.key === "pose" ? "ships to the phone" : "separate package") : on ? "runs" : "idle for this query";
    });
    const t = TASKS.find(([key]) => key === task);
    taskLine.textContent = `${t[3]}: encoder → ${t[1].toLowerCase()}${task === "pose" ? " → solver" : ""}.`;
    if (sparse) {
      const counts = Array(EXPERTS).fill(0);
      const used = new Set();
      put(lines, TOKEN_KINDS.flatMap((kind, i) => route(routerLogits(kind, i), k).map(({ expert, weight }) => {
        counts[expert]++; used.add(expert);
        return h("line", { x1: tokX(i), y1: 82, x2: expX(expert), y2: 199, stroke: "var(--ink)", "stroke-width": 0.8 + 2.2 * weight, "stroke-opacity": 0.2 + 0.6 * weight });
      })));
      expRects.forEach((r, e) => lit(r, used.has(e)));
      loadBars.forEach((b, e) => { const hh = counts[e] * 8; b.setAttribute("y", 312 - hh); b.setAttribute("height", hh); loadTxt[e].textContent = String(counts[e]); });
      const active = activeParamsB({ k, ...SPLIT });
      sparse1.textContent = `Top ${k} of ${EXPERTS}: about ${active.toFixed(1)}B of ${SPLIT.totalB}B parameters active (${Math.round((active / SPLIT.totalB) * 100)}%)`;
      sparse2.textContent = `Expert compute per token: ${k} of ${EXPERTS}, so ${Math.round((k / EXPERTS) * 100)}% of running every expert`;
    }
    if (rebuild) {
      put(modeBox, chips("Sense of mixture of experts", [["task", "Task experts"], ["sparse", "Sparse layer experts"]], mode, (v) => { mode = v; render(); }));
      put(slot, sparse ? topK : field("Ask for", chips("Query type", TASKS.map(([key, , , label]) => [key, label]), task, (v) => { task = v; render(); })));
    }
    setNote(note, sparse
      ? [["Published research", "Mixtral: top 2 of 8 experts per layer."], ["Illustrative", `About ${SPLIT.expertB.toFixed(1)}B per expert, ${SPLIT.sharedB.toFixed(1)}B shared; toy routing.`]]
      : MOE_NOTES[step]);
    svg.setAttribute("aria-label", sparse
      ? `Eight map tokens routed to the top ${k} of ${EXPERTS} experts each. ${MOE_STEPS[step]}`
      : `One neural map read by three task experts. The ${t[1]} runs for this query and the others are idle. ${MOE_STEPS[step]}`);
  };
  put(controls, field("Sense", modeBox), slot);
  render();
  return {
    setStep(i) {
      const prev = step;
      step = clampStep(i, MOE_STEPS.length);
      if (step === prev) return;
      mode = step >= 5 ? "sparse" : "task";
      if (step === 2 || step === 4) task = "pose";
      render();
    },
  };
}

const EXPERT_LABELS = Array.from({ length: EXPERTS }, (_, e) => `E${e + 1}`);

export default [
  {
    lesson: "e-overview",
    title: "The whole pipeline in five boxes",
    caption: "Illustrative blueprint. Shapes and sizes are teaching numbers, **not** Vega's published design; every claim about Vega is labeled.",
    steps: OV_STEPS,
    mount: overviewMount,
  },
  {
    lesson: "e-encoder",
    title: "An image becomes a grid of tokens",
    caption: "Illustrative. Drag the patch size and watch the token count and the attention pairs change on a log scale.",
    steps: ENC_STEPS,
    mount: encoderMount,
  },
  {
    lesson: "e-pose-conditioning",
    title: "Every token carries a ray",
    caption: "Top view of a level camera. The six numbers under the picture are the Plücker code of the center ray.",
    steps: POSE_STEPS,
    mount: poseMount,
  },
  {
    lesson: "e-map-compiler",
    title: "Many tokens squeeze into a fixed map",
    caption: "Illustrative. The map is a byte budget; area per token is a dial. Costs use 1,000 images at 768 tokens each.",
    steps: COMP_STEPS,
    mount: compilerMount,
  },
  {
    lesson: "e-query-decoder",
    title: "The decoder predicts a point for every patch",
    caption: "Illustrative toy street. Each patch gets a scene coordinate and a confidence; block part of the image and watch confidence fall.",
    steps: DEC_STEPS,
    mount: decoderMount,
  },
  {
    lesson: "e-pose-solver",
    title: "Robust solving keeps the good points or says no",
    caption: "Illustrative. Raise the confidence threshold or switch to a wrong place and see when the solver abstains.",
    steps: SOL_STEPS,
    mount: solverMount,
  },
  {
    lesson: "e-moe",
    title: "One map, many experts",
    caption: "Illustrative. Task experts share one map; sparse experts route tokens inside a layer. Both senses are shown.",
    steps: MOE_STEPS,
    mount: moeMount,
  },
];
