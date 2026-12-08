// Chapter D lab: production scheduler. Order a week's batches, count changeover time,
// then watch more SKUs eat the week. All times are Illustrative teaching numbers.
// Pure functions first (Node-testable), UI after. No DOM access at import time.

/** Illustrative changeover rules, in minutes. */
export const DEFAULT_RULES = {
  wetCleanMin: 240,       // full wet clean with allergen swab verification
  familyChangeMin: 90,    // nut line to syrup line, syrup to puree, and so on
  flavorChangeMin: 30,    // same family, new flavor: flush and inspect
  sugarFreeRinseMin: 60,  // sugar syrup to sugar free syrup: extra rinse so the claim holds
};

/** Illustrative batch library. Allergens use FALCPA categories: the plant treats all tree nuts as one group. */
export const BATCHES = [
  { id: "almond-paste", name: "Almond paste", family: "nut", allergens: ["tree nut"], sugarState: null },
  { id: "pistachio-paste", name: "Pistachio paste", family: "nut", allergens: ["tree nut"], sugarState: null },
  { id: "vanilla-syrup", name: "Vanilla syrup", family: "syrup", allergens: [], sugarState: "sugar" },
  { id: "hazelnut-syrup", name: "Hazelnut syrup (flavor only, no nut)", family: "syrup", allergens: [], sugarState: "sugar" },
  { id: "sugar-free-syrup", name: "Sugar free syrup", family: "syrup", allergens: [], sugarState: "free" },
  { id: "fruit-puree", name: "Fruit puree", family: "puree", allergens: [], sugarState: null },
];

function checkBatch(b) {
  if (!b || typeof b.id !== "string" || typeof b.family !== "string" || !Array.isArray(b.allergens)) {
    throw new TypeError("Each batch needs id, family and an allergens array");
  }
}

function checkRules(rules) {
  for (const k of ["wetCleanMin", "familyChangeMin", "flavorChangeMin", "sugarFreeRinseMin"]) {
    if (typeof rules[k] !== "number" || !Number.isFinite(rules[k]) || rules[k] < 0) {
      throw new RangeError(`rules.${k} must be a number of 0 or more`);
    }
  }
}

/**
 * Minutes to switch the line from one batch to the next, and why.
 * Dropping an allergen (nut to non nut) forces a full wet clean; going the other way does not.
 */
export function transition(from, to, rules = DEFAULT_RULES) {
  checkBatch(from); checkBatch(to); checkRules(rules);
  if (from.id === to.id) return { minutes: 0, reason: "Same product, the run continues" };
  const familyChange = from.family !== to.family;
  const base = familyChange ? rules.familyChangeMin : rules.flavorChangeMin;
  const dropped = from.allergens.filter((a) => !to.allergens.includes(a));
  if (dropped.length) {
    // a wet clean replaces the lesser steps, so it never costs less than them
    return { minutes: Math.max(rules.wetCleanMin, base), reason: `Full wet clean: ${dropped.join(", ")} must not reach the next batch` };
  }
  const rinse = from.sugarState === "sugar" && to.sugarState === "free";
  const minutes = base + (rinse ? rules.sugarFreeRinseMin : 0);
  const reason = (familyChange ? "Change of product family" : "Flavor change, flush and inspect") + (rinse ? ", plus sugar free rinse" : "");
  return { minutes, reason };
}

/**
 * Every changeover step between consecutive batches. The full sanitation after the last batch happens
 * whatever the order, so it is not counted: only the order of the batches changes the total.
 */
export function changeoverSteps(sequence, rules = DEFAULT_RULES) {
  const steps = [];
  for (let i = 0; i < sequence.length - 1; i++) {
    steps.push({ from: sequence[i], to: sequence[i + 1], ...transition(sequence[i], sequence[i + 1], rules) });
  }
  return steps;
}

/** Total changeover minutes for batches run in the given order. */
export function changeoverMinutes(sequence, rules = DEFAULT_RULES) {
  return changeoverSteps(sequence, rules).reduce((sum, s) => sum + s.minutes, 0);
}

/**
 * Lowest changeover order. Exact (tries every order, pruned) for 8 batches or fewer;
 * above that a nearest neighbour heuristic, flagged with exact: false. Ties go to the order found first,
 * trying batches in input order, so the answer is the same every run.
 */
