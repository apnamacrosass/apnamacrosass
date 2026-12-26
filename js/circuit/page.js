// The circuit simulator: one object (app) knows the circuit, what is chosen and whether it runs. The other files do the work.
import { $, $$, el, again, still, tell } from '../kit.js';
import { GROUPS, LIST, PARTS, boxOf, fresh, short } from './parts.js';
import { Doc, SPEEDS } from './doc.js';
import { Sim } from './sim.js';
import { layAll } from './route.js';
import { SKINS, sheet, stamp, tint } from './draw.js';
import { View } from './view.js';
import { hands } from './hand.js';
import { panel } from './panel.js';
import { editor } from './code.js';
import { Scope } from './scope.js';
import { Sound } from './sound.js';
import { examine } from './check.js';
import { EXAMPLES, saved } from './examples.js';
import { showValue } from './solver.js';
import * as files from './files.js';

const bench = $('#bench'), stage = $('#stage'), canvas = $('#board'), note = $('#note'), go = $('#go'), clock = $('#clock'), speed = $('#speed'), mute = $('#mute'), pace = $('#pace'), legend = $('#legend'), found = $('#found'), diary = $('#diary');
const doc = new Doc(), desk = matchMedia('(min-width: 1000px)'), theme = () => document.documentElement.dataset.bg ?? 'dark';
const app = { doc, sim: null, skin: theme(), bench: '#000', picked: new Set(), wire: null, marks: null, aim: null, draft: null, tool: null, box: null, cross: null, ink: 'copper', touch: matchMedia('(pointer: coarse)').matches, tell, wide: () => desk.matches, get example() { return EXAMPLES.find(e => e.name === doc.name); } };
const view = app.view = new View(canvas, app), scope = new Scope(app, $('#p-scope')), sound = new Sound(), side = panel(app, $('#p-part'), $('#hold')), code = editor(app, $('#p-code')); app.scope = scope; let clip = null, log = [];
app.trace = (c, id, x, y, w, h) => scope.trace(c, id, x, y, w, h, view.k * view.ratio);

// ---- short messages over the board ----
let quiet = 0;
app.hush = () => { const hint = !note.hidden && note.dataset.kind === 'hint'; note.hidden = true; clearTimeout(quiet); if (hint) room(); if (app.marks) { app.marks = null; view.draw(); } };
app.say = (text, action, run, kind = action === 'Cancel' ? 'tool' : '') => { clearTimeout(quiet); note.dataset.kind = kind; note.replaceChildren(el('span', {}, text), action ? el('button', { type: 'button', onclick: run ?? (() => { app.stopTool(); app.stopDraft(); app.hush(); }) }, action) : el('button.x', { type: 'button', 'aria-label': 'Close this message', onclick: app.hush }, '×')); note.hidden = false; if (!action && kind !== 'bad') quiet = setTimeout(app.hush, 5000 + text.length * 55); };

// ---- what is chosen ----
app.pick = ids => { app.picked = new Set(ids); app.wire = null; side.show(); if (scope.canvas) scope.show(); if (!desk.matches && !app.picked.size) room(); view.draw(); };
app.pickWire = id => { app.picked = new Set(); app.wire = id; side.show(); if (desk.matches) app.open('part'); view.draw(); };
app.tapped = (p, was) => { if (desk.matches || was) app.open('part'); else room(); view.reach(p.x, p.y); };
app.stopTool = () => { if (app.tool) { app.tool = null; for (const t of $$('.tile[aria-pressed=true]')) t.setAttribute('aria-pressed', 'false'); view.draw(); } };
app.stopDraft = () => { if (app.draft) { app.draft = null; app.aim = null; view.draw(); } };

