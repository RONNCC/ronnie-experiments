import { figures, labPlacement, figureProblems } from "./figures/index.mjs";
import { clampStep } from "./figures/ui.mjs";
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
  bookSpine,
  spineAround,
  redirectFor,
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
const loc = document.getElementById("loc");
const tocButton = document.getElementById("toc-button");
const tocDialog = document.getElementById("toc-dialog");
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

// ---- Book structure: numbering, contents, pager ----
const chapterNo = (c) => chapters.indexOf(c) + 1;
const lessonNo = new Map(chapters.flatMap((c) => c.lessons.map((l, i) => [l.id, `${chapterNo(c)}.${i + 1}`])));
const lessonHref = (id) => `ch/${chapterOf(id)?.id}/${id}`;
const spine = bookSpine(chapters);
const entryLabel = (e) => (e.kicker ? `${e.kicker}: ${e.title}` : e.title);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Where the reader is, for the header and the contents highlight. `lesson` follows the scroll.
let here = { path: "", lesson: "" };

function toc({ compact = false } = {}) {
  const group = (title, rows) =>
    el("section", { class: "toc-group" }, [el("h3", { class: "kicker" }, title), el("ol", { class: "toc-list" }, rows)]);
  const current = (path) => (here.path === path ? { "aria-current": "page" } : {});
  const row = (e) =>
    el("li", {}, el("a", { href: `#${e.path}`, class: "toc-row", ...current(e.path) }, [
      el("span", { class: "toc-num" }, e.part === "preface" ? "" : e.kicker),
      el("span", { class: "toc-text" }, e.title),
    ]));
  const lessonRow = (c, l) => {
    const fig = figures.get(l.id);
    return el("li", {}, el(
      "a",
      { href: `#ch/${c.id}/${l.id}`, class: "toc-row toc-lesson", ...(here.lesson === l.id ? { "aria-current": "location" } : {}) },
      [
        el("span", { class: "toc-num" }, lessonNo.get(l.id)),
        el("span", { class: "toc-text" }, [
          l.title,
          !compact && fig ? el("span", { class: "toc-fig" }, `Figure ${lessonNo.get(l.id)}: ${fig.title}`) : null,
        ]),
        state.studied.includes(l.id) ? [el("span", { class: "tick is-on", "aria-hidden": "true" }, "✓"), el("span", { class: "sr" }, "Studied")] : null,
      ],
    ));
  };
  const chapterRow = (e) => {
    const c = byId(chapters, e.path.slice(3));
    const p = chapterProgress(c, state);
    return el("li", { class: "toc-chapter" }, [
      el("a", { href: `#${e.path}`, class: "toc-row", ...current(e.path) }, [
        el("span", { class: "toc-num" }, e.kicker),
        el("span", { class: "toc-text" }, [e.title, compact ? null : el("span", { class: "toc-fig" }, e.sub)]),
        el("span", { class: "toc-meta" }, `${p.done} of ${p.total}`),
      ]),
      el("ol", { class: "toc-lessons" }, c.lessons.map((l) => lessonRow(c, l))),
    ]);
  };
  const part = (name) => spine.filter((e) => e.part === name);
  return el("nav", { class: "toc", "aria-label": "Contents" }, [
    group("Preface", part("preface").map(row)),
    group("Chapters", part("chapter").map(chapterRow)),
    group("Appendices", part("appendix").map(row)),
    group("Back matter", part("back").map(row)),
  ]);
}

const pagerLink = (e, dir) =>
  el("a", { href: `#${e.path}`, class: `pager-link pager-${dir}` }, [
    el("span", { class: "small muted" }, dir === "prev" ? "← Previous" : "Next →"),
    el("span", {}, entryLabel(e)),
  ]);

function pager({ prev, next }) {
  if (!prev && !next) return null;
  return el("nav", { class: "pager", "aria-label": "Previous and next page" }, [
    prev ? pagerLink(prev, "prev") : el("span"),
    next ? pagerLink(next, "next") : null,
  ]);
}

