// Spring and damper units. Each has an upper and a lower half that slide into each other; both are drawn along y,
// the upper one hangs down from its eye, the lower one stands on its eye.
import { K } from './skin.js';
import { circle, hull, poly } from './shape.js';
import { eye } from './links.js';
export const COIL = { top: 0.6, seat: 0.27, slide: 0.075, turns: [6, 9], wire: 0.0265, r: 0.15 };
const UP = { rx: -Math.PI / 2 }, hex = r => poly(Array.from({ length: 6 }, (_, i) => [r * Math.cos(i * 1.0472), r * Math.sin(i * 1.0472)]), r * 0.1, 1);
const mount = (b, down) => { b.is(K.blue).plate(hull([[0, 0, 0.1], [0, down, 0.108]], b.fine ? 44 : 24), -0.066, 0.066, { holes: [circle(0.075, b.seg(24))], bevel: 0.014 }); eye(b, 0.078, 0.058); };
const plug = (b, z, r, h, kind = K.blue) => b.is(kind).put({ z }, () => b.skin(hex(r), [[0, 0], [0, h - 0.008], [-0.01, h]]).lid(hex(r), h, { d: -0.01 }));

export function coilTop(b) {
  mount(b, -0.13); b.put(UP, () => {
    b.is(K.blue).turn([[0, -0.235], [0.136, -0.235, 0.01], [0.136, -0.165, 0.012], [0.1, -0.13, 0.012], [0, -0.13]], 40);
    b.is(K.thread).turn([[0.118, -0.62], [0.126, -0.62], [0.126, -0.232], [0.118, -0.232]], 40);
    b.is(K.blue).turn([[0.118, -0.6], [0.178, -0.6, 0.01], [0.178, -0.545, 0.01], [0.156, -0.532, 0.008], [0.156, -0.512, 0.006], [0.12, -0.508]], 48); b.turn([[0.118, -0.5], [0.158, -0.5, 0.006], [0.158, -0.468, 0.006], [0.12, -0.466]], 48);
    if (b.fine) for (const [z, r, n] of [[-0.572, 0.178, 6], [-0.483, 0.158, 8]]) b.ring(n, r, () => b.put({ ry: Math.PI / 2 }, () => b.is(K.liner, 0.5).rod(0.0135, -0.01, 0.0008, { n: 10, lines: true, bevel: 0 })), { z });
    b.is(K.steel).turn([[0.09, -1.6], [0.108, -1.6], [0.108, -0.5], [0.09, -0.5], [0.09, -1.6]], 40, { dark: [0.5, 1, 1, 0.5, 0.5] });
    b.is(K.blue).turn([[0.042, -1.625], [0.112, -1.625, 0.01], [0.112, -1.54, 0.008], [0.042, -1.54]], 40);
    // small finned reservoir, carried by the head of the shock
    b.put({ x: -0.27, y: 0.05 }, () => reservoir(b, 0.088, -0.92, -0.3, 30));
    b.is(K.steel); b.tube([[-0.27, 0.05, -0.27], [-0.27, 0.05, -0.185, 0.07], [-0.1, 0.02, -0.185]], 0.026, { n: 12 });
    b.is(K.alu).plate(hull([[0, 0, 0.142], [-0.27, 0.05, 0.106]], b.fine ? 48 : 26), -0.4, -0.355, { holes: [circle(0.127, b.seg(32)), circle(0.09, b.seg(24), -0.27, 0.05)], bevel: 0.007 });
  });
}
export function coilBottom(b) {
  mount(b, 0.13); b.put(UP, () => {
    b.is(K.blue).turn([[0, 0.13], [0.09, 0.13], [0.12, 0.185, 0.01], [0.18, 0.2, 0.01], [0.18, 0.232, 0.01], [0.128, 0.238, 0.008], [0.126, 0.285, 0.01], [0.05, 0.29], [0.05, 0.27]], 48);
    b.is(K.chrome).turn([[0, 0.2], [0.04, 0.2], [0.04, 1.12], [0.024, 1.13], [0, 1.13]], 26); b.is(K.liner).turn([[0.042, 0.29], [0.085, 0.29, 0.015], [0.09, 0.33, 0.02], [0.072, 0.36], [0.088, 0.39, 0.02], [0.07, 0.43, 0.012], [0.042, 0.43]], 28, { lines: false });
    piston(b, 1.1, 0.0885);
  });
}
// Piston with its holes and thin steel shims: visible when the shock is cut open
function piston(b, z, r) { const n = 8, holes = Array.from({ length: n }, (_, i) => circle(r * 0.13, 8, Math.cos(i / n * 6.283) * r * 0.62, Math.sin(i / n * 6.283) * r * 0.62)); b.is(K.bronze).plate(circle(r, b.seg(32)), z - 0.03, z + 0.03, { holes, bevel: 0.004, inside: 0.4 }); for (const s of [0, 1]) b.put({ z, rx: s * Math.PI }, () => b.is(K.chrome).turn([[r * 0.86, 0.03], [r * 0.86, 0.037], [r * 0.7, 0.037], [r * 0.7, 0.044], [r * 0.54, 0.044], [r * 0.54, 0.051], [0, 0.051]], 20, { lines: false })); }

