// ApNamaCroSasS lab: wires the 3D stage, modes, assembly, wiring, simulation, voice, assistant,
// purpose form and equipment library to the page. Data and 3D modules stay separate.
import { ZONES, EQUIP, byId, PRESETS, PARTS, LINKS, SCENARIOS, EXAMPLES, WALK, BUILD, VIDEO, GPUS, MODELS } from './data.js';
import { createSim } from './sim.js';
import { createVoice, getDictation } from './voice.js';
import { localAnswer, getClaude, claudeAnswer } from './assistant.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zoneOf = id => ZONES.find(z => z.id === id) || { name: id, color: '#888' };
const EMAIL = 'apnamacrosass@gmail.com', IG = 'apnamacrosass';
const cfg = window.APNAMA_CONFIG || {};
let story = null, vid = null;   // build sequences and video player, defined further down

/* ================= Narration (shared by tour, info panel, assistant) ================= */
const nbar = $('#nbar');
let voiceEnd = null;
const voice = createVoice({ subEl: $('#nSub'), statusEl: $('#nState'), onEnd: () => { const f = voiceEnd; voiceEnd = null; f && f(); } });
let lang = 'en';
function say(text, l = lang, onEnd = null) {
  voiceEnd = onEnd;
  nbar.hidden = false;
  voice.speak(text, l);
  hindiNote();
}
function hindiNote() {
  const n = $('#nNote');
  if (lang === 'hi' && !voice.hasHindi) { n.textContent = 'No Hindi voice on this device, so Hindi subtitles show without sound.'; n.hidden = false; }
  else if (!voice.supported) { n.textContent = 'This browser has no speech voices, so subtitles show without sound.'; n.hidden = false; }
  else n.hidden = true;
}
$('#nPlay').addEventListener('click', () => { if (voice.state === 'paused') voice.resume(); else if (voice.state === 'speaking') voice.pause(); else voice.replay(); });
$('#nStop').addEventListener('click', () => { tour.stop(); voice.stop(); });
$('#nReplay').addEventListener('click', () => voice.replay());
$('#nRate').addEventListener('change', e => voice.setRate(+e.target.value));
$('#nLang').addEventListener('change', e => { lang = e.target.value; voice.setLang(lang); hindiNote(); $('#askLang').value = lang; });
$('#nClose').addEventListener('click', () => { tour.stop(); voice.stop(); nbar.hidden = true; });
setInterval(() => { const b = $('#nPlay'); const t = voice.state === 'speaking' ? 'Pause' : voice.state === 'paused' ? 'Resume' : 'Play'; if (b.textContent !== t) b.textContent = t; }, 300);
const speakEq = (id, l = lang) => { const e = byId[id]; if (!e) return; say(l === 'hi' ? e.hi : `${e.n}. ${e.p} ${e.w}`, l); };

/* ================= Equipment info panel ================= */
const infoEl = $('#info');
let currentEq = null;
function info(id) {
  const e = byId[id];
  if (!e) return;
  currentEq = id;
  const z = zoneOf(e.z);
  infoEl.innerHTML = `
    <p class="ztag" style="--z:${z.color}">${esc(z.name)}</p>
    <h3>${esc(e.n)}</h3>
    <dl class="facts">
      <dt>Purpose</dt><dd>${esc(e.p)}</dd>
      <dt>Working principle</dt><dd>${esc(e.w)}</dd>
      <dt>Input</dt><dd>${esc(e.i)}</dd>
      <dt>Output</dt><dd>${esc(e.o)}</dd>
      <dt>Power requirements</dt><dd>${esc(e.pw)}</dd>
      <dt>Connection type</dt><dd>${esc(e.c)}</dd>
      <dt>Related equipment</dt><dd class="rel">${e.r.map(r => byId[r] ? `<button type="button" data-eq="${r}">${esc(byId[r].n)}</button>` : '').join('')}</dd>
    </dl>
    <h4>Technical specifications <small>(typical values)</small></h4>
    <table class="specs"><tbody>${e.s.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
    <div class="row">
      <button type="button" data-say="en">Listen in English</button>
      <button type="button" data-say="hi">हिंदी में सुनें</button>
      ${lab.campus && lab.campus.find(id) && lab.mode !== 'assemble' && lab.mode !== 'connect' ? '<button type="button" data-iso>Isolate</button>' : ''}
    </div>`;
}
infoEl.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.eq) { showIn3D(b.dataset.eq); }
  else if (b.dataset.say) speakEq(currentEq, b.dataset.say);
  else if ('iso' in b.dataset) toggleIsolate();
});

/* ================= 3D lab ================= */
const lab = { ready: false, mode: 'explore', stage: null, campus: null, assembly: null, wiring: null, labels: true, xray: false, explode: false, isolated: false, part: null };
const VIEWS = { assemble: [[1.2, 4.0, 6.2], [0.6, 0.9, 0]], connect: [[0.5, 17.5, 13], [0.5, 0, 0.3]] };
const loadEl = $('#labLoad');
let labPromise = null;

function ensureLab() {
  if (labPromise) return labPromise;
  labPromise = (async () => {
    loadEl.hidden = false; loadEl.textContent = 'Loading the 3D campus…';
    if (!window.THREE || !window.THREE.OrbitControls) throw new Error('the 3D engine (three.js) did not load. Check your connection and reload the page');
    const test = document.createElement('canvas');
    if (!(test.getContext('webgl2') || test.getContext('webgl'))) throw new Error('this browser or device has WebGL turned off');
    const [{ createStage, eqOf }, { buildCampus }, { buildAssembly, buildWiring }] = await Promise.all([import('./scene.js'), import('./campus.js'), import('./assembly.js')]);
    lab.eqOf = eqOf;
    const stage = lab.stage = createStage($('#labView'));
    stage.showLabels = true;
    lab.campus = buildCampus(stage);
    lab.assembly = buildAssembly(stage, { msg: (t, ok) => feedback('#asmMsg', t, ok), progress: progress, info: id => info(id) });
    lab.wiring = buildWiring(stage, { msg: (t, ok) => feedback('#conMsg', t, ok), progress: progress });
    lab.asmLabels = lab.assembly.slots.map(m => ({ text: PARTS.find(p => p.id === m.userData.slot).n, eq: 'slot:' + m.userData.slot, obj: m, off: new stage.T.Vector3(0, 0.25, 0) }));
    bindStage();
    lab.ready = true;
    setMode(lab.mode, true);
    progress();
    loadEl.hidden = true;
    sim.on(s => lab.campus.apply(s));
    return lab;
  })().catch(err => {
    loadEl.hidden = false;
    loadEl.textContent = 'The 3D view could not start: ' + err.message + '. Everything else on the page still works.';
    labPromise = null;
    throw err;
  });
  return labPromise;
}
const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ensureLab().catch(() => { }); } }, { rootMargin: '300px' });
io.observe($('#lab'));

function setMode(m, instant) {
  if (story && story.on && story.mode !== m) story.close();
  if (vid && vid.on && m !== 'explore') vid.close();
  lab.mode = m;
  $$('#labModes [role=tab]').forEach(b => { const on = b.dataset.mode === m; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $$('.lpane').forEach(p => p.hidden = p.dataset.pane !== m);
  if (!lab.ready) return;
  const st = lab.stage;
  if (m === 'assemble') { st.setScene(lab.assembly.scene); st.setLabels(lab.asmLabels, $('#labLabels')); }
  else if (m === 'connect') { st.setScene(lab.wiring.scene); st.setLabels(lab.wiring.labels, $('#labLabels')); }
  else { st.setScene(lab.campus.scene); st.setLabels(lab.campus.labels, $('#labLabels')); }
  st.showLabels = lab.labels; $('#labLabels').hidden = !lab.labels;
  applyXray();
  if (VIEWS[m]) st.fly(VIEWS[m][0], VIEWS[m][1], instant ? 1 : 900);
  else if (instant || lab.lastCampus !== true) { const p = PRESETS[0]; st.fly(p.pos, p.tgt, instant ? 1 : 900); }
  lab.lastCampus = m === 'explore' || m === 'simulate';
}
$('#labModes').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) { setMode(b.dataset.mode); ensureLab().catch(() => { }); } });
$('#labModes').addEventListener('keydown', e => {
  const tabs = $$('#labModes [role=tab]'), i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
  const n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : -1;
  if (n < 0) return; e.preventDefault(); tabs[n].focus(); tabs[n].click();
});
function openMode(m) { setMode(m); $('#lab').scrollIntoView({ block: 'start' }); return ensureLab(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-open-mode]'); if (b) { e.preventDefault(); openMode(b.dataset.openMode).catch(() => { }); } });

function applyXray() {
  if (!lab.ready) return;
  if (lab.mode === 'assemble') lab.assembly.setXray(lab.xray); else if (lab.mode !== 'connect') lab.campus.setXray(lab.xray);
}

// Picking and label clicks
function bindStage() {
  const cv = lab.stage.canvas;
  let down = null;
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    clickAt(e.clientX, e.clientY);
  });
  $('#labLabels').addEventListener('click', e => {
    const b = e.target.closest('button.lbl'); if (!b) return;
    const k = b.dataset.eq;
    if (k.startsWith('port:')) lab.wiring.clickPort(k.slice(5));
    else if (k.startsWith('slot:')) placeSelected(k.slice(5));
    else selectEq(k, true);
  });
}
function clickAt(x, y) {
  const st = lab.stage;
  if (lab.mode === 'connect') {
    const hp = st.pick(x, y, lab.wiring.ports)[0];
    if (hp) return lab.wiring.clickPort(hp.object.userData.port);
    const h = st.pick(x, y, lab.wiring.pickables).find(h => lab.eqOf(h.object));
    if (h) info(lab.eqOf(h.object));
    return;
  }
  if (lab.mode === 'assemble') {
    if (lab.part) { const hs = st.pick(x, y, lab.assembly.slots.filter(s => s.visible))[0]; if (hs) return placeSelected(hs.object.userData.slot); }
    const h = st.pick(x, y, lab.assembly.pickables).find(h => lab.eqOf(h.object));
    if (h) info(lab.eqOf(h.object));
    return;
  }
  const h = st.pick(x, y, lab.campus.pickables).find(h => lab.eqOf(h.object));
  if (h) selectEq(lab.eqOf(h.object), false); else { lab.campus.select(null); }
}
function selectEq(id, frame) {
  const o = lab.campus.find(id);
  info(id);
  if (!o) return;
  lab.selObj = o; lab.campus.select(o);
  if (lab.isolated) lab.campus.isolate(o);
  if (frame) lab.campus.frame(o);
}
function toggleIsolate() {
  if (!lab.ready || !lab.selObj) return feedback('#expMsg', 'Click a component first, then isolate it.', false);
  lab.isolated = !lab.isolated;
  lab.campus.isolate(lab.isolated ? lab.selObj : null);
  $('#tIso').setAttribute('aria-pressed', lab.isolated);
  if (lab.isolated) lab.campus.frame(lab.selObj);
}

