// Robotics Lab page: robot list, 3D stage and the Explore / Wiring / Build / Program / Deploy tabs.
import { ROBOTS, CATS, PARTS, STAGES, DEPLOY, PROGRAMS, ROS, group } from './data.js';
import { WHY } from './why.js';
import { say, hush, canSay } from '../say.js';
import { LESSONS, pidSim } from './course.js';
import { initCourse } from '../course-ui.js';
import { initDesign } from './design.js';
import { JOBS, startWork } from './work.js';
import { buildRobot, buildWires, disposeAll, WIRE } from './build3d.js';

const T = window.THREE, $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const pname = id => PARTS[id]?.[0] ?? id;
const DONE = 'apnama-robots-done';
let done = new Set(); try { done = new Set(JSON.parse(localStorage.getItem(DONE) || '[]')); } catch { /* private mode */ }
const saveDone = () => { try { localStorage.setItem(DONE, JSON.stringify([...done])); } catch { /* ignore */ } };

let cur = null, K = null, wires = null, tab = 'work', stage3 = null, selected = null, buildStep = 0, blocked = false, mission = false, runner = null, challenge = null, checks = new Set(), wireOn = { power: true, data: true, sensor: true, safety: true };

// ---------- 3D stage ----------
const lights = s => { s.add(new T.HemisphereLight(0xe0ecff, 0x2a3350, 0.95)); const a = new T.DirectionalLight(0xffffff, 1.35); a.position.set(4, 8, 6); const b = new T.DirectionalLight(0xbcd2ff, 0.5); b.position.set(-6, 4, -5); s.add(a, b); };
function stage() {
  if (stage3) return stage3;
  const box = $('rbStage'), r = new T.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputEncoding = T.sRGBEncoding; box.prepend(r.domElement);
  r.domElement.setAttribute('role', 'img');
  const scene = new T.Scene(); scene.background = new T.Color('#12295f'); lights(scene);
  const cam = new T.PerspectiveCamera(36, 1, 0.01, 200), ctl = new T.OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.maxPolarAngle = 1.62; ctl.autoRotate = !reduce; ctl.autoRotateSpeed = 0.9; ctl.addEventListener('start', () => { ctl.autoRotate = false; });
  const world = new T.Group(), grid = new T.GridHelper(12, 48, 0x6d8fe0, 0x2f4f9c), floor = new T.Mesh(new T.CircleGeometry(6, 48), new T.MeshStandardMaterial({ color: new T.Color(0x24489c).convertSRGBToLinear(), roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.004; scene.add(world, grid, floor);
  const person = new T.Group(), skin = new T.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 }), bod = new T.Mesh(new T.CylinderGeometry(0.14, 0.1, 0.95, 20), skin), hd = new T.Mesh(new T.SphereGeometry(0.12, 20, 14), skin); bod.position.y = 0.55; hd.position.y = 1.2; person.add(bod, hd); person.visible = false; scene.add(person);
  const cube = new T.Mesh(new T.BoxGeometry(0.11, 0.11, 0.11), new T.MeshStandardMaterial({ color: 0xa78bfa, roughness: 0.5 })); cube.visible = false; scene.add(cube);
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; new ResizeObserver(size).observe(box); size();
  const clock = new T.Clock(); let vis = true; new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(box);
  stage3 = { r, scene, cam, ctl, world, grid, floor, person, cube, size }; let time = 0;
  const loop = () => { requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), 0.05); if (!vis || document.hidden) return; time += dt; tick(dt, time); ctl.update(); r.render(scene, cam); };
  let down = null; r.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; }); r.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return; const b = r.domElement.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), cam); const see = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }; const hit = ray.intersectObject(world, true).find(h => { if (!see(h.object) || h.object.material.opacity < 0.5) return false; for (let p = h.object; p; p = p.parent) if (p.userData.part) return true; return false; }); if (!hit) return; let p = hit.object; while (!p.userData.part) p = p.parent; pickPart(p.userData.part); });
  loop(); return stage3;
}
let job = null, paused = false, rate = 1;
let booted = false, phase = 0, amount = 0, heading = 0, pos = null, order = [];
const GROUND = { mars: [0x9a4a2a, 0x7c3a20], moon: [0x8b8f98, 0x6b7078] };
// Builds the 3D robot from its parts. Also used to get a clean robot back after it has worked.
function model(r) {
  const s = stage(); if (job) { job.stop(); job = null; } halo = null; if (K) { s.world.clear(); disposeAll(K.root); if (K.env) disposeAll(K.env); if (wires) disposeAll(wires); }
  K = buildRobot(r.kind, r.opts); K.root.scale.setScalar(r.opts.scale ?? 1); pos = new T.Group(); pos.add(K.root); s.world.add(pos); if (K.env) s.world.add(K.env);
  // every part instance keeps its own rest position, for the exploded view
  K.root.updateMatrixWorld(true); wires = buildWires(K); K.root.add(wires); wires.visible = false;
  const bx = new T.Box3().setFromObject(K.env ? s.world : K.root), c = bx.getCenter(new T.Vector3()), rad = bx.getBoundingSphere(new T.Sphere()).radius; K.view = { c, rad }; aim();
}
function load(id, scroll) {
  const r = ROBOTS.find(x => x.id === id) ?? ROBOTS[0], s = stage(); cur = r; if (!job) stopRun(); model(r);
  const g = GROUND[K.ground] ?? (K.space ? [0x050914, 0x050914] : [0x24489c, 0]); s.floor.material.color.set(g[0]).convertSRGBToLinear(); s.scene.background.set(K.ground === 'mars' ? '#5b2f22' : K.ground === 'moon' ? '#05070d' : K.space ? '#040814' : '#12295f'); s.grid.visible = !K.ground && !K.space; s.floor.visible = !K.space;
  s.r.domElement.setAttribute('aria-label', `3D model of ${r.n}. Drag to turn it.`);
  heading = 0; phase = 0; amount = 0; selected = null; checks = new Set(); challenge = null; buildStep = 0; order = [...new Set(K.net.map((_, i) => i))];
  $('rbName').textContent = r.n; $('rbMeta').textContent = `${r.maker} · ${r.country}`; $('rbUse').textContent = r.use; $('rbFact').textContent = r.fact; const w = WHY[r.id]; $('rbWhy').textContent = w[0]; $('rbInstead').textContent = w[1]; $('rbLimit').textContent = w[2]; hush();
  const a = $('rbSite'), v = $('rbSay'); v.hidden = !canSay; v.onclick = () => say(`${r.n}, made by ${r.maker}. It is used for this: ${r.use}. ${r.fact} Why was it built? ${w[0]} Why a robot? ${w[1]} What it cannot do well: ${w[2]}`, v); a.hidden = !r.url; if (r.url) Object.assign(a, { href: r.url, target: '_blank', rel: 'noopener noreferrer' }); $('rbNum').textContent = `Robot ${r.num} of ${ROBOTS.length}`;
  document.querySelectorAll('#rbList .open').forEach(b => b.setAttribute('aria-current', b.dataset.id === r.id)); setTab(tab);
  if (booted) history.replaceState(null, '', '#r=' + r.id); booted = true; if (scroll) $('studio').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}
