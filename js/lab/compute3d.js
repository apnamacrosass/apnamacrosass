// Home page: "From the Sun to every computer", a 3D energy chain. Sunlight and wind become electricity,
// pass the grid and batteries, reach a data center, and power four kinds of computing:
// an algorithm on a CPU, cloud servers, an LLM on GPUs and a quantum computer.
// Figures are typical published values; they are labelled in the info card.
const T = window.THREE;

// A 550 W panel in India makes about 2.475 kWh a day (about 4.5 peak sun hours).
export const PANEL_W = 550, PANEL_KWH_DAY = 2.475;
export const panelsFor = kw => (kw * 24) / PANEL_KWH_DAY;

export const STOPS = [
  { id: 'sun', lb: 'Sun', n: 'The Sun', hi: 'सूर्य', col: '#fbbf24', fig: '≈ 1,000 W per m² at noon',
    t: 'Every chain starts here. On a clear noon about 1,000 watts of sunlight fall on each square metre of ground. A good site in India gets the equivalent of about 4.5 to 5.5 hours of that full sunshine a day.',
    th: 'हर ऊर्जा की शुरुआत सूर्य से होती है। साफ दोपहर में ज़मीन के हर वर्ग मीटर पर लगभग 1,000 वॉट धूप पड़ती है।' },
  { id: 'solar', lb: 'Solar', n: 'Solar farm', hi: 'सौर पैनल', col: '#f59e0b', fig: '≈ 21% of the light becomes electricity',
    t: 'Silicon solar panels turn about a fifth of that light into direct current. A 550 watt panel makes about 2.5 kilowatt-hours on an average Indian day, and inverters change it to alternating current for the grid. Solar gives nothing at night, so it is paired with batteries and wind.',
    th: 'सिलिकॉन सौर पैनल धूप का लगभग पाँचवाँ हिस्सा बिजली में बदलते हैं। 550 वॉट का एक पैनल भारत में औसतन रोज़ लगभग 2.5 यूनिट बिजली बनाता है। रात में सौर बिजली नहीं बनती, इसलिए बैटरी और पवन ऊर्जा साथ चाहिए।' },
  { id: 'wind', lb: 'Wind', n: 'Wind turbine', hi: 'पवन टरबाइन', col: '#22d3ee', fig: '3 to 5 MW per turbine',
    t: 'Wind keeps blowing after sunset, and in India it is often strongest during the monsoon. A modern onshore turbine rated 3 to 5 megawatts drives a generator, and power electronics match its output to the grid.',
    th: 'सूरज ढलने के बाद भी हवा चलती रहती है। एक आधुनिक पवन टरबाइन 3 से 5 मेगावॉट तक बिजली बना सकती है।' },
  { id: 'grid', lb: 'Grid', n: 'Substation and grid', hi: 'ग्रिड और सबस्टेशन', col: '#39e58c', fig: '33 kV to 765 kV lines, 50 Hz',
    t: 'Transformers raise the voltage for long lines, because higher voltage means lower current and lower losses, then lower it again near the data center. Grid operators balance supply and demand every second so the frequency stays at 50 hertz.',
    th: 'ट्रांसफॉर्मर लंबी लाइनों के लिए वोल्टेज बढ़ाते हैं ताकि नुकसान कम हो, और डेटा सेंटर के पास फिर घटाते हैं। ग्रिड हर सेकंड माँग और आपूर्ति बराबर रखता है, ताकि आवृत्ति 50 हर्ट्ज़ रहे।' },
  { id: 'battery', lb: 'Battery', n: 'Battery storage', hi: 'बैटरी भंडारण', col: '#22c55e', fig: '≈ 90% of stored energy comes back',
    t: 'Lithium-ion batteries store midday solar power and give it back at night. About 90 percent of the energy that goes in comes back out. Switch to night and watch the green flow change direction.',
    th: 'लिथियम-आयन बैटरियाँ दोपहर की सौर बिजली जमा करती हैं और रात में वापस देती हैं। डाली गई लगभग 90 प्रतिशत ऊर्जा वापस मिलती है।' },
  { id: 'dc', lb: 'Data center', n: 'Data center', hi: 'डेटा सेंटर', col: '#4da3ff', kw: 100000, fig: '100 MW campus, PUE 1.1 to 1.5',
    t: 'The data center feeds every computer you see next. For each watt the computers use, another 0.1 to 0.5 watts go to cooling and power conversion; that ratio is called PUE. A large data center campus can draw 100 megawatts or more, day and night.',
    th: 'डेटा सेंटर आगे के सभी कंप्यूटरों को बिजली देता है। कंप्यूटर के हर वॉट के साथ 0.1 से 0.5 वॉट ठंडा करने और बिजली बदलने में लगते हैं। बड़ा डेटा सेंटर कैंपस 100 मेगावॉट या उससे ज़्यादा बिजली लेता है।' },
  { id: 'algo', lb: 'Algorithm', n: 'Algorithm on a CPU', hi: 'एल्गोरिद्म', col: '#60a5fa', kw: 0.015, fig: '≈ 15 W laptop processor',
    t: 'An algorithm is a recipe of steps, and every step costs a tiny amount of energy. Sorting a million numbers with merge sort takes about 20 million comparisons; bubble sort needs about 500 billion. Same answer, about 25,000 times less work. The glowing tree is a binary search, which finds one item among a million in about 20 steps. A better algorithm is the cheapest green energy there is.',
    th: 'एल्गोरिद्म कदमों की एक विधि है, और हर कदम में थोड़ी ऊर्जा लगती है। दस लाख संख्याओं को मर्ज सॉर्ट लगभग 2 करोड़ तुलनाओं में क्रम में लगाता है, जबकि बबल सॉर्ट को लगभग 500 अरब चाहिए। बेहतर एल्गोरिद्म सबसे सस्ती हरित ऊर्जा है।' },
  { id: 'cloud', lb: 'Cloud', n: 'Cloud computing', hi: 'क्लाउड कंप्यूटिंग', col: '#22d3ee', kw: 0.5, fig: '≈ 500 W per server',
    t: 'Cloud computing means renting part of someone else’s servers over the internet. One physical server of about 500 watts runs many virtual machines for different customers, so fewer machines sit idle. Running flexible jobs in the hours and regions with more sun or wind makes it greener still.',
    th: 'क्लाउड कंप्यूटिंग का मतलब है इंटरनेट पर किसी और के सर्वर का हिस्सा किराये पर लेना। लगभग 500 वॉट का एक सर्वर कई ग्राहकों की वर्चुअल मशीनें चलाता है, इसलिए कम मशीनें खाली रहती हैं।' },
  { id: 'llm', lb: 'LLM', n: 'LLM on GPUs', hi: 'एलएलएम और जीपीयू', col: '#a78bfa', kw: 10.2, fig: '≈ 10 kW per 8-GPU server',
    t: 'A large language model is a neural network with billions of numbers, run on GPU servers. One server with eight top GPUs draws about 10 kilowatts. Training GPT-3 was estimated at about 1,287 megawatt-hours. One chat answer is estimated at roughly 0.3 to 3 watt-hours, depending on the model and the length.',
    th: 'लार्ज लैंग्वेज मॉडल अरबों संख्याओं वाला एक न्यूरल नेटवर्क है, जो जीपीयू सर्वर पर चलता है। 8 जीपीयू वाला एक सर्वर लगभग 10 किलोवॉट बिजली लेता है। एक चैट जवाब में अनुमानित 0.3 से 3 वॉट-घंटे लगते हैं।' },
  { id: 'quantum', lb: 'Quantum', n: 'Quantum computer', hi: 'क्वांटम कंप्यूटर', col: '#f472b6', kw: 20, fig: '≈ 10 millikelvin, 15 to 25 kW',
    t: 'Superconducting qubits only work at about 10 millikelvin, colder than outer space. The gold chandelier is a dilution refrigerator, and its pumps and compressor use most of the 15 to 25 kilowatts the system draws. The qubits themselves use almost nothing; keeping them cold costs the energy.',
    th: 'सुपरकंडक्टिंग क्यूबिट लगभग 10 मिलीकेल्विन पर ही काम करते हैं, जो अंतरिक्ष से भी ठंडा है। सोने जैसा झूमर एक डाइल्यूशन फ्रिज है, और 15 से 25 किलोवॉट बिजली का ज़्यादातर हिस्सा ठंडा रखने में जाता है।' }
];

