// 3D Design Lab room: a lab with a workbench, a whiteboard, a multimeter and a status beacon.
// The apparatus on the bench is rebuilt from the user's own design every time a value changes,
// stays powered off until "Test my design", then shows what the computed result means:
// an LED that glows or burns, sparks at an inverter, a breaker that trips, hot cells, hot air.
import { BAND, bands, ohms, LEDS } from './designlab-data.js';
const T = window.THREE;

const lin = c => new T.Color(c).convertSRGBToLinear();
const mat = (c, o = {}) => {
  const m = new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, ...o });
  m.color = lin(c); if (o.emissive !== undefined) m.emissive = lin(o.emissive);
  return m;
};
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 20) => { const c = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m); c.position.set(x, y, z); return c; };
const tube = (pts, r, m, seg = 40) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 8, false), m);

// A canvas-backed texture for screens and the whiteboard.
function screen(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const g = c.getContext('2d');
  return { tex, redraw(...a) { g.clearRect(0, 0, w, h); draw(g, w, h, ...a); tex.needsUpdate = true; } };
}
function lcd(text, color = '#7CFFB2', bg = '#06140d') {
  const s = screen(256, 96, (g, w, h, t, c) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = c; g.font = '700 54px ui-monospace, Menlo, Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, w / 2, h / 2 + 2);
  });
  s.redraw(text, color);
  return s;
}
const glowTex = (() => {
  let t; return () => {
    if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); t = new T.CanvasTexture(c); return t;
  };
})();
const sprite = (c, s, op = 1) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: lin(c), transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })); m.scale.set(s, s, 1); return m; };

// Smoke puffs, sparks or airflow particles that loop along a path.
function particles(n, make, step) {
  const g = new T.Group(), list = [];
  for (let i = 0; i < n; i++) { const o = make(i); o.userData.k = i / n; list.push(o); g.add(o); }
  g.userData.update = (t, dt) => list.forEach((o, i) => step(o, i, t, dt));
  return g;
}

function deviceBox(w, h, d, body, x, y, z, label) {
  const g = new T.Group(); g.position.set(x, y, z);
  g.add(box(w, h, d, mat(body, { roughness: 0.45, metalness: 0.3 }), 0, h / 2, 0));
  const s = lcd(label);
  const face = new T.Mesh(new T.PlaneGeometry(w * 0.72, w * 0.27), new T.MeshBasicMaterial({ map: s.tex }));
  face.position.set(0, h * 0.68, d / 2 + 0.003); g.add(face);
  g.userData.lcd = s;
  return g;
}

