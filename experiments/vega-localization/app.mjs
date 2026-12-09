import {
  chapters,
  lessons,
  labs,
  glossary,
  sources,
  vega,
  team as roles,
  blueprint,
  problems,
} from "./content/book.mjs";
import {
  emptyState,
  readState,
  writeState,
  clearState,
  toggle,
  chapterProgress,
  bookProgress,
  neighbors,
  resumeLesson,
  filterGlossary,
  glossaryText,
  boldTokens,
  reviewPicks,
  parseRoute,
  EVIDENCE,
  FLOW,
} from "./logic.mjs";

const main = document.querySelector("main");
const notice = document.getElementById("notice");
let store = null;
try {
  store = window.localStorage;
} catch {
  /* Storage is optional. */
}
let state = store ? readState(store) : emptyState();
let persists = Boolean(store);
let pendingQuery = "";
let firstRender = true;

const save = () => {
  persists = Boolean(store) && writeState(store, state);
};
const announce = (text) => {
  notice.textContent = text;
};

// ---- DOM helpers: every string goes through text nodes, never innerHTML ----
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids.flat(2).filter((k) => k != null && k !== false));
  return n;
};
const rich = (s) => boldTokens(s).map((t) => (t.bold ? el("strong", {}, t.text) : t.text));
const para = (s, cls) => el("p", { class: cls }, rich(s));
const link = (path, text, cls) => el("a", { href: `#${path}`, class: cls }, text);
const safeUrl = (u) => (/^https?:\/\//.test(u) ? u : null);
const ext = (url, text) =>
  safeUrl(url)
    ? el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, text, " ↗")
    : text;
const h2 = (text, id) => el("h2", { id }, text);
const crumb = (...parts) =>
  el(
    "nav",
    { class: "crumb", "aria-label": "Breadcrumb" },
    parts.flatMap((p, i) => (i ? [el("span", { "aria-hidden": "true" }, "/"), p] : [p])),
  );
const head = (kicker, title, lead) => [
  el("header", { class: "page-head" }, [
    el("p", { class: "kicker" }, kicker),
    el("h1", {}, title),
    lead ? para(lead, "lead") : null,
  ]),
];
const note = (text) => el("p", { class: "note", role: "note" }, text);
const byId = (items, id) => items.find((x) => x.id === id);
const chapterOf = (lessonId) => chapters.find((c) => byId(c.lessons, lessonId));
const progressBar = (done, total, label) =>
  el("progress", { max: total, value: done, "aria-label": label });

const badge = (label) => el("span", { class: "tag-ev", "data-label": label }, label);

function refLinks(keys = []) {
  const items = keys.map((k) => {
    const s = sources[k];
    return s ? el("li", {}, ext(s[2], s[0])) : el("li", {}, k);
  });
  return items.length ? el("ul", { class: "ref-inline" }, items) : null;
}

// Rotate choices by a per-question offset so the key is not always in the first slot.
const shiftOf = (id, salt) => [...id + salt].reduce((v, ch) => v + ch.charCodeAt(0), 0) % 3;
const LETTERS = "ABC";

/** A 3-choice question; `onAnswer(index)` fires on every pick, feedback is rendered in place. */
function quiz(q, id, salt, current, onAnswer) {
  const shift = shiftOf(id, salt);
  const order = [0, 1, 2].map((j) => (shift + j) % 3);
  const feedback = el("div", { class: "feedback", role: "status" });
  const buttons = order.map((idx, pos) =>
    el(
      "button",
      {
        type: "button",
        class: "choice",
        "aria-pressed": "false",
        onclick: () => show(idx, true),
      },
      el("span", { class: "choice-key", "aria-hidden": "true" }, LETTERS[pos]),
      q.choices[idx],
    ),
  );
  function show(idx, fresh) {
    const right = idx === q.answer;
    buttons.forEach((b, pos) => {
      const mine = order[pos] === idx;
      b.setAttribute("aria-pressed", String(mine));
      b.classList.toggle("is-right", mine && right);
      b.classList.toggle("is-wrong", mine && !right);
    });
    feedback.replaceChildren(
      el("strong", {}, right ? "Correct. " : "Not quite. "),
      ...rich(q.why),
    );
    if (fresh) onAnswer(idx, right);
  }
  if ([0, 1, 2].includes(current)) show(current, false);
  return [el("div", { class: "choices" }, buttons), feedback];
}

function mountLab(lab) {
  const root = el("div", { class: "lab" });
  try {
    lab.mount(root);
  } catch (err) {
    console.error(err);
    root.replaceChildren(
      el("p", { class: "note", role: "alert" }, "This lab could not start. The rest of the page still works."),
    );
  }
  return root;
}

