// Lab H: the SKU long tail. Every number here is Illustrative: a seeded, made-up portfolio.
// It is not Amoretti's data and not any real company's data.

/** Small deterministic PRNG (mulberry32). Same seed, same sequence, on every machine. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Exponent s such that the top `topCount` ranks of weights (rank + offset)^-s hold `topShare` of the total.
function calibrateExponent(count, topCount, topShare, offset) {
  const share = (s) => {
    let top = 0;
    let all = 0;
    for (let i = 1; i <= count; i++) {
      const w = Math.pow(i + offset, -s);
      all += w;
      if (i <= topCount) top += w;
    }
    return top / all;
  };
  let lo = 0;
  let hi = 8;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (share(mid) < topShare) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Illustrative SKU portfolio, sorted by revenue descending.
 * Each SKU: { id, rank, revenue, batches, changeoverHours } (changeoverHours = hours per year).
 */
export function generatePortfolio({
  seed = 7,
  count = 3500,
  topCount = 300,
  topShare = 0.8,
  totalRevenue = 48_000_000,
  batchRevenue = 9000,
  changeoverPerBatch = 1.5,
  offset = 25,
} = {}) {
  if (!Number.isInteger(count) || count < 0) throw new RangeError("count must be a whole number, 0 or more");
  if (count === 0) return [];
  if (!(topCount >= 1 && topCount < count)) throw new RangeError("topCount must be at least 1 and below count");
  if (!(topShare > 0 && topShare < 1)) throw new RangeError("topShare must be between 0 and 1");
  const rand = mulberry32(seed);
  const s = calibrateExponent(count, topCount, topShare, offset);
  const raw = [];
  for (let i = 1; i <= count; i++) raw.push(Math.pow(i + offset, -s) * (0.85 + 0.3 * rand()));
  raw.sort((a, b) => b - a);
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((w, i) => {
    const revenue = (w / sum) * totalRevenue;
    const batches = Math.max(1, Math.ceil(revenue / batchRevenue));
    return {
      id: `X-${String(i + 1).padStart(4, "0")}`,
      rank: i + 1,
      revenue,
      batches,
      changeoverHours: batches * changeoverPerBatch,
    };
  });
}

function sortedRevenue(skus) {
  for (const s of skus) {
    if (!Number.isFinite(s.revenue) || s.revenue < 0) throw new RangeError("SKU revenue must be a number, 0 or more");
  }
  return [...skus].sort((a, b) => b.revenue - a.revenue);
}

/** Cumulative curve: [{ skuShare, revShare }] from {0,0} to {1,1}; [] for an empty portfolio. */
export function paretoCurve(skus) {
  if (skus.length === 0) return [];
  const sorted = sortedRevenue(skus);
  const total = sorted.reduce((a, s) => a + s.revenue, 0);
  const curve = [{ skuShare: 0, revShare: 0 }];
  let run = 0;
  sorted.forEach((s, i) => {
    run += s.revenue;
    curve.push({ skuShare: (i + 1) / sorted.length, revShare: total === 0 ? 0 : run / total });
  });
  return curve;
}

/** Smallest number of top SKUs that reaches `share` of revenue (0 for an empty portfolio or share <= 0). */
export function skusForShare(skus, share) {
  if (skus.length === 0 || share <= 0) return 0;
  const sorted = sortedRevenue(skus);
  const total = sorted.reduce((a, s) => a + s.revenue, 0);
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run += sorted[i].revenue;
    if (run >= share * total) return i + 1;
  }
  return sorted.length;
}

/**
 * What happens if only the top `cutoff` share of SKUs (0 to 1, by revenue rank) is kept.
 * `linkage` (0 to 1): share of cut revenue sold to customers who also buy kept SKUs in the same order.
 * Those customers buy `basketMultiplier` dollars of kept SKUs per dollar of cut SKU, and `walkRate`
 * of them move all of it to a supplier that still carries the cut SKU. Illustrative defaults.
 */
