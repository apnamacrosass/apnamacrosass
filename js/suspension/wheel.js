// Tyre, wheel with its clamping ring, brake disc. Built around the wheel centre, axis z, outside = +z.
import { K } from './skin.js';
import { circle, poly, solid } from './shape.js';
const CROWN = [[0.963, 0], [0.961, 0.1], [0.953, 0.2], [0.932, 0.285], [0.893, 0.342], [0.84, 0.376], [0.775, 0.39], [0.7, 0.386], [0.63, 0.368], [0.565, 0.335], [0.525, 0.296], [0.515, 0.262]];

export function tyre(b) {
  const inner = [[0.5, 0.25], [0.55, 0.285], [0.63, 0.325], [0.7, 0.343], [0.775, 0.345], [0.84, 0.332], [0.88, 0.3], [0.905, 0.24], [0.912, 0.12], [0.914, 0]], side = CROWN.map(([r, z]) => [r, z]);
  const outside = [...side.slice(1).reverse().map(([r, z]) => [r, -z]), ...side].filter((_, i) => b.fine || i % 2 === 0), inside = [...inner, ...inner.slice(0, -1).reverse().map(([r, z]) => [r, -z])];
  b.is(K.side).turn(outside, b.fine ? 104 : 120, { lines: false, dark: outside.map(([, z]) => { const a = Math.abs(z); return a < 0.3 ? 0.42 : a < 0.35 ? 0.6 : a > 0.26 && a < 0.3 ? 0.7 : 1; }) });
  b.is(K.liner).turn([outside[outside.length - 1], ...inside.filter((_, i) => i % (b.fine ? 2 : 3) === 0), outside[0]], 60, { lines: false, dark: 0.45 });
  // raised rings and short bars on both side walls
  b.is(K.side); if (b.fine) for (const s of [1, -1]) b.put({ mirror: s < 0 }, () => { for (const [r, z, w] of [[0.6, 0.354, 0.012], [0.775, 0.387, 0.008]]) b.turn([[r + w, z - 0.012], [r + w * 0.6, z + 0.012], [r - w * 0.6, z + 0.012], [r - w, z - 0.012]], 80, { lines: false }); });
  // arc length along the crown → point and normal
  const run = [0]; for (let i = 1; i < CROWN.length; i++) run.push(run[i - 1] + Math.hypot(CROWN[i][0] - CROWN[i - 1][0], CROWN[i][1] - CROWN[i - 1][1]));
  const at = v => { const a = Math.abs(v); let i = 1; while (i < run.length - 1 && run[i] < a) i++; const t = (a - run[i - 1]) / (run[i] - run[i - 1]); return [CROWN[i - 1][0] + (CROWN[i][0] - CROWN[i - 1][0]) * t, CROWN[i - 1][1] + (CROWN[i][1] - CROWN[i - 1][1]) * t]; };
  const on = v => { const p = at(v), q = at(Math.max(0, Math.abs(v) - 0.03)), r = at(Math.abs(v) + 0.03), l = Math.hypot(r[0] - q[0], r[1] - q[1]); return { r: p[0], z: p[1], nr: (r[1] - q[1]) / l, nz: -(r[0] - q[0]) / l }; };
  const N = 27, step = Math.PI * 2 / N;
  // One rubber block: levels [[across, from, to], …] in arc length and pitches; high: height
  const block = (levels, side, pitch, high, cut) => {
    const put = (x, v, h) => { const s = on(v), a = (pitch + x) * step * side, r = s.r + s.nr * h; return { p: [Math.cos(a) * r, Math.sin(a) * r, side * (s.z + s.nz * h)], n: [Math.cos(a) * s.nr, Math.sin(a) * s.nr, side * s.nz] }; };
    const hv = v => high * (v < 0.3 ? 1 : Math.max(0.42, 1 - (v - 0.3) * 2.6)), c = b.fine ? 0.009 : 0, line = [...levels.map(([v, x]) => [x, v]), ...[...levels].reverse().map(([v, , x]) => [x, v])], n = levels.length;
    const shrink = ([x, v], k) => { const l = levels.find(q => q[0] === v), mx = (l[1] + l[2]) / 2, end = v === levels[0][0] ? 1 : v === levels[n - 1][0] ? -1 : 0; return [x + Math.sign(mx - x) * k / (step * 0.96), v + end * k]; };
    const top = line.map(q => { const [x, v] = shrink(q, c); return put(x, v, hv(q[1])); }), mid = line.map(([x, v]) => put(x, v, hv(v) - c)), base = line.map(q => { const [x, v] = shrink(q, -0.012); return put(x, v, -0.004); });
    b.is(K.tread); const first = b.P.length / 3; for (const q of top) b.vert(...q.p, ...q.n, q.p[0] * 2 + q.p[2], q.p[1] * 2 + q.p[2] * 1.3); const m = line.length; for (let i = 0; i + 1 < n; i++) quad(first + i, first + i + 1, first + m - 2 - i, first + m - 1 - i, top[i], top[i + 1], top[m - 1 - i]);
    function quad(p, q, r, s, A, B, C) { const u = B.p.map((x, i) => x - A.p[i]), w = C.p.map((x, i) => x - A.p[i]), k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], up = k[0] * A.n[0] + k[1] * A.n[1] + k[2] * A.n[2] > 0; if (up) { b.tri(p, q, r); b.tri(p, r, s); } else { b.tri(p, r, q); b.tri(p, s, r); } }
    const mean = top.reduce((s, q) => s.map((x, i) => x + q.p[i] / m), [0, 0, 0]);
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, A = mid[i], B = mid[j], C = base[i], D = base[j]; let nx = (B.p[1] - A.p[1]) * (C.p[2] - A.p[2]) - (B.p[2] - A.p[2]) * (C.p[1] - A.p[1]), ny = (B.p[2] - A.p[2]) * (C.p[0] - A.p[0]) - (B.p[0] - A.p[0]) * (C.p[2] - A.p[2]), nz = (B.p[0] - A.p[0]) * (C.p[1] - A.p[1]) - (B.p[1] - A.p[1]) * (C.p[0] - A.p[0]); const out = nx * (A.p[0] - mean[0]) + ny * (A.p[1] - mean[1]) + nz * (A.p[2] - mean[2]) > 0, s = out ? 1 : -1; const o = b.P.length / 3;
      for (const [q, d] of [[C, 0.34], [D, 0.34], [B, 1], [A, 1]]) b.vert(...q.p, nx * s, ny * s, nz * s, q.p[0] * 2 + q.p[2], q.p[1] * 2 + q.p[2] * 1.3, d); if (out) { b.tri(o, o + 2, o + 1); b.tri(o, o + 3, o + 2); } else { b.tri(o, o + 1, o + 2); b.tri(o, o + 2, o + 3); }
      if (c) { if (out) { b.tri(o + 3, first + i, first + j); b.tri(o + 3, first + j, o + 2); } else { b.tri(o + 3, first + j, first + i); b.tri(o + 3, o + 2, first + j); } }
    }
    if (b.fine) { b.edge(top.map(q => q.p), true); if (cut) for (const l of cut) b.edge(l.map(([x, v]) => put(x, v, hv(v) + 0.001).p)); }
  };
  for (const side of [1, -1]) for (let i = 0; i < N; i++) {
    const p = i + (side < 0 ? 0.5 : 0);
    block([[0.012, 0.04, 0.44], [0.06, 0.02, 0.57], [0.115, 0.13, 0.53], [0.148, 0.24, 0.44]], side, p, 0.062, [[[0.12, 0.07], [0.3, 0.045], [0.42, 0.1]]]);
    block([[0.03, 0.62, 0.93], [0.085, 0.63, 1.03], [0.15, 0.56, 1.09], [0.198, 0.62, 0.98]], side, p, 0.062, [[[0.66, 0.13], [0.82, 0.1], [0.96, 0.14]]]);
    block([[0.182, 0.06, 0.45], [0.25, 0.03, 0.5], [0.33, 0.03, 0.5], [0.41, 0.06, 0.47], [0.5, 0.12, 0.41]].slice(0, b.fine ? 5 : 4), side, p, 0.064, [[[0.26, 0.2], [0.24, 0.27], [0.29, 0.33]]]);
    block([[0.232, 0.58, 0.95], [0.31, 0.56, 0.97], [0.39, 0.58, 0.95], [0.45, 0.62, 0.91]].slice(0, b.fine ? 4 : 3), side, p, 0.064, [[[0.76, 0.25], [0.78, 0.31]]]);
  }
  if (b.fine) for (const s of [1, -1]) b.is(K.side).put({ mirror: s < 0 }, () => b.ring(45, 0.688, q => q.put({ rz: 0, z: 0.383 }, () => q.box(0.075, 0.018, -0.02, 0.012, { r: 0, bevel: 0.006 }))));
}

