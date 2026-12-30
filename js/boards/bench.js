// The wiring bench: a mat, the breadboard, the board with its pins up, parts and wires. It knows where every hole and every pin is.
import { colour } from '../kit.js';
import { Heap, solid, brick, cube, V } from './geo.js';
import { edge } from './room.js';
import { HOLES, ROW_Z, RAIL_Z, COLS, KINDS, colX, isTurned } from './net.js';
import { make, box, waste } from './comps3d.js';
const T = window.THREE, FLOOR = 0, TOP = FLOOR + 8.5, BW = 84, BD = 54.6;
const WIRES = { red: '#e02d20', black: '#34373c', yellow: '#f5c211', green: '#2fa04a', blue: '#2f73dc', orange: '#f07c1c', white: '#ecebe6', violet: '#8d55cc' };

function breadboard() {
  const g = new T.Group(), h = new Heap(), s = 14, c = document.createElement('canvas'), body = ['#efece2', 0, 0.5]; h.add(brick(BW, 8.5, BD, 0.5, 1.4), body); for (const z of [-1, 1]) h.add(cube(BW - 1, 0.02, 0.35), '#b9b4a4', 0, 8.5, z * 16.9); g.add(new T.Mesh(h.geometry(), solid()));
  c.width = BW * s; c.height = BD * s; const x = c.getContext('2d'); x.setTransform(s, 0, 0, s, c.width / 2, c.height / 2); const groove = x.createLinearGradient(0, -1.7, 0, 1.7); groove.addColorStop(0, '#8f8b7e'); groove.addColorStop(0.25, '#c9c5b7'); groove.addColorStop(0.8, '#dbd8cb'); groove.addColorStop(1, '#fdfcf6'); x.fillStyle = groove; x.fillRect(-BW / 2, -1.7, BW, 3.4);
  for (const [r, z] of Object.entries(RAIL_Z)) { const plus = r[1] === '+', y = z + (plus ? -1.75 : 1.75); x.fillStyle = plus ? '#d2342a' : '#2b5fc2'; x.fillRect(colX(1), y - 0.17, colX(30) - colX(1), 0.34); x.font = '700 3px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const e of [colX(0) - 0.1, colX(31) + 0.1]) x.fillText(plus ? '+' : '−', e, z); }
  for (const q of HOLES) { x.fillStyle = '#ffffff'; x.fillRect(q.x - 0.72, q.z - 0.66, 1.44, 1.44); x.fillStyle = '#c7c2b2'; x.fillRect(q.x - 0.72, q.z - 0.72, 1.44, 1.34); x.fillStyle = '#24221e'; x.fillRect(q.x - 0.5, q.z - 0.5, 1, 1); } x.fillStyle = '#6d6a60'; x.font = '600 1.7px Inter, sans-serif'; for (let i = 1; i <= COLS; i++) if (i === 1 || i % 5 === 0) for (const z of [-16.1, 16.1]) x.fillText(i, colX(i), z); for (const [r, z] of Object.entries(ROW_Z)) for (const e of [colX(0), colX(31)]) x.fillText(r, e, z);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 16; const top = new T.Mesh(new T.PlaneGeometry(BW, BD).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55 })); top.position.y = 8.52; g.add(top); for (const m of g.children) m.castShadow = m.receiveShadow = true; top.castShadow = false; return g;
}
const soft = (A, B, k) => { const d = Math.hypot(A.x - B.x, A.z - B.z), up = 8 + d * 0.24 + (k % 4) * 2.6, side = ((k * 7) % 5 - 2) * 0.9, a = V(A.x, A.base + 8, A.z), b = V(B.x, B.base + 8, B.z); return new T.CubicBezierCurve3(a, V(a.x + (B.x - A.x) * 0.08, a.y + up, a.z + (B.z - A.z) * 0.08 + side), V(b.x - (B.x - A.x) * 0.08, b.y + up, b.z - (B.z - A.z) * 0.08 + side), b); };