// Show any equipment in the right 3D scene
async function showIn3D(id) {
  info(id);
  try { await ensureLab(); } catch (e) { return; }
  if (lab.campus.find(id)) { if (lab.mode !== 'explore' && lab.mode !== 'simulate') setMode('explore'); selectEq(id, true); }
  else if (PARTS.some(p => p.eq === id)) { setMode('assemble'); const p = PARTS.find(p => p.eq === id); feedback('#asmMsg', lab.assembly.installed.has(p.id) ? p.n + ' is installed in the server.' : 'Install ' + p.n + ': drag it from the tray onto its glowing slot.', true); }
  else if (lab.wiring.pickables.some(o => o.userData.eq === id)) setMode('connect');
  info(id);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-show]'); if (!b) return;
  e.preventDefault(); $('#lab').scrollIntoView({ block: 'start' }); showIn3D(b.dataset.show);
});

// Explore controls
$('#presets').innerHTML = PRESETS.map(p => `<button type="button" data-preset="${p.id}">${esc(p.n)}</button>`).join('');
$('#presets').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  await ensureLab().catch(() => { }); if (!lab.ready) return;
  if (lab.mode !== 'explore' && lab.mode !== 'simulate') setMode('explore');
  const p = PRESETS.find(p => p.id === b.dataset.preset); lab.stage.fly(p.pos, p.tgt);
});
function toggle(btn, fn) { btn.addEventListener('click', () => { const on = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', on); fn(on); }); }
$$('[data-t=labels]').forEach(b => toggle(b, on => { lab.labels = on; $$('[data-t=labels]').forEach(x => x.setAttribute('aria-pressed', on)); if (lab.stage) lab.stage.showLabels = on; $('#labLabels').hidden = !on; }));
$$('[data-t=xray]').forEach(b => toggle(b, on => { lab.xray = on; $$('[data-t=xray]').forEach(x => x.setAttribute('aria-pressed', on)); applyXray(); }));
for (const k of ['power', 'net', 'cool']) toggle($('#tFlow-' + k), on => { if (!lab.ready) return; lab.campus.layers[k] = on; if (!lab.isolated) lab.campus.setLayers(); });
$('#tIso').addEventListener('click', toggleIsolate);
$('#tBuild').addEventListener('click', () => story.start('campus'));
$('#tVideo').addEventListener('click', () => vid.open(0));

// Guided walkthrough
const tour = {
  i: -1, on: false,
  async start() { await ensureLab().catch(() => { }); if (!lab.ready) return; story.close(); vid.close(); this.on = true; setMode('explore'); this.go(0); $('#tTour').textContent = 'Stop tour'; },
  go(i) {
    if (!this.on) return;
    if (i >= WALK.length) return this.stop(true);
    this.i = i; const w = WALK[i], p = PRESETS.find(p => p.id === w.preset);
    lab.stage.fly(p.pos, p.tgt, 1400);
    if (w.eq) { const o = lab.campus.find(w.eq); info(w.eq); if (o) { lab.selObj = o; lab.campus.select(o); } } else lab.campus.select(null);
    $('#tourStep').textContent = `Stop ${i + 1} of ${WALK.length}`;
    const text = lang === 'hi' && w.eq ? byId[w.eq].hi : w.t;
    say(text, w.eq ? lang : 'en', () => setTimeout(() => this.go(this.i + 1), 700));
  },
  stop(finished) {
    if (!this.on) return;
    this.on = false; $('#tTour').textContent = 'Guided tour'; $('#tourStep').textContent = finished ? 'Tour finished.' : '';
    if (!finished) voice.stop();
  }
};
$('#tTour').addEventListener('click', () => tour.on ? tour.stop() : tour.start());
$('#tPrev').addEventListener('click', () => { if (tour.on) tour.go(Math.max(0, tour.i - 1)); else tour.start(); });
$('#tNext').addEventListener('click', () => { if (tour.on) tour.go(tour.i + 1); else tour.start(); });

/* ================= Feedback + progress ================= */
function feedback(sel, text, ok) {
  const el = $(sel); if (!el) return;
  el.textContent = (ok ? '✓ ' : '✗ ') + text;
  el.className = 'msg ' + (ok ? 'ok' : 'bad');
}
function progress() {
  if (!lab.ready) return;
  const a = lab.assembly, w = lab.wiring;
  const an = a.installed.size, wn = w.done.size;
  for (const el of $$('[data-prog=asm]')) { el.querySelector('i').style.width = (an / a.total * 100) + '%'; el.querySelector('span').textContent = `${an} of ${a.total} parts`; }
  for (const el of $$('[data-prog=con]')) { el.querySelector('i').style.width = (wn / w.total * 100) + '%'; el.querySelector('span').textContent = `${wn} of ${w.total} connections`; }
  const nx = a.next();
  $('#asmNext').textContent = an === a.total ? 'Server built and racked. Now open Connect to wire power, network and cooling.' : nx ? 'Next step: ' + nx.step : '';
  $('#asmSteps').innerHTML = PARTS.map((p, i) => {
    const st = a.installed.has(p.id) ? 'done' : p.pre.every(x => a.installed.has(x)) ? 'ready' : 'locked';
    return `<li class="${st}"><b>${i + 1}. ${esc(p.n)}</b> <span>${st === 'done' ? 'Installed' : st === 'ready' ? 'Ready to install' : 'Needs ' + esc(p.pre.filter(x => !a.installed.has(x)).map(x => PARTS.find(q => q.id === x).n).join(', '))}</span><br><small>${esc(p.step)}</small></li>`;
  }).join('');
  $$('#tray button').forEach(b => { const done = a.installed.has(b.dataset.part); b.disabled = done; b.classList.toggle('done', done); });
  const key = l => [l[0], l[1]].sort().join('|');
  $('#linkRows').innerHTML = LINKS.map(l => {
    const ok = w.done.has(key(l));
    return `<tr><td><span class="ltype t-${l[2]}">${{ dc: 'DC power', power: 'AC power', grid: 'Grid', battery: 'Battery', net: 'Network', cool: 'Cooling' }[l[2]]}</span></td><td>${esc(l[3])}</td><td class="${ok ? 'ok' : 'mute'}">${ok ? '✓ Connected' : 'Not yet'}</td></tr>`;
  }).join('');
  $('#homeProg').textContent = an || wn ? `Your progress: ${an} of ${a.total} server parts installed, ${wn} of ${w.total} connections made.` : '';
}

/* ================= Assembly: tray, drag and drop, keyboard placement ================= */
$('#tray').innerHTML = PARTS.map(p => `<button type="button" data-part="${p.id}" aria-pressed="false">${esc(p.n)}</button>`).join('');
$('#asmSlot').innerHTML = PARTS.map(p => `<option value="${p.id}">${esc(p.n)} slot</option>`).join('');
function selectPart(id) {
  lab.part = id;
  $$('#tray button').forEach(b => b.setAttribute('aria-pressed', b.dataset.part === id));
  if (id) { feedback('#asmMsg', 'Selected ' + PARTS.find(p => p.id === id).n + '. Click its glowing slot in the 3D view, or choose a slot below and press Place.', true); lab.ready && lab.assembly.refreshSlots(true); }
}
function placeSelected(slotId) {
  if (!lab.ready) return;
  if (!lab.part) return feedback('#asmMsg', 'Pick a part from the tray first.', false);
  lab.assembly.try(lab.part, slotId);
  lab.assembly.refreshSlots(false); selectPart(null);
}
$('#asmPlace').addEventListener('click', async () => { await ensureLab().catch(() => { }); placeSelected($('#asmSlot').value); });
$('#asmReset').addEventListener('click', () => { if (lab.ready && confirmReset('#asmReset')) { lab.assembly.reset(); feedback('#asmMsg', 'Assembly reset.', true); } });
$('#asmExplode').addEventListener('click', e => { if (!lab.ready) return; lab.explode = !lab.explode; e.currentTarget.setAttribute('aria-pressed', lab.explode); lab.assembly.setExplode(lab.explode); });
$('#asmHint').addEventListener('click', () => { if (!lab.ready) return; const n = lab.assembly.next(); if (n) { selectPart(n.id); feedback('#asmMsg', 'Hint: ' + n.step, true); } });
function confirmReset(sel) {
  const b = $(sel);
  if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; return true; }
  b.dataset.label = b.textContent; b.dataset.armed = '1'; b.textContent = 'Press again to reset';
  setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; } }, 3000);
  return false;
}
// Pointer drag from the HTML tray onto 3D slots
(() => {
  let drag = null;
  const ghost = $('#dragGhost');
  $('#tray').addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || e.button > 0) return;
    drag = { id: b.dataset.part, x: e.clientX, y: e.clientY, moved: false };
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
      drag.moved = true; ghost.textContent = PARTS.find(p => p.id === drag.id).n; ghost.hidden = false;
      if (lab.ready) lab.assembly.refreshSlots(true);
    }
    if (drag.moved) { ghost.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 12}px)`; e.preventDefault(); }
  }, { passive: false });
  addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag; drag = null; ghost.hidden = true;
    if (!d.moved) { selectPart(lab.part === d.id ? null : d.id); return; }
    if (!lab.ready) return;
    const over = document.elementFromPoint(e.clientX, e.clientY);
    if (over !== lab.stage.canvas && !(over && over.closest('#labView'))) { lab.assembly.refreshSlots(false); return feedback('#asmMsg', 'Drop the part onto a glowing slot in the 3D view.', false); }
    const hit = lab.stage.pick(e.clientX, e.clientY, lab.assembly.slots.filter(s => s.visible))[0];
    if (hit) lab.assembly.try(d.id, hit.object.userData.slot);
    else feedback('#asmMsg', 'Missed: drop it right on a glowing outline.', false);
    lab.assembly.refreshSlots(false);
  });
  addEventListener('pointercancel', () => { drag = null; ghost.hidden = true; });
})();

/* ================= Connect mode ================= */
let conRunning = false;
$('#conRun').addEventListener('click', async () => {
  await ensureLab().catch(() => { }); if (!lab.ready) return;
  const b = $('#conRun');
  if (conRunning) { conRunning = false; lab.wiring.setRunning(false); b.textContent = 'Start system test'; $('#conState').textContent = 'Stopped'; $('#conState').className = 'pill'; return; }
  const miss = lab.wiring.missing();
  const asmDone = lab.assembly.installed.size === lab.assembly.total;
  if (miss.length || !asmDone) {
    $('#conState').textContent = 'Fault'; $('#conState').className = 'pill bad';
    return feedback('#conMsg', (miss.length ? `${miss.length} connection${miss.length > 1 ? 's are' : ' is'} missing, for example: ${miss[0][3]}.` : '') + (asmDone ? '' : ' The server is not fully assembled yet.'), false);
  }
  conRunning = true; lab.wiring.setRunning(true, sim.state); b.textContent = 'Stop system test';
  $('#conState').textContent = 'Running'; $('#conState').className = 'pill ok';
  feedback('#conMsg', 'All systems connected. Power, data and coolant are flowing (simulated).', true);
});
$('#conHint').addEventListener('click', () => { if (!lab.ready) return; const m = lab.wiring.missing()[0]; feedback('#conMsg', m ? 'Hint: connect ' + lab.wiring.portName[m[0]] + ' to ' + lab.wiring.portName[m[1]] + '.' : 'Everything is connected.', true); });
$('#conReset').addEventListener('click', () => { if (lab.ready && confirmReset('#conReset')) { if (conRunning) $('#conRun').click(); lab.wiring.reset(); feedback('#conMsg', 'Connections cleared.', true); } });

/* ================= Simulation ================= */
const sim = createSim();
$$('.scen').forEach(box => {
  box.innerHTML = SCENARIOS.map(s => `<button type="button" data-scen="${s.id}" aria-pressed="${s.id === 'normal'}">${esc(s.n)}</button>`).join('');
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sim.setScenario(b.dataset.scen); });
});
const runBtns = $$('[data-sim=run]');
runBtns.forEach(b => b.addEventListener('click', () => { if (sim.state.running) sim.stop(); else { sim.start(); ensureLab().catch(() => { }); } }));
$$('[data-sim=reset]').forEach(b => b.addEventListener('click', () => sim.reset()));
const f1 = v => v.toFixed(1), f0 = v => Math.round(v);
const KPI = [
  ['solar', 'Solar output', s => f1(s.solar), 'MW'], ['wind', 'Wind output', s => f1(s.wind), 'MW'],
  ['batt', 'Battery', s => (s.batt > 0.05 ? 'Discharging ' + f1(s.batt) : s.batt < -0.05 ? 'Charging ' + f1(-s.batt) : 'Idle'), s => Math.abs(s.batt) > 0.05 ? 'MW' : ''],
  ['soc', 'Battery charge', s => f0(s.soc), '%'],
  ['grid', 'Grid', s => (s.scenario === 'battery' ? 'Disconnected' : s.grid > 0.05 ? 'Import ' + f1(s.grid) : s.grid < -0.05 ? 'Export ' + f1(-s.grid) : 'Balanced'), s => s.scenario !== 'battery' && Math.abs(s.grid) > 0.05 ? 'MW' : ''],
  ['it', 'Server (IT) power', s => f1(s.it), 'MW'], ['cooling', 'Cooling power', s => f1(s.cooling), 'MW'], ['facility', 'Total facility', s => f1(s.facility), 'MW'],
  ['gpu', 'GPU utilisation', s => f0(s.gpu), '%'], ['cpu', 'CPU utilisation', s => f0(s.cpu), '%'],
  ['net', 'Network traffic', s => f0(s.net), 'Gb/s'], ['temp', 'Rack inlet / outlet', s => f0(s.inlet) + ' / ' + f0(s.outlet), '°C'],
  ['pue', 'Efficiency (PUE)', s => s.pue.toFixed(2), ''], ['ren', 'Renewable share', s => f0(s.renewShare), '%'],
  ['co2', 'CO₂ avoided', s => f1(s.co2), 't']
];
$$('.kpis').forEach(g => {
  const keys = g.dataset.keys ? g.dataset.keys.split(',') : KPI.map(k => k[0]);
  g.innerHTML = KPI.filter(k => keys.includes(k[0])).map(k => `<div class="kpi" data-k="${k[0]}"><span>${esc(k[1])}</span><b>–</b><small>Simulated</small></div>`).join('');
});
function spark(cv, data, max, color) {
  const c = cv.getContext('2d'), w = cv.width = cv.clientWidth * (devicePixelRatio || 1), h = cv.height = cv.clientHeight * (devicePixelRatio || 1);
  c.clearRect(0, 0, w, h);
  if (data.length < 2) return;
  c.strokeStyle = color; c.lineWidth = 2 * (devicePixelRatio || 1); c.beginPath();
  data.forEach((v, i) => { const x = i / 95 * w, y = h - Math.min(1, v / max) * (h - 4) - 2; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  c.stroke();
}
sim.on(s => {
  for (const k of KPI) for (const el of $$(`.kpi[data-k="${k[0]}"] b`)) { const u = typeof k[3] === 'function' ? k[3](s) : k[3]; el.textContent = k[2](s) + (u ? ' ' + u : ''); }
  const hh = Math.floor(s.hour), mm = String(Math.round((s.hour - hh) * 60) % 60).padStart(2, '0');
  $$('[data-sim=clock]').forEach(el => el.textContent = `Simulated day ${s.day}, ${String(hh).padStart(2, '0')}:${mm}`);
  $$('[data-sim=status]').forEach(el => { el.textContent = s.running ? s.status : 'Stopped'; el.className = 'pill ' + (!s.running ? '' : /shedding|low/.test(s.status) ? 'bad' : /Island/.test(s.status) ? 'warn' : 'ok'); });
  runBtns.forEach(b => b.textContent = s.running ? 'Stop simulation' : 'Start simulation');
  $$('.scen button').forEach(b => b.setAttribute('aria-pressed', b.dataset.scen === s.scenario));
  $$('[data-sim=desc]').forEach(el => el.textContent = SCENARIOS.find(x => x.id === s.scenario).d);
  const H = s.hist;
  if ($('#spRen')) { spark($('#spRen'), H.ren, 42.6, '#f5c542'); spark($('#spLoad'), H.load, 30, '#39e58c'); spark($('#spSoc'), H.soc, 100, '#b388ff'); spark($('#spTemp'), H.temp, 60, '#ff8a65'); }
});

/* ================= Assistant ================= */
const askOut = $('#askOut');
let askCtrl = null, dict = null, claudeOK = !!cfg.aiEndpoint;
$('#askEx').innerHTML = EXAMPLES.map(q => `<button type="button">${esc(q)}</button>`).join('');
$('#askEx').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('#askQ').value = b.textContent; ask(b.textContent); } });
$('#askForm').addEventListener('submit', e => { e.preventDefault(); const q = $('#askQ').value.trim(); if (!q) { $('#askQ').focus(); return; } ask(q); });
$('#askLang').addEventListener('change', e => { lang = e.target.value; $('#nLang').value = lang; voice.setLang(lang); });
getClaude().then(s => { if (s) claudeOK = true; refreshDeep(); });
function refreshDeep() { const b = $('#askDeep'); if (b) b.hidden = !claudeOK || !b.dataset.q; }
function relButtons(ids) { return (ids || []).filter(id => byId[id]).map(id => `<button type="button" data-show="${id}">${esc(byId[id].n)}</button>`).join(''); }
function ask(q) {
  const a = localAnswer(q);
  const hiNote = $('#askLang').value === 'hi' ? '<p class="note">Built-in guide answers are in English. Component narration has Hindi summaries; the Claude answer can be in Hindi.</p>' : '';
  askOut.hidden = false;
  askOut.innerHTML = a
    ? `<p class="kick">From the built-in guide</p><h3></h3><p class="atext"></p>${hiNote}<div class="rel">${relButtons(a.rel)}</div>
       <div class="row"><button type="button" data-a="listen">Listen</button><button type="button" id="askDeep" data-q="">Ask Claude for a deeper answer</button></div><div id="deepOut" hidden></div>`
    : `<p class="kick">Built-in guide</p><p>The built-in guide has no article on that yet. Try one of the example questions, or search the equipment library.</p>
       <div class="row"><button type="button" id="askDeep" data-q="">Ask Claude instead</button></div><div id="deepOut" hidden></div>`;
  if (a) { $('h3', askOut).textContent = a.title; $('.atext', askOut).textContent = a.text; }
  $('#askDeep').dataset.q = q; refreshDeep();
  if (!claudeOK && !a) askOut.insertAdjacentHTML('beforeend', '<p class="note">Live AI answers are available when this page is opened on claude.ai, or when a site owner connects a backend (see the README).</p>');
  askOut.dataset.text = a ? a.title + '. ' + a.text : '';
  revealPurpose();
}
askOut.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.a === 'listen') say(askOut.dataset.text, 'en');
  else if (b.dataset.a === 'listen-deep') say($('#deepText').textContent, $('#askLang').value);
  else if (b.dataset.a === 'stop') askCtrl && askCtrl.abort();
  else if (b.id === 'askDeep') {
    const out = $('#deepOut'); out.hidden = false;
    out.innerHTML = '<p class="kick">Answer from Claude</p><p id="deepText" aria-live="polite">Thinking…</p><div class="row"><button type="button" data-a="stop">Stop</button></div>';
    b.disabled = true; askCtrl = new AbortController();
    try {
      await claudeAnswer(b.dataset.q, $('#askLang').value, t => { $('#deepText').textContent = t; }, askCtrl.signal);
      $('.row', out).innerHTML = '<button type="button" data-a="listen-deep">Listen</button>';
    } catch (err) {
      if (err.name === 'AbortError') { $('.row', out).innerHTML = '<span class="note">Stopped.</span>'; }
      else if (err.code === 'not_granted' || err.code === 'unavailable') { claudeOK = false; b.hidden = true; out.innerHTML = '<p class="note">Claude answers are not available in this view. The built-in guide still works.</p>'; }
      else out.innerHTML = '<p class="note">Claude could not answer right now. Please try again in a moment.</p>';
    } finally { b.disabled = false; askCtrl = null; }
  }
});
// Voice input through the platform dictation capability (only offered where it exists)
getDictation().then(d => {
  if (!d) return;
  dict = d; const mic = $('#askMic'); mic.hidden = false;
  const q = $('#askQ');
  let base = '', heard = '';
  const show = partial => { q.value = (base + ' ' + heard + ' ' + partial).replace(/\s+/g, ' ').trim(); };
  d.onPartial(({ text }) => show(text || ''));
  d.onFinal(({ text }) => { heard = (heard + ' ' + (text || '')).trim(); show(''); });
  d.onState(({ state }) => {
    const on = state === 'listening';
    mic.setAttribute('aria-pressed', on); mic.textContent = on ? 'Listening… tap to stop' : 'Speak';
    if (state === 'idle' && heard) { const t = q.value.trim(); heard = ''; if (t) ask(t); }
  });
  mic.addEventListener('click', () => {
    if (mic.getAttribute('aria-pressed') === 'true') { d.stop().catch(() => { }); return; }
    base = q.value.trim(); heard = '';
    d.start().catch(err => {
      if (err && err.code === 'not_granted') { mic.hidden = true; $('#askMicNote').textContent = 'Microphone permission was declined, so voice input is off. Typing still works.'; }
      else $('#askMicNote').textContent = 'Voice input could not start. Please try again or type your question.';
    });
  });
});

/* ================= Question first, then the purpose form ================= */
$('#pqEx').innerHTML = EXAMPLES.map(q => `<button type="button">${esc(q)}</button>`).join('');
$('#pqEx').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('#pq').value = b.textContent; answerPq(); } });
$('#pqForm').addEventListener('submit', e => { e.preventDefault(); answerPq(); });
function answerPq() {
  const q = $('#pq').value.trim(), out = $('#pqOut');
  if (!q) { $('#pqErr').textContent = 'Type a question or pick an example.'; $('#pq').focus(); return; }
  $('#pqErr').textContent = '';
  const a = localAnswer(q);
  out.hidden = false;
  out.innerHTML = a ? '<h3></h3><p></p><div class="rel"></div>' : '<p>Good question. The built-in guide has no article on it yet; ask it in the AI Learning Assistant above, or tell us about it in the form below.</p>';
  if (a) { $('h3', out).textContent = a.title; $('p', out).textContent = a.text; $('.rel', out).innerHTML = relButtons(a.rel); }
  revealPurpose(q);
}
function revealPurpose(q) {
  const f = $('#pForm');
  if (q && !$('#pfMsg').value) $('#pfMsg').value = 'My question: ' + q;
  if (f.hidden) { f.hidden = false; $('#pStep2').hidden = false; }
}
const PURPOSES = ['Learning and education', 'AI and computer technology research', 'Renewable energy research', 'Data-center engineering', '3D visualization and simulation', 'Project development', 'Other'];
$('#pfPurposes').innerHTML = PURPOSES.map((p, i) => `<label><input type="radio" name="pfPurpose" id="pfp${i}" value="${esc(p)}"> ${esc(p)}</label>`).join('');
$('#pForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = { name: $('#pfName').value.trim(), email: $('#pfEmail').value.trim(), purpose: ($('input[name=pfPurpose]:checked') || {}).value || '', msg: $('#pfMsg').value.trim(), req: $('#pfReq').value.trim() };
  $$('#pForm [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  const bad = !v.name ? ['#pfName', 'Please add your name.'] : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) ? ['#pfEmail', 'Please add a valid email address.']
    : !v.purpose ? ['#pfp0', 'Please choose your purpose.'] : v.msg.length < 10 ? ['#pfMsg', 'Please write a short message (at least 10 characters).'] : null;
  if (bad) { $('#pfErr').textContent = bad[1]; $(bad[0]).setAttribute('aria-invalid', 'true'); $(bad[0]).focus(); return; }
  $('#pfErr').textContent = '';
  const body = `Name: ${v.name}\nEmail: ${v.email}\nPurpose: ${v.purpose}\n\nMessage:\n${v.msg}` + (v.req ? `\n\nProject requirements:\n${v.req}` : '') + `\n\nQuestion asked first: ${$('#pq').value.trim() || '(asked in the assistant)'}`;
  const subj = encodeURIComponent('ApNamaCroSasS: ' + v.purpose);
  const done = $('#pDone');
  done.hidden = false; $('#pForm').hidden = true;
  done.innerHTML = `
    <h3>Thank you, <span id="pdName"></span>. Your message is ready.</h3>
    <p class="warnbox"><b>Nothing has been sent or stored yet.</b> This website has no backend or email service connected, so it cannot deliver forms by itself. Send your message with one of these options:</p>
    <pre class="summary" id="pdBody"></pre>
    <div class="row">
      <a class="btn pri" href="mailto:${EMAIL}?subject=${subj}&amp;body=${encodeURIComponent(body)}" target="_blank" rel="noopener">Send by email</a>
      <a class="btn" href="https://ig.me/m/${IG}" target="_blank" rel="noopener">Message on Instagram</a>
      <button type="button" id="pdCopy">Copy message</button>
      <button type="button" id="pdEdit">Edit</button>
    </div>
    <p class="note" id="pdNote" role="status">If your email app does not open, copy the message and send it to ${EMAIL}, or as an Instagram direct message to @${IG}.</p>`;
  $('#pdName').textContent = v.name; $('#pdBody').textContent = body;
  $('#pdCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(`To: ${EMAIL}\n\n${body}`); $('#pdNote').textContent = 'Copied. Paste it into an email to ' + EMAIL + ' or an Instagram DM to @' + IG + '.'; } catch (err) { $('#pdNote').textContent = 'Copy is blocked here. Select the text above and copy it by hand.'; } });
  $('#pdEdit').addEventListener('click', () => { done.hidden = true; $('#pForm').hidden = false; $('#pfName').focus(); });
  done.querySelector('h3').setAttribute('tabindex', '-1'); done.querySelector('h3').focus();
});

/* ================= Equipment cards: library and topic sections ================= */
function card(e) {
  const z = zoneOf(e.z);
  return `<article class="eq" style="--z:${z.color}">
    <p class="ztag">${esc(z.name)}</p><h3>${esc(e.n)}</h3><p>${esc(e.p)}</p>
    <details><summary>Full technical details</summary>
      <dl class="facts"><dt>Working principle</dt><dd>${esc(e.w)}</dd><dt>Input</dt><dd>${esc(e.i)}</dd><dt>Output</dt><dd>${esc(e.o)}</dd>
      <dt>Power requirements</dt><dd>${esc(e.pw)}</dd><dt>Connection type</dt><dd>${esc(e.c)}</dd>
      <dt>Related equipment</dt><dd>${esc(e.r.filter(r => byId[r]).map(r => byId[r].n).join(', '))}</dd></dl>
      <table class="specs"><tbody>${e.s.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
    </details>
    <div class="row"><button type="button" data-show="${e.id}">Show in 3D</button><button type="button" data-listen="${e.id}">Listen</button></div>
  </article>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-listen]'); if (b) speakEq(b.dataset.listen); });
