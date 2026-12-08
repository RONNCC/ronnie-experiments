// Lab F: a syrup bottle's cost stack and a commodity shock. Every default is Illustrative, not Amoretti data.
// shortcut: one flat cost per line, no volume tiers or yield loss, add a bill of materials table if a real costing model is needed.

const MAX_MONTHS = 120;
const pos = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));

/** Illustrative dollars per 750 mL bottle, plus sugar quantity and price. */
export const BOTTLE_DEFAULTS = {
  sugarLb: 1.2,
  sugarPricePerLb: 0.45,
  water: 0.01,
  flavor: 0.6,
  preservative: 0.02,
  bottle: 0.55,
  cap: 0.12,
  label: 0.1,
  caseShare: 0.18,
  labor: 0.35,
  overhead: 0.5,
  freight: 0.4,
};

export const PRICE_DEFAULTS = { makerMargin: 0.4, distributorMarkup: 0.25, servings: 94 };

const LINES = [
  ["sugar", "Sugar", "ingredients"],
  ["water", "Water", "ingredients"],
  ["flavor", "Flavor", "ingredients"],
  ["preservative", "Preservative", "ingredients"],
  ["bottle", "Bottle", "packaging"],
  ["cap", "Cap or pump", "packaging"],
  ["label", "Label", "packaging"],
  ["caseShare", "Share of shipping case", "packaging"],
  ["labor", "Direct labor", "conversion"],
  ["overhead", "Plant overhead", "conversion"],
  ["freight", "Freight", "delivery"],
];

/**
 * Cost per bottle. Missing, negative or non numeric inputs count as 0.
 * Returns the lines, the total, the share of each line and totals by group.
 */
export function bottleCost(inputs = {}) {
  const cost = { ...inputs, sugar: pos(inputs.sugarLb) * pos(inputs.sugarPricePerLb) };
  const lines = LINES.map(([key, label, group]) => ({ key, label, group, cost: pos(cost[key]) }));
  const total = lines.reduce((a, l) => a + l.cost, 0);
  const byGroup = { ingredients: 0, packaging: 0, conversion: 0, delivery: 0 };
  for (const l of lines) {
    l.share = total > 0 ? l.cost / total : 0;
    byGroup[l.group] += l.cost;
  }
  return { lines, total, byGroup };
}

/**
 * From unit cost to the price a cafe pays.
 * makerMargin is a gross margin on the maker's price (0.4 means 40% of price), capped at 95%.
 * distributorMarkup is a markup on what the distributor pays (0.25 means +25%).
 */
export function priceWaterfall(cost, { makerMargin = 0, distributorMarkup = 0, servings = 0 } = {}) {
  const c = pos(cost);
  const gm = clamp(makerMargin, 0, 0.95);
  const makerPrice = c / (1 - gm);
  const distributorProfit = makerPrice * pos(distributorMarkup);
  const cafePrice = makerPrice + distributorProfit;
  return {
    cost: c,
    makerProfit: makerPrice - c,
    makerPrice,
    distributorProfit,
    cafePrice,
    distributorGrossMargin: cafePrice > 0 ? distributorProfit / cafePrice : 0,
    perServing: pos(servings) > 0 ? cafePrice / pos(servings) : 0,
  };
}

/**
 * Gross margin by month when one input jumps in price at month 1.
 * shareOfCost is the shock input's share of baseCost (0 to 1). The maker raises price by the same dollar
 * increase only after lagMonths months. If lagMonths >= months the price never moves.
 * Returns [{month, cost, price, margin}] with margin as a fraction of price (0 when price is 0).
 */
