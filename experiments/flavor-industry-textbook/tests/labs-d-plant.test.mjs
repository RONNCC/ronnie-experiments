import test from "node:test";
import assert from "node:assert/strict";
import scheduler, { BATCHES, DEFAULT_RULES, transition, changeoverSteps, changeoverMinutes, bestSequence, capacityUsed } from "../labs/d-plant.mjs";

const b = (id) => BATCHES.find((x) => x.id === id);
const almond = b("almond-paste");
const pistachio = b("pistachio-paste");
const vanilla = b("vanilla-syrup");
const hazelnutSyrup = b("hazelnut-syrup");
const sugarFree = b("sugar-free-syrup");
const puree = b("fruit-puree");
const R = DEFAULT_RULES;

function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]));
}

test("lab imports without a DOM", () => {
  assert.equal(scheduler.id, "d-scheduler");
  assert.equal(typeof scheduler.mount, "function");
  assert.equal(BATCHES.length, 6);
});

test("nut to non nut needs a wet clean, non nut to nut does not", () => {
  assert.equal(transition(almond, vanilla).minutes, R.wetCleanMin);
  assert.match(transition(almond, vanilla).reason, /wet clean/i);
  assert.equal(transition(vanilla, almond).minutes, R.familyChangeMin);
  assert.equal(transition(puree, pistachio).minutes, R.familyChangeMin);
});

test("nut to nut keeps the allergen and only changes flavor", () => {
  assert.equal(transition(almond, pistachio).minutes, R.flavorChangeMin);
});

test("sugar to sugar free adds a rinse; the reverse does not", () => {
  assert.equal(transition(vanilla, sugarFree).minutes, R.flavorChangeMin + R.sugarFreeRinseMin);
  assert.equal(transition(sugarFree, vanilla).minutes, R.flavorChangeMin);
  assert.equal(transition(vanilla, hazelnutSyrup).minutes, R.flavorChangeMin);
});

test("wet clean subsumes the other changeover steps", () => {
  assert.equal(transition(almond, sugarFree).minutes, R.wetCleanMin);
  assert.equal(transition(almond, puree, { ...R, wetCleanMin: 10 }).minutes, R.familyChangeMin);
});

test("same product back to back costs nothing", () => {
  assert.equal(transition(vanilla, vanilla).minutes, 0);
});

test("empty and single batch weeks", () => {
  assert.equal(changeoverMinutes([]), 0);
  assert.deepEqual(changeoverSteps([]), []);
  assert.equal(changeoverMinutes([vanilla]), 0);
  assert.equal(changeoverMinutes([almond]), 0);
});

test("all nut week: only the flavor change counts, no clean after the last batch", () => {
  assert.equal(changeoverMinutes([almond, pistachio]), R.flavorChangeMin);
  assert.equal(changeoverSteps([almond, pistachio]).length, 1);
  assert.equal(bestSequence([almond, pistachio]).minutes, R.flavorChangeMin);
});

test("changeoverMinutes is the sum of its steps for the default week", () => {
  const week = [almond, vanilla, pistachio, hazelnutSyrup, puree, sugarFree];
  assert.equal(changeoverMinutes(week), 240 + 90 + 240 + 90 + 90); // 12.5 h
});

test("bestSequence is exact: no order of the six batches beats it", () => {
  const week = [almond, vanilla, pistachio, hazelnutSyrup, puree, sugarFree];
  const best = bestSequence(week);
  const brute = Math.min(...permutations(week).map((p) => changeoverMinutes(p)));
  assert.equal(best.exact, true);
  assert.equal(best.minutes, brute);
  assert.equal(changeoverMinutes(best.sequence), best.minutes);
  assert.equal(best.sequence.length, week.length);
  assert.equal(new Set(best.sequence).size, week.length);
  assert.ok(best.minutes < changeoverMinutes(week));
});

test("bestSequence handles empty input and one batch", () => {
  assert.deepEqual(bestSequence([]), { sequence: [], minutes: 0, exact: true });
  assert.equal(bestSequence([puree]).minutes, 0);
  assert.equal(bestSequence([almond]).minutes, 0);
});

