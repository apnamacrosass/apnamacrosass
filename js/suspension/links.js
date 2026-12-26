// Moving metal parts: trailing arm, rocker with its bearing, push rod. Drawn in the rest position, seen from the side.
import { K } from './skin.js';
import { beam, circle, hole, hull, poly, shift, solid } from './shape.js';
import { REST as J } from './link.js';
const lerp = (a, b, t) => a + (b - a) * t;
// Shrinks a polygon by a distance for each edge: the ribs between two pockets
function inset(p, d) {
  const n = p.length, L = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Array.isArray(d) ? d[i] : d; return [a[0] - (b[1] - a[1]) / l * t, a[1] + (b[0] - a[0]) / l * t, b[0] - a[0], b[1] - a[1]]; });
  return p.map((_, i) => { const a = L[(i + n - 1) % n], b = L[i], q = a[2] * b[3] - a[3] * b[2], t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / q; return [a[0] + a[2] * t, a[1] + a[3] * t]; });
}
// Machined pocket in a face at height z: wall, round corner, floor of rough cast metal
export function pocket(b, c, z, deep, metal, floor = K.cast, dir = 1) {
  const h = hole(c), f = 0.012; if (!b.fine) { b.is(metal).skin(h, [[0, z - deep], [0, z]], { dark: [0.5, 1], lines: false }).is(floor).lid(solid(h), z - deep, { dark: 0.85 }); return; } b.put(dir < 0 ? { mirror: true } : {}, () => { b.is(metal).skin(h, [[0.002, z - deep + f * 0.6], [0, z - deep + f], [0, z - 0.008], [-0.008, z]], { dark: [0.5, 0.55, 0.85, 1], lines: false }); b.is(floor).skin(h, [[0.026, z - deep], [f, z - deep], [0.002, z - deep + f * 0.6]], { dark: [0.92, 0.55, 0.45], lines: false }).lid(solid(h), z - deep, { d: -0.026, dark: 0.95 }); b.edge(h.p.map(([x, y]) => [x, y, z]), true); });
}
// Spherical joint: round housing with a polished ball, axis z
export function eye(b, r, w, metal = K.steel) { b.is(metal).turn([[r * 0.62, -w], [r, -w, r * 0.12], [r, w, r * 0.12], [r * 0.62, w], [r * 0.7, 0], [r * 0.62, -w]], 24, { dark: [0.7, 1, 1, 0.7, 0.3, 0.7] }); b.is(K.chrome).turn([[r * 0.3, -w * 1.5], [r * 0.42, -w * 1.5, 0.004], [r * 0.6, -w * 0.62], [r * 0.68, 0], [r * 0.6, w * 0.62], [r * 0.42, w * 1.5, 0.004], [r * 0.3, w * 1.5]], 16, { lines: false }); }
// Through bolt: head outside, nut inside
export function pin(b, [x, y], r, z0, z1, kind = K.bolt) { b.put({ x, y }, () => { b.is(K.bolt).rod(r * 0.62, z0, z1, { n: 12, lines: false }); b.put({ z: z1 }, () => b.is(kind).bolt(r, { h: r * 0.95 })); b.put({ z: z0, ry: Math.PI }, () => { b.is(K.bolt).bolt(r, { h: r * 1.05 }); b.is(K.thread).turn([[r * 0.5, 0], [r * 0.5, r * 1.9, 0.004], [0, r * 1.9]], 10, { lines: false }); }); }); }

