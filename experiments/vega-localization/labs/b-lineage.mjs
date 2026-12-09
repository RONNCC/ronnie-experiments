// Lab B: method map. Pure functions first, UI inside mount().
// Every cell carries an evidence label. Numbers marked "Illustrative" are teaching placeholders, not measurements.

export const LABELS = ["Niantic says", "Published research", "Inferred", "Illustrative"];

// better: which direction is good. log: score on a log scale (build time and size span many orders of magnitude).
export const AXES = [
  { id: "buildTime", label: "Map build time", unit: "s", better: "low", log: true },
  { id: "mapSize", label: "Map size", unit: "MB", better: "low", log: true },
  { id: "viewpoint", label: "Viewpoint robustness", unit: "1-5", better: "high", log: false },
  { id: "needsPoses", label: "Needs mapping poses", unit: "0-1", better: "low", log: false },
];

const cell = (value, text, ev, note) => ({ value, text, ev, note });

// value is what the scorer and scatter use; text is what the reader sees.
// Viewpoint robustness is an ordinal score from 1 to 5 that we assign, so it is always Illustrative; the note holds the sourced qualitative claim.
export const METHODS = [
  {
    id: "sfm",
    name: "SfM + local features (hloc style)",
    blurb: "COLMAP-style sparse 3D map, SuperPoint + LightGlue matching, PnP-RANSAC.",
    cells: {
      buildTime: cell(5400, "about 1.5 h", "Published research", "ACE paper, Table 1: the feature-matching group is listed at about 1.5 h on 7-Scenes, with the caveat that such numbers are estimates."),
      mapSize: cell(2000, "about 2 GB", "Published research", "ACE paper, Table 1: hLoc (SuperPoint + SuperGlue) is listed at about 2 GB on 7-Scenes, about 800 MB on Cambridge."),
      viewpoint: cell(2, "Illustrative 2 of 5", "Illustrative", "Niantic says classical approaches struggle when the viewpoint changes too much, because no points are co-visible."),
      needsPoses: cell(0, "no, it estimates poses itself", "Published research", "SfM recovers camera poses from the images (COLMAP)."),
    },
  },
  {
    id: "retrieval",
    name: "Retrieval + matching (no 3D model)",
    blurb: "Keep the images, shortlist with a global descriptor, match, solve.",
    cells: {
      buildTime: cell(30, "about 30 s for the index", "Published research", "FastForward paper: the retrieval index for the Cambridge scenes is computed in 30 seconds."),
      mapSize: cell(500, "Illustrative 500 MB", "Illustrative", "Illustrative: 1,000 mapping JPEGs at 0.5 MB each. Niantic says retrieval systems keep the full image corpus."),
      viewpoint: cell(2, "Illustrative 2 of 5", "Illustrative", "Retrieval needs a visually similar mapping view to exist."),
      needsPoses: cell(1, "yes, to get an absolute pose", "Inferred", "Matches give a relative pose; an absolute pose needs known poses or 3D points for the retrieved images."),
    },
  },
  {
    id: "apr",
    name: "Absolute pose regression (PoseNet)",
    blurb: "One network per scene regresses the 6-DoF pose directly.",
    cells: {
      buildTime: cell(14400, "4 to 24 h", "Published research", "ACE paper, Table 2 lists PoseNet17 training at 4 to 24 h. Plotted at the 4 h low end."),
      mapSize: cell(50, "about 50 MB", "Published research", "ACE paper, Table 2 lists PoseNet17 at 50 MB."),
      viewpoint: cell(1, "Illustrative 1 of 5", "Illustrative", "Sattler et al. show pose regression behaves like image retrieval, so it does not extrapolate to unseen views."),
      needsPoses: cell(1, "yes, as training labels", "Published research", "The network is trained on images with ground-truth poses."),
    },
  },
  {
    id: "dsac",
    name: "Per-scene SCR, end to end (DSAC*)",
    blurb: "Network predicts scene coordinates; differentiable RANSAC trains it end to end.",
    cells: {
      buildTime: cell(54000, "15 h", "Published research", "ACE paper, Table 1: DSAC* (full) is listed at 15 h on a V100."),
      mapSize: cell(28, "28 MB", "Published research", "ACE paper, Table 1: DSAC* (full) is a 28 MB network."),
      viewpoint: cell(2, "Illustrative 2 of 5", "Illustrative", "Per-scene networks only see the views in their own mapping data."),
      needsPoses: cell(1, "yes, RGB and poses", "Published research", "DSAC* needs only RGB images and ground-truth poses in the minimal case."),
    },
  },
  {
    id: "ace",
    name: "Per-scene SCR, fast head (ACE)",
    blurb: "Frozen backbone, small per-scene MLP head trained on a feature buffer.",
    cells: {
      buildTime: cell(300, "5 min", "Published research", "ACE paper, Table 1: 5 minutes of mapping, 291 s on a V100."),
      mapSize: cell(4, "4 MB", "Published research", "ACE paper: the scene is compiled into 4 MB of network weights."),
      viewpoint: cell(2, "Illustrative 2 of 5", "Illustrative", "Niantic says ACE struggled with large viewpoint changes."),
      needsPoses: cell(1, "yes, RGB and poses", "Published research", "ACE paper: RGB images and mapping poses, no depth or 3D model."),
    },
  },
  {
    id: "ace0",
    name: "Per-scene SCR, no poses (ACE0)",
    blurb: "Starts from one image and grows the map by relocalizing and retraining.",
    cells: {
      buildTime: cell(3600, "about 1 h for 10,000 images", "Published research", "ACE0 paper, Figure 1: 10k images posed in roughly 1 hour on a single GPU."),
      mapSize: cell(4, "4 MB", "Published research", "ACE0 paper: the scene network is 4 MB of 16-bit weights."),
      viewpoint: cell(2, "Illustrative 2 of 5", "Illustrative", "Same per-scene representation as ACE."),
      needsPoses: cell(0, "no", "Published research", "ACE0 needs no pose priors and no sequential input."),
    },
  },
  {
    id: "feedforward",
    name: "Feed-forward 3D (DUSt3R, MASt3R, VGGT)",
    blurb: "A pretrained network regresses pointmaps and cameras from images.",
    cells: {
      buildTime: cell(1, "under 1 s (VGGT)", "Published research", "VGGT abstract: reconstructs its input images in under one second. This is reconstruction time, not a compiled map."),
      mapSize: cell(500, "Illustrative 500 MB", "Illustrative", "Illustrative: the images stay, as in retrieval. The model itself is shared."),
      viewpoint: cell(4, "Illustrative 4 of 5", "Illustrative", "MASt3R paper: DUSt3R is robust to extreme viewpoint change, and MASt3R tops the Map-free benchmark at the time of its paper."),
      needsPoses: cell(0, "no", "Published research", "DUSt3R works without camera calibration or poses."),
    },
  },
  {
    id: "fastforward",
    name: "Scene-agnostic (FastForward)",
    blurb: "One forward pass over a fixed budget of mapping features plus the query.",
    cells: {
      buildTime: cell(30, "seconds (retrieval index)", "Published research", "FastForward paper: map preparation is the retrieval index, 30 s on Cambridge. No per-scene training."),
      mapSize: cell(500, "Illustrative 500 MB", "Illustrative", "FastForward paper: unseen-scene methods keep the images and global descriptors. The 500 MB size is Illustrative."),
      viewpoint: cell(4, "Illustrative 4 of 5", "Illustrative", "FastForward paper and page: handles opposing viewpoints and symmetric scenes better than the matchers it compares with."),
      needsPoses: cell(1, "yes", "Published research", "FastForward uses known poses of the mapping images to build ray embeddings and recover scale."),
    },
  },
  {
    id: "vega",
    name: "Vega",
    blurb: "A foundation model compiles a neural map in seconds; images are not needed afterwards.",
    cells: {
      buildTime: cell(5, "seconds", "Niantic says", "Niantic says seconds for thousands of posed images. The 5 s plotted is an Illustrative stand-in for 'seconds'."),
      mapSize: cell(3, "a few MB per street", "Niantic says", "Niantic says an entire street fits in a few megabytes. The 3 MB plotted is an Illustrative stand-in."),
      viewpoint: cell(5, "Illustrative 5 of 5", "Illustrative", "Niantic says Vega handles the most extreme viewpoint cases, including single-image maps."),
      needsPoses: cell(0, "optional", "Niantic says", "Niantic says Vega works with known or unknown camera poses."),
    },
  },
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** Per-axis scores in [0, 1], higher is better, normalised across the given methods. Log axes use log10. Input is not changed. */
export function axisScores(methods, axis) {
  const raw = methods.map((m) => {
    const v = m.cells[axis.id].value;
    return axis.log ? Math.log10(Math.max(v, 1e-9)) : v;
  });
  if (raw.length === 0) return [];
  const lo = Math.min(...raw);
  const hi = Math.max(...raw);
  if (hi === lo) return raw.map(() => 1);
  return raw.map((r) => {
    const t = (r - lo) / (hi - lo);
    return clamp01(axis.better === "low" ? 1 - t : t);
  });
}

/** Weighted mean of axis scores. weights maps axis id to a non-negative number. All-zero weights give 0 for everyone. */
export function scoreMethods(methods, weights, axes = AXES) {
  const per = axes.map((a) => axisScores(methods, a));
  const total = axes.reduce((s, a) => s + Math.max(0, Number(weights[a.id]) || 0), 0);
  return methods.map((m, i) => {
    if (total === 0) return { id: m.id, score: 0 };
    const s = axes.reduce((acc, a, k) => acc + (Math.max(0, Number(weights[a.id]) || 0) * per[k][i]), 0);
    return { id: m.id, score: s / total };
  });
}

/** Methods that pass every filter. maxBuildTime and maxMapSize are optional upper bounds; noPoses drops methods that require mapping poses. */
export function filterMethods(methods, { maxBuildTime = Infinity, maxMapSize = Infinity, noPoses = false } = {}) {
  return methods.filter((m) => {
    const c = m.cells;
    if (c.buildTime.value > maxBuildTime) return false;
    if (c.mapSize.value > maxMapSize) return false;
    if (noPoses && c.needsPoses.value >= 1) return false;
    return true;
  });
}

/** Rank by weighted score, best first. Normalisation uses all given methods, so filter first, then rank. Ties keep input order. */
export function rankMethods(methods, weights, axes = AXES) {
  const scores = scoreMethods(methods, weights, axes);
  return methods
    .map((m, i) => ({ method: m, score: scores[i].score, order: i }))
    .sort((a, b) => b.score - a.score || a.order - b.order);
}

/** Fraction of a method's cells whose evidence is not Illustrative. */
export function evidenceShare(method) {
  const cells = Object.values(method.cells);
  return cells.filter((c) => c.ev !== "Illustrative").length / cells.length;
}

/** Scatter coordinates, log10 map size on x and log10 build time on y. Larger y on screen means a slower build. */
export function scatterPoints(methods, { width = 420, height = 260, pad = 36 } = {}) {
  if (methods.length === 0) return [];
  const xs = methods.map((m) => Math.log10(m.cells.mapSize.value));
  const ys = methods.map((m) => Math.log10(m.cells.buildTime.value));
  const span = (arr) => {
    const lo = Math.min(...arr);
    const hi = Math.max(...arr);
    return [lo, hi === lo ? lo + 1 : hi];
  };
  const [xlo, xhi] = span(xs);
  const [ylo, yhi] = span(ys);
  return methods.map((m, i) => ({
    id: m.id,
    x: pad + ((xs[i] - xlo) / (xhi - xlo)) * (width - 2 * pad),
    y: height - pad - ((ys[i] - ylo) / (yhi - ylo)) * (height - 2 * pad),
  }));
}

export const SHORT_NAMES = {
  sfm: "SfM + hloc",
  retrieval: "Retrieval",
  apr: "PoseNet",
  dsac: "DSAC*",
  ace: "ACE",
  ace0: "ACE0",
  feedforward: "Feed-forward 3D",
  fastforward: "FastForward",
  vega: "Vega",
};

/**
 * Place one text label per point without overlaps. Greedy and deterministic: points in input order, each takes the first
 * candidate offset whose box stays inside the chart and misses every placed label and every point marker.
 * Returns [{id, text, x, y, anchor}] where (x, y) is the text baseline anchor. Box width is estimated at 0.62 em per character.
 */
export function placeLabels(points, { width = 640, height = 340, fontSize = 12.5, gap = 8, marker = 7, avoid = [] } = {}) {
  const hgt = fontSize * 1.1;
  const boxes = [];
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const markerBoxes = [...avoid, ...points.map((p) => ({ x0: p.x - marker, x1: p.x + marker, y0: p.y - marker, y1: p.y + marker }))];
  return points.map((p) => {
    const text = p.text ?? p.id;
    const w = text.length * fontSize * 0.62;
    const cands = [];
    for (const ring of [1, 2, 3, 4]) {
      const d = gap * ring;
      const dy = hgt * 0.35;
      cands.push(
        { x: p.x + d, y: p.y + dy, anchor: "start" },
        { x: p.x - d, y: p.y + dy, anchor: "end" },
        { x: p.x + d, y: p.y - hgt * 0.9 * ring, anchor: "start" },
        { x: p.x + d, y: p.y + hgt * 0.9 * ring + dy, anchor: "start" },
        { x: p.x - d, y: p.y - hgt * 0.9 * ring, anchor: "end" },
        { x: p.x - d, y: p.y + hgt * 0.9 * ring + dy, anchor: "end" },
      );
    }
    const box = (c) => {
      const x0 = c.anchor === "start" ? c.x : c.x - w;
      return { x0, x1: x0 + w, y0: c.y - fontSize * 0.85, y1: c.y + fontSize * 0.25 };
    };
    const ok = (c) => {
      const b = box(c);
      return b.x0 >= 0 && b.x1 <= width && b.y0 >= 0 && b.y1 <= height && !boxes.some((o) => hit(b, o)) && !markerBoxes.some((o) => hit(b, o));
    };
    const pick = cands.find(ok) ?? cands[0];
    boxes.push(box(pick));
    return { id: p.id, text, x: pick.x, y: pick.y, anchor: pick.anchor };
  });
}

export function formatSeconds(s) {
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  return `${(s / 3600).toFixed(1)} h`;
}

export function formatMB(mb) {
  return mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${Math.round(mb)} MB`;
}

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "text") el.textContent = v;
    else el.setAttribute(k, v);
  }
  for (const kid of kids) el.append(kid);
  return el;
}

const SVG_NS = "http://www.w3.org/2000/svg";
function s(tag, attrs, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "text") el.textContent = v;
    else el.setAttribute(k, v);
  }
  for (const kid of kids) el.append(kid);
  return el;
}

export default {
  id: "b-method-map",
  title: "Method map: which family buys you what",
  blurb:
    "Set how much you care about build time, map size, viewpoint robustness and not needing poses, and the methods re-rank. Every cell carries an evidence label: sourced from a paper or a Niantic post, or Illustrative. The scatter shows build time against map size on log scales.",
  mount(root) {
    const weights = { buildTime: 3, mapSize: 2, viewpoint: 3, needsPoses: 1 };
    let noPoses = false;
    let selectedId = "vega";

    const controls = h("div", { class: "lab-controls" });
    const sliders = AXES.map((a) => {
      const id = `b-w-${a.id}`;
      const out = h("span", { class: "small muted" });
      const input = h("input", { id, type: "range", min: "0", max: "5", step: "1", value: String(weights[a.id]) });
      input.addEventListener("input", () => {
        weights[a.id] = Number(input.value);
        render();
      });
      controls.append(h("div", { class: "field" }, h("label", { for: id, text: `Weight: ${a.label}` }), input, out));
      return { a, out };
    });
    const posId = "b-no-poses";
    const posBox = h("input", { id: posId, type: "checkbox" });
    posBox.addEventListener("change", () => {
      noPoses = posBox.checked;
      render();
    });
    controls.append(h("div", { class: "field" }, h("label", { for: posId, text: "Only methods that do not require mapping poses" }), posBox));

    const status = h("p", { class: "small muted", "aria-live": "polite" });
    const list = h("div", { class: "lab-out" });
    const chart = h("div", { class: "lab-out" });
    const detail = h("div", { class: "lab-out", "aria-live": "polite" });
    root.append(controls, status, h("div", { class: "lab-stack" }, list, chart, detail));

    function render() {
      sliders.forEach(({ a, out }) => {
        out.textContent = `${weights[a.id]} of 5 (${a.better === "low" ? "lower is better" : "higher is better"})`;
      });
      const pool = filterMethods(METHODS, { noPoses });
      const ranked = rankMethods(pool, weights);
      const total = AXES.reduce((n, a) => n + weights[a.id], 0);
      status.textContent =
        total === 0
          ? "All weights are zero, so every method scores 0. Raise at least one weight."
          : ranked.length === 0
            ? "No method passes the filter."
            : `${ranked.length} of ${METHODS.length} methods shown. Top: ${ranked[0].method.name}.`;
      if (!ranked.some((r) => r.method.id === selectedId)) selectedId = ranked[0]?.method.id ?? "";

      list.replaceChildren();
      ranked.forEach((r, i) => {
        const btn = h("button", { type: "button", class: r.method.id === selectedId ? "node is-on" : "node", "aria-pressed": r.method.id === selectedId ? "true" : "false", text: `${i + 1}. ${r.method.name}` });
        btn.addEventListener("click", () => {
          selectedId = r.method.id;
          render();
        });
        list.append(
          h("div", { class: "lab-row", style: "display:grid;grid-template-columns:minmax(0,17rem) minmax(80px,1fr) 2.5rem;align-items:center;gap:12px" }, btn, h("div", { class: "bar-track", role: "img", "aria-label": `Score ${(r.score * 100).toFixed(0)} of 100` }, h("div", { class: "bar-fill", style: `width:${(r.score * 100).toFixed(1)}%` })), h("span", { class: "small muted", style: "text-align:right", text: (r.score * 100).toFixed(0) })),
        );
      });

      chart.replaceChildren();
      const W = 640;
      const H = 340;
      const PAD = 48;
      const FONT = 12.5;
      const pts = scatterPoints(pool, { width: W, height: H, pad: PAD });
      const avoid = [
        { x0: 4, x1: 22, y0: H / 2 - 60, y1: H / 2 + 60 },
        { x0: W / 2 - 60, x1: W / 2 + 60, y0: H - 26, y1: H },
      ];
      const labelAt = new Map(placeLabels(pts.map((p) => ({ ...p, text: SHORT_NAMES[p.id] ?? p.id })), { width: W, height: H, fontSize: FONT, avoid }).map((l) => [l.id, l]));
      const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", "aria-label": "Scatter of map build time against map size, both on log scales. Lower left is better." });
      svg.append(s("line", { x1: PAD, y1: H - PAD, x2: W - 12, y2: H - PAD, stroke: "var(--line)" }), s("line", { x1: PAD, y1: 12, x2: PAD, y2: H - PAD, stroke: "var(--line)" }));
      svg.append(s("text", { x: W / 2, y: H - 10, "text-anchor": "middle", "font-size": FONT, fill: "var(--muted)", text: "map size (log) →" }));
      svg.append(s("text", { x: 14, y: H / 2, "font-size": FONT, fill: "var(--muted)", transform: `rotate(-90 14 ${H / 2})`, "text-anchor": "middle", text: "build time (log) →" }));
      for (const p of pts) {
        const sel = p.id === selectedId;
        svg.append(s("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: sel ? 6 : 4.5, fill: sel ? "var(--accent)" : "var(--muted)", stroke: "var(--ink)" }));
        const l = labelAt.get(p.id);
        svg.append(s("text", { x: l.x.toFixed(1), y: l.y.toFixed(1), "text-anchor": l.anchor, "font-size": FONT, "font-weight": sel ? 700 : 400, fill: "var(--ink)", text: l.text }));
      }
      chart.append(svg, h("p", { class: "small muted", text: "Lower left is a fast, small map. Axis values for Vega and for the Illustrative sizes are stand-ins, see the evidence labels." }));

      detail.replaceChildren();
      const cur = pool.find((m) => m.id === selectedId);
      if (!cur) {
        detail.append(h("p", { class: "muted", text: "Select a method to see its evidence." }));
        return;
      }
      detail.append(h("p", {}, h("strong", { text: cur.name }), document.createTextNode(`. ${cur.blurb}`)));
      const tbody = h("tbody");
      for (const a of AXES) {
        const c = cur.cells[a.id];
        tbody.append(h("tr", {}, h("th", { scope: "row", text: a.label }), h("td", { text: c.text }), h("td", {}, h("span", { class: "tag-ev", "data-label": c.ev, text: c.ev })), h("td", { class: "small muted", text: c.note })));
      }
      detail.append(
        h("div", { class: "table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", { scope: "col", text: "Axis" }), h("th", { scope: "col", text: "Value" }), h("th", { scope: "col", text: "Evidence" }), h("th", { scope: "col", text: "Note" }))), tbody)),
        h("p", { class: "small muted", text: `Share of cells with a source: ${(evidenceShare(cur) * 100).toFixed(0)}%. Build time ${formatSeconds(cur.cells.buildTime.value)} and size ${formatMB(cur.cells.mapSize.value)} are the plotted values.` }),
      );
    }
    render();
  },
};
