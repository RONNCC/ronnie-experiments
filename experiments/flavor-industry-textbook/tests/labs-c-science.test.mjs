import test from "node:test";
import assert from "node:assert/strict";
import labelIt, { labelFor, brixAfterDilution, drinkFromPumps, COMPONENTS, syrupLab } from "../labs/c-science.mjs";

const label = (ids, opts) => labelFor(ids, opts).label;

test("labs import without a DOM and carry lab ids", () => {
  assert.equal(labelIt.id, "c-label-it");
  assert.equal(syrupLab.id, "c-syrup-brix");
  assert.equal(typeof labelIt.mount, "function");
  assert.equal(COMPONENTS.length, 5);
});

test("empty selection returns no label and no rule", () => {
  const r = labelFor([]);
  assert.equal(r.label, null);
  assert.equal(r.cite, null);
  assert.equal(r.kind, "none");
});

test("vanilla extract alone: standard by alcohol content", () => {
  assert.equal(label(["vanillaExtract"]), "Vanilla extract");
  assert.equal(labelFor(["vanillaExtract"]).cite, "21 CFR 169.175");
  assert.equal(label(["vanillaExtract"], { alcoholPct: 35 }), "Vanilla extract");
  assert.equal(label(["vanillaExtract"], { alcoholPct: 34.9 }), "Vanilla flavoring");
  assert.equal(labelFor(["vanillaExtract"], { alcoholPct: 0 }).cite, "21 CFR 169.177");
});

test("extract plus synthetic vanillin is the vanilla-vanillin standard, not artificial", () => {
  const strong = labelFor(["vanillaExtract", "syntheticVanillin"]);
  assert.match(strong.label, /^Vanilla-vanillin extract/);
  assert.match(strong.label, /artificial flavor/);
  assert.equal(strong.cite, "21 CFR 169.180");
  const weak = labelFor(["vanillaExtract", "syntheticVanillin"], { alcoholPct: 10 });
  assert.match(weak.label, /^Vanilla-vanillin flavoring/);
  assert.equal(weak.cite, "21 CFR 169.181");
});

test("extract plus other natural flavor loses the extract name and becomes WONF", () => {
  for (const extra of ["otherNatural", "naturalVanillin"]) {
    const r = labelFor(["vanillaExtract", extra]);
    assert.match(r.label, /WONF/);
    assert.equal(r.cite, "21 CFR 101.22(i)(1)(iii)");
  }
});

test("non vanilla natural flavors are only natural flavor", () => {
  assert.equal(label(["naturalVanillin"]), "Natural flavor");
  assert.equal(label(["otherNatural"]), "Natural flavor");
  assert.equal(label(["naturalVanillin", "otherNatural"]), "Natural flavor");
  assert.equal(labelFor(["naturalVanillin"]).cite, "21 CFR 101.22(a)(3)");
});

test("artificial parts: artificial alone, natural and artificial when mixed", () => {
  assert.equal(label(["syntheticVanillin"]), "Artificial vanilla flavor");
  assert.equal(label(["syntheticVanillin", "ethylVanillin"]), "Artificial vanilla flavor");
  assert.equal(label(["ethylVanillin"]), "Artificial vanilla flavor");
  assert.equal(label(["syntheticVanillin", "naturalVanillin"]), "Natural and artificial vanilla flavor");
  assert.equal(label(["vanillaExtract", "ethylVanillin"]), "Natural and artificial vanilla flavor");
  assert.equal(label(["vanillaExtract", "syntheticVanillin", "ethylVanillin"]), "Natural and artificial vanilla flavor");
  assert.equal(label(["vanillaExtract", "syntheticVanillin", "otherNatural"]), "Natural and artificial vanilla flavor");
});

test("order and duplicates do not matter; any iterable works", () => {
  assert.equal(label(["syntheticVanillin", "vanillaExtract", "vanillaExtract"]), label(["vanillaExtract", "syntheticVanillin"]));
  assert.equal(label(new Set(["vanillaExtract"])), "Vanilla extract");
});

test("unknown component or bad alcohol is rejected", () => {
  assert.throws(() => labelFor(["vanilla bean"]), RangeError);
  assert.throws(() => labelFor(["vanillaExtract"], { alcoholPct: 101 }), RangeError);
  assert.throws(() => labelFor(["vanillaExtract"], { alcoholPct: "35" }), RangeError);
});

test("every cited rule links to eCFR title 21", () => {
  const combos = [["vanillaExtract"], ["vanillaExtract", "syntheticVanillin"], ["vanillaExtract", "otherNatural"], ["naturalVanillin"], ["syntheticVanillin"], ["syntheticVanillin", "otherNatural"]];
  for (const c of combos) assert.match(labelFor(c).url, /^https:\/\/www\.ecfr\.gov\/current\/title-21\/section-(169|101)\./);
});

test("brixAfterDilution is a mass weighted average", () => {
  assert.equal(brixAfterDilution({ syrupGrams: 100, syrupBrix: 60, liquidGrams: 100 }), 30);
  assert.equal(brixAfterDilution({ syrupGrams: 0, syrupBrix: 65, liquidGrams: 200 }), 0);
  assert.equal(brixAfterDilution({ syrupGrams: 50, syrupBrix: 60, liquidGrams: 50, liquidBrix: 10 }), 35);
  assert.equal(brixAfterDilution({ syrupGrams: 10, syrupBrix: 65, liquidGrams: 0 }), 65);
});

test("brixAfterDilution rejects impossible inputs", () => {
  assert.throws(() => brixAfterDilution({ syrupGrams: 0, syrupBrix: 65, liquidGrams: 0 }), RangeError);
  assert.throws(() => brixAfterDilution({ syrupGrams: -1, syrupBrix: 65, liquidGrams: 10 }), RangeError);
  assert.throws(() => brixAfterDilution({ syrupGrams: 1, syrupBrix: 101, liquidGrams: 10 }), RangeError);
  assert.throws(() => brixAfterDilution({ syrupGrams: 1, syrupBrix: 65 }), RangeError);
});

test("drinkFromPumps keeps sugar per pump fixed, so weaker syrup means more syrup mass", () => {
  const strong = drinkFromPumps({ pumps: 2, syrupBrix: 70 });
  const weak = drinkFromPumps({ pumps: 2, syrupBrix: 50 });
  assert.equal(strong.sugarGrams, weak.sugarGrams);
  assert.ok(weak.syrupGrams > strong.syrupGrams);
  assert.equal(drinkFromPumps({ pumps: 0, syrupBrix: 65 }).brix, 0);
  assert.ok(strong.brix > 0 && strong.brix < 70);
});
