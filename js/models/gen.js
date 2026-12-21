// Procedural generator for the ApNamaCroSasS 3D design library.
// Every design is original: it is built in the browser from code, using a seeded random
// number generator, so design #id always gives exactly the same model. Nothing here is
// copied from another website or product. Uses the global THREE (r128).
const T = window.THREE;

export const CATS = [
  { id: 'cpu', name: 'CPU chips', one: 'CPU', icon: '🧠' },
  { id: 'gpu', name: 'GPU cards', one: 'GPU', icon: '🎮' },
  { id: 'server', name: 'Server racks', one: 'Server rack', icon: '🗄️' },
  { id: 'car', name: 'Electric cars', one: 'Electric car', icon: '🚗' },
  { id: 'rocket', name: 'Rockets', one: 'Rocket', icon: '🚀' },
  { id: 'sat', name: 'Satellites', one: 'Satellite', icon: '🛰️' },
  { id: 'solar', name: 'Solar energy systems', one: 'Solar system', icon: '☀️' },
  { id: 'wind', name: 'Wind turbines', one: 'Wind turbine', icon: '🌬️' },
  { id: 'battery', name: 'Batteries and EV charging', one: 'Battery and charging', icon: '🔋' },
  { id: 'green', name: 'Green data centers', one: 'Green data center', icon: '🌿' },
];
export const PER_CAT = 100;
export const TOTAL = CATS.length * PER_CAT;

// ---------- seeded random ----------
function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function kit(seed) {
  const r = mulberry(seed);
  const k = {
    r,
    rand: (a, b) => a + (b - a) * r(),
    int: (a, b) => a + Math.floor(r() * (b - a + 1)),
    pick: a => a[Math.floor(r() * a.length)],
    chance: p => r() < p,
  };
  return k;
}

// ---------- materials (cached per design so exports stay small) ----------
function matKit() {
  const cache = new Map();
  return (color, o = {}) => {
    const key = [color, o.metal, o.rough, o.emi, o.opacity, o.side, o.map ? 1 : 0, o.primary ? 1 : 0].join('|');
    if (cache.has(key)) return cache.get(key);
    const m = new T.MeshStandardMaterial({
      color: new T.Color(color).convertSRGBToLinear(), metalness: o.metal ?? 0.1, roughness: o.rough ?? 0.6,
      emissive: o.emi ? new T.Color(color).convertSRGBToLinear() : new T.Color(0), emissiveIntensity: o.emi || 0,
      transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1, side: o.side ?? T.FrontSide, map: o.map || null,
    });
    if (o.primary) m.userData.primary = true;
    cache.set(key, m);
    return m;
  };
}

// ---------- geometry helpers ----------
const V = (x, y, z) => new T.Vector3(x, y, z);
function place(obj, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); return obj; }
function mesh(geo, mat, parent, x, y, z, rx, ry, rz) { const m = place(new T.Mesh(geo, mat), x, y, z, rx, ry, rz); if (parent) parent.add(m); return m; }
function box(w, h, d, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return mesh(new T.BoxGeometry(w, h, d), mat, parent, x, y, z, rx, ry, rz); }
function cyl(rt, rb, h, seg, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return mesh(new T.CylinderGeometry(rt, rb, h, seg), mat, parent, x, y, z, rx, ry, rz); }

// Many identical small parts (pins, vents, fins) are merged into one mesh: one draw call.
function batch() {
  const parts = [];
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
  return {
    add(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      q.setFromEuler(e.set(rx, ry, rz)); m4.compose(V(x, y, z), q, s.set(sx, sy, sz));
      geo.applyMatrix4(m4); parts.push(geo);
    },
    box(w, h, d, x, y, z, rx, ry, rz) { this.add(new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); },
    get count() { return parts.length; },
    mesh(mat, parent) {
      if (!parts.length) return null;
      let n = 0;
      const flat = parts.map(g => { const f = g.index ? g.toNonIndexed() : g; if (f !== g) g.dispose(); n += f.attributes.position.count; return f; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      let o = 0;
      for (const g of flat) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
      const out = new T.BufferGeometry();
      out.setAttribute('position', new T.BufferAttribute(pos, 3));
      out.setAttribute('normal', new T.BufferAttribute(nor, 3));
      const me = new T.Mesh(out, mat); if (parent) parent.add(me); return me;
    },
  };
}
function rrect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function extrude(shape, depth, bevel = 0, curveSegments = 10) {
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments });
  g.translate(0, 0, -depth / 2); return g;
}
function lathe(points, seg = 32) { return new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), seg); }

// Solar cell texture (made once, shared).
let cellTex = null;
function cells() {
  if (cellTex) return cellTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8ced8'; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 6; x++) {
    const gx = 3 + x * 20.5, gy = 3 + y * 25.2;
    const gr = g.createLinearGradient(gx, gy, gx + 19, gy + 24); gr.addColorStop(0, '#1b3a8a'); gr.addColorStop(1, '#0d1f52');
    g.fillStyle = gr; g.fillRect(gx, gy, 19, 24);
    g.fillStyle = 'rgba(200,210,230,.55)'; g.fillRect(gx, gy + 8, 19, 0.8); g.fillRect(gx, gy + 16, 19, 0.8);
  }
  cellTex = new T.CanvasTexture(c); cellTex.encoding = T.sRGBEncoding; cellTex.anisotropy = 4;
  return cellTex;
}

const PAINT = ['#e5e7eb', '#111827', '#b91c1c', '#1d4ed8', '#0f766e', '#f59e0b', '#6b7280', '#7c3aed', '#065f46', '#9ca3af', '#0e7490', '#be123c', '#f97316', '#1e3a8a', '#d4d4d8', '#14532d'];
const LED = ['#22d3ee', '#39e58c', '#a78bfa', '#f472b6', '#facc15', '#60a5fa', '#fb7185'];

// ======================================================================
// Category builders. Each returns { obj, name, specs: [[label, value], ...] }.
// y = 0 is the ground; units are metres except chips and cards (scaled up to be visible).
// ======================================================================

function buildCPU(k, M) {
  const g = new T.Group();
  const s = k.rand(3.4, 6.5), d = s * k.pick([1, 1, 1, 1.2, 0.8, 1.35]), th = k.rand(0.12, 0.2);
  const pkg = k.pick(['LGA', 'PGA', 'BGA']);
  const subC = k.pick(['#1d5e3a', '#0f3d2e', '#26262b', '#3b2a14', '#14324f', '#2f1d4a']);
  const lift = pkg === 'PGA' ? 0.28 : pkg === 'BGA' ? 0.06 : 0.02;
  box(s, th, d, M(subC, { rough: 0.7 }), g, 0, lift + th / 2, 0);
  // contacts under the package
  const n = k.int(10, 22), pitch = Math.min(s, d) * 0.86 / n, hole = k.chance(0.5) ? Math.floor(n * k.rand(0.2, 0.35)) : 0;
  const pins = batch(); let count = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const ci = i - (n - 1) / 2, cj = j - (n - 1) / 2;
    if (Math.abs(ci) < hole / 2 && Math.abs(cj) < hole / 2) continue;
    const x = ci * pitch * (s / Math.min(s, d)), z = cj * pitch * (d / Math.min(s, d));
    if (pkg === 'PGA') pins.add(new T.CylinderGeometry(pitch * 0.12, pitch * 0.12, 0.28, 5), x, 0.14, z);
    else if (pkg === 'BGA') pins.add(new T.SphereGeometry(pitch * 0.28, 6, 4), x, 0.04, z);
    else pins.box(pitch * 0.55, 0.02, pitch * 0.55, x, lift - 0.005, z);
    count++;
  }
  pins.mesh(M('#d4a72c', { metal: 0.9, rough: 0.3 }), g);
  const top = lift + th;
  // SMD capacitors
  const caps = batch(), nc = k.int(6, 28);
  for (let i = 0; i < nc; i++) {
    const side = k.int(0, 3), t = k.rand(-0.45, 0.45);
    const x = side < 2 ? t * s : (side === 2 ? -1 : 1) * s * 0.44, z = side < 2 ? (side ? -1 : 1) * d * 0.44 : t * d;
    caps.box(0.12, 0.06, 0.07, x, top + 0.03, z, 0, k.chance(0.5) ? Math.PI / 2 : 0, 0);
  }
  caps.mesh(M('#a16207', { rough: 0.5 }), g);
  let topDesc;
  if (k.chance(0.68)) {
    const metal = k.pick([['#c0c4cc', 'Nickel-plated'], ['#b87333', 'Copper'], ['#d4af37', 'Gold-tone'], ['#2b2d31', 'Black']]);
    const w = s * k.rand(0.7, 0.86), dd = d * k.rand(0.7, 0.86), h = k.rand(0.18, 0.32);
    const ihs = mesh(extrude(rrect(w, dd, k.rand(0.05, 0.4)), h, 0.03), M(metal[0], { metal: 0.85, rough: 0.28, primary: true }), g, 0, top + h / 2 + 0.03, 0, Math.PI / 2);
    ihs.rotation.x = -Math.PI / 2;
    if (k.chance(0.5)) { const ear = M(metal[0], { metal: 0.85, rough: 0.3 }); box(w * 0.12, 0.08, dd * 0.4, ear, g, -w / 2 - w * 0.05, top + 0.04, 0); box(w * 0.12, 0.08, dd * 0.4, ear, g, w / 2 + w * 0.05, top + 0.04, 0); }
    topDesc = metal[1] + ' heat spreader';
  } else {
    const n2 = k.pick([1, 2, 4, 6, 8, 12]), cols = n2 <= 2 ? n2 : n2 <= 6 ? n2 / 2 : 4, rows = Math.ceil(n2 / cols);
    const die = M(k.pick(['#2c2f45', '#3a3352', '#26324a']), { metal: 0.55, rough: 0.18, primary: true });
    const cw = s * 0.62 / cols, cd = d * 0.5 / rows;
    for (let i = 0; i < n2; i++) box(cw * 0.86, 0.08, cd * 0.86, die, g, (i % cols - (cols - 1) / 2) * cw, top + 0.04, -d * 0.1 + (Math.floor(i / cols) - (rows - 1) / 2) * cd);
    if (n2 > 1) box(s * 0.5, 0.08, d * 0.16, M('#1f2937', { metal: 0.5, rough: 0.2 }), g, 0, top + 0.04, d * 0.3);
    topDesc = `${n2} exposed chiplet${n2 > 1 ? 's' : ''}${n2 > 1 ? ' + I/O die' : ''}`;
  }
  const cores = k.pick([4, 6, 8, 12, 16, 24, 32, 64, 96, 128]);
  return { obj: g, name: `${cores}-core ${pkg} processor`, specs: [['Package', `${(s * 10).toFixed(0)} × ${(d * 10).toFixed(0)} mm ${pkg}`], ['Contacts', `${count}`], ['Top', topDesc], ['Cores (concept)', cores]] };
}