export function rim(b) {
  const q = b.fine;
  // barrel with drop centre, inner flange and the step for the clamping ring; closed profile, so that a cut shows its wall
  b.is(K.bronze).turn([[0.505, -0.3], [0.545, -0.3, 0.012], [0.545, -0.272, 0.01], [0.5, -0.262, 0.02], [0.492, -0.19, 0.02], [0.43, -0.12, 0.03], [0.43, 0.03, 0.03], [0.492, 0.12, 0.02], [0.5, 0.235, 0.01], [0.5, 0.262]], 80);
  b.is(K.bronze, 0.8).turn([[0.5, 0.262], [0.462, 0.262, 0.01], [0.462, 0.13, 0.03], [0.404, 0.04, 0.03], [0.404, -0.125, 0.03], [0.468, -0.2, 0.03], [0.47, -0.29, 0.012], [0.505, -0.3]], 80, { dark: [1, 1, 0.75, 0.5, 0.45, 0.6, 0.9, 1] });
  // clamping ring with its circle of bolts
  b.is(K.bronze).turn([[0.44, 0.262], [0.562, 0.262, 0.01], [0.562, 0.3, 0.014], [0.545, 0.312, 0.01], [0.47, 0.312, 0.012], [0.44, 0.285, 0.01], [0.44, 0.262]], 80);
  b.is(K.bolt).ring(b.fine ? 28 : 24, 0.508, () => b.put({ z: 0.312 }, () => b.bolt(0.0165, { h: 0.02, washer: q })), { from: 0.05 });
  // dished centre with eight windows between stout spokes
  const dish = (x, y, z) => { const r = Math.hypot(x, y), t = Math.min(1, Math.max(0, (r - 0.2) / 0.2)); return [x, y, z + 0.085 * t * t * (3 - 2 * t)]; }, n = 8, win = Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2, w = 0.235, p = (r, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r]; return solid(poly([p(0.235, -w * 0.72), p(0.352, -w), p(0.362, 0), p(0.352, w), p(0.235, w * 0.72)], 0.028, q ? 3 : 2)); });
  b.warp = dish; b.is(K.bronze).plate(circle(0.416, b.seg(72)), 0.02, 0.085, { holes: win, bevel: 0.013, inside: 0.55 }); b.warp = null;
  if (q) b.is(K.bronze).ring(n, 0.382, () => b.put({ z: 0.165 }, () => b.turn([[0.02, -0.02], [0.02, 0.006, 0.004], [0.012, 0.006], [0.01, -0.012], [0, -0.012]], 12, { dark: [0.6, 1, 1, 0.4, 0.3], lines: false })));
  // hub flange, nuts, cap
  b.is(K.bronze).turn([[0.215, 0.07], [0.215, 0.1, 0.012], [0.12, 0.118, 0.01], [0.12, 0.1], [0, 0.1]], 48); b.is(K.bolt).ring(8, 0.163, () => b.put({ z: 0.106 }, () => b.bolt(0.0245, { h: 0.04 })));
  b.is(K.alu).turn([[0.112, 0.09], [0.112, 0.2, 0.014], [0.092, 0.222, 0.012], [0.05, 0.226, 0.006], [0.046, 0.216], [0, 0.216]], 36); b.is(K.bolt).ring(6, 0.073, () => b.put({ z: 0.223 }, () => b.bolt(0.0095, { h: 0.012, washer: false, round: q })));
  b.is(K.bolt).put({ x: 0.0, y: -0.452, z: 0.2, rx: -0.5 }, () => b.turn([[0.011, 0], [0.011, 0.05, 0.003], [0.007, 0.052], [0.007, 0.075, 0.002], [0, 0.075]], 10, { lines: false }));
}
export function disc(b) {
  const holes = []; if (b.fine) for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) { const a = (i + k / 3) / 8 * Math.PI * 2, r = 0.262 + k * 0.045; holes.push(circle(0.0135, 6, Math.cos(a) * r, Math.sin(a) * r)); }
  for (const [z0, z1] of [[-0.2, -0.185], [-0.168, -0.153]]) b.is(K.disc).plate(circle(0.385, b.seg(56)), z0, z1, { holes: [circle(0.2, b.seg(32)), ...(z0 > -0.18 ? holes : [])], bevel: 0.003, inside: 0.4 });
  b.is(K.disc, 0.5).turn([[0.3, -0.186], [0.37, -0.186], [0.37, -0.167], [0.3, -0.167]], 40, { lines: false });
  b.is(K.alu).turn([[0.13, -0.21], [0.215, -0.2, 0.01], [0.215, -0.15, 0.01], [0.15, -0.14, 0.02], [0.14, 0.05], [0, 0.05]], 36); b.is(K.bolt).ring(8, 0.183, () => b.put({ z: -0.153 }, () => b.bolt(0.015, { h: 0.014 })));
}
