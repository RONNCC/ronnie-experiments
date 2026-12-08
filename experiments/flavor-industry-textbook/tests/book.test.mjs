import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as book from "../content/book.mjs";
import { renderText } from "../build-text.mjs";

const { chapters, lessons, labs, glossary, sources, amoretti, roles, problems } = book;
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const LABELS = ["Company says", "Public record", "Reported", "Inferred", "Illustrative"];
const STRING_FIELDS = ["title", "concept", "definition", "why", "example", "insider", "trap", "deeper"];
// Contract ranges, widened by 15% so a good lesson is not rejected for a handful of words.
const RANGES = {
  definition: [90, 220],
  why: [40, 120],
  example: [60, 160],
  insider: [60, 160],
  trap: [30, 90],
  deeper: [90, 220],
};
const inRange = (s, [lo, hi]) => words(s) >= Math.floor(lo * 0.85) && words(s) <= Math.ceil(hi * 1.15);
const assertQuestion = (q, where) => {
  assert.ok(q && typeof q.q === "string" && q.q && typeof q.why === "string" && q.why, `${where}: q and why`);
  assert.equal(q.choices?.length, 3, `${where}: three choices`);
  assert.ok(q.choices.every((c) => typeof c === "string" && c.trim()), `${where}: choice text`);
  assert.equal(new Set(q.choices).size, 3, `${where}: distinct choices`);
  assert.ok([0, 1, 2].includes(q.answer), `${where}: answer index`);
};

test("every content module loaded", () => {
  assert.deepEqual(problems, []);
});

test("eight chapters A to H in order, each with 5 to 7 lessons and 1 to 2 labs", () => {
  assert.deepEqual(chapters.map((c) => c.id), [..."ABCDEFGH"]);
  for (const c of chapters) {
    assert.ok(c.slug && c.title && c.topic, `${c.id}: slug, title, topic`);
    assert.ok(words(c.topic) <= 3, `${c.id}: topic is 1-3 words`);
    assert.ok(inRange(c.intro, [60, 120]), `${c.id}: intro ${words(c.intro)} words`);
    assert.ok(c.lessons.length >= 5 && c.lessons.length <= 7, `${c.id}: ${c.lessons.length} lessons`);
    assert.ok(c.labs.length >= 1 && c.labs.length <= 2, `${c.id}: ${c.labs.length} labs`);
  }
});

test("lesson ids are unique and prefixed with the chapter letter", () => {
  const ids = lessons.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of chapters)
    for (const l of c.lessons) assert.ok(l.id.startsWith(`${c.id.toLowerCase()}-`), l.id);
});

test("lessons have every required field inside the word ranges, without HTML", () => {
  for (const l of lessons) {
    for (const f of STRING_FIELDS) {
      assert.equal(typeof l[f], "string", `${l.id}.${f}`);
      assert.ok(l[f].trim(), `${l.id}.${f} empty`);
      assert.doesNotMatch(l[f], /<\/?[a-z][^>]*>/i, `${l.id}.${f} contains HTML`);
    }
    for (const [f, range] of Object.entries(RANGES))
      assert.ok(inRange(l[f], range), `${l.id}.${f}: ${words(l[f])} words, want ${range.join("-")}`);
    if (l.fact !== undefined) assert.ok(words(l.fact) <= 46, `${l.id}.fact ${words(l.fact)} words`);
    assert.ok(Array.isArray(l.amoretti) && l.amoretti.length >= 1, `${l.id}.amoretti`);
    for (const [label, text] of l.amoretti) {
      assert.ok(LABELS.includes(label), `${l.id}: label ${label}`);
      assert.ok(typeof text === "string" && text.trim(), `${l.id}: amoretti text`);
    }
    assert.ok(l.jots.length >= 2 && l.jots.length <= 4, `${l.id}: jots count`);
    for (const j of l.jots) assert.ok(words(j) <= 8, `${l.id}: jot "${j}"`);
    assert.ok(l.terms.length >= 1, `${l.id}: terms`);
    for (const t of l.terms) assert.ok(t.length === 2 && t[0].trim() && t[1].trim(), `${l.id}: term shape`);
    assert.ok(l.ask?.length === 2 && l.ask.every((x) => x.trim()), `${l.id}: ask`);
    assertQuestion(l.check, `${l.id}.check`);
    if (l.predict) assertQuestion(l.predict, `${l.id}.predict`);
  }
});

test("predict questions are used sparingly: at most 2 per chapter", () => {
  for (const c of chapters)
    assert.ok(c.lessons.filter((l) => l.predict).length <= 2, `${c.id}: too many predict questions`);
});

test("made-up numbers are marked Illustrative", () => {
  for (const l of lessons) {
    for (const [label, text] of l.amoretti)
      if (label === "Illustrative") assert.match(text, /Illustrative/, `${l.id}: Illustrative entry`);
    if (l.example.includes("$") && !l.refs.length)
      assert.match(l.example, /Illustrative/, `${l.id}: $ figure without a source`);
  }
});

