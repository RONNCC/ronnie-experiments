// Lab G: two small tools. (1) a sourced deal timeline you can filter by buyer group,
// (2) a five forces scorer. Deal facts carry a source key into content/g-strategy.mjs.

/**
 * Sourced deals. date: ISO date when known to the day, else year-month or year.
 * group: the filter key (the company the target ended up in, or "Private equity").
 * kind: "strategic" (an operating company buys), "merger", "private-equity" (a fund buys, sells or invests).
 */
export const DEALS = [
  { id: "kerry-stearns", date: "2002", group: "Kerry", buyer: "Kerry", seller: null, target: "Stearns & Lehman", kind: "strategic", value: "Not stated in the source", note: "Named in the 2003 DaVinci announcement as bought in 2002 and part of Kerry's gourmet coffee segment.", ref: "g-kerry-davinci" },
  { id: "kerry-davinci", date: "2003-10", group: "Kerry", buyer: "Kerry", seller: null, target: "Da Vinci Gourmet (syrups, sauces) and Crystals International (natural flavors)", kind: "strategic", value: "US$62m for both", note: "Announced October 2003. DaVinci Gourmet is still sold under its own name through Kerry Foodservice.", ref: "g-kerry-davinci" },
  { id: "adm-wild", date: "2014-07-07", group: "ADM", buyer: "ADM", seller: "Dr Hans-Peter Wild and KKR-affiliated funds", target: "WILD Flavors", kind: "strategic", value: "About €2.3bn enterprise value", note: "Announced July 7, 2014. A fund-backed flavor maker sold to a food ingredient group.", ref: "g-adm-wild" },
  { id: "giv-naturex", date: "2018-03-26", group: "Givaudan", buyer: "Givaudan", seller: null, target: "Naturex (plant extracts)", kind: "strategic", value: "About €1.3bn; €135 a share", note: "A 40.6% stake for €522m, then a mandatory cash offer for the rest at the same price.", ref: "g-giv-naturex-offer" },
  { id: "iff-frutarom", date: "2018-05-07", group: "IFF", buyer: "IFF", seller: null, target: "Frutarom (flavors and natural ingredients)", kind: "strategic", value: "About US$7.1bn including debt", note: "Closed October 4, 2018. About 70% of Frutarom's sales went to small and mid-sized customers and private label.", ref: "g-iff-frutarom" },
  { id: "symrise-adf", date: "2019-01-31", group: "Symrise", buyer: "Symrise", seller: null, target: "ADF/IDF (natural meat and egg based taste and nutrition ingredients)", kind: "strategic", value: "US$900m", note: "Closed November 1, 2019.", ref: "g-symrise-adf" },
  { id: "iff-nb", date: "2019-12-15", group: "IFF", buyer: "IFF", seller: "DuPont", target: "DuPont Nutrition & Biosciences", kind: "merger", value: "DuPont received a one time US$7.3bn cash payment", note: "Reverse Morris Trust. Closed February 1, 2021. DuPont shareholders ended with 55.4% of the combined IFF.", ref: "g-iff-nb" },
  { id: "mccormick-fona", date: "2020-12-30", group: "McCormick", buyer: "McCormick", seller: null, target: "FONA International", kind: "strategic", value: "US$710m cash", note: "A flavor maker with about US$114m of expected 2020 sales, bought by a spice and flavor company.", ref: "g-mccormick-fona" },
  { id: "riverside-flavorsum", date: "2021-04-13", group: "Private equity", buyer: "The Riverside Company", seller: null, target: "National Flavors, Bonnie & Don Flavours, GSB Flavor Creators (formed into FlavorSum)", kind: "private-equity", value: "Not disclosed", note: "The three firms joined the Riverside Flavor Platform in 2020 and unified as FlavorSum in April 2021.", ref: "g-flavorsum-riverside" },
  { id: "torani-satori", date: "2022-01-18", group: "Private equity", buyer: "Satori Capital", seller: null, target: "Torani (minority stake)", kind: "private-equity", value: "Not disclosed", note: "A minority investment. Torani also launched an employee stock ownership plan.", ref: "g-torani-satori" },
  { id: "dsm-firmenich", date: "2022-05-31", group: "dsm-firmenich", buyer: "dsm-firmenich", seller: null, target: "DSM and Firmenich (merger of equals)", kind: "merger", value: "Share exchange, no cash price", note: "Announced May 31, 2022. The merger completion in May 2023 is covered in the consolidation lesson.", ref: "g-dsm-announce" },
  { id: "exponent-fsi", date: "2023-02-21", group: "Private equity", buyer: "Exponent", seller: "IFF", target: "Flavor Specialty Ingredients (FSI)", kind: "private-equity", value: "US$220m cash", note: "IFF sold a unit with over US$100m of revenue to reduce debt.", ref: "g-exponent-fsi" },
  { id: "routin-argos", date: "2024-10-16", group: "Private equity", buyer: "Argos Climate Action fund, with SWEN Capital Partners", seller: null, target: "Groupe Routin (1883, Eyguebelle, Cappuccine, Artonic)", kind: "private-equity", value: "Not disclosed", note: "Press release dated October 16, 2024. SWEN co-invested alongside the Argos fund.", ref: "g-routin-argos" },
  { id: "warburg-flavorsum", date: "2025-07-28", group: "Private equity", buyer: "Warburg Pincus", seller: "The Riverside Company", target: "FlavorSum", kind: "private-equity", value: "Not disclosed", note: "Agreement announced July 28, 2025. FlavorSum had completed four add-on acquisitions under Riverside.", ref: "g-flavorsum-warburg" },
];

