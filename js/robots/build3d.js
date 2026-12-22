// Robot models: one parametric builder per robot type. Every model is made of tagged parts so the page can
// explain it, build it in stages, and route wires between real part positions.
// Part stages: 1 frame, 2 joints and motors, 3 power, 4 computer and drives, 5 sensors, 6 wiring (drawn by wires()), 7 covers.
const T = window.THREE;
export const WIRE = {
  power: { n: 'Power', c: 0xef4444, css: '#ef4444', d: 'Thick red wire, with a black return wire beside it' },
  data: { n: 'Motor data', c: 0x3b82f6, css: '#3b82f6', d: 'Twisted pair that carries motor commands (CAN bus or EtherCAT)' },
  sensor: { n: 'Sensor signal', c: 0x22c55e, css: '#22c55e', d: 'Camera, laser and position signals (USB, Ethernet or I2C)' },
  safety: { n: 'Safety', c: 0xfacc15, css: '#facc15', d: 'Emergency-stop loop. If it opens, motor power is cut' },
};
const lin = c => new T.Color(c).convertSRGBToLinear();
const std = (color, metalness = 0.25, roughness = 0.5, x = {}) => new T.MeshStandardMaterial({ color: lin(color), metalness, roughness, ...x });

class Kit {
  constructor(o) {
    this.o = o; this.root = new T.Group(); this.J = {}; this.inst = {}; this.meshes = [];
    this.m = {
      shell: std(o.color ?? 0xe5e7eb, 0.15, 0.42), acc: std(o.accent ?? 0x2563eb, 0.25, 0.4), frame: std(0x8a94a6, 0.65, 0.38),
      motor: std(0x2b3240, 0.55, 0.38), ring: std(0xf59e0b, 0.4, 0.4), batt: std(0x16a34a, 0.2, 0.5), pcb: std(0x0e7a5f, 0.2, 0.55),
      chip: std(0x111827, 0.3, 0.4), pdb: std(0xb45309, 0.25, 0.5), sens: std(0x7c3aed, 0.3, 0.4), glass: std(0x0b1220, 0.7, 0.12),
      eye: std(0x22d3ee, 0.2, 0.3, { emissive: 0x0891b2 }), rubber: std(0x15181f, 0.05, 0.9), red: std(0xdc2626, 0.2, 0.45), gold: std(0xd4a437, 0.7, 0.35), solar: std(0x1e3a8a, 0.4, 0.3), skin: std(0xe0b48f, 0.02, 0.75), white: std(0xf8fafc, 0.1, 0.5),
    };
  }
  joint(name, parent, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); this.J[name] = g; return g; }
  // One physical instance of part `id`. Wires start and end at the centre of an instance.
  part(id, stage, parent, x = 0, y = 0, z = 0) {
    const g = new T.Group(); g.position.set(x, y, z); g.userData = { part: id, stage }; parent.add(g); (this.inst[id] ||= []).push(g); return g;
  }
  put(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const o = new T.Mesh(geo, typeof mat === 'string' ? this.m[mat] : mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o;
  }
  box(g, w, h, d, mat, x, y, z, rx, ry, rz) { return this.put(g, new T.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); }
  // Box with rounded edges, so covers look like moulded parts.
  rbox(g, w, h, d, mat, x, y, z, r = Math.min(w, h, d) * 0.22, rx, ry, rz) {
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.moveTo(-a, -b - r * 0); s.absarc(a, -b, 0.0001, -Math.PI / 2, 0); s.absarc(a, b, 0.0001, 0, Math.PI / 2); s.absarc(-a, b, 0.0001, Math.PI / 2, Math.PI); s.absarc(-a, -b, 0.0001, Math.PI, Math.PI * 1.5);
    const geo = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 2 }); geo.translate(0, 0, -(d - 2 * r) / 2);
    return this.put(g, geo, mat, x, y, z, rx, ry, rz);
  }
  cyl(g, r1, r2, h, mat, x, y, z, rx, ry, rz, seg = 28) { return this.put(g, new T.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, rx, ry, rz); }
  sph(g, r, mat, x, y, z) { return this.put(g, new T.SphereGeometry(r, 28, 18), mat, x, y, z); }
  // A motor: dark housing with an orange ring so joints are easy to find. axis: x, y or z.
  motor(id, parent, r, w, axis = 'x', x = 0, y = 0, z = 0) {
    const g = this.part(id, 2, parent, x, y, z), R = axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    this.cyl(g, r, r, w, 'motor', 0, 0, 0, ...R); this.cyl(g, r * 0.72, r * 0.72, w * 1.08, 'ring', 0, 0, 0, ...R); this.cyl(g, r * 0.5, r * 0.5, w * 1.14, 'motor', 0, 0, 0, ...R); return g;
  }
  board(id, stage, parent, w, h, d, x, y, z, mat = 'pcb') {
    const g = this.part(id, stage, parent, x, y, z); this.box(g, w, h, d, mat); const s = Math.min(w, h) * 0.34;
    this.box(g, s, s, d * 0.5, 'chip', -w * 0.18, h * 0.12, d * 0.6); this.box(g, s * 0.6, s * 0.6, d * 0.5, 'chip', w * 0.24, -h * 0.2, d * 0.6); return g;
  }
  battery(parent, w, h, d, x, y, z) { const g = this.part('battery', 3, parent, x, y, z); this.box(g, w, h, d, 'batt'); this.box(g, w * 0.22, h * 0.12, d * 0.4, 'red', -w * 0.25, h * 0.55, 0); this.box(g, w * 0.22, h * 0.12, d * 0.4, 'chip', w * 0.25, h * 0.55, 0); return g; }
  estop(parent, x, y, z, s = 0.05, rx = 0) { const g = this.part('estop', 3, parent, x, y, z); g.rotation.x = rx; this.cyl(g, s * 1.25, s * 1.25, s * 0.5, this.m.ring); this.cyl(g, s * 0.85, s * 0.95, s * 0.7, 'red', 0, s * 0.5, 0); return g; }
  cam(id, parent, x, y, z, s = 0.04) { const g = this.part(id, 5, parent, x, y, z); this.box(g, s * 1.7, s, s * 0.8, 'sens'); this.cyl(g, s * 0.3, s * 0.3, s * 0.3, 'glass', -s * 0.4, 0, s * 0.45, Math.PI / 2); this.cyl(g, s * 0.3, s * 0.3, s * 0.3, 'glass', s * 0.4, 0, s * 0.45, Math.PI / 2); return g; }
  lidar(parent, x, y, z, s = 0.06) { const g = this.part('lidar', 5, parent, x, y, z); this.cyl(g, s, s * 1.05, s * 0.9, 'sens'); this.cyl(g, s * 1.02, s * 1.02, s * 0.28, 'glass', 0, s * 0.08, 0); return g; }
  wheel(id, parent, r, w, x, y, z, tag) { const g = this.part(id, 2, parent, x, y, z); const s = new T.Group(); g.add(s); this.cyl(s, r, r, w, 'rubber', 0, 0, 0, 0, 0, Math.PI / 2); this.cyl(s, r * 0.6, r * 0.6, w * 1.06, 'frame', 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) this.box(s, w * 1.1, r * 0.12, r * 1.1, 'motor', 0, 0, 0, i * Math.PI / 5); (this.wheels ||= []).push([s, r, tag]); return g; }
}

