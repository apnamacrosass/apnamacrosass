// The course bar: one small picture for every project, a tick for finished ones. What you did stays on this device.
import { $, $$, el, store, again } from '../kit.js';
import { COURSE, load } from './projects.js';
import { thumb } from './stage.js';
import { sign } from './panels.js';

const KEY = 'apnama-esp32', kept = store.get(KEY, {}); export const mine = { done: {}, ran: {}, code: {}, last: 1, sound: false, keys: true, ...kept };
export const keep = () => store.set(KEY, mine);
export const finished = (n, p) => !!p && (mine.done[n] ?? []).filter(Boolean).length >= p.tasks.length;

export function course(list, open) {
  const links = $$('a', list), drawn = []; let queue = Promise.resolve();
  list.addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); open(+a.dataset.n); } });
  // The pictures are drawn one after the other, when their tile comes into sight and the page has nothing better to do
  const calm = () => new Promise(ok => ('requestIdleCallback' in window ? requestIdleCallback(ok, { timeout: 200 }) : setTimeout(ok, 60)));
  const eye = new IntersectionObserver(all => { for (const e of all) if (e.isIntersecting) { eye.unobserve(e.target); const a = e.target; queue = queue.then(calm).then(() => load(+a.dataset.n)).then(p => { drawn.push(thumb(p, $('canvas', a), 100, 68)); a.classList.add('ready'); }).catch(() => { a.classList.add('ready'); }); } }, { root: list, rootMargin: '0px 120px' });
  for (const a of links) eye.observe(a); again(() => drawn.forEach(f => f()));
  return {
    show(n) { for (const a of links) { const on = +a.dataset.n === n; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'true'); list.scrollTo({ left: a.offsetLeft - (list.clientWidth - a.offsetWidth) / 2 }); } else a.removeAttribute('aria-current'); } },
    ticks(count) { for (const a of links) { const n = +a.dataset.n, all = (mine.done[n] ?? []).filter(Boolean).length, ok = all > 0 && all >= (mine.of?.[n] ?? 9); a.classList.toggle('done', ok); if (ok && !$('.es-sign', a)) a.append(sign('yes'), el('span.sr', {}, 'finished')); } const k = COURSE.filter(([n]) => (mine.done[n] ?? []).filter(Boolean).length >= (mine.of?.[n] ?? 9)).length; count.textContent = k ? `${k} of ${COURSE.length} finished` : `${COURSE.length} projects`; },
  };
}
