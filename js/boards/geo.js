// Bodies for the boards. Every small piece knows its colour, its shine and the number of the part it belongs to,
// so a whole board becomes one mesh and a single part can still be lit up or dimmed.
const T = window.THREE;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// name: colour, metal 0…1, roughness 0…1
const LOOKS = {
  black: ['#17181b', 0, 0.58], strip: ['#121316', 0, 0.66], hole: ['#030304', 0, 1], funnel: ['#26282c', 0, 0.6], chip: ['#1c1d20', 0, 0.5], chipTop: ['#232428', 0, 0.62],
  gold: ['#ffcf70', 1, 0.3], brass: ['#d9a441', 1, 0.34], tin: ['#dfe4e8', 1, 0.36], steel: ['#d3d9de', 1, 0.27], dull: ['#9aa1a7', 1, 0.5], can: ['#e3e6e8', 1, 0.38],
  white: ['#efeee8', 0, 0.45], ceramic: ['#c39a68', 0, 0.5], grey: ['#6d7278', 0, 0.55], blue: ['#2f74d6', 0, 0.42], green: ['#3f8f58', 0, 0.5], glass: ['#f6e7a6', 0, 0.2], red: ['#c23a2b', 0, 0.45],
};
const tints = new Map(), tint = c => tints.get(c) ?? tints.set(c, new T.Color(c).convertSRGBToLinear()).get(c);
const lookOf = l => (typeof l === 'string' ? LOOKS[l] ?? [l, 0, 0.55] : l);

// Loose faces with their own normals. The winding is put right by the normal, so the order of corners does not matter.
export class Faces {
  constructor() { this.p = []; this.n = []; }
  tri(a, b, c, na, nb = na, nc = na) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const good = (uy * vz - uz * vy) * (na[0] + nb[0] + nc[0]) + (uz * vx - ux * vz) * (na[1] + nb[1] + nc[1]) + (ux * vy - uy * vx) * (na[2] + nb[2] + nc[2]) >= 0;
    if (good) { this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); } else { this.p.push(...a, ...c, ...b); this.n.push(...na, ...nc, ...nb); }
  }
  quad(a, b, c, d, na, nb = na, nc = na, nd = na) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); }
  done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3)); return g; }
}

// A block with softly broken edges, standing on y = 0: w along x, h up, d along z. 38 triangles and it looks rounded,
// because the narrow edge faces take the light of their neighbours.
export function brick(w, h, d, c = 0.15, r = c) {
  const X = w / 2, Z = d / 2, f = new Faces(), up = [0, 1, 0]; c = Math.min(c, h * 0.49, X * 0.9, Z * 0.9); r = Math.min(r, X * 0.95, Z * 0.95); const y = h - c;
  const sides = [[[0, 0, 1], [-X + r, Z], [X - r, Z]], [[1, 0, 0], [X, Z - r], [X, -Z + r]], [[0, 0, -1], [X - r, -Z], [-X + r, -Z]], [[-1, 0, 0], [-X, -Z + r], [-X, Z - r]]], top = [];
  const inner = ([x, z], n) => [x - n[0] * c, h, z - n[2] * c];
  sides.forEach(([n, a, b], i) => {
    const [m, e] = sides[(i + 1) % 4], at = (q, v) => [q[0], v, q[1]];
    f.quad(at(a, 0), at(b, 0), at(b, y), at(a, y), n); f.quad(at(b, 0), at(e, 0), at(e, y), at(b, y), n, m, m, n);
    f.quad(at(a, y), at(b, y), inner(b, n), inner(a, n), n, n, up, up); f.quad(at(b, y), at(e, y), inner(e, m), inner(b, n), n, m, up, up); top.push(inner(a, n), inner(b, n));
  });
  for (let i = 1; i < top.length - 1; i++) f.tri(top[0], top[i], top[i + 1], up); return f.done();
}
export const cube = (w, h, d) => { const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; };          // no soft edges, for tiny things
export const rod = (r, l, n = 20, r2 = r) => { const g = new T.CylinderGeometry(r2, r, l, n); g.translate(0, l / 2, 0); return g; };
export const disc = (r, n = 20, inside = 0) => { const g = inside ? new T.RingGeometry(inside, r, n) : new T.CircleGeometry(r, n); g.rotateX(-Math.PI / 2); return g; };
export const ball = (r, n = 14, m = 10) => new T.SphereGeometry(r, n, m);
export const lathe = (points, n = 22) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), n);

