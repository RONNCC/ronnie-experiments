import test from "node:test";
import assert from "node:assert/strict";
import lab, { ERAS, EVENTS, filterEvents, toggleEra, pickSelected } from "../labs/b-history.mjs";

const allEras = ERAS.map((e) => e.id);

test("filterEvents: all eras returns every event, oldest first", () => {
  const out = filterEvents(EVENTS, allEras);
  assert.equal(out.length, EVENTS.length);
  for (let i = 1; i < out.length; i++) assert.ok(out[i - 1].year <= out[i].year, `${out[i - 1].id} before ${out[i].id}`);
});

test("filterEvents: keeps only the chosen eras", () => {
  const out = filterEvents(EVENTS, ["regulation"]);
  assert.ok(out.length >= 2);
  assert.ok(out.every((e) => e.era === "regulation"));
  const two = filterEvents(EVENTS, ["spice", "chemistry"]);
  assert.deepEqual([...new Set(two.map((e) => e.era))].sort(), ["chemistry", "spice"]);
});

test("filterEvents: no eras gives no events, unknown eras are ignored, a Set works", () => {
  assert.deepEqual(filterEvents(EVENTS, []), []);
  assert.deepEqual(filterEvents(EVENTS, ["nope"]), []);
  assert.equal(filterEvents(EVENTS, new Set(["spice"])).length, filterEvents(EVENTS, ["spice"]).length);
});

test("filterEvents: sorts out of order input, keeps original order for equal years, does not mutate", () => {
  const input = [
    { id: "late", year: 2000, era: "spice" },
    { id: "tie-a", year: 1900, era: "spice" },
    { id: "early", year: 1800, era: "spice" },
    { id: "tie-b", year: 1900, era: "spice" },
    { id: "skipped", year: 1700, era: "chemistry" },
  ];
  const copy = input.map((e) => ({ ...e }));
  const out = filterEvents(input, ["spice"]);
  assert.deepEqual(out.map((e) => e.id), ["early", "tie-a", "tie-b", "late"]);
  assert.deepEqual(input, copy);
});

test("filterEvents: the two 1895 and two 1958 and two 2003 events keep their authored order", () => {
  const out = filterEvents(EVENTS, allEras);
  const ids = out.map((e) => e.id);
  assert.ok(ids.indexOf("b-ev-firmenich") < ids.indexOf("b-ev-givaudan"));
  assert.ok(ids.indexOf("b-ev-faa") < ids.indexOf("b-ev-iff"));
  assert.ok(ids.indexOf("b-ev-symrise") < ids.indexOf("b-ev-kerry"));
});

test("toggleEra: adds, removes, keeps ERAS order and ignores unknown ids", () => {
  assert.deepEqual(toggleEra(allEras, "chemistry"), ["spice", "regulation", "coffeehouse", "consolidation"]);
  assert.deepEqual(toggleEra(["spice"], "consolidation"), ["spice", "consolidation"]);
  assert.deepEqual(toggleEra(["consolidation"], "spice"), ["spice", "consolidation"]);
  assert.deepEqual(toggleEra([], "regulation"), ["regulation"]);
  assert.deepEqual(toggleEra(["regulation"], "regulation"), []);
  assert.deepEqual(toggleEra(["spice"], "bogus"), ["spice"]);
});

test("pickSelected: keeps a visible selection, falls back to the first, handles empty", () => {
  const vis = filterEvents(EVENTS, ["regulation"]);
  assert.equal(pickSelected(vis, vis[1].id).id, vis[1].id);
  assert.equal(pickSelected(vis, "b-ev-gama").id, vis[0].id);
  assert.equal(pickSelected([], "b-ev-gama"), null);
});

test("event data: unique ids, valid eras, numeric years, every field filled", () => {
  const ids = new Set();
  for (const e of EVENTS) {
    assert.ok(!ids.has(e.id), `duplicate ${e.id}`);
    ids.add(e.id);
    assert.ok(allEras.includes(e.era), `${e.id} era`);
    assert.ok(Number.isInteger(e.year), `${e.id} year`);
    for (const k of ["title", "what", "change", "ev", "src"]) assert.ok(e[k] && e[k].length > 5, `${e.id} ${k}`);
    assert.ok(["Company says", "Public record", "Reported", "Inferred"].includes(e.ev), `${e.id} ev`);
  }
  for (const era of allEras) assert.ok(EVENTS.some((e) => e.era === era), `${era} has events`);
});

test("lab module has the contract shape and does not touch the DOM on import", () => {
  assert.equal(lab.id, "b-timeline");
  assert.equal(typeof lab.mount, "function");
  assert.ok(lab.title && lab.blurb);
});
