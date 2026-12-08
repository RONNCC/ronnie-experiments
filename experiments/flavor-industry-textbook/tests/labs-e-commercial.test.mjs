import test from "node:test";
import assert from "node:assert/strict";
import lab, { rampRevenue, rampSummary, fmtMoney } from "../labs/e-commercial.mjs";

const base = { briefsPerMonth: 4, winRate: 0.2, lagMonths: 9, annualRevenuePerWin: 60000, months: 24 };

test("lab module imports without a DOM and carries the contract fields", () => {
  assert.equal(lab.id, "e-spec-in-funnel");
  assert.equal(typeof lab.mount, "function");
  assert.ok(lab.title && lab.blurb);
});

test("revenue is zero until the first cohort's lag has passed, then adds one layer a month", () => {
  const r = rampRevenue(base);
  assert.equal(r.length, 24);
  assert.ok(r.slice(0, 9).every((v) => v === 0));
  const layer = 4 * 0.2 * (60000 / 12);
  assert.ok(Math.abs(r[9] - layer) < 1e-9);
  assert.ok(Math.abs(r[10] - 2 * layer) < 1e-9);
  assert.ok(Math.abs(r[23] - 15 * layer) < 1e-9);
  for (let i = 1; i < r.length; i += 1) assert.ok(r[i] >= r[i - 1]);
});

test("zero win rate yields a full length array of zeros", () => {
  const r = rampRevenue({ ...base, winRate: 0 });
  assert.equal(r.length, 24);
  assert.ok(r.every((v) => v === 0));
});

test("lag at or beyond the window yields no revenue; lag one short yields one live month", () => {
  assert.ok(rampRevenue({ ...base, lagMonths: 24 }).every((v) => v === 0));
  assert.ok(rampRevenue({ ...base, lagMonths: 40 }).every((v) => v === 0));
  const r = rampRevenue({ ...base, lagMonths: 23 });
  assert.ok(r.slice(0, 23).every((v) => v === 0));
  assert.ok(r[23] > 0);
});

test("zero lag earns from month 1", () => {
  const r = rampRevenue({ ...base, lagMonths: 0 });
  assert.ok(Math.abs(r[0] - 4 * 0.2 * 5000) < 1e-9);
});

test("zero price per win, zero briefs and zero months give zeros or an empty array", () => {
  assert.ok(rampRevenue({ ...base, annualRevenuePerWin: 0 }).every((v) => v === 0));
  assert.ok(rampRevenue({ ...base, briefsPerMonth: 0 }).every((v) => v === 0));
  assert.deepEqual(rampRevenue({ ...base, months: 0 }), []);
});

test("negative, NaN, undefined and out of range inputs are guarded", () => {
  assert.ok(rampRevenue({ ...base, briefsPerMonth: -3 }).every((v) => v === 0));
  assert.ok(rampRevenue({ ...base, winRate: Number.NaN }).every((v) => v === 0));
  assert.ok(rampRevenue({ ...base, annualRevenuePerWin: -1 }).every((v) => v === 0));
  assert.deepEqual(rampRevenue({ ...base, months: -5 }), []);
  assert.deepEqual(rampRevenue(), []);
  assert.equal(rampRevenue({ ...base, months: 3.9 }).length, 3);
  assert.equal(rampRevenue({ ...base, months: 1e6 }).length, 120);
  // a win rate above 100% cannot create more wins than briefs
  const capped = rampRevenue({ ...base, winRate: 5, lagMonths: 0 });
  assert.ok(Math.abs(capped[0] - 4 * 5000) < 1e-9);
  // a negative lag behaves as no lag
  assert.deepEqual(rampRevenue({ ...base, lagMonths: -4 }), rampRevenue({ ...base, lagMonths: 0 }));
});

test("doubling briefs doubles revenue in every month", () => {
  const a = rampRevenue(base);
  const b = rampRevenue({ ...base, briefsPerMonth: 8 });
  a.forEach((v, i) => assert.ok(Math.abs(b[i] - 2 * v) < 1e-9));
});

test("rampSummary finds the first revenue month, totals and live wins", () => {
  const r = rampRevenue(base);
  const sum = rampSummary(r, base);
  assert.equal(sum.firstRevenueMonth, 10);
  assert.ok(Math.abs(sum.total - r.reduce((a, b) => a + b, 0)) < 1e-6);
  assert.equal(sum.lastMonth, r[23]);
  assert.ok(Math.abs(sum.winsLive - 15 * 0.8) < 1e-9);
  const none = rampSummary(rampRevenue({ ...base, winRate: 0 }), { ...base, winRate: 0 });
  assert.equal(none.firstRevenueMonth, null);
  assert.equal(none.winsLive, 0);
  assert.deepEqual(rampSummary([]), { firstRevenueMonth: null, total: 0, lastMonth: 0, winsLive: 0 });
});

test("fmtMoney scales to k and M", () => {
  assert.equal(fmtMoney(950), "$950");
  assert.equal(fmtMoney(4000), "$4.0k");
  assert.equal(fmtMoney(1250000), "$1.25M");
});
