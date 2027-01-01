// The mouth from the front, like a mirror: two rows of teeth, the brush that wanders with the clock, floss and tongue
import { P, G, R, O, RAD, tube, arrow, shine, drops } from './ink.js';

const CX = 178, CY = 160, RX = 114, RY = 99, WIDE = [20, 17, 18, 18, 18.5, 25, 24], DEEP = [17, 16, 20, 24, 24, 30, 29];
// Seven teeth of each quarter, from the front to the back: place, turn and size. quarter: 0 upper left, 1 upper right, 2 lower right, 3 lower left
const step = a => Math.hypot(RX * Math.sin(a), RY * Math.cos(a));
const TEETH = [0, 1, 2, 3].map(q => { const up = q < 2, sign = q === 0 || q === 2 ? -1 : 1, from = up ? -90 * RAD : 90 * RAD, list = []; let a = from, gone = 0; const go = far => { while (gone < far) { a += sign * .002; gone += step(a) * .002; } };
  let far = 0; WIDE.forEach((w, i) => { go(far + w / 2); const nx = Math.cos(a) / RX, ny = Math.sin(a) / RY, l = Math.hypot(nx, ny); list.push({ x: CX + RX * Math.cos(a), y: CY + RY * Math.sin(a), nx: nx / l, ny: ny / l, turn: Math.atan2(ny, nx) / RAD - 90, w: w - 1.6, d: DEEP[i] }); far += w; }); return list; });
const LIPS = 'M12,162 C22,70 98,14 146,14 C164,14 171,21 178,24 C185,21 192,14 210,14 C258,14 334,70 344,162 C334,252 262,308 178,308 C94,308 22,252 12,162 Z', IN = 'M36,162 C40,88 104,40 178,40 C252,40 316,88 320,162 C316,238 252,286 178,286 C104,286 40,238 36,162 Z';
const SIDE = { out: 1, top: 0, in: -1 };

function tooth(t, i) {
  const w = t.w / 2, d = t.d / 2, r = Math.min(6, w * .6), a = d * .36; // y grows towards the cheek
  const zone = { in: P(`M${-w},${-a} L${-w},${-d + r} Q${-w},${-d} ${-w + r},${-d} L${w - r},${-d} Q${w},${-d} ${w},${-d + r} L${w},${-a} Z`, 'tz'), top: P(`M${-w},${-a} H${w} V${a} H${-w} Z`, 'tz'), out: P(`M${-w},${a} L${-w},${d - r} Q${-w},${d} ${-w + r},${d} L${w - r},${d} Q${w},${d} ${w},${d - r} L${w},${a} Z`, 'tz') };
  const node = G(`translate(${t.x.toFixed(1)},${t.y.toFixed(1)}) rotate(${t.turn.toFixed(1)})`, Object.values(zone), P(`M${-w + r},${-d} H${w - r} Q${w},${-d} ${w},${-d + r} V${d - r} Q${w},${d} ${w - r},${d} H${-w + r} Q${-w},${d} ${-w},${d - r} V${-d + r} Q${-w},${-d} ${-w + r},${-d} Z`, 'tline'), i > 2 ? P(i > 4 ? `M${-w * .5},0 H${w * .5} M0,${-a * .9} V${a * .9}` : `M${-w * .45},0 H${w * .45}`, 'tmark') : null); return { node, zone };
}
const inside = tongue => [P(LIPS, 'lip'), P(IN, 'deep'), P('M150,112 Q178,96 206,112 L200,128 Q196,146 178,148 Q160,146 156,128 Z', 'far'), tongue ? P('M108,214 C104,170 136,146 178,146 C220,146 252,170 248,214 C238,236 212,246 178,246 C144,246 118,236 108,214 Z', 'tongue') : null, tongue ? P('M178,166 C180,190 178,212 178,226', 'tongueline') : null];
const gums = () => ['M50,150 C54,92 108,50 178,50 C248,50 302,92 306,150', 'M50,174 C54,232 108,276 178,276 C248,276 302,232 306,174'].map(d => P(d, 'gum'));
const HEAD = () => [...tube('M22,0 L58,2 L150,10', 11, 'tool'), R(-27, -10, 54, 20, 9, 'toolhead'), ...[-18, -9, 0, 9, 18].flatMap(x => [R(x - 3.4, -7, 6.8, 14, 2.6, x % 2 ? 'brist' : 'brist2')])];