// ---------- shared pieces ----------
function humanArm(k, torso, s, x, y, o) {
  const n = s < 0 ? 'L' : 'R', sh = k.joint('sh' + n, torso, s * x, y, 0);
  k.motor('shoulder', sh, 0.062, 0.1, 'x');
  let g = k.part('frame', 1, sh); k.cyl(g, 0.018, 0.018, 0.26, 'frame', s * 0.045, -0.14, 0);
  g = k.part('cover', 7, sh); k.cyl(g, 0.055 * o.bulk, 0.045 * o.bulk, 0.2, 'shell', s * 0.045, -0.15, 0); k.sph(g, 0.075 * o.bulk, 'acc', s * 0.03, 0.005, 0);
  const el = k.joint('el' + n, sh, s * 0.045, -0.28, 0); k.motor('elbow', el, 0.045, 0.085, 'x');
  g = k.part('frame', 1, el); k.cyl(g, 0.015, 0.015, 0.24, 'frame', 0, -0.13, 0);
  g = k.part('cover', 7, el); k.cyl(g, 0.045 * o.bulk, 0.034 * o.bulk, 0.18, 'shell', 0, -0.14, 0);
  const wr = k.joint('wr' + n, el, 0, -0.26, 0); k.motor('wrist', wr, 0.03, 0.05, 'y');
  g = k.part('hand', 2, wr, 0, -0.07, 0);
  if (o.hands === 'grip') { k.box(g, 0.07, 0.03, 0.05, 'motor'); k.box(g, 0.014, 0.09, 0.035, 'frame', -0.03, -0.055, 0); k.box(g, 0.014, 0.09, 0.035, 'frame', 0.03, -0.055, 0); }
  else if (o.hands === 'paddle') { k.rbox(g, 0.03, 0.15, 0.09, 'rubber', 0, -0.05, 0); }
  else { k.rbox(g, 0.035, 0.08, 0.075, 'motor'); for (let i = 0; i < 4; i++) k.cyl(g, 0.009, 0.007, 0.075, o.face ? 'skin' : 'frame', 0, -0.075, -0.028 + i * 0.019); k.cyl(g, 0.01, 0.008, 0.055, o.face ? 'skin' : 'frame', 0, -0.025, 0.05, 0.7); }
}
function humanTorso(k, y, o) {
  const t = k.joint('torso', k.root, 0, y, 0), b = o.bulk;
  let g = k.part('frame', 1, t); k.box(g, 0.05, 0.46, 0.05, 'frame', 0, 0.25, -0.06); k.box(g, 0.36, 0.035, 0.05, 'frame', 0, 0.43, -0.04); k.box(g, 0.24, 0.035, 0.12, 'frame', 0, 0.03, 0);
  k.motor('waist', t, 0.075, 0.06, 'y', 0, -0.02, 0);
  k.battery(t, 0.2, 0.14, 0.075, 0, 0.15, 0.015); k.board('pdb', 3, t, 0.09, 0.07, 0.02, -0.09, 0.28, 0.02, 'pdb');
  k.board('computer', 4, t, 0.14, 0.09, 0.03, 0.05, 0.3, 0.03); k.board('drive', 4, t, 0.16, 0.05, 0.02, 0, 0.385, 0.02);
  g = k.part('imu', 5, t, 0.1, 0.17, 0.05); k.box(g, 0.035, 0.035, 0.02, 'sens');
  k.estop(t, 0, 0.33, -0.115 * b, 0.028, -Math.PI / 2);
  g = k.part('cover', 7, t); k.rbox(g, 0.37 * b, 0.3, 0.21 * b, 'shell', 0, 0.31, 0, 0.06); k.rbox(g, 0.27 * b, 0.18, 0.18 * b, 'shell', 0, 0.1, 0, 0.05); k.rbox(g, 0.16, 0.05, 0.02, 'acc', 0, 0.36, 0.108 * b, 0.009);
  if (o.screen) { g = k.part('screen', 5, t, 0, 0.27, 0.12 * b); k.box(g, 0.2, 0.14, 0.012, 'glass'); k.box(g, 0.17, 0.11, 0.004, 'eye', 0, 0, 0.007); }
  const nk = k.joint('neck', t, 0, 0.49, 0); k.motor('neck', nk, 0.034, 0.05, 'y');
  const hy = 0.12; k.cam('camera', nk, 0, hy + 0.012, 0.055, 0.045);
  g = k.part('cover', 7, nk);
  if (o.head === 'face') { const h = k.sph(g, 0.095, 'skin', 0, hy, 0); h.scale.set(0.85, 1.15, 0.95); for (const s of [-1, 1]) { k.sph(g, 0.014, 'white', s * 0.032, hy + 0.02, 0.083); k.sph(g, 0.007, 'chip', s * 0.032, hy + 0.02, 0.095); } k.box(g, 0.04, 0.006, 0.01, 'red', 0, hy - 0.05, 0.08); if (o.hair) { const c = k.put(g, new T.SphereGeometry(0.105, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), 'chip', 0, hy + 0.02, -0.02); c.scale.set(0.9, 1.05, 0.95); } }
  else if (o.head === 'round') { const h = k.sph(g, 0.115, 'shell', 0, hy, 0); h.scale.set(1.05, 0.95, 0.9); for (const s of [-1, 1]) k.cyl(g, 0.024, 0.024, 0.012, 'eye', s * 0.045, hy + 0.015, 0.094, Math.PI / 2); }
  else if (o.head === 'ring') { k.put(g, new T.TorusGeometry(0.085, 0.022, 14, 36), 'eye', 0, hy, 0.04); k.cyl(g, 0.085, 0.085, 0.05, 'shell', 0, hy, 0, Math.PI / 2); }
  else if (o.head === 'flat') { k.rbox(g, 0.17, 0.1, 0.13, 'shell', 0, hy, -0.01, 0.03); k.box(g, 0.15, 0.03, 0.01, 'eye', 0, hy, 0.062); }
  else { const h = k.rbox(g, 0.145, 0.2, 0.15, 'shell', 0, hy, -0.012, 0.055); void h; k.rbox(g, 0.115, 0.12, 0.03, 'glass', 0, hy + 0.012, 0.068, 0.012); }
  if (o.lidar) k.lidar(nk, 0, hy + 0.13, 0, 0.035);
  if (o.arms !== false) for (const s of [-1, 1]) humanArm(k, t, s, 0.215 * b, 0.42, o);
  return t;
}
const D = { bulk: 1, hands: 'five', head: 'visor' };

