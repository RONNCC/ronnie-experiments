// Chapter D figures: one scroll-driven figure per lesson. See figures/CONTRACT.md.
// Pure logic first (importable from Node, no DOM at import time), figures after. Every number the figures
// invent is Illustrative; the published numbers (FastForward band and feature counts, Niantic's Map-free
// medians) come from this chapter's sources.
import { h, put, slider, chips, evidence, clampStep } from "./ui.mjs";
import { FOV, RANGE, NEG_MAX_OVERLAP, DEFAULT_KNOBS, mulberry32, buildWorld, overlap, queryCoverage, sampleEpisode, wedgePoints } from "../labs/d-sampling.mjs";

export const labPlacement = { "d-episode-sampler": "d-curriculum" };

// ---------- pure logic ----------

let worldCache;
/** The same toy world the lab uses (seed 7, 24 places), built once. */
export const figureWorld = () => (worldCache ??= buildWorld({ seed: 7, places: 24, frames: 16 }));

/** The qualifying place with the largest object: 3 or more captures, a day and a night capture, and two captures at least minGapDays apart. */
export function pickPlace(world) {
  const gap = DEFAULT_KNOBS.minGapDays;
  const ok = world.places.filter((p) =>
    p.captures.length >= 3 && p.captures.some((c) => c.night) && p.captures.some((c) => !c.night) &&
    p.captures.some((c, i) => p.captures.some((d, j) => j !== i && Math.abs(c.t - d.t) >= gap)));
  return ok.reduce((best, p) => (p.radius > best.radius ? p : best), ok[0] ?? world.places[0]);
}

/** Scale and centre points into box {x, y, w, h}, same scale on both axes. Returns {k, x(wx), y(wy)}. */
export function fit(points, box, pad = 12) {
  if (!points.length) throw new RangeError("fit needs at least one point");
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((box.w - 2 * pad) / Math.max(x1 - x0, 1e-6), (box.h - 2 * pad) / Math.max(y1 - y0, 1e-6));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return { k, x: (x) => box.x + box.w / 2 + (x - cx) * k, y: (y) => box.y + box.h / 2 + (y - cy) * k };
}

/**
 * One episode in a given sampling mode, repeatable from `seed`.
 * across: map and query from different captures (the lab's positive episode). same: 5 map frames beside the query in one capture.
 * pair: one neighbouring frame, no map set. Returns {mode, map, query, overlaps, bestOverlap, gapDays, night}.
 */
export function episodeFor(place, mode, seed) {
  if (mode === "across") {
    const knobs = { ...DEFAULT_KNOBS, negativeFraction: 0, nightFraction: 0.4 };
    for (let i = 0; i < 40; i++) {
      const ep = sampleEpisode({ places: [place] }, knobs, mulberry32(seed + i * 7919));
      if (ep) return { mode, ...ep };
    }
    throw new RangeError("no across capture episode for this place");
  }
  if (mode !== "same" && mode !== "pair") throw new RangeError(`unknown mode ${mode}`);
  const rng = mulberry32(seed * 31 + 5);
  const cap = place.captures[Math.floor(rng() * place.captures.length)];
  const f = 2 + Math.floor(rng() * (cap.cams.length - 4));
  const query = cap.cams[f];
  const map = cap.cams
    .filter((c) => c !== query)
    .sort((a, b) => Math.abs(a.frame - f) - Math.abs(b.frame - f) || a.frame - b.frame)
    .slice(0, mode === "pair" ? 1 : 5);
  const overlaps = map.map((m) => overlap(query, m, place));
  return { mode, kind: "positive", map, query, overlaps, bestOverlap: Math.max(...overlaps), gapDays: 0, night: cap.night, underfilled: false };
}

/** Same as the lab's visibleMask but without the facing test: what a view cone alone says is visible. */
export function frustumMask(cam, place) {
  const mask = new Uint8Array(place.points.length);
  const hx = Math.cos(cam.yaw);
  const hy = Math.sin(cam.yaw);
  const cosHalf = Math.cos((cam.fov ?? FOV) / 2);
  const range = cam.range ?? RANGE;
  place.points.forEach((p, i) => {
    const dx = p.x - cam.x;
    const dy = p.y - cam.y;
    const d = Math.hypot(dx, dy);
    if (d <= range && d >= 0.5 && (dx * hx + dy * hy) / d >= cosHalf) mask[i] = 1;
  });
  return mask;
}

/** Shared and total points two masks see, and their intersection over union. */
export function maskStats(ma, mb) {
  let shared = 0;
  let union = 0;
  let a = 0;
  let b = 0;
  for (let i = 0; i < ma.length; i++) {
    a += ma[i];
    b += mb[i];
    if (ma[i] && mb[i]) shared++;
    if (ma[i] || mb[i]) union++;
  }
  return { a, b, shared, union, score: union === 0 ? 0 : shared / union };
}

/** Symmetric score matrix for cams, diagonal 0. kind: "points" (shared visible points) or "frustum" (view cones only). */
export function scoreMatrix(cams, place, kind) {
  const masks = cams.map((c) => (kind === "frustum" ? frustumMask(c, place) : c.mask));
  return cams.map((_, i) => cams.map((__, j) => (i === j ? 0 : maskStats(masks[i], masks[j]).score)));
}

/** Edges {i, j, s} with s > 0 and s >= min, weakest first so strong edges draw on top. */
export function edgesAbove(matrix, min) {
  const out = [];
  for (let i = 0; i < matrix.length; i++) for (let j = i + 1; j < matrix.length; j++) if (matrix[i][j] > 0 && matrix[i][j] >= min) out.push({ i, j, s: matrix[i][j] });
  return out.sort((a, b) => a.s - b.s);
}

/** 12 graph nodes: 6 frames from each of the two captures that share the most edges above 0.2. */
export function graphNodes(place) {
  const sample = (cap) => cap.cams.filter((_, i) => i % 3 === 0 && i < 16);
  let best = null;
  for (let a = 0; a < place.captures.length; a++) {
    for (let b = a + 1; b < place.captures.length; b++) {
      const ca = sample(place.captures[a]);
      const cb = sample(place.captures[b]);
      const m = scoreMatrix([...ca, ...cb], place, "points");
      let cross = 0;
      for (let i = 0; i < ca.length; i++) for (let j = ca.length; j < m.length; j++) if (m[i][j] >= 0.2) cross++;
      if (!best || cross > best.cross) best = { cross, ca, cb };
    }
  }
  return [...best.ca.map((cam) => ({ cam, group: 0 })), ...best.cb.map((cam) => ({ cam, group: 1 }))];
}

/** Camera order for filling a map: a seeded shuffle ("random") or farthest point first ("spread"). Any prefix is a valid map of that size. */
export function mapOrder(cams, policy, seed) {
  const rng = mulberry32(seed);
  const pool = cams.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (policy === "random") return pool;
  if (policy !== "spread") throw new RangeError(`unknown policy ${policy}`);
  const order = [pool.shift()];
  while (pool.length) {
    let bestI = 0;
    let bestD = -1;
    pool.forEach((c, i) => {
      const d = Math.min(...order.map((o) => Math.hypot(o.x - c.x, o.y - c.y)));
      if (d > bestD) { bestD = d; bestI = i; }
    });
    order.push(pool.splice(bestI, 1)[0]);
  }
  return order;
}

/** Coverage of the query's visible points by the first k map cameras, for k = 1 to order.length. */
export const coverageCurve = (query, order, place) => order.map((_, i) => queryCoverage(query, order.slice(0, i + 1), place));

export const BUDGET_SEEDS = { random: 4, spread: 1 };

/**
 * Map candidates (every second frame of the captures other than the query's) and a query whose coverage curve,
 * under both fill policies, stays closest to a smooth saturating target 1 - exp(-k / 5).
 */
