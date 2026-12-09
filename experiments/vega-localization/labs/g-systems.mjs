// Lab G: from model to product. Pure budget functions first (map build throughput, tile sizes,
// level-of-detail storage, query latency), then the browser UI.
// Niantic's published numbers are in NIANTIC. Everything else is Illustrative teaching defaults,
// except the H3 cell sizes, which come from the H3 documentation (source key g-h3).

/** Numbers Niantic Spatial published in its December 2026 Vega posts (keys g-vega-loc, g-vega-intro). */
export const NIANTIC = Object.freeze({
  images: 500000, // images mapped for the district example
  areaM2: 100000, // "more than 100,000 square meters"
  buildSeconds: 300, // "less than 5 minutes"
  queryMs: 100, // "less than 100 ms on average"
});

/** Average H3 hexagon area and edge length (H3 docs, spherical model). Tiles for the lab. */
export const H3 = Object.freeze({
  8: { areaKm2: 0.737327598, edgeKm: 0.53141401 },
  9: { areaKm2: 0.105332513, edgeKm: 0.200786148 },
  10: { areaKm2: 0.015047502, edgeKm: 0.075863783 },
  11: { areaKm2: 0.002149643, edgeKm: 0.028663897 },
});

/** Illustrative teaching defaults. None of these are Vega measurements. */
export const DEFAULTS = Object.freeze({
  placement: "server", // "server" or "device"
  rttMs: 30,
  uplinkMbps: 40,
  imageKB: 60,
  encodeMs: 12,
  decodeMs: 10,
  solverMs: 25,
  hitRate: 0.9,
  gpsErrorM: 30,
  h3Res: 10,
  fineMbPerKm2: 150,
  areaKm2: 100,
  imagesPerKm2: 50000,
});

const HIT_FETCH_MS = 1; // tile already in RAM
const STORAGE_BASE_MS = 8; // server side object-store round trip
const STORAGE_MBPS = 2000; // server side storage bandwidth
const DEVICE_DOWNLINK_MBPS = 50; // phone download link
const BRANCHING = 4; // each coarser level covers 4x the area for the same bytes (S2 style quad tree)
const MEGALOC_DIMS = 8448; // MegaLoc descriptor size (paper, key g-megaloc)

function num(v, name, { min = 0, max = Infinity, open = false } = {}) {
  if (!Number.isFinite(v) || v < min || v > max || (open && v === min)) {
    throw new RangeError(`${name} must be a number ${open ? "above" : "from"} ${min}${max === Infinity ? "" : ` to ${max}`}`);
  }
  return v;
}

// ---------- map build ----------

/** Images per second needed to map `images` in `seconds`. Niantic: 500,000 in 300 s -> 1,666.7/s. */
export function requiredThroughput(images, seconds) {
  return num(images, "images", { open: true }) / num(seconds, "seconds", { open: true });
}

/** Seconds to map `images` at `imagesPerSecond`. */
export function mapBuildSeconds(images, imagesPerSecond) {
  return num(images, "images", { open: true }) / num(imagesPerSecond, "imagesPerSecond", { open: true });
}

/**
 * Upper-bound build time for an area if cost grows linearly with area (Niantic: time scales with area size).
 * shortcut: linear in area, real cost depends on detail too; refine once measured.
 */
export function mapSecondsForArea(areaM2, ref = NIANTIC) {
  return (num(areaM2, "areaM2", { open: true }) * ref.buildSeconds) / ref.areaM2;
}

/** Posing speed: images per second implied by "N images in under S seconds". */
export function registrationRate(images, seconds) {
  return requiredThroughput(images, seconds);
}

// ---------- tiles and level-of-detail storage ----------

/** Expected number of H3 tiles a GPS uncertainty disc touches (Steiner formula for hexagon tiles). */
export function expectedTilesHit(res, radiusM) {
  const t = H3[res];
  if (!t) throw new RangeError("h3Res must be one of 8, 9, 10, 11");
  num(radiusM, "radiusM");
  const area = t.areaKm2 * 1e6;
  const edge = t.edgeKm * 1e3;
  return 1 + (6 * edge * radiusM + Math.PI * radiusM * radiusM) / area;
}

