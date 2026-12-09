// Chapter D lab: episode sampler. A seeded toy world of places, each captured several times at
// different times and viewpoints. Pure functions first (Node-testable), UI after.
// No DOM access at import time. Every default below is Illustrative, except the 0.2 to 0.85
// overlap band, which is the range FastForward (ICLR 2026) reports for choosing mapping images.

/** Camera field of view and range, shared by every toy camera. Illustrative. */
export const FOV = (70 * Math.PI) / 180;
export const RANGE = 40;
/** A query counts as out of the map when it overlaps no map image by more than this. Illustrative. */
export const NEG_MAX_OVERLAP = 0.02;

/** Illustrative sampler knobs. minOverlap and maxOverlap copy the band FastForward reports; the rest are teaching values. */
export const DEFAULT_KNOBS = {
  mapSize: 5,
  minOverlap: 0.2,
  maxOverlap: 0.85,
  minGapDays: 30,
  nightFraction: 0.25,
  negativeFraction: 0.1,
};

/** Small seeded generator (mulberry32). Same seed, same stream, on every machine. */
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

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

/** k items without replacement, partial Fisher-Yates on a copy. */
function take(arr, k, rng) {
  const a = arr.slice();
  const n = Math.min(k, a.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rng() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** Points on the boundary of a round object, each with an outward normal. A camera sees a point only if the normal faces it. */
export function makePlace(radius, pointCount = 72, rng = mulberry32(1)) {
  if (!(radius > 0) || !Number.isInteger(pointCount) || pointCount < 3) throw new RangeError("radius > 0 and at least 3 points");
  const points = [];
  for (let i = 0; i < pointCount; i++) {
    const th = (2 * Math.PI * i) / pointCount;
    const r = radius * (0.9 + 0.2 * rng());
    points.push({ x: r * Math.cos(th), y: r * Math.sin(th), nx: Math.cos(th), ny: Math.sin(th) });
  }
  return { radius, points };
}

/** 1 for each point a camera sees: in range, inside the field of view, and facing the camera. */
export function visibleMask(cam, place) {
  const mask = new Uint8Array(place.points.length);
  const hx = Math.cos(cam.yaw);
  const hy = Math.sin(cam.yaw);
  const cosHalf = Math.cos((cam.fov ?? FOV) / 2);
  const range = cam.range ?? RANGE;
  for (let i = 0; i < place.points.length; i++) {
    const p = place.points[i];
    const dx = p.x - cam.x;
    const dy = p.y - cam.y;
    const d = Math.hypot(dx, dy);
    if (d > range || d < 0.5) continue;
    if ((dx * hx + dy * hy) / d < cosHalf) continue;
    if (p.nx * -dx + p.ny * -dy <= 0) continue;
    mask[i] = 1;
  }
  return mask;
}

/** Co-visibility of two cameras: shared visible points over points either sees (intersection over union). 0 when neither sees anything. */
export function overlap(a, b, place) {
  const ma = a.mask ?? visibleMask(a, place);
  const mb = b.mask ?? visibleMask(b, place);
  let inter = 0;
  let union = 0;
  for (let i = 0; i < ma.length; i++) {
    if (ma[i] && mb[i]) inter++;
    if (ma[i] || mb[i]) union++;
  }
  return union === 0 ? 0 : inter / union;
}

/** Share of the points the query sees that at least one map camera also sees. */
export function queryCoverage(query, maps, place) {
  const mq = query.mask ?? visibleMask(query, place);
  const masks = maps.map((m) => m.mask ?? visibleMask(m, place));
  let seen = 0;
  let covered = 0;
  for (let i = 0; i < mq.length; i++) {
    if (!mq[i]) continue;
    seen++;
    if (masks.some((m) => m[i])) covered++;
  }
  return seen === 0 ? 0 : covered / seen;
}

/**
 * A seeded world. Each place has a round object, 2 to 4 captures with their own capture day and
 * a day or night flag, and `frames` cameras per capture sweeping an arc around the object.
 */
export function buildWorld({ seed = 7, places = 24, frames = 16 } = {}) {
  if (!Number.isInteger(places) || places < 1 || !Number.isInteger(frames) || frames < 2) throw new RangeError("places >= 1 and frames >= 2");
  const rng = mulberry32(seed);
  const world = { seed, places: [] };
  for (let p = 0; p < places; p++) {
    const place = { id: p, ...makePlace(4 + 8 * rng(), 72, rng), captures: [] };
    const nCaps = 2 + Math.floor(rng() * 3);
    let t = Math.floor(rng() * 2000);
    for (let c = 0; c < nCaps; c++) {
      if (c > 0) t += rng() < 0.3 ? Math.floor(rng() * 3) : 20 + Math.floor(rng() * 1200);
      const cap = { id: `${p}.${c}`, t, night: rng() < 0.3, cams: [] };
      const start = 2 * Math.PI * rng();
      const sweep = (Math.PI / 2) * (1 + 3 * rng());
      const rho0 = place.radius + 3 + 10 * rng();
      for (let f = 0; f < frames; f++) {
        const phi = start + (sweep * f) / frames;
        const rho = rho0 + 2 * Math.sin(f * 0.7 + c);
        const x = rho * Math.cos(phi);
        const y = rho * Math.sin(phi);
        const yaw = Math.atan2(-y, -x) + (rng() - 0.5) * 0.9;
        const cam = { x, y, yaw, cap: cap.id, frame: f, t, night: cap.night };
        cam.mask = visibleMask(cam, place);
        cap.cams.push(cam);
      }
      place.captures.push(cap);
    }
    world.places.push(place);
  }
  return world;
}

/** Fill in missing knobs and reject values that cannot make an episode. */
export function validateKnobs(knobs = {}) {
  const k = { ...DEFAULT_KNOBS, ...knobs };
  if (!Number.isInteger(k.mapSize) || k.mapSize < 1 || k.mapSize > 64) throw new RangeError("mapSize must be an integer from 1 to 64");
  if (!(k.minOverlap >= 0 && k.maxOverlap <= 1 && k.minOverlap <= k.maxOverlap)) throw new RangeError("need 0 <= minOverlap <= maxOverlap <= 1");
  if (!Number.isFinite(k.minGapDays) || k.minGapDays < 0) throw new RangeError("minGapDays must be 0 or more");
  for (const key of ["nightFraction", "negativeFraction"]) {
    if (!(k[key] >= 0 && k[key] <= 1)) throw new RangeError(`${key} must be between 0 and 1`);
  }
  return k;
}

const light = (c) => ({ x: c.x, y: c.y, yaw: c.yaw, cap: c.cap, frame: c.frame, t: c.t, night: c.night });

function pickQuery(place, k, rng) {
  const wantNight = rng() < k.nightFraction;
  const pool = place.captures.filter((c) => c.night === wantNight);
  return pick(pool.length ? pool : place.captures, rng);
}

function eligibleMaps(place, qCap, qCam, k) {
  return place.captures
    .filter((c) => Math.abs(c.t - qCap.t) >= k.minGapDays)
    .flatMap((c) => c.cams)
    .filter((c) => c !== qCam);
}

function finish(kind, place, queryPlace, qCap, qCam, maps, overlaps, k) {
  const gap = maps.length ? Math.min(...maps.map((m) => Math.abs(m.t - qCap.t))) : 0;
  return {
    kind,
    placeId: place.id,
    queryPlaceId: queryPlace.id,
    map: maps.map(light),
    query: light(qCam),
    overlaps,
    bestOverlap: overlaps.length ? Math.max(...overlaps) : 0,
    coverage: kind === "positive" ? queryCoverage(qCam, maps, place) : 0,
    gapDays: gap,
    night: qCap.night,
    underfilled: maps.length < k.mapSize,
  };
}

function wrongPlace(world, place, k, rng) {
  if (world.places.length < 2) return null;
  let other = pick(world.places, rng);
  while (other.id === place.id) other = pick(world.places, rng);
  const qCap = pickQuery(other, k, rng);
  const qCam = pick(qCap.cams, rng);
  const mapCap = pick(place.captures, rng);
  const maps = take(mapCap.cams, k.mapSize, rng);
  return finish("negative-wrong-place", place, other, qCap, qCam, maps, maps.map(() => 0), k);
}

function outOfMap(world, place, k, rng) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const qCap = pickQuery(place, k, rng);
    const qCam = pick(qCap.cams, rng);
    const pool = eligibleMaps(place, qCap, qCam, k);
    if (!pool.length) continue;
    const maps = take(pool, k.mapSize, rng);
    const ovs = maps.map((m) => overlap(qCam, m, place));
    if (Math.max(...ovs) <= NEG_MAX_OVERLAP) return finish("negative-out-of-map", place, place, qCap, qCam, maps, ovs, k);
  }
  return wrongPlace(world, place, k, rng);
}

