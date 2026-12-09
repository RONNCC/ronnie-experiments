// Chapter C figures: the data engine. One figure per lesson, see figures/CONTRACT.md.
// Pure logic is exported for Node tests; DOM is touched only inside mount().
import { h, put, slider, chips, evidence, clampStep } from "./ui.mjs";
import { DEFAULTS, dataBudget, fmtCount } from "../labs/c-data.mjs";

export const labPlacement = { "c-data-budget": "c-data-sources" };

// ---------- pure logic ----------

/** Root sum of squares: independent errors add in quadrature. */
export const rss = (...xs) => Math.sqrt(xs.reduce((a, x) => a + x * x, 0));

/** Error of a method as measured against labels that carry their own error (both in cm). */
export const measuredError = (trueCm, labelCm) => rss(trueCm, labelCm);

/** Label error after bundle adjustment (baCm) and cross capture alignment (regCm). */
export const labelSigma = (baCm, regCm) => rss(baCm, regCm);

/** Illustrative grade thresholds on a per image sigma in cm. */
export const grade = (sigmaCm) => (sigmaCm <= 5 ? "gold" : sigmaCm <= 15 ? "silver" : "bronze");

/** Meters per model unit, from a reference object of known size. */
export function scaleFromReference(measured, knownMeters) {
  if (!(measured > 0) || !(knownMeters > 0)) throw new RangeError("measured and knownMeters must be above 0");
  return knownMeters / measured;
}

/** First order pose error in meters caused by a fractional scale error at a distance from the map origin. */
export const poseErrorFromScale = (scaleErrFrac, distM) => Math.abs(scaleErrFrac) * distM;

/** Counts of log scaled values in `bins` equal bins between lo and hi. Values outside land in the edge bins. */
export function logHistogram(values, lo, hi, bins) {
  const counts = new Array(bins).fill(0);
  const a = Math.log(lo);
  const span = Math.log(hi) - a;
  for (const v of values) {
    const i = Math.floor(((Math.log(v) - a) / span) * bins);
    counts[Math.max(0, Math.min(bins - 1, i))]++;
  }
  return counts;
}

/** Deterministic uniform generator in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Per capture fitted scales. Metric ones sit near 1 (sigma 1.5 percent), SfM only ones are arbitrary. */
export function scaleSamples(nMetric = 120, nArbitrary = 40) {
  const rnd = mulberry32(7);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const metric = Array.from({ length: nMetric }, () => Math.exp(0.015 * gauss()));
  const lo = Math.log(0.3);
  const hi = Math.log(3);
  const arbitrary = Array.from({ length: nArbitrary }, () => Math.exp(lo + (hi - lo) * rnd()));
  return { metric, arbitrary };
}

/**
 * Least squares similarity in 2D (scale s, rotation theta, translation t) with dst ~ s R src + t.
 * Closed form with complex numbers. Needs at least 2 distinct points.
 */
export function fitSimilarity2(src, dst) {
  const n = src.length;
  if (n < 2 || dst.length !== n) throw new RangeError("need at least 2 matched points");
  const mean = (pts, k) => pts.reduce((a, p) => a + p[k], 0) / n;
  const mxx = mean(src, 0), mxy = mean(src, 1), myx = mean(dst, 0), myy = mean(dst, 1);
  let re = 0, im = 0, den = 0;
  for (let i = 0; i < n; i++) {
    const xr = src[i][0] - mxx, xi = src[i][1] - mxy, yr = dst[i][0] - myx, yi = dst[i][1] - myy;
    re += xr * yr + xi * yi;
    im += xr * yi - xi * yr;
    den += xr * xr + xi * xi;
  }
  if (den < 1e-12) throw new RangeError("source points must not coincide");
  const ar = re / den, ai = im / den;
  return {
    s: Math.hypot(ar, ai),
    theta: Math.atan2(ai, ar),
    tx: myx - (ar * mxx - ai * mxy),
    ty: myy - (ar * mxy + ai * mxx),
  };
}

export function applySim2(T, [x, y]) {
  const c = T.s * Math.cos(T.theta), s = T.s * Math.sin(T.theta);
  return [c * x - s * y + T.tx, s * x + c * y + T.ty];
}

/** Root mean square distance between T(src) and dst. */
export function rmsResidual(T, src, dst) {
  const sum = src.reduce((a, p, i) => {
    const q = applySim2(T, p);
    return a + (q[0] - dst[i][0]) ** 2 + (q[1] - dst[i][1]) ** 2;
  }, 0);
  return Math.sqrt(sum / src.length);
}

/** Length of the mean of (T(src) - dst): the shared offset, which is the systematic part of the residual. */
export function meanOffset(T, src, dst) {
  let dx = 0, dy = 0;
  src.forEach((p, i) => {
    const q = applySim2(T, p);
    dx += q[0] - dst[i][0];
    dy += q[1] - dst[i][1];
  });
  return Math.hypot(dx, dy) / src.length;
}

/**
 * CSS matrix(a, b, c, d, e, f) that moves drawing coordinates p = origin + k * w to origin + k * T(w).
 * Lets a group drawn in B's own frame glide into A's frame.
 */
export function simToMatrix(T, [ox, oy], k) {
  const a = T.s * Math.cos(T.theta), b = T.s * Math.sin(T.theta);
  const c = -b, d = a;
  return [a, b, c, d, ox + k * T.tx - a * ox - c * oy, oy + k * T.ty - b * ox - d * oy];
}

/** Image counts at each cleaning stage, plus how many faces slip through the anonymizer. */
export function funnel({
  total, faceShare = 0.1, recall = 0.99, dupShare = 0.2, flaggedShare = 0.08, hardShare = 0.4, deleteFlagged = false,
}) {
  if (!(total > 0)) throw new RangeError("total must be above 0");
  for (const [k, v] of Object.entries({ faceShare, recall, dupShare, flaggedShare, hardShare })) {
    if (!(v >= 0 && v <= 1)) throw new RangeError(`${k} must be between 0 and 1`);
  }
  const deduped = total * (1 - dupShare);
  const flagged = deduped * flaggedShare;
  return {
    facesTotal: total * faceShare,
    missedFaces: total * faceShare * (1 - recall),
    captured: total,
    anonymized: total,
    deduped,
    flagged,
    hardLost: deleteFlagged ? flagged * hardShare : 0,
    scored: deleteFlagged ? deduped - flagged : deduped,
  };
}

/** Deterministic hash of a string to [0, 1): FNV-1a with a murmur finalizer. */
export function hash01(str) {
  let x = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 0x01000193);
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** cols x rows grid of places, each with n images. */
export function makePlaces(cols, rows, n = 6) {
  const places = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) places.push({ id: `${c}:${r}`, col: c, row: r, n });
  return places;
}

/**
 * Split every image into "train" or "test". Returns an array parallel to `places`, each entry an array of n labels.
 * random: each image is hashed alone. place: each place is hashed, so it keeps its split whatever else exists.
 * region: the last columns of the grid (column major) become test.
 */
export function assignSplit(strategy, places, testFrac, salt = "v1") {
  if (strategy === "random") {
    return places.map((p) => Array.from({ length: p.n }, (_, i) => (hash01(`${salt}:${p.id}:${i}`) < testFrac ? "test" : "train")));
  }
  if (strategy === "place") {
    return places.map((p) => new Array(p.n).fill(hash01(`${salt}:${p.id}`) < testFrac ? "test" : "train"));
  }
  if (strategy === "region") {
    const order = [...places].sort((a, b) => a.col - b.col || a.row - b.row).map((p) => p.id);
    const nTest = Math.ceil(testFrac * places.length);
    const test = new Set(order.slice(order.length - nTest));
    return places.map((p) => new Array(p.n).fill(test.has(p.id) ? "test" : "train"));
  }
  throw new RangeError(`unknown strategy ${strategy}`);
}

