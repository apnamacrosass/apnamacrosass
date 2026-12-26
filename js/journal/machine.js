// The typewriter. Two groups: "body" (keys, type bars, ribbon) and "carriage" (platen, paper, return lever).
// They slide against each other by one letter, exactly as in a real machine. 1 unit = 10 cm.
import { at, merge, soft, box, side, rod, bar, keyTops, paper } from './shape.js';
const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z), GOLDEN = '1234567890-', ROWS = [GOLDEN, 'QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM,.?'];
export const PRINT = V(0, 1.47, -0.35), SHEET = 2.1; // where the letters hit the paper, and how wide the sheet is

export function machine() {
  const mat = (color, roughness, metalness = 0, more = {}) => new T.MeshPhysicalMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness, metalness, ...more });
  const paint = mat('#1c464b', 0.34, 0.1, { clearcoat: 0.7, clearcoatRoughness: 0.22 }), dark = mat('#101312', 0.5, 0.35), steel = mat('#c9c8c0', 0.24, 1), rubber = mat('#17181a', 0.62), brass = mat('#c69a52', 0.32, 1);
  const root = new T.Group(), body = new T.Group(), carriage = new T.Group(); root.add(body, carriage);
  const add = (to, material, ...list) => { const m = new T.Mesh(list.length > 1 ? merge(list) : list[0], material); m.castShadow = m.receiveShadow = true; to.add(m); return m; };

  // ---- body: low frame, two cheeks, front plate with the round opening for the type bars, decks for the ribbon
  const plate = () => { const s = new T.Shape(); s.moveTo(-1.36, 0); s.lineTo(1.36, 0); s.lineTo(1.36, 0.62); s.quadraticCurveTo(1.36, 0.7, 1.28, 0.7); s.lineTo(0.8, 0.7); s.bezierCurveTo(0.74, 0.32, 0.42, 0.14, 0, 0.14); s.bezierCurveTo(-0.42, 0.14, -0.74, 0.32, -0.8, 0.7); s.lineTo(-1.28, 0.7); s.quadraticCurveTo(-1.36, 0.7, -1.36, 0.62); s.closePath(); return soft(new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 3, curveSegments: 16 })); };
  const cheek = x => at(side([[1.96, 0.14], [1.99, 0.34], [1.72, 0.47], [0.9, 0.76], [0.62, 0.98], [0.42, 1.26], [0.12, 1.34], [-0.8, 1.32], [-1.2, 1.14], [-1.3, 0.7], [-1.27, 0.14]], 0.3, 0.05), x);
  add(body, paint, side([[1.93, 0.12], [1.94, 0.3], [0.62, 0.72], [0.4, 0.74], [-1.2, 0.74], [-1.26, 0.12]], 3.1, 0.03, false), cheek(-1.6), cheek(1.6), at(plate(), 0, 0.7, 0.56, -0.42), at(box(0.62, 0.05, 0.86, 0.12, 0.02), -1.16, 1.25, -0.06), at(box(0.62, 0.05, 0.86, 0.12, 0.02), 1.16, 1.25, -0.06), at(box(3.1, 0.1, 0.34, 0.06, 0.03), 0, 1.16, -0.98));
  add(body, dark, at(box(2.5, 0.12, 1.1, 0.05, 0.02), 0, 0.6, -0.2), at(box(2.9, 0.5, 0.1, 0.03, 0.02), 0, 0.7, -0.62), at(box(3, 0.24, 3, 0.06, 0.03), 0, 0.03, 0.36), ...[[-1.42, 1.7], [1.42, 1.7], [-1.42, -1.05], [1.42, -1.05]].map(([x, z]) => at(rod(0.13, 0.14, 18), x, 0.07, z)));
  const name = new T.Mesh(new T.PlaneGeometry(0.86, 0.15), new T.MeshStandardMaterial({ map: label('Night desk'), transparent: true, roughness: 0.4, metalness: 0.6 })); name.position.set(-0.93, 0.98, 0.5); name.scale.setScalar(0.86); name.rotation.x = -0.42; body.add(name);

  // ---- keys: all tops are one geometry and all rings another one; pressing a key moves only its own corners
  const keys = []; ROWS.forEach((row, r) => [...row].forEach((k, i) => keys.push([k, (i - (row.length - 1) / 2) * 0.252 + [0, -0.06, 0.01, 0.08][r], 0.955 - r * 0.108, 0.76 + r * 0.262])));
  keys.push(['Shift', -1.31, 0.631, 1.546], ['Shift', 1.47, 0.631, 1.546]); const id = new Map(keys.map((k, i) => [k[0], i])), art = keyTops(keys.map(k => k[0]));
  const topOf = ([, x, y, z], i) => { const g = new T.CircleGeometry(0.091, 20), uv = g.attributes.uv, [u, v, w, h] = art.cell(i); for (let n = 0; n < uv.count; n++) uv.setXY(n, u + uv.getX(n) * w, v + uv.getY(n) * h); return at(at(g.toNonIndexed(), 0, 0, 0, -Math.PI / 2 + 0.2), x, y + 0.012, z); };
  const ringOf = ([, x, y, z]) => merge([at(new T.TorusGeometry(0.098, 0.0135, 6, 20), x, y + 0.008, z, -Math.PI / 2 + 0.2), at(rod(0.094, 0.034, 20), x, y - 0.012, z, 0.2), at(new T.BoxGeometry(0.03, 0.3, 0.024), x, y - 0.17, z - 0.02, 0.25)]);
  const tops = merge(keys.map(topOf)), rings = merge(keys.map(ringOf)), glass = mat('#ffffff', 0.35, 0, { map: art.map, clearcoat: 1, clearcoatRoughness: 0.06 }); add(body, glass, tops); add(body, steel, rings);
  const parts = [tops, rings].map(g => ({ g, rest: g.attributes.position.array.slice(), n: g.attributes.position.count / keys.length })), depth = new Float32Array(keys.length), aim = new Float32Array(keys.length);
  const space = add(body, mat('#d9cfb4', 0.4, 0, { clearcoat: 0.5 }), at(box(1.75, 0.07, 0.15, 0.07, 0.025), 0, 0.47, 1.8, 0.16)); let spaceDepth = 0, spaceAim = 0;

  // ---- type bars: a U of thin levers around the point where they strike; one flies for every letter
  const N = 42, L = 0.6, SPREAD = 1.12, lever = merge([at(new T.BoxGeometry(0.014, 0.03, L), 0, 0, L / 2), at(new T.BoxGeometry(0.034, 0.075, 0.05), 0, 0.012, L)]), bars = new T.InstancedMesh(lever, steel, N), fly = new Float32Array(N), flyAim = new Float32Array(N), m = new T.Matrix4(), q = new T.Quaternion(), ONE = V(1, 1, 1), basis = new T.Matrix4();
  bars.castShadow = true; body.add(bars); const pivot = [], rest = [], hit = []; for (let i = 0; i < N; i++) { const a = (i / (N - 1) - 0.5) * 2 * SPREAD, o = V(Math.sin(a), -Math.cos(a), 0); pivot.push(PRINT.clone().addScaledVector(o, L).add(V(0, 0, 0.05))); rest.push(V(o.x * 0.34, o.y * 0.1 + 0.02, 1).normalize()); hit.push(o.clone().negate().add(V(0, 0, -0.04)).normalize()); }
  const placeBar = i => { const d = rest[i].clone().lerp(hit[i], fly[i]).normalize(), x = V(hit[i].y, -hit[i].x, 0); x.addScaledVector(d, -x.dot(d)).normalize(); basis.makeBasis(x, V(0, 0, 0).crossVectors(d, x), d); q.setFromRotationMatrix(basis); bars.setMatrixAt(i, m.compose(pivot[i], q, ONE)); };
  for (let i = 0; i < N; i++) placeBar(i);
  const seg = []; for (let i = 0; i <= 14; i++) { const a = (i / 14 - 0.5) * 2 * SPREAD; seg.push(at(new T.BoxGeometry(0.12, 0.1, 0.1), PRINT.x + Math.sin(a) * (L + 0.03), PRINT.y - Math.cos(a) * (L + 0.03), PRINT.z + 0.03, 0, 0, a)); } add(body, dark, ...seg);

  // ---- ribbon: two spools that turn; the ribbon rests just under the line, so that the writer can read
  const RY = PRINT.y - 0.085;
  const spools = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * 1.13, 1.3, -0.04); add(g, dark, at(rod(0.27, 0.07, 32), 0, 0.045)); add(g, steel, at(new T.TorusGeometry(0.29, 0.014, 6, 36), 0, 0.085, 0, Math.PI / 2), at(rod(0.055, 0.14, 14), 0, 0.09), ...[0, 1, 2].map(i => at(box(0.036, 0.012, 0.52, 0.01, 0.004), 0, 0.08, 0, 0, i * Math.PI / 3))); body.add(g); return g; });
  const strip = (a, b, h) => { const d = b.clone().sub(a), g = new T.BoxGeometry(d.length(), h, 0.006); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(1, 0, 0), d.normalize()))); return at(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  const band = (y, h) => [strip(V(-0.9, 1.34 + y, 0.14), V(-0.17, RY + y, PRINT.z + 0.075), h), strip(V(-0.17, RY + y, PRINT.z + 0.072), V(0.17, RY + y, PRINT.z + 0.072), h), strip(V(0.17, RY + y, PRINT.z + 0.075), V(0.9, 1.34 + y, 0.14), h)];
  add(body, mat('#121316', 0.8), ...band(0.028, 0.05)); add(body, mat('#8d1f22', 0.8), ...band(-0.024, 0.05)); add(body, steel, at(box(0.05, 0.2, 0.012, 0.01, 0.004), -0.16, RY - 0.13, PRINT.z + 0.085), at(box(0.05, 0.2, 0.012, 0.01, 0.004), 0.16, RY - 0.13, PRINT.z + 0.085));

  // ---- carriage
  const P = V(0, 1.47, -0.55), roller = add(carriage, rubber, at(rod(0.19, 2.76, 40), P.x, P.y, P.z, 0, 0, Math.PI / 2)), knob = s => [at(rod(0.155, 0.17, 26, 0.17), s * 1.74, P.y, P.z, 0, 0, s * Math.PI / 2), at(rod(0.09, 0.2, 18), s * 1.57, P.y, P.z, 0, 0, Math.PI / 2)];
  add(carriage, dark, ...knob(-1), ...knob(1), at(box(3.02, 0.09, 0.22, 0.04, 0.02), 0, 1.24, -0.86)); const end = x => at(side([[-0.34, 1.32], [-0.31, 1.52], [-0.44, 1.7], [-0.7, 1.72], [-0.92, 1.56], [-0.96, 1.24], [-0.6, 1.2]], 0.11, 0.03), x); add(carriage, paint, end(-1.45), end(1.45), at(box(2.72, 0.05, 0.66, 0.1, 0.02), 0, 1.86, -0.99, 1.18));
  add(carriage, steel, bar(V(-1.45, 1.76, -0.74), V(1.45, 1.76, -0.74), 0.022), bar(V(-1.52, 1.62, -0.58), V(-1.68, 1.8, -0.3), 0.026), bar(V(-1.68, 1.8, -0.3), V(-1.6, 1.86, 0.2), 0.026), at(new T.SphereGeometry(0.05, 14, 10), -1.6, 1.865, 0.22), at(new T.SphereGeometry(0.027, 10, 8), -1.68, 1.8, -0.3));
  add(carriage, brass, at(box(2.5, 0.014, 0.05, 0.01, 0.004), 0, 1.33, -0.33, 1.2));

  // ---- the sheet: comes up in front of the roller and leans back against the plate; "out" is the length that is already above the roller
  const ROWS_ = 18, shape = [[-0.352, 1.38], [-0.354, 1.5], [-0.39, 1.6], [-0.5, 1.72], [-0.66, 1.92], [-0.82, 2.2], [-1.0, 2.62], [-1.2, 3.1], [-1.46, 3.7], [-1.7, 4.3]], line = new T.CatmullRomCurve3(shape.map(([z, y]) => V(0, y, z))), sheetMap = paper(), sheet = new T.Mesh(new T.PlaneGeometry(SHEET, 1, 1, ROWS_), mat('#fffaf0', 0.92, 0, { map: sheetMap, side: T.DoubleSide })); sheet.castShadow = sheet.receiveShadow = true; carriage.add(sheet); const total = line.getLength(); let out = 0;
  function feed(length) { out = Math.min(2.97, Math.max(0, length)); sheet.visible = out > 0.02; if (!sheet.visible) return; const p = sheet.geometry.attributes.position, uv = sheet.geometry.attributes.uv; for (let r = 0; r <= ROWS_; r++) { const s = out * (1 - r / ROWS_), v = line.getPointAt(Math.min(1, s / total)); for (let c = 0; c < 2; c++) { const i = r * 2 + c; p.setXYZ(i, (c - 0.5) * SHEET, v.y, v.z); uv.setY(i, 1 - (out - s) / 2.97); } } p.needsUpdate = uv.needsUpdate = true; sheet.geometry.computeVertexNormals(); sheet.geometry.computeBoundingSphere(); }
  feed(1.05);

  // ---- movement --------------------------------------------------------------------------------------------------
  let blend = 0, shift = 0, shiftAim = 0, turn = 0, turnAim = 0, wind = 0, windAim = 0, busy = false;
  const wake = () => { busy = true; };
  function press(char) { // a letter: its key goes down, its bar flies, the ribbon moves on
    const c = char.toUpperCase(); if (c === ' ') spaceAim = 1; else { const i = id.get(c) ?? (c.charCodeAt(0) * 7) % (keys.length - 2); aim[i] = 1; if (char !== char.toLowerCase()) aim[id.get('Shift')] = 1; const b = (i * 17 + 5) % N; flyAim[b] = 1; } windAim += 0.09; wake();
  }
  // On the desk the carriage moves and the machine stands; while writing the paper stands and the machine moves under it
  const settle = () => { body.position.x = shift * blend; carriage.position.x = -shift * (1 - blend); };
  // near() moves towards an aim; what has arrived at the bottom comes back up by itself
  const near = (x, to, step) => (Math.abs(to - x) < 0.004 ? to : x + (to - x) * step);
  function step(dt) { // → true while something moves
    if (!busy) return false; let more = false; const fast = 1 - Math.exp(-dt * 46), slow = 1 - Math.exp(-dt * 13); let from = 1e9, to = -1;
    for (let i = 0; i < keys.length; i++) if (depth[i] || aim[i]) { depth[i] = near(depth[i], aim[i], fast); if (aim[i] && depth[i] > 0.9) aim[i] = 0; from = Math.min(from, i); to = Math.max(to, i); for (const { g, rest: r, n } of parts) { const p = g.attributes.position.array, dy = -0.07 * depth[i]; for (let k = i * n * 3 + 1, e = (i + 1) * n * 3; k < e; k += 3) p[k] = r[k] + dy; } more = true; }
    if (to >= 0) for (const { g, n } of parts) { const a = g.attributes.position; a.updateRange = { offset: from * n * 3, count: (to - from + 1) * n * 3 }; a.needsUpdate = true; }
    if (spaceDepth || spaceAim) { spaceDepth = near(spaceDepth, spaceAim, fast); if (spaceAim && spaceDepth > 0.9) spaceAim = 0; space.position.y = -0.055 * spaceDepth; more = true; }
    let moved = false; for (let i = 0; i < N; i++) if (fly[i] || flyAim[i]) { fly[i] = near(fly[i], flyAim[i], flyAim[i] ? fast : fast * 0.7); if (flyAim[i] && fly[i] > 0.93) flyAim[i] = 0; placeBar(i); moved = more = true; } if (moved) bars.instanceMatrix.needsUpdate = true;
    if (shift !== shiftAim) { shift = near(shift, shiftAim, Math.min(1, slow * 1.4)); settle(); more = true; } if (turn !== turnAim) { turn = near(turn, turnAim, slow); roller.rotation.x = turn; more = true; } if (wind !== windAim) { wind = near(wind, windAim, slow); spools.forEach(s => { s.rotation.y = -wind; }); more = true; }
    roller.position.set(0, 0, 0); if (turn) { const c = Math.cos(turn), s = Math.sin(turn); roller.position.set(0, P.y - (P.y * c - P.z * s), P.z - (P.y * s + P.z * c)); }
    busy = more; return true;
  }
  return { root, body, carriage, sheet, sheetMap, press, feed, step, get out() { return out; }, get shift() { return shift; }, line() { turnAim -= 0.42; wake(); }, slide(x, now) { shiftAim = x; if (now) { shift = x; settle(); } wake(); }, blend(k) { blend = k; settle(); }, wake, busy: () => busy, materials: { paint, glass, steel } };
}
function label(text) { const c = document.createElement('canvas'); c.width = 512; c.height = 90; const g = c.getContext('2d'); g.font = '700 62px Archivo, Arial, sans-serif'; g.fillStyle = '#e8c98a'; g.textBaseline = 'middle'; g.fillText(text, 6, 47); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
