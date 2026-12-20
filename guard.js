/* StarNabula: discourages casual source viewing.
   Blocks the keyboard shortcuts for view source, developer tools and save page,
   and the right-click menu on the page background, with a short notice instead.
   This is a deterrent, not a lock: the browser's own menus, a "view-source:"
   address or switching JavaScript off still reveal everything. Right-click is
   kept on links (open in new tab), form fields (paste) and selected text (copy)
   so visitors are not hindered. */
(function () {
  var note, timer;
  function notify() {
    if (!note) {
      note = document.createElement('div');
      note.setAttribute('role', 'status');
      note.textContent = 'Viewing the source of this site is disabled.';
      var s = note.style;
      s.position = 'fixed'; s.left = '50%'; s.bottom = '28px'; s.zIndex = '10000';
      s.transform = 'translate(-50%, 12px)'; s.opacity = '0';
      s.transition = 'opacity .25s ease, transform .25s ease';
      s.padding = '12px 20px'; s.maxWidth = 'calc(100vw - 32px)';
      s.font = '600 12px/1.4 Inter, system-ui, sans-serif'; s.letterSpacing = '.06em';
      s.color = '#fff'; s.background = 'rgba(12,12,16,.94)';
      s.border = '1px solid rgba(77,141,255,.55)'; s.pointerEvents = 'none';
      document.body.appendChild(note);
    }
    clearTimeout(timer);
    requestAnimationFrame(function () { note.style.opacity = '1'; note.style.transform = 'translate(-50%, 0)'; });
    timer = setTimeout(function () { note.style.opacity = '0'; note.style.transform = 'translate(-50%, 12px)'; }, 2200);
  }

  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    var blocked =
      e.key === 'F12' ||
      (mod && !e.shiftKey && (k === 'u' || k === 's')) ||                  /* view source, save page */
      (mod && e.altKey && (k === 'u' || k === 'i' || k === 'j' || k === 'c')) || /* Mac: view source, dev tools */
      (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k')); /* dev tools, console, inspect */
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