for (const el of $$('[data-zones]')) { const zs = el.dataset.zones.split(','); el.innerHTML = EQUIP.filter(e => zs.includes(e.z)).map(card).join(''); }
let libZone = 'all';
$('#libZones').innerHTML = [`<button type="button" data-z="all" aria-pressed="true">All (${EQUIP.length})</button>`, ...ZONES.map(z => `<button type="button" data-z="${z.id}" aria-pressed="false" style="--z:${z.color}">${esc(z.name)} (${EQUIP.filter(e => e.z === z.id).length})</button>`)].join('');
$('#libZones').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; libZone = b.dataset.z; $$('#libZones button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderLib(); });
$('#libQ').addEventListener('input', renderLib);
function renderLib() {
  const q = $('#libQ').value.trim().toLowerCase();
  const list = EQUIP.filter(e => (libZone === 'all' || e.z === libZone) && (!q || (e.n + ' ' + e.p + ' ' + e.w + ' ' + e.s.flat().join(' ')).toLowerCase().includes(q)));
  $('#libGrid').innerHTML = list.map(card).join('') || '<p>No equipment matches. Try another word.</p>';
  $('#libCount').textContent = `${list.length} of ${EQUIP.length} components`;
}
renderLib();

// Home: first visible component in the panel so it is never empty
info('gpu-server');

// Home tour button and copy buttons
$('#homeTour').addEventListener('click', () => { $('#lab').scrollIntoView({ block: 'start' }); tour.start(); });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const n = $('#copyNote');
  try { await navigator.clipboard.writeText(b.dataset.copy); n.textContent = 'Copied ' + b.dataset.copy + '.'; } catch (err) { n.textContent = 'Copy is blocked here. The address is ' + b.dataset.copy + '.'; }
});