// ---------------- Apparatus builders ----------------
function buildLed(p, r) {
  const g = new T.Group(), labels = [], anim = [];
  const board = box(2.6, 0.08, 1.0, mat('#f4f1e8', { roughness: 0.8 }), 0.4, 0.04, 0); g.add(board);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 8; j++) if (j !== 4) g.add(box(0.025, 0.01, 0.025, mat('#4b4b4b'), -0.82 + i * 0.096, 0.083, -0.4 + j * 0.105));
  g.add(box(2.5, 0.012, 0.02, mat('#e03131'), 0.4, 0.084, -0.47), box(2.5, 0.012, 0.02, mat('#1c64f2'), 0.4, 0.084, 0.47));
  // Bench power supply
  const psu = deviceBox(1.0, 0.6, 0.7, '#2b3a55', -1.65, 0, 0, `${(+p.vs).toFixed(1)} V`); g.add(psu);
  psu.add(cyl(0.05, 0.05, 0.06, mat('#e03131'), 0.25, 0.18, 0.37), cyl(0.05, 0.05, 0.06, mat('#111'), -0.25, 0.18, 0.37));
  psu.children.slice(-2).forEach(c => (c.rotation.x = Math.PI / 2));
  g.add(tube([[-1.4, 0.18, 0.37], [-1.1, 0.12, 0.6], [-0.75, 0.1, 0.48], [-0.6, 0.09, -0.4]], 0.018, mat('#e03131')));
  g.add(tube([[-1.9, 0.18, 0.37], [-1.4, 0.06, 0.75], [0.5, 0.06, 0.75], [1.4, 0.09, 0.45]], 0.018, mat('#111111')));
  // Resistor with real colour bands
  const res = new T.Group(); res.position.set(-0.15, 0.2, -0.05);
  const resMat = mat('#c9b48a', { emissive: '#000000' });
  const body = cyl(0.055, 0.055, 0.34, resMat, 0, 0, 0); body.rotation.z = Math.PI / 2; res.add(body);
  const [d1, d2, m] = bands(+p.r);
  [BAND[d1], BAND[d2], BAND[m], '#c8a43a'].forEach((c, i) => { const b = cyl(0.058, 0.058, 0.03, mat(c, { roughness: 0.4 }), -0.1 + i * 0.065 + (i === 3 ? 0.03 : 0), 0, 0); b.rotation.z = Math.PI / 2; res.add(b); });
  const lead = mat('#c0c4cc', { metalness: 0.8, roughness: 0.3 });
  res.add(tube([[-0.17, 0, 0], [-0.32, 0, 0], [-0.45, -0.11, -0.35]], 0.008, lead), tube([[0.17, 0, 0], [0.4, 0, 0], [0.5, -0.11, -0.05]], 0.008, lead));
  g.add(res); labels.push({ t: `Resistor ${ohms(+p.r)}, ${p.w} W`, o: res, y: 0.55 });
  // LED
  const ledG = new T.Group(); ledG.position.set(0.55, 0.12, 0);
  const col = LEDS[p.led].col;
  const ledMat = new T.MeshStandardMaterial({ color: lin(col), transparent: true, opacity: 0.75, roughness: 0.2, emissive: lin(col), emissiveIntensity: 0 });
  const dome = new T.Mesh(new T.SphereGeometry(0.09, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), ledMat); dome.position.y = 0.2; ledG.add(dome);
  ledG.add(cyl(0.09, 0.09, 0.16, ledMat, 0, 0.12, 0), cyl(0.1, 0.1, 0.02, ledMat, 0, 0.04, 0));
  ledG.add(cyl(0.006, 0.006, 0.12, lead, -0.03, -0.02, 0), cyl(0.006, 0.006, 0.1, lead, 0.03, -0.01, 0));
  g.add(ledG); labels.push({ t: `${LEDS[p.led].n} LED, Vf ${LEDS[p.led].vf} V`, o: ledG, y: 0.3 });
  g.add(tube([[0.65, 0.09, 0], [1.0, 0.09, 0.2], [1.4, 0.09, 0.45]], 0.012, mat('#111111')));
  labels.push({ t: `Power supply ${(+p.vs).toFixed(1)} V`, o: psu, y: 0.78 });
  const light = new T.PointLight(lin(col), 0, 3); light.position.set(0.55, 0.45, 0); g.add(light);
  const halo = sprite(col, 0.8, 0); halo.position.set(0.55, 0.33, 0); g.add(halo);
  if (r) {
    const s = r.state;
    if (s.led === 'burn') {
      ledMat.color = lin('#2a1a12'); ledMat.opacity = 0.95; ledMat.emissive = lin('#ff6a00');
      anim.push((t) => { const fl = t < 0.6 ? 1 - t / 0.6 : 0; ledMat.emissiveIntensity = fl * 3; light.intensity = fl * 6; halo.material.opacity = fl; });
      g.add(smoke(0.55, 0.35, 0, '#777777'));
    } else if (s.led !== 'off') {
      const k = s.bright;
      ledMat.emissiveIntensity = 0.4 + 1.6 * k; light.intensity = 2.5 * k; halo.material.opacity = Math.min(1, 0.25 + 0.6 * k); halo.scale.setScalar(0.4 + 0.6 * k);
      if (s.led === 'over') anim.push(t => { halo.material.opacity = 0.7 + 0.3 * Math.sin(t * 20); });
    }
    if (s.resHeat > 0.5) { resMat.emissive = lin('#ff4d00'); resMat.emissiveIntensity = Math.min(1.2, (s.resHeat - 0.5) * 2.4); }
    if (s.resBurn) { resMat.color = lin('#3a2a1a'); g.add(smoke(-0.15, 0.3, -0.05, '#999999')); }
  }
  return { g, labels, anim, meter: r ? r.meter : '-- mA' };
}

function smoke(x, y, z, c) {
  const geo = new T.SphereGeometry(0.06, 10, 8);
  return particles(14, () => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: 0.5, depthWrite: false })); return m; }, (o, i, t) => {
    const k = (o.userData.k + t * 0.25) % 1;
    o.position.set(x + Math.sin(i * 2.1 + t) * 0.08 * k, y + k * 1.3, z + Math.cos(i * 1.7) * 0.06 * k);
    o.scale.setScalar(0.6 + k * 2.4); o.material.opacity = 0.55 * (1 - k);
  });
}
function sparks(x, y, z) {
  return particles(26, () => sprite('#ffd36b', 0.09, 1), (o, i, t) => {
    const k = (o.userData.k + t * 1.6) % 1, a = i * 2.39, sp = 0.5 + (i % 5) * 0.12;
    o.position.set(x + Math.cos(a) * k * sp * 0.6, y + Math.sin(k * Math.PI) * 0.35 * sp, z + Math.sin(a) * k * sp * 0.6);
    o.material.opacity = (1 - k) * (Math.sin(t * 9 + i) > -0.3 ? 1 : 0.1);
  });
}
function flowDots(curve, n, color, speed) {
  return particles(n, () => sprite(color, 0.12, 0.9), (o, i, t) => { curve.getPointAt((o.userData.k + t * speed) % 1, o.position); });
}

