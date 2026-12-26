// Everything that belongs to the truck behind the suspension: axle with differential, drive shaft, upper links, tube
// frame, sheet metal. M is the middle plane of the truck; the near half is drawn, the other half is its mirror picture.
import { K } from './skin.js';
import { circle, hull, poly } from './shape.js';
import { REST as J } from './link.js';
import { pin, rodLink } from './links.js';
export const M = -1.5, F = -0.5;

export function axle(b) {
  const [x, y] = J.W; b.put({ x, y, z: M }, () => {
    for (const s of [1, -1]) b.put({ mirror: s < 0 }, () => {
      b.is(K.castalu).turn([[0.365, 0], [0.36, 0.1], [0.335, 0.19, 0.05], [0.25, 0.29, 0.06], [0.175, 0.35, 0.04], [0.16, 0.44, 0.02], [0.13, 0.46]], 46, { lines: false }); b.is(K.steel).turn([[0.13, 0.4], [0.13, 1.28], [0.165, 1.285, 0.01], [0.165, 1.325, 0.01], [0.13, 1.33], [0.13, 1.68], [0.09, 1.69], [0.09, 1.9], [0, 1.9]], 40);
      const m = new b.T.Matrix4(); for (let i = 0; i < 10; i += b.fine ? 1 : 2) { const a = (i + 0.5) / 10 * Math.PI * 2, X = new b.T.Vector3(0, 0, 1), Y = new b.T.Vector3(Math.cos(a), Math.sin(a), 0); m.makeBasis(X, Y, new b.T.Vector3().crossVectors(X, Y)); b.is(K.castalu).put(m, () => b.plate(poly([[0.05, 0.33], [0.34, 0.15], [0.66, 0.12], [0.66, 0.152], [0.4, 0.215], [0.24, 0.345], [0.05, 0.4]]), -0.013, 0.013, { bevel: 0.007 })); }
      b.is(K.bolt).ring(12, 0.148, () => b.put({ z: 1.325 }, () => b.bolt(0.012, { h: 0.012, washer: false })));
      // lugs of the upper links
      for (const z of [0.27, 0.41]) { b.is(K.steel).plate(hull([[J.u[0] - x, J.u[1] - y, 0.075], [-0.1, 0.24, 0.1], [0.06, 0.26, 0.1]], b.fine ? 44 : 24), z - 0.016, z + 0.016, { bevel: 0.007, holes: [circle(0.03, 12, J.u[0] - x, J.u[1] - y)] }); } b.put({ z: 0.34 }, () => pin(b, [J.u[0] - x, J.u[1] - y], 0.038, -0.086, 0.086));
    });
    // nose with the pinion bearing, towards the gearbox
    b.put({ ry: -Math.PI / 2 }, () => { b.is(K.castalu).turn([[0.3, 0.12], [0.285, 0.24, 0.05], [0.175, 0.38, 0.05], [0.16, 0.46, 0.02], [0.21, 0.468, 0.01], [0.21, 0.505, 0.01], [0.13, 0.51]], 44); b.is(K.bolt).ring(8, 0.182, () => b.put({ z: 0.505 }, () => b.bolt(0.016, { h: 0.016 }))); b.is(K.dark).turn([[0.13, 0.5], [0.13, 0.53, 0.01], [0.075, 0.535], [0.075, 0.56], [0, 0.56]], 30); for (let i = 0; i < 6; i++) b.put({ rz: (i + 0.5) / 6 * Math.PI * 2 }, () => b.is(K.castalu).put({ rx: Math.PI / 2 }, () => b.plate(poly([[0.14, 0.45], [0.2, 0.45], [0.335, 0.2], [0.27, 0.14]]), -0.012, 0.012, { bevel: 0.006 }))); });
    // inspection cover on the back
    b.put({ ry: Math.PI / 2 }, () => { b.is(K.castalu).turn([[0.3, 0.1], [0.32, 0.19], [0.35, 0.21, 0.012], [0.35, 0.245, 0.01], [0.285, 0.258, 0.02], [0.2, 0.325, 0.05], [0.09, 0.345, 0.02], [0.08, 0.36, 0.008], [0, 0.36]], 44); b.is(K.bolt).ring(14, 0.32, () => b.put({ z: 0.245 }, () => b.bolt(0.0155, { h: 0.016 }))); b.is(K.bolt).put({ x: 0.13, y: -0.1, z: 0.318, ry: 0.3 }, () => b.bolt(0.026, { h: 0.022 })); if (b.fine) for (let i = 0; i < 5; i++) b.put({ rz: (i / 5 + 0.05) * Math.PI * 2, rx: 0 }, () => b.is(K.castalu).put({ rx: Math.PI / 2 }, () => b.plate(poly([[0.08, -0.34], [0.2, -0.325], [0.28, -0.255], [0.28, -0.275], [0.19, -0.35], [0.08, -0.365]]), -0.01, 0.01, { bevel: 0.005 }))); });
  });
}
// Brake caliper and spindle flange: stand still while the wheel turns
export function caliper(b) {
  b.put({ x: J.W[0], y: J.W[1], z: 0.66 }, () => { const a0 = 2.35, w = 0.62, arc = (r0, r1, da) => { const p = [], n = b.fine ? 12 : 6; for (let i = 0; i <= n; i++) { const a = a0 - da + 2 * da * i / n; p.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let i = n; i >= 0; i--) { const a = a0 - da + 2 * da * i / n; p.push([Math.cos(a) * r0, Math.sin(a) * r0]); } return poly(p, 0.02, 2); };
    b.is(K.cap).plate(arc(0.25, 0.4, w), -0.145, -0.075, { bevel: 0.011 }).plate(arc(0.25, 0.4, w), -0.28, -0.208, { bevel: 0.011 }).plate(arc(0.389, 0.418, w * 0.9), -0.22, -0.13, { bevel: 0.006 });
    for (const d of [-0.38, -0.13, 0.13, 0.38]) b.put({ x: Math.cos(a0 + d) * 0.325, y: Math.sin(a0 + d) * 0.325 }, () => { b.is(K.bolt).put({ z: -0.076 }, () => b.turn([[0.034, 0], [0.034, 0.012, 0.004], [0.022, 0.014], [0.02, 0.006], [0, 0.006]], 18)); b.put({ z: -0.279, rx: Math.PI }, () => b.turn([[0.034, 0], [0.034, 0.012, 0.004], [0, 0.012]], 18)); });
    b.is(K.steel).plate(hull([[0, 0, 0.17], [Math.cos(a0) * 0.3, Math.sin(a0) * 0.3, 0.09]], b.fine ? 40 : 22), -0.36, -0.325, { bevel: 0.008, holes: [circle(0.11, b.seg(24))] }); b.is(K.liner).tube([[Math.cos(a0) * 0.33, Math.sin(a0) * 0.33, -0.3], [-0.3, 0.27, -0.42, 0.08], [-0.42, 0.12, -0.62, 0.1], [-0.9, 0.06, -0.86, 0.2], [-1.3, 0.08, -0.86]], 0.014, { n: 8, ends: false, lines: false }); });
}
export function links(b) { b.put({ z: M }, () => { for (const s of [1, -1]) b.put({ mirror: s < 0 }, () => rodLink(b, J.U, J.u, { r: 0.052, z: 0.8, z2: 0.34, e: 0.066, w: 0.036 })); }); }
export function shaft(b) {
  b.line([...J.D, M], [...J.d, M], (_, l) => {
    b.is(K.dark).turn([[0, 0.2], [0.06, 0.2, 0.01], [0.082, 0.27, 0.02], [0.082, l - 0.55, 0.02], [0.062, l - 0.5, 0.01], [0.062, l - 0.2, 0.01], [0, l - 0.2]], 30); b.is(K.chrome).turn([[0.05, l - 0.52], [0.069, l - 0.52, 0.004], [0.069, l - 0.46, 0.004], [0.05, l - 0.46]], 30);
    for (const s of [0, 1]) b.put(s ? { z: l, rx: Math.PI } : {}, () => { b.is(K.bolt).put({ rx: Math.PI / 2 }, () => b.rod(0.026, -0.088, 0.088, { n: 16 })).put({ ry: Math.PI / 2 }, () => b.rod(0.026, -0.088, 0.088, { n: 16 })); for (const k of [1, -1]) { b.is(K.steel).put({ x: k * 0.07, ry: Math.PI / 2 }, () => b.plate(hull([[0, 0, 0.045], [-0.17, 0, 0.055]], 28), -0.014, 0.014, { bevel: 0.006 })); b.put({ y: k * 0.07, rx: Math.PI / 2 }, () => b.plate(hull([[0, 0, 0.045], [0, -0.12, 0.055]], 28), -0.014, 0.014, { bevel: 0.006 })); } b.is(K.steel).turn([[0, 0.145], [0.085, 0.145, 0.01], [0.085, 0.205, 0.012], [0.05, 0.22]], 26); b.turn([[0, -0.155], [0.115, -0.155, 0.008], [0.115, -0.12, 0.008], [0, -0.115]], 28); b.is(K.bolt).ring(4, 0.09, () => b.put({ z: -0.12 }, () => b.bolt(0.012, { h: 0.012, washer: false }))); });
  });
}

