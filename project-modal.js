/* StarNabula "Start a project" pop-up.
   Any link marked data-project-modal opens the enquiry form in a pop-up
   instead of going to /contact/. The pop-up unfolds like a blanket: its blue
   back opens out from the top-left corner and turns over, showing the form,
   until it lies flat in the bottom-right corner. Closing folds it back.
   The form uses the same ids as the contact page, so contact.js (loaded
   after this file) validates and sends it exactly as it does there. */
(function () {
  var triggers = document.querySelectorAll('a[data-project-modal]');
  if (!triggers.length || document.getElementById('contact-form') || !window.snbFold) return;

  var field = 'class="pm-field"';
  var err = function (id) { return '<span id="' + id + '" class="pm-err" style="display:none;"></span>'; };
  var root = document.createElement('div');
  root.id = 'pm';
  root.className = 'pm';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'pm-title');
  root.hidden = true;
  /* laid out to fit the screen without scrolling: error notes sit in the gaps
     under their fields and the send status sits beside the button, so neither
     makes the sheet taller */
  root.innerHTML =
    '<div class="pm-backdrop"></div>' +
    '<div class="pm-stage">' +
      '<div class="pm-panel">' +
        '<button type="button" class="pm-close" aria-label="Close">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>' +
        '<div class="pm-body">' +
          '<span class="idx pm-label pm-in">Start a project</span>' +
          '<h2 id="pm-title" class="pm-title pm-in">Tell us what<br>you have in <span style="color:var(--red);">mind.</span></h2>' +
          '<p class="pm-sub pm-in">We reply within 24 hours. Prefer email? <a href="mailto:info@starnabula.co.ke">info@starnabula.co.ke</a></p>' +
          '<form id="contact-form" class="pm-form" method="post" action="https://api.web3forms.com/submit" novalidate>' +
            '<input type="hidden" name="access_key" value="a73e5c90-72f9-490c-bf2b-79aff099842e" />' +
            '<input type="hidden" name="subject" value="New Project Enquiry | StarNabula" />' +
            '<input type="hidden" name="from_name" value="StarNabula Website" />' +
            '<input type="hidden" name="redirect" value="false" />' +
            '<input type="checkbox" name="botcheck" style="display:none;" tabindex="-1" autocomplete="off" />' +
            '<div class="pm-row pm-in"><input id="cf-name" type="text" name="name" autocomplete="name" placeholder="Your name" maxlength="100" required ' + field + ' />' + err('cf-err-name') + '</div>' +
            '<div class="pm-row pm-in"><input id="cf-email" type="email" name="email" autocomplete="email" placeholder="Email address" maxlength="254" required ' + field + ' />' + err('cf-err-email') + '</div>' +
            '<div class="pm-row pm-in"><input id="cf-project" type="text" name="project_type" autocomplete="off" placeholder="Project type (Web / App / Brand / Print…)" maxlength="200" ' + field + ' />' + err('cf-err-project') + '</div>' +
            '<div class="pm-row pm-in"><textarea id="cf-message" name="message" autocomplete="off" rows="2" placeholder="Tell us about your project" maxlength="3000" required class="pm-field pm-msg"></textarea>' +
              '<span id="cf-char-count" class="pm-count">0 / 3000</span>' + err('cf-err-msg') + '</div>' +
            '<div class="pm-row pm-in"><label class="pm-consent"><input id="cf-consent" type="checkbox" required />' +
              '<span>I have read and agree to the <a href="/privacy-policy/">Privacy Policy</a>. I consent to StarNabula processing my data to respond to my enquiry.</span></label>' + err('cf-err-consent') + '</div>' +
            '<div class="pm-foot pm-in">' +
            '<button id="form-btn" type="submit" class="pm-send">' +
              '<span id="form-btn-label">Send Message</span>' +
              '<svg id="form-btn-arrow" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>' +
              '<svg id="form-btn-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;animation:spin .8s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>' +
            '</button>' +
              '<p id="form-success" class="pm-status" style="display:none;color:var(--blue);">✓ Message sent. We\'ll be in touch within 24 hrs.</p>' +
              '<p id="form-error" class="pm-status" style="display:none;color:var(--red);">Something went wrong. Please try again or email us directly.</p>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>' +
      '<div class="pm-flapwrap" aria-hidden="true"><div class="pm-flap"></div></div>' +
    '</div>';
  document.body.appendChild(root);

  var form  = document.getElementById('contact-form');
  var stage = root.querySelector('.pm-stage');
  var panel = root.querySelector('.pm-panel');
  var flap  = root.querySelector('.pm-flap');
  var backdrop = root.querySelector('.pm-backdrop');
  var items = root.querySelectorAll('.pm-in');
  var fold  = window.snbFold({ stage: stage, panel: panel, flap: flap, items: items });

  var opener = null, isOpen = false;
  function open(from) {
    if (isOpen) return;
    isOpen = true; opener = from || null;
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    form.dataset.shownAt = String(Date.now());
    root.classList.add('open');
    fold.unfold(1400, function () {
      var name = document.getElementById('cf-name');
      if (name && isOpen) name.focus({ preventScroll: true });
    });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('open');
    fold.fold(850, function () {
      root.hidden = true;
      document.body.style.overflow = '';
      if (sentDone) {                                  /* next time it opens as a fresh form */
        sentDone = false;
        document.getElementById('form-success').style.display = 'none';
      }
      if (opener) opener.focus({ preventScroll: true });
    });
  }

  /* once the message has gone and the visitor has read the confirmation, fold it away */
  var sentDone = false, sentTimer = 0;
  var success = document.getElementById('form-success');
  document.getElementById('contact-form').addEventListener('snb:sent', function () {
    if (!isOpen) return;
    sentDone = true;
    success.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    clearTimeout(sentTimer);
    sentTimer = setTimeout(function () { if (isOpen) close(); }, 2600);
  });

  triggers.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(a);
    });
  });
  root.querySelector('.pm-close').addEventListener('click', close);
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = panel.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]):not([tabindex="-1"]), textarea');
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.addEventListener('resize', function () {
    if (isOpen && fold.isFlat()) fold.redraw();
  });
})();
