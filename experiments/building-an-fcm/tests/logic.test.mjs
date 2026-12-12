import test from "node:test";
import assert from "node:assert/strict";
import { segregationProof, ancRequirement, positionCollateral, eventFee } from "../logic.mjs";

test("segregation: losing/undermargined debit is added back, never reduces required", () => {
  // Pool net equity $100k, plus $30k undermargined debit add-back.
  const r = segregationProof({ credits: 1_000_000, debits: 900_000, undermargined: 30_000, held: 125_000 });
  assert.equal(r.netEquity, 100_000);
  assert.equal(r.required, 130_000);
  assert.equal(r.residual, 5_000);
  assert.equal(r.pass, false);
  const ok = segregationProof({ credits: 1_000_000, debits: 900_000, undermargined: 30_000, held: 130_000 });
  assert.equal(ok.pass, true);
  assert.equal(ok.residual, 0);
  // A bigger losing debit (higher add-back) can only raise required.
  const worse = segregationProof({ credits: 1_000_000, debits: 950_000, undermargined: 100_000, held: 130_000 });
  assert.ok(worse.required > r.required); // 50k net + 100k add-back = 150k
});

test("ANC: greatest-of floor vs 8% risk margin vs add-ons", () => {
  const floor = ancRequirement({ riskMargin: 5_000_000 });
  assert.equal(floor.requirement, 1_000_000);
  assert.equal(floor.binding, "dollar floor");
  const risk = ancRequirement({ riskMargin: 50_000_000 });
  assert.equal(risk.riskCharge, 4_000_000);
  assert.equal(risk.requirement, 4_000_000);
  assert.equal(risk.binding, "8% of risk margin");
  const sd = ancRequirement({ riskMargin: 0, isSwapDealer: true });
  assert.equal(sd.requirement, 20_000_000);
});

test("fully-collateralized reserve covers max loss; margined holds a fraction", () => {
  const long = positionCollateral({ side: "long", price: 0.40, qty: 100, mode: "fully" });
  assert.equal(long.maxLossPerContract, 0.40);
  assert.equal(long.reserve, 40);
  const short = positionCollateral({ side: "short", price: 0.40, qty: 100, mode: "fully" });
  assert.equal(short.maxLossPerContract, 0.60);
  assert.equal(short.reserve, 100); // full $1 per contract held
  assert.ok(short.reserve >= short.maxLoss + 40); // premium received + reserve = winner paid in full
  const margined = positionCollateral({ side: "short", price: 0.40, qty: 100, mode: "margined", marginFraction: 0.25 });
  assert.equal(margined.reserve, 25);
  assert.ok(margined.reserve < short.reserve);
});

test("event fee peaks at 50 cents and is concave", () => {
  const at50 = eventFee({ price: 0.50, contracts: 100 });
  const at40 = eventFee({ price: 0.40, contracts: 100 });
  const at10 = eventFee({ price: 0.10, contracts: 100 });
  assert.ok(Math.abs(at50.feePerContract - 0.07 * 0.25) < 0.01); // rounded to cents
  assert.ok(at50.feePerContract > at40.feePerContract);
  assert.ok(at50.feePerContract > at10.feePerContract);
  assert.equal(eventFee({ price: 0, contracts: 100 }).totalFee, 0);
  assert.equal(eventFee({ price: 1, contracts: 100 }).totalFee, 0);
});

test("boundary inputs clamp instead of going negative", () => {
  assert.equal(segregationProof({ credits: -5, debits: 10 }).required, 0);
  assert.equal(positionCollateral({ side: "long", price: 2, qty: 10 }).price, 1);
  assert.ok(ancRequirement({ riskMargin: -1 }).requirement >= 1_000_000);
});