/** Syrup and paste brands and who owns them, as stated in the cited sources. */
export const BRANDS = [
  { brand: "Monin", owner: "Monin family (Olivier Monin, the founder's grandson)", type: "family", since: "1912", ref: "g-monin" },
  { brand: "Torani", owner: "Torani's third generation family owners, with a minority investment from Satori Capital and an employee stock ownership plan", type: "family", since: "1925 (minority investor from January 2022)", ref: "g-torani-satori" },
  { brand: "DaVinci Gourmet", owner: "Kerry", type: "strategic", since: "October 2003", ref: "g-kerry-davinci" },
  { brand: "1883 Maison Routin", owner: "Groupe Routin, backed by the Argos Climate Action fund with SWEN Capital Partners as co-investor", type: "private-equity", since: "October 2024", ref: "g-routin-argos" },
  { brand: "Amoretti", owner: "Barsoumian family (Company says)", type: "family", since: "1989", ref: "g-amoretti-about" },
];

export function groups(deals = DEALS) {
  return [...new Set(deals.map((d) => d.group))].sort((a, b) => a.localeCompare(b));
}

/** Deals matching a buyer group and/or a kind, oldest first. "all" (or empty) means no filter. */
export function filterDeals(deals = DEALS, { group = "all", kind = "all" } = {}) {
  return deals
    .filter((d) => (group === "all" || d.group === group) && (kind === "all" || d.kind === kind))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** What a group bought (targets, oldest first) and what it sold on, according to the deal list. */
export function rollUp(deals = DEALS, group) {
  if (typeof group !== "string" || group === "all") throw new RangeError("group must be one group name");
  const bought = filterDeals(deals, { group }).map((d) => d.target);
  const sold = filterDeals(deals).filter((d) => d.seller === group).map((d) => d.target);
  return { bought, sold };
}

export function brandsByType(brands = BRANDS, type = "all") {
  return brands.filter((b) => type === "all" || b.type === type);
}

// ---------- five forces ----------

/** Pressure scale: 1 = the force is weak (good for the firm), 5 = the force is strong (bad for the firm). */
export const FORCES = [
  { id: "rivalry", label: "Rivalry among existing firms", weak: "Few rivals, differentiated offers", strong: "Many similar rivals, price fights" },
  { id: "entrants", label: "Threat of new entrants", weak: "Formulas, certification and spec-in keep newcomers out", strong: "Anyone can start, little capital needed" },
  { id: "substitutes", label: "Threat of substitutes", weak: "Customers cannot do without the product", strong: "Customers can switch format or bring it in house" },
  { id: "buyers", label: "Power of buyers", weak: "Many small buyers, none dominant", strong: "A few big buyers set terms" },
  { id: "suppliers", label: "Power of suppliers", weak: "Many sources, easy to switch", strong: "Few sources or volatile crop prices" },
];

/** Illustrative starting ratings for four business types. Reasoned from the lessons, not measured. */
export const PROFILES = {
  "big-house": {
    label: "Big flavor house (Givaudan scale)",
    ratings: { rivalry: 3, entrants: 1, substitutes: 2, buyers: 4, suppliers: 3 },
    why: {
      rivalry: "A few houses of similar size compete hard on global accounts, but they compete on creativity and service more than price.",
      entrants: "Formulas, global plants, regulatory teams and being specified into customer products keep newcomers out.",
      substitutes: "Customers cannot launch a drink or snack without flavor, though some can run a flavor team in house.",
      buyers: "Global customers are big and buy on bids. Givaudan reported 42% of 2024 sales to global customers.",
      suppliers: "Natural inputs swing in price, but scale and upstream sourcing soften it.",
    },
  },
  "syrup-brand": {
    label: "Branded syrup maker (Torani or Monin style)",
    ratings: { rivalry: 4, entrants: 3, substitutes: 3, buyers: 4, suppliers: 2 },
    why: {
      rivalry: "Several established brands plus private label fight for the same café and retail shelf.",
      entrants: "Making syrup needs modest capital, but winning café menus and shelf space takes years.",
      substitutes: "Cafés can use other sweeteners, sauces or house made syrups.",
      buyers: "Coffee chains, distributors and grocers are large and can switch brands.",
      suppliers: "Sugar and common flavor ingredients have many sellers.",
    },
  },
  "nut-paste": {
    label: "Nut paste maker (Amoretti style niche)",
    ratings: { rivalry: 3, entrants: 2, substitutes: 3, buyers: 3, suppliers: 4 },
    why: {
      rivalry: "A handful of specialists and a few large processors share the niche.",
      entrants: "Roasting, milling and food safety know how take time to build.",
      substitutes: "Bakers can use cheaper nut flours, ready made fillings or other flavors.",
      buyers: "Many bakeries and chocolatiers, but large industrial bakers can bargain hard.",
      suppliers: "Nuts are crops with price swings and a limited number of large growers and processors.",
    },
  },
  "co-packer": {
    label: "Co-packer (contract manufacturer)",
    ratings: { rivalry: 5, entrants: 3, substitutes: 4, buyers: 5, suppliers: 3 },
    why: {
      rivalry: "Many plants offer similar capacity, so price and lead time decide.",
      entrants: "Equipment can be bought, though certifications take time.",
      substitutes: "Customers can move production in house or to another plant.",
      buyers: "Customers own the brand and the recipe, so they can leave with them.",
      suppliers: "Materials are often supplied or specified by the customer.",
    },
  },
};

/**
 * Attractiveness from five ratings (1 to 5 each). Equal weights unless `weights` is given.
 * score 100 = every force weak, 0 = every force strong. verdict: >= 60 attractive, >= 40 mixed, else hard.
 */
export function attractiveness(ratings, weights = {}) {
  let sum = 0;
  let wsum = 0;
  let strongest = null;
  let weakest = null;
  for (const f of FORCES) {
    const r = ratings?.[f.id];
    if (!Number.isFinite(r) || r < 1 || r > 5) throw new RangeError(`rating for ${f.id} must be a number from 1 to 5`);
    const w = weights[f.id] ?? 1;
    if (!Number.isFinite(w) || w < 0) throw new RangeError(`weight for ${f.id} must be 0 or more`);
    sum += r * w;
    wsum += w;
    if (strongest === null || r > ratings[strongest]) strongest = f.id;
    if (weakest === null || r < ratings[weakest]) weakest = f.id;
  }
  if (wsum === 0) throw new RangeError("at least one weight must be above 0");
  const pressure = sum / wsum;
  const score = Math.round(((5 - pressure) / 4) * 100);
  const verdict = score >= 60 ? "Attractive" : score >= 40 ? "Mixed" : "Hard";
  return { score, verdict, pressure, strongest, weakest };
}

// ---------- UI (browser only) ----------

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) n.append(c);
  return n;
}

