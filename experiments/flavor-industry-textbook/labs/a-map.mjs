// Lab A: value chain explorer. Pure functions first, UI inside mount().

/**
 * Split a price into whole cents across layers so the parts always add up to the price.
 * Largest remainder method: floor each exact share, then hand the leftover cents to the
 * largest fractional remainders, ties going to the earlier layer. Deterministic.
 * @param {number} price dollars, e.g. 6 or 5.75
 * @param {{id: string, weight: number}[]} shares relative weights, any scale (zero allowed)
 * @returns {{id: string, cents: number}[]} same order as shares
 */
export function splitDollar(price, shares) {
  if (!Number.isFinite(price) || price < 0) throw new RangeError("price must be a finite number, zero or more");
  if (!Array.isArray(shares) || shares.length === 0) throw new RangeError("shares must be a non-empty array");
  let weightSum = 0;
  for (const s of shares) {
    if (!Number.isFinite(s.weight) || s.weight < 0) throw new RangeError(`weight for ${s.id} must be zero or more`);
    weightSum += s.weight;
  }
  if (weightSum <= 0) throw new RangeError("at least one weight must be above zero");
  // toPrecision strips float noise like 1.005 * 100 = 100.49999999999999
  const total = Math.round(Number((price * 100).toPrecision(12)));
  const exact = shares.map((s) => (total * s.weight) / weightSum);
  const cents = exact.map((x) => Math.floor(x + 1e-9));
  let left = total - cents.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, r: x - cents[i] }))
    .sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) cents[order[k].i] += 1;
  return shares.map((s, i) => ({ id: s.id, cents: cents[i] }));
}

// Weights are tenths of a cent per dollar and sum to 1000.
// grower and outlet are anchored to USDA ERS 2025 food away from home: farm share 7.5 cents,
// foodservices industry group 63.3 cents. The other three splits are Illustrative.
// The two anchors come from different USDA ERS series (marketing bill vs industry group bill), so they do not strictly add.
export const LATTE_SHARES = [
  { id: "grower", weight: 75 },
  { id: "processor", weight: 170 },
  { id: "house", weight: 8 },
  { id: "specialty", weight: 34 },
  { id: "cpg", weight: 0 },
  { id: "distributor", weight: 80 },
  { id: "outlet", weight: 633 },
  { id: "consumer", weight: 0 },
];

