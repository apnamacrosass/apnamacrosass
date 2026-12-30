// The playlist: ten units with ten films each. The unit of the running film is open.
import { el } from '../kit.js';
import { lang, index, count } from '../lang/data.js';
import { state, changed, done } from '../lang/state.js';
import { secondTitle } from '../lang/text.js';
import { film, cover, picture, first, unitOf, clock } from './data.js';

export function makeList(host, player, start) {
  let rows = [], units = [];
  function build() {
    rows = []; const open = new Set(units.map((u, k) => u.open ? k : -1)); 
    units = index.units.map((u, k) => {
      const items = u.l.map((t, i) => {
        const n = first(k) + i, bar = el('i'), note = el('small.fl-note');
        const li = el('li', { 'data-n': n }, el('a', { href: `#lesson-${n}` }, el('span.fl-thumb', { 'data-unit': k + 1 }, el('img', { src: picture(cover(n)), alt: '', width: 224, height: 224, loading: 'lazy', decoding: 'async' }), el('b', null, clock(film(n).d)), bar), el('span.fl-text', null, el('b', null, `${n}. ${t[0]}`), el('small', null, secondTitle(t)), note)));
        rows.push({ n, li, bar, note }); return li;
      });
      const box = el('details.fl-unit', { id: `unit-${k + 1}`, 'data-unit': k + 1 }, el('summary', null, el('b.fl-no', { 'data-unit': k + 1 }, k + 1), el('span', null, el('b', null, u.t[0]), el('small', null, secondTitle(u.t))), el('span.fl-of')), el('ol', null, ...items));
      box.open = open.size ? open.has(k) : k === unitOf(start); return box;
    });
    host.replaceChildren(...units); marks(); now(player.number, player.playing);
  }
  function marks() {
    for (const r of rows) { const seen = state.seen?.[r.n] ?? 0, q = state.quiz[r.n]; r.bar.style.width = `${seen * 100}%`; r.note.textContent = [seen >= 1 ? 'Watched' : '', q !== undefined ? `Quiz ${q} of 8` : ''].filter(Boolean).join(', '); r.li.classList.toggle('done', seen >= 1 || done(r.n)); }
    units.forEach((u, k) => { const from = first(k), size = index.units[k].l.length; let s = 0; for (let n = from; n < from + size; n++) s += (state.seen?.[n] ?? 0) >= 1; u.querySelector('.fl-of').textContent = `${s} of ${size}`; });
  }
  let was = 0;
  function now(n, playing) {
    if (!n) return; for (const r of rows) { const on = r.n === n; r.li.classList.toggle('now', on); r.li.classList.toggle('playing', on && playing); on ? r.li.firstChild.setAttribute('aria-current', 'true') : r.li.firstChild.removeAttribute('aria-current'); }
    if (n === was) return; was = n; const k = unitOf(n); units.forEach((u, i) => { if (i === k) u.open = true; else if (host.scrollHeight > host.clientHeight + 4 || innerWidth < 1000) u.open = false; });
    // moves only the list, never the page
    requestAnimationFrame(() => { const li = rows[n - 1].li, top = li.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop; if (host.scrollHeight > host.clientHeight) host.scrollTop = Math.max(0, top - 96); });
  }
  // the film of the same address starts again when its row is pressed
  host.addEventListener('click', e => { const a = e.target.closest('a[href^="#lesson-"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; const n = +a.hash.slice(8); e.preventDefault(); history.pushState(null, '', a.hash); player.open(n, { play: true }); if (innerWidth < 1000) player.box.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  build(); changed(v => { if ('view' in v) build(); else if ('seen' in v || 'quiz' in v) marks(); }); player.onChange(now);
  return { show(k) { const u = units[k - 1]; if (!u) return; u.open = true; u.querySelector('summary').focus({ preventScroll: true }); const top = u.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop; if (host.scrollHeight > host.clientHeight) { host.scrollTop = top; host.scrollIntoView({ block: 'nearest' }); } else u.scrollIntoView({ block: 'start' }); }, watched: () => rows.filter(r => (state.seen?.[r.n] ?? 0) >= 1).length, total: count, lang };
}
