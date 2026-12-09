// Chapter H lab: confidence threshold -> accuracy of accepted, recall, abstain rate, ECE.
// Everything here is a seeded synthetic (Illustrative) set of localization attempts. No Vega data.
// Pure functions first (Node-testable), UI after. No DOM access at import time.

export const DIFFICULTIES = ["easy", "hard", "mixed"];

/** Small deterministic PRNG, returns floats in [0, 1). */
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

const sigmoid = (z) => 1 / (1 + Math.exp(-z));

function gauss(rng) {
  const u = Math.max(rng(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

// Illustrative scene model: logit of the true success probability is Gaussian per difficulty.
const SCENES = {
  easy: { mu: 3.0, sd: 1.1 },
  hard: { mu: 0.2, sd: 1.7 },
};
// The model is overconfident: reported logit = OVERCONF * true logit + noise.
const OVERCONF = 1.5;
const CONF_NOISE = 0.8;

/**
 * Seeded synthetic localization attempts.
 * Each attempt: { score in (0,1), correct: boolean, hard: boolean }.
 * "mixed" is a 50/50 mix of easy and hard scenes.
 */
export function generateAttempts({ n = 2000, seed = 7, difficulty = "mixed" } = {}) {
  if (!DIFFICULTIES.includes(difficulty)) throw new RangeError(`difficulty must be one of ${DIFFICULTIES.join(", ")}`);
  if (!Number.isInteger(n) || n < 1) throw new RangeError("n must be a positive integer");
  const rng = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const hard = difficulty === "hard" || (difficulty === "mixed" && rng() < 0.5);
    const { mu, sd } = hard ? SCENES.hard : SCENES.easy;
    const z = mu + sd * gauss(rng);
    const correct = rng() < sigmoid(z);
    const score = sigmoid(OVERCONF * z + CONF_NOISE * gauss(rng));
    out.push({ score, correct, hard });
  }
  return out;
}

/**
 * Accept every attempt with score >= threshold, abstain on the rest.
 * accuracyOfAccepted is null when nothing is accepted.
 */
export function metricsAt(attempts, threshold) {
  let accepted = 0;
  let correctAccepted = 0;
  let totalCorrect = 0;
  for (const a of attempts) {
    if (a.correct) totalCorrect++;
    if (a.score >= threshold) {
      accepted++;
      if (a.correct) correctAccepted++;
    }
  }
  const n = attempts.length;
  return {
    threshold,
    n,
    accepted,
    correctAccepted,
    wrongAccepted: accepted - correctAccepted,
    coverage: n ? accepted / n : 0,
    abstainRate: n ? 1 - accepted / n : 0,
    accuracyOfAccepted: accepted ? correctAccepted / accepted : null,
    recall: totalCorrect ? correctAccepted / totalCorrect : 0,
    successRate: n ? correctAccepted / n : 0,
  };
}

/** Metrics at `steps + 1` evenly spaced thresholds from 0 to 1 (inclusive). */
export function sweepThreshold(attempts, steps = 100) {
  return Array.from({ length: steps + 1 }, (_, i) => metricsAt(attempts, i / steps));
}

/** Lowest threshold whose accuracy of accepted reaches `target`; null if none does. */
export function thresholdForAccuracy(attempts, target, steps = 100) {
  for (const m of sweepThreshold(attempts, steps)) {
    if (m.accuracyOfAccepted !== null && m.accuracyOfAccepted >= target) return m.threshold;
  }
  return null;
}

/**
 * Expected calibration error with equal-width confidence bins.
 * ECE = sum over bins of (bin count / n) * |accuracy in bin - mean confidence in bin|.
 */
export function ece(attempts, bins = 10) {
  if (!Number.isInteger(bins) || bins < 1) throw new RangeError("bins must be a positive integer");
  const acc = Array.from({ length: bins }, (_, i) => ({ lo: i / bins, hi: (i + 1) / bins, count: 0, conf: 0, hits: 0 }));
  for (const a of attempts) {
    const b = Math.min(bins - 1, Math.floor(a.score * bins));
    acc[b].count++;
    acc[b].conf += a.score;
    if (a.correct) acc[b].hits++;
  }
  const n = attempts.length;
  let total = 0;
  const rows = acc.map((b) => {
    const meanConf = b.count ? b.conf / b.count : null;
    const accuracy = b.count ? b.hits / b.count : null;
    if (b.count) total += (b.count / n) * Math.abs(accuracy - meanConf);
    return { lo: b.lo, hi: b.hi, count: b.count, meanConf, accuracy };
  });
  return { ece: n ? total : 0, bins: rows };
}

// ---------- UI ----------

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid);
  return el;
}

