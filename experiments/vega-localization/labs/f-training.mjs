// Chapter F lab: robust losses on a toy regression with outliers.
// Pure functions first (Node-testable), UI after. No DOM access at import time.
// All data is synthetic and seeded. It is a teaching toy, not Vega data.

export const LOSSES = ["l2", "l1", "huber", "gm"];
export const LOSS_LABEL = { l2: "L2 (squared)", l1: "L1 (absolute)", huber: "Huber", gm: "Geman-McClure" };
const EPS = 1e-6;

/** Small seeded PRNG (mulberry32): same seed, same stream. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rand) {
  const u = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

export const TRUTH = { a: 1.5, b: 2 }; // line y = a x + b; in 1D mode only b is estimated

/**
 * Seeded toy data. dim 1: n scalar samples of a constant b (x is only a display jitter).
 * dim 2: n points near the line y = a x + b, x uniform on [0, 1].
 * Inliers get Gaussian noise. Outliers are shifted one way by 3 to 8 units: a one-sided
 * contamination that biases a mean, which is the case robust losses exist for.
 */
export function makeData({ dim = 2, n = 60, outlierFrac = 0.3, noise = 0.3, seed = 1 } = {}) {
  if (dim !== 1 && dim !== 2) throw new RangeError("dim must be 1 or 2");
  if (!Number.isInteger(n) || n < 3) throw new RangeError("n must be an integer of 3 or more");
  if (!(outlierFrac >= 0 && outlierFrac <= 1)) throw new RangeError("outlierFrac must be in [0, 1]");
  if (!(noise >= 0)) throw new RangeError("noise must be 0 or more");
  const rand = rng(seed);
  const nOut = Math.round(outlierFrac * n);
  const flags = Array.from({ length: n }, (_, i) => i < nOut);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [flags[i], flags[j]] = [flags[j], flags[i]];
  }
  return flags.map((outlier) => {
    const x = rand();
    const truth = dim === 1 ? TRUTH.b : TRUTH.a * x + TRUTH.b;
    const y = truth + noise * gauss(rand) + (outlier ? 3 + 5 * rand() : 0);
    return { x, y, outlier };
  });
}

/** IRLS weight w(r) = psi(r) / r for each loss. scale is the kernel width c (L2 and L1 ignore it). */
export function weight(loss, r, scale) {
  const a = Math.abs(r);
  switch (loss) {
    case "l2": return 1;
    case "l1": return 1 / Math.max(a, EPS);
    case "huber": return a <= scale ? 1 : scale / a;
    // rho = r^2 / (r^2 + c^2); psi/r is proportional to c^2 / (r^2 + c^2)^2
    case "gm": return (scale * scale) / ((r * r + scale * scale) ** 2);
    default: throw new RangeError(`unknown loss: ${loss}`);
  }
}

/** The loss value itself, for plotting kernels and checking the fit is a minimum. */
export function rho(loss, r, scale) {
  const a = Math.abs(r);
  switch (loss) {
    case "l2": return 0.5 * r * r;
    case "l1": return a;
    case "huber": return a <= scale ? 0.5 * r * r : scale * (a - 0.5 * scale);
    case "gm": return (r * r) / (r * r + scale * scale);
    default: throw new RangeError(`unknown loss: ${loss}`);
  }
}

// Weighted least squares for y = a x + b (dim 2) or y = b (dim 1).
function wls(pts, w, dim) {
  let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < pts.length; i++) {
    const { x, y } = pts[i];
    sw += w[i]; sx += w[i] * x; sy += w[i] * y; sxx += w[i] * x * x; sxy += w[i] * x * y;
  }
  if (dim === 1) return { a: 0, b: sy / sw };
  const det = sw * sxx - sx * sx;
  if (Math.abs(det) < 1e-12) return { a: 0, b: sy / sw };
  return { a: (sw * sxy - sx * sy) / det, b: (sxx * sy - sx * sxy) / det };
}

/**
 * Iteratively reweighted least squares: repeat { residuals -> weights -> weighted LS }.
 * Starts from `init` or from plain least squares. Returns the fit, iteration count and weights.
 */
export function irls(pts, { dim = 2, loss = "l2", scale = 1, iters = 100, init } = {}) {
  if (!Array.isArray(pts) || pts.length < 3) throw new RangeError("need at least 3 points");
  if (!(scale > 0)) throw new RangeError("scale must be above 0");
  let fit = init ?? wls(pts, pts.map(() => 1), dim);
  let w = pts.map(() => 1);
  let used = 0;
  const steps = loss === "l2" ? 1 : iters;
  for (; used < steps; used++) {
    w = pts.map((p) => weight(loss, p.y - (fit.a * p.x + fit.b), scale));
    const next = wls(pts, w, dim);
    const moved = Math.abs(next.a - fit.a) + Math.abs(next.b - fit.b);
    fit = next;
    if (moved < 1e-10) { used++; break; }
  }
  return { fit, iters: used, weights: w };
}

