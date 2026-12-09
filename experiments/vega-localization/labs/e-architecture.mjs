// Chapter E labs: token budget for a neural map, and attention cost of compiling it.
// Pure functions first (Node-testable), UI after. No DOM access at import time.
// Every design number here is Illustrative or computed from the inputs; Niantic has not published Vega's map layout.

// Illustrative reading of Niantic's phrase "an entire street in just a few megabytes" (MB = 1,000,000 bytes).
export const FEW_MB_BAND = Object.freeze([2e6, 5e6]);
export const BYTES_PER_VALUE = Object.freeze({ fp32: 4, fp16: 2, int8: 1 });

function pos(name, v) {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) throw new RangeError(`${name} must be a number above 0`);
  return v;
}

/** Bytes of a map made of `tokens` vectors of `dim` values at `bytesPerValue` each. */
export function mapBytes({ tokens, dim, bytesPerValue }) {
  return pos("tokens", tokens) * pos("dim", dim) * pos("bytesPerValue", bytesPerValue);
}

/** Map tokens per square meter of covered area. */
export function tokensPerM2({ tokens, areaM2 }) {
  return pos("tokens", tokens) / pos("areaM2", areaM2);
}

/** Side of the square ground cell one token covers if tokens tile the area evenly. */
export function cellSizeM({ tokens, areaM2 }) {
  return Math.sqrt(pos("areaM2", areaM2) / pos("tokens", tokens));
}

/** Area that a token budget covers at a chosen cell side. */
export function areaAtCell({ tokens, cellM }) {
  return pos("tokens", tokens) * pos("cellM", cellM) ** 2;
}

/** Tokens needed to cover an area at a chosen cell side (rounded up). */
export function tokensToCover({ areaM2, cellM }) {
  return Math.ceil(pos("areaM2", areaM2) / pos("cellM", cellM) ** 2);
}

/** Largest token count that fits in a byte budget. */
export function tokensForBytes({ bytes, dim, bytesPerValue }) {
  return Math.floor(pos("bytes", bytes) / (pos("dim", dim) * pos("bytesPerValue", bytesPerValue)));
}

/**
 * Level-of-detail ladder at a fixed token budget (so fixed bytes): each level doubles the cell side,
 * which covers 4x the area. Level 0 is the finest. Illustrative model of "same storage, larger area, relaxed precision".
 */
export function lodLevels({ tokens, areaM2, levels = 5 }) {
  if (!Number.isInteger(levels) || levels < 1) throw new RangeError("levels must be an integer of 1 or more");
  const cell0 = cellSizeM({ tokens, areaM2 });
  return Array.from({ length: levels }, (_, level) => ({
    level,
    cellM: cell0 * 2 ** level,
    areaM2: areaM2 * 4 ** level,
  }));
}

/** Where a map of this many bytes sits against the "few MB" band. */
export function fewMbVerdict(bytes, band = FEW_MB_BAND) {
  pos("bytes", bytes);
  if (bytes < band[0]) return "below";
  if (bytes > band[1]) return "above";
  return "within";
}

export function formatBytes(bytes) {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(2)} MB`;
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(1)} KB`;
  return `${Math.round(bytes)} B`;
}

// ---------- attention cost ----------

/** FLOPs of one full self-attention layer over L tokens of width d: QK^T and AV, 2*L*L*d each (projections excluded). */
export function fullAttentionFlops({ tokens, dim }) {
  return 4 * pos("tokens", tokens) ** 2 * pos("dim", dim);
}

/** FLOPs of one cross-attention layer from M latents to L tokens of width d. */
export function crossAttentionFlops({ latents, tokens, dim }) {
  return 4 * pos("latents", latents) * pos("tokens", tokens) * pos("dim", dim);
}

/** Bytes of a naively materialized score matrix for one head. */
export function scoreMatrixBytes({ rows, cols, bytesPerValue = 2 }) {
  return pos("rows", rows) * pos("cols", cols) * pos("bytesPerValue", bytesPerValue);
}

/**
 * Cost of compiling `images` mapping images, one layer, per head for the score matrix.
 * "full" = self-attention over every mapping token. "cross" = M latents attending to every mapping token,
 * plus M x M latent self-attention (constant in images).
 */
