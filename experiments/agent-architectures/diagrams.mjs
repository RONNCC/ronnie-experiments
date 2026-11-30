// Inline-SVG diagram renderer for <figure class="diagram" data-diagram="NAME">.
// Static, no network. Visual language: accent outline = LLM call, plain box = code or tool,
// cylinder = data store, pill = human, dashed = untrusted / optional / feedback.

const W = 720;
const LH = 16; // main line height
const SH = 14.5; // sub line height
const CW = 7.1; // approx px per char at 13px
const SW = 6.3; // approx px per char at 11.5px

const STYLE = `
figure.diagram{--d-fg:var(--fg,var(--ink,CanvasText));--d-muted:var(--muted,color-mix(in srgb,CanvasText 68%,Canvas));--d-line:var(--border-strong,color-mix(in srgb,CanvasText 52%,Canvas));--d-surface:var(--surface,var(--paper,Canvas));--d-accent:var(--accent,var(--teal,light-dark(#0b6e99,#5cc2e8)));margin:1.6rem 0;padding:0}
figure.diagram .dg-scroll{overflow-x:auto}
figure.diagram svg{display:block;width:100%;min-width:640px;height:auto;font-family:inherit;font-size:13px;color:var(--d-fg)}
figure.diagram figcaption{margin-top:.6rem;font-size:.9rem;line-height:1.5;color:var(--d-muted);max-width:46rem}
figure.diagram .dg-key{margin:.3rem 0 0;font-size:.75rem;color:var(--d-muted)}
figure.diagram .dg-missing{padding:.8rem 1rem;border:1px dashed var(--d-line);color:var(--d-muted);font-size:.9rem}
.dg-shape{fill:var(--d-surface);stroke:var(--d-line);stroke-width:1.25}
.dg-llm .dg-shape{stroke:var(--d-accent);stroke-width:2.25}
.dg-untrusted .dg-shape{stroke-dasharray:5 3;stroke-width:1.75}
.dg-group{fill:none;stroke:var(--d-line);stroke-width:1;stroke-dasharray:3 4}
.dg-grouptitle{fill:var(--d-muted);font-size:11px;letter-spacing:.04em;text-transform:uppercase}
.dg-text{fill:var(--d-fg);font-size:13px}
.dg-sub{fill:var(--d-muted);font-size:11.5px}
.dg-note{fill:var(--d-muted);font-size:12px}
.dg-edge{fill:none;stroke:var(--d-fg);stroke-width:1.4;stroke-linejoin:round}
.dg-edge.dg-dash{stroke-dasharray:5 4}
.dg-edge.dg-plain{stroke:var(--d-line)}
.dg-arrow{fill:var(--d-fg)}
.dg-elabel{fill:var(--d-fg);font-size:11.5px;paint-order:stroke;stroke:var(--d-surface);stroke-width:4px;stroke-linejoin:round}
.dg-accent{stroke:var(--d-accent)}
.dg-accentfill{fill:var(--d-accent);fill-opacity:.09;stroke:var(--d-accent);stroke-width:1.75}
.dg-bold{font-weight:650}
`;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const f = (n) => Math.round(n * 10) / 10;

// ---------- spec helpers ----------
const N = (id, x, y, t, k = "plain", o = {}) => ({ id, x, y, t, k, ...o });
const E = (a, b, l = "", o = {}) => ({ a, b, l, ...o });
const T = (x, y, t, o = {}) => ({ x, y, t, ...o });
const G = (x, y, w, h, t = "") => ({ x, y, w, h, t });

function measure(n) {
  const lines = n.t.split("\n");
  let w = 0;
  let h = 16;
  for (const ln of lines) {
    if (ln.startsWith("~")) { w = Math.max(w, (ln.length - 1) * SW); h += SH; }
    else { w = Math.max(w, ln.length * CW); h += LH; }
  }
  n.w ??= Math.ceil(w + 28);
  n.h ??= Math.ceil(h - 2);
}

// ray from inside point (sx,sy) along (dx,dy) to the rect border
function exitPoint(n, sx, sy, dx, dy) {
  const hw = n.w / 2, hh = n.h / 2;
  const tx = dx > 0 ? (n.x + hw - sx) / dx : dx < 0 ? (n.x - hw - sx) / dx : Infinity;
  const ty = dy > 0 ? (n.y + hh - sy) / dy : dy < 0 ? (n.y - hh - sy) / dy : Infinity;
  const t = Math.min(tx, ty);
  return [sx + dx * t, sy + dy * t];
}

function ref(nodes, s) {
  const [id, off] = s.split("@");
  const n = nodes[id];
  if (!n) throw new Error(`unknown node ${id}`);
  const [ox, oy] = off ? off.split(",").map(Number) : [0, 0];
  return { n, sx: n.x + ox, sy: n.y + oy };
}

function edgePath(nodes, e) {
  const A = ref(nodes, e.a), B = ref(nodes, e.b);
  const via = e.via || [];
  const first = via[0] || [B.sx, B.sy];
  const last = via[via.length - 1] || [A.sx, A.sy];
  const gap = 1.5;
  let [x0, y0] = exitPoint(A.n, A.sx, A.sy, first[0] - A.sx, first[1] - A.sy);
  let [x1, y1] = exitPoint(B.n, B.sx, B.sy, last[0] - B.sx, last[1] - B.sy);
  const pts = [[x0, y0], ...via, [x1, y1]];
  // pull endpoints back by a hair so arrowheads do not touch strokes
  const pull = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + ((q[0] - p[0]) / d) * gap, p[1] + ((q[1] - p[1]) / d) * gap]; };
  pts[0] = pull(pts[0], pts[1]);
  pts[pts.length - 1] = pull(pts[pts.length - 1], pts[pts.length - 2]);
  return pts;
}

// ---------- renderers ----------
function nodeSvg(n) {
  measure(n);
  const x = n.x - n.w / 2, y = n.y - n.h / 2;
  let shape;
  if (n.k === "store") {
    const ry = 6;
    shape = `<path class="dg-shape" d="M${f(x)},${f(y + ry)} a${f(n.w / 2)},${ry} 0 0 1 ${f(n.w)},0 v${f(n.h - 2 * ry)} a${f(n.w / 2)},${ry} 0 0 1 ${f(-n.w)},0 z"/><path class="dg-shape" style="fill:none" d="M${f(x)},${f(y + ry)} a${f(n.w / 2)},${ry} 0 0 0 ${f(n.w)},0"/>`;
  } else if (n.k === "human") {
    shape = `<rect class="dg-shape" x="${f(x)}" y="${f(y)}" width="${f(n.w)}" height="${f(n.h)}" rx="${f(Math.min(n.h / 2, 22))}"/>`;
  } else {
    shape = `<rect class="dg-shape" x="${f(x)}" y="${f(y)}" width="${f(n.w)}" height="${f(n.h)}" rx="${n.k === "block" ? 2 : 7}"/>`;
  }
  const lines = n.t.split("\n");
  const total = lines.reduce((s, l) => s + (l.startsWith("~") ? SH : LH), 0);
  let cy = n.y - total / 2 + (n.k === "store" ? 3 : 0);
  let out = "";
  lines.forEach((ln, i) => {
    const sub = ln.startsWith("~");
    const hgt = sub ? SH : LH;
    cy += hgt;
    const cls = sub ? "dg-sub" : `dg-text${i === 0 && (lines.length > 1 || n.k === "llm") && !n.nobold ? " dg-bold" : ""}`;
    out += `<text class="${cls}" x="${f(n.x)}" y="${f(cy - (sub ? 4 : 4))}" text-anchor="middle">${esc(sub ? ln.slice(1) : ln)}</text>`;
  });
  const cls = n.k === "llm" ? "dg-llm" : n.k === "untrusted" ? "dg-untrusted" : "";
  return `<g class="${cls}">${shape}${out}</g>`;
}

