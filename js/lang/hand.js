// The outline of a hand seen from above: tapered fingers along a bent line, a palm, nails and the lines at the joints.
// Everything is a left hand; the right one is the same drawing in a mirror.
const n = x => Math.round(x * 10) / 10, pt = p => `${n(p[0])} ${n(p[1])}`;
const bump = (t, at) => Math.exp(-((t - at) ** 2) / 0.006);

function line(base, tip, bend) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], c = [(base[0] + tip[0]) / 2 - dy * bend, (base[1] + tip[1]) / 2 + dx * bend];
  return {
    at: t => [0, 1].map(k => (1 - t) ** 2 * base[k] + 2 * (1 - t) * t * c[k] + t * t * tip[k]),
    dir: t => { const v = [0, 1].map(k => (1 - t) * (c[k] - base[k]) + t * (tip[k] - c[k])), l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; },
  };
}

// One finger from its knuckle to its tip; wide and thin are half widths. Returns the paths and the place of the nail.
export function finger(base, tip, wide, thin, bend) {
  const { at, dir } = line(base, tip, bend), left = [], right = [], N = 14, half = t => wide + (thin - wide) * t + wide * 0.07 * (bump(t, 0.46) + bump(t, 0.76));
  for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = at(t), [dx, dy] = dir(t), r = i === N ? thin : half(t); left.push([x + dy * r, y - dx * r]); right.push([x - dy * r, y + dx * r]); }
  const crease = t => { const [x, y] = at(t), [dx, dy] = dir(t), r = half(t) * 0.55; return `M${pt([x + dy * r, y - dx * r])}Q${pt([x + dx * r * 0.5, y + dy * r * 0.5])} ${pt([x - dy * r, y + dx * r])}`; };
  const [dx, dy] = dir(1), w = thin * 0.62, h = thin * 0.9;
  return {
    shape: `M${left.map(pt).join('L')}A${n(thin)} ${n(thin)} 0 0 1 ${pt(right.at(-1))}L${right.reverse().map(pt).join('L')}Z`,
    lines: crease(0.47) + crease(0.77),
    nail: `M${n(-w)} ${n(h * 0.5)}Q${n(-w)} ${n(-h * 0.75)} 0 ${n(-h * 0.8)}Q${n(w)} ${n(-h * 0.75)} ${n(w)} ${n(h * 0.5)}Q0 ${n(h * 0.85)} ${n(-w)} ${n(h * 0.5)}Z`,
    place: `translate(${pt([tip[0] + dx * thin * 0.2, tip[1] + dy * thin * 0.2])}) rotate(${n(Math.atan2(dy, dx) * 180 / Math.PI + 90)})`,
  };
}

// A soft closed outline through the middle of each pair of points
export function soft(points) {
  const mid = i => { const a = points[i % points.length], b = points[(i + 1) % points.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  return `M${pt(mid(0))}${points.map((_, i) => `Q${pt(points[(i + 1) % points.length])} ${pt(mid(i + 1))}`).join('')}Z`;
}

// The hand over the keyboard, in key widths and rows. Order: little, ring, middle, index finger, thumb.
export const KNUCKLES = [[1.18, 4.3], [1.86, 4.02], [2.62, 3.9], [3.4, 4.04], [3.2, 5.2]];
export const THICK = [[0.31, 0.22], [0.34, 0.25], [0.355, 0.26], [0.345, 0.26], [0.38, 0.29]], BEND = [-0.07, -0.03, 0.01, 0.05, 0.2], THUMB = [4.45, 3.58];
export const PALM = [[0.98, 7], [0.62, 5.7], [0.7, 4.6], [1.15, 4], [1.86, 3.74], [2.62, 3.6], [3.4, 3.76], [3.86, 4.3], [3.8, 5], [3.6, 5.9], [3.2, 7]];