export function budgetScene(place) {
  let best = null;
  for (let q = 0; q < place.captures.length; q++) {
    const maps = place.captures.flatMap((c, i) => (i === q ? [] : c.cams.filter((_, f) => f % 2 === 0)));
    const orders = [mapOrder(maps, "random", BUDGET_SEEDS.random), mapOrder(maps, "spread", BUDGET_SEEDS.spread)];
    for (const query of place.captures[q].cams) {
      if (queryCoverage(query, maps, place) < 0.9) continue;
      const cost = orders.reduce((s, o) => s + coverageCurve(query, o, place).reduce((a, c, k) => a + Math.abs(c - (1 - Math.exp(-(k + 1) / 5))), 0), 0);
      if (!best || cost < best.cost) best = { maps, query, cost };
    }
  }
  if (!best) throw new RangeError("no query with a well covered map in this place");
  return best;
}

/** Illustrative share of episodes per octave of map size (1 to 2, 2 to 4, ... 32 to 64): log uniform draws, or uniform draws. */
export function sizeShares(kind) {
  const octaves = 6;
  if (kind === "log") return Array.from({ length: octaves }, () => 1 / octaves);
  if (kind === "uniform") return Array.from({ length: octaves }, (_, i) => 2 ** i / (2 ** octaves - 1));
  throw new RangeError(`unknown kind ${kind}`);
}

/** Illustrative bucket mixes, percent of episodes. Order matches BUCKETS. The quotas are the lesson's example. */
export const MIXES = {
  random: [45, 25, 10, 8, 6, 4, 2],
  quota: [25, 20, 15, 12, 13, 10, 5],
  hardest: [0, 0, 5, 10, 20, 45, 20],
};
/** Illustrative share of each bucket whose label is not trustworthy (no shared points, wrong pose, demolished scene). */
export const BUCKET_NOISE = [0, 0.01, 0.02, 0.04, 0.06, 0.25, 0.3];
export const BUCKETS = [
  { label: "Same day, overlap above 0.5", axis: "baseline" },
  { label: "Same season, gap under a month", axis: "appearance" },
  { label: "Day to night", axis: "appearance" },
  { label: "Across seasons", axis: "appearance" },
  { label: "Gap over two years", axis: "appearance" },
  { label: "Overlap below 0.2 or behind", axis: "viewpoint" },
  { label: "Repeated or symmetric", axis: "ambiguity" },
];

/** Percent of episodes in buckets 2 to 6 (everything but the two easiest) and percent with no trustworthy label. */
export function mixSummary(mix) {
  const total = mix.reduce((s, v) => s + v, 0);
  const hard = mix.slice(2).reduce((s, v) => s + v, 0);
  const noise = mix.reduce((s, v, i) => s + v * BUCKET_NOISE[i], 0);
  return { total, hard, noise };
}

/** Illustrative confidence. Without negatives in training the model answers confidently whatever the overlap. */
export function confidence(bestOverlap, trainedWithNegatives) {
  if (!trainedWithNegatives) return 0.9 + 0.08 * Math.min(1, bestOverlap / 0.3);
  return 1 / (1 + Math.exp(-30 * (bestOverlap - 0.1)));
}

/** What the model does with a query: answers when confidence is 0.5 or more. correct is true when that was the right call. */
export function outcome(kind, conf) {
  const answered = conf >= 0.5;
  return { answered, correct: kind === "positive" ? answered : !answered };
}

/** A seeded episode of one kind: "positive", "negative-out-of-map" or "negative-wrong-place". */
export function episodeOfKind(world, kind, seed) {
  const rng = mulberry32(seed);
  const knobs = { ...DEFAULT_KNOBS, negativeFraction: kind === "positive" ? 0 : 1 };
  for (let i = 0; i < 400; i++) {
    const ep = sampleEpisode(world, knobs, rng);
    if (ep?.kind === kind) return ep;
  }
  throw new RangeError(`no ${kind} episode found`);
}

const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** Illustrative episode mix [easy, medium, hard, negatives] at training progress p in 0..1; always sums to 1. */
export function scheduleMix(kind, p) {
  const t = Math.min(1, Math.max(0, p));
  if (kind === "constant") return [0.4, 0.3, 0.2, 0.1];
  if (kind !== "easy-first" && kind !== "hard-first") throw new RangeError(`unknown schedule ${kind}`);
  const u = kind === "easy-first" ? t : 1 - t;
  const start = [0.8, 0.2, 0];
  const end = [0.2, 0.35, 0.45];
  const neg = kind === "easy-first" ? 0.1 * smooth((t - 0.15) / 0.2) : 0.1;
  return [...start.map((s, i) => (s + (end[i] - s) * u) * (1 - neg)), neg];
}

/** Share of the training signal held by the head places when places are drawn with probability proportional to count^alpha. */
export function headShare(alpha, { places = 100000, head = 1000, headImageShare = 0.4 } = {}) {
  const hc = headImageShare / head;
  const tc = (1 - headImageShare) / (places - head);
  const hw = head * hc ** alpha;
  return hw / (hw + (places - head) * tc ** alpha);
}

// ---------- drawing helpers (DOM only inside functions) ----------

