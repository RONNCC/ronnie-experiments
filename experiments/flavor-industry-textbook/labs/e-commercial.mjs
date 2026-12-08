// Lab E: spec-in funnel simulator. All numbers are Illustrative teaching inputs.
// shortcut: expected value only (no randomness, no churn, no volume ramp inside a win), add cohorts with decay if a client wants retention curves.

const MAX_MONTHS = 120;
const pos = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

/**
 * Expected monthly revenue for a spec-in funnel.
 * Each month `briefsPerMonth` briefs arrive; `winRate` of them are won; a win places its
 * first order `lagMonths` after its brief and then earns annualRevenuePerWin / 12 every month.
 * Returns one number per month, month 1 first. Invalid or negative inputs count as 0.
 */
export function rampRevenue({ briefsPerMonth, winRate, lagMonths, annualRevenuePerWin, months } = {}) {
  const n = Math.min(MAX_MONTHS, Math.floor(pos(months)));
  const winsPerMonth = pos(briefsPerMonth) * Math.min(1, pos(winRate));
  const lag = Math.floor(pos(lagMonths));
  const perWinPerMonth = pos(annualRevenuePerWin) / 12;
  // At month t the cohorts briefed in months 1..t-lag have placed their first order.
  return Array.from({ length: n }, (_, i) => Math.max(0, i + 1 - lag) * winsPerMonth * perWinPerMonth);
}

/** first month with revenue (1 based, null if none), total over the window, last month, wins live at the end */
export function rampSummary(ramp, { briefsPerMonth, winRate, lagMonths } = {}) {
  const first = ramp.findIndex((v) => v > 0);
  const winsPerMonth = pos(briefsPerMonth) * Math.min(1, pos(winRate));
  const lag = Math.floor(pos(lagMonths));
  return {
    firstRevenueMonth: first === -1 ? null : first + 1,
    total: ramp.reduce((a, b) => a + b, 0),
    lastMonth: ramp.length ? ramp[ramp.length - 1] : 0,
    winsLive: Math.max(0, ramp.length - lag) * winsPerMonth,
  };
}

