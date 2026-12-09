// Chapter 7 (G, Systems) figures: one sticky figure per lesson. See figures/CONTRACT.md.
// Pure math is exported and importable from Node. DOM is touched only inside mount().
// Numbers: NIANTIC and H3 come from the lab (sourced). Everything else is Illustrative and labeled so.

import { h, put, slider, chips, evidence, clampStep } from "./ui.mjs";
import {
  NIANTIC, H3, DEFAULTS, requiredThroughput, mapBuildSeconds, mapSecondsForArea,
  expectedTilesHit, tileMB, queryLatency,
} from "../labs/g-systems.mjs";

export const labPlacement = { "g-latency-budget": "g-serving" };

// ---------- pure: map build pipeline ----------

export const GPU_RATE = 210; // Illustrative: images per second per GPU after batching
export const CORE_RATE = 100; // Illustrative: JPEG decodes per second per CPU core
export const IMAGE_MB = 0.5; // Illustrative: one JPEG

/** Throughput of read -> decode -> encode. The slowest stage sets the rate. */
export function pipelineRates({ gpus, cores, storageGBps, gpuRate = GPU_RATE, coreRate = CORE_RATE, imageMB = IMAGE_MB }) {
  const stages = [
    { id: "read", label: "Read from storage", rate: (storageGBps * 1000) / imageMB },
    { id: "decode", label: "Decode on CPU", rate: cores * coreRate },
    { id: "encode", label: "Encode on GPU", rate: gpus * gpuRate },
  ];
  const slowest = stages.reduce((a, b) => (b.rate < a.rate ? b : a));
  const seconds = mapBuildSeconds(NIANTIC.images, slowest.rate);
  return {
    stages,
    bottleneck: slowest.id,
    bottleneckLabel: slowest.label,
    rate: slowest.rate,
    seconds,
    floor: requiredThroughput(NIANTIC.images, NIANTIC.buildSeconds),
    meetsBudget: seconds <= NIANTIC.buildSeconds,
  };
}

/** Milliseconds of device time each image may use at `rate` images per second across `devices` devices. */
export const perImageMs = (rate, devices = 1) => (devices * 1000) / rate;

/** Hours to map `images` when each image costs `msPerImage` of GPU time, spread over `gpus`. */
export const buildHours = (msPerImage, gpus = 1, images = NIANTIC.images) => (images * msPerImage) / 1000 / gpus / 3600;

// ---------- pure: pose free registration ----------

/** Images that can register, in breadth first order from the seed, through edges and an accept test. */
export function registrationOrder(n, edges, seed = 0, accept = () => true) {
  if (!accept(seed)) return [];
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
  for (const list of adj) list.sort((x, y) => x - y);
  const seen = new Set([seed]);
  const order = [seed];
  for (let i = 0; i < order.length; i++) {
    for (const nb of adj[order[i]]) {
      if (!seen.has(nb) && accept(nb)) { seen.add(nb); order.push(nb); }
    }
  }
  return order;
}

/** Images per second for ACE0 (10,000 in 1 hour, published) and a Vega style run (Illustrative image count). */
export function registrationSpeedup({ aceImages = 10000, aceSeconds = 3600, vegaImages = 2000, vegaSeconds = 60 } = {}) {
  const ace = requiredThroughput(aceImages, aceSeconds);
  const vega = requiredThroughput(vegaImages, vegaSeconds);
  return { ace, vega, ratio: vega / ace };
}

// ---------- pure: hex tiles (pointy top, edge in any unit) ----------

const SQ3 = Math.sqrt(3);
const rotPt = (x, y, deg) => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
};

/** Center of axial cell (q, r) in the grid frame. */
export const hexCenter = (edge, q, r) => [edge * SQ3 * (q + r / 2), edge * 1.5 * r];

export function hexCorners(edge, cx, cy) {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (30 + 60 * k);
    return [cx + edge * Math.cos(a), cy + edge * Math.sin(a)];
  });
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

function distToHex(px, py, cx, cy, edge) {
  const a = (edge * SQ3) / 2;
  const dx = px - cx;
  const dy = py - cy;
  if (Math.abs(dx) <= a && Math.abs(0.5 * dx + (SQ3 / 2) * dy) <= a && Math.abs(-0.5 * dx + (SQ3 / 2) * dy) <= a) return 0;
  const c = hexCorners(edge, cx, cy);
  return Math.min(...c.map((p, k) => segDist(px, py, p[0], p[1], c[(k + 1) % 6][0], c[(k + 1) % 6][1])));
}

/**
 * Cells of a hex grid that a disc touches. grid = { edge, rotDeg, ox, oy }: cell (0,0) is centered at (ox, oy)
 * and the grid is rotated by rotDeg around it. Returns [{ q, r }].
 */
export function hexCover(grid, cx, cy, radius) {
  const { edge, rotDeg = 0, ox = 0, oy = 0 } = grid;
  const [px, py] = rotPt(cx - ox, cy - oy, -rotDeg);
  const rf = py / (1.5 * edge);
  const q0 = Math.round(px / (SQ3 * edge) - rf / 2);
  const r0 = Math.round(rf);
  const span = Math.ceil(radius / (edge * 1.5)) + 2;
  const out = [];
  for (let dq = -span; dq <= span; dq++) {
    for (let dr = -span; dr <= span; dr++) {
      const q = q0 + dq;
      const r = r0 + dr;
      const [x, y] = hexCenter(edge, q, r);
      if (distToHex(px, py, x, y, edge) <= radius) out.push({ q, r });
    }
  }
  return out;
}

// ---------- pure: query latency waterfall ----------

export const STAGE_IDS = ["upload", "encode", "fetch", "decode", "solver"];

/** Three rows (hit path, miss path, mean) of stage segments with start and width in ms, from lab queryLatency output. */
export function waterfall(lat) {
  const s = lat.stages;
  const hitFetch = lat.hitMs - (s.upload + s.encode + s.decode + s.solver);
  const row = (id, label, fetch) => {
    const ms = { upload: s.upload, encode: s.encode, fetch, decode: s.decode, solver: s.solver };
    let start = 0;
    const segments = STAGE_IDS.map((stage) => {
      const seg = { stage, start, ms: ms[stage] };
      start += ms[stage];
      return seg;
    });
    return { id, label, segments, total: start };
  };
  return [row("hit", "Hit path", hitFetch), row("miss", "Miss path", lat.missFetchMs), row("mean", "Mean", s.fetch)];
}

// ---------- pure: unknown focal length ----------

export const focalPx = (widthPx, fovDeg) => widthPx / 2 / Math.tan((fovDeg * Math.PI) / 360);
export const fovDeg = (widthPx, f) => (2 * Math.atan(widthPx / 2 / f) * 180) / Math.PI;

/** Pixels where each 3D point (camera frame, meters) lands with focal length f and the camera moved d meters back. */
export const projectPoints = (points, f, d = 0) => points.map((p) => ({ u: (f * p.X) / (p.Z + d), v: (f * p.Y) / (p.Z + d) }));

/** RMS pixel distance between the true image of the points and the image a guessed focal length predicts. */
export function reprojectionRms(points, fTrue, fGuess, d = 0) {
  const a = projectPoints(points, fTrue);
  const b = projectPoints(points, fGuess, d);
  return Math.sqrt(a.reduce((sum, p, i) => sum + (p.u - b[i].u) ** 2 + (p.v - b[i].v) ** 2, 0) / a.length);
}

/**
 * Camera shift along the viewing axis (meters, positive = backwards) that best repairs a wrong focal length.
 * shortcut: shift along the axis only, rotation and principal point stay true; enough to show the idea.
 */
export function bestAxialShift(points, fTrue, fGuess) {
  const zs = points.map((p) => p.Z);
  const lo = -0.6 * Math.min(...zs);
  const hi = 3 * Math.max(...zs);
  const cost = (d) => reprojectionRms(points, fTrue, fGuess, d);
  let best = lo;
  for (let d = lo; d <= hi; d += 0.1) if (cost(d) < cost(best)) best = d;
  let a = best - 0.1;
  let b = best + 0.1;
  for (let i = 0; i < 40; i++) {
    const m1 = a + (b - a) / 3;
    const m2 = b - (b - a) / 3;
    if (cost(m1) < cost(m2)) b = m2; else a = m1;
  }
  return (a + b) / 2;
}

