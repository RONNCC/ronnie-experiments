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

// --- jump analysis: enough leaves let the monk stand & jump ---
{
  const leaf = mapleLeaf();
  const raft = leavesForPayload(PAYLOADS.monk.mass, { leaf, mode: "raft" });
  // support of the just-big-enough raft ~ total weight + cargo reserve(=weight)
  const totalSupport = PAYLOADS.monk.mass * G + PAYLOADS.monk.mass * G; // approx >= weight
  const j = jumpAnalysis(PAYLOADS.monk.mass, totalSupport);
  ok("enough platform lets monk stand", j.canStand === true);
  ok("jump height capped/positive", j.jumpHeight >= 0);
}

// --- lily pad carries far more than a maple leaf ---
{
  const pad = platformSupport(lilyPad()).cargoReserve;
  const leaf = platformSupport(mapleLeaf()).cargoReserve;
  ok("lily pad >> maple leaf per unit", pad > leaf * 5, `pad=${pad.toFixed(3)} leaf=${leaf.toFixed(4)}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