// ---- Routes. Each returns {title, nodes, mount?, key?, pager?} ----
function home() {
  const total = bookProgress(chapters, state);
  const resume = resumeLesson(lessons, state);
  const started = state.studied.length > 0 || Boolean(state.last);
  const nodes = [];
  const missing = [...problems, ...figureProblems];
  if (missing.length) nodes.push(note(`Some content did not load, so parts of the book are missing: ${missing.join("; ")}`));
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
        started && resume
          ? link(lessonHref(resume.id), `Continue reading: ${lessonNo.get(resume.id)} ${resume.title}`, "btn btn-primary")
          : link("blueprint", "Start reading", "btn btn-primary"),
        started ? link("blueprint", "Start from the preface", "btn") : null,
      ]),
      el("div", { class: "progress-block" }, [
        el("span", {}, `Reading progress ${total.done} of ${total.total} lessons`),
        progressBar(total.done, total.total || 1, "Lessons studied"),
      ]),
      para("Each chapter is one long scroll. Read on the left; the figure on the right follows the part you are reading. Every claim about Vega carries an evidence label, and design guesses are marked Inferred.", "small muted"),
      el("p", { class: "small" }, [
        el("a", { href: "explainer.html" }, "Quick 10-minute explainer"),
        " · ",
        el("a", { href: "TEXTBOOK.md", download: true }, "Text edition ↓"),
      ]),
    ]),
  );
  nodes.push(el("section", { "aria-labelledby": "toc-h" }, [h2("Contents", "toc-h"), toc()]));
  return { title: "Title page", nodes };
}

