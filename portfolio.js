/* StarNabula portfolio page: category filter (shareable as portfolio?cat=websites),
   project counts, and the same reveal animations as the homepage.
   Shared nav, theme, cursor and card clicks come from common.js. */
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

  if (reduceMotion) return;

  /* intro and call-to-action reveals */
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