function edgeSvg(nodes, e, mid) {
  const pts = edgePath(nodes, e);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])},${f(p[1])}`).join(" ");
  const cls = `dg-edge${e.d ? " dg-dash" : ""}${e.p ? " dg-plain" : ""}`;
  const ms = e.n ? "" : ` marker-end="url(#${mid}a)"`;
  const me = e.bi ? ` marker-start="url(#${mid}a)"` : "";
  let out = `<path class="${cls}" d="${d}"${ms}${me}/>`;
  if (e.l) {
    // longest segment
    let best = 0, bi = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      if (L > best) { best = L; bi = i; }
    }
    const [p, q] = [pts[bi], pts[bi + 1]];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    const vertical = Math.abs(q[0] - p[0]) < 1;
    let lx, ly, anchor;
    if (e.lp) { [lx, ly] = e.lp; anchor = e.la || "middle"; }
    else if (vertical) { lx = mx + 7; ly = my + 4; anchor = "start"; }
    else { lx = mx; ly = my - 6; anchor = "middle"; }
    const ls = String(e.l).split("\n");
    const tsp = ls.map((s, i) => `<tspan x="${f(lx)}" dy="${i ? 13 : 0}">${esc(s)}</tspan>`).join("");
    out += `<text class="dg-elabel" x="${f(lx)}" y="${f(ly)}" text-anchor="${anchor}">${tsp}</text>`;
  }
  return out;
}

function build(spec, idx) {
  const mid = `dg${idx}`;
  const nodes = {};
  for (const n of spec.nodes || []) { measure(n); nodes[n.id] = n; }
  const H = spec.h;
  let body = "";
  for (const g of spec.groups || []) {
    body += `<rect class="dg-group" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10"/>`;
    if (g.t) body += `<text class="dg-grouptitle" x="${g.x + 10}" y="${g.y + 15}">${esc(g.t)}</text>`;
  }
  if (spec.raw) body += spec.raw;
  for (const e of spec.edges || []) body += edgeSvg(nodes, e, mid);
  for (const n of spec.nodes || []) if (!n.ghost) body += nodeSvg(n);
  for (const t of spec.texts || []) {
    const ls = String(t.t).split("\n");
    const tsp = ls.map((s, i) => `<tspan x="${t.x}" dy="${i ? 15 : 0}">${esc(s)}</tspan>`).join("");
    body += `<text class="${t.b ? "dg-text dg-bold" : "dg-note"}" x="${t.x}" y="${t.y}" text-anchor="${t.a || "middle"}">${tsp}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${mid}t ${mid}d" focusable="false">
<title id="${mid}t">${esc(spec.title)}</title><desc id="${mid}d">${esc(spec.desc)}</desc>
<defs><marker id="${mid}a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-arrow" d="M0,0 L10,5 L0,10 z"/></marker></defs>
${body}
</svg>`;
}

// ---------- specs ----------
const S = {};

S["agent-loop"] = {
  title: "The agent loop", h: 320,
  desc: "A user gives a task to an LLM. The LLM either emits a tool call or a final answer. A tool call runs in the environment, the observation is appended to the context, and the LLM is called again with the longer context. Without a tool call the loop stops and the answer returns to the user.",
  cap: "An agent is an LLM called in a loop: act, observe, append, repeat. Everything else in this book is a variation on who decides the next step and what gets appended.",
  nodes: [
    N("user", 70, 110, "User\n~task", "human"),
    N("llm", 270, 110, "LLM\n~next step or answer", "llm"),
    N("tools", 520, 110, "Tools /\nenvironment", "plain"),
    N("ctx", 395, 235, "Context\n~messages + tool results", "store"),
  ],
  edges: [
    E("user", "llm", "task"),
    E("llm", "tools", "tool call"),
    E("tools", "ctx", "observation", { via: [[520, 235]], lp: [530, 190], la: "start" }),
    E("ctx", "llm", "re-prompt\nwith history", { via: [[270, 235]], lp: [262, 185], la: "end" }),
    E("llm", "user", "final answer (no tool call = stop)", { via: [[270, 40], [70, 40]] }),
  ],
  texts: [T(360, 303, "Also stops on: step cap · token or cost budget · human interrupt")],
};

S["augmented-llm"] = {
  title: "The augmented LLM", h: 330,
  desc: "An input goes into a central LLM and an output comes out. The LLM talks in both directions to three augmentations: retrieval (queries and results), tools (calls and responses) and memory (reads and writes).",
  cap: "The basic building block is a single LLM call that can generate its own search queries, choose tools and decide what to remember. Workflows and agents are compositions of this block.",
  nodes: [
    N("in", 70, 120, "Input", "human"),
    N("llm", 360, 120, "LLM", "llm", { w: 130, h: 56 }),
    N("out", 650, 120, "Output", "human"),
    N("ret", 150, 265, "Retrieval\n~search, RAG", "store"),
    N("tool", 360, 265, "Tools\n~APIs, code, MCP"),
    N("mem", 570, 265, "Memory\n~state across turns", "store"),
  ],
  edges: [
    E("in", "llm"), E("llm", "out"),
    E("llm@-30,0", "ret@30,0", "queries / results", { bi: true, lp: [190, 205], la: "middle" }),
    E("llm", "tool", "calls / responses", { bi: true, lp: [367, 200], la: "start" }),
    E("llm@30,0", "mem@-30,0", "read / write", { bi: true, lp: [545, 205], la: "middle" }),
  ],
};

S["react"] = {
  title: "ReAct: reason, act, observe", h: 305,
  desc: "A task enters an LLM. The LLM writes a Thought and then an Action. The action runs in a tool or environment, which returns an Observation. Thought, action and observation are appended to the trajectory and the LLM reads the whole trajectory again. The loop ends when the LLM emits Finish with an answer.",
  cap: "ReAct interleaves free-text reasoning with tool actions, so each observation can change the next thought. It is flexible and easy to debug, but every step re-reads a growing context and plans only one step ahead.",
  nodes: [
    N("fin", 200, 28, "Finish[answer]", "human"),
    N("task", 55, 125, "Task", "human"),
    N("llm", 200, 125, "LLM\n~Thought → Action", "llm", { w: 180, h: 60 }),
    N("env", 560, 125, "Tool / environment\n~search, lookup, code", "plain", { w: 200, h: 60 }),
    N("traj", 380, 240, "Trajectory\n~Thought₁ Action₁ Observation₁ Thought₂ …", "store", { w: 520 }),
  ],
  edges: [
    E("task", "llm"),
    E("llm@0,-14", "env@0,-14", "Action: Tool[input]"),
    E("env@0,14", "llm@0,14", "Observation"),
    E("llm", "fin", "stop", {}),
    E("llm", "traj@-180,0", "reads all", { bi: true, d: true }),
    E("env", "traj@180,0", "observation appended", { d: true }),
  ],
  texts: [T(360, 292, "Each step re-reads the full trajectory; no plan exists beyond the next action.")],
};

S["plan-execute"] = {
  title: "Plan-and-execute", h: 250,
  desc: "A task goes to a planner LLM that writes a multi-step plan. An executor LLM with tools takes the next step from the plan and runs it. After each step a replanner LLM looks at the result and either revises the plan or returns the final answer.",
  cap: "Planning up front gives a visible, checkable plan and lets the executor use a smaller model per step. The replanner is what keeps it from following a stale plan when a step fails.",
  nodes: [
    N("task", 50, 65, "Task", "human"),
    N("plan", 170, 65, "Planner\n~writes the plan", "llm"),
    N("steps", 330, 65, "Plan\n~step 1 … n", "store"),
    N("exec", 500, 65, "Executor\n~one step + tools", "llm"),
    N("tools", 655, 65, "Tools"),
    N("rep", 330, 185, "Replanner\n~check result", "llm"),
    N("ans", 170, 185, "Final answer", "human"),
  ],
  edges: [
    E("task", "plan"), E("plan", "steps", "writes"),
    E("steps", "exec", "next step", {}),
    E("exec", "tools", "", { bi: true }),
    E("exec", "rep", "step result", { via: [[500, 185]] }),
    E("rep", "steps", "revise plan", { lp: [338, 130], la: "start" }),
    E("rep", "ans", "done"),
  ],
};

