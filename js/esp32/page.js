// Puts the page together: chooses a project, runs its program in the simulated board and shows what the pins do.
import { $, $$, el, tabs, tell, whileSeen, again } from '../kit.js';
import { Sound } from '../circuit/sound.js';
import { say, book, hush } from '../say.js';
import { COURSE, load } from './projects.js';
import { Rig } from './rig.js';
import { Stage } from './stage.js';
import { editor } from './code.js';
import { course, mine, keep } from './course.js';
import { see, wiring, tasks, real, card, cardOf, sign, fill } from './panels.js';
import { SAY } from './voice.js';
import { EXTRA } from './extra.js';

const box = $('#stage'), state = $('#state'), serial = $('#serial'), around = $('#around'), runButton = $('#run'), note = $('#note'), lineBox = $('#line'), cardBox = $('#card'), sound = new Sound();
let p = null, rig = null, redraw = [], picked = null, slow = false, beat = 0, shown = '', sliders = [], turn = 0, extra = null; sound.on = !!mine.sound;

// ---------- the program ----------
const code = editor($('#code'), { change: text => { if (text === p.code) delete mine.code[p.n]; else mine.code[p.n] = text; keep(); $('#back').disabled = text === p.code; }, run: () => run() });
// the message stands below the Run button and, for the phone, once more below the program
function trouble(e, word) { const near = $('#codenote'); note.hidden = !e; near.hidden = !e?.line; code.error(e?.line ?? 0); if (!e) return; note.className = 'es-note bad'; for (const n of [note, near]) n.replaceChildren(sign('no'), el('span', {}, `${word}${e.line ? ` in line ${e.line}` : ''}: ${e.text}`)); tell(note.textContent); }
function run() {
  hush(); sound.wake(); const r = rig.load(code.get()); if (!r.ok) { stop(); trouble(r.error, 'The program has a mistake'); choose('code'); return false; }
  trouble(null); rig.start(); shown = null; mine.ran[p.n] = 1; keep(); buttons(); return true;
}
function stop() { rig.stop(); sound.quiet(); code.mark(0); buttons(); }
function buttons() { const on = rig.running; runButton.textContent = on ? 'Stop' : 'Run the program'; runButton.classList.toggle('pri', !on); $('#again').disabled = !on; box.classList.toggle('runs', on); if (!on) lineBox.textContent = rig.error ? 'The program stopped with an error.' : 'The program is not running.'; }
const NUM = name => new RegExp(`(\\bconst\\s+[\\w ]+?\\b${name}\\s*=\\s*)(-?[\\d.]+)`);
// A slider for a number in the program: it changes the text of the program and starts it again
function knob(name) {
  const k = p.knobs[name], now = () => Number(NUM(name).exec(code.get())?.[2] ?? k.min), out = el('output', {}, `${now()} ${k.unit}`), input = el('input', { type: 'range', min: k.min, max: k.max, step: k.step, value: now(), 'aria-label': `${k.label}, in the program: ${name}` }); let wait = 0; fill(input);
  input.addEventListener('input', () => { fill(input); out.textContent = `${input.value} ${k.unit}`; const text = code.get().replace(NUM(name), (_, a) => a + input.value); code.set(text); mine.code[p.n] = text; if (text === p.code) delete mine.code[p.n]; $('#back').disabled = text === p.code; clearTimeout(wait); wait = setTimeout(() => { keep(); if (rig.running) run(); else rig.load(text); }, 260); for (const f of sliders) f(input); });
  sliders.push(from => { if (from !== input) { input.value = now(); fill(input); out.textContent = `${now()} ${k.unit}`; } });
  return el('label.es-knob', {}, el('span', {}, k.label), out, input, el('code', {}, name));
}

