const $ = selector => document.querySelector(selector);
let current = 0;

const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

function buildList() {
  const list = $('#stepList');
  list.innerHTML = lessons.map((lesson, index) => {
    const isFramework = index === caseCount;
    const number = isFramework ? 'F' : String(index + 1).padStart(2, '0');
    const label = isFramework
      ? 'Go to the final answer framework'
      : `Go to client case ${index + 1}: ${lesson.title}`;
    return `<li><button type="button" data-go="${index}" aria-label="${escapeHTML(label)}"><span class="list-num">${number}</span><span class="list-name">${escapeHTML(lesson.title)}</span></button></li>`;
  }).join('');

  list.querySelectorAll('button').forEach(button => {
    button.onclick = () => show(Number(button.dataset.go));
  });
}

function srcList(items) {
  $('#sourceList').innerHTML = items.map(([title, url]) =>
    `<li><a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(title)} ↗</a></li>`
  ).join('') + '<li>Educational summary only. Check current regulations, agreements, and applicable venue or clearing rules.</li>';
}

function modelAnswerMarkup(model) {
  if (!model) return '';
  const rows = [
    ['DECISION NOW', model.decision],
    ['ACCOUNTABLE OWNER', model.owner],
    ['MONEY / POSITIONS', model.money],
    ['EVIDENCE THAT CLEARS THE RESTRICTION', model.clear],
    ['ONE FOLLOW-UP TWIST', model.twist]
  ];
  return `<details class="sources model-answer">
    <summary>MODEL ANSWER · SAY IT ALOUD</summary>
    <ul>${rows.map(([label, value]) => `<li><strong>${label}:</strong> ${escapeHTML(value)}</li>`).join('')}</ul>
  </details>`;
}