function fan(k, M, r, blades, parent, x, y, z, color) {
  const f = new T.Group(); place(f, x, y, z); parent.add(f);
  mesh(new T.CircleGeometry(r * 1.02, 40), M('#0b0d12', { rough: 0.9 }), f, 0, 0, -0.005);
  mesh(new T.TorusGeometry(r * 1.02, 0.025, 8, 48), M('#30343c', { metal: 0.6, rough: 0.4 }), f, 0, 0, 0.01);
  const rotor = new T.Group(); f.add(rotor); rotor.userData.spin = 'z';
  cyl(r * 0.3, r * 0.3, 0.06, 24, M(color, { metal: 0.4, rough: 0.35 }), rotor, 0, 0, 0.02, Math.PI / 2);
  const bl = batch();
  for (let i = 0; i < blades; i++) {
    const a = i / blades * Math.PI * 2;
    bl.add(new T.BoxGeometry(r * 0.66, r * 0.3, 0.012), Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 0.01, 0.35, 0, a + 0.25);
  }
  bl.mesh(M('#1f2329', { rough: 0.5 }), rotor);
  return f;
}

function buildGPU(k, M) {
  const g = new T.Group();
  const L = k.rand(2.4, 3.4), H = k.rand(1.05, 1.35), slots = k.pick([2, 2, 2.5, 3, 3.5]), Tk = slots * 0.2;
  const shroudC = k.pick(['#1f2937', '#111827', '#e5e7eb', '#334155', '#0f172a', '#78716c', '#1e3a8a', '#7f1d1d']);
  const accent = k.pick(LED);
  const base = 0.2;
  box(L * 0.95, H, 0.03, M('#14532d', { rough: 0.7 }), g, 0, base + H / 2, -Tk / 2);
  box(L * 0.95, H, 0.025, M(k.pick(['#2b2d31', '#9ca3af', '#111']), { metal: 0.7, rough: 0.35 }), g, 0, base + H / 2, -Tk / 2 - 0.04);
  // heatsink fins between PCB and shroud
  const fins = batch(), nf = Math.round(L * 30);
  for (let i = 0; i < nf; i++) fins.box(0.012, H * 0.86, Tk * 0.5, -L * 0.45 + i * (L * 0.9 / nf), base + H / 2, -Tk * 0.04);
  fins.mesh(M('#b6bcc6', { metal: 0.8, rough: 0.35 }), g);
  // shroud
  const sh = rrect(L, H, k.rand(0.04, 0.22));
  mesh(extrude(sh, Tk * 0.18, 0.02), M(shroudC, { metal: 0.45, rough: 0.4, primary: true }), g, 0, base + H / 2, Tk * 0.32);
  const nFans = L > 2.9 ? 3 : k.pick([2, 2, 3, 1]);
  const fr = Math.min(H * 0.4, L / nFans * 0.44), blades = k.int(7, 13);
  for (let i = 0; i < nFans; i++) fan(k, M, fr, blades, g, (i - (nFans - 1) / 2) * (L / nFans) * 0.98, base + H / 2, Tk * 0.42 + 0.02, shroudC);
  // RGB strip, gold fingers, bracket, power plugs
  box(L * 0.7, 0.04, 0.03, M(accent, { emi: 1.2 }), g, 0, base + H + 0.02, Tk * 0.3);
  box(L * 0.45, 0.2, 0.02, M('#d4a72c', { metal: 0.9, rough: 0.25 }), g, -L * 0.12, base - 0.08, -Tk / 2);
  const br = box(0.03, H * 1.15, Tk * 1.1, M('#c0c4cc', { metal: 0.85, rough: 0.3 }), g, -L / 2 - 0.03, base + H * 0.5, 0);
  const vents = batch(); for (let i = 0; i < 6; i++) vents.box(0.035, 0.04, Tk * 0.8, -L / 2 - 0.03, base + H * 0.25 + i * 0.11, 0); vents.mesh(M('#111', {}), g);
  const plugs = k.pick([1, 2, 3]);
  for (let i = 0; i < plugs; i++) box(0.22, 0.12, 0.1, M('#0a0a0a', {}), g, L * 0.2 + i * 0.26, base + H + 0.08, -Tk * 0.2);
  void br;
  const mem = k.pick([8, 12, 16, 20, 24, 32, 48, 80, 96, 141, 192]);
  return { obj: g, name: `${nFans}-fan ${slots}-slot graphics card`, specs: [['Size', `${(L * 100).toFixed(0)} mm long, ${slots} slots`], ['Cooling', `${nFans} × ${blades}-blade fans, ${nf} fins`], ['Memory (concept)', `${mem} GB`], ['Light strip', accent]] };
}

