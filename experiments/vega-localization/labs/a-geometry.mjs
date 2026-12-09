// Chapter A labs: "RANSAC on toy correspondences" and "Same image, two worlds" (scale ambiguity).
// Pure functions first (Node-testable), UI after. No DOM access at import time.

// ---------- seeded randomness ----------

/** mulberry32: small deterministic PRNG. Returns a function giving floats in [0, 1). */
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

/** Standard normal sample by Box-Muller. */
function gauss(rng) {
  const u = 1 - rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

// ---------- 2D rigid transform: the toy "pose" ----------

/** Apply a model {theta, tx, ty} (radians, scene units) to a point [x, y]. */
export function applyModel(m, [x, y]) {
  const c = Math.cos(m.theta);
  const s = Math.sin(m.theta);
  return [c * x - s * y + m.tx, s * x + c * y + m.ty];
}

/**
 * Closed-form least squares rigid fit (2D Kabsch) of dst ~ R src + t.
 * Needs at least two distinct source points; returns null when the sample is degenerate.
 */
export function fitRigid2D(src, dst) {
  const n = src.length;
  if (n < 2 || dst.length !== n) return null;
  let sx = 0, sy = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    sx += src[i][0]; sy += src[i][1]; dx += dst[i][0]; dy += dst[i][1];
  }
  sx /= n; sy /= n; dx /= n; dy /= n;
  let dot = 0, cross = 0;
  for (let i = 0; i < n; i++) {
    const ax = src[i][0] - sx, ay = src[i][1] - sy;
    const bx = dst[i][0] - dx, by = dst[i][1] - dy;
    dot += ax * bx + ay * by;
    cross += ax * by - ay * bx;
  }
  if (Math.hypot(dot, cross) < 1e-12) return null;
  const theta = Math.atan2(cross, dot);
  const c = Math.cos(theta), s = Math.sin(theta);
  return { theta, tx: dx - (c * sx - s * sy), ty: dy - (s * sx + c * sy) };
}

/** Euclidean distance between the model's prediction for src and the observed dst. */
export function residual(m, src, dst) {
  const [px, py] = applyModel(m, src);
  return Math.hypot(px - dst[0], py - dst[1]);
}

/** Rotation error in degrees (wrapped to [0, 180]) and translation error in scene units. */
export function modelError(est, truth) {
  let d = ((est.theta - truth.theta) * 180) / Math.PI;
  d = ((((d + 180) % 360) + 360) % 360) - 180;
  return { rotDeg: Math.abs(d), trans: Math.hypot(est.tx - truth.tx, est.ty - truth.ty) };
}

// ---------- scene generation ----------

/**
 * n correspondences src -> dst under a true rigid model plus Gaussian noise.
 * Exactly round(n * outlierRatio) of them get a random dst (a wrong match).
 */
export function makeScene({ seed = 1, n = 60, outlierRatio = 0.4, noise = 0.01, theta = 0.5, tx = 0.3, ty = -0.2 } = {}) {
  if (!(outlierRatio >= 0 && outlierRatio <= 1)) throw new RangeError("outlierRatio must be in [0, 1]");
  const rng = mulberry32(seed);
  const truth = { theta, tx, ty };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const bad = new Set(order.slice(0, Math.round(n * outlierRatio)));
  const src = [], dst = [], isOutlier = [];
  for (let i = 0; i < n; i++) {
    const p = [rng() * 2 - 1, rng() * 2 - 1];
    const [qx, qy] = applyModel(truth, p);
    src.push(p);
    isOutlier.push(bad.has(i));
    dst.push(bad.has(i) ? [rng() * 3 - 1.5, rng() * 3 - 1.5] : [qx + noise * gauss(rng), qy + noise * gauss(rng)]);
  }
  return { src, dst, isOutlier, truth };
}

// ---------- RANSAC ----------

/**
 * Iterations needed so that, with probability p, at least one minimal sample of size s is all inliers
 * when the inlier ratio is w: N = log(1 - p) / log(1 - w^s). Fischler and Bolles 1981.
 */