// Outlines for pressed and moulded parts
export function rounded(w, h, r, x = 0, y = 0, path = new T.Shape()) {
  const X = w / 2, Y = h / 2; r = Math.min(r, X, Y); path.moveTo(x - X + r, y - Y); path.lineTo(x + X - r, y - Y); path.absarc(x + X - r, y - Y + r, r, -Math.PI / 2, 0); path.lineTo(x + X, y + Y - r); path.absarc(x + X - r, y + Y - r, r, 0, Math.PI / 2);
  path.lineTo(x - X + r, y + Y); path.absarc(x - X + r, y + Y - r, r, Math.PI / 2, Math.PI); path.lineTo(x - X, y - Y + r); path.absarc(x - X + r, y - Y + r, r, Math.PI, Math.PI * 1.5); return path;
}
export function pulled(shape, length, bevel = 0, curve = 6) { // shape seen from the front, pulled along z, middle at 0
  const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.01, length - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: curve }); g.translate(0, 0, -(length - 2 * bevel) / 2); return smooth(g, 40);
}
// Neighbouring faces that meet at a small angle share their light
export function smooth(g, degrees = 40) {
  if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const p = g.attributes.position.array, n = g.attributes.normal, old = n.array.slice(), near = new Map(), limit = Math.cos(degrees * Math.PI / 180), count = p.length / 3;
  for (let i = 0; i < count; i++) { const k = `${Math.round(p[i * 3] * 500)},${Math.round(p[i * 3 + 1] * 500)},${Math.round(p[i * 3 + 2] * 500)}`, l = near.get(k); if (l) l.push(i); else near.set(k, [i]); }
  for (const same of near.values()) for (const i of same) { let x = 0, y = 0, z = 0; for (const j of same) if (old[i * 3] * old[j * 3] + old[i * 3 + 1] * old[j * 3 + 1] + old[i * 3 + 2] * old[j * 3 + 2] > limit) { x += old[j * 3]; y += old[j * 3 + 1]; z += old[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); }
  return g;
}

// Collects pieces. place() moves everything that is added afterwards, in the way a part sits on its board.
export class Heap {
  constructor() { this.list = []; this.flat = []; this.id = 0; this.home = new T.Matrix4(); }
  place(x = 0, y = 0, z = 0, turn = 0) { this.home = new T.Matrix4().makeRotationY(-turn * Math.PI / 180).setPosition(x, y, z); return this; }
  add(g, look, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)).premultiply(this.home);
    this.list.push([g, lookOf(look), m, this.id]); return this;
  }
  // a printed plate: draw(context) paints w × h millimetres, the picture lies flat, readable from +z
  sign(w, h, x, y, z, draw, turn = 0, tilt = 0) { this.flat.push({ w, h, draw, id: this.id, m: new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt, turn, 0, 'YXZ')), V(1, 1, 1)).premultiply(this.home) }); return this; }
  geometry() {
    const n = this.list.reduce((a, [g]) => a + (g.index ? g.index.count : g.attributes.position.count), 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), L = new Float32Array(n * 3); let o = 0; const p = V(), q = V(), nm = new T.Matrix3();
    for (const [g, [c, metal, rough], m, id] of this.list) {
      const a = g.attributes.position, b = g.attributes.normal, t = tint(c), count = g.index ? g.index.count : a.count; nm.getNormalMatrix(m);
      for (let i = 0; i < count; i++, o++) { const k = g.index ? g.index.getX(i) : i; p.fromBufferAttribute(a, k).applyMatrix4(m).toArray(P, o * 3); q.fromBufferAttribute(b, k).applyMatrix3(nm).normalize().toArray(N, o * 3); C[o * 3] = t.r; C[o * 3 + 1] = t.g; C[o * 3 + 2] = t.b; L[o * 3] = metal; L[o * 3 + 1] = rough; L[o * 3 + 2] = id; }
    }
    const out = new T.BufferGeometry(); for (const [name, array] of [['position', P], ['normal', N], ['color', C], ['look', L]]) out.setAttribute(name, new T.BufferAttribute(array, 3)); return out;
  }
}

// The one material for all solid pieces. only(id) dims everything except one part, only(-1) shows all.
const DIM = `if (uDim > 0.0 && abs(vPart - uPart) > 0.5) gl_FragColor.rgb *= 1.0 - uDim; else if (uDim > 0.0) gl_FragColor.rgb += uGlow * uDim;\n#include <tonemapping_fragment>`;
const light = m => { const u = { uDim: { value: 0 }, uPart: { value: -1 }, uGlow: { value: new T.Color('#1d2a33') } }; m.userData.u = u; m.only = (id, much = 0.62) => { u.uPart.value = id; u.uDim.value = id < 0 ? 0 : much; }; return u; };
export function solid(more = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, ...more }), u = light(m);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 look; varying vec2 vLook; varying float vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = look.xy; vPart = look.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLook; varying float vPart; uniform float uDim; uniform float uPart; uniform vec3 uGlow;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vLook.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vLook.x;').replace('#include <tonemapping_fragment>', DIM);
  }; return m;
}
// The same for printed faces: the picture gives the colour, a number per corner says to which part it belongs
export function printed(map, more = {}) {
  const m = new T.MeshStandardMaterial({ map, roughness: 0.46, metalness: 0, ...more }), u = light(m);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; varying float vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPart; uniform float uDim; uniform float uPart; uniform vec3 uGlow;').replace('#include <tonemapping_fragment>', DIM);
  }; return m;
}
