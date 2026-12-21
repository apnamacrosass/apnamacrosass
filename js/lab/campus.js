// The green-energy AI campus: procedural models of every major system, plus animated flows.
import { Mat, box, cyl, tag } from './scene.js';
const T = window.THREE;

const M = {
  ground: Mat(0x2c4a3a, { roughness: 0.95, metalness: 0 }),
  pad: Mat(0x2a3035, { roughness: 0.9, metalness: 0 }),
  gravel: Mat(0x3a4046, { roughness: 1, metalness: 0 }),
  steel: Mat(0xa7b0b8, { metalness: 0.75, roughness: 0.35 }),
  galv: Mat(0x8d969e, { metalness: 0.6, roughness: 0.45 }),
  white: Mat(0xe8ecef, { metalness: 0.1, roughness: 0.5 }),
  dark: Mat(0x23282d, { metalness: 0.35, roughness: 0.55 }),
  rack: Mat(0x15191c, { metalness: 0.5, roughness: 0.45 }),
  panel: Mat(0x14274a, { metalness: 0.6, roughness: 0.18, envMapIntensity: 1.4 }),
  cabinet: Mat(0xc9ced2, { metalness: 0.35, roughness: 0.45 }),
  green: Mat(0x2f7d4f, { metalness: 0.2, roughness: 0.5 }),
  copper: Mat(0xc9824a, { metalness: 0.85, roughness: 0.3 }),
  blue: Mat(0x2f7fd8, { metalness: 0.3, roughness: 0.4 }),
  red: Mat(0xd94a3d, { metalness: 0.3, roughness: 0.4 }),
  orange: Mat(0xf29d38, { metalness: 0.2, roughness: 0.5 }),
  glass: Mat(0x9fb4c0, { metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.18, depthWrite: false }),
  wall: Mat(0xb8c0c6, { metalness: 0.15, roughness: 0.7, transparent: true, opacity: 1 }),
  roof: Mat(0x5b646b, { metalness: 0.3, roughness: 0.7, transparent: true, opacity: 1 }),
  insul: Mat(0x2e3b44, { metalness: 0.2, roughness: 0.8 })
};
const glow = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });

export function buildCampus(stage) {
  const scene = new T.Scene();
  // Daylight sky: deep blue overhead fading to a pale horizon.
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
  const sg2 = sky.getContext('2d'), grad = sg2.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0b3a8f'); grad.addColorStop(0.55, '#2f6fc4'); grad.addColorStop(1, '#8fc1ee');
  sg2.fillStyle = grad; sg2.fillRect(0, 0, 4, 256);
  const skyTex = new T.CanvasTexture(sky); skyTex.encoding = T.sRGBEncoding;
  scene.background = skyTex;
  scene.fog = new T.Fog(0x6d9fd8, 150, 300);
  const hemi = new T.HemisphereLight(0xcfe8ff, 0x1a1f22, 0.55); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff1dc, 2.1);
  sun.position.set(-30, 60, 40); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 60, bottom: -60, near: 1, far: 200 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const root = new T.Group(); scene.add(root);
  let stageMark = 0; const mark = n => { for (let i = stageMark; i < root.children.length; i++) root.children[i].userData.bstage = n; stageMark = root.children.length; };
  const ground = new T.Mesh(new T.PlaneGeometry(240, 180), M.ground);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const grid = new T.GridHelper(240, 60, 0x9fd0b4, 0x9fd0b4); grid.material.transparent = true; grid.material.opacity = 0.12; grid.position.y = 0.01; scene.add(grid);
  const spin = [];       // rotating parts: {o, axis, k}
  const leds = [];       // rack status LEDs

  // ---------- Solar field ----------
  const field = tag(new T.Group(), 'solar-panel');
  const rows = [-22, -17.5, -13, -8.5, -4, 0.5], perRow = 16, n = rows.length * perRow;
  const panelGeo = new T.BoxGeometry(1.9, 0.05, 1.05);
  const panels = new T.InstancedMesh(panelGeo, M.panel, n);
  const frameM = new T.InstancedMesh(new T.BoxGeometry(1.95, 0.04, 1.1), M.steel, n);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), s1 = new T.Vector3(1, 1, 1), e = new T.Euler(-0.42, 0, 0);
  q.setFromEuler(e);
  let k = 0;
  for (const z of rows) for (let i = 0; i < perRow; i++) {
    const p = new T.Vector3(-43 + i * 2.0, 1.35, z);
    panels.setMatrixAt(k, m4.compose(p, q, s1));
    frameM.setMatrixAt(k, m4.compose(p.clone().add(new T.Vector3(0, -0.04, 0)), q, s1)); k++;
  }
  panels.castShadow = panels.receiveShadow = true; frameM.castShadow = true;
  field.add(panels, frameM);
  // Cell grid lines drawn as a thin texture-free overlay: one line set per row
  const cellLines = new T.Group();
  for (const z of rows) {
    const g = new T.BufferGeometry(), pts = [];
    for (let i = 0; i < perRow; i++) for (let c = 1; c < 6; c++) {
      const x = -43 + i * 2.0 - 0.95 + c * (1.9 / 6);
      pts.push(x, 0, -0.52, x, 0, 0.52);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    const ls = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x3d5f9a, transparent: true, opacity: 0.6 }));
    ls.position.set(0, 1.385, z); ls.rotation.x = -0.42; cellLines.add(ls);
  }
  field.add(tag(cellLines, 'solar-cell'));
  const mounts = tag(new T.Group(), 'mount');
  const postGeo = new T.BoxGeometry(0.12, 1.3, 0.12);
  const posts = new T.InstancedMesh(postGeo, M.galv, rows.length * 9); k = 0;
  for (const z of rows) { for (let i = 0; i < 9; i++) posts.setMatrixAt(k++, m4.makeTranslation(-43.8 + i * 3.95, 0.65, z)); mounts.add(box(32.2, 0.1, 0.12, M.galv, -28, 1.25, z)); }
  posts.castShadow = true; mounts.add(posts);
  root.add(field, mounts);
  // Inverters and collector
  const inverters = tag(new T.Group(), 'solar-inverter');
  for (const z of [-19, -10, -1]) {
    const c = new T.Group();
    c.add(box(1.4, 2.0, 0.9, M.cabinet, 0, 1.0, 0), box(1.2, 0.5, 0.05, M.dark, 0, 1.4, 0.46), box(0.25, 0.1, 0.02, glow(0x39e58c), 0.4, 1.75, 0.47));
    for (let f = 0; f < 6; f++) c.add(box(0.02, 1.4, 0.7, M.steel, -0.72 - 0.0, 1.0, -0.3 + f * 0.0));
    c.position.set(-8.5, 0, z); inverters.add(c);
  }
  root.add(inverters);
  const collector = tag(new T.Group(), 'collector');
  collector.add(box(2.4, 2.2, 1.2, M.cabinet, 0, 1.1, 0), box(2.2, 0.15, 0.05, glow(0xf5c542), 0, 2.0, 0.61));
  collector.position.set(-4, 0, 6); root.add(collector);
  mark(1);

  // ---------- Wind turbines ----------
  const turbines = tag(new T.Group(), 'wind-turbine');
  for (const [x, z, ph] of [[-46, 28, 0], [-32, 36, 1.3], [-18, 30, 2.4]]) {
    const t = new T.Group(); t.position.set(x, 0, z);
    t.add(tag(cyl(0.45, 0.9, 22, M.white, 24, 0, 11, 0), 'tower'));
    t.add(cyl(1.6, 1.6, 0.4, M.pad, 24, 0, 0.2, 0));
    const nac = tag(new T.Group(), 'nacelle'); nac.position.set(0, 22.4, 0);
    nac.add(box(1.3, 1.3, 3.6, M.white, 0, 0, -0.6));
    nac.add(tag(cyl(0.5, 0.5, 1.4, M.steel, 16, 0, 0, -0.9), 'generator'));
    nac.children[1].rotation.x = Math.PI / 2;
    const rotor = tag(new T.Group(), 'blade'); rotor.position.set(0, 0, 1.4);
    const hub = new T.Mesh(new T.SphereGeometry(0.55, 16, 12), M.white); hub.scale.z = 1.4; rotor.add(hub);
    for (let b = 0; b < 3; b++) {
      const arm = new T.Group(); arm.rotation.z = b * (Math.PI * 2 / 3);
      const blade = new T.Mesh(new T.BoxGeometry(0.55, 9.5, 0.14), M.white); blade.position.y = 5.1; blade.castShadow = true;
      blade.geometry.translate(0, 0, 0); arm.add(blade);
      const tip = new T.Mesh(new T.ConeGeometry(0.28, 1.2, 8), M.white); tip.position.y = 10.4; arm.add(tip);
      rotor.add(arm);
    }
    rotor.rotation.z = ph; nac.add(rotor); spin.push({ o: rotor, axis: 'z', k: 1 });
    t.add(nac); turbines.add(t);
  }
  root.add(turbines);
  mark(2);

  // ---------- Substation ----------
  const fence = new T.Group();
  const fenceM = new T.MeshStandardMaterial({ color: 0x7d868d, metalness: 0.6, roughness: 0.5, transparent: true, opacity: 0.35 });
  fence.add(box(14, 2.2, 0.05, fenceM, 6, 1.1, -9), box(14, 2.2, 0.05, fenceM, 6, 1.1, 11), box(0.05, 2.2, 20, fenceM, -1, 1.1, 1), box(0.05, 2.2, 20, fenceM, 13, 1.1, 1));
  root.add(fence, box(14, 0.06, 20, M.gravel, 6, 0.03, 1));
  const tx = tag(new T.Group(), 'transformer');
  for (const z of [-4.5, 2]) {
    const t = new T.Group(); t.position.set(3, 0, z);
    t.add(box(3, 2.6, 2.2, M.green, 0, 1.5, 0), box(3.2, 0.3, 2.4, M.dark, 0, 0.15, 0));
    for (let f = 0; f < 9; f++) { t.add(box(0.06, 2.0, 0.8, M.green, -1.2 + f * 0.3, 1.4, 1.5)); t.add(box(0.06, 2.0, 0.8, M.green, -1.2 + f * 0.3, 1.4, -1.5)); }
    for (let b = 0; b < 3; b++) { t.add(cyl(0.12, 0.18, 1.1, Mat(0x8a5a3a, { roughness: 0.3 }), 12, -0.8 + b * 0.8, 3.35, -0.4)); t.add(cyl(0.08, 0.12, 0.8, M.white, 12, -0.8 + b * 0.6, 3.2, 0.5)); }
    tx.add(t);
  }
  root.add(tx);
  const sg = tag(new T.Group(), 'switchgear');
  const breakers = tag(new T.Group(), 'breaker');
  for (let i = 0; i < 7; i++) {
    const z = -5 + i * 1.3;
    sg.add(box(1.2, 2.4, 1.25, M.cabinet, 9.5, 1.2, z));
    const br = new T.Group(); br.position.set(8.88, 0, z);
    br.add(box(0.04, 0.6, 0.8, M.dark, 0, 1.0, 0), box(0.05, 0.12, 0.12, glow(i === 3 ? 0xff5d5d : 0x39e58c), 0, 1.9, 0.3), box(0.04, 0.3, 0.5, Mat(0x101315), 0, 1.6, -0.1));
    breakers.add(br);
  }
  root.add(sg, breakers);
  const ems = tag(new T.Group(), 'ems');
  ems.add(box(3.2, 2.6, 3, M.white, 0, 1.3, 0), box(3.4, 0.2, 3.2, M.dark, 0, 2.7, 0), box(1.6, 0.8, 0.05, glow(0x39e58c), 0, 1.6, 1.52), cyl(0.04, 0.04, 2, M.steel, 8, 1.2, 3.7, 0));
  ems.position.set(9.5, 0, 7.5); root.add(ems);
  // Grid pylons and line
  const gridG = tag(new T.Group(), 'grid');
  const pylonPts = [];
  for (const z of [-14, -40]) {
    const p = new T.Group(); p.position.set(5, 0, z);
    for (const [x, zz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = box(0.15, 16, 0.15, M.galv, x * 0.6, 8, zz * 0.6); leg.rotation.z = -x * 0.03; leg.rotation.x = zz * 0.03; p.add(leg); }
    p.add(box(6, 0.2, 0.2, M.galv, 0, 14, 0), box(4.5, 0.2, 0.2, M.galv, 0, 11, 0));
    gridG.add(p); pylonPts.push(z);
  }
  for (const [x, y] of [[-2.8, 13.7], [0, 13.7], [2.8, 13.7]]) {
    const curve = new T.QuadraticBezierCurve3(new T.Vector3(5 + x, y, -14), new T.Vector3(5 + x, y - 1.6, -27), new T.Vector3(5 + x, y, -40));
    gridG.add(new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(24)), new T.LineBasicMaterial({ color: 0x9aa3ab })));
  }
  root.add(gridG);
  mark(3);

  // ---------- Battery storage ----------
  const bess = tag(new T.Group(), 'bess');
  const bms = tag(new T.Group(), 'bms');
  const socLights = [];
  for (let i = 0; i < 3; i++) {
    const c = new T.Group(); c.position.set(3 + i * 4.2, 0, 23);
    c.add(box(3.4, 2.6, 6.2, M.white, 0, 1.3, 0));
    for (let r = 0; r < 10; r++) c.add(box(3.42, 0.05, 0.04, M.steel, 0, 0.3 + r * 0.24, 3.1));
    c.add(box(1.4, 0.5, 0.2, M.dark, 0, 2.75, -1.5));
    const l = box(0.6, 0.12, 0.02, glow(0x39e58c), 0, 2.1, 3.12); c.add(l); socLights.push(l);
    bess.add(c);
    const b = box(0.8, 1.2, 0.3, M.cabinet, 0, 0.9, 3.25); b.position.x += c.position.x; b.position.z += c.position.z; bms.add(b);
  }
  const pcs = tag(new T.Group(), 'pcs');
  pcs.add(box(2.2, 2.4, 1.4, M.cabinet, 0, 1.2, 0), box(1.6, 0.3, 0.05, glow(0xb388ff), 0, 1.8, 0.71), box(2.4, 0.4, 1.6, M.dark, 0, 2.6, 0));
  pcs.position.set(16, 0, 22); root.add(bess, bms, pcs, box(18, 0.06, 9, M.pad, 9, 0.03, 23));
  mark(4);

  // ---------- Data-center building ----------
  const B = { x0: 22, x1: 50, z0: -14, z1: 14, h: 6 };
  const bw = (B.x1 - B.x0), bd = (B.z1 - B.z0), cx = (B.x0 + B.x1) / 2;
  root.add(box(bw + 1, 0.3, bd + 1, M.pad, cx, 0.15, 0));
  const building = tag(new T.Group(), 'building');
  const walls = [
    box(bw, B.h, 0.3, M.wall, cx, B.h / 2, B.z0), box(bw, B.h, 0.3, M.wall, cx, B.h / 2, B.z1),
    box(0.3, B.h, bd, M.wall, B.x0, B.h / 2, 0), box(0.3, B.h, bd, M.wall, B.x1, B.h / 2, 0)
  ];
  const roof = box(bw + 0.6, 0.35, bd + 0.6, M.roof, cx, B.h + 0.15, 0);
  building.add(...walls, roof);
  for (let i = 0; i < 6; i++) building.add(box(3.2, 1.2, 0.05, glow(0x16352a), B.x0 + 3 + i * 4.6, 3.6, B.z1 + 0.17));
  root.add(building);
  const floorIn = box(bw - 0.4, 0.05, bd - 0.4, Mat(0x30363b, { roughness: 0.8 }), cx, 0.33, 0); root.add(floorIn);
  mark(5);

  // Racks: two rows, hot aisle between them
  const racks = new T.Group(), rackList = [];
  const rackRows = [{ z: -1.65, face: -1 }, { z: 1.65, face: 1 }];
  const sensors = tag(new T.Group(), 'sensor');
  for (const row of rackRows) for (let i = 0; i < 8; i++) {
    const x = 26.6 + i * 0.86;
    const r = tag(new T.Group(), 'rack'); r.position.set(x, 0.35, row.z);
    r.add(box(0.8, 2.3, 1.2, M.rack, 0, 1.15, 0));
    const door = box(0.78, 2.2, 0.03, Mat(0x0b0d0f, { metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.55 }), 0, 1.15, row.face * 0.61);
    r.add(door);
    const srv = tag(new T.Group(), 'gpu-server');
    for (let u = 0; u < 4; u++) {
      const y = 0.35 + u * 0.38;
      srv.add(box(0.72, 0.33, 1.1, Mat(0x2a3036, { metalness: 0.6, roughness: 0.35 }), 0, y, 0));
      const led = box(0.5, 0.03, 0.01, glow(0x39e58c), 0, y + 0.1, row.face * 0.56); srv.add(led); leds.push(led);
    }
    r.add(srv);
    r.add(tag(box(0.72, 0.08, 1.05, Mat(0x1b2a3a, { metalness: 0.5 }), 0, 1.98, 0), 'eth-switch'));
    r.add(tag(box(0.72, 0.06, 0.15, M.dark, 0, 2.1, row.face * 0.5), 'patch-panel'));
    r.add(tag(box(0.06, 2.0, 0.08, Mat(0x111111), 0.33, 1.1, -row.face * 0.55), 'rpdu'));
    const sens = box(0.08, 0.05, 0.03, glow(0x6fd3ff), -0.3, 2.15, row.face * 0.63); sens.position.add(r.position); sensors.add(sens);
    racks.add(r); rackList.push(r);
  }
  // Hot aisle containment roof (glows warmer with temperature)
  const hotM = new T.MeshStandardMaterial({ color: 0x40464c, transparent: true, opacity: 0.45, emissive: 0x000000, metalness: 0.2 });
  root.add(racks, sensors, box(6.9, 0.04, 2.1, hotM, 29.6, 2.72, 0));
  // InfiniBand spine racks
  const spine = tag(new T.Group(), 'ib-switch');
  for (const z of [-1.65, 1.65]) {
    const r = new T.Group(); r.position.set(34.2, 0.35, z);
    r.add(box(0.8, 2.3, 1.2, Mat(0x101820, { metalness: 0.5 }), 0, 1.15, 0));
    for (let u = 0; u < 10; u++) { r.add(box(0.72, 0.12, 1.1, Mat(0x1d2a3a), 0, 0.3 + u * 0.18, 0)); const led = box(0.6, 0.02, 0.01, glow(0x6fd3ff), 0, 0.33 + u * 0.18, (z > 0 ? 1 : -1) * 0.56); r.add(led); }
    spine.add(r);
  }
  root.add(spine);
  // Fibre trays (yellow) over both rows
  const fiber = tag(new T.Group(), 'fiber');
  for (const z of [-1.65, 1.65]) fiber.add(box(8.4, 0.08, 0.35, M.orange, 30.1, 3.0, z));
  fiber.add(box(0.35, 0.08, 3.6, M.orange, 34.4, 3.0, 0), box(15.6, 0.08, 0.3, M.orange, 42.2, 3.0, 10.5), box(0.3, 0.08, 12.2, M.orange, 34.4, 3.0, 4.5));
  root.add(fiber);
  mark(6);
  // UPS room
  const upsRoom = new T.Group();
  upsRoom.add(box(0.15, 3.2, 9, M.wall, 39.5, 1.9, -9.4));
  const ups = tag(new T.Group(), 'ups'), upsBat = tag(new T.Group(), 'ups-battery');
  for (let i = 0; i < 4; i++) {
    const u = new T.Group(); u.position.set(41.5 + i * 1.6, 0.35, -12.4);
    u.add(box(1.3, 2.0, 0.9, M.cabinet, 0, 1.0, 0), box(0.5, 0.3, 0.02, glow(0x39e58c), 0, 1.6, 0.46));
    ups.add(u);
    const bt = new T.Group(); bt.position.set(41.5 + i * 1.6, 0.35, -7.6);
    bt.add(box(1.3, 2.0, 0.7, M.dark, 0, 1.0, 0));
    for (let s = 0; s < 5; s++) bt.add(box(1.2, 0.28, 0.02, Mat(0x3a4148), 0, 0.3 + s * 0.36, 0.36));
    upsBat.add(bt);
  }
  root.add(upsRoom, ups, upsBat);
  mark(7);
  // CDUs at the end of each row and overhead pipes
  const cdu = tag(new T.Group(), 'cdu');
  for (const z of [-1.65, 1.65]) { const c = new T.Group(); c.position.set(25.3, 0.35, z); c.add(box(1.0, 2.1, 1.2, M.cabinet, 0, 1.05, 0), box(0.4, 0.25, 0.02, glow(0x4fc3f7), 0, 1.6, z > 0 ? 0.61 : -0.61)); cdu.add(c); }
  root.add(cdu);
  const pipes = tag(new T.Group(), 'pipes');
  const pipeRun = (pts, m, r = 0.12) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', 0.02); const t = new T.Mesh(new T.TubeGeometry(c, 64, r, 8, false), m); t.castShadow = true; pipes.add(t); return c; };
  pipeRun([[25.3, 2.4, -1.2], [25.3, 3.5, -1.2], [30, 3.5, -0.4], [36, 3.5, -0.4], [50.5, 3.5, -0.4], [54, 3.5, -10], [56, 1.2, -12]], M.blue);
  pipeRun([[25.3, 2.4, 1.2], [25.3, 3.8, 1.2], [30, 3.8, 0.4], [36, 3.8, 0.4], [50.5, 3.8, 0.4], [55, 3.8, -6.5], [60, 1.2, -9]], M.red);
  for (const z of [-1.65, 1.65]) for (let i = 0; i < 8; i++) {
    const x = 26.6 + i * 0.86;
    pipeRun([[x, 2.7, z * 0.75], [x, 3.4, z * 0.4]], z < 0 ? M.blue : M.red, 0.04);
  }
  root.add(pipes);
  const crah = tag(new T.Group(), 'crah');
  for (let i = 0; i < 4; i++) { const c = new T.Group(); c.position.set(26 + i * 3.4, 0.35, 12.6); c.add(box(2.2, 2.4, 0.9, M.white, 0, 1.2, 0), box(1.8, 0.6, 0.02, Mat(0x2a3036), 0, 0.6, -0.46)); crah.add(c); }
  root.add(crah);
  // Fire detection and suppression
  const fire = tag(new T.Group(), 'fire');
  fire.add(box(20, 0.04, 0.04, M.red, 32, 5.2, -4), box(20, 0.04, 0.04, M.red, 32, 5.2, 4));
  for (let i = 0; i < 6; i++) for (const z of [-4, 4]) fire.add(cyl(0.12, 0.12, 0.05, M.white, 12, 24 + i * 3.6, 5.15, z));
  for (let i = 0; i < 4; i++) fire.add(cyl(0.22, 0.22, 1.5, M.red, 12, 47 + (i % 2) * 0.55, 1.1, 10.5 + Math.floor(i / 2) * 0.55));
  fire.add(box(0.6, 0.8, 0.15, M.red, 48.5, 1.6, 12.9));
  root.add(fire);
  mark(8);

  // ---------- Cooling plant ----------
  const hx = tag(new T.Group(), 'hx'), fans = [];
  for (let i = 0; i < 2; i++) {
    const h = new T.Group(); h.position.set(57 + i * 5.5, 0, -12);
    h.add(box(4.6, 2.2, 2.4, M.cabinet, 0, 1.4, 0));
    for (let f = 0; f < 3; f++) {
      h.add(cyl(0.65, 0.65, 0.1, M.dark, 20, -1.5 + f * 1.5, 2.55, 0));
      const fan = new T.Group(); fan.position.set(-1.5 + f * 1.5, 2.62, 0);
      for (let b = 0; b < 4; b++) { const bl = box(1.1, 0.02, 0.18, M.steel); bl.rotation.y = b * Math.PI / 4; fan.add(bl); }
      h.add(fan); fans.push(fan);
    }
    for (let c = 0; c < 12; c++) h.add(box(0.03, 1.6, 2.42, M.copper, -2.1 + c * 0.38, 1.3, 0));
    hx.add(h);
  }
  root.add(hx);
  const chiller = tag(new T.Group(), 'chiller');
  for (let i = 0; i < 2; i++) {
    const c = new T.Group(); c.position.set(57 + i * 5.5, 0, -18);
    c.add(box(4.2, 1.9, 2.0, M.white, 0, 1.05, 0), cyl(0.4, 0.4, 3.6, M.steel, 16, 0, 0.6, 1.2), box(0.8, 0.4, 0.05, glow(0x4fc3f7), 1.2, 1.5, -1.03));
    c.children[1].rotation.z = Math.PI / 2;
    chiller.add(c);
  }
  root.add(chiller, box(14, 0.08, 12, M.pad, 59.8, 0.04, -14.5));
  mark(9);
  spin.push(...fans.map(f => ({ o: f, axis: 'y', k: 0 })));

  // ---------- Flows ----------
  const flows = [];
  function flow(id, layer, color, pts, count = 18, size = 0.22) {
    const path = new T.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) path.add(new T.LineCurve3(new T.Vector3(...pts[i]), new T.Vector3(...pts[i + 1])));
    const line = new T.Line(new T.BufferGeometry().setFromPoints(path.getSpacedPoints(Math.max(8, pts.length * 12))), new T.LineBasicMaterial({ color, transparent: true, opacity: 0.35 }));
    const dots = new T.InstancedMesh(new T.SphereGeometry(size, 10, 8), glow(color), count);
    const g = new T.Group(); g.add(line, dots); root.add(g);
    const f = { id, layer, g, path, dots, count, rate: 1, dir: 1, on: 1, t: Math.random() };
    flows.push(f); return f;
  }
  const Y = 0.55;
  const F = {
    solar: flow('solar', 'power', 0xf5c542, [[-28, Y, -10], [-8.5, Y, -10], [-8.5, Y, 6], [-4, Y, 6], [3, Y, 3.5]]),
    wind: flow('wind', 'power', 0x6fe3ff, [[-46, Y, 28], [-32, Y, 30], [-18, Y, 26], [-4, Y, 8], [3, Y, 3.5]]),
    tx: flow('tx', 'power', 0x39e58c, [[4.5, Y, -1], [8.8, Y, -1]], 8),
    grid: flow('grid', 'power', 0xff8a65, [[5, 13.5, -40], [5, 13.5, -14], [5, Y, -10], [8.8, Y, -5]], 16),
    battery: flow('battery', 'power', 0xb388ff, [[8, Y, 19.5], [16, Y, 19.5], [16, Y, 9], [10.2, Y, 4]], 16),
    feed: flow('feed', 'power', 0x39e58c, [[10.2, Y, 0], [22, Y, 0], [38, Y, -10], [44, Y, -11]], 22),
    racks: flow('racks', 'power', 0x39e58c, [[44, 2.6, -11], [40, 3.2, -5], [26.2, 3.2, -1.65], [26.2, 3.2, 1.65], [33.6, 3.2, 1.65]], 22, 0.12),
    net1: flow('net1', 'net', 0xd16bff, [[26.2, 3.1, -1.65], [34.2, 3.1, -1.65], [34.4, 3.1, 1.65], [26.2, 3.1, 1.65]], 26, 0.1),
    net2: flow('net2', 'net', 0xd16bff, [[34.4, 3.1, 1.65], [34.4, 3.1, 10.5], [50, 3.1, 10.5], [70, Y, 10.5]], 18, 0.12),
    coolS: flow('coolS', 'cool', 0x4fa8ff, [[56, 1.2, -12], [54, 3.5, -10], [50.5, 3.5, -0.4], [30, 3.5, -0.4], [25.3, 3.5, -1.2], [25.3, 2.4, -1.2]], 24, 0.14),
    coolR: flow('coolR', 'cool', 0xff6a5a, [[25.3, 2.4, 1.2], [25.3, 3.8, 1.2], [30, 3.8, 0.4], [50.5, 3.8, 0.4], [55, 3.8, -6.5], [60, 1.2, -9]], 24, 0.14)
  };
  const layers = { power: true, net: true, cool: true };
  const pv = new T.Vector3(), id4 = new T.Matrix4(), sc = new T.Vector3();

  // ---------- Labels ----------
  const L = (text, eq, x, y, z) => ({ text, eq, at: new T.Vector3(x, y, z) });
  const labels = [
    L('Solar field', 'solar-panel', -28, 4, -10), L('Inverters', 'solar-inverter', -8.5, 3.4, -10), L('Wind turbines', 'wind-turbine', -32, 26, 36),
    L('Transformers', 'transformer', 3, 4.6, -1), L('Switchgear', 'switchgear', 9.5, 3.4, -2), L('Energy monitoring', 'ems', 9.5, 4, 7.5),
    L('Grid connection', 'grid', 5, 17, -27), L('Battery storage', 'bess', 7, 4, 23), L('Power conversion', 'pcs', 16, 3.6, 22),
    L('GPU racks', 'rack', 29.6, 3.2, 2.6), L('InfiniBand spine', 'ib-switch', 34.2, 3.4, -2.8), L('UPS room', 'ups', 44, 3.2, -12.4),
    L('CDU', 'cdu', 25.3, 3.2, 2.4), L('Air handlers', 'crah', 31, 3.4, 12.6), L('Fire safety', 'fire', 47.3, 2.6, 10.8),
    L('Dry coolers', 'hx', 59.7, 4, -12), L('Chillers', 'chiller', 59.7, 3, -18), L('Data center', 'building', 36, 7.6, -14)
  ];

  // ---------- API ----------
  const sel = new T.Box3Helper(new T.Box3(), 0x39e58c); sel.visible = false; scene.add(sel);
  mark(10);
  const roots = root.children;
  let xray = false;
  const api = {
    scene, labels, layers, flows: F,
    pickables: [root],
    find(eq) { let f = null; root.traverse(o => { if (!f && o.userData.eq === eq) f = o; }); return f; },
    select(obj) {
      if (!obj) { sel.visible = false; return; }
      sel.box.setFromObject(obj); sel.box.expandByScalar(0.08); sel.visible = true;
    },
    frame(obj) {
      const b = new T.Box3().setFromObject(obj), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()).length();
      const d = Math.max(3.2, s * 1.25);
      const dir = new T.Vector3(0.55, 0.45, 0.7).normalize();
      stage.fly(c.clone().add(dir.multiplyScalar(d)).toArray(), c.toArray());
    },
    isolate(obj) {
      for (const r of roots) {
        let inside = false; obj && obj.traverseAncestors(a => { if (a === r) inside = true; });
        r.visible = !obj || r === obj || inside || flows.some(f => f.g === r);
      }
      if (obj) flows.forEach(f => f.g.visible = false); else api.setLayers();
    },
    setXray(on) {
      xray = on;
      for (const w of walls) { w.material.opacity = on ? 0.12 : 1; w.material.depthWrite = !on; }
      roof.visible = !on;
    },
    get xray() { return xray; },
    setLayers() { for (const f of flows) f.g.visible = layers[f.layer]; },
    // Simulation state drives speed, direction and density of flows plus LEDs and rotors.
    apply(s) {
      const on = s.running;
      const set = (f, v, dir = 1) => { f.rate = on ? 0.05 + v * 0.35 : 0; f.on = v > 0.02 ? 1 : 0; f.dir = dir; };
      set(F.solar, s.solar / 30); set(F.wind, s.wind / 12.6);
      set(F.tx, (s.solar + s.wind) / 40);
      set(F.grid, Math.abs(s.grid) / 20, s.grid >= 0 ? 1 : -1);
      set(F.battery, Math.abs(s.batt) / 20, s.batt >= 0 ? 1 : -1);
      set(F.feed, s.facility / 25); set(F.racks, s.it / 20);
      set(F.net1, s.net / 400); set(F.net2, s.net / 600);
      set(F.coolS, s.cooling / 5); set(F.coolR, s.cooling / 5);
      for (const sp of spin) sp.k = on ? (sp.axis === 'z' ? -0.15 - s.wind / 12.6 * 1.6 : 4 + s.cooling * 2) : 0;
      const gc = new T.Color().setHSL(0.36 - Math.min(1, s.gpu / 100) * 0.3, 0.9, 0.55);
      leds.forEach((l, i) => l.material.color.copy(on && ((i * 7) % 100) < s.gpu + 5 ? gc : new T.Color(0x203026)));
      hotM.emissive.setHSL(0.02, 0.9, on ? Math.min(0.35, Math.max(0, (s.outlet - 35) / 40)) : 0);
      const socC = new T.Color().setHSL(0.33 * s.soc / 100, 0.9, 0.5);
      socLights.forEach(l => l.material.color.copy(socC));
    }
  };
  stage.hooks.add(dt => {
    if (stage.scene !== scene) return;
    for (const sp of spin) sp.o.rotation[sp.axis] += sp.k * dt;
    for (const f of flows) {
      if (!f.g.visible) continue;
      f.t = (f.t + f.rate * dt * f.dir * 0.4 + 1) % 1;
      for (let i = 0; i < f.count; i++) {
        let u = (f.t + i / f.count) % 1;
        f.path.getPointAt(u, pv);
        sc.setScalar(f.on ? 1 : 0.001);
        f.dots.setMatrixAt(i, id4.compose(pv, q.identity(), sc));
      }
      f.dots.instanceMatrix.needsUpdate = true;
    }
  });
  return api;
}
