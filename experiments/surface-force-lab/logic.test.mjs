/**
 * Node tests for surface-force-lab logic. Run: node logic.test.mjs
 * No test framework — just asserts so it runs anywhere with node.
 */
import {
  G, RHO_WATER, RHO_ICE, SIGMA_WATER,
  ellipseArea, ellipsePerimeter, supportFromWeight, mapleLeaf,
  lilyPad, iceSlab, platformSupport, leavesForPayload, iceAreaForPayload,
  jumpAnalysis, PAYLOADS,
} from "./logic.mjs";
const MONK_W = PAYLOADS.monk.mass * G;

let passed = 0;
let failed = 0;
function ok(name, cond, extra = "") {
  if (cond) { passed++; console.log("  ok  -", name); }
  else { failed++; console.error("  FAIL-", name, extra); }
}
function approx(a, b, rel = 1e-6) { return Math.abs(a - b) <= Math.abs(b) * rel + 1e-12; }

console.log("surface-force-lab logic tests\n");

// --- geometry ---
ok("ellipse area unit circle", approx(ellipseArea(1, 1), Math.PI, 1e-9));
ok("ellipse perimeter = 2*pi*r for circle", approx(ellipsePerimeter(1, 1), 2 * Math.PI, 1e-3));

// --- surface tension is perimeter based ---
{
  const s1 = supportFromWeight(0.001, 1, 1000);
  ok("surface tension = sigma * P", approx(s1.surfaceTension, SIGMA_WATER * 1, 1e-9));
}

// --- object denser than water has negative buoyancy reserve (sinks) ---
{
  const rock = supportFromWeight(10, 0.1, 2500);
  ok("dense object: negative buoy reserve", rock.buoyReserve < 0);
  ok("dense object total < weight (sinks)", rock.totalSupport < 10);
}

// --- object less dense than water floats with positive reserve ---
{
  const leaf = mapleLeaf();
  const s = platformSupport(leaf);
  ok("maple leaf floats (cargo reserve > 0)", s.cargoReserve > 0, JSON.stringify(s));
  // surface tension must be a meaningful fraction for a thin leaf
  ok("leaf surface tension > buoyancy reserve term share", s.surfaceTension > 0.001);
}

// --- single leaf cargo reserve is order ~0.01 N (~gram scale) ---
{
  const leaf = mapleLeaf();
  const s = platformSupport(leaf);
  // 0.005 .. 0.05 N is a believable "leaf carries ~1 gram" range
  ok("leaf cargo reserve in gram-scale range", s.cargoReserve > 0.005 && s.cargoReserve < 0.05, s.cargoReserve.toFixed(4));
}

// --- ice: positive but small reserve, scales with thickness ---
{
  const thin = iceSlab({ area: 1, thickness: 0.002 });
  const deep = iceSlab({ area: 1, thickness: 0.2 });
  const st = platformSupport(thin);
  const sd = platformSupport(deep);
  ok("thin ice floats (reserve > 0)", st.cargoReserve > 0, JSON.stringify(st));
  ok("deep ice reserve >> thin ice reserve", sd.cargoReserve > st.cargoReserve * 50);
  // thin 1 m^2 2mm ice ~ 1.6 N (~160 g) extra; check within factor 2
  ok("thin ice 1m^2/2mm reserve ~1.6N", st.cargoReserve > 0.8 && st.cargoReserve < 4, st.cargoReserve.toFixed(3));
}

// --- leaves for payload: raft needs >= independent (interior rim lost) ---
{
  const leaf = mapleLeaf();
  const indep = leavesForPayload(PAYLOADS.monk.mass, { leaf, mode: "independent" });
  const raft = leavesForPayload(PAYLOADS.monk.mass, { leaf, mode: "raft" });
  ok("independent leaves finite & feasible", indep.feasible && Number.isFinite(indep.count));
  ok("raft leaves finite & feasible", raft.feasible && Number.isFinite(raft.count));
  ok("raft count >= independent count", raft.count >= indep.count, `raft=${raft.count} indep=${indep.count}`);
}

// --- small payloads need few/no leaves ---
{
  const fly = leavesForPayload(PAYLOADS.housefly.mass, { mode: "raft" });
  ok("housefly needs very few leaves", fly.feasible && fly.count < 50, String(fly.count));
  const strider = leavesForPayload(PAYLOADS["water-strider"].mass, { mode: "raft" });
  ok("water strider needs < a few leaves", strider.feasible && strider.count <= 5, String(strider.count));
}

// --- ice area for payload is positive and monotonic in thickness ---
{
  const aThin = iceAreaForPayload(PAYLOADS.monk.mass, { thickness: 0.002 });
  const aDeep = iceAreaForPayload(PAYLOADS.monk.mass, { thickness: 0.2 });
  ok("thin ice area finite", aThin.feasible && aThin.area > 0);
  ok("deep ice area << thin ice area", aDeep.area < aThin.area, `deep=${aDeep.area.toFixed(2)} thin=${aThin.area.toFixed(2)}`);
  // 70 kg on 2mm ice: reserve ~ 0.29*sqrt(A)+813.8*0.002*A; expect tens of m^2
  ok("monk on thin ice needs plausible area", aThin.area > 10 && aThin.area < 500, aThin.area.toFixed(1));
}

