import { identifyFormat, polyglotView, syscallFor, buildFlagExplain, assimilationStep, zipScan, APE_HEADER } from "./logic.mjs";

(() => {
  const chapters = [...document.querySelectorAll(".chapter[data-title]")];
  const nav = document.querySelector("#chapter-nav ol");
  const search = document.querySelector("#chapter-search");
  const status = document.createElement("p");
  status.className = "control-note";
  status.setAttribute("aria-live", "polite");
  search?.insertAdjacentElement("afterend", status);
  if (nav && chapters.length) {
    nav.innerHTML = "";
    chapters.forEach((ch, i) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `#${ch.id}`;
      a.textContent = `${String(i + 1).padStart(2, "0")} · ${ch.dataset.title}`;
      li.append(a);
      nav.append(li);
    });
  }
  search?.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    let visible = 0;
    chapters.forEach((ch) => {
      const show = !q || ch.textContent.toLowerCase().includes(q) || ch.dataset.title.toLowerCase().includes(q);
      ch.hidden = !show;
      if (show) visible++;
    });
    status.textContent = q ? `${visible} chapter(s) match "${search.value}".` : "";
  });
  const setActive = () => {
    document.querySelectorAll("#chapter-nav a").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === location.hash));
  };
  window.addEventListener("hashchange", setActive);
  setActive();

  const $ = (id) => document.querySelector(`#${id}`);
  const on = (id, fn) => { const el = $(id); el?.addEventListener("input", fn); el?.addEventListener("change", fn); };

  // Lab 1: identifyFormat
  const fmtOut = $("lab-format-result");
  const updateFormat = () => { const r = identifyFormat($("lab-format-magic")?.value ?? ""); if (fmtOut) fmtOut.textContent = r.error ?? `${r.format} — read by: ${r.reader}. Runs on: ${r.runsOn}.`; };
  on("lab-format-magic", updateFormat);

  // Lab 2: polyglotView (hand-built byte strip, no chart lib)
  const strip = $("lab-polyglot-strip");
  if (strip) {
    const frag = document.createDocumentFragment();
    APE_HEADER.slice(0, 80).forEach((b, i) => {
      const s = document.createElement("span");
      s.className = "byte-cell"; s.dataset.offset = String(i); s.tabIndex = 0;
      s.textContent = b >= 32 && b < 127 ? String.fromCharCode(b) : b === 10 ? "↵" : "·";
      s.title = `offset ${i}: 0x${b.toString(16).padStart(2, "0")}`;
      frag.append(s);
    });
    strip.append(frag);
  }
  const polyOut = $("lab-polyglot-result");
  const updatePoly = () => {
    const off = Number($("lab-polyglot-offset")?.value ?? 0);
    document.querySelectorAll(".byte-cell").forEach((c) => c.classList.toggle("is-active", Number(c.dataset.offset) === off));
    const r = polyglotView(off);
    if (polyOut) polyOut.textContent = r.error ?? `Offset ${r.offset}: byte ${r.hex} (${JSON.stringify(r.char)}). ${r.dosInstr}. ${r.shellText}. ${r.elfField}.`;
  };
  on("lab-polyglot-offset", updatePoly);
  strip?.addEventListener("click", (e) => { const c = e.target.closest(".byte-cell"); if (c && $("lab-polyglot-offset")) { $("lab-polyglot-offset").value = c.dataset.offset; updatePoly(); } });

  // Lab 3: assimilationStep
  const assimOut = $("lab-assim-result");
  const updateAssim = () => { const r = assimilationStep(Number($("lab-assim-step")?.value ?? 0)); if (assimOut) assimOut.textContent = r.error ?? `${r.title} — ${r.text} File state: ${r.fileState}.`; const t = $("lab-assim-heading"); if (t) t.textContent = r.error ?? r.title; };
  on("lab-assim-step", updateAssim);

  // Lab 4: syscallFor
  const sysOut = $("lab-syscall-result");
  const updateSys = () => { const r = syscallFor($("lab-syscall-op")?.value, $("lab-syscall-os")?.value); if (sysOut) sysOut.textContent = r.error ?? `${r.op} on ${r.os}: ${r.numberOrApi} — ${r.mechanism}. ${r.note}`; };
  on("lab-syscall-op", updateSys); on("lab-syscall-os", updateSys);

  // Lab 5: zipScan
  const zipOut = $("lab-zip-result");
  const updateZip = () => { const r = zipScan($("lab-zip-size")?.value, $("lab-zip-eocd")?.value); if (zipOut) zipOut.textContent = r.error ?? r.verdict; };
  on("lab-zip-size", updateZip); on("lab-zip-eocd", updateZip);

  // Lab 6: buildFlagExplain
  const flagOut = $("lab-flag-result");
  const updateFlag = () => { const r = buildFlagExplain($("lab-flag")?.value); if (flagOut) flagOut.textContent = r.error ?? `${r.flag}: ${r.explanation}`; };
  on("lab-flag", updateFlag);

  [updateFormat, updatePoly, updateAssim, updateSys, updateZip, updateFlag].forEach((f) => f());
})();