// Black cylinder with cooling fins along its length and blue caps
function reservoir(b, r, z0, z1, n) {
  const c = { p: [], n: [], o: [] }, k = b.fine ? 4 : 2; for (let i = 0; i < n * k; i++) { const a = i / (n * k) * Math.PI * 2, u = [Math.cos(a), Math.sin(a)], out = b.fine ? i % k < 2 : i % k === 0, t = b.fine ? (i % k === 0 ? -0.75 : i % k === 1 ? 0.75 : i % k === 2 ? 0.75 : -0.75) : 0, q = r - (out ? 0 : r * 0.062); c.p.push([u[0] * q, u[1] * q]); c.o.push(u); c.n.push([Math.cos(a + t), Math.sin(a + t)]); }
  const dim = c.p.map((p) => (Math.hypot(...p) > r * 0.97 ? 1 : 0.4)); b.is(K.black).skin(c, [[-r * 0.1, z0], [0, z0 + r * 0.16], [0, z1 - r * 0.16], [-r * 0.1, z1]], { lines: false, dim });
  b.is(K.black).turn([[0, z0 + 0.004], [r * 0.9, z0 + 0.004]], 32, { lines: false }).turn([[r * 0.9, z1 - 0.004], [0, z1 - 0.004]], 32, { lines: false }); for (const [z, s] of [[z1, 1], [z0, -1]]) b.put({ z, rx: s > 0 ? 0 : Math.PI }, () => { b.is(K.blue).turn([[r * 0.8, -0.006], [r * 0.8, r * 0.2, 0.01], [r * 0.42, r * 0.24]], 36); plug(b, r * 0.2, r * 0.4, r * 0.34); });
  if (b.fine) for (const z of [z0, z1]) b.edge(c.p.map((p, i) => [p[0], p[1], z + (z === z0 ? 1 : -1) * r * 0.16]), true);
}