// part: [quarter, 'out' | 'top' | 'in'] of the twelve; move(p) lets the brush wander from the back teeth to the front ones
export function brushing(n, ORDER) {
  const all = TEETH.map(q => q.map(tooth)), brush = G({ class: 'gr-tool' }, G({ class: 'gr-rub' }, HEAD())), [q, side] = ORDER[n], row = TEETH[q], up = q < 2;
  const paint = p => { ORDER.forEach(([qq, s], k) => all[qq].forEach((t, i) => { const done = k < n || (k === n && (6 - i + .5) / 7 < p), now = k === n && !done; t.zone[s].setAttribute('class', `gr-tz${done ? ' gr-done' : now ? ' gr-now' : ''}`); }));
    const f = 6 * (1 - Math.min(1, Math.max(0, p))), i = Math.min(5, Math.floor(f)), k = f - i, a = row[i], b = row[i + 1], mix = (u, v) => u + (v - u) * k, off = SIDE[side] * (mix(a.d, b.d) / 2 + 3), x = mix(a.x, b.x) + mix(a.nx, b.nx) * off, y = mix(a.y, b.y) + mix(a.ny, b.ny) * off, turn = mix(a.turn, b.turn) + (q === 0 ? 0 : 180) * (q === 3 ? 0 : 1);
    brush.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(1,${q === 0 || q === 3 ? -1 : 1})`); };
  paint(0); return { kids: [...inside(true), ...gums(), G(null, all.flat().map(t => t.node)), brush, lens(side, up)], move: paint };
}
// The small round picture: how the brush lies on one tooth, seen from the side
function lens(side, up) {
  const flip = up ? -1 : 1, brush = [R(-7, -30, 9, 60, 4, 'toolhead'), ...[-22, -13, -4, 5, 14].map((y, i) => R(2, y, 17, 7.6, 2.4, i % 2 ? 'brist' : 'brist2'))];
  const where = { out: `translate(-32,4) rotate(-45)`, in: `translate(32,4) rotate(225)`, top: 'translate(0,-49) rotate(90)' }[side];
  return G('translate(404,238)', O(0, 0, 53, 'lens'), G(`scale(1,${flip})`, P('M-46,26 C-34,14 -26,10 -17,12 L17,12 C26,10 34,14 46,26 A53,53 0 0 1 -46,26 Z', 'gum2'), P('M-17,14 C-20,-4 -18,-18 -12,-26 Q-6,-20 0,-24 Q6,-20 12,-26 C18,-18 20,-4 17,14 Q0,20 -17,14 Z', 'white'), G(where, G({ class: 'gr-rub2' }, brush))));
}
export const clean = () => { const all = TEETH.map(q => q.map(tooth)); for (const t of all.flat()) for (const z of Object.values(t.zone)) z.setAttribute('class', 'gr-tz gr-done'); return [...inside(true), ...gums(), G(null, all.flat().map(t => t.node)), shine([92, 86, 1.1], [262, 96], [120, 246, .8], [250, 244, 1.1], [384, 70, 1.6], [420, 110])]; };

// Teeth of the lower row from the front, and the thread between two of them. how: in | left | right
const BIG = x => P(`M${x - 34},212 C${x - 44},160 ${x - 44},108 ${x - 37},90 Q${x - 33},80 ${x - 22},80 L${x + 22},80 Q${x + 33},80 ${x + 37},90 C${x + 44},108 ${x + 44},160 ${x + 34},212 Q${x},240 ${x - 34},212 Z`, 'white');
const GUM = 'M-10,330 L-10,206 Q10,222 40,210 C52,206 62,196 71,178 C84,210 98,222 124,222 C150,222 164,210 177,178 C190,210 204,222 230,222 C256,222 270,210 283,178 C296,210 310,222 336,222 C362,222 376,210 389,178 C398,196 408,206 420,210 Q450,222 470,206 L470,330 Z'; // valleys at the teeth, points between them
export function gap(how) {
  const m = how === 'right' ? -1 : 1, x = u => +(283 + m * u).toFixed(1), hug = `L${x(-16)},84 C${x(-7)},112 ${x(-8)},160 ${x(-19)},196`;
  const [front, back] = how === 'in' ? [`M150,34 Q270,48 ${x(0)},116`, `M416,34 Q300,48 ${x(0)},116`] : [`M${x(-146)},40 Q${x(-70)},44 ${x(-26)},76 ${hug}`, `M${x(-112)},14 Q${x(-40)},24 ${x(-16)},84`];
  const tip = (u, y, a) => G(`translate(${u},${y}) rotate(${a})`, ...tube('M0,-70 L0,0', 27), R(-8, -9, 16, 17, 7, 'nail'));
  return [R(-10, -10, 480, 340, 0, 'deep'), how === 'in' ? null : [P(back, 'floss2'), P(back, 'floss')], G(null, [18, 124, 230, 336, 442].map(BIG)), P(GUM, 'gum3'), G({ class: 'gr-rub2' }, P(front, 'floss2'), P(front, 'floss'), how === 'in' ? [P(back, 'floss2'), P(back, 'floss')] : null), how === 'in' ? [tip(148, 34, -58), tip(418, 34, 58)] : [tip(x(-146), 38, m * -62), tip(x(-112), 14, m * -40)], how === 'in' ? arrow('M283,20 L283,74', [283, 74, 90]) : arrow(`M${x(24)},96 L${x(24)},172`, [x(24), 172, 90], [x(24), 96, -90])];
}
// The tongue is out, the scraper goes from the back to the tip
export function tongue(p = 0) {
  const tool = G({ class: 'gr-tool' }, ...tube('M34,6 L96,34 L160,66', 11, 'tool'), P('M-44,-6 C-30,16 30,16 44,-6', 'loop')), move = k => tool.setAttribute('transform', `translate(218,${(118 + k * 118).toFixed(1)})`); move(p);
  return { kids: [P('M96,120 C104,54 160,26 196,26 C208,26 214,31 220,34 C226,31 232,26 244,26 C280,26 336,54 344,120 C336,190 290,214 220,214 C150,214 104,190 96,120 Z', 'lip'), P('M116,122 C122,76 166,48 220,48 C274,48 318,76 324,122 C318,176 278,196 220,196 C162,196 122,176 116,122 Z', 'deep'), ...[0, 1, 2, 3].flatMap(i => [R(221 + i * 19, 52 + [0, 1.5, 5, 11][i], 17.5, 23 - i * 1.6, 5, 'white'), R(219 - 17.5 - i * 19, 52 + [0, 1.5, 5, 11][i], 17.5, 23 - i * 1.6, 5, 'white')]), P('M150,142 C156,110 184,98 220,98 C256,98 284,110 290,142 C296,190 288,262 262,286 C244,300 196,300 178,286 C152,262 144,190 150,142 Z', 'tongue'), P('M220,120 C222,170 220,220 220,262', 'tongueline'), arrow('M124,150 L118,268', [118, 268, 93]), tool], move };
}
