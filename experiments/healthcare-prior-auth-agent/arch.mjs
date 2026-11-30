// Renders the architecture at a given stage as an inline SVG. Geometry comes from logic.mjs
// (deterministic zone bands, no layout library). Colours come from the page's CSS variables.
import { h } from './dom.mjs';
import { GEO, layoutArch, routeEdges, visibleAt, addedAt } from './logic.mjs';

let counter = 0;

/** Components and edges new at `stage` are highlighted (class arch-new). */
export function renderArch({ components, edges }, stage, { cols = 2 } = {}) {
  const { W, H } = GEO;
  const id = ++counter;
  const layout = layoutArch(components, stage, cols);
  const routes = routeEdges(layout, edges, stage);
  const fresh = new Set(addedAt(components, stage).map((c) => c.id));
  const live = visibleAt(components, stage);
  const summary = `Architecture after stage ${stage}: ${live.map((c) => c.label).join(', ')}. New in this stage: ${[...fresh].map((f) => components.find((c) => c.id === f).label).join(', ') || 'none'}.`;

  const marker = (suffix, cls) => h('svg:marker', { id: `arch-${id}-${suffix}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
    h('svg:path', { d: 'M0 0L10 5L0 10z', class: cls }));

  const svg = h('svg:svg', {
    class: 'arch-svg', viewBox: `0 0 ${layout.width} ${layout.height}`, role: 'img', 'aria-label': summary,
    style: `max-width:${layout.width}px;--vbw:${layout.width}px`, 'data-cols': cols, 'data-stage': stage,
  },
  h('svg:title', {}, summary),
  h('svg:defs', {}, marker('a', 'arch-arrow'), marker('n', 'arch-arrow arch-arrow-new')),
  layout.bands.map((b) => h('svg:g', { class: 'arch-band', 'data-zone': b.zone },
    h('svg:rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 8 }),
    h('svg:text', { class: 'arch-zone', x: b.x + GEO.PAD, y: b.y + 15 }, b.title))),
  routes.map((r) => h('svg:path', {
    d: r.d, class: `arch-edge arch-${r.edge.style ?? 'sync'}${r.edge.since === stage ? ' arch-new' : ''}`,
    'marker-end': `url(#arch-${id}-${r.edge.since === stage ? 'n' : 'a'})`, 'data-edge': `${r.edge.from}>${r.edge.to}`,
  })),
  live.map((c) => {
    const n = layout.nodes.get(c.id);
    const isNew = fresh.has(c.id);
    return h('svg:g', { class: `arch-node arch-z-${c.zone}${isNew ? ' arch-new' : ''}`, 'data-id': c.id },
      h('svg:rect', { x: n.x, y: n.y, width: W, height: H, rx: c.zone === 'human' ? H / 2 : 6 }),
      h('svg:text', { class: 'arch-label', x: n.cx, y: c.sublabel ? n.y + 21 : n.cy + 5, 'text-anchor': 'middle' }, c.label),
      c.sublabel ? h('svg:text', { class: 'arch-sub', x: n.cx, y: n.y + 37, 'text-anchor': 'middle' }, c.sublabel) : null,
      isNew ? h('svg:g', { class: 'arch-badge' }, h('svg:circle', { cx: n.x + W - 4, cy: n.y + 4, r: 8 }), h('svg:text', { x: n.x + W - 4, y: n.y + 8, 'text-anchor': 'middle' }, '+')) : null);
  }),
  layout.bands.length ? null : h('svg:text', { class: 'arch-sub', x: 16, y: 24 }, 'Nothing built yet'),
  routes.filter((r) => r.label).map((r) => h('svg:text', {
    class: `arch-elabel${r.edge.since === stage ? ' arch-new' : ''}`, x: r.label.x + r.label.w / 2, y: r.label.y + r.label.h - 3, 'text-anchor': 'middle',
  }, r.label.text)));
  return svg;
}

export function archLegend() {
  const line = (cls, text) => h('span', {}, h('svg:svg', { class: 'arch-key', viewBox: '0 0 28 8', 'aria-hidden': 'true' }, h('svg:line', { x1: 1, y1: 4, x2: 27, y2: 4, class: `arch-edge ${cls}` })), text);
  return h('p', { class: 'arch-legend' },
    h('span', {}, h('b', { class: 'arch-swatch' }, '+'), 'new at this stage'),
    line('arch-sync', 'sync call'), line('arch-async', 'async or durable'), line('arch-human', 'human step'),
    h('span', { class: 'arch-hint' }, 'Scroll sideways for the full diagram. Arrow labels show on wider screens.'));
}
