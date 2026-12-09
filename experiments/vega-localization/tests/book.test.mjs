import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as book from "../content/book.mjs";
import { renderText } from "../build-text.mjs";
import { EVIDENCE, bookSpine, redirectFor, parseRoute } from "../logic.mjs";

const { chapters, lessons, labs, glossary, sources, vega, team, blueprint, problems } = book;
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const LABELS = EVIDENCE;
const STRING_FIELDS = ["title", "concept", "definition", "why", "example", "insider", "trap", "deeper"];
// Contract ranges, widened by 15% so a good lesson is not rejected for a handful of words.
const RANGES = {
  definition: [90, 240],
  why: [40, 120],
  example: [60, 160],
  insider: [60, 160],
  trap: [30, 90],
  deeper: [120, 300],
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
    assert.ok(Array.isArray(l.vega) && l.vega.length >= 1 && l.vega.length <= 4, `${l.id}.vega has 1-4 entries`);
    for (const [label, text] of l.vega) {
      assert.ok(LABELS.includes(label), `${l.id}: label ${label}`);
      assert.ok(typeof text === "string" && text.trim(), `${l.id}: vega text`);
    }
    assert.ok(l.jots.length >= 2 && l.jots.length <= 4, `${l.id}: jots count`);
    for (const j of l.jots) assert.ok(words(j) <= 8, `${l.id}: jot "${j}"`);
    assert.ok(l.terms.length >= 1, `${l.id}: terms`);
    for (const t of l.terms) assert.ok(t.length === 2 && t[0].trim() && t[1].trim(), `${l.id}: term shape`);
    assert.ok(l.ask?.length === 2 && l.ask.every((x) => x.trim()), `${l.id}: ask`);
    assert.ok(inRange(l.ask[1], [60, 140]), `${l.id}.ask[1]: ${words(l.ask[1])} words`);
    assertQuestion(l.check, `${l.id}.check`);
    if (l.predict) assertQuestion(l.predict, `${l.id}.predict`);
  }
});

test("optional code sketches have a language and at most 30 lines", () => {
  for (const l of lessons) {
    if (l.code === undefined) continue;
    assert.ok(typeof l.code.lang === "string" && l.code.lang.trim(), `${l.id}.code.lang`);
    assert.ok(typeof l.code.text === "string" && l.code.text.trim(), `${l.id}.code.text`);
    const n = l.code.text.replace(/\n+$/, "").split("\n").length;
    assert.ok(n <= 30, `${l.id}.code has ${n} lines`);
  }
});

test("predict questions are used sparingly: at most 2 per chapter", () => {
  for (const c of chapters)
    assert.ok(c.lessons.filter((l) => l.predict).length <= 2, `${c.id}: too many predict questions`);
});

test("made-up numbers are marked Illustrative", () => {
  for (const l of lessons) {
    for (const [label, text] of l.vega)
      if (label === "Illustrative") assert.match(text, /Illustrative/, `${l.id}: Illustrative entry`);
    if (l.example.includes("$") && !l.refs.length)
      assert.match(l.example, /Illustrative/, `${l.id}: $ figure without a source`);
  }
});