function rackUnit(k, M, parent, x, y, z, w, d, units, unitH, color) {
  const h = units * unitH;
  box(w, h * 0.96, d * 0.95, M('#1f2329', { metal: 0.5, rough: 0.5 }), parent, x, y + h / 2, z);
  box(w * 1.02, h * 0.94, 0.03, M(color, { metal: 0.5, rough: 0.35 }), parent, x, y + h / 2, z + d * 0.48);
  const fr = batch(), leds = batch();
  const style = k.int(0, 2);
  if (style === 0 && units >= 2) { // drive bays
    const cols = 12, rows = Math.max(1, units - 1);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) fr.box(w * 0.065, h * 0.8 / rows, 0.02, x - w * 0.4 + i * w * 0.07, y + h * 0.12 + (j + 0.5) * h * 0.8 / rows, z + d * 0.49 + 0.01);
  } else { // vent slots
    const n = 18; for (let i = 0; i < n; i++) fr.box(w * 0.025, h * 0.6, 0.02, x - w * 0.3 + i * w * 0.033, y + h / 2, z + d * 0.49 + 0.01);
  }
  fr.mesh(M('#0b0d12', { rough: 0.7 }), parent);
  const lc = k.pick(['#39e58c', '#22d3ee', '#60a5fa', '#facc15']);
  for (let i = 0; i < 3; i++) leds.box(0.025, 0.025, 0.01, x + w * 0.42, y + h * (0.3 + i * 0.2), z + d * 0.5 + 0.01);
  leds.mesh(M(lc, { emi: 1.6 }), parent);
}
function buildServerRack(k, M, opts = {}) {
  const g = new T.Group();
  const U = opts.U || k.pick([12, 24, 42, 42, 48]), unitH = 0.0445, w = 0.6, d = 1.07, H = U * unitH + 0.12;
  const racks = opts.racks || k.pick([1, 1, 1, 2, 3, 4]);
  const frameC = k.pick(['#111827', '#1f2937', '#e5e7eb', '#0f172a']);
  const faceC = k.pick(['#374151', '#9ca3af', '#1e3a8a', '#065f46', '#7c2d12', '#334155']);
  let servers = 0;
  for (let r = 0; r < racks; r++) {
    const x = (r - (racks - 1) / 2) * (w + 0.02);
    const fm = M(frameC, { metal: 0.5, rough: 0.45, primary: true });
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, H, 0.04, fm, g, x + px * (w / 2 - 0.02), H / 2, pz * (d / 2 - 0.02));
    box(w, 0.06, d, fm, g, x, H - 0.03, 0); box(w, 0.06, d, fm, g, x, 0.03, 0);
    box(0.01, H, d, M(frameC, { metal: 0.4, rough: 0.5 }), g, x - w / 2, H / 2, 0);
    box(0.01, H, d, M(frameC, { metal: 0.4, rough: 0.5 }), g, x + w / 2, H / 2, 0);
    let u = 0;
    while (u < U - 1) {
      const size = k.pick([1, 1, 2, 2, 2, 4]);
      if (u + size > U) break;
      if (k.chance(0.12)) { u += 1; continue; }
      rackUnit(k, M, g, x, 0.06 + u * unitH, 0, w * 0.88, d, size, unitH, faceC); servers++;
      u += size;
    }
    if (opts.door ?? k.chance(0.35)) box(w * 0.96, H * 0.96, 0.015, M('#9cc3ff', { opacity: 0.25, rough: 0.1, metal: 0.2 }), g, x, H / 2, d / 2 + 0.04);
  }
  return { obj: g, name: `${racks === 1 ? '' : racks + ' × '}${U}U server rack`, specs: [['Racks', racks], ['Height', `${U}U (${H.toFixed(2)} m)`], ['Servers fitted', servers], ['Frame', frameC]] };
}

const CAR_TYPES = ['sedan', 'hatchback', 'SUV', 'coupe', 'pickup', 'van', 'crossover'];
function buildCar(k, M, opts = {}) {
  const g = new T.Group();
  const type = opts.type || k.pick(CAR_TYPES);
  const big = type === 'SUV' || type === 'pickup' || type === 'van';
  const L = k.rand(big ? 4.6 : 4.0, big ? 5.3 : 4.9), W = k.rand(1.78, big ? 2.0 : 1.9);
  const rw = k.rand(big ? 0.36 : 0.31, big ? 0.42 : 0.36), c = rw * 0.55;
  const ovF = L * k.rand(0.17, 0.21), ovR = L * k.rand(0.16, 0.2);
  const xf = L / 2 - ovF, xr = -L / 2 + ovR;
  const belt = rw * 2 + k.rand(0.18, 0.34) + (big ? 0.12 : 0);
  const hoodH = belt - k.rand(0.05, 0.14);
  const roofH = belt + ({ sedan: 0.48, hatchback: 0.52, SUV: 0.66, coupe: 0.38, pickup: 0.6, van: 0.86, crossover: 0.56 })[type] + k.rand(-0.04, 0.05);
  const paint = opts.paint || k.pick(PAINT);
  const body = M(paint, { metal: 0.55, rough: 0.28, primary: true });
  const ra = rw * 1.14;
  // side profile of the lower body (with wheel arches)
  const s = new T.Shape();
  s.moveTo(-L / 2, c + 0.18);
  s.quadraticCurveTo(-L / 2, c, -L / 2 + 0.15, c);
  s.lineTo(xr - ra, c); s.lineTo(xr - ra, rw); s.absarc(xr, rw, ra, Math.PI, 0, true); s.lineTo(xr + ra, c);
  s.lineTo(xf - ra, c); s.lineTo(xf - ra, rw); s.absarc(xf, rw, ra, Math.PI, 0, true); s.lineTo(xf + ra, c);
  s.lineTo(L / 2 - 0.12, c); s.quadraticCurveTo(L / 2 + 0.04, c, L / 2, c + 0.25);
  s.lineTo(L / 2 - 0.04, hoodH - 0.1); s.quadraticCurveTo(L / 2 - 0.08, hoodH, L / 2 - 0.35, hoodH);
  const xwsBase = L / 2 - ovF * (type === 'van' ? 0.6 : 1.5) - (type === 'coupe' ? 0.5 : 0.25);
  s.lineTo(xwsBase, belt);
  const trunk = type === 'sedan' || type === 'coupe';
  const xRearTop = -L / 2 + (trunk ? 0.08 : 0.03);
  const hRear = trunk ? belt - 0.02 : belt + 0.02;
  s.lineTo(xRearTop + 0.15, hRear); s.quadraticCurveTo(xRearTop, hRear, xRearTop, hRear - 0.15);
  s.closePath();
  mesh(extrude(s, W - 0.12, 0.06, 14), body, g);
  // greenhouse (glass) and roof
  const glass = M('#0b1220', { metal: 0.4, rough: 0.08 });
  const aTop = xwsBase - (roofH - belt) * (({ coupe: 1.9, van: 0.5, SUV: 1.0 })[type] ?? 1.3);
  let rearBase, rearTop;
  if (type === 'sedan' || type === 'coupe') { rearBase = -L / 2 + ovR * 0.9; rearTop = rearBase + (roofH - belt) * 1.5; }
  else if (type === 'pickup') { rearBase = xr + ra * 1.6; rearTop = rearBase - 0.05; }
  else { rearBase = -L / 2 + 0.12; rearTop = -L / 2 + ({ hatchback: k.rand(0.75, 1.1), crossover: k.rand(0.6, 0.9), SUV: k.rand(0.25, 0.45), van: 0.2 })[type]; }
  const gh = new T.Shape();
  gh.moveTo(xwsBase, belt - 0.02); gh.lineTo(aTop, roofH); gh.lineTo(rearTop, roofH); gh.lineTo(rearBase, belt - 0.02); gh.closePath();
  mesh(extrude(gh, W - 0.3, 0.05, 4), glass, g);
  const roofLen = aTop - rearTop;
  const roofCol = k.chance(0.3) ? M('#111827', { metal: 0.5, rough: 0.3 }) : body;
  box(roofLen + 0.05, 0.05, W - 0.24, roofCol, g, (aTop + rearTop) / 2, roofH + 0.04, 0);
  if ((type === 'SUV' || type === 'van' || type === 'crossover') && k.chance(0.6)) for (const zz of [-1, 1]) box(roofLen * 0.85, 0.05, 0.05, M('#2b2d31', { metal: 0.6, rough: 0.4 }), g, (aTop + rearTop) / 2, roofH + 0.11, zz * (W / 2 - 0.25));
  if ((type === 'coupe' || type === 'sedan') && k.chance(0.45)) box(0.3, 0.04, W - 0.3, body, g, -L / 2 + 0.2, hRear + 0.06, 0);
  for (const zz of [-1, 1]) box(0.16, 0.09, 0.12, body, g, xwsBase - 0.1, belt + 0.07, zz * (W / 2 + 0.03));
  box(0.12, roofH - belt, W - 0.2, body, g, rearTop + roofLen * 0.45, (roofH + belt) / 2, 0);
  if (type === 'pickup') { // open bed walls
    const bx = (rearBase + (-L / 2)) / 2, bl = rearBase + L / 2 - 0.1;
    box(bl, 0.28, 0.06, body, g, bx, belt + 0.12, W / 2 - 0.09); box(bl, 0.28, 0.06, body, g, bx, belt + 0.12, -W / 2 + 0.09);
  }
  // lights
  const lightStyle = k.int(0, 2);
  const head = M('#e0f2fe', { emi: 1.3 }), tail = M('#ef4444', { emi: 1.3 });
  if (lightStyle === 0) { box(0.05, 0.05, W - 0.3, head, g, L / 2 - 0.02, hoodH - 0.12, 0); box(0.05, 0.06, W - 0.25, tail, g, -L / 2 + 0.03, hRear - 0.18, 0); }
  else for (const zz of [-1, 1]) { box(0.06, 0.1, 0.34, head, g, L / 2 - 0.03, hoodH - 0.16, zz * (W / 2 - 0.32)); box(0.06, 0.1, 0.3, tail, g, -L / 2 + 0.05, hRear - 0.2, zz * (W / 2 - 0.3)); }
  // wheels
  const tyre = M('#16181d', { rough: 0.9 }), rim = M(k.pick(['#c0c4cc', '#2b2d31', '#9ca3af', '#a16207']), { metal: 0.85, rough: 0.3 });
  const tw = k.rand(0.22, 0.3), spokes = k.int(5, 10);
  for (const wx of [xr, xf]) for (const zz of [-1, 1]) {
    const wg = new T.Group(); place(wg, wx, rw, zz * (W / 2 - tw / 2 + 0.03)); g.add(wg);
    cyl(rw, rw, tw, 32, tyre, wg, 0, 0, 0, Math.PI / 2);
    cyl(rw * 0.64, rw * 0.64, tw + 0.01, 24, M('#0a0a0a', {}), wg, 0, 0, 0, Math.PI / 2);
    const sp = batch();
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; sp.box(rw * 0.56, rw * 0.11, 0.03, Math.cos(a) * rw * 0.3, Math.sin(a) * rw * 0.3, zz * (tw / 2 + 0.005), 0, 0, a); }
    sp.add(new T.CylinderGeometry(rw * 0.14, rw * 0.14, 0.05, 16), 0, 0, zz * (tw / 2 + 0.01), Math.PI / 2);
    sp.mesh(rim, wg);
  }
  const range = Math.round(k.rand(300, 720) / 10) * 10, motors = k.pick(['Single motor, RWD', 'Dual motor, AWD', 'Single motor, FWD', 'Tri motor, AWD']);
  return { obj: g, name: `Electric ${type}`, specs: [['Body', type], ['Size', `${L.toFixed(2)} m long, ${W.toFixed(2)} m wide`], ['Wheels', `${Math.round(rw * 2 * 39.37)}-inch, ${spokes} spokes`], ['Drive (concept)', motors], ['Range (concept)', `${range} km`]] };
}