function buildSolar(p, r) {
  const g = new T.Group(), labels = [], anim = [];
  const S = +p.s, P = +p.p, area = 3.4;
  const pw = Math.min(0.3, area / S - 0.015), ph = pw * 1.6;
  const frame = mat('#a9b3c1', { metalness: 0.6, roughness: 0.35 }), cell = mat('#11306b', { roughness: 0.25, metalness: 0.4 });
  const arr = new T.Group(); arr.position.set(-0.6, 0.12, 0); g.add(arr);
  for (let j = 0; j < P; j++) for (let i = 0; i < S; i++) {
    const pn = new T.Group(); pn.position.set(-area / 2 + (i + 0.5) * (area / S), 0.04 + j * 0.05, -0.55 + j * ph * 0.75); pn.rotation.x = 0.5;
    pn.add(box(pw, 0.012, ph, frame), box(pw * 0.92, 0.014, ph * 0.94, cell));
    arr.add(pn);
  }
  for (let j = 0; j < P; j++) arr.add(box(area, 0.02, 0.03, frame, 0, 0, -0.55 + j * ph * 0.75 + ph * 0.25));
  labels.push({ t: `${S} × ${P} = ${S * P} panels (${(S * P * 0.55).toFixed(2)} kW)`, o: arr, y: 0.25 + P * 0.1 });
  const inv = deviceBox(0.7, 0.9, 0.35, '#e6e9ef', 1.75, 0, -0.1, '-- V'); g.add(inv);
  inv.add(box(0.5, 0.05, 0.02, mat('#2563eb'), 0, 0.78, 0.18));
  labels.push({ t: 'Inverter, 10 kW', o: inv, y: 1.05 });
  const curve = new T.CatmullRomCurve3([new T.Vector3(1.1, 0.1, 0.3), new T.Vector3(1.4, 0.06, 0.35), new T.Vector3(1.75, 0.08, 0.1)]);
  g.add(new T.Mesh(new T.TubeGeometry(curve, 20, 0.02, 8), mat('#111111')));
  const therm = new T.Group(); therm.position.set(-1.95, 0, 0.55); g.add(therm);
  therm.add(cyl(0.03, 0.03, 0.5, mat('#e8eef7', { transparent: true, opacity: 0.6 }), 0, 0.3, 0), cyl(0.05, 0.05, 0.08, mat('#e03131'), 0, 0.06, 0));
  const lvl = Math.max(0.03, (+p.t + 10) / 35 * 0.4); therm.add(cyl(0.015, 0.015, lvl, mat('#e03131', { emissive: '#e03131', emissiveIntensity: 0.4 }), 0, 0.1 + lvl / 2, 0));
  labels.push({ t: `Coldest morning ${p.t} °C`, o: therm, y: 0.65 });
  const sunL = new T.PointLight(lin('#fff1c4'), r ? 1.4 : 0.3, 8); sunL.position.set(-0.6, 2.2, 1); g.add(sunL);
  if (r) {
    const s = r.state, l = inv.userData.lcd;
    if (s.over) { l.redraw('ERR V', '#ff5a5a', '#1a0505'); g.add(sparks(1.75, 0.55, 0.12)); const fl = new T.PointLight(lin('#ffb020'), 2, 2); fl.position.set(1.75, 0.6, 0.4); g.add(fl); anim.push(t => (fl.intensity = 1 + Math.sin(t * 30) * 1)); }
    else if (s.low) l.redraw('LOW V', '#ffb347', '#1a1205');
    else if (r.pass) { l.redraw(`${s.out.toFixed(1)} kW`); g.add(flowDots(curve, 6, '#fde047', 0.5)); }
    else l.redraw('CHECK', '#ffb347', '#1a1205');
  }
  return { g, labels, anim, meter: r ? r.meter : '--- V' };
}