const f1 = (n) => n.toFixed(1);
/** Whole percents of a mix that always add to 100 (largest remainder). */
const pcts = (mix) => {
  const f = mix.map((v) => v * 100);
  const r = f.map(Math.floor);
  f.map((v, i) => [v - r[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - r.reduce((a, b) => a + b, 0)).forEach(([, i]) => r[i]++);
  return r.map(String);
};
const pct = (v) => `${Math.round(v * 100)}%`;
const T = (x, y, text, o = {}) =>
  h("text", { x, y, "text-anchor": o.anchor ?? "start", style: `font-size:${o.size ?? 14}px;font-weight:${o.weight ?? 400};fill:${o.fill ?? "var(--ink)"}${o.mono ? ";font-family:var(--mono)" : ""}${o.halo ? ";paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round" : ""}`, text });
const svgBox = (label, vh = 500, vw = 560) => h("svg", { viewBox: `0 0 ${vw} ${vh}`, role: "img", "aria-label": label, style: "width:100%;height:auto;max-height:100%;display:block" });
const dim = (node, on, reduced, off = 0.3) => {
  node.style.transition = reduced ? "none" : "opacity 500ms var(--ease)";
  node.style.opacity = on ? "1" : String(off);
};
const fade = (node, reduced) => {
  if (reduced || typeof requestAnimationFrame !== "function") return node;
  node.style.opacity = "0";
  node.style.transition = "opacity 500ms var(--ease)";
  requestAnimationFrame(() => requestAnimationFrame(() => { node.style.opacity = "1"; }));
  return node;
};
const setSlider = (field, value, fmt) => {
  field.querySelector("input").value = String(value);
  field.querySelector(".fig-readout").textContent = fmt(value);
};
const wedge = (tr, cam, len, style) =>
  h("polygon", { points: wedgePoints(cam, len).map((p) => `${f1(tr.x(p.x))},${f1(tr.y(p.y))}`).join(" "), style });
const marker = (x, y, r, night, style) =>
  night ? h("rect", { x: f1(x - r), y: f1(y - r), width: 2 * r, height: 2 * r, style }) : h("circle", { cx: f1(x), cy: f1(y), r, style });

function drawPlace(tr, place, covered) {
  return h("g", {},
    h("polygon", { points: place.points.map((p) => `${f1(tr.x(p.x))},${f1(tr.y(p.y))}`).join(" "), style: "fill:var(--surface);stroke:var(--line);stroke-width:1.5" }),
    place.points.map((p, i) =>
      h("circle", { cx: f1(tr.x(p.x)), cy: f1(tr.y(p.y)), r: 2.5, style: covered?.[i] ? "fill:var(--accent);stroke:var(--accent);stroke-width:1" : "fill:var(--bg);stroke:var(--muted);stroke-width:1" })));
}

function drawCam(tr, cam, role, len = 7) {
  const q = role === "query";
  return h("g", {},
    wedge(tr, cam, len, q ? "fill:var(--accent-soft);stroke:var(--accent);stroke-width:2" : "fill:var(--line);fill-opacity:0.55;stroke:var(--muted);stroke-width:1"),
    marker(tr.x(cam.x), tr.y(cam.y), q ? 6 : 4, cam.night, q ? "fill:var(--accent);stroke:var(--accent)" : "fill:var(--muted);stroke:var(--muted)"));
}

/** Legend swatch: a small view cone, grey for map or accent for query. */
const swatch = (x, y, q) =>
  h("polygon", { points: `${x},${y} ${x + 18},${y - 7} ${x + 18},${y + 7}`, style: q ? "fill:var(--accent-soft);stroke:var(--accent);stroke-width:2" : "fill:var(--line);fill-opacity:0.55;stroke:var(--muted);stroke-width:1" });

/** Bar that grows by transform only: g is the element to position, set(frac) sets the scale. */
function growBar(x, y, w, hgt, style, reduced) {
  const rect = h("rect", { x: 0, y: 0, width: w, height: hgt, style });
  const g = h("g", { transform: `translate(${x} ${y})` }, h("g", { style: "transform-box:fill-box;transform-origin:0 50%" }, rect));
  const inner = g.firstChild;
  return {
    g,
    inner,
    set(frac) {
      inner.style.transition = reduced ? "none" : "transform 500ms var(--ease)";
      inner.style.transform = `scale(${Math.max(0, Math.min(1, frac))}, 1)`;
    },
  };
}

const noteLine = () => h("p", { class: "small muted", style: "margin:0", "aria-live": "polite" });
const GAP = (g) => `${g} day${g === 1 ? "" : "s"}`;

// ---------- figures ----------

const episodes = {
  lesson: "d-episodes",
  title: "One episode is a posed map plus a query",
  caption: "Illustrative. Top view of a toy place. Grey cones are map images, the accent cone is the query. **Reshuffle** draws a new episode.",
  steps: [
    "An episode is a map of posed images plus a query from the same place. The loss is on the query pose.",
    "Draw map and query from one capture and the model learns to match neighboring frames.",
    "One place offers trillions of episodes. The limit is which ones the sampler shows.",
    "Vega's data holds places recorded in independent captures, in some cases years apart.",
    "Log every episode: place, captures, map size, overlap and gap, so a bad batch can be replayed.",
    "Random pairs from one video are not episodes: no map set, no refusal case, no map size to vary.",
  ],
  mount(root, { reducedMotion }) {
    const world = figureWorld();
    const place = pickPlace(world);
    const cams = place.captures.flatMap((c) => c.cams);
    const tr = fit([...place.points, ...cams], { x: 0, y: 0, w: 470, h: 336 }, 20);
    const svg = svgBox("Episode", 520, 700);
    const scene = h("g");
    const timeline = h("g");
    const info = h("g");
    svg.append(
      scene, timeline, info,
      swatch(492, 130, false), T(518, 135, "Map image"),
      swatch(492, 158, true), T(518, 163, "Query"),
      T(492, 191, "Square: night capture"));
    const note = noteLine();
    const chipHost = h("div");
    const again = h("button", { type: "button", class: "chip", onclick: () => { st.seed++; draw(true); } }, "Reshuffle episode");
    root.append(svg, note, h("div", { class: "fig-controls" }, chipHost, again));
    const st = { step: 0, mode: "across", seed: 3 };
    const MODES = [["across", "Across captures"], ["same", "Same capture"], ["pair", "Random pair"]];
    const letter = (cap) => "ABCD"[place.captures.findIndex((c) => c.id === cap)];
    const NOTES = [
      [evidence("Published research"), " FastForward trains on 5 mapping images plus a query."],
      [evidence("Illustrative"), " Toy place with 16 frames per capture."],
      [evidence("Illustrative"), " Counts are teaching numbers."],
      [evidence("Niantic says"), " Places recorded in independent captures, in some cases years apart."],
      [evidence("Illustrative"), " Toy values, shown as a replay log."],
      [evidence("Illustrative"), " Neighbors from one video overlap almost fully."],
    ];

    function draw(animate) {
      const ep = episodeFor(place, st.mode, st.seed);
      const mapCaps = [...new Set(ep.map.map((m) => m.cap))];
      const g = h("g", {}, drawPlace(tr, place), ep.map.map((m) => drawCam(tr, m, "map")), drawCam(tr, ep.query, "query"),
        T(tr.x(ep.query.x), tr.y(ep.query.y) - 14, "query", { anchor: "middle", weight: 600, fill: "var(--accent)", halo: true }));
      put(scene, animate ? fade(g, reducedMotion) : g);

      const caps = place.captures;
      const t0 = Math.min(...caps.map((c) => c.t));
      const span = Math.max(120, Math.max(...caps.map((c) => c.t)) - t0);
      const tx = (t) => 48 + ((t - t0) / span) * 604;
      put(timeline,
        T(24, 376, "Capture days", { weight: 600 }),
        h("line", { x1: 40, x2: 664, y1: 396, y2: 396, style: "stroke:var(--line);stroke-width:2" }),
        caps.map((c, i) => {
          const isQ = c.id === ep.query.cap;
          const isMap = mapCaps.includes(c.id);
          return h("g", {},
            marker(tx(c.t), 396, 6, c.night, `fill:${isQ ? "var(--accent)" : isMap ? "var(--muted)" : "var(--bg)"};stroke:${isQ ? "var(--accent)" : "var(--muted)"};stroke-width:2`),
            T(tx(c.t), i % 2 ? 438 : 420, `${"ABCD"[i]}${isQ ? " query" : isMap ? " map" : ""}`, { anchor: "middle", fill: isQ ? "var(--accent)" : "var(--ink)", weight: isQ ? 600 : 400 }));
        }));

      const k = ep.map.length;
      const best = ep.bestOverlap.toFixed(2);
      const rows0 =
        st.mode === "across"
          ? [`Map: ${k} images, capture ${mapCaps.map(letter).join(", ")}. Query: capture ${letter(ep.query.cap)}, ${ep.night ? "night" : "day"}.`, `Best overlap ${best}. Gap ${GAP(ep.gapDays)}.`]
          : st.mode === "same"
            ? [`Map and query share capture ${letter(ep.query.cap)}: neighbors, gap 0 days.`, `Best overlap ${best}. Easy to match, little to learn.`]
            : ["One neighboring frame. No map set, no refusal case.", `Overlap ${best}. Near duplicate of the query.`];
      let rows = rows0;
      if (st.step === 2) rows = ["Illustrative: 3 captures of 300 frames make 900 images.", "300 choose 5 is about 2e10 maps, each with 300 queries."];
      if (st.step === 4) rows = [`place ${place.id} · seed ${st.seed} · query ${ep.query.cap} #${ep.query.frame}`, `map ${mapCaps.join(",")} · ${k} img · overlap ${best} · ${ep.gapDays} d`];
      put(info, rows.map((r, i) => T(24, 472 + i * 22, r, { mono: st.step === 4, fill: i ? "var(--muted)" : "var(--ink)" })));
      svg.setAttribute("aria-label", `Episode, ${st.mode === "across" ? "map and query from different captures" : st.mode === "same" ? "map and query from one capture" : "a random pair from one capture"}. ${k} map image${k === 1 ? "" : "s"}, best overlap ${best}, gap ${GAP(ep.gapDays)}.`);
    }

    const drawChips = () => put(chipHost, chips("Sampling mode", MODES, st.mode, (v) => { st.mode = v; draw(true); }));
    drawChips();
    draw(false);
    return {
      setStep(i) {
        st.step = clampStep(i, 6);
        st.mode = ["across", "same", "across", "across", "across", "pair"][st.step];
        put(note, NOTES[st.step]);
        drawChips();
        draw(true);
      },
    };
  },
};

const covisibility = {
  lesson: "d-covisibility",
  title: "Co-visibility scores decide which images may pair",
  caption: "Illustrative. Each dot is a posed image of one toy place; a line joins two images that see the same points. Drag the threshold to prune edges.",
  steps: [
    "Co-visibility is how much of the scene two images both see, scored from 0 to 1.",
    "Too high is a near duplicate, too low is noise. Keep pairs inside a band.",
    "Score is shared points over points either sees: 200 shared of 500 is 0.40.",
    "Cross capture edges only exist if all captures sit in one coordinate frame.",
    "Compute once offline, store the score matrix sparse, and version it with the manifest.",
    "A view cone test counts pairs that cannot see each other, because occlusion is ignored.",
  ],
  mount(root, { reducedMotion }) {
    const place = pickPlace(figureWorld());
    const nodes = graphNodes(place);
    const cams = nodes.map((n) => n.cam);
    const mats = { points: scoreMatrix(cams, place, "points"), frustum: scoreMatrix(cams, place, "frustum") };
    const tr = fit([...place.points, ...cams], { x: 12, y: 0, w: 458, h: 380 }, 14);
    // Pair whose score is closest to the lesson's 0.40 example, one image from each capture.
    let focus = null;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const s = mats.points[i][j];
        if (nodes[i].group !== nodes[j].group && s > 0 && (!focus || Math.abs(s - 0.4) < Math.abs(focus.s - 0.4))) focus = { i, j, s };
      }
    }
    const svg = svgBox("Co-visibility graph", 520, 700);
    const edgeG = h("g");
    const nodeG = h("g");
    const panel = h("g");
    const matrixG = h("g");
    svg.append(drawPlace(tr, place), edgeG, nodeG, panel, matrixG,
      marker(500, 168, 5, false, "fill:var(--muted);stroke:var(--muted)"), T(514, 173, "Capture 1"),
      marker(500, 194, 5, true, "fill:var(--bg);stroke:var(--muted);stroke-width:2"), T(514, 199, "Capture 2"),
      T(490, 230, "Dashed: above 0.85"),
      T(490, 256, "Grey: same capture."), T(490, 278, "Accent: across captures."), T(490, 300, "Thickness: shared points."));
    const note = noteLine();
    const readout = h("div", { class: "fig-readout", "aria-live": "polite" });
    const st = { step: 0, min: 0.2, score: "points" };
    const fmt = (v) => v.toFixed(2);
    const field = slider("d-cov-min", "Minimum overlap", { min: 0, max: 0.9, step: 0.05, value: st.min }, (v) => { st.min = v; draw(); }, fmt);
    const chipHost = h("div");
    root.append(svg, note, h("div", { class: "fig-controls" }, field, chipHost, readout));
    const NOTES = [
      [evidence("Illustrative"), " Toy place, 12 images from 2 captures."],
      [evidence("Published research"), " FastForward keeps overlap between 0.2 and 0.85."],
      [evidence("Illustrative"), " Counts are toy points, not a real scene."],
      [evidence("Niantic says"), " Vega saw places recorded in independent captures."],
      [evidence("Illustrative"), " Toy matrix, 12 by 12."],
      [evidence("Illustrative"), " Toy place, view cones against visible points."],
    ];

    function draw() {
      const m = mats[st.score];
      const es = edgesAbove(m, st.min);
      put(edgeG, es.map((e) => {
        const a = cams[e.i];
        const b = cams[e.j];
        const cross = nodes[e.i].group !== nodes[e.j].group;
        return h("line", {
          x1: f1(tr.x(a.x)), y1: f1(tr.y(a.y)), x2: f1(tr.x(b.x)), y2: f1(tr.y(b.y)),
          "stroke-dasharray": e.s > 0.85 ? "6 4" : null,
          style: `stroke:${cross ? "var(--accent)" : "var(--muted)"};stroke-width:${f1(1 + 4 * e.s)};stroke-opacity:${st.step === 3 && !cross ? 0.15 : 0.7}`,
        });
      }));
      put(nodeG, nodes.map((n, idx) => {
        const isFocus = st.step === 2 && focus && (idx === focus.i || idx === focus.j);
        return h("g", {},
          marker(tr.x(n.cam.x), tr.y(n.cam.y), isFocus ? 8 : 5, n.group === 1, `fill:${n.group === 1 ? "var(--bg)" : "var(--muted)"};stroke:${isFocus ? "var(--accent)" : "var(--muted)"};stroke-width:2`),
          isFocus ? T(tr.x(n.cam.x), tr.y(n.cam.y) - 14, idx === focus.i ? "A" : "B", { anchor: "middle", weight: 600, fill: "var(--accent)" }) : null);
      }));
      const total = (nodes.length * (nodes.length - 1)) / 2;
      const other = st.score === "points" ? "frustum" : "points";
      const nOther = edgesAbove(mats[other], st.min).length;
      readout.textContent = `Edges kept: ${es.length} of ${total} pairs`;

      let rows;
      if (st.step === 2 && focus) {
        const s = maskStats(cams[focus.i].mask, cams[focus.j].mask);
        rows = [`Toy: A sees ${s.a} points, B sees ${s.b}, ${s.shared} are shared.`, `${s.shared} shared over ${s.union} seen by either is ${s.score.toFixed(2)}.`];
      } else if (st.step === 3) rows = ["Accent lines join images from different captures.", "They need every capture in one shared frame (chapter C)."];
      else if (st.step === 4) rows = ["Reconstruct once, then one boolean matrix product.", "Store only non zero pairs, beside the manifest.", `Matrix: ${es.length * 2} of ${nodes.length * (nodes.length - 1)} cells pass.`];
      else if (st.step === 5) rows = [`Cones keep ${st.score === "frustum" ? es.length : nOther} pairs; shared points keep ${st.score === "points" ? es.length : nOther}.`, "Cones cross behind the object, where nothing is visible."];
      else if (st.step === 1) rows = ["Above 0.85 is dashed: nearly the same picture.", "Below 0.2 there is little to anchor a pose on."];
      else rows = ["A line joins two images that see the same points.", "Overlap is shared points over points either sees."];
      const x0 = st.step === 4 ? 140 : 24;
      put(panel, rows.map((r, i) => T(x0, 424 + i * 22, r, { fill: i ? "var(--muted)" : "var(--ink)" })));
      put(matrixG, st.step === 4 ? m.flatMap((row, i) => row.map((s, j) =>
        h("rect", { x: 24 + j * 8, y: 404 + i * 8, width: 8, height: 8, style: `fill:${s >= st.min && s > 0 ? "var(--accent)" : "var(--bg)"};fill-opacity:${s >= st.min && s > 0 ? Math.max(0.25, s) : 1};stroke:var(--line);stroke-width:1` }))) : null);
      svg.setAttribute("aria-label", `Co-visibility graph of ${nodes.length} images, ${es.length} edges at minimum overlap ${st.min.toFixed(2)}, scored by ${st.score === "points" ? "shared visible points" : "view cones only"}.`);
    }

    const drawChips = () => put(chipHost, chips("Score", [["points", "Shared points"], ["frustum", "View cones only"]], st.score, (v) => { st.score = v; draw(); }));
    drawChips();
    draw();
    return {
      setStep(i) {
        st.step = clampStep(i, 6);
        st.min = st.step === 0 ? 0.05 : 0.2;
        st.score = st.step === 5 ? "frustum" : "points";
        setSlider(field, st.min, fmt);
        put(note, NOTES[st.step]);
        drawChips();
        draw();
      },
    };
  },
};

