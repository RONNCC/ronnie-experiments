import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHS, TASK, answerFor, buildTrace, totals,
  stepOutcome, expectedSteps, passAtK, passHatK, reliabilityModel,
  CONTEXT_DEFAULTS, simulateContext,
  QUESTIONS, PICKER_ARCHS, pickArchitecture,
  simulateInjection, PHASES, DRILL_TOTAL_SEC, phaseAt, formatClock, STAFF_SIGNALS,
} from '../logic.mjs';
import { DRILL_PROMPTS } from '../drill-data.mjs';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

/* ---- trace player ---- */
test('fresh rate gives Tool B as the costlier plan; the stale rate flips it', () => {
  assert.equal(answerFor(TASK.fxTrue).winner, 'Tool B');
  assert.equal(answerFor(TASK.fxTrue).correct, true);
  assert.equal(answerFor(TASK.fxStale).winner, 'Tool A');
  assert.equal(answerFor(TASK.fxStale).correct, false);
});

test('every architecture replays to a correct answer when nothing fails', () => {
  for (const a of ARCHS) assert.equal(buildTrace(a.id).answer.correct, true, a.id);
});

test('injected failure: ReAct, Reflexion and tree search recover; the plan first designs propagate', () => {
  const recovered = ARCHS.filter((a) => buildTrace(a.id, { inject: true }).answer.correct).map((a) => a.id).sort();
  assert.deepEqual(recovered, ['react', 'reflexion', 'tree']);
  for (const id of ['plan-execute', 'rewoo', 'llmcompiler']) assert.equal(buildTrace(id, { inject: true }).detected, false);
});

test('recovery costs extra calls and tokens', () => {
  for (const id of ['react', 'reflexion']) {
    const base = totals(buildTrace(id));
    const hurt = totals(buildTrace(id, { inject: true }));
    assert.ok(hurt.llmCalls > base.llmCalls && hurt.inTok > base.inTok, id);
  }
});

test('LLMCompiler wall clock beats its serial time; ReAct has no parallelism', () => {
  const c = totals(buildTrace('llmcompiler'));
  assert.ok(c.wallMs < c.serialMs);
  const r = totals(buildTrace('react'));
  assert.equal(r.wallMs, r.serialMs);
});

test('ReWOO and LLMCompiler use two LLM calls, and fewer than ReAct', () => {
  assert.equal(totals(buildTrace('rewoo')).llmCalls, 2);
  assert.equal(totals(buildTrace('llmcompiler')).llmCalls, 2);
  assert.ok(totals(buildTrace('react')).llmCalls > 2);
});

test('counters are monotonic as steps are revealed, and cost follows the price inputs', () => {
  const t = buildTrace('tree', { inject: true });
  let prev = totals(t, 0);
  assert.equal(prev.llmCalls + prev.toolCalls, 0);
  for (let i = 1; i <= t.events.length; i++) {
    const x = totals(t, i);
    assert.ok(x.inTok >= prev.inTok && x.outTok >= prev.outTok && x.wallMs >= prev.wallMs && x.cost >= prev.cost);
    assert.equal(x.llmCalls + x.toolCalls + t.events.slice(0, i).filter((e) => e.lane === 'exec').length, i);
    prev = x;
  }
  const full = totals(t);
  close(full.cost, (full.inTok * 3 + full.outTok * 15) / 1e6);
  close(totals(t, t.events.length, { inPerM: 6, outPerM: 30 }).cost, full.cost * 2);
});

test('schedule respects dependencies and is deterministic', () => {
  const a = buildTrace('reflexion', { inject: true });
  const b = buildTrace('reflexion', { inject: true });
  assert.deepEqual(a.events, b.events);
  const byId = new Map(a.events.map((e) => [e.id, e]));
  for (const e of a.events) for (const d of e.deps) assert.ok(byId.get(d).end <= e.start, `${e.id} after ${d}`);
  assert.throws(() => buildTrace('nope'), RangeError);
});