function labCard(lab, level = "h3") {
  const titleId = `lab-${lab.id}`;
  return el("section", { class: "lab-card", "aria-labelledby": titleId }, [
    el(level, { id: titleId }, lab.title),
    para(lab.blurb, "muted"),
    mountLab(lab),
  ]);
}

// ---- Routes. Each returns {title, nodes} ----
function home() {
  const total = bookProgress(chapters, state);
  const resume = resumeLesson(lessons, state);
  const started = state.studied.length > 0 || Boolean(state.last);
  const nodes = [];
  if (problems.length)
    nodes.push(note(`Some content did not load, so parts of the book are missing: ${problems.join("; ")}`));
  nodes.push(
    el("section", { class: "cover" }, [
      el("p", { class: "kicker" }, "A bottom-up field guide"),
      el("h1", {}, "Rebuild Vega"),
      para("A bottom-up field guide to Niantic Spatial's localization world model", "lead"),
      para(
        "Imagine you are interviewing to rebuild Vega from the ground up. Where would you start? This book climbs the stack in order: camera geometry, the research Vega inherits, the data engine, how training episodes are sampled, the model architecture, training, systems and serving, and finally evaluation and the whiteboard answer. Every lesson says what you would have to build, which algorithm and data it needs, which trade-off decides it, and what Niantic has actually said.",
        "pitch",
      ),
      el("div", { class: "cover-actions" }, [
        link("blueprint", "See the blueprint", "btn btn-primary"),
        resume
          ? link(`lesson/${resume.id}`, started ? `Continue: ${resume.title}` : "Start with chapter A", "btn")
          : null,
        link("labs", "Try the labs", "btn"),
      ]),
      el("div", { class: "progress-block" }, [
        el("span", {}, `Reading progress ${total.done} of ${total.total} lessons`),
        progressBar(total.done, total.total || 1, "Lessons studied"),
      ]),
    ]),
  );
  nodes.push(
    el("section", { "aria-labelledby": "cards-h" }, [
      h2("Where to go", "cards-h"),
      el("div", { class: "grid-3" }, [
        el("a", { class: "card card-link", href: "#blueprint" }, [
          el("h3", {}, "Blueprint"),
          para(`The whole system as a bottom-up stack of ${blueprint.length} layers and one data-flow strip.`, "muted"),
          el("span", { class: "small" }, "Open the blueprint →"),
        ]),
        el("a", { class: "card card-link", href: "#vega" }, [
          el("h3", {}, "Vega profile"),
          para("Every fact, date and benchmark number from Niantic, labeled by source, and what is not published.", "muted"),
          el("span", { class: "small" }, "Read the profile →"),
        ]),
        el("a", { class: "card card-link", href: "#labs" }, [
          el("h3", {}, "Labs"),
          para(`${labs.length} interactive labs: RANSAC, map size, sampling, losses, latency and calibration.`, "muted"),
          el("span", { class: "small" }, "Try the labs →"),
        ]),
        el("a", { class: "card card-link", href: "#team" }, [
          el("h3", {}, "Team"),
          para(`${roles.length} roles on an illustrative team that could rebuild Vega, and how they work together.`, "muted"),
          el("span", { class: "small" }, "Meet the team →"),
        ]),
        el("a", { class: "card card-link", href: "explainer.html" }, [
          el("h3", {}, "Quick 10-minute explainer"),
          para("The earlier short page: how Vega finds where a photo was taken, with verified and inferred claims.", "muted"),
          el("span", { class: "small" }, "Open the explainer →"),
        ]),
        el("a", { class: "card card-link", href: "TEXTBOOK.md", download: true }, [
          el("h3", {}, "Text edition"),
          para("The whole book as one Markdown file: every lesson, code sketch, the blueprint, team, glossary and sources.", "muted"),
          el("span", { class: "small" }, "Download ↓"),
        ]),
      ]),
    ]),
  );
  nodes.push(
    el("section", { "aria-labelledby": "stack-h" }, [
      h2("The ladder, from geometry up to the interview answer", "stack-h"),
      para("Each chapter stands on the one below it. Start at the bottom with what a camera pose is and climb to the system you would draw on the whiteboard.", "muted"),
      stack(),
    ]),
  );
  nodes.push(
    el("section", { "aria-labelledby": "read-h" }, [
      h2("How to read this book", "read-h"),
      el("div", { class: "grid-3" }, [
        el("div", { class: "card" }, [
          el("h3", {}, "Fast route"),
          para("Open the blueprint, read each chapter intro, answer the check in every lesson, and run the labs. Skip the deeper sections."),
        ]),
        el("div", { class: "card" }, [
          el("h3", {}, "Full route"),
          para("Go through chapters A to H in order. Each lesson goes from a definition to an example, what we know about Vega, how a team builds it, and an interview question."),
        ]),
        el("div", { class: "card" }, [
          el("h3", {}, "Evidence labels"),
          para("Niantic has published no Vega paper. Every claim says where it comes from, and every design guess is marked Inferred."),
          link("vega", "See the legend →", "small"),
        ]),
      ]),
    ]),
  );
  return { title: "Home", nodes };
}