function nozzle(M, r, h, parent, x, y, z) {
  return mesh(lathe([[r * 0.35, 0], [r * 0.4, -h * 0.25], [r * 0.7, -h * 0.65], [r, -h], [r * 0.95, -h], [r * 0.32, 0]], 24), M('#3f3f46', { metal: 0.8, rough: 0.35, side: T.DoubleSide }), parent, x, y, z);
}
function buildRocket(k, M) {
  const g = new T.Group();
  const R = k.rand(0.35, 0.62), stages = k.int(1, 3);
  const bodyC = k.pick(['#f3f4f6', '#e5e7eb', '#111827', '#d1d5db', '#c2410c', '#f8fafc']);
  const bandC = k.pick(['#1d4ed8', '#b91c1c', '#111827', '#f59e0b', '#0f766e', '#7c3aed']);
  const body = M(bodyC, { metal: 0.3, rough: 0.45, primary: true }), band = M(bandC, { metal: 0.3, rough: 0.4 });
  const nEng = k.pick([1, 3, 5, 7, 9]);
  const legs = k.chance(0.4);
  let y = 1.0; let r = R; let totalH = 0;
  // engines
  const er = nEng === 1 ? R * 0.6 : R * 0.26;
  const centre = nEng === 1 || nEng > 4, ring = centre ? nEng - 1 : nEng;
  if (centre) nozzle(M, er, 0.55, g, 0, y, 0);
  for (let i = 0; i < ring; i++) { const a = i / ring * Math.PI * 2; nozzle(M, er, 0.55, g, Math.cos(a) * R * 0.55, y, Math.sin(a) * R * 0.55); }
  for (let s = 0; s < stages; s++) {
    const h = s === 0 ? k.rand(4, 7) : k.rand(1.6, 3.2);
    cyl(r, r, h, 40, body, g, 0, y + h / 2, 0);
    if (k.chance(0.7)) cyl(r * 1.005, r * 1.005, h * 0.08, 40, band, g, 0, y + h * k.rand(0.6, 0.9), 0);
    y += h; totalH += h;
    if (s < stages - 1) {
      const nr = k.chance(0.5) ? r : r * k.rand(0.7, 0.9), ih = 0.5;
      mesh(lathe([[r, 0], [nr, ih]], 40), M('#1f2937', { metal: 0.5, rough: 0.5, side: T.DoubleSide }), g, 0, y, 0);
      y += ih; r = nr;
    }
  }
  // payload fairing (ogive nose)
  const fr = k.chance(0.4) ? r * k.rand(1.1, 1.3) : r, nh = k.rand(1.6, 3.2) * fr / R;
  if (fr !== r) { mesh(lathe([[r, 0], [fr, 0.4]], 40), body, g, 0, y, 0); y += 0.4; cyl(fr, fr, 1.2, 40, body, g, 0, y + 0.6, 0); y += 1.2; }
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([fr * Math.sqrt(1 - t * t) * (1 - 0.05 * t), t * nh]); }
  mesh(lathe(pts, 40), k.chance(0.5) ? band : body, g, 0, y, 0);
  y += nh;
  // fins
  if (k.chance(0.55)) {
    const nf = k.pick([3, 4]), fs = new T.Shape(); const fl = k.rand(1.2, 2.2), fw = k.rand(0.6, 1.1);
    fs.moveTo(0, 0); fs.lineTo(fw, -0.2); fs.lineTo(fw, fl * 0.45); fs.lineTo(0, fl); fs.closePath();
    for (let i = 0; i < nf; i++) { const a = i / nf * Math.PI * 2; const m = mesh(extrude(fs, 0.05), band, g); m.position.set(Math.cos(a) * R * 0.95, 1.05, -Math.sin(a) * R * 0.95); m.rotation.y = a; }
  }
  // strap-on boosters
  const boosters = k.pick([0, 0, 0, 2, 2, 4]);
  for (let i = 0; i < boosters; i++) {
    const a = i / boosters * Math.PI * 2 + Math.PI / 4, br = R * 0.45, bh = k.rand(3, 5), bx = Math.cos(a) * (R + br), bz = Math.sin(a) * (R + br);
    cyl(br, br, bh, 24, body, g, bx, 1 + bh / 2, bz);
    mesh(lathe([[br, 0], [br * 0.6, br * 1.4], [0.01, br * 2.4]], 24), band, g, bx, 1 + bh, bz);
    nozzle(M, br * 0.7, 0.4, g, bx, 1, bz);
  }
  if (legs) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; box(0.08, 1.6, 0.08, M('#111827', { metal: 0.6, rough: 0.4 }), g, Math.cos(a) * (R + 0.35), 1.2, Math.sin(a) * (R + 0.35), Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); }
  cyl(R * 3, R * 3.2, 0.2, 40, M('#4b5563', { rough: 0.8 }), g, 0, 0.1, 0);
  cyl(R * 1.4, R * 1.4, 0.45, 24, M('#6b7280', { metal: 0.5, rough: 0.5 }), g, 0, 0.42, 0);
  const total = y;
  return { obj: g, name: `${stages}-stage rocket, ${nEng} engine${nEng > 1 ? 's' : ''}`, specs: [['Height', `${(total * 6).toFixed(0)} m (model ${total.toFixed(1)} units)`], ['Stages', stages], ['First-stage engines', nEng], ['Side boosters', boosters || 'none'], ['Landing legs', legs ? 'yes' : 'no']] };
}

