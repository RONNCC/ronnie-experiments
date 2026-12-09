// Chapter C lab: data budget. places x captures x images -> storage, episodes per epoch,
// decode throughput and GPU-hours. Pure functions first (Node-testable), UI after.
// Every default is Illustrative, anchored to two words from Niantic's Vega localization post:
// "hundreds of thousands of places" and "hundreds of millions of images".

export const DEFAULTS = Object.freeze({
  places: 300_000, // Illustrative pick inside "hundreds of thousands"
  capturesPerPlace: 4, // Illustrative
  imagesPerCapture: 250, // Illustrative: places x captures x images = 300 million, "hundreds of millions"
  kbPerImage: 400, // Illustrative: a compressed phone frame, decimal kilobytes
  episodesPerPlace: 16, // Illustrative: episodes drawn from each place per epoch
  imagesPerEpisode: 64, // Illustrative: mapping images plus queries in one episode
  epochs: 10, // Illustrative
  imagesPerSecPerGpu: 200, // Illustrative training throughput of one GPU
  gpus: 256, // Illustrative
  decodeImagesPerSecPerCore: 150, // Illustrative JPEG decode plus resize, one CPU core
});

const KEYS = Object.keys(DEFAULTS);

/**
 * Data budget of a training corpus. Units: bytes are decimal (1 KB = 1000 bytes).
 * An "epoch" here is a fixed number of episodes per place, not a pass over every image,
 * so passesPerEpoch says how much of the corpus one epoch actually touches.
 * @param {Partial<typeof DEFAULTS>} [overrides]
 */
export function dataBudget(overrides = {}) {
  const p = { ...DEFAULTS, ...overrides };
  for (const k of KEYS) {
    if (typeof p[k] !== "number" || !Number.isFinite(p[k]) || p[k] <= 0) {
      throw new RangeError(`${k} must be a finite number above 0`);
    }
  }
  const totalImages = p.places * p.capturesPerPlace * p.imagesPerCapture;
  const storageBytes = totalImages * p.kbPerImage * 1000;
  const episodesPerEpoch = p.places * p.episodesPerPlace;
  const imagesPerEpoch = episodesPerEpoch * p.imagesPerEpisode;
  const clusterImagesPerSec = p.gpus * p.imagesPerSecPerGpu;
  const epochHours = imagesPerEpoch / clusterImagesPerSec / 3600;
  const wallClockHours = p.epochs * epochHours;
  const gpuHours = p.epochs * imagesPerEpoch / p.imagesPerSecPerGpu / 3600;
  return {
    totalImages,
    imagesPerPlace: p.capturesPerPlace * p.imagesPerCapture,
    storageBytes,
    episodesPerEpoch,
    imagesPerEpoch,
    passesPerEpoch: imagesPerEpoch / totalImages,
    clusterImagesPerSec,
    decodeCores: Math.ceil(clusterImagesPerSec / p.decodeImagesPerSecPerCore),
    readBytesPerSec: clusterImagesPerSec * p.kbPerImage * 1000,
    epochHours,
    wallClockHours,
    gpuHours,
  };
}

