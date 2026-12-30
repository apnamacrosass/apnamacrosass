// The stage: one canvas for all four modes. Camera that is turned with a finger, light for the dark and the bright room,
// taps, and a loop that only draws when something changed. World: millimetres, y up.
import { clamp, colour, isDark, again, still, whileSeen } from '../kit.js';
const T = window.THREE, ease = t => 1 - (1 - t) ** 3;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(26, 1, 20, 4000); this.view = { az: 0, el: 0.6, far: 420, x: 0, y: 10, z: 0 }; this.goal = { ...this.view }; this.free = { left: 0, right: 0, top: 0, bottom: 0 }; this.jobs = new Set(); this.work = []; this.dirty = 3; this.hand = null; this.limits = { el: [0.08, 1.52], far: [70, 900] }; this.zoomOpen = false; this.frames = 0;
    const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); r.info.autoReset = false;
    this.ratio = Math.min(2, devicePixelRatio || 1); this.lights(); this.theme(); again(() => { this.theme(); this.dirty = 3; }); this.pointers(); new ResizeObserver(() => this.size()).observe(canvas); this.size();
    whileSeen(canvas, (t, step) => this.tick(t, step)); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onlost?.(); }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.theme(); this.touch(); });
  }
  touch(shadow = false) { this.dirty = Math.max(this.dirty, 1); if (shadow) this.shade = true; }

  // ---- light ----
  lights() {
    const s = this.scene; this.sky = new T.HemisphereLight(0xffffff, 0xffffff, 0.5); this.lamp = new T.SpotLight(0xffffff, 1, 0, 0.5, 0.75, 0); this.sun = new T.DirectionalLight(0xffffff, 1); this.rim = new T.DirectionalLight(0xffffff, 0.3); this.power = 1;
    for (const l of [this.lamp, this.sun]) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.12; s.add(l, l.target); } this.lamp.shadow.radius = 3; this.sun.shadow.radius = 3; const c = this.sun.shadow.camera; c.left = c.bottom = -130; c.right = c.top = 130; c.near = 40; c.far = 900; this.lamp.shadow.camera.near = 60; this.lamp.shadow.camera.far = 700; s.add(this.sky, this.rim); this.aim(0, 0, 0);
  }
  aim(x, y, z, wide = 1) { this.lamp.position.set(x - 46, y + 330, z + 24); this.lamp.target.position.set(x, y, z); this.lamp.angle = Math.atan(150 * wide / 330); this.sun.position.set(x - 190, y + 320, z + 130); this.sun.target.position.set(x, y, z); this.rim.position.set(x + 260, y + 120, z - 260); for (const l of [this.lamp, this.sun, this.rim]) l.target?.updateMatrixWorld(); this.touch(true); }
  theme() {
    const dark = this.dark = isDark(); this.lamp.visible = this.lamp.castShadow = dark; this.sun.visible = this.sun.castShadow = !dark; this.lamp.color.set(colour('--bl-lamp')); this.sun.color.set(colour('--bl-lamp')); this.sky.color.set(colour('--bl-sky')); this.sky.groundColor.set(colour('--bl-floor')); this.rim.color.set(colour('--bl-rim'));
    this.level = dark ? { lamp: 1.3, sun: 0, sky: 0.55, rim: 0.65, env: 0.82, out: 1.05 } : { lamp: 0, sun: 1.05, sky: 0.62, rim: 0.12, env: 0.66, out: 1.02 }; this.dim(this.power);
    this.env?.dispose(); this.envs ??= new T.PMREMGenerator(this.renderer); this.env = this.envs.fromScene(surroundings(dark), 0.02, 1, 2000); this.scene.environment = this.env.texture; for (const f of this.themed ?? []) f(dark); this.shade = true;
  }
  // 1 = normal light, 0 = night. Used by the light sensor project.
  dim(p) { this.power = p; const l = this.level; this.lamp.intensity = l.lamp * p; this.sun.intensity = l.sun * p; this.sky.intensity = l.sky * (0.12 + 0.88 * p); this.rim.intensity = l.rim * (0.3 + 0.7 * p); this.renderer.toneMappingExposure = l.out; this.scene.traverse(o => { if (o.material && 'envMapIntensity' in o.material) o.material.envMapIntensity = l.env * (0.06 + 0.94 * p) * (o.userData.shine ?? 1); }); this.touch(); }
  onTheme(f) { (this.themed ??= new Set()).add(f); f(this.dark); }

  // ---- size and camera ----
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.onsize?.(); this.dirty = 2; }
  look() {
    const v = this.view, c = this.camera, f = this.free, k = Math.cos(v.el); c.position.set(v.x + Math.sin(v.az) * k * v.far, v.y + Math.sin(v.el) * v.far, v.z + Math.cos(v.az) * k * v.far); c.up.set(0, 1, 0); if (k < 0.02) c.up.set(-Math.sin(v.az), 0, -Math.cos(v.az)); c.lookAt(v.x, v.y, v.z);
    const x = (f.right - f.left) / 2, y = (f.bottom - f.top) / 2; c.setViewOffset(this.w, this.h, x, y, this.w, this.h); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  }
  // The view that shows a box completely inside the free part of the stage
  fit(box, az, el, room = 0.94, least = 60) {
    const w = this.w - this.free.left - this.free.right, h = this.h - this.free.top - this.free.bottom, ty = Math.tan(this.camera.fov * Math.PI / 360), tx = ty * w / this.h * room, th = ty * h / this.h * room, m = box.getCenter(new T.Vector3()), dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), right = new T.Vector3(Math.cos(az), 0, -Math.sin(az)), up = new T.Vector3().crossVectors(dir, right), p = new T.Vector3(); let far = least;
    const corners = Array.from({ length: 8 }, (_, i) => new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
    for (let n = 0; n < 6; n++) { far = least; for (const c of corners) { p.subVectors(c, m); const x = Math.abs(p.dot(right)), y = Math.abs(p.dot(up)), z = p.dot(dir); far = Math.max(far, x / tx + z, y / th + z); } let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const c of corners) { p.subVectors(c, m); const z = far - p.dot(dir), x = p.dot(right) / z, y = p.dot(up) / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } m.addScaledVector(right, (x0 + x1) / 2 * far).addScaledVector(up, (y0 + y1) / 2 * far); }
    return { az, el, far, x: m.x, y: m.y, z: m.z };
  }
  go(to, ms = 700) { // a flight of the camera; the finger can interrupt it
    const g = this.goal; let d = (to.az ?? g.az) - this.view.az; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; Object.assign(g, to); if (to.az !== undefined) g.az = this.view.az + d; this.flight?.(); if (still || !ms) { Object.assign(this.view, g); this.touch(); return; }
    const from = { ...this.view }; this.flight = this.tween(ms, t => { for (const k in from) this.view[k] = from[k] + (g[k] - from[k]) * t; });
  }
  turn(az, el = 0) { this.stopFlight(); this.goal.az += az; this.goal.el = clamp(this.goal.el + el, ...this.limits.el); this.touch(); }
  zoom(f) { this.stopFlight(); this.goal.far = clamp(this.goal.far * f, ...this.limits.far); this.touch(); }
  stopFlight() { if (this.flight) { this.flight(); this.flight = null; Object.assign(this.goal, this.view); } }

  // ---- time ----
  tween(ms, f, done) { let t = 0; const job = step => { t += step * 1000; const k = Math.min(1, t / ms); f(ease(k)); if (k >= 1) { this.jobs.delete(job); done?.(); } }; if (still || !ms) { f(1); done?.(); this.touch(); return () => {}; } this.jobs.add(job); return () => this.jobs.delete(job); }
  tick(time, step) {
    if (this.lost || !this.w) return; this.clock = time; if (this.jobs.size) { for (const j of [...this.jobs]) j(step); this.touch(); }
    if (!this.flight || !this.jobs.size) { const k = still ? 1 : 1 - Math.exp(-step * 13); let moved = 0; for (const n in this.goal) { const d = this.goal[n] - this.view[n]; if (Math.abs(d) > 1e-4) { this.view[n] += d * k; moved = 1; } } if (moved) this.touch(); }
    if (this.mode?.frame?.(time, step)) this.touch(); const f = this.work.shift(); if (f) { f(); this.touch(); } if (!this.dirty) { this.calm = 0; return; } this.dirty--; this.draw(); this.pace(step);
  }
  draw() { this.look(); const r = this.renderer; r.info.reset(); if (this.shade) { r.shadowMap.needsUpdate = true; this.shade = false; } this.mode?.before?.(); r.setViewport(0, 0, this.w, this.h); r.setScissorTest(false); r.render(this.scene, this.camera); this.frames++; this.after?.(); this.mode?.after?.(); }
  // When a phone cannot keep up, the picture gets a little coarser instead of jerky
  pace(step) { this.calm = (this.calm ?? 0) + 1; if (this.calm < 12) { this.slow = 0; return; } this.slow = (this.slow ?? 0) * 0.94 + (step > 0.024 ? 0.06 : 0); if (this.slow > 0.7 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.35); this.calm = this.slow = 0; this.size(); } }

  // ---- finger and mouse ----
  spot(e) { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  ray(x, y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera); return r.ray; }
  project(v) { const p = v.clone().project(this.camera); return [(p.x + 1) / 2 * this.w, (1 - p.y) / 2 * this.h, p.z]; }
  ground(x, y, high = 0) { const r = this.ray(x, y), t = (high - r.origin.y) / r.direction.y; return t > 0 ? r.origin.clone().addScaledVector(r.direction, t) : null; }
  pointers() {
    const c = this.canvas, on = new Map(); let moved = 0, start = 0, two = null;
    c.addEventListener('pointerdown', e => { if (e.button > 0 && e.pointerType === 'mouse') return; const p = this.spot(e); on.set(e.pointerId, p); if (on.size === 1) { moved = 0; start = performance.now(); this.hand = this.mode?.grab?.(...p, e) ? 'mode' : 'view'; try { c.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } } else { if (this.hand === 'mode') this.mode?.drop?.(null); this.hand = 'two'; two = null; } this.zoomOpen = true; });
    c.addEventListener('pointermove', e => { const p = this.spot(e), q = on.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') this.mode?.hover?.(...p); return; } const dx = p[0] - q[0], dy = p[1] - q[1]; on.set(e.pointerId, p); moved += Math.abs(dx) + Math.abs(dy);
      if (this.hand === 'mode') this.mode.drag?.(...p, dx, dy, moved); else if (this.hand === 'view' && moved > (e.pointerType === 'mouse' ? 3 : 8)) { if (this.mode?.swipe) this.mode.swipe(dx, dy); else this.turn(-dx * 0.0075, dy * 0.006); }
      else if (on.size === 2) { const [a, b] = [...on.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (two) { this.zoom(clamp(two[0] / d, 0.8, 1.25)); this.slide(m[0] - two[1], m[1] - two[2]); } two = [d, ...m]; } });
    const up = e => { if (!on.has(e.pointerId)) return; const p = this.spot(e), hand = this.hand; on.delete(e.pointerId); if (on.size) return; const tap = e.type === 'pointerup' && moved < (e.pointerType === 'mouse' ? 5 : 12) && performance.now() - start < 700; this.hand = null; if (hand === 'mode') this.mode.drop?.(e.type === 'pointerup' ? p : null, tap); else if (hand === 'view') { if (tap) this.mode?.tap?.(...p, e.pointerType !== 'mouse'); else this.mode?.swiped?.(); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !on.size) { this.zoomOpen = false; this.mode?.hover?.(null); } });
    c.addEventListener('wheel', e => { if (!(e.ctrlKey || this.zoomOpen) || this.mode?.swipe) return; e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -90, 90) * 0.0016 * (e.ctrlKey ? 3 : 1))); }, { passive: false });
  }
  slide(dx, dy) { const v = this.view, s = 2 * v.far * Math.tan(this.camera.fov * Math.PI / 360) / this.h, a = Math.sin(v.az), b = Math.cos(v.az), up = 1 / Math.max(0.35, Math.sin(v.el)), g = this.goal, x = g.x - (dx * b + dy * up * a) * s, z = g.z - (-dx * a + dy * up * b) * s, m = this.limits.range ?? [-90, 90, -90, 90]; this.stopFlight(); g.x = clamp(x, m[0], m[1]); g.z = clamp(z, m[2], m[3]); this.touch(); }

  // An enlarged picture of the place under the finger. Call it before the stage is drawn.
  peek(x, y, r, out) { const c = this.camera, R = this.renderer, p = this.ratio, f = this.free, s = Math.min(out.width, this.w * p, this.h * p) / p; c.setViewOffset(this.w, this.h, (f.right - f.left) / 2 + x - r, (f.bottom - f.top) / 2 + y - r, 2 * r, 2 * r); R.setViewport(0, 0, s, s); R.setScissor(0, 0, s, s); R.setScissorTest(true); R.clear(); R.render(this.scene, c); const d = out.getContext('2d'); d.clearRect(0, 0, out.width, out.height); d.drawImage(this.canvas, 0, this.canvas.height - s * p, s * p, s * p, 0, 0, out.width, out.height); R.setScissorTest(false); this.look(); }

  // A small picture of one thing, drawn by the same renderer: for the parts tray. Call it from stage.work, because the stage is drawn again right after it.
  snap(thing, canvas, { az = 0.6, el = 0.75, room = 0.86 } = {}) {
    const w = canvas.width, h = canvas.height, r = this.renderer, cam = new T.PerspectiveCamera(22, w / h, 1, 3000), s = this.snapScene ??= (() => { const q = new T.Scene(), l = new T.DirectionalLight(0xfff1dd, 1.5), m = new T.DirectionalLight(0xdfeaff, 0.5); l.position.set(-2, 4, 2.4); m.position.set(3, 1, -2); q.add(l, m, new T.HemisphereLight(0xffffff, 0x8a8f96, 0.55)); return q; })(); s.environment = this.env.texture; s.add(thing);
    const box = new T.Box3().setFromObject(thing), old = [this.camera, this.w, this.h, this.free]; this.camera = cam; this.w = w; this.h = h; this.free = { left: 0, right: 0, top: 0, bottom: 0 }; const v = this.fit(box, az, el, room, 14); [this.camera, this.w, this.h, this.free] = old; const k = Math.cos(v.el); cam.position.set(v.x + Math.sin(v.az) * k * v.far, v.y + Math.sin(v.el) * v.far, v.z + Math.cos(v.az) * k * v.far); cam.lookAt(v.x, v.y, v.z);
    const p = this.ratio, W = Math.min(this.w * p, w), H = Math.min(this.h * p, h); r.setViewport(0, 0, W / p, H / p); r.setScissor(0, 0, W / p, H / p); r.setScissorTest(true); r.clear(); r.render(s, cam); const c = canvas.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(this.canvas, 0, this.canvas.height - H, W, H, 0, 0, w, h); r.setScissorTest(false); s.remove(thing); this.dirty = Math.max(this.dirty, 1);
  }
}