/** Share of test images whose place also holds training images, and whose place has a training neighbor. */
export function leakage(places, assign) {
  const hasTrain = new Map(places.map((p, i) => [`${p.col}:${p.row}`, assign[i].includes("train")]));
  let test = 0, same = 0, near = 0;
  places.forEach((p, i) => {
    const nTest = assign[i].filter((s) => s === "test").length;
    if (!nTest) return;
    test += nTest;
    if (hasTrain.get(`${p.col}:${p.row}`)) same += nTest;
    let next = false;
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      if ((dc || dr) && hasTrain.get(`${p.col + dc}:${p.row + dr}`)) next = true;
    }
    if (next) near += nTest;
  });
  return {
    testImages: test,
    leakPct: test ? (100 * same) / test : 0,
    neighborPct: test ? (100 * near) / test : 0,
  };
}

// ---------- scene data (pure, built at import) ----------

const SIM_B = { s: 1.08, theta: (28 * Math.PI) / 180, tx: 5, ty: 1 }; // how capture B's frame relates to A's
const LANDMARKS = [[-9, -6], [9, 6], [9, -6], [-9, 6], [0, 0], [-4, -6], [5, 6], [0, -6]];
const NOISE = [[0.5, -0.4], [-0.6, 0.3], [0.4, 0.6], [-0.3, -0.5], [0.6, 0.2], [-0.4, 0.6], [0.2, -0.6], [0.5, 0.4]];
const PATH_A = Array.from({ length: 9 }, (_, j) => [-9 + 2.25 * j, 3 * Math.sin(j * 0.7)]);
const bFrame = (p, drift = [0, 0]) => {
  const q = applySim2(SIM_B, p);
  return [q[0] + drift[0], q[1] + drift[1]];
};
export const COREG = {
  landmarksA: LANDMARKS,
  landmarksB: LANDMARKS.map((p, i) => bFrame(p, NOISE[i])),
  pathA: PATH_A,
  pathB: PATH_A.map((p, j) => bFrame(p, [0.08 * j, -0.05 * j])),
};

// ---------- shared drawing helpers ----------

const INK = "var(--ink)", MUTED = "var(--muted)", LINE = "var(--line)", ACCENT = "var(--accent)";
const txt = (x, y, text, o = {}) =>
  h("text", { x, y, "font-size": o.size ?? 14, "text-anchor": o.anchor, fill: o.fill ?? INK, "font-weight": o.weight, text });
const fade = (opacity, rm) => `opacity:${opacity};${rm ? "" : "transition:opacity 500ms var(--ease);"}`;
const moves = (rm) => (rm ? "" : "transition:transform 500ms var(--ease);");
const svgRoot = (label, vbH = 500) =>
  h("svg", { viewBox: `0 0 560 ${vbH}`, role: "img", "aria-label": label, style: "width:100%;height:auto;max-height:100%;display:block" });
const compose = (root, svg, controls, note) =>
  put(root, svg, controls.length ? h("div", { class: "fig-controls" }, controls) : null,
    h("p", { class: "small muted" }, evidence("Illustrative"), ` ${note}`));
const setSlider = (field, v) => {
  const input = field.querySelector("input");
  input.value = v;
  input.dispatchEvent(new Event("input"));
};
const arrowDefs = (id) =>
  h("defs", {}, h("marker", { id, viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: "auto" },
    h("path", { d: "M0,0 L8,4 L0,8 z", fill: MUTED })));
const lines = (x, y, rows, o = {}) => rows.map((t, i) => txt(x, y + i * (o.gap ?? 15), t, o));

// ---------- figure 1: capture sources ----------

const SOURCES = [
  { id: "phone", label: "Phone scans", tag: "vio", named: true, to: [0, 1, 2, 4, 5],
    pose: 2, poseNote: "VIO, drifts", coverage: 1, coverageNote: "pedestrian views", revisit: 2, revisitNote: "if many people scan" },
  { id: "cam360", label: "360° cameras", tag: "sfm", named: true, to: [2, 5],
    pose: 1, poseNote: "needs SfM", coverage: 2, coverageNote: "all around a path", revisit: 1, revisitNote: "rare" },
  { id: "drone", label: "Drones", tag: "sfm", named: false, to: [1, 3],
    pose: 1, poseNote: "GPS plus SfM", coverage: 2, coverageNote: "roofs, aerial", revisit: 1, revisitNote: "rare" },
  { id: "scanner", label: "Professional scanners", tag: "lidar", named: true, to: [6],
    pose: 3, poseNote: "LiDAR aided", coverage: 2, coverageNote: "dense, one visit", revisit: 0, revisitNote: "rare, costly" },
  { id: "internet", label: "Internet photos", tag: "sfm", named: false, to: [0, 1, 6, 7],
    pose: 0, poseNote: "none, SfM only", coverage: 1, coverageNote: "landmarks mostly", revisit: 3, revisitNote: "years and seasons" },
  { id: "historic", label: "Historic photos", tag: "none", named: false, to: [0, 6],
    pose: 0, poseNote: "none, no calibration", coverage: 0, coverageNote: "few photos", revisit: 1, revisitNote: "decades apart" },
];
const MAP_PLACES = [[372, 96], [470, 90], [420, 156], [510, 188], [366, 236], [456, 262], [404, 336], [500, 326]];
const PLACE_COUNTS = MAP_PLACES.map((_, i) => SOURCES.filter((s) => s.to.includes(i)).length);

function glyph(id, x, y) {
  const c = [x + 12, y + 12];
  const props = { fill: "none", stroke: INK, "stroke-width": 1.5 };
  if (id === "phone") return h("rect", { x: c[0] - 4, y: c[1] - 7, width: 8, height: 14, rx: 2, ...props });
  if (id === "cam360") return h("circle", { cx: c[0], cy: c[1], r: 7, ...props });
  if (id === "drone") return h("polygon", { points: `${c[0]},${c[1] - 8} ${c[0] + 8},${c[1]} ${c[0]},${c[1] + 8} ${c[0] - 8},${c[1]}`, ...props });
  if (id === "scanner") return h("rect", { x: c[0] - 6, y: c[1] - 6, width: 12, height: 12, ...props });
  if (id === "internet") return h("path", { d: `M${c[0] - 8},${c[1] + 6} L${c[0]},${c[1] - 7} L${c[0] + 8},${c[1] + 6} z`, ...props });
  return h("path", { d: `M${c[0] - 7},${c[1] - 7} h-3 v14 h3 M${c[0] + 7},${c[1] - 7} h3 v14 h-3`, ...props });
}