export const LAYERS = [
  {
    id: "grower",
    name: "Growers",
    short: "Farms",
    anchored: true,
    who: [
      "California almond and pistachio growers: California supplies about 80% of the world's almonds (Almond Board of California).",
      "Vanilla farmers, mostly in Madagascar, about 42% of world supply in 2018 to 2023 (Choices, citing FAO).",
      "Dairy farmers and coffee growers for the rest of the latte.",
    ],
    buys: "Land, water, labor, seed or vines, fertilizer, fuel. USDA ERS: farms bought 5.8 cents of inputs per food dollar in 2025.",
    sells: "Raw crops: nuts in the shell, green vanilla pods, milk, coffee cherries.",
    money: "A price per kilogram set by the size of the harvest and commodity markets. USDA ERS: farms received 12.6 cents of the 2025 U.S. food dollar before paying for inputs, and 6.8 cents was value added.",
    src: "Almond Board of California · USDA ERS Food Dollar 2025 · Choices magazine",
  },
  {
    id: "processor",
    name: "Commodity processors",
    short: "Processors",
    anchored: false,
    who: [
      "Vanilla curers: green pods are sweated and sun dried, then dried for four to five months (Britannica).",
      "Sugar refiners, dairy plants, coffee roasters, nut hullers and shellers, fruit puree makers.",
    ],
    buys: "Crops from growers, plus energy, packaging and labor.",
    sells: "Bulk commodity ingredients: cured beans, refined sugar, roasted coffee, milk, shelled nuts.",
    money: "A thin spread between the farm price and the processed price, earned on volume and yield. Speed and throughput matter more than brand.",
    src: "Britannica, Vanilla",
  },
  {
    id: "house",
    name: "Flavor houses",
    short: "Flavor houses",
    anchored: false,
    who: [
      "Givaudan: Taste & Wellbeing sales CHF 3,642 million in 2025.",
      "IFF: Taste segment $2,481 million in 2025. dsm-firmenich: Taste, Texture & Health €3,146 million. Symrise: Taste, Nutrition & Health €3,028 million. McCormick: Flavor Solutions $2,890 million.",
      "Also Kerry, Sensient, Takasago, Mane. Segment definitions differ, so do not rank these figures.",
    ],
    buys: "Raw materials: cured vanilla, citrus oils, botanicals, and aroma chemicals made by synthesis.",
    sells: "Custom flavor compounds, usually built to a customer's brief and sold under confidentiality (Givaudan, per Wikipedia).",
    money: "A price per kilogram of compound, paid for the result and the R&D behind it, in doses of grams per kilogram of finished food. Margin differs by company: read each annual report.",
    src: "Givaudan, IFF, dsm-firmenich, Symrise corporate report, McCormick FY2025 releases · Wikipedia",
  },
  {
    id: "specialty",
    name: "Specialty ingredient brands",
    short: "Specialty brands",
    anchored: false,
    who: [
      "Amoretti: Oxnard, California, founded 1989, says it sells more than 3,500 products.",
      "Torani: San Francisco, 1925. Monin: Bourges, France, 1912. 1883 Maison Routin: Chambéry, France. DaVinci Gourmet: Seattle, bought by Kerry in 2003.",
    ],
    buys: "Flavors (made in house or bought from houses), sugar, fruit, nuts, bottles and pumps.",
    sells: "Branded syrups, pastes, purées and extracts in sizes from one bottle to a drum, to coffee shops, bakeries, distributors and consumers.",
    money: "Brand, catalog breadth and service. They sell small lots and fast custom work that a big house will not, and charge for it.",
    src: "Amoretti About · Torani blog · Difford's Guide, Monin · Wikipédia, Routin · FoodNavigator-USA, 2003",
  },
  {
    id: "cpg",
    name: "Food and drink makers and co-packers",
    short: "CPG and co-packers",
    anchored: false,
    who: [
      "Branded makers such as Nestlé USA, which in 2015 pledged to remove artificial flavors and certified colors from its chocolate candy.",
      "Co-packers, who make a product for another company's brand. A directory lists Amoretti as a co-packer and private label maker.",
    ],
    buys: "Flavors, sweeteners, packaging, and sometimes the factory time of a co-packer.",
    sells: "Finished packaged goods under a brand to retailers and distributors.",
    money: "Scale and brand, balanced against the cost of ingredients and shelf space. In this latte, the syrup brand fills its own bottles, so this layer is not on the path.",
    src: "Nestlé USA release, 2015 · Co-Manufacturers.com",
  },
  {
    id: "distributor",
    name: "Foodservice distributors",
    short: "Distributors",
    anchored: false,
    who: [
      "Sysco: $84.6 billion sales in fiscal 2026, 333 distribution centers, about 670,000 customer locations.",
      "US Foods: $39.4 billion in fiscal 2025, more than 70 broadline locations. Performance Food Group: $67.8 billion in fiscal 2026.",
    ],
    buys: "Cases and pallets from thousands of makers.",
    sells: "Thousands of items on one truck to restaurants, cafés, hospitals and schools. Broadline means the full range; specialty distributors focus on one category.",
    money: "At Sysco and US Foods, a gross margin near 17 to 19 cents per dollar (Performance Food Group is lower, about 11.9%), then trucks, warehouses and drivers eat most of it. Sysco: 18.5% gross margin and 3.7% operating margin. US Foods: 17.4% gross margin and 1.7% net margin.",
    src: "Sysco FY2026, US Foods FY2025, PFG FY2026 results releases",
  },
  {
    id: "outlet",
    name: "Cafés, bakeries, restaurants and retail",
    short: "Cafés and shops",
    anchored: true,
    who: [
      "Coffee shops, bakeries, restaurants, hotels and bars that make the drink in front of the customer.",
      "Grocery stores, for food bought to eat at home.",
    ],
    buys: "Syrup, milk, coffee, cups, and a great deal of labor and rent.",
    sells: "A made to order drink or dish, at the point of consumption.",
    money: "USDA ERS: the foodservices industry group added 63.3 cents of each food away from home dollar in 2025, and 40.3 cents of that was labor. The rest covers rent, equipment, taxes and profit.",
    src: "USDA ERS Food Dollar, summary findings 2025",
  },
  {
    id: "consumer",
    name: "Consumers, D2C and e-commerce",
    short: "Consumers",
    anchored: false,
    who: [
      "People buying at a café, at a store, or online.",
      "D2C (direct to consumer) means a maker sells to the end user with no store in between. Amoretti says it has sold on Amazon since 2011.",
    ],
    buys: "Taste, convenience and an experience.",
    sells: "Nothing: this is where the money comes in.",
    money: "U.S. consumers spent $2.51 trillion on food in 2025, of which $2.08 trillion was domestically produced (USDA ERS).",
    src: "USDA ERS Food Dollar 2025 · Amoretti About (original page, archived)",
  },
];

const usd = (cents) => `$${(cents / 100).toFixed(2)}`;

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "text") el.textContent = v;
    else if (k === "style") el.setAttribute("style", v);
    else el.setAttribute(k, v);
  }
  for (const kid of kids) el.append(kid);
  return el;
}