/* ================= How it is built: narrated build sequences ================= */
const LINK_KIND = { dc: 'DC power link', power: 'Power link', net: 'Network link', cool: 'Cooling loop' };
const STORIES = {
  campus: {
    title: 'How the campus is built', mode: 'explore',
    steps: () => BUILD,
    prep(i) {
      const n = i + 1, root = lab.campus.pickables[0], T0 = performance.now(), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const st = BUILD[i]; lab.stage.fly(st.pos, st.tgt, 1300);
      lab.campus.setXray(lab.xray || (n >= 6 && n <= 8));
      const rising = [];
      root.children.forEach(o => {
        o.userData.s0 = o.userData.s0 || o.scale.clone();
        const b = o.userData.bstage || 0;
        o.visible = b <= n; o.scale.copy(o.userData.s0);
        if (b === n) { rising.push(o); o.scale.y = 0.001; }
      });
      if (this.anim) lab.stage.hooks.delete(this.anim);
      this.anim = now => {
        let done = true;
        rising.forEach((o, j) => { const k = reduce ? 1 : Math.min(1, Math.max(0, (now - T0 - 500 - j * 160) / 700)); if (k < 1) done = false; o.scale.y = o.userData.s0.y * Math.max(0.001, k * k * (3 - 2 * k)); });
        if (done) { lab.stage.hooks.delete(this.anim); this.anim = null; }
      };
      lab.stage.hooks.add(this.anim);
    },
    done() {
      if (this.anim) { lab.stage.hooks.delete(this.anim); this.anim = null; }
      lab.campus.pickables[0].children.forEach(o => { o.visible = true; if (o.userData.s0) o.scale.copy(o.userData.s0); });
      lab.campus.setLayers(); applyXray();
    }
  },
  server: {
    title: 'How a GPU server is built', mode: 'assemble',
    steps: () => PARTS.map(p => ({ n: p.n, t: p.step })),
    busy: () => lab.assembly.installed.size > 0,
    prep(i) { lab.assembly.reset(); for (let j = 0; j <= i; j++) lab.assembly.try(PARTS[j].id, PARTS[j].id); },
    done() { }
  },
  links: {
    title: 'How the systems are connected', mode: 'connect',
    steps: () => LINKS.map(l => ({ n: LINK_KIND[l[2]] || 'Link', t: l[3] + '.' })),
    busy: () => lab.wiring.done.size > 0,
    prep(i) { lab.wiring.reset(); for (let j = 0; j <= i; j++) { lab.wiring.clickPort(LINKS[j][0]); lab.wiring.clickPort(LINKS[j][1]); } },
    done() { }
  }
};
const bbar = $('#bbar');
story = {
  on: false, paused: false, i: 0, kind: '', mode: '', steps: [], tok: 0,
  async start(kind, from = 0, btn) {
    await ensureLab().catch(() => { }); if (!lab.ready) return;
    const S = STORIES[kind];
    // The server and link sequences reuse the learner's workbench: ask before replacing their progress.
    if (S.busy && S.busy() && !(this.on && this.kind === kind) && btn && !confirmReset(btn)) return;
    this.close(); vid.close(); tour.stop();
    this.kind = kind; this.mode = S.mode; this.steps = S.steps();
    setMode(S.mode);
    this.on = true; this.paused = false;
    $('#bTitle').textContent = S.title;
    $('#bDots').innerHTML = this.steps.map(() => '<i></i>').join('');
    $('#bPause').textContent = 'Pause';
    bbar.hidden = false;
    this.go(from);
  },
  go(i) {
    if (!this.on) return;
    if (i >= this.steps.length) return this.finish();
    this.i = i = Math.max(0, i);
    const st = this.steps[i], tok = ++this.tok;
    STORIES[this.kind].prep(i);
    const hi = lang === 'hi' && st.hi, text = hi ? st.hi : st.t;
    $('#bStep').textContent = st.n;
    $('#bCount').textContent = `Step ${i + 1} of ${this.steps.length}`;
    $('#bText').textContent = text;
    $$('#bDots i').forEach((d, j) => d.className = j < i ? 'done' : j === i ? 'on' : '');
    $('#bPrev').disabled = i === 0;
    say(text, hi ? 'hi' : 'en', () => { if (tok === this.tok && this.on && !this.paused) setTimeout(() => { if (tok === this.tok && this.on && !this.paused) this.go(this.i + 1); }, 700); });
  },
  togglePause() {
    if (!this.on) { this.start(this.kind); return; }
    this.paused = !this.paused;
    $('#bPause').textContent = this.paused ? 'Play' : 'Pause';
    if (this.paused) voice.pause();
    else if (voice.state === 'paused') voice.resume();
    else this.go(this.i + 1);
  },
  finish() {
    this.on = false; this.tok++;
    $('#bStep').textContent = 'Finished';
    $('#bCount').textContent = '';
    $('#bText').textContent = this.kind === 'campus' ? 'The campus is complete and running. Turn on the flows or open the simulation to see it work.' : this.kind === 'server' ? 'The server is fully built. Press Reset assembly and try it yourself.' : 'Every system is connected. Press Start system test, or reset and connect them yourself.';
    $$('#bDots i').forEach(d => d.className = 'done');
    $('#bPause').textContent = 'Replay';
    STORIES[this.kind].done();
  },
  close() {
    if (bbar.hidden && !this.on) return;
    const was = this.kind; this.on = false; this.tok++; bbar.hidden = true;
    voice.stop(); nbar.hidden = true;
    if (was && lab.ready) STORIES[was].done();
  }
};
$('#bPrev').addEventListener('click', () => { if (story.on) story.go(story.i - 1); });
$('#bNext').addEventListener('click', () => { if (story.on) story.go(story.i + 1); });
$('#bPause').addEventListener('click', () => story.togglePause());
$('#bClose').addEventListener('click', () => story.close());
$('#asmDemo').addEventListener('click', () => story.start('server', 0, '#asmDemo'));
$('#conDemo').addEventListener('click', () => story.start('links', 0, '#conDemo'));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-build]'); if (!b) return;
  if (!b.id) b.id = 'build-' + b.dataset.build + '-' + (b.dataset.from || 0);
  $('#lab').scrollIntoView({ block: 'start' });
  story.start(b.dataset.build, +(b.dataset.from || 0), '#' + b.id);
});
$('#buildStages').innerHTML = BUILD.map((b, i) => `<li><button type="button" class="link" data-build="campus" data-from="${i}">${esc(b.n)}</button></li>`).join('');
$('#buildParts').innerHTML = PARTS.map(p => `<li>${esc(p.n)}</li>`).join('');
$('#buildLinks').innerHTML = LINKS.map(l => `<li>${esc(l[3])}</li>`).join('');