export class Bench {
  constructor(app) {
    this.app = app; this.group = new T.Group(); this.group.visible = false; app.stage.scene.add(this.group); this.bread = breadboard(); this.group.add(this.bread); this.points = new Map(); this.parts = new Map(); this.curves = [];
    const line = () => { const m = new T.Mesh(new T.BufferGeometry(), solid()); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m; }; this.cables = line(); this.loose = line(); this.light = new T.PointLight('#ff0c05', 0, 95, 2); this.group.add(this.light);
    this.dots = new T.InstancedMesh(new T.RingGeometry(1.15, 1.95, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, depthTest: false, side: T.DoubleSide }), 40); this.dots.frustumCulled = false; this.dots.renderOrder = 7; this.dots.setColorAt(0, new T.Color()); this.dots.count = 0; this.bar = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false })); this.bar.renderOrder = 5; this.bar.visible = false; this.group.add(this.dots, this.bar);
  }
  // wide: board and breadboard side by side. Otherwise the breadboard is behind and the board in front of it.
  arrange(board, pins, free, wide, more = 0) {
    if (this.board !== board) { if (this.board) this.group.remove(this.board.group); this.board = board; this.group.add(board.group); } const [bw, bh] = board.data.size, gap = 9, y = FLOOR + board.lift + board.data.thick, B = this.bread.position, A = board.group.position; for (const [k, p] of this.parts) if (p.free) { this.group.remove(p.group); waste(p.group); this.parts.delete(k); }
    const full = wide ? bw + gap + BW : Math.max(BW, bw + (free.length ? 50 : 0)), deep = wide ? BD : BD + 7 + bh, back = wide && free.length ? 34 : more; if (wide) { A.set(-full / 2 + bw / 2, y, 0); B.set(full / 2 - BW / 2, FLOOR, 0); } else { B.set(0, FLOOR, -deep / 2 + BD / 2); A.set(free.length ? -full / 2 + bw / 2 : 0, y, deep / 2 - bh / 2); } board.group.rotation.set(0, 0, 0);
    this.points.clear(); for (const h of HOLES) this.points.set(h.id, { id: h.id, x: B.x + h.x, y: TOP, z: B.z + h.z, base: TOP + 0.3 }); pins.forEach((p, i) => { const q = board.pins[i], female = q.row.female, at = q.at.clone().add(A); this.points.set(p.id, { id: p.id, spare: !!(q.row.block || q.row.pads), x: at.x, y: at.y, z: at.z, base: at.y + (female ? 0.3 : -5.4) }); });
    for (const [key, kind] of free) { const m = make(kind), x = wide ? B.x - 6 : A.x + bw / 2 + 12, z = wide ? B.z - BD / 2 - 7 : A.z + 13; m.group.position.set(x, FLOOR, z); this.group.add(m.group); this.parts.set(key, { ...m, free: true, kind }); KINDS[kind].free.forEach(([n], i) => this.points.set(`${key}.${n}`, { id: `${key}.${n}`, x: x + i * 5, y: FLOOR + 8.5, z, base: FLOOR + 3.6 })); }
    const [w, d] = wide ? [full + 16, deep + back + 16].map(x => Math.round(x / 10) * 10) : [full, deep + back], plug = !wide && free.length ? 6 : 0;                 // plug: the USB plug stands out at the left
    this.box = new T.Box3(V(-w / 2 - plug, FLOOR, (-back - d) / 2), V(w / 2 - plug, TOP + 8, (d - back) / 2));
    this.wide = wide;
    if (this.edge) { this.edge.userData.gone(); this.group.remove(this.edge); this.edge = null; } if (wide) { this.edge = edge(this.app.stage, w, d); this.edge.position.z = -back / 2; this.group.add(this.edge); }
  }
  // ---- parts on the breadboard ----
  spot(group, kind, at) { const span = Math.max(...KINDS[kind].legs.map(l => l[1])), t = isTurned(kind, at), B = this.bread.position; group.position.set(B.x + colX(at.c + (t ? span : 0)), TOP, B.z + ROW_Z[at.row]); group.rotation.y = t ? Math.PI : 0; }
  show(net, partOf) {
    for (const [k, p] of this.parts) if (!p.free && !net.parts.has(k)) { this.group.remove(p.group); waste(p.group); this.parts.delete(k); } for (const [k, q] of net.parts) { if (!q.at) continue; let p = this.parts.get(k); if (!p) { p = { ...make(q.kind, partOf(k)), kind: q.kind }; this.group.add(p.group); this.parts.set(k, p); this.fresh = p; } this.spot(p.group, q.kind, q.at); p.at = q.at; }
    const { stage } = this.app; if (this.fresh) { const g = this.fresh.group, y = g.position.y; this.fresh = null; stage.dim(stage.power); stage.tween(300, k => { g.position.y = y + 16 * (1 - k); stage.shade = true; }); } stage.touch(true);
  }
  ghost(kind, more, at, high = 3) { if (!kind) { if (this.shadow) { this.group.remove(this.shadow.group); waste(this.shadow.group); this.shadow = null; this.app.stage.touch(true); } return; } if (this.shadow?.kind !== kind) { this.ghost(null); this.shadow = { ...make(kind, more), kind }; this.group.add(this.shadow.group); this.app.stage.dim(this.app.stage.power); } this.shadow.group.visible = !!at; if (at) { this.spot(this.shadow.group, kind, at); this.shadow.group.position.y += high; } this.app.stage.touch(true); }
  target(cm) { // the box in front of the distance sensor; the way is drawn smaller than it is
    const p = [...this.parts.values()].find(q => q.kind === 'sonar'); if (!this.crate) { this.crate = box(); this.group.add(this.crate); this.app.stage.dim(this.app.stage.power); } this.crate.visible = !!p && cm !== null; if (!this.crate.visible) return 0; const far = 6 + cm * 0.36, g = p.group.position, back = p.group.rotation.y ? -1 : 1, x = g.x + 1.5 * 2.54 * back; this.crate.position.set(x, FLOOR, g.z - back * (14 + far + 7)); this.app.stage.shade = true; return far;
  }
  // ---- wires ----
  cable(h, A, B, look, k) { const c = soft(A, B, k); h.add(new T.TubeGeometry(c, 26, 0.78, 8), look); for (const p of [A, B]) { h.add(brick(2.4, 8.2, 2.4, 0.3), '#1d1f23', p.x, p.base, p.z); h.add(cube(1.5, 0.7, 1.5), look, p.x, p.base + 8.2, p.z); } return c; }
  wires(list, chosen) {
    const h = new Heap(); this.curves = list.map((w, i) => { h.id = i + 1; return this.cable(h, this.points.get(w.a), this.points.get(w.b), [WIRES[w.colour], 0, 0.45], i); }); this.cables.geometry.dispose(); this.cables.geometry = list.length ? h.geometry() : new T.BufferGeometry(); this.cables.visible = !!list.length; this.cables.material.only(chosen >= 0 ? chosen + 1 : -1, 0.45); this.app.stage.touch(true);
  }
  // the wire in the hand: from a point to another point or to a place in the air
  hand(a, to, name) { this.loose.visible = !!a; if (!a) { this.app.stage.touch(true); return; } const h = new Heap(), A = this.points.get(a), B = typeof to === 'string' ? this.points.get(to) : { x: to.x, z: to.z, base: TOP + 5 }; this.cable(h, A, B, [WIRES[name], 0, 0.45], 1); this.loose.geometry.dispose(); this.loose.geometry = h.geometry(); this.app.stage.touch(true); }

  // ---- marks ----
  mark(list, strip = null) { // list = [[point, colour name]], strip = the holes that are joined
    const m = new T.Matrix4(), c = new T.Color(); this.marked = list; list.slice(0, 40).forEach(([id, name], i) => { const p = this.points.get(id); m.makeScale(1, 1, 1).setPosition(p.x, p.y + 0.35, p.z); this.dots.setMatrixAt(i, m); this.dots.setColorAt(i, c.set(colour(name)).convertSRGBToLinear()); }); this.dots.count = Math.min(40, list.length); this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true; this.strip(strip); this.app.stage.touch();
  }
  strip(ids) { this.bar.visible = !!ids?.length; if (!this.bar.visible) return; const p = ids.map(i => this.points.get(i)), x0 = Math.min(...p.map(q => q.x)), x1 = Math.max(...p.map(q => q.x)), z0 = Math.min(...p.map(q => q.z)), z1 = Math.max(...p.map(q => q.z)); this.bar.scale.set(x1 - x0 + 2.3, 1, z1 - z0 + 2.3); this.bar.position.set((x0 + x1) / 2, TOP + 0.12, (z0 + z1) / 2); this.bar.material.color.set(colour('--warm')); this.app.stage.touch(); }
  beat(k) { const m = new T.Matrix4(), s = 1 + 0.22 * k; this.marked?.slice(0, 40).forEach(([id], i) => { const p = this.points.get(id); m.makeScale(s, 1, s).setPosition(p.x, p.y + 0.35, p.z); this.dots.setMatrixAt(i, m); }); this.dots.instanceMatrix.needsUpdate = true; this.dots.material.opacity = 1 - 0.45 * k; }

  // ---- what is under the finger ----
  near(x, y, most, good = new Set(), pull = 0, only = null) { const { stage } = this.app, v = V(); let best = null, d0 = most; for (const p of this.points.values()) { if (only && !only(p.id)) continue; const [a, b] = stage.project(v.set(p.x, p.y, p.z)), d = Math.hypot(a - x, b - y) - (good.has(p.id) ? pull : 0); if (d < d0) { d0 = d; best = p.id; } } return best; }
  partAt(x, y) { const ray = this.app.stage.ray(x, y), at = V(); let best = null, near = 1e9; for (const [k, p] of [...this.parts, ...(this.crate?.visible ? [['box', { group: this.crate }]] : [])]) { const b = new T.Box3().setFromObject(p.group); b.min.y = Math.max(b.min.y, TOP - 6); if (ray.intersectBox(b, at)) { const d = at.distanceTo(ray.origin); if (d < near) { near = d; best = k; } } } return best; }
  wireAt(x, y) { const { stage } = this.app; let best = -1, near = 11; this.curves.forEach((c, i) => { for (let k = 0; k <= 16; k++) { const [a, b] = stage.project(c.getPoint(k / 16)), d = Math.hypot(a - x, b - y); if (d < near) { near = d; best = i; } } }); return best; }
  far(a, b) { const p = this.points.get(a), q = this.points.get(b); return Math.hypot(p.x - q.x, p.z - q.z) + (p.spare || q.spare ? 300 : 0); }           // pins for special plugs only when nothing else is free
  act(o, world, step) { let glow = 0, at = null; for (const p of this.parts.values()) { const r = p.act(o, world, step, this.app.stage.dark); if (p.kind === 'led') { glow = r ?? 0; at = p.group; } } this.light.intensity = glow * (this.app.stage.dark ? 1.3 : 0.5) * (1.5 - this.app.stage.power * 0.5); if (at) this.light.position.set(at.position.x + 1.27, TOP + 13, at.position.z); }
}