export function marginPath({ baseCost, shockMultiplier, shareOfCost, lagMonths, months, price } = {}) {
  const n = Math.min(MAX_MONTHS, Math.floor(pos(months)));
  const base = pos(baseCost);
  const p0 = pos(price);
  const share = clamp(shareOfCost, 0, 1);
  const mult = pos(shockMultiplier);
  const lag = Math.floor(pos(lagMonths));
  const shockedCost = base * (1 - share) + base * share * mult;
  return Array.from({ length: n }, (_, i) => {
    const month = i + 1;
    const passed = month > lag;
    const p = passed ? Math.max(0, p0 + (shockedCost - base)) : p0;
    return { month, cost: shockedCost, price: p, margin: p > 0 ? (p - shockedCost) / p : 0 };
  });
}

/** worst margin, its month, and gross profit per bottle given up versus the pre shock profit */
export function marginSummary(path, baseCost, price) {
  const base = pos(price) - pos(baseCost);
  let trough = path.length ? path[0].margin : 0;
  let troughMonth = path.length ? 1 : null;
  let lost = 0;
  for (const r of path) {
    if (r.margin < trough) {
      trough = r.margin;
      troughMonth = r.month;
    }
    lost += Math.max(0, base - (r.price - r.cost));
  }
  return { trough, troughMonth, lostGrossProfit: lost };
}

export const pct = (x) => `${(x * 100).toFixed(1)}%`;
export const usd = (x) => `$${x.toFixed(2)}`;

const NS = "http://www.w3.org/2000/svg";

function h(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v);
  }
  for (const c of [].concat(kids)) e.append(c);
  return e;
}

