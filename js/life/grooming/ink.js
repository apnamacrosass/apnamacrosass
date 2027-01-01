// The pencil of the grooming page: a few shapes from which every picture is put together. The colours stand in css/grooming.css.
import { svg } from '../../kit.js';

export const W = 460, H = 320, RAD = Math.PI / 180;
const cls = names => names.split(' ').map(n => `gr-${n}`).join(' ');
export const P = (d, names, more) => svg('path', { d, class: cls(names), ...more });
export const G = (at, ...kids) => svg('g', typeof at === 'string' ? { transform: at } : at ?? {}, ...kids.flat(9));
export const O = (x, y, r, names, ry = r) => svg('ellipse', { cx: x, cy: y, rx: r, ry, class: cls(names) });
export const R = (x, y, w, h, r, names) => svg('rect', { x, y, width: w, height: h, rx: r, class: cls(names) });
// A finger, an arm or a pipe: first the edge, then the filling above it
export const tube = (d, w, names = 'skin') => [P(d, `edge ${names}`, { 'stroke-width': w + 3 }), P(d, `body ${names}`, { 'stroke-width': w })];
export const at = (x, y, turn = 0, size = 1, flip = 1) => `translate(${x},${y}) rotate(${turn}) scale(${size * flip},${size})`;

// Marks that explain: an arrow with a rim, so that it is seen on every ground. ends: [x, y, direction in degrees]
const head = ([x, y, a]) => `M-11,-8 L0,0 L-11,8`.replace(/(-?\d+),(-?\d+)/g, (all, u, v) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return `${(x + u * c - v * s).toFixed(1)},${(y + u * s + v * c).toFixed(1)}`; });
export function arrow(d, ...ends) { const all = [d, ...ends.map(head)].join(' '); return G({ class: 'gr-hint' }, P(all, 'rim'), P(all, 'go')); }
export const round = (x, y, r) => { const p = a => [x + r * Math.cos(a * RAD), y + r * Math.sin(a * RAD)], [a, b] = p(-60), [c, d] = p(215); return arrow(`M${a.toFixed(1)},${b.toFixed(1)} A${r},${r} 0 1 1 ${c.toFixed(1)},${d.toFixed(1)}`, [c, d, 300]); };
export const drops = (...list) => list.map(([x, y, s = 1]) => P('M0,-10 C5,-3 7,1 7,4 A7,7 0 0 1 -7,4 C-7,1 -5,-3 0,-10 Z', 'drop', { transform: `translate(${x},${y}) scale(${s})` }));
export const foam = (...list) => list.map(([x, y, r]) => O(x, y, r, 'foam'));
export const shine = (...list) => list.map(([x, y, s = 1]) => P('M0,-12 L3,-3 L12,0 L3,3 L0,12 L-3,3 L-12,0 L-3,-3 Z', 'shine', { transform: `translate(${x},${y}) scale(${s})` }));
// The tap with its water, down to the height y
export const tap = (y = 190) => [P('M206,84 L254,84', 'metal2'), P(`M221,84 L219,${y} M230,84 L230,${y} M239,84 L241,${y}`, 'water'), ...tube('M360,-10 L360,14 Q360,34 340,34 L250,34 Q230,34 230,54 L230,78', 22, 'metal'), ...tube('M312,12 L340,4', 9, 'metal')];
export const word = (x, y, text, size = 22) => { const n = svg('text', { x, y, 'font-size': size, 'text-anchor': 'middle', class: 'gr-num' }); n.textContent = text; return n; };
