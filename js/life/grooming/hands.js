// Hands, put together from fingers, so that they can take every position of the washing guide of the World Health Organization
import { G, P, R, O, RAD, tube, at, arrow, round, drops, foam, shine, tap } from './ink.js';

const FINGER = [[-26, -28, 60, -6, 18], [-9, -31, 69, -2, 18.5], [9, -30, 63, 2.5, 17.5], [25.5, -22, 47, 9, 15]]; // foot x and y, length, lean, width
const PALM = 'M-23,56 C-28,36 -37,10 -35,-26 Q-33,-37 -24,-37 L22,-36 Q35,-36 35,-22 C38,4 28,36 22,56 Z';
// The parts of a right hand with the fingers up; its middle lies at 0,0. palm: seen from the inside
export function parts({ palm, spread = 1, thumb = 1, short = 1, arm = 130, wide = 46 } = {}) {
  const fingers = FINGER.map(([x, y, l, a, w]) => { const r = a * spread * RAD, L = l * short, tx = x + Math.sin(r) * L, ty = y - Math.cos(r) * L, mark = palm ? [.42, .72].map(k => P(`M-${w * .34},0 h${w * .68}`, 'crease', { transform: at((x + (tx - x) * k).toFixed(1), (y + (ty - y) * k).toFixed(1), a * spread) })) : [R(-w * .3, -w * .42, w * .6, 12, 4.5, 'nail')]; if (!palm) mark[0].setAttribute('transform', at(tx.toFixed(1), ty.toFixed(1), a * spread)); return [...tube(`M${x},${y + 8} L${tx.toFixed(1)},${ty.toFixed(1)}`, w), ...mark]; });
  const a1 = -(26 + 26 * thumb) * RAD, a2 = a1 + 24 * RAD, jx = -25 + Math.sin(a1) * 36, jy = 20 - Math.cos(a1) * 36, kx = jx + Math.sin(a2) * 25, ky = jy - Math.cos(a2) * 25;
  const big = [...tube(`M-20,24 L${jx.toFixed(1)},${jy.toFixed(1)} L${kx.toFixed(1)},${ky.toFixed(1)}`, 20)]; if (!palm) { const n = R(-6, -8, 12, 13, 5, 'nail'); n.setAttribute('transform', at(kx.toFixed(1), ky.toFixed(1), a2 / RAD)); big.push(n); }
  const [armEdge, armBody] = tube(`M-.5,50 L-.5,${arm}`, wide);
  return { below: [armEdge, P(PALM, 'line skin')], fingers, thumb: big, above: [armBody, P(PALM, 'plain'), ...(palm ? [P('M-32,-10 C-16,-3 10,-6 31,-17 M-24,-20 C-6,-2 -6,22 -13,37 M-30,3 C-14,8 6,8 22,18', 'crease')] : [P('M-31,-26 q5,-5 10,0 M-14,-29 q5,-5 10,0 M4,-28 q5,-5 10,0 M20,-20 q5,-5 9,0', 'crease')])] };
}
export const hand = o => { const p = parts(o); return G(null, p.below, p.thumb, p.fingers, p.above); };
const put = (where, o) => G(where, hand(o));
const rub = (...kids) => G({ class: 'gr-rub' }, ...kids), spin = (...kids) => G({ class: 'gr-spin' }, ...kids);