S["rewoo"] = {
  title: "ReWOO: reasoning without observation", h: 320,
  desc: "A planner LLM reads the task and writes the whole plan once, using evidence placeholders such as #E1 and #E2 for tool results that do not exist yet. A worker runs each planned tool call in order, replaces placeholders with real results and stores the evidence. A solver LLM then reads the task, plan and evidence and writes the answer.",
  cap: "ReWOO decouples planning from observations: two LLM calls bracket a run of plain tool calls. That cuts repeated prompt tokens, but the plan cannot react to a surprising result.",
  nodes: [
    N("task", 42, 80, "Task", "human"),
    N("planner", 165, 80, "Planner\n~one LLM call", "llm"),
    N("plan", 335, 80, "Plan\n~steps with #E1, #E2 …", "store"),
    N("worker", 520, 80, "Worker\n~no LLM, runs tools"),
    N("tools", 670, 80, "Tools"),
    N("evid", 520, 200, "Evidence\n~#E1 = result …", "store"),
    N("solver", 335, 200, "Solver\n~one LLM call", "llm"),
    N("ans", 165, 200, "Answer", "human"),
  ],
  edges: [
    E("task", "planner"), E("planner", "plan"), E("plan", "worker"),
    E("worker", "tools", "", { bi: true }),
    E("worker", "evid", "fill #E"),
    E("evid", "solver"), E("plan", "solver", "task + plan", { lp: [343, 142], la: "start" }),
    E("solver", "ans"),
  ],
  texts: [T(360, 285, "Example plan: #E1 = Search[query] · #E2 = Lookup[#E1] · the solver answers from #E1, #E2")],
};

S["llmcompiler"] = {
  title: "LLMCompiler: planner, task fetching unit, parallel executor", h: 350,
  desc: "A planner LLM streams a task graph with dependencies. A task fetching unit dispatches each task as soon as its dependencies are resolved, substituting earlier results into later arguments. An executor runs independent tool calls in parallel. A joiner LLM reads the results and either returns the answer or sends the work back to the planner to replan.",
  cap: "LLMCompiler treats function calls like a compiler treats instructions: plan a dependency graph, then run independent calls concurrently. Latency drops when the work is parallel; the joiner restores the ability to replan.",
  nodes: [
    N("task", 38, 125, "Task", "human"),
    N("plan", 145, 125, "Planner\n~streams task DAG", "llm"),
    N("tfu", 345, 125, "Task fetching unit\n~dispatch when deps ready", "plain", { w: 190, h: 56 }),
    N("a", 570, 70, "Tool A"),
    N("b", 570, 125, "Tool B"),
    N("c", 570, 180, "Tool C\n~needs $1 from A"),
    N("join", 345, 270, "Joiner\n~answer or replan", "llm"),
    N("ans", 570, 270, "Final answer", "human"),
  ],
  groups: [G(485, 12, 170, 210, "Parallel executor")],
  edges: [
    E("task", "plan"), E("plan", "tfu"),
    E("tfu@95,-10", "a@-60,0", "", { bi: true }),
    E("tfu@95,0", "b@-60,0", "", { bi: true }),
    E("tfu@95,10", "c@-60,0", "", { bi: true }),
    E("tfu", "join", "results", { lp: [352, 205], la: "start" }),
    E("join", "ans", "answer"),
    E("join", "plan", "replan", { d: true, via: [[145, 270]], lp: [137, 205], la: "end" }),
  ],
  texts: [T(15, 338, "Example DAG: 1 search(A)   2 search(B)   3 join($1, $2)", { a: "start" })],
};

S["reflexion"] = {
  title: "Reflexion: act, evaluate, reflect, retry", h: 320,
  desc: "An actor LLM acts in an environment and produces a trajectory. An evaluator scores the trajectory as pass or fail or with a reward. A self-reflection LLM turns the failure into a short verbal lesson. The lesson is stored in an episodic memory buffer, and the actor reads it at the start of the next trial.",
  cap: "Reflexion learns across attempts without updating weights: failure signals become written lessons that sit in the prompt of the next trial. It needs a trustworthy evaluator such as unit tests; a vague one teaches the wrong lesson.",
  nodes: [
    N("actor", 130, 90, "Actor\n~acts using task + memory", "llm", { w: 190, h: 56 }),
    N("env", 380, 90, "Environment\n~tests, tools, game"),
    N("eval", 600, 90, "Evaluator\n~score, pass / fail", "llm", { w: 150, h: 56 }),
    N("refl", 600, 215, "Self-reflection\n~why it failed", "llm", { w: 150, h: 56 }),
    N("mem", 330, 215, "Episodic memory\n~reflections from past trials", "store", { w: 220 }),
  ],
  edges: [
    E("actor", "env", "actions"),
    E("env", "eval", "trajectory"),
    E("eval", "refl", "failure signal"),
    E("refl", "mem", "lesson"),
    E("mem", "actor", "read at next trial", { via: [[130, 215]], lp: [120, 160], la: "end" }),
  ],
  texts: [T(360, 295, "Trial t fails → lesson written → trial t+1 starts with the lesson in context. No gradient updates.")],
};

S["tree-search"] = {
  title: "LATS: language agent tree search", h: 385,
  desc: "On the left, a search tree: each node is a state and each edge is an action proposed by the LLM, with one highlighted path. On the right, the six steps repeated each iteration: select a promising node, expand it by sampling actions, evaluate with an LLM value function, simulate to a terminal state in the environment, backpropagate the result up the path, and reflect on failures.",
  cap: "LATS adapts Monte Carlo tree search to LLM agents: sample several candidate actions, score them, and keep a tree so a bad branch can be abandoned rather than patched. It buys accuracy with many more LLM and environment calls.",
  groups: [G(15, 10, 320, 365, "Search tree"), G(375, 10, 330, 365, "One iteration")],
  nodes: [
    N("r", 175, 65, "s₀", "plain", { w: 44, h: 28 }),
    N("a1", 80, 145, "a₁", "plain", { w: 44, h: 28 }),
    N("a2", 175, 145, "a₂", "llm", { w: 44, h: 28 }),
    N("a3", 270, 145, "a₃", "plain", { w: 44, h: 28 }),
    N("b1", 125, 230, "b₁", "plain", { w: 44, h: 28 }),
    N("b2", 225, 230, "b₂", "llm", { w: 44, h: 28 }),
    N("c1", 225, 310, "✓", "llm", { w: 44, h: 28 }),
    N("s1", 540, 58, "1 Select\n~UCT: value + exploration"),
    N("s2", 540, 113, "2 Expand\n~LLM samples n actions", "llm"),
    N("s3", 540, 168, "3 Evaluate\n~LLM value + self-check", "llm"),
    N("s4", 540, 223, "4 Simulate\n~roll out in environment"),
    N("s5", 540, 278, "5 Backpropagate\n~update values on path"),
    N("s6", 540, 333, "6 Reflect\n~lesson from failed rollouts", "llm"),
  ],
  edges: [
    E("r", "a1", "", { n: true, p: true }), E("r", "a2", "", { n: true, p: true }), E("r", "a3", "", { n: true, p: true }),
    E("a2", "b1", "", { n: true, p: true }), E("a2", "b2", "", { n: true, p: true }), E("b2", "c1", "", { n: true, p: true }),
    E("s1", "s2"), E("s2", "s3"), E("s3", "s4"), E("s4", "s5"), E("s5", "s6"),
    E("s6", "s1", "", { d: true, via: [[670, 333], [670, 58]] }),
  ],
  texts: [T(25, 360, "Node = state · edge = action · accent = chosen path", { a: "start" })],
};

