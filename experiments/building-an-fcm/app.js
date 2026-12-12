import { segregationProof, ancRequirement, positionCollateral, eventFee } from "./logic.mjs";

// Boring portal pattern: build sticky contents from chapters in DOM order.
(() => {
  const chapters = [...document.querySelectorAll(".chapter[data-title]")];
  const nav = document.querySelector("#chapter-nav ol");
  const search = document.querySelector("#chapter-search");
  const status = document.createElement("p");
  status.className = "control-note";
  status.setAttribute("aria-live", "polite");
  if (search && nav) {
    search.insertAdjacentElement("afterend", status);
    nav.replaceChildren(...chapters.map((chapter, index) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      const heading = chapter.querySelector("h2")?.textContent.trim() || chapter.dataset.title;
      link.href = `#${chapter.id}`;
      link.textContent = `${String(index).padStart(2, "0")} · ${heading}`;
      link.dataset.search = `${heading} ${chapter.textContent}`.toLocaleLowerCase();
      item.append(link);
      return item;
    }));
    status.textContent = `${chapters.length} chapters · labs are illustrative teaching calculators, not filing software.`;
    search.addEventListener("input", () => {
      const query = search.value.trim().toLocaleLowerCase();
      let visible = 0;
      nav.querySelectorAll("li").forEach((item) => {
        const link = item.querySelector("a");
        const match = !query || (link?.dataset.search || "").includes(query);
        item.hidden = !match;
        if (match) visible++;
      });
      status.textContent = query ? `${visible} matching contents entries.` : `${chapters.length} chapters · labs are illustrative teaching calculators, not filing software.`;
    });
  }

  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
  const val = (id) => Number(document.querySelector(id)?.value) || 0;
  const out = (id, text) => { const el = document.querySelector(id); if (el) el.textContent = text; };

  function updateSeg() {
    const r = segregationProof({ credits: val("#seg-credits"), debits: val("#seg-debits"), undermargined: val("#seg-under"), held: val("#seg-held") });
    out("#seg-result", `Net equity ${fmt.format(r.netEquity)} + undermargined add-back ${fmt.format(r.undermargined)} = required ${fmt.format(r.required)}. Held ${fmt.format(r.held)} → ${r.pass ? "PASS ✓" : `SHORT by ${fmt.format(r.residual)} (residual interest must top up)`}.`);
  }
  function updateAnc() {
    const r = ancRequirement({ riskMargin: val("#anc-risk"), isSwapDealer: document.querySelector("#anc-sd")?.checked, nfaAddOn: val("#anc-addon") });
    out("#anc-result", `Requirement ${fmt.format(r.requirement)} — binding constraint: ${r.binding}. (8% charge ${fmt.format(r.riskCharge)}; floor ${fmt.format(r.floor)}; add-ons ${fmt.format(r.addOn)}.)`);
  }
  function updateCollat() {
    const r = positionCollateral({ side: document.querySelector("#col-side")?.value || "long", price: val("#col-price"), qty: val("#col-qty"), mode: document.querySelector("#col-mode")?.value || "fully", marginFraction: val("#col-margin") / 100 });
    out("#col-result", `${r.side} at $${r.price.toFixed(2)} × ${r.qty}: max loss ${fmt.format(r.maxLoss)}, reserve held ${fmt.format(r.reserve)} (${r.mode}).`);
  }
  function updateFee() {
    const r = eventFee({ price: val("#fee-price"), contracts: val("#fee-contracts") });
    out("#fee-result", `Fee ≈ $${r.feePerContract.toFixed(4)} per contract → ${fmt.format(r.totalFee)} on ${r.contracts} contracts. Formula 0.07·P·(1−P) is illustrative; peaks at 50¢.`);
  }
  const updaters = { "#seg-credits": updateSeg, "#seg-debits": updateSeg, "#seg-under": updateSeg, "#seg-held": updateSeg, "#anc-risk": updateAnc, "#anc-sd": updateAnc, "#anc-addon": updateAnc, "#col-side": updateCollat, "#col-price": updateCollat, "#col-qty": updateCollat, "#col-mode": updateCollat, "#col-margin": updateCollat, "#fee-price": updateFee, "#fee-contracts": updateFee };
  for (const [sel, fn] of Object.entries(updaters)) {
    const el = document.querySelector(sel);
    el?.addEventListener("input", fn);
    el?.addEventListener("change", fn);
  }
  updateSeg(); updateAnc(); updateCollat(); updateFee();
})();