/* ---- reliability and cost ---- */
test('with no retries, step success is p and the task compounds as p^n', () => {
  const m = reliabilityModel({ p: 0.95, n: 20, retries: 0, verifier: 0.7 });
  close(m.step.success, 0.95);
  close(m.S, 0.95 ** 20);
  close(m.step.attempts, 1);
});

test('retries with a perfect verifier approach 1 - (1-p)^(r+1)', () => {
  const s = stepOutcome({ p: 0.8, retries: 2, verifier: 1 });
  close(s.success, 1 - 0.2 ** 3);
  close(s.loud, 0.2 ** 3);
  close(s.silent, 0);
});

test('step outcome probabilities sum to one for any inputs', () => {
  for (const p of [0.5, 0.9, 0.99]) for (const v of [0, 0.4, 1]) for (const r of [0, 1, 4]) {
    const s = stepOutcome({ p, retries: r, verifier: v });
    close(s.success + s.loud + s.silent, 1);
  }
});

test('a blind verifier means failures are silent, never loud', () => {
  const m = reliabilityModel({ p: 0.9, n: 10, retries: 3, verifier: 0 });
  close(m.loudFail, 0);
  close(m.silentWrong, 1 - 0.9 ** 10);
});

test('pass@k rises, pass^k falls, both equal S at k = 1', () => {
  const S = 0.7;
  close(passAtK(S, 1), S); close(passHatK(S, 1), S);
  assert.ok(passAtK(S, 5) > passAtK(S, 2));
  assert.ok(passHatK(S, 5) < passHatK(S, 2));
  close(passAtK(S, 3) + (1 - S) ** 3, 1);
});

test('expected steps is n with no loud failures and below n otherwise', () => {
  assert.equal(expectedSteps(20, 0), 20);
  const e = expectedSteps(20, 0.05);
  assert.ok(e < 20 && e > 1);
});

test('orchestrator trades cost for latency; better latency needs m > 1', () => {
  const m = reliabilityModel({ n: 40, m: 8, multiplier: 3 });
  assert.ok(m.orch.cost > m.single.cost);
  assert.ok(m.orch.ms < m.single.ms);
  assert.ok(m.orch.success < m.single.success);
  const one = reliabilityModel({ n: 40, m: 1 });
  assert.ok(one.orch.ms > one.single.ms - 1); // no parallel win, plus overhead
});

test('caching lowers cost and rejects bad inputs', () => {
  const a = reliabilityModel({ cacheHit: 0 }).costTask;
  const b = reliabilityModel({ cacheHit: 0.9 }).costTask;
  assert.ok(b < a);
  assert.throws(() => reliabilityModel({ p: 1.2 }), RangeError);
  assert.throws(() => reliabilityModel({ n: 0 }), RangeError);
  assert.throws(() => reliabilityModel({ tps: 0 }), RangeError);
});

/* ---- context budget ---- */
test('composition adds up to the prompt total on every turn', () => {
  for (const o of [{}, { compaction: true }, { toolSearch: true, clearOld: true, offload: true }]) {
    for (const t of simulateContext(o).turns) close(t.system + t.tools + t.history + t.results + t.docs, t.total);
  }
});

test('without fixes the prompt only grows and overruns a small window', () => {
  const r = simulateContext({ window: 128000 });
  for (let i = 1; i < r.turns.length; i++) assert.ok(r.turns[i].total >= r.turns[i - 1].total);
  assert.ok(r.limitTurn > 1 && r.limitTurn <= 30);
  assert.equal(simulateContext({ window: 1_000_000 }).limitTurn, null);
});

test('compaction keeps every prompt inside the window', () => {
  const r = simulateContext({ window: 128000, compaction: true, threshold: 0.8 });
  assert.ok(r.compactions >= 1);
  assert.equal(r.limitTurn, null);
  assert.ok(r.turns.every((t) => t.total <= 128000));
});