/** Megabytes of one map tile at an LOD level (level 0 = finest). Coarser levels keep fewer bytes per km². */
export function tileMB(fineMbPerKm2, res, level = 0) {
  const t = H3[res];
  if (!t) throw new RangeError("h3Res must be one of 8, 9, 10, 11");
  num(fineMbPerKm2, "fineMbPerKm2", { open: true });
  return (fineMbPerKm2 * t.areaKm2) / BRANCHING ** num(level, "level");
}

/** Total map megabytes for an area at an LOD level. */
export function lodStorageMB(areaKm2, fineMbPerKm2, level = 0) {
  return (num(areaKm2, "areaKm2", { open: true }) * num(fineMbPerKm2, "fineMbPerKm2", { open: true })) / BRANCHING ** num(level, "level");
}

/** Area (km2) that a map of `budgetMB` covers at an LOD level. Same bytes, larger area, relaxed precision. */
export function lodCoverageKm2(budgetMB, fineMbPerKm2, level = 0) {
  return ((num(budgetMB, "budgetMB", { open: true }) / num(fineMbPerKm2, "fineMbPerKm2", { open: true })) * BRANCHING ** num(level, "level"));
}

/** One row per LOD level: what a fixed-size map covers and what the whole area costs. */
export function lodTable(areaKm2, fineMbPerKm2, budgetMB = 3, levels = 5) {
  return Array.from({ length: levels }, (_, level) => ({
    level,
    coverageKm2: lodCoverageKm2(budgetMB, fineMbPerKm2, level),
    areaMB: lodStorageMB(areaKm2, fineMbPerKm2, level),
  }));
}

/** Megabytes of a retrieval index that keeps one global descriptor per mapping image (MegaLoc size by default). */
export function retrievalIndexMB(imagesPerKm2, areaKm2, dims = MEGALOC_DIMS, bytesPerDim = 2) {
  return (num(imagesPerKm2, "imagesPerKm2") * num(areaKm2, "areaKm2") * num(dims, "dims", { open: true }) * num(bytesPerDim, "bytesPerDim", { open: true })) / 1e6;
}

// ---------- query latency ----------

/**
 * End-to-end query latency from stage times. Two paths: tile in cache (hit) or fetched (miss).
 * mean is the average over hits and misses, comparable to Niantic's "less than 100 ms on average".
 * p50Ms and p95Ms come from the two-point mixture, a simplification: real tails come from queueing.
 */
export function queryLatency(params = {}) {
  const p = { ...DEFAULTS, ...params };
  if (p.placement !== "server" && p.placement !== "device") throw new RangeError('placement must be "server" or "device"');
  num(p.rttMs, "rttMs");
  num(p.uplinkMbps, "uplinkMbps", { open: true });
  num(p.imageKB, "imageKB");
  num(p.encodeMs, "encodeMs");
  num(p.decodeMs, "decodeMs");
  num(p.solverMs, "solverMs");
  num(p.hitRate, "hitRate", { max: 1 });
  const tiles = expectedTilesHit(p.h3Res, p.gpsErrorM);
  const missMB = tiles * tileMB(p.fineMbPerKm2, p.h3Res);
  const link = p.placement === "device" ? { baseMs: p.rttMs, mbps: DEVICE_DOWNLINK_MBPS } : { baseMs: STORAGE_BASE_MS, mbps: STORAGE_MBPS };
  const missFetchMs = link.baseMs + (missMB * 8000) / link.mbps;
  const uploadMs = p.placement === "device" ? 0 : p.rttMs + (p.imageKB * 8) / p.uplinkMbps;
  const base = uploadMs + p.encodeMs + p.decodeMs + p.solverMs;
  const hitMs = base + HIT_FETCH_MS;
  const missMs = base + missFetchMs;
  const fetchMeanMs = p.hitRate * HIT_FETCH_MS + (1 - p.hitRate) * missFetchMs;
  const meanMs = base + fetchMeanMs;
  const q = (x) => (x <= p.hitRate ? hitMs : missMs);
  return {
    stages: { upload: uploadMs, encode: p.encodeMs, fetch: fetchMeanMs, decode: p.decodeMs, solver: p.solverMs },
    hitMs,
    missMs,
    missFetchMs,
    meanMs,
    p50Ms: q(0.5),
    p95Ms: q(0.95),
    withinBudget: meanMs <= NIANTIC.queryMs,
    tilesHit: tiles,
    missMB,
    gpuQpsPerDevice: 1000 / (p.encodeMs + p.decodeMs), // one query at a time, no batching
  };
}