/** Error of a fit against the truth: |b error| in 1D, RMS gap between the lines over x in [0, 1] in 2D. */
export function fitError(fit, dim = 2) {
  const db = fit.b - TRUTH.b;
  if (dim === 1) return Math.abs(db);
  const da = fit.a - TRUTH.a;
  return Math.sqrt(da * da / 3 + da * db + db * db);
}

/**
 * Fit all four losses on one seeded dataset. L2 starts from least squares. The others start
 * from the L1 fit, because Geman-McClure is non-convex and a least-squares start sits in the outliers.
 */
export function compare({ dim = 2, n = 60, outlierFrac = 0.3, noise = 0.3, scale = 1, seed = 1 } = {}) {
  const data = makeData({ dim, n, outlierFrac, noise, seed });
  const l1 = irls(data, { dim, loss: "l1", scale });
  const fits = {};
  for (const loss of LOSSES) {
    const r = loss === "l2" ? irls(data, { dim, loss, scale }) : loss === "l1" ? l1 : irls(data, { dim, loss, scale, init: l1.fit });
    fits[loss] = { fit: r.fit, iters: r.iters, error: fitError(r.fit, dim) };
  }
  return { data, fits };
}

/** Mean error per loss over several seeds, for each outlier fraction. */
export function errorTable({ dim = 2, n = 60, fracs = [0, 0.1, 0.3, 0.5], noise = 0.3, scale = 1, seeds = 20 } = {}) {
  return fracs.map((outlierFrac) => {
    const sum = Object.fromEntries(LOSSES.map((l) => [l, 0]));
    for (let s = 1; s <= seeds; s++) {
      const { fits } = compare({ dim, n, outlierFrac, noise, scale, seed: s });
      for (const l of LOSSES) sum[l] += fits[l].error;
    }
    return { outlierFrac, ...Object.fromEntries(LOSSES.map((l) => [l, sum[l] / seeds])) };
  });
}

// ---------- UI ----------

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid);
  return el;
}

const SVGNS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const kid of kids.flat()) if (kid != null) el.append(kid);
  return el;
}

const STYLE = {
  l2: { color: "var(--bad)", dash: "" },
  l1: { color: "var(--accent)", dash: "6 3" },
  huber: { color: "var(--good)", dash: "2 3" },
  gm: { color: "var(--ink)", dash: "10 3 2 3" },
};