S["codeact"] = {
  title: "CodeAct: code as the action space", h: 270,
  desc: "A task goes to an LLM. Instead of a JSON tool call, the LLM writes a block of Python. A sandboxed interpreter with libraries and tool functions runs it and returns stdout or a traceback. The LLM reads the output, fixes errors or writes more code, and finally answers.",
  cap: "One code action can loop, branch and compose several tools, and errors arrive as ordinary tracebacks the model can fix. The price is a sandbox you must build and trust less than a fixed tool list.",
  nodes: [
    N("task", 50, 115, "Task", "human"),
    N("llm", 200, 115, "LLM\n~writes Python action", "llm", { w: 180, h: 56 }),
    N("sb", 550, 115, "Sandboxed interpreter\n~libraries, tool functions,\n~state persists across turns", "plain", { w: 210, h: 80 }),
    N("ans", 200, 220, "Final answer", "human"),
  ],
  edges: [
    E("task", "llm"),
    E("llm@0,-14", "sb@0,-14", "code"),
    E("sb@0,14", "llm@0,14", "stdout / traceback"),
    E("llm", "ans", "done"),
  ],
};

S["chaining"] = {
  title: "Workflow: prompt chaining", h: 220,
  desc: "An input goes through a fixed sequence of LLM calls. After the first call a programmatic gate checks the intermediate output. If it passes, the next LLM calls continue and produce the output. If it fails, the chain exits or retries.",
  cap: "Chaining trades latency for accuracy by making each LLM call an easier task. The gate is ordinary code, so the control flow is predictable and every intermediate result is inspectable.",
  nodes: [
    N("in", 42, 90, "Input", "human"),
    N("l1", 155, 90, "LLM 1\n~outline", "llm"),
    N("gate", 275, 90, "Gate\n~code check"),
    N("l2", 395, 90, "LLM 2\n~draft", "llm"),
    N("l3", 510, 90, "LLM 3\n~polish", "llm"),
    N("out", 650, 90, "Output", "human"),
    N("exit", 275, 190, "Exit / retry"),
  ],
  edges: [E("in", "l1"), E("l1", "gate"), E("gate", "l2", "pass"), E("l2", "l3"), E("l3", "out"), E("gate", "exit", "fail", { d: true })],
};

S["routing"] = {
  title: "Workflow: routing", h: 290,
  desc: "An input goes to a router, which is an LLM or a classifier. The router picks one of several specialised handlers, each with its own prompt, tools or model size. The chosen handler produces the output.",
  cap: "Routing separates concerns so each handler's prompt is tuned for one kind of input. It also sends easy requests to cheaper models. It only works when classification is accurate.",
  nodes: [
    N("in", 50, 140, "Input", "human"),
    N("router", 200, 140, "Router\n~LLM or classifier", "llm"),
    N("h1", 430, 50, "Handler A\n~refunds, tools + policy", "llm"),
    N("h2", 430, 140, "Handler B\n~technical support", "llm"),
    N("h3", 430, 230, "Handler C\n~FAQ, small model", "llm"),
    N("out", 650, 140, "Output", "human"),
  ],
  edges: [
    E("in", "router"),
    E("router", "h1", "", {}), E("router", "h2"), E("router", "h3"),
    E("h1", "out"), E("h2", "out"), E("h3", "out"),
  ],
};

S["parallelization"] = {
  title: "Workflow: parallelization (sectioning and voting)", h: 360,
  desc: "Two variants. Sectioning: an input is split into independent subtasks, each handled by its own LLM call in parallel, and code aggregates the results. Voting: the same task is sent to several LLM calls in parallel and code picks the result by majority or threshold.",
  cap: "Sectioning buys speed and focus; voting buys confidence. In both, aggregation is deterministic code, not another LLM call, which keeps the join cheap and testable.",
  groups: [G(15, 10, 690, 165, "Sectioning: different subtasks"), G(15, 190, 690, 165, "Voting: same task, several tries")],
  nodes: [
    N("i1", 60, 92, "Input", "human"),
    N("s1", 270, 55, "LLM: check A", "llm"), N("s2", 270, 95, "LLM: check B", "llm"), N("s3", 270, 135, "LLM: check C", "llm"),
    N("g1", 470, 95, "Aggregate\n~code"),
    N("o1", 640, 95, "Output", "human"),
    N("i2", 60, 272, "Input", "human"),
    N("v1", 270, 235, "LLM: try 1", "llm"), N("v2", 270, 275, "LLM: try 2", "llm"), N("v3", 270, 315, "LLM: try 3", "llm"),
    N("g2", 470, 275, "Vote\n~majority / threshold"),
    N("o2", 640, 275, "Output", "human"),
  ],
  edges: [
    E("i1", "s1"), E("i1", "s2"), E("i1", "s3"), E("s1", "g1"), E("s2", "g1"), E("s3", "g1"), E("g1", "o1"),
    E("i2", "v1"), E("i2", "v2"), E("i2", "v3"), E("v1", "g2"), E("v2", "g2"), E("v3", "g2"), E("g2", "o2"),
  ],
};

S["orchestrator-workers"] = {
  title: "Workflow: orchestrator-workers", h: 290,
  desc: "An input goes to an orchestrator LLM that decides at run time which subtasks are needed. It delegates each subtask to a worker LLM. The number of workers is not fixed in advance. A synthesizer combines the worker results into the output.",
  cap: "Unlike parallelization, the subtasks are not predefined: the orchestrator chooses them from the input, for example which files a change touches. That flexibility costs predictability and tokens.",
  nodes: [
    N("in", 50, 140, "Input", "human"),
    N("orch", 195, 140, "Orchestrator\n~decides subtasks", "llm"),
    N("w1", 395, 55, "Worker 1", "llm"), N("w2", 395, 140, "Worker 2", "llm"), N("w3", 395, 225, "Worker n\n~count chosen at run time", "llm", { w: 190 }),
    N("syn", 595, 140, "Synthesizer", "llm"),
    N("out", 670, 235, "Output", "human"),
  ],
  edges: [
    E("in", "orch"),
    E("orch", "w1", "subtask"), E("orch", "w2"), E("orch", "w3", "", { d: true }),
    E("w1", "syn"), E("w2", "syn"), E("w3", "syn"),
    E("syn", "out", "", { via: [[595, 235]] }),
  ],
};

S["evaluator-optimizer"] = {
  title: "Workflow: evaluator-optimizer", h: 230,
  desc: "An input goes to a generator LLM that produces a response. An evaluator LLM judges it against criteria. If accepted the response becomes the output; if rejected the evaluator returns feedback and the generator tries again.",
  cap: "Use it when criteria are clear and feedback measurably improves the result, as in translation or multi-round search. Cap the number of rounds, or a picky evaluator loops forever.",
  nodes: [
    N("in", 50, 100, "Input", "human"),
    N("gen", 215, 100, "Generator\n~writes / revises", "llm"),
    N("eval", 440, 100, "Evaluator\n~judges vs criteria", "llm"),
    N("out", 650, 100, "Output", "human"),
  ],
  edges: [
    E("in", "gen"),
    E("gen@0,-12", "eval@0,-12", "response", { lp: [328, 78] }),
    E("eval@0,14", "gen@0,14", "feedback", { d: true, lp: [328, 128] }),
    E("eval", "out", "accepted"),
  ],
  texts: [T(360, 205, "Loop ends on accept or a maximum number of rounds.")],
};