const sourcesFigure = {
  lesson: "c-data-sources",
  title: "Revisit is the scarce ingredient",
  caption: "Ratings from 0 to 3 and the stream map are **made up** to compare six candidate sources on pose quality, coverage and revisit. Pick a rating to switch.",
  steps: [
    "A capture is one recording of a place. Sources differ in pose quality, coverage and how often they revisit.",
    "Places seen in several independent captures teach how a place changes. Revisit is the scarce ingredient.",
    "One week of new scans is about as many images as the whole lab corpus, so selection, not collection, is the bottleneck.",
    "Niantic names phone, 360 degree camera and scanner captures as mapping data. It does not say where Vega's own images came from.",
    "Write one adapter per source that emits the same record, with a pose_source tag on every stream.",
    "Frames are not captures. With a fixed frame budget, more independent captures give more pairs across time.",
  ],
  mount(root, { reducedMotion: rm }) {
    const st = { step: 0, metric: "pose", k: 2 };
    const svg = svgRoot("", 490);
    const rows = SOURCES.map((s, i) => {
      const y = 44 + i * 56;
      const segs = [0, 1, 2].map((j) => h("rect", { x: 48 + j * 22, y: y + 24, width: 18, height: 10, rx: 2, stroke: INK, "stroke-width": 1 }));
      const note = txt(122, y + 33, "", { size: 14, fill: MUTED });
      const tag = txt(300, y + 16, s.tag, { size: 14, anchor: "end", fill: ACCENT, weight: 600 });
      const g = h("g", {}, h("rect", { x: 16, y: y + 6, width: 24, height: 24, rx: 4, fill: "none", stroke: LINE }),
        glyph(s.id, 16, y + 6), txt(48, y + 17, s.label, { weight: 600 }), segs, note, tag);
      return { s, y, g, segs, note, tag };
    });
    const streams = [];
    for (const r of rows) {
      for (const p of r.s.to) {
        const [px, py] = MAP_PLACES[p];
        const y = r.y + 20;
        const el = h("path", {
          d: `M304,${y} C330,${y} ${px - 40},${py} ${px},${py}`, fill: "none", "stroke-width": 1.5,
          "stroke-dasharray": r.s.pose === 0 ? "4 3" : null,
        });
        streams.push({ el, s: r.s });
      }
    }
    const places = MAP_PLACES.map(([x, y], i) => {
      const c = h("circle", { cx: x, cy: y, r: 14, stroke: INK });
      const g = h("g", {}, c, txt(x, y + 5, String(PLACE_COUNTS[i]), { anchor: "middle", weight: 600 }));
      return { g, c, n: PLACE_COUNTS[i] };
    });
    const intake = (() => {
      const wk = 1_000_000 * 300; // Niantic says about 1 million scans per week; 300 images each is Illustrative
      const corpus = dataBudget().totalImages;
      const max = Math.max(wk, corpus);
      const bar = (x, v, a, b) => {
        const hh = (v / max) * 220;
        return [h("rect", { x, y: 320 - hh, width: 56, height: hh, fill: "var(--accent-soft)", stroke: ACCENT, "stroke-width": 1.5 }),
          txt(x + 28, 312 - hh, fmtCount(v), { anchor: "middle", weight: 600 }),
          txt(x + 28, 340, a, { anchor: "middle", size: 14 }), txt(x + 28, 356, b, { anchor: "middle", size: 14, fill: MUTED })];
      };
      return h("g", {}, bar(350, wk, "One week", "1 M × 300"), bar(460, corpus, "Lab corpus", `${fmtCount(DEFAULTS.places)} places`));
    })();
    const segs2 = Array.from({ length: 6 }, () => ({
      r: h("rect", { y: 424, height: 28, fill: "var(--accent-soft)", stroke: ACCENT, "stroke-width": 1 }),
      t: txt(0, 443, "", { size: 14, anchor: "middle" }),
    }));
    const readout = txt(16, 478, "", { size: 14, weight: 600 });
    const frame = h("rect", { x: 330, y: 44, width: 214, height: 340, rx: 6, fill: "var(--surface)", stroke: LINE });
    const mapTitle = txt(340, 64, "Places on the map", { fill: MUTED });
    put(svg, frame, mapTitle,
      h("g", {}, streams.map((s) => s.el)), h("g", {}, places.map((p) => p.g)), intake,
      rows.map((r) => r.g), h("line", { x1: 16, x2: 544, y1: 398, y2: 398, stroke: LINE }),
      txt(16, 414, "One place with a fixed 1,200 frames, cut into captures", { size: 14, fill: MUTED }),
      segs2.map((s) => [s.r, s.t]), readout);

    const metricBox = h("div");
    const drawChips = () => put(metricBox, chips("Rating shown", [["pose", "Pose quality"], ["coverage", "Coverage"], ["revisit", "Revisit"]], st.metric,
      (v) => { st.metric = v; update(); }));
    const capSlider = slider("c-src-k", "Captures of the place", { min: 1, max: 6, step: 1, value: st.k }, (v) => { st.k = v; update(); });

    function update() {
      const { step, metric, k } = st;
      for (const r of rows) {
        const val = r.s[metric];
        r.segs.forEach((seg, j) => seg.setAttribute("fill", j < val ? ACCENT : LINE));
        r.note.textContent = r.s[`${metric}Note`];
        r.g.setAttribute("style", fade(step === 3 && !r.s.named ? 0.3 : 1, rm));
        r.tag.setAttribute("style", fade(step === 4 ? 1 : 0, rm));
      }
      for (const s of streams) {
        s.el.setAttribute("stroke", step === 3 && s.s.named ? ACCENT : INK);
        s.el.setAttribute("style", fade(step === 2 ? 0 : step === 3 ? (s.s.named ? 0.9 : 0.1) : step === 1 ? 0.3 : 0.5, rm));
      }
      for (const p of places) {
        const rev = p.n >= 2;
        p.c.setAttribute("fill", rev ? "var(--accent-soft)" : "var(--surface)");
        p.c.setAttribute("stroke", step === 1 && rev ? ACCENT : INK);
        p.c.setAttribute("stroke-width", step === 1 && rev ? 3 : 1.5);
        p.g.setAttribute("style", fade(step === 2 ? 0 : step === 1 && !rev ? 0.4 : 1, rm));
      }
      intake.setAttribute("style", fade(step === 2 ? 1 : 0, rm));
      mapTitle.textContent = step === 2 ? "New images, scans only" : "Places on the map";
      const w = 528 / k;
      segs2.forEach((s, i) => {
        s.r.setAttribute("x", 16 + i * w);
        s.r.setAttribute("width", w);
        s.r.setAttribute("style", fade(i < k ? 1 : 0, rm));
        s.t.setAttribute("x", 16 + i * w + w / 2);
        s.t.textContent = i < k ? `capture ${i + 1}` : "";
      });
      const pairs = (k * (k - 1)) / 2;
      readout.textContent = `${k} capture${k > 1 ? "s" : ""}, ${1200 / k} frames each, ${pairs ? `${pairs} pair${pairs > 1 ? "s" : ""} across time` : "no pair across time"}`;
      svg.setAttribute("aria-label", `Capture sources, step ${step + 1}. ${sourcesFigure.steps[step]} Showing ${metric} ratings. One place cut into ${k} captures.`);
    }
    compose(root, svg, [metricBox, capSlider], "Ratings, intake and the 1,200 frame budget are teaching numbers.");
    drawChips();
    update();
    return {
      setStep(i) {
        st.step = clampStep(i, sourcesFigure.steps.length);
        const metric = [null, "revisit", null, "pose", "pose", "revisit"][st.step];
        if (metric && metric !== st.metric) { st.metric = metric; drawChips(); }
        update();
      },
    };
  },
};

// ---------- figure 2: pseudo ground truth ----------

const PGT = { X0: 70, X1: 530, YT: 215, YB: 400, XMAX: 30, YMAX: 48, RAW_CM: 20, METHODS: [["A", 3, "square"], ["B", 10, "circle"]] };