const B = {
  humanoid(o) {
    o = { ...D, ...o }; const k = new Kit(o), hip = 0.86; const t = humanTorso(k, hip + 0.06, o);
    let g = k.part('frame', 1, k.root, 0, hip, 0); k.box(g, 0.26, 0.05, 0.1, 'frame');
    for (const s of [-1, 1]) {
      const n = s < 0 ? 'L' : 'R', h = k.joint('hip' + n, k.root, s * 0.095, hip - 0.02, 0); k.motor('hip', h, 0.065, 0.1, 'x');
      g = k.part('frame', 1, h); k.cyl(g, 0.022, 0.022, 0.36, 'frame', 0, -0.2, 0);
      g = k.part('cover', 7, h); k.cyl(g, 0.078 * o.bulk, 0.056 * o.bulk, 0.28, 'shell', 0, -0.2, 0);
      const kn = k.joint('kn' + n, h, 0, -0.4, 0); k.motor('knee', kn, 0.052, 0.095, 'x');
      g = k.part('frame', 1, kn); k.cyl(g, 0.018, 0.018, 0.34, 'frame', 0, -0.19, 0);
      g = k.part('cover', 7, kn); k.cyl(g, 0.056 * o.bulk, 0.036 * o.bulk, 0.26, 'shell', 0, -0.2, 0); k.rbox(g, 0.07, 0.09, 0.03, 'acc', 0, 0, 0.055, 0.012);
      const an = k.joint('an' + n, kn, 0, -0.38, 0); k.motor('ankle', an, 0.034, 0.07, 'x');
      g = k.part('foot', 5, an, 0, -0.045, 0.035); k.rbox(g, 0.085, 0.03, 0.22, 'rubber', 0, 0, 0, 0.012); k.box(g, 0.03, 0.012, 0.03, 'sens', 0, 0.02, 0.06);
    }
    const bent = o.back ? -1 : 1;
    k.anim = (p, a) => { for (const [n, q] of [['L', 0], ['R', Math.PI]]) { const s = Math.sin(p + q), c = Math.max(0, Math.cos(p + q)); k.J['hip' + n].rotation.x = -0.45 * a * s * bent - 0.12 * bent; k.J['kn' + n].rotation.x = (0.24 + 0.75 * a * c) * bent; k.J['an' + n].rotation.x = -0.12 * bent - 0.2 * a * c * bent; if (k.J['sh' + n]) { k.J['sh' + n].rotation.x = 0.35 * a * s; k.J['el' + n].rotation.x = -0.3 - 0.25 * a; } } k.root.position.y = -0.012 + Math.abs(Math.sin(p)) * 0.018 * a; };
    void t; k.speed = 0.7; k.stride = 5.4; return k;
  },
  half(o) { // upper-body robot on a fixed stand (or a station mount)
    o = { ...D, ...o }; const k = new Kit(o), y = o.low ? 0.32 : 0.7; humanTorso(k, y, o);
    let g = k.part('frame', 1, k.root, 0, y / 2 - 0.02, 0); k.cyl(g, 0.045, 0.045, y - 0.06, 'frame'); g = k.part('stand', 1, k.root, 0, 0.03, 0); k.cyl(g, 0.26, 0.3, 0.06, 'motor');
    k.anim = (p, a) => { k.J.neck.rotation.y = Math.sin(p * 0.35) * 0.5 * a; for (const n of ['L', 'R']) if (k.J['sh' + n]) { const q = n === 'L' ? 0 : 1.6; k.J['sh' + n].rotation.x = -(0.5 + 0.35 * Math.sin(p * 0.5 + q)) * a; k.J['el' + n].rotation.x = -0.35 - 0.5 * a; } k.J.torso.rotation.y = Math.sin(p * 0.25) * 0.15 * a; };
    k.fixed = true; return k;
  },
  service(o) { // person-friendly robot on a wheeled base
    o = { ...D, head: 'round', hands: 'five', screen: true, ...o }; const k = new Kit(o); humanTorso(k, 0.62, o);
    let g = k.part('frame', 1, k.root, 0, 0.36, 0); k.cyl(g, 0.035, 0.035, 0.46, 'frame');
    g = k.part('chassis', 1, k.root, 0, 0.11, 0); k.cyl(g, 0.24, 0.26, 0.05, 'frame');
    for (const s of [-1, 1]) { k.motor('wheelmotor', k.root, 0.045, 0.07, 'x', s * 0.13, 0.08, 0); k.wheel('wheel', k.root, 0.08, 0.035, s * 0.2, 0.08, 0, s); }
    k.lidar(k.root, 0, 0.16, 0.2, 0.045);
    g = k.part('cover', 7, k.root, 0, 0.2, 0); k.cyl(g, 0.2, 0.28, 0.16, 'shell'); k.cyl(g, 0.085, 0.17, 0.32, 'shell', 0, 0.23, 0);
    k.anim = (p, a) => { k.J.neck.rotation.y = Math.sin(p * 0.3) * 0.25 * a; for (const n of ['L', 'R']) if (k.J['sh' + n]) { k.J['sh' + n].rotation.x = -0.15 - 0.15 * a * Math.sin(p * 0.5 + (n === 'L' ? 0 : 2)); k.J['el' + n].rotation.x = -0.55; } };
    k.speed = 0.55; return k;
  },
  quad(o) {
    const k = new Kit(o), L = 0.62, H = 0.52; const b = k.joint('body', k.root, 0, H, 0);
    let g = k.part('frame', 1, b); for (const s of [-1, 1]) k.box(g, 0.025, 0.03, L, 'frame', s * 0.09, 0, 0); for (const z of [-0.28, 0, 0.28]) k.box(g, 0.2, 0.025, 0.03, 'frame', 0, 0, z);
    k.battery(b, 0.13, 0.075, 0.24, 0, -0.03, -0.05); k.board('pdb', 3, b, 0.08, 0.06, 0.02, -0.045, 0.035, 0.12, 'pdb').rotation.x = -Math.PI / 2; k.board('computer', 4, b, 0.13, 0.09, 0.025, 0.03, 0.04, -0.02).rotation.x = -Math.PI / 2; k.board('drive', 4, b, 0.13, 0.05, 0.02, 0, 0.04, -0.17).rotation.x = -Math.PI / 2;
    g = k.part('imu', 5, b, 0.05, 0.035, 0.12); k.box(g, 0.03, 0.02, 0.03, 'sens'); k.cam('camera', b, 0, 0.01, L / 2 + 0.055, 0.045); k.estop(b, 0, 0.082, -0.24, 0.026);
    if (o.lidar !== false) { if (o.dome) { g = k.part('lidar', 5, b, 0, -0.02, L / 2 + 0.12); k.sph(g, 0.04, 'sens'); k.sph(g, 0.032, 'glass', 0, -0.018, 0.012); } else k.lidar(b, 0, 0.13, 0.1, 0.055); }
    g = k.part('cover', 7, b); k.rbox(g, 0.23, 0.14, L + 0.06, 'shell', 0, 0.005, 0, 0.045); k.rbox(g, 0.17, 0.11, 0.05, 'glass', 0, 0.01, L / 2 + 0.03, 0.02); k.box(g, 0.235, 0.02, L * 0.7, 'acc', 0, 0.03, 0);
    if (o.arm) { const a = k.joint('qa', b, 0, 0.09, 0.2); k.motor('shoulder', a, 0.035, 0.06, 'x'); g = k.part('frame', 1, a); k.cyl(g, 0.016, 0.016, 0.26, 'frame', 0, 0.09, -0.09, -0.8); }
    for (const [n, x, z] of [['FL', -1, 1], ['FR', 1, 1], ['BL', -1, -1], ['BR', 1, -1]]) {
      const h = k.joint('h' + n, b, x * 0.15, 0, z * L * 0.4); k.motor('hip', h, 0.052, 0.07, 'z'); k.motor('thigh', h, 0.052, 0.05, 'x', x * 0.045, 0, 0);
      g = k.part('frame', 1, h); k.cyl(g, 0.014, 0.014, 0.24, 'frame', x * 0.045, -0.12, 0); g = k.part('cover', 7, h); k.rbox(g, 0.045, 0.24, 0.085, 'shell', x * 0.055, -0.115, 0, 0.018);
      const kn = k.joint('k' + n, h, x * 0.045, -0.245, 0); k.motor('knee', kn, 0.032, 0.055, 'x'); g = k.part('leg', 1, kn); k.cyl(g, 0.017, 0.011, 0.25, 'motor', 0, -0.125, 0);
      g = k.part('foot', 5, kn, 0, -0.255, 0); k.sph(g, 0.024, 'rubber');
    }
    k.anim = (p, a) => { for (const [n, q] of [['FL', 0], ['BR', 0], ['FR', Math.PI], ['BL', Math.PI]]) { const s = Math.sin(p + q), c = Math.max(0, Math.cos(p + q)); k.J['h' + n].rotation.x = 0.62 + 0.32 * a * s * -1; k.J['k' + n].rotation.x = -1.22 - 0.45 * a * c; } b.position.y = 0.415 + 0.008 * a * Math.sin(2 * p); };
    k.speed = 0.9; k.stride = 9; return k;
  },
  arm(o) { // six-joint arm; mount: floor, bench, mobile
    const k = new Kit(o), f = o.fat ?? 1, base = o.mount === 'mobile' ? 0.34 : o.mount === 'bench' ? 0.42 : 0.02;
    let g = k.part('stand', 1, k.root);
    if (o.mount === 'mobile') { k.box(g, 0.6, 0.16, 0.85, 'frame', 0, 0.2, 0); for (const s of [-1, 1]) for (const z of [-0.28, 0.28]) { k.motor('wheelmotor', k.root, 0.05, 0.07, 'x', s * 0.24, 0.1, z); k.wheel('wheel', k.root, 0.1, 0.05, s * 0.32, 0.1, z, s); } g = k.part('cover', 7, k.root); k.rbox(g, 0.62, 0.2, 0.9, 'shell', 0, 0.23, 0, 0.05); k.battery(k.root, 0.3, 0.1, 0.24, 0, 0.21, -0.25); k.lidar(k.root, 0, 0.24, 0.48, 0.05); }
    else if (o.mount === 'bench') { k.box(g, 0.95, 0.04, 0.7, 'frame', 0, 0.4, 0); for (const x of [-0.42, 0.42]) for (const z of [-0.3, 0.3]) k.box(g, 0.04, 0.4, 0.04, 'motor', x, 0.2, z); }
    else k.cyl(g, 0.26 * f, 0.3 * f, 0.04, 'motor', 0, 0.02, 0);
    const cab = o.mount === 'mobile' ? k.joint('cab', k.root, 0, 0.22, 0.12) : k.joint('cab', k.root, -0.72, o.mount === 'bench' ? 0 : 0, -0.25);
    if (o.mount !== 'mobile') { g = k.part('cabinet', 7, cab, 0, 0.25, 0); k.rbox(g, 0.32, 0.5, 0.26, 'shell', 0, 0, 0, 0.02); g = k.part('mains', 3, cab, 0, 0.08, 0.02); k.box(g, 0.16, 0.08, 0.1, 'batt'); k.estop(cab, 0, 0.53, 0, 0.035); }
    else k.estop(k.root, 0.2, 0.36, -0.36, 0.035);
    const cy = o.mount === 'mobile' ? 0 : 0.2; k.board('pdb', 3, cab, 0.1, 0.08, 0.02, -0.08, cy, 0.04, 'pdb'); k.board('computer', 4, cab, 0.13, 0.09, 0.025, 0.05, cy + (o.mount === 'mobile' ? 0.02 : 0.17), 0.04); k.board('drive', 4, cab, 0.2, 0.07, 0.03, 0, cy + (o.mount === 'mobile' ? -0.05 : 0.08), 0.04);
    const mk = (tag, x, z) => {
      const R = 0.1 * f, A = 0.46 * (o.reach ?? 1), F = 0.42 * (o.reach ?? 1);
      const j1 = k.joint('j1' + tag, k.root, x, base, z); k.motor('j1', j1, R * 1.15, 0.12, 'y', 0, 0.06, 0); g = k.part('cover', 7, j1); k.cyl(g, R * 1.2, R * 1.45, 0.2, 'shell', 0, 0.11, 0);
      const j2 = k.joint('j2' + tag, j1, 0, 0.26, 0); k.motor('j2', j2, R, R * 2.3, 'x'); g = k.part('frame', 1, j2); k.box(g, R * 0.7, A, R * 0.7, 'frame', 0, A / 2, 0); g = k.part('cover', 7, j2); k.rbox(g, R * 1.45, A * 0.92, R * 1.5, 'shell', 0, A / 2, 0, R * 0.35);
      const j3 = k.joint('j3' + tag, j2, 0, A, 0); k.motor('j3', j3, R * 0.82, R * 2, 'x'); g = k.part('frame', 1, j3); k.box(g, R * 0.5, F, R * 0.5, 'frame', 0, F / 2, 0); g = k.part('cover', 7, j3); k.cyl(g, R * 0.52, R * 0.78, F * 0.86, 'shell', 0, F / 2, 0);
      const j4 = k.joint('j4' + tag, j3, 0, F, 0); k.motor('j4', j4, R * 0.5, 0.05, 'y'); const j5 = k.joint('j5' + tag, j4, 0, 0.05, 0); k.motor('j5', j5, R * 0.48, R * 1.2, 'x'); const j6 = k.joint('j6' + tag, j5, 0, 0.07, 0); k.motor('j6', j6, R * 0.42, 0.03, 'y');
      k.cam('camera', j6, 0, 0.03, R * 0.6, 0.035);
      const gr = k.part('gripper', 2, j6, 0, 0.05, 0);
      if (o.tool === 'suction') { k.box(gr, 0.24, 0.03, 0.2, 'motor', 0, 0.02, 0); for (const a of [-0.08, 0, 0.08]) for (const b of [-0.06, 0.06]) k.cyl(gr, 0.016, 0.024, 0.03, 'rubber', a, 0.05, b); }
      else if (o.tool === 'weld') { k.box(gr, 0.05, 0.05, 0.05, 'motor', 0, 0.02, 0); k.cyl(gr, 0.012, 0.02, 0.14, 'gold', 0, 0.09, 0); k.box(gr, 0.1, 0.03, 0.03, 'ring', 0, 0.04, 0); }
      else { k.box(gr, 0.11 * Math.max(1, f * 0.8), 0.03, 0.05, 'motor', 0, 0.01, 0); const fl = k.joint('fl' + tag, gr, -0.045, 0.025, 0), fr = k.joint('fr' + tag, gr, 0.045, 0.025, 0); k.box(fl, 0.014, 0.08, 0.035, 'frame', 0, 0.04, 0); k.box(fr, 0.014, 0.08, 0.035, 'frame', 0, 0.04, 0); }
      const tip = new T.Object3D(); tip.position.y = 0.13; gr.add(tip); k.tip ||= tip;
    };
    if (o.dual) { g = k.part('cover', 7, k.root); k.rbox(g, 0.26, 0.5, 0.2, 'shell', 0, base + 0.25, -0.14, 0.05); mk('', -0.2, 0); mk('b', 0.2, 0); } else mk('', 0, 0);
    k.pose = (b, s, e, w, grip = 1) => { for (const t of o.dual ? ['', 'b'] : ['']) { const m = t ? -1 : 1; k.J['j1' + t].rotation.y = b * m; k.J['j2' + t].rotation.x = s; k.J['j3' + t].rotation.x = e; k.J['j5' + t].rotation.x = w; if (k.J['fl' + t]) { k.J['fl' + t].position.x = -0.018 - 0.03 * grip; k.J['fr' + t].position.x = 0.018 + 0.03 * grip; } } };
    k.home = [0, 0.15, 1.25, 1.2, 1]; k.pose(...k.home); k.isArm = true; k.fixed = o.mount !== 'mobile'; return k;
  },
  unimate(o) { // 1961: hydraulic, programmed from a magnetic drum. No camera, no microchip.
    const k = new Kit(o); let g = k.part('stand', 1, k.root); k.box(g, 0.8, 0.06, 1.1, 'motor', 0, 0.03, 0); g = k.part('cover', 7, k.root); k.rbox(g, 0.74, 0.5, 1, 'shell', 0, 0.32, 0, 0.03); k.box(g, 0.75, 0.05, 0.5, 'acc', 0, 0.42, 0.1);
    g = k.part('pump', 3, k.root, -0.18, 0.2, -0.28); k.cyl(g, 0.11, 0.11, 0.24, 'batt', 0, 0, 0, Math.PI / 2); g = k.part('mains', 3, k.root, 0.2, 0.18, -0.36); k.box(g, 0.16, 0.14, 0.1, 'pdb'); g = k.part('drum', 4, k.root, 0.18, 0.24, -0.08); k.cyl(g, 0.09, 0.09, 0.22, 'gold', 0, 0, 0, 0, 0, Math.PI / 2); g = k.part('valves', 4, k.root, -0.16, 0.26, 0.06); k.box(g, 0.2, 0.09, 0.1, 'ring'); for (let i = 0; i < 4; i++) k.cyl(g, 0.014, 0.014, 0.06, 'frame', -0.075 + i * 0.05, 0.07, 0);
    k.estop(k.root, 0.28, 0.6, -0.4, 0.035); const j1 = k.joint('j1', k.root, 0, 0.58, 0.16); g = k.part('actuator', 2, j1); k.cyl(g, 0.17, 0.2, 0.16, 'motor', 0, 0.06, 0); const j2 = k.joint('j2', j1, 0, 0.24, 0); g = k.part('actuator', 2, j2); k.cyl(g, 0.12, 0.12, 0.3, 'motor', 0, 0, 0, 0, 0, Math.PI / 2); g = k.part('encoder', 5, j2, 0.19, 0, 0); k.cyl(g, 0.05, 0.05, 0.04, 'sens', 0, 0, 0, 0, 0, Math.PI / 2);
    g = k.part('frame', 1, j2); k.box(g, 0.2, 0.2, 0.7, 'frame', 0, 0, 0.1); g = k.part('cover', 7, j2); k.rbox(g, 0.23, 0.23, 0.6, 'shell', 0, 0, 0.05, 0.02); const j3 = k.joint('j3', j2, 0, 0, 0.45); g = k.part('actuator', 2, j3); k.cyl(g, 0.045, 0.045, 0.6, 'frame', 0, 0, 0.1, Math.PI / 2); g = k.part('gripper', 2, j3, 0, 0, 0.42); k.box(g, 0.13, 0.05, 0.05, 'motor'); k.box(g, 0.02, 0.05, 0.13, 'frame', -0.05, 0, 0.08); k.box(g, 0.02, 0.05, 0.13, 'frame', 0.05, 0, 0.08); const tip = new T.Object3D(); tip.position.z = 0.17; g.add(tip); k.tip = tip;
    k.pose = (b, s, e) => { j1.rotation.y = b; j2.rotation.x = (s - 0.15) * 0.35; j3.position.z = 0.4 + 0.18 * (1.6 - Math.min(1.6, Math.abs(e))); }; k.home = [0, 0.15, 1.25, 1.2, 1]; k.pose(...k.home); k.isArm = true; k.fixed = true; return k;
  },
  amr(o) { // mobile base. shape: flat, tall, box, disc
    const k = new Kit(o), s = o.shape, W = s === 'disc' ? 0.36 : s === 'flat' ? 0.62 : 0.46, L = s === 'flat' ? 0.85 : s === 'box' ? 0.66 : W, H = s === 'disc' ? 0.1 : s === 'flat' ? 0.2 : 0.24, wr = s === 'disc' ? 0.035 : 0.085;
    let g = k.part('chassis', 1, k.root, 0, wr * 1.15, 0); s === 'disc' ? k.cyl(g, W / 2, W / 2, 0.02, 'frame') : k.box(g, W * 0.92, 0.03, L * 0.94, 'frame');
    const n = s === 'box' ? 3 : 1; for (const x of [-1, 1]) for (let i = 0; i < n; i++) { const z = n === 1 ? 0 : (i - 1) * L * 0.33; k.motor('wheelmotor', k.root, wr * 0.55, W * 0.14, 'x', x * W * 0.3, wr, z); k.wheel('wheel', k.root, wr, W * 0.09, x * W * 0.42, wr, z, x); }
    if (n === 1) for (const z of s === 'disc' ? [0.4] : [-0.4, 0.4]) { g = k.part('caster', 1, k.root, 0, wr * 0.4, z * L); k.sph(g, wr * 0.4, 'rubber'); }
    const y = wr * 1.15 + 0.03, u = s === 'disc' ? 0.5 : 1; k.battery(k.root, W * 0.4, 0.07 * u, L * 0.28, 0, y + 0.03 * u, -L * 0.2); for (const [id, st, x, z, m] of [['pdb', 3, -0.12, 0.08, 'pdb'], ['drive', 4, 0.12, 0.08, 'pcb'], ['computer', 4, 0, 0.22, 'pcb']]) k.board(id, st, k.root, 0.12 * (u + 0.2), 0.09 * u, 0.02, x * u * (W / 0.46), y + 0.03 * u, z * (L / 0.6), m).rotation.x = -Math.PI / 2;
    g = k.part('imu', 5, k.root, 0.03, y + 0.03 * u, 0.02 * L); k.box(g, 0.025 * u, 0.015, 0.025 * u, 'sens'); g = k.part('bumper', 5, k.root, 0, wr + H * 0.25, 0); s === 'disc' ? k.put(g, new T.TorusGeometry(W / 2 + 0.004, 0.012, 10, 40, Math.PI), 'rubber', 0, 0, 0, Math.PI / 2) : k.box(g, W * 0.96, 0.04, 0.03, 'rubber', 0, 0, L / 2 + 0.012);
    g = k.part('cover', 7, k.root, 0, wr * 0.75 + H / 2, 0); if (s === 'disc') { k.cyl(g, W / 2 - 0.004, W / 2, H * 0.72, 'shell', 0, 0.005, 0, 0, 0, 0, 48); k.cyl(g, W * 0.3, W * 0.3, 0.006, 'acc', 0, H * 0.4, 0); } else { k.rbox(g, W, H, L, 'shell', 0, 0, 0, 0.045); k.box(g, W * 1.005, 0.018, L * 0.8, 'acc', 0, H * 0.1, 0); }
    const top = wr * 0.75 + H;
    if (s === 'disc') { if (o.lidar !== false) k.lidar(k.root, 0, top + 0.02, -0.03, 0.038); if (o.brush) { g = k.part('brush', 2, k.root, 0, 0.018, 0.09); k.cyl(g, 0.018, 0.018, 0.2, 'ring', 0, 0, 0, 0, 0, Math.PI / 2); g = k.part('bin', 1, k.root, 0, 0.05, -0.135); k.box(g, 0.18, 0.045, 0.05, 'glass'); } if (o.blade) { g = k.part('blade', 2, k.root, 0, 0.022, 0); k.cyl(g, 0.09, 0.09, 0.008, 'frame'); for (let i = 0; i < 3; i++) k.box(g, 0.035, 0.004, 0.015, 'ring', Math.cos(i * 2.1) * 0.095, 0, Math.sin(i * 2.1) * 0.095, 0, -i * 2.1); } if (o.brush || o.blade) k.motor('toolmotor', k.root, 0.018, 0.04, 'y', 0.07, 0.055, 0.05); k.cam('camera', k.root, 0, y + 0.015, L * 0.47, 0.028); k.estop(k.root, 0, top + 0.012, 0.1, 0.014); }
    else {
      k.lidar(k.root, 0, wr + H * 0.55, L / 2 + 0.02, 0.045); k.cam('camera', k.root, 0, top - 0.03, L / 2 + 0.012, 0.045);
      if (s === 'flat') { const l = k.joint('lift', k.root, 0, top + 0.02, 0); g = k.part('lift', 2, l); k.rbox(g, W * 0.7, 0.03, L * 0.6, 'motor', 0, 0, 0, 0.01); k.estop(k.root, W * 0.36, top + 0.01, -L * 0.4, 0.03); }
      if (s === 'tall') { g = k.part('frame', 1, k.root); for (const x of [-1, 1]) k.box(g, 0.03, 0.85, 0.03, 'frame', x * W * 0.38, top + 0.42, -L * 0.36); g = k.part('tray', 1, k.root); for (const h of o.trays ?? [0.2, 0.5, 0.75]) k.rbox(g, W * 0.86, 0.025, L * 0.8, 'acc', 0, top + h, 0, 0.01); g = k.part('screen', 5, k.root, 0, top + 0.9, -L * 0.28); k.box(g, 0.2, 0.14, 0.02, 'glass', 0, 0, 0, -0.3); k.box(g, 0.17, 0.11, 0.004, 'eye', 0, 0.004, 0.012, -0.3); k.estop(k.root, W * 0.38, top + 0.87, -L * 0.36, 0.026); }
      if (s === 'box') { g = k.part('cover', 7, k.root); k.rbox(g, W * 0.92, 0.17, L * 0.9, 'shell', 0, top + 0.08, 0, 0.05); g = k.part('bin', 1, k.root, 0, top + 0.05, 0); k.box(g, W * 0.6, 0.1, L * 0.5, 'frame'); g = k.part('antenna', 5, k.root, W * 0.38, top + 0.4, -L * 0.38); k.cyl(g, 0.005, 0.005, 0.55, 'motor'); k.box(g, 0.1, 0.07, 0.004, 'ring', -0.05, 0.24, 0); k.estop(k.root, -W * 0.3, top + 0.17, -L * 0.3, 0.026); }
    }
    k.anim = (p, a) => { if (k.J.lift) k.J.lift.position.y = top + 0.02 + 0.03 * a; }; k.speed = s === 'disc' ? 0.3 : 0.8; return k;
  },
  storage(o) { // warehouse storage robots. mode: grid (drives on top of bins) or climb (climbs racks)
    const k = new Kit(o), grid = o.mode === 'grid', lift = grid ? 0.92 : 0; k.lift0 = lift;
    const env = new T.Group(); k.env = env; const mt = std(0x64748b, 0.6, 0.4), bin = std(0x2563eb, 0.1, 0.6), bin2 = std(0x0ea5e9, 0.1, 0.6);
    const E = (w, h, d, m, x, y, z) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); env.add(q); };
    if (grid) { for (let x = -1; x <= 2; x++) for (let z = -1; z <= 2; z++) for (const h of [0]) { E(0.03, 0.86, 0.03, mt, x * 0.62 - 0.31, 0.43 + h, z * 0.72 - 0.36); } for (let x = -1; x <= 2; x++) E(0.04, 0.03, 2.2, mt, x * 0.62 - 0.31, 0.87, 0.36 - 0.36); for (let z = -1; z <= 2; z++) E(1.9, 0.03, 0.04, mt, 0, 0.87, z * 0.72 - 0.36); for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) for (let y = 0; y < 3; y++) E(0.52, 0.24, 0.62, (x + z + y) % 2 ? bin : bin2, x * 0.62, 0.14 + y * 0.26, z * 0.72); }
    else { for (const x of [-0.55, 0.55]) for (const z of [-0.95, -0.55]) E(0.04, 2, 0.04, mt, x, 1, z); for (let y = 0; y < 5; y++) { E(1.12, 0.02, 0.44, mt, 0, 0.32 + y * 0.38, -0.75); for (const x of [-0.27, 0.27]) E(0.42, 0.2, 0.36, y % 2 ? bin : bin2, x, 0.44 + y * 0.38, -0.75); } }
    const r = k.joint('bot', k.root, 0, lift, 0), W = 0.52, L = 0.72; let g = k.part('chassis', 1, r, 0, 0.1, 0); k.box(g, W, 0.03, L, 'frame');
    for (const x of [-1, 1]) for (const z of [-0.26, 0.26]) { k.motor('wheelmotor', r, 0.035, 0.05, 'x', x * 0.19, 0.06, z); k.wheel('wheel', r, 0.06, 0.035, x * 0.25, 0.06, z, x); }
    k.battery(r, 0.2, 0.1, 0.14, -0.1, 0.17, -0.24); k.board('pdb', 3, r, 0.1, 0.07, 0.02, 0.12, 0.15, -0.26, 'pdb').rotation.x = -1.57; k.board('drive', 4, r, 0.12, 0.07, 0.02, 0.13, 0.15, -0.16).rotation.x = -1.57; k.board('computer', 4, r, 0.12, 0.09, 0.02, -0.12, 0.15, -0.1).rotation.x = -1.57;
    g = k.part('trackpos', 5, r, 0, 0.08, 0.37); k.box(g, 0.06, 0.03, 0.02, 'sens'); k.estop(r, 0.18, grid ? 0.5 : 0.25, -0.3, 0.028);
    if (grid) { g = k.part('cover', 7, r, 0, 0.3, 0); k.rbox(g, W + 0.04, 0.38, 0.4, 'shell', 0, 0, -0.17, 0.05); k.rbox(g, W + 0.04, 0.08, L + 0.06, 'shell', 0, 0.16, 0, 0.03); k.box(g, W * 0.7, 0.02, 0.01, 'eye', 0, 0.16, 0.392); k.motor('toolmotor', r, 0.04, 0.2, 'x', 0, 0.4, 0.05); const l = k.joint('hoist', r, 0, 0.3, 0.17); g = k.part('hoist', 2, l); k.box(g, 0.4, 0.03, 0.32, 'motor'); for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(g, 0.02, 0.06, 0.02, 'ring', x * 0.18, -0.04, z * 0.14); } k.anim = (p, a) => { l.position.y = 0.3 - 0.16 * a * (0.5 - 0.5 * Math.cos(p * 0.5)); }; }
    else { g = k.part('cover', 7, r, 0, 0.16, 0); k.rbox(g, W + 0.03, 0.12, L + 0.04, 'shell', 0, 0, 0, 0.04); k.box(g, W * 0.6, 0.015, 0.01, 'eye', 0, 0, 0.385); k.motor('toolmotor', r, 0.035, 0.1, 'x', 0, 0.12, -0.36); g = k.part('climber', 2, r); for (const x of [-1, 1]) k.cyl(g, 0.05, 0.05, 0.03, 'ring', x * 0.29, 0.12, -0.38, 0, 0, Math.PI / 2, 12); g = k.part('tray', 1, r, 0, 0.25, 0); k.box(g, 0.42, 0.02, 0.4, 'frame'); k.lidar(r, 0, 0.14, 0.38, 0.03); k.anim = (p, a) => { r.position.y = a * 0.75 * (0.5 - 0.5 * Math.cos(p * 0.25)); }; }
    k.noRoam = true; k.speed = 0.4; return k;
  },
  tracked(o) {
    const k = new Kit(o), sc = o.big ? 1 : 0.72, r = k.joint('bot', k.root, 0, 0, 0); r.scale.setScalar(sc); let g = k.part('chassis', 1, r, 0, 0.2, 0); k.box(g, 0.42, 0.05, 0.85, 'frame');
    if (o.wheels) for (const x of [-1, 1]) for (const z of [-0.32, 0, 0.32]) { k.motor('wheelmotor', r, 0.05, 0.1, 'x', x * 0.2, 0.15, z); k.wheel('wheel', r, 0.15, 0.1, x * 0.31, 0.15, z, x); }
    else for (const x of [-1, 1]) {
      g = k.part('track', 2, r, x * 0.3, 0.16, 0); const sh = new T.Shape(); sh.absarc(0.38, 0, 0.14, -Math.PI / 2, Math.PI / 2); sh.absarc(-0.38, 0, 0.14, Math.PI / 2, Math.PI * 1.5); const ge = new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 14 }); ge.translate(0, 0, -0.06); k.put(g, ge, 'rubber', 0, 0, 0, 0, Math.PI / 2); for (const z of [-0.38, -0.13, 0.13, 0.38]) k.cyl(g, 0.09, 0.09, 0.13, 'frame', 0, 0, z, 0, 0, Math.PI / 2); for (let i = 0; i < 14; i++) for (const y of [-0.14, 0.14]) k.box(g, 0.125, 0.018, 0.025, 'motor', 0, y, -0.39 + i * 0.06);
      k.motor('trackmotor', r, 0.06, 0.12, 'x', x * 0.17, 0.2, -0.33); const fl = k.joint('flip' + (x < 0 ? 'L' : 'R'), r, x * 0.39, 0.16, 0.38); g = k.part('flipper', 2, fl); k.rbox(g, 0.05, 0.12, 0.38, 'rubber', 0, 0, 0.15, 0.02); fl.rotation.x = -0.6;
    }
    k.battery(r, 0.24, 0.12, 0.24, 0, 0.28, -0.24); k.board('pdb', 3, r, 0.1, 0.08, 0.02, -0.11, 0.25, 0.02, 'pdb').rotation.x = -1.57; k.board('drive', 4, r, 0.12, 0.08, 0.02, 0.1, 0.25, 0.02).rotation.x = -1.57; k.board('computer', 4, r, 0.14, 0.1, 0.02, 0, 0.25, 0.16).rotation.x = -1.57; k.estop(r, 0.13, 0.4, -0.36, 0.03);
    g = k.part('cover', 7, r, 0, 0.29, 0); k.rbox(g, 0.44, 0.17, 0.84, 'shell', 0, 0, 0, 0.03); g = k.part('antenna', 5, r, -0.17, 0.38, -0.36); k.cyl(g, 0.008, 0.008, 0.6, 'motor', 0, 0.28, 0); k.box(g, 0.05, 0.04, 0.05, 'sens');
    const m = k.part('mast', 1, r, 0.14, 0.38, -0.2); k.cyl(m, 0.014, 0.014, 0.42, 'frame', 0, 0.2, 0); k.cam('camera', r, 0.14, 0.82, -0.18, 0.07);
    const a = k.joint('a1', r, 0, 0.42, 0.12); k.motor('shoulder', a, 0.06, 0.14, 'x'); g = k.part('frame', 1, a); k.box(g, 0.05, 0.42, 0.05, 'frame', 0, 0.21, 0); const e = k.joint('a2', a, 0, 0.42, 0); k.motor('elbow', e, 0.045, 0.11, 'x'); g = k.part('frame', 1, e); k.box(g, 0.04, 0.36, 0.04, 'frame', 0, 0.18, 0); const w = k.joint('a3', e, 0, 0.37, 0); k.motor('wrist', w, 0.032, 0.08, 'x'); g = k.part('gripper', 2, w, 0, 0.05, 0); k.box(g, 0.09, 0.03, 0.04, 'motor'); k.box(g, 0.014, 0.09, 0.03, 'ring', -0.032, 0.05, 0); k.box(g, 0.014, 0.09, 0.03, 'ring', 0.032, 0.05, 0);
    k.anim = (p, q) => { a.rotation.x = -0.25 + 0.15 * q * Math.sin(p * 0.3); e.rotation.x = 1.5 + 0.2 * q * Math.sin(p * 0.3 + 1); w.rotation.x = 0.4; }; k.speed = 0.5; return k;
  },
  rover(o) {
    const k = new Kit({ color: 0xf1f5f9, accent: 0xd4a437, ...o }), s = o.small ? 0.62 : 1, r = k.joint('bot', k.root, 0, 0, 0); r.scale.setScalar(s); const Y = 0.62; let g = k.part('chassis', 1, r, 0, Y, 0); k.box(g, 0.62, 0.05, 0.8, 'frame');
    for (const x of [-1, 1]) {
      g = k.part('rocker', 1, r, x * 0.4, 0, 0); const bar = (z1, y1, z2, y2) => { const dz = z2 - z1, dy = y2 - y1; k.box(g, 0.035, 0.035, Math.hypot(dz, dy), 'frame', 0, (y1 + y2) / 2, (z1 + z2) / 2, -Math.atan2(dy, dz)); }; bar(0.05, Y - 0.02, 0.52, 0.3); bar(0.05, Y - 0.02, -0.26, 0.4); bar(-0.26, 0.4, -0.04, 0.24); bar(-0.26, 0.4, -0.52, 0.24);
      for (const z of [-0.52, -0.02, 0.52]) { k.motor('wheelmotor', r, 0.05, 0.08, 'x', x * 0.42, 0.14, z); const w = k.wheel('wheel', r, 0.14, 0.13, x * 0.52, 0.14, z, x); w.children[0].children[0].material = k.m.frame; if (!o.small && z) k.motor('steer', r, 0.035, 0.07, 'y', x * 0.43, 0.27, z); }
    }
    if (o.power === 'solar') { g = k.part('solar', 3, r, 0, Y + 0.42, -0.3); k.box(g, 0.7, 0.62, 0.025, 'solar', 0, 0, 0, -0.25); for (let i = -2; i <= 2; i++) k.box(g, 0.004, 0.62, 0.03, 'frame', i * 0.14, 0, 0, -0.25); } else { g = k.part('rtg', 3, r, 0, Y + 0.2, -0.56); k.cyl(g, 0.1, 0.1, 0.28, 'motor', 0, 0, 0, 0.9); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; k.box(g, 0.012, 0.07, 0.24, 'frame', Math.cos(q) * 0.13, Math.sin(q) * 0.13 * 0.6, Math.sin(q) * 0.08, 0.9 - 1.57, 0, 0); } }
    k.battery(r, 0.2, 0.1, 0.18, 0.14, Y + 0.09, -0.2); k.board('pdb', 3, r, 0.12, 0.09, 0.02, -0.14, Y + 0.06, -0.2, 'pdb').rotation.x = -1.57; k.board('computer', 4, r, 0.16, 0.12, 0.03, -0.12, Y + 0.07, 0.06).rotation.x = -1.57; k.board('drive', 4, r, 0.16, 0.09, 0.02, 0.13, Y + 0.06, 0.06).rotation.x = -1.57; g = k.part('imu', 5, r, 0, Y + 0.06, 0.22); k.box(g, 0.05, 0.04, 0.05, 'sens');
    g = k.part('cover', 7, r, 0, Y + 0.13, 0); k.rbox(g, 0.66, 0.22, 0.84, 'shell', 0, 0, 0, 0.03); k.box(g, 0.67, 0.05, 0.85, 'gold', 0, -0.06, 0);
    const m = k.joint('mast', r, 0.2, Y + 0.24, 0.32); g = k.part('mast', 1, m); k.cyl(g, 0.02, 0.026, o.small ? 0.3 : 0.62, 'white', 0, o.small ? 0.15 : 0.31, 0); k.cam('camera', m, 0, o.small ? 0.32 : 0.68, 0.02, 0.11); g = k.part('antenna', 5, r, -0.2, Y + 0.32, -0.25); k.cyl(g, 0.1, 0.1, 0.015, 'white', 0, 0.05, 0, 0.5); k.cyl(g, 0.01, 0.01, 0.1, 'frame');
    g = k.part('science', 5, r, 0, Y - 0.06, 0.36); k.box(g, 0.14, 0.1, 0.1, 'sens');
    if (!o.small) { const a = k.joint('a1', r, -0.2, Y + 0.06, 0.45); k.motor('shoulder', a, 0.045, 0.08, 'x'); g = k.part('frame', 1, a); k.cyl(g, 0.018, 0.018, 0.38, 'frame', 0, 0, 0.19, Math.PI / 2); const e = k.joint('a2', a, 0, 0, 0.38); k.motor('elbow', e, 0.038, 0.07, 'x'); g = k.part('frame', 1, e); k.cyl(g, 0.016, 0.016, 0.3, 'frame', 0, 0, 0.15, Math.PI / 2); g = k.part('drill', 2, e, 0, 0, 0.34); k.cyl(g, 0.055, 0.055, 0.1, 'motor'); k.cyl(g, 0.012, 0.012, 0.16, 'gold', 0, -0.1, 0); k.anim = (p, q) => { a.rotation.x = -0.5 + 0.1 * q * Math.sin(p * 0.2); e.rotation.x = 1.15; m.rotation.y = 0.5 * q * Math.sin(p * 0.25); }; } else k.anim = (p, q) => { m.rotation.y = 0.4 * q * Math.sin(p * 0.25); };
    k.speed = 0.28; k.ground = o.ground; return k;
  },
  spacearm(o) {
    const k = new Kit({ color: 0xf1f5f9, accent: 0x94a3b8, ...o }); let g = k.part('fixture', 1, k.root, 0, 0.05, 0); k.cyl(g, 0.26, 0.3, 0.1, 'frame'); for (let i = 0; i < 6; i++) k.cyl(g, 0.02, 0.02, 0.03, 'gold', Math.cos(i) * 0.22, 0.06, Math.sin(i) * 0.22);
    g = k.part('endeff', 2, k.root, 0, 0.17, 0); k.cyl(g, 0.11, 0.11, 0.16, 'motor'); k.board('computer', 4, k.root, 0.1, 0.08, 0.03, 0.17, 0.2, 0); k.board('drive', 4, k.root, 0.1, 0.06, 0.02, -0.17, 0.2, 0);
    const j1 = k.joint('j1', k.root, 0, 0.27, 0); k.motor('j1', j1, 0.085, 0.1, 'y'); const j2 = k.joint('j2', j1, 0, 0.12, 0); k.motor('j2', j2, 0.085, 0.2, 'x'); const boom = (j, L) => { g = k.part('frame', 1, j); k.cyl(g, 0.035, 0.035, L, 'frame', 0, L / 2, 0); g = k.part('cover', 7, j); k.cyl(g, 0.06, 0.06, L * 0.88, 'shell', 0, L / 2, 0); k.cyl(g, 0.062, 0.062, 0.03, 'acc', 0, L * 0.75, 0); }; boom(j2, 1.05); k.cam('camera', j2, 0.09, 0.9, 0.05, 0.06);
    const j3 = k.joint('j3', j2, 0, 1.05, 0); k.motor('j3', j3, 0.085, 0.2, 'x'); boom(j3, 1.05); const j4 = k.joint('j4', j3, 0, 1.05, 0); k.motor('j4', j4, 0.075, 0.09, 'y'); const j5 = k.joint('j5', j4, 0, 0.1, 0); k.motor('j5', j5, 0.075, 0.17, 'x'); const j6 = k.joint('j6', j5, 0, 0.11, 0); k.motor('j6', j6, 0.07, 0.09, 'y'); g = k.part('endeff', 2, j6, 0, 0.14, 0); k.cyl(g, 0.1, 0.1, 0.18, 'motor'); g = k.part('force', 5, j6, 0, 0.06, 0); k.cyl(g, 0.08, 0.08, 0.025, 'sens'); const tip = new T.Object3D(); tip.position.y = 0.2; k.inst.endeff[1].add(tip); k.tip = tip;
    k.pose = (b, s, e, w) => { j1.rotation.y = b; j2.rotation.x = s; j3.rotation.x = e; j5.rotation.x = w; }; k.home = [0, 0.1, 1.2, 0.9, 1]; k.pose(...k.home); k.isArm = true; k.fixed = true; k.space = true; return k;
  },
  surgical(o) {
    const k = new Kit(o), n = o.arms ?? 4; let g = k.part('stand', 1, k.root, 0, 0.09, 0); k.rbox(g, 0.62, 0.12, 0.8, 'motor', 0, 0, 0, 0.04); for (const x of [-0.26, 0.26]) for (const z of [-0.34, 0.34]) k.sph(g, 0.04, 'rubber', x, -0.05, z);
    g = k.part('frame', 1, k.root); k.box(g, 0.1, 1.05, 0.1, 'frame', 0, 0.66, -0.2); if (n > 1) k.box(g, 0.9, 0.06, 0.08, 'frame', 0, 1.24, 0); k.box(g, 0.08, 0.06, 0.3, 'frame', 0, 1.2, -0.08);
    g = k.part('cover', 7, k.root); k.rbox(g, 0.24, 0.9, 0.24, 'shell', 0, 0.62, -0.2, 0.06); if (n > 1) k.rbox(g, 1, 0.12, 0.16, 'shell', 0, 1.24, 0, 0.05); else k.rbox(g, 0.26, 0.12, 0.42, 'shell', 0, 1.2, -0.06, 0.05); k.box(g, 0.12, 0.02, 0.01, 'eye', 0, 0.85, -0.07);
    g = k.part('mains', 3, k.root, -0.16, 0.2, 0.08); k.box(g, 0.14, 0.09, 0.14, 'pdb'); k.battery(k.root, 0.16, 0.09, 0.16, 0.14, 0.21, 0.1); k.board('pdb', 3, k.root, 0.09, 0.08, 0.02, -0.04, 0.42, -0.18, 'pdb'); k.board('computer', 4, k.root, 0.12, 0.1, 0.025, 0.02, 0.6, -0.17); k.board('drive', 4, k.root, 0.12, 0.08, 0.02, 0.01, 0.78, -0.17); k.estop(k.root, 0, 1.12, -0.06 + 0.02, 0.03, Math.PI / 2);
    for (let i = 0; i < n; i++) {
      const x = n > 1 ? (i - (n - 1) / 2) * 0.27 : 0, j = k.joint('s' + i, k.root, x, 1.2, 0.12); k.motor('shoulder', j, 0.055, 0.1, 'y'); g = k.part('frame', 1, j); k.box(g, 0.03, 0.03, 0.3, 'frame', 0, 0, 0.17); g = k.part('cover', 7, j); k.rbox(g, 0.08, 0.075, 0.26, 'shell', 0, 0, 0.17, 0.025);
      const e = k.joint('e' + i, j, 0, 0, 0.33); k.motor('elbow', e, 0.045, 0.09, 'x'); g = k.part('frame', 1, e); k.box(g, 0.025, 0.32, 0.025, 'frame', 0, -0.17, 0); g = k.part('cover', 7, e); k.rbox(g, 0.065, 0.28, 0.065, 'shell', 0, -0.17, 0, 0.02); const w = k.joint('w' + i, e, 0, -0.34, 0); k.motor('wrist', w, 0.035, 0.07, 'x');
      g = k.part(n > 1 && i === 1 ? 'camera' : 'tool', n > 1 && i === 1 ? 5 : 2, w, 0, -0.12, 0); k.cyl(g, 0.007, 0.007, 0.3, 'frame', 0, -0.05, 0); k.box(g, 0.05, 0.08, 0.05, n > 1 && i === 1 ? 'sens' : 'acc', 0, 0.07, 0); g = k.part('force', 5, w, 0, -0.03, 0.03); k.box(g, 0.02, 0.02, 0.012, 'sens');
    }
    if (n > 1) { g = k.part('console', 4, k.root, 1.15, 0.5, 0.2); k.rbox(g, 0.5, 0.9, 0.4, 'shell', 0, -0.02, 0, 0.06); k.rbox(g, 0.34, 0.2, 0.2, 'glass', 0, 0.42, 0.14, 0.04); k.box(g, 0.5, 0.05, 0.25, 'motor', 0, 0.12, 0.28); } else k.cam('camera', k.root, 0.5, 1.35, 0.2, 0.09);
    if (n === 1) { g = k.part('mast', 1, k.root, 0.5, 0, 0.2); k.cyl(g, 0.02, 0.02, 1.3, 'frame', 0, 0.65, 0); k.cyl(g, 0.16, 0.16, 0.03, 'motor', 0, 0.02, 0); }
    k.anim = (p, a) => { for (let i = 0; i < n; i++) { k.J['s' + i].rotation.y = (n > 1 ? -(i - (n - 1) / 2) * 0.16 : 0) + 0.07 * a * Math.sin(p * 0.5 + i); k.J['e' + i].rotation.x = 0.12 + 0.1 * a * Math.sin(p * 0.4 + i * 2); k.J['w' + i].rotation.x = 0.1 * a * Math.sin(p * 0.6 + i); } }; k.anim(0, 0); k.fixed = true; return k;
  },
  drone(o) {
    const k = new Kit(o), r = k.joint('bot', k.root, 0, 0.42, 0); let g = k.part('frame', 1, r); const n = 4; for (let i = 0; i < n; i++) { const q = Math.PI / 4 + i * Math.PI / 2; k.cyl(g, 0.016, 0.016, 0.62, 'frame', Math.cos(q) * 0.31, 0.02, Math.sin(q) * 0.31, Math.PI / 2, 0, q - Math.PI / 2 + Math.PI); }
    g.children.forEach((c, i) => { const q = Math.PI / 4 + i * Math.PI / 2; c.rotation.set(0, 0, 0); c.lookAt(new T.Vector3(Math.cos(q) * 9, 0.02, Math.sin(q) * 9)); c.rotateX(Math.PI / 2); });
    for (let i = 0; i < n; i++) { const q = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(q) * 0.62, z = Math.sin(q) * 0.62; k.motor('rotor', r, 0.04, 0.07, 'y', x, 0.05, z); g = k.part('esc', 4, r, x * 0.55, 0.045, z * 0.55); k.box(g, 0.05, 0.015, 0.05, 'pcb'); const pj = k.joint('p' + i, r, x, 0.1, z); g = k.part('propeller', 2, pj); k.box(g, 0.56, 0.006, 0.04, 'rubber', 0, 0, 0, 0.12); }
    g = k.part('frame', 1, r); for (const x of [-0.2, 0.2]) { k.cyl(g, 0.012, 0.012, 0.36, 'frame', x, -0.2, 0.16); k.cyl(g, 0.012, 0.012, 0.36, 'frame', x, -0.2, -0.16); k.cyl(g, 0.012, 0.012, 0.5, 'frame', x, -0.38, 0, Math.PI / 2); }
    k.battery(r, 0.16, 0.09, 0.2, 0, 0.09, -0.06); k.board('pdb', 3, r, 0.1, 0.08, 0.02, 0, 0.03, -0.05, 'pdb').rotation.x = -1.57; k.board('computer', 4, r, 0.12, 0.1, 0.02, 0, 0.035, 0.1).rotation.x = -1.57; g = k.part('imu', 5, r, 0.07, 0.04, 0.03); k.box(g, 0.03, 0.02, 0.03, 'sens'); g = k.part('gps', 5, r, 0, 0.18, 0.1); k.cyl(g, 0.045, 0.05, 0.03, 'sens'); k.cam('camera', r, 0, -0.02, 0.21, 0.05); g = k.part('tank', 1, r, 0, -0.16, 0); k.rbox(g, 0.26, 0.2, 0.26, 'acc', 0, 0, 0, 0.05); k.motor('toolmotor', r, 0.025, 0.06, 'x', 0.1, -0.29, 0); g = k.part('antenna', 5, r, -0.09, 0.14, -0.1); k.cyl(g, 0.005, 0.005, 0.14, 'motor');
    g = k.part('cover', 7, r, 0, 0.08, 0.02); k.rbox(g, 0.26, 0.13, 0.38, 'shell', 0, 0, 0, 0.05);
    k.anim = (p, a) => { for (let i = 0; i < n; i++) k.J['p' + i].rotation.y = (i % 2 ? -1 : 1) * p * 4 * a; r.position.y = 0.42 + 0.75 * a + 0.02 * a * Math.sin(p * 0.6); r.rotation.x = 0.1 * a; }; k.speed = 1; k.fly = true; return k;
  },
};