export function fmtMoney(n) {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}k`;
  return `$${Math.round(n)}`;
}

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

function control(id, label, input, valueEl) {
  return h("div", { class: "field" }, [h("label", { for: id, text: label }), input, valueEl]);
}

function range(id, min, max, step, value) {
  return h("input", { id, type: "range", min, max, step, value });
}

const MONTHS = 24;

export default {
  id: "e-spec-in-funnel",
  title: "Spec-in funnel: why revenue arrives late and then stacks",
  blurb:
    "Move win rate, brief volume and the lag to first order. Revenue is flat zero until the first win places an order, then each month adds another layer.",
  mount(root) {
    const uid = "e-funnel";
    const state = { briefsPerMonth: 4, winRate: 20, lagMonths: 9, annualRevenuePerWin: 60000 };

    const briefs = range(`${uid}-briefs`, 1, 12, 1, state.briefsPerMonth);
    const win = range(`${uid}-win`, 0, 60, 1, state.winRate);
    const lag = range(`${uid}-lag`, 0, 18, 1, state.lagMonths);
    const rev = h("input", {
      id: `${uid}-rev`,
      type: "number",
      min: "0",
      step: "5000",
      value: String(state.annualRevenuePerWin),
    });
    const vBriefs = h("span", { class: "small muted" });
    const vWin = h("span", { class: "small muted" });
    const vLag = h("span", { class: "small muted" });

    const out = h("div", { class: "lab-out", "aria-live": "polite" });
    const chartHost = h("div");

    const more = h("details", {}, [
      h("summary", { text: "Change revenue per win" }),
      control(`${uid}-rev`, "Revenue per win per year (USD, Illustrative)", rev, h("span")),
    ]);

    root.append(
      h("div", { class: "lab-row" }, [
        h("span", { class: "tag-ill", text: "Illustrative" }),
        h("p", {
          class: "note",
          text: "A brief is a customer request for a flavor. A win is a brief that ends in a specified-in flavor and a first order. No randomness: these are expected values.",
        }),
      ]),
      h("div", { class: "lab-controls" }, [
        control(`${uid}-briefs`, "Briefs received per month", briefs, vBriefs),
        control(`${uid}-win`, "Win rate after samples (%)", win, vWin),
        control(`${uid}-lag`, "Months from brief to first order", lag, vLag),
      ]),
      more,
      out,
      chartHost,
    );

    function stat(label, value) {
      return h("div", { class: "stat" }, [
        h("span", { class: "stat-label", text: label }),
        h("span", { class: "stat-value", text: value }),
      ]);
    }

    // Drawn at the host's real pixel width so axis text stays 12px on a phone.
    function chart(ramp, unit, lagMonths, W) {
      const H = 232;
      const left = 52;
      const right = 8;
      const top = 30;
      const base = 190;
      const plotW = W - left - right;
      const plotH = base - top;
      const max = Math.max(...ramp, 1);
      const bw = plotW / MONTHS;
      const svg = s("svg", {
        viewBox: `0 0 ${W} ${H}`,
        width: W,
        role: "img",
        "aria-label": `Bar chart of expected monthly revenue over ${MONTHS} months. ${
          lagMonths >= MONTHS
            ? "No revenue lands inside the window."
            : `Revenue starts in month ${lagMonths + 1} and grows by one layer each month.`
        }`,
      });
      svg.append(s("line", { x1: left, y1: base, x2: W - right, y2: base, stroke: "var(--line)" }));
      svg.append(s("text", { x: left - 6, y: top + 4, "text-anchor": "end", "font-size": 12, fill: "var(--muted)" }, fmtMoney(max)));
      svg.append(s("text", { x: left - 6, y: base, "text-anchor": "end", "font-size": 12, fill: "var(--muted)" }, "$0"));
      ramp.forEach((v, i) => {
        const cohorts = unit > 0 ? Math.round(v / unit) : 0;
        if (!cohorts) return;
        const segH = (v / max) * plotH;
        const each = segH / cohorts;
        for (let c = 0; c < cohorts; c += 1) {
          svg.append(
            s("rect", {
              x: left + i * bw + 1,
              y: base - each * (c + 1),
              width: Math.max(1, bw - 2),
              height: Math.max(0.5, each),
              fill: "var(--accent)",
              stroke: "var(--bg)",
              "stroke-width": 0.75,
            }),
          );
        }
      });
      [1, 6, 12, 18, 24].forEach((m) => {
        svg.append(
          s("text", { x: left + (m - 0.5) * bw, y: base + 16, "text-anchor": "middle", "font-size": 12, fill: "var(--muted)" }, String(m)),
        );
      });
      svg.append(s("text", { x: left + plotW / 2, y: base + 34, "text-anchor": "middle", "font-size": 12, fill: "var(--muted)" }, "Month"));
      if (lagMonths < MONTHS) {
        const x = left + lagMonths * bw;
        svg.append(s("line", { x1: x, y1: top, x2: x, y2: base, stroke: "var(--muted)", "stroke-dasharray": "4 3" }));
        svg.append(s("text", { x: Math.min(x + 4, W - 170), y: top - 10, "font-size": 12, fill: "var(--muted)" }, `First order lands: month ${lagMonths + 1}`));
      } else {
        svg.append(s("text", { x: left + 8, y: top - 10, "font-size": 12, fill: "var(--muted)" }, "No order lands inside 24 months"));
      }
      return svg;
    }

    function render() {
      state.briefsPerMonth = Number(briefs.value);
      state.winRate = Number(win.value);
      state.lagMonths = Number(lag.value);
      state.annualRevenuePerWin = pos(Number(rev.value));
      vBriefs.textContent = `${state.briefsPerMonth} per month`;
      vWin.textContent = `${state.winRate}% of briefs`;
      vLag.textContent = `${state.lagMonths} months`;

      const params = {
        briefsPerMonth: state.briefsPerMonth,
        winRate: state.winRate / 100,
        lagMonths: state.lagMonths,
        annualRevenuePerWin: state.annualRevenuePerWin,
        months: MONTHS,
      };
      const ramp = rampRevenue(params);
      const sum = rampSummary(ramp, params);
      const unit = params.briefsPerMonth * params.winRate * (params.annualRevenuePerWin / 12);

      out.replaceChildren(
        h("div", { class: "grid-3" }, [
          stat("First revenue", sum.firstRevenueMonth ? `Month ${sum.firstRevenueMonth}` : "None in 24 months"),
          stat("Month 24 revenue", fmtMoney(sum.lastMonth)),
          stat("Revenue over 24 months", fmtMoney(sum.total)),
        ]),
        h("p", {
          class: "small muted",
          text: `Illustrative. About ${(params.briefsPerMonth * params.winRate).toFixed(1)} wins per month, each worth ${fmtMoney(
            params.annualRevenuePerWin,
          )} a year once live, so ${sum.winsLive.toFixed(1)} wins are earning by month 24.`,
        }),
      );
      drawn = { ramp, unit, lagMonths: params.lagMonths };
      draw();
    }

    let drawn = null;
    let drawnW = 0;
    const hostWidth = () => Math.max(280, Math.min(640, Math.floor(chartHost.clientWidth) || 480));
    function draw() {
      drawnW = hostWidth();
      chartHost.replaceChildren(chart(drawn.ramp, drawn.unit, drawn.lagMonths, drawnW));
    }
    new ResizeObserver(() => {
      if (drawn && hostWidth() !== drawnW) draw();
    }).observe(chartHost);

    for (const el of [briefs, win, lag, rev]) el.addEventListener("input", render);
    render();
  },
};
