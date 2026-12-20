/* StarNabula "Start a project" pop-up.
   Any link marked data-project-modal opens the enquiry form in a pop-up
   instead of going to /contact/. The pop-up unfolds like a blanket: its blue
   back opens out from the top-left corner and turns over, showing the form,
   until it lies flat in the bottom-right corner. Closing folds it back.
   The form uses the same ids as the contact page, so contact.js (loaded
   after this file) validates and sends it exactly as it does there. */
(function () {
  var triggers = document.querySelectorAll('a[data-project-modal]');
  if (!triggers.length || document.getElementById('contact-form')) return;

  var field = 'class="pm-field"';
  var errStyle = 'style="display:none;font-size:.67rem;color:var(--field-error);letter-spacing:.05em;margin-top:4px;"';
  var root = document.createElement('div');
  root.id = 'pm';
  root.className = 'pm';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'pm-title');
  root.hidden = true;
  root.innerHTML =
    '<div class="pm-backdrop"></div>' +
    '<div class="pm-stage">' +
      '<div class="pm-panel">' +
        '<button type="button" class="pm-close" aria-label="Close">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>' +
        '<div class="pm-body">' +
          '<span class="idx block mb-3 pm-in">Start a project</span>' +
          '<h2 id="pm-title" class="pm-title pm-in">Tell us what<br>you have in <span style="color:var(--red);">mind.</span></h2>' +
          '<p class="pm-sub pm-in">We reply within 24 hours. Prefer email? <a href="mailto:info@starnabula.co.ke">info@starnabula.co.ke</a></p>' +
          '<form id="contact-form" class="pm-form" novalidate>' +
            '<input type="hidden" name="access_key" value="a73e5c90-72f9-490c-bf2b-79aff099842e" />' +
            '<input type="hidden" name="subject" value="New Project Enquiry | StarNabula" />' +
            '<input type="hidden" name="from_name" value="StarNabula Website" />' +
            '<input type="hidden" name="redirect" value="false" />' +
            '<input type="checkbox" name="botcheck" style="display:none;" tabindex="-1" autocomplete="off" />' +
            '<div class="pm-in"><input id="cf-name" type="text" name="name" autocomplete="name" placeholder="Your name" maxlength="100" ' + field + ' />' +
              '<span id="cf-err-name" ' + errStyle + '></span></div>' +
            '<div class="pm-in"><input id="cf-email" type="email" name="email" autocomplete="email" placeholder="Email address" maxlength="254" ' + field + ' />' +
              '<span id="cf-err-email" ' + errStyle + '></span></div>' +
            '<div class="pm-in"><input id="cf-project" type="text" name="project_type" autocomplete="off" placeholder="Project type (Web / App / Brand / Print…)" maxlength="200" ' + field + ' /></div>' +
            '<div class="pm-in"><textarea id="cf-message" name="message" autocomplete="off" rows="3" placeholder="Tell us about your project" maxlength="3000" ' + field + ' style="resize:none;"></textarea>' +
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:5px;">' +
                '<span id="cf-err-msg" style="display:none;font-size:.67rem;color:var(--field-error);letter-spacing:.05em;"></span>' +
                '<span id="cf-char-count" style="font-size:.65rem;letter-spacing:.06em;color:var(--counter);margin-left:auto;padding-left:12px;white-space:nowrap;">0 / 3000</span>' +
              '</div></div>' +
            '<label class="pm-consent pm-in"><input id="cf-consent" type="checkbox" />' +
              '<span>I have read and agree to the <a href="/privacy-policy/">Privacy Policy</a>. I consent to StarNabula processing my data to respond to my enquiry.</span></label>' +
            '<span id="cf-err-consent" style="display:none;font-size:.67rem;color:var(--field-error);letter-spacing:.05em;margin-top:-10px;"></span>' +
            '<p id="form-success" style="display:none;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;color:var(--blue);">✓ Message sent. We\'ll be in touch within 24 hrs.</p>' +
            '<p id="form-error" style="display:none;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;color:var(--red);">Something went wrong. Please try again or email us directly.</p>' +
            '<button id="form-btn" type="submit" class="pm-send pm-in">' +
              '<span id="form-btn-label">Send Message</span>' +
              '<svg id="form-btn-arrow" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>' +
              '<svg id="form-btn-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;animation:spin .8s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>' +
            '</button>' +
          '</form>' +
        '</div>' +
      '</div>' +
      '<div class="pm-flapwrap" aria-hidden="true"><div class="pm-flap"></div></div>' +
    '</div>';
  document.body.appendChild(root);

  var stage = root.querySelector('.pm-stage');
  var panel = root.querySelector('.pm-panel');
  var flap  = root.querySelector('.pm-flap');
  var backdrop = root.querySelector('.pm-backdrop');
  var items = root.querySelectorAll('.pm-in');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* keep the part of a polygon where a*x + b*y <= c */
  function clip(pts, a, b, c) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length];
      var dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
      if (dp <= 0) out.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        var t = dp / (dp - dq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  }
  function poly(pts) {
    if (pts.length < 3) return 'polygon(0 0, 0 0, 0 0)';
    return 'polygon(' + pts.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }).join(',') + ')';
  }

  /* draw the sheet with its fold line at x + y = s (in px from the top-left corner).
     The part past the fold is turned back over the open part; its mirror image
     across the fold is the blue back you see. */
  var W = 0, H = 0;
  function draw(s) {
    var box = [[0, 0], [W, 0], [W, H], [0, H]];
    var open = clip(box, 1, 1, s);
    var back = clip(clip(open, -1, 0, H - s), 0, -1, W - s);
    panel.style.clipPath = panel.style.webkitClipPath = s >= W + H ? 'none' : poly(open);
    flap.style.clipPath = flap.style.webkitClipPath = poly(back);
    var c = s / (W + H) * 100;                       /* the fold, along the 135deg gradient */
    flap.style.background =
      'linear-gradient(135deg, var(--pm-back-1) ' + Math.max(0, c - 70).toFixed(2) + '%, var(--pm-back-2) ' +
      Math.max(0, c - 22).toFixed(2) + '%, var(--pm-back-3) ' + Math.max(0, c - 4).toFixed(2) + '%, var(--pm-crease) ' +
      c.toFixed(2) + '%, var(--pm-crease) 100%)';
    /* the form fades in as the sheet turns over */
    var shown = (s - Math.min(W, H) * 0.9) / (W + H - Math.min(W, H) * 0.9);
    for (var i = 0; i < items.length; i++) {
      var k = Math.max(0, Math.min(1, shown * 1.6 - i * 0.07));
      items[i].style.opacity = k;
      items[i].style.transform = 'translateY(' + ((1 - k) * 10).toFixed(1) + 'px)';
    }
  }

  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var run = 0, s = 0;
  function animate(to, ms, done) {
    var id = ++run, from = s, t0 = performance.now();
    if (reduce.matches) ms = 1;
    (function step(now) {
      if (id !== run) return;
      var t = Math.min(1, Math.max(0, (now - t0) / ms));
      s = from + (to - from) * ease(t);
      draw(s);
      if (t < 1) requestAnimationFrame(step); else if (done) done();
    })(t0);
  }

  var opener = null, isOpen = false;
  function measure() {
    var r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
  }
  function open(from) {
    if (isOpen) return;
    isOpen = true; opener = from || null;
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    measure();
    s = 0; draw(0);
    root.classList.add('open');
    animate(W + H, 1400, function () {
      var name = document.getElementById('cf-name');
      if (name && isOpen) name.focus({ preventScroll: true });
    });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('open');
    measure();
    animate(0, 850, function () {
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
    if (!isOpen) return;
    var done = s >= W + H - 0.5;
    measure();
    if (done) { s = W + H; draw(s); }
  });
})();