S["supervisor"] = {
  title: "Multi-agent: supervisor", h: 300,
  desc: "A user request goes to a supervisor LLM. The supervisor sends a subtask to one of several worker agents and receives the result back. Workers do not talk to each other. When the supervisor decides the work is done it returns the final answer.",
  cap: "A supervisor keeps control centralised: one place decides who acts next, so behaviour is easy to trace. It becomes the bottleneck and a single point of confusion as the worker list grows.",
  nodes: [
    N("user", 90, 60, "User", "human"),
    N("sup", 360, 60, "Supervisor\n~routes, merges, decides when done", "llm", { w: 250 }),
    N("ans", 630, 60, "Final answer", "human"),
    N("w1", 130, 215, "Research agent\n~search tools", "llm"),
    N("w2", 360, 215, "Coding agent\n~sandbox tools", "llm"),
    N("w3", 590, 215, "Review agent\n~read-only tools", "llm"),
  ],
  edges: [
    E("user", "sup", "request"), E("sup", "ans", "result"),
    E("sup", "w1", "", { bi: true }), E("sup", "w2", "", { bi: true }), E("sup", "w3", "", { bi: true }),
  ],
  texts: [T(360, 285, "Control always returns to the supervisor after each worker step.")],
};

S["hierarchical"] = {
  title: "Multi-agent: hierarchical teams", h: 340,
  desc: "A top supervisor delegates to team supervisors. Each team supervisor manages its own workers and returns a team result upward. The top supervisor combines team results into the final answer.",
  cap: "Hierarchy bounds each supervisor's span of control and context: a team supervisor only sees its own workers. Every extra level adds latency, tokens and a place for information to get lost.",
  groups: [G(25, 125, 325, 200, "Team A"), G(370, 125, 325, 200, "Team B")],
  nodes: [
    N("top", 360, 50, "Top supervisor\n~splits goal across teams", "llm", { w: 230 }),
    N("ta", 187, 175, "Team A supervisor", "llm"),
    N("tb", 532, 175, "Team B supervisor", "llm"),
    N("a1", 105, 280, "Worker A1", "llm"), N("a2", 270, 280, "Worker A2", "llm"),
    N("b1", 450, 280, "Worker B1", "llm"), N("b2", 615, 280, "Worker B2", "llm"),
  ],
  edges: [
    E("top", "ta", "", { bi: true }), E("top", "tb", "", { bi: true }),
    E("ta", "a1", "", { bi: true }), E("ta", "a2", "", { bi: true }),
    E("tb", "b1", "", { bi: true }), E("tb", "b2", "", { bi: true }),
  ],
};

S["swarm-handoff"] = {
  title: "Multi-agent: swarm with handoffs", h: 320,
  desc: "A user talks to whichever agent currently holds control, here a triage agent. The triage agent can transfer control to a billing agent or a refund agent by calling a handoff tool. After a handoff the new agent replies to the user directly. All agents work from the same conversation history unless a filter trims it.",
  cap: "In handoff designs there is no central controller: the active agent decides to transfer control, and a handoff is just a tool call such as transfer_to_billing. It is simple and fast, and hard to reason about once many agents can hand off to each other.",
  nodes: [
    N("user", 55, 115, "User", "human"),
    N("tri", 250, 115, "Triage agent\n~holds control", "llm", { w: 150 }),
    N("bill", 560, 50, "Billing agent", "llm"),
    N("ref", 560, 180, "Refund agent", "llm"),
    N("hist", 360, 255, "Shared conversation history\n~optionally filtered at each handoff", "store", { w: 290, h: 46 }),
  ],
  edges: [
    E("user", "tri", "", { bi: true }),
    E("tri", "bill", "transfer_to_billing", { bi: true, lp: [400, 65], la: "middle" }),
    E("tri", "ref", "transfer_to_refund", { bi: true, lp: [400, 175], la: "middle" }),
    E("bill", "ref", "", { d: true, bi: true }),
  ],
  texts: [T(360, 300, "Control moves with the handoff; there is no supervisor. Dashed: peers can hand off to each other.")],
};

S["blackboard"] = {
  title: "Multi-agent: blackboard", h: 320,
  desc: "Several specialist agents read from and write to a shared blackboard that holds facts, partial results and hypotheses. They do not message each other. A controller looks at the board state and picks which agent acts next, until a solution is on the board.",
  cap: "The blackboard is a shared workspace: agents coordinate through the data, not through direct messages. It suits problems where the next useful contributor depends on what is already known.",
  nodes: [
    N("ctl", 360, 40, "Controller\n~picks next agent from board state", "llm", { w: 260 }),
    N("bb", 360, 165, "Blackboard\n~facts · partial results · hypotheses", "store", { w: 260, h: 80 }),
    N("a1", 105, 90, "Researcher", "llm"),
    N("a2", 615, 90, "Coder", "llm"),
    N("a3", 105, 240, "Critic", "llm"),
    N("a4", 615, 240, "Writer", "llm"),
  ],
  edges: [
    E("a1", "bb", "", { bi: true }), E("a2", "bb", "", { bi: true }), E("a3", "bb", "", { bi: true }), E("a4", "bb", "", { bi: true }),
    E("ctl", "bb", "reads state", { d: true }),
    E("ctl", "a1", "", { d: true }), E("ctl", "a2", "", { d: true }),
  ],
  texts: [T(360, 305, "Dashed: the controller reads the board and activates one agent at a time. Agents never message each other.")],
};

S["debate"] = {
  title: "Multi-agent: debate", h: 290,
  desc: "A question is sent to several LLM agents. Each writes an initial answer. In each later round every agent reads the other agents' answers and revises its own. After a fixed number of rounds the answers converge and a final answer is taken by consensus, majority vote or a judge.",
  cap: "Debate uses disagreement between independent samples to improve factuality and reasoning. It multiplies cost by agents times rounds and can converge on a confident wrong answer.",
  groups: [G(150, 15, 330, 260, "Rounds 1 … R")],
  nodes: [
    N("q", 60, 142, "Question", "human"),
    N("a", 315, 70, "Agent A", "llm"), N("b", 315, 142, "Agent B", "llm"), N("c", 315, 215, "Agent C", "llm"),
    N("fin", 620, 142, "Final answer\n~consensus, vote\n~or judge", "human", { w: 160, h: 70 }),
  ],
  edges: [
    E("q", "a"), E("q", "b"), E("q", "c"),
    E("a", "b", "", { bi: true }), E("b", "c", "", { bi: true }),
    E("b", "fin", "after R rounds"),
  ],
  texts: [T(315, 262, "each round: read the others' answers, revise", { })],
};

S["memory-tiers"] = {
  title: "Memory tiers", h: 400,
  desc: "Top: an OS-style memory hierarchy. Inside the context window sit system instructions, an editable working context and a rolling queue of recent messages. Outside the window, recall storage keeps the full message history and archival storage keeps long-term documents. The agent moves data between tiers with function calls. Bottom: the same ideas by kind of content: working, episodic, semantic and procedural memory.",
  cap: "MemGPT-style tiering treats the context window like RAM and external stores like disk, with the model paging data in and out. The bottom row is the CoALA vocabulary for what is remembered, which cuts across the tiers.",
  groups: [G(15, 10, 340, 235, "In the context window: small, fast, costly"), G(385, 10, 320, 235, "Outside the window: large, slow, cheap")],
  nodes: [
    N("sys", 185, 60, "System instructions\n~read-only", "plain", { w: 270 }),
    N("wc", 185, 128, "Working context\n~editable facts about user and task", "plain", { w: 270 }),
    N("q", 185, 196, "Message queue\n~recent turns + rolling summary", "plain", { w: 270 }),
    N("arch", 545, 128, "Archival storage\n~vector DB, long documents", "store", { w: 230 }),
    N("rec", 545, 196, "Recall storage\n~full message history", "store", { w: 230 }),
    N("m1", 100, 345, "Working\n~current context"),
    N("m2", 270, 345, "Episodic\n~past episodes"),
    N("m3", 440, 345, "Semantic\n~facts, knowledge"),
    N("m4", 610, 345, "Procedural\n~prompts, skills, code"),
  ],
  edges: [
    E("wc@135,0", "arch@-115,0", "insert / search", { bi: true }),
    E("q@135,0", "rec@-115,0", "evict / search", { bi: true }),
  ],
  texts: [T(360, 290, "Same idea, by kind of content (CoALA):", { b: true }), T(360, 310, "the model uses function calls to move data between tiers", { })],
};