export default {
  id: "a-value-chain",
  title: "Follow one vanilla latte down the chain",
  blurb:
    "Click each layer to see who is there, what it buys and sells, and how it makes money. The slider changes the latte price. Two of the cuts come from USDA data; the rest is Illustrative.",
  mount(root) {
    let selected = "house";
    let priceCents = 600;

    const slider = h("input", { id: "a-vc-price", type: "range", min: "300", max: "1200", step: "25", value: String(priceCents) });
    const priceOut = h("span", { class: "stat-value", text: usd(priceCents) });
    const controls = h(
      "div",
      { class: "lab-controls" },
      h("div", { class: "field" }, h("label", { for: "a-vc-price", text: "Price of the vanilla latte" }), slider, priceOut),
    );

    const flow = h("div", { class: "flow", role: "group", "aria-label": "Value chain, from farm to consumer" });
    const nodes = LAYERS.map((layer) => {
      const b = h("button", { type: "button", class: "node", "aria-pressed": "false", text: layer.short });
      b.addEventListener("click", () => {
        selected = layer.id;
        render();
      });
      flow.append(b);
      return b;
    });

    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    root.append(controls, flow, out);
    slider.addEventListener("input", () => {
      priceCents = Math.round(Number(slider.value));
      render();
    });

    function render() {
      const parts = splitDollar(priceCents / 100, LATTE_SHARES);
      const centsById = Object.fromEntries(parts.map((p) => [p.id, p.cents]));
      priceOut.textContent = usd(priceCents);
      nodes.forEach((n, i) => {
        const on = LAYERS[i].id === selected;
        n.classList.toggle("is-on", on);
        n.setAttribute("aria-pressed", on ? "true" : "false");
      });
      const layer = LAYERS.find((l) => l.id === selected);
      const mine = layer.id === "consumer" ? priceCents : centsById[layer.id];
      const pct = priceCents === 0 ? 0 : ((mine / priceCents) * 100).toFixed(1);

      out.replaceChildren();
      const head = h("p", {}, h("strong", { text: layer.name }));
      const statCut = h("div", { class: "stat" }, h("span", { class: "stat-label", text: layer.id === "consumer" ? "This layer pays" : "This layer's cut of the latte" }), h("span", { class: "stat-value", text: usd(mine) }));
      const statPct = h("div", { class: "stat" }, h("span", { class: "stat-label", text: layer.id === "consumer" ? "Share of price" : "Share of the price" }), h("span", { class: "stat-value", text: `${pct}%` }));
      const tag = h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Basis for the split" }), h("span", { class: layer.anchored ? "tag-ev" : "tag-ill", ...(layer.anchored ? { "data-label": "Public record" } : {}), text: layer.anchored ? "USDA ERS 2025, all restaurants" : "Illustrative" }));
      const stats = h("div", { class: "grid-3" }, statCut, statPct, tag);

      const whoList = h("ul");
      for (const w of layer.who) whoList.append(h("li", { text: w }));
      const grid = h(
        "div",
        { class: "grid-2" },
        h("div", {}, h("p", {}, h("strong", { text: "Who is here" })), whoList),
        h(
          "div",
          {},
          h("p", {}, h("strong", { text: "What it buys: " }), document.createTextNode(layer.buys)),
          h("p", {}, h("strong", { text: "What it sells: " }), document.createTextNode(layer.sells)),
          h("p", {}, h("strong", { text: "How it makes money: " }), document.createTextNode(layer.money)),
        ),
      );
      const srcLine = h("p", { class: "small muted", text: `Sources: ${layer.src}` });

      const table = h("table", { class: "table" });
      const thead = h("thead", {}, h("tr", {}, h("th", { scope: "col", text: "Layer" }), h("th", { scope: "col", text: "Dollars" }), h("th", { scope: "col", text: "Share of the latte" })));
      const tbody = h("tbody");
      for (const l of LAYERS) {
        if (l.id === "consumer") continue;
        const c = centsById[l.id];
        const w = priceCents === 0 ? 0 : (c / priceCents) * 100;
        const fill = h("div", { class: "bar-fill", style: `width:${w.toFixed(2)}%` });
        const row = h(
          "tr",
          {},
          h("th", { scope: "row", text: l.short }),
          h("td", { text: usd(c) }),
          h("td", {}, h("div", { class: "bar-track" }, fill)),
        );
        if (l.id === selected) row.querySelector("th").append(document.createTextNode(" (selected)"));
        tbody.append(row);
      }
      const sum = parts.reduce((a, p) => a + p.cents, 0);
      tbody.append(h("tr", {}, h("th", { scope: "row", text: "Total, equals the price" }), h("td", { text: usd(sum) }), h("td")));
      table.append(thead, tbody);

      const note = h(
        "p",
        { class: "note" },
        h("span", { class: "tag-ill", text: "Illustrative" }),
        document.createTextNode(
          " The grower cut (7.5 cents) and the café cut (63.3 cents) per dollar come from two different USDA ERS 2025 series for all food away from home, not this one drink. The other cuts are Illustrative, made up to show the shape: the flavor house gets under a cent. The café mixes the drink itself, so a latte skips the CPG and co-packer layer and that cut is zero.",
        ),
      );
      out.append(head, stats, grid, srcLine, h("div", { class: "table-wrap", role: "region", "aria-label": "Latte price split by layer", tabindex: "0" }, table), note);
    }
    render();
  },
};