export function frame(b) {
  const r = 0.062, t = (p, q = r) => b.is(K.steel).tube(p, q, { n: b.fine ? 16 : 20 });
  t([[-2.36, 1.0, F], [-2.2, 3.5, F, 0.5], [-1.72, 4.34, F, 0.3], [-1.72, 4.34, M]]);                                        // hoop
  t([[-3.02, 1.0, F], [-0.86, 1.0, F, 0.4], [0.06, 2.34, F, 0.4], [2.52, 2.34, F, 0.22], [2.52, 2.34, M]]);                    // lower rail, over the axle, round the back
  t([[-1.86, 4.2, F], [2.42, 2.38, F]]); t([[-2.24, 2.78, F], [1.5, 2.78, F]]); t([[-0.92, 1.03, F], [-2.22, 2.74, F]], 0.05); t([[-0.82, 1.06, F], [-0.34, 2.76, F]], 0.05); t([[0.62, 2.78, F], [0.98, 2.98, F]], 0.05);
  t([[-1.765, 4.262, F - 0.09], [-1.42, 4.24, 0.4, 0.34], [2.2, 2.98, 0.4, 0.42], [2.456, 2.34, F - 0.064]], 0.056); t([[-0.02, 3.755, 0.4], [-0.02, 3.42, F]], 0.044); t([[1.42, 3.25, 0.4], [1.5, 2.8, F]], 0.044); // outer cage above the wheel
  t([[-3.02, 1.0, F], [-3.0, 2.02, F, 0.35], [-2.27, 2.76, F]]); t([[-3.02, 1.0, F], [-3.02, 1.0, M]]); t([[-2.24, 2.78, F], [-2.24, 2.78, M]]); t([[1.5, 2.78, F], [1.5, 2.78, M]]); t([[-0.86, 1.0, F], [-0.86, 1.0, M]]); t([[1.5, 2.78, F], [-0.35, 3.55, M]], 0.05); t([[-1.72, 4.34, F - 0.1], [-0.35, 3.55, M]], 0.05); t([[-0.35, 3.55, F], [-0.35, 3.55, M]], 0.05); t([[-2.1, 1.8, F], [-2.1, 1.8, M]], 0.05);
  // bearing of the rocker: two gusset plates and a housing with a circle of bolts
  const H = J.H, g = poly([[-1.5, 4.02], [-0.5, 3.6], [-0.22, 2.8], [-1.36, 2.8]], 0.1, 3), cut = [poly([[-1.36, 3.72], [-1.14, 3.63], [-1.22, 3.1]], 0.05, 3), poly([[-1.02, 2.92], [-0.45, 2.92], [-0.56, 3.05], [-0.92, 3.04]], 0.04, 3)];
  for (const z of [F - 0.075, F + 0.045]) b.is(K.sheet).plate(g, z, z + 0.03, { holes: [...cut, circle(0.2, b.seg(40), ...H)], bevel: 0.007 });
  b.put({ x: H[0], y: H[1] }, () => { b.is(K.alu).turn([[0.2, F - 0.13], [0.265, F - 0.13, 0.01], [0.265, F - 0.075, 0.01], [0.3, F - 0.07], [0.3, F + 0.07], [0.262, F + 0.075, 0.01], [0.262, F + 0.11, 0.01], [0.2, F + 0.11]], 48); b.is(K.bolt).ring(12, 0.236, () => b.put({ z: F - 0.13, rx: Math.PI }, () => b.bolt(0.0165, { h: 0.018 }))); b.is(K.dark).turn([[0, F - 0.1], [0.2, F - 0.1]], 32, { lines: false }); });
  // fork that holds the trailing arm
  const P = J.P; for (const z of [0.215, -0.262]) b.is(K.alu).plate(hull([[...P, 0.16], [-2.9, 1.46, 0.07], [-2.9, 0.96, 0.07]], b.fine ? 56 : 28), z, z + 0.047, { bevel: 0.01, holes: [poly([[-2.82, 1.36], [-2.66, 1.27], [-2.66, 1.12], [-2.82, 1.03]], 0.04, 3)] }); b.is(K.alu).plate(poly([[-2.965, 0.9], [-2.915, 0.9], [-2.915, 1.52], [-2.965, 1.52]], 0.01, 1), -0.6, 0.262, { bevel: 0.008 }); pin(b, P, 0.072, -0.262, 0.262, K.bronze); for (const y of [1.0, 1.42]) for (const z of [-0.12, 0.12]) b.put({ x: -2.965, y, z, ry: -Math.PI / 2 }, () => b.is(K.bolt).bolt(0.026));
  // small corner plates
  for (const p of [[[-2.31, 1.06], [-1.98, 1.06], [-2.29, 1.4]], [[-2.2, 2.71], [-2.2, 2.42], [-1.98, 2.46]], [[1.02, 2.84], [1.36, 2.84], [1.08, 2.95]]]) b.is(K.sheet).plate(poly(p, 0.03, 2), F - 0.012, F + 0.012, { bevel: 0.004, holes: [circle(0.035, 14, p.reduce((s, q) => s + q[0] / 3, 0), p.reduce((s, q) => s + q[1] / 3, 0))] });
  // gearbox side bearing of the drive shaft: half of the plate, the mirror picture adds the rest
  b.is(K.alu).put({ x: -2.72, y: J.D[1], z: M, ry: -Math.PI / 2 }, () => b.turn([[0, -0.03], [0.2, -0.03, 0.01], [0.2, 0.05, 0.01], [0.09, 0.06], [0.09, 0.1, 0.01], [0, 0.1]], 40)); b.is(K.steel).box(0.05, 0.13, M, F, { x: -2.76, y: 1.0, r: 0.01, bevel: 0.006 });
}