export function arm(b) {
  const at = s => [lerp(J.P[0], J.W[0], s), lerp(J.P[1], J.W[1], s) + 0.045 * Math.sin(Math.PI * s)], half = s => 0.15 + 0.115 * Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.75, B = beam(at, half), L = B.len, sx = x => (x - J.P[0]) / (J.W[0] - J.P[0]);
  // two bronze side plates with a truss of ribs; the shocks and the push rod stand between them
  const top = [0.075, sx(J.C[0]), 0.375, sx(J.B[0]), 0.66, 0.79, sx(J.A[0]), 0.955], low = [0.15, 0.3, 0.45, 0.6, 0.725, 0.84, 0.925], rim = 0.042, rib = 0.016, cells = [];
  const T = s => [s * L, half(s)], U = s => [s * L, -half(s)]; for (let i = 0; i < low.length; i++) { cells.push([[T(top[i + 1]), T(top[i]), U(low[i])], [rim, rib, rib]]); if (i + 1 < low.length) cells.push([[U(low[i]), U(low[i + 1]), T(top[i + 1])], [rim, rib, rib]]); }
  const flat = cells.map(([p, d]) => inset(p, d)).filter(p => p.length), pockets = flat.map(p => B.bend(p.map(([x, y]) => [x / L, y / half(x / L)]), 0.035, b.fine ? 2 : 1, b.fine ? 4.5 : 12)), n = b.fine ? 30 : 12, cut = b.fine ? 0.008 : 0, line = B.strip(0.012, 0.972, n);
  for (const s of [1, -1]) b.put(s < 0 ? { mirror: true } : {}, () => {
    b.is(K.bronze).skin(line, [[-0.012, 0.1], [0, 0.112], [0, 0.168], [-0.014, 0.182]], { lines: false }).lid(line, 0.182, { holes: pockets, d: -0.014, dh: -cut }); b.lid(line, 0.1, { d: -0.012, up: false, dark: 0.5 }); b.edge(shift(line, -0.012).map(p => [...p, 0.182]), true); b.edge(line.p.map(p => [...p, 0.112]), true);
    for (const p of pockets) pocket(b, p, 0.182, 0.048, K.bronze);
    // bolts where the ribs meet
    for (const [i, x] of low.entries()) { const [px, py] = B.on(x, -half(x) + 0.062); if (i < 6) b.put({ x: px, y: py }, () => { b.is(K.bronze).turn([[0.046, 0.13], [0.046, 0.19, 0.006], [0, 0.19]], 14); b.put({ z: 0.19 }, () => b.is(K.bolt).bolt(0.02, { h: 0.018, washer: false, round: true })); }); }
    for (const x of [top[2], top[4], top[5]]) { const [px, py] = B.on(x, half(x) - 0.06); b.put({ x: px, y: py }, () => { b.is(K.bronze).turn([[0.044, 0.13], [0.044, 0.19, 0.006], [0, 0.19]], 14); b.put({ z: 0.19 }, () => b.is(K.bolt).bolt(0.019, { h: 0.018, washer: false, round: true })); }); }
    // bosses of the shock mounts
    for (const p of [J.C, J.B, J.A]) b.put({ x: p[0], y: p[1] }, () => b.is(K.bronze).turn([[0.04, 0.12], [0.088, 0.12], [0.088, 0.202, 0.01], [0.04, 0.202]], 28));
    if (s > 0) for (const p of [J.C, J.B, J.A]) pin(b, p, 0.045, -0.202, 0.202, K.bronze);
  });
  // steel box between the plates, closed at the bottom
  b.is(K.dark, 0.8).plate(lowerHalf(B, half, b.fine ? 30 : 14), -0.1, 0.1, { bevel: 0.004 });
  // bearing in front, clamp for the axle behind
  b.put({ x: J.P[0], y: J.P[1] }, () => { b.is(K.steel).turn([[0.07, -0.2], [0.165, -0.2, 0.014], [0.165, 0.2, 0.014], [0.07, 0.2]], 40); b.is(K.liner).turn([[0.04, -0.19], [0.07, -0.19], [0.07, 0.19], [0.04, 0.19]], 24, { lines: false }); b.is(K.bolt).ring(8, 0.118, () => { b.put({ z: 0.2 }, () => b.bolt(0.0145, { h: 0.012, washer: false, round: true })); }); });
  b.put({ x: J.W[0], y: J.W[1] }, () => { b.is(K.alu).turn([[0.13, -0.225], [0.245, -0.225, 0.016], [0.245, 0.215, 0.016], [0.13, 0.215]], 48); for (const s of [1, -1]) b.put({ z: s > 0 ? 0.215 : -0.225, rx: s > 0 ? 0 : Math.PI }, () => b.is(K.bolt).ring(12, 0.19, () => b.bolt(0.017, { h: 0.017 }))); });
  b.put({ x: 0.05, y: J.P[1] }, () => b.is(K.alu).box(0.24, 0.03, -0.1, 0.1, { y: 0.135, r: 0.008, bevel: 0.006 }));                                   // landing plate of the bump stop
}
// Outline of the lower part of the beam
function lowerHalf(B, half, n) { const p = []; for (let i = 0; i <= n; i++) { const s = 0.03 + 0.925 * i / n; p.push(B.on(s, -half(s) + 0.016)); } for (let i = n; i >= 0; i--) { const s = 0.03 + 0.925 * i / n; p.push(B.on(s, -half(s) * (0.45 + 0.25 * Math.sin(Math.PI * s)))); } return poly(p, 0.004, 1); }