const pseudoFigure = {
  lesson: "c-pseudo-gt",
  title: "Label error caps measurable accuracy",
  caption: "**Illustrative** errors in centimeters. The chart assumes independent errors that add in quadrature, so a method can never score better than the labels it is scored against.",
  steps: [
    "Pseudo ground truth is produced by a chain of stages. Each stage adds its own error.",
    "Labels carry error, so a benchmark scored against them cannot see differences smaller than that error.",
    "An example budget: 0.20 m raw drift, 0.05 m after bundle adjustment, 0.05 m alignment, about 0.07 m in the end.",
    "Niantic says mapping poses can come from VIO, SLAM or structure from motion. It does not say how Vega's labels were made.",
    "Keep every stage's output, grade each image gold, silver or bronze and store its sigma.",
    "Structure from motion only poses images it can match, so hard night images drop out and the labels look better than they are.",
  ],
  mount(root, { reducedMotion: rm }) {
    const st = { step: 0, ba: 5, reg: 5 };
    const svg = svgRoot("");
    const boxes = [
      { t: ["Raw VIO", "trace"], x: 16 }, { t: ["Bundle", "adjustment"], x: 156 },
      { t: ["Cross capture", "alignment"], x: 296 }, { t: ["Pseudo", "ground truth"], x: 436 },
    ].map((b) => {
      const rect = h("rect", { x: b.x, y: 24, width: 108, height: 122, rx: 6, fill: "var(--surface)" });
      const ring = h("circle", { cx: b.x + 54, cy: 84, fill: "var(--accent-soft)", stroke: ACCENT, "stroke-width": 1.5 });
      const dot = h("circle", { cx: b.x + 54, cy: 84, r: 2.5, fill: INK });
      const val = txt(b.x + 54, 122, "", { size: 16, weight: 600, anchor: "middle" });
      const note = txt(b.x + 54, 139, "", { size: 14, fill: MUTED, anchor: "middle" });
      return { ...b, rect, ring, val, note, g: h("g", {}, rect, lines(b.x + 54, 42, b.t, { anchor: "middle", weight: 600 }), ring, dot, val, note) };
    });
    const arrows = [124, 264, 404].map((x) => h("line", { x1: x + 2, x2: x + 30, y1: 84, y2: 84, stroke: MUTED, "stroke-width": 1.5, "marker-end": "url(#c-pgt-arrow)" }));
    // step 5 row: images SfM could pose
    const dropped = h("g", {}, txt(16, 176, "Images SfM could pose", { fill: MUTED }),
      Array.from({ length: 10 }, (_, i) => h("rect", {
        x: 196 + i * 14, y: 166, width: 10, height: 10, fill: i < 7 ? INK : "none", stroke: INK, "stroke-dasharray": i < 7 ? null : "2 2",
      })), txt(344, 176, "3 night images missing"));
    // chart
    const { X0, X1, YT, YB, XMAX, YMAX } = PGT;
    const xs = (c) => X0 + (c / XMAX) * (X1 - X0);
    const ys = (c) => YB - (c / YMAX) * (YB - YT);
    const curve = h("polyline", { fill: "none", stroke: ACCENT, "stroke-width": 2.5 });
    const floor = h("line", { x1: X0, x2: X1, stroke: INK, "stroke-dasharray": "2 3" });
    const markers = PGT.METHODS.map(([name, v, shape]) => {
      const m = shape === "square" ? h("rect", { width: 10, height: 10, fill: INK }) : h("circle", { r: 5.5, fill: "var(--surface)", stroke: INK, "stroke-width": 2 });
      return { name, v, shape, m, t: txt(0, 0, name, { weight: 600 }) };
    });
    const out = Array.from({ length: 3 }, () => txt(16, 0, "", { size: 14 }));
    const chart = h("g", {},
      txt(X0, 206, "Measured error = sqrt(true error² + label error²)", { size: 14, fill: MUTED }),
      h("line", { x1: X0, x2: X1, y1: YB, y2: YB, stroke: MUTED }), h("line", { x1: X0, x2: X0, y1: YT, y2: YB, stroke: MUTED }),
      [0, 10, 20, 30].map((c) => txt(xs(c), YB + 16, String(c), { size: 14, anchor: "middle", fill: MUTED })),
      [0, 10, 20, 30, 40].map((c) => txt(X0 - 6, ys(c) + 4, String(c), { size: 14, anchor: "end", fill: MUTED })),
      txt((X0 + X1) / 2, YB + 34, "True error of a method (cm)", { size: 14, anchor: "middle", fill: MUTED }),
      h("text", { x: 16, y: (YT + YB) / 2, "font-size": 14, fill: MUTED, "text-anchor": "middle", transform: `rotate(-90 16 ${(YT + YB) / 2})`, text: "Scored (cm)" }),
      h("line", { x1: xs(0), y1: ys(0), x2: xs(30), y2: ys(30), stroke: MUTED, "stroke-dasharray": "5 4" }),
      null,
      floor, curve, markers.map((k) => [k.m, k.t]));
    put(svg, arrowDefs("c-pgt-arrow"), arrows, boxes.map((b) => b.g), dropped, chart, out);

    const baField = slider("c-pgt-ba", "Noise after bundle adjustment", { min: 1, max: 30, step: 1, value: st.ba }, (v) => { st.ba = v; update(); }, (v) => `${v} cm`);
    const regField = slider("c-pgt-reg", "Noise from alignment", { min: 0, max: 20, step: 1, value: st.reg }, (v) => { st.reg = v; update(); }, (v) => `${v} cm`);

    const focus = [[0, 1, 2, 3], [3], [0, 1, 2, 3], [0, 1], [3], [1]];
    function update() {
      const { step, ba, reg } = st;
      const sigma = labelSigma(ba, reg);
      const vals = [PGT.RAW_CM, ba, reg, sigma];
      const notes = ["drifts", "per capture", "per place", step >= 4 ? `grade ${grade(sigma)}` : "label error"];
      const ringR = (cm) => Math.max(3, Math.min(22, cm));
      boxes.forEach((b, i) => {
        b.val.textContent = `±${vals[i].toFixed(i === 3 ? 1 : 0)} cm`;
        b.note.textContent = notes[i];
        b.ring.setAttribute("r", ringR(vals[i]));
        const on = focus[step].includes(i) && step !== 0;
        b.rect.setAttribute("stroke", on ? ACCENT : LINE);
        b.rect.setAttribute("stroke-width", on ? 2 : 1);
      });
      dropped.setAttribute("style", fade(step === 5 ? 1 : 0, rm));
      curve.setAttribute("points", Array.from({ length: XMAX_STEPS }, (_, c) => `${xs(c)},${ys(measuredError(c, sigma))}`).join(" "));
      floor.setAttribute("y1", ys(sigma));
      floor.setAttribute("y2", ys(sigma));
      markers.forEach((k, i) => {
        const y = ys(measuredError(k.v, sigma));
        const x = xs(k.v);
        if (k.shape === "square") { k.m.setAttribute("x", x - 5); k.m.setAttribute("y", y - 5); } else { k.m.setAttribute("cx", x); k.m.setAttribute("cy", y); }
        k.t.setAttribute("x", x + 9);
        k.t.setAttribute("y", y - 8);
        out[i].setAttribute("y", 456 + i * 18);
        out[i].textContent = `${k.name}: true error ${k.v} cm, scored ${measuredError(k.v, sigma).toFixed(1)} cm`;
      });
      out[2].setAttribute("y", 492);
      out[2].textContent = `Dashed: perfect labels. Dotted: label error ${sigma.toFixed(1)} cm`;
      svg.setAttribute("aria-label", `Pseudo ground truth, step ${step + 1}. Label error ${sigma.toFixed(1)} cm, graded ${grade(sigma)}. A method with 3 cm true error scores ${measuredError(3, sigma).toFixed(1)} cm.`);
    }
    compose(root, svg, [baField, regField], "Stage errors and grade cutoffs are teaching numbers.");
    update();
    return {
      setStep(i) {
        st.step = clampStep(i, pseudoFigure.steps.length);
        if (st.step === 2) { setSlider(baField, 5); setSlider(regField, 5); }
        update();
      },
    };
  },
};
const XMAX_STEPS = PGT.XMAX + 1;

