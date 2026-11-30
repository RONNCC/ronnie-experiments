import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  PHASES, GEO, COLS, visibleAt, addedAt, stageRange, stageNote, encodeHash, parseHash, decodePath, mainPath, reachable,
  parseLite, parseInline, layoutArch, routeEdges, validateArch, validateInterview,
} from '../logic.mjs';
import { nodes, startId } from '../interview-data.mjs';
import { components, edges, stages } from '../arch-data.mjs';
import { buildTranscript } from '../export-transcript.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));

/* ---------- real content guards (these run against whatever the writers authored) ---------- */
test('arch-data.mjs is valid', () => assert.deepEqual(validateArch(components, edges, stages), []));
test('interview-data.mjs is valid against the stages', () => assert.deepEqual(validateInterview({ nodes, startId }, stageRange(stages)), []));
test('every phase appears on the main path or a branch, and phases are known', () => {
  for (const n of Object.values(nodes)) assert.ok(PHASES[n.phase], `${n.id}: ${n.phase}`);
});
test('markdown-lite in candidate text is balanced', () => {
  for (const n of Object.values(nodes)) {
    for (const b of parseLite(n.candidate)) for (const item of b.items) for (const p of item) assert.ok(!/\*\*|`/.test(p.v), `${n.id}: stray markup in ${JSON.stringify(p.v)}`);
  }
});
test('chapter figure embeds reference real stages and labs are known', () => {
  const [lo, hi] = stageRange(stages);
  const dir = `${here}chapters`;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const text = readFileSync(`${dir}/${f}`, 'utf8');
    for (const m of text.matchAll(/data-arch-stage="(\d+)"/g)) assert.ok(+m[1] >= lo && +m[1] <= hi, `${f}: stage ${m[1]} outside ${lo}..${hi}`);
    for (const m of text.matchAll(/data-lab="([^"]+)"/g)) assert.ok(['interview-sim', 'arch-evolution'].includes(m[1]), `${f}: unknown lab ${m[1]}`);
  }
});
test('real layout: components keep their position across stages and labels never overlap', () => {
  const [lo, hi] = stageRange(stages);
  for (const cols of COLS) {
    const x = new Map();
    for (let n = lo; n <= hi; n++) {
      const layout = layoutArch(components, n, cols);
      for (const [id, box] of layout.nodes) {
        assert.equal(box.x, x.get(id)?.x ?? box.x, `${id} moved horizontally`);
        x.set(id, box);
      }
      const labels = routeEdges(layout, edges, n).map((r) => r.label).filter(Boolean);
      labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `labels overlap at stage ${n}: ${a.text} / ${b.text}`)));
    }
  }
});

test('transcript.json (printed in TEXTBOOK.md) matches the main path of the data', () => {
  const onDisk = JSON.parse(readFileSync(`${here}transcript.json`, 'utf8'));
  assert.deepEqual(onDisk, buildTranscript(), 'stale: run node export-transcript.mjs, then build.py');
  assert.equal(onDisk.turns.length, mainPath(nodes, startId).ids.length);
});
test('chapter 3 states the real turn counts', () => {
  const text = readFileSync(`${here}chapters/03-interview-simulation.md`, 'utf8');
  const spine = mainPath(nodes, startId).ids.length;
  const total = Object.keys(nodes).length;
  assert.ok(text.includes(`${total} turns`), `chapter 3 should say ${total} turns`);
  assert.ok(text.includes(`${spine}-turn spine`), `chapter 3 should say ${spine}-turn spine`);
  assert.ok(text.includes(`${total - spine} branches`), `chapter 3 should say ${total - spine} branches`);
});

/* ---------- pure logic on small fixtures ---------- */
const N = (id, next = [], extra = {}) => ({
  id, phase: 'clarify', interviewer: 'q', candidate: 'a', why: 'w', probing: 'p', pitfalls: ['x'], stage: 1, timeHint: '0:00', next: next.map((to) => ({ label: to, to, likelihood: 'likely' })), ...extra,
});
const fixture = { startId: 'a', nodes: { a: N('a', ['b', 'c']), b: N('b', ['d']), c: N('c', ['d']), d: N('d') } };

test('path hash round trip and invalid prefixes are cut', () => {
  assert.equal(encodeHash(['a', 'b', 'd']), '#sim=a.b.d');
  assert.deepEqual(parseHash('#sim=a.b.d'), ['a', 'b', 'd']);
  assert.equal(parseHash('#chapter-1'), null);
  assert.equal(parseHash('#sim=A<script>'), null);
  assert.deepEqual(decodePath(['a', 'b', 'd'], fixture.nodes, 'a'), ['a', 'b', 'd']);
  assert.deepEqual(decodePath(['a', 'd'], fixture.nodes, 'a'), ['a']); // d is not a follow up of a
  assert.deepEqual(decodePath(['a', 'b', 'zzz'], fixture.nodes, 'a'), ['a', 'b']);
  assert.deepEqual(decodePath(['x', 'b'], fixture.nodes, 'a'), ['a']);
  assert.deepEqual(decodePath(null, fixture.nodes, 'a'), ['a']);
});
test('mainPath follows the first next and detects loops', () => {
  assert.deepEqual(mainPath(fixture.nodes, 'a'), { ids: ['a', 'b', 'd'], cyclic: false });
  const loop = { a: N('a', ['b']), b: N('b', ['a']) };
  assert.equal(mainPath(loop, 'a').cyclic, true);
  assert.deepEqual([...reachable(fixture.nodes, 'a')].sort(), ['a', 'b', 'c', 'd']);
});
test('parseLite handles paragraphs, lists, bold and code', () => {
  const blocks = parseLite('One **two** `three`\nsame paragraph\n\n- x\n- y\n\n1. p\n2. q');
  assert.deepEqual(blocks.map((b) => b.type), ['p', 'ul', 'ol']);
  assert.deepEqual(blocks[0].items[0], [{ t: 'text', v: 'One ' }, { t: 'b', v: 'two' }, { t: 'text', v: ' ' }, { t: 'code', v: 'three' }, { t: 'text', v: ' same paragraph' }]);
  assert.equal(blocks[1].items.length, 2);
  assert.deepEqual(parseInline('**'), [{ t: 'text', v: '**' }]);
});

const C = (id, zone, since, extra = {}) => ({ id, label: id, zone, since, ...extra });
test('stage filtering', () => {
  const items = [{ id: 1, since: 1 }, { id: 2, since: 2, removedAt: 4 }, { id: 3, since: 0 }];
  assert.deepEqual(visibleAt(items, 3).map((x) => x.id), [1, 2, 3]);
  assert.deepEqual(visibleAt(items, 4).map((x) => x.id), [1, 3]);
  assert.deepEqual(addedAt(items, 2).map((x) => x.id), [2]);
  assert.deepEqual(stageRange([{ n: 0 }, { n: 1 }, { n: 2 }]), [0, 2]);
  assert.deepEqual(stageNote(1, [C('a', 'ehr', 1)], [], [{ n: 1, title: 't', why: 'w' }]).added, ['a']);
});
test('layout is stable, collapses empty bands and fits the grid', () => {
  const comps = [C('a', 'agent', 1), C('b', 'agent', 2), C('c', 'agent', 2), C('d', 'ehr', 2)];
  const l1 = layoutArch(comps, 1, 2);
  const l2 = layoutArch(comps, 2, 2);
  assert.deepEqual(l1.bands.map((b) => b.zone), ['agent']);
  assert.deepEqual(l2.bands.map((b) => b.zone), ['ehr', 'agent']);
  assert.equal(l1.nodes.get('a').x, l2.nodes.get('a').x);
  assert.ok(l2.nodes.get('c').y > l2.nodes.get('a').y, 'third component wraps to a second row');
  assert.equal(l2.width, 2 * (GEO.MARGIN + GEO.GUT) + 2 * GEO.PAD + 2 * GEO.W + GEO.GX);
  assert.equal(layoutArch([], 0, 2).bands.length, 0);
});
test('routing bows around a box in the way', () => {
  const comps = [C('a', 'ehr', 1), C('b', 'ingest', 1), C('c', 'agent', 1)];
  const layout = layoutArch(comps, 1, 2);
  const [r] = routeEdges(layout, [{ from: 'a', to: 'c', since: 1, label: 'x' }], 1);
  assert.equal(r.crosses, false);
  assert.ok(r.label);
  const [forced] = routeEdges(layout, [{ from: 'a', to: 'c', since: 1, bow: 0 }], 1);
  assert.equal(forced.crosses, true);
});

test('validateArch rejects bad data', () => {
  const stage = [{ n: 1, title: 't', why: 'w', added: ['a', 'b'] }];
  const ok = [C('a', 'ehr', 1), C('b', 'agent', 1)];
  assert.deepEqual(validateArch(ok, [{ from: 'a', to: 'b', since: 1 }], stage), []);
  const bad = (comps, es, st = stage) => validateArch(comps, es, st).join('|');
  assert.match(bad(ok, [{ from: 'a', to: 'zz', since: 1 }]), /unknown to/);
  assert.match(bad([C('a', 'nowhere', 1), ok[1]], []), /unknown zone/);
  assert.match(bad([C('a', 'ehr', 1, { label: 'x'.repeat(30) }), ok[1]], []), /label required, max/);
  assert.match(bad([C('a', 'ehr', 1), C('a', 'agent', 1)], []), /duplicate/);
  assert.match(bad(ok, [{ from: 'a', to: 'b', since: 1, style: 'wavy' }]), /style/);
  assert.match(bad([C('a', 'ehr', 1), C('b', 'agent', 1, { removedAt: 2 })], [], [{ n: 1, title: 't', why: 'w', added: ['a', 'b'] }]), /removedAt/);
  assert.match(bad(ok, [], [{ n: 1, title: 't', why: 'w', added: ['a'] }]), /added/);
  assert.match(bad(ok, [], [{ n: 3, title: 't', why: 'w', added: ['a', 'b'] }]), /start at/);
  const two = [{ n: 1, title: 't', why: 'w', added: ['a'] }, { n: 2, title: 't', why: 'w', added: ['b'] }];
  assert.match(bad([C('a', 'ehr', 1, { removedAt: 2 }), C('b', 'agent', 2)], [{ from: 'a', to: 'b', since: 2 }], two), /not visible at stage 2/);
});
test('validateInterview rejects bad graphs', () => {
  assert.deepEqual(validateInterview(fixture, [1, 1]), []);
  const v = (nodesObj, range = [1, 1]) => validateInterview({ startId: 'a', nodes: nodesObj }, range).join('|');
  assert.match(v({ ...fixture.nodes, b: N('b', ['nope']) }), /not a node/);
  assert.match(v({ ...fixture.nodes, e: N('e') }), /not reachable/);
  assert.match(v({ ...fixture.nodes, a: N('a', ['b', 'c'], { stage: 5 }) }), /stage must be/);
  assert.match(v({ a: N('a', ['b']), b: N('b', ['a']) }), /loops/);
  assert.match(v({ ...fixture.nodes, a: N('a', ['b', 'c'], { phase: 'nap' }) }), /phase/);
  assert.match(v({ ...fixture.nodes, a: N('a', ['b', 'c'], { pitfalls: [] }) }), /pitfalls/);
  assert.match(v({ a: N('a', ['b'], { stage: 2 }), b: N('b', [], { stage: 1 }) }, [1, 2]), /stage drops/);
  assert.match(v({ ...fixture.nodes, a: { ...N('a', ['b', 'c']), next: [{ label: 'x', to: 'b', likelihood: 'maybe' }, { label: 'y', to: 'c', likelihood: 'likely' }] } }), /likelihood/);
  assert.match(v({ ...fixture.nodes, d: N('x') }), /must equal its key/);
});