function positive(place, k, rng) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const qCap = pickQuery(place, k, rng);
    const qCam = pick(qCap.cams, rng);
    const cands = eligibleMaps(place, qCap, qCam, k)
      .map((m) => ({ m, ov: overlap(qCam, m, place) }))
      .filter((c) => c.ov >= k.minOverlap && c.ov <= k.maxOverlap && c.ov > 0);
    if (!cands.length) continue;
    const chosen = take(cands, k.mapSize, rng);
    return finish("positive", place, place, qCap, qCam, chosen.map((c) => c.m), chosen.map((c) => c.ov), k);
  }
  return null;
}

/** One episode, or null when the knobs leave no valid map for the places tried. Uses only `rng`, so a seeded rng gives a repeatable episode. */
export function sampleEpisode(world, knobs, rng) {
  const k = validateKnobs(knobs);
  for (let tries = 0; tries < 50; tries++) {
    const place = pick(world.places, rng);
    if (rng() < k.negativeFraction) {
      const ep = rng() < 0.5 ? outOfMap(world, place, k, rng) : wrongPlace(world, place, k, rng);
      if (ep) return ep;
    } else {
      const ep = positive(place, k, rng);
      if (ep) return ep;
    }
  }
  return null;
}

/**
 * Difficulty of a positive episode, 0 (easy) to 1 (hard). Illustrative weights: less overlap with the best map image,
 * a night query and a longer gap since the nearest map image all make an episode harder. Negatives have no difficulty.
 */