const POS = { sun: [-10, 7, -5], solar: [-7, 0, 0.6], wind: [-7.6, 0, -3.6], grid: [-3.6, 0, -0.6], battery: [-3.4, 0, 2.9],
  dc: [0.6, 0, 0], algo: [4.6, 0, 3.6], cloud: [4.4, 0, -2.8], llm: [8.6, 0, 1.6], quantum: [8.6, 0, -3] };
const LABEL_Y = { sun: 1.8, solar: 1.2, wind: 3.9, grid: 3.2, battery: 0.9, dc: 1.9, algo: 2.6, cloud: 3.1, llm: 3.0, quantum: 3.4 };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}
const glowTex = canvasTex(64, 64, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

export function createComputeWorld(host, ui) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'Interactive 3D model: energy from the Sun to algorithms, cloud computing, LLMs and quantum computers');
  host.prepend(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 300);
  const HOME = { pos: new T.Vector3(0.3, 11, 13.5), tgt: new T.Vector3(0.3, 0.6, -0.4) };
  camera.position.copy(HOME.pos);
  const controls = new T.OrbitControls(camera, canvas);
  controls.target.copy(HOME.tgt); controls.enableDamping = true; controls.minDistance = 3; controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.47;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const amb = new T.HemisphereLight(0xcfe3ff, 0x1a2a5a, 0.85); scene.add(amb);
  const sunLight = new T.DirectionalLight(0xfff1d0, 1.3); sunLight.position.set(-10, 12, 4); scene.add(sunLight);
  const fill = new T.PointLight(0x8b5cf6, 0.6, 30); fill.position.set(8, 6, 4); scene.add(fill);

  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1, ...o });
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
  const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 20) => { const c = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m); c.position.set(x, y, z); return c; };
  const glow = (col, s) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); sp.scale.set(s, s, 1); return sp; };

  // Ground: a dark blue disc with a coloured pad under each stop.
  const ground = new T.Mesh(new T.CircleGeometry(16, 72), mat(0x173470, { roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
  const gridLines = new T.GridHelper(32, 32, 0x2c4f97, 0x2c4f97); gridLines.material.transparent = true; gridLines.material.opacity = 0.18; scene.add(gridLines);

  const groups = {}, pads = {};
  for (const s of STOPS) {
    const g = new T.Group(); g.position.set(...POS[s.id]); g.userData.stop = s; scene.add(g); groups[s.id] = g;
    if (s.id !== 'sun') {
      const pad = new T.Mesh(new T.CircleGeometry(s.id === 'dc' ? 2.1 : 1.45, 48), new T.MeshBasicMaterial({ color: s.col, transparent: true, opacity: 0.22 }));
      pad.rotation.x = -Math.PI / 2; pad.position.y = 0.005; g.add(pad); pads[s.id] = pad;
    }
  }
  const anim = [];   // per-frame animations: f(t, dt)

  // --- Sun
  const sunMat = new T.MeshBasicMaterial({ color: 0xffc43d });
  const sunMesh = new T.Mesh(new T.SphereGeometry(1.25, 40, 20), sunMat); groups.sun.add(sunMesh);
  const sunGlow = glow(0xffa62b, 7.5); groups.sun.add(sunGlow);

  // --- Solar farm: 3 rows of 4 panels facing the Sun
  const cellTex = canvasTex(128, 96, (g, w, h) => {
    g.fillStyle = '#1e40af'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(191,219,254,.55)'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += w / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
  const panelMat = new T.MeshStandardMaterial({ map: cellTex, roughness: 0.3, metalness: 0.4, emissive: 0x1d4ed8, emissiveIntensity: 0.15 });
  const steel = mat(0x9fb3c8, { metalness: 0.6, roughness: 0.4 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = -1.5 + c * 1.0, z = -1 + r * 1.0;
    const p = box(0.9, 0.04, 0.62, panelMat, x, 0.55, z); p.rotation.z = 0.5; groups.solar.add(p);
    groups.solar.add(cyl(0.03, 0.03, 0.5, steel, x, 0.27, z, 8));
  }
  groups.solar.add(box(0.5, 0.45, 0.4, mat(0xe5e7eb), 1.25, 0.23, 1.3));   // inverter

  // --- Wind turbine
  const white = mat(0xf1f5f9, { roughness: 0.4 });
  groups.wind.add(cyl(0.07, 0.15, 3.4, white, 0, 1.7, 0, 16));
  groups.wind.add(box(0.28, 0.28, 0.5, white, 0, 3.45, 0.05));
  const rotor = new T.Group(); rotor.position.set(0, 3.45, 0.33); groups.wind.add(rotor);
  rotor.add(new T.Mesh(new T.SphereGeometry(0.12, 16, 8), white));
  for (let i = 0; i < 3; i++) { const b = box(0.12, 1.55, 0.04, white, 0, 0.82, 0); const arm = new T.Group(); arm.rotation.z = (i * Math.PI * 2) / 3; arm.add(b); rotor.add(arm); }
  anim.push((t, dt) => { rotor.rotation.z -= dt * 1.6; });

  // --- Grid: lattice pylon and a transformer
  const pyl = new T.Mesh(new T.CylinderGeometry(0.12, 0.6, 3, 4, 6, true), new T.MeshBasicMaterial({ color: 0xcbd5e1, wireframe: true }));
  pyl.position.set(-0.6, 1.5, -0.4); pyl.rotation.y = Math.PI / 4; groups.grid.add(pyl);
  groups.grid.add(box(1.6, 0.06, 0.08, steel, -0.6, 2.75, -0.4)); groups.grid.add(box(1.1, 0.06, 0.08, steel, -0.6, 2.3, -0.4));
  const tx = box(0.9, 0.75, 0.7, mat(0x64748b, { metalness: 0.5 }), 0.6, 0.38, 0.4); groups.grid.add(tx);
  for (let i = 0; i < 3; i++) groups.grid.add(cyl(0.05, 0.07, 0.35, mat(0xb45309), 0.35 + i * 0.25, 0.92, 0.4, 10));
  for (let i = 0; i < 5; i++) groups.grid.add(box(0.04, 0.6, 0.78, mat(0x475569), 0.18 + i * 0.21, 0.36, 0.4));

  // --- Battery containers with charge bars
  const batBars = [];
  for (let i = 0; i < 3; i++) {
    const z = -0.7 + i * 0.7;
    groups.battery.add(box(1.3, 0.55, 0.5, mat(0x15803d), 0, 0.28, z));
    groups.battery.add(box(1.31, 0.06, 0.51, mat(0xf8fafc), 0, 0.45, z));
    const bar = box(1.0, 0.08, 0.02, new T.MeshBasicMaterial({ color: 0x86efac }), 0, 0.22, z + 0.26); groups.battery.add(bar); batBars.push(bar);
  }
  const charge = { v: 0.55 };

  // --- Data center building
  groups.dc.add(box(2.6, 1.2, 1.9, mat(0xdbe7ff, { roughness: 0.6 }), 0, 0.6, 0));
  groups.dc.add(box(2.66, 0.08, 1.96, mat(0x1e293b), 0, 1.24, 0));
  const band = box(2.62, 0.1, 1.92, new T.MeshBasicMaterial({ color: 0x22d3ee }), 0, 0.92, 0); groups.dc.add(band);
  for (let i = 0; i < 6; i++) groups.dc.add(box(0.28, 0.5, 0.02, mat(0x0f172a, { emissive: 0x1e3a8a, emissiveIntensity: 0.6 }), -1.0 + i * 0.4, 0.45, 0.96));
  const fans = [];
  for (let i = 0; i < 3; i++) {
    groups.dc.add(cyl(0.28, 0.28, 0.16, mat(0x94a3b8), -0.8 + i * 0.8, 1.36, -0.3));
    const f = box(0.48, 0.02, 0.07, mat(0x334155), -0.8 + i * 0.8, 1.46, -0.3); groups.dc.add(f); fans.push(f);
  }
  anim.push((t, dt) => { for (const f of fans) f.rotation.y += dt * 6; band.material.color.setHSL(0.52, 0.85, 0.5 + 0.12 * Math.sin(t * 2)).convertSRGBToLinear(); });

  // --- Algorithm: CPU chip and a binary search tree that lights its path
  groups.algo.add(box(1.2, 0.08, 1.2, mat(0x166534), 0, 0.04, 0));
  const chipTex = canvasTex(128, 128, (g, w) => { g.fillStyle = '#cbd5e1'; g.fillRect(0, 0, w, w); g.fillStyle = '#334155'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('CPU', w / 2, w / 2 + 14); });
  groups.algo.add(box(0.7, 0.1, 0.7, new T.MeshStandardMaterial({ map: chipTex, metalness: 0.6, roughness: 0.35 }), 0, 0.13, 0));
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { groups.algo.add(box(0.04, 0.02, 0.18, mat(0xfbbf24, { metalness: 0.8 }), -0.42 + i * 0.12, 0.09, s * 0.48)); }
  const treeNodes = [], treeLevels = [[0], [-0.7, 0.7], [-1.05, -0.35, 0.35, 1.05]];
  const nodeMat = () => new T.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x1d4ed8, emissiveIntensity: 0.3 });
  treeLevels.forEach((xs, l) => xs.forEach(x => { const m = new T.Mesh(new T.SphereGeometry(0.13, 16, 8), nodeMat()); m.position.set(x, 2.2 - l * 0.6, 0); groups.algo.add(m); treeNodes.push(m); }));
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
  const lineMat = c => new T.LineBasicMaterial({ color: c, transparent: true, opacity: 0.6 });
  for (const [a, b] of edges) groups.algo.add(new T.Line(new T.BufferGeometry().setFromPoints([treeNodes[a].position, treeNodes[b].position]), lineMat(0x93c5fd)));
  groups.algo.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0.2, 0), treeNodes[0].position]), lineMat(0x60a5fa)));
  const paths = [[0, 1, 4], [0, 2, 5], [0, 1, 3], [0, 2, 6]];
  anim.push(t => {
    const p = paths[Math.floor(t / 2.4) % paths.length], k = Math.floor((t % 2.4) / 0.6);
    treeNodes.forEach((m, i) => { const on = p.indexOf(i) > -1 && p.indexOf(i) <= k; m.material.emissive.setHex(on ? 0xfbbf24 : 0x1d4ed8).convertSRGBToLinear(); m.material.emissiveIntensity = on ? 1 : 0.3; });
  });

  // --- Cloud computing: three racks and a cloud with virtual machines circling it
  const ledTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#0b1220'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 10) { g.fillStyle = '#1e293b'; g.fillRect(4, y, w - 8, 7); g.fillStyle = y % 20 ? '#22d3ee' : '#39e58c'; g.fillRect(w - 14, y + 2, 5, 3); } });
  const rackMat = new T.MeshStandardMaterial({ map: ledTex, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: 0.6, roughness: 0.5 });
  for (let i = 0; i < 3; i++) groups.cloud.add(box(0.45, 1.3, 0.55, [mat(0x111827), mat(0x111827), mat(0x111827), mat(0x111827), rackMat, mat(0x111827)], -0.55 + i * 0.55, 0.65, 0));
  const cloud = new T.Group(); cloud.position.set(0, 2.55, 0); groups.cloud.add(cloud);
  const cloudMat = new T.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x0e7490, emissiveIntensity: 0.25, transparent: true, opacity: 0.92, roughness: 0.9 });
  [[0, 0, 0, 0.45], [-0.45, -0.08, 0.05, 0.34], [0.46, -0.06, 0, 0.36], [-0.2, 0.22, -0.1, 0.32], [0.22, 0.2, 0.08, 0.3], [0.75, -0.14, 0, 0.24], [-0.75, -0.14, 0, 0.24]]
    .forEach(([x, y, z, r]) => { const m = new T.Mesh(new T.SphereGeometry(r, 20, 12), cloudMat); m.position.set(x, y, z); cloud.add(m); });
  const vms = [];
  for (let i = 0; i < 5; i++) { const v = box(0.14, 0.1, 0.14, mat([0x22d3ee, 0x39e58c, 0xa78bfa, 0xfbbf24, 0xf472b6][i], { emissive: [0x0891b2, 0x15803d, 0x6d28d9, 0xb45309, 0xbe185d][i], emissiveIntensity: 0.6 })); cloud.add(v); vms.push(v); }
  anim.push(t => vms.forEach((v, i) => { const a = t * 0.8 + (i * Math.PI * 2) / 5; v.position.set(Math.cos(a) * 1.0, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.55); v.rotation.y = a; }));

  // --- LLM: GPU racks and a glowing neural network with signals moving through it
  const gpuTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#0b1220'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 16) { g.fillStyle = '#14532d'; g.fillRect(4, y, w - 8, 12); g.fillStyle = '#4ade80'; g.fillRect(8, y + 4, w - 16, 3); } });
  const gpuMat = new T.MeshStandardMaterial({ map: gpuTex, emissive: 0xffffff, emissiveMap: gpuTex, emissiveIntensity: 0.7 });
  for (let i = 0; i < 2; i++) groups.llm.add(box(0.6, 1.4, 0.7, [mat(0x111827), mat(0x111827), mat(0x111827), mat(0x111827), gpuMat, mat(0x111827)], -0.4 + i * 0.75, 0.7, 0));
  const layers = [3, 5, 5, 3], nn = [];
  layers.forEach((n, l) => { const row = []; for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.SphereGeometry(0.09, 12, 8), new T.MeshStandardMaterial({ color: 0xddd6fe, emissive: 0x7c3aed, emissiveIntensity: 0.5 })); m.position.set(-1.1 + l * 0.75, 2.35 + (i - (n - 1) / 2) * 0.3, 0); groups.llm.add(m); row.push(m); } nn.push(row); });
  const wires = [];
  for (let l = 0; l < layers.length - 1; l++) for (const a of nn[l]) for (const b of nn[l + 1]) { wires.push([a.position, b.position]); }
  const wg = new T.BufferGeometry().setFromPoints(wires.flat());
  groups.llm.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.28 })));
  const signals = Array.from({ length: 10 }, (_, i) => { const s = glow(0xe9d5ff, 0.28); groups.llm.add(s); return { s, w: (i * 7) % wires.length, k: i / 10 }; });
  anim.push((t, dt) => {
    for (const sg of signals) { sg.k += dt * 1.4; if (sg.k >= 1) { sg.k = 0; sg.w = Math.floor(Math.random() * wires.length); } const [a, b] = wires[sg.w]; sg.s.position.lerpVectors(a, b, sg.k); }
    nn.flat().forEach((m, i) => { m.material.emissiveIntensity = 0.45 + 0.4 * Math.max(0, Math.sin(t * 3 - i * 0.5)); });
  });

  // --- Quantum computer: a dilution refrigerator "chandelier" and a qubit on a Bloch sphere
  const gold = mat(0xf5c542, { metalness: 0.55, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.35 });
  const copper = mat(0xf59e0b, { metalness: 0.5, roughness: 0.35, emissive: 0x7c2d12, emissiveIntensity: 0.3 });
  groups.quantum.add(box(1.7, 0.08, 1.2, mat(0x64748b, { metalness: 0.6 }), 0, 3.0, 0));
  for (const [x, z] of [[-0.75, -0.5], [0.75, -0.5], [-0.75, 0.5], [0.75, 0.5]]) groups.quantum.add(cyl(0.03, 0.03, 3.0, steel, x, 1.5, z, 8));
  const plates = [0.55, 0.48, 0.4, 0.33, 0.26];
  plates.forEach((r, i) => {
    const y = 2.75 - i * 0.42;
    groups.quantum.add(cyl(r, r, 0.07, gold, 0, y, 0, 40));
    if (i < plates.length - 1) for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; groups.quantum.add(cyl(0.025, 0.025, 0.42, gold, Math.cos(a) * r * 0.75, y - 0.21, Math.sin(a) * r * 0.75, 8)); }
  });
  for (let k = 0; k < 3; k++) {   // coiled coax lines
    const pts = []; for (let i = 0; i <= 60; i++) { const a = i * 0.45 + k * 2.1, rr = 0.16 - i * 0.0012; pts.push(new T.Vector3(Math.cos(a) * rr, 2.72 - i * 0.03, Math.sin(a) * rr)); }
    groups.quantum.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, 0.012, 6, false), copper));
  }
  groups.quantum.add(cyl(0.12, 0.12, 0.06, mat(0x0f172a), 0, 0.98, 0, 20));
  const shield = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 2.3, 40, 1, true), new T.MeshStandardMaterial({ color: 0xbfdbfe, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false }));
  shield.position.y = 1.75; groups.quantum.add(shield);
  const bloch = new T.Group(); bloch.position.set(0, 0.5, 0); groups.quantum.add(bloch);
  bloch.add(new T.Mesh(new T.SphereGeometry(0.32, 16, 10), new T.MeshBasicMaterial({ color: 0xf9a8d4, wireframe: true, transparent: true, opacity: 0.55 })));
  const arrow = new T.Group(); bloch.add(arrow);
  arrow.add(cyl(0.02, 0.02, 0.3, new T.MeshBasicMaterial({ color: 0xf472b6 }), 0, 0.15, 0, 8));
  const tip = new T.Mesh(new T.ConeGeometry(0.06, 0.1, 12), new T.MeshBasicMaterial({ color: 0xf472b6 })); tip.position.y = 0.33; arrow.add(tip);
  groups.quantum.add(box(0.6, 0.55, 0.5, mat(0x1d4ed8), 1.25, 0.28, 0.5));   // compressor
  anim.push(t => { arrow.rotation.set(Math.sin(t * 0.9) * 1.2, t * 1.4, 0); shield.material.opacity = 0.1 + 0.05 * Math.sin(t * 1.5); });

  // --- Energy flows: tubes with moving particles
  const P = (id, x = 0, y = 0, z = 0) => new T.Vector3(POS[id][0] + x, POS[id][1] + y, POS[id][2] + z);
  const state = { playing: !reduce, night: false, visible: false, labels: true, selected: null };
  const LINKS = [
    { a: P('sun'), b: P('solar', 0, 0.7, 0), col: 0xffd34d, n: 10, mode: 'day', lift: 0 },
    { a: P('solar', 1.3, 0.5, 1.2), b: P('grid', 0.6, 0.8, 0.4), col: 0xfbbf24, n: 8, mode: 'day' },
    { a: P('wind', 0, 0.3, 0), b: P('grid', -0.6, 0.3, -0.4), col: 0x22d3ee, n: 6, mode: 'always' },
    { a: P('grid', 0.6, 0.5, 0.8), b: P('battery', 0, 0.6, -0.6), col: 0x22c55e, n: 6, mode: 'charge' },
    { a: P('grid', 1.0, 0.6, 0.4), b: P('dc', -1.3, 0.7, 0), col: 0x4da3ff, n: 10, mode: 'always' },
    { a: P('dc', 1.0, 0.6, 0.95), b: P('algo', 0, 0.2, 0), col: 0x60a5fa, n: 3, mode: 'always' },
    { a: P('dc', 1.3, 0.8, -0.6), b: P('cloud', -0.8, 0.7, 0), col: 0x22d3ee, n: 6, mode: 'always' },
    { a: P('dc', 1.3, 0.6, 0.3), b: P('llm', -0.7, 0.7, 0), col: 0xa78bfa, n: 14, mode: 'always' },
    { a: P('dc', 1.0, 0.9, -0.95), b: P('quantum', -0.9, 0.5, 0.5), col: 0xf472b6, n: 10, mode: 'always' }
  ];
  for (const L of LINKS) {
    const mid = L.a.clone().lerp(L.b, 0.5); mid.y += L.lift ?? 1.1;
    L.curve = new T.CatmullRomCurve3([L.a, mid, L.b]);
    L.tube = new T.Mesh(new T.TubeGeometry(L.curve, 48, 0.035, 6, false), new T.MeshBasicMaterial({ color: L.col, transparent: true, opacity: 0.35 }));
    scene.add(L.tube);
    L.dots = Array.from({ length: L.n }, (_, i) => { const s = glow(L.col, 0.42); scene.add(s); return { s, k: i / L.n }; });
  }
  function flowDir(L) {
    if (L.mode === 'day') return state.night ? 0 : 1;
    if (L.mode === 'charge') return state.night ? -1 : 1;
    return 1;
  }

  // Day and night
  function applyNight() {
    const n = state.night;
    sunMesh.visible = sunGlow.visible = !n;
    sunLight.intensity = n ? 0.15 : 1.3; amb.intensity = n ? 0.45 : 0.85;
    panelMat.emissiveIntensity = n ? 0.02 : 0.15;
    host.classList.toggle('night', n);
    for (const L of LINKS) { const d = flowDir(L); L.tube.visible = d !== 0; L.dots.forEach(o => (o.s.visible = d !== 0)); }
  }

  // HTML labels
  const labels = STOPS.map(s => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'sslbl cwlbl'; el.textContent = s.lb; el.title = s.n; el.style.setProperty('--lc', s.col);
    el.addEventListener('click', () => select(s.id, true)); ui.labels.appendChild(el); return { s, el };
  });

  function select(id, fly) {
    const s = STOPS.find(x => x.id === id); if (!s) return;
    state.selected = id;
    for (const l of labels) l.el.setAttribute('aria-pressed', l.s.id === id);
    for (const k in pads) pads[k].material.opacity = k === id ? 0.6 : 0.22;
    if (fly) focus(id);
    ui.onSelect(s);
  }

  // Camera flights
  let flight = null;
  function flyTo(pos, tgt, dur = 1.2) { flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: tgt, k: 0, dur: reduce ? 0.01 : dur }; }
  function focus(id) {
    if (id === 'sun') return flyTo(new T.Vector3(-4, 8, 8), P('sun', 1, -1.5, 1));
    const g = groups[id], c = new T.Vector3(...POS[id]); c.y = id === 'wind' || id === 'grid' ? 1.6 : 1.1;
    const off = id === 'dc' ? new T.Vector3(2.5, 3.2, 6) : new T.Vector3(1.6, 2.4, 4.6);
    flyTo(c.clone().add(off), c); void g;
  }
  function overview() { flyTo(HOME.pos.clone(), HOME.tgt.clone()); for (const l of labels) l.el.setAttribute('aria-pressed', false); for (const k in pads) pads[k].material.opacity = 0.22; state.selected = null; }

  // Picking (ignore drags)
  const ray = new T.Raycaster(), ndc = new T.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; flight = null; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const rc = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(Object.values(groups), true).find(h => h.object.type === 'Mesh');
    if (!hit) return;
    let o = hit.object; while (o && !o.userData.stop) o = o.parent;
    if (o) select(o.userData.stop.id, true);
  });

  const ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = Math.min(75, Math.max(40, 2 * Math.atan(0.7 / camera.aspect) * 180 / Math.PI)); camera.updateProjectionMatrix(); });
  ro.observe(host);
  new IntersectionObserver(es => { state.visible = es[0].isIntersecting; }).observe(host);

  const clock = new T.Clock(), v = new T.Vector3(); let time = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (!state.visible || document.hidden) return;
    if (state.playing) {
      time += dt;
      for (const f of anim) f(time, dt);
      for (const L of LINKS) {
        const d = flowDir(L); if (!d) continue;
        for (const o of L.dots) { o.k = (o.k + dt * 0.32 * d + 1) % 1; L.curve.getPointAt(o.k, o.s.position); }
      }
      charge.v = Math.min(1, Math.max(0.08, charge.v + dt * (state.night ? -0.03 : 0.03)));
      batBars.forEach(b => { b.scale.x = charge.v; b.position.x = -0.5 * (1 - charge.v); b.material.color.setHex(charge.v > 0.3 ? 0x86efac : 0xfbbf24).convertSRGBToLinear(); });
    }
    if (flight) {
      flight.k = Math.min(1, flight.k + dt / flight.dur); const e = flight.k < 0.5 ? 2 * flight.k * flight.k : 1 - Math.pow(-2 * flight.k + 2, 2) / 2;
      camera.position.lerpVectors(flight.p0, flight.p1, e); controls.target.lerpVectors(flight.t0, flight.t1, e);
      if (flight.k >= 1) flight = null;
    }
    controls.update();
    renderer.render(scene, camera);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const l of labels) {
      v.set(...POS[l.s.id]); v.y += LABEL_Y[l.s.id]; v.project(camera);
      const off = v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02;
      l.el.hidden = off || !state.labels || (l.s.id === 'sun' && state.night);
      if (!off) l.el.style.transform = `translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px) translate(-50%,-100%)`;
    }
  }
  const lin = new Set();
  scene.traverse(o => { for (const m of [].concat(o.material || [])) { if (lin.has(m)) continue; lin.add(m); m.color && m.color.convertSRGBToLinear(); m.emissive && m.emissive.convertSRGBToLinear(); } });
  applyNight();
  // Draw one frame of every animation so a paused (reduced-motion) scene still looks complete.
  for (const f of anim) f(1, 0);
  for (const L of LINKS) for (const o of L.dots) L.curve.getPointAt(o.k, o.s.position);
  requestAnimationFrame(frame);

  return {
    state, select, focus, overview,
    setPlaying(on) { state.playing = on; },
    setNight(on) { state.night = on; applyNight(); },
    setLabels(on) { state.labels = on; }
  };
}