export function cutImpact(skus, cutoff, linkage, { basketMultiplier = 2, walkRate = 0.25 } = {}) {
  if (!Number.isFinite(cutoff) || cutoff < 0 || cutoff > 1) throw new RangeError("cutoff must be between 0 and 1");
  if (!Number.isFinite(linkage) || linkage < 0 || linkage > 1) throw new RangeError("linkage must be between 0 and 1");
  const sorted = sortedRevenue(skus);
  const keptCount = Math.round(cutoff * sorted.length);
  let keptRevenue = 0;
  let cutRevenue = 0;
  let hoursTotal = 0;
  let hoursFreed = 0;
  sorted.forEach((s, i) => {
    hoursTotal += s.changeoverHours;
    if (i < keptCount) keptRevenue += s.revenue;
    else {
      cutRevenue += s.revenue;
      hoursFreed += s.changeoverHours;
    }
  });
  const total = keptRevenue + cutRevenue;
  const exposedRevenue = Math.min(keptRevenue, linkage * cutRevenue * basketMultiplier);
  const expectedLoss = exposedRevenue * walkRate;
  return {
    total,
    keptCount,
    cutCount: sorted.length - keptCount,
    keptRevenue,
    cutRevenue,
    keptShare: total === 0 ? 0 : keptRevenue / total,
    cutShare: total === 0 ? 0 : cutRevenue / total,
    hoursTotal,
    hoursFreed,
    shiftsFreed: hoursFreed / 8,
    exposedRevenue,
    expectedLoss,
    netRevenue: keptRevenue - expectedLoss,
  };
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

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

const money = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : `$${Math.round(n / 1e3).toLocaleString("en-US")}K`);
const int = (n) => Math.round(n).toLocaleString("en-US");
const pct = (n) => `${(n * 100).toFixed(1)}%`;

