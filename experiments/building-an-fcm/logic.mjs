// Pure FCM teaching math. No I/O: textbook labs and node tests share this file.
const num = (v) => Math.max(0, Number(v) || 0);
const cents = (v) => Math.round(num(v) * 100) / 100;

// Reg 1.20(i) segregation proof: required = Σ net equity (credits − debits per
// customer, floored at 0 per account so a losing/undermargined account adds
// back its debit instead of reducing the pool) + undermargined add-on.
// Residual interest (1.22/1.23) tops up any shortfall from firm money.
export function segregationProof({ credits = 0, debits = 0, undermargined = 0, held = 0 } = {}) {
  const c = num(credits), d = num(debits), u = num(undermargined), h = num(held);
  // Net equity floored at 0, plus the undermargined debit add-back: a losing
  // account contributes 0 net equity and its debit is added back, so it can
  // never reduce the amount that must be segregated for everyone else.
  const netEquity = Math.max(0, c - d);
  const required = cents(netEquity + u);
  const residual = cents(Math.max(0, required - h));
  return { credits: c, debits: d, undermargined: u, netEquity: cents(netEquity), required, held: h, residual, pass: h >= required };
}

// Reg 1.17 adjusted net capital: greatest of $1M floor, 8% of risk margin
// requirement, and NFA add-ons. ANC haircut % table is UNVERIFIED in research
// notes, so haircuts are an explicit input, never hardcoded.
export function ancRequirement({ riskMargin = 0, isSwapDealer = false, nfaAddOn = 0, haircuts = 0 } = {}) {
  const floor = isSwapDealer ? 20_000_000 : 1_000_000;
  const riskCharge = num(riskMargin) * 0.08;
  const addOn = num(nfaAddOn) + num(haircuts);
  const requirement = cents(Math.max(floor, riskCharge, addOn));
  const binding = requirement === floor ? "dollar floor" : requirement === cents(riskCharge) ? "8% of risk margin" : "NFA add-on / haircuts";
  return { floor, riskCharge: cents(riskCharge), addOn: cents(addOn), requirement, binding };
}

// Binary contract pays $1 or $0. Fully-collateralized: reserve = max loss.
// Margined (Phase 2): reserve = marginFraction × max loss. side: "long"|"short".
export function positionCollateral({ side = "long", price = 0, qty = 0, mode = "fully", marginFraction = 0.25, multiplier = 1 } = {}) {
  const p = Math.min(1, Math.max(0, Number(price) || 0));
  const q = num(qty) * num(multiplier) || num(qty);
  const perContractFull = side === "short" ? 1 - p : p; // cash needed to guarantee worst case beyond premium accounting below
  // Long pays price p and can lose all of it. Short receives p and can lose 1−p.
  const maxLossPerContract = side === "short" ? 1 - p : p;
  // Collateral held so the winner can always be paid: long's premium, short's full $1.
  const guaranteePerContract = side === "short" ? 1 : p;
  const fullyCollateralized = mode === "fully";
  const reservePerContract = fullyCollateralized ? guaranteePerContract : guaranteePerContract * Math.min(1, Math.max(0, Number(marginFraction) || 0));
  return {
    side, price: p, qty: num(qty), multiplier: num(multiplier) || 1, mode: fullyCollateralized ? "fully-collateralized" : "margined",
    maxLossPerContract: cents(maxLossPerContract),
    maxLoss: cents(maxLossPerContract * q),
    reservePerContract: cents(reservePerContract),
    reserve: cents(reservePerContract * q),
    perContractFull: cents(perContractFull),
  };
}

// Illustrative event fee (Kalshi-style formula in research, labeled
// illustrative — exact venue schedules are UNVERIFIED): fee ≈ 0.07·P·(1−P)
// per contract, concave, peaks at P = 0.50.
export function eventFee({ price = 0, contracts = 0, multiplier = 0.07 } = {}) {
  const p = Math.min(1, Math.max(0, Number(price) || 0));
  const m = Number(multiplier) || 0.07;
  const perContract = Math.round(m * p * (1 - p) * 10000) / 10000; // 4dp: sub-cent fees must stay comparable
  return { price: p, contracts: num(contracts), multiplier: m, feePerContract: perContract, totalFee: cents(perContract * num(contracts)) };
}