// ---------- pure: map lifecycle ----------

export const PEAK = 0.98; // Illustrative success right after a scan
export const FLOOR = 0.6; // Illustrative success once a place has fully drifted
export const TRIGGER = 0.85; // Illustrative stale threshold

/**
 * Share of queries that localize over time. Decays from PEAK toward FLOOR with time constant tauWeeks.
 * A refresh every intervalWeeks (or when the rate falls under triggerBelow) restores PEAK and cures earlier events.
 * events: [{ week, drop }] sudden changes that persist until the next refresh.
 */
export function successTimeline({ intervalWeeks = Infinity, tauWeeks = 26, weeks = 52, events = [], triggerBelow = null, dt = 0.25 } = {}) {
  const points = [];
  let last = 0;
  let refreshes = 0;
  const refreshAt = [];
  for (let i = 0; i <= Math.round(weeks / dt); i++) {
    const t = i * dt;
    if (triggerBelow == null && Number.isFinite(intervalWeeks)) {
      const lastDue = Math.floor((t - 1e-9) / intervalWeeks) * intervalWeeks;
      if (lastDue > last) { last = lastDue; refreshes++; refreshAt.push(lastDue); }
    }
    const rateAt = () => {
      const drop = events.reduce((sum, e) => (e.week > last && e.week <= t ? sum + e.drop : sum), 0);
      return Math.max(0, FLOOR + (PEAK - FLOOR) * Math.exp(-(t - last) / tauWeeks) - drop);
    };
    let rate = rateAt();
    if (triggerBelow != null && rate < triggerBelow) { last = t; refreshes++; refreshAt.push(t); rate = rateAt(); }
    points.push({ week: t, rate });
  }
  const mean = points.reduce((s, p) => s + p.rate, 0) / points.length;
  // Scheduled jobs count the refresh due at the end of the window too: weekly over 52 weeks is 52 jobs.
  const jobs = triggerBelow == null ? (Number.isFinite(intervalWeeks) && intervalWeeks < weeks ? Math.floor(weeks / intervalWeeks + 1e-9) : 0) : refreshes;
  return { points, refreshes: jobs, refreshAt, mean, min: Math.min(...points.map((p) => p.rate)) };
}

// ---------- shared drawing helpers (browser only, called from mount) ----------

const W = 560;
const H = 500;
let uid = 0;
const n0 = (x) => Math.round(x).toLocaleString("en-US");
const n1 = (x) => x.toFixed(1);
const pct = (x) => `${(x * 100).toFixed(1)}%`;

const text = (x, y, str, { size = 14, weight = 400, anchor = "start", fill = "ink", mono = false, style = "" } = {}) =>
  h("text", {
    x, y, "text-anchor": anchor, text: str,
    style: `font-size:${Math.max(size, 14)}px;font-weight:${weight};fill:var(--${fill});${mono ? "font-family:var(--mono);" : ""}${style}`,
  });
const HALO = "paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round;";
const lc = (s) => s[0].toLowerCase() + s.slice(1);
const line = (x1, y1, x2, y2, { stroke = "line", dash, width = 1, style = "" } = {}) =>
  h("line", { x1, y1, x2, y2, "stroke-dasharray": dash, style: `stroke:var(--${stroke});stroke-width:${width};${style}` });
const rect = (x, y, w, hh, { fill = "none", stroke = "line", dash, style = "" } = {}) =>
  h("rect", { x, y, width: w, height: hh, "stroke-dasharray": dash, style: `fill:${fill === "none" ? "none" : `var(--${fill})`};stroke:var(--${stroke});${style}` });
const lines = (x, y0, rows, gap = 22, opts = {}) => rows.map((r, i) => text(x, y0 + i * gap, r, { size: 14, ...opts }));

function frame(root, reducedMotion, label, height = H) {
  const svg = h("svg", { viewBox: `0 0 ${W} ${height}`, role: "img", "aria-label": label, style: "width:100%;height:auto;max-height:100%;display:block;--dur:0ms" });
  const note = h("div", { class: "small muted", style: "min-height:20px" });
  const controls = h("div", { class: "fig-controls" });
  put(root, svg, note, controls);
  return {
    svg,
    controls,
    /** Animate the next render (step change) or not (slider drag). */
    animate: (on) => svg.style.setProperty("--dur", on && !reducedMotion ? "500ms" : "0ms"),
    say: (label, msg) => put(note, evidence(label), " ", msg),
  };
}
const TR = "transition:transform var(--dur) var(--ease),opacity var(--dur) var(--ease);";
const move = (x, y, extra = "") => `translate(${x}px,${y}px)${extra}`;

/** Position a unit horizontal line element so it runs from (x1,y1) to (x2,y2). */
function seg(el, x1, y1, x2, y2) {
  el.style.transform = `translate(${x1}px,${y1}px) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI}deg) scale(${Math.hypot(x2 - x1, y2 - y1) || 0.001},1)`;
}
const unitLine = (stroke, dash, width = 1) =>
  h("line", { x1: 0, y1: 0, x2: 1, y2: 0, "stroke-dasharray": dash, style: `stroke:var(--${stroke});stroke-width:${width};vector-effect:non-scaling-stroke;${TR}` });

/** Update a slider that the step changed. */
function setSlider(controls, id, value, label) {
  controls.querySelector(`#${id}`).value = value;
  controls.querySelector(`#${id}-v`).textContent = label;
}

// ---------- figure 7.1: map build throughput ----------