function show(index) {
  current = Math.max(0, Math.min(lessons.length - 1, index));
  const lesson = lessons[current];
  const isFramework = current === caseCount;

  $('#sceneNo').textContent = isFramework ? 'F' : String(current + 1).padStart(2, '0');
  $('#sceneSection').textContent = lesson.section;
  $('#stepCount').textContent = isFramework
    ? 'FINAL ANSWER FRAMEWORK · NOT A CASE'
    : `CLIENT CASE ${current + 1} / ${caseCount}`;
  $('#sceneTitle').textContent = lesson.title;
  $('#sceneLead').textContent = lesson.lead;
  $('#sceneBody').innerHTML = lesson.body;
  $('#stageLabel').textContent = lesson.stage;
  $('#stageCaption').textContent = lesson.caption;
  srcList(lesson.sources);
  $('#backBtn').disabled = current === 0;
  $('#nextBtn').innerHTML = isFramework
    ? '<span>BACK TO CASE 1</span><b>↻</b>'
    : current === caseCount - 1
      ? '<span>FINAL ANSWER FRAMEWORK</span><b>→</b>'
      : '<span>NEXT CASE</span><b>→</b>';
  $('#railProgressFill').style.width = `${((current + 1) / lessons.length) * 100}%`;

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
  let out = '';
  switch (current) {
    case 0:
      out = `<text class="svg-label" x="48" y="36">PAYMENT RAIL AND CUSTOMER LEDGER</text>
        <circle class="svg-node" cx="75" cy="148" r="33"/>
        <path class="svg-accent" d="M62 157c5-12 21-12 26 0M75 131v11m-9-5h18"/>
        <text class="svg-label" x="75" y="202" text-anchor="middle">CLIENT</text>
        <rect class="svg-node-fill" x="212" y="108" width="100" height="80" rx="4"/>
        <path class="svg-accent" d="M231 132h62M231 148h44M231 164h52"/>
        <text class="svg-label" x="262" y="213" text-anchor="middle">FCM LEDGER</text>
        <circle class="svg-node" cx="445" cy="148" r="33"/>
        <path class="svg-accent" d="M432 148h26M445 135v26"/>
        <text class="svg-label" x="445" y="202" text-anchor="middle">BANK / ACH</text>
        <path class="svg-arrow" d="M108 148H210"/>
        <text class="svg-small" x="159" y="132" text-anchor="middle">CREDIT POLICY</text>
        <path class="svg-line flow-dash" d="M312 143H410M410 155H312"/>
        <path class="svg-arrow" d="M312 143H410M410 155H312"/>
        <text class="svg-small" x="361" y="125" text-anchor="middle">SETTLEMENT / RETURNS</text>
        <circle class="svg-pulse" r="5" fill="#c56037"><animateMotion dur="2.6s" repeatCount="indefinite" path="M108 148H210"/></circle>
        <text class="svg-small" x="262" y="252" text-anchor="middle">SETTLEMENT DOES NOT END EVERY RETURN OR CLAIM</text>
        <text class="svg-small" x="262" y="273" text-anchor="middle">TRADABLE ≠ WITHDRAWABLE</text>`;
      break;
    case 1: {
      const days = [['FRI', 'OPEN'], ['SAT', 'LIMITED'], ['SUN', 'LIMITED'], ['MON', 'OPEN'], ['TUE', 'OPEN']];
      out = `<text class="svg-label" x="48" y="36">WEEKEND ACTIVITY ≠ AUTOMATIC DEFICIT</text>
        ${days.map(([day, rail], index) => {
          const x = 70 + index * 95;
          return `<g><rect x="${x - 40}" y="72" width="80" height="87" rx="3" fill="#f3f1e9" stroke="#c8c5ba"/>
            <text class="svg-title" x="${x}" y="96" text-anchor="middle">${day}</text>
            <text class="svg-small" x="${x}" y="119" text-anchor="middle" fill="#627b78">EVENT ACTIVITY</text>
            <text class="svg-small" x="${x}" y="141" text-anchor="middle" fill="${rail === 'OPEN' ? '#738879' : '#c56037'}">RAIL ${rail}</text></g>`;
        }).join('')}
        <text class="svg-small" x="260" y="186" text-anchor="middle">ILLUSTRATIVE RAIL SCHEDULE; ACTUAL ACCESS VARIES</text>
        <rect x="46" y="205" width="132" height="24" fill="#e9d6c9" stroke="#c56037"/>
        <text class="svg-small" x="112" y="221" text-anchor="middle">RAIL LIQUIDITY</text>
        <rect x="194" y="205" width="132" height="24" fill="#dfe3d8" stroke="#aaa89e"/>
        <text class="svg-small" x="260" y="221" text-anchor="middle">ELIGIBLE PROPERTY</text>
        <rect x="342" y="205" width="132" height="24" fill="#f3f1e9" stroke="#aaa89e"/>
        <text class="svg-small" x="408" y="221" text-anchor="middle">COVERAGE HEADROOM</text>
        <text class="svg-small" x="260" y="260" text-anchor="middle">1.20 AT ALL TIMES · 1.32 CLOSE · 1.23 RESIDUAL INTEREST</text>
        <text class="svg-small" x="260" y="280" text-anchor="middle">LIQUIDITY, ELIGIBILITY AND HEADROOM ARE SEPARATE</text>`;
      break;
    }
    case 2:
      out = `<text class="svg-label" x="48" y="36">DOMESTIC FUTURES · ACT ON THE DEFICIENCY</text>
        <text class="svg-small" x="54" y="69">REQUIRED CUSTOMER FUNDS</text>
        <rect x="54" y="78" width="410" height="28" fill="#dfe3d8" stroke="#aaa89e"/>
        <text class="svg-small" x="54" y="130">ELIGIBLE FUNDS ON HAND</text>
        <rect x="54" y="139" width="306" height="28" fill="#627b78" opacity=".48" stroke="#aaa89e"/>
        <rect x="360" y="139" width="104" height="28" fill="none" stroke="#c56037" stroke-width="1.6" stroke-dasharray="5 4"/>
        <text class="svg-title" x="412" y="158" text-anchor="middle" fill="#c56037">DEFICIENCY</text>
        <path class="svg-accent" d="M412 169V192" marker-end="url(#arr)"/>
        <rect x="278" y="195" width="206" height="40" rx="2" fill="#e9d6c9" stroke="#c56037"/>
        <text class="svg-small" x="381" y="211" text-anchor="middle">1.12(h) · NOTICE IMMEDIATELY</text>
        <text class="svg-small" x="381" y="226" text-anchor="middle">COMMISSION + DESIGNATED SRO</text>
        <text class="svg-small" x="54" y="207">1.23(a)(2) · IMMEDIATE DEPOSIT</text>
        <text class="svg-small" x="54" y="222">WHEN DISCOVERED</text>
        <text class="svg-small" x="54" y="250">TIMING BREAK? INVESTIGATE IN PARALLEL</text>
        <text class="svg-small" x="260" y="279" text-anchor="middle">KEEP FUTURES · PART 22 · PART 30 / 30.7 SEPARATE</text>`;
      break;
    case 3:
      out = `<text class="svg-label" x="48" y="36">ACCOUNT STRUCTURE ≠ ORDER WORKFLOW</text>
        <text class="svg-small" x="54" y="64">CARRYING STRUCTURE</text>
        <rect class="svg-node-fill" x="54" y="73" width="145" height="46" rx="3"/>
        <text class="svg-title" x="126" y="101" text-anchor="middle">CARRYING FCM</text>
        <path class="svg-arrow" d="M202 96H316"/>
        <rect class="svg-node" x="322" y="73" width="145" height="46" rx="3"/>
        <text class="svg-title" x="394" y="94" text-anchor="middle">OMNIBUS</text>
        <text class="svg-small" x="394" y="109" text-anchor="middle">UNDERLYING BOOKS</text>
        <text class="svg-small" x="54" y="151">BUNCHED EXECUTION / ALLOCATION (SEPARATE)</text>
        <rect class="svg-node" x="54" y="163" width="119" height="42" rx="3"/>
        <text class="svg-small" x="113" y="188" text-anchor="middle">BLOCK ORDER</text>
        <path class="svg-arrow" d="M176 184H205"/>
        <rect class="svg-node-fill" x="211" y="163" width="120" height="42" rx="3"/>
        <text class="svg-small" x="271" y="188" text-anchor="middle">EXECUTION</text>
        <path class="svg-arrow" d="M334 184H362"/>
        <rect class="svg-node" x="368" y="163" width="99" height="42" rx="3"/>
        <text class="svg-small" x="417" y="188" text-anchor="middle">ALLOCATE</text>
        <text class="svg-small" x="260" y="242" text-anchor="middle">PART 30 / 30.7 CLASSIFICATION: PRODUCT + CUSTOMER FACTS</text>
        <text class="svg-small" x="260" y="264" text-anchor="middle">DOMICILE ALONE DOES NOT DECIDE</text>`;
      break;
    case 4:
      out = `<text class="svg-label" x="48" y="36">PRE-TRADE SCREEN ≠ POST-TRADE CLAIM</text>
        <rect class="svg-node" x="54" y="70" width="160" height="51" rx="3"/>
        <text class="svg-title" x="134" y="93" text-anchor="middle">EXECUTING FIRM</text>
        <text class="svg-small" x="134" y="109" text-anchor="middle">ORDER SCREEN</text>
        <rect class="svg-node-fill" x="306" y="70" width="160" height="51" rx="3"/>
        <text class="svg-title" x="386" y="93" text-anchor="middle">CLEARING FCM</text>
        <text class="svg-small" x="386" y="109" text-anchor="middle">RISK LIMITS</text>
        <path class="svg-line" d="M215 95H305"/>
        <text class="svg-small" x="260" y="83" text-anchor="middle">§ 1.73 ADVANCE</text>
        <text class="svg-small" x="260" y="145" text-anchor="middle">EXECUTION OCCURS</text>
        <path class="svg-arrow" d="M134 123V168H382V123"/>
        <rect x="117" y="188" width="286" height="39" rx="3" fill="#e9d6c9" stroke="#c56037"/>
        <text class="svg-small" x="260" y="205" text-anchor="middle">POST-TRADE CLAIM / ACCEPT / REJECT</text>
        <text class="svg-small" x="260" y="219" text-anchor="middle">AGREEMENT + APPLICABLE RULES SET DISPOSITION</text>
        <text class="svg-small" x="260" y="265" text-anchor="middle">POSITION OWNER IS NOT IMPLIED BY A REJECTION ALONE</text>`;
      break;
    case 5:
      out = `<text class="svg-label" x="48" y="36">AGGREGATE EXPOSURE · STRESS SIGNAL, NOT A THRESHOLD</text>
        ${[['A', 70, 34], ['B', 165, 52], ['C', 260, 150], ['D', 355, 28], ['E', 450, 41]].map(([name, x, height]) =>
          `<rect x="${x - 30}" y="${230 - height}" width="60" height="${height}" fill="${name === 'C' ? '#c56037' : '#d5d2c7'}" class="bar-grow"/>
            <text class="svg-title" x="${x}" y="252" text-anchor="middle">${name}</text>`
        ).join('')}
        <path class="svg-line" d="M50 230H478"/>
        <text class="svg-small" x="260" y="272" text-anchor="middle">CHECK ACTUAL LIMITS · COLLATERAL · MARKET DEPTH</text>
        <text class="svg-small" x="260" y="290" text-anchor="middle">FULL COLLATERAL ≠ ZERO DEFAULT / LIQUIDITY / OPERATIONAL RISK</text>`;
      break;
    case 6:
      out = `<text class="svg-label" x="48" y="36">MARGIN CALL / CLOSE-OUT: TERMS AND RULES APPLY</text>
        <path class="svg-line" d="M58 60V226H478"/>
        <path class="svg-line flow-dash" d="M58 161H478"/>
        <text class="svg-small" x="474" y="153" text-anchor="end">CALL LEVEL PER TERMS</text>
        <path class="svg-accent draw-in" d="M70 91L150 108L230 132L310 162L390 194L450 213" fill="none"/>
        <circle cx="310" cy="162" r="5" fill="#c56037"/>
        <text class="svg-small" x="310" y="143" text-anchor="middle">CALL / ESCALATION</text>
        <circle cx="390" cy="194" r="5" fill="#c56037"/>
        <rect x="292" y="239" width="188" height="30" rx="2" fill="#e9d6c9" stroke="#c56037"/>
        <text class="svg-small" x="386" y="258" text-anchor="middle">ACTION ONLY IF AUTHORIZED</text>
        <text class="svg-small" x="58" y="290">AGREEMENT · DCM / DCO RULES · FCM PROCEDURES</text>`;
      break;
    case 7:
      out = `<text class="svg-label" x="48" y="36">A PRICE CAP IS NOT THE EXECUTION PRICE</text>
        <text class="svg-small" x="55" y="75">ORDER INPUT</text>
        <rect class="svg-node-fill" x="55" y="85" width="170" height="53" rx="3"/>
        <text class="svg-title" x="140" y="108" text-anchor="middle">BUY LIMIT: 97¢ MAX</text>
        <text class="svg-small" x="140" y="125" text-anchor="middle">NOT A GUARANTEED FILL</text>
        <path class="svg-arrow" d="M226 111H286"/>
        <rect class="svg-node" x="294" y="85" width="172" height="53" rx="3"/>
        <text class="svg-title" x="380" y="108" text-anchor="middle">AVAILABLE OFFERS</text>
        <text class="svg-small" x="380" y="125" text-anchor="middle">DEPTH SETS EXECUTIONS</text>
        <path class="svg-line" d="M58 182H478"/>
        <path class="svg-accent" d="M78 181H160M160 181L191 168L208 184L236 174L252 182" fill="none"/>
        <text class="svg-small" x="160" y="207" text-anchor="middle">DISPLAYED REFERENCE ≈ 7¢ (ASSUMED)</text>
        <text class="svg-small" x="160" y="222" text-anchor="middle">STALE REFERENCE / THIN BOOK</text>
        <rect x="111" y="245" width="298" height="30" rx="2" fill="#e9d6c9" stroke="#c56037"/>
        <text class="svg-small" x="260" y="264" text-anchor="middle">REVIEW UNDER THE ACTUAL VENUE RULEBOOK</text>
        <text class="svg-small" x="260" y="292" text-anchor="middle">PRESERVE BOOK DEPTH, REFERENCE AND ORDER TIMESTAMPS</text>`;
      break;
    case 8:
      out = `<text class="svg-label" x="48" y="36">MISSING ACK / DROP-COPY ≠ NON-EXECUTION</text>
        <circle class="svg-node" cx="78" cy="137" r="31"/>
        <path class="svg-accent" d="M66 145c4-11 19-11 24 0M78 121v10m-8-4h16"/>
        <text class="svg-label" x="78" y="187" text-anchor="middle">CLIENT</text>
        <rect class="svg-node-fill" x="205" y="101" width="110" height="73" rx="4"/>
        <text class="svg-title" x="260" y="132" text-anchor="middle">GATEWAY</text>
        <text class="svg-small" x="260" y="151" text-anchor="middle">STATE UNKNOWN</text>
        <circle class="svg-node" cx="442" cy="137" r="31"/>
        <path class="svg-accent" d="M428 147h28M432 139h20M436 131h12"/>
        <text class="svg-label" x="442" y="187" text-anchor="middle">VENUE</text>
        <path class="svg-line" d="M109 137H205M315 137H411"/>
        <path class="svg-accent" d="M346 126l12 11-12 12M358 126l12 11-12 12"/>
        <text class="svg-small" x="359" y="112" text-anchor="middle">LINK DOWN</text>
        <rect x="52" y="211" width="416" height="49" rx="3" fill="#f3f1e9" stroke="#aaa89e"/>
        <text class="svg-small" x="260" y="230" text-anchor="middle">VENUE ORDER STATE + REPLAYED EXECUTIONS</text>
        <text class="svg-small" x="260" y="247" text-anchor="middle">+ CLEARING RECORDS → RECONCILE BEFORE REOPEN</text>`;
      break;
    case 9:
      out = `<text class="svg-label" x="48" y="36">FINAL FRAMEWORK · NOT A CLIENT CASE</text>
        ${[['01', 'DECIDE', 68], ['02', 'OWNER', 164], ['03', 'FUNDS', 260], ['04', 'EVIDENCE', 356], ['05', 'TWIST', 452]].map(([number, label, x]) =>
          `<g class="step-in" style="animation-delay:${x / 700}s">
            <rect x="${x - 40}" y="91" width="80" height="88" rx="3" fill="${number === '05' ? '#dfded4' : '#f3f1e9'}" stroke="#9b998f"/>
            <text class="svg-title" x="${x}" y="117" text-anchor="middle">${number}</text>
            <text class="svg-small" x="${x}" y="143" text-anchor="middle">${label}</text>
          </g>`
        ).join('')}
        ${[108, 204, 300, 396].map(x => `<path class="svg-arrow" d="M${x} 135H${x + 16}"/>`).join('')}
        <text class="svg-small" x="260" y="222" text-anchor="middle">SAY WHAT HAPPENS TO FUNDS AND POSITIONS</text>
        <path class="svg-accent draw-in" d="M60 248H460"/>
        <text class="svg-small" x="260" y="274" text-anchor="middle">NINE CLIENT CASES · ONE SEPARATE ANSWER FRAMEWORK</text>`;
      break;
  }
  $('#stage').innerHTML = svgStart(out);
}

function makeInteraction() {
  const lesson = lessons[current];
  const isFramework = current === caseCount;
  const complicationsLabel = isFramework ? 'COMMON MISSES' : 'COMPLICATIONS & EDGE CASES';
  const followUpLabel = isFramework ? 'PRACTICE THE DRILL' : 'FOLLOW-UP TWISTS';
  const model = isFramework ? '' : modelAnswerMarkup(lesson.model);

  $('#interaction').innerHTML = `${model}
    <div class="scenario-reveal">
      <button class="reveal-btn" data-panel="comp" aria-expanded="false"><span>${complicationsLabel}</span><span class="rb-mark">＋</span></button>
      <div class="reveal-panel" id="panel-comp"><ul>${lesson.comps.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></div>
      <button class="reveal-btn" data-panel="follow" aria-expanded="false"><span>${followUpLabel}</span><span class="rb-mark">＋</span></button>
      <div class="reveal-panel rp-follow" id="panel-follow"><ul>${lesson.follow.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></div>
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
  if (current === lessons.length - 1 && direction > 0) show(0);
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
