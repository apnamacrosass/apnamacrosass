// Renderer, camera, controls, environment lighting, picking, labels and camera tweens.
const T = window.THREE;

export function createStage(host) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'Interactive 3D model of the green energy AI data center');
  host.prepend(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const camera = new T.PerspectiveCamera(42, 1, 0.1, 600);
  const controls = new T.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 1.2;
  controls.maxDistance = 220;

  // Soft studio environment for metal reflections (no external HDR files).
  const pmrem = new T.PMREMGenerator(renderer);
  const envScene = new T.Scene();
  const geo = new T.SphereGeometry(50, 32, 16);
  const cols = [];
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 50;
    const c = new T.Color().setHSL(0.58, 0.18, 0.12 + Math.max(0, y) * 0.55);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  envScene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const [x, y, z] of [[30, 20, 0], [-25, 30, 20], [0, 40, -30]]) {
    const p = new T.Mesh(new T.PlaneGeometry(18, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
    p.position.set(x, y, z); p.lookAt(0, 0, 0); envScene.add(p);
  }
  const envMap = pmrem.fromScene(envScene, 0.04).texture;

  const ray = new T.Raycaster();
  const ndc = new T.Vector2();
  const stage = {
    T, renderer, camera, controls, canvas, envMap, scene: null, hooks: new Set(), visible: true, labels: [],
    setScene(s) {
      this.scene = s; s.environment = envMap;
      if (!s.userData.envTuned) {          // the studio environment is a reflection aid, not the main light
        s.userData.envTuned = true;
        s.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.isMeshStandardMaterial && !m.userData.envT) { m.userData.envT = 1; m.envMapIntensity *= 0.4; } });
      }
    },
    pick(clientX, clientY, objects) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObjects(objects, true);
    },
    fly(pos, tgt, ms = 1200) {
      const p0 = camera.position.clone(), t0 = controls.target.clone();
      const p1 = new T.Vector3(...pos), t1 = new T.Vector3(...tgt);
      p1.sub(t1).multiplyScalar(Math.min(1.7, Math.max(1, 1.25 / (camera.aspect || 1.25)))).add(t1); // views are framed for a wide screen: step back on a phone so nothing is cut off
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
      const start = performance.now();
      this.tween = now => {
        const k = Math.min(1, (now - start) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(t0, t1, e);
        if (k >= 1) this.tween = null;
      };
    },
    // HTML labels projected onto 3D anchors.
    setLabels(list, layer) {
      layer.innerHTML = '';
      this.labels = list.map(l => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'lbl'; b.textContent = l.text; b.dataset.eq = l.eq;
        layer.appendChild(b);
        return { ...l, el: b, v: new T.Vector3() };
      });
    }
  };

  const ro = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  });
  ro.observe(host);
  const io = new IntersectionObserver(es => { stage.visible = es[0].isIntersecting; });
  io.observe(host);

  const clock = new T.Clock();
  const v = new T.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (!stage.visible || !stage.scene || document.hidden) return;
    if (stage.tween) stage.tween(now);
    stage.hooks.forEach(fn => fn(dt, now));
    controls.update();
    renderer.render(stage.scene, camera);
    if (stage.labels.length && stage.showLabels) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      for (const l of stage.labels) {
        if (l.obj && !l.obj.visible) { l.el.hidden = true; continue; }
        if (l.obj) { v.set(0, 0, 0); l.obj.localToWorld(v); if (l.off) v.add(l.off); } else v.copy(l.at);
        v.project(camera);
        const off = v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1;
        l.el.hidden = off;
        if (!off) l.el.style.transform = `translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px) translate(-50%,-100%)`;
      }
    }
  }
  requestAnimationFrame(frame);
  return stage;
}

// Shared material and mesh helpers.
// Colours are authored in sRGB; convert to linear so lighting is physically correct with sRGB output.
export const Mat = (c, o = {}) => {
  const m = new T.MeshStandardMaterial(Object.assign({ color: c, metalness: 0.3, roughness: 0.55 }, o));
  m.color.convertSRGBToLinear(); if (o.emissive !== undefined) m.emissive.convertSRGBToLinear();
  return m;
};
export function box(w, h, d, m, x = 0, y = 0, z = 0) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
export function cyl(rt, rb, h, m, seg = 20, x = 0, y = 0, z = 0) { const o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
export function tag(obj, eq) { obj.userData.eq = eq; return obj; }
export function eqOf(o) { while (o) { if (o.userData && o.userData.eq) return o.userData.eq; o = o.parent; } return null; }