function stack() {
  const rail = el("div", { class: "stack-rail", "aria-hidden": "true" });
  rail.innerHTML =
    '<svg viewBox="0 0 16 100" preserveAspectRatio="none"><line x1="8" y1="100" x2="8" y2="8" vector-effect="non-scaling-stroke"/><path d="M2 12 8 2l6 10" fill="none" vector-effect="non-scaling-stroke"/></svg>';
  const steps = [...chapters].reverse().map((c) => {
    const p = chapterProgress(c, state);
    return el("li", {}, [
      el("a", { class: "stack-step", href: `#chapter/${c.id}` }, [
        el("span", { class: "badge-letter" }, c.id),
        el("span", { class: "stack-text" }, [
          el("span", { class: "kicker" }, c.topic),
          el("span", { class: "stack-title" }, c.title),
        ]),
        el("span", { class: "stack-meta" }, [
          el("span", {}, `${p.done} of ${p.total} studied`),
          progressBar(p.done, p.total || 1, `Chapter ${c.id} lessons studied`),
        ]),
      ]),
    ]);
  });
  return el("div", { class: "stack" }, [
    el("p", { class: "stack-end stack-top small muted" }, "Top: evaluation and the interview answer"),
    rail,
    el("ol", { class: "stack-list" }, steps),
    el("p", { class: "stack-end stack-bottom small muted" }, "Bottom: geometry and camera physics"),
  ]);
}

function chapterPage(id) {
  const c = byId(chapters, id);
  if (!c) return notFound();
  const i = chapters.indexOf(c);
  const p = chapterProgress(c, state);
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  return {
    title: `Chapter ${c.id}: ${c.title}`,
    nodes: [
      crumb(link("home", "Home"), `Chapter ${c.id}`),
      ...head(`Chapter ${c.id} · ${c.topic}`, c.title, c.intro),
      el("div", { class: "progress-block" }, [
        el("span", {}, `${p.done} of ${p.total} lessons studied`),
        progressBar(p.done, p.total || 1, "Lessons studied in this chapter"),
      ]),
      h2("Lessons", "lessons-h"),
      el(
        "ol",
        { class: "lesson-list", "aria-labelledby": "lessons-h" },
        c.lessons.map((l) =>
          el("li", {}, [
            el("a", { href: `#lesson/${l.id}`, class: "lesson-link" }, [
              el(
                "span",
                { class: state.studied.includes(l.id) ? "tick is-on" : "tick" },
                state.studied.includes(l.id) ? "✓" : "",
              ),
              el("span", { class: "lesson-link-text" }, [
                el("span", { class: "kicker" }, l.concept),
                el("span", { class: "lesson-link-title" }, l.title),
              ]),
              state.studied.includes(l.id) ? el("span", { class: "sr" }, "Studied") : null,
            ]),
          ]),
        ),
      ),
      c.labs.length ? h2(c.labs.length > 1 ? "Labs" : "Lab", "labs-h") : null,
      c.labs.map((lab) => labCard(lab)),
      el("nav", { class: "pager", "aria-label": "Chapters" }, [
        prev ? link(`chapter/${prev.id}`, `← Chapter ${prev.id}`) : link("home", "← Home"),
        next ? link(`chapter/${next.id}`, `Chapter ${next.id} →`) : link("review", "Review →"),
      ]),
    ],
  };
}

function section(title, ...body) {
  return el("section", { class: "sec" }, [el("h2", {}, title), ...body]);
}

