// The table: a slab with the pieces of one lesson, cables between them and messages that hop from piece to piece.
// Names and speech are real HTML above the drawing, so they stay sharp, can be read aloud and follow the page colours.
// Without 3D the same scene is painted flat with the same camera. Nothing is drawn while nothing moves.
import { el, colour, clamp, lerp, still } from '../kit.js';
import { piece, body, thing, top } from './pieces.js';
import { box, bar, rod } from '../journal/shape.js';
const T = window.THREE, ease = t => t * t * (3 - 2 * t), v = (x, y, z) => new T.Vector3(x, y, z), real = c => new T.Color(c).convertSRGBToLinear();

export function board(canvas, tags) {
  let gl = null; try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { /* painted flat below */ }
  const flat = gl ? null : canvas.getContext('2d'), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, -60, 60), wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), glow = new T.MeshBasicMaterial({ color: '#ffffff' }), alarm = new T.MeshBasicMaterial({ color: '#ffffff' });
  if (gl) { gl.outputEncoding = T.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => draw()); }
  const sky = new T.HemisphereLight('#e4ebff', '#5a5478', 0.78), sun = new T.DirectionalLight('#fff2dc', 1.02); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 3; sun.shadow.bias = -0.0006; scene.add(sky, sun, sun.target);
  const halo = new T.TorusGeometry(0.56, 0.035, 8, 40).rotateX(Math.PI / 2), moving = new Set(); let table = null, seats = new Map(), W = 1, H = 1, angle = 0, side = 0.6, asked = 0, last = 0, trip = 0, mood = '', bounds = [];

  // ---- time ----
  const run = (ms, step) => new Promise(done => { if (still) { step(1); draw(); done(); return; } moving.add({ t: 0, ms, step, done }); draw(); });
  function draw() { if (!asked) asked = requestAnimationFrame(frame); }
  function frame(now) { asked = 0; const dt = moving.size ? Math.min(60, now - last || 16) : 16; last = now; for (const m of [...moving]) { m.t = Math.min(1, m.t + dt / m.ms); m.step(m.t); if (m.t >= 1) { moving.delete(m); m.done(); } } paint(); if (moving.size) draw(); }
  function stop() { trip++; for (const m of [...moving]) { moving.delete(m); m.step(1); m.done(); } for (const x of [...scene.children]) if (x.userData.trip) scene.remove(x); tags.querySelectorAll('.ct-tag').forEach(x => x.remove()); }

  // ---- camera: seen from above at an angle, always as large as the box allows ----
  const view = (az = side + angle) => { const tilt = W > H * 1.2 ? 0.6 : 0.74; return [az, tilt, v(Math.cos(az), 0, -Math.sin(az)), v(-Math.sin(az) * Math.sin(tilt), Math.cos(tilt), -Math.cos(az) * Math.sin(tilt))]; };
  const PAD = [10, 40, 10, 14], extent = ([, , right, up]) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of bounds) { const x = p.dot(right), y = p.dot(up); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [Math.max((x1 - x0) / Math.max(50, W - PAD[0] - PAD[2]), (y1 - y0) / Math.max(50, H - PAD[1] - PAD[3])), (x0 + x1) / 2, (y0 + y1) / 2]; };
  const turnBest = () => { let best = 1e9; for (let a = 0.3; a < 1.12; a += 0.04) { const [unit] = extent(view(a)), cost = unit * (1 + Math.abs(a - 0.55) * 0.12); if (cost < best) { best = cost; side = a; } } }; // the angle that shows this table largest
  function aim() {
    const now = view(), [az, tilt, right, up] = now, [unit, cx, middle] = extent(now), cy = middle + (PAD[1] - PAD[3]) / 2 * unit, mid = right.clone().multiplyScalar(cx).addScaledVector(up, cy);
    cam.left = -W / 2 * unit; cam.right = W / 2 * unit; cam.top = H / 2 * unit; cam.bottom = -H / 2 * unit; cam.position.copy(mid).add(v(Math.sin(az) * Math.cos(tilt), Math.sin(tilt), Math.cos(az) * Math.cos(tilt)).multiplyScalar(20)); cam.lookAt(mid); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return az;
  }
  const spot = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const put = (n, x, y) => { n.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; n.style.visibility = 'visible'; };
  function paint() {
    const az = aim(); for (const x of scene.children) if (x.userData.face) x.rotation.y = az * 0.85 + (x.userData.sway ?? 0);
    for (const s of seats.values()) { const [x, y] = spot(v(s.x, 0, s.z)), front = spot(v(s.x + Math.sin(az) * 0.5, 0, s.z + Math.cos(az) * 0.5)); put(s.name, clamp(x - s.name.offsetWidth / 2, 2, W - s.name.offsetWidth - 2), Math.min(front[1] + 1, H - 24)); if (s.say) { const t = spot(v(s.x, s.high + 0.1, s.z)), w = s.say.offsetWidth, h = s.say.offsetHeight, left = clamp(t[0] - w / 2, 4, Math.max(4, W - w - 4)); put(s.say, left, Math.max(4, t[1] - h - 6)); s.say.style.setProperty('--tip', `${Math.round(clamp(t[0] - left, 12, w - 12))}px`); } s.point = [x, y]; }
    const said = [...seats.values()].filter(s => s.say).map(s => s.say.getBoundingClientRect()); for (const s of seats.values()) { const n = s.name.getBoundingClientRect(); s.name.classList.toggle('under', said.some(b => n.left < b.right - 4 && n.right > b.left + 4 && n.top < b.bottom - 3 && n.bottom > b.top + 3)); }
    for (const x of scene.children) if (x.userData.tag) { const [px, py] = spot(x.position.clone().add(v(0, 0.28, 0))), t = x.userData.tag; put(t, clamp(px - t.offsetWidth / 2, 2, W - t.offsetWidth - 2), Math.max(2, py - t.offsetHeight)); }
    if (gl) gl.render(scene, cam); else sketch();
  }
  function sketch() { // no 3D on this device: table, cables and pieces as plain shapes
    const r = canvas.width / W; flat.setTransform(r, 0, 0, r, 0, 0); flat.clearRect(0, 0, W, H); if (!table) return; const poly = list => { flat.beginPath(); list.forEach(p => flat.lineTo(...spot(p))); flat.closePath(); }; const [a, b, c, d] = table.userData.area; poly([v(a, 0, b), v(c, 0, b), v(c, 0, d), v(a, 0, d)]); flat.fillStyle = colour('--cy-top'); flat.fill(); flat.lineWidth = 4; flat.strokeStyle = { bad: '#e5384f', good: '#22b365' }[mood] ?? '#4f8cff'; flat.stroke();
    flat.lineWidth = 3; flat.strokeStyle = colour('--cy-cable'); for (const [p, q] of table.userData.links) { flat.beginPath(); flat.moveTo(...spot(v(p.x, 0, p.z))); flat.lineTo(...spot(v(q.x, 0, q.z))); flat.stroke(); }
    for (const s of [...seats.values()].sort((p, q) => p.z - q.z)) if (s.mesh.visible) { const [x, y] = spot(v(s.x, 0, s.z)); flat.fillStyle = s.type === 'attacker' ? '#e5384f' : s.type === 'person' ? '#12b3a2' : '#3f77e0'; flat.beginPath(); flat.arc(x, y - 14, 17, 0, 7); flat.fill(); flat.fillStyle = '#fff'; flat.font = '700 17px Archivo, sans-serif'; flat.textAlign = 'center'; flat.fillText(s.label[0], x, y - 8); }
    for (const x of scene.children) if (x.userData.trip || x.userData.kept) { const [px, py] = spot(x.position); flat.fillStyle = '#f0b429'; flat.beginPath(); flat.arc(px, py, 8 * x.scale.x, 0, 7); flat.fill(); }
  }

  // ---- one lesson ----
  function set(actors, links) {
    stop(); for (const x of [...scene.children]) if (!x.isLight && x !== sun.target) { scene.remove(x); if (x.userData.own) x.geometry.dispose(); } tags.replaceChildren(); seats = new Map(); mood = '';
    const xs = actors.map(a => a.x), ys = actors.map(a => a.y), area = [Math.min(...xs) - 0.85, Math.min(...ys) - 0.8, Math.max(...xs) + 0.85, Math.max(...ys) + 0.9], w = area[2] - area[0], d = area[3] - area[1], cx = (area[0] + area[2]) / 2, cz = (area[1] + area[3]) / 2;
    for (const a of actors) { const m = new T.Mesh(body(a.type, a.id), wood); m.castShadow = m.receiveShadow = true; m.position.set(a.x, 0, a.y); const o = new T.Mesh(halo, glow); o.position.set(a.x, 0.03, a.y); o.visible = false; scene.add(m, o); const name = el('span.ct-name', { 'data-type': a.type }, a.name); tags.append(name); seats.set(a.id, { mesh: m, halo: o, x: a.x, z: a.y, high: top(a.type), type: a.type, label: a.name, name }); m.visible = !a.later; name.hidden = !!a.later; }
    const cable = colour('--cy-cable'), line = colour('--cy-line'), parts = [[box(w, 0.16, d, 0.3, 0.03), colour('--cy-top'), cx, -0.16, cz]]; for (let i = Math.ceil(area[0] + 0.1); i < area[2]; i++) parts.push([new T.BoxGeometry(0.014, 0.004, d - 0.3), line, i, 0.001, cz]); for (let i = Math.ceil(area[1] + 0.1); i < area[3]; i++) parts.push([new T.BoxGeometry(w - 0.3, 0.004, 0.014), line, cx, 0.001, i]);
    const pairs = links.map(([a, b, air]) => { const p = seats.get(a), q = seats.get(b), from = v(p.x, 0.02, p.z), to = v(q.x, 0.02, q.z); if (air) { const n = Math.round(from.distanceTo(to) / 0.17); for (let i = 2; i < n - 1; i++) parts.push([rod(0.032, 0.012, 10), cable, lerp(p.x, q.x, i / n), 0.01, lerp(p.z, q.z, i / n)]); } else parts.push([bar(from, to, 0.03, 8), cable]); return [p, q]; });
    table = new T.Mesh(piece(parts), wood); table.receiveShadow = true; table.userData = { own: true, area, links: pairs }; const rim = new T.Mesh(box(w + 0.09, 0.07, d + 0.09, 0.34, 0.02), alarm); rim.position.set(cx, -0.215, cz); rim.userData.own = true; scene.add(table, rim);
    sun.position.set(cx - 4, 9, cz + 5); sun.target.position.set(cx, 0, cz); const r = Math.hypot(w, d) / 2 + 0.7; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 22 }); sun.shadow.camera.updateProjectionMatrix();
    bounds = []; for (const x of [area[0], area[2]]) for (const z of [area[1], area[3]]) bounds.push(v(x, -0.22, z)); for (const a of actors) bounds.push(v(a.x, top(a.type) + 0.1, a.y), v(a.x - 0.4, 0, a.y + 0.7), v(a.x + 0.4, 0, a.y + 0.7)); turnBest(); light(''); draw();
  }
  function light(to) { mood = to; const goal = real({ bad: '#ff3d55', good: '#1fc877' }[to] ?? '#4f8cff'), from = alarm.color.clone(); run(420, t => alarm.color.copy(from).lerp(goal, ease(t))); }

  // What a step shows without any movement: who is there, who fell, what lies beside whom, who is marked, who speaks.
  function show({ here, fallen, kept, mark = [], bubble = {}, danger = '' }) {
    for (const [id, s] of seats) {
      const on = here.has(id), down = fallen.has(id); if (on && !s.mesh.visible) { s.mesh.visible = true; run(420, t => { s.mesh.position.y = (1 - ease(t)) * 1.6; s.mesh.scale.setScalar(0.5 + 0.5 * ease(t)); }); } else if (!on) s.mesh.visible = false; s.name.hidden = !on;
      if (down !== !!s.down) { s.down = down; const from = s.mesh.rotation.z; run(520, t => { s.mesh.rotation.z = lerp(from, down ? -1.45 : 0, ease(t)); s.mesh.position.y = down ? 0.2 * ease(t) : s.mesh.position.y; if (!down) s.mesh.position.y = 0; }); }
      s.halo.visible = on && mark.includes(id); if (s.halo.visible) glow.color.copy(real(s.type === 'attacker' ? '#ff3d55' : '#ffc233')); s.say?.remove(); s.say = null; if (bubble[id] && on) { s.say = el('span.ct-say', { 'data-type': s.type }, bubble[id]); tags.append(s.say); }
    }
    for (const x of [...scene.children]) if (x.userData.kept) scene.remove(x); const at = {}; for (const [id, kind] of kept) { const s = seats.get(id); if (!s || !here.has(id)) continue; const i = at[id] = (at[id] ?? -1) + 1, m = new T.Mesh(thing(kind), wood); m.castShadow = true; m.position.set(s.x + 0.52 - (i % 2) * 0.02, 0.24, s.z + 0.3 - i * 0.42); m.scale.setScalar(0.8); m.userData = { kept: true, face: true }; scene.add(m); }
    if (danger !== mood) light(danger); draw();
  }
  const seat = (id, first) => { const s = seats.get(id); return v(s.x, first ? 0.5 : s.high + 0.24, s.z); };
  async function send({ path, what, label, copy }) { // a message goes from piece to piece; copy: somebody on the way gets a copy
    const mine = trip, points = path.map((id, i) => seat(id, i === 0 || i === path.length - 1)), long = points.map((p, i) => (i ? Math.max(0.6, p.distanceTo(points[i - 1])) : 0)), all = long.reduce((a, b) => a + b, 0), m = new T.Mesh(thing(what), wood); m.castShadow = true; m.userData = { trip: true, face: true }; scene.add(m);
    if (label) { m.userData.tag = el('span.ct-tag', { 'data-what': what }, label); tags.append(m.userData.tag); } let part = 1, gone = 0, spy = null;
    await run(clamp(all * 520, 900, 3400), t => { const d = ease(t) * all; while (part < points.length - 1 && d > gone + long[part]) gone += long[part++]; const k = clamp((d - gone) / long[part], 0, 1); m.position.lerpVectors(points[part - 1], points[part], k); m.position.y += Math.sin(k * Math.PI) * 0.34; m.userData.sway = Math.sin(d * 5) * 0.12; m.scale.setScalar(1.15 * Math.min(1, t * 9, 0.25 + (1 - t) * 9)); if (copy && !spy && part >= Math.min(2, points.length - 1) && mine === trip) spy = send({ path: [path[Math.min(1, path.length - 2)], copy], what, label }); });
    scene.remove(m); m.userData.tag?.remove(); await spy; if (mine !== trip) return; const end = seats.get(path.at(-1)); if (end && !end.down) await run(200, t => { end.mesh.scale.set(1 + Math.sin(t * Math.PI) * 0.08, 1 - Math.sin(t * Math.PI) * 0.09, 1 + Math.sin(t * Math.PI) * 0.08); });
  }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W = w; H = h; const r = Math.min(2, devicePixelRatio || 1); if (gl) { gl.setPixelRatio(r); gl.setSize(W, H, false); } else { canvas.width = W * r; canvas.height = H * r; } if (bounds.length) turnBest(); draw(); }
  let from = null; canvas.addEventListener('pointerdown', e => { from = [e.clientX, angle]; }); addEventListener('pointerup', () => { from = null; }); addEventListener('pointercancel', () => { from = null; }); addEventListener('pointermove', e => { if (from && Math.abs(e.clientX - from[0]) > 3) { angle = clamp(from[1] + (from[0] - e.clientX) * 0.006, -0.75, 0.75); draw(); } });
  new ResizeObserver(size).observe(canvas); size();
  return { set, show, send, stop, draw, flat: !gl, turn(d) { angle = clamp(angle + d, -0.75, 0.75); draw(); } };
}
