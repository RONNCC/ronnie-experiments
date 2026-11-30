// Pure functions: interview path encoding, stage filtering, deterministic architecture layout,
// and validation of the authored data (interview-data.mjs, arch.mjs). No DOM access.

/* ---------- vocabulary ---------- */
export const PHASES = {
  clarify: 'Clarify',
  requirements: 'Requirements',
  estimates: 'Estimates',
  'high-level': 'High-level design',
  'deep-dive': 'Deep dive',
  eval: 'Evaluation',
  safety: 'Safety',
  scale: 'Scale',
  curveball: 'Curveball',
  'wrap-up': 'Wrap-up',
};
export const LIKELIHOODS = ['likely', 'possible', 'curveball'];
export const EDGE_STYLES = ['sync', 'async', 'human'];
// Bands are drawn top to bottom in this order.
export const ZONES = [
  { id: 'ehr', title: 'Clinic and EHR' },
  { id: 'ingest', title: 'Ingest' },
  { id: 'agent', title: 'Agent' },
  { id: 'knowledge', title: 'Knowledge' },
  { id: 'human', title: 'Humans' },
  { id: 'submission', title: 'Submission' },
  { id: 'payer', title: 'Payer' },
  { id: 'platform', title: 'Platform' },
];
export const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
// Text must fit the fixed box; widths are approximate (13px label, 10.5px sublabel).
export const LIMITS = { label: 18, sublabel: 22, edgeLabel: 16 };
export const GEO = { W: 144, H: 48, GX: 36, GY: 34, PAD: 10, HEAD: 28, BAND_GAP: 18, MARGIN: 8, GUT: 26, LABEL_H: 14, CHAR: 5.9 };
export const COLS = [2, 3];

/* ---------- stage filtering ---------- */
export const visibleAt = (items, stage) => items.filter((x) => x.since <= stage && (x.removedAt == null || x.removedAt > stage));
export const stageRange = (stages) => [stages[0].n, stages.at(-1).n];
export const addedAt = (items, stage) => items.filter((x) => x.since === stage);
export const removedAtStage = (items, stage) => items.filter((x) => x.removedAt === stage);

export function stageNote(stage, components, edges, stages) {
  const s = stages.find((x) => x.n === stage);
  const labels = (list) => list.map((c) => c.label);
  return {
    n: stage,
    title: s?.title ?? '',
    why: s?.why ?? '',
    changed: s?.changed ?? '',
    added: labels(addedAt(components, stage)),
    removed: labels(removedAtStage(components, stage)),
    newEdges: addedAt(edges, stage).length,
  };
}

/* ---------- interview path ---------- */
export const SIM_PREFIX = 'sim=';
export const encodeHash = (ids) => `#${SIM_PREFIX}${ids.join('.')}`;
export function parseHash(hash) {
  const m = /^#sim=([a-z0-9.-]+)$/.exec(hash || '');
  return m ? m[1].split('.') : null;
}
/** Longest valid prefix of `ids` that starts at startId and follows `next` links. */
export function decodePath(ids, nodes, startId) {
  const out = [startId];
  if (!ids || ids[0] !== startId) return out;
  for (const id of ids.slice(1)) {
    if (!nodes[out.at(-1)]?.next?.some((n) => n.to === id) || !nodes[id]) break;
    out.push(id);
  }
  return out;
}
/** Follow the first `next` each time; stops at a terminal node or before repeating a node. */
export function mainPath(nodes, startId) {
  const ids = [];
  let id = startId;
  let cyclic = false;
  while (id && nodes[id]) {
    if (ids.includes(id)) { cyclic = true; break; }
    ids.push(id);
    id = nodes[id].next?.[0]?.to;
  }
  return { ids, cyclic };
}
export function reachable(nodes, startId) {
  const seen = new Set();
  const queue = [startId];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id) || !nodes[id]) continue;
    seen.add(id);
    for (const n of nodes[id].next ?? []) queue.push(n.to);
  }
  return seen;
}