export function ransacIterations(p, w, s) {
  if (!(p > 0 && p < 1)) throw new RangeError("p must be in (0, 1)");
  if (!(w >= 0 && w <= 1)) throw new RangeError("w must be in [0, 1]");
  if (!(Number.isInteger(s) && s >= 1)) throw new RangeError("s must be a positive integer");
  const q = Math.pow(w, s);
  if (q >= 1) return 1;
  if (q <= 0) return Infinity;
  return Math.ceil(Math.log(1 - p) / Math.log(1 - q));
}

/** Probability that n iterations of sample size s contain at least one all-inlier sample. */
export function successProbability(w, s, n) {
  return 1 - Math.pow(1 - Math.pow(w, s), n);
}

/**
 * RANSAC for the 2D rigid model. Minimal sample is 2 correspondences.
 * Returns the best model refit on its inliers, the inlier mask and the iteration that found the best consensus.
 */
export function ransac(scene, { iterations = 50, threshold = 0.05, seed = 7 } = {}) {
  const { src, dst } = scene;
  const n = src.length;
  const rng = mulberry32(seed);
  let bestCount = -1, bestMask = null, bestModel = null, bestAt = -1;
  for (let it = 0; it < iterations && n >= 2; it++) {
    const i = Math.floor(rng() * n);
    let j = Math.floor(rng() * (n - 1));
    if (j >= i) j++;
    const m = fitRigid2D([src[i], src[j]], [dst[i], dst[j]]);
    if (!m) continue;
    const mask = src.map((p, k) => residual(m, p, dst[k]) < threshold);
    const count = mask.reduce((a, b) => a + (b ? 1 : 0), 0);
    if (count > bestCount) { bestCount = count; bestMask = mask; bestModel = m; bestAt = it; }
  }
  if (!bestModel) return { model: null, inliers: src.map(() => false), inlierCount: 0, bestAt: -1 };
  // Refit on the consensus set, then re-score once so the reported mask matches the reported model.
  const idx = bestMask.flatMap((b, k) => (b ? [k] : []));
  const refit = idx.length >= 2 ? fitRigid2D(idx.map((k) => src[k]), idx.map((k) => dst[k])) : null;
  const model = refit ?? bestModel;
  const inliers = src.map((p, k) => residual(model, p, dst[k]) < threshold);
  return { model, inliers, inlierCount: inliers.filter(Boolean).length, bestAt };
}

// ---------- scale ambiguity toy ----------

/** Pinhole camera looking down +z at yaw (radians about y), centered at c. Returns pixel [u, v] or null behind the camera. */
export function projectPoint(X, cam, { f = 500, cx = 160, cy = 120 } = {}) {
  const x = X[0] - cam.c[0], y = X[1] - cam.c[1], z = X[2] - cam.c[2];
  const cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw);
  const xc = cs * x - sn * z, zc = sn * x + cs * z;
  if (zc <= 1e-9) return null;
  return [f * (xc / zc) + cx, f * (y / zc) + cy];
}

/** Scale a whole world: every point and every camera center is multiplied by s. Orientation does not change. */
export function scaleWorld(points, cams, s) {
  return { points: points.map((p) => p.map((v) => v * s)), cams: cams.map((c) => ({ ...c, c: c.c.map((v) => v * s) })) };
}

/** Pixels of every point in every camera, as an array per camera. */
export function renderViews(points, cams, intr) {
  return cams.map((cam) => points.map((p) => projectPoint(p, cam, intr)));
}

/** Largest pixel difference between two renders of the same shape. Infinity if visibility differs. */
export function maxPixelDiff(a, b) {
  let m = 0;
  for (let v = 0; v < a.length; v++) {
    for (let i = 0; i < a[v].length; i++) {
      const p = a[v][i], q = b[v][i];
      if (!p || !q) { if (p !== q) return Infinity; continue; }
      m = Math.max(m, Math.hypot(p[0] - q[0], p[1] - q[1]));
    }
  }
  return m;
}

