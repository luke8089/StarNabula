/* StarNabula full stop: knocked off by the swinging last letter of a page
   heading, it falls under gravity, bounces (losing energy each time) off the
   intro text and whatever sits below, and rolls to a stop at a resting place
   the page chooses. Used by the portfolio, about and gallery headings.

   snbDot({ svg, lead, rest(home, lead), surfaces() }) returns
   { dot, pop, hide, knock, place } */
window.snbDot = function (cfg) {
  const svg = cfg.svg;
  const dot = { x: 0, y: 0, squash: 0, s: 1, state: 'rest', shown: true, needsFit: false };
  const G = 2600;          // gravity, px/s²
  const BOUNCE = 0.52;     // share of speed kept after a bounce
  const ROLL = 140;        // rolling friction, px/s²

  function render() {
    const q = dot.squash;
    svg.style.transform = `translate(${dot.x}px,${dot.y}px) scale(${dot.s * (1 + q)},${dot.s * (1 - q)})`;
  }
  /* where the dot sits with no transform: centre x, bottom y, radius (viewBox 0 0 30 100, circle r 10.5 at 15,76) */
  function home() {
    const t = svg.style.transform;
    svg.style.transform = 'none';
    const r = svg.getBoundingClientRect();
    svg.style.transform = t;
    return { cx: r.left + r.width * 0.5, bottom: r.top + r.height * 0.865, r: r.height * 0.105 };
  }
  /* the intro paragraph's box starts above its letters: land on the letters */
  function leadBox() {
    const r = cfg.lead.getBoundingClientRect();
    const cs = getComputedStyle(cfg.lead), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.6;
    return { top: r.top + (lh - fs) / 2 + fs * 0.22, bottom: r.bottom, left: r.left, right: r.right };
  }
  function hide() { dot.shown = false; dot.s = 0; render(); }
  function pop() {
    dot.shown = true;
    gsap.fromTo(dot, { s: 0 }, { s: 1, duration: 0.5, ease: 'back.out(3)', onUpdate: render });
  }

  function knock() {
    if (dot.state !== 'rest') return;
    dot.state = 'flying';
    gsap.killTweensOf(dot);
    dot.s = 1;
    const h = home(), lead = leadBox(), rest = cfg.rest(h, lead);
    /* surfaces it can land on, as offsets from home: the intro text, the page's extras, then the floor */
    const box = (r, final) => ({ y: r.top - h.bottom, x1: r.left - h.cx, x2: r.right - h.cx, final });
    let surfaces = [box(lead, rest.onLead)];
    if (!rest.onLead) {
      (cfg.surfaces ? cfg.surfaces() : []).forEach(el => surfaces.push(box(el.getBoundingClientRect(), false)));
      surfaces.push({ y: rest.y - h.bottom, x1: -1e5, x2: 1e5, final: true });
    }
    surfaces = surfaces.filter(s => s.y > 1).sort((a, b) => a.y - b.y);
    const target = rest.x - h.cx;
    const wall = Math.min(rest.wall, window.innerWidth - h.r - 4) - h.cx;

    /* kick: aim the first landing near the right end of the intro text */
    let vy = -340;
    const dy = lead.top - h.bottom;
    const tLand = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(dy, 1))) / G;
    const aim = rest.onLead ? target / 2 : lead.right - h.r * 2.5 - h.cx;
    let vx = Math.min(700, Math.max(140, aim / tLand));
    let x = 0, y = 0, support = null, last = performance.now(), age = 0;

    function settle() {
      dot.x = target; dot.y = rest.y - h.bottom; dot.squash = 0;
      dot.state = 'settled';
      render();
      if (dot.needsFit) { dot.needsFit = false; place(true); }
    }
    function land(s, speed) {
      dot.squash = Math.min(0.32, speed / 2600);
      if (speed > 150) {
        vy = -speed * BOUNCE;
        vx *= 0.9;
        if (s.final) {                       // keep the remaining hops short of the resting place
          const air = 2 * -vy / G, rem = target - x;
          if (rem > 0) vx = Math.min(vx, rem * 0.42 / air);
        }
      } else { vy = 0; support = s; }
    }
    function step(dt) {
      age += dt;
      dot.squash *= Math.exp(-dt * 22);
      if (support) {
        if (x < support.x1 || x > support.x2) { support = null; }        // rolled off the edge
        else if (support.final) {
          const rem = target - x;
          if (Math.abs(rem) < 0.6 && Math.abs(vx) < 25) return true;
          if (Math.sign(vx) !== Math.sign(rem) || Math.abs(vx) < 6) vx = Math.sign(rem) * Math.min(70, Math.sqrt(2 * 400 * Math.abs(rem)));
          else vx = Math.sign(vx) * Math.min(Math.abs(vx) - ROLL * dt, Math.sqrt(2 * 900 * Math.abs(rem)));
          x += vx * dt;
          return false;
        } else {
          vx = Math.max(0, vx - ROLL * 0.5 * dt);
          if (vx < 30) vx = 30;                                            // keep rolling towards the edge
          x += vx * dt;
          return false;
        }
      }
      vy += G * dt;
      const nx = x + vx * dt, ny = y + vy * dt;
      if (vy > 0) {
        const s = surfaces.find(s => y <= s.y + 0.01 && ny >= s.y && nx >= s.x1 && nx <= s.x2);
        if (s) { x = nx; y = s.y; land(s, vy); return false; }
      }
      x = nx; y = ny;
      if (x > wall) { x = wall; vx = -Math.abs(vx) * 0.45; }              // bounced off whatever it rests beside
      return y > 4000;                                                       // fell out of view: give up
    }
    (function frame(now) {
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let done = false;
      while (dt > 0 && !done) { const d = Math.min(dt, 1 / 240); done = step(d); dt -= d; }
      dot.x = x; dot.y = y; render();
      if (done || age > 9) settle(); else requestAnimationFrame(frame);
    })(last);
  }

  /* keep the settled dot in its resting place when the layout or text changes */
  function place(animate) {
    if (dot.state !== 'settled') { if (dot.state === 'flying') dot.needsFit = true; return; }
    const h = home(), rest = cfg.rest(h, leadBox());
    const to = { x: rest.x - h.cx, y: rest.y - h.bottom };
    gsap.killTweensOf(dot);
    if (animate) gsap.to(dot, { x: to.x, y: to.y, duration: 0.7, ease: 'power2.out', onUpdate: render });
    else { dot.x = to.x; dot.y = to.y; render(); }
  }
  window.addEventListener('resize', () => place(false));

  return { dot, pop, hide, knock, place };
};