// ---- after every change: draw anew, remember it for Undo, keep it on this device ----
let wait = 0, pause = 0;
const keep = () => { clearTimeout(wait); wait = setTimeout(() => files.keep(doc), 400); };
function renew(kind) {
  for (const id of app.picked) if (!doc.parts.has(id)) app.picked.delete(id); if (app.wire && !doc.wires.has(app.wire)) app.wire = null; if (kind !== 'value' && app.sim) app.sim.dirty = true; if (kind === 'name' || kind === 'all') view.stale(); view.changed(); side.show(true); scope.show(); code.board();
  $('#undo').disabled = doc.at < 1; $('#redo').disabled = doc.at >= doc.log.length - 1; mute.hidden = ![...doc.parts.values()].some(p => p.t === 'buz'); const n = [...doc.parts.values()].filter(p => p.t !== 'dot'); $('#facts').textContent = `${doc.name || 'The circuit'}: ${n.length ? n.map(p => view.about(p)).join('; ') : 'no parts yet'}. ${doc.wires.size} wires.`; keep();
}
app.changed = kind => { doc.mark(); renew(kind); };
app.shifted = () => { view.solder = view.hush = null; view.grow(); view.draw(); };
app.nudged = () => { doc.settle(app.picked); app.shifted(); clearTimeout(pause); pause = setTimeout(() => app.changed('parts'), 450); };
app.value = (p, k, x) => { p.v[k] = x; app.sim?.refresh(p); app.changed('value'); };
app.slid = p => { app.sim?.refresh(p); view.hush = null; view.edits++; view.draw(); keep(); };
app.flip = p => { p.v.on = !p.v.on; app.sim?.refresh(p); side.show(true); view.draw(); keep(); tell(`${p.id} ${p.v.on ? 'closed' : 'open'}`); };
let typing = 0; app.typed = () => { clearTimeout(typing); typing = setTimeout(() => { doc.before(); keep(); }, 400); };
const travel = step => { app.stopTool(); app.stopDraft(); const what = doc.go(step); if (!what) return; if (what === 'all') whole(); else renew('all'); tell(step < 0 ? 'Taken back' : 'Done again'); };
app.undo = () => travel(-1); app.redo = () => travel(1);

// ---- buttons for the chosen parts ----
app.turn = () => { if (app.tool) { app.tool.r = (app.tool.r + 1) % 4; view.draw(); } else if (app.picked.size) { doc.turn(app.picked, 'turn'); app.changed('parts'); } };
app.mirror = () => { if (app.tool) { if (!PARTS[app.tool.t].rigid) app.tool.m ^= 1; view.draw(); } else if (app.picked.size) { doc.turn(app.picked, 'mirror'); app.changed('parts'); } };
app.swap = id => { doc.swap(id); app.changed('parts'); };
app.relay = id => { layAll(doc, new Set([id])); app.changed('wires'); };
app.erase = () => { if (!app.wire && !app.picked.size) return; const n = app.picked.size; doc.remove(app.picked, new Set(app.wire ? [app.wire] : [])); app.picked = new Set(); app.wire = null; app.changed('parts'); tell(n ? `${n} ${n === 1 ? 'part' : 'parts'} deleted` : 'Wire deleted'); };
app.copy = () => { if (app.picked.size) { clip = doc.take(app.picked); tell('Copied'); } };
// A copy lands on the nearest free place
app.paste = () => {
  if (!clip?.parts.length) return; const size = l => l.map(boxOf).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]), b = size(clip.parts), w = b[2] - b[0], h = b[3] - b[1], there = [...doc.parts.values()].map(boxOf), free = (x, y) => !there.some(q => b[0] + x < q[2] + 1 && b[2] + x > q[0] - 1 && b[1] + y < q[3] + 1 && b[3] + y > q[1] - 1); let at = [3, 3];
  search: for (let n = 1; n < 40; n++) for (const [x, y] of [[0, h + 1 + n], [w + 1 + n, 0], [0, -h - 1 - n], [-w - 1 - n, 0], [w + 1 + n, h + 1 + n]]) if (free(Math.round(x), Math.round(y))) { at = [Math.round(x), Math.round(y)]; break search; }
  const ids = doc.put(clip, ...at); if (!ids.size) { app.say('There is already an Arduino on the board. One is enough for one program.'); return; } doc.settle(ids); app.pick(ids); app.changed('parts'); const p = doc.parts.get([...ids][0]); view.reach(p.x, p.y); tell('Copy placed');
};
app.double = () => { app.copy(); app.paste(); };