function lessonPage(id) {
  const l = byId(lessons, id);
  if (!l) return notFound();
  const c = chapterOf(id);
  const { prev, next } = neighbors(lessons, id);
  state.last = id;
  save();

  const gated = Boolean(l.predict) && !Number.isInteger(state.predicts[id]);
  const body = el("div", { class: "lesson-body" });
  const lockBody = (locked) => {
    body.toggleAttribute("inert", locked);
    if (locked) body.setAttribute("aria-hidden", "true");
    else body.removeAttribute("aria-hidden");
    body.classList.toggle("is-locked", locked);
  };

  const refs = (l.refs ?? []).filter((k) => sources[k]);
  const mark = el("button", {
    type: "button",
    class: "btn",
    id: "mark",
    "aria-pressed": String(state.studied.includes(id)),
  });
  const flag = el("button", {
    type: "button",
    class: "btn",
    id: "flag",
    "aria-pressed": String(state.flagged.includes(id)),
  });
  const saved = el("span", { class: "small muted", role: "status" });
  const paint = () => {
    const done = state.studied.includes(id);
    const flagged = state.flagged.includes(id);
    mark.setAttribute("aria-pressed", String(done));
    mark.classList.toggle("btn-primary", !done);
    mark.textContent = done ? "Studied ✓" : "Mark as studied";
    flag.setAttribute("aria-pressed", String(flagged));
    flag.textContent = flagged ? "Flagged for review" : "Flag for review";
    saved.textContent = persists ? "Progress stays in this browser." : "Progress lasts for this visit only.";
  };
  mark.onclick = () => {
    state.studied = toggle(state.studied, id, !state.studied.includes(id));
    save();
    paint();
    announce(state.studied.includes(id) ? "Marked as studied" : "Study mark removed");
  };
  flag.onclick = () => {
    state.flagged = toggle(state.flagged, id, !state.flagged.includes(id));
    save();
    paint();
    announce(state.flagged.includes(id) ? "Flagged for review" : "Review flag removed");
  };

  const askAnswer = el("div", { class: "ask-answer", id: "ask-answer", hidden: true }, para(l.ask?.[1] ?? ""));
  const askBtn = el(
    "button",
    { type: "button", class: "btn", "aria-expanded": "false", "aria-controls": "ask-answer" },
    "Show what a strong answer contains",
  );
  askBtn.onclick = () => {
    const open = askAnswer.hidden;
    askAnswer.hidden = !open;
    askBtn.setAttribute("aria-expanded", String(open));
    askBtn.textContent = open ? "Hide the strong answer" : "Show what a strong answer contains";
  };

  body.append(
    ...[
      para(l.definition, "definition"),
      section("Why it matters", para(l.why)),
      section("Example", para(l.example)),
      el("aside", { class: "box vega-box", "aria-labelledby": "vega-h" }, [
        el("h2", { id: "vega-h" }, "What we know about Vega"),
        el(
          "ul",
          { class: "ev-list" },
          (l.vega ?? []).map(([label, text]) => el("li", {}, [badge(label), " ", rich(text)])),
        ),
      ]),
      section("How a team builds it", para(l.insider)),
      l.code
        ? el("section", { class: "sec", "aria-labelledby": "code-h" }, [
            el("h2", { id: "code-h" }, "Sketch in code"),
            el(
              "pre",
              { class: "code", tabindex: "0", role: "region", "aria-label": `Code sketch, ${l.code.lang}` },
              el("code", { class: `language-${l.code.lang}` }, l.code.text),
            ),
          ])
        : null,
      l.fact ? el("aside", { class: "box fact", "aria-labelledby": "fact-h" }, [el("h2", { id: "fact-h" }, "Stand-out fact"), para(l.fact)]) : null,
      el("aside", { class: "box trap", "aria-labelledby": "trap-h" }, [el("h2", { id: "trap-h" }, "Common trap"), para(l.trap)]),
      section("Going deeper", para(l.deeper)),
      el("section", { class: "sec" }, [
        el("h2", {}, "Notes to keep"),
        el("ul", { class: "jots" }, (l.jots ?? []).map((j) => el("li", {}, j))),
      ]),
      el("section", { class: "sec" }, [
        el("h2", {}, "Terms"),
        el(
          "dl",
          { class: "terms" },
          (l.terms ?? []).flatMap(([t, d]) => [
            el("dt", {}, el("a", { href: "#glossary", onclick: () => (pendingQuery = t) }, t)),
            el("dd", {}, d),
          ]),
        ),
      ]),
      l.check
        ? el("section", { class: "sec quiz", "aria-labelledby": "check-h" }, [
            el("h2", { id: "check-h" }, "Check yourself"),
            para(l.check.q, "quiz-q"),
            ...quiz(l.check, id, "check", state.answers[id], (idx, right) => {
              state.answers[id] = idx;
              if (!right) state.flagged = toggle(state.flagged, id, true);
              save();
              paint();
            }),
          ])
        : null,
      l.ask
        ? el("section", { class: "sec", "aria-labelledby": "ask-h" }, [
            el("h2", { id: "ask-h" }, "Interview question"),
            para(l.ask[0], "quiz-q"),
            askBtn,
            askAnswer,
          ])
        : null,
      refs.length
        ? el("section", { class: "sec" }, [
            el("h2", {}, "Sources"),
            el(
              "ul",
              { class: "sources-list" },
              refs.map((k) => el("li", {}, [ext(sources[k][2], sources[k][0]), el("p", { class: "small muted" }, sources[k][1])])),
            ),
          ])
        : null,
    ].filter(Boolean),
  );

  const nodes = [crumb(link("home", "Home"), link(`chapter/${c.id}`, `Chapter ${c.id} · ${c.topic}`), l.concept)];
  nodes.push(
    ...head(
      `Chapter ${c.id} · lesson ${c.lessons.indexOf(l) + 1} of ${c.lessons.length}`,
      l.title,
    ),
  );
  if (l.predict) {
    const q = l.predict;
    const card = el("section", { class: "box predict", "aria-labelledby": "predict-h" }, [
      el("h2", { id: "predict-h" }, "Predict first"),
      para(q.q, "quiz-q"),
    ]);
    const holder = el("div", {});
    holder.append(
      ...quiz(q, id, "predict", state.predicts[id], (idx) => {
        state.predicts[id] = idx;
        save();
        lockBody(false);
        announce("Lesson unlocked");
      }),
    );
    card.append(holder, el("p", { class: "small muted" }, "Answer to read the lesson. A wrong guess is the point."));
    nodes.push(card);
  }
  lockBody(gated);
  nodes.push(body);
  paint();
  nodes.push(
    el("div", { class: "read-bottom" }, [mark, flag, saved]),
    el("nav", { class: "pager", "aria-label": "Lessons" }, [
      prev ? link(`lesson/${prev.id}`, `← ${prev.title}`) : link(`chapter/${c.id}`, "← Chapter"),
      next ? link(`lesson/${next.id}`, `${next.title} →`) : link("review", "Review →"),
    ]),
  );
  return { title: l.title, nodes };
}