// Red side panel behind the shocks, red tank box over the axle, grey sheet with flanged holes
export function panels(b) {
  const z = -0.655, side = poly([[-2.15, 1.12], [-1.0, 1.12], [-0.1, 2.38], [-0.1, 2.7], [-2.2, 2.7]], 0.06, 3); b.is(K.red).plate(side, z, z + 0.022, { bevel: 0.006 }); const field = poly([[-2.03, 1.24], [-1.07, 1.24], [-0.24, 2.4], [-0.24, 2.58], [-2.07, 2.58]], 0.08, 4); b.skin(field, [[0, z + 0.02], [0, z + 0.03], [-0.02, z + 0.04]], { lines: true }).lid(field, z + 0.04, { d: -0.02 }); b.edge(field.p.map(([x, y]) => [x, y, z + 0.024]), true);
  for (const [x, y] of [[-2.1, 1.18], [-1.55, 1.18], [-1.04, 1.18], [-0.72, 1.62], [-0.38, 2.1], [-0.16, 2.45], [-0.17, 2.64], [-0.85, 2.64], [-1.5, 2.64], [-2.13, 2.64], [-2.12, 1.9]]) b.put({ x, y, z: z + 0.022 }, () => b.is(K.bolt).turn([[0.024, 0], [0.024, 0.007], [0.009, 0.01], [0, 0.007]], 12));
  const x0 = 0.12, x1 = 2.4, tank = poly([[x0, 2.02, 0.05], [x1, 2.02, 0.05], [x1, 2.6, 0.05], [x0, 2.6, 0.05]], 0.05, 4); b.is(K.red).plate(tank, M, F - 0.085, { bevel: 0.028 }); for (const x of [0.62, 1.26, 1.9]) b.put({ x, y: 2.6, z: (M + F) / 2 - 0.04, rx: -Math.PI / 2 }, () => b.is(K.red).plate(poly([[-0.045, -0.36], [0.045, -0.36], [0.045, 0.36], [-0.045, 0.36]], 0.044, 4), -0.01, 0.014, { bevel: 0.012 })); b.put({ x: 0.36, y: 2.6, z: -0.98, rx: -Math.PI / 2 }, () => { b.is(K.alu).turn([[0.13, -0.01], [0.13, 0.02, 0.006], [0.1, 0.024], [0.1, 0.06, 0.012], [0, 0.064]], 40); b.is(K.bolt).ring(8, 0.115, () => b.put({ z: 0.02 }, () => b.bolt(0.0095, { h: 0.008, washer: false, round: true }))); });
  const sheet = poly([[-2.12, 2.9], [-1.52, 2.9], [-1.62, 3.98], [-1.86, 3.9], [-2.1, 3.45]], 0.05, 3), hs = [[-1.8, 3.12, 0.13], [-1.8, 3.46, 0.115], [-1.76, 3.75, 0.08]]; b.is(K.sheet).plate(sheet, F - 0.02, F + 0.004, { holes: hs.map(([x, y, r]) => circle(r, b.seg(36), x, y)), bevel: 0.004 }); for (const [x, y, r] of hs) b.put({ x, y, z: F }, () => b.is(K.sheet).turn([[r - 0.022, 0.036], [r - 0.012, 0.036, 0.004], [r + 0.012, 0.002], [r + 0.012, -0.006], [r - 0.004, -0.004], [r - 0.022, 0.036]], 36, { lines: false }));
}