// What the metal parts mirror: a dark room with one warm lamp, or a bright one with a window
function surroundings(dark) {
  const s = new T.Scene(), add = (w, h, d, x, y, z, c, much = 1) => { const m = new T.MeshBasicMaterial({ color: new T.Color(c).convertSRGBToLinear().multiplyScalar(much), side: T.DoubleSide }), b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); s.add(b); return b; };
  const room = colour('--bl-room'), floor = colour('--bl-floor');
  if (dark) { add(1000, 1000, 1000, 0, 0, 0, room, 0.7); add(900, 4, 900, 0, -300, 0, floor, 0.5); add(260, 6, 220, -90, 430, 40, '#ffd9a6', 16); add(6, 260, 420, 480, 90, -60, '#7fa4ff', 1.5); add(500, 60, 6, 0, 260, -480, '#ffb469', 1.6); add(6, 90, 300, -480, 120, 120, '#ffcf98', 1.2); }
  else { add(1000, 1000, 1000, 0, 0, 0, room, 0.75); add(900, 4, 900, 0, -300, 0, floor, 0.6); for (const z of [-170, 40, 250]) add(6, 330, 170, -480, 180, z, '#ffffff', 5); add(420, 6, 420, 60, 470, 0, '#ffffff', 2.6); add(6, 500, 300, 480, 0, 0, '#9aa7b5', 0.7); add(300, 300, 6, 100, 40, 480, '#56606b', 0.8); }
  return s;
}