// ---------- the surroundings ----------
const refresh = [];
function set(id, v) { rig.set(id, v); for (const f of refresh) f(); }
// a very short tap is held for a moment, so that a program that looks only now and then still sees it
const pressed = {}; function hold(id, on) { clearTimeout(pressed[id]?.wait); if (on) { sound.wake(); pressed[id] = { at: performance.now() }; set(id, 1); return; } const left = 140 - (performance.now() - (pressed[id]?.at ?? 0)), r = rig; if (left > 0) pressed[id].wait = setTimeout(() => { if (rig === r) set(id, 0); }, left); else set(id, 0); }
function act(id) { const c = p.controls.find(k => k.id === id); if (!c) return; sound.wake(); if (c.kind === 'switch') set(id, rig.world[id] ? 0 : 1); else if (c.kind === 'choice') set(id, (rig.world[id] + 1) % c.options.length); else if (c.kind === 'push') { hold(id, 1); hold(id, 0); } }
// calls show() now and each time the value of this control has changed, also when the world changes it by itself
const watch = (id, show) => { let old; const look = () => { const v = rig.world[id]; if (v !== old) { old = v; show(v); } }; refresh.push(look); look(); };
function control(c) {
  if (c.kind === 'push') {
    const b = el('button.es-push', { type: 'button' }, c.label), down = () => { hold(c.id, 1); }, up = () => { if (rig.world[c.id]) hold(c.id, 0); }; let real = false;
    b.addEventListener('pointerdown', e => { real = true; b.setPointerCapture?.(e.pointerId); down(); }); for (const t of ['pointerup', 'pointercancel', 'blur']) b.addEventListener(t, up);
    b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { real = true; e.preventDefault(); down(); } }); b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); }); b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', () => { if (!real) act(c.id); real = false; }); watch(c.id, v => b.classList.toggle('on', !!v)); return b;
  }
  if (c.kind === 'switch') { const b = el('button.es-switch', { type: 'button', onclick: () => act(c.id) }); watch(c.id, v => { b.replaceChildren(el('span', {}, `${c.label}: ${c.states[v]}`), el('b', {}, c.act[v])); b.classList.toggle('on', !!v); }); return b; }
  if (c.kind === 'choice') { const all = c.options.map((o, i) => el('button', { type: 'button', onclick: () => { sound.wake(); set(c.id, i); } }, o)); watch(c.id, v => all.forEach((b, i) => b.setAttribute('aria-pressed', String(v === i)))); return el('div.es-choice', { role: 'group', 'aria-label': c.label }, el('span', {}, c.label), all); }
  const out = el('output', {}), input = el('input', { type: 'range', min: c.min, max: c.max, step: c.step, 'aria-label': c.label }); watch(c.id, v => { if (document.activeElement !== input || Math.abs(input.value - v) > c.step) input.value = v; fill(input); out.textContent = c.say ? c.say(v) : `${+Number(v).toFixed(c.step < 1 ? 1 : 0)} ${c.unit}`; });
  input.addEventListener('input', () => { fill(input); set(c.id, +input.value); }); return el('label.es-slide', {}, el('span', {}, c.label), out, input, c.ends && el('small', {}, el('span', {}, c.ends[0]), el('span', {}, c.ends[1])));
}

