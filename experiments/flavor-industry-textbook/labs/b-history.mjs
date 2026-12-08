// Lab B: interactive timeline. Pure functions first, UI inside mount().

export const ERAS = [
  { id: "spice", label: "Spice trade" },
  { id: "chemistry", label: "Chemistry" },
  { id: "regulation", label: "Regulation" },
  { id: "coffeehouse", label: "Coffeehouse and specialty brands" },
  { id: "consolidation", label: "Consolidation and clean label" },
];

/** Events whose era is switched on, oldest first. Ties keep their original order. Input is not changed. */
export function filterEvents(events, eras) {
  const on = new Set(eras);
  return events
    .map((e, i) => [e, i])
    .filter(([e]) => on.has(e.era))
    .sort((a, b) => a[0].year - b[0].year || a[1] - b[1])
    .map(([e]) => e);
}

/** Flip one era in the active list. Result follows the order of ERAS and ignores unknown ids. */
export function toggleEra(active, era) {
  const on = new Set(active);
  if (on.has(era)) on.delete(era);
  else on.add(era);
  return ERAS.map((e) => e.id).filter((id) => on.has(id));
}

/** Keep the selected event if it is still visible, otherwise fall back to the first visible one. */
export function pickSelected(visible, id) {
  return visible.find((e) => e.id === id) ?? visible[0] ?? null;
}