// ---------- UI (browser only) ----------

function h(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) n.append(c);
  return n;
}

function svg(tag, attrs = {}, ...kids) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const c of kids.flat()) if (c != null) n.append(c);
  return n;
}

const SLIDERS = [
  ["rttMs", "Network round trip (ms)", 0, 300, 5],
  ["uplinkMbps", "Uplink (Mbps)", 1, 200, 1],
  ["imageKB", "Query image size (KB)", 20, 500, 10],
  ["encodeMs", "Query encode (ms)", 1, 200, 1],
  ["decodeMs", "Map decode (ms)", 1, 200, 1],
  ["solverMs", "Pose solver (ms)", 1, 200, 1],
  ["hitRate", "Tile cache hit rate (%)", 0, 100, 1],
  ["gpsErrorM", "GPS error radius (m)", 0, 200, 5],
  ["fineMbPerKm2", "Fine map size (MB per km²)", 20, 1000, 10],
  ["areaKm2", "Area to cover (km²)", 1, 1000, 1],
];

const STAGES = [
  ["upload", "Upload and round trip", 0.95],
  ["encode", "Query encode", 0.7],
  ["fetch", "Map tile fetch (mean)", 0.5],
  ["decode", "Map decode", 0.32],
  ["solver", "Pose solver", 0.18],
];

const fmt = (x, d = 1) => (Number.isInteger(x) ? String(x) : x.toFixed(d));
const fmtMB = (mb) => (mb >= 1000 ? `${(mb / 1000).toFixed(mb >= 1e5 ? 0 : 1)} GB` : `${mb >= 100 ? mb.toFixed(0) : mb.toFixed(1)} MB`);