export function attentionCosts({ images, tokensPerImage, dim, latents, bytesPerValue = 2 }) {
  const tokens = pos("images", images) * pos("tokensPerImage", tokensPerImage);
  const fullFlops = fullAttentionFlops({ tokens, dim });
  const crossFlops = crossAttentionFlops({ latents, tokens, dim });
  const latentSelfFlops = fullAttentionFlops({ tokens: latents, dim });
  return {
    tokens,
    fullFlops,
    crossFlops,
    latentSelfFlops,
    compiledFlops: crossFlops + latentSelfFlops,
    ratio: fullFlops / (crossFlops + latentSelfFlops),
    fullScoreBytes: scoreMatrixBytes({ rows: tokens, cols: tokens, bytesPerValue }),
    crossScoreBytes: scoreMatrixBytes({ rows: latents, cols: tokens, bytesPerValue }),
  };
}

/** Image count above which latent cross-attention (ignoring the constant latent self-attention) is cheaper than full attention. */
export function crossoverImages({ latents, tokensPerImage }) {
  return pos("latents", latents) / pos("tokensPerImage", tokensPerImage);
}

/** Costs at each image count, for charting. */
export function costSeries(imageCounts, params) {
  return imageCounts.map((images) => ({ images, ...attentionCosts({ ...params, images }) }));
}

export function formatCount(n) {
  if (n >= 1e15) return `${(n / 1e15).toFixed(2)} P`;
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)} T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} G`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)} M`;
  return `${Math.round(n).toLocaleString("en-US")}`;
}

// ---------- UI ----------

function h(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}

const tag = (label) => h("span", { class: "tag-ev", "data-label": label, text: label });
const stat = (label, value) =>
  h("div", { class: "stat" }, h("span", { class: "stat-label", text: label }), h("span", { class: "stat-value", text: value }));

const PRESETS = [
  { id: "street", name: "Street 200 m × 20 m", areaM2: 4000 },
  { id: "block", name: "Block 20,000 m²", areaM2: 20000 },
  { id: "district", name: "District 100,000 m²", areaM2: 100000 },
];

const tokenBudget = {
  id: "e-token-budget",
  title: "Token budget: how big is the neural map?",
  blurb:
    "Map size is tokens × dimension × bytes. Move the sliders and watch size, ground cell and level-of-detail coverage. The defaults are Illustrative; Niantic has not published Vega's token count or map size.",
  mount(root) {
    let areaM2 = 4000;
    let log2Tokens = 12;
    let dim = 512;
    let bpvName = "fp16";

    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const areaVal = h("span", { class: "small muted" });
    const tokVal = h("span", { class: "small muted" });
    const dimVal = h("span", { class: "small muted" });

    const slider = (id, min, max, step, value, onInput) =>
      h("input", { id, type: "range", min: String(min), max: String(max), step: String(step), value: String(value), oninput: (e) => onInput(Number(e.target.value)) });

    const areaIn = slider("e-tb-area", 500, 200000, 500, areaM2, (v) => { areaM2 = v; render(); });
    const tokIn = slider("e-tb-tokens", 8, 17, 1, log2Tokens, (v) => { log2Tokens = v; render(); });
    const dimIn = slider("e-tb-dim", 64, 2048, 64, dim, (v) => { dim = v; render(); });
    const bpvSel = h("select", { id: "e-tb-bytes", onchange: (e) => { bpvName = e.target.value; render(); } },
      h("option", { value: "fp16", text: "fp16 (2 bytes)" }), h("option", { value: "int8", text: "int8 (1 byte)" }));

    const presetBtns = PRESETS.map((p) => h("button", {
      type: "button", class: "node", "aria-pressed": "false", id: `e-tb-preset-${p.id}`,
      onclick: () => { areaM2 = p.areaM2; areaIn.value = String(areaM2); render(); },
    }, p.name));

    root.append(
      h("div", { class: "lab-controls" },
        h("div", { class: "field" }, h("label", { for: "e-tb-area", text: "Area to cover, m²" }), areaIn, areaVal),
        h("div", { class: "field" }, h("label", { for: "e-tb-tokens", text: "Map tokens (powers of two)" }), tokIn, tokVal),
        h("div", { class: "field" }, h("label", { for: "e-tb-dim", text: "Token dimension" }), dimIn, dimVal),
        h("div", { class: "field" }, h("label", { for: "e-tb-bytes", text: "Bytes per value" }), bpvSel)),
      h("div", { class: "chips", role: "group", "aria-label": "Area presets" }, presetBtns),
      out,
    );

    function render() {
      const tokens = 2 ** log2Tokens;
      const bpv = BYTES_PER_VALUE[bpvName];
      const bytes = mapBytes({ tokens, dim, bytesPerValue: bpv });
      const cell = cellSizeM({ tokens, areaM2 });
      const verdict = fewMbVerdict(bytes);
      const lods = lodLevels({ tokens, areaM2, levels: 5 });
      areaVal.textContent = ` ${areaM2.toLocaleString("en-US")} m²`;
      tokVal.textContent = ` ${tokens.toLocaleString("en-US")}`;
      dimVal.textContent = ` ${dim}`;
      PRESETS.forEach((p, i) => presetBtns[i].setAttribute("aria-pressed", String(p.areaM2 === areaM2)));
      const verdictText = { below: "below the few-MB band", within: "inside the few-MB band", above: "above the few-MB band" }[verdict];
      out.replaceChildren(
        h("div", { class: "lab-row" },
          stat("Map size", formatBytes(bytes)),
          stat("Tokens per m²", tokensPerM2({ tokens, areaM2 }).toFixed(3)),
          stat("Ground cell per token", `${cell.toFixed(2)} m`)),
        h("div", { class: "bar-track", role: "img", "aria-label": `Map size ${formatBytes(bytes)} on a 0 to 10 MB scale` },
          h("div", { class: "bar-fill", style: `width:${Math.min(100, (bytes / 10e6) * 100).toFixed(1)}%` })),
        h("p", { class: "small" }, tag("Illustrative"), ` The map is ${verdictText} of ${FEW_MB_BAND[0] / 1e6} to ${FEW_MB_BAND[1] / 1e6} MB, our reading of "a few megabytes". `,
          tag("Niantic says"), " an entire street fits in a few megabytes; it gave no street size or token count."),
        h("div", { class: "table-wrap" },
          h("table", {},
            h("caption", { class: "small muted", text: "Illustrative level-of-detail ladder at a fixed token budget: cell side and area covered per level." }),
            h("thead", {}, h("tr", {}, h("th", { scope: "col", text: "LOD level" }), h("th", { scope: "col", text: "Cell side" }), h("th", { scope: "col", text: "Area at this size" }))),
            h("tbody", {}, lods.map((l) => h("tr", {},
              h("td", { text: l.level === 0 ? "0 (finest)" : String(l.level) }),
              h("td", { text: `${l.cellM.toFixed(2)} m` }),
              h("td", { text: `${Math.round(l.areaM2).toLocaleString("en-US")} m²` })))))),
        h("p", { class: "note", text: "Each LOD level doubles the cell side and quadruples the area at the same bytes. The exact LOD mechanism in Vega is unpublished; this is a teaching model." }),
      );
    }
    render();
  },
};