/** Unit direction between two camera centers: all that two-view geometry can recover about the translation. */
export function unitBaseline(c1, c2) {
  const d = [c2[0] - c1[0], c2[1] - c1[1], c2[2] - c1[2]];
  const n = Math.hypot(...d);
  if (n === 0) throw new RangeError("cameras coincide: no baseline");
  return d.map((v) => v / n);
}

/** Metric translation from the unit direction and one known distance between the two views. */
export function metricTranslation(unit, knownBaselineM) {
  return unit.map((v) => v * knownBaselineM);
}

/** Monocular depth from a size prior: Z = f * H / h. A wrong prior H scales the answer by the same ratio. */
export function depthFromSize(focalPx, heightM, pixelHeight) {
  if (!(pixelHeight > 0)) throw new RangeError("pixelHeight must be positive");
  return (focalPx * heightM) / pixelHeight;
}

// ---------- UI ----------

const SVG_TAGS = new Set(["svg", "g", "line", "circle", "rect", "polygon", "text", "path"]);

function h(tag, props = {}, ...kids) {
  const node = SVG_TAGS.has(tag) ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.setAttribute("class", v);
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}

// replaceChildren stringifies arrays and null, so flatten first.
function put(node, ...kids) { node.replaceChildren(...kids.flat().filter(Boolean)); }

function slider(id, label, { min, max, step, value }, onInput, fmt) {
  const out = h("span", { class: "small muted", id: `${id}-v`, text: fmt(value) });
  const input = h("input", { id, type: "range", min, max, step, value });
  input.addEventListener("input", () => { out.textContent = fmt(Number(input.value)); onInput(Number(input.value)); });
  return h("div", { class: "field" }, h("label", { for: id, text: label }), input, out);
}