/* ---------- markdown-lite: paragraphs, - bullets, 1. lists, **bold**, `code` ---------- */
export function parseInline(text) {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/).filter(Boolean).map((part) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return { t: 'b', v: part.slice(2, -2) };
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return { t: 'code', v: part.slice(1, -1) };
    return { t: 'text', v: part };
  });
}
export function parseLite(text) {
  const blocks = [];
  let para = [];
  let list = null;
  const flush = () => {
    if (para.length) blocks.push({ type: 'p', items: [parseInline(para.join(' '))] });
    if (list) blocks.push(list);
    para = []; list = null;
  };
  for (const raw of String(text).split('\n')) {
    const line = raw.trim();
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (!line) flush();
    else if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (para.length || (list && list.type !== type)) flush();
      list ||= { type, items: [] };
      list.items.push(parseInline((bullet || numbered)[1]));
    } else {
      if (list) flush();
      para.push(line);
    }
  }
  flush();
  return blocks;
}

/* ---------- deterministic architecture layout ---------- */
const inflate = (r, d) => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (p, r) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;

/**
 * Bands (zones) stack top to bottom. Inside a band, components fill `cols` columns row by row in
 * declaration order. Slots are reserved for every component of the zone, so a component never
 * moves between stages; a band with nothing visible at `stage` collapses. Left and right
 * gutters carry long edges that cannot go straight.
 */
export function layoutArch(components, stage, cols = 2) {
  const { W, H, GX, GY, PAD, HEAD, BAND_GAP, MARGIN, GUT } = GEO;
  const X0 = MARGIN + GUT;
  const visible = new Set(visibleAt(components, stage).map((c) => c.id));
  const width = 2 * X0 + 2 * PAD + cols * W + (cols - 1) * GX;
  const bands = [];
  const nodes = new Map();
  let y = MARGIN;
  for (const zone of ZONES) {
    const inZone = components.filter((c) => c.zone === zone.id);
    let rows = 0;
    inZone.forEach((c, i) => { if (visible.has(c.id)) rows = Math.max(rows, Math.floor(i / cols) + 1); });
    if (!rows) continue;
    const bandH = HEAD + rows * H + (rows - 1) * GY + PAD;
    bands.push({ zone: zone.id, title: zone.title, x: X0, y, w: width - 2 * X0, h: bandH, titleRect: { x: X0 + PAD, y: y + 4, w: zone.title.length * 6.4, h: 14 } });
    inZone.forEach((c, i) => {
      if (!visible.has(c.id)) return;
      const x = X0 + PAD + (i % cols) * (W + GX);
      const ny = y + HEAD + Math.floor(i / cols) * (H + GY);
      nodes.set(c.id, { id: c.id, x, y: ny, w: W, h: H, cx: x + W / 2, cy: ny + H / 2 });
    });
    y += bandH + BAND_GAP;
  }
  return { width, height: bands.length ? y - BAND_GAP + MARGIN : 2 * MARGIN + 24, bands, nodes, x0: X0 };
}

function rectExit(n, tx, ty) {
  const dx = tx - n.cx;
  const dy = ty - n.cy;
  const s = Math.min(dx ? n.w / 2 / Math.abs(dx) : Infinity, dy ? n.h / 2 / Math.abs(dy) : Infinity);
  return { x: n.cx + dx * s, y: n.cy + dy * s };
}
const quad = (p0, c, p1, t) => ({
  x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t ** 2 * p1.x,
  y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t ** 2 * p1.y,
});

function curve(a, b, bow) {
  const mx = (a.cx + b.cx) / 2;
  const my = (a.cy + b.cy) / 2;
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  const len = Math.hypot(dx, dy) || 1;
  const n = { x: -dy / len, y: dx / len };
  const c = { x: mx + n.x * 2 * bow, y: my + n.y * 2 * bow };
  const p0 = rectExit(a, c.x, c.y);
  const p1 = rectExit(b, c.x, c.y);
  const pts = Array.from({ length: 31 }, (_, i) => quad(p0, c, p1, i / 30));
  return { p0, c, p1, pts, d: `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}` };
}

/**
 * Fallback that always avoids boxes: leave the source through the gap above or below its row,
 * run along row gaps to a side gutter, travel vertically, and enter the target through the gap
 * next to it. `lane` separates parallel long edges.
 */