/** 1234567 -> "1.2 M". */
export function fmtCount(n) {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(1)} B`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(1)} M`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1)} k`;
  return String(Math.round(n));
}

/** Decimal bytes -> "120.0 TB". */
export function fmtBytes(n) {
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let i = 0;
  let v = n;
  while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Hours -> "17 h" or "3.2 days". */
export function fmtHours(h) {
  return h >= 72 ? `${(h / 24).toFixed(1)} days` : `${h.toFixed(h < 10 ? 1 : 0)} h`;
}

// ---------- UI ----------

function h(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}

const SLIDERS = [
  { key: "places", label: "Places", min: 50_000, max: 1_000_000, step: 10_000, fmt: fmtCount },
  { key: "capturesPerPlace", label: "Independent captures per place", min: 1, max: 12, step: 1, fmt: String },
  { key: "imagesPerCapture", label: "Images per capture", min: 50, max: 1000, step: 25, fmt: String },
  { key: "kbPerImage", label: "Compressed size per image (KB)", min: 50, max: 2000, step: 50, fmt: String },
  { key: "episodesPerPlace", label: "Episodes drawn per place per epoch", min: 1, max: 64, step: 1, fmt: String },
  { key: "imagesPerEpisode", label: "Images per episode (map + queries)", min: 8, max: 256, step: 8, fmt: String },
  { key: "epochs", label: "Epochs", min: 1, max: 50, step: 1, fmt: String },
  { key: "imagesPerSecPerGpu", label: "Images per second per GPU", min: 20, max: 1000, step: 10, fmt: String },
  { key: "gpus", label: "GPUs", min: 8, max: 2048, step: 8, fmt: String },
  { key: "decodeImagesPerSecPerCore", label: "Decode images per second per CPU core", min: 50, max: 500, step: 10, fmt: String },
];

const BAR_REFS = { passes: 1, days: 7, gpuHours: 10_000 };

export default {
  id: "c-data-budget",
  title: "Data budget: places, captures and images become storage, throughput and GPU-hours",
  blurb: "Move the sliders from the defaults, which sit inside Niantic's words hundreds of thousands of places and hundreds of millions of images, and watch where the data loader or the cluster becomes the bottleneck.",
  mount(root) {
    const p = { ...DEFAULTS };
    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const valueEls = {};

    const controls = SLIDERS.map((s) => {
      const id = `c-budget-${s.key}`;
      const val = h("span", { class: "small muted" });
      valueEls[s.key] = val;
      const input = h("input", {
        id, type: "range", min: String(s.min), max: String(s.max), step: String(s.step), value: String(p[s.key]),
        oninput: (e) => { p[s.key] = Number(e.target.value); render(); },
      });
      return h("div", { class: "field" }, h("label", { for: id, text: s.label }), input, val);
    });

    const stat = (label, value) => h("div", { class: "stat" },
      h("span", { class: "stat-label", text: label }), h("span", { class: "stat-value", text: value }));

    const bar = (label, text, frac) => h("div", { class: "lab-stack" },
      h("span", { class: "small", text: `${label}: ${text}` }),
      h("div", { class: "bar-track", role: "img", "aria-label": `${label}: ${text}` },
        h("div", { class: "bar-fill", style: `width:${(Math.min(Math.max(frac, 0), 1) * 100).toFixed(1)}%` })));

    root.append(
      h("p", { class: "small" },
        h("span", { class: "tag-ev", "data-label": "Illustrative", text: "Illustrative" }),
        " Every default here is a teaching number. Niantic says Vega trained on hundreds of thousands of places and hundreds of millions of images; it publishes no capture counts, image sizes, throughput or cluster size."),
      h("div", { class: "lab-controls" }, controls),
      out,
    );

    function render() {
      for (const s of SLIDERS) valueEls[s.key].textContent = ` ${s.fmt(p[s.key])}`;
      const b = dataBudget(p);
      out.replaceChildren(
        h("div", { class: "lab-row" },
          stat("Total images", fmtCount(b.totalImages)),
          stat("Storage", fmtBytes(b.storageBytes)),
          stat("Episodes per epoch", fmtCount(b.episodesPerEpoch)),
          stat("Images decoded per epoch", fmtCount(b.imagesPerEpoch))),
        h("div", { class: "lab-row" },
          stat("Loader must sustain", `${fmtCount(b.clusterImagesPerSec)} img/s`),
          stat("Decode cores needed", fmtCount(b.decodeCores)),
          stat("Read bandwidth", `${fmtBytes(b.readBytesPerSec)}/s`),
          stat("GPU-hours", fmtCount(b.gpuHours)),
          stat("Wall-clock", fmtHours(b.wallClockHours))),
        bar("Share of the corpus one epoch touches", `${(b.passesPerEpoch * 100).toFixed(0)}% (bar caps at 100%)`, b.passesPerEpoch / BAR_REFS.passes),
        bar("Wall-clock against a 7-day Illustrative budget", fmtHours(b.wallClockHours), b.wallClockHours / (BAR_REFS.days * 24)),
        bar("GPU-hours against a 10,000 GPU-hour Illustrative budget", fmtCount(b.gpuHours), b.gpuHours / BAR_REFS.gpuHours),
        h("p", { class: "note", text: `Corpus: ${fmtCount(b.imagesPerPlace)} images per place across ${p.capturesPerPlace} captures. An epoch is episodes per place times places, so it can touch more or less than the whole corpus. GPU-hours = epochs x images per epoch / images per second per GPU / 3600. Decode cores = cluster images per second / decode rate per core. Storage uses decimal units and ignores replication, derived data and maps.` }),
      );
    }
    render();
  },
};
