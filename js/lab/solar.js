// Home page: an interactive 3D solar system. Sizes and distances are compressed so every planet is visible;
// the facts in the info card are real values.
const T = window.THREE;

export const PLANETS = [
  { id: 'mercury', n: 'Mercury', hi: 'बुध', d: 4879, au: 0.39, days: 88, moons: 0, col: '#b5aca3', orbit: 5.2, f: 'Smallest planet and closest to the Sun. Its surface swings from about 430 °C by day to −180 °C at night.' },
  { id: 'venus', n: 'Venus', hi: 'शुक्र', d: 12104, au: 0.72, days: 225, moons: 0, col: '#e9c57f', orbit: 7, f: 'Thick carbon dioxide clouds trap heat, so Venus is the hottest planet at about 465 °C.' },
  { id: 'earth', n: 'Earth', hi: 'पृथ्वी', d: 12742, au: 1, days: 365.25, moons: 1, col: '#3b82f6', orbit: 9.2, f: 'Our home. Sunlight reaching the top of the atmosphere carries about 1,361 watts per square metre, and on a clear day about 1,000 W/m² reaches a solar panel.' },
  { id: 'mars', n: 'Mars', hi: 'मंगल', d: 6779, au: 1.52, days: 687, moons: 2, col: '#dc6a43', orbit: 11.4, f: 'The red planet. Iron oxide dust gives it its colour; it has the tallest volcano in the solar system, Olympus Mons.' },
  { id: 'jupiter', n: 'Jupiter', hi: 'बृहस्पति', d: 139820, au: 5.2, days: 4333, moons: 115, col: '#d9b38c', orbit: 15.5, f: 'The largest planet, a gas giant more than 11 times wider than Earth. The Great Red Spot is a storm bigger than Earth.' },
  { id: 'saturn', n: 'Saturn', hi: 'शनि', d: 116460, au: 9.54, days: 10759, moons: 293, col: '#e8d391', orbit: 20.5, ring: true, f: 'Famous for its rings of ice and rock. It is so light for its size that it would float in a big enough bath of water.' },
  { id: 'uranus', n: 'Uranus', hi: 'अरुण', d: 50724, au: 19.2, days: 30687, moons: 29, col: '#8fdbe6', orbit: 25, f: 'An ice giant tipped on its side, so each pole gets about 42 years of sunlight followed by 42 years of darkness.' },
  { id: 'neptune', n: 'Neptune', hi: 'वरुण', d: 49244, au: 30.1, days: 60190, moons: 16, col: '#4f6ff0', orbit: 29, f: 'The windiest planet, with winds over 2,000 km/h. Sunlight takes about four hours to reach it.' }
];
export const SUN = { id: 'sun', n: 'The Sun', hi: 'सूर्य', d: 1392700, f: 'A star made mostly of hydrogen and helium. Fusion in its core releases the energy that reaches Earth as sunlight, about 8 minutes 20 seconds later. Solar panels on the campus turn that light into electricity.' };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}
// Seeded random so the textures look the same on every visit.
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function planetTexture(p) {
  const r = rnd(p.d);
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = p.col; g.fillRect(0, 0, w, h);
    if (p.id === 'jupiter' || p.id === 'saturn') {
      for (let y = 0; y < h; y += 4 + r() * 8) { g.fillStyle = `rgba(${p.id === 'jupiter' ? '140,90,60' : '170,140,80'},${0.15 + r() * 0.35})`; g.fillRect(0, y, w, 2 + r() * 6); }
      if (p.id === 'jupiter') { g.fillStyle = 'rgba(190,80,50,.8)'; g.beginPath(); g.ellipse(170, 80, 14, 7, 0, 0, 7); g.fill(); }
    } else if (p.id === 'earth') {
      g.fillStyle = '#1d5fc4'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.3 ? '#c8a96b' : '#2f9e55'; g.beginPath(); g.ellipse(r() * w, 20 + r() * (h - 40), 8 + r() * 26, 5 + r() * 14, r() * 3, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
      for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 20, 2 + r() * 3, 0, 0, 7); g.fill(); }
    } else {
      for (let i = 0; i < 160; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.08})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 8, 0, 7); g.fill(); }
    }
  });
}