function channel(layout, a, b, lane, side) {
  const gx = side < 0 ? layout.x0 - 5 - 5 * (lane % 4) : layout.width - layout.x0 + 5 + 5 * (lane % 4);
  const down = b.cy >= a.cy;
  const sameRow = Math.abs(b.cy - a.cy) < 1;
  const jitter = ((lane % 5) - 2) * 6;
  const ya = down ? a.y + a.h + 8 + (lane % 3) * 2 : a.y - 8 - (lane % 3) * 2;
  const yb = sameRow ? ya : down ? b.y - 8 - (lane % 3) * 2 : b.y + b.h + 8 + (lane % 3) * 2;
  const xa = a.cx + jitter;
  const xb = b.cx + jitter;
  const pts = [{ x: xa, y: down ? a.y + a.h : a.y }, { x: xa, y: ya }];
  if (!sameRow) pts.push({ x: gx, y: ya }, { x: gx, y: yb });
  pts.push({ x: xb, y: sameRow ? ya : yb }, { x: xb, y: sameRow ? (down ? b.y + b.h : b.y) : down ? b.y : b.y + b.h });
  return { pts, d: `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}` };
}

function crossesOther(pts, others) {
  return pts.slice(1, -1).some((p) => others.some((r) => inside(p, inflate(r, 4))));
}

// Candidate label anchors along a route: points with a unit normal.
function anchors(route) {
  const { pts } = route;
  const out = [];
  if (route.c) {
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9]) {
      const i = Math.round(t * 30);
      const p = pts[i];
      const q = pts[Math.min(30, i + 1)];
      const r = pts[Math.max(0, i - 1)];
      const len = Math.hypot(q.x - r.x, q.y - r.y) || 1;
      out.push({ x: p.x, y: p.y, nx: -(q.y - r.y) / len, ny: (q.x - r.x) / len });
    }
  } else {
    const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, len: Math.hypot(p.x - pts[i].x, p.y - pts[i].y) })).sort((s, t) => t.len - s.len);
    for (const s of segs) {
      if (s.len < 14) continue;
      const nx = -(s.b.y - s.a.y) / s.len;
      const ny = (s.b.x - s.a.x) / s.len;
      for (const f of [0.5, 0.3, 0.7]) out.push({ x: s.a.x + (s.b.x - s.a.x) * f, y: s.a.y + (s.b.y - s.a.y) * f, nx, ny });
    }
  }
  return out;
}

/**
 * Route every edge visible at `stage`: straight, then bowed curves, then a channel route through
 * row gaps and gutters. Labels go at the first free spot. `crosses` and `labelFailed` are what
 * validateArch turns into errors (crosses can only remain when the author forces a bow).
 */
export function routeEdges(layout, edges, stage) {
  const { LABEL_H, CHAR } = GEO;
  const live = visibleAt(edges, stage).filter((e) => layout.nodes.has(e.from) && layout.nodes.has(e.to));
  const boxes = [...layout.nodes.values()];
  const obstacles = [...boxes.map((r) => inflate(r, 2)), ...layout.bands.map((b) => b.titleRect)];
  const labels = [];
  const lanes = { '-1': 0, 1: 0 };
  return live.map((edge) => {
    const a = layout.nodes.get(edge.from);
    const b = layout.nodes.get(edge.to);
    const others = boxes.filter((r) => r !== a && r !== b);
    const reverse = live.some((o) => o.from === edge.to && o.to === edge.from);
    const bows = edge.bow != null ? [edge.bow] : reverse ? [14, -14, 28, -28, 48, -48] : [0, 24, -24, 48, -48];
    let route = null;
    for (const bow of bows) {
      const cand = curve(a, b, bow);
      if (!crossesOther(cand.pts, others)) { route = cand; break; }
    }
    let crosses = false;
    if (!route) {
      if (edge.bow != null) { route = curve(a, b, edge.bow); crosses = true; }
      else {
        const side = (a.cx + b.cx) / 2 < layout.width / 2 ? -1 : 1;
        route = channel(layout, a, b, lanes[side]++, side);
      }
    }
    let label = null;
    let labelFailed = false;
    if (edge.label) {
      const w = edge.label.length * CHAR + 8;
      outer: for (const an of anchors(route)) {
        for (const off of [0, -12, 12, -20, 20, -30, 30, -42, 42]) {
          const r = { x: an.x + an.nx * off - w / 2, y: an.y + an.ny * off - LABEL_H / 2, w, h: LABEL_H };
          const free = r.x >= 0 && r.x + r.w <= layout.width && r.y >= 0 && r.y + r.h <= layout.height
            && !obstacles.some((o) => overlap(r, o)) && !labels.some((l) => overlap(r, inflate(l, 2)));
          if (free) { label = { ...r, text: edge.label }; labels.push(r); break outer; }
        }
      }
      labelFailed = !label;
    }
    return { edge, d: route.d, label, crosses, labelFailed, kind: route.c ? 'curve' : 'channel' };
  });
}