const hardCases = {
  lesson: "d-hard-cases",
  title: "Hard cases come from quotas, not from chance",
  caption: "Illustrative. Share of 100 training episodes per difficulty bucket. The dark end of a bar is the part with no trustworthy label.",
  steps: [
    "A hard case differs from the map in time, viewpoint, ambiguity or optics. Each bucket is a named slice.",
    "Random sampling fills the stream with easy returns, so the rare hard buckets barely get trained.",
    "Quotas fix the mix: set the share of each bucket on purpose.",
    "Night, snow, decades later and behind a structure are the hard buckets Niantic names.",
    "Tag buckets at ingest, from timestamps, sun elevation and pose arcs, then audit 50 episodes per bucket.",
    "Hardest only is a trap: many of those pairs are unsolvable or mislabeled.",
  ],
  mount(root, { reducedMotion }) {
    const svg = svgBox("Difficulty bucket histogram", 470);
    const AX = { baseline: "square", appearance: "circle", viewpoint: "triangle", ambiguity: "diamond" };
    const glyph = (axis, cx, cy, r = 5) => {
      const style = "fill:var(--muted);stroke:var(--muted)";
      if (AX[axis] === "circle") return h("circle", { cx, cy, r, style });
      if (AX[axis] === "square") return h("rect", { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, style });
      if (AX[axis] === "triangle") return h("polygon", { points: `${cx},${cy - r - 1} ${cx + r + 1},${cy + r} ${cx - r - 1},${cy + r}`, style });
      return h("polygon", { points: `${cx},${cy - r - 1} ${cx + r + 1},${cy} ${cx},${cy + r + 1} ${cx - r - 1},${cy}`, style });
    };
    const BAR_X = 250;
    const BAR_W = 240;
    const SCALE = 50;
    const rows = BUCKETS.map((b, i) => {
      const y = 12 + i * 46;
      const bar = growBar(BAR_X, y, BAR_W, 28, "fill:var(--accent);fill-opacity:0.85", reducedMotion);
      const noise = h("rect", { x: 0, y: 0, width: BAR_W, height: 28, style: "fill:var(--ink)" });
      bar.inner.append(noise);
      const val = h("g", {}, T(0, 0, "0%", { weight: 600 }));
      val.style.transition = reducedMotion ? "none" : "transform 500ms var(--ease)";
      const g = h("g", {}, glyph(b.axis, 12, y + 14), T(28, y + 19, b.label), bar.g, h("g", { transform: `translate(0 ${y + 19})` }, val));
      return { g, bar, noise, val };
    });
    svg.append(...rows.map((r) => r.g));
    const legend = ["baseline", "appearance", "viewpoint", "ambiguity"].map((a, i) => h("g", {}, glyph(a, 16 + i * 130, 358), T(28 + i * 130, 363, a[0].toUpperCase() + a.slice(1))));
    const panel = h("g");
    svg.append(...legend, panel);
    const note = noteLine();
    const chipHost = h("div");
    root.append(svg, note, h("div", { class: "fig-controls" }, chipHost));
    const st = { step: 0, mix: "random" };
    const MIXES_LABELS = [["random", "Random pairs"], ["quota", "Quotas"], ["hardest", "Hardest only"]];
    const NOTES = [
      [evidence("Published research"), " Map-free includes changing conditions and low overlap queries."],
      [evidence("Illustrative"), " Teaching mix for a random stream."],
      [evidence("Illustrative"), " The quotas are the lesson's example, summing to 100."],
      [evidence("Niantic says"), " Vega works after sunset, after snow, decades later, from behind."],
      [evidence("Inferred"), " A rebuild would tag every capture at ingest."],
      [evidence("Illustrative"), " Noise shares per bucket are teaching values."],
    ];
    const HIGHLIGHT = [null, [2, 3, 4, 5, 6], null, [2, 3, 4, 5], null, [5, 6]];

    function draw() {
      const mix = MIXES[st.mix];
      const hl = HIGHLIGHT[st.step];
      rows.forEach((r, i) => {
        r.bar.set(mix[i] / SCALE);
        const frac = mix[i] / SCALE;
        r.noise.setAttribute("x", f1(BAR_W * (1 - BUCKET_NOISE[i])));
        r.noise.setAttribute("width", f1(BAR_W * BUCKET_NOISE[i]));
        r.val.style.transform = `translate(${f1(BAR_X + BAR_W * frac + 8)}px, 0px)`;
        r.val.firstChild.textContent = `${mix[i]}%`;
        dim(r.g, !hl || hl.includes(i), reducedMotion);
      });
      const s = mixSummary(mix);
      const LINES = [
        ["Four axes: baseline, appearance, viewpoint, ambiguity.", "A bucket names one slice of the stream, with a quota."],
        ["Most pairs in a capture are close in time and place.", "Hard buckets drown unless the sampler sets their share."],
        ["Quotas sum to 100 percent and are set before sampling.", "Hard share is what the dashboard should track."],
        ["Highlighted rows are the cases Niantic describes.", "How Vega weights them is not published."],
        ["sun elevation, season, time gap, pose arc", "audit 50 episodes per bucket by eye"],
        ["The hardest pairs may have no shared points or a wrong pose.", "Train on those and the model learns noise."],
      ][st.step];
      put(panel,
        T(24, 398, `Hard share ${s.hard}%. No trustworthy label: ${s.noise.toFixed(1)}% of episodes.`, { weight: 600, size: 14 }),
        LINES.map((l, i) => T(24, 426 + i * 22, l, { mono: st.step === 4 && i === 0, fill: i ? "var(--muted)" : "var(--ink)" })));
      svg.setAttribute("aria-label", `Illustrative histogram of 100 episodes over 7 difficulty buckets, ${MIXES_LABELS.find((m) => m[0] === st.mix)[1]} mix. Hard share ${s.hard} percent, ${s.noise.toFixed(1)} percent with no trustworthy label.`);
    }

    const drawChips = () => put(chipHost, chips("Bucket mix", MIXES_LABELS, st.mix, (v) => { st.mix = v; draw(); }));
    drawChips();
    draw();
    return {
      setStep(i) {
        st.step = clampStep(i, 6);
        st.mix = ["random", "random", "quota", "quota", "quota", "hardest"][st.step];
        put(note, NOTES[st.step]);
        drawChips();
        draw();
      },
    };
  },
};