function s(tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

function range(id, min, max, step, value) {
  return h("input", { id, type: "range", min, max, step, value });
}

function control(id, label, input, valueEl) {
  return h("div", { class: "field" }, [h("label", { for: id, text: label }), input, valueEl]);
}

function stat(label, value) {
  return h("div", { class: "stat" }, [
    h("span", { class: "stat-label", text: label }),
    h("span", { class: "stat-value", text: value }),
  ]);
}

const GROUP_LABEL = { ingredients: "Ingredients", packaging: "Packaging", conversion: "Labor and overhead", delivery: "Freight" };
const GROUP_OPACITY = { ingredients: 0.3, packaging: 0.5, conversion: 0.7, delivery: 0.9 };

const LINE_FIELDS = [
  ["sugarLb", "Sugar per bottle (lb)", 0.05],
  ["water", "Water ($)", 0.01],
  ["preservative", "Preservative ($)", 0.01],
  ["bottle", "Bottle ($)", 0.05],
  ["cap", "Cap or pump ($)", 0.01],
  ["label", "Label ($)", 0.01],
  ["caseShare", "Share of case ($)", 0.01],
  ["labor", "Direct labor ($)", 0.05],
  ["overhead", "Plant overhead ($)", 0.05],
  ["freight", "Freight ($)", 0.05],
];

export default {
  id: "f-syrup-economics",
  title: "Syrup bottle: cost stack and a vanilla shock",
  blurb:
    "First build the price of a 750 mL syrup bottle from sugar to the cafe's invoice. Then hit it with a vanilla spike and watch gross margin fall until the price catches up.",
  mount(root) {
    const uid = "f-syrup";
    const inputs = { ...BOTTLE_DEFAULTS };
    const prices = { ...PRICE_DEFAULTS };
    const shock = { shockMultiplier: 5, shareOfCost: 12, lagMonths: 6 };
    let view = "stack";

    const tag = h("span", { class: "tag-ill", text: "Illustrative" });
    const tabs = h("div", { class: "lab-row", role: "group", "aria-label": "Lab view" });
    const body = h("div", { class: "lab-stack" });
    const btns = {};
    for (const [key, label] of [
      ["stack", "Cost stack"],
      ["shock", "Commodity shock"],
    ]) {
      const b = h("button", { type: "button", class: "chip", "aria-pressed": "false", text: label });
      b.addEventListener("click", () => {
        view = key;
        draw();
      });
      btns[key] = b;
      tabs.append(b);
    }
    tabs.append(tag);
    root.append(tabs, body);

    function derived() {
      const cost = bottleCost(inputs);
      const wf = priceWaterfall(cost.total, prices);
      return { cost, wf };
    }

    function stackView() {
      const sugarP = range(`${uid}-sugar`, 0.2, 1, 0.01, inputs.sugarPricePerLb);
      const flavor = range(`${uid}-flavor`, 0.1, 2, 0.05, inputs.flavor);
      const margin = range(`${uid}-margin`, 10, 70, 1, Math.round(prices.makerMargin * 100));
      const vSugar = h("span", { class: "small muted" });
      const vFlavor = h("span", { class: "small muted" });
      const vMargin = h("span", { class: "small muted" });
      const out = h("div", { class: "lab-out", "aria-live": "polite" });
      const chart = h("div");
      const tableHost = h("div");

      const markup = h("input", { id: `${uid}-markup`, type: "number", min: "0", max: "200", step: "5", value: String(Math.round(prices.distributorMarkup * 100)) });
      const fields = [control(`${uid}-markup`, "Distributor markup on its cost (%)", markup, h("span"))];
      const edits = {};
      for (const [key, label, step] of LINE_FIELDS) {
        const inp = h("input", { id: `${uid}-${key}`, type: "number", min: "0", step: String(step), value: String(inputs[key]) });
        edits[key] = inp;
        fields.push(control(`${uid}-${key}`, label, inp, h("span")));
      }
      const more = h("details", {}, [h("summary", { text: "Edit every line" }), h("div", { class: "grid-2" }, fields)]);

      body.replaceChildren(
        h("p", {
          class: "note",
          text: "Illustrative 750 mL bottle: every dollar below is a teaching default, not Amoretti data. Gross margin here is a share of the maker's price.",
        }),
        h("div", { class: "lab-controls" }, [
          control(`${uid}-sugar`, "Sugar price ($ per lb)", sugarP, vSugar),
          control(`${uid}-flavor`, "Flavor cost ($ per bottle)", flavor, vFlavor),
          control(`${uid}-margin`, "Maker gross margin (%)", margin, vMargin),
        ]),
        more,
        out,
        chart,
        tableHost,
      );

      function bar(c, wf) {
        const W = 480;
        const segs = [
          ...Object.entries(c.byGroup).map(([g, v]) => ({ label: GROUP_LABEL[g], v, fill: "var(--accent)", op: GROUP_OPACITY[g] })),
          { label: "Maker margin", v: wf.makerProfit, fill: "var(--ink)", op: 0.85 },
          { label: "Distributor markup", v: wf.distributorProfit, fill: "var(--muted)", op: 0.8 },
        ];
        const total = wf.cafePrice || 1;
        const svg = s("svg", {
          viewBox: `0 0 ${W} 56`,
          width: "100%",
          role: "img",
          "aria-label": `Stacked bar from cost ${usd(wf.cost)} to a cafe price of ${usd(wf.cafePrice)}: maker margin ${usd(wf.makerProfit)}, distributor markup ${usd(wf.distributorProfit)}.`,
        });
        let x = 0;
        for (const seg of segs) {
          const w = (seg.v / total) * W;
          if (w <= 0) continue;
          svg.append(s("rect", { x, y: 8, width: w, height: 40, fill: seg.fill, "fill-opacity": seg.op, stroke: "var(--bg)", "stroke-width": 1 }));
          x += w;
        }
        const legend = h(
          "ul",
          { class: "legend-row", "aria-label": "Bar segments, left to right" },
          segs.filter((seg) => seg.v > 0).map((seg) =>
            h("li", {}, [h("span", { class: "swatch", style: `background:${seg.fill};opacity:${seg.op}` }), `${seg.label} ${usd(seg.v)}`]),
          ),
        );
        return [svg, legend];
      }

      function renderStack() {
        inputs.sugarPricePerLb = Number(sugarP.value);
        inputs.flavor = Number(flavor.value);
        prices.makerMargin = Number(margin.value) / 100;
        prices.distributorMarkup = pos(Number(markup.value)) / 100;
        for (const [key] of LINE_FIELDS) inputs[key] = pos(Number(edits[key].value));
        vSugar.textContent = `$${inputs.sugarPricePerLb.toFixed(2)} per lb`;
        vFlavor.textContent = `${usd(inputs.flavor)} per bottle`;
        vMargin.textContent = `${Math.round(prices.makerMargin * 100)}% of maker price`;
        const { cost, wf } = derived();
        out.replaceChildren(
          h("div", { class: "grid-3" }, [
            stat("Cost per bottle", usd(wf.cost)),
            stat("Maker price", usd(wf.makerPrice)),
            stat("Cafe pays", usd(wf.cafePrice)),
          ]),
          h("p", {
            class: "small muted",
            text: `Illustrative. Distributor gross margin ${pct(wf.distributorGrossMargin)}. At ${prices.servings} servings the syrup costs the cafe ${usd(wf.perServing)} a drink.`,
          }),
        );
        chart.replaceChildren(...bar(cost, wf));
        const head = h("tr", {}, ["Line", "Dollars", "Share of cost"].map((t) => h("th", { text: t, scope: "col" })));
        const rows = cost.lines.map((l) =>
          h("tr", {}, [h("td", { text: l.label }), h("td", { text: usd(l.cost) }), h("td", { text: pct(l.share) })]),
        );
        rows.push(h("tr", {}, [h("td", { text: "Maker margin" }), h("td", { text: usd(wf.makerProfit) }), h("td", { text: "n/a" })]));
        rows.push(h("tr", {}, [h("td", { text: "Distributor markup" }), h("td", { text: usd(wf.distributorProfit) }), h("td", { text: "n/a" })]));
        tableHost.replaceChildren(h("div", { class: "table-wrap", role: "region", "aria-label": "Cost lines", tabindex: "0" }, h("table", { class: "table" }, [h("thead", {}, [head]), h("tbody", {}, rows)])));
      }
      for (const el of [sugarP, flavor, margin, markup, ...Object.values(edits)]) el.addEventListener("input", renderStack);
      renderStack();
    }

    function shockView() {
      const mult = range(`${uid}-mult`, 1, 8, 0.5, shock.shockMultiplier);
      const lag = range(`${uid}-lag`, 0, 12, 1, shock.lagMonths);
      const share = range(`${uid}-share`, 0, 40, 1, shock.shareOfCost);
      const vMult = h("span", { class: "small muted" });
      const vLag = h("span", { class: "small muted" });
      const vShare = h("span", { class: "small muted" });
      const out = h("div", { class: "lab-out", "aria-live": "polite" });
      const chart = h("div");

      body.replaceChildren(
        h("p", {
          class: "note",
          text: "Illustrative. Uses the cost and maker price from the Cost stack view. At month 1 vanilla jumps; the maker passes the extra dollars on only after the lag.",
        }),
        h("div", { class: "lab-controls" }, [
          control(`${uid}-mult`, "Vanilla price multiplier", mult, vMult),
          control(`${uid}-lag`, "Months until price catches up", lag, vLag),
          control(`${uid}-share`, "Vanilla share of cost today (%)", share, vShare),
        ]),
        out,
        chart,
      );

      function renderShock() {
        shock.shockMultiplier = Number(mult.value);
        shock.lagMonths = Number(lag.value);
        shock.shareOfCost = Number(share.value);
        vMult.textContent = `${shock.shockMultiplier.toFixed(1)} times`;
        vLag.textContent = `${shock.lagMonths} months`;
        vShare.textContent = `${shock.shareOfCost}% of cost`;
        const { cost, wf } = derived();
        const months = 18;
        const path = marginPath({
          baseCost: cost.total,
          shockMultiplier: shock.shockMultiplier,
          shareOfCost: shock.shareOfCost / 100,
          lagMonths: shock.lagMonths,
          months,
          price: wf.makerPrice,
        });
        const sum = marginSummary(path, cost.total, wf.makerPrice);
        const baseMargin = wf.makerPrice > 0 ? (wf.makerPrice - cost.total) / wf.makerPrice : 0;
        const last = path[path.length - 1];
        out.replaceChildren(
          h("div", { class: "grid-3" }, [
            stat("Margin before shock", pct(baseMargin)),
            stat("Worst month", `${pct(sum.trough)} (month ${sum.troughMonth})`),
            stat("Margin after catch up", pct(last ? last.margin : 0)),
          ]),
          h("p", {
            class: "small muted",
            text: `Illustrative. Gross profit given up: ${usd(sum.lostGrossProfit)} per bottle sold each month, added up over ${months} months, or about $${Math.round(sum.lostGrossProfit * 10000).toLocaleString("en-US")} at 10,000 bottles a month (made up volume). Passing through dollars, not margin, leaves the percentage below where it started.`,
          }),
        );
        drawn = { path, baseMargin, months };
        draw();
      }

      const hostWidth = () => Math.max(280, Math.min(640, Math.floor(chart.clientWidth) || 480));
      let drawn = null;
      let drawnW = 0;
      function draw() {
        drawnW = hostWidth();
        chart.replaceChildren(line(drawn.path, drawn.baseMargin, drawn.months, drawnW));
      }
      new ResizeObserver(() => {
        if (drawn && hostWidth() !== drawnW) draw();
      }).observe(chart);

      // Drawn at the host's real pixel width so axis text stays 12px on a phone.
      function line(path, baseMargin, months, W) {
        const H = 232;
        const left = 44;
        const right = 8;
        const top = 12;
        const bottom = 190;
        const lo = -0.5;
        const hi = 0.8;
        const y = (m) => top + ((hi - clamp(m, lo, hi)) / (hi - lo)) * (bottom - top);
        const x = (m) => left + ((m - 1) / Math.max(1, months - 1)) * (W - left - right);
        const svg = s("svg", {
          viewBox: `0 0 ${W} ${H}`,
          width: W,
          role: "img",
          "aria-label": `Line chart of gross margin by month over ${months} months. It starts at ${pct(path[0].margin)}, bottoms at ${pct(Math.min(...path.map((r) => r.margin)))}, and ends at ${pct(path[path.length - 1].margin)}.`,
        });
        for (const m of [lo, 0, 0.4, hi]) {
          svg.append(s("line", { x1: left, y1: y(m), x2: W - right, y2: y(m), stroke: "var(--line)" }));
          svg.append(s("text", { x: left - 6, y: y(m) + 4, "text-anchor": "end", "font-size": 12, fill: "var(--muted)" }, `${Math.round(m * 100)}%`));
        }
        svg.append(s("line", { x1: left, y1: y(baseMargin), x2: W - right, y2: y(baseMargin), stroke: "var(--muted)", "stroke-dasharray": "4 3" }));
        svg.append(s("polyline", { points: path.map((r) => `${x(r.month)},${y(r.margin)}`).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 2 }));
        for (const m of [1, 6, 12, 18]) svg.append(s("text", { x: x(m), y: bottom + 16, "text-anchor": "middle", "font-size": 12, fill: "var(--muted)" }, String(m)));
        svg.append(s("text", { x: left + (W - left - right) / 2, y: bottom + 34, "text-anchor": "middle", "font-size": 12, fill: "var(--muted)" }, "Month"));
        return svg;
      }

      for (const el of [mult, lag, share]) el.addEventListener("input", renderShock);
      renderShock();
    }

    function draw() {
      for (const [k, b] of Object.entries(btns)) {
        b.setAttribute("aria-pressed", String(k === view));
        b.classList.toggle("is-on", k === view);
      }
      if (view === "stack") stackView();
      else shockView();
    }
    draw();
  },
};