/* ---------- validation ---------- */
const isStr = (x) => typeof x === 'string' && x.trim().length > 0;
const isInt = (x) => Number.isInteger(x);

export function validateArch(components, edges, stages) {
  const errors = [];
  if (!Array.isArray(components) || !Array.isArray(edges) || !Array.isArray(stages)) return ['components, edges and stages must be arrays'];
  if (!stages.length) return ['stages must not be empty'];
  const lo = stages[0].n; // stages are numbered consecutively from 0 or 1
  const K = stages.at(-1).n;
  if (lo !== 0 && lo !== 1) errors.push(`stages must start at n=0 or n=1, got ${lo}`);
  stages.forEach((s, i) => {
    if (s.n !== lo + i) errors.push(`stages[${i}]: n must be ${lo + i} (consecutive), got ${s.n}`);
    if (!isStr(s.title)) errors.push(`stage ${s.n}: title required`);
    if (!isStr(s.why)) errors.push(`stage ${s.n}: why required`);
    if (s.changed != null && !isStr(s.changed)) errors.push(`stage ${s.n}: changed must be a non-empty string when present`);
    if (!Array.isArray(s.added)) errors.push(`stage ${s.n}: added must be an array of component ids`);
  });
  const ids = new Set();
  const zoneIds = new Set(ZONES.map((z) => z.id));
  for (const c of components) {
    if (!ID_RE.test(c.id ?? '')) { errors.push(`component id ${JSON.stringify(c.id)} must match ${ID_RE}`); continue; }
    if (ids.has(c.id)) errors.push(`duplicate component id ${c.id}`);
    ids.add(c.id);
    if (!zoneIds.has(c.zone)) errors.push(`component ${c.id}: unknown zone ${c.zone}`);
    if (!isStr(c.label) || c.label.length > LIMITS.label) errors.push(`component ${c.id}: label required, max ${LIMITS.label} chars`);
    if (c.sublabel != null && (!isStr(c.sublabel) || c.sublabel.length > LIMITS.sublabel)) errors.push(`component ${c.id}: sublabel max ${LIMITS.sublabel} chars`);
    if (!isInt(c.since) || c.since < lo || c.since > K) errors.push(`component ${c.id}: since must be an integer ${lo}..${K}`);
    if (c.removedAt != null && (!isInt(c.removedAt) || c.removedAt <= c.since || c.removedAt > K)) errors.push(`component ${c.id}: removedAt must be an integer in (since, ${K}]`);
  }
  for (const s of stages) {
    const declared = [...(s.added ?? [])].sort().join(',');
    const actual = components.filter((c) => c.since === s.n).map((c) => c.id).sort().join(',');
    if (declared !== actual) errors.push(`stage ${s.n}: added [${declared}] must equal the components with since=${s.n} [${actual}]`);
  }
  edges.forEach((e, i) => {
    const name = `edge ${i} (${e.from}->${e.to})`;
    if (!ids.has(e.from)) errors.push(`${name}: unknown from`);
    if (!ids.has(e.to)) errors.push(`${name}: unknown to`);
    if (e.from === e.to) errors.push(`${name}: self edge`);
    if (!isInt(e.since) || e.since < lo || e.since > K) errors.push(`${name}: since must be an integer ${lo}..${K}`);
    if (e.removedAt != null && (!isInt(e.removedAt) || e.removedAt <= e.since || e.removedAt > K)) errors.push(`${name}: removedAt must be an integer in (since, ${K}]`);
    if (e.style != null && !EDGE_STYLES.includes(e.style)) errors.push(`${name}: style must be one of ${EDGE_STYLES.join(', ')}`);
    if (e.label != null && (!isStr(e.label) || e.label.length > LIMITS.edgeLabel)) errors.push(`${name}: label max ${LIMITS.edgeLabel} chars`);
    if (e.bow != null && !Number.isFinite(e.bow)) errors.push(`${name}: bow must be a number`);
    if (!ids.has(e.from) || !ids.has(e.to)) return;
    const byId = new Map(components.map((c) => [c.id, c]));
    for (let n = e.since; n < (e.removedAt ?? K + 1) && n <= K; n++) {
      for (const end of [e.from, e.to]) {
        const c = byId.get(end);
        if (c && !visibleAt([c], n).length) errors.push(`${name}: ${end} is not visible at stage ${n}`);
      }
    }
  });
  if (errors.length) return errors; // geometry needs structurally valid data
  for (let n = lo; n <= K; n++) {
    for (const cols of COLS) {
      const layout = layoutArch(components, n, cols);
      for (const r of routeEdges(layout, edges, n)) {
        const name = `stage ${n}, ${cols} columns: edge ${r.edge.from}->${r.edge.to}`;
        if (r.crosses) errors.push(`${name} crosses another component; remove the forced bow`);
        if (r.labelFailed) errors.push(`${name}: label ${JSON.stringify(r.edge.label)} has no free spot; shorten or drop it`);
      }
    }
  }
  return errors;
}