// ev is the evidence label shown on the fact; change is our reading of what it meant for the business.
export const EVENTS = [
  {
    id: "b-ev-gama",
    year: 1498,
    era: "spice",
    title: "Da Gama reaches Calicut by sea",
    what: "On 20 May 1498 Vasco da Gama's fleet reached Calicut on India's southwest coast, the first European voyage to India around the Cape of Good Hope.",
    change: "A sea route let European buyers go to the source and go around the Muslim merchants who had held the trade with India. The business idea starts here: whoever controls a route keeps the gap between a spice's price at origin and its price in Europe.",
    ev: "Reported",
    src: "Britannica, Vasco da Gama",
  },
  {
    id: "b-ev-voc",
    year: 1602,
    era: "spice",
    title: "The Dutch East India Company is chartered",
    what: "The States General of the Netherlands established the VOC on 20 March 1602 with a 21 year monopoly on Asian trade. It was one of the first joint stock companies, and for a time it monopolised nutmeg, mace and cloves, selling them at 14 to 17 times the price it paid in Indonesia.",
    change: "Spice trading became a financed, share owned business with pricing power built on a scarce origin. It also shows the risk: a supply monopoly lasts only as long as you control where the crop grows.",
    ev: "Reported",
    src: "Wikipedia, Dutch East India Company",
  },
  {
    id: "b-ev-albius",
    year: 1841,
    era: "spice",
    title: "A 12 year old makes vanilla farmable outside Mexico",
    what: "Edmond Albius, an enslaved boy on Réunion, found a quick way to pollinate vanilla orchids by hand with a thin stick, lifting the flap between the anther and the stigma. Nearly all vanilla is still pollinated this way, and Madagascar became and remains the world's chief producer.",
    change: "Vanilla supply moved from its Mexican home to island plantations and became a tradable crop. Hand labor is still the cost base: pollination and months of curing explain why vanilla stays one of the most expensive spices.",
    ev: "Reported",
    src: "Wikipedia, Edmond Albius · Britannica, Vanilla",
  },
  {
    id: "b-ev-vanillin",
    year: 1874,
    era: "chemistry",
    title: "Vanillin is made from pine bark, not from orchids",
    what: "Ferdinand Tiemann and Wilhelm Haarmann worked out vanillin's structure and found a way to make it from coniferin, a compound in pine bark. They founded Haarmann & Reimer and began the first industrial vanillin production in Holzminden, Germany. The synthesis is from 1874.",
    change: "For the first time a flavor was manufactured, not farmed. Supply no longer waited on a harvest and price followed chemistry and scale. Natural vanilla survived as the premium, and natural versus artificial became a labeling question (Chapter C). Haarmann & Reimer is a root of today's Symrise.",
    ev: "Reported",
    src: "Wikipedia, Vanillin and Symrise",
  },
  {
    id: "b-ev-polak",
    year: 1889,
    era: "chemistry",
    title: "Polak & Schwarz opens in Zutphen",
    what: "Leopold Schwarz and his brother in law Joseph Polak founded Polak & Schwarz on 27 January 1889 in the Dutch town of Zutphen. The firm took an interest in spices, flavors and fragrances and grew to 36 sites worldwide.",
    change: "A family trading house became an international flavor business with plants in many countries, a pattern later houses repeated. It is one of the two parents of IFF.",
    ev: "Reported",
    src: "Wikipedia, International Flavors & Fragrances",
  },
  {
    id: "b-ev-firmenich",
    year: 1895,
    era: "chemistry",
    title: "Chuit & Naef starts in Geneva, later Firmenich",
    what: "Chemist Philippe Chuit and businessman Martin Naef founded Chuit & Naef in Geneva in 1895. Fred Firmenich joined in 1900 and the firm was later renamed Firmenich SA. One company history says its first product was vanillin.",
    change: "A chemist plus a merchant: technical skill paired with selling set the template for the Swiss houses, and Geneva became a center of the trade. Firmenich later merged into dsm-firmenich.",
    ev: "Reported",
    src: "Wikipedia, Firmenich · FundingUniverse company history",
  },
  {
    id: "b-ev-givaudan",
    year: 1895,
    era: "chemistry",
    title: "Givaudan is founded as a perfumery",
    what: "Léon and Xavier Givaudan founded Givaudan in 1895 in Zurich, and it moved to Geneva and built a factory in Vernier in 1898. It entered flavors by buying Ersolko SA in 1948.",
    change: "Givaudan began in perfume, not food, and entered flavor 53 years later by acquisition, a pattern that repeats: houses grow by buying. It is the largest company in flavor and fragrance today.",
    ev: "Reported",
    src: "Wikipedia, Givaudan",
  },
  {
    id: "b-ev-torani",
    year: 1925,
    era: "coffeehouse",
    title: "Torani sells Italian soda syrups from San Francisco",
    what: "Rinaldo and Ezilda Torre, who had come from Lucca, Italy, began making syrups in San Francisco's North Beach in 1925: Anisette, Grenadine, Lemon, Orgeat and Tamarindo, mixed with sparkling water as Italian soda in local cafés.",
    change: "The first brand in this story that sold flavor in bottles to cafés rather than by the kilogram to manufacturers. It is the specialty ingredient brand model of Chapter A.",
    ev: "Company says",
    src: "Torani, Our Story (torani.com/our-story)",
  },
  {
    id: "b-ev-faa",
    year: 1958,
    era: "regulation",
    title: "The Food Additives Amendment makes safety a legal test",
    what: "The 1958 Food Additives Amendments to the U.S. Federal Food, Drug, and Cosmetic Act defined a food additive as a substance not generally recognized as safe by qualified experts. Substances in use before 1 January 1958 could be shown safe through common use in food.",
    change: "Safety became a question every flavor ingredient had to answer. Because qualified experts could make the call, the trade built its own review, and regulatory staff became a standing function inside flavor companies.",
    ev: "Public record",
    src: "FEMA, About the FEMA GRAS program",
  },
  {
    id: "b-ev-iff",
    year: 1958,
    era: "consolidation",
    title: "Polak & Schwarz and van Ameringen-Haebler merge into IFF",
    what: "The two companies announced their merger in 1958 to form International Flavors & Fragrances. Polak & Schwarz was strong in flavors and van Ameringen-Haebler in fragrances. IFF listed on the New York Stock Exchange in 1964.",
    change: "Flavor and fragrance strengths joined in one scaled company, an early version of the merger pattern that shaped the top of the industry.",
    ev: "Reported",
    src: "Wikipedia, International Flavors & Fragrances",
  },
  {
    id: "b-ev-fema",
    year: 1960,
    era: "regulation",
    title: "FEMA's expert panel starts reviewing flavor ingredients",
    what: "The Flavor and Extract Manufacturers Association (FEMA) began its GRAS program with a 1959 survey of flavor ingredients in use, and set up its first Expert Panel in 1960. The panel usually has six to eight independent scientists in toxicology, chemistry, biochemistry and pathology, and FEMA calls it the longest running industry GRAS program.",
    change: "The trade gained a common safety language. Lists of FEMA GRAS flavor ingredients became the reference for houses, customers and regulators. Applications come only from FEMA members, so regulatory skill became a competitive asset.",
    ev: "Public record",
    src: "FEMA, About the FEMA GRAS program",
  },
  {
    id: "b-ev-starbucks71",
    year: 1971,
    era: "coffeehouse",
    title: "Starbucks opens as a coffee bean seller",
    what: "Jerry Baldwin, Zev Siegl and Gordon Bowker opened Starbucks on 30 March 1971 at Seattle's Pike Place Market, selling coffee beans and equipment, not drinks. It became a coffeehouse chain under Howard Schultz, CEO from 1986 to 2000.",
    change: "Specialty coffee created a new flavor customer: the café, which buys syrup by the case to flavor espresso drinks. It is the customer class later served by Torani, Monin, DaVinci Gourmet and Amoretti. This link is our reading.",
    ev: "Reported",
    src: "Wikipedia, Starbucks",
  },
  {
    id: "b-ev-amoretti",
    year: 1989,
    era: "coffeehouse",
    title: "Amoretti starts with one confection and pivots to pastes",
    what: "Jack and Ara Barsoumian, with Maral and Hasmig, founded Amoretti in Chatsworth, California, around an almond and pistachio marzipan style confection. It sold mostly at Christmas, so they sold its almond and pistachio pastes to bakeries and chocolatiers and then made what customers asked for.",
    change: "Selling the component, not the dish: a seasonal consumer product became a year round ingredient business, and customer requests built the catalog. The pivot is the center of the case study.",
    ev: "Company says",
    src: "Amoretti About · Terra Firma, 2021 · Ventura County Reporter, 2024",
  },
  {
    id: "b-ev-starbucks92",
    year: 1992,
    era: "coffeehouse",
    title: "Starbucks goes public",
    what: "Starbucks completed its initial public offering in June 1992.",
    change: "Public money funded a national chain of cafés, and each café needs syrup, milk and cups. Café counts drive demand for syrup brands. This link is our reading.",
    ev: "Reported",
    src: "Wikipedia, Starbucks",
  },
  {
    id: "b-ev-symrise",
    year: 2003,
    era: "consolidation",
    title: "Symrise is formed from two neighbors in Holzminden",
    what: "Haarmann & Reimer, a Bayer subsidiary since 1953, and Dragoco, both based in Holzminden, Germany, merged; the merger completed on 23 May 2003. Symrise later bought the Diana Group in 2014 in a deal valued at around €1.3 billion including debt.",
    change: "Two local rivals became one global house. The industry's consolidation is often a local story first: the same town, the same customers.",
    ev: "Reported",
    src: "Wikipedia, Symrise",
  },
  {
    id: "b-ev-kerry",
    year: 2003,
    era: "consolidation",
    title: "Kerry buys the café syrup maker Da Vinci Gourmet",
    what: "In October 2003 Kerry Group of Ireland bought Seattle based Da Vinci Gourmet, a syrup maker serving specialty coffee chains in more than 40 countries, together with Crystals International for US$62 million for the two companies. The Seattle Post-Intelligencer called Da Vinci a $25 million a year business.",
    change: "A global ingredients group bought a café syrup brand. Syrups for coffee chains had become large enough to be worth buying, and a bigger player was entering the layer where small brands live.",
    ev: "Reported",
    src: "Just Food, 2003 · Seattle Post-Intelligencer",
  },
  {
    id: "b-ev-quest",
    year: 2007,
    era: "consolidation",
    title: "Givaudan closes its purchase of Quest International",
    what: "Givaudan announced the Quest International deal on 22 November 2006. It closed on 2 March 2007 after U.S. and EU approval.",
    change: "Regulators had to clear the deal because the top of the industry is a handful of firms. It made Givaudan the leader in fine fragrance and consumer products as well as flavors.",
    ev: "Reported",
    src: "Wikipedia, Givaudan",
  },
  {
    id: "b-ev-amazon",
    year: 2011,
    era: "coffeehouse",
    title: "Amoretti lists on Amazon",
    what: "In fall 2011 Amoretti began offering a large range on Amazon, later adding Amazon Canada and Amazon UK.",
    change: "A specialty ingredient brand could now reach home cooks and tiny shops directly, without a distributor. D2C became a second channel beside distributors (Chapter E).",
    ev: "Company says",
    src: "Amoretti, About (original page)",
  },
  {
    id: "b-ev-nestle",
    year: 2015,
    era: "consolidation",
    title: "Nestlé USA pledges to drop artificial flavors and certified colors",
    what: "On 17 February 2015 Nestlé USA said that by the end of 2015 more than 250 products across 10 brands, including Butterfinger, Crunch and Baby Ruth, would be free of artificial flavors and FDA certified colors. It planned natural vanilla flavor in place of artificial vanillin in Crunch. In June 2026 it reported finishing the removal of FD&C artificial colors across its U.S. portfolio.",
    change: "A large brand owner rewriting its recipes sent a request down the chain: flavor suppliers had to offer natural alternatives. Clean label became a product requirement, and the 1874 vanillin story ran in reverse on the label.",
    ev: "Reported",
    src: "Nestlé USA release, 2015 · FoodNavigator-USA, 2026",
  },
  {
    id: "b-ev-iffnb",
    year: 2019,
    era: "consolidation",
    title: "IFF announces a merger with DuPont Nutrition & Biosciences",
    what: "IFF announced a Reverse Morris Trust merger with DuPont's Nutrition & Biosciences business, valuing that business at $26.2 billion and the combined company at $45.4 billion on an enterprise value basis.",
    change: "Flavor, texture, enzymes and nutrition under one roof. Houses were widening from flavor into whole ingredient systems, which lets a large customer buy more from one supplier. This reading is ours.",
    ev: "Reported",
    src: "Wikipedia, International Flavors & Fragrances",
  },
  {
    id: "b-ev-dsmf",
    year: 2023,
    era: "consolidation",
    title: "DSM and Firmenich merge into dsm-firmenich",
    what: "A merger of equals announced in May 2022 became effective on 8 May 2023, through an exchange offer for DSM shares and the contribution of all Firmenich shares.",
    change: "A Dutch nutrition and materials group joined a Swiss flavor and fragrance house. Four houses now sit at the top of the industry, the structure Chapter G examines.",
    ev: "Public record",
    src: "dsm-firmenich integrated annual report 2023",
  },
];

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "text") el.textContent = v;
    else el.setAttribute(k, v);
  }
  for (const kid of kids) el.append(kid);
  return el;
}