function solarPanel(M, parent, x, y, z, w = 1, l = 1.7, rx = 0, ry = 0, rz = 0) {
  const top = M('#ffffff', { map: cells(), metal: 0.3, rough: 0.25 }), frame = M('#c0c4cc', { metal: 0.8, rough: 0.35 });
  const geo = new T.BoxGeometry(w, 0.035, l);
  return mesh(geo, [frame, frame, top, frame, frame, frame], parent, x, y, z, rx, ry, rz);
}
function buildSat(k, M) {
  const g = new T.Group();
  const type = k.pick(['Communications', 'Earth observation', 'Navigation', 'Science']);
  const bw = k.rand(1.2, 2.2), bh = k.rand(1.2, 2.6), bd = k.rand(1.2, 2);
  const foil = M(k.pick(['#c9a227', '#d4af37', '#e5e7eb', '#b8860b', '#9ca3af']), { metal: 0.9, rough: 0.35, primary: true });
  const y0 = bh / 2 + 0.6;
  box(bw, bh, bd, foil, g, 0, y0, 0);
  const wings = k.pick([2, 2, 2, 1, 4]), panels = k.int(2, 5), pw = bd * 0.9;
  for (let wgi = 0; wgi < wings; wgi++) {
    const side = wgi % 2 ? -1 : 1, yy = y0 + (wings === 4 ? (wgi < 2 ? 0.4 : -0.4) * bh : 0);
    box(0.6, 0.06, 0.06, M('#6b7280', { metal: 0.7 }), g, side * (bw / 2 + 0.3), yy, 0);
    for (let p = 0; p < panels; p++) solarPanel(M, g, side * (bw / 2 + 0.65 + 0.55 + p * 1.08), yy, 0, 1.05, pw, Math.PI / 2, 0, 0);
  }
  if (type !== 'Earth observation' || k.chance(0.5)) {
    const dr = k.rand(0.4, 0.9);
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([t * dr, t * t * dr * 0.45]); }
    const dish = mesh(lathe(pts, 32), M('#f3f4f6', { rough: 0.5, side: T.DoubleSide }), g, 0, y0 + bh / 2 + 0.15, bd / 2 * 0.5);
    dish.rotation.x = -0.6;
    cyl(0.02, 0.02, dr * 0.6, 6, M('#9ca3af', { metal: 0.7 }), g, 0, y0 + bh / 2 + 0.35, bd / 2 * 0.5 + 0.1, 0.6);
  }
  if (type === 'Earth observation') { cyl(0.3, 0.3, 0.8, 24, M('#1f2937', { metal: 0.6, rough: 0.3 }), g, 0, y0 - bh / 2 - 0.3, 0); mesh(new T.CircleGeometry(0.26, 24), M('#1d4ed8', { metal: 0.9, rough: 0.05 }), g, 0, y0 - bh / 2 - 0.71, 0, Math.PI / 2); }
  const ants = k.int(1, 4); for (let i = 0; i < ants; i++) cyl(0.015, 0.015, k.rand(0.6, 1.4), 6, M('#e5e7eb', { metal: 0.7 }), g, k.rand(-bw / 3, bw / 3), y0 + bh / 2 + 0.4, k.rand(-bd / 3, bd / 3));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(lathe([[0.03, 0], [0.09, -0.18]], 12), M('#3f3f46', { metal: 0.8, side: T.DoubleSide }), g, x * bw * 0.35, y0 - bh / 2, z * bd * 0.35);
  const span = wings > 1 ? bw + 2 * (0.65 + 0.55 + panels * 1.08) : bw + 0.65 + 0.55 + panels * 1.08;
  return { obj: g, name: `${type} satellite`, specs: [['Mission', type], ['Bus', `${bw.toFixed(1)} × ${bh.toFixed(1)} × ${bd.toFixed(1)} m`], ['Solar wings', `${wings} × ${panels} panels`], ['Span', `${span.toFixed(1)} m`]] };
}

function house(k, M, g, w, d, h) {
  const wall = M(k.pick(['#f5f5f4', '#e7e5e4', '#fde68a', '#d6d3d1', '#fecaca', '#bfdbfe']), { rough: 0.8 });
  box(w, h, d, wall, g, 0, h / 2, 0);
  const roofC = M(k.pick(['#7c2d12', '#374151', '#1f2937', '#78350f']), { rough: 0.7 });
  const pitch = k.rand(0.45, 0.62), half = d / 2 / Math.cos(pitch) + 0.15;
  const rise = Math.tan(pitch) * d / 2;
  box(w + 0.4, 0.12, half, roofC, g, 0, h + rise / 2, d / 4, pitch, 0, 0);
  box(w + 0.4, 0.12, half, roofC, g, 0, h + rise / 2, -d / 4, -pitch, 0, 0);
  box(1, 2.1, 0.05, M('#78350f', { rough: 0.6 }), g, w * 0.2, 1.05, d / 2 + 0.01);
  for (const x of [-w * 0.25, w * 0.4]) box(1.1, 1, 0.05, M('#93c5fd', { metal: 0.3, rough: 0.1 }), g, x, h * 0.6, d / 2 + 0.01);
  return { pitch, rise, half };
}
function buildSolar(k, M) {
  const g = new T.Group();
  const type = k.pick(['Ground-mounted array', 'Single-axis tracker', 'Rooftop home system', 'Solar carport', 'Floating solar', 'Solar tree']);
  const legs = batch(); const steel = M('#9ca3af', { metal: 0.7, rough: 0.4, primary: true });
  let panels = 0;
  if (type === 'Ground-mounted array' || type === 'Single-axis tracker' || type === 'Floating solar') {
    const rows = k.int(2, 5), cols = k.int(4, 10), tilt = type === 'Single-axis tracker' ? k.rand(-0.5, 0.5) : k.rand(0.25, 0.6);
    const pitchZ = k.rand(3.2, 4.4);
    if (type === 'Floating solar') mesh(new T.CircleGeometry(Math.max(rows * pitchZ, cols * 1.1) * 0.95, 48), M('#1e40af', { metal: 0.3, rough: 0.15, opacity: 0.85 }), g, 0, 0.01, 0, -Math.PI / 2);
    else mesh(new T.PlaneGeometry(cols * 1.15 + 3, rows * pitchZ + 3), M('#4d7c0f', { rough: 0.95 }), g, 0, 0, 0, -Math.PI / 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * 1.08, z = (r - (rows - 1) / 2) * pitchZ, y = type === 'Floating solar' ? 0.35 : 1.3;
      if (type === 'Single-axis tracker') solarPanel(M, g, x, y, z, 1.04, 2.0, tilt, 0, 0);
      else solarPanel(M, g, x, y, z, 1.04, 1.9, tilt, 0, 0);
      panels++;
      if (type === 'Floating solar') legs.box(1, 0.25, 1.6, x, 0.13, z);
      else if (type === 'Single-axis tracker') { if (c % 2 === 0) legs.box(0.1, y, 0.1, x, y / 2, z); }
      else if (c % 2 === 0) { const hf = y - Math.sin(tilt) * 0.5, hb = y + Math.sin(tilt) * 0.5; legs.box(0.08, hf, 0.08, x, hf / 2, z + 0.5); legs.box(0.08, hb, 0.08, x, hb / 2, z - 0.5); }
    }
    if (type === 'Single-axis tracker') for (let r = 0; r < rows; r++) legs.add(new T.CylinderGeometry(0.06, 0.06, cols * 1.08, 10), 0, 1.3, (r - (rows - 1) / 2) * pitchZ, 0, 0, Math.PI / 2);
    legs.mesh(type === 'Floating solar' ? M('#e5e7eb', { rough: 0.6 }) : steel, g);
    box(1, 1.2, 0.6, M('#e5e7eb', { metal: 0.3, rough: 0.5 }), g, (cols / 2 + 1) * 1.08, 0.6, 0);
    const kw = panels * k.pick([0.4, 0.45, 0.55, 0.6]);
    return { obj: g, name: type, specs: [['Panels', `${rows} rows × ${cols} = ${panels}`], ['Tilt', type === 'Single-axis tracker' ? 'follows the sun' : `${Math.round(tilt * 57.3)}°`], ['Peak power (concept)', `${kw.toFixed(1)} kW`], ['Daily energy (approx.)', `${(kw * 4.5).toFixed(0)} kWh at 4.5 sun-hours`]] };
  }
  if (type === 'Rooftop home system') {
    const w = k.rand(7, 11), d = k.rand(6, 8), h = k.rand(2.8, 5.8);
    const { pitch, rise, half } = house(k, M, g, w, d, h);
    const cols = Math.floor((w - 0.6) / 1.08), rows = Math.max(1, Math.floor((half - 0.4) / 1.75));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const along = -half / 2 + 0.3 + 0.9 + r * 1.75;
      const z = d / 4 + Math.cos(pitch) * along * 1, y = h + rise / 2 - Math.sin(pitch) * along + 0.12;
      solarPanel(M, g, (c - (cols - 1) / 2) * 1.08, y, z, 1.04, 1.7, pitch, 0, 0); panels++;
    }
    box(0.6, 0.8, 0.2, M('#e5e7eb', { rough: 0.5 }), g, -w / 2 - 0.12, 1.4, 0, 0, Math.PI / 2, 0);
    const battery = k.chance(0.6);
    if (battery) box(0.8, 1.15, 0.2, M('#f8fafc', { rough: 0.4 }), g, -w / 2 - 0.12, 0.6, 1.2, 0, Math.PI / 2, 0);
    const kw = panels * 0.45;
    return { obj: g, name: 'Rooftop home solar' + (battery ? ' + battery' : ''), specs: [['Panels', panels], ['Peak power (concept)', `${kw.toFixed(1)} kW`], ['Roof pitch', `${Math.round(pitch * 57.3)}°`], ['Home battery', battery ? 'yes' : 'no']] };
  }
  if (type === 'Solar carport') {
    const bays = k.int(2, 4), w = bays * 2.8, d = 5.6, h = 2.7;
    mesh(new T.PlaneGeometry(w + 2, d + 3), M('#3f3f46', { rough: 0.95 }), g, 0, 0, 0, -Math.PI / 2);
    for (let b = 0; b <= bays; b++) { const x = -w / 2 + b * 2.8; legs.box(0.18, h, 0.18, x, h / 2, -d / 2 + 0.6); legs.box(0.18, h + 0.4, 0.18, x, (h + 0.4) / 2, d / 2 - 0.6); }
    legs.mesh(steel, g);
    const cols = Math.floor(w / 1.08), rows = 3;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { solarPanel(M, g, (c - (cols - 1) / 2) * 1.08, h + 0.3 + (r - 1) * 0.12, (r - 1) * 1.75, 1.04, 1.72, -0.07, 0, 0); panels++; }
    const lines = batch(); for (let b = 0; b <= bays; b++) lines.box(0.08, 0.01, 4.6, -w / 2 + b * 2.8, 0.01, 0); lines.mesh(M('#f8fafc', {}), g);
    const cars = k.int(1, bays);
    for (let i = 0; i < cars; i++) {
      const ck = kit(Math.floor(k.r() * 1e9));
      const car = buildCar(ck, M, { type: ck.pick(['sedan', 'hatchback', 'SUV', 'crossover']) }).obj; car.rotation.y = Math.PI / 2; car.position.set(-w / 2 + 1.4 + i * 2.8, 0, 0.2); car.scale.setScalar(0.92); g.add(car);
    }
    for (let i = 0; i < Math.min(bays, 2); i++) { box(0.3, 1.4, 0.25, M('#e5e7eb', { rough: 0.4 }), g, -w / 2 + 1.4 + i * 2.8, 0.7, -d / 2 + 0.95); box(0.2, 0.15, 0.02, M('#22d3ee', { emi: 1.2 }), g, -w / 2 + 1.4 + i * 2.8, 1.15, -d / 2 + 1.08); }
    return { obj: g, name: `${bays}-bay solar carport with EV chargers`, specs: [['Panels', panels], ['Parking bays', bays], ['Cars parked', cars], ['Peak power (concept)', `${(panels * 0.45).toFixed(1)} kW`]] };
  }
  // solar tree
  const branches = k.int(3, 7), th = k.rand(4, 6.5);
  cyl(0.15, 0.25, th, 16, steel, g, 0, th / 2, 0);
  for (let b = 0; b < branches; b++) {
    const a = b / branches * Math.PI * 2, y = th * k.rand(0.55, 1), rr = k.rand(1, 2);
    const arm = cyl(0.05, 0.05, rr, 8, steel, g, Math.cos(a) * rr / 2, y, Math.sin(a) * rr / 2); arm.rotation.set(0, -a, Math.PI / 2);
    solarPanel(M, g, Math.cos(a) * rr, y + 0.1, Math.sin(a) * rr, 1.04, 1.7, 0.3, -a + Math.PI / 2, 0); panels++;
  }
  solarPanel(M, g, 0, th + 0.1, 0, 1.04, 1.7, 0.2, 0, 0); panels++;
  mesh(new T.CircleGeometry(3, 32), M('#4d7c0f', { rough: 0.95 }), g, 0, 0.01, 0, -Math.PI / 2);
  return { obj: g, name: `Solar tree, ${panels} panels`, specs: [['Panels', panels], ['Height', `${th.toFixed(1)} m`], ['Peak power (concept)', `${(panels * 0.45).toFixed(1)} kW`]] };
}