// controls with the same row stand side by side, like the keys of a piano
function rows(list) { const made = new Map(), out = []; for (const c of list) { const n = control(c); if (!c.row) { out.push(n); continue; } if (!made.has(c.row)) { const r = el('div.es-row', { role: 'group', 'aria-label': c.row }); made.set(c.row, r); out.push(r); } made.get(c.row).append(n); } return out; }
const typed = (e, on) => { const c = mine.keys && p?.controls.find(k => k.key === e.key); if (!c || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select')) return; hold(c.id, on); };
document.addEventListener('keydown', e => typed(e, 1)); document.addEventListener('keyup', e => typed(e, 0));

// ---------- the picture ----------
const wide = () => box.clientWidth > 640, stage = new Stage(box, { pick, act, hold, slide: (id, v) => { const c = p.controls.find(k => k.id === id); set(id, Math.round(v / c.step) * c.step); } });
function pick(id) {
  picked = id === picked ? null : id; cardBox.hidden = !picked; if (!picked) { stage.focus(null); return; }
  cardBox.replaceChildren(...card(p, picked, { knob, close: () => { const back = $(`.es-dot[data-part="${picked}"]`); pick(null); back?.focus(); } }).filter(Boolean)); cardBox.scrollTop = 0; const r = cardBox.getBoundingClientRect(); stage.focus(picked, wide() ? [14, r.width + 26, 14, 14] : [14, 14, r.height + 14, 14]);
}
for (const b of $$('[data-view]')) b.addEventListener('click', () => ({ left: () => stage.turn(-90), right: () => stage.turn(90), near: () => stage.zoom(1.3), far: () => stage.zoom(1 / 1.3), whole: () => { if (picked) pick(null); stage.whole(); } })[b.dataset.view]());
again(() => { stage.dirty = true; redraw.forEach(f => f()); });

// ---------- tasks ----------
const list = $('#tasks');
function showTasks() { list.replaceChildren(...tasks(p, mine.done[p.n] ?? [])); }
function checkTasks() {
  const done = mine.done[p.n] ??= []; let news = false; p.tasks.forEach((t, i) => { if (done[i]) return; let ok = false; try { ok = t.done(rig); } catch { ok = false; } if (ok) { done[i] = 1; news = true; } });
  if (!news) return; (mine.of ??= {})[p.n] = p.tasks.length; keep(); showTasks(); bar.ticks($('#count')); const all = done.filter(Boolean).length === p.tasks.length, text = all ? 'All tasks of this project are done.' : 'Task done.'; cheer(text); if (all) window.apnamaProgress?.challenge(`esp32-${p.n}`);
}
let cheerEnd = 0; function cheer(text) { const c = $('#cheer'); c.replaceChildren(sign('yes'), el('span', {}, text)); c.hidden = false; tell(text); clearTimeout(cheerEnd); cheerEnd = setTimeout(() => { c.hidden = true; }, 4200); }

// ---------- choosing a project ----------
const choose = tabs($('#tabs'), name => { for (const n of $$('.es-page')) n.hidden = n.id !== `page-${name}`; mine.tab = name; }), bar = course($('#course'), n => open(n, true));
async function open(n, jump) {
  if (!COURSE.some(c => c[0] === n)) n = 1; const my = ++turn; let next; try { next = await load(n); } catch { if (my === turn) trouble({ text: 'Check your connection and try again.' }, 'This project could not be loaded'); return; } if (my !== turn) return;
  hush(); rig?.stop(); sound.quiet(); clearTimeout(cheerEnd); $('#cheer').hidden = true; p = next; picked = null; cardBox.hidden = true; sliders = []; refresh.length = 0; const [, name, goal] = COURSE.find(c => c[0] === n); mine.last = n; keep();
  $('#no').textContent = n; $('#name').textContent = name; $('#goal').textContent = goal; $('#listen').hidden = !SAY[n]; box.querySelector('canvas').setAttribute('aria-label', `Drawing of project ${n}: ${goal} The parts are listed as buttons on the picture.`);
  rig = new Rig(p); const text = mine.code[n] ?? p.code; code.set(text); rig.load(text); $('#back').disabled = text === p.code; const names = Object.fromEntries(Object.keys(p.cards).map(id => [id, cardOf(p, id).name])); stage.show(p, rig, names);
  $('#legend').replaceChildren(...stage.dots.map((d, i) => el('button', { type: 'button', onclick: () => pick(d.dataset.part) }, el('b', {}, String(i + 1)), names[d.dataset.part])));
  around.replaceChildren(...rows(p.controls), ...Object.keys(p.knobs ?? {}).map(knob)); $('#aroundbox').hidden = !around.childElementCount; extra = p.extra ? EXTRA[p.extra](rig, { set, p }) : null; $('#extra').replaceChildren(...(extra?.nodes ?? []));
  const w = wiring(p, id => { pick(id); box.scrollIntoView({ block: 'nearest' }); }); redraw = w.redraw; $('#page-see').replaceChildren(...see(p)); $('#page-wire').replaceChildren(...w.nodes); $('#page-real').replaceChildren(...real(p, el('button.es-small', { type: 'button', onclick: e => copy(e.currentTarget) }, 'Copy the program'))); showTasks(); trouble(null); shown = ''; serial.textContent = ''; buttons(); bar.show(n); bar.ticks($('#count'));
  const at = COURSE.findIndex(c => c[0] === n); for (const [id, k, word] of [['#prev', at - 1, 'Previous'], ['#next', at + 1, 'Next']]) { const b = $(id), c = COURSE[k]; b.hidden = !c; if (c) { b.dataset.n = c[0]; b.textContent = `${word}: ${c[1]}`; } }
  if (jump) { history.replaceState(null, '', `#project-${n}`); const top = $('#work').getBoundingClientRect().top; if (top < 60 || top > innerHeight * 0.6) $('#work').scrollIntoView({ block: 'start' }); tell(`Project ${n}: ${name}`); }
}
async function copy(b) { try { await navigator.clipboard.writeText(code.get()); b.textContent = 'Copied'; } catch { choose('code'); $('.es-area').select(); b.textContent = 'Press Ctrl and C'; } setTimeout(() => { b.textContent = 'Copy the program'; }, 2200); }

runButton.addEventListener('click', () => (rig.running ? stop() : run())); $('#again').addEventListener('click', run); $('#runcode').addEventListener('click', () => { if (run()) box.scrollIntoView({ block: 'nearest' }); });
$('#back').addEventListener('click', () => { code.set(p.code); delete mine.code[p.n]; keep(); $('#back').disabled = true; rig.load(p.code); trouble(null); for (const f of sliders) f(null); if (rig.running) run(); });
const speed = $('#speed'); speed.addEventListener('click', () => { slow = !slow; speed.setAttribute('aria-pressed', String(slow)); if (slow) choose('code'); });
const loud = $('#sound'), showSound = () => { loud.textContent = sound.on ? 'Sound on' : 'Sound off'; loud.setAttribute('aria-pressed', String(sound.on)); }; loud.addEventListener('click', () => { sound.on = !sound.on; mine.sound = sound.on; keep(); if (sound.on) sound.wake(); else sound.quiet(); showSound(); }); showSound();
// the recordings are loaded with the first press, so nobody pays for them who only reads
$('#listen').addEventListener('click', e => { book('esp32', 'en'); say(SAY[p.n], e.currentTarget, 'en'); }); for (const id of ['#prev', '#next']) $(id).addEventListener('click', e => open(+e.currentTarget.dataset.n, true));
for (const a of $$('a[data-open]')) a.addEventListener('click', e => { e.preventDefault(); open(+a.dataset.open, true); });
const keys = $('#keys'); keys.checked = mine.keys; keys.addEventListener('change', () => { mine.keys = keys.checked; keep(); });
document.addEventListener('keydown', e => { if (!mine.keys || !p || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return; const k = e.key.toLowerCase(), f = { r: () => (rig.running ? stop() : run()), n: () => $('#next').hidden || $('#next').click(), p: () => $('#prev').hidden || $('#prev').click(), t: () => stage.turn(90) }[k]; if (f) { e.preventDefault(); f(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && picked) pick(null); }); addEventListener('hashchange', () => { const n = +(/^#project-(\d+)$/.exec(location.hash)?.[1] ?? 0); if (n && n !== p?.n) open(n, true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) sound.quiet(); });

// ---------- the course of time ----------
whileSeen(box, (t, dt) => {
  if (!p) return; const was = rig.running; if (was) { if (slow) rig.crawl(dt * 1000); else rig.run(dt * 1000); }
  stage.frame(t, dt); if (was) sound.play(rig.io.hz.map((hz, pin) => [pin, hz ? { hz, loud: 1 } : null])); if (was && !rig.running) { if (rig.error) trouble(rig.error, 'The program stopped'); buttons(); }
  if ((beat += dt) < (slow ? 0.05 : 0.12)) return; beat = 0; const [text, mood] = p.state(rig.world, rig); if (state.textContent !== text) state.textContent = text; state.dataset.mood = mood;
  if (rig.serial !== shown) { shown = rig.serial; const low = serial.scrollHeight - serial.scrollTop - serial.clientHeight < 30; serial.textContent = shown.split('\n').slice(-160).join('\n'); if (low) serial.scrollTop = serial.scrollHeight; }
  if (rig.running) { const n = rig.off || rig.asleep ? 0 : rig.m.line; code.mark(n, slow); lineBox.textContent = n ? `Line ${n}: ${(rig.source.split('\n')[n - 1] ?? '').trim().replace(/\s*\/\/.*$/, '')}` : rig.asleep ? 'The board sleeps.' : 'The board has no current.'; checkTasks(); const hint = rig.m?.notes[0]; if (hint && note.hidden) { note.className = 'es-note'; note.replaceChildren(sign('care'), el('span', {}, `Line ${hint.line}: ${hint.text}`)); note.hidden = false; } }
  for (const f of refresh) f(); extra?.live?.();
});
choose(['see', 'wire', 'code', 'task', 'real'].includes(mine.tab) ? mine.tab : 'see'); open(+(/^#project-(\d+)$/.exec(location.hash)?.[1] ?? mine.last ?? 1), false);
