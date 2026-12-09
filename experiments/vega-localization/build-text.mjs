// Generate the full offline text edition from the same content the web app reads.
// Run from the repo root: node experiments/vega-localization/build-text.mjs
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import * as bookModule from "./content/book.mjs";
import { figures as figureRegistry } from "./figures/index.mjs";
import { FLOW, EVIDENCE } from "./logic.mjs";

const link = (name, url) => (url ? `[${name}](${url})` : name);
const refLine = (keys, sources) => {
  const items = (keys ?? []).map((k) => (sources[k] ? link(sources[k][0], sources[k][2]) : k));
  return items.length ? `Sources: ${items.join("; ")}` : "";
};
const choiceBlock = (q) =>
  [
    `**${q.q}**`,
    q.choices.map((c, i) => `${"ABC"[i]}. ${c}`).join("\n"),
    `**Answer:** ${q.choices[q.answer]}\n\n${q.why}`,
  ].join("\n\n");
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|");

function lessonText(l, label, sources, fig) {
  const out = [`### ${label} ${l.title}`];
  if (fig) out.push(`Figure ${label}: ${fig.title}. ${fig.caption}`);
  out.push(`Concept: ${l.concept}`);
  if (l.predict) out.push("**Predict first.**", choiceBlock(l.predict));
  out.push(
    l.definition,
    `**Why it matters.** ${l.why}`,
    `**Example.** ${l.example}`,
    `**What we know about Vega**\n\n${(l.vega ?? []).map(([lab, t]) => `- [${lab}] ${t}`).join("\n")}`,
    `**How a team builds it.** ${l.insider}`,
  );
  if (l.code) out.push(`**Sketch in code**\n\n\`\`\`${l.code.lang}\n${l.code.text.replace(/\n+$/, "")}\n\`\`\``);
  if (l.fact) out.push(`**Stand-out fact.** ${l.fact}`);
  out.push(
    `**Common trap.** ${l.trap}`,
    `**Going deeper.** ${l.deeper}`,
    `**Notes to keep**\n\n${(l.jots ?? []).map((j) => `- ${j}`).join("\n")}`,
    `**Terms**\n\n${(l.terms ?? []).map(([t, d]) => `- **${t}:** ${d}`).join("\n")}`,
  );
  if (l.check) out.push("**Check yourself**", choiceBlock(l.check));
  if (l.ask) out.push(`**Interview question:** ${l.ask[0]}\n\n**What a strong answer contains:** ${l.ask[1]}`);
  const refs = refLine(l.refs, sources);
  if (refs) out.push(refs);
  return out;
}