function turbine(k, M, parent, x, z, H, Rb, blades, offshore) {
  const g = new T.Group(); place(g, x, 0, z); parent.add(g);
  const white = M('#f3f4f6', { rough: 0.45, primary: true });
  if (offshore) { cyl(0.6, 0.6, 3, 16, M('#facc15', { rough: 0.5 }), g, 0, 1.5, 0); }
  const base = offshore ? 3 : 0;
  cyl(H * 0.018, H * 0.035, H, 24, white, g, 0, base + H / 2, 0);
  const nac = new T.Group(); place(nac, 0, base + H, 0); g.add(nac);
  mesh(extrude(rrect(H * 0.14, H * 0.05, H * 0.015), H * 0.05, 0.02), white, nac, -H * 0.03, H * 0.012, 0);
  const rotor = new T.Group(); place(rotor, H * 0.05, H * 0.012, 0); nac.add(rotor); rotor.userData.spin = 'x';
  mesh(lathe([[H * 0.03, 0], [H * 0.028, H * 0.02], [H * 0.015, H * 0.045], [0.001, H * 0.055]], 20), white, rotor, 0, 0, 0, 0, 0, -Math.PI / 2);
  const bs = new T.Shape(); const c = Rb * 0.08;
  bs.moveTo(0, -c * 0.4); bs.quadraticCurveTo(Rb * 0.2, -c, Rb * 0.35, -c * 0.8); bs.lineTo(Rb, -c * 0.15); bs.lineTo(Rb, c * 0.1); bs.quadraticCurveTo(Rb * 0.3, c * 0.5, 0, c * 0.4); bs.closePath();
  // blade: length along +Y (radial), chord along Z (rotation plane), thin along X (rotor axis), slight pitch
  for (let i = 0; i < blades; i++) {
    const bgeo = extrude(bs, Rb * 0.012, 0, 8);
    bgeo.rotateZ(Math.PI / 2); bgeo.rotateY(Math.PI / 2 + 0.15); bgeo.translate(H * 0.01, H * 0.025, 0);
    const holder = new T.Group(); holder.rotation.x = i / blades * Math.PI * 2; rotor.add(holder);
    mesh(bgeo, white, holder);
  }
  if (k.chance(0.5)) { const stripe = M('#dc2626', { rough: 0.5 }); cyl(H * 0.02, H * 0.021, H * 0.04, 24, stripe, g, 0, base + H * 0.12, 0); }
  return g;
}
function buildWind(k, M) {
  const g = new T.Group();
  const kind = k.pick(['Onshore wind farm', 'Onshore wind farm', 'Offshore wind farm', 'Single turbine', 'Vertical-axis turbine']);
  if (kind === 'Vertical-axis turbine') {
    const H = k.rand(5, 9), R = k.rand(1, 1.8), nb = k.pick([2, 3, 3, 4]), helical = k.chance(0.5);
    const white = M('#f3f4f6', { rough: 0.4, primary: true });
    cyl(0.12, 0.18, H + 1, 16, M('#9ca3af', { metal: 0.7, rough: 0.35 }), g, 0, (H + 1) / 2, 0);
    const rotor = new T.Group(); place(rotor, 0, 1, 0); g.add(rotor); rotor.userData.spin = 'y';
    for (let b = 0; b < nb; b++) {
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = b / nb * Math.PI * 2 + (helical ? t * Math.PI * 0.6 : 0), rr = helical ? R : R * Math.sin(t * Math.PI) + 0.15; pts.push(V(Math.cos(a) * rr, t * H, Math.sin(a) * rr)); }
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.07, 6), white, rotor);
      if (helical) for (const t of [0.05, 0.95]) { const a = b / nb * Math.PI * 2 + t * Math.PI * 0.6; const arm = cyl(0.03, 0.03, R, 6, white, rotor, Math.cos(a) * R / 2, t * H, Math.sin(a) * R / 2); arm.rotation.set(0, -a, Math.PI / 2); }
    }
    cyl(1.5, 1.7, 0.4, 24, M('#6b7280', { rough: 0.8 }), g, 0, 0.2, 0);
    return { obj: g, name: `${helical ? 'Helical' : 'Darrieus'} vertical-axis turbine`, specs: [['Blades', nb], ['Rotor height', `${H.toFixed(1)} m`], ['Rotor diameter', `${(R * 2).toFixed(1)} m`], ['Rated power (concept)', `${Math.round(H * R * 1.5)} kW`]] };
  }
  const offshore = kind === 'Offshore wind farm';
  const n = kind === 'Single turbine' ? 1 : k.int(3, 6), H = k.rand(9, 14), Rb = H * k.rand(0.42, 0.6), blades = k.chance(0.9) ? 3 : 2;
  const spacing = Rb * 3.2;
  const layout = k.chance(0.5) ? 'line' : 'grid';
  const cols = layout === 'line' ? n : Math.ceil(n / 2);
  const w = cols * spacing + spacing, dd = layout === 'line' ? spacing * 1.5 : spacing * 2.5;
  mesh(new T.PlaneGeometry(w * 0.8, dd * 0.7), offshore ? M('#1e3a8a', { metal: 0.3, rough: 0.2 }) : M(k.pick(['#4d7c0f', '#65a30d', '#3f6212', '#a16207']), { rough: 0.95 }), g, 0, 0, 0, -Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const c = layout === 'line' ? i : i % cols, r = layout === 'line' ? 0 : Math.floor(i / cols);
    turbine(k, M, g, (c - (cols - 1) / 2) * spacing, layout === 'line' ? 0 : (r - 0.5) * spacing, H * k.rand(0.95, 1.05), Rb, blades, offshore);
  }
  if (!offshore && n > 1) box(2, 1.6, 1.4, M('#e5e7eb', { rough: 0.5 }), g, w * 0.4 - 2, 0.8, dd * 0.35 - 1.5);
  const mw = k.pick([2, 3, 3.6, 4.2, 5, 6, 8, 12, 15]);
  return { obj: g, name: n === 1 ? `${blades}-blade wind turbine` : `${kind}, ${n} turbines`, specs: [['Turbines', n], ['Hub height', `${Math.round(H * 8)} m (scaled)`], ['Rotor diameter', `${Math.round(Rb * 16)} m (scaled)`], ['Rated power (concept)', `${n} × ${mw} MW = ${(n * mw).toFixed(1)} MW`]] };
}