/** stageRange = [first, last] stage numbers from arch-data stages. */
export function validateInterview(data, [stageLo, stageHi]) {
  const errors = [];
  const { nodes, startId } = data ?? {};
  if (!nodes || typeof nodes !== 'object') return ['nodes must be an object keyed by id'];
  if (!nodes[startId]) return [`startId ${JSON.stringify(startId)} is not a node`];
  for (const [key, n] of Object.entries(nodes)) {
    const at = `node ${key}`;
    if (n.id !== key) errors.push(`${at}: id ${JSON.stringify(n.id)} must equal its key`);
    if (!ID_RE.test(key) || key.includes('.')) errors.push(`${at}: id must match ${ID_RE}`);
    if (!PHASES[n.phase]) errors.push(`${at}: phase must be one of ${Object.keys(PHASES).join(', ')}`);
    for (const f of ['interviewer', 'candidate', 'why', 'probing', 'timeHint']) if (!isStr(n[f])) errors.push(`${at}: ${f} required`);
    if (!Array.isArray(n.pitfalls) || !n.pitfalls.length || !n.pitfalls.every(isStr)) errors.push(`${at}: pitfalls must be a non-empty array of strings`);
    if (!isInt(n.stage) || n.stage < stageLo || n.stage > stageHi) errors.push(`${at}: stage must be an integer ${stageLo}..${stageHi}`);
    if (!Array.isArray(n.next)) { errors.push(`${at}: next must be an array (empty for a final turn)`); continue; }
    n.next.forEach((x, i) => {
      if (!isStr(x.label)) errors.push(`${at}: next[${i}].label required`);
      if (!nodes[x.to]) errors.push(`${at}: next[${i}].to ${JSON.stringify(x.to)} is not a node`);
      if (!LIKELIHOODS.includes(x.likelihood)) errors.push(`${at}: next[${i}].likelihood must be one of ${LIKELIHOODS.join(', ')}`);
    });
    if (new Set(n.next.map((x) => x.to)).size !== n.next.length) errors.push(`${at}: next has duplicate targets`);
  }
  const seen = reachable(nodes, startId);
  for (const key of Object.keys(nodes)) if (!seen.has(key)) errors.push(`node ${key} is not reachable from ${startId}`);
  const main = mainPath(nodes, startId);
  if (main.cyclic) errors.push('the main path (first next each time) loops; it must end at a final turn');
  else if (main.ids.length && nodes[main.ids.at(-1)].next?.length) errors.push('the main path does not end at a final turn');
  main.ids.forEach((id, i) => {
    if (i && nodes[id].stage < nodes[main.ids[i - 1]].stage) errors.push(`main path: stage drops from ${main.ids[i - 1]} to ${id}`);
  });
  return errors;
}