export function createSolarSystem(host, ui) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'Interactive 3D model of the solar system');
  host.prepend(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(45, 1, 0.1, 1000);
  camera.position.set(0, 22, 40);
  const controls = new T.OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.minDistance = 6; controls.maxDistance = 90; controls.enablePan = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.35;

  scene.add(new T.AmbientLight(0x4466aa, 0.35));
  const sunLight = new T.PointLight(0xfff2d6, 2.2, 0, 0); scene.add(sunLight);

  // Stars: a colourful field on a large sphere.
  const r = rnd(7), N = 1600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const palette = [0xffffff, 0xa5c8ff, 0xffe2a8, 0xc4b5fd, 0x99f6e4].map(c => new T.Color(c));
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rad = 180 + r() * 120, s = Math.sqrt(1 - u * u);
    pos.set([rad * s * Math.cos(th), rad * u, rad * s * Math.sin(th)], i * 3);
    const c = palette[i % palette.length]; col.set([c.r, c.g, c.b], i * 3);
  }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); sg.setAttribute('color', new T.BufferAttribute(col, 3));
  scene.add(new T.Points(sg, new T.PointsMaterial({ size: 1.1, vertexColors: true, sizeAttenuation: true })));

  // Sun with a soft glow sprite.
  const sunTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#ffb22e'; g.fillRect(0, 0, w, h); const q = rnd(3);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,${120 + q() * 120},${q() * 60},${0.15 + q() * 0.3})`; g.beginPath(); g.arc(q() * w, q() * h, 1 + q() * 6, 0, 7); g.fill(); }
  });
  const sun = new T.Mesh(new T.SphereGeometry(2.6, 48, 24), new T.MeshBasicMaterial({ map: sunTex }));
  sun.userData.body = SUN; scene.add(sun);
  const glowTex = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,220,120,.9)'); gr.addColorStop(0.35, 'rgba(255,150,40,.35)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.set(13, 13, 1); scene.add(glow);

  const bodies = [sun], movers = [];
  for (const p of PLANETS) {
    const size = 0.32 + Math.sqrt(p.d / 12742) * 0.42;
    const pivot = new T.Group(); scene.add(pivot);
    pivot.rotation.y = rnd(p.d + 1)() * Math.PI * 2;
    const m = new T.Mesh(new T.SphereGeometry(size, 40, 20), new T.MeshStandardMaterial({ map: planetTexture(p), roughness: 0.85, metalness: 0 }));
    m.position.x = p.orbit; m.userData.body = p; pivot.add(m); bodies.push(m);
    if (p.ring) {
      const ring = new T.Mesh(new T.RingGeometry(size * 1.35, size * 2.3, 64), new T.MeshBasicMaterial({ color: 0xd8c690, side: T.DoubleSide, transparent: true, opacity: 0.7 }));
      ring.rotation.x = -Math.PI / 2 + 0.45; m.add(ring);
    }
    if (p.id === 'earth') {
      const moonPivot = new T.Group(); m.add(moonPivot);
      const moon = new T.Mesh(new T.SphereGeometry(0.12, 16, 8), new T.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 1 }));
      moon.position.x = size + 0.45; moonPivot.add(moon); movers.push({ o: moonPivot, w: (Math.PI * 2) / 2.2 });
    }
    // Orbit ring in the planet's colour.
    const pts = []; for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * p.orbit, 0, Math.sin(a) * p.orbit)); }
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: new T.Color(p.col), transparent: true, opacity: 0.35 })));
    // One Earth year = 20 seconds at normal speed.
    movers.push({ o: pivot, w: (Math.PI * 2) / (20 * p.days / 365.25) });
    movers.push({ o: m, w: 0.6 });
    p.mesh = m;
  }

  // HTML labels.
  const labels = bodies.map(b => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'sslbl'; el.textContent = b.userData.body.n.replace('The ', '');
    el.addEventListener('click', () => select(b)); ui.labels.appendChild(el); return { b, el };
  });

  const state = { speed: 1, playing: !reduce, visible: false, selected: null, follow: null };
  function select(b) {
    state.selected = b; state.follow = b === sun ? null : b; state.last = null;
    ui.onSelect(b.userData.body);
    for (const l of labels) l.el.setAttribute('aria-pressed', l.b === b);
  }

  // Picking on click (ignore drags).
  const ray = new T.Raycaster(), ndc = new T.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const rc = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(bodies, false)[0];
    if (hit) select(hit.object);
  });

  const ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); });
  ro.observe(host);
  new IntersectionObserver(es => { state.visible = es[0].isIntersecting; }).observe(host);

  const clock = new T.Clock(), v = new T.Vector3(), wp = new T.Vector3();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (!state.visible || document.hidden) return;
    if (state.playing) for (const mv of movers) mv.o.rotation.y += mv.w * dt * state.speed;
    sun.rotation.y += dt * 0.05;
    if (state.follow) {      // move the camera with the selected planet so it stays in view
      state.follow.getWorldPosition(wp);
      if (state.last) { const d = wp.clone().sub(state.last); camera.position.add(d); controls.target.add(d); }
      state.last = wp.clone();
    }
    controls.update();
    renderer.render(scene, camera);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const l of labels) {
      l.b.getWorldPosition(v); v.y += l.b.geometry.parameters.radius + 0.2; v.project(camera);
      const off = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      l.el.hidden = off || !state.labels;
      if (!off) l.el.style.transform = `translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px) translate(-50%,-100%)`;
    }
  }
  state.labels = true;
  requestAnimationFrame(frame);

  return {
    state, select,
    setPlaying(on) { state.playing = on; },
    setSpeed(s) { state.speed = s; },
    setLabels(on) { state.labels = on; },
    focus(id) {
      const b = id === 'sun' ? sun : PLANETS.find(p => p.id === id)?.mesh; if (!b) return;
      select(b);
      const p = b.getWorldPosition(new T.Vector3());
      if (b === sun) { controls.target.set(0, 0, 0); camera.position.set(0, 22, 40); return; }
      camera.position.copy(p.clone().add(new T.Vector3(3, 2.4, 4.5).multiplyScalar(b.geometry.parameters.radius * 2.2 + 0.6)));
      controls.target.copy(p); state.last = p.clone();
    },
    overview() { state.follow = null; state.last = null; controls.target.set(0, 0, 0); camera.position.set(0, 22, 40); for (const l of labels) l.el.setAttribute('aria-pressed', false); }
  };
}
