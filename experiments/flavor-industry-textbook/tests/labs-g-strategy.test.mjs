import test from "node:test";
import assert from "node:assert/strict";
import lab, { ownership, fiveForces, DEALS, BRANDS, FORCES, PROFILES, groups, filterDeals, rollUp, brandsByType, attractiveness } from "../labs/g-strategy.mjs";

const flat = (n) => Object.fromEntries(FORCES.map((f) => [f.id, n]));

test("labs are well formed and import without a DOM", () => {
  assert.equal(typeof document, "undefined");
  assert.equal(lab, ownership);
  for (const l of [ownership, fiveForces]) {
    assert.match(l.id, /^g-/);
    assert.ok(l.title && l.blurb);
    assert.equal(typeof l.mount, "function");
  }
  assert.notEqual(ownership.id, fiveForces.id);
});

test("every deal has the fields the explorer needs and a source key", () => {
  assert.equal(DEALS.length, 14);
  assert.equal(new Set(DEALS.map((d) => d.id)).size, DEALS.length);
  for (const d of DEALS) {
    assert.match(d.date, /^\d{4}(-\d{2}(-\d{2})?)?$/);
    assert.ok(d.group && d.buyer && d.target && d.value && d.note);
    assert.ok(["strategic", "merger", "private-equity"].includes(d.kind));
    assert.match(d.ref, /^g-/);
  }
});

test("filterDeals returns oldest first and applies group and kind together", () => {
  const all = filterDeals();
  assert.equal(all.length, DEALS.length);
  for (let i = 1; i < all.length; i++) assert.ok(all[i - 1].date <= all[i].date);
  assert.deepEqual(filterDeals(DEALS, { group: "IFF" }).map((d) => d.id), ["iff-frutarom", "iff-nb"]);
  assert.deepEqual(filterDeals(DEALS, { group: "IFF", kind: "merger" }).map((d) => d.id), ["iff-nb"]);
  assert.deepEqual(filterDeals(DEALS, { group: "Kerry", kind: "merger" }), []);
  assert.ok(filterDeals(DEALS, { kind: "private-equity" }).every((d) => d.group === "Private equity"));
  assert.deepEqual(filterDeals([], { group: "IFF" }), []);
});

test("filterDeals does not reorder the source list", () => {
  const before = DEALS.map((d) => d.id);
  filterDeals();
  assert.deepEqual(DEALS.map((d) => d.id), before);
});

test("groups lists each buyer group once", () => {
  const g = groups();
  assert.equal(new Set(g).size, g.length);
  for (const name of ["IFF", "Givaudan", "Kerry", "dsm-firmenich", "Symrise", "Private equity"]) assert.ok(g.includes(name), name);
});

test("rollUp shows what a group bought and what it sold on", () => {
  const iff = rollUp(DEALS, "IFF");
  assert.equal(iff.bought.length, 2);
  assert.match(iff.bought[0], /Frutarom/);
  assert.match(iff.bought[1], /Nutrition & Biosciences/);
  assert.deepEqual(iff.sold, ["Flavor Specialty Ingredients (FSI)"]);
  assert.deepEqual(rollUp(DEALS, "Nobody"), { bought: [], sold: [] });
  assert.throws(() => rollUp(DEALS, "all"), RangeError);
});

test("brands: syrup owners match the cited sources", () => {
  assert.equal(BRANDS.find((b) => b.brand === "DaVinci Gourmet").owner, "Kerry");
  assert.equal(BRANDS.find((b) => b.brand === "1883 Maison Routin").type, "private-equity");
  assert.deepEqual(brandsByType(BRANDS, "strategic").map((b) => b.brand), ["DaVinci Gourmet"]);
  assert.equal(brandsByType(BRANDS).length, BRANDS.length);
});

test("attractiveness: weakest forces everywhere is 100, strongest everywhere is 0, all 3 is 50", () => {
  assert.equal(attractiveness(flat(1)).score, 100);
  assert.equal(attractiveness(flat(5)).score, 0);
  assert.equal(attractiveness(flat(3)).score, 50);
  assert.equal(attractiveness(flat(1)).verdict, "Attractive");
  assert.equal(attractiveness(flat(3)).verdict, "Mixed");
  assert.equal(attractiveness(flat(5)).verdict, "Hard");
});

test("raising any one force never raises the score; it names the strongest and weakest force", () => {
  const base = { ...flat(3) };
  const before = attractiveness(base).score;
  for (const f of FORCES) {
    const worse = attractiveness({ ...base, [f.id]: 5 });
    assert.ok(worse.score < before);
    assert.equal(worse.strongest, f.id);
    const better = attractiveness({ ...base, [f.id]: 1 });
    assert.ok(better.score > before);
    assert.equal(better.weakest, f.id);
  }
});

test("weights shift the score toward the heavy force", () => {
  const r = { ...flat(1), buyers: 5 };
  const equal = attractiveness(r).score;
  const buyerHeavy = attractiveness(r, { buyers: 4 }).score;
  assert.ok(buyerHeavy < equal);
  assert.throws(() => attractiveness(flat(3), Object.fromEntries(FORCES.map((f) => [f.id, 0]))), RangeError);
});

test("attractiveness rejects missing or out of range ratings", () => {
  assert.throws(() => attractiveness({ ...flat(3), buyers: 6 }), RangeError);
  assert.throws(() => attractiveness({ ...flat(3), rivalry: 0 }), RangeError);
  assert.throws(() => attractiveness({ rivalry: 3 }), RangeError);
  assert.throws(() => attractiveness(undefined), RangeError);
  assert.throws(() => attractiveness({ ...flat(3), suppliers: Number.NaN }), RangeError);
});

test("every profile rates all five forces and explains each rating", () => {
  for (const [id, p] of Object.entries(PROFILES)) {
    for (const f of FORCES) {
      assert.ok(p.ratings[f.id] >= 1 && p.ratings[f.id] <= 5, `${id}/${f.id}`);
      assert.ok(p.why[f.id].length > 20, `${id}/${f.id} why`);
    }
    attractiveness(p.ratings);
  }
  // the co-packer should read as the hardest business of the four
  const scores = Object.fromEntries(Object.entries(PROFILES).map(([id, p]) => [id, attractiveness(p.ratings).score]));
  assert.equal(Math.min(...Object.values(scores)), scores["co-packer"]);
});