function plot(result, dim) {
  const W = 560, H = 300, P = 34;
  const ys = result.data.map((p) => p.y);
  const lo = Math.min(0, ...ys) - 0.3, hi = Math.max(...ys) + 0.3;
  const X = (x) => P + x * (W - 2 * P);
  const Y = (y) => H - P - ((y - lo) / (hi - lo)) * (H - 2 * P);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Scatter of ${result.data.length} points with one fitted ${dim === 1 ? "level" : "line"} per loss`, width: "100%", style: "max-width:640px;color:var(--ink)" });
  svg.append(s("line", { x1: P, y1: H - P, x2: W - P, y2: H - P, stroke: "var(--line)" }), s("line", { x1: P, y1: P, x2: P, y2: H - P, stroke: "var(--line)" }));
  svg.append(s("line", { x1: X(0), y1: Y(TRUTH.b), x2: X(1), y2: Y(dim === 1 ? TRUTH.b : TRUTH.a + TRUTH.b), stroke: "var(--muted)", "stroke-width": 1, "stroke-dasharray": "1 4" }));
  for (const p of result.data)
    svg.append(p.outlier
      ? s("circle", { cx: X(p.x), cy: Y(p.y), r: 3.2, fill: "none", stroke: "var(--muted)", "stroke-width": 1.2 })
      : s("circle", { cx: X(p.x), cy: Y(p.y), r: 2.6, fill: "currentColor", opacity: 0.7 }));
  for (const l of LOSSES) {
    const f = result.fits[l].fit;
    svg.append(s("line", { x1: X(0), y1: Y(f.b), x2: X(1), y2: Y(f.a + f.b), stroke: STYLE[l].color, "stroke-width": 2.2, ...(STYLE[l].dash ? { "stroke-dasharray": STYLE[l].dash } : {}) }));
  }
  svg.append(s("text", { x: P, y: 14, fill: "var(--muted)", "font-size": 11 }, document.createTextNode("filled = inlier, hollow = outlier, dotted = truth")));
  return svg;
}

export default {
  id: "f-robust-loss",
  title: "Robust loss: why L2 chases the outliers",
  blurb: "Fit a level (1D) or a line (2D) to seeded data with a fraction of one-sided outliers, under L2, L1, Huber and Geman-McClure, all solved by iteratively reweighted least squares. Push the outlier fraction up and watch which fits stay put.",
  mount(root) {
    let dim = 2, seed = 7;
    const frac = h("input", { id: "f-rl-frac", type: "range", min: "0", max: "60", step: "1", value: "30" });
    const scale = h("input", { id: "f-rl-scale", type: "range", min: "0.2", max: "3", step: "0.1", value: "1" });
    const fracOut = h("span", { class: "small muted" });
    const scaleOut = h("span", { class: "small muted" });
    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const view = h("div", { class: "lab-stack" });
    const dimBtns = {};
    for (const d of [1, 2]) {
      dimBtns[d] = h("button", { type: "button", class: "node", "aria-pressed": String(d === dim), onclick: () => { dim = d; render(); } }, d === 1 ? "1D: estimate a level" : "2D: fit a line");
    }
    const resample = h("button", { type: "button", class: "node", onclick: () => { seed += 1; render(); } }, "Resample data");

    function render() {
      const f = Number(frac.value) / 100, c = Number(scale.value);
      fracOut.textContent = `${Math.round(f * 100)}% outliers`;
      scaleOut.textContent = `scale ${c.toFixed(1)} (noise sigma is 0.3)`;
      for (const d of [1, 2]) dimBtns[d].setAttribute("aria-pressed", String(d === dim));
      const res = compare({ dim, n: 60, outlierFrac: f, noise: 0.3, scale: c, seed });
      const worst = Math.max(...LOSSES.map((l) => res.fits[l].error), 1e-9);
      const rows = LOSSES.map((l) => {
        const r = res.fits[l];
        const fitText = dim === 1 ? `level ${r.fit.b.toFixed(2)}` : `slope ${r.fit.a.toFixed(2)}, intercept ${r.fit.b.toFixed(2)}`;
        return h("tr", {},
          h("td", {}, h("span", { style: `color:${STYLE[l].color};font-weight:600`, text: LOSS_LABEL[l] })),
          h("td", { text: fitText }),
          h("td", { text: r.error.toFixed(3) }),
          h("td", {}, h("div", { class: "bar-track" }, h("div", { class: "bar-fill", style: `width:${Math.min(100, (r.error / worst) * 100)}%` }))));
      });
      const tbl = h("table", {}, h("thead", {}, h("tr", {}, ["Loss", "Fit", "Error vs truth", ""].map((t) => h("th", { text: t })))), h("tbody", {}, rows));
      const best = LOSSES.reduce((a, b) => (res.fits[a].error <= res.fits[b].error ? a : b));
      const summary = h("p", {},
        h("span", { class: "tag-ev", "data-label": "Illustrative", text: "Illustrative" }),
        ` Synthetic data, seed ${seed}. Truth is ${dim === 1 ? "level 2.00" : "slope 1.50, intercept 2.00"}. Lowest error here: ${LOSS_LABEL[best]}.`);
      const tab = errorTable({ dim, fracs: [0, 0.1, 0.3, 0.5], scale: c, seeds: 20 });
      const sweep = h("table", {}, h("thead", {}, h("tr", {}, h("th", { text: "Outliers" }), LOSSES.map((l) => h("th", { text: LOSS_LABEL[l] })))),
        h("tbody", {}, tab.map((r) => h("tr", {}, h("td", { text: `${Math.round(r.outlierFrac * 100)}%` }), LOSSES.map((l) => h("td", { text: r[l].toFixed(2) }))))));
      view.replaceChildren(plot(res, dim), summary);
      out.replaceChildren(
        h("div", { class: "table-wrap", role: "region", "aria-label": "Fit and error per loss", tabindex: "0" }, tbl),
        h("p", { class: "small muted", text: "Mean error over 20 seeds at fixed outlier fractions (Illustrative toy data):" }),
        h("div", { class: "table-wrap", role: "region", "aria-label": "Mean error by outlier fraction", tabindex: "0" }, sweep),
        h("p", { class: "note small", text: "Geman-McClure is non-convex, so it starts from the L1 fit. Started from least squares it would settle on the outliers. This is why training recipes burn in with a soft kernel or a curriculum." }));
    }
    frac.addEventListener("input", render);
    scale.addEventListener("input", render);

    root.append(h("div", { class: "lab" },
      h("div", { class: "lab-controls" },
        h("div", { class: "field" }, h("label", { for: "f-rl-frac", text: "Outlier fraction" }), frac, fracOut),
        h("div", { class: "field" }, h("label", { for: "f-rl-scale", text: "Kernel scale (Huber k, Geman-McClure c)" }), scale, scaleOut),
        h("div", { class: "lab-row", role: "group", "aria-label": "Problem and data" }, dimBtns[1], dimBtns[2], resample)),
      view, out));
    render();
  },
};
