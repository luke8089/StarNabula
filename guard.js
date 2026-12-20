/* StarNabula: discourages casual source viewing.
   Blocks the keyboard shortcuts for view source, developer tools and save page,
   and the right-click menu on the page background. Instead a small, see-through
   "Protected content" card unfolds from its corner (the same blanket fold as the
   project pop-up, from fold.js), stays a moment, then folds away.
   This is a deterrent, not a lock: the browser's own menus, a "view-source:"
   address or switching JavaScript off still reveal everything. Right-click is
   kept on links (open in new tab), form fields (paste) and selected text (copy)
   so visitors are not hindered. Styled from here because the policy pages do
   not load site.css. */
(function () {
  var UNFOLD_MS = 900, HOLD_MS = 1500, FOLD_MS = 650;
  var root, stage, panel, flap, fold, state = 'hidden', holdTimer = 0;

  function css(el, styles) { for (var k in styles) el.style.setProperty(k, styles[k]); return el; }
  function light() { return document.documentElement.getAttribute('data-theme') === 'light'; }

  function build() {
    root = css(document.createElement('div'), {
      position: 'fixed', inset: '0', 'z-index': '10000', display: 'flex', 'align-items': 'center',
      'justify-content': 'center', 'pointer-events': 'none',
      '--pm-back-1': '#00309a', '--pm-back-2': '#0050e0', '--pm-back-3': '#2f74ff', '--pm-crease': '#a9c8ff'
    });
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');
    root.hidden = true;

    stage = css(document.createElement('div'), { position: 'relative', width: 'min(300px, calc(100vw - 40px))' });
    panel = css(document.createElement('div'), {
      position: 'relative', display: 'flex', 'flex-direction': 'column', 'align-items': 'center', 'text-align': 'center',
      gap: '8px', padding: '24px 26px 22px', 'backdrop-filter': 'blur(16px) saturate(160%)',
      '-webkit-backdrop-filter': 'blur(16px) saturate(160%)', 'font-family': 'Inter, system-ui, sans-serif'
    });
    panel.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4d8dff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 2.5 4 5.5v6c0 4.7 3.3 8.6 8 10 4.7-1.4 8-5.3 8-10v-6z"/><rect x="9" y="10.5" width="6" height="5" rx="1"/><path d="M10.2 10.5V9a1.8 1.8 0 0 1 3.6 0v1.5"/></svg>' +
      '<strong style="font-size:1.05rem;font-weight:800;letter-spacing:-.01em;">Protected content</strong>' +
      '<span style="font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;opacity:.6;">© StarNabula · All rights reserved</span>';
    var wrap = css(document.createElement('div'), { position: 'absolute', inset: '0', 'pointer-events': 'none', filter: 'drop-shadow(0 8px 20px rgba(0,0,0,.35))' });
    flap = css(document.createElement('div'), { position: 'absolute', inset: '0' });
    wrap.appendChild(flap);
    stage.appendChild(panel);
    stage.appendChild(wrap);
    root.appendChild(stage);
    document.body.appendChild(root);
    if (window.snbFold) fold = window.snbFold({ stage: stage, panel: panel, flap: flap, items: panel.children });
  }

  function theme() {
    var l = light();
    css(panel, {
      color: l ? '#111110' : '#f0f0ee',
      background: l ? 'rgba(255,255,255,.38)' : 'rgba(255,255,255,.07)',
      border: '1px solid ' + (l ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.2)')
    });
  }

  function hide() {
    state = 'folding';
    if (!fold) { root.hidden = true; state = 'hidden'; return; }
    fold.fold(FOLD_MS, function () { if (state === 'folding') { root.hidden = true; state = 'hidden'; } });
  }
  function hold() { clearTimeout(holdTimer); holdTimer = setTimeout(hide, HOLD_MS); }

  function notify() {
    if (!root) build();
    if (state === 'shown' || state === 'unfolding') { hold(); return; }     /* already up: just stay longer */
    var resume = state === 'folding';
    root.hidden = false;
    theme();
    state = 'unfolding';
    if (!fold) { state = 'shown'; hold(); return; }
    fold.unfold(UNFOLD_MS, function () { if (state === 'unfolding') { state = 'shown'; hold(); } }, resume);
  }

  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    var blocked =
      e.key === 'F12' ||
      (mod && !e.shiftKey && !e.altKey && (k === 'u' || k === 's')) ;                 /* view source, save page */
    blocked = blocked ||
      (mod && e.altKey && (k === 'u' || k === 'i' || k === 'j' || k === 'c')) ||    /* Mac: view source, dev tools */
      (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k'));    /* dev tools, console, inspect */
    if (!blocked) return;
    e.preventDefault();
    e.stopPropagation();
    notify();
  }, true);

  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t.closest && t.closest('a[href], input, textarea, select, [contenteditable="true"]')) return;
    var sel = window.getSelection && String(window.getSelection());
    if (sel && sel.trim()) return;
    e.preventDefault();
    notify();
  }, true);
})();