test('each fix shrinks what it targets', () => {
  const base = simulateContext();
  assert.ok(simulateContext({ toolSearch: true }).turns[0].tools < base.turns[0].tools);
  assert.ok(simulateContext({ offload: true }).peak < base.peak);
  assert.ok(simulateContext({ clearOld: true }).peak < base.peak);
  assert.ok(simulateContext({ offload: true }).subagentCost > 0);
  assert.equal(base.subagentCost, 0);
});

test('caching saves money on a stable prefix and the cached cost matches the headline flag', () => {
  const r = simulateContext();
  assert.ok(r.costCached < r.costPlain);
  close(simulateContext({ caching: false }).cost, r.costPlain);
  close(simulateContext({ caching: true }).cost, r.costCached);
  assert.equal(r.turns[0].cacheRead, 0);
});

test('swapping the tool block inside the prefix every few turns breaks the cache prefix', () => {
  const fixed = simulateContext({ nTools: 6, toolTokens: 450 });
  const swapped = simulateContext({ swapTools: true, loadedTools: 6, nTools: 6, toolTokens: 450 });
  assert.ok(swapped.costCached > fixed.costCached);
  const t7 = swapped.turns[6]; // first turn after a swap: only system prompt survives as a cache hit
  assert.equal(t7.cacheRead, 2500);
});

test('tool search keeps the cached prefix: deferred tools stay out and loaded definitions are appended', () => {
  const r = simulateContext({ toolSearch: true, loadedTools: 6, searchTool: 600, nTools: 40, toolTokens: 450 });
  assert.equal(r.turns[0].tools, 600 + 6 * 450);
  for (let i = 1; i < r.turns.length; i++) {
    // every turn re-reads the whole previous prompt except its retrieved docs and the new turn's content
    assert.equal(r.turns[i].cacheRead, r.turns[i - 1].total - 1500, `turn ${i + 1}`);
  }
  const fixed = simulateContext({ nTools: 40, toolTokens: 450 });
  assert.ok(r.costCached < fixed.costCached);
  assert.ok(r.turns.at(-1).tools < fixed.turns.at(-1).tools);
});

test('context simulation is deterministic', () => {
  assert.deepEqual(simulateContext({ compaction: true }), simulateContext({ compaction: true }));
  assert.throws(() => simulateContext({ turns: 0 }), RangeError);
  assert.equal(CONTEXT_DEFAULTS.turns, 30);
});

/* ---- architecture picker ---- */
const ids = () => PICKER_ARCHS.map((a) => a.id);
test('picker is deterministic and ranks every architecture once', () => {
  const answers = { predict: 'open', parallel: 'serial', latency: 'interactive', risk: 'readonly', horizon: 'short', tools: 'few', budget: 'dollars', verify: 'partial' };
  const a = pickArchitecture(answers); const b = pickArchitecture({ ...answers });
  assert.deepEqual(a, b);
  assert.deepEqual(a.ranked.map((x) => x.id).sort(), ids().sort());
  assert.equal(a.complete, true);
  assert.equal(a.top.length, 3);
});

test('picker sends fixed, fast, cheap work to workflows and open ended work to a loop', () => {
  const fixed = pickArchitecture({ predict: 'fixed', parallel: 'serial', latency: 'realtime', risk: 'readonly', horizon: 'short', tools: 'few', budget: 'cents', verify: 'none' });
  assert.ok(['chaining', 'routing'].includes(fixed.top[0].id), fixed.top[0].id);
  const open = pickArchitecture({ predict: 'open', parallel: 'serial', latency: 'interactive', risk: 'readonly', horizon: 'short', tools: 'few', budget: 'dollars', verify: 'none' });
  assert.equal(open.top[0].id, 'react');
  const wide = pickArchitecture({ predict: 'open', parallel: 'wide', latency: 'minutes', risk: 'readonly', horizon: 'medium', tools: 'many', budget: 'large', verify: 'partial' });
  assert.ok(['orchestrator-workers', 'supervisor'].includes(wide.top[0].id), wide.top[0].id);
});

