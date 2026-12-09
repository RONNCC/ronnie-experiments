import test from "node:test";
import assert from "node:assert/strict";
import figures, {
  labPlacement, influence, relativePull, fmtPull, ece, EXAMPLE_BINS, reliability, acceptStats,
  headShares, studentCurve, filterEps, scalingError, splitBudget, fitLogLog, studyPredict,
  throughput, datasetSize, wrap, CURVES, HEADS,
} from "../figures/f-training.mjs";
import chapter from "../content/f-training.mjs";

const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg ?? ""} ${a} vs ${b}`);

test("figures match the chapter lessons, one per lesson, with valid steps", () => {
  assert.deepEqual(figures.map((f) => f.lesson), chapter.lessons.map((l) => l.id));
  for (const f of figures) {
    assert.equal(typeof f.mount, "function");
    assert.ok(f.steps.length >= 4 && f.steps.length <= 6, f.lesson);
    for (const s of f.steps) {
      assert.ok(s.length <= 140, `${f.lesson}: step too long: ${s}`);
      assert.ok(!/\w-\w/.test(s.replace("Geman-McClure", "")), `${f.lesson}: hyphen in step: ${s}`);
    }
    assert.ok(!/\.$/.test(f.title), `${f.lesson}: title ends with a period`);
  }
  assert.deepEqual(Object.values(labPlacement).every((l) => chapter.lessons.some((x) => x.id === l)), true);
  assert.deepEqual(Object.keys(labPlacement), chapter.labs.map((l) => l.id));
});

test("influence: squared error pulls in proportion to the residual, clamps flatten it", () => {
  close(relativePull("l2", 400), 200, 1e-9, "lesson predict: 400 px against 2 px");
  assert.equal(relativePull("l1", 400), 1);
  close(relativePull("huber", 400), 5, 1e-9, "Huber saturates at c / ref");
  assert.ok(relativePull("tanh", 40) < 0.002, "40 px under a 10 px tanh clamp is nearly silent");
  close(influence("tanh", 3) / influence("tanh", 0.0001), 0.915, 0.003, "lesson: 3 px keeps about 0.92");
  // Geman-McClure rises, then falls: the largest outliers pull least
  assert.ok(relativePull("gm", 5) > relativePull("gm", 2));
  assert.ok(relativePull("gm", 400) < relativePull("gm", 20));
  assert.throws(() => influence("nope", 1));
});

test("fmtPull keeps tiny pulls readable", () => {
  assert.equal(fmtPull(200), "200");
  assert.equal(fmtPull(20.4), "20");
  assert.equal(fmtPull(5), "5.00");
  assert.equal(fmtPull(0.0014), "0.0014");
  assert.equal(fmtPull(1e-6), "under 0.001");
});

test("ece reproduces the lesson example", () => {
  close(ece(EXAMPLE_BINS), 0.079, 1e-12);
});

test("reliability: the matching temperature calibrates, others do not", () => {
  const over = reliability({ T: 1, k: 2 });
  close(over.bins.reduce((s, b) => s + b.weight, 0), 1, 1e-9, "weights sum to 1");
  assert.ok(over.meanConf > over.meanAcc, "k above 1 is overconfident");
  assert.ok(over.ece > 0.05);
  close(reliability({ T: 2, k: 2 }).ece, 0, 1e-9);
  close(reliability({ T: 1, k: 1 }).ece, 0, 1e-9, "calibrated model at T = 1");
  let best = { T: 0, e: Infinity };
  for (let T = 0.5; T <= 4.001; T += 0.1) {
    const e = reliability({ T, k: 2 }).ece;
    if (e < best.e) best = { T, e };
  }
  close(best.T, 2, 0.051, "ECE is smallest at T = k");
  assert.ok(reliability({ T: 0.5, k: 1 }).meanConf > reliability({ T: 0.5, k: 1 }).meanAcc, "T below k sharpens");
  assert.throws(() => reliability({ T: 0 }));
});

test("acceptStats: an overconfident cutoff misses its promise, a fitted one keeps it", () => {
  assert.ok(acceptStats({ T: 1, k: 2, thr: 0.9 }).accuracy < 0.9);
  assert.ok(acceptStats({ T: 2, k: 2, thr: 0.9 }).accuracy >= 0.9);
  assert.ok(acceptStats({ T: 2, k: 2 }).share < acceptStats({ T: 1, k: 2 }).share, "fitting accepts fewer answers");
});

test("headShares sums to 1 and the pose share shrinks as the auxiliary weight grows", () => {
  const all = HEADS.map((h) => h.id);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  close(sum(headShares(all, 0.5)), 1, 1e-12);
  close(headShares(all, 1)[0], 0.2, 1e-12);
  close(headShares(all, 0)[0], 1, 1e-12);
  assert.ok(headShares(all, 0.2)[0] > headShares(all, 0.8)[0]);
  assert.deepEqual(headShares([], 1), [0, 0, 0, 0, 0]);
});

test("studentCurve: random errors fade, blind spots persist and hide behind agreement", () => {
  const random = studentCurve({ eps: 0.2, c: 0.25, rounds: 4 });
  const blind = studentCurve({ eps: 0.2, c: 1, rounds: 4 });
  assert.equal(random[0].agree, null);
  close(random[0].acc, blind[0].acc, 1e-12, "round 0 is the teacher");
  for (let k = 1; k < random.length; k++) assert.ok(random[k].acc > random[k - 1].acc);
  assert.ok(random[4].acc > random[0].acc, "the student passes the teacher");
  assert.ok(blind.every((p) => Math.abs(p.acc - blind[0].acc) < 1e-12), "blind spots never improve");
  assert.ok(blind[4].agree - blind[4].acc > 0.15, "teacher graded score overstates a blind spot student");
  assert.ok(random[4].agree < random[4].acc, "teacher graded score understates a random error student");
  close(filterEps(0.2, true), 0.06, 1e-12);
  assert.equal(filterEps(0.2, false), 0.2);
  assert.throws(() => studentCurve({ eps: 2, c: 0.5 }));
});

test("scaling curves fall with budget and keep their ordering", () => {
  for (const k of Object.keys(CURVES)) {
    for (const x of [1, 10, 100]) assert.ok(scalingError(k, x * 10) < scalingError(k, x), k);
  }
  for (const x of [1, 10, 100, 1000]) assert.ok(scalingError("moe", x) < scalingError("dense", x));
  assert.ok(scalingError("images", 1000) > 2 * scalingError("places", 1000), "images flatten, places keep paying");
  assert.ok(scalingError("borrowed", 1000) < scalingError("dense", 1000), "a borrowed law over promises");
  assert.deepEqual(splitBudget(16), { model: 4, data: 4 });
  assert.throws(() => scalingError("dense", 0));
});

test("fitLogLog recovers a power law and the small run study extrapolates close", () => {
  const pts = [1, 2, 5, 20].map((x) => ({ x, y: 3 * x ** -0.4 }));
  const fit = fitLogLog(pts);
  close(fit.slope, -0.4, 1e-9);
  close(fit.scale, 3, 1e-9);
  assert.throws(() => fitLogLog([{ x: 1, y: 1 }]));
  close(studyPredict(1000) / scalingError("dense", 1000), 1, 0.05, "three noisy runs predict within 5%");
});

test("throughput matches the lesson arithmetic and flags a starved GPU", () => {
  const ok = throughput({ gpus: 64, perGpu: 100, loaderRate: 8000 });
  assert.equal(ok.demand, 6400);
  assert.equal(ok.util, 1);
  assert.equal(ok.wait, 0);
  close(ok.passHours, 4.34, 0.01);
  close(ok.gpuHours, 64 * ok.passHours, 1e-9);
  const slow = throughput({ gpus: 64, perGpu: 100, loaderRate: 3200 });
  close(slow.util, 0.5, 1e-12);
  close(slow.passHours, 2 * ok.passHours, 1e-9);
  assert.deepEqual(datasetSize(), { tb: 15, shards: 15000 });
  assert.throws(() => throughput({ gpus: 0, perGpu: 1, loaderRate: 1 }));
});

test("wrap breaks at word boundaries and keeps every word", () => {
  const text = "one two three four five six seven";
  const lines = wrap(text, 12);
  assert.ok(lines.every((l) => l.length <= 12));
  assert.equal(lines.join(" "), text);
  assert.deepEqual(wrap("", 10), []);
});
