import test from "node:test";
import assert from "node:assert/strict";
import lab, { splitDollar, LATTE_SHARES, LAYERS } from "../labs/a-map.mjs";

const sum = (parts) => parts.reduce((a, p) => a + p.cents, 0);

test("splitDollar: exact split when weights divide evenly", () => {
  const parts = splitDollar(6, LATTE_SHARES);
  const by = Object.fromEntries(parts.map((p) => [p.id, p.cents]));
  assert.equal(sum(parts), 600);
  assert.equal(by.grower, 45);
  assert.equal(by.outlet, 380); // 63.3% of 600 cents = 379.8, rounds up via largest remainder
  assert.equal(by.house, 5); // 0.8% of 600 cents = 4.8
  assert.equal(by.cpg, 0);
  assert.equal(by.consumer, 0);
});

test("splitDollar: parts always sum to the price in cents, across many prices", () => {
  for (let cents = 0; cents <= 5000; cents += 7) {
    const parts = splitDollar(cents / 100, LATTE_SHARES);
    assert.equal(sum(parts), cents, `price ${cents}`);
    for (const p of parts) assert.ok(Number.isInteger(p.cents) && p.cents >= 0);
  }
});

test("splitDollar: leftover cents go to the largest remainder, ties to the earlier layer", () => {
  const eq = ["a", "b", "c"].map((id) => ({ id, weight: 1 }));
  assert.deepEqual(splitDollar(0.1, eq).map((p) => p.cents), [4, 3, 3]);
  assert.deepEqual(splitDollar(0.02, eq).map((p) => p.cents), [1, 1, 0]);
  // 10 cents over weights 1:2 is 3.33 and 6.67, so the second layer takes the extra cent
  assert.deepEqual(splitDollar(0.1, [{ id: "x", weight: 1 }, { id: "y", weight: 2 }]).map((p) => p.cents), [3, 7]);
});

test("splitDollar: float noise in the price does not lose or add a cent", () => {
  // 1.005 * 100 is 100.49999999999999 in floating point; the total must be a stable 101 cents
  assert.equal(sum(splitDollar(1.005, LATTE_SHARES)), 101);
  assert.equal(sum(splitDollar(0.29, LATTE_SHARES)), 29);
  assert.equal(sum(splitDollar(4.35, LATTE_SHARES)), 435);
});

test("splitDollar: weights are relative, so scale does not matter", () => {
  const a = splitDollar(6, LATTE_SHARES);
  const b = splitDollar(6, LATTE_SHARES.map((s) => ({ ...s, weight: s.weight / 10 })));
  assert.deepEqual(a, b);
});

test("splitDollar: zero price gives zero everywhere, order is preserved", () => {
  const parts = splitDollar(0, LATTE_SHARES);
  assert.equal(sum(parts), 0);
  assert.deepEqual(parts.map((p) => p.id), LATTE_SHARES.map((s) => s.id));
});

test("splitDollar: rejects bad input instead of returning wrong money", () => {
  assert.throws(() => splitDollar(-1, LATTE_SHARES), RangeError);
  assert.throws(() => splitDollar(Number.NaN, LATTE_SHARES), RangeError);
  assert.throws(() => splitDollar(5, []), RangeError);
  assert.throws(() => splitDollar(5, [{ id: "a", weight: 0 }]), RangeError);
  assert.throws(() => splitDollar(5, [{ id: "a", weight: -1 }, { id: "b", weight: 2 }]), RangeError);
  assert.throws(() => splitDollar(5, [{ id: "a", weight: Number.POSITIVE_INFINITY }]), RangeError);
});

test("latte shares: sum to 1000 tenths of a cent, cover every layer, flavor house is under a cent per dollar", () => {
  assert.equal(LATTE_SHARES.reduce((a, s) => a + s.weight, 0), 1000);
  assert.deepEqual(LATTE_SHARES.map((s) => s.id), LAYERS.map((l) => l.id));
  const house = LATTE_SHARES.find((s) => s.id === "house");
  assert.ok(house.weight < 10);
});

test("lab module has the contract shape and does not touch the DOM on import", () => {
  assert.equal(lab.id, "a-value-chain");
  assert.equal(typeof lab.mount, "function");
  assert.ok(lab.title && lab.blurb);
  for (const l of LAYERS) {
    assert.ok(l.who.length >= 1 && l.buys && l.sells && l.money, l.id);
  }
});