test("sources: https URLs, no duplicate keys, every ref resolves", () => {
  const keys = [...chapters.map((c) => c.sources), amoretti.sources].flatMap((s) => Object.keys(s));
  assert.equal(new Set(keys).size, keys.length, "duplicate source keys");
  assert.equal(Object.keys(sources).length, keys.length);
  for (const c of chapters)
    for (const k of Object.keys(c.sources)) assert.ok(k.startsWith(`${c.id.toLowerCase()}-`), `${k} prefix`);
  for (const [k, s] of Object.entries(sources)) {
    assert.equal(s.length, 3, k);
    assert.ok(s[0].trim() && s[1].trim(), `${k}: name and note`);
    assert.match(s[2], /^https:\/\/\S+$/, `${k}: https URL`);
  }
  for (const c of chapters)
    for (const l of c.lessons)
      for (const r of l.refs) assert.ok(c.sources[r], `${l.id}: ref ${r} not in chapter ${c.id} sources`);
  for (const l of lessons)
    if (l.fact) assert.ok(l.refs.length, `${l.id}: a fact needs a source in refs`);
});

test("labs have unique prefixed ids, a title, a blurb and a mount function", () => {
  const ids = labs.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(labs.length, chapters.reduce((n, c) => n + c.labs.length, 0));
  for (const lab of labs) {
    assert.ok(lab.id.startsWith(`${lab.chapter.toLowerCase()}-`), lab.id);
    assert.ok(lab.title?.trim() && lab.blurb?.trim(), `${lab.id}: title and blurb`);
    assert.equal(typeof lab.mount, "function", `${lab.id}: mount`);
  }
  for (const c of chapters) for (const lab of c.labs) assert.equal("chapter" in lab, false, "lab modules must not be mutated");
});

test("glossary is sorted, deduplicated and points to real lessons", () => {
  const lower = glossary.map((g) => g.term.toLowerCase());
  assert.equal(new Set(lower).size, lower.length);
  assert.deepEqual(
    glossary.map((g) => g.term),
    [...glossary.map((g) => g.term)].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })),
  );
  for (const g of glossary) assert.ok(lessons.some((l) => l.id === g.lesson), g.term);
  const all = new Set(lessons.flatMap((l) => l.terms.map(([t]) => t.toLowerCase())));
  assert.equal(glossary.length, all.size);
});

test("Amoretti profile has the contract shape", () => {
  assert.equal(amoretti.name, "Amoretti");
  assert.ok(inRange(amoretti.summary, [120, 220]), `summary ${words(amoretti.summary)} words`);
  for (const f of amoretti.facts) {
    assert.ok(["Company says", "Public record", "Reported", "Inferred"].includes(f.label), f.text);
    assert.ok(f.text.trim());
    for (const r of f.refs ?? []) assert.ok(sources[r], `fact ref ${r}`);
  }
  assert.ok(amoretti.facts.length >= 1 && amoretti.timeline.length >= 1);
  for (const t of amoretti.timeline) {
    assert.ok(t.year && t.event && LABELS.includes(t.label), JSON.stringify(t));
    for (const r of t.refs ?? []) assert.ok(sources[r], `timeline ref ${r}`);
  }
  for (const p of amoretti.products) assert.ok(p.line && p.what && p.who);
  for (const c of amoretti.channels) assert.ok(c.channel && c.how && LABELS.includes(c.label));
  assert.ok(amoretti.openQuestions.length >= 1);
  for (const k of Object.keys(amoretti.sources)) assert.ok(k.startsWith("am-"), k);
});

test("roles: 16 to 22 with unique ids and resolvable talksTo", () => {
  assert.ok(roles.length >= 16 && roles.length <= 22, `${roles.length} roles`);
  const ids = roles.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of roles) {
    for (const f of ["title", "team", "does", "day", "path"]) assert.ok(r[f]?.trim(), `${r.id}.${f}`);
    assert.ok(inRange(r.day, [60, 140]), `${r.id}.day ${words(r.day)} words`);
    assert.ok(r.kpis.length >= 1 && r.tools.length >= 1, `${r.id}: kpis and tools`);
    assert.ok(r.talksTo.length >= 1, `${r.id}: talksTo`);
    for (const t of r.talksTo) assert.ok(ids.includes(t), `${r.id} talks to unknown ${t}`);
  }
});

test("TEXTBOOK.md is current and contains every lesson", () => {
  const text = fs.readFileSync(new URL("../TEXTBOOK.md", import.meta.url), "utf8");
  assert.equal(text, renderText(book));
  for (const l of lessons) assert.ok(text.includes(l.deeper), l.id);
  for (const r of roles) assert.ok(text.includes(r.day), r.id);
});

test("shell files point only at assets that exist", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    if (m[1] === "TEXTBOOK.md") continue; // generated by build-text.mjs, checked by the parity test
    assert.ok(fs.existsSync(new URL("../" + m[1], import.meta.url)), m[1]);
  }
  const css = fs.readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  for (const m of css.matchAll(/url\("([^"]+)"\)/g))
    assert.ok(fs.existsSync(new URL("../" + m[1], import.meta.url)), m[1]);
  assert.ok(fs.existsSync(new URL("../assets/fonts/LICENSE-geist.txt", import.meta.url)));
});