test("allergen last is optimal: no wet clean, and nuts first or in the middle always cost more", () => {
  const week = [almond, vanilla, puree];
  const best = bestSequence(week);
  assert.equal(best.minutes, R.familyChangeMin * 2);
  assert.equal(best.sequence[best.sequence.length - 1], almond);
  assert.equal(changeoverMinutes([almond, vanilla, puree]), R.wetCleanMin + R.familyChangeMin);
  assert.equal(changeoverMinutes([vanilla, almond, puree]), R.familyChangeMin + R.wetCleanMin);
  assert.ok(changeoverMinutes([vanilla, puree, almond]) < changeoverMinutes([almond, vanilla, puree]));
});

test("default week: best order is 4.5 h, ends on both nut pastes, and has no wet clean", () => {
  const week = [almond, vanilla, pistachio, hazelnutSyrup, puree, sugarFree];
  const best = bestSequence(week);
  assert.equal(best.minutes, 270);
  assert.deepEqual(best.sequence.slice(-2).map((x) => x.id).sort(), ["almond-paste", "pistachio-paste"]);
  assert.ok(changeoverSteps(best.sequence).every((s) => s.minutes < R.wetCleanMin));
  // the lesson quotes these: 12.5 h scattered, 4.5 h best, ceilings 76 vs 212 SKUs
  const ceiling = (min) => capacityUsed({ skuCount: 40, runHoursPerWeek: 40, avgChangeoverMinutes: min / 6, availableHoursPerWeek: 80 }).skuCeiling;
  assert.equal(changeoverMinutes(week), 750);
  assert.equal(ceiling(750), 76);
  assert.equal(ceiling(best.minutes), 212);
});

test("bestSequence keeps input order on ties", () => {
  const a = { id: "a", name: "A", family: "syrup", allergens: [], sugarState: null };
  const c = { id: "c", name: "C", family: "syrup", allergens: [], sugarState: null };
  assert.deepEqual(bestSequence([a, c]).sequence.map((x) => x.id), ["a", "c"]);
});

test("above eight batches the answer is a flagged heuristic that still orders every batch", () => {
  const many = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, name: `S${i}`, family: i % 2 ? "syrup" : "puree", allergens: i < 3 ? ["tree nut"] : [], sugarState: null }));
  const r = bestSequence(many);
  assert.equal(r.exact, false);
  assert.equal(new Set(r.sequence).size, 9);
  assert.equal(changeoverMinutes(r.sequence), r.minutes);
});

test("invalid batches and rules are rejected", () => {
  assert.throws(() => changeoverMinutes([{ id: "x", family: "nut" }, vanilla]), TypeError);
  assert.throws(() => changeoverMinutes([almond, vanilla], { ...R, wetCleanMin: -1 }), RangeError);
});

test("capacityUsed: more SKUs means more batches, more changeover, less free time", () => {
  const base = { cycleWeeks: 4, runHoursPerWeek: 40, avgChangeoverMinutes: 120, availableHoursPerWeek: 80 };
  const few = capacityUsed({ ...base, skuCount: 20 });
  const many = capacityUsed({ ...base, skuCount: 80 });
  assert.equal(few.batchesPerWeek, 5);
  assert.equal(few.changeoverHours, 10);
  assert.equal(few.usedHours, 50);
  assert.equal(few.utilization, 50 / 80);
  assert.equal(few.overCapacity, false);
  assert.equal(many.batchesPerWeek, 20);
  assert.equal(many.usedHours, 80);
  assert.equal(many.overCapacity, false);
  assert.equal(capacityUsed({ ...base, skuCount: 84 }).overCapacity, true);
  assert.ok(many.changeoverShare > few.changeoverShare);
});

test("capacityUsed finds the SKU ceiling and handles zero cases", () => {
  const base = { cycleWeeks: 4, runHoursPerWeek: 40, avgChangeoverMinutes: 120, availableHoursPerWeek: 80 };
  assert.equal(capacityUsed({ ...base, skuCount: 1 }).skuCeiling, 80);
  assert.equal(capacityUsed({ ...base, skuCount: 0 }).batchesPerWeek, 0);
  assert.equal(capacityUsed({ ...base, skuCount: 10, avgChangeoverMinutes: 0 }).skuCeiling, null);
  assert.equal(capacityUsed({ ...base, skuCount: 10, runHoursPerWeek: 100 }).skuCeiling, 0);
  assert.throws(() => capacityUsed({ ...base, skuCount: 10, availableHoursPerWeek: 0 }), RangeError);
  assert.throws(() => capacityUsed({ ...base, skuCount: -1 }), RangeError);
});
