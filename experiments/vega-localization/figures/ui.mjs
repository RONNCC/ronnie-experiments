// Shared DOM helpers for chapter figures. No DOM access at import time, so Node can import figure modules.

const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set([
  "svg", "g", "line", "circle", "ellipse", "rect", "polygon", "polyline", "path", "text", "tspan",
  "defs", "marker", "title", "clipPath", "pattern", "linearGradient", "stop",
]);

/** Create an HTML or SVG element. props: class, text, style, on<event> handlers, any attribute. */
export function h(tag, props = {}, ...kids) {
  const node = SVG_TAGS.has(tag) ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === "text") node.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) node.append(kid);
  return node;
}

/** Replace a node's children. Arrays are flattened; null, false and undefined are dropped. */
export function put(node, ...kids) {
  node.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
}

/** Labeled range input. onInput gets a number; fmt turns the value into the readout text. */
export function slider(id, label, { min, max, step, value }, onInput, fmt = String) {
  const out = h("span", { class: "fig-readout", id: `${id}-v`, text: fmt(value) });
  const input = h("input", { id, type: "range", min, max, step, value });
  input.addEventListener("input", () => {
    out.textContent = fmt(Number(input.value));
    onInput(Number(input.value));
  });
  return h("div", { class: "fig-field" }, h("label", { for: id, text: label }), input, out);
}

/** Row of toggle chips; exactly one is pressed. onPick gets the chosen value. */
export function chips(label, options, value, onPick) {
  const group = h("div", { class: "fig-chips", role: "group", "aria-label": label });
  const draw = (current) =>
    put(group, options.map(([v, text]) =>
      h("button", {
        type: "button", class: "chip", "aria-pressed": String(v === current),
        onclick: () => { draw(v); onPick(v); },
      }, text)));
  draw(value);
  return group;
}

/** Evidence label chip, same look as the rest of the book. label: Niantic says | Published research | Reported | Inferred | Illustrative */
export const evidence = (label) => h("span", { class: "tag-ev", "data-label": label, text: label });

/** Clamp a scroll step into [0, n - 1]. */
export const clampStep = (step, n) => Math.max(0, Math.min(n - 1, Math.trunc(Number(step) || 0)));
