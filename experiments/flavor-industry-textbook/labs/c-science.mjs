// Chapter C labs: "Label it" (US vanilla label statement) and a syrup Brix calculator.
// Pure functions first (Node-testable), UI after. No DOM access at import time.

const ECFR = "https://www.ecfr.gov/current/title-21/";

export const COMPONENTS = [
  { id: "vanillaExtract", name: "Vanilla extract", detail: "Cured vanilla beans extracted in water and ethyl alcohol." },
  { id: "naturalVanillin", name: "Natural vanillin, non vanilla source", detail: "Vanillin made by fermenting a plant compound such as ferulic acid." },
  { id: "syntheticVanillin", name: "Synthetic vanillin", detail: "Vanillin made by chemical synthesis, for example from guaiacol." },
  { id: "ethylVanillin", name: "Ethyl vanillin", detail: "A stronger cousin of vanillin that does not occur in nature." },
  { id: "otherNatural", name: "Other natural flavors", detail: "For example a natural cream or caramel flavor that rounds out the note." },
];

const VALID = new Set(COMPONENTS.map((c) => c.id));

function result(label, kind, cite, anchor, why) {
  return { label, kind, cite, url: ECFR + anchor, why };
}

/**
 * Simplified US label statement for a vanilla flavor, from what is in it.
 * Teaching model of 21 CFR 169 and 21 CFR 101.22, not regulatory advice.
 * Assumes any extract meets the one unit per gallon minimum of 169.175(a)
 * and that added vanillin stays within the 1 ounce per unit cap of 169.180(a).
 * @param {Iterable<string>} components ids from COMPONENTS
 * @param {{alcoholPct?: number}} [opts] ethyl alcohol, percent by volume
 */
export function labelFor(components, { alcoholPct = 35 } = {}) {
  if (typeof alcoholPct !== "number" || !(alcoholPct >= 0 && alcoholPct <= 100)) {
    throw new RangeError("alcoholPct must be a number from 0 to 100");
  }
  const ids = new Set(components);
  for (const id of ids) if (!VALID.has(id)) throw new RangeError(`Unknown component: ${id}`);

  const extract = ids.has("vanillaExtract");
  const artificial = ids.has("syntheticVanillin") || ids.has("ethylVanillin");
  const natural = ids.has("naturalVanillin") || ids.has("otherNatural");
  const strong = alcoholPct >= 35;

  if (ids.size === 0) {
    return { label: null, kind: "none", cite: null, url: null, why: "Pick at least one component." };
  }

  if (extract && !artificial && !natural) {
    return strong
      ? result("Vanilla extract", "standard", "21 CFR 169.175", "section-169.175",
        "Bean extractives in aqueous ethyl alcohol, at least 35 percent alcohol by volume and at least one unit of vanilla constituent per gallon. Only glycerin, propylene glycol, sugar, dextrose and corn syrup may be added.")
      : result("Vanilla flavoring", "standard", "21 CFR 169.177", "section-169.177",
        "Same recipe as vanilla extract but with less than 35 percent alcohol by volume, so the standard changes the name to vanilla flavoring.");
  }

  if (extract && ids.has("syntheticVanillin") && !ids.has("ethylVanillin") && !natural) {
    return strong
      ? result("Vanilla-vanillin extract (contains vanillin, an artificial flavor)", "standard", "21 CFR 169.180", "section-169.180",
        "Vanilla extract plus added vanillin, up to 1 ounce per unit of vanilla constituent. The name must be followed by the statement that vanillin is an artificial flavor. The name carries a fold number: the whole number found by adding the units of vanilla constituent per gallon to the ounces of added vanillin per gallon, left out when that strength is under 2-fold.")
      : result("Vanilla-vanillin flavoring (contains vanillin, an artificial flavor)", "standard", "21 CFR 169.181", "section-169.181",
        "The same vanilla-vanillin recipe with less than 35 percent alcohol by volume, which makes it a flavoring instead of an extract. The name uses the same fold number and the same artificial flavor statement.");
  }

  if (extract && !artificial) {
    return result("Natural vanilla flavor with other natural flavors (WONF)", "natural", "21 CFR 101.22(i)(1)(iii)", "section-101.22#p-101.22(i)(1)(iii)",
      "Still natural, but it can no longer be called vanilla extract: 169.175 allows only glycerin, propylene glycol, sugar, dextrose and corn syrup as optional ingredients. A natural flavor that is partly from vanilla and partly from other sources takes the words with other natural flavor.");
  }

  if (artificial && (extract || natural)) {
    return result("Natural and artificial vanilla flavor", "mixed", "21 CFR 101.22(g)(3)", "section-101.22#p-101.22(g)(3)",
      "Synthetic vanillin and ethyl vanillin are artificial flavors under 101.22(a)(1). A flavor holding both a natural and an artificial part is labeled natural and artificial.");
  }

  if (artificial) {
    return result("Artificial vanilla flavor", "artificial", "21 CFR 101.22(a)(1)", "section-101.22#p-101.22(a)(1)",
      "A flavoring substance not derived from a spice, fruit, plant material, meat, dairy product or their fermentation products is an artificial flavor, and a flavor made only of such substances is labeled artificial, as in artificial strawberry flavor under 101.22(g)(3).");
  }

  return result("Natural flavor", "natural", "21 CFR 101.22(a)(3)", "section-101.22#p-101.22(a)(3)",
    "Flavor made from plant material by roasting, heating, enzymolysis or fermentation counts as natural under 101.22(a)(3), and an ingredient list may say natural flavor (101.22(h)(1)). None of it comes from the vanilla bean, so under 101.22(i)(1)(ii) a food using it may not claim vanilla as its source: it names the source of the flavor or says artificially flavored.");
}