// Which part connects to which, per builder. [from, to, wire type]. Rows whose part is missing on a model are skipped.
const CORE = [['battery', 'estop', 'power'], ['estop', 'pdb', 'safety'], ['pdb', 'computer', 'power'], ['pdb', 'drive', 'power'], ['computer', 'drive', 'data']];
const SENS = [['camera', 'computer', 'sensor'], ['lidar', 'computer', 'sensor'], ['imu', 'computer', 'sensor'], ['screen', 'computer', 'sensor'], ['bumper', 'computer', 'sensor'], ['antenna', 'computer', 'sensor']];
const ARMS = [['drive', 'shoulder', 'data'], ['pdb', 'shoulder', 'power'], ['shoulder', 'elbow', 'data'], ['elbow', 'wrist', 'data'], ['wrist', 'hand', 'data'], ['wrist', 'gripper', 'data']];
const LEGS = [['pdb', 'hip', 'power'], ['drive', 'hip', 'data'], ['hip', 'thigh', 'data'], ['hip', 'knee', 'data'], ['knee', 'ankle', 'data'], ['foot', 'computer', 'sensor']];
const UP = [['drive', 'waist', 'data'], ['drive', 'neck', 'data'], ...ARMS], WH = [['pdb', 'wheelmotor', 'power'], ['drive', 'wheelmotor', 'data'], ['drive', 'toolmotor', 'data'], ['drive', 'lift', 'data'], ['drive', 'steer', 'data']];
const J16 = [['drive', 'j1', 'power'], ['drive', 'j1', 'data'], ['j1', 'j2', 'data'], ['j2', 'j3', 'data'], ['j3', 'j4', 'data'], ['j4', 'j5', 'data'], ['j5', 'j6', 'data']];
const NET = {
  humanoid: [...CORE, ...LEGS, ...UP, ...SENS], half: [...CORE, ...UP, ...SENS], service: [...CORE, ...WH, ...UP, ...SENS], quad: [...CORE, ...LEGS, ['drive', 'shoulder', 'data'], ...SENS],
  arm: [['mains', 'estop', 'power'], ...CORE, ...WH, ...J16, ['j6', 'gripper', 'data'], ...SENS],
  unimate: [['mains', 'estop', 'power'], ['estop', 'pump', 'safety'], ['pump', 'valves', 'power'], ['drum', 'valves', 'data'], ['valves', 'actuator', 'power'], ['valves', 'gripper', 'power'], ['encoder', 'drum', 'sensor']],
  amr: [...CORE, ...WH, ...SENS], storage: [...CORE, ...WH, ['trackpos', 'computer', 'sensor'], ['lidar', 'computer', 'sensor']],
  tracked: [...CORE, ...WH, ['pdb', 'trackmotor', 'power'], ['drive', 'trackmotor', 'data'], ['drive', 'flipper', 'data'], ['drive', 'shoulder', 'data'], ['shoulder', 'elbow', 'data'], ['elbow', 'wrist', 'data'], ['wrist', 'gripper', 'data'], ...SENS],
  rover: [['rtg', 'battery', 'power'], ['solar', 'battery', 'power'], ['battery', 'pdb', 'power'], ...CORE.slice(2), ...WH, ['drive', 'shoulder', 'data'], ['shoulder', 'elbow', 'data'], ['elbow', 'drill', 'data'], ['science', 'computer', 'sensor'], ...SENS],
  spacearm: [['fixture', 'endeff', 'power'], ['endeff', 'computer', 'power'], ['computer', 'drive', 'data'], ...J16, ['j6', 'endeff', 'data'], ['force', 'computer', 'sensor'], ['camera', 'computer', 'sensor']],
  surgical: [['mains', 'battery', 'power'], ...CORE, ['drive', 'shoulder', 'data'], ['shoulder', 'elbow', 'data'], ['elbow', 'wrist', 'data'], ['wrist', 'tool', 'data'], ['force', 'drive', 'sensor'], ['camera', 'computer', 'sensor'], ['console', 'computer', 'data']],
  drone: [['battery', 'pdb', 'power'], ['pdb', 'computer', 'power'], ['pdb', 'esc', 'power'], ['computer', 'esc', 'data'], ['esc', 'rotor', 'power'], ['computer', 'toolmotor', 'data'], ['gps', 'computer', 'sensor'], ...SENS],
};