S["context-window"] = (() => {
  const blocks = [
    ["System prompt + instructions", 44], ["Tool definitions", 60], ["Retrieved docs + memory", 64],
    ["Conversation history", 84], ["Tool results", 84], ["Latest user turn", 30],
  ];
  const nodes = [];
  let y = 24;
  const ys = [];
  blocks.forEach(([t, h], i) => { nodes.push(N(`b${i}`, 190, y + h / 2, t, "block", { w: 320, h, nobold: true })); ys.push([y, y + h]); y += h + 3; });
  nodes.push(N("out", 190, y + 20, "Reserved for model output", "block", { w: 320, h: 40, nobold: true }));
  const yEnd = y + 40;
  const br = (a, b, c) => `<path d="M360,${a} h8 V${b} h-8" fill="none" class="dg-accent" stroke-width="1.5"/><text class="dg-text" x="378" y="${(a + b) / 2 - 2}">${c[0]}</text><text class="dg-note" x="378" y="${(a + b) / 2 + 14}">${c[1]}</text>${c[2] ? `<text class="dg-note" x="378" y="${(a + b) / 2 + 29}">${c[2]}</text>` : ""}`;
  return {
    title: "What fills the context window", h: yEnd + 50,
    desc: "A vertical stack showing how one request's context window is composed, top to bottom: system prompt, tool definitions, retrieved documents and memory, conversation history, tool results, the latest user turn, and space reserved for output. The top blocks are stable between turns and can be cached; the lower blocks grow every turn.",
    cap: "Everything the model sees is one flat token budget. Keep the stable prefix first so it caches, treat history and tool results as the growing cost, and compact or offload before the window fills. Block heights are illustrative, not measured.",
    nodes,
    raw: br(ys[0][0], ys[1][1], ["Stable prefix", "same every turn:", "prompt-cache it"]) + br(ys[2][0], ys[2][1], ["Per-request", "retrieved fresh each time", ""]) + br(ys[3][0], ys[4][1], ["Grows every turn", "compact · truncate · offload", "to files or memory"]) + br(ys[5][0], ys[5][1], ["Current input", "", ""]) + br(yEnd - 40, yEnd, ["Output budget", "counts against the window", ""]),
    texts: [],
  };
})();

S["rag-vs-agentic-search"] = {
  title: "Classic RAG vs agentic search", h: 330,
  desc: "Top lane, classic RAG: a query is embedded, the vector index returns the top-k chunks once, and the LLM answers from those chunks. Bottom lane, agentic search: an LLM plans a query, calls search tools such as grep, glob, web or vector search, reads the results, and loops until it has enough evidence, then answers.",
  cap: "RAG is one retrieval pass chosen by a fixed pipeline. Agentic search lets the model choose tools, reformulate queries and read results iteratively, which handles multi-hop questions at the cost of latency and tokens.",
  groups: [G(10, 8, 700, 140, "Classic RAG: one retrieval pass"), G(10, 168, 700, 150, "Agentic search: the LLM drives retrieval in a loop")],
  nodes: [
    N("q1", 55, 85, "Query", "human"),
    N("emb", 175, 85, "Embed\n~query → vector"),
    N("vdb", 315, 85, "Vector index\n~top-k chunks", "store"),
    N("l1", 465, 85, "LLM\n~answer from chunks", "llm"),
    N("a1", 630, 85, "Answer", "human"),
    N("q2", 55, 245, "Query", "human"),
    N("l2", 225, 245, "LLM\n~plan query, read, decide", "llm", { w: 190 }),
    N("st", 465, 245, "Search tools\n~grep · glob · web · vector"),
    N("a2", 630, 245, "Answer", "human"),
  ],
  edges: [
    E("q1", "emb"), E("emb", "vdb"), E("vdb", "l1"), E("l1", "a1"),
    E("q2", "l2"),
    E("l2@50,-12", "st@-95,-12", "query", { lp: [345, 220] }),
    E("st@-95,12", "l2@50,12", "results", { lp: [345, 275] }),
    E("l2@-70,30", "a2@0,25", "enough evidence", { via: [[155, 300], [630, 300]], lp: [390, 296] }),
  ],
};

S["mcp"] = {
  title: "Model Context Protocol: host, clients, servers", h: 360,
  desc: "A host application contains the LLM and orchestration code and creates one MCP client per server. Client A talks to a local server over stdio. Client B talks to a remote server over Streamable HTTP. Each server exposes tools, resources and prompts. Messages are JSON-RPC 2.0.",
  cap: "The host owns the conversation and the security decisions; each client holds one isolated session to one server, and servers cannot see the whole conversation or each other. Servers expose tools, resources and prompts; clients may offer sampling, roots and elicitation.",
  groups: [G(10, 10, 340, 270, "Host application")],
  nodes: [
    N("llm", 90, 145, "LLM +\norchestration", "llm", { w: 120, h: 56 }),
    N("ca", 255, 80, "MCP client A\n~1:1 session"),
    N("cb", 255, 210, "MCP client B\n~1:1 session"),
    N("sa", 570, 80, "MCP server A\n~local subprocess\n~tools · resources · prompts", "plain", { w: 210, h: 70 }),
    N("sb", 570, 210, "MCP server B\n~remote service\n~tools · resources · prompts", "plain", { w: 210, h: 70 }),
  ],
  edges: [
    E("llm", "ca", "", { via: [[90, 80]] }), E("llm", "cb", "", { via: [[90, 210]] }),
    E("ca", "sa", "stdio", { bi: true }), E("cb", "sb", "Streamable HTTP", { bi: true }),
  ],
  texts: [
    T(360, 312, "Server primitives: tools (model-invoked) · resources (app-supplied context) · prompts (user-invoked templates)"),
    T(360, 332, "Client primitives: sampling · roots · elicitation · JSON-RPC 2.0 with capability negotiation at start-up"),
  ],
};

S["a2a"] = {
  title: "A2A: client agent and remote agent", h: 410,
  desc: "A client agent fetches the remote agent's Agent Card from a well-known URL to learn its skills, endpoint and authentication. It then sends a message; the remote agent, which is opaque to the client, replies with a stateless message or creates a task with an ID. Status updates and artifacts return by polling, server-sent events or push notification. Below, the task lifecycle: submitted, working, then completed; it can pause in input-required or auth-required, or end failed, canceled or rejected.",
  cap: "A2A connects agents as opaque peers over HTTP: discovery through an Agent Card, work tracked as a stateful Task with artifacts. Unlike MCP, which wires a model to tools, A2A wires one agent to another agent it cannot see inside.",
  nodes: [
    N("c", 110, 100, "Client agent\n~acts for the user", "llm", { w: 160, h: 110 }),
    N("r", 610, 100, "Remote agent\n~opaque: tools, memory\n~and internals hidden", "llm", { w: 170, h: 110 }),
    N("s1", 70, 280, "submitted"),
    N("s2", 200, 280, "working"),
    N("s3", 380, 250, "completed"),
    N("s5", 400, 312, "failed · canceled · rejected", "plain", { w: 210 }),
    N("s4", 200, 360, "input-required\n~or auth-required"),
  ],
  edges: [
    E("c@0,-32", "r@0,-32", "1  GET /.well-known/agent-card.json"),
    E("c@0,0", "r@0,0", "2  SendMessage (JSON-RPC)"),
    E("r@0,32", "c@0,32", "3  Message or Task + artifacts"),
    E("s1", "s2"), E("s2", "s3"), E("s2", "s5"),
    E("s2", "s4", "", { bi: true }),
  ],
  texts: [
    T(360, 182, "The Agent Card lists skills, endpoint and auth. Updates arrive by polling, SSE streaming or push notification."),
    T(15, 230, "Task lifecycle", { a: "start", b: true }),
    T(705, 372, "Terminal states end the task; a follow-up starts a new task.", { a: "end" }),
  ],
};