/**
 * Brix of a drink made by adding syrup to a liquid base, by mass.
 * Brix is grams of sucrose per 100 grams of solution, so Brix mixes as a mass weighted average.
 */
export function brixAfterDilution({ syrupGrams, syrupBrix, liquidGrams, liquidBrix = 0 }) {
  for (const [k, v] of Object.entries({ syrupGrams, syrupBrix, liquidGrams, liquidBrix })) {
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) throw new RangeError(`${k} must be a number of 0 or more`);
  }
  if (syrupBrix > 100 || liquidBrix > 100) throw new RangeError("Brix cannot exceed 100");
  const total = syrupGrams + liquidGrams;
  if (total === 0) throw new RangeError("Total mass must be above 0");
  return (syrupGrams * syrupBrix + liquidGrams * liquidBrix) / total;
}

// Inference from "30 calories per pump" on Amoretti's brown sugar syrup page, at 4 kcal per gram of sugar.
export const SUGAR_G_PER_PUMP = 7.5;
// 8 fluid ounces of an unsweetened water like base, in grams.
export const BASE_GRAMS_8OZ = 236.6;

/** Brix of an 8 oz drink from pumps of a syrup whose sugar per pump is fixed. */
export function drinkFromPumps({ pumps, syrupBrix }) {
  if (!(syrupBrix > 0 && syrupBrix <= 100)) throw new RangeError("syrupBrix must be above 0 and at most 100");
  const syrupGramsPerPump = SUGAR_G_PER_PUMP / (syrupBrix / 100);
  const syrupGrams = pumps * syrupGramsPerPump;
  const brix = brixAfterDilution({ syrupGrams, syrupBrix, liquidGrams: BASE_GRAMS_8OZ });
  return { syrupGramsPerPump, syrupGrams, sugarGrams: pumps * SUGAR_G_PER_PUMP, brix, dilution: syrupBrix / (brix || 1) };
}

// ---------- UI ----------

function h(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}