function labsPage() {
  return {
    title: "Labs",
    nodes: [
      ...head("Interactive labs", "Labs: try the numbers yourself", "Each lab changes one or two inputs and shows what moves. Starting values already show the point."),
      ...chapters
        .filter((c) => c.labs.length)
        .map((c) =>
          el("section", { "aria-labelledby": `ch-${c.id}` }, [
            h2(`Chapter ${c.id} · ${c.topic}`, `ch-${c.id}`),
            el(
              "div",
              { class: "grid-2" },
              c.labs.map((lab) =>
                el("a", { class: "card card-link", href: `#lab/${lab.id}` }, [
                  el("h3", {}, lab.title),
                  para(lab.blurb, "muted"),
                  el("span", { class: "small" }, "Open the lab →"),
                ]),
              ),
            ),
          ]),
        ),
      labs.length ? null : note("No labs loaded."),
    ],
  };
}

function labPage(id) {
  const lab = byId(labs, id);
  if (!lab) return notFound();
  return {
    title: lab.title,
    nodes: [
      crumb(link("labs", "Labs"), `Chapter ${lab.chapter}`),
      ...head(`Lab · chapter ${lab.chapter}`, lab.title, lab.blurb),
      mountLab(lab),
      el("p", {}, link(`chapter/${lab.chapter}`, `Back to chapter ${lab.chapter}`, "small")),
    ],
  };
}

const LEGEND_TEXT = {
  "Niantic says": "Stated in a Niantic post about Vega or Niantic Spatial. True to them, not independently checked.",
  "Published research": "From a paper or project page, by Niantic or others. Not stated to be inside Vega.",
  Reported: "Third-party press, such as MIT Technology Review.",
  Inferred: "A reasoned design guess about how Vega probably works. Marked so you can challenge it.",
  Illustrative: "Made-up numbers for teaching. Never a real figure.",
};

const table = (cols, rows, label) =>
  el("div", { class: "table-wrap", role: "region", "aria-label": label, tabindex: "0" }, [
    el("table", { class: "table" }, [
      el("thead", {}, el("tr", {}, cols.map((c) => el("th", { scope: "col" }, c)))),
      el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c) => el("td", {}, c))))),
    ]),
  ]);

const legend = () =>
  el("dl", { class: "legend" }, EVIDENCE.flatMap((l) => [el("dt", {}, badge(l)), el("dd", {}, LEGEND_TEXT[l])]));