const mapBudget = {
  lesson: "d-map-budget",
  title: "The map budget is sampled, and coverage grows with it",
  caption: "Illustrative. Top view of a toy place. Grey cones are the map images you give the model; filled dots are query points the map also sees.",
  steps: [
    "A map budget is how many mapping images and features an episode holds. Slide it to see how coverage of the query changes.",
    "Vega's maps come from one image or thousands, so training must teach the whole range.",
    "FastForward: 5 images of 768 features hold 3,840, and training keeps 250 to 1,000 of them.",
    "A single reference image makes Vega infer metric scale. A 9 frame query burst tightens it: 0.29 m to 0.23 m.",
    "Draw map size log uniformly and keep a share of exact single image episodes, so each end is trained.",
    "More images improve coverage, but a fixed size map keeps the same feature count however many you add.",
  ],
  mount(root, { reducedMotion }) {
    const place = pickPlace(figureWorld());
    const scene = budgetScene(place);
    const n = scene.maps.length;
    const orders = { random: mapOrder(scene.maps, "random", BUDGET_SEEDS.random), spread: mapOrder(scene.maps, "spread", BUDGET_SEEDS.spread) };
    const curves = { random: coverageCurve(scene.query, orders.random, place), spread: coverageCurve(scene.query, orders.spread, place) };
    const tr = fit([...place.points, ...scene.maps, scene.query], { x: 0, y: 0, w: 430, h: 336 }, 14);
    const svg = svgBox("Map budget", 530, 700);
    const sceneG = h("g");
    const chartG = h("g");
    const panelG = h("g");
    const label = T(452, 52, "", { weight: 600, size: 14 });
    const label2 = T(452, 76, "", { fill: "var(--muted)" });
    svg.append(sceneG, label, label2, chartG, panelG,
      swatch(452, 128, false), T(480, 133, "Map image"),
      swatch(452, 156, true), T(480, 161, "Query"),
      marker(460, 184, 4, false, "fill:var(--accent);stroke:var(--accent)"), T(480, 189, "Seen by map"),
      marker(460, 212, 4, false, "fill:var(--bg);stroke:var(--muted);stroke-width:1"), T(480, 217, "Not seen"));
    const note = noteLine();
    const chipHost = h("div");
    const st = { step: 0, k: 5, policy: "random" };
    const field = slider("d-budget-k", "Map images", { min: 1, max: n, step: 1, value: st.k }, (v) => { st.k = v; draw(); }, String);
    root.append(svg, note, h("div", { class: "fig-controls" }, field, chipHost));
    const NOTES = [
      [evidence("Published research"), " FastForward trains with 5 mapping images per episode."],
      [evidence("Niantic says"), " Maps build in seconds from one image or thousands."],
      [evidence("Published research"), " Arithmetic from FastForward's published numbers."],
      [evidence("Niantic says"), " Median error, Map-free, from the embedded chart on a draft page."],
      [evidence("Illustrative"), " Octaves of map size, 1 to 64 images."],
      [evidence("Illustrative"), ` Toy place, ${n} candidate images.`],
    ];
    const X = (k) => 90 + ((k - 1) * 560) / (n - 1);
    const Y = (c) => 470 - c * 110;

    function bars(rowsDef) {
      return rowsDef.flatMap(([text, y, x, w, style]) => [T(24, y - 8, text), h("rect", { x, y, width: w, height: 18, style })]);
    }

    function draw() {
      const order = orders[st.policy];
      const chosen = order.slice(0, st.k);
      const mq = scene.query.mask;
      const covered = place.points.map((_, i) => mq[i] && chosen.some((c) => c.mask[i]));
      put(sceneG,
        drawPlace(tr, place, covered),
        order.slice(st.k).map((c) => marker(tr.x(c.x), tr.y(c.y), 3, false, "fill:var(--bg);stroke:var(--muted);stroke-width:1")),
        chosen.map((c) => drawCam(tr, c, "map")),
        drawCam(tr, scene.query, "query"));
      const cov = curves[st.policy][st.k - 1];
      label.textContent = `${st.k} map image${st.k === 1 ? "" : "s"}`;
      label2.textContent = `${pct(cov)} of the query's points covered`;

      const showChart = [0, 1, 5].includes(st.step);
      put(chartG,
        h("line", { x1: 90, x2: 650, y1: Y(0), y2: Y(0), style: "stroke:var(--line);stroke-width:1" }),
        h("line", { x1: 90, x2: 90, y1: Y(0), y2: Y(1), style: "stroke:var(--line);stroke-width:1" }),
        [0, 0.5, 1].map((c) => T(82, Y(c) + 5, pct(c), { anchor: "end" })),
        [1, Math.round(n / 4), Math.round(n / 2), Math.round((3 * n) / 4), n].filter((v, i, a) => a.indexOf(v) === i).map((k) => T(X(k), 490, String(k), { anchor: "middle" })),
        T(370, 512, "Map images", { anchor: "middle", fill: "var(--muted)" }),
        T(370, 350, st.step === 5 ? "Coverage flattens; kept feature count stays fixed." : "Coverage of the query by the map", { anchor: "middle", fill: "var(--muted)" }),
        ["random", "spread"].map((p) =>
          h("polyline", { points: curves[p].map((c, i) => `${f1(X(i + 1))},${f1(Y(c))}`).join(" "), "stroke-dasharray": p === st.policy ? null : "5 4", style: `fill:none;stroke:${p === st.policy ? "var(--accent)" : "var(--muted)"};stroke-width:${p === st.policy ? 3 : 1.5}` })),
        h("circle", { cx: f1(X(st.k)), cy: f1(Y(cov)), r: 6, style: "fill:var(--accent);stroke:var(--bg);stroke-width:2" }),
        null);
      dim(chartG, showChart, reducedMotion, 0);

      let panel = [];
      if (st.step === 2) {
        const lo = 250 / 3840;
        const hi = 1000 / 3840;
        panel = [
          T(24, 362, "One FastForward training episode", { weight: 600 }),
          ...bars([["5 images x 768 features = 3,840 candidates", 392, 24, 652, "fill:var(--line)"], ["Kept: 250 to 1,000 per episode, 7 to 26 percent", 440, 24 + 652 * lo, 652 * (hi - lo), "fill:var(--accent)"]]),
          h("rect", { x: 24, y: 440, width: 652, height: 18, style: "fill:none;stroke:var(--line);stroke-width:1" }),
        ];
      } else if (st.step === 3) {
        panel = [
          T(24, 362, "Median position error on Map-free", { weight: 600 }),
          ...bars([["Single query image: 0.29 m", 392, 24, (652 * 0.29) / 0.35, "fill:var(--muted)"], ["9 frame query burst: 0.23 m", 440, 24, (652 * 0.23) / 0.35, "fill:var(--accent)"]]),
        ];
      } else if (st.step === 4) {
        const lg = sizeShares("log");
        const un = sizeShares("uniform");
        panel = [
          T(24, 362, "Map size per octave: log uniform vs uniform", { weight: 600 }),
          ...lg.flatMap((v, i) => {
            const x = 50 + i * 108;
            return [
              h("rect", { x, y: 470 - v * 160, width: 40, height: v * 160, style: "fill:var(--accent)" }),
              h("rect", { x: x + 44, y: 470 - un[i] * 160, width: 40, height: un[i] * 160, style: "fill:var(--muted)" }),
              T(x + 42, 488, `${2 ** i} to ${2 ** (i + 1)}`, { anchor: "middle" }),
            ];
          }),
          T(24, 392, "Accent: log uniform"),
          T(24, 412, "Grey: uniform", { fill: "var(--muted)" }),
        ];
      }
      put(panelG, panel);
      dim(panelG, !showChart, reducedMotion, 0);
      svg.setAttribute("aria-label", `Map budget: ${st.k} of ${n} map images chosen by ${st.policy} policy cover ${pct(cov)} of the query's visible points.`);
    }

    const drawChips = () => put(chipHost, chips("Which images fill the map", [["random", "Random"], ["spread", "Spread out"]], st.policy, (v) => { st.policy = v; draw(); }));
    drawChips();
    draw();
    return {
      setStep(i) {
        st.step = clampStep(i, 6);
        st.k = [5, 1, 5, 1, 5, n][st.step];
        setSlider(field, st.k, String);
        put(note, NOTES[st.step]);
        draw();
      },
    };
  },
};