const labelIt = {
  id: "c-label-it",
  title: "Label it: what does this vanilla flavor have to be called?",
  blurb: "Switch components on and off and watch the legal name change. Adding a cheap ingredient to vanilla extract can cost it the right to say extract.",
  mount(root) {
    let on = new Set(["vanillaExtract", "syntheticVanillin"]);
    let alcohol = 35;

    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const chips = new Map();

    const rows = COMPONENTS.map((c) => {
      const chip = h("button", {
        type: "button", class: "chip", "aria-pressed": "false", id: `c-label-${c.id}`,
        onclick: () => { on.has(c.id) ? on.delete(c.id) : on.add(c.id); render(); },
      }, c.name);
      chips.set(c.id, chip);
      return h("div", { class: "lab-row" }, chip, h("span", { class: "small muted", text: c.detail }));
    });

    const alcoholId = "c-label-alcohol";
    const alcoholSelect = h("select", {
      id: alcoholId,
      onchange: (e) => { alcohol = Number(e.target.value); render(); },
    },
    h("option", { value: "35", text: "35 percent or more (a true extract)" }),
    h("option", { value: "20", text: "Under 35 percent (a flavoring)" }));

    root.append(
      h("div", { class: "lab-stack", role: "group", "aria-label": "Vanilla flavor components" },
        h("p", { class: "small muted", text: "Vanilla flavor components. Switch each on or off." }),
        rows,
        h("div", { class: "field" }, h("label", { for: alcoholId, text: "Ethyl alcohol in the finished product, by volume" }), alcoholSelect)),
      out,
    );

    function render() {
      for (const [id, chip] of chips) {
        const isOn = on.has(id);
        chip.classList.toggle("is-on", isOn);
        chip.setAttribute("aria-pressed", String(isOn));
      }
      const r = labelFor(on, { alcoholPct: alcohol });
      out.replaceChildren(
        h("div", { class: "stat" },
          h("span", { class: "stat-label", text: "US label statement" }),
          h("span", { class: "stat-value", text: r.label ?? "Nothing selected" })),
        r.cite
          ? h("p", { class: "small" },
            h("span", { class: "tag-ev", text: "Rule" }), " ",
            h("a", { href: r.url, target: "_blank", rel: "noopener noreferrer", text: r.cite }), ". ", r.why)
          : h("p", { class: "small muted", text: r.why }),
        h("p", { class: "note", text: "Simplified teaching model, not regulatory advice. It assumes the extract meets the one unit per gallon minimum and that added vanillin stays within the 1 ounce per unit cap. Real labels depend on the full formula, the customer's finished food and FDA's current views." }),
      );
    }
    render();
  },
};

export const syrupLab = {
  id: "c-syrup-brix",
  title: "Syrup to drink: how sweet is a pumped drink?",
  blurb: "Brix is grams of sugar per 100 grams of liquid. A 65 Brix syrup pumped into a cup is diluted about thirteen times.",
  mount(root) {
    let pumps = 1.75;
    let syrupBrix = 65;
    const out = h("div", { class: "lab-out", "aria-live": "polite" });

    const pumpsId = "c-syrup-pumps";
    const brixId = "c-syrup-brix-input";
    const pumpsVal = h("span", { class: "small muted" });
    const brixVal = h("span", { class: "small muted" });

    const pumpsInput = h("input", { id: pumpsId, type: "range", min: "0.5", max: "4", step: "0.25", value: String(pumps),
      oninput: (e) => { pumps = Number(e.target.value); render(); } });
    const brixInput = h("input", { id: brixId, type: "range", min: "50", max: "70", step: "1", value: String(syrupBrix),
      oninput: (e) => { syrupBrix = Number(e.target.value); render(); } });

    root.append(
      h("div", { class: "lab-controls" },
        h("div", { class: "field" }, h("label", { for: pumpsId, text: "Pumps of syrup in an 8 fl oz cold drink" }), pumpsInput, pumpsVal),
        h("div", { class: "field" }, h("label", { for: brixId, text: "Syrup strength, degrees Brix" }), brixInput, brixVal)),
      out,
    );

    function render() {
      const d = drinkFromPumps({ pumps, syrupBrix });
      pumpsVal.textContent = ` ${pumps} pumps`;
      brixVal.textContent = ` ${syrupBrix} °Bx`;
      out.replaceChildren(
        h("div", { class: "grid-3" },
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Drink sweetness" }), h("span", { class: "stat-value", text: `${d.brix.toFixed(1)} °Bx` })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Sugar from the syrup" }), h("span", { class: "stat-value", text: `${d.sugarGrams.toFixed(1)} g` })),
          h("div", { class: "stat" }, h("span", { class: "stat-label", text: "Syrup per pump" }), h("span", { class: "stat-value", text: `${d.syrupGramsPerPump.toFixed(1)} g` }))),
        h("p", { class: "small" }, h("span", { class: "tag-ill", text: "Illustrative" }), ` The syrup is diluted about ${d.dilution.toFixed(0)} times. Brix mixes by mass: (syrup g × syrup Brix + base g × 0) ÷ total g, with an unsweetened base of ${BASE_GRAMS_8OZ} g.`),
        h("p", { class: "note", text: `Sugar per pump is fixed at ${SUGAR_G_PER_PUMP} g, an Inference from 30 calories per pump on Amoretti's brown sugar syrup page at 4 calories per gram. Milk would add its own sugar, so a latte reads higher.` }),
      );
    }
    render();
  },
};

export default labelIt;
