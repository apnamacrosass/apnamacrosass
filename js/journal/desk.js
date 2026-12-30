// The 3D desk: scene, light, camera and small scenes (a sheet is taken, filed, the telephone rings).
// It draws only when something has changed, so an open journal does not empty the battery.
import { machine, SHEET } from './machine.js';
import { things } from './things.js';
import { box } from './shape.js';
const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z), ease = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const HITS = { machine: [V(0, 0.95, 0.35), V(3.8, 1.9, 3.5)], blank: [V(0, 0.25, 0), V(2.3, 0.6, 3.1)], tray: [V(0, 0.35, 0), V(2.8, 0.9, 2)], phone: [V(0, 0.7, 0), V(1.9, 1.5, 2)], lamp: [V(0, 1.3, 0.2), V(1.8, 2.7, 1)] };
const LABEL = { machine: V(0, 0.2, 2.15), blank: V(0, 0.36, 1.62), tray: V(0, 0.5, 1.05), phone: V(0, 0.1, 1.15), lamp: V(0, 0.1, 0.72) }; // where the name of a thing is shown

function reflections(renderer, morning) { // a small room that metal and lacquer can mirror
  const s = new T.Scene(), g = new T.BoxGeometry(1, 1, 1), p = new T.PMREMGenerator(renderer), all = [g], put = (x, y, z, w, h, d, v, c, side = T.FrontSide) => { const m = new T.MeshBasicMaterial({ color: new T.Color(c).convertSRGBToLinear().multiplyScalar(v), side }), o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(w, h, d); s.add(o); all.push(m); };
  if (morning) { put(0, 5, 0, 30, 20, 30, 0.75, '#efe9dc', T.BackSide); put(0, -4.6, 0, 30, 0.4, 30, 0.25, '#7a4a2a'); put(14.6, 6, 2, 0.3, 9, 8, 7, '#fff4e0'); put(-8, 14.6, 3, 8, 0.3, 6, 2.4, '#ffffff'); put(0, 5, 14.6, 12, 8, 0.3, 0.6, '#cfd8e6'); }
  else { put(0, 5, 0, 30, 20, 30, 0.05, '#5a6884', T.BackSide); put(0, -4.6, 0, 30, 0.4, 30, 0.04, '#7a4a2a'); put(-9, 7, -4, 5, 0.3, 3, 14, '#ffc27a'); put(14.6, 6, 3, 0.3, 8, 3, 2.6, '#7fa4e6'); put(14.6, 6, 7, 0.3, 8, 3, 2.6, '#7fa4e6'); put(-3, 9, 14.6, 9, 2.2, 0.3, 1.1, '#ffdcae'); }
  const t = p.fromScene(s, 0.03, 0.1, 60).texture; p.dispose(); all.forEach(x => x.dispose()); return t;
}