test("sources: https URLs, no duplicate keys, every ref resolves", () => {
  const keys = [...chapters.map((c) => c.sources), vega.sources].flatMap((s) => Object.keys(s));
  assert.equal(new Set(keys).size, keys.length, "duplicate source keys");
  assert.equal(Object.keys(sources).length, keys.length);
  for (const c of chapters)
    for (const k of Object.keys(c.sources)) assert.ok(k.startsWith(`${c.id.toLowerCase()}-`), `${k} prefix`);
  for (const k of Object.keys(vega.sources)) assert.ok(k.startsWith("v-"), `${k} prefix`);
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

test("the book numbers chapters and lessons and every deep link has a target", () => {
  const spine = bookSpine(chapters);
  assert.deepEqual(spine.filter((e) => e.part === "chapter").map((e) => e.path), chapters.map((c) => `ch/${c.id}`));
  assert.deepEqual(spine.filter((e) => e.part === "chapter").map((e) => e.kicker), chapters.map((_, i) => `Chapter ${i + 1}`));
  // Anchors on a chapter page are lesson ids and `lab-<id>`; they must not collide.
  const anchors = [...lessons.map((l) => l.id), ...labs.map((l) => `lab-${l.id}`)];
  assert.equal(new Set(anchors).size, anchors.length);
  for (const l of lessons) {
    const to = redirectFor(parseRoute(`#lesson/${l.id}`), chapters);
    assert.equal(to, `ch/${chapters.find((c) => c.lessons.includes(l)).id}/${l.id}`);
    assert.deepEqual(parseRoute(`#${to}`).target, l.id);
  }
  for (const lab of labs) {
    const to = redirectFor(parseRoute(`#lab/${lab.id}`), chapters);
    assert.equal(to, `ch/${lab.chapter}/lab-${lab.id}`);
    assert.deepEqual(parseRoute(`#${to}`).target, `lab-${lab.id}`);
  }
  for (const c of chapters) assert.equal(redirectFor(parseRoute(`#chapter/${c.id}`), chapters), `ch/${c.id}`);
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

test("Vega profile has the contract shape", () => {
  assert.equal(vega.name, "Vega");
  assert.ok(inRange(vega.summary, [120, 220]), `summary ${words(vega.summary)} words`);
  assert.ok(vega.facts.length >= 1 && vega.timeline.length >= 1);
  for (const f of vega.facts) {
    assert.ok(LABELS.includes(f.label) && f.text.trim(), JSON.stringify(f));
    assert.ok(f.refs?.length, `fact needs refs: ${f.text.slice(0, 40)}`);
    for (const r of f.refs) assert.ok(sources[r], `fact ref ${r}`);
  }
  for (const t of vega.timeline) {
    assert.ok(t.year && t.event && LABELS.includes(t.label), JSON.stringify(t));
    for (const r of t.refs ?? []) assert.ok(sources[r], `timeline ref ${r}`);
  }
  assert.ok(vega.capabilities.length >= 9);
  for (const c of vega.capabilities) {
    assert.ok(c.name && c.what && c.numbers && LABELS.includes(c.label), JSON.stringify(c));
    for (const r of c.refs ?? []) assert.ok(sources[r], `capability ref ${r}`);
  }
  assert.equal(vega.leaderboard.length, 6);
  vega.leaderboard.forEach((r, i) => assert.ok(r.rank === i + 1 && r.method && /^\d\.\d\d m$/.test(r.error), JSON.stringify(r)));
  for (const r of vega.benchmarks) assert.equal(r.sets.length, vega.benchmarkDatasets.length, r.method);
  assert.ok(vega.openQuestions.length >= 1);
});

test("team: 16 to 22 roles with unique ids and resolvable talksTo", () => {
  assert.ok(team.length >= 16 && team.length <= 22, `${team.length} roles`);
  const ids = team.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of team) {
    for (const f of ["title", "team", "does", "day", "path"]) assert.ok(r[f]?.trim(), `${r.id}.${f}`);
    assert.ok(inRange(r.day, [60, 140]), `${r.id}.day ${words(r.day)} words`);
    assert.ok(r.kpis.length >= 1 && r.tools.length >= 1, `${r.id}: kpis and tools`);
    assert.ok(r.talksTo.length >= 1, `${r.id}: talksTo`);
    for (const t of r.talksTo) assert.ok(ids.includes(t), `${r.id} talks to unknown ${t}`);
  }
});

test("blueprint: 10 to 12 layers, bottom to top, every lesson and chapter resolves", () => {
  assert.ok(blueprint.length >= 10 && blueprint.length <= 12, `${blueprint.length} layers`);
  const ids = blueprint.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(blueprint[0].id, "geometry");
  assert.equal(blueprint.at(-1).id, "evaluation");
  const covered = new Set();
  for (const l of blueprint) {
    for (const f of ["name", "oneLine", "builds"]) assert.ok(l[f]?.trim(), `${l.id}.${f}`);
    assert.ok(l.decisions.length >= 2 && l.decisions.length <= 4, `${l.id}: decisions`);
    assert.ok(l.evidence.length >= 1, `${l.id}: evidence`);
    for (const [label, text] of l.evidence) assert.ok(LABELS.includes(label) && text.trim(), `${l.id}: ${label}`);
    assert.ok(chapters.some((c) => c.id === l.chapter), `${l.id}: chapter ${l.chapter}`);
    assert.ok(l.lessons.length >= 1, `${l.id}: lessons`);
    for (const id of l.lessons) {
      assert.ok(lessons.some((x) => x.id === id), `${l.id}: unknown lesson ${id}`);
      covered.add(id);
    }
    for (const r of l.refs ?? []) assert.ok(sources[r], `${l.id}: ref ${r}`);
  }
  for (const l of lessons) assert.ok(covered.has(l.id), `lesson ${l.id} is in no blueprint layer`);
});

test("TEXTBOOK.md is current and contains every lesson, code block and role", () => {
  const text = fs.readFileSync(new URL("../TEXTBOOK.md", import.meta.url), "utf8");
  assert.equal(text, renderText(book));
  for (const l of lessons) {
    assert.ok(text.includes(l.deeper), l.id);
    if (l.code) assert.ok(text.includes("```" + l.code.lang), `${l.id}: code block`);
  }
  for (const r of team) assert.ok(text.includes(r.day), r.id);
  for (const l of blueprint) assert.ok(text.includes(l.builds), l.id);
});

test("shell files point only at assets that exist", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    if (m[1] === "TEXTBOOK.md") continue; // generated by build-text.mjs, checked by the parity test
    if (/^https?:/.test(m[1])) continue;
    assert.ok(fs.existsSync(new URL("../" + m[1], import.meta.url)), m[1]);
  }
  const css = fs.readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  for (const m of css.matchAll(/url\("([^"]+)"\)/g))
    assert.ok(fs.existsSync(new URL("../" + m[1], import.meta.url)), m[1]);
  assert.ok(fs.existsSync(new URL("../assets/fonts/LICENSE-geist.txt", import.meta.url)));
  assert.ok(fs.existsSync(new URL("../explainer.html", import.meta.url)));
});

test("index.html has the reader shell: skip link, location, contents dialog, progress bar", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const needle of ['class="skip"', 'id="main"', 'id="loc"', 'id="read-bar"', 'id="toc-button"', 'id="toc-dialog"', "<dialog", 'href="explainer.html"', 'href="TEXTBOOK.md"'])
    assert.ok(html.includes(needle), needle);
});

test("stylesheet defines the lab classes, evidence badges and CSS variables the labs rely on", () => {
  const css = fs.readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  for (const c of ["lab", "lab-controls", "field", "lab-row", "lab-stack", "lab-out", "stat", "stat-label", "stat-value", "bar-track", "bar-fill", "node", "flow", "chip", "chips", "muted", "small", "table-wrap", "note", "tag-ev", "fig-body", "fig-controls", "fig-field", "fig-readout", "fig-chips", "fig-panel", "scrolly", "prose", "block", "toc-row", "interlude", "pager"])
    assert.match(css, new RegExp(`\\.${c}[\\s,{:.\\[>]`), `class .${c}`);
  for (const v of ["ink", "muted", "accent", "line", "good", "bad", "bg"])
    assert.match(css, new RegExp(`--${v}:`), `var --${v}`);
  for (const label of LABELS) assert.ok(css.includes(`data-label="${label}"`), `badge style for ${label}`);
  assert.match(css, /pre\s*code|pre\.code/);
});