/* ================= Data center video: a timed camera flight with chapters ================= */
const vbar = $('#vbar');
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
vid = {
  on: false, playing: false, t: 0, ch: -1, narrate: true, inside: null,
  async open(at = 0) {
    await ensureLab().catch(() => { }); if (!lab.ready) return;
    story.close(); tour.stop();
    if (lab.mode !== 'explore') setMode('explore');
    if (!this.curve) {
      const T = lab.stage.T, K = VIDEO.keys;
      this.curve = new T.CatmullRomCurve3(K.map(k => new T.Vector3(...k.pos)), false, 'centripetal');
      this.aim = new T.CatmullRomCurve3(K.map(k => new T.Vector3(...k.tgt)), false, 'centripetal');
      lab.stage.hooks.add(dt => {
        if (!this.on || !this.playing) return;
        this.t += dt;
        if (this.t >= VIDEO.len) { this.t = VIDEO.len; this.pause(true); }
        this.apply();
      });
      lab.stage.controls.addEventListener('start', () => { if (this.on && this.playing) this.pause(); });
    }
    this.on = true; vbar.hidden = false; nbar.hidden = true; lab.stage.tween = null;
    if (lab.isolated) toggleIsolate();
    this.seek(at); this.play();
  },
  play() { if (this.t >= VIDEO.len) this.seek(0); this.playing = true; this.ch = -1; this.apply(); $('#vPlay').textContent = '❚❚'; $('#vPlay').setAttribute('aria-label', 'Pause'); },
  pause(ended) { this.playing = false; voice.stop(); $('#vPlay').textContent = ended ? '↻' : '▶'; $('#vPlay').setAttribute('aria-label', ended ? 'Replay' : 'Play'); },
  seek(t) { this.t = Math.max(0, Math.min(VIDEO.len, t)); this.ch = -1; this.apply(); },
  apply() {
    const K = VIDEO.keys, t = this.t;
    let i = K.findIndex((k, j) => j < K.length - 1 && t >= k.t && t < K[j + 1].t); if (i < 0) i = K.length - 2;
    const u0 = Math.min(1, (t - K[i].t) / (K[i + 1].t - K[i].t)), u = u0 * u0 * (3 - 2 * u0), f = (i + u) / (K.length - 1);
    this.curve.getPoint(f, lab.stage.camera.position);
    this.aim.getPoint(f, lab.stage.controls.target);
    const inside = t >= 53 && t < 80;
    if (inside !== this.inside) { this.inside = inside; lab.campus.setXray(inside || lab.xray); }
    let c = 0; VIDEO.chapters.forEach((ch, j) => { if (t >= ch.t) c = j; });
    if (c !== this.ch) {
      this.ch = c; const ch = VIDEO.chapters[c];
      $('#vCap').textContent = ch.s;
      $$('#vChapters button').forEach((b, j) => b.setAttribute('aria-current', j === c ? 'step' : 'false'));
      if (this.playing && this.narrate) voice.speak(ch.s, 'en');
    }
    $('#vSeek').value = t.toFixed(1);
    $('#vTime').textContent = `${mmss(t)} / ${mmss(VIDEO.len)}`;
  },
  close() {
    if (!this.on) return;
    this.on = false; this.playing = false; this.inside = null; vbar.hidden = true; voice.stop();
    if (lab.ready) applyXray();
  }
};
$('#vPlay').addEventListener('click', () => vid.playing ? vid.pause() : vid.play());
$('#vSeek').addEventListener('input', e => { if (vid.playing) vid.pause(); vid.seek(+e.target.value); });
$('#vVoice').addEventListener('click', e => { vid.narrate = !vid.narrate; e.currentTarget.setAttribute('aria-pressed', vid.narrate); if (!vid.narrate) voice.stop(); else if (vid.playing) { vid.ch = -1; vid.apply(); } });
$('#vClose').addEventListener('click', () => vid.close());
$('#vSeek').max = VIDEO.len;
$('#vChapters').innerHTML = VIDEO.chapters.map(c => `<li><button type="button" data-video="${c.t}"><span>${mmss(c.t)}</span>${esc(c.n)}</button></li>`).join('');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-video]'); if (!b) return;
  $('#lab').scrollIntoView({ block: 'start' });
  vid.open(+b.dataset.video);
});

