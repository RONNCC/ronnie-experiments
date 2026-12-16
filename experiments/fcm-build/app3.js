const $ = selector => document.querySelector(selector);
let current = 0;

const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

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

function srcList(items) {
  $('#sourceList').innerHTML = items.map(([title, url]) =>
    `<li><a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(title)} ↗</a></li>`
  ).join('') + '<li>Educational summary only. Check current regulations, agreements, and applicable venue or clearing rules.</li>';
}

function citationCards(rules) {
  return `<section class="cite-block" aria-label="Citation cards">
    <p class="cite-title">CITATION CARDS</p>
    ${rules.map(rule => `<article class="cite-card">
      <header class="cite-head"><span>${escapeHTML(rule.cite)}</span><span class="cite-sub">${escapeHTML(rule.sub)}</span></header>
      <p class="cite-text">${escapeHTML(rule.text)}</p>
      <p class="cite-no"><b>WHAT IT DOES NOT SAY</b>${escapeHTML(rule.misstatement)}</p>
      <a class="cite-link" href="${escapeHTML(rule.url)}" target="_blank" rel="noopener noreferrer">READ THE RULE ↗</a>
    </article>`).join('')}
  </section>`;
}

function show(index) {
  current = Math.max(0, Math.min(sceneTotal - 1, index));
  const scene = ruleScenes[current];

  $('#sceneNo').textContent = String(current + 1).padStart(2, '0');
  $('#sceneSection').textContent = scene.section;
  $('#stepCount').textContent = `RULE SCENE ${current + 1} / ${sceneTotal}`;
  $('#sceneTitle').textContent = scene.title;
  $('#sceneLead').textContent = scene.lead;
  $('#sceneBody').innerHTML = scene.body;
  $('#stageLabel').textContent = scene.stage;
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
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function svgStart(content, view = '0 0 520 300') {
  return `<svg viewBox="${view}" aria-hidden="true"><defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c56037"/></marker></defs>${content}</svg>`;
}

function drawStage() {
  const scene = ruleScenes[current];
  const flow = scene.flow.slice(0, 3);
  const xs = [95, 260, 425];

  const nodes = flow.map((label, index) => `<g>
      <rect class="${index === 1 ? 'svg-node-fill' : 'svg-node'}" x="${xs[index] - 70}" y="96" width="140" height="62" rx="5"/>
      <text class="svg-title" x="${xs[index]}" y="132" text-anchor="middle">STEP 0${index + 1}</text>
      <text class="svg-label" x="${xs[index]}" y="184" text-anchor="middle">${escapeHTML(label)}</text>
    </g>`).join('');

  const out = `<text class="svg-label" x="48" y="36">RULE FLOW</text>
    ${nodes}
    <path class="svg-arrow" d="M167 127H188"/>
    <path class="svg-arrow" d="M332 127H353"/>
    <text class="svg-small" x="260" y="246" text-anchor="middle">${escapeHTML(scene.stage)}</text>
    <text class="svg-small" x="260" y="268" text-anchor="middle">GENERIC FLOW · READ THE CITATION CARDS FOR THE RULE</text>`;

  $('#stage').innerHTML = svgStart(out);
}

function makeInteraction() {
  const scene = ruleScenes[current];

  $('#interaction').innerHTML = `${citationCards(scene.rules)}
    <div class="scenario-reveal">
      <button class="reveal-btn" data-panel="comp" aria-expanded="false"><span>COMPLICATIONS &amp; EDGE CASES</span><span class="rb-mark">＋</span></button>
      <div class="reveal-panel" id="panel-comp"><ul>${scene.comps.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></div>
      <button class="reveal-btn" data-panel="follow" aria-expanded="false"><span>FOLLOW-UP QUESTIONS</span><span class="rb-mark">＋</span></button>
      <div class="reveal-panel rp-follow" id="panel-follow"><ul>${scene.follow.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></div>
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

function step(direction) {
  if (current === sceneTotal - 1 && direction > 0) show(0);
  else show(current + direction);
}

$('#backBtn').onclick = () => step(-1);
$('#nextBtn').onclick = () => step(1);
$('#replayBtn').onclick = drawStage;
$('#railToggle').onclick = () => {
  const collapsed = $('.shell').classList.toggle('rail-collapsed');
  $('#railToggle').setAttribute('aria-label', collapsed ? 'Expand lesson sidebar' : 'Collapse lesson sidebar');
};

document.addEventListener('keydown', event => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    step(1);
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    step(-1);
  }
  if (event.key.toLowerCase() === 'r') drawStage();
});

buildList();
show(0);