function container(k, M, parent, x, z, len, color) {
  const g = new T.Group(); place(g, x, 0, z); parent.add(g);
  box(len, 2.6, 2.44, M(color, { metal: 0.4, rough: 0.5, primary: true }), g, 0, 1.4, 0);
  const rib = batch(); const n = Math.floor(len / 0.3);
  for (let i = 0; i < n; i++) { rib.box(0.06, 2.4, 0.03, -len / 2 + 0.15 + i * 0.3, 1.4, 1.235); rib.box(0.06, 2.4, 0.03, -len / 2 + 0.15 + i * 0.3, 1.4, -1.235); }
  rib.mesh(M(color, { metal: 0.45, rough: 0.45 }), g);
  box(0.9, 1.2, 0.9, M('#e5e7eb', { rough: 0.5 }), g, len / 2 + 0.45, 1.8, 0);
  box(0.05, 0.6, 0.6, M('#111', {}), g, len / 2 + 0.92, 1.8, 0);
  box(len, 0.15, 2.3, M('#4b5563', {}), g, 0, 0.08, 0);
  box(0.15, 0.08, 0.02, M('#39e58c', { emi: 1.5 }), g, -len / 2 + 0.5, 2.2, 1.24);
  return g;
}
function buildBattery(k, M) {
  const g = new T.Group();
  const kind = k.pick(['Battery storage yard', 'Battery storage yard', 'EV fast-charging hub', 'Home battery wall', 'EV battery pack']);
  if (kind === 'Battery storage yard') {
    const rows = k.int(1, 3), per = k.int(2, 5), len = k.pick([6.06, 12.19]), color = k.pick(['#f8fafc', '#e5e7eb', '#1d4ed8', '#065f46', '#9ca3af']);
    const w = per * (len + 2.5) + 6, d = rows * 4.5 + 8;
    mesh(new T.PlaneGeometry(w, d), M('#a8a29e', { rough: 0.95 }), g, 0, 0, 0, -Math.PI / 2);
    for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) container(k, M, g, (i - (per - 1) / 2) * (len + 2.5) - 2, (r - (rows - 1) / 2) * 4.5, len, color);
    const tx = new T.Group(); place(tx, w / 2 - 3, 0, 0); g.add(tx);
    box(2, 2.2, 1.6, M('#6b7280', { metal: 0.5, rough: 0.5 }), tx, 0, 1.1, 0);
    const fins = batch(); for (let i = 0; i < 9; i++) fins.box(0.05, 1.6, 0.5, -0.8 + i * 0.2, 1.1, 1.05); fins.mesh(M('#6b7280', { metal: 0.5 }), tx);
    for (let i = 0; i < 3; i++) cyl(0.08, 0.1, 0.6, 10, M('#78716c', { rough: 0.4 }), tx, -0.6 + i * 0.6, 2.5, 0);
    const fence = batch(); const per2 = (w + d) * 2;
    for (let i = 0; i < per2 / 2.5; i++) { const t = i * 2.5; let x, z; if (t < w) { x = -w / 2 + t; z = -d / 2; } else if (t < w + d) { x = w / 2; z = -d / 2 + t - w; } else if (t < 2 * w + d) { x = w / 2 - (t - w - d); z = d / 2; } else { x = -w / 2; z = d / 2 - (t - 2 * w - d); } fence.box(0.06, 2, 0.06, x, 1, z); }
    fence.mesh(M('#9ca3af', { metal: 0.6 }), g);
    const mwh = rows * per * (len > 10 ? 5 : 2.5);
    return { obj: g, name: `Battery storage yard, ${rows * per} containers`, specs: [['Containers', `${rows * per} × ${len > 10 ? '40' : '20'}-ft`], ['Energy (concept)', `${mwh} MWh`], ['Power (concept)', `${(mwh / 4).toFixed(1)} MW for 4 hours`], ['Grid link', 'step-up transformer']] };
  }
  if (kind === 'EV fast-charging hub') {
    const n = k.int(2, 8), w = n * 3 + 2, d = 8;
    mesh(new T.PlaneGeometry(w + 4, d + 8), M('#3f3f46', { rough: 0.95 }), g, 0, 0, 0, -Math.PI / 2);
    const steel = M(k.pick(['#e5e7eb', '#111827', '#0f766e', '#1d4ed8']), { metal: 0.5, rough: 0.4, primary: true });
    for (let i = 0; i <= Math.ceil(n / 2); i++) cyl(0.15, 0.15, 4, 12, steel, g, -w / 2 + 1 + i * (w - 2) / Math.ceil(n / 2), 2, 0);
    box(w, 0.25, d * 0.8, steel, g, 0, 4.1, 0);
    const cols = Math.floor(w / 1.08), rows = Math.floor(d * 0.8 / 1.75);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) solarPanel(M, g, (c - (cols - 1) / 2) * 1.08, 4.25, (r - (rows - 1) / 2) * 1.75, 1.04, 1.72);
    const scr = M(k.pick(LED), { emi: 1.4 });
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 1.5 + i * 3, z = i % 2 ? 1.2 : -1.2;
      box(0.5, 1.9, 0.4, M('#f8fafc', { rough: 0.4 }), g, x, 0.95, z); box(0.36, 0.3, 0.02, scr, g, x, 1.45, z + (z > 0 ? -0.21 : 0.21));
      cyl(0.03, 0.03, 0.8, 6, M('#111', {}), g, x + 0.3, 0.8, z, 0.4);
    }
    const lines = batch(); for (let i = 0; i <= n; i++) lines.box(0.08, 0.01, 5, -w / 2 + i * 3, 0.01, 0); lines.mesh(M('#f8fafc', {}), g);
    const ck = kit(Math.floor(k.r() * 1e9)); const cars = k.int(1, Math.max(1, Math.floor(n / 2)));
    for (let i = 0; i < cars; i++) { const car = buildCar(ck, M).obj; car.rotation.y = Math.PI / 2; car.position.set(-w / 2 + 3 + i * 6, 0, i % 2 ? 4.4 : -4.4); car.scale.setScalar(0.92); g.add(car); }
    const kw = k.pick([60, 120, 150, 250, 350]);
    return { obj: g, name: `EV fast-charging hub, ${n} chargers`, specs: [['Chargers', `${n} × ${kw} kW (concept)`], ['Solar roof', `${cols * rows} panels`], ['Cars shown', cars]] };
  }
  if (kind === 'Home battery wall') {
    const units = k.int(1, 3);
    box(4, 3, 0.2, M(k.pick(['#e7e5e4', '#d6d3d1', '#f5f5f4']), { rough: 0.9 }), g, 0, 1.5, -0.1);
    mesh(new T.PlaneGeometry(4, 1.5), M('#a8a29e', { rough: 0.95 }), g, 0, 0, 0.75, -Math.PI / 2);
    const col = M(k.pick(['#f8fafc', '#111827', '#e5e7eb', '#1f2937']), { rough: 0.35, metal: 0.2, primary: true });
    for (let i = 0; i < units; i++) { const x = (i - (units - 1) / 2) * 0.95; mesh(extrude(rrect(0.75, 1.15, 0.08), 0.15, 0.02), col, g, x, 1.0, 0.1); box(0.3, 0.03, 0.01, M('#39e58c', { emi: 1.4 }), g, x, 1.45, 0.2); }
    box(0.6, 0.75, 0.2, M('#e5e7eb', { rough: 0.5 }), g, units * 0.48 + 0.6, 1.4, 0.1);
    cyl(0.03, 0.03, 0.9, 8, M('#6b7280', {}), g, units * 0.48 + 0.6, 2.2, 0.05);
    const kwh = units * k.pick([5, 10, 13.5, 15]);
    return { obj: g, name: `Home battery wall, ${units} unit${units > 1 ? 's' : ''}`, specs: [['Units', units], ['Storage (concept)', `${kwh} kWh`], ['Inverter', 'wall-mounted hybrid']] };
  }
  // EV battery pack (skateboard)
  const L = k.rand(2.4, 3), W = k.rand(1.4, 1.7), mods = k.pick([4, 6, 8, 10, 12]);
  const tray = M(k.pick(['#9ca3af', '#4b5563', '#1f2937']), { metal: 0.7, rough: 0.35, primary: true });
  box(L, 0.12, W, tray, g, 0, 0.26, 0);
  const rows = 2, cols = mods / 2, mw = (L - 0.3) / cols, mdd = (W - 0.25) / rows;
  for (let i = 0; i < mods; i++) {
    const x = -L / 2 + 0.15 + mw * (i % cols + 0.5), z = -W / 2 + 0.125 + mdd * (Math.floor(i / cols) + 0.5);
    box(mw * 0.92, 0.16, mdd * 0.92, M('#1d4ed8', { metal: 0.3, rough: 0.4 }), g, x, 0.4, z);
    box(mw * 0.5, 0.02, 0.04, M('#f97316', { rough: 0.5 }), g, x, 0.49, z);
  }
  box(0.25, 0.2, W * 0.6, M('#111827', {}), g, L / 2 - 0.1, 0.45, 0);
  for (const x of [-L / 2 + 0.3, L / 2 - 0.3]) for (const z of [-1, 1]) cyl(0.34, 0.34, 0.24, 24, M('#16181d', { rough: 0.9 }), g, x, 0.34, z * (W / 2 + 0.2), Math.PI / 2);
  const kwh = mods * k.pick([6, 7.5, 8, 9]);
  return { obj: g, name: `EV skateboard battery pack, ${mods} modules`, specs: [['Modules', mods], ['Capacity (concept)', `${kwh} kWh`], ['Pack size', `${L.toFixed(1)} × ${W.toFixed(1)} m`]] };
}