const negatives = {
  lesson: "d-negatives",
  title: "Negatives teach the model to say no",
  caption: "Illustrative. Pick a query, then switch negatives off to see an overconfident model. Confidence numbers are teaching values, not Vega's.",
  steps: [
    "A negative episode has a correct output of refusal: the query is from elsewhere, or sees nothing the map saw.",
    "Without negatives the model always answers, because answering was always right in training.",
    "Illustrative stream: 10 percent negatives, half wrong place, half out of map. Move the share.",
    "Vega reports a localization failure when it cannot determine the pose. That signal has to be trained.",
    "Mine out of map negatives by near zero overlap and wrong place ones by retrieval. Leave a margin.",
    "Abstention is not a threshold you tune after training. Without negatives, confidence cannot separate the two.",
  ],
  mount(root, { reducedMotion }) {
    const world = figureWorld();
    const eps = {
      positive: episodeOfKind(world, "positive", 11),
      "negative-out-of-map": episodeOfKind(world, "negative-out-of-map", 11),
      "negative-wrong-place": episodeOfKind(world, "negative-wrong-place", 11),
    };
    const KINDS = [["positive", "Answerable"], ["negative-out-of-map", "Out of map"], ["negative-wrong-place", "Wrong place"]];
    const svg = svgBox("Negative episodes", 524, 700);
    const sceneG = h("g");
    const gaugeG = h("g");
    const markerG = h("g", { style: "transition:transform 500ms var(--ease)" });
    const refG = h("g");
    const textG = h("g");
    const streamG = h("g");
    const GX = 28;
    const GW = 644;
    svg.append(sceneG, gaugeG, refG, markerG, textG, streamG);
    put(gaugeG,
      T(GX, 296, "Model confidence (illustrative)", { weight: 600 }),
      h("rect", { x: GX, y: 324, width: GW, height: 16, style: "fill:var(--surface);stroke:var(--line);stroke-width:1" }),
      h("line", { x1: GX + GW / 2, x2: GX + GW / 2, y1: 318, y2: 346, style: "stroke:var(--ink);stroke-width:2;stroke-dasharray:4 3" }),
      T(GX + GW / 2, 362, "answers at 0.5 or more", { anchor: "middle", fill: "var(--muted)" }),
      T(GX, 362, "0"), T(GX + GW, 362, "1", { anchor: "end" }));
    const note = noteLine();
    const chipHost = h("div");
    const trainHost = h("div");
    const st = { step: 0, kind: "negative-out-of-map", neg: true, share: 0.1 };
    const fmt = (v) => `${Math.round(v * 100)}%`;
    const field = slider("d-neg-share", "Unanswerable share", { min: 0, max: 0.5, step: 0.05, value: st.share }, (v) => { st.share = v; draw(); }, fmt);
    root.append(svg, note, h("div", { class: "fig-controls" }, chipHost, trainHost, field));
    const NOTES = [
      [evidence("Illustrative"), " Toy places; negatives follow the lab's rules."],
      [evidence("Illustrative"), " Confidence values are teaching numbers."],
      [evidence("Illustrative"), " Stream shares are teaching numbers."],
      [evidence("Niantic says"), " Vega reports a failure when it cannot determine the query position."],
      [evidence("Published research"), " MegaLoc and NetVLAD mine hard negatives from similar places."],
      [evidence("Illustrative"), " Same confidence rule as the earlier steps."],
    ];

    function panelScene(place, cams, query, box) {
      const tr = fit([...place.points, ...cams, ...(query ? [query] : [])], box, 30);
      return h("g", {}, drawPlace(tr, place), cams.map((c) => drawCam(tr, c, "map", 6)),
        query ? [drawCam(tr, query, "query", 6), T(tr.x(query.x), tr.y(query.y) - 14, "query", { anchor: "middle", weight: 600, fill: "var(--accent)", halo: true })] : null);
    }

    function draw() {
      const ep = eps[st.kind];
      const mapPlace = world.places[ep.placeId];
      const wrong = st.kind === "negative-wrong-place";
      put(sceneG, wrong
        ? [
          panelScene(mapPlace, ep.map, null, { x: 0, y: 0, w: 346, h: 250 }),
          panelScene(world.places[ep.queryPlaceId], [], ep.query, { x: 354, y: 0, w: 346, h: 250 }),
          h("line", { x1: 350, x2: 350, y1: 20, y2: 250, style: "stroke:var(--line);stroke-width:2;stroke-dasharray:4 4" }),
          T(24, 22, "Map place", { fill: "var(--muted)" }), T(378, 22, "Query place", { fill: "var(--muted)" }),
        ]
        : panelScene(mapPlace, ep.map, ep.query, { x: 0, y: 0, w: 700, h: 250 }));
      const best = ep.bestOverlap;
      const conf = confidence(best, st.neg);
      const posConf = confidence(eps.positive.bestOverlap, st.neg);
      const out = outcome(ep.kind === "positive" ? "positive" : "negative", conf);
      const x = GX + GW * conf;
      markerG.style.transition = reducedMotion ? "none" : "transform 500ms var(--ease)";
      markerG.style.transform = `translate(${f1(x)}px, 0px)`;
      put(markerG, h("polygon", { points: "0,324 -7,312 7,312", style: "fill:var(--accent);stroke:var(--accent)" }), T(0, 386, `this query ${conf.toFixed(2)}`, { anchor: conf > 0.8 ? "end" : conf < 0.2 ? "start" : "middle", weight: 600, fill: "var(--accent)" }));
      put(refG,
        h("line", { x1: GX + GW * posConf, x2: GX + GW * posConf, y1: 322, y2: 342, style: "stroke:var(--ink);stroke-width:3" }),
        T(GX + GW * posConf, 406, `answerable query ${posConf.toFixed(2)}`, { anchor: posConf > 0.8 ? "end" : posConf < 0.2 ? "start" : "middle", fill: "var(--muted)" }));
      const verdict = ep.kind === "positive"
        ? (out.answered ? "Returns a pose. Correct." : "Refuses an answerable query.")
        : (out.answered ? "Returns a pose that is wrong." : "Reports a localization failure. Correct.");
      const kindNote = { positive: "Answerable: the map shares points with the query.", "negative-out-of-map": "Out of map: same place, but no shared points.", "negative-wrong-place": "Wrong place: the query comes from another place." }[st.kind];
      put(textG,
        T(24, 272, kindNote, { fill: "var(--muted)" }),
        T(24, 440, verdict, { weight: 600, size: 14 }),
        T(24, 460, `Best overlap ${best.toFixed(2)}. Negatives need ${NEG_MAX_OVERLAP} or less.`, { fill: "var(--muted)" }));
      const s = st.share;
      const parts = [["Answerable", 1 - s], ["Wrong place", s / 2], ["Out of map", s / 2]];
      let sx = 24;
      put(streamG,
        T(24, 486, `Always answering is right on at most ${pct(1 - s)} of episodes.`, { fill: "var(--muted)" }),
        parts.filter(([, v]) => v > 0).map(([name, v], i) => {
          const w = v * 652;
          const g = h("g", {}, h("rect", { x: sx, y: 494, width: w, height: 24, style: `fill:${i === 0 ? "var(--line)" : i === 1 ? "var(--ink)" : "var(--accent)"};stroke:var(--bg);stroke-width:1` }),
            w > 110 ? T(sx + w / 2, 511, `${name} ${pct(v)}`, { anchor: "middle", fill: i === 1 ? "var(--bg)" : "var(--ink)" }) : null);
          sx += w;
          return g;
        }));
      svg.setAttribute("aria-label", `Query kind ${KINDS.find((k) => k[0] === st.kind)[1]}, training ${st.neg ? "with" : "without"} negatives. Confidence ${conf.toFixed(2)}. ${verdict}`);
    }

    const drawChips = () => {
      put(chipHost, chips("Query kind", KINDS, st.kind, (v) => { st.kind = v; draw(); }));
      put(trainHost, chips("Negatives in training", [[false, "Negatives off"], [true, "Negatives on"]].map(([v, t]) => [String(v), t]), String(st.neg), (v) => { st.neg = v === "true"; draw(); }));
    };
    drawChips();
    draw();
    return {
      setStep(i) {
        st.step = clampStep(i, 6);
        const P = [
          ["negative-out-of-map", true, 0.1], ["negative-out-of-map", false, 0.1], ["positive", true, 0.1],
          ["negative-out-of-map", true, 0.1], ["negative-wrong-place", true, 0.1], ["negative-wrong-place", false, 0.1],
        ][st.step];
        [st.kind, st.neg, st.share] = P;
        setSlider(field, st.share, fmt);
        put(note, NOTES[st.step]);
        drawChips();
        draw();
      },
    };
  },
};

