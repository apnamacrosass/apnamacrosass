// The truck suspension: buildSuspension(THREE, { quality }) → group, pose, parts, studio.
//   s.group                 about 6 units wide (1 unit = 0.5 m), standing on y = 0, centre at the origin; the front of the truck is at −x
//   s.pose(travel, t, up)   travel −1 (wheel hangs) … 0 … 1 (fully pressed); t in seconds lets the wheel roll slowly, leave it out for a wheel that stands;
//                           up: height of the truck above its normal place
//   s.ride(travel, t)       ride height: the same movement, but the tyres stay on the ground and the truck goes down or up. A solid rear axle: nothing steers
//   s.parts                 [{ id, name, line, group, home, away, centre }], an exploded view is group.position.lerpVectors(home, away, k)
//   s.studio(scene, { dark, shadows, background })    light studio, or a dark one with rim light; call it again to change it
//   s.roll(angle), s.travel, s.link (the joints of the last pose), s.lines(on), s.count(), s.mark(id), s.cut(plane or null), s.dispose()
//   VIEWS                   places for the camera that look good: [eye, target, field of view]
import { bake } from './bake.js';
import { LIFT, link, REST as J } from './link.js';
import { arm, rocker, rodLink } from './links.js';
import { Bag } from './shape.js';
import { bumpBody, bumpPad, bypassBottom, bypassTop, COIL, coilBottom, coilTop, slider, springs } from './shocks.js';
import { skins } from './skin.js';
import { studio } from './studio.js';
import { axle, caliper, frame, links, M, panels, shaft } from './truck.js';
import { disc, rim, tyre } from './wheel.js';

export const VIEWS = { left: [[-6.4, 3.6, 7.4], [-0.35, 1.95, 0.6], 34], right: [[7.2, 3.0, 7.0], [0, 1.9, 0.5], 34], close: [[-3.3, 3.0, 5.0], [-0.55, 2.6, 1.4], 36], wheel: [[3.6, 1.5, 5.4], [0.6, 1.45, 1.6], 36] };
const HUB = 0.66; // the middle of the tyre stands this far outside the linkage
const PARTS = [
  ['tyre', 'Tyre', 'Grips the ground. The air inside is the first spring of the truck.', [0.5, 0, 3.3]],
  ['wheel', 'Wheel with clamping ring', 'The bolted ring clamps the tyre, so it stays on the wheel even with little air.', [0.5, 0, 2.35]],
  ['brake', 'Brake disc and caliper', 'The caliper presses pads against the turning disc and slows the wheel.', [0.5, 0, 1.5]],
  ['arm', 'Trailing arm', 'Holds the wheel. It turns about the bolt at its front end when the wheel goes up and down.', [-0.2, -0.75, 0.9]],
  ['pushrod', 'Push rod', 'Carries the movement of the arm up to the rocker. It never changes its length.', [1.35, 0.35, 0.75]],
  ['rocker', 'Rocker', 'Turns on its bearing: the push rod lifts the long end, the short end presses the shocks.', [0.35, 1.45, 0.75]],
  ['springs', 'Coil springs', 'Carry the weight of the truck and push the wheel back down after a bump.', [-1.75, 0.35, 0.95]],
  ['damper', 'Shock absorber', 'Oil flows through small holes in its piston. That turns the bouncing into heat.', [-1.05, 0.55, 0.45]],
  ['bypass', 'Bypass shock', 'A second damper. Outer tubes let oil pass at normal height, near the ends it gets much stiffer.', [0.2, 0.8, 1.75]],
  ['bump', 'Bump stop', 'A short soft stop. It catches the arm at the very end of the travel.', [0.95, 0.95, -0.1]],
  ['axle', 'Axle and differential', 'Brings the power to both wheels and lets them turn at different speeds in a curve.', [0.55, -0.55, -0.4]],
  ['links', 'Upper links', 'Stop the axle from twisting when the truck speeds up or brakes.', [-0.5, -0.35, -0.2]],
  ['shaft', 'Drive shaft', 'Turns with the gearbox. Two joints let it follow the moving axle.', [-1.0, -0.6, -0.3]],
  ['frame', 'Tube frame', 'Welded steel tubes in triangles: stiff, light, and everything is bolted to them.', [-0.5, 1.1, -0.9]],
  ['panels', 'Panels and tank', 'Sheet metal keeps stones and mud away. The box above the axle is the fuel tank.', [0.1, 2.2, -1.3]],
  ['other', 'The other side', 'The same parts again as a mirror picture, for the second wheel.', [0, 0.2, -3.6]],
];

