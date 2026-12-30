// The 3D stage: renderer, camera and light, a loop that draws only when something has changed, tapping, camera glides.
import { again, clamp, colour, isDark, still, whileSeen } from '../kit.js';
import { buildSuspension, VIEWS } from './model.js';

export function openStage(canvas, onTap) {
  const T = window.THREE, box = canvas.parentElement; let renderer; if (!T) return null;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const small = Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory ?? 8) <= 3, scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1.6, 0.1, 80), model = buildSuspension(T, { quality: small ? 'low' : 'high' });
  scene.add(model.group); let ratio = Math.min(devicePixelRatio || 1, 2), fresh = 3, glide = null, freed = false; renderer.setPixelRatio(ratio);

  // The page keeps its mouse wheel until the visitor has touched the machine
  box.addEventListener('pointerdown', () => { orbit.enableZoom = true; calm(); }, true); box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') orbit.enableZoom = false; });
  const orbit = new T.OrbitControls(camera, canvas); Object.assign(orbit, { enableDamping: !still, dampingFactor: 0.09, enableZoom: false, minDistance: 1.4, maxDistance: 24, maxPolarAngle: 1.72, rotateSpeed: 0.8, autoRotate: !still, autoRotateSpeed: 0.5 });
  // how much further away the camera must stand, so that the machine fits into the free part of the stage
  const calm = () => { orbit.autoRotate = false; }, wide = () => Math.max(box.clientHeight / Math.max(1, box.clientHeight - raise), 1.5 / camera.aspect, 1);

  const light = () => { if (!freed) { model.studio(scene, { dark: isDark(), page: colour('--su-floor') }); fresh = 3; } }; light(); again(light); canvas.addEventListener('webglcontextrestored', light); // the reflections live on the graphics card and are lost with it
  // raise, raised: the picture moves up by half of this many pixels, so that a caption at the lower edge covers nothing
  let raised = 0, raise = 0; const aim = () => { const w = box.clientWidth, h = box.clientHeight; camera.aspect = w / h; if (raised) camera.setViewOffset(w, h, 0, raised / 2, w, h); else { camera.clearViewOffset(); camera.updateProjectionMatrix(); } };
  const fit = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); aim(); fresh = 3; }, watch = new ResizeObserver(() => { fit(); renderer.render(scene, camera); }); // a new size empties the canvas: draw at once, so that nothing flashes
  watch.observe(box); fit();

  // Camera on a ball around its target, so that a glide goes around the machine and not through it
  // rise: camera and target together follow a truck that flies; here() is the target without it
  let rise = 0, flight = 0; const ball = (eye, aim) => new T.Spherical().setFromVector3(eye.clone().sub(aim)), here = () => orbit.target.clone().setY(orbit.target.y - rise);
  function go(eye, aim, fov, time = 0.9) {
    calm(); const a = ball(camera.position, orbit.target), b = ball(eye, aim), from = here(), f0 = camera.fov; let turn = b.theta - a.theta; turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI; let t = still ? 1 : 0;
    glide = step => { t = Math.min(1, t + step / time); const k = t * t * (3 - 2 * t), s = new T.Spherical(a.radius + (b.radius - a.radius) * k, a.phi + (b.phi - a.phi) * k, a.theta + turn * k); orbit.target.lerpVectors(from, aim, k); orbit.target.y += rise; camera.position.setFromSpherical(s).add(orbit.target); if (fov) { camera.fov = f0 + (fov - f0) * k; camera.updateProjectionMatrix(); } if (t === 1) glide = null; return true; };
    fresh = 2;
  }
  const look = (view, time) => { const [eye, aim, fov] = Array.isArray(view) ? view : VIEWS[view], a = new T.Vector3(...aim); go(new T.Vector3(...eye).sub(a).multiplyScalar(wide()).add(a), a, fov, time); };
  const turnBy = (side, up) => { const s = ball(camera.position, orbit.target); s.theta += side; s.phi = clamp(s.phi + up, 0.15, orbit.maxPolarAngle); go(new T.Vector3().setFromSpherical(s).add(here()), here(), 0, 0.35); };
  const zoomBy = (k, time = 0.3) => { const s = ball(camera.position, orbit.target); s.radius = clamp(s.radius * k, orbit.minDistance, orbit.maxDistance); go(new T.Vector3().setFromSpherical(s).add(here()), here(), 0, time); };
  { const [eye, aim, fov] = VIEWS.left, a = new T.Vector3(...aim); camera.fov = fov; camera.position.set(...eye).sub(a).multiplyScalar(wide()).add(a); orbit.target.copy(a); camera.updateProjectionMatrix(); orbit.update(); }

  // A tap is a short press without moving: which part, and where on it
  const ray = new T.Raycaster(), at = new T.Vector2(); let down = null;
  function pick(x, y) {
    const r = canvas.getBoundingClientRect(); at.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(at, camera); const all = model.parts.filter(p => p.group.visible).flatMap(p => p.meshes);
    const hit = ray.intersectObjects(all, false).find(h => !model.open || model.open.distanceToPoint(h.point) >= 0); if (!hit) return null;
    // the nearest corner of the surface, if the finger was close to it: good for measuring
    const p = hit.object.geometry.attributes.position, near = [hit.face.a, hit.face.b, hit.face.c].map(i => { const v = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(hit.object.matrixWorld), q = v.clone().project(camera); return [v, Math.hypot((q.x - at.x) * r.width / 2, (q.y - at.y) * r.height / 2)]; }).sort((a, b) => a[1] - b[1])[0];
    return { id: hit.object.userData.part, point: near[1] < 9 ? near[0] : hit.point.clone() };
  }
  canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; });
  canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7 && performance.now() - down[2] < 500) onTap(pick(e.clientX, e.clientY)); down = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // jobs run in every picture and answer true while they still move something; after runs when a picture was drawn
  const jobs = new Set(), after = new Set(), low = new T.Vector3(-3.5, 0.2, -3), high = new T.Vector3(3.5, 9, 3.5); let slow = 0, count = 0;
  const stop = whileSeen(canvas, (now, step) => {
    let busy = false; for (const job of [...jobs]) if (job(step)) busy = true;
    if (rise !== flight) { const was = rise; rise += (flight - rise) * (still ? 1 : Math.min(1, step * 9)); if (Math.abs(flight - rise) < 0.004) rise = flight; camera.position.y += rise - was; orbit.target.y += rise - was; busy = true; }
    if (glide?.(step)) busy = true; if (raised !== raise) { raised += (raise - raised) * (still ? 1 : Math.min(1, step * 9)); if (Math.abs(raise - raised) < 0.6) raised = raise; aim(); busy = true; } orbit.target.clamp(low, high); const moved = orbit.update(); if (camera.position.y < 0.12) camera.position.y = 0.12;
    if (!busy && !moved && fresh <= 0) { count = 0; return; } fresh--; renderer.render(scene, camera); for (const f of after) f();
    // too slow for this device: fewer pixels, never fewer than one for each point of the page
    slow = slow * 0.9 + step * 0.1; if (++count > 40 && slow > 0.04 && ratio > 1) { ratio = Math.max(1, ratio * 0.75); renderer.setPixelRatio(ratio); fit(); count = 0; }
  });

  // Where a point of the machine is on the page
  const onPage = v => { const q = v.clone().project(camera); return [(q.x + 1) / 2 * box.clientWidth, (1 - q.y) / 2 * box.clientHeight, q.z < 1]; };
  const free = () => { if (freed) return; freed = true; stop(); watch.disconnect(); orbit.dispose(); model.dispose(); renderer.dispose(); renderer.forceContextLoss(); };
  return { T, scene, camera, model, renderer, look, turnBy, zoomBy, calm, jobs, after, onPage, pick, free, follow: y => { flight = y; }, draw: () => { fresh = Math.max(fresh, 1); }, lift: node => { raise = node?.offsetWidth > box.clientWidth * 0.7 ? node.offsetHeight + 8 : 0; fresh = Math.max(fresh, 1); } };
}