// ---------- figure 3: co-registration ----------

const O = [216, 213];
const K = 17; // pixels per meter
const px = ([x, y]) => [O[0] + K * x, O[1] + K * y];
const WRONG_SHIFT = [-1.5, 1.0]; // exaggerated so the offset can be seen

function alignment(mode, k) {
  if (mode === "raw") return { s: 1, theta: 0, tx: 0, ty: 0 };
  const T = fitSimilarity2(COREG.landmarksB.slice(0, k), COREG.landmarksA.slice(0, k));
  return mode === "wrong" ? { ...T, tx: T.tx + WRONG_SHIFT[0], ty: T.ty + WRONG_SHIFT[1] } : T;
}

const coregFigure = {
  lesson: "c-co-registration",
  title: "One transform puts two scans in one frame",
  caption: "**Illustrative** scene in meters. Capture B is a rotated, rescaled copy of the place with measurement noise. A fitted similarity pulls it back onto capture A.",
  steps: [
    "Each capture is reconstructed in its own frame, so two scans of one place do not line up.",
    "A query from the later scan needs a pose in the first scan's frame, or there is no label across time.",
    "Matches between the scans give shared 3D points. More points, well spread, pin the transform down.",
    "Map-free aligns the scans, then runs joint bundle adjustment. One similarity maps capture B into capture A.",
    "Check the residual on every point and keep a hand checked subset. A good fit leaves a small, unbiased residual.",
    "A wrong alignment is not noise. It shifts every label by the same offset, and the model learns the offset.",
  ],
  mount(root, { reducedMotion: rm }) {
    const st = { step: 0, k: 6, mode: "raw" };
    const svg = svgRoot("", 490);
    const { landmarksA: LA, landmarksB: LB, pathA, pathB } = COREG;
    const pts = (a) => a.map((p) => px(p).join(",")).join(" ");
    const cross = (x, y, color) => [h("line", { x1: x - 8, x2: x + 8, y1: y, y2: y, stroke: color, "stroke-width": 1.5 }), h("line", { x1: x, x2: x, y1: y - 8, y2: y + 8, stroke: color, "stroke-width": 1.5 })];
    const q = px(pathB[6]);
    const bGroup = h("g", { style: `transform-origin:0 0;${moves(rm)}` },
      h("polyline", { points: pts(pathB), fill: "none", stroke: ACCENT, "stroke-width": 2, "stroke-dasharray": "6 4" }),
      cross(O[0], O[1], ACCENT),
      LB.map((p) => { const [x, y] = px(p); return h("rect", { x: x - 4.5, y: y - 4.5, width: 9, height: 9, fill: "var(--surface)", stroke: ACCENT, "stroke-width": 2 }); }),
      h("polygon", { points: `${q[0]},${q[1] - 8} ${q[0] + 7},${q[1] + 6} ${q[0] - 7},${q[1] + 6}`, fill: ACCENT }));
    const links = LA.map((_, i) => h("line", { stroke: MUTED, "stroke-dasharray": "3 3", "stroke-width": 1.5 }));
    const resid = LA.map(() => h("line", { stroke: "var(--bad)", "stroke-width": 2.5 }));
    const qLabel = h("g", {}, lines(q[0] + 24, q[1] - 26, ["query from B:", "pose in A's frame?"], { size: 14, anchor: "end" }));
    const r1 = txt(16, 440, "", { size: 14, weight: 600 }), r2 = txt(16, 460, "", { size: 14 }), r3 = txt(16, 480, "", { size: 14, fill: MUTED });
    put(svg, 
      h("circle", { cx: 24, cy: 30, r: 4.5, fill: INK }), txt(34, 34, "Capture A, solid", { size: 14 }),
      h("rect", { x: 164, y: 25.5, width: 9, height: 9, fill: "var(--surface)", stroke: ACCENT, "stroke-width": 2 }), txt(180, 34, "Capture B, dashed", { size: 14 }),
      h("polyline", { points: pts(pathA), fill: "none", stroke: INK, "stroke-width": 2, opacity: 0.6 }), cross(O[0], O[1], INK),
      LA.map((p) => { const [x, y] = px(p); return h("circle", { cx: x, cy: y, r: 4.5, fill: INK }); }),
      links, bGroup, resid, qLabel, r1, r2, r3);

    const modeBox = h("div");
    const drawChips = () => put(modeBox, chips("Alignment", [["raw", "Own frames"], ["good", "Fit to shared points"], ["wrong", "Fooled by repeats"]], st.mode,
      (v) => { st.mode = v; update(); }));
    const kField = slider("c-coreg-k", "Shared points used", { min: 2, max: 8, step: 1, value: st.k }, (v) => { st.k = v; update(); });

    function update() {
      const { step, k, mode } = st;
      const T = alignment(mode, k);
      const m = simToMatrix(T, O, K).map((v) => v.toFixed(5)).join(",");
      bGroup.setAttribute("style", `transform-origin:0 0;transform:matrix(${m});${moves(rm)}`);
      links.forEach((l, i) => {
        const a = px(LA[i]), b = px(LB[i]);
        l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
        l.setAttribute("style", fade(step >= 2 && mode === "raw" && i < k ? 1 : 0, rm));
      });
      resid.forEach((l, i) => {
        const a = px(LA[i]), b = px(applySim2(T, LB[i]));
        l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
        l.setAttribute("style", fade(step >= 4 && mode !== "raw" ? 1 : 0, rm));
      });
      qLabel.setAttribute("style", fade(step === 1 && mode === "raw" ? 1 : 0, rm));
      const res = rmsResidual(T, LB, LA), off = meanOffset(T, LB, LA);
      r1.textContent = `Residual over all 8 points: ${res.toFixed(2)} m`;
      r2.textContent = `Offset shared by every point: ${off.toFixed(2)} m`;
      r3.textContent = mode === "raw" ? "No transform yet: each capture keeps its own frame."
        : `Fitted from ${k} points: scale ${T.s.toFixed(2)}, rotation ${((T.theta * 180) / Math.PI).toFixed(1)}°`;
      svg.setAttribute("aria-label", `Co registration, step ${step + 1}. Mode ${mode}, ${k} shared points, residual ${res.toFixed(2)} meters, shared offset ${off.toFixed(2)} meters.`);
    }
    compose(root, svg, [modeBox, kField], "Positions, noise and the wrong shift are teaching numbers.");
    drawChips();
    update();
    return {
      setStep(i) {
        st.step = clampStep(i, coregFigure.steps.length);
        const mode = st.step <= 2 ? "raw" : st.step === 5 ? "wrong" : "good";
        if (mode !== st.mode) { st.mode = mode; drawChips(); }
        update();
      },
    };
  },
};

// ---------- figure 4: metric scale and gravity ----------

const MS = { RAW_SCALE: 0.6, RAW_TILT: 12, BASE: [50, 240], XMIN: 0.25, XMAX: 4, BINS: 36, TOL: 0.05 };
const SCALES = scaleSamples();
const SCALE_BINS = {
  metric: logHistogram(SCALES.metric, MS.XMIN, MS.XMAX, MS.BINS),
  arbitrary: logHistogram(SCALES.arbitrary, MS.XMIN, MS.XMAX, MS.BINS),
};

