/* StarNabula enquiry form: used on the contact page and in the "Start a project"
   pop-up. Cleans and validates every field, keeps bots out, and sends the
   enquiry through Web3Forms (delivered to the address on the Web3Forms account).

   Security notes
   - Everything typed is cleaned before it is checked or sent: invisible and
     direction-changing characters are removed, spacing is tidied, and HTML or
     script-like content is refused.
   - Bots are stopped three ways without bothering people: a hidden honeypot
     field, a minimum time on the form, and a check that a person actually
     typed or clicked. A suspected bot is shown "sent" but nothing is sent.
   - Sends are limited per browser (one a minute, five a day) and a send can
     only run once at a time; a request that hangs is cancelled after 15 s.
   - Messages are only ever written into the page as text, never as HTML, and
     nothing the visitor types is stored in the browser. */

(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var btn     = document.getElementById('form-btn');
  var label   = document.getElementById('form-btn-label');
  var arrow   = document.getElementById('form-btn-arrow');
  var spin    = document.getElementById('form-btn-spin');
  var success = document.getElementById('form-success');
  var errBox  = document.getElementById('form-error');
  var charCount = document.getElementById('cf-char-count');

  var ENDPOINT   = 'https://api.web3forms.com/submit';
  var MIN_FILL_MS = 3000;            /* nobody fills this in faster */
  var GAP_MS      = 60000;           /* one send a minute */
  var DAY_LIMIT   = 5;               /* five sends a day */
  var TIMEOUT_MS  = 15000;
  var MAX = { name: 100, email: 254, project: 200, message: 3000 };

  /* ── on the contact page itself the form is already here: "Get in touch" glides down to it ── */
  if (!document.getElementById('pm')) {
    document.querySelectorAll('a[data-project-modal]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var first = document.getElementById('cf-name');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 600);
      });
    });
  }

  /* ── cleaning ── */
  /* control characters, zero-width characters and bidirectional overrides
     (used to hide or disguise text) */
  var INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;
  function clean(v, multiline) {
    v = String(v || '');
    if (v.normalize) v = v.normalize('NFC');
    v = v.replace(/\r\n?/g, '\n').replace(INVISIBLE, '');
    if (multiline) {
      v = v.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n');
    } else {
      v = v.replace(/\s+/g, ' ');
    }
    return v.trim();
  }

  var CODE  = /<\s*\/?\s*(script|iframe|object|embed|style|link|meta|form|input|img|svg|a|body|html)\b|javascript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=\s*["']/i;
  var LINK  = /(https?:\/\/|www\.)\S+/gi;
  var NAME_OK = (function () {
    try { return new RegExp("^[\\p{L}\\p{M}][\\p{L}\\p{M}'\u2019 .\\-]*$", 'u'); }
    catch (e) { return /^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\u2019 .\-]*$/; }
  })();
  var EMAIL_OK = /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;
  var TYPOS = {
    'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gamil.com': 'gmail.com',
    'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yahooo.com': 'yahoo.com',
    'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com',
    'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'outlook.con': 'outlook.com',
    'iclod.com': 'icloud.com', 'icloud.co': 'icloud.com', 'icloud.con': 'icloud.com'
  };

  /* ── one rule set per field; each returns an error message or '' ── */
  var fields = {
    name: {
      el: document.getElementById('cf-name'), err: 'cf-err-name',
      check: function (v) {
        if (v.length < 2) return 'Please enter your name (at least 2 characters).';
        if (v.length > MAX.name) return 'Name must be under 100 characters.';
        if (CODE.test(v) || /[@\/\\<>]|https?:|www\./i.test(v)) return 'Please enter just your name.';
        if (!NAME_OK.test(v)) return 'Please use letters only in your name.';
        return '';
      }
    },
    email: {
      el: document.getElementById('cf-email'), err: 'cf-err-email',
      check: function (v) {
        if (!v) return 'Please enter your email address.';
        if (v.length > MAX.email) return 'Please enter a valid email address.';
        var at = v.lastIndexOf('@');
        if (!EMAIL_OK.test(v) || at > 64) return 'Please enter a valid email address.';
        var domain = v.slice(at + 1).toLowerCase();
        if (TYPOS[domain]) return 'Did you mean ' + v.slice(0, at) + '@' + TYPOS[domain] + '?';
        return '';
      }
    },
    project: {
      el: document.getElementById('cf-project'), err: 'cf-err-project',
      check: function (v) {
        if (v.length > MAX.project) return 'Please keep the project type short.';
        if (CODE.test(v) || LINK.test(v)) { LINK.lastIndex = 0; return 'Please describe the type in words, no links.'; }
        LINK.lastIndex = 0;
        return '';
      }
    },
    message: {
      el: document.getElementById('cf-message'), err: 'cf-err-msg', multiline: true,
      check: function (v) {
        if (v.length < 10) return 'Please describe your project (10+ characters).';
        if (v.length > MAX.message) return 'Message must be under 3,000 characters.';
        if (CODE.test(v)) return 'Please remove HTML or code from the message.';
        if ((v.match(LINK) || []).length > 3) return 'Please include no more than 3 links.';
        if (/(.)\1{14,}/.test(v) || v.split(/\s+/).length < 2) return 'Please write a few words about your project.';
        return '';
      }
    },
    consent: {
      el: document.getElementById('cf-consent'), err: 'cf-err-consent', box: true,
      check: function (v) { return v ? '' : 'Please agree to the Privacy Policy to continue.'; }
    }
  };

  function valueOf(f) { return f.box ? f.el.checked : clean(f.el.value, f.multiline); }

  function show(f, msg) {
    var e = document.getElementById(f.err);
    if (e) { e.textContent = msg; e.style.display = msg ? 'block' : 'none'; }
    f.el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (!f.box) f.el.style.borderColor = msg ? 'var(--field-error)' : 'var(--field-border)';
  }

  function validate(key) {
    var f = fields[key];
    if (!f.el) return '';
    var msg = f.check(valueOf(f));
    show(f, msg);
    return msg;
  }

  /* ── accessible, live feedback: check a field when it is left, re-check while
     it is being fixed ── */
  Object.keys(fields).forEach(function (key) {
    var f = fields[key];
    if (!f.el) return;
    var e = document.getElementById(f.err);
    if (e) { e.setAttribute('aria-live', 'polite'); f.el.setAttribute('aria-describedby', f.err); }
    if (key !== 'project') f.el.setAttribute('aria-required', 'true');
    if (f.box) { f.el.addEventListener('change', function () { validate(key); }); return; }
    f.el.addEventListener('blur', function () { if (f.el.value.trim() || f.el.getAttribute('aria-invalid') === 'true') validate(key); });
    f.el.addEventListener('input', function () { if (f.el.getAttribute('aria-invalid') === 'true') validate(key); });
  });
  if (fields.email.el) {
    fields.email.el.setAttribute('inputmode', 'email');
    fields.email.el.setAttribute('autocapitalize', 'off');
    fields.email.el.setAttribute('spellcheck', 'false');
  }
  if (fields.name.el) fields.name.el.setAttribute('autocapitalize', 'words');

  /* live character counter */
  if (fields.message.el && charCount) {
    fields.message.el.addEventListener('input', function () {
      var len = fields.message.el.value.length;
      charCount.textContent = len + ' / 3000';
      charCount.style.color = len > 2850 ? '#f87171' : len > 2400 ? '#fb923c' : 'var(--counter)';
    });
  }

  /* ── bot signals ── */
  var loadedAt = Date.now(), humanTouched = false;
  ['keydown', 'pointerdown', 'input', 'paste'].forEach(function (t) {
    form.addEventListener(t, function (e) { if (e.isTrusted) humanTouched = true; }, { passive: true });
  });
  function looksLikeBot() {
    var trap = form.querySelector('input[name="botcheck"]');
    var shownAt = +form.dataset.shownAt || loadedAt;          /* the pop-up sets this when it opens */
    return (trap && trap.checked) || !humanTouched || Date.now() - shownAt < MIN_FILL_MS;
  }

  /* ── per-browser send limits (only times are stored, never what was typed) ── */
  function recentSends() {
    var list = [];
    try { list = JSON.parse(localStorage.getItem('snb-sends') || '[]'); } catch (e) {}
    var last = parseInt(localStorage.getItem('snb-last-submit') || '0', 10);
    if (last) list.push(last);
    var dayAgo = Date.now() - 864e5;
    return list.filter(function (t, i, a) { return typeof t === 'number' && t > dayAgo && a.indexOf(t) === i; });
  }
  function noteSend() {
    var list = recentSends(); list.push(Date.now());
    try {
      localStorage.setItem('snb-sends', JSON.stringify(list.slice(-DAY_LIMIT)));
      localStorage.setItem('snb-last-submit', String(Date.now()));
    } catch (e) {}
  }

  function setStatus(el, text) { el.textContent = text; el.style.display = text ? 'block' : 'none'; }
  function busy(on) {
    label.textContent   = on ? 'Sending…' : 'Send Message';
    arrow.style.display = on ? 'none' : 'block';
    spin.style.display  = on ? 'block' : 'none';
    btn.disabled        = on;
    form.setAttribute('aria-busy', on ? 'true' : 'false');
  }
  function done() {
    success.style.display = 'block';
    form.reset();
    Object.keys(fields).forEach(function (k) { if (fields[k].el) show(fields[k], ''); });
    if (charCount) { charCount.textContent = '0 / 3000'; charCount.style.color = 'var(--counter)'; }
    humanTouched = false;
    form.dataset.shownAt = String(Date.now());
    /* the "Start a project" pop-up listens for this to close itself */
    form.dispatchEvent(new CustomEvent('snb:sent'));
  }

  var sending = false;
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (sending) return;
    setStatus(success, ''); setStatus(errBox, '');

    /* validate everything, then take the visitor to the first problem */
    var firstBad = null;
    Object.keys(fields).forEach(function (k) { if (validate(k) && !firstBad) firstBad = fields[k].el; });
    if (firstBad) { firstBad.focus({ preventScroll: false }); return; }

    if (looksLikeBot()) { done(); return; }                  /* quietly drop it */

    var sends = recentSends(), now = Date.now();
    var last = sends.length ? Math.max.apply(null, sends) : 0;
    if (now - last < GAP_MS) {
      setStatus(errBox, 'Please wait ' + Math.ceil((GAP_MS - (now - last)) / 1000) + ' seconds before sending another message.');
      return;
    }
    if (sends.length >= DAY_LIMIT) {
      setStatus(errBox, 'You have sent several messages today. Please email info@starnabula.co.ke instead.');
      return;
    }
    if (navigator.onLine === false) {
      setStatus(errBox, 'You appear to be offline. Check your connection and try again.');
      return;
    }

    /* send only the cleaned values */
    var data = new FormData();
    ['access_key', 'subject', 'from_name'].forEach(function (n) {
      var h = form.querySelector('input[name="' + n + '"]'); if (h) data.append(n, h.value);
    });
    data.append('name', valueOf(fields.name));
    data.append('email', valueOf(fields.email));
    if (fields.project.el && valueOf(fields.project)) data.append('project_type', valueOf(fields.project));
    data.append('message', valueOf(fields.message));
    data.append('botcheck', '');

    sending = true; busy(true);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : 0;
    try {
      var res = await fetch(ENDPOINT, {
        method: 'POST', body: data, headers: { Accept: 'application/json' },
        credentials: 'omit', referrerPolicy: 'strict-origin', signal: ctrl ? ctrl.signal : undefined
      });
      var json = null;
      try { json = await res.json(); } catch (_) {}
      if (res.ok && json && json.success) {
        noteSend();
        done();
      } else if (res.status === 429) {
        setStatus(errBox, 'Too many messages right now. Please try again in a few minutes.');
      } else {
        setStatus(errBox, 'Something went wrong. Please try again or email us at info@starnabula.co.ke.');
      }
    } catch (err) {
      setStatus(errBox, err && err.name === 'AbortError'
        ? 'The server took too long to answer. Please try again.'
        : 'Connection error. Check your internet and try again.');
    } finally {
      clearTimeout(timer);
      sending = false; busy(false);
    }
  });
})();
