// The photo studio around the machine: soft boxes and dark panels that the metal reflects, a seamless backdrop, one key
// light with a shadow, and the soft shadow under the machine. Light on white and blue pages, dark with rim light on black.
import { LIFT } from './link.js';
function room(T, dark) {
  const s = new T.Scene(), box = new T.BoxGeometry(1, 1, 1), mats = [], put = (x, y, z, w, h, d, v, tint = '#ffffff', side = T.FrontSide) => { const c = new T.Color(tint).convertSRGBToLinear().multiplyScalar(v), m = new T.Mesh(box, new T.MeshBasicMaterial({ color: c, side })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); mats.push(m.material); };
  if (!dark) {
    put(0, 6, 0, 40, 26, 40, 0.62, '#f3f2f6', T.BackSide); put(0, -7.2, 0, 40, 1, 40, 0.34, '#d9d6dc');                    // room and floor
    put(0, 18.4, 0, 20, 0.4, 14, 5.2); put(-12, 17, 10, 9, 0.4, 9, 4.2, '#fff7ee');                                        // ceiling lights
    put(-19, 8, 6, 0.4, 16, 5, 6.5); put(19, 7, -5, 0.4, 15, 4, 5, '#eef3ff'); put(5, 8, 19.4, 5, 15, 0.4, 5.5); put(-7, 9, -19.4, 6, 13, 0.4, 4.6); // tall boxes
    put(-19.2, 5, -7, 0.4, 20, 6, 0.05); put(19.2, 5, 6, 0.4, 20, 5, 0.06); put(-6, 4, 19.2, 7, 18, 0.4, 0.05); put(8, 4, -19.2, 7, 18, 0.4, 0.07);   // dark panels give the metal its contrast
    put(0, -5.4, 19.3, 40, 2.4, 0.4, 0.12); put(0, -5.4, -19.3, 40, 2.4, 0.4, 0.12); put(19.3, -5.4, 0, 0.4, 2.4, 40, 0.12); put(-19.3, -5.4, 0, 0.4, 2.4, 40, 0.12);
  } else {
    put(0, 6, 0, 40, 26, 40, 0.035, '#8fa0c0', T.BackSide); put(0, -7.2, 0, 40, 1, 40, 0.02);
    put(0, 18.4, 0, 12, 0.4, 5, 5.5, '#f4f7ff'); put(-19, 9, -6, 0.4, 17, 4, 15, '#a9c8ff'); put(19, 9, -8, 0.4, 17, 3.4, 13, '#ffd9b0'); put(3, 9, -19.4, 12, 7, 0.4, 5, '#c9dcff');   // rim lights behind
    put(-9, 9, 19.4, 4, 13, 0.4, 3.4, '#ffffff'); put(10, 6, 19.4, 2, 12, 0.4, 1.6, '#cfe0ff');
  }
  return { scene: s, dispose() { box.dispose(); mats.forEach(m => m.dispose()); } };
}
// Backdrop: soft light from one side, darker towards the corners; a little noise hides the steps between the greys
function backdrop(T, dark) {
  const W = 128, H = 96, d = new Uint8Array(W * H * 4); let q = 7; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / (W - 1), v = y / (H - 1), glow = Math.exp(-((u - 0.62) ** 2 / 0.22 + (v - 0.42) ** 2 / 0.2)), i = (y * W + x) * 4; q = (q * 1664525 + 1013904223) >>> 0; const n = (q / 4294967296 - 0.5) * 1.6;
    const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 5), c = dark ? [34, 38, 48].map(q => q * glow * edge) : [210 + 40 * glow, 210 + 40 * glow, 214 + 37 * glow]; for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.round(c[k] + n * (dark ? edge : 1))); d[i + 3] = 255;
  }
  const t = new T.DataTexture(d, W, H, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

export function studio(T, scene, model, { dark = false, shadows = true, background = true, exposure = null } = {}) {
  const old = scene.userData.studio; old?.dispose(); const mine = [], add = o => { scene.add(o); mine.push(o); return o; }, free = [];
  if (background) { const b = backdrop(T, dark); scene.background = b; free.push(b); }
  const key = add(new T.DirectionalLight(dark ? '#dfe8ff' : '#fffaf2', dark ? 0.7 : 1.35)); key.position.set(-5.5, 9.5, 6.5); add(key.target); key.target.position.set(0, 1.6, 0);
  if (shadows) { key.castShadow = true; key.shadow.autoUpdate = false; key.shadow.needsUpdate = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.022; Object.assign(key.shadow.camera, { left: -5.2, right: 5.2, top: 4.6, bottom: -4.6, near: 1, far: 26 }); }
  if (dark) { const a = add(new T.DirectionalLight('#7fb0ff', 1.5)); a.position.set(-6, 5, -7); const b = add(new T.DirectionalLight('#ffb673', 1.1)); b.position.set(7, 4, -6); }
  const flat = new T.PlaneGeometry(1, 1); free.push(flat); const soft = new T.MeshBasicMaterial({ map: model.contact.shadow, color: dark ? '#000000' : '#2b2a33', transparent: true, opacity: dark ? 0.9 : 0.62, depthWrite: false, toneMapped: false }), a = add(new T.Mesh(flat, soft)); free.push(soft); a.rotation.x = -Math.PI / 2; a.scale.set(model.contact.size, model.contact.size, 1); a.position.y = 0.002; a.scale.y *= -1; soft.side = T.DoubleSide; a.renderOrder = -2;
  if (dark) { // a faint pool of light on the black floor, so that the machine stands on something
    const S = 64, d = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { const r = Math.min(1, Math.hypot(i % S - 31.5, Math.floor(i / S) - 31.5) / 31), k = (1 - r * r) ** 2; d.set([58, 66, 84, 150 * k], i * 4); }
    const map = new T.DataTexture(d, S, S, T.RGBAFormat); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), p = add(new T.Mesh(flat, m)); free.push(map, m); p.rotation.x = -Math.PI / 2; p.scale.set(13, 9, 1); p.renderOrder = -3;
  }
  if (shadows) { const m = new T.ShadowMaterial({ opacity: dark ? 0.55 : 0.13, color: dark ? '#000000' : '#1c1a26', depthWrite: false }), b = add(new T.Mesh(flat, m)); free.push(m);
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 spot;\nvoid main() { spot = (modelMatrix * vec4(position, 1.0)).xz;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 spot;\nvoid main() {').replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(2.4, 4.6, length(spot));'); }; b.rotation.x = -Math.PI / 2; b.scale.set(30, 30, 1); b.receiveShadow = true; b.renderOrder = -1; }
  // The reflections need the renderer; the first picture brings it. The shadow is drawn again only when something has moved.
  let light = null, seen = ''; const foot = model.parts[0].centre.clone().setY(0), before = old ? old.before : scene.onBeforeRender; scene.onBeforeRender = function (renderer, ...rest) {
    renderer.localClippingEnabled = model.open !== null; if (!light) { const planes = renderer.clippingPlanes, p = new T.PMREMGenerator(renderer), r = room(T, dark); renderer.clippingPlanes = []; light = p.fromScene(r.scene, 0.012, 0.1, 100); renderer.clippingPlanes = planes; r.dispose(); p.dispose(); scene.environment = light.texture; if (renderer.outputEncoding === T.LinearEncoding) renderer.outputEncoding = T.sRGBEncoding; if (renderer.toneMapping === T.NoToneMapping) renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure ?? (dark ? 1.15 : 1.0); if (shadows && !renderer.shadowMap.enabled) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; } }
    const now = model.parts.reduce((s, { group: g }) => `${s}${g.visible ? `${g.position.x},${g.position.y},${g.position.z}` : '-'};`, `${model.travel},${model.angle},${model.up},${model.open?.constant},${model.open?.normal.x},${model.open?.normal.y};`); if (now !== seen) { seen = now; key.shadow.needsUpdate = true; const gap = Math.max(0, model.up + model.travel * LIFT); soft.opacity = (dark ? 0.9 : 0.62) / (1 + 5 * gap) * (model.open?.distanceToPoint(foot) < 0 ? 0 : 1); } // a wheel that was cut away leaves no shadow
    before?.call(this, renderer, ...rest);
  };
  const me = { dark, key, ground: a, before, dispose() { mine.forEach(o => scene.remove(o)); free.forEach(o => o.dispose()); key.shadow.map?.dispose(); light?.dispose(); scene.environment = null; if (background) scene.background = null; scene.onBeforeRender = before; delete scene.userData.studio; } };
  scene.userData.studio = me; return me;
}