export function difficulty(ep) {
  if (ep.kind !== "positive") return null;
  return clamp01(1 - ep.bestOverlap + (ep.night ? 0.15 : 0) + 0.1 * Math.min(ep.gapDays, 1825) / 1825);
}

/** Positive episodes in equal-width difficulty bins, plus a separate count of negatives. */
export function histogram(episodes, binCount = 5) {
  const bins = Array.from({ length: binCount }, (_, i) => ({ lo: i / binCount, hi: (i + 1) / binCount, count: 0 }));
  let negatives = 0;
  for (const ep of episodes) {
    const d = difficulty(ep);
    if (d === null) negatives++;
    else bins[Math.min(binCount - 1, Math.floor(d * binCount))].count++;
  }
  return { bins, negatives };
}

/** `count` episodes from `world`, repeatable from `seed`, with summary stats and the difficulty histogram. */
export function sampleEpisodes(world, knobs, count, seed) {
  const k = validateKnobs(knobs);
  if (!Number.isInteger(count) || count < 0) throw new RangeError("count must be a whole number");
  const rng = mulberry32(seed);
  const episodes = [];
  let failed = 0;
  for (let i = 0; i < count; i++) {
    const ep = sampleEpisode(world, k, rng);
    if (ep) episodes.push(ep);
    else failed++;
  }
  const pos = episodes.filter((e) => e.kind === "positive");
  const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
  return {
    episodes,
    histogram: histogram(episodes),
    stats: {
      requested: count,
      produced: episodes.length,
      failed,
      negatives: episodes.length - pos.length,
      nightQueries: episodes.filter((e) => e.night).length,
      underfilled: episodes.filter((e) => e.underfilled).length,
      meanMapSize: mean(episodes.map((e) => e.map.length)),
      meanBestOverlap: mean(pos.map((e) => e.bestOverlap)),
      meanCoverage: mean(pos.map((e) => e.coverage)),
      meanGapDays: mean(pos.map((e) => e.gapDays)),
    },
  };
}

/** Triangle that draws a camera's field of view: the camera, then the two edges of the view, `len` away. */
export function wedgePoints(cam, len = 7) {
  const half = (cam.fov ?? FOV) / 2;
  return [
    { x: cam.x, y: cam.y },
    { x: cam.x + len * Math.cos(cam.yaw - half), y: cam.y + len * Math.sin(cam.yaw - half) },
    { x: cam.x + len * Math.cos(cam.yaw + half), y: cam.y + len * Math.sin(cam.yaw + half) },
  ];
}

// ---------- UI ----------

const SVG_NS = "http://www.w3.org/2000/svg";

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

function s(tag, attrs = {}, ...kids) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}

const EPISODES = 600;
const WORLD = buildWorld({ seed: 7, places: 24, frames: 16 });