export function renderText(book = bookModule, figures = figureRegistry) {
  const { chapters, lessons, glossary, sources, vega, team, blueprint } = book;
  // Chapters and lessons are numbered by position, as in the reader.
  const chapterNo = (c) => chapters.indexOf(c) + 1;
  const lessonTitle = (id) => lessons.find((l) => l.id === id)?.title ?? id;
  const lines = [
    "# Rebuild Vega",
    "A bottom-up field guide to Niantic Spatial's localization world model",
    "Imagine you are interviewing to rebuild Vega from the ground up. Where would you start? This book climbs the stack in order: camera geometry, the research Vega inherits, the data engine, how training episodes are sampled, the model architecture, training, systems and serving, and finally evaluation and the whiteboard answer. Every lesson says what you would have to build, which algorithm and data it needs, which trade-off decides it, and what Niantic has actually said.",
    "This is the full text edition of the interactive reader. It contains the blueprint, the Vega profile, every lesson with its code sketch and answer keys, the illustrative team, the glossary and the sources. The interactive labs are listed by title only. A shorter page is the [quick 10-minute explainer](explainer.html).",
    "## How to read",
    "**Fast route:** open the blueprint, read each chapter intro, answer the check in every lesson, and run the labs. **Full route:** go through chapters 1 to 8 in order.",
    `**Evidence labels** on claims about Vega: ${EVIDENCE.map((l) => `**${l}**`).join(", ")}. Niantic says = stated in a Niantic post. Published research = from a paper, not stated to be inside Vega. Reported = third-party press. Inferred = a reasoned design guess, marked so you can challenge it. Illustrative = made-up numbers for teaching, never a real figure.`,
  ];

  lines.push(
    "## Blueprint: the whole system, bottom up",
    `${blueprint.length} layers, each resting on the one below. Listed from the bottom layer up.`,
    "### How one query flows",
    `**At map time:** ${FLOW.mapTime.map(([n, e]) => `${n} [${e}]`).join(" → ")}`,
    `**At query time:** ${FLOW.queryTime.map(([n, e]) => `${n} [${e}]`).join(" → ")}`,
  );
  blueprint.forEach((l, i) => {
    lines.push(
      `### Layer ${i + 1}. ${l.name}`,
      l.oneLine,
      `**What you must build.** ${l.builds}`,
      `**Key decisions**\n\n${(l.decisions ?? []).map((d) => `- ${d}`).join("\n")}`,
      `**What we know**\n\n${(l.evidence ?? []).map(([lab, t]) => `- [${lab}] ${t}`).join("\n")}`,
      `**Learn it:** chapter ${chapters.findIndex((c) => c.id === l.chapter) + 1}; ${(l.lessons ?? []).map(lessonTitle).join("; ")}`,
      refLine(l.refs, sources),
    );
  });

  if (vega) {
    lines.push(
      `## ${vega.name}: what we know, and what is not published`,
      vega.summary,
      `### What we know\n\n${(vega.facts ?? []).map((f) => `- [${f.label}] ${f.text}${refLine(f.refs, sources) ? ` (${refLine(f.refs, sources)})` : ""}`).join("\n")}`,
      `### Timeline\n\n${(vega.timeline ?? []).map((t) => `- **${t.year}:** ${t.event} [${t.label}]${refLine(t.refs, sources) ? ` (${refLine(t.refs, sources)})` : ""}`).join("\n")}`,
      `### Capabilities\n\n| Capability | What it does | Numbers Niantic gives | Evidence |\n|---|---|---|---|\n${(vega.capabilities ?? []).map((c) => `| ${cell(c.name)} | ${cell(c.what)} | ${cell(c.numbers)} | ${c.label} |`).join("\n")}`,
      `### Benchmark table\n\n| Method | Mapping time | Average | ${(vega.benchmarkDatasets ?? []).join(" | ")} |\n|---|---|---|${(vega.benchmarkDatasets ?? []).map(() => "---").join("|")}|\n${(vega.benchmarks ?? []).map((r) => `| ${cell(r.method)} | ${r.mapping} | ${r.avg} cm | ${r.sets.map((x) => `${x} cm`).join(" | ")} |`).join("\n")}\n\n${vega.benchmarkNote ?? ""}`,
      `### Map-free leaderboard\n\n| Rank | Method | Error (lower is better) | Note |\n|---|---|---|---|\n${(vega.leaderboard ?? []).map((r) => `| ${r.rank} | ${cell(r.method)} | ${r.error} | ${cell(r.note)} |`).join("\n")}\n\n${vega.leaderboardNote ?? ""}`,
      `### What is not published\n\n${(vega.openQuestions ?? []).map((q) => `- ${q}`).join("\n")}`,
    );
  }

  lines.push(
    "## Contents",
    chapters
      .map((c) => `- **Chapter ${chapterNo(c)}. ${c.title}**: ${c.lessons.map((l) => l.concept).join(", ")}`)
      .join("\n"),
  );

  for (const c of chapters) {
    lines.push(`## Chapter ${chapterNo(c)}. ${c.title}`, `Topic: ${c.topic}`, c.intro);
    c.lessons.forEach((l, i) => lines.push(...lessonText(l, `${chapterNo(c)}.${i + 1}`, sources, figures.get(l.id))));
    if (c.labs.length)
      lines.push(
        `### Labs in chapter ${chapterNo(c)}`,
        c.labs.map((lab) => `- **${lab.title}:** ${lab.blurb}`).join("\n"),
      );
  }

  lines.push(
    "## Team",
    "**Illustrative team design.** These roles are a plausible team for rebuilding a localization world model. They are not Niantic Spatial's organization; Niantic has not published how its team is structured.",
  );
  for (const group of [...new Set(team.map((r) => r.team))]) {
    lines.push(`### ${group}`);
    for (const r of team.filter((x) => x.team === group)) {
      const talks = (r.talksTo ?? []).map((id) => team.find((x) => x.id === id)?.title ?? id).join(", ");
      lines.push(
        `#### ${r.title}`,
        r.does,
        `**A day in the job.** ${r.day}`,
        `**Measured on:** ${(r.kpis ?? []).join("; ")}\n\n**Tools:** ${(r.tools ?? []).join("; ")}`,
        `**How people get here and grow.** ${r.path}`,
        `**Works most with:** ${talks}`,
      );
    }
  }

  lines.push("## Glossary", glossary.map((g) => `- **${g.term}:** ${g.meaning}`).join("\n"), "## Sources");
  for (const c of chapters)
    lines.push(
      `### Chapter ${chapterNo(c)}. ${c.topic}`,
      Object.values(c.sources).map(([n, why, url]) => `- ${link(n, url)}: ${why}`).join("\n"),
    );
  if (vega)
    lines.push(
      "### Vega profile",
      Object.values(vega.sources ?? {}).map(([n, why, url]) => `- ${link(n, url)}: ${why}`).join("\n"),
    );
  return lines.filter(Boolean).join("\n\n") + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(new URL("./TEXTBOOK.md", import.meta.url), renderText());
