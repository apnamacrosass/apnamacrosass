// Geometry kit of the suspension model. Every solid is a swept outline, a turned profile or a bent tube, with real
// bevels: the big faces keep their own normals and the narrow bevel blends between them, so one strip looks round.
const TAU = Math.PI * 2;

// ---- outlines: { p: points, n: outward normals }. Counter-clockwise = solid, clockwise = hole ----------------
export const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
export function circle(r, n, x = 0, y = 0) { const c = { p: [], n: [] }; for (let i = 0; i < n; i++) { const a = i / n * TAU, u = [Math.cos(a), Math.sin(a)]; c.p.push([x + u[0] * r, y + u[1] * r]); c.n.push(u); } return c; }
export const hole = c => (area(c.p) > 0 ? { p: [...c.p].reverse(), n: [...c.n].reverse().map(([x, y]) => [-x, -y]) } : c);
export const solid = c => (area(c.p) < 0 ? { p: [...c.p].reverse(), n: [...c.n].reverse().map(([x, y]) => [-x, -y]) } : c);
// Where a point goes when the outline is moved by one unit: along its normal, at a sharp corner along the mitre
const way = c => (c.o ??= c.turned ? c.n : c.p.map((p, i) => {
  const N = c.p.length, near = [(i + 1) % N, (i + N - 1) % N].find(j => c.p[j][0] === p[0] && c.p[j][1] === p[1]); if (near === undefined) return c.n[i];
  const a = c.n[i], b = c.n[near], k = Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
}));
export const shift = (c, d) => { const o = way(c); return c.p.map(([x, y], i) => [x + o[i][0] * d, y + o[i][1] * d]); };
// A polygon with a radius at every corner: [[x, y, r?], …]
export function poly(pts, r = 0, steps = 3) {
  if (area(pts) < 0) pts = [...pts].reverse(); const c = { p: [], n: [] }, N = pts.length;
  for (let i = 0; i < N; i++) {
    const a = pts[(i + N - 1) % N], b = pts[i], d = pts[(i + 1) % N], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(d[0] - b[0], d[1] - b[1]);
    const u = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], v = [(d[0] - b[0]) / l2, (d[1] - b[1]) / l2], phi = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    let R = b[2] ?? r; const t = Math.min(R * Math.tan(Math.abs(phi) / 2), 0.48 * Math.min(l1, l2)); if (Math.abs(phi) < 1e-3) { c.p.push([b[0], b[1]]); c.n.push([u[1], -u[0]]); continue; }
    R = t / Math.tan(Math.abs(phi) / 2); const s = Math.sign(phi), C = [b[0] - u[0] * t - u[1] * R * s, b[1] - u[1] * t + u[0] * R * s], k = R > 0 ? Math.max(1, Math.round(steps * Math.abs(phi) / 1.57)) : 1;
    for (let j = 0; j <= k; j++) { const g = phi * j / k, e = [u[0] * Math.cos(g) - u[1] * Math.sin(g), u[0] * Math.sin(g) + u[1] * Math.cos(g)], m = [e[1], -e[0]]; c.p.push([C[0] + m[0] * R * s, C[1] + m[1] * R * s]); c.n.push(m); }
  }
  return c;
}
// Convex skin around circles [[x, y, r], …]: levers, lugs, brackets
export function hull(cs, n = 40) {
  const best = a => { let k = 0, m = -1e9; cs.forEach((c, i) => { const h = c[0] * Math.cos(a) + c[1] * Math.sin(a) + c[2]; if (h > m) { m = h; k = i; } }); return k; }, c = { p: [], n: [] };
  const put = (k, a) => { const u = [Math.cos(a), Math.sin(a)]; c.p.push([cs[k][0] + u[0] * cs[k][2], cs[k][1] + u[1] * cs[k][2]]); c.n.push(u); };
  let old = best(0); for (let i = 0; i < n; i++) { let a = i / n * TAU, b = (i + 1) / n * TAU; put(old, a); const next = best(b % TAU); if (next !== old) { for (let q = 0; q < 24; q++) { const m = (a + b) / 2; if (best(m) === old) a = m; else b = m; } put(old, a); put(best(b), b); old = next; } }
  return c;
}
// Normals for any closed line of points; corners sharper than the limit stay sharp
export function smooth(p, limit = 0.6) {
  if (area(p) < 0) p = [...p].reverse(); const c = { p: [], n: [] }, N = p.length, seg = p.map((a, i) => { const b = p[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, l]; });
  for (let i = 0; i < N; i++) { const a = seg[(i + N - 1) % N], b = seg[i]; if (a[0] * b[0] + a[1] * b[1] > limit) { const m = [a[0] * a[2] + b[0] * b[2], a[1] * a[2] + b[1] * b[2]], l = Math.hypot(...m); c.p.push(p[i]); c.n.push([m[0] / l, m[1] / l]); } else { c.p.push(p[i], p[i]); c.n.push([a[0], a[1]], [b[0], b[1]]); } }
  return c;
}
// A curved beam: at(s) gives its middle line, half(s) its half width. strip() is its outline, bend() puts a flat drawing on it.
export function beam(at, half) {
  const len = (() => { let l = 0, o = at(0); for (let i = 1; i <= 60; i++) { const q = at(i / 60); l += Math.hypot(q[0] - o[0], q[1] - o[1]); o = q; } return l; })();
  const on = (s, y) => { const e = 1e-3, a = at(s - e), b = at(s + e), l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = at(s); return [m[0] - (b[1] - a[1]) / l * y, m[1] + (b[0] - a[0]) / l * y]; };
  return { len, on, half,
    strip(s0, s1, n, inset = 0) { const p = []; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; p.push(on(s, -half(s) + inset)); } for (let i = n; i >= 0; i--) { const s = s0 + (s1 - s0) * i / n; p.push(on(s, half(s) - inset)); } return smooth(p); },
    // corners [[s, w −1…1, r?]], w is a share of the half width; edges are split so that they follow the curve
    bend(corners, r, steps = 3, cut = 5) {
      const flat = poly(corners.map(([s, w, q]) => [s * len, w * half(s), q ?? r]), r, steps).p, p = [];
      flat.forEach((a, i) => { const b = flat[(i + 1) % flat.length], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (len / 60 * cut))); for (let j = 0; j < k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, y = a[1] + (b[1] - a[1]) * j / k; p.push(on(x / len, y)); } });
      return smooth(p, 0.35);
    } };
}
// Rounds the corners of an open profile: [[out, up, r?], …]
function fillet(P, fine) {
  const out = []; for (let i = 0; i < P.length; i++) {
    const b = P[i], r = b[2]; if (!r || !i || i === P.length - 1 || (!fine && r < 0.013)) { out.push([b[0], b[1], !!i && i < P.length - 1]); continue; }
    const a = P[i - 1], d = P[i + 1], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(d[0] - b[0], d[1] - b[1]), u = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], v = [(d[0] - b[0]) / l2, (d[1] - b[1]) / l2], phi = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    const t = Math.min(r * Math.tan(Math.abs(phi) / 2), 0.499 * Math.min(l1, l2)), R = t / Math.tan(Math.abs(phi) / 2), s = Math.sign(phi), C = [b[0] - u[0] * t - u[1] * R * s, b[1] - u[1] * t + u[0] * R * s], k = R > 0.035 && fine ? (R > 0.09 ? 5 : 3) : 1;
    for (let j = 0; j <= k; j++) { const g = phi * j / k, e = [u[0] * Math.cos(g) - u[1] * Math.sin(g), u[0] * Math.sin(g) + u[1] * Math.cos(g)]; out.push([C[0] + e[1] * R * s, C[1] - e[0] * R * s, j === 0]); }
  }
  return out;
}

