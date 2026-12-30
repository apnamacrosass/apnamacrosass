// The progress at a glance. English: two hands, one finger for each unit. Japanese: one sheet of writing paper, one square for each lesson.
import { $, el, svg } from '../kit.js';
import { lang, index, first, title, count } from './data.js';
import { state, changed, done, doneCount } from './state.js';
import { finger, soft } from './hand.js';

const TEN = '一二三四五六七八九十';
const BASE = [[62, 152], [99, 129], [139, 121], [178, 131], [196, 214]], TIP = [[30, 84], [83, 44], [140, 28], [196, 48], [264, 146]], HALF = [[15.5, 11.5], [17.5, 13], [18, 13.5], [17.5, 13], [19, 14.5]], BEND = [-0.06, -0.02, 0.01, 0.05, 0.14];
const PALM = [[66, 330], [44, 230], [42, 170], [62, 132], [99, 110], [139, 102], [178, 112], [204, 142], [214, 186], [200, 250], [186, 330]], WIDE = 620;

function hands() {
  const defs = svg('defs'), groups = [svg('g'), svg('g', { transform: `translate(${WIDE} 0) scale(-1 1)` })], links = svg('g'), stops = [], digits = [];
  const shapes = BASE.map((b, i) => finger(b, TIP[i], HALF[i][0], HALF[i][1], BEND[i])), whole = soft(PALM) + shapes.map(s => s.shape).join('');
  for (const g of groups) g.append(svg('path', { class: 'lg-edge', d: whole }), svg('path', { class: 'lg-skin', d: whole }));
  index.units.slice(0, 10).forEach((u, k) => {
    const right = k > 4, i = right ? 9 - k : k, f = [1, 2, 3, 4, 0, 0, 5, 6, 7, 8][k], [b, t] = [BASE[i], TIP[i]], x = p => right ? WIDE - p : p;
    const stop = [svg('stop', { offset: 0.2 }), svg('stop', {}), svg('stop', { class: 'off' })]; stops.push(stop);
    defs.append(svg('linearGradient', { id: `lg-u${k}`, gradientUnits: 'userSpaceOnUse', x1: b[0], y1: b[1], x2: t[0] + (t[0] - b[0]) * 0.18, y2: t[1] + (t[1] - b[1]) * 0.18, style: `--f:var(--f${f})` }, svg('stop', { offset: 0, class: 'palm' }), ...stop));
    groups[+right].append(svg('path', { d: shapes[i].shape, fill: `url(#lg-u${k})` }), svg('path', { class: 'lg-lines', d: shapes[i].lines }));
    links.append(svg('a', { href: `#unit-${k + 1}`, 'aria-label': `Unit ${k + 1}: ${u.t[0]}` }, svg('path', { d: shapes[i].shape, class: 'lg-touch', transform: right && `translate(${WIDE} 0) scale(-1 1)` }), digits[k] = svg('text', { x: x(t[0]), y: t[1] + (i === 4 ? 1 : 3) }, k + 1)));
  });
  // a finger fills from its base to its tip; its lowest part fades into the palm
  const sync = () => index.units.slice(0, 10).forEach((u, k) => { const part = doneCount(first(k), first(k) + u.l.length) / u.l.length, [foot, from, to] = stops[k]; for (const s of [foot, from]) s.setAttribute('class', part ? 'on' : 'off'); for (const s of [from, to]) s.setAttribute('offset', 0.2 + 0.8 * part); digits[k].setAttribute('class', part > 0.85 ? 'on' : ''); });
  return [svg('svg', { viewBox: `0 0 ${WIDE} 262`, class: 'lg-ten', role: 'group', 'aria-label': 'Ten fingers, ten units' }, defs, ...groups, links), sync];
}

function sheet() {
  const squares = [], cols = index.units.map((u, k) => el('div.lg-col', null, el('a.lg-colhead', { href: `#unit-${k + 1}`, lang: 'ja', 'aria-label': `Unit ${k + 1}: ${u.t[0]}`, title: u.t[0] }, TEN[k]),
    ...u.l.map((l, i) => { const n = first(k) + i, a = el('a.lg-sq', { href: `#lesson-${n}`, title: l[0] }); squares.push(a); return a; })));
  const sync = () => squares.forEach((a, i) => { const n = i + 1, ok = done(n); a.replaceChildren(ok ? el('span.lg-seal', { lang: 'ja', 'aria-hidden': 'true' }, '済') : String(n)); a.setAttribute('aria-label', `Lesson ${n}: ${title(n)[0]}${ok ? ', done' : ''}`); a.classList.toggle('next', n === state.last); });
  return [el('div.lg-genko', null, ...cols), sync];
}

// The picture of the progress; a finger or a square leads to its unit or lesson
export function makeProgress() {
  const [picture, sync] = lang === 'en' ? hands() : sheet(), total = $('#progress'), show = () => { sync(); total.textContent = `${doneCount(1, count() + 1)} of ${count()} lessons done`; };
  $('#overview').replaceChildren(picture); show(); changed(v => { if ('quiz' in v || 'seen' in v || 'last' in v || 'view' in v) show(); });
}
