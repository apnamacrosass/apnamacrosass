// Shared page behaviour for every page: mobile menu, "More" menu, the floating Feedback button,
// light 3D tilt on cards and reveal-on-scroll. No dependencies; skips motion for people who
// ask their system for reduced motion and on touch screens.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  function navMenu() {
    const btn = document.querySelector('.navtog'), nav = document.getElementById('pnav');
    if (btn && nav) {
      const set = open => { btn.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); document.body.classList.toggle('navopen', open); };
      btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
      nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
      addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    }
    // Escape closes an open menu and gives the focus back; leaving it with Tab closes it too
    const menus = () => document.querySelectorAll('details.more[open]');
    addEventListener('keydown', e => { if (e.key === 'Escape') menus().forEach(d => { const inside = d.contains(document.activeElement); d.open = false; if (inside) d.querySelector('summary').focus(); }); });
    document.addEventListener('focusout', e => { const d = e.target.closest?.('details.more[open]'); if (d && e.relatedTarget && !d.contains(e.relatedTarget) && !btn?.offsetParent) d.open = false; });
    // close any open "More" menu when clicking elsewhere
    document.addEventListener('click', e => document.querySelectorAll('details.more[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  }

  function feedbackFab() {
    if (document.body.dataset.nofab !== undefined || /feedback\.html$/.test(location.pathname)) return;
    const a = document.createElement('a');
    a.className = 'fbfab'; a.href = 'feedback.html?from=' + encodeURIComponent((location.pathname.split('/').pop() || 'index.html') + location.hash);
    a.innerHTML = '<span aria-hidden="true">💬</span><b>Feedback</b>';
    a.setAttribute('aria-label', 'Send feedback or get support');
    const q = document.createElement('a');
    q.className = 'fbfab askfab'; q.href = 'assistant.html'; q.innerHTML = '<span aria-hidden="true">💡</span><b>Ask</b>'; q.setAttribute('aria-label', 'Ask the assistant');
    document.body.append(q, a);
  }

  // sw.js keeps a copy of every opened page, so that the website also works without internet
  function offline() {
    if (!('serviceWorker' in navigator)) return;
    const go = () => navigator.serviceWorker.register('sw.js').catch(() => { /* private window or blocked: the site works as before */ });
    if (document.readyState === 'complete') go(); else addEventListener('load', go);
  }

  function tilt() {
    if (reduce || !fine) return;
    const max = 7;
    document.addEventListener('pointermove', e => {
      const el = e.target.closest?.('[data-tilt]'); if (!el) return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
      el.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%'); el.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
      el.classList.add('tilting');
    }, { passive: true });
    document.addEventListener('pointerout', e => {
      const el = e.target.closest?.('[data-tilt]'); if (!el || el.contains(e.relatedTarget)) return;
      el.classList.remove('tilting'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry');
    });
  }

  function reveal() {
    const els = document.querySelectorAll('.reveal');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e));
  }

  // Home tiles: opening one closes the other, which moves the page. Bring the opened tile back into view.
  function hubTiles() { document.querySelectorAll('.hub details').forEach(d => d.addEventListener('toggle', () => { if (!d.open) return; const t = d.getBoundingClientRect().top; if (t < 70 || t > innerHeight * .6) d.parentNode.scrollIntoView({ block: 'start' }); })); }
  // "?find=…" in the address (the assistant's answers have it): go to that entry of a long page and mark it.
  // Lists are drawn late and pages jump while they load, so look a few times, and stop as soon as the visitor moves.
  function seek() {
    const plain = s => s.toLowerCase().replace(/^\W*\d+\.\s/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), want = plain(new URLSearchParams(location.search).get('find') ?? ''); if (!want) return;
    const same = e => { const x = plain(e.textContent); return x === want || (x.startsWith(want + ' ') && x.length < want.length + 16); }, end = Date.now() + 7000; let hit = null, calm = 0;
    const stop = () => { clearInterval(t); MOVES.forEach(m => removeEventListener(m, stop)); }, MOVES = ['wheel', 'touchstart', 'pointerdown', 'keydown'], t = setInterval(() => {
      if (Date.now() > end) { stop(); return; }
      if (!hit?.isConnected) { const l = ['h2, h3, h4', 'b, dt, summary'].flatMap(x => [...document.querySelectorAll(x)]).filter(e => !e.closest('body > header, nav, footer') && same(e)); hit = l.find(e => e.getClientRects().length) ?? l[0]; calm = 0; if (!hit) return; }
      const d = hit.closest('details'), box = d ?? hit.closest('li, article, .card, dl > div') ?? hit; if (d) d.open = true;
      const r = hit.getBoundingClientRect(); if (r.height && r.top > 70 && r.bottom < innerHeight) { if (++calm < 3) return; } else { calm = 0; box.style.scrollMarginTop = '90px'; box.scrollIntoView({ block: box.offsetHeight > innerHeight * .6 ? 'start' : 'center' }); return; }
      stop(); box.animate?.([{ boxShadow: '0 0 0 4px #f59e0b' }, { boxShadow: '0 0 0 4px #f59e0b', offset: .7 }, { boxShadow: '0 0 0 4px transparent' }], 3500);
      const f = d?.querySelector('summary') ?? hit; if (f === hit && !hit.matches('summary')) hit.tabIndex = -1; f.focus({ preventScroll: true });
    }, 200);
    MOVES.forEach(m => addEventListener(m, stop, { passive: true }));
  }

  function init() { hubTiles(); navMenu(); feedbackFab(); tilt(); reveal(); offline(); seek(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
