/* StarNabula full stop: knocked off by the swinging last letter of a page
   heading, it falls under gravity, bounces (losing energy each time) off the
   intro text and whatever sits below, and rolls to a stop at a resting place
   the page chooses. Used by the portfolio, about and gallery headings.

   Nothing steers the ball while it moves. Before it falls, the path is
   simulated for a range of kick strengths and the one that comes to rest
   on the mark is kept; that path is then played back frame by frame, so
   the motion is pure gravity, bounce and steady rolling friction.

   snbDot({ svg, lead, rest(home, lead), surfaces() }) returns
   { dot, pop, hide, knock, place } */
window.snbDot = function (cfg) {
  const svg = cfg.svg;
  const dot = { x: 0, y: 0, squash: 0, s: 1, spin: 0, state: 'rest', shown: true, needsFit: false };
  const G = 2600;          // gravity, px/s²
  const BOUNCE = 0.52;     // share of vertical speed kept after a bounce
  const SKID = 0.92;       // share of horizontal speed kept after a bounce
  const ROLL = 170;        // rolling friction, px/s²
  const KICK_UP = -340;    // the E flicks it slightly upwards, px/s
  const HZ = 240;          // simulation steps per second
  let radius = 10;         // px, measured at knock time

  /* a small spot on the ball turns as it rolls, so the roll reads as a roll */
  const NS = 'http://www.w3.org/2000/svg';
  const spot = document.createElementNS(NS, 'circle');
  spot.setAttribute('cx', '15'); spot.setAttribute('cy', '70'); spot.setAttribute('r', '2.4');
  spot.setAttribute('class', 'pt-dot-spot');
  svg.appendChild(spot);

  function render() {
    const q = dot.squash;
    svg.style.transform = `translate3d(${dot.x}px,${dot.y}px,0) scale(${dot.s * (1 + q)},${dot.s * (1 - q)})`;
    spot.setAttribute('transform', `rotate(${(dot.spin * 57.2958).toFixed(2)} 15 76)`);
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

  /* one run of the physics from the kick; with record, returns every frame
     as [x, y, squash, spin] and brakes the last roll to stop exactly on target */
  function simulate(vx, surfaces, target, record) {
    const dt = 1 / HZ;
    let x = 0, y = 0, vy = KICK_UP, support = null, squash = 0, spin = 0, brake = ROLL;
    const frames = record ? [] : null;
    for (let i = 0; i < HZ * 12; i++) {
      squash *= Math.exp(-dt * 22);
      if (support && (x < support.x1 || x > support.x2)) support = null;      // rolled off an edge
      if (support) {
        const nv = vx - brake * dt;
        if (nv <= 0) {                                                       // came to rest
          x += vx * vx / (2 * brake);
          if (record) frames.push([x, y, squash, spin + vx * vx / (2 * brake) / radius]);
          return { x, final: support.final, frames };
        }
        x += (vx + nv) / 2 * dt;
        spin += (vx + nv) / 2 * dt / radius;
        vx = nv;
      } else {
        vy += G * dt;
        const nx = x + vx * dt, ny = y + vy * dt;
        const s = vy > 0 && surfaces.find(s => y <= s.y + 0.01 && ny >= s.y && nx >= s.x1 && nx <= s.x2);
        spin += vx * dt / radius;
        if (s) {
          x = nx; y = s.y;
          squash = Math.min(0.3, vy / 2600);
          if (vy > 150) { vy = -vy * BOUNCE; vx *= SKID; }
          else {
            vy = 0; support = s;
            /* final roll: a steady brake that ends exactly on the mark */
            if (record && s.final) {
              const rem = target - x;
              brake = rem > radius * 0.5 ? Math.max(40, vx * vx / (2 * rem)) : Math.max(ROLL, vx * vx / radius);
            }
          }
        } else { x = nx; y = ny; }
        if (y > 4000) return { x, final: false, frames };                   // fell out of view
      }
      if (record) frames.push([x, y, squash, spin]);
    }
    return { x, final: !!(support && support.final), frames };
  }

  function knock() {
    if (dot.state !== 'rest') return;
    const h = home(), lead = leadBox(), rest = cfg.rest(h, lead);
    radius = Math.max(2, h.r);
    const target = rest.x - h.cx;
    if (target < h.r) return;                    // nowhere to roll to: leave it in place
    dot.state = 'flying';
    gsap.killTweensOf(dot);
    dot.s = 1;

    /* surfaces it can land on, as offsets from home: the intro text, the page's extras, then the floor */
    const box = (r, final) => ({ y: r.top - h.bottom, x1: r.left - h.cx, x2: r.right - h.cx, final });
    let surfaces = [box(lead, rest.onLead)];
    if (!rest.onLead) {
      (cfg.surfaces ? cfg.surfaces() : []).forEach(el => surfaces.push(box(el.getBoundingClientRect(), false)));
      surfaces.push({ y: rest.y - h.bottom, x1: -1e5, x2: 1e5, final: true });
    }
    surfaces = surfaces.filter(s => s.y > 1).sort((a, b) => a.y - b.y);

    /* find the kick whose natural path comes to rest on the mark */
    const runs = [];
    for (let v = 60; v <= 900; v += 10) {
      const r = simulate(v, surfaces, target, false);
      if (r.final) runs.push({ v, err: r.x - target });
    }
    let kick = 300;
    if (runs.length) {
      let best = runs.reduce((a, b) => Math.abs(b.err) < Math.abs(a.err) ? b : a);
      kick = best.v;
      for (let i = 1; i < runs.length; i++) {                      // refine where it crosses the mark
        const a = runs[i - 1], b = runs[i];
        if (b.v - a.v > 10.5 || Math.sign(a.err) === Math.sign(b.err)) continue;
        let lo = a.v, hi = b.v;
        for (let k = 0; k < 18; k++) {
          const mid = (lo + hi) / 2, r = simulate(mid, surfaces, target, false);
          if (!r.final) break;
          if (Math.abs(r.x - target) < Math.abs(best.err)) best = { v: mid, err: r.x - target };
          if (Math.sign(r.x - target) === Math.sign(a.err)) lo = mid; else hi = mid;
        }
        kick = best.v;
        break;
      }
    }
    const frames = simulate(kick, surfaces, target, true).frames;
    if (!frames.length) frames.push([dot.x, dot.y, 0, dot.spin]);

    /* play the path back in real time (a frame's timestamp can be a touch earlier than t0) */
    const t0 = performance.now(), last = frames.length - 1;
    (function frame(now) {
      const f = Math.max(0, (now - t0) / 1000 * HZ), i = Math.min(last, Math.floor(f)), k = Math.min(1, f - i);
      const a = frames[i], b = frames[Math.min(last, i + 1)];
      dot.x = a[0] + (b[0] - a[0]) * k;
      dot.y = a[1] + (b[1] - a[1]) * k;
      dot.squash = a[2] + (b[2] - a[2]) * k;
      dot.spin = a[3] + (b[3] - a[3]) * k;
      render();
      if (i >= last) {
        dot.squash = 0; render();
        dot.state = 'settled';
        if (dot.needsFit) { dot.needsFit = false; place(true); }
      } else requestAnimationFrame(frame);
    })(t0);
  }

  /* keep the settled dot in its resting place when the layout or text changes;
     when animated it rolls there, turning as it goes */
  function place(animate) {
    if (dot.state !== 'settled') { if (dot.state === 'flying') dot.needsFit = true; return; }
    const h = home(), rest = cfg.rest(h, leadBox());
    radius = Math.max(2, h.r);
    const to = { x: rest.x - h.cx, y: rest.y - h.bottom };
    gsap.killTweensOf(dot);
    if (animate) {
      let px = dot.x;
      gsap.to(dot, { x: to.x, y: to.y, duration: 0.8, ease: 'power2.out',
        onUpdate() { dot.spin += (dot.x - px) / radius; px = dot.x; render(); } });
    } else { dot.x = to.x; dot.y = to.y; render(); }
  }
  window.addEventListener('resize', () => place(false));

  return { dot, pop, hide, knock, place };
};