/** One lesson: heading, then a grid of the sticky figure and the prose blocks that drive it. */
function lessonSection(l, no) {
  const id = l.id;
  const fig = figures.get(id);
  const ctl = {
    id,
    fig,
    step: 0,
    mounted: false,
    body: el("div", { class: "fig-body" }),
    stepEl: el("p", { class: "fig-step" }, fig?.steps[0] ?? ""),
  };
  const refs = (l.refs ?? []).filter((k) => sources[k]);
  const sub = (title, ...body) => el("section", { class: "sec" }, [el("h3", {}, title), ...body]);
  const block = (step, ...kids) => el("div", { class: "block", "data-step": step, "data-lesson": id }, kids);

  const mark = el("button", { type: "button", class: "btn" });
  const flag = el("button", { type: "button", class: "btn" });
  const saved = el("span", { class: "small muted", role: "status" });
  ctl.paint = () => {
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
    ctl.paint();
    announce(state.studied.includes(id) ? "Marked as studied" : "Study mark removed");
  };
  flag.onclick = () => {
    state.flagged = toggle(state.flagged, id, !state.flagged.includes(id));
    save();
    ctl.paint();
    announce(state.flagged.includes(id) ? "Flagged for review" : "Review flag removed");
  };
  ctl.paint();

  const askAnswer = el("div", { class: "ask-answer", id: `ask-answer-${id}`, hidden: true }, para(l.ask?.[1] ?? ""));
  const askBtn = el(
    "button",
    { type: "button", class: "btn", "aria-expanded": "false", "aria-controls": `ask-answer-${id}` },
    "Show what a strong answer contains",
  );
  askBtn.onclick = () => {
    const open = askAnswer.hidden;
    askAnswer.hidden = !open;
    askBtn.setAttribute("aria-expanded", String(open));
    askBtn.textContent = open ? "Hide the strong answer" : "Show what a strong answer contains";
  };

  // Phones: everything the figure puts after its SVG hides behind this button (see ctl.sortBody).
  const more = el("button", { type: "button", class: "fig-more", "aria-expanded": "false", hidden: true }, "Controls and notes");
  more.onclick = () => {
    const open = more.getAttribute("aria-expanded") !== "true";
    more.setAttribute("aria-expanded", String(open));
    panel.classList.toggle("is-open", open);
  };
  ctl.more = more;
  const panel = fig
    ? el("figure", { class: "fig-panel", "aria-labelledby": `figt-${id}` }, [
        el("div", { class: "fig-head" }, [el("span", { class: "fig-num" }, `Figure ${no}`), el("h3", { id: `figt-${id}`, class: "fig-title" }, fig.title)]),
        ctl.body,
        ctl.stepEl,
        more,
        el("figcaption", { class: "fig-cap" }, rich(fig.caption)),
      ])
    : el("aside", { class: "fig-panel fig-fallback", "aria-label": "Key points" }, [
        el("h3", { class: "fig-title" }, "Key points"),
        el("ul", { class: "jots" }, (l.jots ?? []).map((j) => el("li", {}, j))),
      ]);

  const end = block(5, mark, flag, saved);
  end.classList.add("lesson-end");
  const blocks = [
    block(0, para(l.definition, "definition")),
    block(1, sub("Why it matters", para(l.why))),
    block(2, sub("Example", para(l.example))),
    block(3, el("aside", { class: "box vega-box", "aria-labelledby": `vega-${id}` }, [
      el("h3", { id: `vega-${id}` }, "What we know about Vega"),
      el("ul", { class: "ev-list" }, (l.vega ?? []).map(([label, text]) => el("li", {}, [badge(label), " ", rich(text)]))),
    ])),
    block(
      4,
      sub("How a team builds it", para(l.insider)),
      l.code
        ? el("div", { class: "sketch" }, [
            el("h4", {}, "Sketch in code"),
            el(
              "pre",
              { class: "code", tabindex: "0", role: "region", "aria-label": `Code sketch, ${l.code.lang}` },
              el("code", { class: `language-${l.code.lang}` }, l.code.text),
            ),
          ])
        : null,
    ),
    block(
      5,
      l.fact ? el("aside", { class: "box fact", "aria-labelledby": `fact-${id}` }, [el("h3", { id: `fact-${id}` }, "Stand-out fact"), para(l.fact)]) : null,
      el("aside", { class: "box trap", "aria-labelledby": `trap-${id}` }, [el("h3", { id: `trap-${id}` }, "Common trap"), para(l.trap)]),
    ),
    block(5, sub("Going deeper", para(l.deeper))),
    block(
      5,
      sub("Notes to keep", el("ul", { class: "jots" }, (l.jots ?? []).map((j) => el("li", {}, j)))),
      sub(
        "Terms",
        el(
          "dl",
          { class: "terms" },
          (l.terms ?? []).flatMap(([t, d]) => [
            el("dt", {}, el("a", { href: "#glossary", onclick: () => (pendingQuery = t) }, t)),
            el("dd", {}, d),
          ]),
        ),
      ),
    ),
    l.check
      ? block(5, sub("Check yourself", para(l.check.q, "quiz-q"), ...quiz(l.check, id, "check", state.answers[id], (idx, right) => {
          state.answers[id] = idx;
          if (!right) state.flagged = toggle(state.flagged, id, true);
          save();
          ctl.paint();
        })))
      : null,
    l.ask ? block(5, sub("Interview question", para(l.ask[0], "quiz-q"), askBtn, askAnswer)) : null,
    refs.length
      ? block(5, sub("Sources", el("ul", { class: "sources-list" }, refs.map((k) => el("li", {}, [ext(sources[k][2], sources[k][0]), el("p", { class: "small muted" }, sources[k][1])])))))
      : null,
    end,
  ];

  const predict = l.predict
    ? el("section", { class: "box predict", "aria-labelledby": `predict-${id}` }, [
        el("h3", { id: `predict-${id}` }, "Predict first"),
        para(l.predict.q, "quiz-q"),
        ...quiz(l.predict, id, "predict", state.predicts[id], (idx) => {
          state.predicts[id] = idx;
          save();
        }),
        el("p", { class: "small muted" }, "Guess before you read on. A wrong guess is the point."),
      ])
    : null;

  ctl.scrolly = el("div", { class: "scrolly", "data-lesson": id }, [
    panel,
    el("div", { class: "prose" }, [fig ? el("p", { class: "fig-note small muted" }, [`Figure ${no}. `, rich(fig.caption)]) : null, predict, blocks]),
  ]);
  const node = el("section", { class: "lesson", id, "aria-labelledby": `h-${id}` }, [
    el("header", { class: "lesson-head" }, [
      el("p", { class: "kicker" }, l.concept),
      el("h2", { id: `h-${id}` }, [el("span", { class: "num" }, no), " ", l.title]),
    ]),
    ctl.scrolly,
  ]);
  return { node, ctl };
}

const interlude = (lab) =>
  el("section", { class: "interlude", id: `lab-${lab.id}`, "aria-labelledby": `labt-${lab.id}` }, [
    el("p", { class: "kicker" }, "Try it"),
    el("h2", { id: `labt-${lab.id}` }, lab.title),
    para(lab.blurb, "muted"),
    mountLab(lab),
  ]);

/**
 * Scroll engine for one chapter, with no scroll listeners:
 * one observer follows the block under the viewport middle and steps that lesson's figure,
 * one mounts figures about a viewport before they are needed, one marks a lesson studied at its last block.
 */