// ---- start and stop ----
let last = 0, told = 0, seen = true, lag = 1, born = 0, jerk = 0; const time = t => doc.speed < 0.05 || t < 0 ? showValue(t, 's') : t < 60 ? `${t.toFixed(2)} s` : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')} min`;
function start() {
  app.stopTool(); app.stopDraft(); app.hush(); if (!doc.parts.size) { app.say('The board is empty. Take a part from the list or open an example.'); return; }
  log = []; tale(); scope.reset(); code.clear(); code.error(null); const s = new Sim(doc, { say: heard, stop: broke, serial: code.serial, scope }), r = s.start(); if (!r.ok) { code.error(r.error); app.open('code'); app.say(`The program has a mistake in line ${r.error.line}, so nothing was started.`, null, null, 'bad'); return; }
  app.sim = s; sound.wake(); bench.classList.add('on'); go.textContent = 'Stop'; go.setAttribute('aria-pressed', 'true'); legend.hidden = false; lag = 1; last = told = born = performance.now(); requestAnimationFrame(loop); tell('Running');
}
function stop() { if (!app.sim) return; app.sim = null; sound.quiet(); bench.classList.remove('on'); go.textContent = 'Start'; go.setAttribute('aria-pressed', 'false'); pace.hidden = legend.hidden = true; view.moved.clear(); view.shown.clear(); view.draw(); side.show(true); scope.tick(); keep(); }
app.toggle = () => { if (app.sim) { stop(); tell('Stopped'); } else start(); };
function loop(now) {
  const s = app.sim; if (!s) return; requestAnimationFrame(loop); if (!seen) { last = now; sound.quiet(); return; } const gap = now - last, step = Math.min(0.05, Math.max(0, gap / 1000)); last = now; jerk += ((gap > 32 ? 1 : 0) - jerk) * 0.03; if (jerk > 0.75) { jerk = 0; view.soften(); } s.frame(step); if (app.sim !== s) return; view.paint(step); if (!mute.hidden) sound.play([...doc.parts.values()].filter(p => p.t === 'buz').map(p => [p.id, s.see(p.id)?.sound]));
  lag += (((s.slow ? s.pace / s.speed : 1) || 0) - lag) * 0.04; if (now - told < 110) return; told = now; clock.textContent = time(s.time); side.tick(); scope.tick(); range(s.top); const slow = s.time > 0 && now - born > 1500 && lag < 0.85; pace.hidden = !slow; if (slow) pace.textContent = `Much to calculate: runs at ${Math.max(1, Math.round(lag * 100))} % of the chosen speed`;
}
new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
let shown = ''; function range(top) { let low = 0; for (const w of doc.wires.values()) low = Math.min(low, app.sim.volt(w.a[0], w.a[1])); const most = Math.max(1, top), from = low < -0.3 ? -1 : 0, key = `${most.toPrecision(2)}${app.skin}${from}`; if (key === shown) return; shown = key; $('i', legend).style.background = `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map(f => tint((from + f * (1 - from)) * most, most)).join(', ')})`; const end = short(+most.toPrecision(2), 'V'); $('b', legend).textContent = end; $('span', legend).textContent = from ? `−${end}` : '0 V'; }

// ---- what happened while it ran ----
function heard(m) { log.push(m); if (log.length > 60) log.shift(); tale(); if (m.kind === 'note') return; if (bench.dataset.open !== 'check') app.say(m.text, null, null, m.kind); if (m.part) { app.marks = [m.part]; view.draw(); } }
function broke(f) { stop(); log.push({ kind: 'bad', ...f }); tale(); if (f.line) { code.error({ line: f.line, text: f.text.replace(/^The program stopped in line \d+: /, '') }); app.open('code'); } app.say(f.text, null, null, 'bad'); if (f.part) { app.marks = [f.part]; view.draw(); } }
const point = m => (m.parts ?? [m.part]).filter(id => doc.parts.has(id)), WORD = { bad: 'Mistake', warn: 'Look here', tip: 'Good to know', note: 'Hint', good: 'Fine' };
const row = m => { const ids = point(m); return el('li', { 'data-kind': m.kind }, el('p', {}, el('b', {}, `${WORD[m.kind]}: `), m.text), ids.length ? el('button', { type: 'button', onclick: () => { app.pick(ids); app.marks = ids; if (!desk.matches) app.open(''); const p = doc.parts.get(ids[0]); view.reach(p.x, p.y); view.draw(); } }, `Show ${ids[0]}`) : null); };
function tale() { const said = [...found.children].map(li => li.textContent), rest = log.filter(m => !said.some(s => s.includes(m.text))); diary.replaceChildren(...rest.map(row)); $('#ran').hidden = !rest.length; const n = log.filter(m => m.kind !== 'note').length; $('#mcount').textContent = n ? String(n) : ''; }
function check() { found.replaceChildren(...examine(doc).map(row)); tale(); }
$('#docheck').addEventListener('click', check);