export const attentionLab = {
  id: "e-attention-cost",
  title: "Attention cost: compile through latents, or attend over everything?",
  blurb:
    "Full self-attention over all mapping tokens grows with the square of the image count. M latents cross-attending to them grow linearly. One layer, FLOPs counted as 4 × rows × columns × width. Defaults are Illustrative.",
  mount(root) {
    let log10Images = 3;
    let tokensPerImage = 768;
    let latents = 4096;
    let dim = 512;

    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const imgVal = h("span", { class: "small muted" });
    const tpiVal = h("span", { class: "small muted" });
    const latVal = h("span", { class: "small muted" });
    const dimVal = h("span", { class: "small muted" });
    const slider = (id, min, max, step, value, onInput) =>
      h("input", { id, type: "range", min: String(min), max: String(max), step: String(step), value: String(value), oninput: (e) => onInput(Number(e.target.value)) });

    root.append(
      h("div", { class: "lab-controls" },
        h("div", { class: "field" }, h("label", { for: "e-ac-images", text: "Mapping images (log scale)" }), slider("e-ac-images", 0, 5, 0.25, log10Images, (v) => { log10Images = v; render(); }), imgVal),
        h("div", { class: "field" }, h("label", { for: "e-ac-tpi", text: "Tokens per image" }), slider("e-ac-tpi", 192, 3072, 192, tokensPerImage, (v) => { tokensPerImage = v; render(); }), tpiVal),
        h("div", { class: "field" }, h("label", { for: "e-ac-lat", text: "Latent tokens M" }), slider("e-ac-lat", 512, 16384, 512, latents, (v) => { latents = v; render(); }), latVal),
        h("div", { class: "field" }, h("label", { for: "e-ac-dim", text: "Width d" }), slider("e-ac-dim", 128, 1024, 128, dim, (v) => { dim = v; render(); }), dimVal)),
      out,
    );

    function chart(params, images) {
      const counts = Array.from({ length: 21 }, (_, i) => 10 ** (i * 0.25));
      const series = costSeries(counts, params);
      const W = 560, H = 320, L = 72, B = 56, T = 14, R = 44;
      const ys = series.flatMap((s) => [Math.log10(s.fullFlops), Math.log10(s.compiledFlops)]);
      const yMin = Math.floor(Math.min(...ys)), yMax = Math.ceil(Math.max(...ys));
      const x = (n) => L + (Math.log10(n) / 5) * (W - L - R);
      const y = (f) => T + (1 - (Math.log10(f) - yMin) / (yMax - yMin || 1)) * (H - T - B);
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "Log-log chart: full self-attention FLOPs versus latent cross-attention FLOPs as mapping images grow");
      svg.style.width = "100%";
      svg.style.height = "auto";
      svg.style.display = "block";
      const mk = (tagName, attrs, text) => { const n = document.createElementNS(ns, tagName); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text) n.textContent = text; return n; };
      const txt = { fill: "var(--muted)", "font-size": "12" };
      const yStep = Math.max(1, Math.ceil((yMax - yMin) / 6));
      const xTicks = [0, 1, 2, 3, 4, 5].map((e) => [10 ** e, (10 ** e).toLocaleString("en-US")]);
      const yTicks = [];
      for (let e = yMin; e <= yMax; e += yStep) yTicks.push(e);
      svg.append(
        mk("line", { x1: L, y1: T, x2: L, y2: H - B, stroke: "var(--line)" }),
        mk("line", { x1: L, y1: H - B, x2: W - R, y2: H - B, stroke: "var(--line)" }),
        ...xTicks.flatMap(([n, label]) => [
          mk("line", { x1: x(n), y1: H - B, x2: x(n), y2: H - B + 4, stroke: "var(--line)" }),
          mk("text", { ...txt, x: x(n), y: H - B + 18, "text-anchor": "middle" }, label),
        ]),
        ...yTicks.flatMap((e) => {
          const yy = T + (1 - (e - yMin) / (yMax - yMin || 1)) * (H - T - B);
          return [
            mk("line", { x1: L - 4, y1: yy, x2: L, y2: yy, stroke: "var(--line)" }),
            mk("text", { ...txt, x: L - 8, y: yy + 4, "text-anchor": "end" }, `1e${e}`),
          ];
        }),
        mk("text", { ...txt, x: (L + W - R) / 2, y: H - 8, "text-anchor": "middle" }, "Mapping images (log scale)"),
        mk("text", { ...txt, x: 14, y: (T + H - B) / 2, "text-anchor": "middle", transform: `rotate(-90 14 ${(T + H - B) / 2})` }, "FLOPs per layer (log scale)"),
        mk("polyline", { fill: "none", stroke: "var(--bad)", "stroke-width": "2", points: series.map((s) => `${x(s.images).toFixed(1)},${y(s.fullFlops).toFixed(1)}`).join(" ") }),
        mk("polyline", { fill: "none", stroke: "var(--good)", "stroke-width": "2", points: series.map((s) => `${x(s.images).toFixed(1)},${y(s.compiledFlops).toFixed(1)}`).join(" ") }),
        mk("circle", { cx: x(images), cy: y(attentionCosts({ ...params, images }).fullFlops), r: 4, fill: "var(--bad)" }),
        mk("circle", { cx: x(images), cy: y(attentionCosts({ ...params, images }).compiledFlops), r: 4, fill: "var(--good)" }),
      );
      return svg;
    }

    function render() {
      const images = Math.round(10 ** log10Images);
      const params = { tokensPerImage, dim, latents };
      const c = attentionCosts({ images, ...params });
      imgVal.textContent = ` ${images.toLocaleString("en-US")} images`;
      tpiVal.textContent = ` ${tokensPerImage}`;
      latVal.textContent = ` ${latents.toLocaleString("en-US")}`;
      dimVal.textContent = ` ${dim}`;
      out.replaceChildren(
        h("div", { class: "lab-row" },
          stat("Mapping tokens", c.tokens.toLocaleString("en-US")),
          stat("Full self-attention", `${formatCount(c.fullFlops)} FLOPs`),
          stat("Latent compile", `${formatCount(c.compiledFlops)} FLOPs`),
          stat("Full ÷ latent", `${c.ratio.toFixed(1)}×`)),
        h("p", { class: "small", text: `Naive score matrix, one head, fp16: full ${formatBytes(c.fullScoreBytes)} versus latent ${formatBytes(c.crossScoreBytes)}. Flash-style kernels avoid storing it, but not the FLOPs.` }),
        chart(params, images),
        h("p", { class: "small", text: "Red: full self-attention over all mapping tokens. Green: M latents cross-attending to them, plus M × M latent self-attention. Both axes log." }),
        h("p", { class: "note" }, tag("Illustrative"), ` The latent path is cheaper once there are more than ${crossoverImages({ latents, tokensPerImage }).toFixed(1)} images' worth of tokens. Per-image encoding cost, the same in both, is not counted. Niantic has not said how Vega compiles its map.`),
      );
    }
    render();
  },
};

export default tokenBudget;