export default {
  id: "b-timeline",
  title: "Timeline: how flavor became a business",
  blurb:
    "Switch eras on and off to see the events that built the trade, and click one to read what it changed for the business. Dates come from the sources named on each event.",
  mount(root) {
    let active = ERAS.map((e) => e.id);
    let selectedId = "b-ev-vanillin";

    const chipRow = h("div", { class: "lab-row", role: "group", "aria-label": "Eras to show" });
    const chips = ERAS.map((era) => {
      const c = h("button", { type: "button", class: "chip", "aria-pressed": "true" });
      c.addEventListener("click", () => {
        active = toggleEra(active, era.id);
        render();
      });
      chipRow.append(c);
      return c;
    });
    const all = h("button", { type: "button", class: "btn", text: "Show all eras" });
    all.addEventListener("click", () => {
      active = ERAS.map((e) => e.id);
      render();
    });
    const count = h("span", { class: "small muted", role: "status" });
    chipRow.append(all, count);

    const listBox = h("div", { class: "lab-out scroll-list", role: "region", "aria-label": "Events", tabindex: "0" });
    const detail = h("div", { class: "lab-out detail-pane detail-first", "aria-live": "polite" });
    root.append(chipRow, h("div", { class: "grid-2" }, listBox, detail));

    let refocus = false;
    function render() {
      chips.forEach((c, i) => {
        const era = ERAS[i];
        const on = active.includes(era.id);
        const n = EVENTS.filter((e) => e.era === era.id).length;
        c.textContent = `${era.label} (${n})`;
        c.classList.toggle("is-on", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });

      const visible = filterEvents(EVENTS, active);
      count.textContent = `${visible.length} of ${EVENTS.length} events shown`;
      const current = pickSelected(visible, selectedId);
      selectedId = current ? current.id : selectedId;
      const eraLabel = Object.fromEntries(ERAS.map((e) => [e.id, e.label]));

      listBox.replaceChildren();
      if (visible.length === 0) {
        listBox.append(h("p", { class: "note", text: "No era is switched on. Pick at least one era above." }));
      } else {
        const tbody = h("tbody");
        for (const ev of visible) {
          const btn = h("button", { type: "button", class: ev.id === selectedId ? "node is-on" : "node", "aria-pressed": ev.id === selectedId ? "true" : "false", text: ev.title });
          btn.addEventListener("click", () => {
            selectedId = ev.id;
            refocus = true;
            render();
          });
          tbody.append(h("tr", {}, h("th", { scope: "row", text: String(ev.year) }), h("td", { class: "hide-narrow", text: eraLabel[ev.era] }), h("td", {}, btn)));
        }
        listBox.append(
          h(
            "table",
            { class: "table" },
            h("thead", {}, h("tr", {}, h("th", { scope: "col", text: "Year" }), h("th", { scope: "col", class: "hide-narrow", text: "Era" }), h("th", { scope: "col", text: "Event" }))),
            tbody,
          ),
        );
        if (refocus) tbody.querySelector("[aria-pressed=true]")?.focus({ preventScroll: true });
        refocus = false;
      }

      detail.replaceChildren();
      if (!current) {
        detail.append(h("p", { class: "muted", text: "Select an event to see what changed for the business." }));
        return;
      }
      detail.append(
        h("p", {}, h("strong", { text: `${current.year}: ${current.title}` })),
        h("p", {}, h("span", { class: "tag-ev", "data-label": current.ev, text: current.ev }), document.createTextNode(` ${current.what}`)),
        h("p", {}, h("strong", { text: "What changed for the business" }), document.createTextNode(`: ${current.change}`)),
        h("p", { class: "small muted", text: `Source: ${current.src}` }),
      );
    }
    render();
  },
};