const SVG_NS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const kid of kids.flat()) if (kid != null) el.append(kid);
  return el;
}

const RIGHT = { style: "text-align:right;font-variant-numeric:tabular-nums" };
const pct = (v) => (v === null ? "n/a" : `${(v * 100).toFixed(1)}%`);
const DIFF_LABEL = { easy: "Easy scenes", hard: "Hard scenes", mixed: "Mixed" };

export default {
  id: "h-calibration",
  title: "Confidence threshold: how much do you answer, and how right are you?",
  blurb: "Illustrative synthetic localization attempts with an overconfident model. Move the threshold to trade coverage for accuracy, and switch scene difficulty to see why one global threshold is a compromise.",
  mount(root) {
    let difficulty = "mixed";
    let threshold = 0.5;
    const attemptsBy = Object.fromEntries(DIFFICULTIES.map((d) => [d, generateAttempts({ n: 2000, seed: 7, difficulty: d })]));

    const thrId = "h-cal-threshold";
    const thrVal = h("span", { class: "small muted" });
    const thrInput = h("input", {
      id: thrId, type: "range", min: "0", max: "0.99", step: "0.01", value: String(threshold),
      oninput: (e) => { threshold = Number(e.target.value); render(); },
    });
    const diffBtns = new Map(DIFFICULTIES.map((d) => [d, h("button", {
      type: "button", class: "node", "aria-pressed": "false", id: `h-cal-diff-${d}`,
      onclick: () => { difficulty = d; render(); },
    }, DIFF_LABEL[d])]));
    const target = h("button", {
      type: "button", class: "chip",
      onclick: () => {
        const t = thresholdForAccuracy(attemptsBy[difficulty], 0.95);
        if (t === null) { note.textContent = "No threshold reaches 95% accuracy on this set. Switch to easier scenes."; return; }
        threshold = Math.min(t, 0.99); thrInput.value = String(threshold); render();
      },
    }, "Set threshold for 95% accuracy");
    const note = h("p", { class: "small muted", "aria-live": "polite" });

    const chart = h("div", { class: "lab-stack" });
    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const tableWrap = h("div", { class: "table-wrap" });

    root.append(
      h("div", { class: "lab-controls" },
        h("div", { class: "field" }, h("label", { for: thrId, text: "Accept a localization when confidence is at least" }), thrInput, thrVal),
        h("div", { class: "field" },
          h("span", { class: "small", id: "h-cal-diff-label", text: "Scene difficulty" }),
          h("div", { class: "lab-row", role: "group", "aria-labelledby": "h-cal-diff-label" }, [...diffBtns.values()]))),
      h("div", { class: "lab-row" }, target, note),
      out, chart, tableWrap,
    );

    function curveSvg(attempts, cur) {
      const W = 520, H = 320, L = 56, R = 20, T = 44, B = 52;
      const px = (cov) => L + cov * (W - L - R);
      const py = (acc) => T + (1 - acc) * (H - T - B);
      const pts = sweepThreshold(attempts, 100).filter((m) => m.accuracyOfAccepted !== null);
      const path = pts.map((m, i) => `${i ? "L" : "M"}${px(m.coverage).toFixed(1)} ${py(m.accuracyOfAccepted).toFixed(1)}`).join(" ");
      const base = metricsAt(attempts, 0).accuracyOfAccepted;
      const ticks = [0, 0.25, 0.5, 0.75, 1];
      return s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", width: "100%", style: "display:block;width:100%;height:auto", "aria-label": "Accuracy of accepted localizations against coverage" },
        s("title", {}, "Accuracy of accepted localizations against coverage"),
        ...ticks.flatMap((v) => [
          s("line", { x1: L, x2: W - R, y1: py(v), y2: py(v), stroke: "var(--line)", "stroke-width": 1 }),
          s("text", { x: L - 6, y: py(v) + 4, "text-anchor": "end", "font-size": 11, fill: "var(--muted)" }, `${v * 100}%`),
          s("text", { x: px(v), y: H - B + 16, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, `${v * 100}%`),
        ]),
        s("line", { x1: L, x2: W - R, y1: py(base), y2: py(base), stroke: "var(--muted)", "stroke-width": 1, "stroke-dasharray": "4 3" }),
        s("path", { d: path, fill: "none", stroke: "var(--accent)", "stroke-width": 2 }),
        cur.accuracyOfAccepted === null ? null
          : s("circle", { cx: px(cur.coverage), cy: py(cur.accuracyOfAccepted), r: 6, fill: "var(--ink)", stroke: "var(--accent)", "stroke-width": 2 }),
        s("text", { x: (L + W - R) / 2, y: H - 8, "text-anchor": "middle", "font-size": 12, fill: "currentColor" }, "Coverage (share of queries answered)"),
        s("text", { x: L, y: 20, "font-size": 12, fill: "currentColor" }, "Accuracy of answered"),
      );
    }

    function render() {
      for (const [d, b] of diffBtns) {
        b.setAttribute("aria-pressed", String(d === difficulty));
        b.classList.toggle("is-on", d === difficulty);
      }
      const attempts = attemptsBy[difficulty];
      const m = metricsAt(attempts, threshold);
      const e = ece(attempts, 10);
      thrVal.textContent = ` ${threshold.toFixed(2)}`;
      note.textContent = "";
      out.replaceChildren(
        h("div", { class: "lab-controls" },
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Accuracy of accepted" }), h("span", { class: "stat-value", text: pct(m.accuracyOfAccepted) })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Recall (correct answers kept)" }), h("span", { class: "stat-value", text: pct(m.recall) })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Abstain rate" }), h("span", { class: "stat-value", text: pct(m.abstainRate) })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "ECE, 10 bins" }), h("span", { class: "stat-value", text: pct(e.ece) }))),
        h("p", { class: "small" }, h("span", { class: "tag-ev", "data-label": "Illustrative", text: "Illustrative" }),
          ` ${m.n} synthetic attempts, seeded. ${m.accepted} accepted, of which ${m.wrongAccepted} are wrong. The model is built to be overconfident, so ECE is above zero.`),
      );
      chart.replaceChildren(curveSvg(attempts, m));
      tableWrap.replaceChildren(
        h("table", {},
          h("caption", { class: "small muted", text: "Reliability bins (Illustrative). A calibrated model has accuracy equal to mean confidence in every bin." }),
          h("thead", {}, h("tr", {}, ...["Confidence bin", "Attempts", "Mean confidence", "Actual accuracy"].map((t, i) => h("th", { scope: "col", text: t, ...(i ? RIGHT : {}) })))),
          h("tbody", {}, e.bins.map((b) => h("tr", {},
            h("td", { text: `${b.lo.toFixed(1)} to ${b.hi.toFixed(1)}` }),
            h("td", { text: String(b.count), ...RIGHT }),
            h("td", { text: pct(b.meanConf), ...RIGHT }),
            h("td", { text: pct(b.accuracy), ...RIGHT }))))),
      );
    }
    render();
  },
};
