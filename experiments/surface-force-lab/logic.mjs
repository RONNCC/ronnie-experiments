/**
 * surface-force-lab — pure physics, no DOM.
 *
 * WHAT THIS MODELS
 * ----------------
 * An object resting on the surface of *still* water is held up by two
 * independent mechanisms:
 *
 *   1. SURFACE TENSION. A thin object that does not break the surface is
 *      partly suspended by the water film along its wetted contact line.
 *      The maximum vertical pull the film can supply is
 *
 *          F_surface = sigma * P
 *
 *      where sigma is the surface tension of water (~0.0728 N/m at 20 C)
 *      and P is the wetted perimeter. This is why a water strider can walk
 *      on water and why a dry maple leaf "sits" on the surface instead of
 *      slicing through: it is light enough that the rim of water film can
 *      hold it. Surface tension scales with PERIMETER, not area.
 *
 *   2. BUOYANCY (Archimedes). Any object that is actually submerged
 *      displaces its own weight in water at equilibrium. The extra upward
 *      force available *before the object sinks* equals the buoyancy of the
 *      remaining volume it could still submerge:
 *
 *          F_buoy_reserve = (rho_water / rho_eff - 1) * W_object
 *
 *      rho_eff is the object's EFFECTIVE density (mass / geometric volume).
 *      If rho_eff < rho_water the object floats high and has positive
 *      reserve; if rho_eff > rho_water it sinks (negative reserve). A real
 *      maple leaf floats not because cellulose is light but because it traps
 *      air, so its effective density is well below water. We expose rho_eff
 *      ("floatiness / trapped air") as a parameter.
 *
 * The total force the water can push back through the platform is
 *
 *          F_total = W_object + F_surface + F_buoy_reserve
 *
 * and the cargo it can additionally carry is
 *
 *          F_cargo = F_surface + F_buoy_reserve
 *
 * JUMPING OFF A LEAF. By Newton's third law, when something pushes down on
 * the platform, the water pushes back up with at most F_total (the platform
 * cannot transmit more force than the water can hold it with). If F_total is
 * less than the jumper's weight, the platform yields, the reaction collapses
 * to ~0, and the jumper gets no launch. If F_total exceeds the weight, the
 * spare force (F_total - W) is what accelerates the jumper upward.
 *
 * CLUSTERED VS INDEPENDENT LEAVES. Surface tension only acts on the *outer*
 * perimeter of a contact patch. Spread leaves each keep their own rim
 * (independent mode -> linear support). Packed into a raft they share rims,
 * so only the outer edge supplies surface tension while buoyancy still adds
 * with the number of leaves (raft mode -> fewer leaves' worth of tension).
 * Hence a raft made of N leaves generally needs MORE leaves than N spread
 * leaves to carry the same load. This is the headline non-obvious result.
 *
 * Everything here is deterministic and covered by logic.test.mjs.
 */

export const G = 9.81; // m/s^2
export const RHO_WATER = 1000; // kg/m^3
export const RHO_ICE = 917; // kg/m^3
export const SIGMA_WATER = 0.0728; // N/m, 20 C

/* ------------------------------------------------------------------ *
 * Geometry helpers
 * ------------------------------------------------------------------ */

/** Area of an ellipse with semi-axes a, b (metres). */
export function ellipseArea(a, b) {
  return Math.PI * a * b;
}

/**
 * Perimeter of an ellipse via Ramanujan's second approximation.
 * Accurate to well under 0.1% for normal leaf-like aspect ratios.
 */
