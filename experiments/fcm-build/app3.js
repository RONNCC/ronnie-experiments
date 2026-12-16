const $ = selector => document.querySelector(selector);
let current = 0;

const sceneTotal = ruleScenes.length;

function buildList() {
  const list = $('#stepList');
  list.innerHTML = ruleScenes.map((scene, index) =>
    `<li><button type="button" data-go="${index}" aria-label="${escapeHTML(`Go to rule scene ${index + 1}: ${scene.title}`)}"><span class="list-num">${String(index + 1).padStart(2, '0')}</span><span class="list-name">${escapeHTML(scene.title)}</span></button></li>`
  ).join('');

  list.querySelectorAll('button').forEach(button => {
    button.onclick = () => show(Number(button.dataset.go));
  });
}

function citationCards(rules) {
  return `<section class="cite-block" aria-label="Citation cards">
    <h3 class="cite-title">CITATION CARDS</h3>
    ${rules.map((rule, index) => `<article class="cite-card" aria-labelledby="cite-${index}">
      <header class="cite-head"><h4 id="cite-${index}">${escapeHTML(rule.cite)}</h4><span class="cite-sub">${escapeHTML(rule.sub)}</span></header>
      <p class="cite-text">${escapeHTML(rule.text)}</p>
      <p class="cite-no"><b>WHAT IT DOES NOT SAY</b>${escapeHTML(rule.misstatement)}</p>
      <a class="cite-link" href="${escapeHTML(safeURL(rule.url))}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(`Read ${rule.cite} at eCFR`)}">READ THE RULE ↗</a>
    </article>`).join('')}
  </section>`;
}

function show(index, moveFocus = true) {
  current = Math.max(0, Math.min(sceneTotal - 1, index));
  const scene = ruleScenes[current];

  $('#sceneNo').textContent = String(current + 1).padStart(2, '0');
  $('#sceneSection').textContent = scene.section;
  $('#stepCount').textContent = `RULE SCENE ${current + 1} / ${sceneTotal}`;
  $('#sceneStatus').textContent = `RULE SCENE ${current + 1} / ${sceneTotal}: ${scene.title}`;
  $('#sceneTitle').textContent = scene.title;
  $('#sceneLead').textContent = scene.lead;
  $('#sceneBody').innerHTML = scene.body;
  $('#stageLabel').textContent = scene.stage;
  $('#stage').setAttribute('aria-label', `${scene.stage}: ${scene.caption}`);
  $('#stageCaption').textContent = scene.caption;
  srcList(scene.sources);
  $('#backBtn').disabled = current === 0;
  $('#nextBtn').innerHTML = current === sceneTotal - 1
    ? '<span>BACK TO SCENE 1</span><b>↻</b>'
    : '<span>NEXT SCENE</span><b>→</b>';
  $('#railProgressFill').style.width = `${((current + 1) / sceneTotal) * 100}%`;

  document.querySelectorAll('#stepList button').forEach((button, position) => {
    button.classList.toggle('active', position === current);
    button.classList.toggle('done', position < current);
    if (position === current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });

  $('#interaction').innerHTML = '';
  drawStage();
  makeInteraction();
  if (!$('#stepList').contains(document.activeElement)) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (moveFocus) $('#sceneTitle').focus({ preventScroll: true });
}

// Unique marker id per render, so several SVGs on a page cannot collide.
let stageMarkerCount = 0;

function svgStart(content, view = '0 0 520 300', marker = `arr-${++stageMarkerCount}`) {
  return `<svg viewBox="${view}" aria-hidden="true"><defs><marker id="${marker}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c56037"/></marker></defs>${content.replace(/url\(#arr\)/g, `url(#${marker})`)}</svg>`;
}

function drawStage() {
  const scene = ruleScenes[current];
  const marker = `arr-${++stageMarkerCount}`;
  const flow = scene.flow || [];
  const xs = flow.map((_, index) => 95 + index * ((520 - 190) / Math.max(1, flow.length - 1)));

  const nodes = flow.map((label, index) => `<g>
      <rect class="${index === 1 ? 'svg-node-fill' : 'svg-node'}" x="${Math.round(xs[index] - 70)}" y="96" width="140" height="62" rx="5"/>
      <text class="svg-title" x="${Math.round(xs[index])}" y="132" text-anchor="middle">STEP 0${index + 1}</text>
      <text class="svg-label" x="${Math.round(xs[index])}" y="184" text-anchor="middle">${escapeHTML(label)}</text>
    </g>`).join('');

  // Inline marker-end beats the stylesheet's shared #arr reference, so each render points at its own marker.
  const arrows = xs.slice(0, -1).map((x, index) =>
    `<path class="svg-arrow" style="marker-end:url(#${marker})" d="M${Math.round(x + 72)} 127H${Math.round(xs[index + 1] - 72)}"/>`
  ).join('');

  const out = `<text class="svg-label" x="48" y="36">RULE FLOW</text>
    ${nodes}
    ${arrows}
    <text class="svg-small" x="260" y="268" text-anchor="middle">GENERIC FLOW · READ THE CITATION CARDS FOR THE RULE</text>`;

  $('#stage').innerHTML = svgStart(out, '0 0 520 300', marker);
}

function makeInteraction() {
  const scene = ruleScenes[current];
  const comps = scene.comps || [];
  const follow = scene.follow || [];
  const compPanel = comps.length ? `<div class="reveal-panel" id="panel-comp"><ul>${comps.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></div>` : '';
  const followPanel = follow.length ? `<div class="reveal-panel rp-follow" id="panel-follow"><ul>${follow.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></div>` : '';

  $('#interaction').innerHTML = `${citationCards(scene.rules || [])}
    <div class="scenario-reveal">
      ${comps.length ? `<button class="reveal-btn" data-panel="comp" aria-expanded="false" aria-controls="panel-comp"><span>COMPLICATIONS &amp; EDGE CASES</span><span class="rb-mark">＋</span></button>${compPanel}` : ''}
      ${follow.length ? `<button class="reveal-btn" data-panel="follow" aria-expanded="false" aria-controls="panel-follow"><span>FOLLOW-UP QUESTIONS</span><span class="rb-mark">＋</span></button>${followPanel}` : ''}
    </div>`;

  $('#interaction').querySelectorAll('.reveal-btn').forEach(button => {
    button.onclick = () => {
      const panel = $(`#panel-${button.dataset.panel}`);
      const open = !panel.classList.contains('open');
      panel.classList.toggle('open', open);
      button.setAttribute('aria-expanded', open);
      button.querySelector('.rb-mark').textContent = open ? '−' : '＋';
    };
  });
}

$('#backBtn').onclick = () => step(-1);
$('#nextBtn').onclick = () => step(1);
$('#replayBtn').onclick = drawStage;

buildList();
show(0, false);
