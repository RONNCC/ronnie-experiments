import test from "node:test";
import assert from "node:assert/strict";
import lab, {
  bottleCost,
  priceWaterfall,
  marginPath,
  marginSummary,
  BOTTLE_DEFAULTS,
  PRICE_DEFAULTS,
} from "../labs/f-economics.mjs";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test("lab module imports without a DOM and carries the contract fields", () => {
  assert.equal(lab.id, "f-syrup-economics");
  assert.equal(typeof lab.mount, "function");
});

test("bottleCost sums sugar as pounds times price, and groups add up to the total", () => {
  const c = bottleCost(BOTTLE_DEFAULTS);
  const sugar = c.lines.find((l) => l.key === "sugar");
  close(sugar.cost, 1.2 * 0.45);
  close(
    c.total,
    Object.values(c.byGroup).reduce((a, b) => a + b, 0),
  );
  close(c.lines.reduce((a, l) => a + l.share, 0), 1);
  assert.equal(c.lines.length, 11);
});

test("bottleCost guards empty, negative and non numeric inputs", () => {
  const empty = bottleCost();
  assert.equal(empty.total, 0);
  assert.ok(empty.lines.every((l) => l.cost === 0 && l.share === 0));
  const bad = bottleCost({ sugarLb: -2, sugarPricePerLb: 0.5, flavor: -1, bottle: Number.NaN, cap: "x", label: 0.1 });
  close(bad.total, 0.1);
  assert.ok(bad.lines.every((l) => l.cost >= 0));
});

test("priceWaterfall: margin is on the maker price, markup is on the distributor's cost", () => {
  const w = priceWaterfall(6, { makerMargin: 0.4, distributorMarkup: 0.25, servings: 10 });
  close(w.makerPrice, 10);
  close(w.makerProfit, 4);
  close(w.distributorProfit, 2.5);
  close(w.cafePrice, 12.5);
  close(w.distributorGrossMargin, 2.5 / 12.5);
  close(w.perServing, 1.25);
});

test("priceWaterfall guards zero cost, zero margins, a 100% margin and negative values", () => {
  const zero = priceWaterfall(0, PRICE_DEFAULTS);
  assert.equal(zero.cafePrice, 0);
  assert.equal(zero.distributorGrossMargin, 0);
  assert.equal(zero.perServing, 0);
  const flat = priceWaterfall(5, { makerMargin: 0, distributorMarkup: 0 });
  assert.equal(flat.cafePrice, 5);
  assert.equal(flat.perServing, 0);
  const full = priceWaterfall(5, { makerMargin: 1, distributorMarkup: 0 });
  assert.ok(Number.isFinite(full.makerPrice));
  close(full.makerPrice, 100);
  const neg = priceWaterfall(-5, { makerMargin: -0.2, distributorMarkup: -1, servings: -3 });
  assert.deepEqual([neg.cost, neg.makerPrice, neg.cafePrice, neg.perServing], [0, 0, 0, 0]);
  assert.ok(Number.isFinite(priceWaterfall(5).cafePrice));
});

const shock = { baseCost: 3, shockMultiplier: 5, shareOfCost: 0.1, lagMonths: 3, months: 6, price: 5 };

test("marginPath: cost jumps at month 1, price follows after the lag by the same dollars", () => {
  const p = marginPath(shock);
  assert.equal(p.length, 6);
  // cost = 3 * 0.9 + 3 * 0.1 * 5 = 4.2
  p.forEach((r) => close(r.cost, 4.2));
  [0, 1, 2].forEach((i) => close(p[i].price, 5));
  [3, 4, 5].forEach((i) => close(p[i].price, 6.2));
  close(p[0].margin, (5 - 4.2) / 5);
  close(p[3].margin, (6.2 - 4.2) / 6.2);
  // percentage margin recovers but stays below the starting 40%
  assert.ok(p[3].margin > p[0].margin && p[3].margin < 0.4);
});

test("marginPath: lag at or beyond the window means the price never moves", () => {
  for (const lagMonths of [6, 7, 50]) {
    const p = marginPath({ ...shock, lagMonths });
    assert.ok(p.every((r) => r.price === 5));
  }
  assert.equal(marginPath({ ...shock, lagMonths: 5 })[5].price > 5, true);
});

test("marginPath: zero lag reprices at once; multiplier 1 changes nothing", () => {
  const p = marginPath({ ...shock, lagMonths: 0 });
  close(p[0].price, 6.2);
  const flat = marginPath({ ...shock, shockMultiplier: 1 });
  flat.forEach((r) => {
    close(r.cost, 3);
    close(r.margin, 0.4);
  });
});

test("marginPath guards zero price, negative and out of range inputs", () => {
  const zeroPrice = marginPath({ ...shock, price: 0, lagMonths: 99 });
  assert.ok(zeroPrice.every((r) => r.margin === 0 && Number.isFinite(r.margin)));
  assert.deepEqual(marginPath({ ...shock, months: 0 }), []);
  assert.deepEqual(marginPath(), []);
  const neg = marginPath({ baseCost: -3, shockMultiplier: -5, shareOfCost: -1, lagMonths: -2, months: 2, price: 5 });
  neg.forEach((r) => assert.ok(Number.isFinite(r.margin) && r.cost === 0));
  // share above 1 is capped at all of the cost
  const all = marginPath({ ...shock, shareOfCost: 7, lagMonths: 99 });
  close(all[0].cost, 15);
  assert.equal(marginPath({ ...shock, months: 1e6 }).length, 120);
});

test("marginPath: price passthrough never goes below zero if the shock input gets cheaper", () => {
  const p = marginPath({ baseCost: 3, shockMultiplier: 0, shareOfCost: 1, lagMonths: 0, months: 2, price: 2 });
  assert.ok(p.every((r) => r.price >= 0));
});

test("marginSummary finds the trough and the gross profit given up during the lag", () => {
  const p = marginPath(shock);
  const s = marginSummary(p, 3, 5);
  assert.equal(s.troughMonth, 1);
  close(s.trough, 0.16);
  // pre shock profit 2.0; during the 3 lag months profit is 0.8, afterwards 2.0 again
  close(s.lostGrossProfit, 3 * 1.2);
  assert.deepEqual(marginSummary([], 3, 5), { trough: 0, troughMonth: null, lostGrossProfit: 0 });
});