export function bestSequence(batches, rules = DEFAULT_RULES) {
  const n = batches.length;
  if (n === 0) return { sequence: [], minutes: 0, exact: true };
  const cost = batches.map((a) => batches.map((b) => transition(a, b, rules).minutes));

  if (n <= 8) {
    let best = Infinity;
    let bestOrder = [];
    const used = new Array(n).fill(false);
    const order = [];
    const walk = (total) => {
      if (total >= best) return;
      if (order.length === n) {
        best = total; bestOrder = [...order];
        return;
      }
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        used[i] = true; order.push(i);
        walk(order.length === 1 ? 0 : total + cost[order[order.length - 2]][i]);
        order.pop(); used[i] = false;
      }
    };
    walk(0);
    return { sequence: bestOrder.map((i) => batches[i]), minutes: best, exact: true };
  }

  let best = Infinity;
  let bestOrder = [];
  for (let start = 0; start < n; start++) {
    const left = new Set(batches.keys()); left.delete(start);
    const order = [start];
    let total = 0;
    while (left.size) {
      let next = -1;
      for (const j of left) if (next < 0 || cost[order[order.length - 1]][j] < cost[order[order.length - 1]][next]) next = j;
      total += cost[order[order.length - 1]][next];
      order.push(next); left.delete(next);
    }
    if (total < best) { best = total; bestOrder = order; }
  }
  return { sequence: bestOrder.map((i) => batches[i]), minutes: best, exact: false };
}

/**
 * How much of a week one line uses. Total run time is fixed; more SKUs means more batches per week
 * (each SKU is made once per cycle), and each batch brings one changeover.
 */
export function capacityUsed({ skuCount, cycleWeeks = 4, runHoursPerWeek, avgChangeoverMinutes, availableHoursPerWeek }) {
  const nums = { skuCount, cycleWeeks, runHoursPerWeek, avgChangeoverMinutes, availableHoursPerWeek };
  for (const [k, v] of Object.entries(nums)) {
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) throw new RangeError(`${k} must be a number of 0 or more`);
  }
  if (cycleWeeks === 0 || availableHoursPerWeek === 0) throw new RangeError("cycleWeeks and availableHoursPerWeek must be above 0");
  const batchesPerWeek = Math.ceil(skuCount / cycleWeeks);
  const changeoverHours = (batchesPerWeek * avgChangeoverMinutes) / 60;
  const usedHours = runHoursPerWeek + changeoverHours;
  const avgHours = avgChangeoverMinutes / 60;
  const skuCeiling = avgHours === 0 ? null : Math.max(0, Math.floor((availableHoursPerWeek - runHoursPerWeek) / avgHours)) * cycleWeeks;
  return {
    batchesPerWeek,
    runHours: runHoursPerWeek,
    changeoverHours,
    usedHours,
    availableHours: availableHoursPerWeek,
    utilization: usedHours / availableHoursPerWeek,
    changeoverShare: usedHours === 0 ? 0 : changeoverHours / usedHours,
    overCapacity: usedHours > availableHoursPerWeek,
    skuCeiling,
  };
}

// ---------- UI ----------

function h(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}

const fmtHours = (min) => `${(min / 60).toFixed(1)} h`;

const RUN_HOURS = 40;       // Illustrative: run time one line needs per week
const AVAILABLE_HOURS = 80; // Illustrative: two shifts, five days

