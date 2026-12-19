/* StarNabula shared behaviour: used by every page that has the main nav
   (index.html, portfolio.html). Page-specific code lives in main.js and portfolio.js. */

/* ── THEME TOGGLE ── */
(function() {
  const btn = document.getElementById('theme-btn');
  const html = document.documentElement;
  btn.addEventListener('click', () => {
    const isLight = html.getAttribute('data-theme') === 'light';
    if (isLight) {
      html.removeAttribute('data-theme');
      localStorage.setItem('snb-theme', 'dark');
    } else {
      html.setAttribute('data-theme', 'light');
      localStorage.setItem('snb-theme', 'light');
    }
    /* keep the mobile browser toolbar in step with the page */
    const bar = html.getAttribute('data-theme') === 'light' ? '#ebe8e1' : '#080809';
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.content = bar; });
  });
})();

/* ── NAV BACKDROP ── gives the fixed nav a solid bar once the page scrolls,
   so its links never sit on top of the content underneath */
(function() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;
  const update = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
  update();
  window.addEventListener('scroll', update, { passive: true });
})();

/* ── CURSOR (desktop only) ── */
if (window.matchMedia('(pointer:fine)').matches) {
  const cur  = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  let mx=0,my=0,rx=0,ry=0;
  document.addEventListener('mousemove', e => { mx=e.clientX; my=e.clientY; });
  (function t(){ rx+=(mx-rx)*.13; ry+=(my-ry)*.13; cur.style.cssText+=`;left:${mx}px;top:${my}px`; ring.style.cssText+=`;left:${rx}px;top:${ry}px`; requestAnimationFrame(t); })();
  document.querySelectorAll('a,button').forEach(el => {
    el.addEventListener('mouseenter', ()=>{ ring.style.width='52px'; ring.style.height='52px'; ring.style.borderColor='rgba(77,141,255,.5)'; });
    el.addEventListener('mouseleave', ()=>{ ring.style.width=''; ring.style.height=''; ring.style.borderColor=''; });
  });
}

/* ── FOOTER YEAR ── */
const footerYear = document.getElementById('footer-year');
if (footerYear) footerYear.textContent = new Date().getFullYear();

/* ── MOBILE MENU ── */
document.getElementById('hb-btn').addEventListener('click', toggleMob);
document.querySelectorAll('.js-close-mob').forEach(function(el){
  el.addEventListener('click', closeMob);
});

/* ── PORTFOLIO CARD CLICKS ── */
document.querySelectorAll('.zoom-wrap[data-href]').forEach(function(wrap){
  wrap.addEventListener('click', function(){ location.href = wrap.dataset.href; });
});

let mobOpen = false;
function toggleMob() {
  mobOpen = !mobOpen;
  document.getElementById('mob-menu').classList.toggle('open', mobOpen);
  const h1=document.getElementById('hb1'), h2=document.getElementById('hb2'), h3=document.getElementById('hb3');
  if (mobOpen) {
    h1.style.transform='translateY(6.5px) rotate(45deg)'; h2.style.opacity='0'; h3.style.transform='translateY(-6.5px) rotate(-45deg)';
  } else {
    h1.style.transform=''; h2.style.opacity=''; h3.style.transform='';
  }
}
function closeMob() {
  mobOpen=false; document.getElementById('mob-menu').classList.remove('open');
  ['hb1','hb2','hb3'].forEach(id=>{ const el=document.getElementById(id); if(el){el.style.transform='';el.style.opacity='';} });
}

/* ── MAGNETIC BUTTONS ── */
document.querySelectorAll('.mag').forEach(b => {
  b.addEventListener('mousemove', e => {
    const r=b.getBoundingClientRect();
    b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.22}px,${(e.clientY-r.top-r.height/2)*.22}px)`;
  });
  b.addEventListener('mouseleave', ()=> b.style.transform='');
});