const curriculum = {
  lesson: "d-curriculum",
  title: "A schedule sets the mix at each training step",
  caption: "Illustrative. Stacked share of each episode type as training progresses, and how place sampling shrinks the head. All values are teaching numbers.",
  steps: [
    "Curriculum learning orders examples from simpler to more complex. Three dials: places, datasets, difficulty.",
    "Image level sampling gives 1,000 of 100,000 places 40 percent of the signal. Sampling places first gives 1 percent.",
    "A power of 0.5 on image counts keeps the head's pull down without giving rare places a full vote.",
    "A rebuild would likely warm up on easy episodes, then bring in hard buckets and negatives. A hypothesis.",
    "Make every schedule a config the sampler reads each step, and log the realized mix, not the configured one.",
    "Curriculum is not a free win: compare it with the constant mix, which is the dashed line.",
  ],
  mount(root, { reducedMotion }) {
    const svg = svgBox("Training schedule");
    const X0 = 56;
    const X1 = 536;
    const Y0 = 28;
    const Y1 = 206;
    const px = (p) => X0 + p * (X1 - X0);
    const py = (v) => Y1 - v * (Y1 - Y0);
    const FILLS = ["fill:var(--line)", "fill:var(--accent-soft)", "fill:var(--accent);fill-opacity:0.7", "fill:var(--ink);fill-opacity:0.8"];
    const NAMES = ["Easy", "Medium", "Hard", "Negatives"];
    const schedG = h("g");
    const balG = h("g");
    const textG = h("g");
    svg.append(schedG, balG, textG);
    const note = noteLine();
    const chipHost = h("div");
    const st = { step: 0, kind: "easy-first", p: 0.5, alpha: 0.5 };
    const fmtP = (v) => `${Math.round(v * 100)}%`;
    const fieldP = slider("d-cur-p", "Training progress", { min: 0, max: 1, step: 0.05, value: st.p }, (v) => { st.p = v; draw(); }, fmtP);
    const fieldA = slider("d-cur-a", "Place power", { min: 0, max: 1, step: 0.1, value: st.alpha }, (v) => { st.alpha = v; draw(); }, (v) => v.toFixed(1));
    root.append(svg, note, h("div", { class: "fig-controls" }, chipHost, fieldP, fieldA));
    const NOTES = [
      [evidence("Published research"), " Ordering examples simple to complex can speed convergence (Bengio 2009)."],
      [evidence("Illustrative"), " 100,000 places, 1,000 of them hold 40 percent of images."],
      [evidence("Illustrative"), " Probability proportional to image count raised to the power."],
      [evidence("Inferred"), " A hypothesis to test by ablation, not a Vega fact."],
      [evidence("Illustrative"), " Toy schedule values."],
      [evidence("Illustrative"), " No outcome is shown, because none is claimed."],
    ];
    const DIM = [[1, 0.3], [0.3, 1], [0.3, 1], [1, 0.3], [1, 1], [1, 0.3]];

    function draw() {
      const grid = Array.from({ length: 51 }, (_, i) => i / 50);
      const cum = grid.map((p) => scheduleMix(st.kind, p).reduce((a, v) => [...a, a[a.length - 1] + v], [0]));
      const bands = NAMES.map((name, b) => {
        const top = grid.map((p, i) => `${f1(px(p))},${f1(py(cum[i][b + 1]))}`);
        const bottom = grid.map((p, i) => `${f1(px(p))},${f1(py(cum[i][b]))}`).reverse();
        return h("polygon", { points: [...top, ...bottom].join(" "), style: `${FILLS[b]};stroke:var(--bg);stroke-width:1` });
      });
      const mix = scheduleMix(st.kind, st.p);
      put(schedG,
        bands,
        h("line", { x1: X0, x2: X1, y1: py(0.7), y2: py(0.7), style: `stroke:var(--ink);stroke-width:${st.step === 5 ? 3 : 2};stroke-dasharray:6 4` }),
        [0, 0.5, 1].map((v) => T(X0 - 8, py(v) + 4, pct(v), { anchor: "end" })),
        [0, 0.5, 1].map((v) => T(px(v), Y1 + 18, pct(v), { anchor: v === 0 ? "start" : v === 1 ? "end" : "middle" })),
        T(X1, Y1 + 38, "Training progress", { anchor: "end", fill: "var(--muted)" }),
        T(X0, 16, "Episode mix", { weight: 600 }),
        T(X1, 16, "Dashed: constant mix, 70% easy+medium", { anchor: "end", fill: "var(--muted)" }),
        h("line", { x1: px(st.p), x2: px(st.p), y1: Y0 - 4, y2: Y1, style: "stroke:var(--ink);stroke-width:2" }),
        NAMES.map((name, b) => h("g", {}, h("rect", { x: X0 + b * 112, y: Y1 + 52, width: 12, height: 12, style: `${FILLS[b]};stroke:var(--muted);stroke-width:1` }), T(X0 + 18 + b * 112, Y1 + 63, name))));
      dim(schedG, DIM[st.step][0] === 1, reducedMotion);

      const rows = [["Uniform over images", 1], ["Uniform over places", 0], [`Power ${st.alpha.toFixed(1)}`, st.alpha]];
      put(balG,
        T(24, 306, "Share of training signal held by the 1,000 head places", { weight: 600 }),
        rows.map(([name, a], i) => {
          const v = headShare(a);
          const y = 322 + i * 28;
          return h("g", {}, T(24, y + 14, name), h("rect", { x: 190, y, width: 1 + 310 * (v / 0.5), height: 18, style: `fill:${i === 2 ? "var(--accent)" : "var(--muted)"}` }), T(190 + 310 * (v / 0.5) + 8, y + 14, `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}%`, { weight: 600 }));
        }));
      dim(balG, DIM[st.step][1] === 1, reducedMotion);

      const m = pcts(mix);
      const LINES = [
        ["Place balance: draw a place, then images in it.", "Dataset mixing: equal pairs per dataset. Schedule: the chart above."],
        ["The head crowds out the tail when you sample images.", "Place first gives every place an equal 1 in 100,000."],
        [`Power ${st.alpha.toFixed(1)} gives the head ${(headShare(st.alpha) * 100).toFixed(1)}%.`, "Power 0.5 gives about 7.6%. The tail gets under a full vote."],
        ["Negatives enter after the first 15 percent of training.", "Start easy, end hard. Test it against a constant mix."],
        [`progress ${fmtP(st.p)} · easy ${m[0]} · med ${m[1]} · hard ${m[2]} · neg ${m[3]}`, `place power ${st.alpha.toFixed(1)} · log the realized mix`],
        ["Run constant, easy first and hard first on a small model.", "Cut per-bucket curves. Do not present curriculum as a free win."],
      ][st.step];
      put(textG, LINES.map((l, i) => T(24, 442 + i * 22, l, { mono: st.step === 4 && i === 0, fill: i ? "var(--muted)" : "var(--ink)" })),
        T(24, 484, `At ${fmtP(st.p)}: easy ${m[0]}, medium ${m[1]}, hard ${m[2]}, negatives ${m[3]} percent.`, { weight: 600 }));
      svg.setAttribute("aria-label", `Illustrative ${st.kind} schedule at ${fmtP(st.p)} of training: easy ${m[0]}, medium ${m[1]}, hard ${m[2]}, negatives ${m[3]} percent. Head places hold ${(headShare(st.alpha) * 100).toFixed(1)} percent of the signal at power ${st.alpha.toFixed(1)}.`);
    }

    const drawChips = () => put(chipHost, chips("Schedule", [["constant", "Constant mix"], ["easy-first", "Easy first"], ["hard-first", "Hard first"]], st.kind, (v) => { st.kind = v; draw(); }));
    drawChips();
    draw();
    return {
      setStep(i) {
        st.step = clampStep(i, 6);
        st.kind = "easy-first";
        st.p = [0.5, 0.5, 0.5, 0.7, 0.5, 0.5][st.step];
        st.alpha = [0.5, 1, 0.5, 0.5, 0.5, 0.5][st.step];
        setSlider(fieldP, st.p, fmtP);
        setSlider(fieldA, st.alpha, (v) => v.toFixed(1));
        put(note, NOTES[st.step]);
        drawChips();
        draw();
      },
    };
  },
};

export default [episodes, covisibility, hardCases, mapBudget, negatives, curriculum];