function buildBattery(p, r) {
  const g = new T.Group(), labels = [], anim = [];
  const S = +p.s, P = +p.p, cw = Math.min(0.17, 3.2 / S - 0.01), cd = Math.min(0.11, 1.3 / P - 0.02);
  const s = r && r.state;
  const cellMat = mat('#1d4ed8', { roughness: 0.35, metalness: 0.2, emissive: '#000000' });
  const capMat = mat('#e5e7eb', { metalness: 0.5 }), bus = mat('#c77b30', { metalness: 0.8, roughness: 0.3 });
  const pack = new T.Group(); pack.position.set(-0.6, 0, 0); g.add(pack);
  for (let j = 0; j < P; j++) for (let i = 0; i < S; i++) {
    const x = -1.6 + (i + 0.5) * (3.2 / S), z = -0.6 + (j + 0.5) * (1.3 / P);
    pack.add(box(cw, 0.34, cd, cellMat, x, 0.2, z));
    pack.add(box(cw * 0.3, 0.02, cd * 0.3, capMat, x - cw * 0.25, 0.38, z), box(cw * 0.3, 0.02, cd * 0.3, mat('#ef4444'), x + cw * 0.25, 0.38, z));
  }
  for (let i = 0; i <= S; i++) pack.add(box(0.03, 0.012, 1.3 * 0.95, bus, -1.6 + i * (3.2 / S), 0.395, -0.6 + 0.65));
  labels.push({ t: `${S}S${P}P: ${S * P} cells, ${(S * 3.2).toFixed(1)} V`, o: pack, y: 0.6 });
  const bms = box(0.6, 0.03, 0.35, mat('#15803d', { roughness: 0.5 }), 1.35, 0.03, 0.55); g.add(bms);
  for (let i = 0; i < 6; i++) g.add(box(0.06, 0.03, 0.06, mat('#111'), 1.15 + i * 0.08, 0.06, 0.55));
  labels.push({ t: 'BMS', o: bms, y: 0.15 });
  const inv = deviceBox(0.6, 0.8, 0.35, '#e6e9ef', 1.6, 0, -0.35, '48V'); g.add(inv);
  labels.push({ t: `Inverter 40–60 V, load ${p.load} kW`, o: inv, y: 0.95 });
  const bulbMat = new T.MeshStandardMaterial({ color: lin('#fff6d5'), emissive: lin('#ffd27a'), emissiveIntensity: 0, transparent: true, opacity: 0.85 });
  const bulb = new T.Mesh(new T.SphereGeometry(0.1, 16, 12), bulbMat); bulb.position.set(2.25, 0.35, 0.3); g.add(bulb, cyl(0.04, 0.05, 0.2, mat('#9ca3af'), 2.25, 0.15, 0.3));
  const curve = new T.CatmullRomCurve3([new T.Vector3(1.0, 0.4, 0.05), new T.Vector3(1.3, 0.3, -0.15), new T.Vector3(1.6, 0.3, -0.17)]);
  g.add(new T.Mesh(new T.TubeGeometry(curve, 16, 0.025, 8), mat('#ef4444')));
  if (s) {
    const l = inv.userData.lcd;
    if (s.vbad) l.redraw(s.vbad, '#ff5a5a', '#1a0505');
    else if (s.hot) l.redraw('OVER A', '#ff5a5a', '#1a0505');
    else if (!r.pass) l.redraw('LOW kWh', '#ffb347', '#1a1205');
    else l.redraw(r.meter.replace(' ', ''));
    if (s.hot) { cellMat.emissive = lin('#ff3b00'); anim.push(t => (cellMat.emissiveIntensity = 0.5 + 0.35 * Math.sin(t * 4))); g.add(smoke(-0.6, 0.45, 0, '#8a8a8a')); }
    if (r.pass) { bulbMat.emissiveIntensity = 1.6; const bl = new T.PointLight(lin('#ffd27a'), 1.6, 2.5); bl.position.copy(bulb.position); g.add(bl); cellMat.emissive = lin('#16a34a'); cellMat.emissiveIntensity = 0.25; g.add(flowDots(curve, 5, '#86efac', 0.6)); }
  }
  return { g, labels, anim, meter: r ? r.meter : '--.- V' };
}

