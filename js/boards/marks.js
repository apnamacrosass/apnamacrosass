// What lights up on the pins: coloured frames for the chosen kinds, and a name plate beside every pin.
import { colour, isDark } from '../kit.js';
import { disc } from './geo.js';
const T = window.THREE, S = 15, HIGH = 2.36;                                          // pixels per mm of the name plates, height of a plate

export class Marks {
  constructor(board) {
    this.board = board; this.pins = board.pins; const n = this.pins.length, g = new T.RingGeometry(0.98, 1.5, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2);
    this.caps = new T.InstancedMesh(g, new T.MeshBasicMaterial({ toneMapped: false, transparent: true, side: T.DoubleSide }), n); this.caps.setColorAt(0, new T.Color()); this.caps.frustumCulled = false; this.caps.renderOrder = 4; this.size = new Float32Array(n);
    this.halo = new T.InstancedMesh(new T.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glow(), transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, opacity: 0.34 }), n); this.halo.setColorAt(0, new T.Color()); this.halo.frustumCulled = false; this.halo.renderOrder = 3;
    this.ring = new T.Mesh(disc(2.5, 40, 1.9), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, depthTest: false })); this.ring.renderOrder = 8; this.ring.visible = false; this.plates = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, side: T.DoubleSide })); this.plates.renderOrder = 6; this.plates.frustumCulled = false;
    this.group = new T.Group(); this.group.add(this.halo, this.caps, this.ring, this.plates); board.group.add(this.group); this.light([], 0);
  }
  // kinds: the switches that are on, the last one gives the colour. grow 0…1 while the frames appear.
  light(kinds, grow = 1, only = null) {
    const m = new T.Matrix4(), c = new T.Color(), dark = isDark(); this.pins.forEach((p, i) => {
      const use = this.board.data.pins[p.name]?.use ?? [], kind = only ? (only.has(i) ? 'found' : null) : [...kinds].reverse().find(k => use.includes(k)), s = kind ? grow : 0, [sx, sz] = p.row.fine ? [0.5, 1.75] : p.row.big ? [1.8, 1.8] : [1, 1]; m.makeScale(s * sx, 1, s * sz).setPosition(p.at.x, p.at.y + 0.12 + (1 - grow) * 5, p.at.z); this.caps.setMatrixAt(i, m); m.makeScale(s * sx, 1, s).setPosition(p.at.x, p.at.y + 0.2, p.at.z); this.halo.setMatrixAt(i, m); if (kind) { c.set(colour(`--l-${kind}`)).convertSRGBToLinear(); this.caps.setColorAt(i, c); this.halo.setColorAt(i, c); }
    }); this.halo.visible = dark; for (const q of [this.caps, this.halo]) { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }
  }
  mark(i) { this.ring.visible = i !== null; if (i !== null) { const p = this.pins[i], s = p.row.big ? 1.3 : p.row.fine ? 0.6 : 1; this.ring.position.copy(p.at).y += 0.3; this.ring.scale.set(s, 1, s); this.ring.material.color.set(colour('--ink')); } }

  // Name plates. size: 1 = as high as the distance of two pins. When they are higher, every second plate stands further out; the narrow contacts of
  // a gold edge always need that. brief: a small screen, only the names, and not for the rows that run across.
  label({ names, kinds, flip = false, size = 1, brief = false }) {
    this.plates.visible = names; if (!names) return; const b = this.board, [w, h] = b.data.size, fine = this.pins.some(p => p.row.fine), two = size > 1, tall = HIGH * (fine ? 1.05 : size), font = tall * (fine ? 0.8 : brief ? 0.76 : 0.68), far2 = p => (fine ? p.row.fine : two) && p.i % 2, probe = (this.probe ??= document.createElement('canvas').getContext('2d')); probe.font = `600 ${font * 10}px Inter, sans-serif`; const rows = [];
    for (const p of this.pins) {
      if (p.row.quiet || (brief && p.row.dy)) continue; const d = b.data.pins[p.name] ?? { use: [] }, own = (brief && [...kinds].reverse().find(k => d.use.includes(k))) || (d.use[0] === 'power' || d.use[0] === 'ground' ? d.use[0] : null), list = [[(b.data.show?.[p.name] ?? p.name).replace('_', ' '), own]]; if (!brief) for (const k of kinds) if (d.use.includes(k) && k !== own && k !== 'gpio') list.push([d.as?.[k] ?? k.toUpperCase(), k]);
      rows.push({ p, list: list.map(([s, k]) => [s, k, probe.measureText(s).width / 10 + font * 0.72]), wide: 0 });
    }
    const gap = 0.35, H = tall * 0.9; let W = 0, close = 0; for (const r of rows) { r.wide = r.list.reduce((a, l) => a + l[2] + gap, 0); W = Math.max(W, r.wide); if ((two || fine) && !far2(r.p)) close = Math.max(close, r.wide); } const c = this.canvas ??= document.createElement('canvas'), many = Math.ceil(rows.length / 2); c.width = Math.ceil(2 * W * S); c.height = Math.ceil(many * tall * S); const x = c.getContext('2d'); x.setTransform(S, 0, 0, S, 0, 0); x.textBaseline = 'middle'; const pos = [], uv = [];
    rows.forEach((r, i) => {
      const { row, at } = r.p, col = i % 2, ox = col * W, oy = Math.floor(i / 2) * tall, across = !!row.dy, side = across ? (row.x > w / 2 ? 1 : -1) : row.y > h / 2 ? 1 : -1, out = row.inner ? -side : side, read = across ? (flip ? -1 : 1) : flip ? 1 : -1, first = out === read; let q = ox; const list = first ? r.list : [...r.list].reverse();
      for (const [s, k, wide] of list) { x.fillStyle = k ? colour(`--l-${k}`) : colour('--bl-plate'); x.beginPath(); const R = 0.5, X = q, Y = oy + (tall - H) / 2; x.moveTo(X + R, Y); x.arcTo(X + wide, Y, X + wide, Y + H, R); x.arcTo(X + wide, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + wide, Y, R); x.fill(); x.fillStyle = k ? colour('--bl-onlayer') : colour('--bl-platetext'); x.save(); x.scale(0.1, 0.1); x.font = `600 ${font * 10}px Inter, sans-serif`; x.textAlign = 'center'; x.fillText(s, (q + wide / 2) * 10, (oy + tall / 2 + 0.06) * 10); x.restore(); q += wide + gap; }
      const edge = across ? Math.abs(side > 0 ? w - row.x : row.x) : Math.abs(side > 0 ? h - row.y : row.y), far = row.inner ? 2 : Math.min(edge, 7) + 1.1, lane = far2(r.p) ? close + 0.4 : 0, a = far + lane, z = tall / 2, y = at.y + (row.inner ? 1.4 : 0.2);        // from the pin outwards: a … a + wide
      const P = (l, t) => (across ? [at.x + out * l, y, at.z + t] : [at.x + t, y, at.z + out * l]), u0 = ox / (2 * W), u1 = (ox + r.wide - gap) / (2 * W), v1 = 1 - oy / (many * tall), v0 = 1 - (oy + tall) / (many * tall), wide = r.wide - gap;
      const s = across ? -read : -read, near = first ? u0 : u1, away = first ? u1 : u0, A = [...P(a, -z * s)], B = [...P(a + wide, -z * s)], C = [...P(a + wide, z * s)], D = [...P(a, z * s)], top = across ? v0 : v1, low = across ? v1 : v0; pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(near, top, away, top, away, low, near, top, away, low, near, low);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); this.plates.geometry.dispose(); this.plates.geometry = g; const m = this.plates.material; m.map?.dispose(); m.map = new T.CanvasTexture(c); m.map.encoding = T.sRGBEncoding; m.map.anisotropy = 8; m.needsUpdate = true; this.reach = Math.max(0, ...rows.map(r => (far2(r.p) ? close + 0.4 : 0) + r.wide)) + 1;
  }
  dispose() { this.board.group.remove(this.group); for (const m of [this.caps, this.halo, this.ring, this.plates]) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
}
let soft; export function glow() { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (soft = new T.CanvasTexture(c)); }
