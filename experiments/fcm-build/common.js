const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

// Only http(s) links are rendered; anything else falls back to '#'.
const safeURL = value => /^https?:\/\//i.test(String(value)) ? String(value) : '#';

function srcList(items) {
  document.querySelector('#sourceList').innerHTML = (items || []).map(([title, url]) =>
    `<li><a href="${escapeHTML(safeURL(url))}" target="_blank" rel="noopener noreferrer">${escapeHTML(title)} ↗</a></li>`
  ).join('') + '<li>Educational summary only. Check current regulations, agreements, and applicable venue or clearing rules.</li>';
}

function step(direction) {
  const total = document.querySelectorAll('#stepList button').length;
  const wrap = current === total - 1 && direction > 0;
  show(wrap ? 0 : current + direction);
  if (wrap) {
    const first = document.querySelector('#stepList button');
    if (first) first.focus();
    return;
  }
  const heading = document.querySelector('#sceneTitle');
  if (heading.getAttribute('tabindex') === '-1') heading.focus({ preventScroll: true });
}

document.querySelector('#railToggle').onclick = () => {
  const collapsed = document.querySelector('.shell').classList.toggle('rail-collapsed');
  document.querySelector('#railToggle').setAttribute('aria-label', collapsed ? 'Expand lesson sidebar' : 'Collapse lesson sidebar');
};

const isTypingTarget = element => element.isContentEditable
  || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)
  || Boolean(element.closest('[role=textbox]'));

// On window, so a page's own document-level handler (index's app.js) runs first and
// its preventDefault suppresses this one.
window.addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (isTypingTarget(document.activeElement)) return;
  const onButton = document.activeElement.tagName === 'BUTTON';
  if (event.key === 'ArrowRight' && !onButton) {
    event.preventDefault();
    step(1);
  }
  if (event.key === 'ArrowLeft' && !onButton) {
    event.preventDefault();
    step(-1);
  }
  if (event.key.toLowerCase() === 'r') drawStage();
});