export function ellipsePerimeter(a, b) {
  const h = Math.pow((a - b) / (a + b), 2);
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

/* ------------------------------------------------------------------ *
 * Core force model
 * ------------------------------------------------------------------ */

/**
 * Break down the support the water can give an object resting on its surface.
 *
 * @param {number} weight        object weight in newtons (mass * G)
 * @param {number} perimeter     wetted perimeter in metres
 * @param {number} densityEff    effective density in kg/m^3
 * @param {number} tensionFactor fraction of the ideal sigma*P that is effective, 0..1.
 *        1 = contact angle ~0 (the ideal upper bound). Real waxy leaves are
 *        below 1 because the water film does not pull straight up at the rim.
 * @returns support breakdown in newtons
 */
export function supportFromWeight(weight, perimeter, densityEff, tensionFactor = 1) {
  const tf = Math.min(1, Math.max(0, tensionFactor));
  const surfaceTension = tf * SIGMA_WATER * perimeter;
  const buoyReserve = (RHO_WATER / densityEff - 1) * weight;
  const cargoReserve = surfaceTension + buoyReserve; // extra load before sink
  const totalSupport = weight + cargoReserve; // max upward force water gives
  return {
    surfaceTension,
    buoyReserve,
    ownWeight: weight,
    cargoReserve,
    totalSupport,
  };
}

/* ------------------------------------------------------------------ *
 * Platform factories
 * ------------------------------------------------------------------ */

/**
 * A maple leaf modelled as a thin elliptical plate.
 * @param {object} o
 *   a,b        semi-axes in metres (default 3.5 cm x 2.5 cm)
 *   thickness  in metres (default 0.1 mm)
 *   densityEff effective density kg/m^3 (default 300 = floats, traps air)
 */
export function mapleLeaf({
  a = 0.035,
  b = 0.025,
  thickness = 1.0e-4,
  densityEff = 300,
} = {}) {
  const area = ellipseArea(a, b);
  const perimeter = ellipsePerimeter(a, b);
  const volume = area * thickness;
  const mass = densityEff * volume;
  return {
    kind: "maple-leaf",
    label: "Maple leaf",
    a,
    b,
    thickness,
    densityEff,
    area,
    perimeter,
    volume,
    mass,
    weight: mass * G,
  };
}

/**
 * A lily pad (large floating leaf) modelled as a thin ellipse.
 */
export function lilyPad({
  a = 0.15,
  b = 0.12,
  thickness = 2.0e-4,
  densityEff = 250,
} = {}) {
  const area = ellipseArea(a, b);
  const perimeter = ellipsePerimeter(a, b);
  const volume = area * thickness;
  const mass = densityEff * volume;
  return {
    kind: "lily-pad",
    label: "Lily pad",
    a,
    b,
    thickness,
    densityEff,
    area,
    perimeter,
    volume,
    mass,
    weight: mass * G,
  };
}

/**
 * A slab of ice floating on water.
 * @param {object} o
 *   area       footprint in m^2 (default 1 m^2)
 *   thickness  in metres (thin ice ~0.002, deep ice ~0.2)
 *   shape      'square' | 'circle' (affects perimeter for surface tension)
 */
export function iceSlab({ area = 1, thickness = 0.002, shape = "square" } = {}) {
  const perimeter =
    shape === "circle" ? 2 * Math.sqrt(Math.PI * area) : 4 * Math.sqrt(area);
  const mass = RHO_ICE * area * thickness;
  return {
    kind: "ice",
    label: `Ice slab (${thickness * 1000} mm)`,
    area,
    thickness,
    shape,
    densityEff: RHO_ICE,
    perimeter,
    volume: area * thickness,
    mass,
    weight: mass * G,
  };
}

/* ------------------------------------------------------------------ *
 * Counting platforms needed for a payload
 * ------------------------------------------------------------------ */

/**
 * Support breakdown for a platform instance (single object).
 */
export function platformSupport(platform, tensionFactor = 1) {
  return supportFromWeight(platform.weight, platform.perimeter, platform.densityEff, tensionFactor);
}

/**
 * Leaves required to carry `payloadMass` kg.
 *
 * mode 'independent': leaves spread apart, each keeps its own surface-tension
 *   rim, so support adds linearly: N = ceil(payloadWeight / cargoReserveLeaf).
 *
 * mode 'raft': leaves packed into one contact patch. Only the outer rim
 *   supplies surface tension while buoyancy reserves still add with N, so we
 *   solve for the smallest integer N with support(N) >= payloadWeight.
 */
export function leavesForPayload(payloadMass, { leaf = mapleLeaf(), mode = "raft", tensionFactor = 1 } = {}) {
  const payloadWeight = payloadMass * G;
  const one = platformSupport(leaf, tensionFactor);
  if (mode === "independent") {
    const needed = one.cargoReserve > 0 ? payloadWeight / one.cargoReserve : Infinity;
    const n = Math.ceil(needed);
    return {
      mode,
      count: n,
      feasible: one.cargoReserve > 0 && Number.isFinite(n),
      supportUsed: one.cargoReserve > 0 && Number.isFinite(n) ? payloadWeight : 0,
    };
  }
  // raft mode: binary-ish search on N
  if (one.cargoReserve <= 0) {
    return { mode, count: Infinity, feasible: false, supportUsed: 0 };
  }
  let lo = 1;
  let hi = 4;
  // grow hi until feasible
  const reserveAt = (n) => {
    const totalMass = n * leaf.mass;
    const totalWeight = totalMass * G;
    const outerArea = n * leaf.area;
    const outerPerimeter =
      leaf.kind === "ice"
        ? 4 * Math.sqrt(outerArea)
        : 2 * Math.sqrt(Math.PI * outerArea);
    return supportFromWeight(totalWeight, outerPerimeter, leaf.densityEff, tensionFactor).cargoReserve;
  };
  while (!Number.isFinite(reserveAt(hi)) || reserveAt(hi) < payloadWeight) {
    hi *= 2;
    if (hi > 1e15) break;
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (reserveAt(mid) >= payloadWeight) hi = mid;
    else lo = mid + 1;
  }
  const n = lo;
  const ok = reserveAt(n) >= payloadWeight;
  return {
    mode,
    count: ok ? n : Infinity,
    feasible: ok,
    supportUsed: ok ? payloadWeight : 0,
  };
}

/**
 * Area of ice (given thickness) required to carry `payloadMass` kg.
 * Solves cargoReserve(area) = payloadWeight for area.
 */
export function iceAreaForPayload(payloadMass, { thickness = 0.002, shape = "square", tensionFactor = 1 } = {}) {
  const payloadWeight = payloadMass * G;
  // reserve(area) = sigma*P(area) + (rho_w/rho_i - 1)*W(area)
  //   P = 4*sqrt(area) (square) or 2*sqrt(pi*area) (circle)
  //   W = rho_i * area * thickness * G
  const f = (area) => {
    const p = shape === "circle" ? 2 * Math.sqrt(Math.PI * area) : 4 * Math.sqrt(area);
    const w = RHO_ICE * area * thickness * G;
    return supportFromWeight(w, p, RHO_ICE, tensionFactor).cargoReserve;
  };
  // monotonic increasing in area, so bisection works.
  let lo = 0;
  let hi = 1e6;
  while (f(hi) < payloadWeight) {
    hi *= 2;
    if (hi > 1e12) break;
  }
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < payloadWeight) lo = mid;
    else hi = mid;
  }
  const area = (lo + hi) / 2;
  return {
    thickness,
    shape,
    area,
    feasible: f(area) >= payloadWeight * 0.999,
    supportUsed: f(area),
  };
}