S["durable-runtime"] = {
  title: "Durable execution for agents", h: 380,
  desc: "A client starts a workflow. A workflow service persists every event to an append-only event history and puts tasks on a task queue. Workers poll the queue. Deterministic workflow code decides what to do next and calls activities, which perform side effects such as LLM calls and tool calls and are retried by policy. Each result is recorded as an event. If a worker crashes, another worker replays the event history, reuses recorded activity results and resumes where it stopped.",
  cap: "A durable runtime separates deterministic orchestration from side-effecting steps, and logs every result. After a crash or deploy the run resumes from history instead of paying for completed LLM and tool calls again.",
  groups: [G(480, 10, 230, 235, "Worker")],
  nodes: [
    N("cl", 75, 70, "Client\n~start / signal", "human"),
    N("eng", 250, 70, "Workflow service\n~schedules, persists"),
    N("hist", 250, 195, "Event history\n~append-only log", "store"),
    N("q", 400, 130, "Task\nqueue", "store", { w: 70 }),
    N("wf", 595, 75, "Workflow code\n~deterministic control flow", "plain", { w: 200 }),
    N("act", 595, 185, "Activities\n~LLM call, tool call, I/O", "plain", { w: 200 }),
  ],
  edges: [
    E("cl", "eng", "start"),
    E("eng", "hist", "append events", { bi: true }),
    E("eng", "q", "enqueue", { via: [[400, 70]], lp: [362, 62], la: "middle" }),
    E("q", "wf", "poll", { via: [[400, 75]] }),
    E("wf", "act", "call"),
    E("act", "hist", "result recorded as event", { d: true, via: [[595, 285], [250, 285]], lp: [420, 280] }),
  ],
  texts: [
    T(360, 318, "Retries: per-activity policy with backoff, max attempts and timeouts."),
    T(360, 338, "Crash: a new worker replays the history, returns recorded results for completed activities, continues."),
    T(360, 358, "Human waits and long timers are just events: the run can sleep for days without a live process."),
  ],
};

S["hitl-approval"] = {
  title: "Human-in-the-loop approval", h: 350,
  desc: "The agent proposes an action. A policy check classifies its risk from the tool and arguments. Low-risk actions execute automatically. High-risk actions pause the run and persist its state, then wait for a human reviewer who can approve, edit or reject. Approval or an edited action resumes the run and executes. Rejection returns the reason to the agent.",
  cap: "Approval gates belong in code, keyed on tool and arguments, not in the prompt. The pause must persist state so the run can wait for a human for hours, and rejections should flow back so the agent can replan.",
  nodes: [
    N("ag", 85, 100, "Agent\n~proposes action", "llm"),
    N("pol", 285, 100, "Policy check\n~tool, args, risk tier"),
    N("ex", 625, 100, "Execute tool", "plain"),
    N("cp", 285, 225, "Pause + checkpoint\n~persist run state", "store", { w: 170 }),
    N("hu", 500, 225, "Reviewer\n~approve · edit · reject", "human", { w: 190, h: 50 }),
  ],
  edges: [
    E("ag", "pol", "action"),
    E("pol", "ex", "low risk: auto", {}),
    E("pol", "cp", "high risk"),
    E("cp", "hu", "notify"),
    E("hu", "ex", "approve / edited action", { via: [[625, 225]], lp: [617, 170], la: "end" }),
    E("hu", "ag", "reject + reason", { d: true, via: [[500, 300], [85, 300]], lp: [290, 295] }),
  ],
  texts: [T(360, 335, "Every decision is logged with reviewer, arguments and time. On approval the run resumes from the checkpoint.")],
};

S["eval-ladder"] = (() => {
  const steps = [
    ["1 Unit", "~prompts, parsers,", "~tool code"],
    ["2 Tool use", "~right tool,", "~right arguments"],
    ["3 Trajectory", "~steps, order,", "~efficiency"],
    ["4 End-to-end", "~task success in", "~sandbox / simulator"],
    ["5 Online", "~production traces,", "~A/B, user signal"],
  ];
  const nodes = [];
  const base = 270;
  steps.forEach((s, i) => {
    const h = 66 + i * 26, w = 128, x = 78 + i * 141;
    nodes.push(N(`s${i}`, x, base - h / 2, s.join("\n"), i === 4 ? "llm" : "plain", { w, h }));
  });
  return {
    title: "The evaluation ladder", h: 330,
    desc: "Five steps rising left to right: unit tests, tool-use checks, trajectory evaluation, end-to-end task evaluation and online monitoring. Moving up the ladder gets more realistic but slower, costlier and fewer in number.",
    cap: "Climb the ladder from the bottom: cheap deterministic checks catch most regressions fast, while trajectory and end-to-end evals tell you whether the whole agent works. Online signals close the loop on what real users do.",
    nodes,
    edges: [],
    texts: [T(78, 300, "fast · cheap · many", { a: "start" }), T(642, 300, "slow · costly · few, realistic", { a: "end" }), T(360, 22, "realism and cost rise →", { a: "middle" })],
  };
})();

S["lethal-trifecta"] = {
  title: "The lethal trifecta", h: 415,
  desc: "Three overlapping circles: access to private data, exposure to untrusted content, and the ability to communicate externally. Where all three overlap, an attacker who controls the untrusted content can steer the agent to read private data and send it out. Removing any one circle removes the exfiltration path.",
  cap: "Any agent that combines private data, untrusted content and an outbound channel can be tricked into leaking the data. Guardrails reduce the odds; only removing a leg of the trifecta removes the path.",
  raw: `<circle class="dg-accentfill" cx="210" cy="130" r="115"/><circle class="dg-accentfill" cx="390" cy="130" r="115"/><circle class="dg-accentfill" cx="300" cy="255" r="115"/>
<text class="dg-text dg-bold" x="160" y="108" text-anchor="middle">Private data</text><text class="dg-note" x="160" y="125" text-anchor="middle">email, files, secrets</text>
<text class="dg-text dg-bold" x="440" y="108" text-anchor="middle">Untrusted content</text><text class="dg-note" x="440" y="125" text-anchor="middle">web, mail, docs</text>
<text class="dg-text dg-bold" x="300" y="330" text-anchor="middle">External communication</text><text class="dg-note" x="300" y="347" text-anchor="middle">HTTP, email, links</text>
<circle cx="300" cy="172" r="4" class="dg-arrow"/><path class="dg-edge" d="M304,172 H520"/>
<text class="dg-text dg-bold" x="528" y="160">All three together</text><text class="dg-note" x="528" y="178">An attacker steers the agent</text><text class="dg-note" x="528" y="193">to read private data and send</text><text class="dg-note" x="528" y="208">it out. This is data theft.</text>`,
  texts: [T(360, 400, "Break any one leg: no private data in scope · no untrusted input · no outbound channel.")],
};

