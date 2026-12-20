/* StarNabula inner pages (about, gallery, contact): the same entrance as the
   homepage hero and the portfolio page, scroll reveals, image curtains and the
   gallery lightbox. Shared nav, theme, cursor and menu come from common.js. */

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
  const intro  = document.querySelector('.page-intro');
  const swingE = document.getElementById('pt-e');
  const dotSvg = document.getElementById('pt-dot');
  const ng     = document.getElementById('contact-ng');
  const svgs   = [...document.querySelectorAll('.page-intro .pt-svg')];

  /* ── HEADING HELPERS ── */
  function fitWords() {
    svgs.forEach(svg => {
      const text = svg.querySelector('text');
      if (!text) return;
      const bb = text.getBBox();
      if (bb.width) svg.setAttribute('viewBox', `${bb.x.toFixed(2)} 0 ${bb.width.toFixed(2)} 100`);
    });
  }
  /* Inter loads async: wait for it (max 1s) so the outline has the right shape */
  function interReady() {
    const sheetIn = () => [...document.styleSheets].some(s => (s.href || '').includes('fonts.googleapis'));
    const waitSheet = new Promise(res => {
      if (sheetIn()) return res();
      const iv = setInterval(() => { if (sheetIn()) { clearInterval(iv); res(); } }, 40);
    });
    const loaded = waitSheet.then(() => document.fonts.load('900 100px Inter'));
    return Promise.race([loaded, new Promise(res => setTimeout(res, 1000))]);
  }
  if (svgs.length && document.fonts) document.fonts.addEventListener('loadingdone', fitWords);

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

  /* trace each letter's outline at the homepage pen speed; the outline length
     is estimated from the letter's width (cap height is 73 units) */
  function drawLetters() {
    const letters = [...document.querySelectorAll('#pt-word tspan, #pt-e text')].filter(el => el.textContent.trim());
    const tl = gsap.timeline({ onComplete() { gsap.set(letters, { clearProps: 'strokeDasharray,strokeDashoffset' }); } });
    letters.forEach(el => {
      const scale = el.ownerSVGElement.getBoundingClientRect().height / 100;
      const len   = 2 * ((el.getComputedTextLength ? el.getComputedTextLength() : 60) + 73);
      const dash  = len * 1.35 * Math.max(scale, 1) + 2;
      gsap.set(el, { strokeDasharray: dash + ' ' + (dash + 2), strokeDashoffset: dash + 1 });
      tl.to(el, { strokeDashoffset: 0, duration: len / 1100, ease: 'none' });
    });
    return tl;
  }

  /* the last letter swings like the homepage A; every press restarts it */
  function idleE() {
    gsap.killTweensOf(swingE);
    gsap.timeline()
      .to(swingE, { rotation: -1.5, duration: 1.8, ease: 'sine.inOut' })
      .to(swingE, { rotation:  1.5, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }
  /* positive rotation swings the bottom left, negative swings it right (towards the dot);
     the first swing goes right and knocks the full stop off */
  function swing(first) {
    gsap.killTweensOf(swingE);
    const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' }, onComplete: idleE });
    if (first) tl.to(swingE, { rotation: -22, duration: 0.4, ease: 'power2.out' }).add(() => dotCtl && dotCtl.knock(), 0.13);
    else tl.to(swingE, { rotation: 22, duration: 0.38, ease: 'power2.out' });
    const k = first ? -1 : 1;
    tl.to(swingE, { rotation: -15 * k, duration: 1.0  })
      .to(swingE, { rotation:  11 * k, duration: 1.05 })
      .to(swingE, { rotation:  -7 * k, duration: 1.1  })
      .to(swingE, { rotation:   5 * k, duration: 1.15 })
      .to(swingE, { rotation:  -3 * k, duration: 1.25 })
      .to(swingE, { rotation:   1 * k, duration: 1.4  })
      .to(swingE, { rotation:   0, duration: 1.6, ease: 'power1.out' });
  }
  const dotReady = () => dotCtl && dotCtl.dot.state === 'rest' && dotCtl.dot.shown;
  if (swingE) swingE.addEventListener('pointerdown', () => swing(dotReady()));

  /* the full stop (physics in dot.js): knocked off by the swing, it bounces off
     the intro text and rolls to a stop beside the numbers; on phones, where the
     numbers sit below the text, it settles on the intro text */
  const leadEl = document.getElementById('pt-lead');
  const dotCtl = (dotSvg && leadEl && window.snbDot) ? window.snbDot({
    svg: dotSvg,
    lead: leadEl,
    rest(h, lead) {
      const stats = [...document.querySelectorAll('.page-intro .port-stat')].map(el => el.parentElement.getBoundingClientRect());
      if (stats.length && stats[0].left > lead.right && stats[0].top < lead.bottom) {
        const floor = Math.max(...stats.map(r => r.bottom));
        return { x: stats[0].left - 16 - h.r, y: floor, wall: stats[0].left - h.r - 2, onLead: false };
      }
      return { x: lead.right - h.r * 3, y: lead.top, wall: lead.right - h.r, onLead: true };
    },
    surfaces: () => document.querySelectorAll('.page-intro .port-stat')
  }) : null;

  /* contact: the NG of "something" breaks off and hangs, as on the old homepage section */
  function idleNg() {
    gsap.killTweensOf(ng);
    gsap.timeline()
      .to(ng, { rotation: 88.5, duration: 1.8, ease: 'sine.inOut' })
      .to(ng, { rotation: 91.5, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }
  function breakNg(first) {
    gsap.killTweensOf(ng);
    gsap.timeline({ defaults: { ease: 'sine.inOut' }, onComplete: idleNg })
      .to(ng, { rotation: first ? 125 : 118, duration: first ? 0.7 : 0.38, ease: first ? 'power2.in' : 'power2.out' })
      .to(ng, { rotation:  62, duration: 1.0  })
      .to(ng, { rotation: 108, duration: 1.05 })
      .to(ng, { rotation:  76, duration: 1.1  })
      .to(ng, { rotation:  98, duration: 1.15 })
      .to(ng, { rotation:  84, duration: 1.2  })
      .to(ng, { rotation:  93, duration: 1.3  })
      .to(ng, { rotation:  90, duration: 1.6, ease: 'power1.out' });
  }
  if (ng) ng.addEventListener('pointerdown', () => breakNg(false));

  function countUp() {
    document.querySelectorAll('.page-intro [data-count]').forEach(el => {
      const n = { v: 0 }, end = +el.dataset.count;
      gsap.to(n, { v: end, duration: 1.4, ease: 'power2.out', onUpdate() { el.textContent = Math.round(n.v); } });
    });
  }

  /* ── GALLERY LIGHTBOX ── */
  const shots = [...document.querySelectorAll('[data-lightbox]')];
  if (shots.length) {
    const box = document.createElement('div');
    box.className = 'lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML =
      '<span class="lb-count"></span>' +
      '<figure><img alt="" /><figcaption></figcaption></figure>' +
      '<button type="button" class="lb-close" aria-label="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
      '<button type="button" class="lb-prev" aria-label="Previous photo"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg></button>' +
      '<button type="button" class="lb-next" aria-label="Next photo"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg></button>';
    document.body.appendChild(box);
    const img = box.querySelector('img'), cap = box.querySelector('figcaption'), count = box.querySelector('.lb-count');
    let at = 0, opener = null;

    function showShot(i) {
      at = (i + shots.length) % shots.length;
      const src = shots[at].querySelector('img');
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      cap.textContent = src.alt;
      count.textContent = (at + 1) + ' / ' + shots.length;
      if (!reduceMotion) gsap.fromTo(img, { opacity: 0, scale: .96 }, { opacity: 1, scale: 1, duration: .4, ease: 'power3.out' });
    }
    function open(i) {
      opener = document.activeElement;
      showShot(i);
      box.classList.add('open');
      document.body.style.overflow = 'hidden';
      box.querySelector('.lb-close').focus();
    }
    function close() {
      box.classList.remove('open');
      document.body.style.overflow = '';
      if (opener) opener.focus();
    }
    shots.forEach((el, i) => {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', 'View photo: ' + el.querySelector('img').alt);
      el.addEventListener('click', () => open(i));
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
    });
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', () => showShot(at - 1));
    box.querySelector('.lb-next').addEventListener('click', () => showShot(at + 1));
    box.addEventListener('click', e => { if (e.target === box) close(); });
    document.addEventListener('keydown', e => {
      if (!box.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') showShot(at - 1);
      if (e.key === 'ArrowRight') showShot(at + 1);
    });
    /* swipe on phones */
    let x0 = null;
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) showShot(at + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ── ENTRANCE ── */
  gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { scrub: .3, start: 'top top', end: 'bottom bottom' } });

  if (reduceMotion) {
    gsap.set(['#main-nav', intro], { opacity: 1 });
    if (ng) gsap.set(ng, { rotation: 90 });
    interReady().then(fitWords);
    return;
  }

  navIn();
  interReady().then(() => {
    fitWords();
    if (dotCtl) dotCtl.hide();

    /* background star, as on the portfolio page */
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

    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      .set(intro, { opacity: 1 })
      .fromTo('.page-intro .pt-line', { y: '110%' }, { y: '0%', duration: 1.1, ease: 'power3.out', stagger: .14 })
      .add('draw', '-=.75');

    if (document.getElementById('pt-word')) {
      tl.add(drawLetters(), 'draw')
        .add(() => { if (dotCtl) dotCtl.pop(); }, '>')
        .add(() => swing(dotReady()), '>+0.5');
    }
    if (ng) {
      tl.fromTo('.contact-title .ct-outline', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut', clearProps: 'clipPath' }, 'draw')
        .add(() => breakNg(true), '>+0.1');
    }
    tl.fromTo('.page-intro .idx, .page-intro .port-stat', { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: .08, duration: .8 }, 'draw+=0.6')
      .add(countUp, 'draw+=0.8')
      .fromTo('#pt-lead', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut', clearProps: 'clipPath' }, 'draw+=1.1');
  });

  /* ── SCROLL REVEALS ── */
  gsap.utils.toArray('.r-up').forEach(el => gsap.fromTo(el,
    { opacity: 0, y: 40 },
    { opacity: 1, y: 0, duration: .85, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } }));
  gsap.utils.toArray('.r-left').forEach(el => gsap.fromTo(el,
    { opacity: 0, x: -36 },
    { opacity: 1, x: 0, duration: .75, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } }));
  gsap.utils.toArray('.r-right').forEach(el => gsap.fromTo(el,
    { opacity: 0, x: 36 },
    { opacity: 1, x: 0, duration: .75, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } }));

  /* about photo: split curtains already in the markup */
  if (document.getElementById('about-img')) {
    gsap.timeline({ scrollTrigger: { trigger: '#about-img', start: 'top 82%', toggleActions: 'play none none none' } })
      .to('#about-img .img-curtain-l', { yPercent: 100,  duration: 1.35, ease: 'power3.inOut' }, 0)
      .to('#about-img .img-curtain-r', { yPercent: -100, duration: 1.35, ease: 'power3.inOut' }, 0);
  }
  /* about heading unfolds left to right */
  if (document.getElementById('about-heading')) {
    gsap.fromTo('#about-heading',
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0% 0 0)', duration: 2.2, ease: 'power2.inOut',
        scrollTrigger: { trigger: '#about-heading', start: 'top 85%', toggleActions: 'play none none none' } });
  }
  /* gallery tiles: split-curtain reveal, as on the homepage */
  document.querySelectorAll('.gallery-item').forEach(tile => {
    tile.style.position = 'relative';
    const half = left => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;top:0;left:${left};width:50%;height:100%;background:var(--bg);z-index:4;pointer-events:none;`;
      tile.appendChild(d);
      return d;
    };
    const cl = half('0'), cr = half('50%');
    gsap.timeline({ scrollTrigger: { trigger: tile, start: 'top 90%', toggleActions: 'play none none none' } })
      .to(cl, { yPercent: 100,  duration: 1.25, ease: 'power3.inOut' }, 0)
      .to(cr, { yPercent: -100, duration: 1.25, ease: 'power3.inOut' }, 0)
      .add(() => { cl.remove(); cr.remove(); });
  });
})();