// ---- a bag of triangles for one rigid piece -------------------------------------------------------------------
export class Bag {
  constructor(T, fine, origin = [0, 0, 0]) { Object.assign(this, { T, fine, origin, P: [], N: [], U: [], K: [], I: [], E: [], kind: 0, dark: 1, m: new T.Matrix4(), warp: null }); this.v = new T.Vector3(); this.nm = new T.Matrix3(); this.flip = false; }
  seg(n) { return Math.max(n < 10 ? 5 : 7, Math.round(this.fine ? (n > 34 ? 34 + (n - 34) * 0.5 : n) : n * 0.38)); }
  is(kind, dark = 1) { this.kind = kind; this.dark = dark; return this; }
  // Runs draw() with a moved and turned drawing board
  put(o, draw) {
    const T = this.T, old = this.m, m = o.isMatrix4 ? o : new T.Matrix4().compose(new T.Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, o.order ?? 'XYZ')), new T.Vector3(1, 1, o.mirror ? -1 : 1));
    this.m = old.clone().multiply(m); this.sync(); draw(this); this.m = old; this.sync(); return this;
  }
  sync() { this.nm.setFromMatrix4(this.m); this.flip = this.m.determinant() < 0; }
  // Board whose z axis runs from a to b
  line(a, b, draw) { const T = this.T, A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(); return this.put(new T.Matrix4().compose(A, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.divideScalar(l)), new T.Vector3(1, 1, 1)), () => draw(this, l)); }
  vert(x, y, z, nx, ny, nz, u, v, dark = 1) {
    if (this.warp) [x, y, z] = this.warp(x, y, z); const q = this.v.set(x, y, z).applyMatrix4(this.m), o = this.origin; this.P.push(q.x - o[0], q.y - o[1], q.z - o[2]);
    q.set(nx, ny, nz).applyMatrix3(this.nm).normalize(); this.N.push(q.x, q.y, q.z); this.U.push(u, v); this.K.push(this.kind, Math.round(255 * Math.min(1, this.dark * dark))); return this.P.length / 3 - 1;
  }
  tri(a, b, c) { const P = this.P, same = (i, j) => P[i * 3] === P[j * 3] && P[i * 3 + 1] === P[j * 3 + 1] && P[i * 3 + 2] === P[j * 3 + 2]; if (same(a, b) || same(b, c) || same(a, c)) return; if (this.flip) this.I.push(a, c, b); else this.I.push(a, b, c); }
  edge(pts, closed) { const o = this.origin, w = pts.map(([x, y, z]) => { if (this.warp) [x, y, z] = this.warp(x, y, z); this.v.set(x, y, z).applyMatrix4(this.m); return [this.v.x - o[0], this.v.y - o[1], this.v.z - o[2]]; }); for (let i = 0; i + 1 < w.length + (closed ? 1 : 0); i++) this.E.push(...w[i], ...w[(i + 1) % w.length]); }

  // Skin between an outline and a profile [[outward, up, radius?], …]; dark: shade for each profile point; lines: draw the corner lines
  skin(c, prof, { dark = null, lines = true, scale = 1, open = false, dim = null } = {}) {
    if (typeof dark === 'number') dark = prof.map(() => dark); const P = fillet(prof, this.fine), n = P.length, m = c.p.length, seg = []; let shade = dark;
    if (dark && n !== prof.length) { // spread the shades over the rounded corners by height along the profile
      const run = q => { let s = 0; return q.map((a, i) => (s += i ? Math.hypot(a[0] - q[i - 1][0], a[1] - q[i - 1][1]) : 0)); }, a = run(prof), b = run(P), k = a[a.length - 1] / (b[b.length - 1] || 1); shade = b.map(x => { x *= k; let i = 1; while (i < a.length - 1 && a[i] < x) i++; const t = (x - a[i - 1]) / (a[i] - a[i - 1] || 1); return dark[i - 1] + (dark[i] - dark[i - 1]) * Math.min(1, Math.max(0, t)); });
    }
    for (let j = 0; j + 1 < n; j++) { const dx = P[j + 1][0] - P[j][0], dz = P[j + 1][1] - P[j][1], l = Math.hypot(dx, dz) || 1e-9; seg.push([dz / l, -dx / l, l]); }
    const R = Math.max(...P.map(q => Math.abs(q[0]))), around = [0]; for (let i = 1; i <= m; i++) { const a = c.p[i - 1], b = c.p[i % m], x = c.n[i - 1], y = c.n[i % m]; around.push(around[i - 1] + Math.hypot(b[0] - a[0] + (y[0] - x[0]) * R * scale, b[1] - a[1] + (y[1] - x[1]) * R * scale)); }
    const o = way(c); let run = 0; const row = (j, a, b) => { const first = this.P.length / 3, [d, z] = P[j], s = (shade?.[j] ?? 1); for (let i = 0; i <= m; i++) { const q = c.p[i % m], u = c.n[i % m], e = o[i % m]; this.vert(q[0] + e[0] * d, q[1] + e[1] * d, z, u[0] * a, u[1] * a, b, around[i], run, s * (dim ? dim[i % m] : 1)); } return first; };
    const up = [], down = []; for (let j = 0; j < n; j++) {
      const a = seg[j - 1], b = seg[j]; if (j) run += a[2];
      if (a && b && a[0] * b[0] + a[1] * b[1] > 0.6) { const w = [a[0] * a[2] + b[0] * b[2], a[1] * a[2] + b[1] * b[2]], l = Math.hypot(...w); down[j] = up[j] = row(j, w[0] / l, w[1] / l); }
      else { if (a) down[j] = row(j, a[0], a[1]); if (b) up[j] = row(j, b[0], b[1]); }
      if (lines && P[j][2] && a && b && (a[0] * b[0] + a[1] * b[1] < 0.82)) this.edge(shift(c, P[j][0]).map(q => [...q, P[j][1]]), true);
    }
    for (let j = 0; j + 1 < n; j++) { const A = up[j], B = down[j + 1]; for (let i = 0; i < m - (open ? 1 : 0); i++) { this.tri(A + i, A + i + 1, B + i + 1); this.tri(A + i, B + i + 1, B + i); } }
    return this;
  }
  // Flat face inside an outline, with holes; d shifts the outline inwards (the width of a bevel), dh the holes
  lid(c, z, { holes = [], d = 0, dh = d, up = true, dark = 1 } = {}) {
    const V = this.T.Vector2, clean = (c, d) => { const p = []; shift(c, d).forEach(([x, y]) => { const o = p[p.length - 1]; if (!o || Math.hypot(o.x - x, o.y - y) > 1e-6) p.push(new V(x, y)); }); if (Math.hypot(p[0].x - p[p.length - 1].x, p[0].y - p[p.length - 1].y) < 1e-6) p.pop(); return p; };
    const outer = clean(solid(c), d), inner = holes.map(h => clean(hole(h), dh)), f = this.T.ShapeUtils.triangulateShape(outer, inner), all = outer.concat(...inner), first = this.P.length / 3;
    for (const q of all) this.vert(q.x, q.y, z, 0, 0, up ? 1 : -1, q.x, q.y, dark); for (const [a, b, e] of f) { const p = all[a], q = all[b], r = all[e], pos = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0; if (pos === up) this.tri(first + a, first + b, first + e); else this.tri(first + a, first + e, first + b); }
    return this;
  }
  // A plate from z0 to z1 with bevelled rims and holes
  plate(c, z0, z1, { holes = [], bevel = 0.012, dark = null, inside = 0.75 } = {}) {
    c = solid(c); holes = holes.map(hole); const b = !this.fine && bevel < 0.0085 ? 0 : Math.min(bevel, (z1 - z0) * 0.45), prof = [[-b, z0], [0, z0 + b], [0, z1 - b], [-b, z1]]; if (b > 0) { this.skin(c, prof, { lines: false }); holes.forEach(h => this.skin(h, prof, { lines: false, dark: [1, inside, inside, 1] })); } else { this.skin(c, [[0, z0], [0, z1]], { lines: false }); holes.forEach(h => this.skin(h, [[0, z0], [0, z1]], { lines: false })); }
    for (const q of [c, ...holes]) for (const z of [z0, z1]) this.edge(shift(q, -b * 0.5).map(p => [...p, z === z0 ? z0 + b * 0.5 : z1 - b * 0.5]), true);
    this.lid(c, z1, { holes, d: -b, dark: dark ?? 1 }); this.lid(c, z0, { holes, d: -b, up: false, dark: dark ?? 1 }); return this;
  }
  // Turned part around the z axis: [[radius, height, corner radius?], …] from the bottom to the top
  turn(prof, n = 32, o) { const s = this.seg(n), c = { p: [], n: [], turned: true }; for (let i = 0; i < s; i++) { const a = i / s * TAU; c.p.push([0, 0]); c.n.push([Math.cos(a), Math.sin(a)]); } return this.skin(c, prof, o); }
  rod(r, z0, z1, { bevel = r * 0.12, n = 24, ...o } = {}) { return this.turn([[0, z0], [r, z0, bevel], [r, z1, bevel], [0, z1]], n, o); }
  box(w, h, z0, z1, { r = 0.02, bevel = 0.015, x = 0, y = 0, holes } = {}) { const a = w / 2, b = h / 2; return this.plate(poly([[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]], r, this.fine ? 3 : 1), z0, z1, { bevel, holes }); }
  // Bent tube along points [[x, y, z, bend radius?], …]
  tube(path, r, { n = 14, ends = true, lines = true } = {}) {
    const T = this.T, V = (a) => new T.Vector3(a[0], a[1], a[2]), pts = [], bends = []; path.forEach((b, i) => {
      if (!b[3] || !i || i === path.length - 1) { pts.push(V(b)); return; } const B = V(b), u = B.clone().sub(V(path[i - 1])), v = V(path[i + 1]).sub(B), l = Math.min(u.length(), v.length()); u.normalize(); v.normalize(); const phi = u.angleTo(v); if (phi < 0.02) { pts.push(B); return; }
      const t = Math.min(b[3] * Math.tan(phi / 2), l * 0.49), R = t / Math.tan(phi / 2), side = v.clone().addScaledVector(u, -u.dot(v)).normalize(), C = B.clone().addScaledVector(u, -t).addScaledVector(side, R), k = Math.max(2, Math.ceil(phi / (this.fine ? 0.16 : 0.34))); bends.push(pts.length, pts.length + k);
      for (let j = 0; j <= k; j++) { const g = phi * j / k; pts.push(C.clone().addScaledVector(side, -R * Math.cos(g)).addScaledVector(u, R * Math.sin(g))); }
    });
    const N = pts.length, s = this.seg(n), t = pts.map((q, i) => pts[Math.min(N - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize()), x = new T.Vector3(Math.abs(t[0].y) > 0.9 ? 1 : 0, Math.abs(t[0].y) > 0.9 ? 0 : 1, 0); x.addScaledVector(t[0], -x.dot(t[0])).normalize(); const q = new T.Quaternion(), rows = [], rings = []; let run = 0;
    for (let i = 0; i < N; i++) {
      if (i) { q.setFromUnitVectors(t[i - 1], t[i]); x.applyQuaternion(q); run += pts[i].distanceTo(pts[i - 1]); } const y = t[i].clone().cross(x), first = this.P.length / 3, ring = [];
      for (let j = 0; j <= s; j++) { const a = j / s * TAU, d = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); this.vert(pts[i].x + d.x * r, pts[i].y + d.y * r, pts[i].z + d.z * r, d.x, d.y, d.z, run, a * r); if (j < s) ring.push([pts[i].x + d.x * r, pts[i].y + d.y * r, pts[i].z + d.z * r]); } rows.push(first); rings.push(ring); if (lines && (bends.includes(i) || i === 0 || i === N - 1)) this.edge(ring, true);
    }
    for (let i = 0; i + 1 < N; i++) for (let j = 0; j < s; j++) { this.tri(rows[i] + j, rows[i] + j + 1, rows[i + 1] + j + 1); this.tri(rows[i] + j, rows[i + 1] + j + 1, rows[i + 1] + j); }
    if (ends) for (const [i, sgn] of [[0, -1], [N - 1, 1]]) {
      const c = this.P.length / 3, d = t[i]; this.vert(pts[i].x, pts[i].y, pts[i].z, d.x * sgn, d.y * sgn, d.z * sgn, 0, 0);
      rings[i].forEach(q => this.vert(...q, d.x * sgn, d.y * sgn, d.z * sgn, 0, 0)); for (let j = 0; j < s; j++) { const e = (j + 1) % s; if (sgn > 0) this.tri(c, c + 1 + j, c + 1 + e); else this.tri(c, c + 1 + e, c + 1 + j); }
    }
    return this;
  }
  // Hexagon head with washer, standing on z = 0; round: cap screw with a socket. From far away a plain prism does it.
  bolt(r, { h = r * 1.1, washer = true, kind = this.kind, round = false } = {}) {
    const old = this.kind, q = this.fine, z = washer && q ? r * 0.22 : 0, w = r * 0.13; this.kind = kind; if (z) this.turn([[r * 1.55, 0], [r * 1.55, z], [r * 0.7, z]], 11, { lines: false });
    if (round && q) this.turn([[r, z], [r, z + h - w], [r - w, z + h], [r * 0.56, z + h], [r * 0.48, z + h * 0.45], [0, z + h * 0.45]], 9, { dark: [0.7, 1, 1, 1, 0.6, 0.35] });
    else {
      const c = poly(Array.from({ length: 6 }, (_, i) => [r * 1.1 * Math.cos(i / 6 * TAU), r * 1.1 * Math.sin(i / 6 * TAU)])); this.skin(c, q ? [[0, z], [0, z + h - w], [-w * 1.6, z + h]] : [[0, 0], [0, h]], { lines: q, dark: q ? [0.65, 1, 1] : [0.65, 1] }).lid(c, z + h, { d: q ? -w * 1.6 : 0 });
      if (q) this.turn([[r * 0.34, z + h], [r * 0.34, z + h * 1.32], [0, z + h * 1.32]], 6, { lines: false });
    }
    this.kind = old; return this;
  }
  ring(n, R, draw, { from = 0, x = 0, y = 0, z = 0, upto = TAU } = {}) { for (let i = 0; i < n; i++) { const a = from + upto * i / (upto === TAU ? n : n - 1); this.put({ x: x + Math.cos(a) * R, y: y + Math.sin(a) * R, z, rz: a }, () => draw(this, i)); } return this; }
  get triangles() { return this.I.length / 3; }
  geometry() {
    const T = this.T, g = new T.BufferGeometry(), n = this.P.length / 3, nor = new Int8Array(n * 4), aux = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(this.N[i * 3 + k] * 127); aux[i * 4] = this.K[i * 2]; aux[i * 4 + 1] = this.K[i * 2 + 1]; aux[i * 4 + 2] = 255; }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.U), 2)); g.setAttribute('aux', new T.BufferAttribute(aux, 4));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); return g;
  }
  lines() { const g = new this.T.BufferGeometry(); g.setAttribute('position', new this.T.BufferAttribute(new Float32Array(this.E), 3)); return g; }
}