export function rocker(b) {
  const [H, R, c, d] = [J.H, J.R, J.c, J.b], Q = [H, [0.26, 4.1], R], at = t => [0, 1].map(k => (1 - t) ** 2 * Q[0][k] + 2 * t * (1 - t) * Q[1][k] + t * t * Q[2][k]), half = s => lerp(0.275, 0.115, Math.max(0, s) ** 1.05), B = beam(at, half), L = B.len, n = b.fine ? 28 : 12;
  // light metal arm with through pockets and a thin inner web
  const T = s => [s * L, half(s)], U = s => [s * L, -half(s)], nodes = [[0.15, 0.245, 0.35, 0.445, 0.54, 0.625]], q = nodes[0], cells = [[[T(q[1] + 0.02), T(q[0] - 0.015), U(q[0] + 0.05)], [0.04, 0.02, 0.015]], [[U(q[0] + 0.03), U(q[2] - 0.02), T(q[1])], [0.04, 0.015, 0.015]], [[T(q[3] - 0.01), T(q[1] - 0.005), U(q[2] - 0.01)], [0.04, 0.015, 0.015]], [[U(q[2] - 0.01), U(q[4] - 0.02), T(q[3])], [0.04, 0.015, 0.015]], [[T(q[5]), T(q[3]), U(q[4]), U(q[5])], [0.04, 0.015, 0.04, 0.02]]];
  const wins = cells.map(([p, d2]) => B.bend(inset(p, d2).map(([x, y]) => [x / L, y / half(x / L)]), 0.04, b.fine ? 3 : 1, b.fine ? 3.4 : 8)), line = B.strip(0.05, 0.93, n), z = 0.092, w = 0.034;
  b.is(K.alu).skin(line, [[-0.014, -z], [0, -z + 0.014], [0, z - 0.014], [-0.014, z]], { lines: false }); for (const up of [true, false]) { b.lid(line, up ? z : -z, { holes: wins, d: -0.014, up }); b.edge(shift(line, -0.007).map(p => [...p, up ? z : -z]), true); }
  for (const v of wins) { const h = hole(v); b.skin(h, [[-0.014, -z], [0, -z + 0.014], [0, -w - 0.006], [0.02, -w], [0.02, w], [0, w + 0.006], [0, z - 0.014], [-0.014, z]], { dark: [1, 0.85, 0.5, 0.62, 0.62, 0.5, 0.85, 1], lines: false }); for (const s of [z, -z]) b.edge(h.p.map(([x, y]) => [x, y, s]), true); for (const s of [w, -w]) b.edge(shift(h, 0.02).map(p => [...p, s]), true); }
  // bronze end: two cheeks with a rough pocket and three bolts, the push rod sits between them
  const s0 = 0.61, end = B.strip(s0, 1, b.fine ? 14 : 6), cave = B.bend([[s0 + 0.035, -0.62], [0.9, -0.42], [0.9, 0.42], [s0 + 0.035, 0.62]], 0.03, b.fine ? 3 : 1, b.fine ? 3 : 6);
  for (const s of [1, -1]) b.put(s < 0 ? { mirror: true } : {}, () => {
    b.is(K.bronze).skin(end, [[-0.004, z + 0.002], [0, z + 0.006], [0, z + 0.058], [-0.016, z + 0.076]], { lines: false }).lid(end, z + 0.076, { holes: [cave], d: -0.016, dh: b.fine ? -0.008 : 0 }).lid(end, z + 0.002, { d: -0.004, up: false }); b.edge(shift(end, -0.012).map(p => [...p, z + 0.074]), true); pocket(b, cave, z + 0.076, 0.042, K.bronze);
    for (const x of [s0 + 0.075, 0.775, 0.86]) { const [px, py] = B.on(x, 0); b.put({ x: px, y: py }, () => { b.is(K.bronze).turn([[0.046, z + 0.03], [0.04, z + 0.074, 0.006], [0, z + 0.074]], 20); b.put({ z: z + 0.074 }, () => b.is(K.bronze).bolt(0.024, { h: 0.02 })); }); }
    b.put({ x: R[0], y: R[1] }, () => b.is(K.bronze).turn([[0.05, z - 0.03], [0.125, z - 0.03, 0.008], [0.13, z + 0.082, 0.012], [0.05, z + 0.082]], 36));
  });
  pin(b, R, 0.072, -z - 0.082, z + 0.082, K.bronze);
  // short levers on both sides hold the shocks
  const lever = hull([[...H, 0.262], [...c, 0.098], [...d, 0.115]], b.fine ? 46 : 22), mid = poly([[H[0] - 0.33, H[1] + 0.115], [c[0] + 0.155, c[1] - 0.02], [d[0] - 0.045, d[1] + 0.165]], 0.035, b.fine ? 4 : 2);
  for (const s of [1, -1]) b.put(s < 0 ? { mirror: true } : {}, () => { b.is(K.alu).plate(lever, z + 0.012, z + 0.062, { holes: [mid, circle(0.05, b.seg(16), ...c), circle(0.05, b.seg(16), ...d)], bevel: 0.01 }); for (const p of [c, d]) b.put({ x: p[0], y: p[1] }, () => b.is(K.alu).turn([[0.045, z + 0.03], [0.082, z + 0.03], [0.078, z + 0.082, 0.008], [0.045, z + 0.082]], 28)); });
  pin(b, c, 0.044, -z - 0.082, z + 0.082); pin(b, d, 0.044, -z - 0.082, z + 0.082);
  // bearing barrel through the frame, bronze cap with a circle of bolts
  b.put({ x: H[0], y: H[1] }, () => {
    b.is(K.steel).turn([[0, -0.44], [0.2, -0.44, 0.01], [0.2, -0.2, 0.02], [0.262, -0.19, 0.012], [0.262, z + 0.09, 0.012], [0.2, z + 0.1]], 48); b.is(K.alu).turn([[0.2, z + 0.06], [0.232, z + 0.06], [0.232, 0.25, 0.01], [0.2, 0.25]], 48);
    b.is(K.bronze).turn([[0.2, 0.25], [0.25, 0.25, 0.01], [0.25, 0.292, 0.012], [0.178, 0.296, 0.014], [0.162, 0.33, 0.02], [0.092, 0.405, 0.014], [0.05, 0.41, 0.006], [0.044, 0.4], [0, 0.4]], 56); b.is(K.bolt).ring(12, 0.214, () => b.put({ z: 0.294 }, () => b.bolt(0.0165, { h: 0.018, round: true }))); b.put({ z: 0.4 }, () => b.is(K.bolt).bolt(0.024, { h: 0.024 }));
    b.is(K.bolt).ring(12, 0.231, () => b.put({ z: -0.19, rx: Math.PI }, () => b.bolt(0.014, { h: 0.014, washer: false })));
  });
}