function option(value, text) {
  return el("option", { value, text });
}

const KIND_LABEL = { strategic: "Strategic buyer", merger: "Merger", "private-equity": "Private equity" };

export const ownership = {
  id: "g-who-owns-whom",
  title: "Who owns whom: a sourced deal timeline",
  blurb:
    "Filter fourteen sourced deals by buyer group to see which companies rolled into which, then check who owns five well known syrup and paste brands.",
  mount(root) {
    const groupSel = el("select", { id: "g-group" }, option("all", "All buyers"), ...groups().map((g) => option(g, g)));
    const kindSel = el("select", { id: "g-kind" }, option("all", "All kinds"), ...Object.entries(KIND_LABEL).map(([k, v]) => option(k, v)));
    const out = el("div", { class: "lab-out", "aria-live": "polite" });
    root.append(
      el(
        "div",
        { class: "lab-controls" },
        el("div", { class: "field" }, el("label", { for: "g-group", text: "Buyer group" }), groupSel),
        el("div", { class: "field" }, el("label", { for: "g-kind", text: "Kind of deal" }), kindSel),
      ),
      out,
    );

    function render() {
      const rows = filterDeals(DEALS, { group: groupSel.value, kind: kindSel.value });
      const roll = groupSel.value === "all" ? null : rollUp(DEALS, groupSel.value);
      const table = el(
        "table",
        { class: "table" },
        el("caption", { class: "small muted", text: `${rows.length} deal${rows.length === 1 ? "" : "s"} shown, oldest first` }),
        el("thead", {}, el("tr", {}, ...["Date", "Buyer", "Target", "Value", "Note"].map((h) => el("th", { scope: "col", text: h })))),
        el(
          "tbody",
          {},
          ...rows.map((d) =>
            el("tr", {}, el("td", { class: "nowrap", text: d.date }), el("td", { text: d.buyer }), el("td", { text: d.target }), el("td", { text: d.value }), el("td", { class: "small", text: d.note })),
          ),
        ),
      );
      const summary = roll
        ? el("p", { class: "note" }, `${groupSel.value} bought: ${roll.bought.join("; ") || "nothing in this list"}.${roll.sold.length ? ` It sold: ${roll.sold.join("; ")}.` : ""}`)
        : null;
      const brandTable = el(
        "table",
        { class: "table" },
        el("caption", { class: "small muted", text: "Who owns the brands (as stated in the cited sources)" }),
        el("thead", {}, el("tr", {}, ...["Brand", "Owner", "Type", "Since"].map((h) => el("th", { scope: "col", text: h })))),
        el("tbody", {}, ...BRANDS.map((b) => el("tr", {}, el("td", { text: b.brand }), el("td", { text: b.owner }), el("td", { text: b.type }), el("td", { text: b.since })))),
      );
      const wrap = (t, label) => el("div", { class: "table-wrap", role: "region", "aria-label": label, tabindex: "0" }, t);
      out.replaceChildren(
        ...(summary ? [summary] : []),
        rows.length ? wrap(table, "Deals") : el("p", { class: "note", text: "No deal matches both filters." }),
        wrap(brandTable, "Brand owners"),
      );
    }

    groupSel.addEventListener("change", render);
    kindSel.addEventListener("change", render);
    render();
  },
};

