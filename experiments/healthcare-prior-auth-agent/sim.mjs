// Interview simulator: transcript on the left, evolving architecture on the right.
import { h } from './dom.mjs';
import { nodes, startId } from './interview-data.mjs';
import { components, edges, stages } from './arch-data.mjs';
import { renderArch, archLegend } from './arch.mjs';
import { PHASES, decodePath, encodeHash, parseHash, parseLite, stageNote, stageRange } from './logic.mjs';

const PLAY_MS = 4500;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function lite(text) {
  return parseLite(text).map((b) => {
    const inline = (parts) => parts.map((p) => (p.t === 'b' ? h('strong', {}, p.v) : p.t === 'code' ? h('code', {}, p.v) : p.v));
    return b.type === 'p' ? h('p', {}, inline(b.items[0])) : h(b.type, {}, b.items.map((it) => h('li', {}, inline(it))));
  });
}

export function mountInterviewSim(root) {
  let path = [startId];
  let timer = null;
  const turnEls = [];

  const live = h('div', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const chat = h('div', { class: 'sim-chat' });
  const nextBox = h('div', { class: 'sim-next' });
  const side = h('aside', { class: 'sim-side', 'aria-label': 'Architecture diagram' });
  const crumbs = h('ol', { class: 'sim-crumbs', 'aria-label': 'Interview path' });
  const expandAll = h('input', { type: 'checkbox' });
  const backBtn = h('button', { type: 'button', class: 'btn', onclick: () => { stopPlay(); back(); } }, 'Back');
  const restartBtn = h('button', { type: 'button', class: 'btn', onclick: () => { stopPlay(); rewind(0); } }, 'Restart');
  const playBtn = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onclick: () => (timer ? stopPlay() : startPlay()) }, 'Play main path');
  const copyBtn = h('button', { type: 'button', class: 'btn', onclick: copyLink }, 'Copy link to this path');
  expandAll.addEventListener('change', () => turnEls.forEach((t) => t.querySelectorAll('details').forEach((d) => { d.open = expandAll.checked; })));

  const lastId = () => path.at(-1);

  function turn(index) {
    const n = nodes[path[index]];
    const via = index ? nodes[path[index - 1]].next.find((x) => x.to === n.id) : null;
    const heading = h('h4', { class: 'who', tabindex: '-1' }, 'Interviewer');
    const detail = (title, body) => h('details', { open: expandAll.checked }, h('summary', {}, title), body);
    return h('section', { class: 'turn', 'aria-label': `Turn ${index + 1}: ${PHASES[n.phase]}` },
      h('p', { class: 'turn-meta' },
        h('span', { class: 'chip' }, PHASES[n.phase]), ' ', h('span', { class: 'muted' }, n.timeHint),
        via ? h('span', { class: `chip like-${via.likelihood}` }, via.likelihood) : null),
      h('div', { class: 'bubble interviewer' }, heading, h('p', {}, n.interviewer)),
      h('div', { class: 'bubble candidate' }, h('p', { class: 'who' }, 'You'), lite(n.candidate)),
      detail('Why this answer', h('p', {}, n.why)),
      detail('What they are probing', h('p', {}, n.probing)),
      detail('Weak answers', h('ul', {}, n.pitfalls.map((p) => h('li', {}, p)))));
  }

  function drawCrumbs() {
    crumbs.replaceChildren(...path.map((id, i) => h('li', {},
      h('button', { type: 'button', class: 'crumb', 'aria-current': i === path.length - 1 ? 'step' : false, onclick: () => { stopPlay(); rewind(i); } },
        h('span', { class: 'crumb-n' }, String(i + 1)), PHASES[nodes[id].phase]))));
  }

  function drawNext() {
    const n = nodes[lastId()];
    if (!n.next.length) {
      nextBox.replaceChildren(h('h4', {}, 'End of this path'), h('p', { class: 'muted' }, 'Go back to try another branch, or restart. Every branch ends in the wrap-up.'));
      return;
    }
    nextBox.replaceChildren(
      h('h4', { id: 'sim-next-title' }, 'The interviewer may ask next'),
      h('ul', { 'aria-labelledby': 'sim-next-title' }, n.next.map((x, i) => h('li', {},
        h('button', { type: 'button', class: `sim-choice like-${x.likelihood}`, onclick: () => { stopPlay(); advance(x.to); } },
          h('span', {}, x.label), h('span', { class: 'chip' }, i === 0 ? `${x.likelihood}, main path` : x.likelihood))))));
  }

  function drawSide(highlightNew = true) {
    const n = nodes[lastId()];
    const note = stageNote(n.stage, components, edges, stages);
    const prev = path.length > 1 ? nodes[path.at(-2)].stage : null;
    const cols = 2;
    const svg = renderArch({ components, edges }, n.stage, { cols });
    const same = prev === n.stage;
    side.replaceChildren(
      h('p', { class: 'lab-kicker' }, `Architecture, stage ${n.stage} of ${stageRange(stages)[1]}`),
      h('h4', {}, note.title),
      h('div', { class: 'arch-scroll' }, svg),
      archLegend(),
      h('div', { class: 'arch-note' },
        h('p', { class: 'sub' }, 'What changed and why'),
        same && prev != null ? h('p', { class: 'muted' }, `This answer did not change the design. The latest change, at stage ${n.stage}:`) : null,
        note.added.length ? h('p', {}, h('strong', {}, 'Added: '), note.added.join(', ')) : null,
        note.removed.length ? h('p', {}, h('strong', {}, 'Removed: '), note.removed.join(', ')) : null,
        note.changed ? h('p', {}, note.changed) : null,
        h('p', {}, note.why)));
    const first = side.querySelector('.arch-node.arch-new');
    if (first && highlightNew) {
      const r = first.getBoundingClientRect();
      const p = side.getBoundingClientRect();
      if (r.top < p.top + 40 || r.bottom > p.bottom - 40) side.scrollTop += r.top - p.top - 80;
    }
  }

  function sync(announce) {
    const n = nodes[lastId()];
    drawCrumbs(); drawNext(); drawSide();
    backBtn.disabled = path.length < 2;
    restartBtn.disabled = path.length < 2;
    if (path.length > 1) history.replaceState(null, '', encodeHash(path));
    else if (parseHash(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (announce) live.textContent = `Turn ${path.length}, ${PHASES[n.phase]}. Interviewer: ${n.interviewer}`;
  }

  function advance(id) {
    path.push(id);
    const el = turn(path.length - 1);
    turnEls.push(el);
    chat.append(el);
    sync(true);
    el.querySelector('.who').focus({ preventScroll: true });
    el.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
  function back() { if (path.length > 1) rewind(path.length - 2); }
  function rewind(index) {
    path = path.slice(0, index + 1);
    while (turnEls.length > path.length) turnEls.pop().remove();
    sync(true);
  }

  function stopPlay() {
    clearTimeout(timer); timer = null;
    playBtn.textContent = 'Play main path'; playBtn.setAttribute('aria-pressed', 'false');
  }
  function startPlay() {
    playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-pressed', 'true');
    const tick = () => {
      const next = nodes[lastId()].next[0];
      if (!next) { stopPlay(); return; }
      advance(next.to);
      timer = setTimeout(tick, PLAY_MS);
    };
    // First step is immediate: pressing play at the start should show the next turn right away.
    if (nodes[lastId()].next.length) tick(); else stopPlay();
  }

  async function copyLink() {
    const url = location.origin + location.pathname + location.search + (path.length > 1 ? encodeHash(path) : '');
    try { await navigator.clipboard.writeText(url); live.textContent = 'Link to this path copied.'; copyBtn.textContent = 'Link copied'; }
    catch { live.textContent = 'Copy failed. The address bar already holds the link to this path.'; copyBtn.textContent = 'Copy from address bar'; }
    setTimeout(() => { copyBtn.textContent = 'Copy link to this path'; }, 2500);
  }

  function restoreFromHash(scroll) {
    const wanted = parseHash(location.hash);
    if (!wanted) return false;
    const valid = decodePath(wanted, nodes, startId);
    if (valid.join('.') === path.join('.')) return true;
    stopPlay();
    path = [startId];
    turnEls.splice(0).forEach((t) => t.remove());
    const first = turn(0);
    turnEls.push(first); chat.append(first);
    for (const id of valid.slice(1)) { path.push(id); const el = turn(path.length - 1); turnEls.push(el); chat.append(el); }
    sync(true);
    if (scroll) root.scrollIntoView({ block: 'start' });
    return true;
  }

  root.replaceChildren(
    h('p', { class: 'lab-kicker' }, 'INTERACTIVE LAB'),
    h('h3', { class: 'lab-title' }, 'Interview simulator'),
    h('p', { class: 'lab-lead' }, 'You are the candidate. Each turn shows the answer, why it scores at staff level, what the interviewer is probing and the weak answers. Pick the follow-up you expect, or press Play main path. The architecture on the side changes as the design does.'),
    h('div', { class: 'sim-bar controls' }, backBtn, restartBtn, playBtn, copyBtn,
      h('label', { class: 'check' }, expandAll, h('span', {}, 'Expand all explanations'))),
    crumbs,
    h('div', { class: 'sim-grid' }, h('div', { class: 'sim-main' }, chat, nextBox), side),
    live);

  const first = turn(0);
  turnEls.push(first); chat.append(first);
  if (!restoreFromHash(true)) sync(false);
  window.addEventListener('hashchange', () => restoreFromHash(true));
}