function aim(k = 1) { const s = stage(), { c, rad } = K.view, d = rad / Math.sin(T.MathUtils.degToRad(s.cam.fov) / 2) * 1.02 * k * Math.max(1, 0.95 / s.cam.aspect); s.ctl.target.copy(c); s.cam.position.copy(c).add(new T.Vector3(0.62, 0.36, 1).normalize().multiplyScalar(d)); s.ctl.minDistance = d * 0.12; s.ctl.maxDistance = d * 4; s.ctl.autoRotate = !reduce; }
const eachPart = fn => K.root.traverse(o => { if (o.userData.part) fn(o, o.userData.part, o.userData.stage); });
function ghost(on, op = 0.13) { const m = K.m; for (const k of ['shell', 'acc']) { m[k].transparent = on; m[k].opacity = on ? op : 1; m[k].depthWrite = !on; m[k].needsUpdate = true; } eachPart((o, id) => { if (id === 'cover' || id === 'cabinet') o.traverse(q => { if (q.isMesh && !['shell', 'acc'].some(k => q.material === m[k])) q.visible = !on; }); }); }
let halo = null;
function highlight(id) {
  if (halo) { halo.forEach(h => { h.parent?.remove(h); h.geometry.dispose(); h.material.dispose(); }); halo = null; } selected = id; if (!id || !K.inst[id]) return;
  halo = K.inst[id].map(o => { const inv = o.matrixWorld.clone(); o.updateWorldMatrix(true, true); inv.copy(o.matrixWorld).invert(); const b = new T.Box3(); o.traverse(m => { if (m.isMesh && !m.userData.halo) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld.clone().premultiply(inv))); } }); const sz = b.getSize(new T.Vector3()).addScalar(0.014), h = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(sz.x, sz.y, sz.z)), new T.LineBasicMaterial({ color: 0xfde047, depthTest: false, transparent: true })); b.getCenter(h.position); h.renderOrder = 9; o.add(h); return h; });
}
function pickPart(id) { if (tab === 'program' || tab === 'deploy' || tab === 'work') return; highlight(id); if (tab === 'explore') showPart(id); else if (tab === 'wiring' && !challenge) { drawWireRows(id); } else $('rbMsg').textContent = `${pname(id)}: ${PARTS[id][1]}`; }