function mountMapBuild(root, { reducedMotion }) {
  const u = ++uid;
  const { svg, controls, animate, say } = frame(root, reducedMotion, "", 440);
  const s = { step: -1, gpus: 8, cores: 17, storageGBps: 1 };
  const X0 = 170;
  const BAR_W = 360;
  const SC = BAR_W / 4000;
  const ROW = (i) => 125 + i * 60;

  const bars = [0, 1, 2].map((i) =>
    h("rect", { x: 0, y: 0, width: 1, height: 1, style: `vector-effect:non-scaling-stroke;${TR}` }));
  const labels = h("g");
  const slowest = h("g");
  const barsGroup = h("g", { style: `${TR}` }, [0, 1, 2].map((i) => rect(X0, ROW(i), BAR_W, 28)), bars, labels, slowest);
  const target = h("g", { style: `${TR}` },
    line(X0 + 1666.7 * SC, 108, X0 + 1666.7 * SC, 308, { stroke: "ink", dash: "4 4", width: 1.5 }),
    text(X0 + 1666.7 * SC, 102, "1,667 per second needed", { anchor: "middle", fill: "muted" }));
  const result = h("g", { style: `${TR}` });
  const panel = h("g");
  put(svg,
    text(20, 36, "500,000 images ÷ 300 s = 1,667 per second", { size: 16, weight: 600 }),
    text(20, 58, "Niantic's district: more than 100,000 m² in under 5 minutes", { fill: "muted" }),
    barsGroup, target,
    text(X0, 324, "0", { fill: "muted" }),
    text(X0 + BAR_W, 324, "4,000 images per second", { anchor: "end", fill: "muted" }),
    result, panel);

  const notes = [
    ["Niantic says", "500,000 images over more than 100,000 m² were mapped in under 5 minutes."],
    ["Inferred", "The per image budget is our arithmetic from the published rate."],
    ["Illustrative", "Cluster size, decode speed, file size and storage bandwidth are teaching numbers."],
    ["Niantic says", "Mapping takes seconds for hundreds of square meters, and time scales with area."],
    ["Illustrative", "Read, decode and encode rates are teaching numbers."],
    ["Illustrative", "The 50 ms encoder is a teaching number, not a Vega measurement."],
  ];

  const render = () => {
    const r = pipelineRates(s);
    const dim = s.step < 2 ? 0.15 : 1;
    barsGroup.style.opacity = dim;
    result.style.opacity = dim;
    target.style.opacity = s.step === 1 ? 0.4 : 1;
    r.stages.forEach((st, i) => {
      bars[i].style.transform = move(X0, ROW(i), ` scale(${Math.min(st.rate, 4000) * SC},28)`);
      bars[i].style.fill = st.id === r.bottleneck ? "var(--accent)" : "var(--muted)";
      bars[i].style.fillOpacity = st.id === r.bottleneck ? 1 : 0.4;
    });
    put(labels, r.stages.flatMap((st, i) => [
      text(20, ROW(i) + 12, st.label),
      text(20, ROW(i) + 28, `${n0(st.rate)} per second`, { mono: true, fill: "muted" }),
    ]));
    put(slowest, r.stages.map((st, i) =>
      st.id === r.bottleneck ? text(X0 + BAR_W - 6, ROW(i) + 19, "slowest", { anchor: "end", weight: 600 }) : null));
    put(result,
      text(20, 352, `Pipeline: ${n0(r.rate)} per second, limited by ${lc(r.bottleneckLabel)}`, { size: 14, weight: 600 }),
      text(20, 374, r.meetsBudget
        ? `500,000 images take ${n0(r.seconds)} s: meets the 300 s target`
        : `500,000 images take ${n0(r.seconds)} s: misses the 300 s target by ${n0(r.seconds - 300)} s`));
    const floor = r.floor;
    const rows = [
      [`Floor for the district: ${n0(Math.ceil(floor))} images per second.`,
        `That is ${NIANTIC.images / NIANTIC.areaM2} images and ${n0(NIANTIC.areaM2 / NIANTIC.buildSeconds)} m² of map every second.`],
      [`One device has ${n1(perImageMs(floor, 1))} ms per image. Eight devices have ${n1(perImageMs(floor, 8))} ms each.`,
        "No time to train a network per scene: think one feed forward pass."],
      [`${s.gpus} GPUs × ${GPU_RATE} per second = ${n0(s.gpus * GPU_RATE)} per second.`,
        `Reading ${n0((NIANTIC.images * IMAGE_MB) / 1000)} GB in 300 s needs ${(floor * IMAGE_MB / 1000).toFixed(2)} GB per second.`,
        `Decoding at ${CORE_RATE} per core needs ${Math.ceil(floor / CORE_RATE)} CPU cores.`],
      [`Time scales with area: ${n1(mapSecondsForArea(500))} s for 500 m² (our arithmetic).`,
        "Niantic's benchmark chart: ACE takes minutes, Vega takes seconds."],
      [`The slowest stage sets the ceiling: ${lc(r.bottleneckLabel)}.`,
        "Overlap read, decode, encode and write so no stage waits."],
      [`One GPU at 50 ms per image needs ${n1(buildHours(50))} hours for the district.`,
        "'Seconds' covers hundreds of m², not a city."],
    ][clampStep(s.step, 6)];
    put(panel, lines(20, 406, rows.slice(0, 2)));
    svg.setAttribute("aria-label",
      `Map build pipeline with ${s.gpus} GPUs, ${s.cores} CPU cores and ${s.storageGBps} GB per second of storage. Rate ${n0(r.rate)} images per second, limited by ${lc(r.bottleneckLabel)}. Build time ${n0(r.seconds)} seconds against a 300 second target.`);
    say(...notes[clampStep(s.step, 6)]);
  };

  const input = (key) => (v) => { s[key] = v; animate(false); render(); };
  put(controls,
    slider(`g1-${u}-gpu`, "GPUs", { min: 1, max: 16, step: 1, value: s.gpus }, input("gpus"), (v) => `${v}`),
    slider(`g1-${u}-cpu`, "CPU decode cores", { min: 1, max: 32, step: 1, value: s.cores }, input("cores"), (v) => `${v}`),
    slider(`g1-${u}-io`, "Storage bandwidth (GB per second)", { min: 0.25, max: 2, step: 0.25, value: s.storageGBps }, input("storageGBps"), (v) => v.toFixed(2)));
  render();
  return { setStep(i) { s.step = i; animate(true); render(); } };
}

// ---------- figure 7.2: pose free mapping ----------

const N_IMG = 8;
const CHAIN = Array.from({ length: N_IMG - 1 }, (_, i) => [i, i + 1]);
const SKIPS = Array.from({ length: N_IMG - 2 }, (_, i) => [i, i + 2]);
const EDGES_ALL = [...CHAIN, ...SKIPS];
const INLIERS = [1200, 980, 1500, 1100, 640, 450, 870, 300]; // Illustrative inlier counts per image
const GATE = 500; // ACE0 accepts an image in the loop at 500 inliers (published)
const SCENE_C = [280, 245];
const camPlace = (k) => {
  const phi = ((25 + (k * 130) / (N_IMG - 1)) * Math.PI) / 180;
  const x = SCENE_C[0] + 150 * Math.cos(phi);
  const y = SCENE_C[1] - 120 * Math.sin(phi);
  return { x, y, rot: (Math.atan2(SCENE_C[1] - y, SCENE_C[0] - x) * 180) / Math.PI };
};
const camInbox = (k) => ({ x: 52 + k * 64, y: 62, rot: 90 });