function engine(chapterEl, ctls) {
  const byLesson = new Map(ctls.map((x) => [x.id, x]));
  const blocks = [...chapterEl.querySelectorAll("[data-step]")];
  const bar = document.getElementById("read-bar");
  let active = null;

  const applyStep = (ctl, i) => {
    if (!ctl.fig) return;
    ctl.step = clampStep(i, ctl.fig.steps.length);
    ctl.stepEl.textContent = ctl.fig.steps[ctl.step];
    try {
      ctl.api?.setStep(ctl.step);
    } catch (err) {
      console.error(err);
    }
  };
  const mountFigure = (ctl) => {
    if (!ctl.fig || ctl.mounted) return;
    ctl.mounted = true;
    try {
      ctl.api = ctl.fig.mount(ctl.body, { reducedMotion });
      ctl.api?.setStep(ctl.step);
      // Phones collapse everything but the drawing; descend into wrappers that hold the SVG so their notes collapse too.
      let extras = 0;
      const classify = (node) => {
        for (const k of node.children) {
          if (k.matches("svg")) k.classList.add("fig-main");
          else if (k.querySelector("svg")) { k.classList.add("fig-main"); classify(k); }
          else { k.classList.add("fig-extra"); extras++; }
        }
      };
      classify(ctl.body);
      ctl.more.hidden = extras === 0;
    } catch (err) {
      console.error(err);
      ctl.api = null;
      ctl.body.replaceChildren(el("p", { class: "note", role: "alert" }, "This figure could not load. The text still works."));
    }
  };
  // Studied = the reader got to the lesson's last block after reading into the lesson, not by a deep link past it.
  const reached = (ctl) => {
    if (!ctl.seen || !ctl.endIn || state.studied.includes(ctl.id)) return;
    state.studied = toggle(state.studied, ctl.id, true);
    save();
    ctl.paint();
  };
  const activate = (block) => {
    if (block === active) return;
    active?.classList.remove("is-active");
    active = block;
    block.classList.add("is-active");
    chapterEl.classList.add("is-live");
    const ctl = byLesson.get(block.dataset.lesson);
    applyStep(ctl, Number(block.dataset.step));
    here.lesson = ctl.id;
    ctl.seen = true;
    reached(ctl);
    if (state.last !== ctl.id) {
      state.last = ctl.id;
      save();
    }
    bar.style.transform = `scaleX(${(blocks.indexOf(block) + 1) / blocks.length})`;
  };

  const steps = new IntersectionObserver(
    (entries) => {
      const hit = entries.filter((e) => e.isIntersecting).map((e) => e.target).sort((a, b) => blocks.indexOf(b) - blocks.indexOf(a))[0];
      if (hit) activate(hit);
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  const mounts = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        mounts.unobserve(e.target);
        mountFigure(byLesson.get(e.target.dataset.lesson));
      }
    },
    { rootMargin: "100% 0px" },
  );
  const ends = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const ctl = byLesson.get(e.target.dataset.lesson);
        ctl.endIn = e.isIntersecting;
        reached(ctl);
      }
    },
    { threshold: 0.6 },
  );
  blocks.forEach((b) => steps.observe(b));
  ctls.forEach((c) => c.fig && mounts.observe(c.scrolly));
  chapterEl.querySelectorAll(".lesson-end").forEach((b) => ends.observe(b));

  return () => {
    steps.disconnect();
    mounts.disconnect();
    ends.disconnect();
    bar.style.transform = "";
  };
}

function chapterPage(id) {
  const c = byId(chapters, id);
  if (!c) return notFound();
  const n = chapterNo(c);
  const p = chapterProgress(c, state);
  // A lab follows the lesson the figures registry names; any other lab closes the chapter.
  const after = new Map();
  const loose = [];
  for (const lab of c.labs) {
    const at = labPlacement[lab.id];
    if (c.lessons.some((l) => l.id === at)) after.set(at, [...(after.get(at) ?? []), lab]);
    else loose.push(lab);
  }
  const ctls = [];
  const body = c.lessons.flatMap((l, i) => {
    const { node, ctl } = lessonSection(l, `${n}.${i + 1}`);
    ctls.push(ctl);
    return [node, ...(after.get(l.id) ?? []).map(interlude)];
  });
  const chapterEl = el("article", { class: "chapter", "aria-labelledby": "ch-h" }, [
    el("header", { class: "ch-open" }, [
      el("p", { class: "kicker" }, `Chapter ${n} · ${c.topic}`),
      el("h1", { id: "ch-h" }, c.title),
      para(c.intro, "lead"),
      el("div", { class: "progress-block" }, [
        el("span", {}, `${p.done} of ${p.total} lessons studied`),
        progressBar(p.done, p.total || 1, "Lessons studied in this chapter"),
      ]),
      el("nav", { class: "ch-toc", "aria-labelledby": "in-ch" }, [
        el("h2", { id: "in-ch" }, "In this chapter"),
        el(
          "ol",
          { class: "toc-list" },
          c.lessons.map((l) =>
            el("li", {}, el("a", { href: `#ch/${c.id}/${l.id}`, class: "toc-row toc-lesson" }, [
              el("span", { class: "toc-num" }, lessonNo.get(l.id)),
              el("span", { class: "toc-text" }, l.title),
            ])),
          ),
        ),
      ]),
    ]),
    body,
    loose.map(interlude),
  ]);
  return { title: `Chapter ${n}: ${c.topic}`, nodes: [chapterEl], mount: () => engine(chapterEl, ctls) };
}