// --- jump analysis: one leaf cannot hold a monk ---
{
  const leaf = mapleLeaf();
  const s = platformSupport(leaf).totalSupport;
  const j = jumpAnalysis(PAYLOADS.monk.mass, s);
  ok("monk on one leaf cannot stand", j.canStand === false && j.jumpHeight === 0);
}

// --- jump analysis: a raft that actually holds a monk lets them stand & push ---
{
  const leaf = mapleLeaf();
  const raft = leavesForPayload(PAYLOADS.monk.mass, { leaf, mode: "raft" });
  // real support of the N-leaf raft: its own weight + cargo reserve (surface tension on outer rim)
  const n = raft.count;
  const outerP = 2 * Math.sqrt(Math.PI * n * leaf.area);
  const cargo = supportFromWeight(n * leaf.weight, outerP, leaf.densityEff).cargoReserve;
  const j = jumpAnalysis(PAYLOADS.monk.mass, cargo);
  ok("raft at minimum count lets monk stand", j.canStand === true, `ratio=${j.ratio}`);
  ok("raft at N-1 leaves does NOT let monk stand",
     jumpAnalysis(PAYLOADS.monk.mass, supportFromWeight((n - 1) * leaf.weight, 2 * Math.sqrt(Math.PI * (n - 1) * leaf.area), leaf.densityEff).cargoReserve).canStand === false);
}

// --- jump analysis: one leaf: peak push is the platform support, below body weight ---
{
  const s1 = platformSupport(mapleLeaf()).cargoReserve;
  const j = jumpAnalysis(PAYLOADS.monk.mass, s1);
  ok("one leaf: peak push = cargo reserve (< weight)", approx(j.peakPush, s1, 1e-12) && j.peakPush < MONK_W);
  ok("one leaf: limited by platform", j.limitedBy === "platform");
}

// --- jump analysis: exact height formula H = d*F/W when platform is the bottleneck ---
{
  const d = 0.35;
  const support = 1.5 * MONK_W;               // less than legs (2.5 W) -> platform limits
  const j = jumpAnalysis(PAYLOADS.monk.mass, support, { pushDistance: d, legForceFactor: 2.5, maxRealJump: 10 });
  ok("platform-limited push = cargo reserve", approx(j.peakPush, support, 1e-12));
  ok("H = d * F / W (exact)", approx(j.jumpHeight, d * 1.5, 1e-9), String(j.jumpHeight));
  ok("platform-limited: not capped", j.capped === false);
}

// --- jump analysis: plenty of support -> legs limit, height capped ---
{
  const j = jumpAnalysis(PAYLOADS.monk.mass, 100 * MONK_W);
  ok("legs are the bottleneck when support is huge", j.limitedBy === "legs" && approx(j.peakPush, 2.5 * MONK_W, 1e-12));
  ok("huge support -> height capped at maxRealJump", j.capped === true && approx(j.jumpHeight, 0.6, 1e-12));
}

// --- regression: the platform's own weight must not count as jumper support ---
{
  const leaf = mapleLeaf();
  const big = 100 * leaf.weight;               // a heavy raft: own weight is large
  const sup = supportFromWeight(big, 0.5, leaf.densityEff);
  const j = jumpAnalysis(PAYLOADS.monk.mass, sup.cargoReserve);
  ok("own weight excluded: cargo (not total) sets monk capacity", approx(j.maxPush, sup.cargoReserve, 1e-12) && j.maxPush < sup.totalSupport);
}

// --- contact-angle factor: 0 removes surface tension, so more leaves are needed ---
{
  const leaf = mapleLeaf();
  const s0 = platformSupport(leaf, 0);
  ok("tension factor 0 -> no surface-tension term", s0.surfaceTension === 0);
  ok("tension factor 0 -> leaf still has buoyancy reserve", s0.cargoReserve > 0 && s0.buoyReserve > 0);
  const full = leavesForPayload(PAYLOADS.monk.mass, { leaf, mode: "independent", tensionFactor: 1 });
  const half = leavesForPayload(PAYLOADS.monk.mass, { leaf, mode: "independent", tensionFactor: 0.5 });
  ok("halving tension roughly needs more leaves", half.count > full.count, `full=${full.count} half=${half.count}`);
}

// --- deep ice buoyancy reserve equals (rho_w - rho_i)*g*A*t exactly (full submersion) ---
{
  const A = 1, t = 0.2;
  const sd = platformSupport(iceSlab({ area: A, thickness: t, shape: "square" }));
  const exact = (RHO_WATER - RHO_ICE) * G * A * t;
  ok("deep ice buoy reserve = (rho_w-rho_i) g A t", approx(sd.buoyReserve, exact, 1e-9), `${sd.buoyReserve} vs ${exact}`);
}

// --- ice area solver really carries the payload ---
{
  const r = iceAreaForPayload(PAYLOADS.monk.mass, { thickness: 0.002, shape: "square" });
  const check = platformSupport(iceSlab({ area: r.area, thickness: 0.002, shape: "square" })).cargoReserve;
  ok("ice area solution carries monk (within 0.5%)", Math.abs(check - MONK_W) / MONK_W < 0.005, `${check} vs ${MONK_W}`);
}

// --- lily pad carries far more than a maple leaf ---
{
  const pad = platformSupport(lilyPad()).cargoReserve;
  const leaf = platformSupport(mapleLeaf()).cargoReserve;
  ok("lily pad >> maple leaf per unit", pad > leaf * 5, `pad=${pad.toFixed(3)} leaf=${leaf.toFixed(4)}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