/* ------------------------------------------------------------------ *
 * Jump analysis
 * ------------------------------------------------------------------ */

/**
 * Model a jumper (default a monk) pushing off a platform.
 *
 * The key quantity is the PEAK PUSH: the largest force the jumper can put
 * through the platform. It is limited by two things, whichever is smaller:
 *   - what the jumper's legs can produce (legForceFactor * W, an assumption), and
 *   - what the water can hold the platform with (totalSupport). Above that the
 *     platform gives way and the push collapses.
 *
 * Launch physics with a constant push F over leg extension d:
 *   the body rises d during the push, then leaves with KE = (F - W) * d and
 *   rises (F - W) * d / W more. Total rise above standing: H = d * F / W.
 *
 * The water's maximum upward force on the platform is F_total = own + cargo.
 * The platform's own weight already uses up part of that, so the force that
 * can reach the jumper is the CARGO RESERVE = F_total - own weight. That is
 * the correct limit, not F_total.
 *
 * @param {number} payloadMass kg of the jumper
 * @param {number} cargoReserve N, max push the platform can pass to the water
 *        before sinking (= cargoReserve from platformSupport / supportFromWeight)
 * @param {object} opts
 *   pushDistance     leg extension during push-off (m, default 0.35)
 *   legForceFactor   peak leg force as a multiple of body weight (default 2.5, assumption)
 *   maxRealJump      cap on illustrative height (m, default 0.6)
 */
export function jumpAnalysis(
  payloadMass,
  cargoReserve,
  { pushDistance = 0.35, legForceFactor = 2.5, maxRealJump = 0.6 } = {}
) {
  const W = payloadMass * G;
  const ratio = cargoReserve / W;
  const legForce = legForceFactor * W;
  const peakPush = Math.min(legForce, cargoReserve);
  const netPush = peakPush - W;
  const limitedBy = legForce <= cargoReserve ? "legs" : "platform";
  if (ratio < 1) {
    return {
      canStand: false,
      ratio,
      maxPush: cargoReserve,
      legForce,
      peakPush,
      netPush,
      limitedBy: "platform",
      jumpHeight: 0,
      capped: false,
      note:
        "Platform cannot even hold the jumper statically: it yields the instant " +
        "weight is applied, the water's reaction collapses toward zero, and the " +
        "jumper gets no launch. The most force the jumper can put on the water " +
        "is the platform's cargo reserve, which is less than their weight.",
    };
  }
  let h = (pushDistance * peakPush) / W;
  const capped = h > maxRealJump;
  if (capped) h = maxRealJump;
  return {
    canStand: true,
    ratio,
    maxPush: cargoReserve,
    legForce,
    peakPush,
    netPush,
    limitedBy,
    jumpHeight: h,
    capped,
    note: capped
      ? "Water support is more than enough. The launch is limited by human leg power, " +
        "not the platform. Height capped at a realistic standing-jump value."
      : limitedBy === "platform"
        ? "The platform is the bottleneck: the jumper can push no harder than the " +
          "cargo reserve. Height = d * F / W with F = that cargo reserve."
        : "Legs are the bottleneck. Height = d * F / W with F = the leg push.",
  };
}

/* ------------------------------------------------------------------ *
 * Payload presets (kg)
 * ------------------------------------------------------------------ */

export const PAYLOADS = {
  "water-strider": { label: "Water strider", mass: 1.5e-5 },
  "maple-seed": { label: "Maple seed", mass: 0.0001 },
  "housefly": { label: "Housefly", mass: 0.000012 },
  frog: { label: "Frog", mass: 0.02 },
  duck: { label: "Mallard duck", mass: 1.1 },
  cat: { label: "Cat", mass: 4.5 },
  monk: { label: "Monk (human)", mass: 70 },
  horse: { label: "Horse", mass: 500 },
  car: { label: "Car", mass: 1500 },
  lander: { label: "Space lander", mass: 1000 },
  starship: { label: "Starship", mass: 1.2e5 },
};