// ---------- animation ----------
function tick(dt, time) {
  if (!K) return; if (job) { if (!paused) job.tick(dt * rate); return; } const s = stage3;
  if (wires.visible) wires.children.forEach(w => { if (w.visible) { const { curve, dot, ph } = w.userData; dot.position.copy(curve.getPoint(reduce ? 0.5 : (time * 0.45 + ph) % 1)); } });
  if (runner && !(blocked && mission)) { const more = runner(dt); if (!more) { runner = null; endRun(); } }
  const want = runner && !(blocked && mission) ? (runner.move ?? 1) : 0; amount += (want - amount) * Math.min(1, dt * 6); if (amount > 0.002) phase += dt * (K.stride ?? 6);
  if (K.anim && (runner || amount > 0.002)) K.anim(phase, K.fly && runner ? 1 : amount); if (K.wheels && runner?.v) for (const [w, r] of K.wheels) w.rotation.x += runner.v * dt / r / (K.root.scale.x);
}
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// Turns a list of steps into a function the frame loop can call. Each step: {time, run(k), move, v}
function sequence(steps, onStep) { let i = 0, t = 0, begun = false; const f = dt => { if (i >= steps.length) return false; const st = steps[i]; if (!begun) { st.start?.(); onStep?.(st); begun = true; f.move = st.move ?? 0; f.v = st.v ?? 0; } t += dt; st.run?.(ease(Math.min(1, t / st.time)), Math.min(1, t / st.time)); if (t >= st.time) { i++; t = 0; begun = false; } return i < steps.length; }; return f; }
const LIMIT = 2.6;
function driveSteps(cmds) {
  const out = []; for (const c of cmds) {
    if (c.k === 'wait') out.push({ line: c.line, time: c.n, move: K.fly ? 1 : 0 });
    else if (c.k === 'turn') { let h0; out.push({ line: c.line, time: Math.max(0.4, Math.abs(c.n) / 80), move: 0.6, start: () => { h0 = heading; }, run: k => { heading = h0 + c.n * Math.PI / 180 * k; pos.rotation.y = heading; } }); }
    else { const n = c.k === 'back' ? -c.n : c.n; let p0; out.push({ line: c.line, time: Math.max(0.3, Math.abs(n) / K.speed), move: 1, v: Math.sign(n) * K.speed, start: () => { p0 = pos.position.clone(); }, run: (_, k) => { pos.position.set(p0.x + Math.sin(heading) * n * k, 0, p0.z + Math.cos(heading) * n * k); const L = Math.hypot(pos.position.x, pos.position.z); if (L > LIMIT) pos.position.multiplyScalar(LIMIT / L); } }); }
  } return out;
}
const who = () => K.space ? 'an astronaut' : 'a person';
let pose = [0, 0, 0, 0, 1];
const JN = { base: 0, shoulder: 1, elbow: 2, wrist: 3 };
function armSteps(cmds) {
  const out = [], s = stage3; const to = (line, fn, time) => { let a, b; out.push({ line, time, move: 1, start: () => { a = [...pose]; b = fn([...pose]); }, run: k => { pose = a.map((v, i) => v + (b[i] - v) * k); K.pose(...pose); } }); };
  for (const c of cmds) {
    if (c.k === 'wait') out.push({ line: c.line, time: c.n }); else if (c.k === 'home') to(c.line, () => [...K.home], 1.6);
    else if (c.k === 'grip' || c.k === 'release') { to(c.line, p => { p[4] = c.k === 'grip' ? 0.35 : 1; return p; }, 0.5); const g = c.k === 'grip'; out.push({ line: c.line, time: 0.1, start: () => { if (g) { s.cube.visible = true; s.cube.position.set(0, 0.03, 0); s.cube.rotation.set(0, 0, 0); s.cube.scale.setScalar(K.fixed && K.space ? 1.6 : 1); K.tip.add(s.cube); } else if (s.cube.parent === K.tip) { const w = new T.Vector3(); s.cube.getWorldPosition(w); s.scene.add(s.cube); s.cube.position.copy(w); let v = 0; dropping = dt => { if (K.space) return true; v += 9.8 * dt; s.cube.position.y = Math.max(0.055, s.cube.position.y - v * dt); return s.cube.position.y <= 0.055; }; } } }); if (!g) out.push({ line: c.line, time: 0.6, run: () => { if (dropping?.(1 / 60)) dropping = null; } }); }
    else to(c.line, p => { p[JN[c.k]] = c.n * Math.PI / 180; return p; }, 1.2);
  } return out;
}
let dropping = null;
function resetPose() { if (!K) return; const s = stage3; pos.position.set(0, 0, 0); pos.rotation.y = heading = 0; s.cube.visible = false; s.scene.add(s.cube); if (K.isArm) { pose = [...K.home]; K.pose(...pose); } else K.anim?.(0, 0); amount = 0; phase = 0; }
function stopRun() { runner = null; mission = false; blocked = false; if (stage3) stage3.person.visible = false; if (K) resetPose(); document.querySelectorAll('#rbPanel .codeline').forEach(e => e.classList.remove('on')); }
function endRun() { const m = $('rbRunMsg'); if (m) m.textContent = mission ? 'Mission finished. The robot is back in place.' : 'Program finished.'; if (mission) { mission = false; stage3.person.visible = false; blocked = false; const b = $('rbPerson'); if (b) { b.disabled = true; b.textContent = `Put ${who()} in the way`; } done.add(cur.id); saveDone(); progress(); } }

