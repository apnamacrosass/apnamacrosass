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
    document.body.append(a);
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
  function init() { hubTiles(); navMenu(); feedbackFab(); tilt(); reveal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
