// Assembly workbench (drag parts into a GPU server and rack) and wiring layout (connect ports with cables).
import { Mat, box, cyl, tag } from './scene.js';
import { PARTS, LINKS } from './data.js';
const T = window.THREE;
const glow = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });

function baseScene(bg) {
  const scene = new T.Scene();
  scene.background = new T.Color(bg);
  scene.add(new T.HemisphereLight(0xdfefff, 0x1c2f5a, 0.75));
  const key = new T.DirectionalLight(0xffffff, 1.8); key.position.set(4, 8, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10 });
  scene.add(key);
  const rim = new T.DirectionalLight(0x6fd3ff, 0.6); rim.position.set(-6, 4, -6); scene.add(rim);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), Mat(0x14264c, { roughness: 0.9, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new T.GridHelper(60, 60, 0x2b4a86, 0x1f3a6c); grid.position.y = 0.005; scene.add(grid);
  return scene;
}

const store = {
  get(k, d) { try { const v = localStorage.getItem('apnama-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('apnama-' + k, JSON.stringify(v)); } catch (e) { } }
};

// ---------------- Assembly ----------------
export function buildAssembly(stage, cb) {
  const scene = baseScene(0x10275a);
  const P = {
    board: Mat(0x1d5e3c, { roughness: 0.6 }), chassis: Mat(0x9aa4ad, { metalness: 0.7, roughness: 0.35 }),
    dark: Mat(0x23282d, { metalness: 0.4 }), steel: Mat(0xc3cbd2, { metalness: 0.8, roughness: 0.25 }),
    copper: Mat(0xc9824a, { metalness: 0.9, roughness: 0.25 }), chip: Mat(0x2b2f45, { metalness: 0.6, roughness: 0.3 }),
    gold: Mat(0xd8b24a, { metalness: 0.9, roughness: 0.25 }), black: Mat(0x111417, { metalness: 0.4 })
  };
  // Workbench
  scene.add(box(4.2, 0.08, 2.8, Mat(0x3b4248, { metalness: 0.4, roughness: 0.5 }), -0.8, 0.9, 0));
  for (const [x, z] of [[-2.7, -1.2], [1.1, -1.2], [-2.7, 1.2], [1.1, 1.2]]) scene.add(box(0.08, 0.9, 0.08, P.dark, x, 0.45, z));
  // Server chassis (open)
  const chassis = tag(new T.Group(), 'gpu-server'); chassis.position.set(-0.8, 0.94, 0);
  chassis.add(box(1.7, 0.03, 2.3, P.chassis, 0, 0.015, 0), box(0.03, 0.36, 2.3, P.chassis, -0.85, 0.18, 0), box(0.03, 0.36, 2.3, P.chassis, 0.85, 0.18, 0), box(1.7, 0.36, 0.03, P.chassis, 0, 0.18, -1.15));
  const lid = box(1.72, 0.02, 2.32, Mat(0x9aa4ad, { metalness: 0.7, roughness: 0.35, transparent: true, opacity: 1 }), 0, 0.37, 0); lid.visible = false; chassis.add(lid);
  scene.add(chassis);
  // Rack
  const rack = tag(new T.Group(), 'rack'); rack.position.set(2.6, 0, 0);
  for (const [x, z] of [[-0.4, -0.6], [0.4, -0.6], [-0.4, 0.6], [0.4, 0.6]]) rack.add(box(0.05, 2.4, 0.05, P.black, x, 1.2, z));
  rack.add(box(0.85, 0.05, 1.25, P.black, 0, 2.4, 0), box(0.85, 0.08, 1.25, P.black, 0, 0.04, 0));
  for (const y of [0.9, 1.3]) for (const x of [-0.37, 0.37]) rack.add(box(0.02, 0.02, 1.15, P.steel, x, y, 0));
  rack.add(tag(box(0.72, 0.09, 1.0, Mat(0x1b2a3a, { metalness: 0.5 }), 0, 2.15, 0), 'eth-switch'));
  for (let i = 0; i < 8; i++) rack.add(box(0.04, 0.02, 0.01, glow(0x6fd3ff), -0.3 + i * 0.085, 2.15, -0.505));
  scene.add(rack);

  // Part models, in chassis-local coordinates; each returns a group.
  const make = {
    motherboard: () => { const g = new T.Group(); g.add(box(1.55, 0.025, 1.7, P.board, 0, 0.04, 0.2)); for (let i = 0; i < 14; i++) g.add(box(1.4, 0.002, 0.01, P.gold, 0, 0.055, -0.55 + i * 0.11)); return g; },
    cpu: () => { const g = new T.Group(); for (const x of [-0.38, 0.38]) { g.add(box(0.24, 0.03, 0.24, P.steel, x, 0.07, 0.62)); g.add(box(0.05, 0.002, 0.05, P.gold, x - 0.09, 0.086, 0.53)); } return g; },
    ram: () => { const g = new T.Group(); for (const cx of [-0.38, 0.38]) for (let i = 0; i < 6; i++) { const x = cx + (i < 3 ? -0.2 - i * 0.04 : 0.2 + (i - 3) * 0.04); g.add(box(0.018, 0.12, 0.34, Mat(0x1d3b2c), x, 0.12, 0.62)); g.add(box(0.02, 0.03, 0.3, P.black, x, 0.19, 0.62)); } return g; },
    accelerator: () => { const g = new T.Group(); for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const x = -0.57 + c * 0.38, z = -0.38 + r * 0.42; g.add(box(0.32, 0.03, 0.36, Mat(0x2e7d4f), x, 0.07, z), box(0.14, 0.02, 0.14, P.chip, x, 0.09, z)); for (let h = 0; h < 4; h++) g.add(box(0.04, 0.02, 0.06, Mat(0x6b7380, { metalness: 0.6 }), x + (h < 2 ? -0.1 : 0.1), 0.09, z + (h % 2 ? 0.06 : -0.06))); } return g; },
    ssd: () => { const g = new T.Group(); for (let i = 0; i < 8; i++) g.add(box(0.12, 0.2, 0.3, P.dark, -0.62 + i * 0.177, 0.13, -0.97), box(0.04, 0.01, 0.01, glow(0x39e58c), -0.62 + i * 0.177, 0.2, -1.125)); return g; },
    nic: () => { const g = new T.Group(); for (let i = 0; i < 4; i++) { g.add(box(0.02, 0.22, 0.34, P.board, -0.27 + i * 0.18, 0.17, 0.92), box(0.05, 0.05, 0.08, P.steel, -0.27 + i * 0.18, 0.17, 1.12)); } return g; },
    psu: () => { const g = new T.Group(); for (const x of [-0.62, 0.62]) g.add(box(0.36, 0.28, 0.55, P.dark, x, 0.17, 0.85), box(0.1, 0.06, 0.02, glow(0x39e58c), x, 0.25, 1.13)); return g; },
    'cold-plate': () => { const g = new T.Group(); for (const x of [-0.38, 0.38]) g.add(box(0.26, 0.05, 0.26, P.copper, x, 0.11, 0.62)); for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) g.add(box(0.3, 0.05, 0.32, P.copper, -0.57 + c * 0.38, 0.125, -0.38 + r * 0.42)); const pts = [[-0.7, 0.2, -0.62], [0.7, 0.2, -0.62], [0.7, 0.2, 0.62], [0.75, 0.2, 1.1]].map(p => new T.Vector3(...p)); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.02, 6), Mat(0x2f7fd8))); return g; },
    fan: () => { const g = new T.Group(); for (let i = 0; i < 6; i++) { const x = -0.68 + i * 0.272; g.add(box(0.25, 0.3, 0.08, P.black, x, 0.17, -0.7)); g.add(cyl(0.1, 0.1, 0.02, P.dark, 16, x, 0.17, -0.66)); g.children[g.children.length - 1].rotation.x = Math.PI / 2; } return g; },
    rpdu: () => { const g = new T.Group(); g.add(box(0.06, 1.9, 0.08, P.black, 0.3, 1.2, 0.58)); for (let i = 0; i < 12; i++) g.add(box(0.04, 0.05, 0.01, Mat(0x333a40), 0.3, 0.4 + i * 0.14, 0.535)); g.add(box(0.04, 0.08, 0.01, glow(0x39e58c), 0.3, 2.05, 0.535)); return g; }
  };
  // Slot ghosts (where each part goes)
  const ghostMat = () => new T.MeshBasicMaterial({ color: 0x39e58c, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false });
  const slotDef = {
    motherboard: [chassis, [1.55, 0.05, 1.7], [0, 0.05, 0.2]], cpu: [chassis, [1.0, 0.06, 0.3], [0, 0.08, 0.62]],
    ram: [chassis, [1.55, 0.14, 0.36], [0, 0.12, 0.62]], accelerator: [chassis, [1.55, 0.06, 0.82], [0, 0.08, -0.17]],
    ssd: [chassis, [1.5, 0.22, 0.32], [0, 0.13, -0.97]], nic: [chassis, [0.72, 0.24, 0.36], [0, 0.17, 0.92]],
    psu: [chassis, [1.6, 0.3, 0.57], [0, 0.17, 0.85]], 'cold-plate': [chassis, [1.55, 0.08, 1.3], [0, 0.13, 0.12]],
    fan: [chassis, [1.65, 0.32, 0.1], [0, 0.17, -0.7]], rpdu: [rack, [0.1, 1.95, 0.12], [0.3, 1.2, 0.58]],
    server: [rack, [0.76, 0.4, 1.2], [0, 1.1, 0]]
  };
  const slots = {};
  for (const id in slotDef) {
    const [parent, size, pos] = slotDef[id];
    const m = new T.Mesh(new T.BoxGeometry(...size), ghostMat());
    const edges = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0x39e58c, transparent: true, opacity: 0.7 }));
    m.add(edges); m.position.set(...pos); m.userData.slot = id; parent.add(m); slots[id] = m;
  }
  const installed = new Set(store.get('installed', []));
  const groups = {};
  let explode = false, xray = false, selected = null, anim = [];
  const ready = id => PARTS.find(p => p.id === id).pre.every(x => installed.has(x));
  const explodeY = { motherboard: 0.15, cpu: 0.45, ram: 0.6, accelerator: 0.45, 'cold-plate': 0.8, ssd: 0.3, nic: 0.3, psu: 0.3, fan: 0.3 };
  function place(id, animate) {
    if (id === 'server') {
      lid.visible = true;
      const target = new T.Vector3(2.6, 0.92, 0);
      const s0 = chassis.position.clone(), sc0 = chassis.scale.clone();
      if (!animate) { chassis.position.copy(target); chassis.scale.set(0.42, 1, 0.5); }
      else anim.push({ t: 0, d: 1.2, f: k => { chassis.position.lerpVectors(s0, target, k); chassis.scale.lerpVectors(sc0, new T.Vector3(0.42, 1, 0.5), k); } });
      return;
    }
    const g = tag(make[id](), PARTS.find(p => p.id === id).eq);
    (id === 'rpdu' ? rack : chassis).add(g); groups[id] = g;
    const y0 = 0.9;
    if (animate) { g.position.y = y0; anim.push({ t: 0, d: 0.7, f: k => { g.position.y = (1 - k) * y0 + (explode ? explodeY[id] || 0 : 0) * k; } }); }
    else g.position.y = explode ? explodeY[id] || 0 : 0;
  }
  installed.forEach(id => place(id, false));
  function refreshSlots(dragging) {
    for (const id in slots) {
      const m = slots[id], done = installed.has(id), ok = ready(id);
      m.visible = !done && (dragging || ok);
      m.material.color.set(ok ? 0x39e58c : 0x6b747c);
      m.children[0].material.color.set(ok ? 0x39e58c : 0x6b747c);
    }
  }
  refreshSlots(false);
  function flash(m, color) { const c0 = m.material.color.getHex(); m.material.color.set(color); m.material.opacity = 0.5; setTimeout(() => { m.material.color.set(c0); m.material.opacity = 0.18; }, 650); }
  const api = {
    scene, installed, total: PARTS.length,
    pickables: [chassis, rack],
    slots: Object.values(slots),
    next() { return PARTS.find(p => !installed.has(p.id) && ready(p.id)) || null; },
    try(partId, slotId) {
      const part = PARTS.find(p => p.id === partId), slot = slots[slotId];
      if (!part) return;
      if (installed.has(partId)) return cb.msg(part.n + ' is already installed.', false);
      if (slotId !== partId) { if (slot) flash(slot, 0xff5d5d); return cb.msg('Not there: that slot is for ' + (PARTS.find(p => p.id === slotId)?.n || 'another part') + '.', false); }
      const miss = part.pre.filter(x => !installed.has(x));
      if (miss.length) { flash(slot, 0xffb347); return cb.msg('Install ' + miss.map(x => PARTS.find(p => p.id === x).n).join(', ') + ' first.', false); }
      installed.add(partId); store.set('installed', [...installed]);
      place(partId, true); refreshSlots(false);
      cb.msg(part.n + ' installed correctly.', true); cb.progress(); cb.info(part.eq);
    },
    refreshSlots,
    setExplode(on) {
      explode = on;
      for (const id in groups) { const g = groups[id]; anim.push({ t: 0, d: 0.6, y0: g.position.y, f(k) { g.position.y = this.y0 + ((on ? explodeY[id] || 0 : 0) - this.y0) * k; } }); }
    },
    setXray(on) { xray = on; lid.material.opacity = on ? 0.15 : 1; lid.material.transparent = true; lid.material.depthWrite = !on; },
    reset() {
      installed.clear(); store.set('installed', []);
      for (const id in groups) groups[id].parent.remove(groups[id]);
      for (const k in groups) delete groups[k];
      chassis.position.set(-0.8, 0.94, 0); chassis.scale.set(1, 1, 1); lid.visible = false;
      refreshSlots(false); cb.progress();
    },
    select(o) { selected = o; }
  };
  stage.hooks.add(dt => {
    if (stage.scene !== scene) return;
    anim = anim.filter(a => { a.t = Math.min(a.d, a.t + dt); const k = a.t / a.d; a.f(k * k * (3 - 2 * k)); return a.t < a.d; });
    const pulse = 0.14 + Math.sin(performance.now() / 300) * 0.08;
    for (const id in slots) if (slots[id].visible && slots[id].material.opacity < 0.4) slots[id].material.opacity = pulse;
  });
  return api;
}