function vegaPage() {
  if (!vega) return { title: "Vega", nodes: [...head("Profile", "Vega"), note("The Vega profile did not load.")] };
  const v = vega;
  return {
    title: v.name,
    nodes: [
      ...head("Vega profile", "Vega: what we know, and what is not published", v.summary),
      el("p", {}, [link("blueprint", "See how a rebuild is laid out →", "btn"), " ", el("a", { class: "btn", href: "explainer.html" }, "Quick 10-minute explainer")]),
      section("How to read the evidence labels", legend()),
      section(
        "What we know",
        el(
          "ul",
          { class: "ev-list" },
          (v.facts ?? []).map((f) => el("li", {}, [badge(f.label), " ", rich(f.text), refLinks(f.refs)])),
        ),
      ),
      section(
        "Timeline",
        el(
          "ol",
          { class: "timeline" },
          (v.timeline ?? []).map((t) =>
            el("li", {}, [el("span", { class: "year" }, t.year), el("div", {}, [rich(t.event), " ", badge(t.label), refLinks(t.refs)])]),
          ),
        ),
      ),
      section(
        "Capabilities",
        table(
          ["Capability", "What it does", "Numbers Niantic gives", "Evidence"],
          (v.capabilities ?? []).map((c) => [el("strong", {}, c.name), c.what, c.numbers, [badge(c.label), refLinks(c.refs)]]),
          "Capabilities",
        ),
      ),
      section(
        "Benchmark table",
        table(
          ["Method", "Mapping time", "Average", ...(v.benchmarkDatasets ?? [])],
          (v.benchmarks ?? []).map((r) => [r.method, r.mapping, `${r.avg} cm`, ...r.sets.map((x) => `${x} cm`)]),
          "Benchmark table, mean position error",
        ),
        para(v.benchmarkNote ?? "", "small muted"),
      ),
      section(
        "Map-free leaderboard",
        table(
          ["Rank", "Method", "Error (lower is better)", "Note"],
          (v.leaderboard ?? []).map((r) => [String(r.rank), r.method, r.error, r.note]),
          "Map-free relocalization leaderboard",
        ),
        para(v.leaderboardNote ?? "", "small muted"),
      ),
      section(
        "What is not published",
        el("ul", { class: "plain" }, (v.openQuestions ?? []).map((q) => el("li", {}, q))),
      ),
      section("Sources", sourceList(v.sources ?? {})),
    ],
  };
}

function sourceList(set) {
  return el(
    "ul",
    { class: "sources-list" },
    Object.values(set).map(([name, why, url]) => el("li", {}, [ext(url, name), el("p", { class: "small muted" }, why)])),
  );
}

function flowStrip() {
  const row = (label, steps) =>
    el("div", { class: "flow-row" }, [
      el("h3", {}, label),
      el(
        "ol",
        { class: "flow-strip" },
        steps.map(([name, ev]) => el("li", {}, [el("span", { class: "flow-name" }, name), badge(ev)])),
      ),
    ]);
  return el("div", { class: "flow-block" }, [
    row("At map time (once per place)", FLOW.mapTime),
    row("At query time (every photo)", FLOW.queryTime),
    para("Niantic says the mapping images are not needed after the neural map exists, so the query side reads only the map. Stage names between the ends are inferred.", "small muted"),
  ]);
}

function layerItem(l, n, total) {
  const panelId = `layer-${l.id}`;
  const lessonChip = (id) => {
    const target = byId(lessons, id);
    return target ? link(`lesson/${id}`, target.title, "chip") : el("span", { class: "chip" }, id);
  };
  const panel = el("div", { class: "layer-panel", id: panelId, hidden: true }, [
    el("h4", {}, "What you must build"),
    para(l.builds),
    el("h4", {}, "Key decisions"),
    el("ul", { class: "plain bullets" }, (l.decisions ?? []).map((d) => el("li", {}, d))),
    el("h4", {}, "What we know"),
    el("ul", { class: "ev-list" }, (l.evidence ?? []).map(([label, text]) => el("li", {}, [badge(label), " ", rich(text)]))),
    refLinks(l.refs),
    el("h4", {}, "Learn it"),
    el("div", { class: "chips" }, [
      byId(chapters, l.chapter) ? link(`chapter/${l.chapter}`, `Chapter ${l.chapter}`, "chip is-on") : el("span", { class: "chip is-on" }, `Chapter ${l.chapter}`),
      ...(l.lessons ?? []).map(lessonChip),
    ]),
  ]);
  const btn = el(
    "button",
    { type: "button", class: "layer-btn", "aria-expanded": "false", "aria-controls": panelId },
    [
      el("span", { class: "badge-letter", "aria-hidden": "true" }, String(n)),
      el("span", { class: "stack-text" }, [
        el("span", { class: "kicker" }, `Layer ${n} of ${total} · chapter ${l.chapter}`),
        el("span", { class: "stack-title" }, l.name),
        el("span", { class: "muted small" }, l.oneLine),
      ]),
      el("span", { class: "layer-chevron", "aria-hidden": "true" }, "+"),
    ],
  );
  const setOpen = (open) => {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    btn.querySelector(".layer-chevron").textContent = open ? "−" : "+";
  };
  btn.onclick = () => setOpen(panel.hidden);
  const item = el("li", { class: "layer" }, [btn, panel]);
  item.setOpen = setOpen;
  return item;
}