function mountUnposed(root, { reducedMotion }) {
  const u = ++uid;
  const { svg, controls, animate, say } = frame(root, reducedMotion, "", 476);
  const s = { step: -1, known: false, reg: 1 };
  const REG_BY_STEP = [1, 8, 8, 8, 8, 8];

  const edgeGroup = h("g", {}, EDGES_ALL.map(([a, b]) => {
    const p = camPlace(a);
    const q = camPlace(b);
    return h("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, style: `stroke:var(--line);stroke-width:1;${TR}` });
  }));
  const pts = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 7; col++) pts.push([235 + col * 15, 255 + row * 15]);
  const mapGroup = h("g", { style: TR },
    rect(225, 242, 110, 62, { stroke: "muted" }),
    pts.map(([x, y]) => h("circle", { cx: x, cy: y, r: 2.5, style: "fill:var(--ink)" })),
    text(280, 322, "scene", { anchor: "middle", fill: "muted" }));
  const cams = Array.from({ length: N_IMG }, (_, k) => {
    const glyph = h("g", { style: `${TR}transform:${move(0, 0)};` },
      h("rect", { x: -9, y: -5, width: 12, height: 10, style: "fill:var(--surface);stroke:inherit;stroke-width:1.5" }),
      h("polygon", { points: "3,-4 18,-10 18,10 3,4", style: "fill:none;stroke:inherit;stroke-width:1.5" }));
    const label = text(0, 0, `${k + 1}`, { anchor: "middle", weight: 600, style: TR });
    const status = text(0, 0, "", { anchor: "middle", fill: "muted", style: TR });
    return { glyph, label, status };
  });
  const panel = h("g");
  put(svg,
    text(20, 22, "Unposed images wait here until they get a pose", { fill: "muted" }),
    line(20, 30, 540, 30), edgeGroup,
    cams.map((c) => [c.glyph, c.label, c.status]),
    h("g", { transform: "translate(0,-16)" }, mapGroup, panel));

  const notes = [
    ["Published research", "ACE0 seeds one image with an identity pose, then registers more images each round."],
    ["Inferred", "Registered images become training data for the data engine."],
    ["Published research", "ACE0 posed 10,000 images in about one hour. The Vega count of 2,000 images is an Illustrative reading of 'thousands'."],
    ["Niantic says", "The map takes seconds, then thousands of images register in well under a minute. How is not published."],
    ["Published research", "ACE0 accepts an image at 500 inliers. The per image counts here are Illustrative."],
    ["Inferred", "Images with no overlap cannot connect, and a map frame has no scale or north until anchored."],
  ];

  const render = () => {
    const edges = s.step === 5 ? EDGES_ALL.filter(([a, b]) => !(a <= 5 && b >= 6)) : EDGES_ALL;
    const accept = (i) => s.step < 4 || INLIERS[i] >= GATE;
    const order = s.known ? [...Array(N_IMG).keys()] : registrationOrder(N_IMG, edges, 0, accept);
    const posed = new Set(s.known ? order : order.slice(0, s.reg));
    cams.forEach((c, k) => {
      const on = posed.has(k);
      const p = on ? camPlace(k) : camInbox(k);
      c.glyph.style.transform = move(p.x, p.y, ` rotate(${p.rot}deg)`);
      c.glyph.style.stroke = on ? (s.known ? "var(--ink)" : "var(--accent)") : "var(--muted)";
      c.glyph.setAttribute("stroke-dasharray", on ? "" : "3 3");
      c.label.style.transform = move(p.x, p.y - (on ? 16 : 18));
      const why = on || s.known ? "" : s.step >= 4 && INLIERS[k] < GATE ? "rejected" : !order.includes(k) ? "no link" : "waiting";
      c.status.textContent = why;
      c.status.style.transform = move(p.x, p.y + 34);
      c.status.style.opacity = on ? 0 : 1;
    });
    [...edgeGroup.children].forEach((el, i) => {
      const [a, b] = EDGES_ALL[i];
      el.style.opacity = posed.has(a) && posed.has(b) && edges.some(([x, y]) => x === a && y === b) ? 1 : 0;
    });
    mapGroup.style.opacity = posed.size > 0 || s.step === 3 ? 1 : 0.25;

    const posedText = s.known ? "All 8 images come with known poses" : `${posed.size} of 8 images posed`;
    const head = text(20, 350, posedText, { size: 14, weight: 600 });
    let body;
    if (s.step === 2) {
      const sp = registrationSpeedup();
      const rowsY = [378, 418];
      const items = [["ACE0, 7-Scenes room", sp.ace], ["Vega style run", sp.vega]];
      body = [
        items.map(([name, v], i) => [
          text(20, rowsY[i] + 11, name),
          text(20, rowsY[i] + 27, `${n1(v)} per second`, { mono: true, fill: "muted" }),
          rect(170, rowsY[i], 360, 26),
          h("rect", { x: 170, y: rowsY[i], width: (v / 40) * 360, height: 26, style: `fill:var(${i ? "--accent" : "--muted"});fill-opacity:${i ? 1 : 0.5}` }),
        ]),
        text(20, 470, `About ${Math.round(sp.ratio)} times faster, order of magnitude only: hardware differs.`, { fill: "muted" }),
      ];
    } else if (s.step === 3) {
      body = [
        rect(20, 372, 240, 64), rect(300, 372, 240, 64),
        line(262, 404, 298, 404, { stroke: "ink", width: 1.5 }),
        text(28, 394, "1  Build the neural map", { weight: 600 }), text(28, 416, "seconds", { fill: "muted" }),
        text(308, 394, "2  Register the images", { weight: 600 }), text(308, 416, "well under a minute", { fill: "muted" }),
        text(20, 466, "Registration against the map is the same operation as localization.", { fill: "muted" }),
      ];
    } else if (s.step === 4) {
      const base = 462;
      const per = 72 / 1500;
      body = [
        text(20, 376, `Inlier count per image. Accept at ${GATE} or more.`, { fill: "muted" }),
        line(20, base - GATE * per, 540, base - GATE * per, { stroke: "ink", dash: "4 4" }),
        INLIERS.map((v, k) => [
          h("rect", { x: 36 + k * 64, y: base - v * per, width: 40, height: v * per, "stroke-dasharray": v >= GATE ? "" : "3 3",
            style: `fill:${v >= GATE ? "var(--accent)" : "none"};stroke:${v >= GATE ? "var(--accent)" : "var(--muted)"}` }),
          text(56 + k * 64, base + 18, `${v}`, { anchor: "middle", mono: true }),
        ]),
      ];
    } else {
      body = lines(20, 380, s.step === 5
        ? [
          `${posed.size} images register. The rest share no overlap with them.`,
          "Disconnected pieces are the usual failure.",
        ]
        : s.step === 0
          ? ["Seed: one image gets an identity pose. Others wait.", "Each round registers more images against the map built so far."]
          : ["Phone scans drift, 360 cameras report no poses, archives are unordered.", "Posed images become training data for the next model."]);
    }
    put(panel, head, body);
    svg.setAttribute("aria-label",
      `${posedText}. ${s.known ? "Poses are known." : "Poses are unknown and estimated jointly."} Registered cameras sit around the scene, the rest wait in a row at the top.`);
    say(...notes[clampStep(s.step, 6)]);
  };

  const chipHost = h("div");
  const drawChips = () => put(chipHost, chips("Poses", [[false, "Poses unknown"], [true, "Poses known"]], s.known, (v) => {
    s.known = v; controls.querySelector(`#g2-${u}-reg`).disabled = v; animate(true); render();
  }));
  drawChips();
  put(controls, chipHost,
    slider(`g2-${u}-reg`, "Images registered", { min: 0, max: N_IMG, step: 1, value: s.reg }, (v) => { s.reg = v; animate(true); render(); }, (v) => `${v} of ${N_IMG}`));
  render();
  return {
    setStep(i) {
      if (i !== s.step) {
        s.step = i;
        s.known = false;
        s.reg = REG_BY_STEP[i];
        setSlider(controls, `g2-${u}-reg`, s.reg, `${s.reg} of ${N_IMG}`);
        controls.querySelector(`#g2-${u}-reg`).disabled = false;
        drawChips();
      }
      animate(true);
      render();
    },
  };
}

// ---------- figure 7.3: hierarchical localization ----------

const PX_PER_M = 0.26;
const FINE = { edge: H3[10].edgeKm * 1000 * PX_PER_M, rotDeg: 0, ox: 6, oy: 4 };
const COARSE = { edge: H3[9].edgeKm * 1000 * PX_PER_M, rotDeg: 19.1, ox: 22, oy: -17 }; // res 9 edge is sqrt(7) times res 10
const REFINED_M = 24; // Illustrative: the coarse stage narrows the query to about 24 m
const ZOOM = [1, 1, 4, 2.2, 2.2, 1.6];
const VIEW_H = 372;

const hexPoints = (grid, q, r) => {
  const [cx, cy] = hexCenter(grid.edge, q, r);
  return hexCorners(grid.edge, cx, cy).map(([x, y]) => {
    const [rx, ry] = rotPt(x, y, grid.rotDeg);
    return `${(rx + grid.ox).toFixed(1)},${(ry + grid.oy).toFixed(1)}`;
  }).join(" ");
};
const hexWorld = (grid, q, r) => {
  const [cx, cy] = hexCenter(grid.edge, q, r);
  const [rx, ry] = rotPt(cx, cy, grid.rotDeg);
  return [rx + grid.ox, ry + grid.oy];
};
const key = (c) => `${c.q},${c.r}`;

