// Small 3D viewer for the server console: a procedural model of the selected GPU or CPU.
// "Open" lifts the cooler or lid to show the chip, memory and chiplets underneath.
const T = window.THREE;
const lin = c => { const k = new T.Color(c); k.convertSRGBToLinear(); return k; };
const M = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: lin(c), metalness: 0.4, roughness: 0.5 }, o));
const B = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };

function labelTex(text, sub, col) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#16191d'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = col; g.fillRect(0, 0, 12, 128);
  g.fillStyle = '#fff'; g.font = 'bold 44px Inter, Arial, sans-serif'; g.fillText(text, 30, 58);
  g.fillStyle = '#b8c4d6'; g.font = '28px Inter, Arial, sans-serif'; g.fillText(sub, 30, 104);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}

export function createViewer(host) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', '3D model of the selected processor');
  host.prepend(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 100);
  camera.position.set(2.9, 2.4, 3.6);
  const controls = new T.OrbitControls(camera, canvas);
  controls.target.set(0, 0.35, 0); controls.enableDamping = true; controls.minDistance = 1.5; controls.maxDistance = 9; controls.enablePan = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.2;
  scene.add(new T.HemisphereLight(0xdfe9ff, 0x223355, 0.9));
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(3, 5, 4); scene.add(key);
  const rim = new T.DirectionalLight(0x66ccff, 0.8); rim.position.set(-4, 2, -3); scene.add(rim);
  const disc = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, 0.04, 64), M(0x13285a, { roughness: 0.9, metalness: 0 }));
  disc.position.y = -0.04; scene.add(disc);

  let group = null, lift = [], open = false, fans = [], parts = [], accentMat = null, current = null, plan = null;
  const anim = { k: 0 };

  function build(item, brandCol) {
    if (group) { scene.remove(group); group.traverse(o => { o.geometry && o.geometry.dispose(); }); }
    group = new T.Group(); scene.add(group); lift = []; fans = [];
    const pcb = M(0x1d5e3c, { roughness: 0.7 }), dark = M(0x1d2127, { metalness: 0.7, roughness: 0.35 });
    const alu = M(0xb9c2cc, { metalness: 0.85, roughness: 0.3 }), gold = M(0xd4a63c, { metalness: 0.9, roughness: 0.25 });
    const die = M(0x2a2f3a, { metalness: 0.6, roughness: 0.2 }), hbm = M(0x3b3f48, { metalness: 0.5, roughness: 0.3 });
    const accent = M(brandCol, { metalness: 0.3, roughness: 0.4, emissive: lin(brandCol), emissiveIntensity: 0.25 });
    const lab = new T.MeshStandardMaterial({ map: labelTex(item.n.replace(/^(NVIDIA|AMD|Intel|GeForce) /, ''), item.kind === 'gpu' ? `${item.vram} GB ${item.mem.split(',')[0]}` : `${item.cores} cores · ${item.threads} threads`, brandCol), roughness: 0.5 });
    const memChips = n => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; group.add(B(0.16, 0.03, 0.12, hbm, Math.cos(a) * 0.62, 0.06, Math.sin(a) * 0.42)); } };

    if (item.form === 'cpu') {
      const wide = item.cores >= 64;
      const W = wide ? 1.5 : 1.0, D = wide ? 1.1 : 1.0;
      group.add(B(W, 0.05, D, pcb, 0, 0.025, 0));
      // Gold contact pads underneath.
      const pad = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.01, 0.03), gold, 600); let k = 0; const m4 = new T.Matrix4();
      for (let x = 0; x < 30 && k < 600; x++) for (let z = 0; z < 20 && k < 600; z++) { m4.makeTranslation(-W / 2 + 0.06 + x * (W - 0.12) / 29, -0.002, -D / 2 + 0.06 + z * (D - 0.12) / 19); pad.setMatrixAt(k++, m4); }
      group.add(pad);
      // Chiplets: I/O die plus compute dies (count grows with cores) or one monolithic die.
      const ccd = item.brand === 'amd' ? Math.min(16, Math.max(1, Math.round(item.cores / (item.arch.includes('c') ? 16 : 8)))) : 0;
      if (ccd > 1) {
        group.add(B(0.42, 0.04, 0.3, die, 0, 0.07, 0));
        const rows = Math.ceil(ccd / 2), sp = rows > 1 ? (D - 0.24) / (rows - 1) : 0;
        for (let i = 0; i < ccd; i++) { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2); group.add(B(0.2, 0.04, Math.min(0.14, sp ? sp * 0.8 : 0.14), die, side * W * 0.3, 0.07, rows > 1 ? -D / 2 + 0.12 + row * sp : 0)); }
      } else group.add(B(W * 0.5, 0.04, D * 0.5, die, 0, 0.07, 0));
      const ihs = new T.Group(); ihs.add(B(W * 0.92, 0.08, D * 0.88, alu, 0, 0.13, 0));
      const top = new T.Mesh(new T.PlaneGeometry(W * 0.7, W * 0.7 * 0.25), lab); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.172, 0); ihs.add(top);
      ihs.add(B(0.12, 0.01, 0.12, accent, -W * 0.38, 0.175, D * 0.34));
      group.add(ihs); lift.push({ o: ihs, dy: 0.6 });
      group.scale.setScalar(1.5);
    } else if (item.form === 'sxm' || item.form === 'oam') {
      const W = item.form === 'oam' ? 1.6 : 1.4, D = item.form === 'oam' ? 1.2 : 1.0;
      group.add(B(W, 0.05, D, pcb, 0, 0.025, 0));
      group.add(B(0.62, 0.04, 0.5, die, 0, 0.07, 0));
      memChips(item.vram >= 192 ? 8 : 6);
      for (let i = 0; i < 14; i++) group.add(B(0.07, 0.03, 0.05, gold, -W / 2 + 0.1 + i * (W - 0.2) / 13, 0.06, D / 2 - 0.06));
      const sink = new T.Group();
      sink.add(B(W * 0.94, 0.06, D * 0.9, alu, 0, 0.14, 0));
      for (let i = 0; i < 26; i++) sink.add(B(0.012, 0.5, D * 0.88, alu, -W * 0.45 + i * (W * 0.9) / 25, 0.42, 0));
      sink.add(B(W * 0.94, 0.02, 0.04, accent, 0, 0.68, D * 0.43));
      const plate = new T.Mesh(new T.PlaneGeometry(W * 0.6, W * 0.15), lab); plate.position.set(0, 0.42, D * 0.452); sink.add(plate);
      group.add(sink); lift.push({ o: sink, dy: 0.6 });
    } else {
      // PCIe card standing on its edge: board, shroud, bracket, gold fingers, optional fans.
      const L = 2.4, H = 0.95, Tk = item.form === 'fans' ? 0.3 : 0.2;
      const card = new T.Group(); card.position.y = 0.05;
      card.add(B(L, H, 0.03, pcb, 0, H / 2 + 0.05, 0));
      card.add(B(0.55, 0.08, 0.02, gold, -0.4, 0.04, 0));
      card.add(B(0.04, H + 0.25, Tk + 0.06, alu, -L / 2 - 0.02, H / 2 + 0.1, Tk / 2));
      const chip = B(0.36, 0.36, 0.03, die, 0, H / 2 + 0.05, 0.03); card.add(chip);
      for (let i = 0; i < 8; i++) card.add(B(0.1, 0.1, 0.02, hbm, -0.42 + (i % 4) * 0.28, H / 2 + 0.05 + (i < 4 ? 0.3 : -0.3), 0.025));
      const shroud = new T.Group();
      shroud.add(B(L, H, Tk, item.form === 'fans' ? dark : M(0x30363f, { metalness: 0.75, roughness: 0.3 }), 0, H / 2 + 0.05, Tk / 2 + 0.03));
      shroud.add(B(L, 0.03, Tk, accent, 0, H + 0.065, Tk / 2 + 0.03));
      const plate = new T.Mesh(new T.PlaneGeometry(1.2, 0.3), lab); plate.position.set(item.form === 'fans' ? 0.55 : 0.2, H * 0.78, Tk + 0.035); shroud.add(plate);
      if (item.form === 'fans') {
        const n = item.tdp >= 400 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const f = new T.Group(); f.position.set(-0.85 + i * (n === 3 ? 0.62 : 0.8), H * 0.38, Tk + 0.04);
          f.add(new T.Mesh(new T.TorusGeometry(0.27, 0.025, 8, 32), alu));
          for (let b = 0; b < 9; b++) { const bl = B(0.05, 0.24, 0.01, M(0x2b3038), 0, 0.12, 0); const arm = new T.Group(); arm.rotation.z = b * 0.698; bl.rotation.y = 0.5; arm.add(bl); f.add(arm); }
          f.add(new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.03, 16).rotateX(Math.PI / 2), accent));
          shroud.add(f); fans.push(f);
        }
      } else for (let i = 0; i < 18; i++) shroud.add(B(0.01, H * 0.8, Tk * 0.9, alu, L / 2 - 0.02 - i * 0.03, H / 2 + 0.05, Tk / 2 + 0.03));
      card.add(shroud); lift.push({ o: shroud, dz: 0.6, dy: 0 });
      group.add(card); card.rotation.y = -0.25;
      group.scale.setScalar(0.9);
    }
    lift.forEach(l => { l.y0 = l.o.position.y; l.z0 = l.o.position.z; });
    // Parts for the design video: everything that is not part of the cooler or lid.
    parts = []; const cnt = { base: 0, si: 0, mem: 0 };
    group.traverse(o => {
      if (!o.isMesh) return;
      let top = false; o.traverseAncestors(x => { if (lift.some(l => l.o === x)) top = true; }); if (top) return;
      const cat = o.material === die ? 'si' : o.material === hbm ? 'mem' : 'base';
      parts.push({ o, cat, y0: o.position.y, i: cnt[cat]++ });
    });
    accentMat = accent; current = item; plan = floorplan(item, brandCol);
    setOpen(open, true);
  }
  function setOpen(on, instant) { open = on; if (instant) anim.k = on ? 1 : 0; }

  // ---------- Design video: design → wafer → package → assembly → test ----------
  const waferTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const gr = g.createRadialGradient(256, 256, 20, 256, 256, 256); gr.addColorStop(0, '#9fb7ff'); gr.addColorStop(0.5, '#c48bff'); gr.addColorStop(0.8, '#5fe0d0'); gr.addColorStop(1, '#3a5bd9');
    g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 254, 0, 7); g.fill();
    g.strokeStyle = 'rgba(10,20,50,.55)'; g.lineWidth = 2;
    for (let x = 16; x < 512; x += 34) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let y = 16; y < 512; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.arc(256, 256, 254, 0, 7); g.fill();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  })();
  const wafer = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 0.02, 96), [M(0xaab4c4, { metalness: 0.9, roughness: 0.2 }), new T.MeshStandardMaterial({ map: waferTex, metalness: 0.3, roughness: 0.45 }), M(0x8892a2)]);
  wafer.position.y = 0.05; wafer.visible = false; scene.add(wafer);
  const pick = B(0.2, 0.03, 0.15, M(0x2a2f3a, { metalness: 0.6, roughness: 0.2 })); pick.visible = false; scene.add(pick);
  const planMesh = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), new T.MeshBasicMaterial({ transparent: true })); planMesh.rotation.x = -Math.PI / 2; planMesh.position.y = 0.4; planMesh.visible = false; scene.add(planMesh);
  const scan = new T.Mesh(new T.PlaneGeometry(2.4, 0.06), new T.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.8 })); scan.rotation.x = -Math.PI / 2; scan.position.y = 0.42; scan.visible = false; scene.add(scan);

  function floorplan(item, col) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#0d1530'; g.fillRect(0, 0, 512, 512); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(6, 6, 500, 500);
    const blk = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
    if (item.kind === 'gpu') {
      for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 2; gy++) {
        const X = 40 + gx * 110, Y = 60 + gy * 250;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) blk(X + i * 24, Y + j * 36, 20, 30, j % 2 ? '#2fb67c' : '#39e58c');
      }
      blk(40, 216, 432, 70, '#3b82f6'); g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.fillText('Shared cache', 180, 260);
      for (let i = 0; i < 6; i++) { blk(14, 60 + i * 70, 18, 50, '#f59e0b'); blk(480, 60 + i * 70, 18, 50, '#f59e0b'); }
    } else {
      const n = Math.min(64, item.cores), cols = Math.ceil(Math.sqrt(n * 1.6)), rows = Math.ceil(n / cols), w = 420 / cols, h = 160 / rows;
      for (let k = 0; k < n; k++) blk(46 + (k % cols) * w, 40 + Math.floor(k / cols) * h, w - 4, h - 4, '#39e58c');
      for (let k = 0; k < n; k++) blk(46 + (k % cols) * w, 290 + Math.floor(k / cols) * h * 0.6, w - 4, h * 0.6 - 4, '#a78bfa');
      blk(46, 216, 420, 60, '#3b82f6'); g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.fillText('L3 cache', 200, 256);
      blk(46, 400, 420, 70, '#f59e0b'); g.fillStyle = '#1a1200'; g.fillText('Memory and I/O controllers', 90, 444);
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  const VLEN = 30, PH = [0, 6, 12, 19, 25];
  const CAM = [[0.2, 3.6, 2.2], [0.2, 3.4, 2.6], [2.4, 2.0, 2.8], [2.6, 2.2, 3.2], [2.9, 2.4, 3.6]];
  const vid = { on: false, playing: false, t: 0, ph: -1, cb: {} };
  function ease(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
  function camTo(i) { const p0 = camera.position.clone(), p1 = new T.Vector3(...CAM[i]); vid.cam = { p0, p1, t0: vid.t }; }
  function applyVideo() {
    const t = vid.t, ph = PH.filter(x => t >= x).length - 1;
    if (ph !== vid.ph) { vid.ph = ph; camTo(ph); vid.cb.chapter && vid.cb.chapter(ph); }
    if (vid.cam) { const k = ease((t - vid.cam.t0) / 1.2); camera.position.lerpVectors(vid.cam.p0, vid.cam.p1, k); controls.target.set(0, 0.3, 0); }
    // Design: the floor plan is drawn and checked.
    planMesh.visible = scan.visible = ph === 0;
    if (ph === 0) { const k = ease(t / 1.2); planMesh.scale.setScalar(0.2 + 0.8 * k); scan.position.z = -1.2 + ((t * 0.8) % 2.4); }
    // Wafer: dies printed on silicon, one is cut out.
    wafer.visible = ph === 1; pick.visible = ph === 1 && t > 9;
    if (ph === 1) { wafer.rotation.y = t * 0.4; const k = ease((t - 9) / 2); pick.position.set(0, 0.07 + k * 0.9, 0); pick.rotation.y = k * 3; }
    // Package and assembly: the real model comes together.
    group.visible = ph >= 2;
    for (const p of parts) {
      const start = p.cat === 'base' ? 12 + p.i * 0.004 : p.cat === 'si' ? 13.2 + p.i * 0.35 : 14.6 + p.i * 0.45;
      const k = ease((t - start) / 0.8);
      p.o.visible = ph >= 2 && k > 0; p.o.position.y = p.y0 + (1 - k) * 1.2;
    }
    const kc = ph < 3 ? 0 : ease((t - 19.3) / 2);
    for (const l of lift) { l.o.visible = ph >= 3; l.o.position.y = l.y0 + ((l.dy || 0) + (l.dz ? 0.9 : 0)) * (1 - kc) + (l.dy || 0) * 0; l.o.position.z = l.z0; }
    if (accentMat) accentMat.emissiveIntensity = ph === 4 ? 0.4 + Math.sin(t * 6) * 0.35 + 0.35 : 0.25;
    vid.cb.time && vid.cb.time(t, VLEN);
  }
  function endVideo() {
    vid.on = false; vid.playing = false; vid.ph = -1; vid.cam = null;
    wafer.visible = pick.visible = planMesh.visible = scan.visible = false;
    if (group) { group.visible = true; for (const p of parts) { p.o.visible = true; p.o.position.y = p.y0; } for (const l of lift) l.o.visible = true; }
    if (accentMat) accentMat.emissiveIntensity = 0.25;
    open = false; anim.k = 0;
  }
  const ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); });
  ro.observe(host);
  let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
  const clock = new T.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (!visible || document.hidden) return;
    if (vid.on) {
      if (vid.playing) { vid.t += dt; if (vid.t >= VLEN) { vid.t = VLEN; vid.playing = false; vid.cb.end && vid.cb.end(); } }
      applyVideo();
    } else {
      const target = open ? 1 : 0; anim.k += (target - anim.k) * Math.min(1, dt * 6);
      for (const l of lift) { l.o.position.y = l.y0 + (l.dy || 0) * anim.k; l.o.position.z = l.z0 + (l.dz || 0) * anim.k; }
    }
    if (!reduce) for (const f of fans) f.rotation.z -= dt * 9;
    controls.update(); renderer.render(scene, camera);
  })();
  return {
    show(item, col) { if (vid.on) endVideo(); build(item, col); planMesh.material.map = plan; planMesh.material.needsUpdate = true; },
    setOpen, get open() { return open; },
    video: {
      len: VLEN, chapters: PH,
      play(cb) { if (cb) vid.cb = cb; if (!vid.on || vid.t >= VLEN) { vid.t = 0; vid.ph = -1; } vid.on = true; vid.playing = true; controls.autoRotate = false; },
      pause() { vid.playing = false; },
      seek(t) { vid.on = true; vid.t = Math.max(0, Math.min(VLEN, t)); vid.ph = -1; applyVideo(); },
      stop() { endVideo(); controls.autoRotate = !reduce; },
      get playing() { return vid.playing; }, get on() { return vid.on; }
    }
  };
}