function buildCable(p, r) {
  const g = new T.Group(), labels = [], anim = [];
  const s = r && r.state;
  const db = new T.Group(); db.position.set(-2.0, 0, -0.2); g.add(db);
  db.add(box(0.9, 1.1, 0.25, mat('#d9dde3', { metalness: 0.3 }), 0, 0.55, 0), box(0.8, 0.12, 0.05, mat('#4b5563'), 0, 0.6, 0.14));
  for (let i = 0; i < 4; i++) db.add(box(0.08, 0.16, 0.08, mat('#f3f4f6'), -0.28 + i * 0.09, 0.6, 0.18));
  const brk = new T.Group(); brk.position.set(0.18, 0.6, 0.15); db.add(brk);
  brk.add(box(0.16, 0.3, 0.12, mat('#f8fafc'), 0, 0, 0));
  const lever = new T.Group(); lever.position.set(0, 0, 0.07); brk.add(lever);
  lever.add(box(0.06, 0.12, 0.04, mat(s && s.trip ? '#ef4444' : '#111827'), 0, 0.06, 0));
  lever.rotation.x = s ? (s.trip ? 0.9 : -0.6) : 0.9;
  labels.push({ t: `Breaker ${p.b} A`, o: brk, y: 0.3 });
  const rad = 0.012 + Math.sqrt(+p.a) * 0.011;
  const hotMat = mat('#2b2b2b', { roughness: 0.5, emissive: '#000000' });
  const curve = new T.CatmullRomCurve3([[-1.8, 0.55, 0.0], [-1.4, 0.15, 0.4], [-0.4, rad + 0.02, 0.55], [0.6, rad + 0.02, 0.3], [1.2, rad + 0.02, 0.6], [1.6, 0.2, 0.35]].map(v => new T.Vector3(...v)));
  const cab = new T.Mesh(new T.TubeGeometry(curve, 60, rad, 12), hotMat); g.add(cab);
  labels.push({ t: `${p.a} mm² cable, ${p.len} m (drawn shorter)`, o: cab, y: 0.2, at: curve.getPointAt(0.45) });
  const load = new T.Group(); load.position.set(1.9, 0, 0.2); g.add(load);
  load.add(box(0.7, 0.7, 0.4, mat('#334155', { metalness: 0.3 }), 0, 0.35, 0));
  const coilMat = mat('#3f3f46', { emissive: '#000000' });
  for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.TorusGeometry(0.08, 0.015, 8, 20), coilMat); c.position.set(-0.2 + i * 0.13, 0.4, 0.205); load.add(c); }
  const lamp = sprite('#ffb066', 0.4, 0); lamp.position.set(0, 0.4, 0.3); load.add(lamp);
  labels.push({ t: `Load ${p.kw} kW (heater)`, o: load, y: 0.85 });
  if (s) {
    if (!s.trip) {
      const k = Math.max(0.2, Math.min(1, (s.vload - 200) / 30));
      coilMat.emissive = lin('#ff6a1a'); coilMat.emissiveIntensity = 1.4 * k; lamp.material.opacity = 0.9 * k;
      g.add(flowDots(curve, 8, '#fde68a', 0.35 + 0.0));
    }
    if (s.hot > 0.05 && !s.trip) {
      hotMat.emissive = lin('#ff2a00');
      anim.push(t => (hotMat.emissiveIntensity = s.hot * (0.6 + 0.3 * Math.sin(t * 5))));
      if (s.hot >= 1) g.add(smoke(-0.2, 0.1, 0.5, '#8a8a8a'));
    }
  }
  return { g, labels, anim, meter: r ? (s.trip ? '0.0 V' : r.meter) : '---.- V' };
}

function buildCool(p, r) {
  const g = new T.Group(), labels = [], anim = [];
  const s = r && r.state;
  const n = Math.min(+p.n, p.fan === 'f120' ? 8 : 12), d = p.fan === 'f120' ? 0.3 : 0.2;
  const ch = new T.Group(); ch.position.set(0, 0, 0); g.add(ch);
  const steel = mat('#9aa4b2', { metalness: 0.6, roughness: 0.35 });
  ch.add(box(3.0, 0.04, 1.6, steel, 0, 0.02, 0), box(3.0, 0.4, 0.03, steel, 0, 0.2, -0.8), box(0.03, 0.4, 1.6, steel, -1.5, 0.2, 0), box(0.03, 0.4, 1.6, steel, 1.5, 0.2, 0));
  labels.push({ t: `Server ${Number(p.w).toLocaleString('en-IN')} W`, o: ch, y: 0.75, at: new T.Vector3(0, 0, -0.3) });
  // Fans along the front edge (z = +0.7), blowing toward the back.
  const fans = [], fanRow = new T.Group(); fanRow.position.set(0, 0.22, 0.7); ch.add(fanRow);
  const span = n * (d + 0.02);
  for (let i = 0; i < n; i++) {
    const f = new T.Group(); f.position.set(-span / 2 + (i + 0.5) * (d + 0.02), 0, 0);
    f.add(box(d, d, 0.08, mat('#1f2937'), 0, 0, 0));
    const rot = new T.Group(); rot.position.z = 0.045;
    for (let b = 0; b < 7; b++) { const bl = box(d * 0.42, d * 0.12, 0.01, mat('#4b5563'), 0, 0, 0); bl.geometry.translate(d * 0.21, 0, 0); bl.rotation.z = b * Math.PI * 2 / 7; bl.rotation.y = 0.35; rot.add(bl); }
    rot.add(cyl(d * 0.14, d * 0.14, 0.02, mat('#111827'), 0, 0, 0)); rot.children[rot.children.length - 1].rotation.x = Math.PI / 2;
    f.add(rot); fans.push(rot); fanRow.add(f);
  }
  labels.push({ t: `${+p.n} × ${p.fan === 'f120' ? '120 mm' : p.fan === 'f80' ? '80 mm' : '80 mm high-speed'} fans`, o: fanRow, y: 0.3 });
  // Eight GPU blocks with heat sinks, coloured by temperature after a test.
  const gpuMats = [];
  for (let i = 0; i < 8; i++) {
    const m = mat('#475569', { metalness: 0.5, roughness: 0.4, emissive: '#000000' }); gpuMats.push(m);
    const x = -1.2 + (i % 4) * 0.8, z = i < 4 ? 0.15 : -0.45;
    ch.add(box(0.6, 0.14, 0.42, m, x, 0.11, z));
    for (let k = 0; k < 8; k++) ch.add(box(0.012, 0.08, 0.4, steel, x - 0.26 + k * 0.075, 0.22, z));
  }
  labels.push({ t: 'GPUs and heat sinks', o: ch, y: 0.4, at: new T.Vector3(1.2, 0, -0.45) });
  const led = new T.Mesh(new T.SphereGeometry(0.035, 12, 10), new T.MeshBasicMaterial({ color: lin('#475569') })); led.position.set(1.35, 0.33, 0.8); ch.add(led);
  if (s) {
    const hot = Math.max(0, Math.min(1, (s.tout - 30) / 30));
    const c = new T.Color().setHSL(0.6 - 0.6 * hot, 0.85, 0.5).convertSRGBToLinear();
    gpuMats.forEach(m => { m.emissive = c; m.emissiveIntensity = 0.35 + 0.5 * hot; });
    led.material.color = lin(r.pass ? '#22c55e' : '#ef4444');
    const spd = Math.min(8, 1 + s.q / 400);
    anim.push((t, dt) => fans.forEach(f => (f.rotation.z += dt * spd * 4)));
    const air = particles(40, () => sprite('#7dd3fc', 0.08, 0.8), (o, i, t) => {
      const k = (o.userData.k + t * 0.06 * spd) % 1;
      o.position.set(-1.3 + ((i * 37) % 26) / 10, 0.15 + ((i * 13) % 5) * 0.05, 0.9 - k * 1.9);
      o.material.color.setHSL(0.55 - 0.55 * hot * k, 0.9, 0.6).convertSRGBToLinear();
      o.material.opacity = 0.8 * Math.sin(k * Math.PI);
    });
    ch.add(air);
    if (!r.pass) anim.push(t => (led.visible = Math.sin(t * 8) > 0));
  }
  return { g, labels, anim, meter: r ? r.meter : '--.- °C' };
}
const BUILD = { led: buildLed, solar: buildSolar, battery: buildBattery, cable: buildCable, cool: buildCool };

