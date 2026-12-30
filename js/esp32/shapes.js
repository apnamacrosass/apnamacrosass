// Solid shapes for the drawn kit: points, flat faces with their direction, and edges that know their two faces.
// x runs to the lower right of the picture, y to the upper right, z up. All sizes are about millimetres.
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const RAD = Math.PI / 180;

// ---- places and turns: 12 numbers, the three turned axes and the origin ----
export const still = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export function times(a, b) {
  const o = new Array(12);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0);
  return o;
}
export const place = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]];
export const aim = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];
export function turning([x, y, z], degrees) {
  const c = Math.cos(degrees * RAD), s = Math.sin(degrees * RAD), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0];
}

// ---- outlines in a plane, always counter-clockwise ----
export const circle = (r, n = 28, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
export function rounded(w, d, r, n = 3) {
  if (!r) return [[0, 0], [w, 0], [w, d], [0, d]]; const out = [];
  for (const [cx, cy, from] of [[w - r, r, -90], [w - r, d - r, 0], [r, d - r, 90], [r, r, 180]]) for (let i = 0; i <= n; i++) { const a = (from + 90 * i / n) * RAD; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}
const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0);
const bent = p => p.some(([x, y], i) => { const [a, b] = p[(i + 1) % p.length], [c, d] = p[(i + 2) % p.length]; return (a - x) * (d - b) - (b - y) * (c - a) < -1e-6; });

// ---- solids ----
export function shape(v, faces, { concave = false, soft = 0.88 } = {}) {
  const f = faces.map(({ i, k = 'side' }) => {
    const n = [0, 0, 0], m = [0, 0, 0];
    i.forEach((a, j) => { const p = v[a], q = v[i[(j + 1) % i.length]]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); for (let d = 0; d < 3; d++) m[d] += p[d] / i.length; });
    return { i, k, n: unit(n), m };
  }), all = new Map();
  f.forEach((face, k) => face.i.forEach((a, j) => { const b = face.i[(j + 1) % face.i.length], key = a < b ? a * 65536 + b : b * 65536 + a, e = all.get(key); if (e) e[3] = k; else all.set(key, [a, b, k, -1]); }));
  return { v, f, e: [...all.values()].map(([a, b, p, q]) => [a, b, p, q, q < 0 || dot(f[p].n, f[q].n) < soft]), concave };
}
// A plane outline pushed through space. axis z: outline in (x, y); axis x: outline in (y, z); axis y: outline in (x, z). top: smaller second end.
export function prism(outline, from, to, { axis = 'z', end = null } = {}) {
  let low = outline, high = end ?? outline; if (axis === 'y') { low = low.map(([x, z]) => [z, x]); high = high.map(([x, z]) => [z, x]); }
  if (area(low) < 0) { low = [...low].reverse(); high = [...high].reverse(); }
  const n = low.length, spin = { z: ([a, b], h) => [a, b, h], x: ([a, b], h) => [h, a, b], y: ([a, b], h) => [b, h, a] }[axis], v = [...low.map(p => spin(p, from)), ...high.map(p => spin(p, to))];
  const f = [{ i: low.map((_, k) => n + k), k: 'top' }, { i: low.map((_, k) => n - 1 - k), k: 'low' }, ...low.map((_, k) => { const q = (k + 1) % n; return { i: [k, q, n + q, n + k] }; })];
  return shape(v, f, { concave: bent(low) });
}
// One flat piece that is seen from both sides: a leaf, a page, a beam of light
export const sheet = points => ({ ...shape(points, [{ i: points.map((_, i) => i), k: 'top' }]), both: true });

// The smallest outline around points on the screen
export function hull(p) {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = list => { const h = []; for (const q of list) { while (h.length > 1) { const [ax, ay] = h.at(-2), [bx, by] = h.at(-1); if ((bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax) > 0) break; h.pop(); } h.push(q); } h.pop(); return h; };
  return s.length < 3 ? s : [...side(s), ...side(s.reverse())];
}
export function inside(x, y, p) { let is = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) is = !is; return is; }
