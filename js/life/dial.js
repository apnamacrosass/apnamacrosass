// The day as a clock with 24 hours: noon stands on top, midnight below. Outside is the sky over the visitor's place, then the timetable,
// inside the tasks of the day. dial(node, read): read() returns { date, pieces, tasks, place, today, example }.
import { el, svg } from '../kit.js';
import { DAY, clock, gaps, mins, sun } from './plan.js';
import { KIND } from './names.js';
import { t } from './words.js';
import { time, span } from './local.js';

const at = (m, r) => { const p = (m / DAY - 0.5) * 2 * Math.PI; return `${(200 + r * Math.sin(p)).toFixed(2)} ${(200 - r * Math.cos(p)).toFixed(2)}`; };
function ring(a, b, r1, r2) {
  const pad = r => 1.1 / (2 * Math.PI * r) * DAY, end = Math.min(b, a + DAY - 1), big = end - a > DAY / 2 ? 1 : 0;
  return `M${at(a + pad(r2), r2)}A${r2} ${r2} 0 ${big} 1 ${at(end - pad(r2), r2)}L${at(end - pad(r1), r1)}A${r1} ${r1} 0 ${big} 0 ${at(a + pad(r1), r1)}Z`;
}
const SKY = [[-90, '#0a1030'], [-18, '#0a1030'], [-8, '#27316b'], [-3, '#8a5a96'], [0, '#ef8f5a'], [4, '#ffc774'], [12, '#a9d8f4'], [30, '#62b5ea'], [90, '#4aa3e0']];
const tone = h => { const i = Math.max(1, SKY.findIndex(([x]) => x >= h)), [a, ca] = SKY[i - 1], [b, cb] = SKY[i], f = (h - a) / (b - a), n = (c, k) => parseInt(c.slice(k, k + 2), 16); return `rgb(${[1, 3, 5].map(k => Math.round(n(ca, k) + (n(cb, k) - n(ca, k)) * f)).join(' ')})`; };

// When a task without a clock time is shown: after getting up, around noon, before bed
export function moments(tasks, pieces) {
  const nights = pieces.filter(p => p.kind === 'sleep'), up = nights.find(p => p.tail || p.a < 600)?.b ?? 420, bed = nights.find(p => p.a > 960)?.a ?? 1350, n = { morning: 0, day: 0, evening: 0, any: 0 };
  const base = { morning: up + 12, day: 750, any: 900, evening: bed - 84 };
  return tasks.map(x => { const s = x.task.slot ?? 'any'; return { ...x, m: x.task.at ? mins(x.task.at) : base[s] + 27 * n[s]++ }; });
}

let count = 0;
export function dial(node, read) {
  const id = `lfd${++count}`, sky = el('div.lf-sky', { 'aria-hidden': 'true' }), draw = svg('svg', { viewBox: '0 0 400 400', role: 'img', class: 'lf-face' }), big = el('b'), what = el('span.lf-what'), next = el('span.lf-next'), mid = el('div.lf-mid', null, big, what, next); node.append(sky, draw, mid);
  let look = null, day = null;
  const now = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  function middle() {
    const m = now(), p = look ?? (day.today ? day.pieces.find(x => x.a <= m && x.b > m) : null), later = day.pieces.find(x => x.a > m);
    if (look) { big.textContent = look.name; what.textContent = look.over || look.tail ? time(look.block.from) + ' – ' + time(look.block.to) : `${time(clock(look.a))} – ${time(clock(look.b))}`; next.textContent = span(look.block ? (mins(look.block.to) - mins(look.block.from) + DAY) % DAY || DAY : look.b - look.a); return; }
    big.textContent = day.today ? time(clock(m)) : ''; const free = day.today && !p && gaps(day.pieces, m, DAY, 1)[0];
    what.textContent = p ? t('{name} until {time}', { name: p.name, time: time(p.over ? p.block.to : clock(p.b)) }) : free && free[0] <= m ? t('Free until {time}', { time: time(clock(free[1])) }) : ''; next.textContent = day.today && later ? t('then {name}', { name: later.name }) : '';
  }
  function paint() {
    day = read(); const { pieces, place, date } = day, stops = []; if (look && !pieces.some(p => p.id === look.id)) look = null;
    for (let m = 0; m <= DAY; m += 20) stops.push(`${tone(sun(date, m, place.lat, place.lon))} ${(m / DAY * 360).toFixed(1)}deg`); sky.style.backgroundImage = `conic-gradient(from 180deg, ${stops.join(', ')})`;
    const g = svg('g'), marks = svg('g');
    for (let h = 0; h < 24; h++) { const main = h % 6 === 0; g.append(svg('path', { d: `M${at(h * 60, main ? 168 : 171)}L${at(h * 60, 175)}`, class: main ? 'lf-h big' : 'lf-h' })); }
    pieces.forEach((p, i) => {
      const n = p.b - p.a, side = p.a + n / 2, low = side < 360 || side > 1080, r = low ? 143 : 136, arc = svg('g', { class: `lf-arc k-${p.kind}`, onpointerenter: () => { look = p; middle(); }, onpointerleave: () => { look = null; middle(); }, onclick: () => { look = p; middle(); } });
      arc.append(svg('path', { d: ring(p.a, p.b, 122, 158), class: 'lf-tint' }), svg('path', { d: ring(p.a, p.b, 158, 165), class: 'lf-edge' }));
      if (n >= 105) { const room = n / DAY * 2 * Math.PI * r - 12, words = p.name.split(' '); let name = p.name; while (name.length * 7.6 > room && words.length) { words.pop(); name = words.join(' '); } if (name) arc.append(svg('path', { id: `${id}-${i}`, d: low ? `M${at(p.b, r)}A${r} ${r} 0 ${n > 720 ? 1 : 0} 0 ${at(p.a, r)}` : `M${at(p.a, r)}A${r} ${r} 0 ${n > 720 ? 1 : 0} 1 ${at(p.b, r)}`, fill: 'none' }), svg('text', { class: 'lf-name' }, svg('textPath', { href: `#${id}-${i}`, startOffset: '50%', 'text-anchor': 'middle' }, name))); }
      g.append(arc);
    });
    for (const x of moments(day.tasks, pieces)) { const [cx, cy] = at(x.m, 107).split(' '), full = x.done >= x.need; marks.append(svg('circle', { cx, cy, r: 5.4, class: `lf-task${full ? ' done' : ''}` }, svg('title', {}, x.task.name))); }
    if (day.today) { const m = now(), [x, y] = at(m, 187).split(' '); marks.append(svg('path', { d: `M${at(m, 96)}L${at(m, 176)}`, class: 'lf-hand' }), svg('circle', { cx: x, cy: y, r: 7, class: 'lf-sun' })); }
    draw.replaceChildren(g, marks); draw.setAttribute('aria-label', pieces.length ? pieces.map(p => `${time(clock(p.a))} ${p.name || t(KIND[p.kind])}`).join(', ') : t('Nothing is planned yet.')); node.classList.toggle('lf-example', Boolean(day.example)); middle();
  }
  paint(); const beat = setInterval(() => { if (!document.hidden && !look) paint(); }, 30000);
  return { paint, stop: () => clearInterval(beat) };
}