S["dual-llm"] = {
  title: "Dual LLM pattern", h: 330,
  desc: "A privileged LLM receives only the trusted user request and may call tools through a controller. Untrusted data goes only to a quarantined LLM that has no tools. The quarantined LLM's output is stored by the controller as a symbolic variable such as $VAR1. The privileged LLM refers to $VAR1 without ever reading its contents, and the controller substitutes the value when calling tools or showing it to the user.",
  cap: "Separate the model that can act from the model that reads untrusted text, and pass untrusted values by reference. The privileged LLM never sees injected instructions. Weakness: the quarantined LLM's output can still be wrong or malicious data.",
  nodes: [
    N("user", 175, 25, "User", "human"),
    N("p", 175, 110, "Privileged LLM\n~trusted input only", "llm", { w: 190, h: 56 }),
    N("ctl", 430, 110, "Controller\n~plain code, holds $VAR1 = …", "plain", { w: 220, h: 56 }),
    N("tools", 670, 110, "Tools"),
    N("q", 430, 250, "Quarantined LLM\n~no tools, reads untrusted", "llm", { w: 210, h: 56 }),
    N("data", 650, 250, "Untrusted data\n~email, web page", "untrusted"),
  ],
  edges: [
    E("user", "p", "request"),
    E("p", "ctl", "plan"),
    E("ctl", "tools", "expand $VAR"),
    E("ctl@-20,0", "q@-20,0", "run on $DATA", { lp: [400, 185], la: "end" }),
    E("q@20,0", "ctl@20,0", "returns value", { lp: [460, 185], la: "start" }),
    E("data", "q"),
    E("ctl", "user", "render $VAR1", { d: true, via: [[430, 25]] }),
  ],
  texts: [T(175, 160, "refers to $VAR1, never reads it"), T(360, 315, "The controller stores the Q-LLM output as $VAR1; the P-LLM only ever handles the name.")],
};

S["camel"] = {
  title: "CaMeL: program, interpreter and capabilities", h: 320,
  desc: "The trusted user query goes to a privileged LLM that writes a program in a restricted Python subset. A custom interpreter executes the program, tracking where every value came from and attaching capabilities. When the program needs to parse untrusted data it calls a quarantined LLM that has no tools and returns a typed value. Before each tool call, a security policy checks the capabilities and allows, denies or asks the user.",
  cap: "CaMeL makes control flow come only from the trusted query and treats data flow as something to check. Untrusted text can change values but never which tools run, and a policy gate stops values from flowing where their capabilities forbid.",
  nodes: [
    N("user", 190, 25, "User", "human"),
    N("p", 190, 105, "Privileged LLM\n~writes program from\n~the trusted query", "llm", { w: 170, h: 70 }),
    N("int", 440, 105, "Interpreter\n~restricted Python,\n~data-flow + capability tags", "plain", { w: 210, h: 70 }),
    N("q", 645, 105, "Quarantined LLM\n~parses, no tools", "llm", { w: 130, h: 56 }),
    N("data", 645, 30, "Untrusted data", "untrusted", { w: 130, h: 36 }),
    N("pol", 440, 225, "Security policy\n~allow · deny · ask user", "plain", { w: 210, h: 56 }),
    N("tools", 645, 225, "Tools"),
  ],
  edges: [
    E("user", "p", "query"), E("p", "int", "program"),
    E("int", "q", "", { bi: true }), E("data", "q", ""),
    E("int", "pol", "tool call + capabilities", {}),
    E("pol", "tools", "allowed"),
    E("pol", "user", "ask to approve", { d: true, via: [[30, 225], [30, 25]] }),
  ],
  texts: [T(360, 300, "Untrusted values never choose which tools run; tool results re-enter only through the interpreter.")],
};

S["reference-architecture"] = {
  title: "Reference architecture for a production agent", h: 440,
  desc: "Clients reach a gateway that handles authentication and rate limits. The gateway passes requests to the agent runtime, a durable orchestrator. The runtime calls a model router that fronts one or more LLM providers, a tool layer that fronts MCP servers and internal APIs, a code sandbox, and memory stores. A policy and guardrails layer checks inputs, outputs and tool calls, with human approval for risky actions. An observability and evaluation layer records traces and metrics and feeds evals back into releases.",
  cap: "A staff-level answer names these boxes and the boundaries between them: where state lives, where policy is enforced, how models and tools are swapped, and how failures are observed and evaluated.",
  groups: [G(10, 90, 700, 270, "Platform")],
  nodes: [
    N("cli", 85, 40, "Clients\n~web, API, Slack", "human"),
    N("gw", 280, 40, "Gateway\n~authn, quotas, rate limits"),
    N("pol", 100, 175, "Policy + guardrails\n~input/output checks,\n~approvals (HITL)", "plain", { w: 160, h: 70 }),
    N("rt", 330, 190, "Agent runtime\n~durable orchestrator,\n~workflow state, retries", "llm", { w: 200, h: 90 }),
    N("mr", 610, 135, "Model router\n~providers, fallback,\n~caching, budgets", "plain", { w: 170, h: 70 }),
    N("tl", 610, 225, "Tool layer\n~MCP servers, internal APIs", "plain", { w: 170, h: 56 }),
    N("sb", 610, 305, "Code sandbox\n~isolated execution", "plain", { w: 170, h: 50 }),
    N("mem", 330, 320, "Memory stores\n~session, vector, DB", "store", { w: 190 }),
    N("plat", 360, 225, "", "plain", { w: 700, h: 270, ghost: true }),
    N("obs", 360, 405, "Observability + evals\n~traces, metrics, eval harness, feedback to releases", "plain", { w: 600, h: 46 }),
  ],
  edges: [
    E("cli", "gw"), E("gw", "rt", "", { via: [[280, 120], [330, 120]] }),
    E("pol", "rt", "check", { bi: true }),
    E("rt", "mr", "", { bi: true }), E("rt", "tl", "", { bi: true }), E("rt", "sb", "", { bi: true }),
    E("rt", "mem", "", { bi: true }),
    E("plat@-230,0", "obs@-230,0", "", { d: true }), E("plat@0,0", "obs@0,0", "traces, metrics", { d: true, lp: [368, 380], la: "start" }), E("plat@230,0", "obs@230,0", "", { d: true }),
  ],
};

// ---------- mounting ----------
const KEY = "Accent outline = LLM call · plain box = code or tool · cylinder = data store · dashed = optional, feedback or untrusted";

let counter = 0;
export function renderDiagram(fig) {
  if (fig.querySelector("svg")) return;
  const name = fig.dataset.diagram;
  const spec = S[name];
  if (!spec) {
    fig.innerHTML = `<div class="dg-missing" role="note">Diagram “${esc(name)}” is not defined.</div>`;
    return;
  }
  const svg = build(spec, ++counter);
  fig.innerHTML = `<div class="dg-scroll" tabindex="0" role="group" aria-label="${esc(spec.title)}">${svg}</div><figcaption>${esc(spec.cap)}</figcaption><p class="dg-key">${KEY}</p>`;
}

export function mountDiagrams(root = document) {
  if (!document.getElementById("dg-style")) {
    const st = document.createElement("style");
    st.id = "dg-style";
    st.textContent = STYLE;
    document.head.appendChild(st);
  }
  root.querySelectorAll('figure.diagram[data-diagram]').forEach(renderDiagram);
}

export const diagramNames = Object.keys(S);

// Dev audit: lists text that overflows its node box (rough, uses rendered metrics).
export function auditDiagrams(root = document) {
  const bad = [];
  root.querySelectorAll("figure.diagram svg").forEach((svg) => {
    svg.querySelectorAll("g > rect.dg-shape, g > path.dg-shape:first-child").forEach((shape) => {
      const g = shape.parentNode;
      const sb = shape.getBBox();
      g.querySelectorAll("text").forEach((t) => {
        const tb = t.getBBox();
        if (tb.width > sb.width - 8) bad.push(`${svg.querySelector("title").textContent}: "${t.textContent}" ${Math.round(tb.width)} > ${Math.round(sb.width)}`);
      });
    });
  });
  return bad;
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => mountDiagrams());
  else mountDiagrams();
}