// ---- panels: beside the board, or as sheets from below on a phone ----
app.open = name => { const now = bench.dataset.open; if (name === 'check' && now !== name) check(); bench.dataset.open = name; for (const b of $$('.dock button')) { const on = b.dataset.p === name; b.setAttribute('aria-expanded', String(on)); } for (const p of $$('.side > .pane')) p.hidden = p.id !== `p-${name}`; if (name === 'scope') scope.show(true); if (name === 'code') code.set(); if (name) $('.side').scrollTop = 0; room(); };
for (const b of $$('.dock button')) b.addEventListener('click', () => { const same = bench.dataset.open === b.dataset.p; app.open(same && !desk.matches ? '' : b.dataset.p); });
for (const b of $$('.shut')) b.addEventListener('click', () => { app.open(''); canvas.focus({ preventScroll: true }); });
// What covers the board is kept free when the whole circuit is shown
function room() { space(); if (!view.hands && view.w) view.fit(); }
function space() { const phone = !desk.matches, flat = phone && matchMedia('(max-height: 520px)').matches, panel = $(bench.dataset.open === 'parts' ? '.tray' : '.side'), open = phone && bench.dataset.open, cover = open && !flat ? panel.offsetHeight : 0, strip = $('#hold'), hold = phone && !strip.hidden, high = hold && !flat ? strip.offsetHeight : 0, beside = hold && flat ? strip.offsetWidth : 0, hint = !note.hidden && note.dataset.kind === 'hint' ? note.offsetHeight + 6 : 0; view.free = { top: (phone ? 60 : 12) + hint, right: 12 + Math.max(beside, open && flat ? panel.offsetWidth : 0), bottom: Math.max(phone ? 62 : 64, cover + 8, high ? high + 58 : 0), left: 12 }; bench.style.setProperty('--hold', `${high}px`); bench.style.setProperty('--beside', `${beside}px`); }
desk.addEventListener('change', () => { app.open(desk.matches ? 'part' : ''); side.show(true); });
new ResizeObserver(() => space()).observe($('#hold'));