const under = [[150, 205, 62], [312, 212, -62]];
const both = o => [put(at(312, 212, -62, 1.15, -1), { spread: .8, thumb: .3, ...o }), put(at(150, 204, 62, 1.15), { spread: .8, thumb: .3, ...o })];
export const HANDS = {
  wet: () => [tap(176), ...both(), drops([212, 286], [244, 300, .8], [268, 280], [186, 298, .7])],
  soap: () => [put(at(196, 214, -26, 1.3), { palm: 1, spread: 1.4, thumb: 1.3 }), G({ class: 'gr-in' }, foam([196, 214, 15], [214, 222, 11], [200, 232, 12], [182, 228, 9])), G(at(318, 60), ...pump()), arrow('M262,96 C246,120 232,146 220,170', [220, 170, 118])],
  gel: () => [put(at(196, 214, -26, 1.3), { palm: 1, spread: 1.4, thumb: 1.3 }), P('M176,214 C176,198 200,194 214,204 C230,214 220,236 200,236 C184,236 176,226 176,214 Z', 'gel'), G(at(318, 60), ...pump('gel')), arrow('M262,96 C246,120 232,146 220,170', [220, 170, 118])],
  palms: () => [put(at(276, 206, 20, 1.25, -1), { palm: 1, spread: .7, thumb: .4 }), rub(put(at(206, 210, -12, 1.25), { spread: .6, thumb: .3 })), arrow('M112,190 L92,96', [92, 96, -102], [112, 190, 78])],
  backs: () => [put(at(198, 176, -16, 1.22), { spread: 2.7, thumb: 1.4 }), rub(put(at(252, 226, 12, 1.22, -1), { spread: 2.7, thumb: 1.2 })), arrow('M352,214 L374,118', [374, 118, -77], [352, 214, 103])],
  lace: () => { const a = parts({ spread: 1.7, thumb: .2, short: 1.08 }), b = parts({ spread: 1.7, thumb: .2, short: 1.08 }), L = at(150, 218, 60, 1.25), R0 = at(310, 218, -60, 1.25, -1); return [G(L, a.below, a.thumb), G(R0, b.below, b.thumb), ...[0, 1, 2, 3].flatMap(i => [G(L, a.fingers[i]), G(R0, b.fingers[i])]), G(L, a.above), G(R0, b.above), arrow('M178,58 L282,58', [282, 58, 0], [178, 58, 180])]; },
  hooks: () => { const a = parts({ spread: .3, thumb: .9, short: .8 }), b = parts({ spread: .3, thumb: .9, short: .8 }), L = at(128, 188, 84, 1.38), M = at(332, 200, -84, 1.38, -1); return [G(L, a.below, a.thumb), G(M, b.below, b.thumb), ...[0, 1, 2, 3].flatMap(i => [G(M, b.fingers[i]), G(L, a.fingers[i])]), G(L, a.above), G(M, b.above), arrow('M180,46 L280,46', [280, 46, 0], [180, 46, 180])]; },
  thumbs: () => [put(at(176, 214, -30, 1.25, -1), { spread: .5, thumb: 1.2 }), spin(G(at(268, 196, 26), ...fist())), round(300, 120, 40)],
  tips: () => [put(at(214, 222, -58, 1.3), { palm: 1, spread: .7, thumb: 1.3 }), spin(put(at(300, 88, 214, 1.12), { spread: -1.5, thumb: .1 })), round(216, 210, 60)],
  rinse: () => [tap(176), ...both(), foam([176, 264, 9], [196, 280, 7], [284, 270, 8], [262, 290, 6]), drops([212, 286], [244, 300, .8], [230, 262], [186, 304, .7])],
  dry: () => [...both(), P('M150,118 C190,104 270,104 312,120 C322,166 326,220 316,286 C280,296 262,284 232,292 C204,298 176,288 142,292 C134,232 138,168 150,118 Z', 'cloth'), P('M146,146 C190,134 272,134 318,148 M146,160 C190,148 272,148 319,162 M178,112 C172,170 176,232 172,288 M280,110 C286,176 288,230 282,286', 'fold'), shine([106, 96], [364, 92, 1.2], [378, 128, .7])],
};
// Four fingers closed around something that lies along the x axis, with the arm to the right below
function fist() { return [...tube('M30,16 L110,86', 46), P('M-34,-12 Q-34,-34 -10,-34 L22,-34 Q44,-32 44,-8 L42,26 Q38,44 16,44 L-14,44 Q-34,42 -34,22 Z', 'line skin'), P('M-34,-12 Q-34,-34 -10,-34 L22,-34 Q44,-32 44,-8 L42,26 Q38,44 16,44 L-14,44 Q-34,42 -34,22 Z', 'plain'), ...[-24, -8, 8, 24].flatMap(x => tube(`M${x},-20 Q${x - 3},4 ${x},24`, 15))]; }
export function pump(kind = 'soap') { return [P('M-30,34 Q-30,22 -18,20 L18,20 Q30,22 30,34 L30,116 Q30,126 20,126 L-20,126 Q-30,126 -30,116 Z', kind === 'gel' ? 'clear' : 'thing'), R(-9, 4, 18, 18, 3, 'metal'), P('M0,6 L0,-10 L-40,-10 L-46,2', 'pipe'), P(kind === 'gel' ? 'M-30,58 L30,58 L30,116 Q30,126 20,126 L-20,126 Q-30,126 -30,116 Z' : 'M-22,56 h44 v42 h-44 Z', kind === 'gel' ? 'gel' : 'label')]; }