const metricFigure = {
  lesson: "c-metric-scale",
  title: "Scale and gravity must survive every stage",
  caption: "**Illustrative.** The raw model is 40 percent too small and leans 12 degrees. Rotate it to gravity and scale it until the model door matches the known 2 m door.",
  steps: [
    "A raw reconstruction has no units and no down direction. It must be rotated to gravity and scaled to meters.",
    "Scale error multiplies distance: 3 percent at 20 m is 0.6 m of pose error for every query.",
    "A single image cannot tell a 1.5 m statue from a 2 m one. Wrong by 33 percent, a camera 3 m away is off by about 1 m.",
    "Niantic says Vega's outputs are metric, so the training labels must be in meters too.",
    "Audit scale: fit it per capture, histogram it and hold out captures outside a tolerance.",
    "Mixing captures of unknown scale blurs the learned sense of size, and the images still look right.",
  ],
  mount(root, { reducedMotion: rm }) {
    const st = { step: 0, corr: 0, applied: 1, dist: 20 };
    const svg = svgRoot("", 470);
    const [bx, by] = MS.BASE;
    const model = h("g", { style: `transform-origin:${bx}px ${by}px;${moves(rm)}` },
      h("line", { x1: bx - 20, x2: bx + 430, y1: by, y2: by, stroke: INK, "stroke-width": 2 }),
      h("rect", { x: bx, y: by - 170, width: 200, height: 170, fill: "var(--surface)", stroke: INK, "stroke-width": 2 }),
      h("rect", { x: bx + 30, y: by - 120, width: 60, height: 120, fill: "var(--accent-soft)", stroke: ACCENT, "stroke-width": 2 }),
      h("rect", { x: bx + 120, y: by - 120, width: 50, height: 50, fill: "none", stroke: INK }));
    const dim = (x, hh, label) => h("g", {}, h("line", { x1: x, x2: x, y1: by - hh, y2: by, stroke: ACCENT, "stroke-width": 2 }),
      h("line", { x1: x - 6, x2: x + 6, y1: by - hh, y2: by - hh, stroke: ACCENT, "stroke-width": 2 }), txt(x, by - hh - 8, label, { anchor: "middle", size: 14 }));
    const statue = h("g", {}, dim(410, 90, "1.5 m?"), dim(460, 120, "2 m?"));
    const doorTarget = h("rect", { x: bx + 30, y: by - 120, width: 60, height: 120, fill: "none", stroke: INK, "stroke-dasharray": "4 3", "stroke-width": 1.5 });
    const doorOut = txt(16, 284, "", { size: 14, weight: 600 }), tiltOut = txt(16, 302, "", { size: 14 });
    // bottom panels
    const [PX0, PX1, PYT, PYB] = [70, 530, 358, 424];
    const errLine = h("line", { stroke: ACCENT, "stroke-width": 2.5 }), errDot = h("circle", { r: 5, fill: INK });
    const errOut = txt(PX0 + 8, PYT + 14, "", { size: 14, weight: 600 });
    const xd = (d) => PX0 + (d / 30) * (PX1 - PX0);
    const yE = (e) => PYB - (Math.min(e, 12) / 12) * (PYB - PYT);
    const errPanel = h("g", {}, txt(PX0, 346, "Pose error from scale error", { fill: MUTED }),
      h("line", { x1: PX0, x2: PX1, y1: PYB, y2: PYB, stroke: MUTED }), h("line", { x1: PX0, x2: PX0, y1: PYT, y2: PYB, stroke: MUTED }),
      [0, 10, 20, 30].map((d) => txt(xd(d), PYB + 16, String(d), { size: 14, anchor: "middle", fill: MUTED })),
      [0, 6, 12].map((e) => txt(PX0 - 6, yE(e) + 4, String(e), { size: 14, anchor: "end", fill: MUTED })),
      txt((PX0 + PX1) / 2, PYB + 34, "Distance from map origin (m), error axis capped at 12 m", { size: 14, anchor: "middle", fill: MUTED }),
      errLine, errDot, errOut);
    const peak = Math.max(...SCALE_BINS.metric.map((c, i) => c + SCALE_BINS.arbitrary[i]));
    const bw = (PX1 - PX0) / MS.BINS;
    const xl = (v) => PX0 + ((Math.log(v) - Math.log(MS.XMIN)) / (Math.log(MS.XMAX) - Math.log(MS.XMIN))) * (PX1 - PX0);
    const unit = (PYB - PYT - 8) / peak;
    const arbBars = SCALE_BINS.arbitrary.map((a, i) => {
      const m = SCALE_BINS.metric[i];
      return a ? h("rect", { x: PX0 + i * bw + 1, y: PYB - (m + a) * unit, width: bw - 2, height: a * unit, fill: "var(--accent-soft)", stroke: ACCENT, "stroke-dasharray": "3 2" }) : null;
    });
    const arbLegend = h("g", {}, h("rect", { x: PX1 - 190, y: 334, width: 12, height: 12, fill: "var(--accent-soft)", stroke: ACCENT, "stroke-dasharray": "3 2" }), txt(PX1 - 172, 346, "SfM only, scale unknown"));
    const arbitraryLayer = h("g", {}, arbBars, arbLegend);
    const histPanel = h("g", {}, txt(PX0, 346, "Fitted scale of each capture", { fill: MUTED }),
      h("rect", { x: xl(1 - MS.TOL), y: PYT, width: xl(1 + MS.TOL) - xl(1 - MS.TOL), height: PYB - PYT, fill: "var(--accent-soft)" }),
      SCALE_BINS.metric.map((m, i) => (m ? h("rect", { x: PX0 + i * bw + 1, y: PYB - m * unit, width: bw - 2, height: m * unit, fill: INK }) : null)),
      h("line", { x1: PX0, x2: PX1, y1: PYB, y2: PYB, stroke: MUTED }),
      [0.25, 0.5, 1, 2, 4].map((v) => txt(xl(v), PYB + 16, String(v), { size: 14, anchor: "middle", fill: MUTED })),
      txt((PX0 + PX1) / 2, PYB + 34, "Fitted scale, log axis. Shaded band: 5 percent tolerance", { size: 14, anchor: "middle", fill: MUTED }),
      arbitraryLayer);
    put(svg, 
      h("line", { x1: 10, x2: 540, y1: by, y2: by, stroke: LINE, "stroke-dasharray": "2 3" }),
      doorTarget, h("g", { "clip-path": "url(#c-ms-clip)" }, model), statue,
      h("line", { x1: 520, x2: 520, y1: 50, y2: 120, stroke: MUTED, "stroke-width": 2, "marker-end": "url(#c-ms-arrow)" }),
      txt(520, 138, "gravity", { size: 14, anchor: "middle", fill: MUTED }),
      arrowDefs("c-ms-arrow"), h("defs", {}, h("clipPath", { id: "c-ms-clip" }, h("rect", { x: 0, y: 0, width: 560, height: by + 10 }))), doorOut, tiltOut, errPanel, histPanel);

    const tiltField = slider("c-ms-tilt", "Rotate to gravity", { min: 0, max: 24, step: 0.5, value: st.corr }, (v) => { st.corr = v; update(); }, (v) => `${v}°`);
    const scaleField = slider("c-ms-scale", "Scale applied", { min: 0.8, max: 2.4, step: 0.001, value: st.applied }, (v) => { st.applied = v; update(); }, (v) => `× ${v.toFixed(2)}`);
    const distField = slider("c-ms-dist", "Query distance", { min: 1, max: 30, step: 1, value: st.dist }, (v) => { st.dist = v; update(); }, (v) => `${v} m`);

    function update() {
      const { step, corr, applied, dist } = st;
      const m = MS.RAW_SCALE * applied;
      const tilt = MS.RAW_TILT - corr;
      const err = Math.abs(m - 1);
      const e = poseErrorFromScale(err, dist);
      model.setAttribute("style", `transform-origin:${bx}px ${by}px;transform:rotate(${tilt}deg) scale(${m});${moves(rm)}`);
      doorOut.textContent = `Model door reads ${(2 * m).toFixed(2)} m, known door 2.00 m`;
      tiltOut.textContent = `Leaning ${Math.abs(tilt).toFixed(1)}° off gravity`;
      statue.setAttribute("style", fade(step === 2 ? 1 : 0, rm));
      errPanel.setAttribute("style", fade(step <= 3 ? 1 : 0, rm));
      histPanel.setAttribute("style", fade(step >= 4 ? 1 : 0, rm));
      arbitraryLayer.setAttribute("style", fade(step >= 5 ? 1 : 0, rm));
      const dEnd = err > 0 ? Math.min(30, 12 / err) : 30;
      errLine.setAttribute("x1", xd(0)); errLine.setAttribute("y1", yE(0));
      errLine.setAttribute("x2", xd(dEnd)); errLine.setAttribute("y2", yE(err * dEnd));
      errDot.setAttribute("cx", xd(dist)); errDot.setAttribute("cy", yE(e));
      errOut.textContent = `Scale error ${(err * 100).toFixed(1)}%, ${dist} m away: ${e.toFixed(2)} m`;
      svg.setAttribute("aria-label", `Metric scale and gravity, step ${step + 1}. Model door ${(2 * m).toFixed(2)} meters against a known 2 meters, leaning ${Math.abs(tilt).toFixed(1)} degrees. Scale error ${(err * 100).toFixed(1)} percent gives ${e.toFixed(2)} meters at ${dist} meters.`);
    }
    compose(root, svg, [tiltField, scaleField, distField], "Raw scale, tilt, histogram and tolerance are teaching numbers.");
    update();
    return {
      setStep(i) {
        st.step = clampStep(i, metricFigure.steps.length);
        const [c, a, d] = [[0, 1, 20], [12, 1.617, 20], [12, 2.222, 3], [12, 1 / MS.RAW_SCALE, 20], [12, 1 / MS.RAW_SCALE, 20], [12, 1 / MS.RAW_SCALE, 20]][st.step];
        setSlider(tiltField, c); setSlider(scaleField, a); setSlider(distField, d);
      },
    };
  },
};