// Silver tube with a spherical joint at both ends; also used for the upper links
export function rodLink(b, A, R, { r = 0.07, z = 0, z2 = z, e = 0.082, w = 0.042 } = {}) {
  const hex = poly(Array.from({ length: 6 }, (_, i) => [r * 0.92 * Math.cos(i * 1.0472), r * 0.92 * Math.sin(i * 1.0472)]));
  b.line([A[0], A[1], z], [R[0], R[1], z2], (_, l) => {
    for (const s of [0, 1]) b.put(s ? { z: l, rx: Math.PI } : {}, () => { b.is(K.bolt).turn([[r * 0.5, e * 0.7], [r * 0.5, e * 2.6]], 14, { lines: false }); b.put({ z: e * 1.85 }, () => b.skin(hex, [[-0.008, 0], [0, 0.008], [0, 0.03], [-0.008, 0.038]]).lid(hex, 0.038, { d: -0.008 }).lid(hex, 0, { d: -0.008, up: false })); });
    b.is(K.steel).turn([[0, e * 2.35], [r * 0.72, e * 2.35, 0.006], [r * 0.78, e * 2.9, 0.01], [r, e * 4, 0.02], [r, l - e * 4, 0.02], [r * 0.78, l - e * 2.9, 0.01], [r * 0.72, l - e * 2.35, 0.006], [0, l - e * 2.35]], 22);
  });
  b.put({ x: A[0], y: A[1], z }, () => eye(b, e, w)); b.put({ x: R[0], y: R[1], z: z2 }, () => eye(b, e, w));
}
