// What stands on the stage besides the boards: the ground, the ring of discs and the edge of the bench.
// The ground is always the plain colour of the page. Only soft shadows lie on it.
import { colour } from '../kit.js';
import { Heap, lathe, disc, solid } from './geo.js';
const T = window.THREE, PI = Math.PI;
const STEP = 8;                                                                          // eight discs in a ring
export const RING = 196, DISC = 66, TOP = 9;                                             // radius of the ring, radius of a disc, height of a disc

const flat = () => new T.MeshBasicMaterial({ toneMapped: false }), page = name => new T.Color(colour(name)).convertSRGBToLinear();     // comes out exactly as the colour of the page
// A surface that nobody sees: it only takes the shadows. On black there is nothing to darken.
function shadows(stage, geometry, y) { const m = new T.Mesh(geometry.rotateX(-PI / 2), new T.ShadowMaterial({ transparent: true, depthWrite: false })); m.position.y = y; m.receiveShadow = true; m.renderOrder = -4; stage.onTheme(() => { m.material.opacity = +colour('--bl-dark'); m.visible = m.material.opacity > 0; }); return m; }
export const ground = stage => shadows(stage, new T.PlaneGeometry(420, 420), 0);

// One disc: a turned foot, a metal ring and fine marks like on a dial
function discBody(dark) {
  const h = new Heap(), side = [colour('--bl-disc'), dark ? 0.35 : 0, 0.42], ring = [colour('--bl-ring'), 1, 0.3], mark = [colour('--bl-mark'), 0, 0.6];
  h.add(lathe([[DISC - 3, 0], [DISC - 1, 0.6], [DISC - 1, 3], [DISC, 3.6], [DISC, TOP - 1.2], [DISC - 1.2, TOP], [DISC - 2.4, TOP]], 72), side); h.add(lathe([[DISC - 2.4, TOP], [DISC - 2.4, TOP + 0.35], [DISC - 4, TOP + 0.35], [DISC - 4, TOP]], 72), ring);
  for (let i = 0; i < 72; i++) { const a = i * PI / 36, long = i % 18 === 0 ? 5 : i % 6 === 0 ? 3.4 : 1.9, r = DISC - 5.2 - long / 2, g = new T.PlaneGeometry(i % 18 === 0 ? 0.8 : 0.42, long).rotateX(-PI / 2); h.add(g, i % 18 === 0 ? ring : mark, Math.sin(a) * r, TOP + 0.05, Math.cos(a) * r, 0, a); }
  return h.geometry();
}
// The soft dark spot under a board that stands farther away
const blot = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.shadowColor = '#000'; g.shadowBlur = 8; g.shadowOffsetX = 300; g.fillStyle = '#000'; for (let i = 0; i < 2; i++) g.fillRect(28 - 300, 28, 72, 72); return new T.CanvasTexture(c); };
export function ring(stage) {
  const all = new T.Group(), group = new T.Group(), spots = [], shade = new T.MeshBasicMaterial({ map: blot(), transparent: true, depthWrite: false }), plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2), many = (g, m) => { const q = new T.InstancedMesh(g, m, STEP); q.frustumCulled = false; group.add(q); return q; };
  const bodies = many(new T.BufferGeometry(), solid()), faces = many(disc(DISC - 4, 64), flat()), places = []; group.position.set(0, 0, -RING);
  for (let i = 0; i < STEP; i++) { const a = i * 2 * PI / STEP, seat = new T.Group(), s = new T.Mesh(plane, shade); seat.position.set(Math.sin(a) * RING, 0, Math.cos(a) * RING); seat.rotation.y = a; s.position.y = TOP + 0.12; s.renderOrder = -1; seat.add(s); seat.userData.shadow = s; group.add(seat); spots.push(seat); places.push([new T.Matrix4().makeRotationY(a).setPosition(seat.position), new T.Matrix4().makeTranslation(seat.position.x, TOP, seat.position.z)]); }
  // all discs, or one alone with what stands on it
  const only = i => { places.forEach((_, k) => { const [b, f] = places[(k + (i ?? 0)) % STEP]; bodies.setMatrixAt(k, b); faces.setMatrixAt(k, f); spots[k].visible = i === null || k === i; }); for (const m of [bodies, faces]) { m.count = i === null ? STEP : 1; m.instanceMatrix.needsUpdate = true; } }; only(null);
  all.add(group, shadows(stage, new T.CircleGeometry(DISC - 4, 64), TOP + 0.1));                       // the ring turns, the shadow of the front board stays in front
  stage.onTheme(dark => { bodies.geometry.dispose(); bodies.geometry = discBody(dark); faces.material.color.copy(page('--bg')); shade.opacity = +colour('--bl-dark') * 0.9; }); return { all, group, spots, only, get full() { return bodies.count > 1; } };
}

// The edge of the bench for wiring: one thin line with the marks of a ruler, ten millimetres apart
export function edge(stage, w, d) {
  const h = new Heap(), bar = (a, b, x, z) => h.add(new T.PlaneGeometry(a, b).rotateX(-PI / 2), '#ffffff', x, 0.02, z), W = w / 2, D = d / 2;
  for (const s of [-1, 1]) { bar(w, 0.5, 0, s * D); bar(0.5, d, s * W, 0); for (let i = 1; i < w / 10; i++) bar(0.36, i % 5 ? 2 : 4, i * 10 - W, s * (D - (i % 5 ? 1 : 2))); for (let i = 1; i < d / 10; i++) bar(i % 5 ? 2 : 4, 0.36, s * (W - (i % 5 ? 1 : 2)), i * 10 - D); }
  const m = new T.Mesh(h.geometry(), flat()), paint = () => m.material.color.copy(page('--bl-edge')); m.renderOrder = -5; stage.onTheme(paint); m.userData.gone = () => { stage.themed.delete(paint); m.geometry.dispose(); m.material.dispose(); }; return m;
}