// ---------------- Wiring layout ----------------
export function buildWiring(stage, cb) {
  const scene = baseScene(0x0e2350);
  const W = { white: Mat(0xe8ecef), cab: Mat(0xc9ced2, { metalness: 0.35 }), dark: Mat(0x23282d), green: Mat(0x2f7d4f), panel: Mat(0x14274a, { metalness: 0.6, roughness: 0.2 }), black: Mat(0x111417) };
  const dev = (eq, x, z, build) => { const g = tag(new T.Group(), eq); g.position.set(x, 0, z); build(g); scene.add(g); return g; };
  dev('solar-panel', -10, -3, g => { for (let i = 0; i < 3; i++) { const p = box(1.6, 0.05, 0.9, W.panel, 0, 0.9, -0.9 + i * 0.95); p.rotation.x = -0.4; g.add(p, box(0.06, 0.85, 0.06, W.cab, 0, 0.42, -0.9 + i * 0.95)); } });
  dev('solar-inverter', -7, -3, g => g.add(box(0.9, 1.4, 0.6, W.cab, 0, 0.7, 0)));
  dev('wind-turbine', -10, 2.5, g => { g.add(cyl(0.08, 0.16, 3.2, W.white, 12, 0, 1.6, 0), box(0.3, 0.3, 0.7, W.white, 0, 3.3, 0)); const r = new T.Group(); r.position.set(0, 3.3, 0.4); for (let b = 0; b < 3; b++) { const a = new T.Group(); a.rotation.z = b * 2.09; a.add(box(0.12, 1.5, 0.03, W.white, 0, 0.8, 0)); r.add(a); } g.add(r); g.userData.rotor = r; });
  dev('transformer', -3.5, 0, g => { g.add(box(1.4, 1.3, 1.1, W.green, 0, 0.65, 0)); for (let b = 0; b < 3; b++) g.add(cyl(0.05, 0.08, 0.5, Mat(0x8a5a3a), 10, -0.4 + b * 0.4, 1.5, 0)); });
  dev('grid', -3.5, -5, g => { for (const x of [-0.3, 0.3]) g.add(box(0.06, 3.4, 0.06, Mat(0x8d969e, { metalness: 0.6 }), x, 1.7, 0)); g.add(box(1.6, 0.06, 0.06, Mat(0x8d969e), 0, 3.1, 0)); });
  dev('bess', -3.5, 5, g => g.add(box(1.8, 1.2, 1.1, W.white, 0, 0.6, 0), box(0.4, 0.08, 0.02, new T.MeshBasicMaterial({ color: 0xb388ff }), 0, 0.9, 0.56)));
  dev('switchgear', 0.5, 0, g => { for (let i = 0; i < 3; i++) g.add(box(0.7, 1.6, 0.8, W.cab, -0.75 + i * 0.75, 0.8, 0)); });
  dev('ups', 3.5, 0, g => g.add(box(1.0, 1.5, 0.8, W.cab, 0, 0.75, 0)));
  dev('rack', 6.5, 0, g => { g.add(box(0.8, 2.2, 1.1, W.black, 0, 1.1, 0)); for (let u = 0; u < 4; u++) g.add(box(0.72, 0.3, 1.05, Mat(0x2a3036, { metalness: 0.6 }), 0, 0.5 + u * 0.36, 0)); g.add(box(0.72, 0.08, 1.0, Mat(0x1b2a3a), 0, 2.0, 0)); });
  dev('ib-switch', 6.5, -4, g => g.add(box(0.8, 1.4, 1.0, Mat(0x101820), 0, 0.7, 0)));
  dev('cdu', 6.5, 4, g => g.add(box(0.9, 1.6, 1.0, W.cab, 0, 0.8, 0)));
  dev('hx', 10, 4, g => g.add(box(1.8, 1.0, 1.1, W.cab, 0, 0.5, 0), cyl(0.35, 0.35, 0.06, W.dark, 16, 0, 1.03, 0)));

  const portPos = {
    'pv.dc': [-9.1, 0.5, -3], 'inv.dc': [-7.5, 0.9, -3], 'inv.ac': [-6.5, 0.9, -3], 'wt.ac': [-9.8, 0.4, 2.5],
    'tx.lv': [-4.25, 0.9, -0.3], 'tx.lv2': [-4.25, 0.9, 0.35], 'tx.mv': [-2.75, 0.9, 0], 'grid.out': [-3.5, 0.4, -4.6],
    'bess.ac': [-3.5, 0.9, 4.4], 'sg.in': [-0.65, 1.1, 0], 'sg.grid': [-0.2, 1.1, -0.45], 'sg.bess': [-0.2, 1.1, 0.45],
    'sg.out': [1.65, 1.1, 0], 'ups.in': [2.95, 1.0, 0], 'ups.out': [4.05, 1.0, 0], 'pdu.in': [6.05, 0.4, 0.3],
    'pdu.out': [6.05, 1.6, 0.3], 'srv.psu': [6.05, 1.0, 0.45], 'srv.nic': [6.5, 1.3, -0.58], 'tor.port': [6.2, 2.0, -0.55],
    'tor.up': [6.75, 2.05, -0.55], 'spine.port': [6.5, 1.2, -3.48], 'srv.cool': [6.5, 0.8, 0.58], 'cdu.rack': [6.5, 1.0, 3.48],
    'cdu.fac': [6.98, 1.0, 4], 'hx.in': [9.08, 0.6, 4]
  };
  const portName = {
    'pv.dc': 'Solar array DC out', 'inv.dc': 'Inverter DC in', 'inv.ac': 'Inverter AC out', 'wt.ac': 'Turbine AC out',
    'tx.lv': 'Transformer input 1', 'tx.lv2': 'Transformer input 2', 'tx.mv': 'Transformer output', 'grid.out': 'Grid point of connection',
    'bess.ac': 'Battery PCS AC port', 'sg.in': 'Switchgear incomer', 'sg.grid': 'Switchgear grid bay', 'sg.bess': 'Switchgear battery bay',
    'sg.out': 'Switchgear feeder out', 'ups.in': 'UPS input', 'ups.out': 'UPS output', 'pdu.in': 'Rack PDU input',
    'pdu.out': 'Rack PDU outlet', 'srv.psu': 'Server power supplies', 'srv.nic': 'Server network card', 'tor.port': 'Top-of-rack switch port',
    'tor.up': 'Switch uplink', 'spine.port': 'InfiniBand spine port', 'srv.cool': 'Server coolant manifold', 'cdu.rack': 'CDU rack loop',
    'cdu.fac': 'CDU facility loop', 'hx.in': 'Heat exchanger inlet'
  };
  const typeColor = { dc: 0xf5c542, power: 0x39e58c, grid: 0xff8a65, battery: 0xb388ff, net: 0xd16bff, cool: 0x4fa8ff };
  const ports = {};
  for (const id in portPos) {
    const m = new T.Mesh(new T.SphereGeometry(0.11, 16, 12), new T.MeshBasicMaterial({ color: 0xe9eef2, toneMapped: false }));
    m.position.set(...portPos[id]); m.userData.port = id; scene.add(m); ports[id] = m;
  }
  const labels = Object.keys(portPos).map(id => ({ text: portName[id], eq: 'port:' + id, at: new T.Vector3(...portPos[id]).add(new T.Vector3(0, 0.28, 0)) }));
  const done = new Set(store.get('links', []));
  const cables = {};
  const key = (a, b) => [a, b].sort().join('|');
  const linkOf = (a, b) => LINKS.find(l => key(l[0], l[1]) === key(a, b));
  function cable(a, b, color, r = 0.045) {
    const p0 = ports[a].position, p1 = ports[b].position;
    const mid = p0.clone().lerp(p1, 0.5); mid.y = Math.max(p0.y, p1.y) + 0.4 + p0.distanceTo(p1) * 0.08;
    const curve = new T.CatmullRomCurve3([p0.clone(), p0.clone().lerp(mid, 0.5).setY(mid.y * 0.95), mid, p1.clone().lerp(mid, 0.5).setY(mid.y * 0.95), p1.clone()]);
    const m = new T.Mesh(new T.TubeGeometry(curve, 48, r, 8, false), Mat(color, { emissive: color, emissiveIntensity: 0.25, roughness: 0.4 }));
    m.castShadow = true; scene.add(m); return { m, curve };
  }
  function addCable(l) {
    const c = cable(l[0], l[1], typeColor[l[2]]);
    const dots = new T.InstancedMesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshBasicMaterial({ color: typeColor[l[2]], toneMapped: false }), 6);
    dots.visible = false; scene.add(dots);
    cables[key(l[0], l[1])] = { ...c, dots, l, t: Math.random() };
  }
  LINKS.forEach(l => { if (done.has(key(l[0], l[1]))) addCable(l); });
  let pick = null, running = false, simState = null;
  const api = {
    scene, labels, done, total: LINKS.length, ports: Object.values(ports),
    pickables: scene.children.filter(o => o.userData.eq),
    portName,
    clickPort(id) {
      if (!pick) { pick = id; ports[id].material.color.set(0x39e58c); ports[id].scale.setScalar(1.5); cb.msg('Selected ' + portName[id] + '. Now choose the port to connect it to.', true); return; }
      const a = pick; pick = null; ports[a].material.color.set(0xe9eef2); ports[a].scale.setScalar(1);
      if (a === id) return cb.msg('Selection cleared.', true);
      const l = linkOf(a, id);
      if (!l) {
        const bad = cable(a, id, 0xff5d5d, 0.03); setTimeout(() => { scene.remove(bad.m); bad.m.geometry.dispose(); }, 900);
        return cb.msg('That connection is not valid: ' + portName[a] + ' does not connect to ' + portName[id] + '.', false);
      }
      if (done.has(key(a, id))) return cb.msg('Already connected.', true);
      done.add(key(a, id)); store.set('links', [...done]); addCable(l);
      cb.msg('Connected: ' + l[3] + '.', true); cb.progress();
    },
    missing() { return LINKS.filter(l => !done.has(key(l[0], l[1]))); },
    reset() { if (pick) { ports[pick].material.color.set(0xe9eef2); ports[pick].scale.setScalar(1); pick = null; } for (const k in cables) { scene.remove(cables[k].m, cables[k].dots); delete cables[k]; } done.clear(); store.set('links', []); cb.progress(); },
    setRunning(on, s) { running = on; simState = s; for (const k in cables) cables[k].dots.visible = on; }
  };
  const id4 = new T.Matrix4(), pv = new T.Vector3(), qI = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
  stage.hooks.add(dt => {
    if (stage.scene !== scene) return;
    const wt = scene.children.find(o => o.userData.rotor); if (wt && running) wt.userData.rotor.rotation.z -= dt * 1.5;
    if (!running) return;
    for (const k in cables) {
      const c = cables[k]; c.t = (c.t + dt * 0.35) % 1;
      for (let i = 0; i < 6; i++) { c.curve.getPointAt((c.t + i / 6) % 1, pv); c.dots.setMatrixAt(i, id4.compose(pv, qI, one)); }
      c.dots.instanceMatrix.needsUpdate = true;
    }
  });
  return api;
}