function mountHierarchy(root, { reducedMotion }) {
  const u = ++uid;
  const { svg, controls, animate, say } = frame(root, reducedMotion, "", 476);
  const s = { step: -1, radiusM: 30, res: 10 };
  const clipId = `g3-clip-${u}`;

  const build = (grid) => {
    const n = Math.ceil(330 / (1.5 * grid.edge));
    const cells = new Map();
    for (let q = -n - 4; q <= n + 4; q++) for (let r = -n; r <= n; r++) {
      const [x, y] = hexWorld(grid, q, r);
      if (Math.abs(x) > 340 || Math.abs(y) > 220) continue;
      cells.set(`${q},${r}`, h("polygon", { points: hexPoints(grid, q, r), style: "vector-effect:non-scaling-stroke;fill:none;stroke-width:1;" }));
    }
    return cells;
  };
  const fine = build(FINE);
  const coarse = build(COARSE);
  const fineG = h("g", { style: TR }, [...fine.values()]);
  const coarseG = h("g", {}, [...coarse.values()]);
  const disc = h("circle", { cx: 0, cy: 0, r: 1, "stroke-dasharray": "5 4", style: "fill:none;stroke:var(--accent);stroke-width:1.5;vector-effect:non-scaling-stroke" });
  const refined = h("circle", { cx: 0, cy: 0, r: REFINED_M * PX_PER_M, style: `fill:none;stroke:var(--ink);stroke-width:1.5;vector-effect:non-scaling-stroke;${TR}` });
  const wrong = h("polygon", { points: "", "stroke-dasharray": "5 4", style: `fill:none;stroke:var(--bad);stroke-width:2;vector-effect:non-scaling-stroke;${TR}` });
  const world = h("g", { style: `${TR}transform:${move(280, VIEW_H / 2, " scale(1)")};` }, coarseG, fineG, wrong, disc, refined);
  const wrongLabel = text(0, 0, "wrong hypothesis", { anchor: "middle", fill: "bad", weight: 600, style: HALO + TR });
  const queryDot = h("circle", { cx: 280, cy: VIEW_H / 2, r: 4, style: "fill:var(--ink)" });
  const scaleBar = h("line", { x1: 0, y1: 0, x2: 1, y2: 0, style: `stroke:var(--ink);stroke-width:3;${TR}` });
  const scaleLabel = text(24, VIEW_H - 14, "100 m", { weight: 600, style: HALO });
  const panel = h("g");
  put(svg,
    h("defs", {}, h("clipPath", { id: clipId }, h("rect", { x: 0, y: 0, width: W, height: VIEW_H }))),
    h("g", { "clip-path": `url(#${clipId})` }, rect(0, 0, W, VIEW_H, { stroke: "line" }), world, wrongLabel, queryDot, scaleBar, scaleLabel),
    rect(0, 0, W, VIEW_H, { stroke: "line" }), panel);

  const notes = [
    ["Inferred", "Tile ids, levels and shard sizes are not published. H3 sizes come from the H3 docs."],
    ["Illustrative", "The 100 km² city and 150 MB per km² are teaching numbers. Tile sizes come from the H3 docs."],
    ["Illustrative", "150 MB per km² is a teaching number. Tile sizes and edge lengths come from the H3 docs."],
    ["Niantic says", "Draft chart on 21 internal test scenes: 95.3% for Vega's coarse to fine choice, 88.9% with MegaLoc retrieval."],
    ["Illustrative", "The 24 m narrowing and the confidence thresholds are teaching numbers."],
    ["Inferred", "A beam of two or three coarse hypotheses is one design option, not a Vega fact."],
  ];

  const paint = (cells, hit, style) => {
    const set = new Set(hit.map(key));
    for (const [k, el] of cells) Object.assign(el.style, set.has(k) ? style.on : style.off);
  };

  const render = () => {
    const step = clampStep(s.step, 6);
    const z = ZOOM[step];
    const rpx = s.radiusM * PX_PER_M;
    world.style.transform = move(280, VIEW_H / 2, ` scale(${z})`);
    disc.setAttribute("r", rpx);
    const selGrid = s.res === 9 ? COARSE : FINE;
    const coarseHit = hexCover(COARSE, 0, 0, rpx);
    const fineHit = hexCover(FINE, 0, 0, REFINED_M * PX_PER_M);
    const off = { fill: "none", stroke: "var(--line)", strokeWidth: "1" };
    const soft = { fill: "var(--accent-soft)", stroke: "var(--accent)", strokeWidth: "1.5" };
    const solid = { fill: "var(--accent)", stroke: "var(--ink)", strokeWidth: "1.5" };
    fineG.style.opacity = step >= 2 ? 1 : 0;
    refined.style.opacity = step >= 3 ? 1 : 0;
    if (step === 2) {
      paint(fine, s.res === 10 ? hexCover(FINE, 0, 0, rpx) : [], { on: soft, off });
      paint(coarse, s.res === 9 ? coarseHit : [], { on: soft, off: { ...off, stroke: "var(--muted)" } });
    } else if (step >= 3) {
      paint(fine, fineHit, { on: solid, off });
      paint(coarse, coarseHit, { on: soft, off: { ...off, stroke: "var(--muted)" } });
    } else {
      paint(fine, [], { on: soft, off });
      paint(coarse, step === 1 ? coarseHit : [], { on: soft, off: { ...off, stroke: "var(--muted)" } });
    }
    // wrong coarse hypothesis: a neighbor cell no GPS disc touches
    const wrongCell = hexCover(COARSE, 90, -30, 0)[0];
    wrong.setAttribute("points", hexPoints(COARSE, wrongCell.q, wrongCell.r));
    wrong.style.opacity = step === 5 ? 1 : 0;
    const [wx, wy] = hexWorld(COARSE, wrongCell.q, wrongCell.r);
    wrongLabel.style.transform = move(280 + wx * z, VIEW_H / 2 + wy * z);
    wrongLabel.style.opacity = step === 5 ? 1 : 0;
    scaleBar.style.transform = move(24, VIEW_H - 28, ` scale(${100 * PX_PER_M * z},1)`);

    const tilesExp = expectedTilesHit(s.res, s.radiusM);
    const tile = tileMB(DEFAULTS.fineMbPerKm2, s.res);
    const flat = DEFAULTS.areaKm2 / H3[10].areaKm2;
    const hier = expectedTilesHit(9, s.radiusM) + expectedTilesHit(10, REFINED_M);
    let body;
    if (step === 1) {
      const bar = (y, label, v, strong) => [
        text(20, y + 17, label),
        rect(260, y, 280, 24),
        h("rect", { x: 260, y, width: Math.max(2, (Math.log10(v) / Math.log10(flat)) * 280), height: 24, style: `fill:var(${strong ? "--accent" : "--muted"});fill-opacity:${strong ? 1 : 0.5}` }),
      ];
      body = [
        text(20, 394, `A ${DEFAULTS.areaKm2} km² city in resolution 10 tiles (log scale)`, { fill: "muted" }),
        bar(406, `Flat search: ${n0(flat)} tiles`, flat, false),
        bar(440, `Coarse to fine: ${n1(hier)} tiles`, hier, true),
      ];
    } else if (step === 2) {
      const nHit = hexCover(selGrid, 0, 0, rpx).length;
      body = lines(20, 408, [
        `Resolution ${s.res}: ${n0(H3[s.res].edgeKm * 1000)} m edge. This disc touches ${nHit} ${nHit === 1 ? "tile" : "tiles"} (avg ${n1(tilesExp)}).`,
        `One tile is ${n1(tile)} MB, so a cold query loads about ${n1(tilesExp * tile)} MB.`,
      ]);
    } else if (step === 3) {
      const row = (y, label, v, strong) => [
        text(20, y + 17, label),
        rect(200, y, 340, 24),
        h("rect", { x: 200, y, width: (v / 100) * 340, height: 24, style: `fill:var(${strong ? "--accent" : "--muted"});fill-opacity:${strong ? 1 : 0.5}` }),
        text(206, y + 17, `${v}%`, { mono: true, weight: 600 }),
      ];
      body = [
        text(20, 394, "Right fine map chosen, 21 internal scenes (draft chart)", { fill: "muted" }),
        row(406, "Vega coarse stage", 95.3, true),
        row(440, "MegaLoc retrieval", 88.9, false),
      ];
    } else if (step === 4) {
      const box = (x, label, sub) => [rect(x, 392, 150, 48), text(x + 10, 412, label, { weight: 600 }), text(x + 10, 430, sub, { fill: "muted" })];
      body = [
        box(20, "Coarse tile", "confidence ≥ τ"), line(172, 416, 196, 416, { stroke: "ink", width: 1.5 }),
        box(198, "Fine tile", "confidence ≥ τ"), line(350, 416, 374, 416, { stroke: "ink", width: 1.5 }),
        box(376, "Pose", "with sigma"),
        text(20, 464, "Below τ at any stage: abstain and report failure. Never guess.", { weight: 600 }),
      ];
    } else if (step === 5) {
      body = lines(20, 408, [
        "A wrong coarse tile sends the fine stage to the wrong place.",
        "Carry two or three hypotheses, each with a calibrated confidence.",
      ]);
    } else {
      body = lines(20, 408, [
        "Coarse picks the district. Fine finds the exact pose inside it.",
        "Dashed disc: GPS error. Dark dot: the query.",
      ]);
    }
    put(panel, body);
    svg.setAttribute("aria-label",
      `Hex tile map zoomed ${z} times. GPS error radius ${s.radiusM} m touches ${coarseHit.length} coarse tiles and about ${n1(tilesExp)} tiles of resolution ${s.res} on average.`);
    say(...notes[step]);
  };

  const chipHost = h("div");
  const drawChips = () => put(chipHost, chips("Tile resolution", [[9, "H3 resolution 9"], [10, "H3 resolution 10"]], s.res, (v) => { s.res = v; animate(false); render(); }));
  drawChips();
  put(controls,
    slider(`g3-${u}-r`, "GPS error radius", { min: 5, max: 100, step: 5, value: s.radiusM }, (v) => { s.radiusM = v; animate(false); render(); }, (v) => `${v} m`),
    chipHost);
  render();
  return { setStep(i) { s.step = i; animate(true); render(); } };
}

// ---------- figure 7.4: serving latency waterfall ----------

const STAGE_NAME = { upload: "Upload", encode: "Encode", fetch: "Tile fetch", decode: "Decode", solver: "Solve pose" };
const STAGE_LETTER = { upload: "U", encode: "E", fetch: "F", decode: "D", solver: "S" };

