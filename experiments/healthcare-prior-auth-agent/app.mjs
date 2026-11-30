import { h } from './dom.mjs';
import { mountInterviewSim } from './sim.mjs';
import { renderArch, archLegend } from './arch.mjs';
import { components, edges, stages } from './arch-data.mjs';
import { stageNote, stageRange } from './logic.mjs';

const ARCH = { components, edges };

/* ---------- architecture views ---------- */
// Two columns fit phones and the simulator side panel; three fit the reading column.
const colsFor = (width) => (width >= 540 ? 3 : 2);

function whatChanged(n) {
  const note = stageNote(n, components, edges, stages);
  return h('div', { class: 'arch-note' },
    h('p', { class: 'sub' }, `Stage ${n}: ${note.title}`),
    note.added.length ? h('p', {}, h('strong', {}, 'Added: '), note.added.join(', ')) : null,
    note.removed.length ? h('p', {}, h('strong', {}, 'Removed: '), note.removed.join(', ')) : null,
    note.changed ? h('p', {}, note.changed) : null,
    h('p', {}, note.why));
}

/** Re-renders `draw()` into `host` whenever the width class changes. */
function responsive(host, draw) {
  let cols = null;
  const apply = () => {
    const next = colsFor(host.clientWidth || window.innerWidth);
    if (next !== cols) { cols = next; draw(cols); }
  };
  new ResizeObserver(apply).observe(host);
  apply();
}

function mountArchFigure(fig) {
  const n = Number(fig.dataset.archStage);
  const [lo, hi] = stageRange(stages);
  if (!Number.isInteger(n) || n < lo || n > hi) throw new Error(`arch stage ${fig.dataset.archStage} out of range ${lo}..${hi}`);
  const box = h('div', { class: 'arch-scroll' });
  fig.replaceChildren(box, h('figcaption', {}, `Architecture after stage ${n}, ${stages.find((s) => s.n === n).title}. New components carry a + badge.`), archLegend());
  responsive(box, (cols) => box.replaceChildren(renderArch(ARCH, n, { cols })));
}

function mountArchEvolution(root) {
  const [lo, hi] = stageRange(stages);
  let n = lo;
  const out = h('output', { for: 'arch-stage-range' }, '');
  const range = h('input', { type: 'range', id: 'arch-stage-range', min: lo, max: hi, step: 1, value: lo });
  const prev = h('button', { type: 'button', class: 'btn', onclick: () => set(n - 1) }, 'Previous stage');
  const next = h('button', { type: 'button', class: 'btn', onclick: () => set(n + 1) }, 'Next stage');
  const box = h('div', { class: 'arch-scroll' });
  const note = h('div', { 'aria-live': 'polite' });
  let cols = 3;
  const draw = () => {
    out.textContent = `Stage ${n} of ${hi}`;
    range.value = n; prev.disabled = n <= lo; next.disabled = n >= hi;
    box.replaceChildren(renderArch(ARCH, n, { cols }));
    note.replaceChildren(whatChanged(n));
  };
  const set = (v) => { n = Math.min(hi, Math.max(lo, v)); draw(); };
  range.addEventListener('input', () => set(Number(range.value)));
  root.replaceChildren(
    h('p', { class: 'lab-kicker' }, 'INTERACTIVE LAB'),
    h('h3', { class: 'lab-title' }, 'How the architecture evolves'),
    h('p', { class: 'lab-lead' }, 'Step through the design. Each stage adds the smallest change that fixes the problem the previous stage exposed. New components and arrows are highlighted.'),
    h('div', { class: 'controls arch-controls' }, prev, h('label', { class: 'field grow', for: 'arch-stage-range' }, h('span', { class: 'field-label' }, 'Stage'), h('span', { class: 'field-row' }, range, out)), next),
    box, archLegend(), note);
  responsive(box, (c) => { cols = c; draw(); });
}

const LABS = { 'interview-sim': mountInterviewSim, 'arch-evolution': mountArchEvolution };
const isDev = ['localhost', '127.0.0.1', ''].includes(location.hostname) || new URLSearchParams(location.search).has('dev');

function mountAll() {
  const attempt = (root, fn) => {
    try { fn(root); root.classList.add('lab-ready'); } catch (err) {
      if (isDev) root.replaceChildren(h('p', { class: 'lab-missing', role: 'note' }, `Not available: ${err.message}`));
      else root.hidden = true;
      console.warn(err);
    }
  };
  document.querySelectorAll('[data-lab]').forEach((root) => attempt(root, LABS[root.dataset.lab] ?? (() => { throw new Error(`Unknown lab "${root.dataset.lab}"`); })));
  document.querySelectorAll('figure.diagram[data-arch-stage]').forEach((fig) => attempt(fig, mountArchFigure));
}