export function buildRobot(kind, opts = {}) {
  const k = B[kind](opts); k.kind = kind; if (k.anim) k.anim(0, 0);
  k.parts = Object.keys(k.inst); k.net = NET[kind].filter(([a, b]) => k.inst[a] && k.inst[b]);
  return k;
}
// Tubes between part centres, in the robot's own space. Each destination instance gets a wire from the nearest source.
export function buildWires(k) {
  const g = new T.Group(), inv = new T.Matrix4(); k.root.updateMatrixWorld(true); inv.copy(k.root.matrixWorld).invert();
  const at = o => { const b = new T.Vector3(); o.getWorldPosition(b); return b.applyMatrix4(inv); };
  const size = new T.Box3().setFromObject(k.root).getSize(new T.Vector3()).length();
  k.net.forEach(([a, b, type], i) => {
    const A = k.inst[a], Bn = k.inst[b], many = A.length > Bn.length ? A : Bn, few = many === A ? Bn : A;
    const used = a === b ? [] : many;
    used.forEach((m, j) => {
      const p = at(m), src = few.map(at).sort((x, y) => x.distanceTo(p) - y.distanceTo(p)); let q = src[0]; if (kindFar(k.kind, a, b)) q = src[src.length - 1];
      if (k.kind === 'spacearm' && b === 'endeff' && a === 'fixture' && j > 0) return; if (k.kind === 'spacearm' && a === 'endeff' && j > 0) return; if (k.kind === 'spacearm' && a === 'j6' && j === 0) return;
      const s = many === A ? p : q, e = many === A ? q : p, d = s.distanceTo(e); if (d < 1e-4) return;
      const off = ((i * 37 + j * 11) % 9 - 4) / 4, mid = s.clone().lerp(e, 0.5).add(new T.Vector3(off * d * 0.12, Math.abs(off) * d * 0.05, d * 0.09 + off * d * 0.05));
      const c = new T.CatmullRomCurve3([s, s.clone().lerp(mid, 0.55), mid, e.clone().lerp(mid, 0.55), e]);
      const tube = new T.Mesh(new T.TubeGeometry(c, 26, size * (type === 'power' ? 0.0042 : 0.003), 7), new T.MeshBasicMaterial({ color: lin(WIRE[type].c), depthTest: false, transparent: true }));
      const w = new T.Group(); w.add(tube); const dot = new T.Mesh(new T.SphereGeometry(size * 0.0055, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); tube.renderOrder = 5; dot.renderOrder = 6; w.add(dot); w.userData = { net: i, type, curve: c, dot, ph: (i * 0.17 + j * 0.31) % 1 }; g.add(w);
    });
  });
  return g;
}
const kindFar = (k, a, b) => k === 'spacearm' && a === 'j6' && b === 'endeff';
export function disposeAll(o) { o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x.dispose()); } }); }