// ---------- tabs ----------
const TABS = [['work', '🎬 See it work'], ['explore', '🔍 Parts'], ['wiring', '🔌 Wiring'], ['build', '🛠️ Build it'], ['program', '⌨️ Program'], ['deploy', '🚀 Deploy']];
function setTab(t) {
  if (job) model(cur); stage3.grid.visible = !K.ground && !K.space; tab = t; stopRun(); highlight(null); challenge = null; document.querySelectorAll('#rbTabs button').forEach(b => { const on = b.dataset.t === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  eachPart(o => { o.visible = true; }); wires.visible = t === 'wiring'; ghost(t === 'explore' || t === 'wiring', t === 'wiring' ? 0.1 : 0.2); if (K.env) K.env.visible = t !== 'wiring' && t !== 'explore' && t !== 'build'; $('rbPanel').textContent = ''; $('rbPanel').setAttribute('aria-labelledby', 'tab-' + t); $('rbMsg').textContent = ''; aim(t === 'program' || t === 'deploy' ? (K.fixed || K.noRoam ? 1.2 : 1.9) : 1); ({ work, explore, wiring, build, program, deploy })[t]();
}
// The robot does its real job in its real workplace
function frame() { const s = stage3, [x, y, z, R] = job.view, d = R / Math.sin(T.MathUtils.degToRad(s.cam.fov) / 2) * 0.95 * Math.max(1, 1.15 / s.cam.aspect); s.ctl.target.set(x, y, z); s.cam.position.set(x, y, z).add(new T.Vector3(...job.dir).normalize().multiplyScalar(d)); s.ctl.minDistance = d * 0.15; s.ctl.maxDistance = d * 3; s.ctl.autoRotate = false; }
function work() {
  const p = $('rbPanel'), J = JOBS[cur.id], li = J.steps.map(t => el('li', { textContent: t })), num = el('b', { textContent: '0' }), play = el('button', { type: 'button', className: 'pri' }), slow = el('button', { type: 'button' }), read = el('button', { type: 'button', textContent: '🔊 Listen', hidden: !canSay }), pick = el('select', { id: 'rbJob' }, ...ROBOTS.map(r => el('option', { value: r.id, textContent: `${JOBS[r.id].title} · ${r.n}`, selected: r === cur })));
  const show = () => { play.textContent = paused ? '▶ Start work' : '⏸ Pause'; slow.textContent = `Speed ${rate}×`; }; paused = reduce;
  const begin = () => { if (job) model(cur); ghost(false); wires.visible = false; if (K.env) K.env.visible = true; stage3.grid.visible = false; num.textContent = '0'; job = startWork(cur.id, K, pos, stage3.world, { step: (i, extra) => { li.forEach((x, j) => x.classList.toggle('on', j === i)); const t = extra ?? J.steps[i]; if ($('rbMsg').textContent !== t) $('rbMsg').textContent = t; }, count: n => { num.textContent = n; } }); };
  play.onclick = () => { paused = !paused; show(); }; slow.onclick = () => { rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1; show(); }; read.onclick = () => say(`${cur.n}. ${J.title}. ${J.steps.join('. ')}.`, read); pick.onchange = () => load(pick.value);
  p.append(el('h3', { textContent: J.title }), el('p', { className: 'rbcount' }, num, ' ' + J.unit), el('ol', { className: 'rbdo' }, ...li), el('div', { className: 'row' }, play, slow, el('button', { type: 'button', textContent: '↻ Start again', onclick: () => { begin(); paused = false; show(); } }), read), el('p', {}, el('b', { textContent: 'Why a robot does this: ' }), WHY[cur.id][1]), el('label', { className: 'f' }, 'Choose another job', pick), el('div', { className: 'row' }, el('button', { type: 'button', textContent: '🛠️ Build this robot', onclick: () => { buildStep = 0; setTab('build'); } })), el('p', { className: 'rbhelp', textContent: 'This is a teaching animation. It shows the order of the work, not the exact speed or control of the real robot.' }));
  show(); begin(); frame();
}
const partIds = () => K.parts.filter(p => PARTS[p]);
function explore() {
  const p = $('rbPanel'); const sw = el('label', { className: 'rbsw' }, el('input', { type: 'checkbox', checked: true, onchange: e => ghost(e.target.checked, 0.2) }), ' See through the covers');
  p.append(el('p', { className: 'rblead', textContent: 'Tap a part here, or tap it on the robot, to see what it does and how it is connected.' }), sw, el('div', { className: 'rbchips', id: 'rbChips' }, ...partIds().map(id => el('button', { type: 'button', textContent: pname(id), 'data-p': id, 'aria-pressed': 'false', onclick: () => { highlight(id); showPart(id); } }))), el('div', { className: 'rbinfo', id: 'rbInfo', 'aria-live': 'polite' })); showPart(partIds().includes('computer') ? 'computer' : partIds()[0]); highlight(selected);
}
function showPart(id) { selected = id; const box = $('rbInfo'); if (!box) return; box.textContent = ''; const [n, d, c] = PARTS[id], cnt = K.inst[id].length; const sv = el('button', { type: 'button', textContent: '🔊 Listen', hidden: !canSay }); sv.onclick = () => say(`${n}. ${d} ${c}`, sv); box.append(sv, el('h3', { textContent: cnt > 1 && id !== 'cover' && id !== 'frame' ? `${n} × ${cnt}` : n }), el('p', { textContent: d }), el('p', {}, el('b', { textContent: 'Connection: ' }), c)); const rel = K.net.filter(([a, b]) => a === id || b === id); if (rel.length) box.append(el('ul', { className: 'rbrel' }, ...rel.map(([a, b, t]) => el('li', {}, dotOf(t), `${pname(a)} → ${pname(b)} (${WIRE[t].n.toLowerCase()})`)))); document.querySelectorAll('#rbChips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === id)); if (selected && tab === 'explore') highlight(id); }
const dotOf = t => el('span', { className: 'wdot', style: `--w:${WIRE[t].css}`, 'aria-hidden': 'true' });
function wiring() {
  const p = $('rbPanel'), kinds = [...new Set(K.net.map(n => n[2]))]; const old = cur.kind === 'unimate';
  p.append(el('p', { className: 'rblead', textContent: old ? 'In this 1961 robot, red shows mains power and oil pressure, not only wires. The white dot shows the direction.' : 'Each colour is a different job. The white dot shows which way power or signals travel.' }),
    el('div', { className: 'rbkey' }, ...kinds.map(t => el('label', { title: WIRE[t].d }, el('input', { type: 'checkbox', checked: wireOn[t], onchange: e => { wireOn[t] = e.target.checked; showWires(); } }), dotOf(t), old && t === 'power' ? 'Power and oil' : WIRE[t].n))),
    el('div', { className: 'row' }, el('button', { type: 'button', className: 'pri', textContent: '🎯 Wire it yourself', onclick: startChallenge }), el('button', { type: 'button', textContent: 'Show all wires', onclick: () => { challenge = null; highlight(null); drawWireRows(null); showWires(); } })), el('div', { id: 'rbWires' })); drawWireRows(null); showWires();
}
function showWires(only) { wires.children.forEach(w => { const { net, type } = w.userData; w.visible = challenge ? challenge.ok.has(net) : only !== undefined ? only.includes(net) : wireOn[type]; }); }
function drawWireRows(id) {
  const box = $('rbWires'); if (!box) return; box.textContent = ''; const rows = K.net.map((n, i) => [n, i]).filter(([n]) => !id || n[0] === id || n[1] === id); if (id) box.append(el('h3', { textContent: `Wires on: ${pname(id)}` }));
  if (id && !rows.length) box.append(el('p', { textContent: 'This part has no wire of its own.' })); if (id) { showWires(rows.map(r => r[1])); }
  box.append(el('table', { className: 'rbtab' }, el('thead', {}, el('tr', {}, ...['Wire', 'From', 'To'].map(x => el('th', { scope: 'col', textContent: x })))), el('tbody', {}, ...rows.map(([[a, b, t], i]) => el('tr', {}, el('td', {}, el('button', { type: 'button', className: 'rbw', onclick: () => { highlight(b); showWires([i]); $('rbMsg').textContent = `${WIRE[t].n}: ${pname(a)} → ${pname(b)}. ${cur.kind === 'unimate' ? '' : WIRE[t].d + '.'}`; } }, dotOf(t), WIRE[t].n)), el('td', { textContent: pname(a) }), el('td', { textContent: pname(b) + (K.inst[b].length > 1 && a !== b ? ` × ${K.inst[b].length}` : '') }))))));
}
function startChallenge() { challenge = { ok: new Set(), i: 0, wrong: 0 }; highlight(null); showWires(); ask(); }
function ask() {
  const box = $('rbWires'); box.textContent = ''; const c = challenge; if (c.i >= K.net.length) { box.append(el('h3', { textContent: '✅ All wires connected' }), el('p', { textContent: c.wrong ? `You made ${c.wrong} wrong ${c.wrong === 1 ? 'choice' : 'choices'}. Try again and aim for zero.` : 'Perfect. No wrong choices.' }), el('button', { type: 'button', textContent: 'Try again', onclick: startChallenge })); highlight(null); return; }
  const [a, b, t] = K.net[c.i]; const right = new Set(K.net.filter(n => n[0] === a && n[2] === t).map(n => n[1])); let opts = [...new Set(K.net.flat().filter(x => PARTS[x] && x !== a && !right.has(x)))]; for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; } opts = [...opts.slice(0, 3), b]; opts.sort((x, y) => pname(x).localeCompare(pname(y))); highlight(a); const msg = el('p', { className: 'rbans', 'aria-live': 'polite' });
  box.append(el('p', { className: 'note info', textContent: `Wire ${c.i + 1} of ${K.net.length}` }), el('h3', {}, dotOf(t), `Where does the ${WIRE[t].n.toLowerCase()} line from “${pname(a)}” go?`), el('div', { className: 'rbopts' }, ...opts.map(o => el('button', { type: 'button', textContent: pname(o), onclick: e => { if (o === b) { c.ok.add(c.i); c.i++; showWires(); ask(); $('rbMsg').textContent = `Correct: ${pname(a)} → ${pname(b)}.`; } else { c.wrong++; e.target.disabled = true; msg.textContent = `Not there. ${PARTS[b][2]}`; } } }))), msg);
}
function build() {
  const p = $('rbPanel'), g = group(cur.kind); const st = STAGES[buildStep], ids = partIds().filter(id => (K.inst[id][0].userData.stage) === buildStep + 1); p.textContent = ''; wires.visible = buildStep >= 5; if (wires.visible) wires.children.forEach(w => { w.visible = true; });
  ghost(buildStep === 5, 0.1); eachPart((o, id, s) => { o.visible = s <= buildStep + 1; }); if (buildStep === 6) wires.visible = false;
  p.append(el('div', { className: 'rbsteps', role: 'group', 'aria-label': 'Build steps' }, ...STAGES.map((x, i) => el('button', { type: 'button', textContent: i + 1, 'aria-label': `Step ${i + 1}: ${x.t}`, 'aria-current': i === buildStep ? 'step' : 'false', onclick: () => { buildStep = i; build(); } }))), el('h3', { textContent: `Step ${buildStep + 1}: ${st.t}` }), el('p', { textContent: st.d[g] ?? st.d._ }));
  if (ids.length) p.append(el('p', {}, el('b', { textContent: 'Parts in this step: ' }), ids.map(pname).join(', ') + '.')); p.append(el('p', {}, el('b', { textContent: 'Tools: ' }), st.tool + '.'), el('p', { className: 'note info' }, el('b', { textContent: 'Check before you go on: ' }), st.check));
  p.append(el('div', { className: 'row' }, ((b) => { b.onclick = () => say(`Step ${buildStep + 1}. ${st.t}. ${st.d[g] ?? st.d._} Check before you go on. ${st.check}`, b); b.hidden = !canSay; return b; })(el('button', { type: 'button', textContent: '🔊 Listen' })), el('button', { type: 'button', textContent: '← Back', disabled: buildStep === 0, onclick: () => { buildStep--; build(); } }), el('button', { type: 'button', className: 'pri', textContent: buildStep === 6 ? '⚡ Switch it on and see it work →' : 'Next step →', onclick: () => { if (buildStep === 6) setTab('work'); else { buildStep++; build(); } } })));
  // new parts drop into place
  if (!reduce) K.root.traverse(o => { if (o.userData.part && o.userData.stage === buildStep + 1) { o.userData.y0 ??= o.position.y; const y0 = o.userData.y0, t0 = performance.now(); const go = () => { const k = ease((performance.now() - t0) / 700); o.position.y = y0 + (1 - k) * 0.35; if (k < 1 && tab === 'build') requestAnimationFrame(go); else o.position.y = y0; }; go(); } });
}
const progKey = () => K.isArm ? 'arm' : K.fly ? 'fly' : K.fixed || K.noRoam ? 'still' : 'move';
function parse(src, key) {
  const ok = { move: ['forward', 'back', 'turn', 'wait'], fly: ['forward', 'back', 'turn', 'wait'], arm: ['base', 'shoulder', 'elbow', 'wrist', 'grip', 'release', 'wait', 'home'], still: ['move', 'wait'] }[key], max = { forward: 5, back: 5, turn: 720, wait: 10, base: 170, shoulder: 80, elbow: 140, wrist: 120, move: 20 }, out = [];
  src.split('\n').forEach((raw, i) => { const l = raw.replace(/#.*/, '').trim().toLowerCase(); if (!l) return; const [k, v, x] = l.split(/\s+/), bare = ['grip', 'release', 'home'].includes(k); if (!ok.includes(k)) throw Error(`Line ${i + 1}: “${k}” is not a command for this robot.`); if (x !== undefined || (bare && v !== undefined)) throw Error(`Line ${i + 1}: write one command on each line.`); const n = bare ? 0 : Number(v); if (!bare && (v === undefined || !Number.isFinite(n))) throw Error(`Line ${i + 1}: “${k}” needs a number, for example “${k} 1”.`); if (Math.abs(n) > max[k]) throw Error(`Line ${i + 1}: the limit for “${k}” is ${max[k]}.`); if (n < 0 && ['forward', 'back', 'wait', 'move'].includes(k)) throw Error(`Line ${i + 1}: “${k}” must be above zero.`); out.push({ k, n, line: i + 1 }); });
  if (!out.length) throw Error('Write at least one command first.'); if (out.length > 60) throw Error('Please keep it under 60 commands.'); return out;
}
const steps = cmds => K.isArm ? armSteps(cmds) : K.fixed || K.noRoam ? cmds.map(c => ({ line: c.line, time: Math.max(0.1, c.n), move: c.k === 'move' ? 1 : 0 })) : driveSteps(cmds);
function program() {
  const key = progKey(), P = PROGRAMS[key], p = $('rbPanel'); const ta = el('textarea', { id: 'rbCode', rows: 9, spellcheck: false, value: P.sample, 'aria-describedby': 'rbHelp' }), msg = el('p', { id: 'rbRunMsg', className: 'rbans', 'aria-live': 'polite' });
  p.append(el('p', { className: 'rblead', textContent: 'Write simple commands and watch the robot follow them. Change a number and run it again.' }), el('label', { className: 'f', htmlFor: 'rbCode' }, 'Your program'), ta, el('p', { id: 'rbHelp', className: 'rbhelp', textContent: 'Commands: ' + P.help }), el('div', { className: 'row' }, el('button', { type: 'button', className: 'pri', id: 'rbRun', textContent: '▶ Run', onclick: () => { stopRun(); try { const c = parse(ta.value, key); runner = sequence(steps(c), s => { msg.textContent = `Running line ${s.line}…`; }); } catch (e) { msg.textContent = e.message; } } }), el('button', { type: 'button', textContent: '■ Stop', onclick: () => { stopRun(); msg.textContent = 'Stopped.'; } }), el('button', { type: 'button', textContent: 'Reset example', onclick: () => { ta.value = P.sample; } })), msg,
    el('details', {}, el('summary', { textContent: 'The same idea on a real robot (ROS 2)' }), el('p', { textContent: 'Real robots often use ROS 2, a free robot software kit. This Python code needs a computer with ROS 2 installed. It does not run on this page.' }), el('pre', { className: 'rbpre' }, el('code', { textContent: K.isArm || key === 'still' ? ROS.arm : ROS.move }))));
}
function deploy() {
  const p = $('rbPanel'), go = el('button', { type: 'button', className: 'pri', textContent: '🚀 Deploy the robot', disabled: checks.size < DEPLOY.length }), per = el('button', { type: 'button', id: 'rbPerson', textContent: `Put ${who()} in the way`, disabled: true }), msg = el('p', { id: 'rbRunMsg', className: 'rbans', 'aria-live': 'polite' }), left = () => DEPLOY.length - checks.size;
  const say = () => { go.disabled = left() > 0; msg.textContent = left() ? `${left()} ${left() === 1 ? 'check' : 'checks'} left before you can deploy.` : 'All checks done. You can deploy now.'; };
  p.append(el('p', { className: 'rblead', textContent: 'Deploying means putting the robot to work in the real place. Go through each check, then start a practice mission here.' }), el('ol', { className: 'rbdep' }, ...DEPLOY.map(([t, d], i) => el('li', {}, el('label', {}, el('input', { type: 'checkbox', checked: checks.has(i), onchange: e => { e.target.checked ? checks.add(i) : checks.delete(i); say(); } }), el('span', {}, el('b', { textContent: t }), ' ' + d))))), el('div', { className: 'row' }, go, per, el('button', { type: 'button', textContent: '■ Stop', onclick: () => { stopRun(); per.disabled = true; msg.textContent = 'Emergency stop. The robot has stopped.'; } })), msg); say();
  go.onclick = () => { stopRun(); mission = true; per.disabled = false; per.textContent = `Put ${who()} in the way`; msg.textContent = `Mission running. Try putting ${who()} in the way.`; const key = progKey(); const src = key === 'arm' ? PROGRAMS.arm.sample.replace(/\nhome$/, '') + '\nbase 50\nshoulder 35\ngrip\nshoulder 5\nbase -50\nshoulder 35\nrelease\nhome' : key === 'still' ? 'move 14' : 'forward 1.5\nturn 90\nforward 1.5\nturn 90\nforward 1.5\nturn 90\nforward 1.5\nturn 90'; runner = sequence(steps(parse(src, key))); };
  per.onclick = () => { if (!mission) return; blocked = !blocked; const s = stage3, d = K.fixed || K.noRoam ? 1.05 : 1.2; s.person.visible = blocked; s.person.position.set(pos.position.x + Math.sin(heading) * d, 0, pos.position.z + Math.cos(heading) * d); per.textContent = blocked ? `Move ${who().replace(/^an? /, 'the ')} away` : `Put ${who()} in the way`; msg.textContent = blocked ? 'Someone is in the way. The robot has stopped and is waiting.' : 'The path is clear. The robot continues.'; };
}

// ---------- list ----------
let cat = 'all', q = '', tr = null; const thumbs = new Map(), queue = [];
function progress() { $('rbDone').textContent = done.size ? `${[...done].filter(d => ROBOTS.some(r => r.id === d)).length} of ${ROBOTS.length} robots deployed on this device` : ''; document.querySelectorAll('#rbList .open').forEach(b => b.classList.toggle('did', done.has(b.dataset.id))); }
function thumb(id) {
  if (!tr) { const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(360, 300, false); r.outputEncoding = T.sRGBEncoding; const s = new T.Scene(); s.background = new T.Color('#1a3a80'); lights(s); tr = { r, s, c: new T.PerspectiveCamera(30, 1.2, 0.01, 100) }; }
  const o = ROBOTS.find(x => x.id === id), k = buildRobot(o.kind, o.opts), g = new T.Group(); g.add(k.root); if (k.env) g.add(k.env); tr.s.add(g); const b = new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere()), d = b.radius / Math.sin(T.MathUtils.degToRad(15)) * 0.98; tr.c.position.copy(b.center).add(new T.Vector3(0.65, 0.35, 1).normalize().multiplyScalar(d)); tr.c.lookAt(b.center); tr.r.render(tr.s, tr.c); const u = tr.r.domElement.toDataURL('image/jpeg', 0.82); tr.s.remove(g); disposeAll(g); return u;
}
let pumping = false; const pump = () => { const n = queue.shift(); if (!n) { pumping = false; return; } const [id, img] = n; if (img.isConnected) { if (!thumbs.has(id)) thumbs.set(id, thumb(id)); img.src = thumbs.get(id); } setTimeout(pump, 12); };
const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); queue.push([e.target.dataset.id, e.target]); if (!pumping) { pumping = true; requestAnimationFrame(pump); } }), { rootMargin: '300px' });
function list() {
  const ul = $('rbList'); ul.textContent = ''; const inCat = r => cat === 'all' || r.cat === cat || (cat === 'india' && r.country === 'India'); const rows = ROBOTS.filter(r => inCat(r) && (!q || `${r.n} ${r.maker} ${r.country} ${r.use}`.toLowerCase().includes(q)));
  for (const r of rows) { const img = el('img', { alt: '', className: 'mthumb', width: 360, height: 300, 'data-id': r.id }); ul.append(el('li', { className: 'mcard' }, el('button', { type: 'button', className: 'open', 'data-id': r.id, 'aria-current': String(cur?.id === r.id), onclick: () => load(r.id, true) }, img, el('span', { className: 'mcap' }, el('span', { className: 'mnum', textContent: `#${r.num} · ${r.maker}` }), el('span', { className: 'mname', textContent: r.n }), el('span', { className: 'rbfor', textContent: r.use }))))); io.observe(img); }
  $('rbCount').textContent = rows.length ? `${rows.length} ${rows.length === 1 ? 'robot' : 'robots'}` : 'No robot matches. Try another word.'; progress();
}
function init() {
  if (!T || !document.createElement('canvas').getContext('webgl')) { $('rbStage').append(el('p', { className: 'note', textContent: 'This device cannot show 3D. The robot list below still works.' })); }
  const cats = $('rbCats'); const mk = (id, n) => el('button', { type: 'button', textContent: n, 'aria-pressed': String(cat === id), onclick: e => { cat = id; cats.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); list(); } }); cats.append(mk('all', `All ${ROBOTS.length}`), ...CATS.map(c => mk(c.id, `${c.i} ${c.n}`)));
  $('rbQ').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); list(); });
  const tb = $('rbTabs'); TABS.forEach(([t, n]) => tb.append(el('button', { type: 'button', role: 'tab', id: 'tab-' + t, 'data-t': t, 'aria-controls': 'rbPanel', textContent: n, onclick: () => setTab(t) }))); tb.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = (TABS.findIndex(x => x[0] === tab) + d + TABS.length) % TABS.length; setTab(TABS[i][0]); $('tab-' + tab).focus(); });
  const go = d => load(ROBOTS[(ROBOTS.indexOf(cur) + d + ROBOTS.length) % ROBOTS.length].id); $('rbPrev').onclick = () => go(-1); $('rbNext').onclick = () => go(1); $('rbView').onclick = () => job ? frame() : aim(tab === 'program' || tab === 'deploy' ? 1.6 : 1);
  list(); load((location.hash.match(/r=([\w-]+)/) || [])[1] ?? 'atlas'); addEventListener('hashchange', () => { const m = location.hash.match(/r=([\w-]+)/); if (m && m[1] !== cur.id) load(m[1]); });
}
init(); initCourse({ lessons: LESSONS, key: 'apnama-robot-course', plot: v => pidSim(v).pts, foot: l => [el('a', { className: 'btn', href: '#r=' + l.use, textContent: 'See it in a real robot', onclick: () => $('studio').scrollIntoView() }), el('a', { className: 'btn', href: '#design', textContent: 'Design a robot' })] }); initDesign();