function mountServing(root, { reducedMotion }) {
  const u = ++uid;
  const { svg, controls, animate, say } = frame(root, reducedMotion, "", 380);
  const s = { step: -1, placement: "server", rttMs: DEFAULTS.rttMs, hitRate: DEFAULTS.hitRate };
  const X0 = 100;
  const PLOT = 440;
  const ROWY = [56, 116, 176];
  const ROW_H = 46;
  const ROW_OPACITY = [[1, 0.15, 0.15], [1, 0.15, 1], [1, 1, 1], [0.3, 0.3, 1], [1, 1, 0.3], [0.3, 1, 1]];

  const rows = ROWY.map(() => STAGE_IDS.map((id) => ({
    rect: h("rect", { x: 0, y: 0, width: 1, height: 1, style: `vector-effect:non-scaling-stroke;stroke:var(--surface);stroke-width:1;fill:${id === "fetch" ? "var(--accent-soft)" : "var(--line)"};${TR}` }),
    tag: text(0, 0, STAGE_LETTER[id], { anchor: "middle", weight: 600, style: TR }),
  })));
  const rowGroups = ROWY.map((_, i) => h("g", { style: TR }, rows[i].flatMap((c) => [c.rect, c.tag])));
  const budget = h("line", { x1: 0, y1: 44, x2: 0, y2: 232, "stroke-dasharray": "5 4", style: `stroke:var(--ink);stroke-width:1.5;${TR}` });
  const budgetLabel = text(0, 38, "100 ms average (Niantic)", { weight: 600, style: TR });
  const axis = h("g");
  const rowLabels = ["Hit path", "Miss path", "Mean"].map((t, i) => text(20, ROWY[i] + 29, t, { weight: i === 2 ? 600 : 400 }));
  const panel = h("g");
  put(svg, rowLabels, rowGroups, budget, budgetLabel, axis, panel);

  const notes = [
    ["Illustrative", "Stage times, image size and link speeds are teaching numbers from the lab."],
    ["Illustrative", "Stage times are teaching numbers. The 100 ms target is Niantic's."],
    ["Illustrative", "The miss path fetches the tiles a GPS error disc touches, about 4.7 MB at the defaults."],
    ["Niantic says", "Less than 100 ms on average. Hardware, network and hit rate behind it are not published."],
    ["Illustrative", "Batch wait and solver overlap are design practice, not Vega facts."],
    ["Illustrative", "The p95 here comes from a two point hit or miss mixture, a simplification."],
  ];

  const render = () => {
    const step = clampStep(s.step, 6);
    const lat = queryLatency({ placement: s.placement, rttMs: s.rttMs, hitRate: s.hitRate });
    const wf = waterfall(lat);
    const dom = Math.max(240, Math.ceil((Math.max(...wf.map((r) => r.total)) * 1.05) / 60) * 60);
    const px = PLOT / dom;
    wf.forEach((row, i) => {
      rowGroups[i].style.opacity = ROW_OPACITY[step][i];
      row.segments.forEach((sg, j) => {
        const c = rows[i][j];
        c.rect.style.transform = move(X0 + sg.start * px, ROWY[i], ` scale(${Math.max(sg.ms * px, 0.5)},${ROW_H})`);
        const bx = X0 + NIANTIC.queryMs * px;
        let tx = X0 + (sg.start + sg.ms / 2) * px;
        if (Math.abs(tx - bx) < 12 && X0 + (sg.start + sg.ms) * px - bx > 22) tx = bx + 13; // keep the letter off the budget line
        c.tag.style.transform = move(tx, ROWY[i] + 29);
        c.tag.style.opacity = sg.ms * px >= 16 ? 1 : 0;
      });
    });
    budget.style.transform = move(X0 + NIANTIC.queryMs * px, 0);
    budget.style.strokeWidth = step === 1 || step === 3 ? 3 : 1.5;
    budgetLabel.style.transform = move(Math.min(X0 + NIANTIC.queryMs * px, 330), 0);
    const tickStep = dom <= 300 ? 50 : 200;
    put(axis,
      line(X0, 238, X0 + PLOT, 238),
      Array.from({ length: Math.floor(dom / tickStep) + 1 }, (_, k) => [
        line(X0 + k * tickStep * px, 238, X0 + k * tickStep * px, 243),
        text(X0 + k * tickStep * px, 262, `${k * tickStep}`, { anchor: "middle", fill: "muted" }),
      ]),
      text(20, 262, "ms", { fill: "muted" }));

    const legendX = [20, 120, 220, 340, 440];
    put(panel,
      STAGE_IDS.map((id, k) => text(legendX[k], 306, `${STAGE_LETTER[id]} ${STAGE_NAME[id]}`, { weight: id === "fetch" && step === 4 ? 600 : 400 })),
      line(20, 322, 540, 322),
      text(20, 346, `Mean ${n1(lat.meanMs)} ms: ${lat.withinBudget ? "inside" : "over"} the 100 ms budget`, { weight: 600 }),
      text(20, 368, `p50 ${n1(lat.p50Ms)} ms, p95 ${n1(lat.p95Ms)} ms`, { mono: true }));
    svg.setAttribute("aria-label",
      `Query latency waterfall, ${s.placement === "server" ? "server" : "on device"} placement, round trip ${s.rttMs} ms, hit rate ${Math.round(s.hitRate * 100)} percent. Hit path ${n1(lat.hitMs)} ms, miss path ${n1(lat.missMs)} ms, mean ${n1(lat.meanMs)} ms against a 100 ms budget.`);
    say(...notes[step]);
  };

  const touch = () => { animate(false); render(); };
  put(controls,
    chips("Where the model runs", [["server", "Server"], ["device", "On device"]], s.placement, (v) => { s.placement = v; touch(); }),
    slider(`g4-${u}-rtt`, "Round trip", { min: 0, max: 150, step: 5, value: s.rttMs }, (v) => { s.rttMs = v; touch(); }, (v) => `${v} ms`),
    slider(`g4-${u}-hit`, "Cache hit rate", { min: 0, max: 100, step: 5, value: s.hitRate * 100 }, (v) => { s.hitRate = v / 100; touch(); }, (v) => `${v}%`));
  render();
  return { setStep(i) { s.step = i; animate(true); render(); } };
}

// ---------- figure 7.5: unknown intrinsics ----------

const IMG_W = 1800; // Illustrative scan width in pixels
const IMG_H = 1200;
const F_TRUE_DEG = 60;
const POINTS = (() => {
  const pts = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) pts.push({ X: (i - 2) * 3.2, Y: (j - 1) * 2.2, Z: 14 + ((i * 2 + j * 3) % 4) * 4 });
  return pts;
})();

