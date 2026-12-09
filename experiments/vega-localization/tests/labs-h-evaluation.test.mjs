import test from "node:test";
import assert from "node:assert/strict";
import lab, {
  mulberry32, generateAttempts, metricsAt, sweepThreshold, thresholdForAccuracy, ece, DIFFICULTIES,
} from "../labs/h-evaluation.mjs";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("lab imports without a DOM and carries an h- id", () => {
  assert.equal(lab.id, "h-calibration");
  assert.equal(typeof lab.mount, "function");
  assert.ok(lab.title && lab.blurb);
});

test("PRNG and attempts are deterministic and seed-sensitive", () => {
  const a = mulberry32(1), b = mulberry32(1);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
  const x = generateAttempts({ n: 50, seed: 3 });
  assert.deepEqual(x, generateAttempts({ n: 50, seed: 3 }));
  assert.notDeepEqual(x, generateAttempts({ n: 50, seed: 4 }));
});

test("attempts are well formed and difficulty changes base accuracy", () => {
  const out = {};
  for (const d of DIFFICULTIES) {
    const at = generateAttempts({ n: 2000, difficulty: d });
    assert.equal(at.length, 2000);
    assert.ok(at.every((p) => p.score > 0 && p.score < 1 && typeof p.correct === "boolean"));
    out[d] = metricsAt(at, 0).accuracyOfAccepted;
  }
  assert.ok(out.easy > 0.85 && out.hard < 0.7, JSON.stringify(out));
  assert.ok(out.hard < out.mixed && out.mixed < out.easy);
  assert.ok(generateAttempts({ n: 500, difficulty: "easy" }).every((p) => !p.hard));
  assert.ok(generateAttempts({ n: 500, difficulty: "hard" }).every((p) => p.hard));
});

test("rejects bad inputs", () => {
  assert.throws(() => generateAttempts({ difficulty: "night" }), RangeError);
  assert.throws(() => generateAttempts({ n: 0 }), RangeError);
  assert.throws(() => ece([], 0), RangeError);
});

test("metricsAt on a hand-built set", () => {
  const at = [
    { score: 0.9, correct: true }, { score: 0.8, correct: true }, { score: 0.6, correct: false },
    { score: 0.4, correct: true }, { score: 0.2, correct: false },
  ];
  const m = metricsAt(at, 0.5);
  assert.equal(m.accepted, 3);
  assert.equal(m.correctAccepted, 2);
  assert.equal(m.wrongAccepted, 1);
  close(m.coverage, 0.6);
  close(m.abstainRate, 0.4);
  close(m.accuracyOfAccepted, 2 / 3);
  close(m.recall, 2 / 3); // 2 of the 3 correct answers are kept
  close(m.successRate, 0.4);
  // Threshold is inclusive.
  assert.equal(metricsAt(at, 0.6).accepted, 3);
});

test("extreme thresholds: accept all, accept none", () => {
  const at = generateAttempts({ n: 300, seed: 9 });
  const all = metricsAt(at, 0);
  assert.equal(all.coverage, 1);
  assert.equal(all.abstainRate, 0);
  assert.equal(all.recall, 1);
  const none = metricsAt(at, 1.01);
  assert.equal(none.accepted, 0);
  assert.equal(none.accuracyOfAccepted, null);
  assert.equal(none.recall, 0);
  assert.equal(none.abstainRate, 1);
  assert.deepEqual(metricsAt([], 0.5).accuracyOfAccepted, null);
});

test("sweep: coverage and recall never rise with the threshold; coverage + abstain = 1", () => {
  const sw = sweepThreshold(generateAttempts({ n: 1500, seed: 11 }), 50);
  assert.equal(sw.length, 51);
  for (let i = 1; i < sw.length; i++) {
    assert.ok(sw[i].coverage <= sw[i - 1].coverage);
    assert.ok(sw[i].recall <= sw[i - 1].recall);
  }
  for (const m of sw) close(m.coverage + m.abstainRate, 1);
});

test("a confidence signal that carries information makes accuracy of accepted rise as coverage falls", () => {
  const at = generateAttempts({ n: 4000, seed: 5 });
  const lo = metricsAt(at, 0.1), hi = metricsAt(at, 0.9);
  assert.ok(hi.accuracyOfAccepted > lo.accuracyOfAccepted + 0.05);
  assert.ok(hi.coverage < lo.coverage);
});

test("thresholdForAccuracy returns the lowest threshold that reaches the target", () => {
  const at = generateAttempts({ n: 3000, seed: 2, difficulty: "mixed" });
  const t = thresholdForAccuracy(at, 0.95);
  assert.ok(t !== null && t > 0);
  assert.ok(metricsAt(at, t).accuracyOfAccepted >= 0.95);
  const below = metricsAt(at, t - 0.01).accuracyOfAccepted;
  assert.ok(below === null || below < 0.95);
  assert.equal(thresholdForAccuracy([{ score: 0.5, correct: false }], 0.9), null);
});

test("ECE: bin counts sum to n, perfectly calibrated bins give 0, constant overconfidence gives the gap", () => {
  const at = generateAttempts({ n: 1000, seed: 1 });
  const e = ece(at, 10);
  assert.equal(e.bins.reduce((n, b) => n + b.count, 0), 1000);
  assert.ok(e.ece > 0 && e.ece < 1);

  // 10 attempts at confidence 0.7 with exactly 7 correct: calibrated.
  const cal = Array.from({ length: 10 }, (_, i) => ({ score: 0.7, correct: i < 7 }));
  close(ece(cal, 10).ece, 0);

  // Always 0.95 confident, right half the time: gap 0.45.
  const over = Array.from({ length: 20 }, (_, i) => ({ score: 0.95, correct: i % 2 === 0 }));
  close(ece(over, 10).ece, 0.45);

  // score = 1 lands in the last bin, not out of range.
  assert.equal(ece([{ score: 1, correct: true }], 10).bins[9].count, 1);
  assert.equal(ece([], 10).ece, 0);
});

test("the synthetic model is overconfident on hard scenes", () => {
  const at = generateAttempts({ n: 4000, seed: 7, difficulty: "hard" });
  const top = ece(at, 10).bins.filter((b) => b.lo >= 0.8 && b.count > 50);
  assert.ok(top.length > 0);
  for (const b of top) assert.ok(b.meanConf > b.accuracy, `${b.lo}: ${b.meanConf} vs ${b.accuracy}`);
});