function blueprintPage() {
  const total = blueprint.length;
  // Data is ordered bottom to top; draw top first so the bottom layer sits at the bottom of the page.
  const items = blueprint.map((l, i) => layerItem(l, i + 1, total)).reverse();
  let allOpen = false;
  const toggleAll = el("button", { type: "button", class: "btn" }, "Expand all layers");
  toggleAll.onclick = () => {
    allOpen = !allOpen;
    items.forEach((it) => it.setOpen(allOpen));
    toggleAll.textContent = allOpen ? "Collapse all layers" : "Expand all layers";
  };
  return {
    title: "Blueprint",
    nodes: [
      ...head(
        "Blueprint",
        "The whole system, bottom up",
        `Rebuilding a Vega-like localization model means building ${total} layers in order. Each layer rests on the one below it. Open a layer to see what you must build, the trade-offs, what is known about Vega, and the lessons that teach it.`,
      ),
      total ? null : note("The blueprint did not load."),
      section("How one query flows", flowStrip()),
      el("section", { "aria-labelledby": "layers-h" }, [
        el("div", { class: "layers-head" }, [h2("The stack", "layers-h"), toggleAll]),
        el("p", { class: "stack-end small muted" }, "Top: what customers measure"),
        el("ol", { class: "layers", "aria-labelledby": "layers-h" }, items),
        el("p", { class: "stack-end small muted" }, "Bottom: the physics of cameras"),
      ]),
      section("Evidence labels", legend()),
    ],
  };
}

function teamPage() {
  const teams = [...new Set(roles.map((r) => r.team))];
  const first = (s) => String(s).split(/(?<=\.)\s/)[0];
  return {
    title: "Team",
    nodes: [
      ...head("Team", "Who would rebuild Vega", "Click a role to see a plausible day, what the person is measured on, the tools they use and who they work with."),
      note("Illustrative team design. This is a made-up team built from what the work requires, not Niantic Spatial's organization. Niantic has not published how its team is structured."),
      roles.length ? null : note("The team page did not load."),
      el("section", { "aria-labelledby": "org-h" }, [
        h2("Org map", "org-h"),
        el(
          "div",
          { class: "org-map" },
          teams.map((t) =>
            el("div", { class: "org-col" }, [
              el("h3", {}, t),
              el("ul", { class: "plain" }, roles.filter((r) => r.team === t).map((r) => el("li", {}, link(`team/${r.id}`, r.title)))),
            ]),
          ),
        ),
      ]),
      ...teams.map((t, i) =>
        el("section", { "aria-labelledby": `team-${i}` }, [
          h2(t, `team-${i}`),
          el(
            "div",
            { class: "grid-3" },
            roles
              .filter((r) => r.team === t)
              .map((r) => el("a", { class: "card card-link", href: `#team/${r.id}` }, [el("h3", {}, r.title), para(first(r.does), "muted")])),
          ),
        ]),
      ),
    ],
  };
}

function rolePage(id) {
  const r = byId(roles, id);
  if (!r) return notFound();
  const list = (items) => el("ul", { class: "plain" }, (items ?? []).map((x) => el("li", {}, x)));
  return {
    title: r.title,
    nodes: [
      crumb(link("team", "Team"), r.team),
      ...head(r.team, r.title, r.does),
      note("Illustrative role. Not a Niantic Spatial job description."),
      section("A day in the job", para(r.day)),
      el("div", { class: "grid-2" }, [section("Measured on", list(r.kpis)), section("Tools", list(r.tools))]),
      section("How people get here and grow", para(r.path)),
      section(
        "Works most with",
        el(
          "div",
          { class: "chips" },
          (r.talksTo ?? []).map((t) => {
            const other = byId(roles, t);
            return other ? link(`team/${t}`, other.title, "chip") : el("span", { class: "chip" }, t);
          }),
        ),
      ),
    ],
  };
}