function mountUncalibrated(root, { reducedMotion }) {
  const u = ++uid;
  const { svg, controls, animate, say } = frame(root, reducedMotion, "", 360);
  const s = { step: -1, guess: F_TRUE_DEG, fit: false };
  const GUESS_BY_STEP = [60, 50, 50, 50, 50, 50];
  const FIT_BY_STEP = [false, false, false, false, false, true];
  const fTrue = focalPx(IMG_W, F_TRUE_DEG);
  const IMG = { x: 20, y: 34, w: 260, h: (260 * IMG_H) / IMG_W };
  const k = IMG.w / IMG_W;
  const ix = (uPx) => IMG.x + IMG.w / 2 + uPx * k;
  const iy = (vPx) => IMG.y + IMG.h / 2 + vPx * k;
  const TOP = { x: 300, y: 34, w: 240, h: 216 };
  const tcx = TOP.x + TOP.w / 2;
  const tz = (z) => 175 - 4.4 * z;
  const tx = (x) => tcx + 4.4 * x;
  const clipA = `g5-a-${u}`;
  const clipB = `g5-b-${u}`;

  const trueDots = projectPoints(POINTS, fTrue).map((p) => h("circle", { cx: ix(p.u), cy: iy(p.v), r: 3.5, style: "fill:var(--ink)" }));
  const guessSq = POINTS.map(() => h("rect", { x: -3.5, y: -3.5, width: 7, height: 7, style: `fill:none;stroke:var(--accent);stroke-width:1.5;${TR}` }));
  const links = POINTS.map(() => unitLine("muted"));
  const topDots = POINTS.map((p) => h("circle", { cx: tx(p.X), cy: tz(p.Z), r: 2.5, style: "fill:var(--ink)" }));
  const wedges = [unitLine("ink", "", 1.5), unitLine("ink", "", 1.5), unitLine("accent", "5 4", 1.5), unitLine("accent", "5 4", 1.5)];
  const camGlyph = (stroke, dash) => h("g", { style: TR },
    h("polygon", { points: "0,-9 7,5 -7,5", "stroke-dasharray": dash, style: `fill:var(--surface);stroke:var(--${stroke});stroke-width:1.5` }));
  const camTrue = camGlyph("ink", "");
  const camEst = camGlyph("accent", "3 3");
  const panel = h("g");
  put(svg,
    h("defs", {}, [clipA, clipB].map((id, i) =>
      h("clipPath", { id }, i === 0 ? h("rect", { x: IMG.x, y: IMG.y, width: IMG.w, height: IMG.h }) : h("rect", { x: TOP.x, y: TOP.y, width: TOP.w, height: TOP.h })))),
    text(20, 22, "Image plane", { fill: "muted", weight: 600 }), text(300, 22, "Top view", { fill: "muted", weight: 600 }),
    rect(IMG.x, IMG.y, IMG.w, IMG.h), rect(TOP.x, TOP.y, TOP.w, TOP.h),
    h("g", { "clip-path": `url(#${clipA})` }, links, trueDots, guessSq),
    h("g", { "clip-path": `url(#${clipB})` }, topDots, wedges, camTrue, camEst),
    text(20, IMG.y + IMG.h + 18, "● true   □ guessed", { fill: "muted" }),
    text(300, TOP.y + TOP.h + 18, "solid: true   dashed: estimate", { fill: "muted" }),
    panel);

  const notes = [
    ["Illustrative", "The 1,800 px scan and the scene depths are teaching numbers."],
    ["Illustrative", "Scene is a teaching model: 15 points, 14 to 26 m deep."],
    ["Illustrative", "A 1,800 px scan with a true 60° FoV. The shift model is ours, not a published result."],
    ["Niantic says", "Postcards and photographs from 1901 to 1990 are localized in maps scanned in 2026."],
    ["Inferred", "A source flag and an uncertainty on intrinsics is a design option, not a stated Vega method."],
    ["Illustrative", "Model: the camera slides along its viewing axis to fit the pixels. Our reasoning, not a published result."],
  ];

  const render = () => {
    const step = clampStep(s.step, 6);
    const fGuess = focalPx(IMG_W, s.guess);
    const d = s.fit ? bestAxialShift(POINTS, fTrue, fGuess) : 0;
    const rms = reprojectionRms(POINTS, fTrue, fGuess, d);
    const pred = projectPoints(POINTS, fGuess, d);
    const tr = projectPoints(POINTS, fTrue);
    POINTS.forEach((_, i) => {
      const px = ix(pred[i].u);
      const py = iy(pred[i].v);
      guessSq[i].style.transform = move(px, py);
      seg(links[i], ix(tr[i].u), iy(tr[i].v), px, py);
    });
    const halfT = Math.tan((F_TRUE_DEG * Math.PI) / 360);
    const halfG = Math.tan((s.guess * Math.PI) / 360);
    const camTrueY = tz(0);
    const camEstY = tz(-d);
    const far = 40;
    seg(wedges[0], tcx, camTrueY, tx(-far * halfT), tz(far));
    seg(wedges[1], tcx, camTrueY, tx(far * halfT), tz(far));
    seg(wedges[2], tcx, camEstY, tx(-(far + d) * halfG), tz(far));
    seg(wedges[3], tcx, camEstY, tx((far + d) * halfG), tz(far));
    camTrue.style.transform = move(tcx, camTrueY);
    camEst.style.transform = move(tcx, camEstY);
    camEst.style.opacity = s.fit ? 1 : 0.35;

    const ratio = fGuess / fTrue - 1;
    put(panel,
      text(20, 306, `Guess ${s.guess}° vs true ${F_TRUE_DEG}°: f ${n0(fGuess)} px vs ${n0(fTrue)} px (${ratio >= 0 ? "+" : ""}${(ratio * 100).toFixed(0)}%)`, { mono: true }),
      text(20, 330, `Reprojection error: ${n1(rms)} px RMS`, { weight: 600 }),
      text(20, 352, `Camera position error: ${n1(Math.abs(d))} m along the view axis`, { weight: 600 }));
    svg.setAttribute("aria-label",
      `Guessed field of view ${s.guess} degrees against a true ${F_TRUE_DEG}. Focal length ${n0(fGuess)} pixels against ${n0(fTrue)}. Reprojection error ${n1(rms)} pixels. Camera position error ${n1(Math.abs(d))} meters along the viewing axis.`);
    say(...notes[step]);
  };

  const chipHost = h("div");
  const drawChips = () => put(chipHost, chips("Camera position", [[false, "Hold camera in place"], [true, "Solver moves camera"]], s.fit, (v) => { s.fit = v; animate(false); render(); }));
  drawChips();
  put(controls,
    slider(`g5-${u}-fov`, "Guessed field of view (true: 60°)", { min: 35, max: 85, step: 1, value: s.guess }, (v) => { s.guess = v; animate(false); render(); }, (v) => `${v}°`),
    chipHost);
  render();
  return {
    setStep(i) {
      if (i !== s.step) {
        s.guess = GUESS_BY_STEP[i];
        s.fit = FIT_BY_STEP[i];
        setSlider(controls, `g5-${u}-fov`, s.guess, `${s.guess}°`);
        drawChips();
      }
      s.step = i;
      animate(true);
      render();
    },
  };
}

// ---------- figure 7.6: map lifecycle ----------

const PLOT = { x0: 64, x1: 540, y0: 250, y1: 64 };
const EVENT = { week: 30, drop: 0.15 }; // Illustrative demolition
const JOB_MIN = mapSecondsForArea(NIANTIC.areaM2) / 60; // 5 minutes for the 100,000 m² district (Niantic)