// ---- the parts ----
function shelf() {
  const box = $('#shelf'), words = $('#find').value.trim().toLowerCase().split(/\s+/).filter(Boolean), fits = t => { const d = PARTS[t], text = `${d.name} ${d.find ?? ''} ${d.ref} ${t}`.toLowerCase(); return words.every(w => text.includes(w)); }; let n = 0;
  for (const g of box.children) { let any = false; for (const t of $$('.tile', g)) { const ok = fits(t.dataset.t); t.hidden = !ok; any ||= ok; n += ok; } g.hidden = !any; } $('#nopart').hidden = n > 0;
}
const paintTile = t => stamp($('canvas', t), t.dataset.t, fresh(t.dataset.t), SKINS[app.skin], [64, 44], Math.min(2, devicePixelRatio || 1));
$('#shelf').append(...GROUPS.map((name, i) => el('section', {}, el('h2', {}, name), el('div.tiles', {}, LIST.filter(t => PARTS[t].group === i).map(t => el('button.tile', { type: 'button', 'data-t': t, 'aria-pressed': 'false', title: PARTS[t].line }, el('canvas', { 'aria-hidden': 'true' }), el('span', {}, PARTS[t].name.replace(/(ntio|illo)(?=[ms])/, '$1\u00AD'))))))));
$('#find').addEventListener('input', shelf); $('#find').addEventListener('keydown', e => { if (e.key === 'Enter') { const t = $$('.tile', $('#shelf')).find(x => !x.hidden && !x.closest('section').hidden); if (t) { e.preventDefault(); choose(t, true); } } });
let carry = null, skip = false;
function choose(t, keys) { const on = app.tool?.t === t.dataset.t; app.stopTool(); app.hush(); if (on) return; if (!desk.matches) app.open(''); app.place(t.dataset.t); t.setAttribute('aria-pressed', 'true'); if (keys) { canvas.focus({ preventScroll: true }); app.cross = view.grid(view.w / 2, view.h / 2).map(Math.round); app.tool.at = [...app.cross]; app.say(`Move the ${PARTS[t.dataset.t].name} with the arrow keys and put it down with Enter.`, 'Cancel'); view.draw(); } }
$('#shelf').addEventListener('click', e => { const t = e.target.closest('.tile'); if (skip) { skip = false; return; } if (t) choose(t, e.detail === 0); });
$('#shelf').addEventListener('pointerdown', e => { const t = e.target.closest('.tile'); skip = false; if (t && e.button === 0) carry = { t, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; });
$('#shelf').addEventListener('pointermove', e => { if (!carry || carry.id !== e.pointerId) return; const dx = Math.abs(e.clientX - carry.x), dy = Math.abs(e.clientY - carry.y); if (!carry.on) { if (e.pointerType === 'mouse' ? dx + dy < 6 : dx < 10 || dx < dy) return; carry.on = true; carry.t.setPointerCapture(e.pointerId); app.touch = e.pointerType === 'touch'; app.place(carry.t.dataset.t); app.hush(); if (!desk.matches) app.open(''); } app.hover(e.clientX, e.clientY); });
$('#shelf').addEventListener('pointerup', e => { if (carry?.on) { skip = true; setTimeout(() => { skip = false; }, 60); app.release(e.clientX, e.clientY); } carry = null; }); $('#shelf').addEventListener('pointercancel', () => { if (carry?.on) app.stopTool(); carry = null; });
$('#shelf').addEventListener('dragstart', e => e.preventDefault());

// ---- opening a whole circuit: an example, a file, a link, a kept one ----
function whole() { stop(); app.picked = new Set(); app.wire = null; app.marks = null; app.hush(); scope.reset(); scope.canvas = null; clock.textContent = time(0); speed.value = String(doc.speed); code.clear(); code.set(); found.replaceChildren(); log = []; tale(); renew('all'); if (!desk.matches) app.open(''); else if (bench.dataset.open === 'check') check(); view.hands = false; view.fit(); }
function take(data, text) { if (!doc.load(data)) return false; whole(); if (text) app.say(text); return true; }
function example(e) { take(saved(e)); if (desk.matches) app.open('part'); else { app.say(`${e.name}. ${e.more}`, 'OK', app.hush, 'hint'); room(); } scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); canvas.focus({ preventScroll: true }); tell(`${e.name} is on the board`); }
const cards = $$('.mini'), drawn = new Set(), paintCard = b => { const c = $('canvas', b), d = new Doc(), w = c.clientWidth || 300, h = c.clientHeight || 190; d.load(saved(EXAMPLES.find(e => e.id === b.dataset.id))); sheet(c, d, { skin: SKINS[app.skin], width: w, height: h, ratio: Math.min(2, devicePixelRatio || 1), board: false, most: 15, margin: 0.8, names: w > 200 }); };
const near = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); drawn.add(e.target); if (e.target.classList.contains('mini')) paintCard(e.target); else paintTile(e.target); } }, { rootMargin: '300px' });
for (const b of cards) { near.observe(b); b.addEventListener('click', () => example(EXAMPLES.find(e => e.id === b.dataset.id))); } for (const t of $$('.word')) near.observe(t);