export function desk(canvas, { still = false, onDraw } = {}) { // → null when this device cannot draw 3D
  let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 0.3, 60), all = things(scene), m = machine(), place = { ...all.place, machine: m.root }; scene.add(m.root); m.root.position.y = 0.05;
  const sky = new T.HemisphereLight('#46587a', '#1d120a', 0.5), moon = new T.DirectionalLight('#86a6dc', 0.5), sun = new T.DirectionalLight('#fff0d6', 0), work = new T.SpotLight('#ffd7a1', 0, 9, 0.62, 0.9, 1.2); moon.position.set(8, 7, 2); sun.position.set(8, 9, 5); sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.001; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 }); work.position.set(-1.2, 5.4, 3.4); work.target.position.set(0, 1, 0.4); scene.add(sky, moon, sun, work, work.target);
  const proxies = Object.entries(HITS).map(([name, [at, size]]) => { const h = new T.Mesh(new T.BoxGeometry(size.x, size.y, size.z)); h.position.copy(at); h.visible = false; h.name = name; place[name].add(h); return h; });
  const flyer = new T.Mesh(box(SHEET, 0.03, 1.42, 0.01, 0.008), all.materials.leaf); flyer.castShadow = true; flyer.visible = false; scene.add(flyer);
  let stale = true, W = 1, H = 1, tall = false, morning = null, back = '#000000', lampOn = true, room = null, from = null, now = null, goal = null, writing = null, asked = 0, before = 0, dead = false, fine = 2, late = 0, wait = 0; const running = new Map();

  // ---- camera ----------------------------------------------------------------------------------------------------
  const pose = () => { // what the camera should see now
    if (writing) { const S = writing.width / SHEET, fov = 30, d = H / (2 * S * Math.tan(fov * Math.PI / 360)), p = 0.62, look = V(0, 1.44, -0.35); return { pos: V(0, look.y + d * Math.sin(p), look.z + d * Math.cos(p)), look, fov, ox: W / 2 - writing.x, oy: H / 2 - writing.y }; }
    if (tall) { const fov = 40, need = 2.75, d = Math.max(10.6, need / (Math.tan(fov * Math.PI / 360) * W / H) + 1.4), look = V(0, 0.75, 1.0), p = 0.66; return { pos: V(0, look.y + d * Math.sin(p), look.z + d * Math.cos(p)), look, fov, ox: 0, oy: 0 }; }
    const fov = 34, need = 6.5, d = Math.max(9.4, need / (Math.tan(fov * Math.PI / 360) * W / H) + 0.6), look = V(0, 1.32, -0.3), p = 0.35; return { pos: V(0, look.y + d * Math.sin(p), look.z + d * Math.cos(p)), look, fov, ox: 0, oy: 0 };
  };
  const aim = p => { camera.fov = p.fov; camera.aspect = W / H; camera.position.copy(p.pos); camera.lookAt(p.look); if (p.ox || p.oy) camera.setViewOffset(W, H, p.ox, p.oy, W, H); else camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); now = p; };
  const mix = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), look: a.look.clone().lerp(b.look, k), fov: a.fov + (b.fov - a.fov) * k, ox: a.ox + (b.ox - a.ox) * k, oy: a.oy + (b.oy - a.oy) * k });

  // ---- drawing only when needed ----------------------------------------------------------------------------------
  function frame(t) {
    asked = 0; if (dead) return; const dt = Math.min(0.05, (t - before) / 1000 || 0.016); before = t; let more = false;
    for (const [name, a] of [...running]) { a.t = still ? 1 : Math.min(1, a.t + dt * 1000 / a.ms); a.fn(a.t); if (a.t >= 1) { if (running.get(name) === a) running.delete(name); a.done(); } else more = true; }
    if (still) { for (let i = 0; i < 40 && m.step(0.05); i++); } else if (m.step(dt)) more = true; if (running.size) more = true;
    const flying = running.size > 0; if (flying || !writing || stale) { renderer.shadowMap.needsUpdate = true; stale = flying; } renderer.render(scene, camera); onDraw?.();
    if (more && dt > 0.034 && fine > 1) { if (++late > 14) { late = 0; fine = Math.max(1, fine - 0.5); renderer.setPixelRatio(Math.min(fine, devicePixelRatio || 1)); } } else if (more && dt > 0.09 && fine <= 1) { if (++late > 10) still = true; } else late = Math.max(0, late - 1); // too slow for this device: draw fewer pixels, then stop moving things, because typing comes first
    if (more) draw();
  }
  function draw() { if (!asked && !dead) { asked = requestAnimationFrame(frame); if (!running.size && !m.busy()) before = performance.now() - 16; } }
  const run = (name, ms, fn) => new Promise(done => { running.get(name)?.done(); running.set(name, { t: 0, ms, fn, done }); draw(); });

  // ---- light -----------------------------------------------------------------------------------------------------
  function mood() { const day = morning; all.light(lampOn); work.intensity = lampOn && writing ? 1.5 : lampOn ? (tall ? 1.3 : 0.55) : 0; sky.intensity = day ? 1.25 : 0.5; sky.color.set(day ? '#f2efe8' : '#46587a'); sky.groundColor.set(day ? '#8c6446' : '#1d120a'); moon.intensity = day ? 0 : lampOn ? 0.45 : 0.8; sun.intensity = day ? 1.5 : 0; sun.castShadow = day; all.beam.castShadow = !day; renderer.toneMappingExposure = day ? 0.84 : 1.12; scene.background = new T.Color(back); stale = true; draw(); }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; canvas.dispatchEvent(new Event('gone')); });
  const ray = new T.Raycaster(), spot = new T.Vector3(), me = {
    size(w, h, light, colour) { // CSS pixels; light: morning instead of night; colour: of the page behind the desk
      if (dead || !w || !h) return; W = w; H = h; renderer.setPixelRatio(Math.min(fine, devicePixelRatio || 1)); renderer.setSize(W, H, false); const t = H > W * 1.05; if (t !== tall || !now) { tall = t; all.layout(tall); }
      back = colour || (light ? '#ffffff' : '#000000'); if (light !== morning) { morning = light; room?.dispose(); room = scene.environment = reflections(renderer, morning); } mood(); running.delete('camera'); goal = pose(); aim(goal);
    },
    // the paper of the page: centre x, height of the print line and width, all in pixels of the canvas. null: back to the desk
    write(paper, instant = false) { const was = !!writing; writing = paper; mood(); goal = pose(); if (instant || was === !!paper) { running.delete('camera'); m.blend(paper ? 1 : 0); aim(goal); draw(); return Promise.resolve(); } from = now; const to = goal; return run('camera', 1100, k => { m.blend(paper ? ease(k) : 1 - ease(k)); aim(mix(from, to, ease(k))); }); },
    sheet(on) { m.sheet.visible = on && m.out > 0.02; draw(); }, // the page lays its own paper over the drawn one
    feed(length) { m.feed(length); draw(); }, key(c) { if (still) return; m.press(c); draw(); }, line() { if (still) return; m.line(); draw(); }, shift(x) { m.slide(x, still); if (!still) draw(); else wait ||= setTimeout(() => { wait = 0; draw(); }, 250); },
    lamp(on) { lampOn = on; mood(); }, filed(n) { all.filed(n); draw(); }, draw,
    async take() { // a blank sheet goes from the pile into the machine
      m.feed(0); const a = place.blank.localToWorld(V(0, 0.36, 0)), b = V(0, 2.4, -1.15), turn = place.blank.rotation.y; all.loose.visible = false; flyer.visible = true; flyer.scale.set(1, 0.3, 2.09); await run('take', 760, k => { const e = ease(k); flyer.position.lerpVectors(a, b, e); flyer.position.y += Math.sin(e * Math.PI) * 1.5; flyer.rotation.set(e * 1.05, turn * (1 - e), 0); }); flyer.visible = false; flyer.scale.set(1, 1, 1); all.loose.visible = true; await run('feed', 420, k => m.feed(1.05 * ease(k)));
    },
    async file(n) { // the folded sheet goes to the tray; n sheets lie there afterwards
      const top = all.files[Math.min(n, all.files.length) - 1], a = V(0, 2.3, -0.4), b = top.getWorldPosition(V(0, 0, 0)), turn = place.tray.rotation.y; flyer.visible = true; m.feed(0); await run('file', 820, k => { const e = ease(k); flyer.position.lerpVectors(a, b, e); flyer.position.y += Math.sin(e * Math.PI) * 1.3; flyer.rotation.set((1 - e) * 1.2, turn * e, 0); }); flyer.visible = false; all.filed(n); draw();
    },
    ring() { return run('ring', 900, k => { const q = Math.sin(k * 60) * (k < 0.42 || (k > 0.54 && k < 0.96) ? 1 : 0); all.ear.position.y = 1.16 + Math.abs(q) * 0.035; all.ear.rotation.z = q * 0.035; }); },
    lift(name) { for (const [n, o] of Object.entries(place)) if (n !== 'machine' && n !== 'chart' && n !== 'mug') o.position.y = n === name && !still ? 0.05 : 0; draw(); },
    pick(x, y) { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, camera); return ray.intersectObjects(proxies, false)[0]?.object.name ?? null; },
    spot(name) { place[name].localToWorld(spot.copy(LABEL[name])).project(camera); return { x: (spot.x + 1) / 2 * W, y: (1 - spot.y) / 2 * H }; },
    get tall() { return tall; }, get writing() { return !!writing; }, get busy() { return running.size > 0; }, camera, scene, renderer,
    dispose() { dead = true; cancelAnimationFrame(asked); renderer.dispose(); },
  };
  return me;
}