export default {
  id: "h-sku-tail",
  title: "Cut the long tail and see what it frees and what it risks",
  blurb:
    "An Illustrative portfolio of 3,500 SKUs where about 300 earn 80% of revenue. Drag the cutoff to see revenue kept, changeover hours freed and head revenue put at risk by customers who buy tail and head SKUs together.",
  mount(root) {
    let seed = 7;
    let skus = generatePortfolio({ seed });
    let W = 320;
    const H = 232;
    const pad = { l: 40, r: 8, t: 8, b: 32 };

    const keepInput = el("input", { type: "range", id: "h-keep", min: "0", max: "100", step: "1", value: "30" });
    const linkInput = el("input", { type: "range", id: "h-link", min: "0", max: "100", step: "1", value: "30" });
    const keepLabel = el("label", { for: "h-keep" });
    const linkLabel = el("label", { for: "h-link" });
    const newBtn = el("button", { type: "button", class: "btn", text: "New Illustrative portfolio" });
    const seedNote = el("span", { class: "small muted" });

    const chart = svgEl("svg", { role: "img" });
    const chartHost = el("div", {}, chart);
    const out = el("div", { class: "lab-out", "aria-live": "polite" });

    root.append(
      el("p", { class: "note" }, el("span", { class: "tag-ill", text: "Illustrative" }), " Made-up numbers from a seeded generator. Not Amoretti's data."),
      el(
        "div",
        { class: "lab-controls" },
        el("div", { class: "field" }, keepLabel, keepInput),
        el("div", { class: "field" }, linkLabel, linkInput),
        el("div", { class: "field" }, newBtn, seedNote),
      ),
      el("div", { class: "grid-2" }, chartHost, out),
    );

    function render() {
      const cutoff = Number(keepInput.value) / 100;
      const linkage = Number(linkInput.value) / 100;
      const r = cutImpact(skus, cutoff, linkage);
      const curve = paretoCurve(skus);
      const top80 = skusForShare(skus, 0.8);

      keepLabel.textContent = `Keep the top ${keepInput.value}% of SKUs by revenue`;
      linkLabel.textContent = `Basket linkage: ${linkInput.value}% of cut revenue is bought with kept SKUs`;
      seedNote.textContent = `Seed ${seed}`;

      const x = (v) => pad.l + v * (W - pad.l - pad.r);
      const y = (v) => H - pad.b - v * (H - pad.t - pad.b);
      chart.setAttribute("viewBox", `0 0 ${W} ${H}`);
      chart.setAttribute("width", String(W));
      chart.replaceChildren();
      chart.setAttribute(
        "aria-label",
        `Pareto curve of an Illustrative portfolio. ${top80} of ${skus.length} SKUs earn 80% of revenue. Keeping the top ${keepInput.value}% of SKUs keeps ${pct(r.keptShare)} of revenue.`,
      );
      chart.append(
        svgEl("rect", { x: x(cutoff), y: y(1), width: x(1) - x(cutoff), height: y(0) - y(1), style: "fill:var(--accent-soft)" }),
        svgEl("line", { x1: x(0), y1: y(0), x2: x(1), y2: y(0), style: "stroke:var(--line)" }),
        svgEl("line", { x1: x(0), y1: y(0), x2: x(0), y2: y(1), style: "stroke:var(--line)" }),
      );
      const step = Math.max(1, Math.floor(curve.length / 120));
      const pts = curve.filter((_, i) => i % step === 0 || i === curve.length - 1);
      if (pts.length) {
        chart.append(
          svgEl("path", {
            d: pts.map((p, i) => `${i ? "L" : "M"}${x(p.skuShare).toFixed(1)} ${y(p.revShare).toFixed(1)}`).join(" "),
            fill: "none",
            "stroke-width": "2",
            style: "stroke:var(--accent)",
          }),
        );
      }
      chart.append(svgEl("line", { x1: x(cutoff), y1: y(0), x2: x(cutoff), y2: y(1), "stroke-width": "1", style: "stroke:var(--ink)" }));
      const label = (txt, tx, ty, anchor = "middle") => {
        const t = svgEl("text", { x: tx, y: ty, "text-anchor": anchor, "font-size": "12", style: "fill:var(--muted)" });
        t.textContent = txt;
        return t;
      };
      chart.append(
        label("SKUs, ranked by revenue (0 to 100%)", x(0.5), H - 6),
        label("100%", x(0) - 4, y(1) + 4, "end"),
        label("0%", x(0) - 4, y(0), "end"),
        ...(cutoff < 0.85 ? [label("Cut", (x(cutoff) + x(1)) / 2, y(0) - 8)] : []),
      );

      const stat = (lab, val) => el("div", { class: "stat" }, el("span", { class: "stat-label", text: lab }), el("span", { class: "stat-value", text: val }));
      out.replaceChildren(
        el("div", { class: "grid-2" },
          stat("Revenue kept", `${pct(r.keptShare)} (${money(r.keptRevenue)})`),
          stat("SKUs cut", `${int(r.cutCount)} of ${int(skus.length)}`),
          stat("Changeover hours freed", `${int(r.hoursFreed)} h (${int(r.shiftsFreed)} eight-hour shifts)`),
          stat("Head revenue exposed", money(r.exposedRevenue)),
        ),
        el(
          "p",
          { class: "small" },
          `Expected loss if 25% of exposed customers move their whole basket: ${money(r.expectedLoss)}. Revenue after that loss: ${money(r.netRevenue)}. `,
          `In this portfolio, ${int(top80)} SKUs (${pct(top80 / Math.max(1, skus.length))}) earn 80% of revenue. `,
          "Freed hours are only worth money if the plant is the bottleneck and there is demand to fill them.",
        ),
      );
    }

    // Drawn at the host's real pixel width so axis text stays 12px on a phone.
    new ResizeObserver(() => {
      const w = Math.max(280, Math.min(480, Math.floor(chartHost.clientWidth)));
      if (w !== W && chartHost.clientWidth > 0) {
        W = w;
        render();
      }
    }).observe(chartHost);
    keepInput.addEventListener("input", render);
    linkInput.addEventListener("input", render);
    newBtn.addEventListener("click", () => {
      seed += 1;
      skus = generatePortfolio({ seed });
      render();
    });
    render();
  },
};