/* ================= GPU chooser ================= */
let gpuSel = 'h200';
function renderGpus() {
  $('#gpuList').innerHTML = GPUS.map(g => `<button type="button" class="gcard" style="--acc:${g.col}" data-gpu="${g.id}" aria-pressed="${g.id === gpuSel}">
    <span class="gname">${esc(g.n)}</span><span class="gvram">${g.vram} GB</span>
    <span class="gmeta">${esc(g.arch)} · ${esc(g.mem)} · ${esc(g.bw)}</span><span class="guse">${esc(g.use)}</span></button>`).join('');
}
function calcGpu() {
  const p = +$('#gParams').value, bytes = +$('#gPrec').value;
  if (!(p > 0)) { $('#gOut').innerHTML = '<p class="msg bad">Enter the number of parameters in billions, for example 70.</p>'; return; }
  const need = p * bytes * 1.2, max = Math.max(need, ...GPUS.map(g => g.vram));
  const rows = GPUS.map(g => {
    const n = Math.ceil(need / g.vram), fits = n === 1;
    const verdict = fits ? `<span class="pill ok">Fits on 1 GPU</span>` : n <= 8 ? `<span class="pill warn">Needs ${n} GPUs</span>` : `<span class="pill bad">Needs ${n} GPUs: too many for one server</span>`;
    return `<tr${g.id === gpuSel ? ' class="sel"' : ''}><th scope="row">${esc(g.n)}</th><td>${g.vram} GB</td><td><span class="gbar"><i style="width:${Math.min(100, g.vram / max * 100)}%;background:${g.col}"></i><b style="left:${Math.min(100, need / max * 100)}%"></b></span></td><td>${verdict}</td></tr>`;
  }).join('');
  const sel = GPUS.find(g => g.id === gpuSel), n = Math.ceil(need / sel.vram);
  $('#gOut').innerHTML = `<p class="gneed">About <b>${need < 10 ? need.toFixed(1) : Math.round(need)} GB</b> of GPU memory needed. On <b>${esc(sel.n)}</b>: ${n === 1 ? 'it fits on one GPU.' : `you need ${n} GPUs working together.`}</p>
    <div class="tablewrap"><table class="gtable"><thead><tr><th scope="col">GPU</th><th scope="col">Memory</th><th scope="col">Memory compared with the need (white line)</th><th scope="col">Result</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
renderGpus();
$('#gModel').innerHTML = MODELS.map((m, i) => `<option value="${i}">${esc(m.n)}</option>`).join('') + '<option value="custom">Custom size</option>';
$('#gModel').value = '5'; $('#gParams').value = MODELS[5].p;
$('#gModel').addEventListener('change', e => { if (e.target.value !== 'custom') $('#gParams').value = MODELS[+e.target.value].p; else $('#gParams').focus(); calcGpu(); });
$('#gParams').addEventListener('input', () => { const i = MODELS.findIndex(m => m.p === +$('#gParams').value); $('#gModel').value = i >= 0 ? String(i) : 'custom'; calcGpu(); });
$('#gPrec').addEventListener('change', calcGpu);
$('#gpuList').addEventListener('click', e => { const b = e.target.closest('[data-gpu]'); if (!b) return; gpuSel = b.dataset.gpu; $$('#gpuList [data-gpu]').forEach(x => x.setAttribute('aria-pressed', x.dataset.gpu === gpuSel)); calcGpu(); });
calcGpu();

// Building a 3D world costs a phone a tenth of a second or more, so it waits until its place is close to the screen.
const near = el => new Promise(go => { const o = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { o.disconnect(); go(); } }, { rootMargin: '400px' }); o.observe(el); });

/* ================= Home: 3D solar system ================= */
(async () => {
  const load = $('#ssLoad');
  try {
    if (!window.THREE || !window.THREE.OrbitControls) throw new Error('the 3D engine did not load');
    const c = document.createElement('canvas');
    if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('WebGL is turned off on this device');
    const { createSolarSystem, PLANETS } = await import('./solar.js'); await near($('#ssView'));
    const fmt = n => n.toLocaleString('en-US');
    const ss = createSolarSystem($('#ssView'), {
      labels: $('#ssLabels'),
      onSelect(b) {
        const planet = PLANETS.includes(b);
        const orbit = planet ? (b.days < 1000 ? fmt(Math.round(b.days)) + ' days' : (b.days / 365.25).toFixed(1) + ' years') : '';
        $('#ssInfo').innerHTML = `<h3>${esc(b.n)} <small lang="hi">${esc(b.hi)}</small></h3>
          <dl class="ssfacts"><div><dt>Diameter</dt><dd>${fmt(b.d)} km</dd></div>
          ${planet ? `<div><dt>From the Sun</dt><dd>${b.au} AU (${fmt(Math.round(b.au * 149.6))} million km)</dd></div><div><dt>One orbit</dt><dd>${orbit}</dd></div><div><dt>Known moons</dt><dd>${b.moons}</dd></div>` : '<div><dt>Surface</dt><dd>about 5,500 °C</dd></div><div><dt>Light to Earth</dt><dd>8 min 20 s</dd></div>'}</dl>
          <p>${esc(b.f)}</p>
          <div class="row"><button type="button" data-ssfocus="${b.id}">Zoom to ${esc(b.n.replace('The ', ''))}</button><button type="button" data-sssay>Listen</button>${b.id === 'sun' || b.id === 'earth' ? '<a class="btn" href="#renewables">How the campus uses sunlight</a>' : ''}</div>`;
        $('#ssInfo').dataset.say = b.n + '. ' + b.f;
      }
    });
    load.hidden = true;
    $('#ssPlay').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Pause orbits' : 'Play orbits'; ss.setPlaying(on); });
    if (!ss.state.playing) { $('#ssPlay').setAttribute('aria-pressed', 'false'); $('#ssPlay').textContent = 'Play orbits'; }
    $('#ssSpeed').addEventListener('change', e => ss.setSpeed(+e.target.value));
    $('#ssLbl').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); ss.setLabels(on); });
    $('#ssHome').addEventListener('click', () => ss.overview());
    $('#ssInfo').addEventListener('click', e => {
      const f = e.target.closest('[data-ssfocus]'); if (f) ss.focus(f.dataset.ssfocus);
      if (e.target.closest('[data-sssay]')) say($('#ssInfo').dataset.say, 'en');
    });
  } catch (err) {
    load.hidden = false; load.textContent = 'The 3D solar system could not start: ' + err.message + '.';
  }
})();

/* ================= Home: from the Sun to every computer (3D energy chain) ================= */
(async () => {
  const load = $('#cwLoad');
  try {
    if (!window.THREE || !window.THREE.OrbitControls) throw new Error('the 3D engine did not load');
    const c = document.createElement('canvas');
    if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('WebGL is turned off on this device');
    const { createComputeWorld, STOPS, panelsFor, PANEL_W } = await import('./compute3d.js'); await near($('#cwView'));
    const nf = n => n.toLocaleString('en-IN');
    const panels = kw => {
      const x = panelsFor(kw);
      if (x < 1) return `about 1/${Math.round(1 / x)} of one panel`;
      if (x < 1000) return `about ${nf(Math.round(x))} panels`;
      return `about ${(x / 1e5).toFixed(1)} lakh panels (${(x / 1e6).toFixed(2)} million)`;
    };
    const kwText = kw => kw >= 1000 ? nf(kw / 1000) + ' MW' : kw >= 1 ? nf(kw) + ' kW' : nf(Math.round(kw * 1000)) + ' W';
    const cwLang = () => $('#cwLang').value;
    const ladder = () => {
      const items = STOPS.filter(s => s.kw).sort((a, b) => a.kw - b.kw), max = Math.log10(100000) + 2;
      return `<h3>How much power does each one need?</h3>
        <ul class="cwlad">${items.map(s => `<li style="--lc:${s.col}"><button type="button" class="link" data-cwgo="${s.id}">${esc(s.n)}</button><span class="cwbar"><i style="width:${Math.max(4, ((Math.log10(s.kw) + 2) / max) * 100).toFixed(1)}%"></i></span><b>${kwText(s.kw)}</b><span class="note">${panels(s.kw)}</span></li>`).join('')}</ul>
        <p class="note" style="margin:6px 0 0">Bars use a log scale: each step is 10 times more power. Panels are ${PANEL_W} W panels needed to run it 24 hours a day on solar alone, at about 2.5 kWh per panel per day in India; nights also need batteries or wind. Typical published values, not measurements.</p>`;
    };
    $('#cwInfo').innerHTML = `<p class="note" style="margin:0 0 8px">Drag to turn, scroll to zoom. Click any part of the chain, or press <b>Follow the energy</b> for a narrated tour.</p>` + ladder();
    let cur = null;
    const show = s => {
      cur = s;
      const hi = cwLang() === 'hi';
      $('#cwInfo').innerHTML = `<h3 style="color:${s.col}">${esc(s.n)} <small lang="hi">${esc(s.hi)}</small></h3>
        <p class="cwfig">${esc(s.fig)}</p>
        <p${hi ? ' lang="hi"' : ''}>${esc(hi ? s.th : s.t)}</p>
        ${s.kw ? `<p class="cwpan"><b>Solar to run it all day:</b> ${panels(s.kw)} (${PANEL_W} W each), plus batteries for the night.</p>` : ''}
        <div class="row"><button type="button" data-cwsay>Listen</button><button type="button" data-cwnext>Next: ${esc(STOPS[(STOPS.indexOf(s) + 1) % STOPS.length].n)}</button><button type="button" data-cwlad>Power ladder</button></div>`;
    };
    const cw = createComputeWorld($('#cwView'), { labels: $('#cwLabels'), onSelect: show });
    load.hidden = true;

    let touring = false;
    const stopTour = () => { touring = false; $('#cwTour').textContent = '▶ Follow the energy'; };
    const tourStep = i => {
      if (!touring) return;
      if (i >= STOPS.length) { stopTour(); cw.overview(); return; }
      const s = STOPS[i]; cw.select(s.id, true);
      say((cwLang() === 'hi' ? s.hi + '। ' + s.th : s.n + '. ' + s.t), cwLang(), () => setTimeout(() => tourStep(i + 1), 500));
    };
    $('#cwTour').addEventListener('click', () => {
      if (touring) { stopTour(); voice.stop(); return; }
      touring = true; $('#cwTour').textContent = '■ Stop the tour';
      if (cw.state.night) $('#cwNight').click();
      tourStep(0);
    });
    $('#cwNight').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Switch to day' : 'Switch to night'; cw.setNight(on); });
    const playBtn = $('#cwPlay');
    const setPlay = on => { playBtn.setAttribute('aria-pressed', on); playBtn.textContent = on ? 'Pause' : 'Play'; cw.setPlaying(on); };
    playBtn.addEventListener('click', () => setPlay(playBtn.getAttribute('aria-pressed') !== 'true'));
    if (!cw.state.playing) setPlay(false);
    $('#cwLbl').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); cw.setLabels(on); });
    $('#cwHome').addEventListener('click', () => { stopTour(); cw.overview(); cur = null; $('#cwInfo').innerHTML = ladder(); });
    $('#cwLang').addEventListener('change', () => { if (cur) show(cur); });
    $('#cwInfo').addEventListener('click', e => {
      const g = e.target.closest('[data-cwgo]'); if (g) cw.select(g.dataset.cwgo, true);
      if (e.target.closest('[data-cwsay]') && cur) say((cwLang() === 'hi' ? cur.hi + '। ' + cur.th : cur.n + '. ' + cur.t), cwLang());
      if (e.target.closest('[data-cwnext]') && cur) cw.select(STOPS[(STOPS.indexOf(cur) + 1) % STOPS.length].id, true);
      if (e.target.closest('[data-cwlad]')) { cur = null; $('#cwInfo').innerHTML = ladder(); }
    });
  } catch (err) {
    load.hidden = false; load.textContent = 'The 3D energy chain could not start: ' + err.message + '.';
  }
})();

/* ================= Official sources filter ================= */
$('#orgFilt')?.addEventListener('click', e => {
  const b = e.target.closest('[data-of]'); if (!b) return;
  for (const x of $('#orgFilt').querySelectorAll('[data-of]')) x.setAttribute('aria-pressed', x === b);
  for (const li of $('#orgList').children) li.hidden = b.dataset.of !== 'all' && li.dataset.ok !== b.dataset.of;
});

/* ================= GPU and CPU cloud console (tokens per hour) ================= */
(async () => {
  const { CATALOG, CATS, catOf, SIZES, REGIONS, IMAGES } = await import('./catalog.js');
  const colOf = c => CATS[catOf(c)].col;
  const store = { get(k, d) { try { const v = localStorage.getItem('apnama-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('apnama-' + k, JSON.stringify(v)); } catch (e) { } } };
  const byC = Object.fromEntries(CATALOG.map(c => [c.id, c]));
  const asked = new URLSearchParams(location.search).get('find'); // from an answer of the assistant
  let cf = 'all', sel = CATALOG.find(c => c.n === asked)?.id ?? store.get('cloud-sel', 'h200'); if (!byC[sel]) sel = 'h200';
  let cmp = store.get('cloud-cmp', []).filter(id => byC[id]);
  const fmt = n => n.toLocaleString('en-IN');
  const memOf = c => c.kind === 'gpu' ? `${c.vram} GB VRAM` : `${c.cores} cores · ${c.threads} threads`;
  $('#cRegion').innerHTML = REGIONS.map(r => `<option>${esc(r)}</option>`).join('');
  $('#cSize').innerHTML = SIZES.map(z => `<option value="${z.id}">${esc(z.n)} · +${z.add} tokens/hr</option>`).join('');
  $('#cImg').innerHTML = IMAGES.map(r => `<option>${esc(r)}</option>`).join('');

  function list() {
    const q = $('#cQ').value.trim().toLowerCase(), so = $('#cSort').value;
    let items = CATALOG.filter(c => (cf === 'all' || catOf(c) === cf) && (!q || (c.n + ' ' + c.arch + ' ' + c.tier + ' ' + memOf(c)).toLowerCase().includes(q)));
    items.sort((a, b) => so === 'rate-a' ? a.rate - b.rate : so === 'mem' ? (b.vram || b.cores) - (a.vram || a.cores) : so === 'year' ? b.year - a.year : b.rate - a.rate);
    $('#cCount').textContent = `${items.length} of ${CATALOG.length}`;
    $('#cItems').innerHTML = items.length ? items.map(c => `<li class="${c.id === sel ? 'on' : ''}"><span class="cdot" style="background:${colOf(c)}" aria-hidden="true"></span>
      <span class="cmain"><b>${esc(c.n)}</b><small>${memOf(c)} · From ${fmt(c.rate)} tokens/hr</small></span>
      <button type="button" data-csel="${c.id}" aria-pressed="${c.id === sel}">${c.id === sel ? '✓ Selected' : 'Select'}</button></li>`).join('') : '<li class="note">No hardware matches. Try another search.</li>';
  }
  let viewer = null;
  async function show3d() {
    const load = $('#cLoad');
    try {
      if (!viewer) {
        if (!window.THREE || !window.THREE.OrbitControls) throw new Error('the 3D engine did not load');
        const t = document.createElement('canvas'); if (!(t.getContext('webgl2') || t.getContext('webgl'))) throw new Error('WebGL is off on this device');
        const { createViewer } = await import('./cloud3d.js'); viewer = createViewer($('#cView'));
      }
      viewer.show(byC[sel], colOf(byC[sel])); closeVid(true); load.hidden = true;
    } catch (err) { load.hidden = false; load.textContent = 'The 3D model could not start: ' + err.message + '.'; }
  }
  function select(id) {
    sel = id; store.set('cloud-sel', id);
    const c = byC[id], gpu = c.kind === 'gpu';
    $('#cQtyL').textContent = gpu ? 'Number of GPUs' : 'Number of servers';
    const prev = $('#cQty').value;
    $('#cQty').innerHTML = (gpu ? [1, 2, 4, 8] : [1, 2, 3, 4]).map(n => `<option>${n}</option>`).join('');
    if ([...$('#cQty').options].some(o => o.value === prev)) $('#cQty').value = prev;
    $('#cSize').previousSibling.textContent = gpu ? 'Server size (per GPU) ' : 'Server size ';
    $('#cOpen').textContent = c.form === 'cpu' ? 'Lift the lid' : c.form === 'fans' || c.form === 'pcie' ? 'Remove the shroud' : 'Lift the heatsink';
    $('#cSpec').innerHTML = `<div class="row" style="gap:6px"><span class="pill" style="background:${colOf(c)}33;color:#fff">${esc(CATS[catOf(c)].n)}</span><span class="pill">${esc(c.tier)}</span></div>
      <h4>${esc(c.n)}</h4>
      <dl class="ssfacts">${gpu ? `<div><dt>Memory</dt><dd>${c.vram} GB ${esc(c.mem)}</dd></div><div><dt>Bandwidth</dt><dd>${esc(c.bw)}</dd></div>` : `<div><dt>Cores</dt><dd>${c.cores}</dd></div><div><dt>Threads</dt><dd>${c.threads}</dd></div>`}
      <div><dt>Architecture</dt><dd>${esc(c.arch)}</dd></div><div><dt>Launched</dt><dd>${c.year}</dd></div><div><dt>Max power</dt><dd>${c.tdp ? c.tdp + ' W' : 'varies by system'}</dd></div>
      ${gpu ? `<div><dt>Fits an LLM up to</dt><dd>about ${Math.floor(c.vram / 0.6)}B at 4-bit</dd></div>` : ''}</dl>
      <p class="note" style="margin:6px 0 0">${esc(c.use)}</p>`;
    list(); price(); if (seen) show3d();
  }
  let seen = false;
  const vio = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { vio.disconnect(); seen = true; show3d(); } }, { rootMargin: '200px' });
  vio.observe($('#cView'));
  function cfg() {
    const c = byC[sel], qty = +$('#cQty').value || 1, size = SIZES.find(z => z.id === $('#cSize').value) || SIZES[0], hours = Math.floor(+$('#cHours').value);
    const perHour = (c.rate + size.add) * qty;
    return { c, qty, size, hours, perHour, total: hours > 0 ? perHour * hours : 0, region: $('#cRegion').value, img: $('#cImg').value, name: $('#cName').value.trim() };
  }
  function price() {
    const k = cfg();
    $('#cPrice').innerHTML = `<div class="cprow"><span>${esc(k.c.n)} × ${k.qty}</span><b>${fmt(k.c.rate * k.qty)} tokens/hr</b></div>
      <div class="cprow"><span>Server size × ${k.qty}</span><b>${fmt(k.size.add * k.qty)} tokens/hr</b></div>
      <div class="cprow tot"><span>Estimated price</span><b>${fmt(k.perHour)} <small>tokens/hour</small></b></div>
      <div class="cprow tot"><span>For ${k.hours > 0 ? fmt(k.hours) : '?'} hours</span><b>${k.hours > 0 ? fmt(k.total) : '—'} <small>tokens</small></b></div>
      ${wBal === null ? '' : `<div class="cprow"><span>Your token balance</span><b>${fmt(wBal)} tokens${k.perHour > 0 ? ` · about ${fmt(Math.floor(wBal / k.perHour))} hours` : ''}</b></div>`}
      <p class="note" style="margin:4px 0 0">Example rates. The team confirms the final price and availability.</p>`;
  }
  let wBal = typeof window.apnamaBalance === 'number' ? window.apnamaBalance : null;
  document.addEventListener('apnama-balance', e => { wBal = typeof e.detail === 'number' ? e.detail : null; if (byC[sel]) price(); });
  function validate() {
    const k = cfg(), e = $('#cEmail').value.trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{1,38}[A-Za-z0-9]$/.test(k.name)) return ['#cName', 'Give the server a name of 3 to 40 letters, numbers or hyphens, for example llm-finetune-01.'];
    if (!(k.hours >= 1 && k.hours <= 8760)) return ['#cHours', 'Hours of use must be between 1 and 8,760.'];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return ['#cEmail', 'Please add a valid email so the team can reply.'];
    return null;
  }
  function summary(k) {
    return `Server request for ApNamaCroSasS\n\nName: ${k.name}\nHardware: ${k.c.n} × ${k.qty}\nServer size: ${k.size.n}\nRegion: ${k.region}\nOperating system: ${k.img}\nHours: ${k.hours}\nEstimated price: ${k.perHour} tokens per hour, ${k.total} tokens in total (example rates)\nReply to: ${$('#cEmail').value.trim()}`;
  }
  $('#cForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const bad = validate(); $('#cErr').className = 'msg bad';
    if (bad) { $('#cErr').textContent = bad[1]; $(bad[0]).focus(); return; }
    $('#cErr').textContent = '';
    const k = cfg(), body = summary(k);
    $('#cDone').innerHTML = `<div class="warnbox"><b>Your request is ready, but nothing has been sent yet.</b> This page cannot send messages or take payments by itself. Send it to the team with one of these:</div>
      <pre class="csum">${esc(body)}</pre>
      <div class="row"><a class="btn pri" href="mailto:${EMAIL}?subject=${encodeURIComponent('Server request: ' + k.c.n + ' × ' + k.qty)}&body=${encodeURIComponent(body)}">Email the request</a>
      <a class="btn" href="https://ig.me/m/${IG}" target="_blank" rel="noopener">Message @${IG} on Instagram</a>
      <button type="button" data-copy="${esc(body)}">Copy the request</button><button type="button" id="cEdit">Edit</button></div>
      <p class="note">If the email button does nothing here, write to ${EMAIL} and paste the copied request.</p>`;
    $('#cForm').hidden = true; $('#cDone').hidden = false; $('#cDone').scrollIntoView({ block: 'nearest' });
  });
  $('#cDone').addEventListener('click', e => { if (e.target.id === 'cEdit') { $('#cDone').hidden = true; $('#cForm').hidden = false; } });

  // Saved servers and compare (kept in this browser only).
  function renderSaved() {
    const sv = store.get('cloud-saved', []).filter(s => byC[s.id]);
    $('#cSaved').innerHTML = sv.length ? sv.map((s, i) => `<li><span><b>${esc(s.name || 'unnamed')}</b><small>${esc(byC[s.id].n)} × ${s.qty} · ${fmt(s.perHour)} tokens/hr · ${esc(s.region)}</small></span><span class="row" style="gap:6px"><button type="button" data-cload="${i}">Load</button><button type="button" data-cdel="${i}" aria-label="Delete ${esc(s.name || 'server')}">Delete</button></span></li>`).join('') : '<li class="note">Nothing saved yet. Configure a server and press Save to my list. It stays in this browser.</li>';
  }
  $('#cSave').addEventListener('click', () => {
    const k = cfg(), sv = store.get('cloud-saved', []);
    sv.unshift({ id: k.c.id, qty: k.qty, size: k.size.id, hours: k.hours, region: k.region, img: k.img, name: k.name, perHour: k.perHour });
    store.set('cloud-saved', sv.slice(0, 12)); renderSaved();
    $('#cErr').className = 'msg ok'; $('#cErr').textContent = 'Saved in this browser under My saved servers.';
  });
  $('#cSaved').addEventListener('click', e => {
    const sv = store.get('cloud-saved', []), l = e.target.closest('[data-cload]'), d = e.target.closest('[data-cdel]');
    if (l) { const s = sv[+l.dataset.cload]; select(s.id); $('#cQty').value = s.qty; $('#cSize').value = s.size; $('#cHours').value = s.hours; $('#cRegion').value = s.region; $('#cImg').value = s.img; $('#cName').value = s.name; price(); $('#cForm').hidden = false; $('#cDone').hidden = true; $('#cName').scrollIntoView({ block: 'center' }); }
    if (d) { sv.splice(+d.dataset.cdel, 1); store.set('cloud-saved', sv); renderSaved(); }
  });
  function renderCmp() {
    store.set('cloud-cmp', cmp);
    $('#cCmpBox').hidden = !cmp.length;
    if (!cmp.length) return;
    const cs = cmp.map(id => byC[id]);
    const row = (h, f) => `<tr><th scope="row">${h}</th>${cs.map(c => `<td>${f(c)}</td>`).join('')}</tr>`;
    $('#cCmpTable').innerHTML = `<table class="gtable"><thead><tr><th scope="col">Spec</th>${cs.map(c => `<th scope="col">${esc(c.n)} <button type="button" class="link" data-cun="${c.id}" aria-label="Remove ${esc(c.n)} from compare">✕</button></th>`).join('')}</tr></thead><tbody>
      ${row('Category', c => esc(CATS[catOf(c)].n))}${row('Type', c => c.kind.toUpperCase())}${row('Memory or cores', c => esc(memOf(c)))}${row('Bandwidth', c => esc(c.bw || '—'))}
      ${row('Architecture', c => esc(c.arch))}${row('Launched', c => c.year)}${row('Max power', c => c.tdp ? c.tdp + ' W' : 'varies')}${row('Tokens per hour', c => '<b>' + fmt(c.rate) + '</b>')}</tbody></table>`;
  }
  $('#cCmp').addEventListener('click', () => {
    if (!cmp.includes(sel)) { cmp.push(sel); if (cmp.length > 4) cmp.shift(); }
    renderCmp(); $('#cCmpBox').scrollIntoView({ block: 'nearest' });
  });
  $('#cCmpBox').addEventListener('click', e => { const u = e.target.closest('[data-cun]'); if (u) { cmp = cmp.filter(x => x !== u.dataset.cun); renderCmp(); } if (e.target.id === 'cCmpClear') { cmp = []; renderCmp(); } });

  $('#cFilt').addEventListener('click', e => { const b = e.target.closest('[data-cf]'); if (!b) return; cf = b.dataset.cf; $$('#cFilt [data-cf]').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
  $('#cQ').addEventListener('input', list); $('#cSort').addEventListener('change', list);
  $('#cItems').addEventListener('click', e => { const b = e.target.closest('[data-csel]'); if (b) select(b.dataset.csel); });
  ['#cQty', '#cSize', '#cHours'].forEach(s => $(s).addEventListener('input', price));
  $('#cOpen').addEventListener('click', e => { if (!viewer) return; const on = !viewer.open; viewer.setOpen(on); e.currentTarget.setAttribute('aria-pressed', on); });
  // Design video for the selected chip.
  const CH = ['Design', 'Silicon wafer', 'Packaging', 'Assembly', 'Testing'];
  let cvNarrate = true;
  function chapterText(i) {
    const c = byC[sel], gpu = c.kind === 'gpu';
    const hbm = gpu && /HBM/.test(c.mem), stacks = c.vram >= 192 ? 8 : 6;
    const chiplets = c.form === 'cpu' && c.cores >= 64 && /Zen/.test(c.arch);
    return [
      `${c.n}. Step 1, design. Engineers draw the chip in software: ${gpu ? 'thousands of small compute cores grouped into blocks' : c.cores + ' CPU cores'}, a large shared cache, and the memory controllers around the edge. Every circuit is checked in simulation for months before anything is made.`,
      `Step 2, the silicon wafer. The design is printed onto a 300 millimetre silicon wafer with light, layer by layer, in about a thousand steps over roughly three months. Then the wafer is cut and the good chips are picked out.`,
      gpu ? (hbm ? `Step 3, packaging. The chip is placed beside ${stacks} stacks of ${c.mem} memory on one package, ${c.vram} gigabytes in total, linked at ${c.bw}.` : `Step 3, packaging. The chip is mounted on the circuit board and surrounded by ${c.mem} memory chips, ${c.vram} gigabytes in total.`)
        : (chiplets ? `Step 3, packaging. Several small compute chiplets and one input-output die are joined on a single package to give ${c.cores} cores.` : `Step 3, packaging. The silicon die is mounted on a package with hundreds of gold contacts underneath.`),
      c.form === 'cpu' ? `Step 4, assembly. A metal heat spreader is sealed on top of the silicon. In a server the chip sits in a socket under a large cooler.`
        : c.form === 'fans' ? `Step 4, assembly. A cooler with fans and a metal backplate is fitted over the chip and memory.`
        : c.form === 'pcie' ? `Step 4, assembly. A metal shroud with cooling fins covers the card; the server's fans blow air through it.`
        : `Step 4, assembly. A large heatsink or cold plate is fitted. In a server the module plugs into a board with other accelerators.`,
      `Step 5, testing. Every part is tested at full power${c.tdp ? ', up to ' + c.tdp + ' watts' : ''}, then installed in an ApNamaCroSasS server rack, ready for you to rent.`
    ][i];
  }
  const cvCtl = {
    chapter(i) { const t = chapterText(i); $('#cvCap').textContent = t; $$('#cvCh button').forEach((b, j) => b.setAttribute('aria-current', j === i ? 'step' : 'false')); if (cvNarrate && viewer.video.playing) voice.speak(t, 'en'); },
    time(t, len) { $('#cvSeek').value = t.toFixed(1); $('#cvTime').textContent = `${mmss(t)} / ${mmss(len)}`; },
    end() { $('#cvPlay').textContent = '↻'; $('#cvPlay').setAttribute('aria-label', 'Replay'); }
  };
  function closeVid(silent) { if (!viewer || !viewer.video.on) { $('#cVid').hidden = true; return; } viewer.video.stop(); $('#cVid').hidden = true; if (!silent) voice.stop(); else voice.stop(); }
  $('#cvCh').innerHTML = CH.map((n, i) => `<button type="button" data-cvch="${i}">${i + 1}. ${n}</button>`).join('');
  $('#cPlay').addEventListener('click', async () => {
    if (!viewer) { seen = true; await show3d(); } if (!viewer) return;
    $('#cVid').hidden = false; $('#cvPlay').textContent = '❚❚'; $('#cvPlay').setAttribute('aria-label', 'Pause');
    viewer.video.play(cvCtl);
  });
  $('#cvPlay').addEventListener('click', () => {
    if (viewer.video.playing) { viewer.video.pause(); voice.stop(); $('#cvPlay').textContent = '▶'; $('#cvPlay').setAttribute('aria-label', 'Play'); }
    else { viewer.video.play(cvCtl); $('#cvPlay').textContent = '❚❚'; $('#cvPlay').setAttribute('aria-label', 'Pause'); }
  });
  $('#cvSeek').addEventListener('input', e => { viewer.video.pause(); voice.stop(); $('#cvPlay').textContent = '▶'; viewer.video.seek(+e.target.value); });
  $('#cvCh').addEventListener('click', e => { const b = e.target.closest('[data-cvch]'); if (!b) return; viewer.video.play(cvCtl); viewer.video.seek(viewer.video.chapters[+b.dataset.cvch]); $('#cvPlay').textContent = '❚❚'; });
  $('#cvVoice').addEventListener('click', e => { cvNarrate = !cvNarrate; e.currentTarget.setAttribute('aria-pressed', cvNarrate); if (!cvNarrate) voice.stop(); });
  $('#cvClose').addEventListener('click', () => closeVid());
  select(sel); renderSaved(); renderCmp();
})().catch(err => { const l = $('#cLoad'); if (l) { l.hidden = false; l.textContent = 'The server console could not load: ' + err.message; } });