const SLIDERS = [
  { key: "mapSize", label: "Map size (images)", min: 1, max: 30, step: 1, fmt: (v) => `${v}` },
  { key: "minOverlap", label: "Min overlap", min: 0, max: 0.9, step: 0.05, fmt: (v) => v.toFixed(2) },
  { key: "maxOverlap", label: "Max overlap", min: 0.1, max: 1, step: 0.05, fmt: (v) => v.toFixed(2) },
  { key: "minGapDays", label: "Min time gap (days)", min: 0, max: 1500, step: 30, fmt: (v) => `${v} d` },
  { key: "nightFraction", label: "Night queries", min: 0, max: 1, step: 0.05, fmt: (v) => `${Math.round(v * 100)}%` },
  { key: "negativeFraction", label: "Negative episodes", min: 0, max: 0.5, step: 0.05, fmt: (v) => `${Math.round(v * 100)}%` },
];

export default {
  id: "d-episode-sampler",
  title: "Episode sampler: set the knobs, read the difficulty",
  blurb: "A toy world of 24 places, each captured 2 to 4 times, on different days, some at night. Move the knobs, then look at which episodes the sampler can produce and how hard they are. The picture shows one episode: map cameras in grey, the query in the accent color.",
  mount(root) {
    const knobs = { ...DEFAULT_KNOBS };
    let seed = 1;
    let shown = 0;
    let result = null;

    const valueEls = {};
    const controls = SLIDERS.map((def) => {
      const id = `d-sampler-${def.key}`;
      const val = h("span", { class: "small muted" });
      valueEls[def.key] = val;
      const input = h("input", {
        id, type: "range", min: String(def.min), max: String(def.max), step: String(def.step), value: String(knobs[def.key]),
        oninput: (e) => {
          knobs[def.key] = Number(e.target.value);
          shown = 0;
          run();
        },
      });
      return h("div", { class: "field" }, h("label", { for: id, text: def.label }), input, val);
    });
    const showId = "d-sampler-show";
    const showVal = h("span", { class: "small muted" });
    const showInput = h("input", { id: showId, type: "range", min: "0", max: "0", step: "1", value: "0", oninput: (e) => { shown = Number(e.target.value); drawEpisode(); } });

    const picture = h("div", { class: "lab-out", "aria-live": "polite" });
    const stats = h("div", { class: "lab-out", "aria-live": "polite" });
    const hist = h("div", { class: "lab-out", "aria-live": "polite" });

    function run() {
      for (const def of SLIDERS) valueEls[def.key].textContent = ` ${def.fmt(knobs[def.key])}`;
      let valid;
      try {
        valid = validateKnobs(knobs);
      } catch (err) {
        stats.replaceChildren(h("p", { class: "note", text: err.message }));
        return;
      }
      result = sampleEpisodes(WORLD, valid, EPISODES, seed);
      shown = Math.max(0, result.episodes.findIndex((e) => e.kind === "positive"));
      showInput.max = String(Math.max(0, result.episodes.length - 1));
      drawStats();
      drawHistogram();
      drawEpisode();
    }

    function drawStats() {
      const st = result.stats;
      const pct = (x) => `${(x * 100).toFixed(0)}%`;
      const stat = (label, value) => h("div", { class: "stat" }, h("span", { class: "stat-label", text: label }), h("span", { class: "stat-value", text: value }));
      stats.replaceChildren(
        h("div", { class: "lab-controls" },
          stat("Episodes produced", `${st.produced} of ${st.requested}`),
          stat("Mean best overlap", st.meanBestOverlap.toFixed(2)),
          stat("Mean query coverage", pct(st.meanCoverage)),
          stat("Night queries", pct(st.produced ? st.nightQueries / st.produced : 0)),
          stat("Negatives", pct(st.produced ? st.negatives / st.produced : 0)),
          stat("Maps short of size", st.underfilled)),
        st.failed > 0
          ? h("p", { class: "note", text: `${st.failed} episodes could not be built: these knobs leave no map image inside the overlap band. Widen the band or lower the time gap.` })
          : "",
      );
    }

    function drawHistogram() {
      const { bins, negatives } = result.histogram;
      const total = Math.max(1, result.episodes.length);
      const row = (label, count) => h("div", { class: "lab-row", style: "display: grid; grid-template-columns: 10rem 1fr 3rem; align-items: center; gap: 0.75rem" },
        h("span", { class: "stat-label", text: label }),
        h("div", { class: "bar-track", role: "img", "aria-label": `${label}: ${count} episodes` }, h("div", { class: "bar-fill", style: `width: ${((count / total) * 100).toFixed(1)}%` })),
        h("span", { class: "small", text: `${count}` }));
      hist.replaceChildren(
        h("p", { class: "small muted", text: "Difficulty of positive episodes: 0 is easy, 1 is hard. Negatives are counted apart because the right answer is to abstain." }),
        ...bins.map((b) => row(`${b.lo.toFixed(1)} to ${b.hi.toFixed(1)}`, b.count)),
        row("Negative (abstain)", negatives),
        h("p", { class: "small" }, h("span", { class: "tag-ill", text: "Illustrative" }), " Difficulty = 1 minus best overlap, plus 0.15 for a night query, plus up to 0.10 for a gap of 5 years or more. These weights are teaching values, not Vega's."),
      );
    }

    function drawEpisode() {
      if (!result || !result.episodes.length) {
        picture.replaceChildren(h("p", { class: "note", text: "No episode to show." }));
        return;
      }
      shown = Math.min(shown, result.episodes.length - 1);
      const ep = result.episodes[shown];
      const place = WORLD.places[ep.placeId];
      showVal.textContent = ` episode ${shown + 1} of ${result.episodes.length}`;
      showInput.value = String(shown);

      const camGlyph = (cam, color, opacity) => {
        const pts = wedgePoints(cam);
        return s("g", {},
          s("polygon", { points: pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" "), fill: color, "fill-opacity": opacity, stroke: color, "stroke-width": 0.25 }),
          s("circle", { cx: cam.x.toFixed(2), cy: cam.y.toFixed(2), r: 0.7, fill: color }));
      };
      const queryHere = ep.queryPlaceId === ep.placeId;
      const pad = 3;
      const cams = [...ep.map, ...(queryHere ? [ep.query] : [])];
      const wedgePts = cams.flatMap((c) => wedgePoints(c));
      const pts = [...place.points, ...cams, ...wedgePts, { x: -place.radius, y: -place.radius }, { x: place.radius, y: place.radius }];
      const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
      const y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
      const side = Math.max(x1 - x0, y1 - y0) + 2 * pad;
      const vx = (x0 + x1) / 2 - side / 2, vy = (y0 + y1) / 2 - side / 2;
      const svg = s("svg", { viewBox: `${vx.toFixed(2)} ${vy.toFixed(2)} ${side.toFixed(2)} ${side.toFixed(2)}`, role: "img", "aria-label": `Place ${ep.placeId}: ${ep.map.length} map cameras and ${queryHere ? "one query camera" : "no query camera, the query is from another place"}`, style: "width: 100%; max-width: 560px; height: auto; display: block; margin: 0 auto" },
        s("circle", { cx: 0, cy: 0, r: place.radius, fill: "none", stroke: "var(--muted)", "stroke-width": 0.4, "stroke-dasharray": "1.5 1.5" }),
        ...place.points.map((p) => s("circle", { cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: 0.35, fill: "var(--ink)" })),
        ...ep.map.map((c) => camGlyph(c, "var(--muted)", 0.15)),
        queryHere ? camGlyph(ep.query, ep.kind === "positive" ? "var(--accent)" : "var(--bad)", 0.25) : null);

      const kindText = {
        positive: "Positive: the query overlaps the map inside the band.",
        "negative-out-of-map": "Negative, out of map: same place, but the query sees nothing the map saw.",
        "negative-wrong-place": "Negative, wrong place: the query is from another place, not drawn here.",
      }[ep.kind];
      const d = difficulty(ep);
      picture.replaceChildren(
        h("div", { class: "lab-row" },
          h("div", { class: "field" }, h("label", { for: showId, text: "Episode shown" }), showInput, showVal),
          h("button", { type: "button", class: "btn", text: "Resample (new seed)", onclick: () => { seed += 1; shown = 0; run(); } })),
        svg,
        h("p", { class: "small" }, h("strong", { text: kindText })),
        h("p", { class: "small", text: `Map images: ${ep.map.length}. Best overlap ${ep.bestOverlap.toFixed(2)}. Query ${ep.night ? "at night" : "by day"}. Nearest map image ${Math.round(ep.gapDays)} days apart.${d === null ? " No difficulty: the right answer is to abstain." : ` Difficulty ${d.toFixed(2)}.`}` }),
      );
    }

    root.append(
      h("div", { class: "lab-stack" },
        h("div", { class: "lab-controls" }, ...controls),
        h("p", { class: "small" }, h("span", { class: "tag-ill", text: "Illustrative" }), " Toy world: round objects seen from a ring of cameras, 70 degree field of view, 600 episodes per run. The default band 0.20 to 0.85 is the overlap range FastForward reports for training; everything else is a teaching value."),
        stats,
        hist,
        picture),
    );
    run();
  },
};