const ransacLab = {
  id: "a-ransac",
  title: "RANSAC: find the pose when most matches are wrong",
  blurb: "A toy 2D version of PnP-RANSAC. Each dot pair is a correspondence; outliers are wrong matches. Raise the outlier ratio, then see how many iterations it takes to still find the true transform.",
  mount(root) {
    let outlier = 0.5, threshold = 0.05, iterations = 30, seed = 3;

    const svg = h("svg", { viewBox: "-1.7 -1.7 3.4 3.4", role: "img", "aria-label": "Correspondences with inliers green, outliers red, the true model as a dashed square and the estimated model as a solid square", style: "width:100%;height:auto;max-height:70vh;display:block;margin:0 auto;color:var(--ink)" });
    const out = h("div", { class: "lab-out", "aria-live": "polite" });

    const controls = h("div", { class: "lab-controls" },
      slider("a-ransac-outlier", "Outlier ratio (share of wrong matches)", { min: 0, max: 0.9, step: 0.05, value: outlier }, (v) => { outlier = v; render(); }, (v) => `${Math.round(v * 100)} percent`),
      slider("a-ransac-threshold", "Inlier threshold (scene units)", { min: 0.01, max: 0.2, step: 0.01, value: threshold }, (v) => { threshold = v; render(); }, (v) => v.toFixed(2)),
      slider("a-ransac-iters", "RANSAC iterations", { min: 1, max: 200, step: 1, value: iterations }, (v) => { iterations = v; render(); }, (v) => String(v)),
      h("button", { type: "button", class: "chip", onclick: () => { seed++; render(); } }, "New random scene"));

    root.append(h("div", { class: "lab" }, controls, h("div", { class: "lab-stack" }, svg, out)));

    function square(m, dash, color) {
      const pts = [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]].map((p) => applyModel(m, p));
      return h("polygon", { points: pts.map((p) => p.join(",")).join(" "), style: `fill:none;stroke:${color};stroke-width:0.025${dash ? ";stroke-dasharray:0.08 0.06" : ""}` });
    }

    function render() {
      const scene = makeScene({ seed, outlierRatio: outlier });
      const r = ransac(scene, { iterations, threshold, seed: seed + 100 });
      const trueInliers = scene.isOutlier.filter((o) => !o).length;
      const w = trueInliers / scene.src.length;
      const need = ransacIterations(0.99, w, 2);
      const prob = successProbability(w, 2, iterations);
      put(svg,
        h("line", { x1: -1.6, y1: 0, x2: 1.6, y2: 0, style: "stroke:var(--line);stroke-width:0.01" }),
        h("line", { x1: 0, y1: -1.6, x2: 0, y2: 1.6, style: "stroke:var(--line);stroke-width:0.01" }),
        scene.dst.map((d, i) => {
          const ok = r.inliers[i];
          // inliers: filled circle; outliers: X mark, so the two differ by shape and not only color
          if (ok) return h("circle", { cx: d[0], cy: d[1], r: 0.035, style: "fill:var(--good)" });
          const k = 0.04;
          return h("path", { d: `M${d[0] - k} ${d[1] - k}L${d[0] + k} ${d[1] + k}M${d[0] - k} ${d[1] + k}L${d[0] + k} ${d[1] - k}`, style: "stroke:var(--bad);stroke-width:0.018;fill:none" });
        }),
        r.model ? square(r.model, false, "var(--accent)") : null,
        square(scene.truth, true, "currentColor"),
      );
      const err = r.model ? modelError(r.model, scene.truth) : null;
      const stat = (label, value) => h("div", { class: "stat" }, h("span", { class: "stat-label", text: label }), h("span", { class: "stat-value", text: value }));
      put(out,
        h("div", { class: "lab-row" },
          stat("Inliers found", `${r.inlierCount} of ${scene.src.length}`),
          stat("Truly correct matches", String(trueInliers)),
          stat("Rotation error", err ? `${err.rotDeg.toFixed(2)} deg` : "no model"),
          stat("Translation error", err ? err.trans.toFixed(3) : "no model")),
        h("div", { class: "stat" },
          h("span", { class: "stat-label", text: `Chance one of ${iterations} samples was all inliers` }),
          h("div", { class: "bar-track", role: "img", "aria-label": `${(prob * 100).toFixed(1)} percent` }, h("div", { class: "bar-fill", style: `width:${(prob * 100).toFixed(1)}%` })),
          h("span", { class: "stat-value", text: `${(prob * 100).toFixed(1)} percent` })),
        h("p", { class: "small" },
          "To be 99 percent sure of one clean 2-point sample at this inlier ratio you need N = log(1 - 0.99) / log(1 - w^2) = ",
          h("strong", { text: Number.isFinite(need) ? String(need) : "infinite" }), " iterations. Real PnP needs 3 or 4 points per sample, so the number grows much faster."),
        h("p", { class: "note" },
          h("span", { class: "tag-ev", "data-label": "Illustrative", text: "Illustrative" }), " ",
          "Synthetic 2D rigid transform with 60 matches and noise of 0.01. Dashed square is the true transform, solid is the estimate. Circles are matches the fit accepted as inliers; X marks are rejected as outliers. A real localizer fits a 6-DoF pose to 2D-3D matches."),
      );
    }
    render();
  },
};