/* ---------- reader chrome: TOC, scroll spy, search, progress ---------- */
function initReader() {
  const article = document.querySelector('.prose');
  const nav = document.getElementById('chapter-nav');
  if (!article || !nav) return;
  const links = [...nav.querySelectorAll('.toc-link')];
  const subs = new Map(); // chapter number -> [{id,text,node}]
  let current = null;
  for (const node of article.children) {
    if (node.id?.startsWith('chapter-')) { current = node.id; subs.set(current, []); }
    else if (current && node.tagName === 'H3' && node.id) subs.get(current).push({ id: node.id, text: node.textContent, node });
  }
  const targets = []; // flat list of headings for the spy
  for (const link of links) {
    const cid = link.hash.slice(1);
    const list = subs.get(cid) || [];
    const marker = document.getElementById(cid);
    if (marker) targets.push({ el: marker, link, sub: null });
    if (list.length) {
      const ul = h('ul', { class: 'toc-sub' }, list.map((x) => h('li', {}, h('a', { href: `#${x.id}` }, x.text))));
      link.after(ul);
      list.forEach((x, i) => targets.push({ el: x.node, link, sub: ul.children[i].firstChild }));
    }
  }
  let activeLink = null; let activeSub = null; let ticking = false;
  const spy = () => {
    ticking = false;
    const line = 96;
    let hit = targets[0];
    for (const t of targets) { if (t.el.getBoundingClientRect().top <= line) hit = t; else break; }
    if (!hit) return;
    if (activeLink !== hit.link) {
      activeLink?.parentElement && activeLink.classList.remove('active');
      activeLink?.nextElementSibling?.classList.remove('open');
      hit.link.classList.add('active'); hit.link.nextElementSibling?.classList.add('open'); activeLink = hit.link;
      // Keep the active link visible inside the contents list only; scrollIntoView would also scroll the page.
      const nr = nav.getBoundingClientRect(); const lr = hit.link.getBoundingClientRect();
      if (lr.top < nr.top) nav.scrollTop -= nr.top - lr.top; else if (lr.bottom > nr.bottom) nav.scrollTop += lr.bottom - nr.bottom;
    }
    if (activeSub !== hit.sub) { activeSub?.classList.remove('active'); hit.sub?.classList.add('active'); activeSub = hit.sub; }
    const total = article.scrollHeight - window.innerHeight;
    const ratio = total <= 0 ? 0 : Math.min(1, Math.max(0, (window.scrollY - article.offsetTop) / total));
    document.getElementById('read-progress').style.width = `${(ratio * 100).toFixed(2)}%`;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  window.addEventListener('resize', spy);
  spy();

  const toggle = document.getElementById('toc-toggle');
  toggle?.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); });
  nav.addEventListener('click', (e) => { if (e.target.closest('a') && toggle) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); } });

  // full text search over headings and paragraphs, built on first use
  const input = document.getElementById('book-search');
  const results = document.getElementById('search-results');
  let index = null;
  const build = () => {
    index = []; let chapter = ''; let anchor = '';
    for (const node of article.children) {
      if (node.id?.startsWith('chapter-')) { anchor = node.id; continue; }
      if (/^H[23]$/.test(node.tagName)) { if (node.tagName === 'H2') chapter = node.textContent; anchor = node.id || anchor; index.push({ text: node.textContent, chapter, anchor, head: true }); continue; }
      if (node.matches('p, ul, ol, table, blockquote, details')) index.push({ text: node.textContent.replace(/\s+/g, ' ').trim(), chapter, anchor, head: false });
    }
  };
  const render = (q) => {
    results.replaceChildren();
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) { results.hidden = true; return; }
    index ||= (build(), index);
    const hits = index.map((e) => {
      const low = e.text.toLowerCase();
      return terms.every((t) => low.includes(t)) ? { e, score: (e.head ? 10 : 0) + terms.reduce((a, t) => a + (low.split(t).length - 1), 0) } : null;
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 10);
    if (!hits.length) results.append(h('p', {}, 'No matches.'));
    for (const { e } of hits) {
      const at = e.text.toLowerCase().indexOf(terms[0]);
      const from = Math.max(0, at - 50);
      const snippet = e.text.slice(from, from + 150);
      const frag = document.createDocumentFragment();
      const low = snippet.toLowerCase();
      let pos = 0;
      const re = new RegExp(terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
      for (const m of low.matchAll(re)) { frag.append(snippet.slice(pos, m.index), h('mark', {}, snippet.slice(m.index, m.index + m[0].length))); pos = m.index + m[0].length; }
      frag.append(snippet.slice(pos));
      results.append(h('a', { class: 'search-hit', href: `#${e.anchor}` }, h('strong', {}, e.chapter || 'Book'), h('span', {}, from ? '…' : '', frag, '…')));
    }
    results.hidden = false;
  };
  input.addEventListener('input', () => render(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; render(''); } });
}

function init() { mountAll(); initReader(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