export const fiveForces = {
  id: "g-five-forces",
  title: "Score the five forces for a business",
  blurb:
    "Pick a type of business, then change one force at a time. The attractiveness read moves, and the note says why the starting rating was chosen. Starting ratings are Illustrative.",
  mount(root) {
    const profSel = el("select", { id: "g-profile" }, ...Object.entries(PROFILES).map(([id, p]) => option(id, p.label)));
    const forceSel = el("select", { id: "g-force" }, ...FORCES.map((f) => option(f.id, f.label)));
    const slider = el("input", { type: "range", id: "g-rating", min: "1", max: "5", step: "1", value: "3" });
    const sliderLabel = el("label", { for: "g-rating" });
    const out = el("div", { class: "lab-out", "aria-live": "polite" });
    let ratings = { ...PROFILES["big-house"].ratings };

    root.append(
      el("p", { class: "note" }, el("span", { class: "tag-ill", text: "Illustrative" }), " Starting ratings are teaching judgments from the lessons, not measurements."),
      el(
        "div",
        { class: "lab-controls" },
        el("div", { class: "field" }, el("label", { for: "g-profile", text: "Business" }), profSel),
        el("div", { class: "field" }, el("label", { for: "g-force", text: "Force to change" }), forceSel),
        el("div", { class: "field" }, sliderLabel, slider),
      ),
      out,
    );

    function syncSlider() {
      slider.value = String(ratings[forceSel.value]);
    }

    function render() {
      const force = FORCES.find((f) => f.id === forceSel.value);
      const profile = PROFILES[profSel.value];
      sliderLabel.textContent = `${force.label}: ${ratings[force.id]} of 5 (1 = ${force.weak.toLowerCase()}, 5 = ${force.strong.toLowerCase()})`;
      const a = attractiveness(ratings);
      const strongest = FORCES.find((f) => f.id === a.strongest);
      out.replaceChildren(
        el("div", { class: "grid-3" },
          el("div", { class: "stat" }, el("span", { class: "stat-label", text: "Attractiveness" }), el("span", { class: "stat-value", text: `${a.score} of 100` })),
          el("div", { class: "stat" }, el("span", { class: "stat-label", text: "Read" }), el("span", { class: "stat-value", text: a.verdict })),
          el("div", { class: "stat" }, el("span", { class: "stat-label", text: "Strongest pressure" }), el("span", { class: "stat-value", text: strongest.label })),
        ),
        ...FORCES.map((f) =>
          el("div", { class: "lab-row" },
            el("span", { class: "small", text: `${f.label}: ${ratings[f.id]}` }),
            el("div", { class: "bar-track" }, el("div", { class: "bar-fill", style: `width:${(ratings[f.id] / 5) * 100}%` })),
          ),
        ),
        el("p", { class: "small", text: `${force.label}, starting rating ${profile.ratings[force.id]}: ${profile.why[force.id]}` }),
      );
    }

    profSel.addEventListener("change", () => {
      ratings = { ...PROFILES[profSel.value].ratings };
      syncSlider();
      render();
    });
    forceSel.addEventListener("change", () => {
      syncSlider();
      render();
    });
    slider.addEventListener("input", () => {
      ratings[forceSel.value] = Number(slider.value);
      render();
    });
    syncSlider();
    render();
  },
};

export default ownership;
