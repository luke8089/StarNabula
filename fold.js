/* StarNabula "blanket" fold, shared by the pop-ups (project-modal.js, guard.js).
   A sheet unfolds from its top-left corner to its bottom-right: its blue back
   opens out first, then turns over to show the front, until it lies flat.
   Folding plays the same motion backwards.

   var f = snbFold({ stage, panel, flap, items });
     stage  element that sets the sheet's size
     panel  the sheet's front (clipped to the part that is open)
     flap   an element over the panel, painted as the blue back
     items  optional elements that fade in as the front turns over
   f.unfold(ms, done[, fromHere])  f.fold(ms, done)  f.measure()  f.redraw() */
(function () {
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
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  window.snbFold = function (o) {
    var items = o.items || [];
    var W = 0, H = 0, s = 0, run = 0;

    /* draw the sheet with its fold line at x + y = s (px from the top-left corner).
       The part past the fold is turned back over the open part; its mirror image
       across the fold is the blue back you see. */
    function draw() {
      var box = [[0, 0], [W, 0], [W, H], [0, H]];
      var open = clip(box, 1, 1, s);
      var back = clip(clip(open, -1, 0, H - s), 0, -1, W - s);
      o.panel.style.clipPath = o.panel.style.webkitClipPath = s >= W + H ? 'none' : poly(open);
      o.flap.style.clipPath = o.flap.style.webkitClipPath = poly(back);
      var c = W + H ? s / (W + H) * 100 : 0;            /* the fold, along the 135deg gradient */
      o.flap.style.background =
        'linear-gradient(135deg, var(--pm-back-1) ' + Math.max(0, c - 70).toFixed(2) + '%, var(--pm-back-2) ' +
        Math.max(0, c - 22).toFixed(2) + '%, var(--pm-back-3) ' + Math.max(0, c - 4).toFixed(2) + '%, var(--pm-crease) ' +
        c.toFixed(2) + '%, var(--pm-crease) 100%)';
      var shown = (s - Math.min(W, H) * 0.9) / (W + H - Math.min(W, H) * 0.9);
      for (var i = 0; i < items.length; i++) {
        var k = Math.max(0, Math.min(1, shown * 1.6 - i * 0.07));
        items[i].style.opacity = k;
        items[i].style.transform = 'translateY(' + ((1 - k) * 10).toFixed(1) + 'px)';
      }
    }
    function animate(to, ms, done) {
      var id = ++run, from = s, t0 = performance.now();
      if (reduce.matches) ms = 1;
      (function step(now) {
        if (id !== run) return;
        var t = Math.min(1, Math.max(0, (now - t0) / ms));
        s = from + (to() - from) * ease(t);
        draw();
        if (t < 1) requestAnimationFrame(step); else if (done) done();
      })(t0);
    }
    function measure() {
      var full = W + H > 0 && s >= W + H - 0.5;
      var r = o.stage.getBoundingClientRect();
      W = r.width; H = r.height;
      if (full) s = W + H;
    }
    return {
      measure: measure,
      redraw: function () { measure(); draw(); },
      unfold: function (ms, done, fromHere) { measure(); if (!fromHere) s = 0; draw(); animate(function () { return W + H; }, ms, done); },
      fold: function (ms, done) { measure(); animate(function () { return 0; }, ms, done); },
      isFlat: function () { return W + H > 0 && s >= W + H - 0.5; }
    };
  };
})();