// ---- files, link, print ----
const box = $('#files'), said = $('#fsay'), shelfList = $('#flist');
function list() { const all = Object.entries(files.shelf()).sort((a, b) => b[1].at - a[1].at); shelfList.replaceChildren(...all.map(([name, o]) => { let sure = false; return el('li', {}, el('span', {}, el('b', {}, name), el('small', {}, new Date(o.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))), el('button', { type: 'button', onclick: () => { if (take(o.doc, `“${name}” is on the board.`)) box.close(); else said.textContent = 'This entry could not be read.'; } }, 'Open'), el('button', { type: 'button', onclick: e => { if (!sure) { sure = true; e.target.textContent = 'Really delete?'; return; } files.unshelve(name); list(); said.textContent = `“${name}” was deleted.`; } }, 'Delete')); })); $('#nofile').hidden = all.length > 0; }
$('#file').addEventListener('click', () => { $('#fname').value = doc.name; said.textContent = ''; $('#flinkbox').hidden = true; list(); box.showModal(); });
$('#fshut').addEventListener('click', () => box.close()); box.addEventListener('click', e => { if (e.target === box) box.close(); });
$('#saveas').addEventListener('submit', e => { e.preventDefault(); const name = $('#fname').value.trim() || 'My circuit'; doc.name = name; app.changed('name'); files.shelve(name, doc.save()); list(); said.textContent = files.shelf()[name] ? `“${name}” is saved on this device.` : 'This browser does not allow saving. Use “Save as a file”.'; });
$('#fout').addEventListener('click', () => { files.file(doc); said.textContent = 'The file is in your downloads.'; });
$('#fin').addEventListener('click', () => $('#ffile').click()); $('#ffile').addEventListener('change', async e => { const data = await files.read(e.target.files[0]); e.target.value = ''; if (take(data, 'The file is on the board. Undo brings back what was there before.')) box.close(); else said.textContent = 'This file holds no circuit of this page.'; });
$('#flink').addEventListener('click', async () => { const url = await files.link(doc), field = $('#flinkbox input'); $('#flinkbox').hidden = false; field.value = url; try { await navigator.clipboard.writeText(url); said.textContent = 'The link is copied. The whole circuit is inside it, nothing was sent.'; } catch { field.focus(); field.select(); said.textContent = 'Copy this link. The whole circuit is inside it, nothing was sent.'; } });
$('#fprint').addEventListener('click', () => { box.close(); files.paper(doc, $('#paper')); print(); }); $('#fnew').addEventListener('click', () => { doc.empty(); whole(); box.close(); app.say('An empty board. Undo brings back the circuit before.'); });
async function linked() { const m = /^#c=(.+)$/.exec(location.hash); if (!m) return false; history.replaceState(null, '', location.pathname + location.search); const ok = take(await files.unlink(m[1]), 'This circuit came with the link. Press Start to try it.'); if (!ok) app.say('The circuit in this link could not be read. Perhaps a part of the link is missing.', null, null, 'warn'); return ok; }

// ---- buttons, keys, background ----
go.addEventListener('click', app.toggle); $('#crun').addEventListener('click', () => { stop(); start(); if (app.sim && !desk.matches) app.open(''); });
speed.append(...SPEEDS.map((s, i) => el('option', { value: String(s) }, i ? `${(1 / s).toLocaleString('en-US', { maximumFractionDigits: 0 })}× slower` : 'Real time'))); speed.addEventListener('change', () => { doc.speed = +speed.value; if (app.sim) app.sim.speed = doc.speed; keep(); });
mute.addEventListener('click', () => { sound.on = !sound.on; mute.setAttribute('aria-pressed', String(!sound.on)); if (sound.on && app.sim) sound.wake(); });
for (const [id, run] of [['undo', app.undo], ['redo', app.redo], ['less', () => view.zoom(0.8)], ['fit', () => view.fit()], ['plus', () => view.zoom(1.25)]]) $(`#${id}`).addEventListener('click', run);
bench.addEventListener('keydown', e => { if (e.defaultPrevented || e.target.closest('input, textarea, select')) return; const k = e.key.toLowerCase(), run = (e.ctrlKey || e.metaKey) ? { z: e.shiftKey ? app.redo : app.undo, y: app.redo }[k] : k === 'delete' ? app.erase : k === 'escape' && !desk.matches ? () => { app.open(''); canvas.focus({ preventScroll: true }); } : null; if (run) { e.preventDefault(); run(); } });
function dress() { app.skin = theme(); app.bench = getComputedStyle(document.body).backgroundColor; shown = ''; view.stale(); view.draw(); for (const t of $$('#shelf .tile')) paintTile(t); for (const b of drawn) b.classList.contains('mini') ? paintCard(b) : paintTile(b); }
again(dress); hands(canvas, app); new ResizeObserver(() => room()).observe(stage);

if (!desk.matches) for (const d of $$('.grp')) d.open = false; dress(); app.open(desk.matches ? 'part' : ''); if (!doc.load(files.kept())) doc.load(saved(EXAMPLES[0])); whole(); linked(); addEventListener('hashchange', linked); document.fonts.ready.then(dress);
export { app };