const lab = {
  id: "g-latency-budget",
  title: "Latency budget and map storage",
  blurb:
    "Add up upload, encode, tile fetch, decode and solver time for one query and compare the average with Niantic's 100 ms. Then see how many megabytes a map costs at each level of detail. Niantic's numbers are fixed; every other default is Illustrative.",
  mount(root) {
    const state = { ...DEFAULTS, hitRate: DEFAULTS.hitRate * 100 };
    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const controls = h("div", { class: "lab-controls" });
    const outputs = {};

    const placementBtns = ["server", "device"].map((mode) =>
      h("button", {
        type: "button",
        class: "node",
        "aria-pressed": String(state.placement === mode),
        text: mode === "server" ? "Query runs on a server" : "Query runs on the device",
        onclick: () => {
          state.placement = mode;
          placementBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(["server", "device"][i] === mode)));
          render();
        },
      }),
    );

    const resSel = h(
      "select",
      { id: "g-res", onchange: () => { state.h3Res = Number(resSel.value); render(); } },
      ...Object.keys(H3).map((r) => h("option", { value: r, text: `H3 resolution ${r} (${(H3[r].areaKm2 * 1e6).toLocaleString("en-US", { maximumFractionDigits: 0 })} m² per tile)`, ...(Number(r) === state.h3Res ? { selected: "selected" } : {}) })),
    );
    controls.append(h("div", { class: "field" }, h("label", { for: "g-res", text: "Map tile size" }), resSel));

    for (const [key, label, min, max, step] of SLIDERS) {
      const id = `g-${key}`;
      const o = h("output", { for: id, class: "small muted", text: String(state[key]) });
      outputs[key] = o;
      controls.append(
        h(
          "div",
          { class: "field" },
          h("label", { for: id, text: label }),
          h("input", {
            type: "range",
            id,
            min: String(min),
            max: String(max),
            step: String(step),
            value: String(state[key]),
            oninput: (e) => {
              state[key] = Number(e.target.value);
              render();
            },
          }),
          o,
        ),
      );
    }

    root.append(
      h("p", { class: "note" }, h("span", { class: "tag-ev", "data-label": "Illustrative", text: "Illustrative" }), " Stage times, link speeds and map sizes are teaching defaults. Fixed Niantic numbers: under 100 ms average per query, 500,000 images over more than 100,000 m2 in under 5 minutes."),
      h("div", { class: "lab-row" }, ...placementBtns),
      controls,
      out,
    );

    function bar(res) {
      const total = res.meanMs;
      const scale = Math.max(total, NIANTIC.queryMs) * 1.15;
      const W = 640;
      let x = 0;
      const segs = STAGES.map(([key, , op]) => {
        const w = (res.stages[key] / scale) * W;
        const r = svg("rect", { x: String(x), y: "24", width: String(Math.max(w, 0)), height: "36", fill: "var(--accent)", "fill-opacity": String(op), stroke: "var(--line)", "stroke-width": "1" });
        x += w;
        return r;
      });
      const mark = (NIANTIC.queryMs / scale) * W;
      return svg(
        "svg",
        { viewBox: `0 0 ${W} 80`, role: "img", "aria-label": `Stacked bar: mean ${fmt(total)} ms against the 100 ms marker` },
        ...segs,
        svg("line", { x1: String(mark), x2: String(mark), y1: "14", y2: "70", stroke: res.withinBudget ? "var(--good)" : "var(--bad)", "stroke-width": "2" }),
        svg("text", { x: String(Math.min(mark + 4, W - 4)), y: "12", fill: "currentColor", "font-size": "12", "text-anchor": mark + 150 > W ? "end" : "start" }, "Niantic: 100 ms average"),
        svg("text", { x: "0", y: "76", fill: "var(--muted)", "font-size": "11" }, "0 ms"),
      );
    }

    function render() {
      for (const [key] of SLIDERS) outputs[key].textContent = String(state[key]);
      const res = queryLatency({ ...state, hitRate: state.hitRate / 100 });
      const table = lodTable(state.areaKm2, state.fineMbPerKm2);
      const retr = retrievalIndexMB(state.imagesPerKm2, state.areaKm2);
      const tile = tileMB(state.fineMbPerKm2, state.h3Res);
      const wrap = (t, l) => h("div", { class: "table-wrap", role: "region", "aria-label": l, tabindex: "0" }, t);
      out.replaceChildren(
        h(
          "div",
          { class: "lab-controls" },
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Mean latency" }), h("span", { class: "stat-value", text: `${fmt(res.meanMs)} ms` })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Median / p95 (two-point model)" }), h("span", { class: "stat-value", text: `${fmt(res.p50Ms)} / ${fmt(res.p95Ms)} ms` })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Against Niantic's 100 ms average" }), h("span", { class: "stat-value", text: res.withinBudget ? `${fmt(NIANTIC.queryMs - res.meanMs)} ms under` : `${fmt(res.meanMs - NIANTIC.queryMs)} ms over` })),
        ),
        bar(res),
        h("ul", { class: "chips" }, ...STAGES.map(([key, label, op]) => h("li", { class: "chip", text: `${label}: ${fmt(res.stages[key])} ms` }))),
        h(
          "p",
          { class: "small" },
          `On a cache miss the query fetches about ${fmt(res.tilesHit, 2)} tiles of ${fmt(tile, 2)} MB (${fmtMB(res.missMB)}), which takes ${fmt(res.missFetchMs)} ms; a hit takes ${fmt(HIT_FETCH_MS)} ms. Hit path total ${fmt(res.hitMs)} ms, miss path ${fmt(res.missMs)} ms. One GPU doing encode and decode alone, one query at a time, serves about ${fmt(res.gpuQpsPerDevice, 0)} queries per second before batching.`,
        ),
        wrap(
          h(
            "table",
            { class: "table" },
            h("caption", { class: "small muted", text: `Illustrative map storage for ${state.areaKm2} km² at ${state.fineMbPerKm2} MB per km² fine level. Each coarser level keeps a quarter of the bytes per km².` }),
            h("thead", {}, h("tr", {}, ...["LOD level", "Area a 3 MB map covers", "Whole area"].map((t) => h("th", { scope: "col", text: t })))),
            h("tbody", {}, ...table.map((r) => h("tr", {}, h("td", { text: r.level === 0 ? "0 (finest)" : String(r.level) }), h("td", { text: `${fmt(r.coverageKm2, 2)} km²` }), h("td", { text: fmtMB(r.areaMB) })))),
          ),
          "LOD storage",
        ),
        h("p", { class: "small", text: `A retrieval index that keeps one 8,448-number MegaLoc descriptor (16-bit) for each of ${state.imagesPerKm2.toLocaleString("en-US")} mapping images per km² would take ${fmtMB(retr)} for the same area, before any image or feature storage. Illustrative image density.` }),
      );
    }

    render();
  },
};

export default lab;