function labsPage() {
  return {
    title: "List of labs",
    nodes: [
      ...head("List of labs", "Labs: try the numbers yourself", "Each lab changes one or two inputs and shows what moves. Starting values already show the point. Each one also sits inside its chapter, right after the lesson it follows."),
      ...chapters
        .filter((c) => c.labs.length)
        .map((c) =>
          el("section", { "aria-labelledby": `ch-${c.id}` }, [
            h2(`Chapter ${chapterNo(c)} · ${c.topic}`, `ch-${c.id}`),
            el(
              "div",
              { class: "grid-2" },
              c.labs.map((lab) =>
                el("a", { class: "card card-link", href: `#ch/${c.id}/lab-${lab.id}` }, [
                  el("h3", {}, lab.title),
                  para(lab.blurb, "muted"),
                  el("span", { class: "small" }, "Open the lab in its chapter →"),
                ]),
              ),
            ),
          ]),
        ),
      labs.length ? null : note("No labs loaded."),
    ],
  };
}

function section(title, ...body) {
  return el("section", { class: "sec" }, [el("h2", {}, title), ...body]);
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
  if (!vega) return { title: "Vega", nodes: [...head("Preface", "Vega"), note("The Vega profile did not load.")] };
  const v = vega;
  return {
    title: v.name,
    nodes: [
      ...head("Preface", "Vega: what we know, and what is not published", v.summary),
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
    return target ? link(lessonHref(id), target.title, "chip") : el("span", { class: "chip" }, id);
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
      byId(chapters, l.chapter) ? link(`ch/${l.chapter}`, `Chapter ${chapterNo(byId(chapters, l.chapter))}`, "chip is-on") : el("span", { class: "chip is-on" }, `Chapter ${l.chapter}`),
      ...(l.lessons ?? []).map(lessonChip),
    ]),
  ]);
  const btn = el(
    "button",
    { type: "button", class: "layer-btn", "aria-expanded": "false", "aria-controls": panelId },
    [
      el("span", { class: "badge-letter", "aria-hidden": "true" }, String(n)),
      el("span", { class: "stack-text" }, [
        el("span", { class: "kicker" }, `Layer ${n} of ${total} · chapter ${byId(chapters, l.chapter) ? chapterNo(byId(chapters, l.chapter)) : l.chapter}`),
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
        "Preface",
        "The machine we are rebuilding",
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
      ...head("Appendix A", "Who would rebuild Vega", "Click a role to see a plausible day, what the person is measured on, the tools they use and who they work with."),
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
  const i = roles.indexOf(r);
  const roleEntry = (o) => ({ path: `team/${o.id}`, kicker: "", title: o.title });
  return {
    title: r.title,
    key: "team",
    pager: {
      prev: i > 0 ? roleEntry(roles[i - 1]) : spine.find((e) => e.path === "team"),
      next: i < roles.length - 1 ? roleEntry(roles[i + 1]) : spine.find((e) => e.path === "glossary"),
    },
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
        el("dd", {}, [g.meaning, " ", link(lessonHref(g.lesson), "Lesson →", "small")]),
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
      ...head("Appendix B", "Every term, in plain words", "Terms are defined where each lesson first uses them. Search, then copy the list."),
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
  const groups = chapters.map((c) => [`Chapter ${chapterNo(c)} · ${c.topic}`, c.sources]);
  if (vega) groups.push(["Vega profile", vega.sources ?? {}]);
  return {
    title: "Sources",
    nodes: [
      ...head("Appendix C", "Where the numbers come from", "Every real figure in a lesson points to one of these. Niantic has published no Vega paper, so each Vega claim says whether Niantic, published research or the press is the source."),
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
              el("p", { class: "kicker" }, link(lessonHref(l.id), `${lessonNo.get(l.id)} ${l.title}`)),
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
  return { title: "Not found", key: "notfound", nodes: [...head("Not found", "That page is not in this book"), el("p", {}, link("home", "Back to the title page →", "btn"))] };
}

// ---- Router ----
function view(route) {
  switch (route.name) {
    case "home": return home();
    case "ch": return chapterPage(route.id);
    case "labs": return labsPage();
    case "blueprint": return blueprintPage();
    case "vega": return vegaPage();
    case "team": return route.id ? rolePage(route.id) : teamPage();
    case "glossary": return glossaryPage();
    case "sources": return sourcesPage();
    case "review": return reviewPage();
    default: return notFound();
  }
}

let teardown = null;
let chapterShown = "";

/** Scroll to a lesson or lab anchor, or to the top; returns the heading to focus. */
function reveal(target) {
  const node = target ? document.getElementById(target) : null;
  if (!node) {
    window.scrollTo(0, 0);
    return main.querySelector("h1");
  }
  node.scrollIntoView();
  return node.querySelector("h2");
}

function focusHeading(h) {
  if (!h) return;
  h.setAttribute("tabindex", "-1");
  h.focus({ preventScroll: true });
}

function render() {
  const route = parseRoute(location.hash);
  const to = redirectFor(route, chapters);
  if (to) {
    location.replace(`#${to}`);
    return;
  }
  // Moving inside the chapter already on screen only scrolls.
  if (route.name === "ch" && route.id === chapterShown) {
    focusHeading(reveal(route.target));
    return;
  }
  teardown?.();
  teardown = null;
  let result;
  try {
    result = view(route);
  } catch (err) {
    console.error(err);
    result = { title: "Error", nodes: [...head("Error", "This page could not be drawn"), note("Something went wrong on this page. Try another route."), link("home", "Back to the title page →", "btn")] };
  }
  const key = result.key ?? (route.name === "ch" ? `ch/${route.id}` : route.name);
  const entry = spine.find((e) => e.path === key);
  const around = result.pager ?? spineAround(spine, key);
  main.dataset.route = route.name;
  main.replaceChildren(...result.nodes.flat().filter(Boolean), pager(around) ?? []);
  document.title = `${result.title} · Rebuild Vega`;
  here = { path: key, lesson: "" };
  loc.textContent = entry ? (entry.part === "chapter" ? `${entry.kicker} · ${entry.title}` : entry.kicker ? `${entry.kicker} · ${entry.title}` : entry.title) : "";
  for (const a of document.querySelectorAll("[data-nav]")) {
    if (a.dataset.nav === route.name) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  chapterShown = result.mount ? route.id : "";
  const focus = route.name === "ch" && result.mount ? reveal(route.target) : (window.scrollTo(0, 0), main.querySelector("h1"));
  if (!firstRender) focusHeading(focus);
  firstRender = false;
  teardown = result.mount?.() ?? null;
}

// ---- Contents drawer: a modal dialog, so focus stays inside and Esc closes it ----
tocButton.addEventListener("click", () => {
  tocDialog.querySelector(".toc-dialog-body").replaceChildren(toc({ compact: true }));
  tocDialog.showModal();
  tocButton.setAttribute("aria-expanded", "true");
  // Scroll the dialog itself; scrollIntoView would also move the page behind it.
  const cur = tocDialog.querySelector("[aria-current]");
  if (cur) {
    const d = tocDialog.getBoundingClientRect();
    const r = cur.getBoundingClientRect();
    tocDialog.scrollTop += r.top - d.top - (tocDialog.clientHeight - r.height) / 2;
  }
});
let tocNavigated = false;
tocDialog.addEventListener("close", () => {
  tocButton.setAttribute("aria-expanded", "false");
  // After a link click the route renders and focuses its own heading; otherwise return focus without scrolling.
  if (!tocNavigated) tocButton.focus({ preventScroll: true });
  tocNavigated = false;
});
tocDialog.addEventListener("click", (e) => {
  if (e.target === tocDialog || e.target.closest("a")) {
    tocNavigated = Boolean(e.target.closest("a"));
    tocDialog.close();
  }
});

// "#main" is not a route: the skip link only moves focus.
document.querySelector(".skip").addEventListener("click", (e) => {
  e.preventDefault();
  main.focus();
});
window.addEventListener("hashchange", render);
render();