export function buildSuspension(T, { quality = 'high' } = {}) {
  const fine = quality !== 'low', skin = skins(T, fine), base = skin.make(), ink = new T.LineBasicMaterial({ color: '#15151a', transparent: true, opacity: 0.5 }), group = new T.Group(), root = new T.Group(); root.position.z = -M; group.add(root);
  const parts = PARTS.map(([id, name, line, away]) => { const g = new T.Group(); g.name = id; root.add(g); return { id, name, line, group: g, home: new T.Vector3(), away: new T.Vector3(...away), centre: new T.Vector3(), meshes: [] }; }), of = Object.fromEntries(parts.map(p => [p.id, p])), geometries = [], near = [], pens = []; let triangles = 0;
  // One rigid piece: draw() fills a bag, the mesh turns about origin
  const piece = (part, draw, origin = [0, 0, 0], twin = true) => {
    const holder = new T.Group(); holder.position.set(...origin); of[part].group.add(holder); const b = new Bag(T, fine, origin); draw(b); add(holder, b.geometry(), part, fine && b.E.length ? b.lines() : null, twin); triangles += b.triangles; return holder;
  };
  function add(holder, geometry, part, lines, twin) {
    const m = new T.Mesh(geometry, base); m.castShadow = m.receiveShadow = true; m.userData.part = part; holder.add(m); of[part].meshes.push(m); geometries.push(geometry); if (twin) near.push([holder, m]);
    if (lines) { const l = new T.LineSegments(lines, ink); l.raycast = () => {}; holder.add(l); geometries.push(lines); pens.push(l); }
  }
  const W = [...J.W, HUB], shock = (part, draw, at) => { const h = new T.Group(); h.position.set(...at, 0); of[part].group.add(h); const b = new Bag(T, fine); draw(b); add(h, b.geometry(), part, fine ? b.lines() : null, true); triangles += b.triangles; return h; };
  const local = draw => b => b.put({ x: W[0], y: W[1], z: W[2] }, () => draw(b));
  const m = {
    tyre: piece('tyre', local(tyre), W), rim: piece('wheel', local(rim), W), disc: piece('brake', local(disc), W), caliper: piece('brake', caliper, [...J.W, 0]),
    arm: piece('arm', arm, [...J.P, 0]), push: piece('pushrod', b => rodLink(b, J.A, J.R), [...J.A, 0]), rocker: piece('rocker', rocker, [...J.H, 0]),
    coilTop: shock('damper', coilTop, J.c), coilBottom: shock('damper', coilBottom, J.C), slider: shock('springs', slider, J.C), spring: new T.Group(),
    bypassTop: shock('bypass', bypassTop, J.b), bypassBottom: shock('bypass', bypassBottom, J.B), bumpPad: piece('bump', bumpPad), bump: piece('bump', bumpBody),
    axle: piece('axle', axle, [...J.W, 0], false), links: piece('links', links, [...J.U, 0], false), shaft: piece('shaft', shaft, [...J.D, 0], false), frame: piece('frame', frame), panels: piece('panels', panels),
  };
  const wire = springs(T, fine); m.spring.position.set(...J.C, 0); of.springs.group.add(m.spring); add(m.spring, wire.geometry, 'springs', null, true); triangles += wire.geometry.index.count / 3;
  // the other side: the same shapes, mirrored about the middle of the truck, moving with the near side
  const twin = new T.Group(); twin.scale.z = -1; twin.position.z = 2 * M; of.other.group.add(twin); for (const [holder, mesh] of near) { const h = new T.Object3D(); h.matrix = holder.matrix; h.matrixAutoUpdate = false; const c = new T.Mesh(mesh.geometry, base); c.castShadow = c.receiveShadow = true; c.userData.part = 'other'; h.add(c); twin.add(h); of.other.meshes.push(c); triangles += mesh.geometry.index.count / 3; }

  const s = { group, parts, triangles, travel: 0, angle: 0, up: 0, open: null, link: null, contact: null };
  s.roll = a => { s.angle = a; for (const h of [m.tyre, m.rim, m.disc]) h.rotation.z = a; };
  s.pose = (travel, t, up = 0) => {
    root.position.y = s.up = up;
    const k = link(Math.max(-1, Math.min(1, travel))); s.travel = k.travel; s.link = k; const aim = (h, from, to) => { h.position.set(from[0], from[1], h.position.z); h.rotation.z = Math.atan2(to[1] - from[1], to[0] - from[0]) - Math.PI / 2; };
    m.arm.rotation.z = k.arm; m.rocker.rotation.z = k.rocker; for (const h of [m.tyre, m.rim, m.disc, m.caliper, m.axle]) h.position.set(k.W[0], k.W[1], h.position.z); m.axle.rotation.z = m.caliper.rotation.z = k.axle;
    m.push.position.set(k.A[0], k.A[1], 0); m.push.rotation.z = Math.atan2(k.R[1] - k.A[1], k.R[0] - k.A[0]) - Math.atan2(J.R[1] - J.A[1], J.R[0] - J.A[0]); m.links.rotation.z = Math.atan2(k.u[1] - k.U[1], k.u[0] - k.U[0]) - Math.atan2(J.u[1] - J.U[1], J.u[0] - J.U[0]); m.shaft.rotation.z = Math.atan2(k.d[1] - k.D[1], k.d[0] - k.D[0]) - Math.atan2(J.d[1] - J.D[1], J.d[0] - J.D[0]);
    for (const h of [m.coilBottom, m.slider, m.spring]) aim(h, k.C, k.c); aim(m.coilTop, k.c, k.c); m.coilTop.rotation.z = m.coilBottom.rotation.z; aim(m.bypassBottom, k.B, k.b); m.bypassTop.position.set(k.b[0], k.b[1], 0); m.bypassTop.rotation.z = m.bypassBottom.rotation.z;
    const y = wire.shape(k.coil - COIL.top - COIL.seat), a = m.slider.rotation.z; m.slider.position.set(k.C[0] - Math.sin(a) * y, k.C[1] + Math.cos(a) * y, 0);
    m.bumpPad.position.y = Math.max(0, J.P[1] + (0.05 - J.P[0]) * Math.sin(k.arm) + 0.15 * Math.cos(k.arm) - 1.62); if (t !== undefined) s.roll(t * 0.9); return k;
  };
  s.ride = (travel, t) => s.pose(travel, t, -Math.max(-1, Math.min(1, travel)) * LIFT);
  s.pose(0); group.updateMatrixWorld(true); const box = new T.Box3().setFromObject(group), meshes = parts.flatMap(p => p.meshes); s.contact = bake(T, meshes, box, fine); s.box = box;
  for (const p of parts) { const b = new T.Box3(); p.meshes.forEach(q => b.expandByObject(q)); b.getCenter(p.centre); }
  s.studio = (scene, o) => { s.scene = scene; const st = studio(T, scene, s, o); ink.color.set(st.dark ? '#000004' : '#15151a'); return st; };
  s.lines = on => { ink.visible = on; };
  s.count = () => ({ triangles: s.triangles, pieces: meshes.length, lines: pens.length });
  // a second and a third look of the same material: marked part, opened solid
  let look = {}, marked = null, soft = 1; const pick = (glow, cut) => (glow || cut ? (look[`${glow}${!!cut}`] ??= skin.make({ glow, cut })) : base), dress = () => { ink.clippingPlanes = s.open ? [s.open] : null; skin.shared.baked.value = s.open ? soft * 0.45 : soft; parts.forEach(p => p.meshes.forEach(q => { q.material = pick(p.id === marked ? '#35a7ff' : null, s.open); })); };
  s.mark = id => { if (id !== marked) { marked = id; dress(); } }; // the plane is kept and may be moved; everything on its far side disappears
  s.cut = plane => { if (plane !== s.open) { if (plane && s.open) for (const k in look) if (k.endsWith('true')) { look[k].dispose(); delete look[k]; } s.open = plane; dress(); } }; s.baked = v => { soft = v; dress(); };
  s.dispose = () => { s.scene?.userData.studio?.dispose(); geometries.forEach(g => g.dispose()); s.contact.shadow.dispose(); ink.dispose(); skin.dispose(); group.removeFromParent?.(); look = {}; };
  return s;
}
