/* AI Agent Architecture Atlas — rendering & interaction layer */
(function () {
  'use strict';

  const atlas = window.ATLAS;
  if (!atlas) return;

  const CATEGORIES = [
    { id: 'all', label: 'All 14' },
    { id: 'support', label: 'Customer support' },
    { id: 'action', label: 'Action-taking' },
    { id: 'coding', label: 'Coding agents' },
    { id: 'research', label: 'Research & knowledge' }
  ];

  const state = {
    filter: 'all',
    activeEntry: null
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const byId = (id) => document.getElementById(id);

  function escapeHTML(value) {
    return String(value).replace(/[&<>'"]/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[c]));
  }

  function categoryPill(entry) {
    return `<span class="cat-pill cat-${escapeHTML(entry.category)}">${escapeHTML(entry.catLabel)}</span>`;
  }

  function sourceKind(kind) {
    if (kind === 'PUBLIC') return '<span class="tag public">PUBLIC</span>';
    if (kind === 'INFERRED') return '<span class="tag inferred">INFERRED</span>';
    if (kind === 'DESIGN') return '<span class="tag design">DESIGN</span>';
    return `<span class="tag">${escapeHTML(kind)}</span>`;
  }

  /* ---------- reference architecture: component cards ---------- */
  function renderComponents() {
    const grid = byId('component-grid');
    if (!grid) return;
    grid.innerHTML = atlas.COMPONENTS.map((c) => `
      <div class="component-card">
        <h4><span>${escapeHTML(c.n)}</span>${escapeHTML(c.name)}</h4>
        <p>${escapeHTML(c.text)}</p>
      </div>`).join('');
  }

  /* ---------- filter rows (comparison + atlas grid) ---------- */
  function renderFilters(containerId) {
    const row = byId(containerId);
    if (!row) return;
    row.innerHTML = CATEGORIES.map((cat) => `
      <button type="button" class="chip-btn" data-filter="${escapeHTML(cat.id)}" aria-pressed="${cat.id === state.filter}">${escapeHTML(cat.label)}</button>
    `).join('');
    row.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-filter]');
      if (!btn) return;
      state.filter = btn.dataset.filter;
      syncFilterButtons();
      renderComparisonBody();
      renderAtlasGrid();
    });
  }

  function syncFilterButtons() {
    $$('#comparison-filters [data-filter], #atlas-filters [data-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === state.filter));
    });
  }

  function visibleEntries() {
    return atlas.ENTRIES.filter((entry) => state.filter === 'all' || entry.category === state.filter);
  }

  /* ---------- comparison matrix ---------- */
  function renderComparisonBody() {
    const tbody = byId('comparison-body');
    if (!tbody) return;
    tbody.innerHTML = visibleEntries().map((entry) => `
      <tr>
        <td><button type="button" class="matrix-link" data-open-entry="${escapeHTML(entry.id)}">${escapeHTML(entry.name)}</button></td>
        <td>${categoryPill(entry)}</td>
        <td>${escapeHTML(entry.table.autonomy)}</td>
        <td>${escapeHTML(entry.table.tools)}</td>
        <td>${escapeHTML(entry.table.memory)}</td>
        <td>${escapeHTML(entry.table.guardrails)}</td>
        <td>${escapeHTML(entry.table.hitl)}</td>
        <td>${escapeHTML(entry.table.evals)}</td>
      </tr>`).join('');
  }

  /* ---------- atlas index grid ---------- */
  function renderAtlasGrid() {
    const grid = byId('atlas-grid');
    if (!grid) return;
    grid.innerHTML = visibleEntries().map((entry) => `
      <button type="button" class="atlas-card" data-open-entry="${escapeHTML(entry.id)}" aria-label="Open blueprint: ${escapeHTML(entry.name)}">
        <span class="card-top">${categoryPill(entry)}<span class="card-num">№ ${escapeHTML(entry.num)}</span></span>
        <h3>${escapeHTML(entry.name)}</h3>
        <p>${escapeHTML(entry.tldr)}</p>
        <span class="card-foot"><span>${escapeHTML(entry.maker.split('·')[0].trim())}</span><span>OPEN →</span></span>
      </button>`).join('');
  }

  /* ---------- design considerations & scenarios ---------- */
  function renderDesignSection(entry) {
    const d = entry.design;
    if (!d) return '';
    const assumptions = (d.assumptions || []).map((a) => `<li>${escapeHTML(a)}</li>`).join('');
    const considerations = (d.considerations || []).map((a) => `<li>${escapeHTML(a)}</li>`).join('');
    const scenarios = (d.scenarios || []).map((s, i) => `
      <li class="scenario">
        <div class="scenario-head"><span class="scenario-num">S${i + 1}</span><span class="scenario-trigger">${escapeHTML(s.trigger)}</span>${sourceKind(s.label)}</div>
        <dl class="scenario-body">
          <div class="scenario-field"><dt>System behavior</dt><dd>${escapeHTML(s.behavior)}</dd></div>
          <div class="scenario-field"><dt>State kept</dt><dd>${escapeHTML(s.state)}</dd></div>
          <div class="scenario-field"><dt>Why this design</dt><dd>${escapeHTML(s.why)}</dd></div>
        </dl>
      </li>`).join('');

    return `
      <section class="panel-section" aria-label="Design considerations and scenarios">
        <h4><span class="sec-num">4</span>Design considerations &amp; scenarios</h4>
        <details class="design-block">
          <summary><span>Assumptions · considerations · ${d.scenarios.length} scenarios · when not to build it this way</span><span class="db-glyph" aria-hidden="true"></span></summary>
          <div class="design-body">
            <p class="design-label">Assumptions</p>
            <ul class="design-list">${assumptions}</ul>
            <p class="design-label">Design considerations — what changes if an assumption changes</p>
            <ul class="design-list">${considerations}</ul>
            <p class="design-label">Scenarios — trigger → behavior → state → why</p>
            <ol class="scenario-list">${scenarios}</ol>
            <p class="design-not"><span class="design-not-k">When I would NOT build it this way</span>${escapeHTML(d.notThisWay)}</p>
          </div>
        </details>
      </section>`;
  }

  /* ---------- tabs + panel ---------- */
  function renderTabs() {
    const tabs = byId('atlas-tabs');
    if (!tabs) return;
    tabs.innerHTML = atlas.ENTRIES.map((entry) => `
      <button type="button" class="atlas-tab" role="tab" data-tab="${escapeHTML(entry.id)}"
        id="tab-${escapeHTML(entry.id)}" aria-controls="atlas-panel"
        aria-selected="${entry.id === state.activeEntry}" tabindex="${entry.id === state.activeEntry ? '0' : '-1'}">
        <span class="tab-num">${escapeHTML(entry.num)}</span>${escapeHTML(entry.name)}
      </button>`).join('');
  }

  function chip(label, value) {
    return `<span class="cat-pill" style="border-color:var(--line);color:var(--muted);text-transform:none;letter-spacing:0;font-weight:600"><strong style="color:var(--ink)">${escapeHTML(label)}:</strong> ${escapeHTML(value)}</span>`;
  }

  function renderPanel(entry) {
    const panel = byId('atlas-panel');
    if (!panel) return;
    panel.setAttribute('aria-labelledby', `tab-${entry.id}`);

    const walkthrough = entry.walkthrough.map((step) => `<li>${step}</li>`).join('');
    const decisions = entry.decisions.map((d) => `
      <tr><td>${escapeHTML(d.decision)}</td><td>${escapeHTML(d.tradeoff)}</td></tr>`).join('');
    const failures = entry.failures.map((f) => `
      <tr><td>${escapeHTML(f.mode)}</td><td>${escapeHTML(f.contain)}</td></tr>`).join('');
    const sources = entry.sources.map((s) => `
      <li>${sourceKind(s.kind)} ${s.url && s.url !== '#'
        ? `<a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.label)} ↗</a>`
        : `<span>${escapeHTML(s.label)}</span>`}</li>`).join('');
    const followups = entry.interview.followups.map((fu, i) => `
      <details>
        <summary><span class="fq-num">Q${i + 1}</span><span>${escapeHTML(fu.q)}</span></summary>
        <div class="fa">${fu.a}</div>
      </details>`).join('');

    panel.innerHTML = `
      <div class="panel-head">
        <div>
          ${categoryPill(entry)}
          <h3>${escapeHTML(entry.name)}</h3>
          <p class="panel-maker">${escapeHTML(entry.maker)}</p>
          <p class="panel-tldr">${escapeHTML(entry.tldr)}</p>
        </div>
        <div class="chip-stack">
          ${chip('Autonomy', entry.chips.autonomy)}
          ${chip('Model', entry.chips.model)}
          ${chip('Deploys', entry.chips.deploy)}
        </div>
      </div>

      <figure class="diagram-card">
        <div class="diagram-scroll">${entry.diagram}</div>
        <figcaption class="diagram-caption">${escapeHTML(entry.diagramCaption)}
          <span class="caption-note">Boxes: solid = model/logic · green = tools · amber = policy &amp; humans · dashed = observability · dark = external systems.</span>
        </figcaption>
      </figure>

      <section class="panel-section" aria-label="How one request flows end to end">
        <h4><span class="sec-num">1</span>How one request flows, end to end</h4>
        <ol class="walkthrough">${walkthrough}</ol>
      </section>

      <section class="panel-section" aria-label="Key design decisions and tradeoffs">
        <h4><span class="sec-num">2</span>Key design decisions &amp; tradeoffs</h4>
        <div class="kv-wrap"><table class="kv-table">
          <thead><tr><th scope="col">Decision</th><th scope="col">Tradeoff you accept</th></tr></thead>
          <tbody>${decisions}</tbody>
        </table></div>
      </section>

      <section class="panel-section" aria-label="Failure modes and containment">
        <h4><span class="sec-num">3</span>Failure modes — and how the design contains them</h4>
        <div class="kv-wrap"><table class="kv-table">
          <thead><tr><th scope="col">Failure mode</th><th scope="col">Containment</th></tr></thead>
          <tbody>${failures}</tbody>
        </table></div>
      </section>

      ${renderDesignSection(entry)}

      <section class="panel-section" aria-label="How to answer this in an interview">
        <h4><span class="sec-num">5</span>In the interview</h4>
        <div class="interview-box">
          <p class="script-label">60-second whiteboard script</p>
          <p class="interview-script">“${escapeHTML(entry.interview.script)}”</p>
          <div class="followups">${followups}</div>
        </div>
      </section>

      <section class="panel-section" aria-label="Sources">
        <h4><span class="sec-num">6</span>Evidence &amp; sources</h4>
        <ul class="src-list">${sources}</ul>
        <p class="matrix-hint"><span class="tag public">PUBLIC</span> linked, vendor-stated or reputable secondary coverage ·
        <span class="tag inferred">INFERRED</span> reconstruction of unpublished internals ·
        <span class="tag design">DESIGN</span> original worked design from public regulation/standards. Never insider knowledge.</p>
      </section>`;
  }

  function activateEntry(id, options) {
    const opts = options || {};
    const entry = atlas.ENTRIES.find((e) => e.id === id) || atlas.ENTRIES[0];
    state.activeEntry = entry.id;
    $$('#atlas-tabs [data-tab]').forEach((tab) => {
      const selected = tab.dataset.tab === entry.id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    renderPanel(entry);

    if (opts.pushHash !== false) {
      try { history.replaceState(null, '', `#/entry/${entry.id}`); } catch (e) { /* file:// */ }
    }
    if (opts.scroll) {
      const target = byId('atlas-panel');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ---------- events ---------- */
  function bindEvents() {
    document.addEventListener('click', (event) => {
      const opener = event.target.closest('[data-open-entry]');
      if (opener) {
        activateEntry(opener.dataset.openEntry, { scroll: true });
        return;
      }
      const tab = event.target.closest('[data-tab]');
      if (tab) activateEntry(tab.dataset.tab);
    });

    const tabs = byId('atlas-tabs');
    if (tabs) {
      tabs.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return;
        const buttons = $$('#atlas-tabs [data-tab]');
        const current = buttons.findIndex((b) => b.getAttribute('aria-selected') === 'true');
        let next = current;
        if (event.key === 'ArrowRight') next = (current + 1) % buttons.length;
        if (event.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = buttons.length - 1;
        event.preventDefault();
        activateEntry(buttons[next].dataset.tab);
        buttons[next].focus();
      });
    }

    window.addEventListener('hashchange', () => {
      const match = /#\/entry\/([a-z0-9-]+)/.exec(window.location.hash);
      if (match) activateEntry(match[1]);
    });
  }

  /* ---------- boot ---------- */
  function initialEntryId() {
    const match = /#\/entry\/([a-z0-9-]+)/.exec(window.location.hash);
    if (match && atlas.ENTRIES.some((e) => e.id === match[1])) return match[1];
    return atlas.ENTRIES[0].id;
  }

  renderComponents();
  renderFilters('comparison-filters');
  renderFilters('atlas-filters');
  state.activeEntry = initialEntryId();
  renderComparisonBody();
  renderAtlasGrid();
  renderTabs();
  activateEntry(state.activeEntry, { pushHash: false });
  bindEvents();
})();
