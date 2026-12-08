import test from "node:test";
import assert from "node:assert/strict";
import lab, { mulberry32, generatePortfolio, paretoCurve, skusForShare, cutImpact } from "../labs/h-consultant.mjs";

const small = [
  { id: "a", revenue: 600, batches: 6, changeoverHours: 9 },
  { id: "b", revenue: 300, batches: 3, changeoverHours: 4.5 },
  { id: "c", revenue: 70, batches: 1, changeoverHours: 1.5 },
  { id: "d", revenue: 30, batches: 1, changeoverHours: 1.5 },
];

test("module shape is a lab and imports without a DOM", () => {
  assert.equal(lab.id, "h-sku-tail");
  assert.equal(typeof lab.mount, "function");
  assert.equal(typeof document, "undefined");
});

test("seeded PRNG is deterministic and stays in [0, 1)", () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const seqA = Array.from({ length: 5 }, a);
  assert.deepEqual(seqA, Array.from({ length: 5 }, b));
  assert.notDeepEqual(seqA, Array.from({ length: 5 }, mulberry32(43)));
  for (const v of seqA) assert.ok(v >= 0 && v < 1);
});

test("same seed gives the same portfolio, a new seed gives a different one", () => {
  const a = generatePortfolio({ seed: 7 });
  const b = generatePortfolio({ seed: 7 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a[10], generatePortfolio({ seed: 8 })[10]);
});

test("default portfolio: 3,500 SKUs, revenue sums to the total, top 300 hold about 80%", () => {
  const skus = generatePortfolio();
  assert.equal(skus.length, 3500);
  const total = skus.reduce((s, x) => s + x.revenue, 0);
  assert.ok(Math.abs(total - 48_000_000) < 1);
  for (let i = 1; i < skus.length; i++) assert.ok(skus[i - 1].revenue >= skus[i].revenue);
  const top300 = skus.slice(0, 300).reduce((s, x) => s + x.revenue, 0) / total;
  assert.ok(Math.abs(top300 - 0.8) < 0.01, `top 300 share ${top300}`);
  assert.ok(skus.every((s) => s.batches >= 1 && s.changeoverHours > 0));
});

test("generator rejects impossible shapes and returns [] for count 0", () => {
  assert.deepEqual(generatePortfolio({ count: 0 }), []);
  assert.throws(() => generatePortfolio({ count: 10, topCount: 10 }), RangeError);
  assert.throws(() => generatePortfolio({ topShare: 1 }), RangeError);
  assert.throws(() => generatePortfolio({ count: -1 }), RangeError);
});

test("paretoCurve is cumulative, starts at 0,0, ends at 1,1 and handles empty input", () => {
  assert.deepEqual(paretoCurve([]), []);
  const c = paretoCurve(small);
  assert.deepEqual(c[0], { skuShare: 0, revShare: 0 });
  assert.deepEqual(c.at(-1), { skuShare: 1, revShare: 1 });
  assert.equal(c[1].revShare, 0.6);
  assert.equal(c[2].revShare, 0.9);
  // order of input must not matter
  assert.deepEqual(paretoCurve([...small].reverse()), c);
});

test("skusForShare finds the head that carries a share of revenue", () => {
  assert.equal(skusForShare(small, 0.5), 1);
  assert.equal(skusForShare(small, 0.9), 2);
  assert.equal(skusForShare(small, 1), 4);
  assert.equal(skusForShare([], 0.8), 0);
  assert.equal(skusForShare(small, 0), 0);
});

test("cutoff 100% keeps everything: nothing cut, nothing freed, nothing exposed", () => {
  const r = cutImpact(small, 1, 0.5);
  assert.equal(r.cutCount, 0);
  assert.equal(r.keptShare, 1);
  assert.equal(r.hoursFreed, 0);
  assert.equal(r.exposedRevenue, 0);
  assert.equal(r.expectedLoss, 0);
  assert.equal(r.netRevenue, 1000);
});

test("cutoff 0% cuts everything: all hours freed, no kept revenue to put at risk", () => {
  const r = cutImpact(small, 0, 1);
  assert.equal(r.keptCount, 0);
  assert.equal(r.cutCount, 4);
  assert.equal(r.keptRevenue, 0);
  assert.equal(r.hoursFreed, 16.5);
  assert.equal(r.hoursFreed, r.hoursTotal);
  assert.equal(r.exposedRevenue, 0);
  assert.equal(r.netRevenue, 0);
});

test("basket linkage raises exposure, capped at the kept revenue", () => {
  const none = cutImpact(small, 0.5, 0);
  const some = cutImpact(small, 0.5, 0.5);
  assert.equal(none.exposedRevenue, 0);
  // cut revenue 100, linkage 0.5, multiplier 2 -> 100 exposed, walk 25% -> 25 lost
  assert.equal(some.exposedRevenue, 100);
  assert.equal(some.expectedLoss, 25);
  assert.equal(some.netRevenue, 900 - 25);
  const capped = cutImpact(small, 0.25, 1, { basketMultiplier: 50 });
  assert.equal(capped.exposedRevenue, capped.keptRevenue);
});

test("empty portfolio gives zeros, not NaN", () => {
  const r = cutImpact([], 0.5, 0.5);
  for (const v of Object.values(r)) assert.equal(v, 0);
});

test("cutImpact rejects out of range inputs and bad revenue", () => {
  assert.throws(() => cutImpact(small, 1.1, 0), RangeError);
  assert.throws(() => cutImpact(small, 0.5, -0.1), RangeError);
  assert.throws(() => cutImpact(small, Number.NaN, 0), RangeError);
  assert.throws(() => cutImpact([{ revenue: -1, changeoverHours: 1 }], 0.5, 0), RangeError);
});

test("cutting more SKUs never frees fewer hours", () => {
  const skus = generatePortfolio({ count: 400, topCount: 40 });
  let last = -1;
  for (let keep = 100; keep >= 0; keep -= 10) {
    const r = cutImpact(skus, keep / 100, 0.3);
    assert.ok(r.hoursFreed >= last);
    last = r.hoursFreed;
  }
});
