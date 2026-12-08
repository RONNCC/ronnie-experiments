// Generate the full offline text edition from the same content the web app reads.
// Run from the repo root: node experiments/flavor-industry-textbook/build-text.mjs
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import * as bookModule from "./content/book.mjs";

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

function lessonText(l, label, sources) {
  const out = [`### ${label}. ${l.title}`, `Concept: ${l.concept}`];
  if (l.predict) out.push("**Predict first.**", choiceBlock(l.predict));
  out.push(
    l.definition,
    `**Why it matters.** ${l.why}`,
    `**Example.** ${l.example}`,
    `**At Amoretti**\n\n${(l.amoretti ?? []).map(([lab, t]) => `- [${lab}] ${t}`).join("\n")}`,
    `**Who does this.** ${l.insider}`,
  );
  if (l.fact) out.push(`**Stand-out fact.** ${l.fact}`);
  out.push(
    `**Rookie mistake.** ${l.trap}`,
    `**Consultant depth.** ${l.deeper}`,
    `**Notes to keep**\n\n${(l.jots ?? []).map((j) => `- ${j}`).join("\n")}`,
    `**Terms**\n\n${(l.terms ?? []).map(([t, d]) => `- **${t}:** ${d}`).join("\n")}`,
  );
  if (l.check) out.push("**Check yourself**", choiceBlock(l.check));
  if (l.ask) out.push(`**A question to ask a client:** ${l.ask[0]}\n\n**Model answer:** ${l.ask[1]}`);
  const refs = refLine(l.refs, sources);
  if (refs) out.push(refs);
  return out;
}

export function renderText(book = bookModule) {
  const { chapters, glossary, sources, amoretti, roles } = book;
  const lines = [
    "# The Flavor Business",
    "A bottom-up field guide to the food and flavor ingredient industry",
    "Be dropped into a flavor company on Monday and understand how it runs: the products, the science, the plant, the jobs, the selling, the money and the structure of the industry. Amoretti, a family-owned maker of flavors, extracts, syrups and nut pastes, is the running case study.",
    "This is the full text edition of the interactive reader. It contains every lesson, check answer key, the people atlas, the glossary and the sources. The interactive labs are listed by title only.",
    "## How to read",
    "**Fast route, about 2 hours:** read each chapter intro, answer the check in every lesson, and run the labs. **Full route:** go through chapters A to H in order.",
    "**Evidence labels** on Amoretti claims: **Company says** (its own site or press), **Public record** (filings and government records), **Reported** (third party press), **Inferred** (reasoning, flagged as such), **Illustrative** (made-up numbers for teaching, never a real figure).",
  ];

  if (amoretti) {
    lines.push(
      `## ${amoretti.name}, the running case`,
      amoretti.summary,
      `### What we know\n\n${(amoretti.facts ?? []).map((f) => `- [${f.label}] ${f.text}${refLine(f.refs, sources) ? ` (${refLine(f.refs, sources)})` : ""}`).join("\n")}`,
      `### Timeline\n\n${(amoretti.timeline ?? []).map((t) => `- **${t.year}:** ${t.event} [${t.label}]${refLine(t.refs, sources) ? ` (${refLine(t.refs, sources)})` : ""}`).join("\n")}`,
      `### Product lines\n\n| Line | What it is | Who buys it |\n|---|---|---|\n${(amoretti.products ?? []).map((p) => `| ${p.line} | ${p.what} | ${p.who} |`).join("\n")}`,
      `### Channels\n\n| Channel | How it works | Evidence |\n|---|---|---|\n${(amoretti.channels ?? []).map((c) => `| ${c.channel} | ${c.how} | ${c.label} |`).join("\n")}`,
      `### Open questions a consultant would ask\n\n${(amoretti.openQuestions ?? []).map((q) => `- ${q}`).join("\n")}`,
    );
  }

  lines.push(
    "## Contents",
    chapters
      .map((c) => `- **${c.id}. ${c.title}**: ${c.lessons.map((l) => l.concept).join(", ")}`)
      .join("\n"),
  );

  for (const c of chapters) {
    lines.push(`## Chapter ${c.id}. ${c.title}`, `Topic: ${c.topic}`, c.intro);
    c.lessons.forEach((l, i) => lines.push(...lessonText(l, `${c.id}${i + 1}`, sources)));
    if (c.labs.length)
      lines.push(
        `### Labs in chapter ${c.id}`,
        c.labs.map((lab) => `- **${lab.title}:** ${lab.blurb}`).join("\n"),
      );
  }

  lines.push("## People atlas", "The jobs behind the lessons, by team.");
  for (const team of [...new Set(roles.map((r) => r.team))]) {
    lines.push(`### ${team}`);
    for (const r of roles.filter((x) => x.team === team)) {
      const talks = (r.talksTo ?? []).map((id) => roles.find((x) => x.id === id)?.title ?? id).join(", ");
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
      `### Chapter ${c.id}. ${c.topic}`,
      Object.values(c.sources).map(([n, why, url]) => `- ${link(n, url)}: ${why}`).join("\n"),
    );
  if (amoretti)
    lines.push(
      "### Amoretti",
      Object.values(amoretti.sources ?? {}).map(([n, why, url]) => `- ${link(n, url)}: ${why}`).join("\n"),
    );
  return lines.filter(Boolean).join("\n\n") + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(new URL("./TEXTBOOK.md", import.meta.url), renderText());