// ---------- figure 5: quality and privacy funnel ----------

const FUN = { TOTAL: dataBudget().totalImages, X0: 190, W: 354 };

const qualityFigure = {
  lesson: "c-quality-privacy",
  title: "Clean at ingestion, tag the hard images",
  caption: "**Illustrative** counts from the lab's 300 million image default. The shares of faces, duplicates and blurry frames are made up. Move the recall slider and switch what happens to hard frames.",
  steps: [
    "Three kinds of cleaning: anonymize faces and plates, drop duplicate frames, and score quality.",
    "A face left in training data is cheap to prevent at ingestion and costly to fix later.",
    "At 99 percent recall, 10 percent of 300 million images showing a face still leaves 300,000 unblurred.",
    "Reported: Niantic blurs faces and license plates in scans. Vega maps store only information unique to a place.",
    "Anonymize first, then dedupe, then score. Tag blurry or dark frames instead of deleting them.",
    "Blurred pixels are one channel. Consent, location and purpose matter too.",
  ],
  mount(root, { reducedMotion: rm }) {
    const st = { step: 0, recall: 99, del: false };
    const svg = svgRoot("", 490);
    const names = ["Captured", "Anonymized at ingestion", "Deduplicated", "Quality scored"];
    const rows = names.map((n, i) => {
      const y = 40 + i * 74;
      const bar = h("rect", { x: FUN.X0, y: y + 10, height: 22, rx: 3, fill: i === 1 ? "var(--accent-soft)" : "var(--surface)", stroke: i === 1 ? ACCENT : INK, "stroke-width": 1.5 });
      const count = txt(544, y, "", { anchor: "end", weight: 600 });
      const note = txt(16, y + 48, "", { size: 14, fill: MUTED });
      return { bar, count, note, g: h("g", {}, txt(16, y, n, { weight: 600 }), count, h("rect", { x: FUN.X0, y: y + 10, width: FUN.W, height: 22, rx: 3, fill: "none", stroke: LINE, "stroke-dasharray": "2 3" }), bar, note) };
    });
    // faces gauge (steps 0 to 4)
    const blurred = h("rect", { x: 16, y: 360, height: 26, fill: INK });
    const missed = h("rect", { y: 360, width: 3, height: 26, fill: "var(--bad)" });
    const gauge = h("g", {}, txt(16, 344, "Images that show a face", { weight: 600 }),
      h("rect", { x: 16, y: 360, width: 528, height: 26, fill: "none", stroke: INK }), blurred, missed);
    const gaugeOut = lines(16, 412, ["", ""], { size: 14, gap: 22 });
    const gaugeGroup = h("g", {}, gauge, gaugeOut);
    // beyond pixels (step 5)
    const beyond = h("g", {}, txt(16, 344, "Privacy is more than pixels", { weight: 600 }),
      [["Pixels", "faces and plates", "blurred"], ["Consent", "scanning is", "optional"], ["Location", "strip EXIF,", "private sites"], ["Purpose", "use limited to", "what was agreed"]].map(([t, a, b], i) => {
        const x = 16 + i * 136;
        return h("g", {}, h("rect", { x, y: 360, width: 128, height: 92, rx: 6, fill: "var(--surface)", stroke: i === 0 ? ACCENT : INK, "stroke-width": i === 0 ? 2 : 1, "stroke-dasharray": i === 0 ? null : "4 3" }),
          txt(x + 64, 382, t, { anchor: "middle", weight: 600 }), txt(x + 64, 405, a, { anchor: "middle" }), txt(x + 64, 424, b, { anchor: "middle" }));
      }), txt(16, 480, "A detector covers only the first box.", { fill: MUTED }));
    put(svg, rows.map((r) => r.g), gaugeGroup, beyond);

    const recallField = slider("c-qp-recall", "Face detector recall", { min: 90, max: 99.9, step: 0.1, value: st.recall }, (v) => { st.recall = v; update(); }, (v) => `${v.toFixed(1)}%`);
    const policyBox = h("div");
    const drawChips = () => put(policyBox, chips("Blurry and dark frames", [[false, "Tag them"], [true, "Delete them"]], st.del, (v) => { st.del = v; update(); }));
    function update() {
      const { step, recall, del } = st;
      const f = funnel({ total: FUN.TOTAL, recall: recall / 100, deleteFlagged: del });
      const counts = [f.captured, f.anonymized, f.deduped, f.scored];
      const notes = [
        "Illustrative: the lab default of 300 M images",
        `${fmtCount(f.missedFaces)} images still show a face`,
        "Frames of a stationary phone and repeated uploads (20%)",
        del ? `${fmtCount(f.hardLost)} hard but correctly posed frames deleted` : `${fmtCount(f.flagged)} blurry or dark frames tagged and kept for the sampler`,
      ];
      rows.forEach((r, i) => {
        r.bar.setAttribute("width", Math.max(2, (counts[i] / FUN.TOTAL) * FUN.W));
        r.count.textContent = fmtCount(counts[i]);
        r.note.textContent = notes[i];
      });
      const share = f.missedFaces / f.facesTotal;
      blurred.setAttribute("width", 528 * (1 - share));
      missed.setAttribute("x", 16 + 528 * (1 - share));
      missed.setAttribute("width", Math.max(3, 528 * share));
      gaugeOut[0].textContent = `${fmtCount(f.facesTotal)} of ${fmtCount(f.captured)} images show a face (10%)`;
      gaugeOut[1].textContent = `Recall ${recall.toFixed(1)}% leaves ${fmtCount(f.missedFaces)} unblurred (red)`;
      gaugeGroup.setAttribute("style", fade(step === 5 ? 0 : 1, rm));
      beyond.setAttribute("style", fade(step === 5 ? 1 : 0, rm));
      svg.setAttribute("aria-label", `Cleaning funnel, step ${step + 1}. ${fmtCount(f.captured)} images captured, ${fmtCount(f.scored)} after cleaning. Recall ${recall.toFixed(1)} percent leaves ${fmtCount(f.missedFaces)} images with a visible face. Blurry and dark frames are ${del ? "deleted" : "tagged"}.`);
    }
    compose(root, svg, [recallField, policyBox], "Shares and counts are teaching numbers.");
    drawChips();
    update();
    return {
      setStep(i) {
        st.step = clampStep(i, qualityFigure.steps.length);
        if (st.step === 4 && st.del) { st.del = false; drawChips(); }
        update();
      },
    };
  },
};