function tree(M, parent, x, z, h) {
  cyl(0.12, 0.16, h * 0.4, 8, M('#78350f', { rough: 0.9 }), parent, x, h * 0.2, z);
  mesh(new T.ConeGeometry(h * 0.3, h * 0.75, 10), M('#15803d', { rough: 0.9 }), parent, x, h * 0.72, z);
}
function buildGreen(k, M) {
  const g = new T.Group();
  const halls = k.int(1, 3), w = k.rand(18, 30), d = k.rand(12, 18), h = k.rand(5, 9);
  const site = (w + 8) * Math.max(1, halls > 1 ? 1 : 1);
  mesh(new T.PlaneGeometry(site + 30, (d + 4) * halls + 24), M('#65a30d', { rough: 0.95 }), g, 0, 0, 0, -Math.PI / 2);
  const facade = M(k.pick(['#e5e7eb', '#d6d3d1', '#cbd5e1', '#f1f5f9', '#94a3b8']), { rough: 0.6, primary: true });
  let panels = 0, cool = 0;
  for (let i = 0; i < halls; i++) {
    const z = (i - (halls - 1) / 2) * (d + 4);
    box(w, h, d, facade, g, 0, h / 2, z);
    const stripes = batch(); for (let s = 0; s < Math.floor(w / 1.2); s++) stripes.box(0.12, h * 0.8, 0.05, -w / 2 + 0.6 + s * 1.2, h / 2, z + d / 2 + 0.03); stripes.mesh(M('#475569', { metal: 0.4 }), g);
    box(w * 0.3, h * 0.25, 0.06, M('#22d3ee', { emi: 0.6, opacity: 0.85 }), g, w * 0.25, h * 0.7, z + d / 2 + 0.05);
    const cols = Math.floor((w - 2) / 1.1), rows = Math.floor((d * 0.55) / 1.8);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { solarPanel(M, g, (c - (cols - 1) / 2) * 1.1, h + 0.5, z - d / 2 + 1.2 + r * 1.8, 1.04, 1.7, 0.3); panels++; }
    const nCool = k.int(3, 8);
    for (let c = 0; c < nCool; c++) { const x = -w / 2 + 2 + c * (w - 4) / Math.max(1, nCool - 1), zz = z + d / 2 - 2.2; box(2.2, 1.2, 2.2, M('#9ca3af', { metal: 0.5, rough: 0.4 }), g, x, h + 0.6, zz); const f = mesh(new T.CircleGeometry(0.85, 24), M('#111827', {}), g, x, h + 1.21, zz, -Math.PI / 2); void f; cool++; }
  }
  const turb = k.int(0, 3);
  for (let t = 0; t < turb; t++) turbine(k, M, g, -w / 2 - 12, (t - (turb - 1) / 2) * 17, 16, 7, 3, false);
  const cont = k.int(0, 4);
  for (let c = 0; c < cont; c++) container(k, M, g, w / 2 + 8, (c - (cont - 1) / 2) * 3.5, 6.06, '#f8fafc');
  const trees = k.int(6, 18);
  const zExt = halls * (d + 4) / 2 + 1.5;
  for (let t = 0, tries = 0; t < trees && tries < 200; tries++) {
    const x = k.rand(-w / 2 - 6, w / 2 + 6), z = k.rand(-zExt - 7, zExt + 7);
    if (Math.abs(x) < w / 2 + 2 && Math.abs(z) < zExt) continue;
    if (x > w / 2 + 5 && Math.abs(z) < cont * 2 + 1) continue;
    if (x < -w / 2 - 4 && turb) continue;
    tree(M, g, x, z, k.rand(3, 6)); t++;
  }
  const mw = halls * k.pick([2, 4, 6, 8, 10]);
  const pue = k.rand(1.08, 1.3).toFixed(2);
  return { obj: g, name: `Green data center, ${halls} hall${halls > 1 ? 's' : ''}`, specs: [['IT load (concept)', `${mw} MW`], ['Rooftop solar', `${panels} panels`], ['Cooling units', cool], ['Wind turbines', turb || 'none'], ['Battery containers', cont || 'none'], ['PUE target (concept)', pue]] };
}

const BUILDERS = { cpu: buildCPU, gpu: buildGPU, server: (k, M) => buildServerRack(k, M), car: (k, M) => buildCar(k, M), rocket: buildRocket, sat: buildSat, solar: buildSolar, wind: buildWind, battery: buildBattery, green: buildGreen };

// ---------- public API ----------
export function idOf(cat, n) { return `${cat}-${String(n).padStart(3, '0')}`; }
export function parseId(id) {
  const m = /^([a-z]+)-(\d{3})$/.exec(id || '');
  if (!m || !BUILDERS[m[1]]) return null;
  const n = +m[2]; if (n < 1 || n > PER_CAT) return null;
  return { cat: m[1], n };
}
export function listAll() {
  const out = [];
  CATS.forEach((c, ci) => { for (let n = 1; n <= PER_CAT; n++) out.push({ id: idOf(c.id, n), cat: c.id, n, num: ci * PER_CAT + n }); });
  return out;
}
// Cheap metadata (name + specs) without keeping geometry; build() is used for both.
const metaCache = new Map();
export function build(id) {
  const p = parseId(id); if (!p) throw new Error('Unknown design ' + id);
  const ci = CATS.findIndex(c => c.id === p.cat);
  const k = kit(0x9E3779B1 ^ (ci + 1) * 100003 ^ p.n * 7919);
  const M = matKit();
  const res = BUILDERS[p.cat](k, M);
  res.obj.name = id;
  res.id = id; res.cat = p.cat; res.n = p.n; res.num = ci * PER_CAT + p.n;
  res.title = `${res.name}`;
  metaCache.set(id, { name: res.name, specs: res.specs });
  return res;
}
export function meta(id) { return metaCache.get(id); }
export function dispose(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) { if (m.map && m.map !== cellTex) m.map.dispose(); m.dispose(); }
  });
}