function glossaryPage() {
  const input = el("input", { id: "gloss-q", type: "search", autocomplete: "off", value: pendingQuery, placeholder: "Search terms and meanings" });
  pendingQuery = "";
  const count = el("span", { class: "small muted", role: "status" });
  const listEl = el("dl", { class: "terms gloss" });
  let shown = glossary;
  const paintList = () => {
    shown = filterGlossary(glossary, input.value);
    count.textContent = `${shown.length} of ${glossary.length} terms`;
    listEl.replaceChildren(
      ...shown.flatMap((g) => [
        el("dt", {}, g.term),
        el("dd", {}, [g.meaning, " ", link(`lesson/${g.lesson}`, "Lesson →", "small")]),
      ]),
    );
  };
  input.oninput = paintList;
  const copy = el("button", { type: "button", class: "btn" }, "Copy all shown");
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(glossaryText(shown));
      announce(`Copied ${shown.length} terms`);
      copy.textContent = "Copied ✓";
    } catch {
      announce("Copy was blocked by the browser");
      copy.textContent = "Copy blocked";
    }
  };
  paintList();
  return {
    title: "Glossary",
    nodes: [
      ...head("Glossary", "Every term, in plain words", "Terms are defined where each lesson first uses them. Search, then copy the list."),
      el("div", { class: "lab-row gloss-tools" }, [
        el("div", { class: "field" }, [el("label", { for: "gloss-q" }, "Search"), input]),
        copy,
        count,
      ]),
      listEl,
    ],
  };
}

function sourcesPage() {
  const groups = chapters.map((c) => [`Chapter ${c.id} · ${c.topic}`, c.sources]);
  if (vega) groups.push(["Vega profile", vega.sources ?? {}]);
  return {
    title: "Sources",
    nodes: [
      ...head("Sources", "Where the numbers come from", "Every real figure in a lesson points to one of these. Niantic has published no Vega paper, so each Vega claim says whether Niantic, published research or the press is the source."),
      ...groups.map(([t, set], i) => el("section", { "aria-labelledby": `src-${i}` }, [h2(t, `src-${i}`), sourceList(set)])),
      section(
        "Your data",
        para("Progress and quiz answers stay in this browser under one key. There are no accounts and nothing is uploaded."),
        el("button", { type: "button", class: "btn", onclick: clearData }, "Clear local study data"),
      ),
    ],
  };
}

function clearData() {
  if (!window.confirm("Clear your progress, answers and review flags in this browser?")) return;
  if (store) clearState(store);
  state = emptyState();
  announce("Local study data cleared");
  render();
}

function reviewPage() {
  const picks = reviewPicks(state, lessons, 5);
  return {
    title: "Review",
    nodes: [
      ...head("Review", "Answer the checks again", "Up to five lessons: the ones you flagged first, then the ones you studied most recently."),
      picks.length
        ? picks.map((l) =>
            el("section", { class: "card review-card" }, [
              el("p", { class: "kicker" }, link(`lesson/${l.id}`, l.title)),
              para(l.check?.q ?? "", "quiz-q"),
              ...(l.check ? quiz(l.check, l.id, "check", undefined, () => {}) : []),
            ]),
          )
        : note("Nothing to review yet. Mark a lesson as studied, or flag one, and it will appear here."),
      section(
        "Your data",
        el("button", { type: "button", class: "btn", onclick: clearData }, "Clear local study data"),
      ),
    ],
  };
}

function notFound() {
  return { title: "Not found", nodes: [...head("Not found", "That page is not in this book"), el("p", {}, link("home", "Back to home →", "btn"))] };
}

// ---- Router ----
const NAV = { chapter: "home", lesson: "home", lab: "labs", notfound: "" };
function view({ name, id }) {
  switch (name) {
    case "home": return home();
    case "chapter": return chapterPage(id);
    case "lesson": return lessonPage(id);
    case "labs": return labsPage();
    case "lab": return labPage(id);
    case "blueprint": return blueprintPage();
    case "vega": return vegaPage();
    case "team": return id ? rolePage(id) : teamPage();
    case "glossary": return glossaryPage();
    case "sources": return sourcesPage();
    case "review": return reviewPage();
    default: return notFound();
  }
}

function render() {
  const route = parseRoute(location.hash);
  let result;
  try {
    result = view(route);
  } catch (err) {
    console.error(err);
    result = { title: "Error", nodes: [...head("Error", "This page could not be drawn"), note("Something went wrong on this page. Try another route."), link("home", "Back to home →", "btn")] };
  }
  main.dataset.route = route.name;
  main.replaceChildren(...result.nodes.flat().filter(Boolean));
  document.title = `${result.title} · Rebuild Vega`;
  const active = NAV[route.name] ?? route.name;
  for (const a of document.querySelectorAll("[data-nav]")) {
    if (a.dataset.nav === active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  window.scrollTo(0, 0);
  const h1 = main.querySelector("h1");
  if (h1 && !firstRender) {
    h1.setAttribute("tabindex", "-1");
    h1.focus({ preventScroll: true });
  }
  firstRender = false;
}

// "#main" is not a route: the skip link only moves focus.
document.querySelector(".skip").addEventListener("click", (e) => {
  e.preventDefault();
  main.focus();
});
window.addEventListener("hashchange", render);
render();