// ---------- figure 6: splits ----------

const GRID = { cols: 10, rows: 7, size: 48, x0: 40, y0: 36 };
const BENCH = new Set(["1:1", "5:3", "7:5", "3:5"]);
const SPLIT_MODE = ["none", "region", "place", "place", "place", "random"];
const HASH_CELL = "3:2";

const splitsFigure = {
  lesson: "c-splits",
  title: "Split by place, not by image",
  caption: "**Illustrative** grid of 70 places with 6 images each. Circles are training images, squares are test images, and a dashed red outline marks a place that sits in both splits.",
  steps: [
    "A place is one physical spot with many images. Splitting should keep each place whole.",
    "A split by geography keeps whole regions out of training, so a validation score predicts deployment.",
    "A hash of the place id assigns each place to a split. A place never moves when new data arrives.",
    "Places of every public benchmark are dropped from training. Niantic does not say how Vega's splits were built.",
    "The split comes from the place key and a salt alone, so no list is stored and nothing reshuffles.",
    "A random image split puts neighboring frames on both sides. The score measures memorization.",
  ],
  mount(root, { reducedMotion: rm }) {
    const st = { step: 0, mode: "none", frac: 0.2 };
    const places = makePlaces(GRID.cols, GRID.rows);
    const svg = svgRoot("", 496);
    const cells = places.map((p) => {
      const x = GRID.x0 + p.col * GRID.size, y = GRID.y0 + p.row * GRID.size;
      const rect = h("rect", { x: x + 1, y: y + 1, width: GRID.size - 2, height: GRID.size - 2, rx: 3 });
      const dots = h("g");
      const tag = BENCH.has(p.id) ? txt(x + 5, y + 13, "B", { weight: 600 }) : null;
      return { p, x, y, rect, dots, tag, g: h("g", {}, rect, dots, tag) };
    });
    const bar = h("rect", { x: 16, y: 434, height: 12, fill: "var(--bad)" });
    const l1 = txt(16, 424, "", { size: 14, weight: 600 }), l2 = txt(16, 466, "", { size: 14 }), l3 = txt(16, 486, "", { size: 14, fill: MUTED });
    const legend = h("g", {},
      h("circle", { cx: 48, cy: 392, r: 4, fill: INK }), txt(58, 397, "train image"),
      h("rect", { x: 160, y: 388, width: 8, height: 8, fill: ACCENT }), txt(174, 397, "test image"),
      h("rect", { x: 270, y: 386, width: 16, height: 12, rx: 2, fill: "none", stroke: "var(--bad)", "stroke-dasharray": "3 2", "stroke-width": 1.5 }), txt(292, 397, "place in both splits"));
    put(svg, cells.map((c) => c.g), legend, h("rect", { x: 16, y: 434, width: 528, height: 12, fill: "none", stroke: LINE }), bar, l1, l2, l3);

    const modeBox = h("div");
    const drawChips = () => put(modeBox, chips("Split strategy", [["random", "Random by image"], ["place", "Hash by place"], ["region", "By region"]], st.mode,
      (v) => { st.mode = v; update(); }));
    const fracField = slider("c-split-frac", "Test share", { min: 5, max: 40, step: 5, value: st.frac * 100 }, (v) => { st.frac = v / 100; update(); }, (v) => `${v}%`);

    function update() {
      const { step, mode, frac } = st;
      const none = mode === "none";
      const assign = none ? null : assignSplit(mode, places, frac);
      const bench = step === 3 && mode === "place";
      let leak = null;
      cells.forEach((c, i) => {
        const both = assign && assign[i].includes("train") && assign[i].includes("test");
        const hot = step === 4 && c.p.id === HASH_CELL;
        const lit = step === 0 && c.p.id === "4:3";
        c.rect.setAttribute("fill", BENCH.has(c.p.id) && bench ? "var(--accent-soft)" : "var(--surface)");
        c.rect.setAttribute("stroke", both ? "var(--bad)" : hot || lit ? ACCENT : LINE);
        c.rect.setAttribute("stroke-width", both || hot || lit ? 2 : 1);
        if (both) c.rect.setAttribute("stroke-dasharray", "3 2");
        else c.rect.removeAttribute("stroke-dasharray");
        c.tag?.setAttribute("style", fade(bench ? 1 : 0, rm));
        put(c.dots, Array.from({ length: c.p.n }, (_, j) => {
          const cx = c.x + GRID.size / 2 + ((j % 3) - 1) * 12, cy = c.y + GRID.size / 2 + (Math.floor(j / 3) - 0.5) * 14 + 3;
          const s = assign?.[i][j];
          if (s === "test") return h("rect", { x: cx - 4, y: cy - 4, width: 8, height: 8, fill: ACCENT });
          if (s === "train" && BENCH.has(c.p.id) && bench) return h("circle", { cx, cy, r: 4, fill: "none", stroke: MUTED, "stroke-dasharray": "2 2" });
          return h("circle", { cx, cy, r: 4, fill: s ? INK : "none", stroke: INK, "stroke-width": 1.5 });
        }));
      });
      if (assign) leak = leakage(places, assign);
      bar.setAttribute("width", leak ? 528 * (leak.leakPct / 100) : 0);
      l1.textContent = leak ? `Test images that share a place with training: ${leak.leakPct.toFixed(0)}%` : "Pick a strategy to see how much of the test set leaks";
      l2.textContent = leak ? `Test images with a training place next door: ${leak.neighborPct.toFixed(0)}%` : "";
      l3.textContent = step === 4 ? `Place ${HASH_CELL} hashes to u = ${hash01(`v1:${HASH_CELL}`).toFixed(3)} with salt v1, so it lands in ${hash01(`v1:${HASH_CELL}`) < frac ? "test" : "train"}`
        : bench ? `${BENCH.size} benchmark places (B) are left out of training` : step === 0 ? "The highlighted square is one place with six images" : "";
      svg.setAttribute("aria-label", `Data splits, step ${step + 1}. Strategy ${mode}, test share ${Math.round(frac * 100)} percent.${leak ? ` ${leak.leakPct.toFixed(0)} percent of test images share a place with training.` : ""}`);
    }
    compose(root, svg, [modeBox, fracField], "The grid, counts and benchmark cells are teaching numbers.");
    drawChips();
    update();
    return {
      setStep(i) {
        st.step = clampStep(i, splitsFigure.steps.length);
        st.mode = SPLIT_MODE[st.step];
        drawChips();
        update();
      },
    };
  },
};

export default [sourcesFigure, pseudoFigure, coregFigure, metricFigure, qualityFigure, splitsFigure];