test('picker adds the right overlays', () => {
  const r = pickArchitecture({ risk: 'irreversible', horizon: 'long', tools: 'many' });
  const got = r.overlays.map((o) => o.id);
  for (const id of ['approval', 'security', 'durable', 'toolsearch', 'eval']) assert.ok(got.includes(id), id);
  assert.equal(pickArchitecture({}).complete, false);
});

test('every option tag appears in some architecture weighting and every chapter link is in range', () => {
  for (const q of QUESTIONS) for (const o of q.options) assert.ok(PICKER_ARCHS.some((a) => o.tag in a.weights), o.tag);
  for (const a of PICKER_ARCHS) for (const c of a.chapters) assert.ok(c >= 0 && c <= 13);
});

/* ---- injection sim ---- */
const mit = (o = {}) => o;
test('with all three legs and no mitigation the attack succeeds', () => {
  const r = simulateInjection({});
  assert.equal(r.success, true);
  assert.equal(r.channels.length, 2);
});

test('removing any leg of the trifecta stops the attack', () => {
  for (const leg of ['privateData', 'untrusted', 'external']) assert.equal(simulateInjection({ [leg]: false }).success, false, leg);
});

test('dual LLM and CaMeL stop the hijack; approval alone leaves the render channel open', () => {
  assert.equal(simulateInjection({ mitigations: mit({ dualLlm: true }) }).success, false);
  assert.equal(simulateInjection({ mitigations: mit({ camel: true }) }).success, false);
  assert.equal(simulateInjection({ mitigations: mit({ approval: true }) }).success, true);
  assert.equal(simulateInjection({ mitigations: mit({ approval: true, noRender: true }) }).success, false);
  assert.equal(simulateInjection({ mitigations: mit({ egress: true }) }).success, false);
  assert.equal(simulateInjection({ mitigations: mit({ noRender: true }) }).success, true);
});

test('injection sim always explains itself', () => {
  for (const a of [true, false]) for (const b of [true, false]) for (const c of [true, false]) {
    const r = simulateInjection({ privateData: a, untrusted: b, external: c });
    assert.ok(r.why.length > 10 && r.stages.length === 4);
  }
});

/* ---- interview drill ---- */
test('phases total 45 minutes and phaseAt walks them in order', () => {
  assert.equal(DRILL_TOTAL_SEC, 45 * 60);
  assert.deepEqual(PHASES.map((p) => p.min), [5, 5, 10, 15, 7, 3]);
  assert.equal(phaseAt(0).phase.id, 'clarify');
  assert.equal(phaseAt(5 * 60 - 1).phase.id, 'clarify');
  assert.equal(phaseAt(5 * 60).phase.id, 'reqs');
  assert.equal(phaseAt(20 * 60).phase.id, 'deep');
  assert.equal(phaseAt(44 * 60).phase.id, 'wrap');
  assert.equal(phaseAt(45 * 60).overrun, true);
  assert.throws(() => phaseAt(-1), RangeError);
  assert.equal(formatClock(125), '02:05');
  assert.equal(formatClock(-5), '00:00');
});

test('ten prompts, each with an outline for every phase, and a checklist', () => {
  assert.equal(DRILL_PROMPTS.length, 10);
  assert.equal(new Set(DRILL_PROMPTS.map((d) => d.id)).size, 10);
  for (const id of ['enterprise-knowledge', 'incident']) assert.ok(DRILL_PROMPTS.some((d) => d.id === id), id);
  for (const d of DRILL_PROMPTS) for (const p of PHASES) assert.ok(d.outline[p.id]?.length >= 2, `${d.id}/${p.id}`);
  assert.ok(STAFF_SIGNALS.length >= 10);
  assert.equal(new Set(STAFF_SIGNALS.map((s) => s.id)).size, STAFF_SIGNALS.length);
});