export function bypassTop(b) {
  const R = 0.176, tube = 0.044; mount(b, -0.12); b.put(UP, () => {
    b.is(K.blue).turn([[0, -0.25], [R + 0.014, -0.25, 0.01], [R + 0.014, -0.165, 0.016], [0.115, -0.125, 0.012], [0, -0.125]], 48);
    b.is(K.steel).turn([[R - 0.018, -1.27], [R, -1.27], [R, -0.24], [R - 0.018, -0.24], [R - 0.018, -1.27]], 48, { dark: [0.5, 1, 1, 0.5, 0.5] });
    b.is(K.blue).turn([[0.052, -1.305], [R + 0.018, -1.305, 0.012], [R + 0.018, -1.235, 0.01], [0.052, -1.235]], 48);
    // outer tubes: the oil takes this way around the piston until it has passed the opening
    const tubes = [[-0.52, -0.42, 0], [-1.3, -0.64, 0], [-2.02, -0.5, 1], [-2.72, -0.74, 0]]; for (const [a, up, top] of tubes) b.put({ rz: a }, () => {
      const q = R + 0.068, low = -1.09; b.is(K.steel).tube([[R - 0.07, 0, low], [q, 0, low, 0.062], [q, 0, up, 0.075], [R - 0.07, 0, up]], tube, { n: 14, ends: false });
      const z0 = top ? up - 0.22 : low - 0.09, z1 = top ? up + 0.1 : low + 0.2; b.put({ x: q }, () => { const w = tube + 0.014; b.is(K.steel).turn([[tube, z0], [w, z0 + 0.004, 0.006], [w, z1 - 0.004, 0.008], [tube, z1]], 24); if (top) b.is(K.cap).turn([[w - 0.004, z1 - 0.004], [w + 0.007, z1 - 0.004, 0.004], [w + 0.007, z1 + 0.03, 0.006], [0, z1 + 0.03]], 24); else b.put({ z: z0 + 0.004, rx: Math.PI }, () => plug(b, 0, w + 0.004, 0.032)); });
    });
    // finned reservoir at the side, two clamps and the pipe to the shock
    const x = 0.362, y = 0.045, r = 0.146; b.put({ x, y }, () => reservoir(b, r, -1.2, -0.3, 44)); b.is(K.steel).tube([[x, y, -1.23], [x, y, -1.33, 0.07], [0.13, 0.02, -1.33, 0.06], [0.1, 0.02, -1.26]], 0.03, { n: 12 });
    for (const z of [-0.42, -1.02]) { b.is(K.alu).plate(hull([[0, 0, R + 0.012], [x, y, r + 0.012]], b.fine ? 56 : 30), z - 0.02, z + 0.02, { holes: [circle(R, b.seg(40)), circle(r - 0.002, b.seg(32), x, y)], bevel: 0.006 }); b.is(K.bolt).put({ x: 0.185, y: -0.15, z, rx: Math.PI / 2, rz: 0 }, () => b.bolt(0.014, { h: 0.014, round: true })); }
  });
}
export function bypassBottom(b) {
  mount(b, 0.12); b.put(UP, () => {
    b.is(K.blue).turn([[0, 0.12], [0.1, 0.12], [0.112, 0.17, 0.02], [0.156, 0.205, 0.014], [0.156, 0.29, 0.016], [0.132, 0.305, 0.008], [0.12, 0.27, 0.01], [0.05, 0.262]], 48); b.is(K.liner).turn([[0.05, 0.262], [0.11, 0.262], [0.1, 0.3, 0.014], [0.056, 0.312]], 32, { lines: false });
    b.is(K.chrome).turn([[0, 0.2], [0.05, 0.2], [0.05, 1.13], [0.03, 1.142], [0, 1.142]], 30); piston(b, 1.11, 0.1565);
  });
}
export function bumpBody(b) { b.put({ x: 0.05, ...UP }, () => { b.is(K.steel).turn([[0.06, 1.88], [0.078, 1.88], [0.078, 2.5], [0.06, 2.5], [0.06, 1.88]], 32, { dark: [0.5, 1, 1, 0.5, 0.5] }); b.is(K.blue).turn([[0.036, 1.86], [0.086, 1.86, 0.008], [0.086, 1.93, 0.008], [0.076, 1.94]], 32).turn([[0.07, 2.47], [0.086, 2.47, 0.008], [0.086, 2.54, 0.012], [0, 2.55]], 32); }); b.is(K.steel).box(0.24, 0.05, -0.56, 0.1, { x: 0.05, y: 2.3, r: 0.01, bevel: 0.008, holes: [] }); b.put({ x: 0.05, y: 2.3 }, () => b.put({ z: 0 , rx: -Math.PI / 2 }, () => b.is(K.steel).turn([[0.077, -0.05], [0.1, -0.05, 0.008], [0.1, 0.05, 0.008], [0.077, 0.05]], 32))); }
export function bumpPad(b) { b.put({ x: 0.05, ...UP }, () => { b.is(K.chrome).turn([[0, 1.7], [0.034, 1.7], [0.034, 2.2], [0, 2.2]], 22); b.is(K.liner).turn([[0, 1.62], [0.066, 1.62, 0.014], [0.074, 1.665, 0.014], [0.062, 1.71, 0.01], [0, 1.712]], 28, { lines: false }); }); }