// ---------------- The room ----------------
export function createLabRoom(host, ui = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'Interactive 3D lab room with the equipment you designed on the workbench');
  host.prepend(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(); scene.background = lin('#0c1a3d');
  const camera = new T.PerspectiveCamera(45, 1, 0.1, 100);
  const HOME = { pos: new T.Vector3(0.1, 2.95, 4.3), tgt: new T.Vector3(0.1, 1.55, -0.4) };
  camera.position.copy(HOME.pos);
  const controls = new T.OrbitControls(camera, canvas);
  controls.target.copy(HOME.tgt); controls.enableDamping = true; controls.minDistance = 1.6; controls.maxDistance = 11;
  controls.maxPolarAngle = Math.PI * 0.49; controls.minAzimuthAngle = -1.2; controls.maxAzimuthAngle = 1.2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  scene.add(new T.HemisphereLight(lin('#dfe9ff'), lin('#1b2547'), 0.75));
  const key = new T.DirectionalLight(lin('#ffffff'), 0.9); key.position.set(2, 6, 4); scene.add(key);
  const ceil = new T.PointLight(lin('#cfe0ff'), 0.6, 14); ceil.position.set(0, 3.9, 0.5); scene.add(ceil);

  // Floor tiles, walls, skirting
  const tiles = screen(256, 256, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#c9d2e3' : '#aeb9cf'; g.fillRect(i * 64, j * 64, 64, 64); } g.strokeStyle = 'rgba(0,0,0,.15)'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } });
  tiles.redraw(); tiles.tex.wrapS = tiles.tex.wrapT = T.RepeatWrapping; tiles.tex.repeat.set(4, 3);
  const floor = new T.Mesh(new T.PlaneGeometry(14, 10), new T.MeshStandardMaterial({ map: tiles.tex, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wallM = mat('#e3e9f4', { roughness: 0.9 }), wallM2 = mat('#d3ddef', { roughness: 0.9 });
  const back = new T.Mesh(new T.PlaneGeometry(14, 8), wallM); back.position.set(0, 4, -3); scene.add(back);
  const left = new T.Mesh(new T.PlaneGeometry(10, 8), wallM2); left.position.set(-5, 4, 2); left.rotation.y = Math.PI / 2; scene.add(left);
  const right = new T.Mesh(new T.PlaneGeometry(10, 8), wallM2); right.position.set(5, 4, 2); right.rotation.y = -Math.PI / 2; scene.add(right);
  scene.add(box(14, 0.12, 0.04, mat('#2c4f97'), 0, 0.06, -2.98));
  const ceilP = new T.Mesh(new T.PlaneGeometry(14, 10), mat('#c7d2e6', { roughness: 1 })); ceilP.rotation.x = Math.PI / 2; ceilP.position.set(0, 5.2, 2); scene.add(ceilP);
  for (const x of [-2, 2]) scene.add(box(1.6, 0.05, 0.4, new T.MeshBasicMaterial({ color: lin('#f8fbff') }), x, 5.17, 0.4));

  // Whiteboard with the formulas and, after a test, your numbers.
  const wb = screen(1024, 460, (g, w, h, d) => {
    g.fillStyle = '#fbfcff'; g.fillRect(0, 0, w, h);
    g.fillStyle = d.col; g.fillRect(0, 0, w, 12);
    g.fillStyle = '#0f2452'; g.font = '800 46px Inter, Arial, sans-serif'; g.fillText(d.title, 34, 72);
    g.font = '600 30px ui-monospace, Menlo, Consolas, monospace'; g.fillStyle = '#1d4ed8';
    d.formulas.forEach((t, i) => g.fillText(t, 34, 128 + i * 42));
    g.fillStyle = '#334155'; g.font = '600 26px Inter, Arial, sans-serif';
    const y0 = 140 + d.formulas.length * 42;
    g.fillText(d.lines ? 'Your design, calculated:' : 'Design it, then press "Test my design".', 34, y0);
    g.font = '600 28px ui-monospace, Menlo, Consolas, monospace';
    (d.lines || []).forEach((t, i) => { g.fillStyle = '#0f172a'; g.fillText(t, 34, y0 + 44 + i * 40); });
    if (d.verdict) { g.font = '900 40px Inter, Arial, sans-serif'; g.fillStyle = d.pass ? '#15803d' : '#dc2626'; g.textAlign = 'right'; g.fillText(d.verdict, w - 34, 72); g.textAlign = 'left'; }
  });
  const wbG = new T.Group(); wbG.position.set(-0.4, 2.45, -2.95); scene.add(wbG);
  wbG.add(box(3.7, 1.72, 0.05, mat('#9aa4b2', { metalness: 0.6, roughness: 0.3 })));
  const wbFace = new T.Mesh(new T.PlaneGeometry(3.56, 1.6), new T.MeshBasicMaterial({ map: wb.tex })); wbFace.position.z = 0.03; wbG.add(wbFace);
  wbG.add(box(3.0, 0.04, 0.1, mat('#9aa4b2', { metalness: 0.6 }), 0, -0.88, 0.06));
  [['#dc2626', -0.5], ['#2563eb', -0.3], ['#16a34a', -0.1]].forEach(([c, x]) => { const m = cyl(0.015, 0.015, 0.14, mat(c), x, -0.85, 0.08); m.rotation.z = Math.PI / 2; wbG.add(m); });

  // Status beacon on the wall
  const beaconM = new T.MeshStandardMaterial({ color: lin('#64748b'), emissive: lin('#64748b'), emissiveIntensity: 0.2, transparent: true, opacity: 0.9 });
  const beacon = new T.Group(); beacon.position.set(2.4, 2.9, -2.9); scene.add(beacon);
  beacon.add(cyl(0.12, 0.14, 0.06, mat('#1f2937'), 0, -0.13, 0.12), new T.Mesh(new T.SphereGeometry(0.13, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), beaconM));
  beacon.children[1].position.set(0, -0.1, 0.12);
  const beaconL = new T.PointLight(lin('#64748b'), 0, 4); beaconL.position.set(2.4, 2.7, -2.5); scene.add(beaconL);

  // Shelf with spare parts, a fire extinguisher, a stool: the room should feel like a real lab.
  const shelf = new T.Group(); shelf.position.set(3.4, 0, -2.75); scene.add(shelf);
  const wood = mat('#8b5a2b', { roughness: 0.8 });
  [0.6, 1.3, 2.0].forEach(y => shelf.add(box(1.6, 0.05, 0.45, wood, 0, y, 0)));
  shelf.add(box(0.05, 2.1, 0.45, wood, -0.78, 1.05, 0), box(0.05, 2.1, 0.45, wood, 0.78, 1.05, 0));
  ['#2563eb', '#f59e0b', '#16a34a', '#db2777', '#0ea5e9', '#64748b'].forEach((c, i) => shelf.add(box(0.28, 0.22, 0.3, mat(c), -0.55 + (i % 3) * 0.55, 0.74 + Math.floor(i / 3) * 0.7, 0)));
  for (let i = 0; i < 5; i++) shelf.add(cyl(0.06, 0.06, 0.25, mat('#1d4ed8'), -0.5 + i * 0.25, 2.15, 0));
  const ext = new T.Group(); ext.position.set(-4.5, 0, -2.5); scene.add(ext);
  ext.add(cyl(0.13, 0.13, 0.7, mat('#dc2626', { roughness: 0.4 }), 0, 0.35, 0), cyl(0.04, 0.04, 0.12, mat('#111'), 0, 0.76, 0));
  scene.add(cyl(0.22, 0.22, 0.05, mat('#1f2937'), 1.9, 0.62, 1.9), cyl(0.03, 0.03, 0.6, mat('#9ca3af', { metalness: 0.7 }), 1.9, 0.31, 1.9));

  // Workbench with an anti-static mat
  const bench = new T.Group(); bench.position.set(0, 0, 0); scene.add(bench);
  bench.add(box(6.0, 0.1, 2.0, mat('#c9a77a', { roughness: 0.7 }), 0, 0.95, -0.2));
  bench.add(box(5.6, 0.012, 1.7, mat('#1e6a7a', { roughness: 0.9 }), 0, 1.006, -0.2));
  for (const x of [-2.85, 2.85]) for (const z of [-1.1, 0.7]) bench.add(box(0.08, 0.95, 0.08, mat('#475569', { metalness: 0.5 }), x, 0.475, z));
  bench.add(box(5.8, 0.04, 1.7, mat('#64748b', { metalness: 0.4 }), 0, 0.25, -0.2));
  // Multimeter at the front-right of the bench shows the key reading of your design.
  const mm = new T.Group(); mm.position.set(2.45, 1.01, 0.55); mm.rotation.x = -0.5; scene.add(mm);
  mm.add(box(0.42, 0.06, 0.66, mat('#f59e0b', { roughness: 0.5 }), 0, 0.03, 0), box(0.34, 0.065, 0.5, mat('#111827'), 0, 0.035, 0.02));
  const mmS = lcd('----', '#0f172a', '#c8d6c0');
  const mmF = new T.Mesh(new T.PlaneGeometry(0.3, 0.12), new T.MeshBasicMaterial({ map: mmS.tex })); mmF.rotation.x = -Math.PI / 2; mmF.position.set(0, 0.07, -0.12); mm.add(mmF);
  const knob = cyl(0.07, 0.07, 0.03, mat('#374151'), 0, 0.075, 0.12); mm.add(knob);

  const stage = new T.Group(); stage.position.set(0, 1.012, -0.2); scene.add(stage);

  // ---- State
  const state = { visible: true, labels: true };
  let cur = null, anim = [], labels = [], t0 = 0;
  const labelHost = ui.labels;

  function dispose(o) { o.traverse(c => { c.geometry && c.geometry.dispose(); for (const m of [].concat(c.material || [])) { m.map && m.map !== glowTex() && m.map.dispose(); m.dispose(); } }); }
  function setBeacon(mode) {
    const c = mode === 'pass' ? '#22c55e' : mode === 'fail' ? '#ef4444' : '#64748b';
    beaconM.color = lin(c); beaconM.emissive = lin(c); beaconM.emissiveIntensity = mode ? 1.2 : 0.2; beaconL.color = lin(c); beaconL.intensity = mode ? 1.2 : 0;
  }

  function show(exp, params, result) {
    if (cur) { stage.remove(cur.g); dispose(cur.g); }
    cur = BUILD[exp.id](params, result || null);
    stage.add(cur.g);
    anim = cur.anim; t0 = 0;
    mmS.redraw(cur.meter, '#0f172a', '#c8d6c0');
    wb.redraw({ title: exp.name, col: exp.col, formulas: exp.learn.formulas, lines: result && result.board, verdict: result ? (result.pass ? 'PASS ✓' : 'FAIL ✗') : '', pass: result && result.pass });
    setBeacon(result ? (result.pass ? 'pass' : 'fail') : '');
    if (labelHost) {
      labelHost.textContent = '';
      labels = cur.labels.map(l => { const el = document.createElement('span'); el.className = 'dllbl'; el.textContent = l.t; labelHost.appendChild(el); return { ...l, el }; });
    }
    // Draw one frame of each animation so a paused (reduced-motion) scene still shows the result.
    for (const f of anim) f(0.3, 0);
    cur.g.traverse(o => o.userData.update && o.userData.update(0.3, 0));
  }

  const ro = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = Math.min(72, Math.max(42, 2 * Math.atan(0.62 / camera.aspect) * 180 / Math.PI)); camera.updateProjectionMatrix();
  });
  ro.observe(host);
  new IntersectionObserver(es => { state.visible = es[0].isIntersecting; }).observe(host);

  const clock = new T.Clock(), v = new T.Vector3();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (!state.visible || document.hidden) return;
    if (!reduce && cur) {
      t0 += dt;
      for (const f of anim) f(t0, dt);
      cur.g.traverse(o => o.userData.update && o.userData.update(t0, dt));
    }
    controls.update();
    renderer.render(scene, camera);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const l of labels) {
      if (l.at) v.copy(l.at).add(stage.position); else l.o.getWorldPosition(v);
      v.y += l.y; v.project(camera);
      const off = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      l.el.hidden = off || !state.labels;
      if (!off) { const half = (l.ew ||= l.el.offsetWidth) / 2 + 4, x = Math.min(w - half, Math.max(half, ((v.x + 1) / 2) * w)); l.el.style.transform = `translate(${x}px,${((1 - v.y) / 2) * h}px) translate(-50%,-100%)`; }
    }
  }
  requestAnimationFrame(frame);

  return {
    show,
    home() { camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt); controls.update(); },
    setLabels(on) { state.labels = on; }
  };
}
