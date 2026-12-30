// A scene of the drawn kit: groups that can move, solids, round bodies and wires. It also finds the order in which
// everything has to be painted, so that near things cover far things from every side.
import { dot, times, turning, place, aim, still, circle, rounded, prism, sheet, hull, inside } from './shapes.js';

const FACES = { // named sides of a box: corner, direction to the right, direction up
  top: (a, b) => [[a[0], a[1], b[2]], [1, 0, 0], [0, 1, 0]], left: a => [a, [1, 0, 0], [0, 0, 1]], right: (a, b) => [[b[0], a[1], a[2]], [0, 1, 0], [0, 0, 1]],
  back: (a, b) => [[b[0], b[1], a[2]], [-1, 0, 0], [0, 0, 1]], far: (a, b) => [[a[0], b[1], a[2]], [0, -1, 0], [0, 0, 1]],
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Group {
  constructor(scene, up, { at = [0, 0, 0], turn = 0, axis = [0, 1, 0], spin = 0, size = 1, part = up?.part ?? null, act = up?.act ?? null, drag = up?.drag ?? null, hide = false } = {}) {
    Object.assign(this, { scene, up, at, turn, axis, spin, size, part, act, drag, hide, kids: [], count: 0 }); up?.kids.push(this); this.fresh();
  }
  group(o) { return new Group(this.scene, this, o); }
  fresh() { let m = times([this.size, 0, 0, 0, this.size, 0, 0, 0, this.size, 0, 0, 0], still); if (this.spin) m = times(turning(this.axis, this.spin), m); if (this.turn) m = times(turning([0, 0, 1], this.turn), m); m[9] = this.at[0]; m[10] = this.at[1]; m[11] = this.at[2]; this.m = this.up ? times(this.up.m, m) : m; this.free = (this.up?.free ?? false) || !!this.spin || this.turn % 90 !== 0; this.count++; for (const k of this.kids) k.fresh(); }
  // move({ at, turn, spin, size, hide }): nothing happens when nothing changed
  move(o) { let real = false; for (const [k, v] of Object.entries(o)) if (Array.isArray(v) ? v.some((x, i) => Math.abs(x - this[k][i]) > 1e-3) : typeof v === 'number' ? Math.abs(v - this[k]) > 1e-3 : v !== this[k]) { this[k] = v; real = true; } if (real) { this.fresh(); this.scene.moved = true; } }
  get hidden() { return this.hide || (this.up?.hidden ?? false); }
  world(p) { return place(this.m, p); }

  add(s, c, { w = 1, line = 1, shadow = true, alpha = 1, glow = 0, after = null } = {}) { return this.scene.put({ kind: 'solid', g: this, s, c, w, line, shadow, alpha, glow, after, marks: [] }); }
  box(x, y, z, w, d, h, c, o = {}) { const it = this.add(prism(o.r ? rounded(w, d, o.r).map(([a, b]) => [a + x, b + y]) : [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z, z + h), c, o); it.box = [[x, y, z], [x + w, y + d, z + h]]; return it; }
  cyl(x, y, z, r, h, c, { axis = 'z', r2 = r, n = r > 6 ? 36 : 22, ...o } = {}) { const [a, b, s] = axis === 'z' ? [x, y, z] : axis === 'x' ? [y, z, x] : [x, z, y]; return this.add(prism(circle(r, n, a, b), s, s + h, { axis, end: circle(r2, n, a, b) }), c, o); }
  prism(outline, from, to, c, { axis, end, ...o } = {}) { return this.add(prism(outline, from, to, { axis, end }), c, o); }
  sheet(points, c, o = {}) { return this.add(sheet(points), c, { shadow: false, ...o }); }
  // a round body: the skin around balls [x, y, z, r] and discs [x, y, z, r, axis]
  blob(list, c, { w = 1, alpha = 1, glow = 0, shadow = true, shine = 1, after = null } = {}) { return this.scene.put({ kind: 'blob', g: this, list, c, w, alpha, glow, shadow, shine, after, marks: [] }); }
  ball(x, y, z, r, c, o) { return this.blob([[x, y, z, r]], c, o); }
  // a cable through points. id: the row of the wiring table it belongs to
  wire(points, c, { w = 1.5, id = null, lift = null, cuts = 14, shadow = true } = {}) {
    let p = points.map(q => this.world(q));
    if (lift !== null) { const [a, b] = p, [u, v] = Array.isArray(lift) ? lift : [lift, lift]; p = Array.from({ length: cuts + 1 }, (_, i) => { const t = i / cuts, s = 1 - t, k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return [0, 1, 2].map(d => k[0] * a[d] + k[1] * (a[d] + (d === 2 ? u : 0)) + k[2] * (b[d] + (d === 2 ? v : 0)) + k[3] * b[d]); }); }
    const rope = { p, c, w, id, g: this, shadow, q: [] }; this.scene.ropes.push(rope); for (let i = 0; i + 1 < p.length; i++) this.scene.put({ kind: 'wire', g: this, rope, i, marks: [] }); return rope;
  }
}

export class Scene {
  constructor() { this.items = []; this.ropes = []; this.root = new Group(this, null); this.spots = new Map(); this.fx = []; this.floor = []; this.order = []; this.moved = true; this.night = 0; this.lamps = []; this.focus = null; this.size = [110, 110, 60]; this.seen = ''; }
  group(o) { return this.root.group(o); }
  put(it) { it.count = -1; this.items.push(it); this.moved = true;
    // mark(side, draw): a flat picture on one side of the body. side: name for a box or [corner, right, up]
    it.mark = (side, draw) => { const [o, u, v] = typeof side === 'string' ? FACES[side](...it.box) : side; it.marks.push({ o, u, v, n: cross(u, v), draw }); return it; }; return it; }
  spot(id, g, p) { this.spots.set(id, { g, p }); }

  // ---- places in the world, places on the screen ----
  layout(view) {
    const key = [view.yaw, view.pitch, view.scale, view.x, view.y].join(), camera = key !== this.seen, angle = `${view.yaw},${view.pitch}`, turned = angle !== this.angle; if (!camera && !this.moved) return; this.seen = key; this.angle = angle;
    const { r, u, v, scale, x, y } = view, sx = p => x + dot(p, r) * scale, sy = p => y - dot(p, u) * scale;
    for (const it of this.items) {
      it.off = it.g.hidden; if (it.off) continue; const was = it.count; let far = false;
      if (it.count !== it.g.count) { it.count = it.g.count; far = true; this.settle(it); }
      if (!far && !camera && was === it.count) continue;
      if (it.kind === 'solid') { it.q = it.p.map(p => [sx(p), sy(p)]); it.front = it.n.map(n => it.s.both ? 1 : dot(n, v) > 1e-5 ? 1 : 0); bounds(it, it.q); }
      else if (it.kind === 'blob') { const pts = []; for (const b of it.p) if (b.ring) for (const p of b.ring) pts.push([sx(p), sy(p)]); else { const cx = sx(b.c), cy = sy(b.c), R = b.r * scale; for (let i = 0; i < 40; i++) pts.push([cx + R * Math.cos(i * Math.PI / 20), cy + R * Math.sin(i * Math.PI / 20)]); } it.q = hull(pts); bounds(it, it.q); }
      else { if (!it.i) it.rope.q = it.rope.p.map(p => [sx(p), sy(p)]); it.q = [it.rope.q[it.i], it.rope.q[it.i + 1]]; bounds(it, it.q, it.rope.w * scale / 2 + 2); }
    }
    if (turned || this.moved) this.sort(v); this.moved = false;
  }
  settle(it) {
    const m = it.g.m, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], grow = (p, r = 0) => { for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], p[d] - r); hi[d] = Math.max(hi[d], p[d] + r); } };
    if (it.kind === 'solid') { it.p = it.s.v.map(p => place(m, p)); const k = it.g.m, s = 1 / Math.hypot(k[0], k[1], k[2]); it.n = it.s.f.map(f => { const n = aim(m, f.n); return [n[0] * s, n[1] * s, n[2] * s]; }); for (const p of it.p) grow(p); it.ax = it.g.free ? [0, 3, 6].map(i => [k[i] * s, k[i + 1] * s, k[i + 2] * s]) : null; }
    else if (it.kind === 'blob') { const s = Math.hypot(m[0], m[1], m[2]); it.p = it.list.map(([x, y, z, r, axis]) => { const c = place(m, [x, y, z]); if (!axis) { grow(c, r * s); return { c, r: r * s }; } const ring = circle(r, 28).map(([a, b]) => place(m, axis === 'z' ? [x + a, y + b, z] : axis === 'x' ? [x, y + a, z + b] : [x + a, y, z + b])); ring.forEach(p => grow(p)); return { c, r: r * s, ring }; }); }
    else { grow(it.rope.p[it.i], it.rope.w / 3); grow(it.rope.p[it.i + 1], it.rope.w / 3); }
    it.lo = lo; it.hi = hi; it.mid = [0, 1, 2].map(d => (lo[d] + hi[d]) / 2);
  }

  // Which of two bodies is behind? A gap between them along one direction decides. No gap: the middle that is further away.
  sort(v) {
    const all = this.items.filter(i => !i.off); for (const i of all) { i.z = dot(i.mid, v); i.before = []; i.done = 0; } all.sort((a, b) => a.x0 - b.x0);
    for (let i = 0; i < all.length; i++) { const a = all[i]; for (let j = i + 1; j < all.length && all[j].x0 < a.x1; j++) { const b = all[j]; if (a.y0 > b.y1 || b.y0 > a.y1) continue; const s = a.after === b ? 1 : b.after === a ? -1 : behind(a, b, v); if (s < 0) b.before.push(a); else if (s > 0) a.before.push(b); } }
    all.sort((a, b) => a.z - b.z); const out = [], stack = [];
    for (const top of all) { if (top.done) continue; stack.push([top, 0]); top.done = 1; while (stack.length) { const s = stack.at(-1), next = s[0].before[s[1]++]; if (!next) { out.push(s[0]); stack.pop(); } else if (!next.done) { next.done = 1; stack.push([next, 0]); } } }
    this.order = out;
  }

  // The nearest thing under a point of the screen
  hit(x, y, wide = 0) {
    for (let k = this.order.length - 1; k >= 0; k--) { const it = this.order[k]; if (it.off || !(it.g.part || it.g.act) || x < it.x0 - wide || x > it.x1 + wide || y < it.y0 - wide || y > it.y1 + wide || it.kind === 'wire') continue; if (it.kind === 'blob' ? inside(x, y, it.q) : it.s.f.some((f, i) => it.front[i] && inside(x, y, f.i.map(j => it.q[j])))) return it.g; }
    return null;
  }
}
const bounds = (it, q, r = 1) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of q) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } it.x0 = a - r; it.y0 = b - r; it.x1 = c + r; it.y1 = d + r; };
const span = (it, n) => { let a = 1e9, b = -1e9; const see = (p, r = 0) => { const s = dot(p, n); a = Math.min(a, s - r); b = Math.max(b, s + r); }; if (it.kind === 'solid') for (const p of it.p) see(p); else if (it.kind === 'blob') for (const b2 of it.p) if (b2.ring) b2.ring.forEach(p => see(p)); else see(b2.c, b2.r); else { see(it.rope.p[it.i], it.rope.w / 3); see(it.rope.p[it.i + 1], it.rope.w / 3); } return [a, b]; };
const GAP = 0.06;
function behind(a, b, v) {
  let is = 0;
  for (let k = 0; k < 3; k++) { if (Math.abs(v[k]) < 1e-3) continue; const s = a.hi[k] <= b.lo[k] + GAP ? -1 : b.hi[k] <= a.lo[k] + GAP ? 1 : 0, w = v[k] > 0 ? s : -s; if (!w) continue; if (is && is !== w) return 0; is = w; }
  if (is) return is;
  for (const n of [...(a.ax ?? []), ...(b.ax ?? [])]) { const d = dot(n, v); if (Math.abs(d) < 1e-3) continue; const p = span(a, n), q = span(b, n), s = p[1] <= q[0] + GAP ? -1 : q[1] <= p[0] + GAP ? 1 : 0; if (s) return d > 0 ? s : -s; }
  return a.z < b.z ? -1 : 1;
}