// Two real helical springs, one above the other. shape(length) bends the wire anew: the end turns stay closed, the
// others share the way, so the wire keeps its thickness when the spring gets shorter.
export function springs(T, fine) {
  const { turns, wire, r, slide, seat } = COIL, per = fine ? 24 : 13, side = fine ? 8 : 5, I = [], aux = [], uv = [], info = []; let base = 0;
  for (const n of turns) { const rings = Math.round(n * per), w = []; for (let i = 0; i <= rings; i++) { const t = i / per, e = Math.min(t, n - t); w.push(Math.min(1, Math.max(0, (e - 0.7) / 0.5))); } let sum = 0; for (let i = 1; i <= rings; i++) sum += (w[i] + w[i - 1]) / 2 / per; info.push({ n, rings, w, sum, base });
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= side; j++) { uv.push(i * 0.036, j / side * 0.14); aux.push(5, 255, 255, 255); if (i < rings && j < side) { const a = base + i * (side + 1) + j; I.push(a, a + side + 2, a + side + 1, a, a + 1, a + side + 2); } } base += (rings + 1) * (side + 1);
    for (const i of [0, rings]) { const c = base; for (let j = 0; j <= side; j++) { uv.push(0, 0); aux.push(5, 230, 255, 255); } for (let j = 1; j + 1 < side; j++) i ? I.push(c, c + j, c + j + 1) : I.push(c, c + j + 1, c + j); base += side + 1; } }
  const pos = new Float32Array(base * 3), nor = new Float32Array(base * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('aux', new T.BufferAttribute(new Uint8Array(aux), 4)); g.setIndex(I);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.1, 0), 1.3); g.boundingBox = new T.Box3(new T.Vector3(-0.2, 0.2, -0.2), new T.Vector3(0.2, 2.1, 0.2)); const all = turns[0] + turns[1];
  const cs = Array.from({ length: side + 1 }, (_, j) => [Math.cos(j / side * 6.28319), Math.sin(j / side * 6.28319)]);
  function shape(length) { // length: from the lower seat to the upper collar; returns the height of the slider
    const free = length - slide; let slider = 0; info.forEach((s, k) => {
      const share = free * s.n / all, low = seat + (k ? 0 : free * turns[1] / all + slide), d = wire * 2, pitch = (share - d - d * (s.n - s.sum)) / s.sum; if (!k) slider = low - slide; let y = low + wire;
      for (let i = 0; i <= s.rings; i++) {
        const p = d + s.w[i] * (pitch - d); if (i) y += (d + (s.w[i] + s.w[i - 1]) / 2 * (pitch - d)) / per; const a = i / per * 6.28319, ca = Math.cos(a), sa = Math.sin(a), l = Math.hypot(r, p / 6.28319), tx = -sa * r / l, ty = p / 6.28319 / l, tz = ca * r / l, bx = ty * sa, by = tz * ca - tx * sa, bz = -ty * ca; let o = (s.base + i * (side + 1)) * 3; const end = i === 0 ? 0 : i === s.rings ? 1 : -1;
        for (let j = 0; j <= side; j++, o += 3) { const [c, q] = cs[j], nx = ca * c + bx * q, ny = by * q, nz = sa * c + bz * q; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; pos[o] = ca * r + nx * wire; pos[o + 1] = y + ny * wire; pos[o + 2] = sa * r + nz * wire; if (end >= 0) { const e = (s.base + (s.rings + 1) * (side + 1) + end * (side + 1) + j) * 3, m = end ? 1 : -1; pos[e] = pos[o]; pos[e + 1] = pos[o + 1]; pos[e + 2] = pos[o + 2]; nor[e] = tx * m; nor[e + 1] = ty * m; nor[e + 2] = tz * m; } }
      }
    });
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return slider;
  }
  return { geometry: g, shape };
}
export function slider(b) { b.put(UP, () => b.is(K.blue).turn([[0.112, 0], [0.18, 0, 0.01], [0.18, 0.075, 0.01], [0.112, 0.075], [0.112, 0]], 48)); }