function mountUpdates(root, { reducedMotion }) {
  const u = ++uid;
  const { svg, controls, animate, say } = frame(root, reducedMotion, "", 360);
  const s = { step: -1, interval: 52, tau: 26, trigger: false };
  const BY_STEP = [{ interval: 52, trigger: false }, { interval: 13, trigger: false }, { interval: 1, trigger: false }, { interval: 13, trigger: false }, { interval: 13, trigger: true }, { interval: 52, trigger: false }];
  const xOf = (w) => PLOT.x0 + (w / 52) * (PLOT.x1 - PLOT.x0);
  const yOf = (r) => PLOT.y0 - ((r - 0.5) / 0.5) * (PLOT.y0 - PLOT.y1);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${xOf(p.week).toFixed(1)},${yOf(p.rate).toFixed(1)}`).join("");

  const grid = [0.5, 0.6, 0.7, 0.8, 0.9, 1].flatMap((r) => [
    line(PLOT.x0, yOf(r), PLOT.x1, yOf(r), { stroke: "line" }),
    text(PLOT.x0 - 8, yOf(r) + 4, `${Math.round(r * 100)}%`, { anchor: "end", fill: "muted" }),
  ]);
  const xticks = [0, 13, 26, 39, 52].map((w) => text(xOf(w), 270, `${w}`, { anchor: "middle", fill: "muted" }));
  const base = h("path", { d: "", "stroke-dasharray": "5 4", style: "fill:none;stroke:var(--muted);stroke-width:1.5" });
  const curve = h("path", { d: "", style: "fill:none;stroke:var(--accent);stroke-width:2.5" });
  const ticks = h("path", { d: "", style: "fill:none;stroke:var(--ink);stroke-width:1" });
  const dyn = h("g", { style: TR });
  const panel = h("g");
  put(svg,
    text(20, 22, "Share of queries that localize (Illustrative)", { fill: "muted" }),
    grid, xticks, text((PLOT.x0 + PLOT.x1) / 2, 290, "Weeks since the first scan", { anchor: "middle", fill: "muted" }),
    base, curve, ticks, dyn, panel);

  const notes = [
    ["Illustrative", "The decay curve is a teaching model, not Vega data."],
    ["Illustrative", "Peak 98%, floor 60%: teaching numbers. Each refresh restores the peak."],
    ["Niantic says", "Mapping 100,000 m² took under 5 minutes, so one refresh of that district is a 5 minute job. The 15 MB per version is Illustrative."],
    ["Niantic says", "Places can be rescanned quickly and often, and Vega trained on captures years apart."],
    ["Inferred", "Per tile abstain rates as a staleness signal is a design option. The refresh policy is not published."],
    ["Illustrative", "The demolition at week 30 and its 15 point drop are teaching numbers."],
  ];

  const render = () => {
    const step = clampStep(s.step, 6);
    const events = step === 5 ? [EVENT] : [];
    const interval = s.trigger ? Infinity : s.interval;
    const cur = successTimeline({ intervalWeeks: interval, tauWeeks: s.tau, events, triggerBelow: s.trigger ? TRIGGER : null });
    const none = successTimeline({ intervalWeeks: Infinity, tauWeeks: s.tau, events });
    curve.setAttribute("d", path(cur.points));
    base.setAttribute("d", path(none.points));
    ticks.setAttribute("d", cur.refreshAt.map((w) => `M${xOf(w).toFixed(1)},${PLOT.y0}v7`).join(""));
    put(dyn,
      s.trigger ? [line(PLOT.x0, yOf(TRIGGER), PLOT.x1, yOf(TRIGGER), { stroke: "ink", dash: "2 4" }), text(PLOT.x1 - 4, yOf(TRIGGER) + 18, `refresh trigger ${Math.round(TRIGGER * 100)}%`, { anchor: "end", style: HALO })] : null,
      step === 5 ? [line(xOf(EVENT.week), PLOT.y1, xOf(EVENT.week), PLOT.y0, { stroke: "bad", dash: "3 3", width: 1.5 }), text(xOf(EVENT.week) + 6, PLOT.y1 + 14, "building demolished", { fill: "bad", weight: 600 })] : null,
      text(20, 46, "solid: this policy", { fill: "accent", weight: 600 }),
      text(210, 46, "dashed: never refresh", { fill: "muted" }));

    put(panel,
      text(20, 320, `Mean success over the year: ${pct(cur.mean)}`, { weight: 600 }),
      text(20, 344, `Lowest ${pct(cur.min)}. Refresh jobs: ${cur.refreshes}. Cluster time: ${n0(cur.refreshes * JOB_MIN)} min.`));
    svg.setAttribute("aria-label",
      `Localization success over 52 weeks. ${s.trigger ? "Refresh when a tile goes stale" : `Refresh every ${s.interval} weeks`}, change time constant ${s.tau} weeks. Mean success ${pct(cur.mean)}, lowest ${pct(cur.min)}, ${cur.refreshes} refreshes.`);
    say(...notes[step]);
  };

  const chipHost = h("div");
  const drawChips = () => put(chipHost, chips("Refresh policy", [[false, "On a schedule"], [true, "When a tile goes stale"]], s.trigger, (v) => {
    s.trigger = v; controls.querySelector(`#g6-${u}-int`).disabled = v; animate(false); render();
  }));
  drawChips();
  put(controls,
    slider(`g6-${u}-int`, "Refresh every", { min: 1, max: 52, step: 1, value: s.interval }, (v) => { s.interval = v; animate(false); render(); }, (v) => (v >= 52 ? "never" : `${v} wk`)),
    slider(`g6-${u}-tau`, "Change speed (decay time)", { min: 8, max: 52, step: 2, value: s.tau }, (v) => { s.tau = v; animate(false); render(); }, (v) => `${v} wk`),
    chipHost);
  render();
  return {
    setStep(i) {
      if (i !== s.step) {
        Object.assign(s, BY_STEP[i]);
        setSlider(controls, `g6-${u}-int`, s.interval, s.interval >= 52 ? "never" : `${s.interval} wk`);
        controls.querySelector(`#g6-${u}-int`).disabled = s.trigger;
        drawChips();
      }
      s.step = i;
      animate(true);
      render();
    },
  };
}

// ---------- registry ----------

const wrap = (mountFn, nSteps) => (root, opts = {}) => {
  const fig = mountFn(root, opts);
  return { setStep: (i) => fig.setStep(clampStep(i, nSteps)) };
};

const figure = (lesson, title, caption, steps, mountFn) => ({ lesson, title, caption, steps, mount: wrap(mountFn, steps.length) });

export default [
  figure("g-map-build", "Map building has a throughput floor",
    "Illustrative. Niantic's published rate sets the floor of **1,667 images per second**. Move the sliders to see which stage limits the pipeline.",
    [
      "Half a million images in 300 seconds means at least 1,667 images per second.",
      "At that rate one device has 0.6 ms per image, so there is no time to train a network per scene.",
      "Illustrative cluster: eight GPUs at 210 images per second just clear the floor.",
      "Niantic says mapping takes seconds for hundreds of square meters, and the time scales with area.",
      "The slowest stage sets the ceiling, so measure read, decode and encode separately.",
      "A slow encoder breaks the budget: 50 ms per image on one GPU needs hours.",
    ], mountMapBuild),
  figure("g-unposed", "Poses can come after the map",
    "Illustrative. Eight images start with no poses. Registered images move to their place around the scene, and some never connect.",
    [
      "In pose free mapping one image gets an identity pose and the rest wait for theirs.",
      "Any capture becomes usable once its images are posed, and posed images feed the data engine.",
      "ACE0 posed 10,000 images in about an hour. Vega's post says thousands in under a minute.",
      "Niantic says the map takes seconds, then the images register against it in well under a minute.",
      "A confidence gate on inlier counts rejects weak poses before they reach the map.",
      "Images with no overlap stay disconnected, and the map has no scale or north until anchored.",
    ], mountUnposed),
  figure("g-hierarchy", "A coarse map narrows the search, a fine map decides",
    "Illustrative. Hexagons follow H3 sizes: resolution 9 tiles are about 2.6 times wider than resolution 10. Change the GPS error to see how many tiles a query touches.",
    [
      "A coarse stage narrows where the query is. A fine stage computes the pose inside that region.",
      "A flat search reads every tile. Coarse to fine reads a few, so cost follows the region, not the world.",
      "A GPS error disc decides which tiles load. Change the radius and the tile size to see the count.",
      "Niantic says Vega's coarse stage finds the right fine map more often than MegaLoc retrieval.",
      "Each stage has a confidence threshold. Below it, the system abstains instead of guessing.",
      "A wrong coarse answer sends the fine stage to the wrong place, so carry two or three hypotheses.",
    ], mountHierarchy),
  figure("g-serving", "One query, one latency budget",
    "Illustrative. Each bar is one query path. Hits skip storage and misses pay for it, so the mean can pass while the tail does not.",
    [
      "A query uploads an image, encodes it, fetches map tiles, decodes the map and solves for a pose.",
      "A late answer is unusable, so a budget per stage decides placement, model size and caching.",
      "On a cache hit the tile costs 1 ms. On a miss it costs a storage fetch, so the miss path is slower.",
      "Niantic says under 100 ms on average. The hardware and the placement are not published.",
      "Cache tiles in RAM, batch with a short maximum wait, and run the solver beside the GPU.",
      "The mean hides the tail: with a high hit rate the p95 is still the miss path.",
    ], mountServing),
  figure("g-uncalibrated", "A wrong focal length bends every ray",
    "Illustrative. A scene of 15 points is seen by a camera with a true 60° field of view. Guess another value and watch the predictions drift.",
    [
      "Focal length in pixels follows from the field of view: f = (W / 2) / tan(FoV / 2).",
      "Scans and crops change the numbers, and old photos have none. A wrong guess bends every ray.",
      "A 50° guess against a true 60° gives a focal length about 24% too long.",
      "Niantic localized 1901 to 1990 photos in 2026 maps and shows the field of view it estimated.",
      "Treat intrinsics as a field with a source flag, and return the estimate with its uncertainty.",
      "The solver can slide the camera until pixels fit, so a small residual can hide a wrong pose.",
    ], mountUncalibrated),
  figure("g-updates", "Maps age, refreshes restore them",
    "Illustrative. The curve is a teaching model of how often queries still localize as a place changes. Only the 5 minute job for 100,000 m² is Niantic's.",
    [
      "A map is a snapshot: as the place changes, fewer queries localize.",
      "Cheap remapping makes refreshes routine, and each refresh restores the success rate.",
      "At Niantic's 5 minutes per 100,000 m², a weekly refresh costs about 4.3 hours of cluster time a year.",
      "Niantic says places can be rescanned quickly and often, and Vega trained on captures years apart.",
      "Refresh when a tile's abstain rate rises, not only on a calendar.",
      "A demolished building cuts success until the next rescan, however robust the model.",
    ], mountUpdates),
];