export default {
  id: "d-scheduler",
  title: "Schedule the week: order six batches and count the cleaning",
  blurb: "The order below mixes nuts and non nuts on purpose. Reorder it, or press best order, and see how much of the week goes to cleaning. Then add SKUs.",
  mount(root) {
    const start = ["almond-paste", "vanilla-syrup", "pistachio-paste", "hazelnut-syrup", "fruit-puree", "sugar-free-syrup"];
    const byId = new Map(BATCHES.map((b) => [b.id, b]));
    let seq = start.map((id) => byId.get(id));
    let skus = 40;
    let focus = null;

    const list = h("ol", { class: "lab-stack", "aria-label": "Run order" });
    const stepsOut = h("div", { class: "lab-out", "aria-live": "polite" });
    const capOut = h("div", { class: "lab-out", "aria-live": "polite" });
    const skuId = "d-sku-slider";
    const skuVal = h("span", { class: "small muted" });
    const skuInput = h("input", { id: skuId, type: "range", min: "8", max: "200", step: "4", value: String(skus),
      oninput: (e) => { skus = Number(e.target.value); renderCapacity(); } });

    function move(i, d) {
      const j = i + d;
      if (j < 0 || j >= seq.length) return;
      [seq[i], seq[j]] = [seq[j], seq[i]];
      focus = `${seq[j].id}:${d < 0 ? "up" : "down"}`;
      render();
    }

    function render() {
      list.replaceChildren(...seq.map((b, i) => h("li", { class: "node" + (b.allergens.length ? " is-on" : "") },
        h("span", { text: `${i + 1}. ${b.name} ` }),
        b.allergens.length ? h("span", { class: "chip is-on", text: "Contains tree nut" }) : null,
        " ",
        h("button", { type: "button", class: "btn", "data-key": `${b.id}:up`, "aria-label": `Move ${b.name} earlier`, text: "Earlier", ...(i === 0 ? { disabled: "" } : {}), onclick: () => move(i, -1) }),
        " ",
        h("button", { type: "button", class: "btn", "data-key": `${b.id}:down`, "aria-label": `Move ${b.name} later`, text: "Later", ...(i === seq.length - 1 ? { disabled: "" } : {}), onclick: () => move(i, 1) }),
      )));
      if (focus) {
        const el = list.querySelector(`[data-key="${focus}"]`) ?? list.querySelector(`[data-key="${focus.split(":")[0]}:${focus.endsWith("up") ? "down" : "up"}"]`);
        el?.focus();
        focus = null;
      }

      const steps = changeoverSteps(seq);
      const total = steps.reduce((s, x) => s + x.minutes, 0);
      const best = bestSequence(seq);
      const saved = total - best.minutes;
      stepsOut.replaceChildren(
        h("div", { class: "grid-3" },
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Your order, changeover" }), h("span", { class: "stat-value", text: fmtHours(total) })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Best order, changeover" }), h("span", { class: "stat-value", text: fmtHours(best.minutes) })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Hours you could win back" }), h("span", { class: "stat-value", text: fmtHours(saved) }))),
        h("div", { class: "table-wrap", role: "region", "aria-label": "Changeover steps", tabindex: "0" },
          h("table", { class: "table" },
            h("thead", {}, h("tr", {}, h("th", { scope: "col", text: "From" }), h("th", { scope: "col", text: "To" }), h("th", { scope: "col", text: "Minutes" }), h("th", { scope: "col", text: "Why" }))),
            h("tbody", {}, steps.length
              ? steps.map((s) => h("tr", {}, h("td", { text: s.from.name }), h("td", { text: s.to.name }), h("td", { text: String(s.minutes) }), h("td", { text: s.reason })))
              : h("tr", {}, h("td", { colspan: "4", text: "No changeovers: a single clean batch needs none." }))))),
        h("p", { class: "small" }, h("span", { class: "tag-ill", text: "Illustrative" }), ` Wet clean ${DEFAULT_RULES.wetCleanMin} min, family change ${DEFAULT_RULES.familyChangeMin}, flavor change ${DEFAULT_RULES.flavorChangeMin}, sugar free rinse ${DEFAULT_RULES.sugarFreeRinseMin}. Nut to non nut forces the wet clean. Non nut to nut does not, so nut batches run last. The full sanitation after the last batch is the same for every order and is not counted. Real times depend on equipment and the validated cleaning procedure.`),
      );
      renderCapacity();
    }

    function renderCapacity() {
      const total = changeoverMinutes(seq);
      const avg = seq.length ? total / seq.length : 0;
      const c = capacityUsed({ skuCount: skus, runHoursPerWeek: RUN_HOURS, avgChangeoverMinutes: avg, availableHoursPerWeek: AVAILABLE_HOURS });
      skuVal.textContent = ` ${skus} SKUs`;
      const pct = (v) => `${Math.min(100, (v / c.availableHours) * 100).toFixed(0)}%`;
      const bar = (label, hours, text) => h("div", { class: "lab-row" },
        h("span", { class: "stat-label", text: label }),
        h("div", { class: "bar-track", role: "img", "aria-label": `${label}: ${text}` }, h("div", { class: "bar-fill", style: `width: ${pct(hours)}` })),
        h("span", { class: "small", text }));
      capOut.replaceChildren(
        bar("Running product", c.runHours, `${c.runHours.toFixed(0)} h of ${c.availableHours} h`),
        bar("Changeover", c.changeoverHours, `${c.changeoverHours.toFixed(1)} h across ${c.batchesPerWeek} batches`),
        bar("Week used", c.usedHours, `${c.usedHours.toFixed(1)} h, ${(c.utilization * 100).toFixed(0)}% of the week`),
        h("p", { class: c.overCapacity ? "note" : "small" }, c.overCapacity
          ? `Over capacity: the line needs ${c.usedHours.toFixed(1)} h and has ${c.availableHours} h. With this order's average changeover the line tops out near ${c.skuCeiling} SKUs.`
          : `Cleaning takes ${(c.changeoverShare * 100).toFixed(0)}% of used time. The line tops out near ${c.skuCeiling} SKUs with this order's average changeover.`),
        h("p", { class: "small" }, h("span", { class: "tag-ill", text: "Illustrative" }), ` One line, ${RUN_HOURS} h of run time a week, ${AVAILABLE_HOURS} h available, every SKU made once every 4 weeks. Average changeover per batch is the total above divided by its batches.`),
      );
    }

    root.append(
      h("div", { class: "lab-stack" },
        h("p", { class: "small muted", text: "This week's batches in run order. Highlighted batches carry an allergen." }),
        list,
        h("div", { class: "lab-row" },
          h("button", { type: "button", class: "btn btn-primary", text: "Best order", onclick: () => { seq = [...bestSequence(seq).sequence]; render(); } }),
          h("button", { type: "button", class: "btn", text: "Reset order", onclick: () => { seq = start.map((id) => byId.get(id)); render(); } }))),
      stepsOut,
      h("div", { class: "lab-controls" },
        h("div", { class: "field" }, h("label", { for: skuId, text: "SKUs this line carries" }), skuInput, skuVal)),
      capOut,
    );
    render();
  },
};