export const scaleLab = {
  id: "a-scale",
  title: "Same image, two worlds",
  blurb: "Multiply the whole scene and the camera motion by s. The pixels do not change. Only a known distance, a metric map or a size prior can tell the two worlds apart.",
  mount(root) {
    const POINTS = [[-1, 0, 5], [1, 0, 5], [0, -1.2, 6], [-1.5, 0.5, 7], [2, 0.3, 8]];
    const CAMS = [{ c: [0, 0, 0], yaw: 0 }, { c: [0.8, 0, 0.1], yaw: -0.08 }];
    const BASE_M = 0.8;
    let s = 1, known = false;

    const topdown = h("svg", { viewBox: "-8 -1 16 26", preserveAspectRatio: "xMidYMid meet", role: "img", "aria-label": "Top-down view of the scene and two camera positions at the chosen scale", style: "width:100%;max-width:300px;height:auto;display:block;color:var(--ink);flex:1 1 220px" });
    const image = h("svg", { viewBox: "0 0 320 240", role: "img", "aria-label": "The image from the first camera, identical at every scale", style: "width:100%;max-width:320px;height:auto;display:block;color:var(--ink);border:1px solid var(--line);flex:1 1 220px" });
    const out = h("div", { class: "lab-out", "aria-live": "polite" });

    const knownBtn = h("button", { type: "button", class: "node", "aria-pressed": "false", onclick: () => { known = !known; render(); } }, "I know the distance between the two photos");
    root.append(h("div", { class: "lab" },
      h("div", { class: "lab-controls" },
        slider("a-scale-s", "World scale s", { min: 0.25, max: 3, step: 0.05, value: s }, (v) => { s = v; render(); }, (v) => `${v.toFixed(2)} x`),
        knownBtn),
      h("div", { class: "lab-row" }, topdown, image),
      out));

    const base = renderViews(POINTS, CAMS, {});

    function render() {
      const w = scaleWorld(POINTS, CAMS, s);
      const px = renderViews(w.points, w.cams, {});
      const diff = maxPixelDiff(base, px);
      const unit = unitBaseline(w.cams[0].c, w.cams[1].c);
      const trueBase = Math.hypot(...w.cams[1].c.map((v, i) => v - w.cams[0].c[i]));
      const metric = metricTranslation(unit, BASE_M);
      knownBtn.setAttribute("aria-pressed", String(known));
      knownBtn.classList.toggle("is-on", known);

      put(topdown,
        w.points.map((p) => h("circle", { cx: p[0], cy: p[2], r: 0.18, style: "fill:var(--accent)" })),
        w.cams.map((c) => h("rect", { x: c.c[0] - 0.18, y: c.c[2] - 0.18, width: 0.36, height: 0.36, style: "fill:currentColor" })),
        h("text", { x: -7.6, y: 24.4, style: "font-size:0.9px;fill:var(--muted)", text: "top view, 1 unit = 1 m" }),
      );
      put(image,
        px[0].map((p) => (p ? h("circle", { cx: p[0], cy: p[1], r: 6, style: "fill:var(--accent)" }) : null)),
        px[1].map((p) => (p ? h("circle", { cx: p[0], cy: p[1], r: 6, style: "fill:none;stroke:currentColor;stroke-width:1.5" }) : null)),
      );
      const stat = (label, value) => h("div", { class: "stat" }, h("span", { class: "stat-label", text: label }), h("span", { class: "stat-value", text: value }));
      put(out,
        h("div", { class: "lab-row" },
          stat("Nearest object", `${Math.min(...w.points.map((p) => p[2])).toFixed(2)} m`),
          stat("Distance between photos", `${trueBase.toFixed(2)} m`),
          stat("Largest pixel change vs s = 1", `${diff.toFixed(6)} px`)),
        h("p", { class: "small", text: `Two-view geometry recovers only the direction of motion: (${unit.map((v) => v.toFixed(3)).join(", ")}). It is the same at every scale.` }),
        known
          ? h("p", { class: "small", text: `With a known distance of ${BASE_M} m, translation is ${metric.map((v) => v.toFixed(2)).join(", ")} m. That fixes the scale of the whole map, so the world you see is the s = 1 world.` })
          : h("p", { class: "small muted", text: "Switch on the known distance to see scale come back." }),
        h("p", { class: "note" },
          h("span", { class: "tag-ev", "data-label": "Illustrative", text: "Illustrative" }), " ",
          "Toy scene with 5 points, a 500 px focal length and a 0.8 m baseline at s = 1. Filled dots are photo 1, rings are photo 2."),
      );
    }
    render();
  },
};

export default ransacLab;
