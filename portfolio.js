/* StarNabula portfolio page: category filter (shareable as portfolio?cat=websites),
   project counts, and the same reveal animations as the homepage.
   Shared nav, theme, cursor and card clicks come from common.js. */
/* if GSAP failed to load, show the page without animation */
if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
  document.documentElement.classList.remove('js');
  const nav = document.getElementById('main-nav');
  if (nav) nav.style.opacity = '1';
  throw new Error('GSAP not loaded');
}
gsap.registerPlugin(ScrollTrigger);

(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const grid    = document.getElementById('port-grid');
  const section = document.getElementById('portfolio');
  if (!grid || !section) return;

  const items   = [...grid.querySelectorAll('.pi')];
  const tabs    = [...document.querySelectorAll('.ftab')];
  const countEl = document.getElementById('port-count');
  const emptyEl = document.getElementById('port-empty');
  const cats    = tabs.map(t => t.dataset.f);
  const labelOf = f => {
    const tab = tabs.find(t => t.dataset.f === f);
    return tab ? tab.firstChild.textContent.trim() : '';
  };
  let onCountChange = () => {};   // set by the full-stop animation below
  const inCat = f => items.filter(el => f === 'all' || el.dataset.cat === f);

  /* counts on each tab and in the intro */
  tabs.forEach(t => { t.querySelector('.ftab-count').textContent = inCat(t.dataset.f).length; });
  document.querySelectorAll('.port-stat[data-stat]').forEach(el => {
    el.textContent = inCat(el.dataset.stat).length;
  });

  function show(f, animate) {
    if (!cats.includes(f)) f = 'all';
    tabs.forEach(t => {
      const on = t.dataset.f === f;
      t.classList.toggle('on', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const match = inCat(f);
    items.forEach(el => { el.hidden = !match.includes(el); });
    const n = match.length;
    countEl.textContent = 'Showing ' + n + (n === 1 ? ' project' : ' projects') + (f === 'all' ? '' : ' · ' + labelOf(f));
    emptyEl.hidden = n > 0;
    onCountChange();
    if (animate && !reduceMotion) {
      gsap.fromTo(match,
        { opacity: 0, y: 24, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out', stagger: 0.05, clearProps: 'transform' });
    }
    ScrollTrigger.refresh();
    return f;
  }

  function setUrl(f) {
    const url = new URL(location.href);
    if (f === 'all') url.searchParams.delete('cat'); else url.searchParams.set('cat', f);
    history.replaceState(null, '', url);
  }

  function scrollToGrid() {
    const navH = (document.getElementById('main-nav') || {}).offsetHeight || 0;
    const top = section.getBoundingClientRect().top + window.scrollY - navH - 12;
    if (window.scrollY + 4 < top) window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  tabs.forEach(t => t.addEventListener('click', () => setUrl(show(t.dataset.f, true))));

  /* nav and mobile-menu links to portfolio?cat=… filter in place on this page */
  document.querySelectorAll('a[href^="portfolio"]').forEach(a => {
    a.addEventListener('click', e => {
      const url = new URL(a.href, location.href);
      const page = p => p.replace(/\.html$/, '');   // portfolio and portfolio.html are the same page
      if (page(url.pathname) !== page(location.pathname)) return;
      e.preventDefault();
      if (typeof closeMob === 'function') closeMob();
      const f = show(url.searchParams.get('cat') || 'all', true);
      setUrl(f);
      if (url.searchParams.get('cat')) scrollToGrid(); else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  /* initial state from the address, e.g. portfolio?cat=websites */
  const startCat = new URLSearchParams(location.search).get('cat');
  setUrl(show(startCat || 'all', false));
  if (startCat && cats.includes(startCat)) requestAnimationFrame(scrollToGrid);

  /* reading progress bar */
  gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { scrub: .3, start: 'top top', end: 'bottom bottom' } });

  /* ── ENTRANCE: the same sequence as the homepage hero ──
     nav flows in, "What we" slides up, CREATE is traced letter by letter,
     the last E swings like the homepage A, then labels and text follow */
  const intro  = document.getElementById('portfolio-intro');
  const bar    = section.querySelector('.port-bar');
  const swingE = document.getElementById('pt-e');
  const svgs   = [...document.querySelectorAll('#portfolio-intro .pt-svg')];

  /* size each SVG to its text once Inter has loaded (it loads async) */
  function fitWords() {
    svgs.forEach(svg => {
      const text = svg.querySelector('text');
      if (!text) return;
      const bb = text.getBBox();
      if (bb.width) svg.setAttribute('viewBox', `${bb.x.toFixed(2)} 0 ${bb.width.toFixed(2)} 100`);
    });
  }
  function interReady() {
    const sheetIn = () => [...document.styleSheets].some(s => (s.href || '').includes('fonts.googleapis'));
    const waitSheet = new Promise(res => {
      if (sheetIn()) return res();
      const iv = setInterval(() => { if (sheetIn()) { clearInterval(iv); res(); } }, 40);
    });
    const loaded = waitSheet.then(() => document.fonts.load('900 100px Inter'));
    return Promise.race([loaded, new Promise(res => setTimeout(res, 1000))]);
  }
  document.fonts && document.fonts.addEventListener('loadingdone', fitWords);

  function navIn() {
    const navLogo    = document.querySelector('#main-nav > a');
    const navLinks   = document.querySelectorAll('#main-nav .hidden.md\\:flex > *');
    const navActions = document.querySelector('#main-nav > div');
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to('#main-nav',    { opacity: 1, duration: .01 })
      .fromTo(navLogo,    { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: .65 }, 0)
      .fromTo(navLinks,   { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: .55, stagger: .07 }, .1)
      .fromTo(navActions, { opacity: 0, x: 18 },  { opacity: 1, x: 0, duration: .65 }, .1);
  }

  /* pen speed matches the homepage (path units per second); lengths are the
     approximate outline length of each Inter Black letter at 100 units */
  const LETTER_LEN = { C: 360, R: 430, E: 420, A: 400, T: 300 };
  function drawLetters() {
    const letters = [...document.querySelectorAll('#pt-word tspan, #pt-e text')];
    const tl = gsap.timeline({ onComplete() { gsap.set(letters, { clearProps: 'strokeDasharray,strokeDashoffset' }); } });
    letters.forEach(el => {
      const scale = el.ownerSVGElement.getBoundingClientRect().height / 100;
      const len   = LETTER_LEN[el.textContent.trim()] || 400;
      /* browsers differ on whether text dashes are in screen px or SVG units:
         size the dash to cover the letter either way */
      const dash  = len * Math.max(scale, 1) * 1.2 + 2;
      gsap.set(el, { strokeDasharray: dash + ' ' + (dash + 2), strokeDashoffset: dash + 1 });
      tl.to(el, { strokeDashoffset: 0, duration: len / 1100, ease: 'none' });
    });
    return tl;
  }

  /* ── THE E ── swings like the homepage A; every press restarts the swing */
  function idleE() {
    gsap.killTweensOf(swingE);
    gsap.timeline()
      .to(swingE, { rotation: -1.5, duration: 1.8, ease: 'sine.inOut' })
      .to(swingE, { rotation:  1.5, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }
  /* positive rotation swings the bottom left, negative swings it right (towards the dot) */
  function swing(first) {
    gsap.killTweensOf(swingE);
    const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' }, onComplete: idleE });
    if (first) {
      /* first swing goes right, knocks the full stop off, then rebounds */
      tl.to(swingE, { rotation: -22, duration: 0.4, ease: 'power2.out' })
        .add(knockDot, 0.13);
    } else {
      tl.to(swingE, { rotation: 22, duration: 0.38, ease: 'power2.out' });
    }
    tl.to(swingE, { rotation: first ? 15 : -15, duration: 1.0  })
      .to(swingE, { rotation: first ? -11 : 11, duration: 1.05 })
      .to(swingE, { rotation: first ? 7 : -7,   duration: 1.1  })
      .to(swingE, { rotation: first ? -5 : 5,   duration: 1.15 })
      .to(swingE, { rotation: first ? 3 : -3,   duration: 1.25 })
      .to(swingE, { rotation: first ? -1 : 1,   duration: 1.4  })
      .to(swingE, { rotation: 0, duration: 1.6, ease: 'power1.out' });
  }
  if (swingE) swingE.addEventListener('pointerdown', () => swing(dot.state === 'rest' && dot.shown));

  /* ── THE FULL STOP ──
     knocked off by the E, it falls under gravity, bounces (losing energy
     each time) off the intro text, drops to the filter bar and rolls to a
     stop beside the project count. On phones it settles on the intro text. */
  const dotSvg = document.getElementById('pt-dot');
  const dot = { x: 0, y: 0, squash: 0, s: 1, state: 'rest', shown: true, needsFit: false };
  const G = 2600;          // gravity, px/s²
  const BOUNCE = 0.52;     // share of speed kept after a bounce
  const ROLL = 140;        // rolling friction, px/s²

  function renderDot() {
    const q = dot.squash;
    dotSvg.style.transform = `translate(${dot.x}px,${dot.y}px) scale(${dot.s * (1 + q)},${dot.s * (1 - q)})`;
  }
  /* where the dot sits with no transform: centre x, bottom y, radius (viewBox 0 0 30 100, circle r 10.5 at 15,76) */
  function dotHome() {
    const t = dotSvg.style.transform;
    dotSvg.style.transform = 'none';
    const r = dotSvg.getBoundingClientRect();
    dotSvg.style.transform = t;
    return { cx: r.left + r.width * 0.5, bottom: r.top + r.height * 0.865, r: r.height * 0.105 };
  }
  /* resting place, in viewport px: beside the count when it shares the tab row, else on the intro text */
  function dotRest(h) {
    const b = bar.getBoundingClientRect(), c = countEl.getBoundingClientRect();
    const lead = leadBox();
    if (c.top < b.top + b.height / 2 && c.left > lead.right)
      return { x: c.left - 14 - h.r, y: b.bottom, wall: c.left - h.r - 2, onLead: false };
    return { x: lead.right - h.r * 3, y: lead.top, wall: lead.right - h.r, onLead: true };
  }
  /* the intro paragraph's box starts above its letters: land on the letters */
  function leadBox() {
    const el = document.getElementById('pt-lead'), r = el.getBoundingClientRect();
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.6;
    const top = r.top + (lh - fs) / 2 + fs * 0.22;
    return { top, left: r.left, right: r.right };
  }
  function popDot() {
    dot.shown = true;
    gsap.fromTo(dot, { s: 0 }, { s: 1, duration: 0.5, ease: 'back.out(3)', onUpdate: renderDot });
  }

  function knockDot() {
    if (dot.state !== 'rest') return;
    dot.state = 'flying';
    gsap.killTweensOf(dot);
    dot.s = 1;
    const h = dotHome(), rest = dotRest(h);
    const lead = leadBox();
    /* surfaces it can land on, as offsets from home: tops of the intro text, stats and tabs, then the floor */
    const box = (r, final) => ({ y: r.top - h.bottom, x1: r.left - h.cx, x2: r.right - h.cx, final });
    let surfaces = [box(lead, rest.onLead)];
    if (!rest.onLead) {
      document.querySelectorAll('#portfolio-intro .port-stat, .port-bar .ftab').forEach(el => surfaces.push(box(el.getBoundingClientRect(), false)));
      surfaces.push({ y: rest.y - h.bottom, x1: -1e5, x2: 1e5, final: true });
    }
    surfaces = surfaces.filter(s => s.y > 1).sort((a, b) => a.y - b.y);
    const target = rest.x - h.cx;
    const wall = Math.min(rest.wall, window.innerWidth - h.r - 4) - h.cx;

    /* kick: aim the first landing near the right end of the intro text */
    let vy = -340;
    const dy = lead.top - h.bottom;
    const tLand = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(dy, 1))) / G;
    const aim = rest.onLead ? (target + 0) / 2 : lead.right - h.r * 2.5 - h.cx;
    let vx = Math.min(700, Math.max(140, aim / tLand));
    let x = 0, y = 0, support = null, last = performance.now(), age = 0;

    function settle() {
      dot.x = target; dot.y = rest.y - h.bottom; dot.squash = 0;
      dot.state = 'settled';
      renderDot();
      if (dot.needsFit) { dot.needsFit = false; placeDot(true); }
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
      if (x > wall) { x = wall; vx = -Math.abs(vx) * 0.45; }              // bounced off the count text
      return y > 4000;                                                       // fell out of view: give up
    }
    (function frame(now) {
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let done = false;
      while (dt > 0 && !done) { const d = Math.min(dt, 1 / 240); done = step(d); dt -= d; }
      dot.x = x; dot.y = y; renderDot();
      if (done || age > 9) settle(); else requestAnimationFrame(frame);
    })(last);
  }

  /* keep the settled dot beside the count when the layout or count text changes */
  function placeDot(animate) {
    if (dot.state !== 'settled') { if (dot.state === 'flying') dot.needsFit = true; return; }
    const h = dotHome(), rest = dotRest(h);
    const to = { x: rest.x - h.cx, y: rest.y - h.bottom };
    gsap.killTweensOf(dot);
    if (animate) gsap.to(dot, { x: to.x, y: to.y, duration: 0.7, ease: 'power2.out', onUpdate: renderDot });
    else { dot.x = to.x; dot.y = to.y; renderDot(); }
  }
  onCountChange = () => requestAnimationFrame(() => placeDot(true));
  window.addEventListener('resize', () => placeDot(false));

  function countUp() {
    document.querySelectorAll('.port-stat[data-stat]').forEach(el => {
      const n = { v: 0 }, end = +el.textContent;
      gsap.to(n, { v: end, duration: 1.4, ease: 'power2.out', onUpdate() { el.textContent = Math.round(n.v); } });
    });
  }

  if (reduceMotion) gsap.set('#main-nav', { opacity: 1 }); else navIn();
  interReady().then(() => {
    fitWords();
    if (reduceMotion) { gsap.set([intro, bar], { opacity: 1 }); return; }
    gsap.set(swingE, { rotation: 0 });
    dot.shown = false; dot.s = 0; renderDot();

    /* background star: turns in as the page opens, sways slowly, and drifts
       with the mouse and the scroll like the homepage hero background */
    const starWrap = document.querySelector('.pt-star-wrap');
    if (starWrap) {
      gsap.fromTo('.pt-bg', { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'power2.out' });
      gsap.fromTo(starWrap, { scale: .8, rotation: -20, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 2.2, ease: 'power3.out', delay: .2 });
      gsap.to('.pt-star', { rotation: -7, duration: 9, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 2.4 });
      gsap.to(starWrap, { yPercent: 16, ease: 'none', scrollTrigger: { trigger: intro, start: 'top top', end: 'bottom top', scrub: 1.2 } });
      document.addEventListener('mousemove', e => {
        const dx = (e.clientX / innerWidth - .5) * -26, dy = (e.clientY / innerHeight - .5) * -18;
        gsap.to(starWrap, { x: dx, y: dy, duration: 1.4, ease: 'power1.out', overwrite: 'auto' });
      });
    }

    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .set([intro, bar], { opacity: 1 })
      .fromTo('#pt1', { y: '110%' }, { y: '0%', duration: 1.1, ease: 'power3.out' })
      .add('draw', '-=.7')
      .add(drawLetters(), 'draw')
      .add(popDot, '>')
      .add(() => swing(dot.state === 'rest'), '>+0.5')
      .fromTo('#portfolio-intro .idx, #portfolio-intro .port-stat', { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: .08, duration: .8 }, 'draw+=0.75')
      .add(countUp, 'draw+=0.9')
      .fromTo('#pt-lead', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut', clearProps: 'clipPath' }, 'draw+=1.25')
      .fromTo('.port-bar .ftab, #port-count', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .55, stagger: .06, ease: 'power3.out', clearProps: 'transform' }, 'draw+=1.4');
  });

  if (reduceMotion) return;

  /* call-to-action reveals */
  gsap.utils.toArray('.r-up').forEach(el => gsap.fromTo(el,
    { opacity: 0, y: 36 },
    { opacity: 1, y: 0, duration: .85, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', toggleActions: 'play none none none' } }));

  /* split-curtain reveal on each card, as on the homepage */
  items.forEach(item => {
    const wrap = item.querySelector('.zoom-wrap');
    if (!wrap) return;
    wrap.style.position = 'relative';
    const half = left => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;top:0;left:${left};width:50%;height:100%;background:var(--bg);z-index:4;pointer-events:none;`;
      wrap.appendChild(d);
      return d;
    };
    const cl = half('0'), cr = half('50%');
    gsap.timeline({ scrollTrigger: { trigger: wrap, start: 'top 92%', toggleActions: 'play none none none' } })
      .to(cl, { yPercent: 100,  duration: 1.2, ease: 'power3.inOut' }, 0)
      .to(cr, { yPercent: -100, duration: 1.2, ease: 'power3.inOut' }, 0)
      .add(() => { cl.remove(); cr.remove(); });
  });
})();
