// Shows one topic at a time on long pages, grouped into categories. Sections carry data-view (category) and data-t (short name).
// Loaded in <head>: until it runs, or without JavaScript, every section stays visible and all #links work as usual.
(() => {
  const root = document.documentElement; root.classList.add('v-on'); if (location.hash.length > 1) root.classList.add('v-hash');
  const native = Element.prototype.scrollIntoView; let secs = [], cur = null, nav, pager, home;
  const visit = el => el?.closest?.('[data-view]');
  const quiet = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'instant');
  // Any code that scrolls to something in a hidden topic opens that topic first.
  Element.prototype.scrollIntoView = function (...a) { const s = visit(this); if (s && secs.length && s !== cur) { open(s); history.replaceState(null, '', '#' + s.id); } return native.apply(this, a); };
  const link = (s, text, on) => { const a = document.createElement('a'); a.href = '#' + s.id; a.textContent = text; if (on) a.setAttribute('aria-current', 'true'); return a; };
  function open(s) {
    if (!s) return; cur = s; for (const x of secs) x.classList.toggle('von', x === s);
    const g = s.dataset.view, same = secs.filter(x => x.dataset.view === g), cats = [...new Set(secs.map(x => x.dataset.view))]; nav.replaceChildren();
    const row = (cls, label, items) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('role', 'group'); d.setAttribute('aria-label', label); d.append(...items); nav.append(d); d.querySelector('[aria-current]') && requestAnimationFrame(() => { const a = d.querySelector('[aria-current]'); d.scrollLeft = a.offsetLeft - d.offsetLeft - (d.clientWidth - a.offsetWidth) / 2; }); };
    if (cats.length > 1) row('vcats', 'Categories', cats.map(c => link(secs.find(x => x.dataset.view === c), c, c === g)));
    if (same.length > 1) row('vtops', 'Topics', same.map(x => link(x, x.dataset.t, x === s)));
    const i = secs.indexOf(s), side = (x, w) => { const a = link(x, ''); a.className = 'vp-' + w; a.innerHTML = '<small></small><b></b>'; a.firstChild.textContent = w === 'prev' ? '← Back' : 'Next →'; a.lastChild.textContent = x.dataset.t; return a; };
    pager.replaceChildren(); if (s !== home || cats.length < 2) { if (i > 0) pager.append(side(secs[i - 1], 'prev')); if (i < secs.length - 1) pager.append(side(secs[i + 1], 'next')); } s.after(pager);
    dispatchEvent(new Event('resize'));
  }
  const top = () => { const h = document.querySelector('body > header')?.offsetHeight ?? 0; scrollTo({ top: Math.max(0, nav.getBoundingClientRect().top + scrollY - h - 8), behavior: quiet() }); };
  const find = () => { const id = decodeURIComponent(location.hash.slice(1)); if (!id) return [home, null]; const el = document.getElementById(id); if (el) return [visit(el), el];
    return [secs.find(s => s.dataset.hash && new RegExp(s.dataset.hash).test(id)) ?? null, null]; };
  function route(first) {
    const [s, el] = find(); if (el && !s) { if (!cur) open(home); return native.call(el); } // an element that is always visible
    const change = (s ?? home) !== cur; if (s || !cur) open(s ?? home); if (first && !s) return;
    if (el && el !== s) requestAnimationFrame(() => native.call(el)); else if (s === home && !location.hash) scrollTo({ top: 0, behavior: quiet() }); else if (s && (change || el)) top();
  }
  document.addEventListener('DOMContentLoaded', () => {
    nav = document.getElementById('vnav'); secs = [...document.querySelectorAll('[data-view]')]; { const last = nav?.dataset.last?.split('|') ?? [], o = [...new Set(secs.map(x => x.dataset.view))].filter(v => !last.includes(v)).concat(last); secs.sort((a, b) => o.indexOf(a.dataset.view) - o.indexOf(b.dataset.view)); } if (!nav || !secs.length) { root.classList.remove('v-on', 'v-hash'); return; }
    home = secs.find(s => 'home' in s.dataset) ?? secs[0]; pager = document.createElement('nav'); pager.className = 'vpager'; pager.setAttribute('aria-label', 'Previous and next topic'); route(true); root.classList.add('v-ready'); root.classList.remove('v-hash');
    addEventListener('hashchange', () => route(false));
    // Clicking the link of the topic that is already open goes to its top.
    document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash && location.hash) { const [s, el] = find(); if (s) { open(s); el && el !== s ? native.call(el) : top(); } } });
    if (location.hash) addEventListener('load', () => route(false), { once: true });
  });
})();
