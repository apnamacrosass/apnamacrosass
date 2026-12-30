// The night desk: joins the 3D desk, the sheet in the machine, the encrypted box and the cards.
// Text exists in memory only while the journal is open; what is written to the device is always encrypted (vault.js).
import { $, $$, el, store, save as download, still } from '../kit.js';
import { desk } from './desk.js';
import { vault, shelf, Trouble, SHORTEST } from './vault.js';
import { surface } from './sheet.js';
import { archive, STAMPS, MOODS, day, asText } from './archive.js';
import { sound } from './sound.js';
import { ask } from './prompts.js';

const by = id => document.getElementById(id), root = by('desk'), doc = document.documentElement, paper = by('paper'), leaf = by('leaf'), text = by('text');
const set = { lamp: true, strike: false, bright: false, rest: 10, asked: false, ...store.get('apnama-journal', {}) }, keep = () => store.set('apnama-journal', set);
let box, safe, sheets = [], now = null, view = 'wait', panel = null, before = null, timer = 0, saving = Promise.resolve(), moved = Date.now(), busy = false, mine = false, seen = '';
by('btSound').setAttribute('aria-pressed', String(sound.on));
const time = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), filed = () => sheets.filter(s => s.state === 'filed');
const d = window.THREE ? desk(by('scene'), { still }) : null; if (!d) root.classList.add('flat'); by('scene').addEventListener('gone', () => root.classList.add('flat'));

// ---- messages and cards ----------------------------------------------------------------------------------------------
let fade = 0; function note(words, action, run) { const n = by('note'), [s, b] = n.children; s.textContent = words; b.hidden = !action; b.textContent = action ?? ''; b.onclick = () => { n.hidden = true; run?.(); }; n.hidden = false; clearTimeout(fade); fade = setTimeout(() => { n.hidden = true; }, action ? 12000 : 5200); }
function open(id) { shut(false); before = document.activeElement; panel = by(`pn-${id}`); panel.hidden = false; for (const x of ['things', 'bar', 'paper']) by(x).inert = true; panel.scrollTop = 0; (panel.querySelector('[autofocus], input:not([hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), .main, button') ?? panel).focus({ preventScroll: true }); }
function shut(back = true) { if (!panel) return; panel.hidden = true; panel = null; by('things').inert = by('bar').inert = false; paper.inert = view !== 'write'; if (back) { if (view === 'write') page.start(); else if (before?.isConnected && before.offsetParent) before.focus({ preventScroll: true }); } }
const sure = (head, words, yes, no = 'Keep it') => new Promise(done => { open('sure'); by('h-sure').textContent = head; by('sureText').textContent = words; by('sureYes').textContent = yes; by('sureNo').textContent = no; const end = v => { by('sureYes').onclick = null; panel?.removeEventListener('shut', off); done(v); }, off = () => end(false); panel.addEventListener('shut', off, { once: true }); by('sureYes').onclick = () => { end(true); shut(); }; by('sureNo').focus(); });
const close = () => { panel?.dispatchEvent(new Event('shut')); shut(); };
const why = e => (e instanceof Trouble ? { phrase: 'This passphrase does not fit. Look at capital letters and try again.', short: `Take at least ${SHORTEST} characters. Four or five words are easy to remember.`, file: 'This is not a backup file of the night desk.', full: 'The storage of this browser is full. Save this sheet as a text file now, then make room.', locked: 'The journal is locked.' }[e.why] : `That did not work: ${e.message}`);

// ---- where everything is ---------------------------------------------------------------------------------------------
function spot() { const W = root.clientWidth, H = root.clientHeight, w = Math.round(Math.min(720, W - (W < 560 ? 14 : 130))), y = Math.round(H < 470 ? H - 54 : H * (H > W * 1.05 ? 0.76 : 0.67)); root.style.setProperty('--pw', `${w}px`); root.style.setProperty('--py', `${y}px`); return { x: W / 2, y, width: w }; }
function tags() { // the names of the things stand in front of them
  if (!d || view !== 'desk') return; const W = root.clientWidth, H = root.clientHeight; for (const b of $$('#things [data-at]')) { const p = d.spot(b.dataset.at), w = b.offsetWidth, h = b.offsetHeight; b.style.transform = `translate(${Math.round(Math.min(W - w - 6, Math.max(6, p.x - w / 2)))}px, ${Math.round(Math.min(H - h - 8, Math.max(8, p.y - h / 2)))}px)`; }
}
function layout(force) { const W = root.clientWidth, H = root.clientHeight, light = doc.dataset.bg === 'white', key = `${W},${H},${doc.dataset.bg}`, p = spot(); if (key === seen && !force) return; seen = key; d?.size(W, H, light, getComputedStyle(doc).getPropertyValue('--bg').trim()); if (view === 'write') { d?.write(p, true); page.follow(false); } tags(); }
const vv = window.visualViewport; function fit() { const w = view === 'write' && vv; root.style.height = w ? `${Math.round(vv.height)}px` : ''; root.style.top = w ? `${Math.round(vv.offsetTop)}px` : ''; }
function show(v) { view = v; root.dataset.view = v; doc.classList.toggle('jd-full', v === 'write'); by('locked').hidden = v !== 'locked'; by('elsewhere').hidden = v !== 'elsewhere'; paper.inert = v !== 'write'; fit(); }
function lampOn(on) { d?.lamp(on); by('tagLamp').setAttribute('aria-pressed', on); }

// ---- the sheet -------------------------------------------------------------------------------------------------------
const page = surface({ box: paper, roll: by('roll'), leaf, ink: by('ink'), text, shade: by('shade'), hammer: by('hammer') }, {
  onChange() { moved = Date.now(); clearTimeout(timer); timer = setTimeout(saveNow, 800); state(); },
  onKey(c) { d?.key(c); sound.key(); }, onSpace() { d?.key(' '); sound.space(); }, onLine() { d?.line(); sound.line(); }, onBell() { sound.bell(); },
  onCaret(x) { const w = paper.clientWidth; paper.style.setProperty('--lt', `${Math.max(0, leaf.getBoundingClientRect().top - paper.getBoundingClientRect().top)}px`); d?.shift((x - w / 2) / (w / 2.1)); },
});
function state(words) { const n = page.words(); by('state').textContent = words ?? `${n} ${n === 1 ? 'word' : 'words'}`; }
const blank = () => ({ id: crypto.randomUUID(), no: Math.max(0, ...sheets.map(s => s.no || 0)) + 1, made: Date.now(), changed: Date.now(), title: '', mood: '', stamp: '', text: '', state: 'desk' });
function lay() { // puts the sheet "now" on the paper
  by('lhNo').textContent = `Sheet ${now.no}`; by('lhDate').textContent = `${day(now.made, innerWidth < 640 ? { month: 'short' } : { weekday: 'long' })}, ${time(now.made)}`; by('about').value = now.title; by('mood').value = now.mood; mark(now.stamp); page.set(now.text); state(); by('tagWrite').textContent = 'Go on writing';
}
function mark(stamp) { const m = by('mark'); m.hidden = !stamp; m.textContent = STAMPS[stamp] ?? ''; }
function collect() { if (!now) return false; const n = { title: by('about').value.trim(), mood: by('mood').value, text: page.get() }, other = Object.keys(n).some(k => n[k] !== now[k]); Object.assign(now, n); if (other) now.changed = Date.now(); return other; }
const empty = s => !s.text.trim() && !s.title;
function saveNow(loud) { // one after the other, never two at once
  clearTimeout(timer); timer = 0; if (!now || !safe?.open) return saving; const other = collect(), s = now; if (empty(s) && !sheets.includes(s)) return saving; if (!other && sheets.includes(s) && !s.fresh) { if (loud) state(`Saved at ${time(Date.now())}`); return saving; }
  if (!sheets.includes(s)) sheets.push(s); delete s.fresh; const copy = { ...s }; saving = saving.then(() => safe.save(copy)).then(() => { if (now === s) state(`Saved at ${time(Date.now())}, ${page.words()} ${page.words() === 1 ? 'word' : 'words'}`); }, e => { s.fresh = true; if (e.why !== 'locked') note(why(e), 'Save as text', () => textFile([copy])); }); return saving;
}
const long = () => (now ? Math.min(2.9, 0.95 + now.text.split('\n').length * 0.055 + now.text.length / 1100) : 0);

// ---- from the desk to the sheet and back -----------------------------------------------------------------------------
async function write(seed = '', { title = '' } = {}) {
  if (busy || !safe?.open) return; busy = true; shut(false); const take = !now; if (take) now = blank(); if (title && !now.title) now.title = title; lay();
  root.classList.add('flying'); show('write'); text.focus({ preventScroll: true }); layout(); page.start(); if (seed) page.put(seed); sound.paper(); // focus belongs to the press itself, otherwise phones do not open their keyboard
  await Promise.all([take ? d?.take() : null, d?.write(spot())]); root.classList.remove('flying'); if (view !== 'write') { busy = false; return; } root.classList.add('on'); d?.sheet(false); page.follow(false); busy = false;
}
async function toDesk(next = 'desk') { root.classList.remove('on'); text.blur(); d?.sheet(true); d?.feed(long()); root.classList.add('flying'); show(next); layout(true); d?.write(spot(), true); await d?.write(null); root.classList.remove('flying'); tags(); }
async function back() { if (busy || view !== 'write') return; busy = true; await saveNow(); if (empty(now) && !sheets.includes(now)) { now = null; by('tagWrite').textContent = 'Write'; } await toDesk(); busy = false; by('tagWrite').focus({ preventScroll: true }); }
function fold() { // the paper is folded once in the middle
  const o = paper.getBoundingClientRect(), top = Math.max(0, leaf.getBoundingClientRect().top - o.top), h = (o.height - top) / 2, f = el('div.fold', { style: `top:${top}px;height:${h}px` }), copy = leaf.cloneNode(true); copy.querySelector('textarea')?.remove(); $$('[id]', copy).forEach(x => x.removeAttribute('id')); copy.removeAttribute('id'); copy.style.cssText = `position:absolute;left:0;right:0;top:${leaf.getBoundingClientRect().top - o.top - top}px;margin:0`; const front = el('div', { style: 'position:absolute;inset:0;overflow:hidden;backface-visibility:hidden' }, copy), rear = el('div', { style: 'position:absolute;inset:0;background:#e3d8bd;transform:rotateX(180deg);backface-visibility:hidden' }); f.append(front, rear);
  const roll = by('roll'); roll.style.clipPath = `inset(${top + h}px 0 0 0)`; by('shade').hidden = true; paper.append(f); const done = () => { f.remove(); roll.style.clipPath = ''; by('shade').hidden = set.bright; };
  return { play: f.animate([{ transform: 'none' }, { transform: 'rotateX(-180deg)' }], { duration: 430, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished, done };
}
async function file(stamp) {
  if (busy) return; collect(); if (empty(now)) { shut(); note('This sheet is empty, there is nothing to file yet.'); return; } busy = true; shut(false); const s = now; s.stamp = stamp; s.state = 'filed'; s.changed = Date.now(); s.fresh = true; if (stamp) { mark(stamp); sound.stamp(); if (!still) { by('mark').animate([{ transform: 'rotate(-9deg) scale(1.9)', opacity: 0 }, { transform: 'rotate(-9deg) scale(1)', opacity: 0.9 }], { duration: 150, easing: 'ease-in' }); await new Promise(r => { setTimeout(r, 520); }); } }
  await saveNow(); let f = null; if (!still) { sound.paper(); f = fold(); await f.play; } now = null; page.clear(); by('about').value = ''; by('tagWrite').textContent = 'Write'; const n = filed().length; const home = toDesk(); f?.done(); await Promise.all([home, d?.file(n)]); refresh(); busy = false; note(`Sheet ${s.no} lies in the tray.`, 'Open the tray', tray); $('#things [data-do=fresh]').focus({ preventScroll: true });
  if (!safe.phrase && !set.asked) { set.asked = true; keep(); setTimeout(() => { if (view === 'desk' && !panel) phraseCard(); }, 1500); } navigator.storage?.persist?.().catch(() => {});
}
async function fresh(options) { // the machine holds one sheet; what is in it goes to the tray first
  if (busy) return; collect(); if (now && !empty(now)) { const s = now; s.state = 'filed'; s.fresh = true; await saveNow(); note(`Sheet ${s.no} went to the tray.`); } now = null; refresh(); if (view === 'write') { now = blank(); if (options?.title) now.title = options.title; lay(); page.start(); } else await write('', options);
}
async function reopen(s) { if (busy) return; if (now && now !== s && !empty(now)) { collect(); now.state = 'filed'; now.fresh = true; await saveNow(); } s.state = 'desk'; s.fresh = true; now = s; lay(); await saveNow(); refresh(); shut(false); d?.feed(long()); await write(); }

// ---- tray ------------------------------------------------------------------------------------------------------------
const change = async (s, more) => { Object.assign(s, more); try { await safe.save({ ...s }); } catch (e) { note(why(e)); } refresh(); };
const list = archive(by('files'), { search: by('find'), pick: by('which'), count: by('count') }, {
  onOpen: reopen, onStamp: (s, stamp) => { sound.stamp(); change(s, { stamp }); },
  onThrow: async s => { await change(s, { state: 'basket' }); by('find').focus(); note(`Sheet ${s.no} is in the basket.`, 'Undo', () => change(s, { state: 'filed' })); }, onBack: async s => { await change(s, { state: 'filed' }); note(`Sheet ${s.no} is back in the tray.`); },
  onBurn: async s => { if (await sure(`Destroy sheet ${s.no}?`, 'It cannot be brought back.', 'Destroy it')) { await safe.remove(s.id); sheets = sheets.filter(x => x !== s); refresh(); } tray(); },
});
function refresh() { const n = filed().length; by('filedN').textContent = n; d?.filed(n); list.set(sheets); }
function tray() { refresh(); open('tray'); }

// ---- passphrase ------------------------------------------------------------------------------------------------------
let job = null; function phraseCard(what = 'set') { // set, change, file (for a backup), read (a backup)
  job = { what }; const old = what === 'change', two = what !== 'read'; open('phrase'); for (const x of ['phOld', 'phNew', 'phTwo']) { by(x).value = ''; by(x).type = 'password'; } by('phShow').checked = false; by('phWrong').textContent = ''; by('oldBox').hidden = !old; by('twoBox').hidden = !two;
  by('h-phrase').textContent = { set: 'Lock your journal?', change: 'Change the passphrase', file: 'A passphrase for the backup file', read: 'Open the backup file' }[what]; by('phGo').textContent = { set: 'Lock with it', change: 'Change it', file: 'Make the file', read: 'Open it' }[what];
  by('phraseText').textContent = { set: `Without a passphrase, anybody who uses this device can read it. Take at least ${SHORTEST} characters. If you forget it, nobody can open the sheets again.`, change: 'Sheets stay as they are, only the lock changes. Old backup files keep their old passphrase.', file: `The file is encrypted. You need this passphrase to open it. At least ${SHORTEST} characters.`, read: 'Which passphrase did the journal have when the file was made?' }[what]; (old ? by('phOld') : by('phNew')).focus();
}
by('phShow').addEventListener('change', e => { for (const x of ['phOld', 'phNew', 'phTwo']) by(x).type = e.target.checked ? 'text' : 'password'; });
by('pn-phrase').addEventListener('submit', async e => {
  e.preventDefault(); const p = by('phNew').value, wrong = by('phWrong'), go = by('phGo'), { what } = job; wrong.textContent = ''; if (what !== 'read' && [...p].length < SHORTEST) { wrong.textContent = why(new Trouble('short')); return; } if (what !== 'read' && p !== by('phTwo').value) { wrong.textContent = 'The two are not the same.'; return; } go.disabled = true;
  try {
    if (what === 'set' || what === 'change') { await saveNow(); await safe.setPhrase(p, by('phOld').value); locks(); shut(); note(what === 'set' ? 'Locked with your passphrase. Make a backup file too.' : 'The passphrase is changed.', what === 'set' ? 'Make a backup' : null, backup); }
    else if (what === 'file') { const t = await safe.backup(p); shut(); backupFile(t); }
    else { const r = await safe.restore(job.text, p); sheets = (await safe.list()).sheets.map(s => (s.id === now?.id ? now : s)); for (const s of sheets) if (s.state === 'desk' && s !== now) await change(s, { state: 'filed' }); refresh(); shut(); note([`${r.added + r.both} ${r.added + r.both === 1 ? 'sheet' : 'sheets'} added`, r.same && `${r.same} were already here`, r.broken && `${r.broken} could not be read`].filter(Boolean).join(', ') + '.'); }
  } catch (x) { wrong.textContent = why(x); } go.disabled = false;
});
function locks() { const p = safe.phrase; by('lockText').textContent = p ? 'The journal has a passphrase.' : 'No passphrase yet: whoever uses this device can read the journal.'; by('btPhrase').textContent = p ? 'Change the passphrase' : 'Set a passphrase'; by('restBox').hidden = !p; by('rest').value = String(set.rest); }
async function lock() { if (!safe?.open) return; if (!safe.phrase) { phraseCard(); return; } await saveNow(); await saving; close(); safe.lock(); forget(); if (view === 'write') await toDesk('locked'); else show('locked'); lampOn(false); sound.lamp(); by('openWrong').textContent = ''; by('open').value = ''; by('open').focus({ preventScroll: true }); }
function forget() { sheets = []; now = null; page.clear(); for (const x of ['about', 'find']) by(x).value = ''; mark(''); refresh(); by('tagWrite').textContent = 'Write'; by('note').hidden = true; d?.feed(0); }
by('locked').addEventListener('submit', async e => { e.preventDefault(); const go = by('openGo'); go.disabled = true; by('openWrong').textContent = ''; try { await safe.unlock(by('open').value); by('open').value = ''; await enter(); lampOn(true); sound.lamp(); by('tagWrite').focus({ preventScroll: true }); } catch (x) { by('openWrong').textContent = why(x); by('open').select(); } go.disabled = false; });

// ---- files -----------------------------------------------------------------------------------------------------------
const date = (t = Date.now()) => { const x = new Date(t), p = n => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };
const textFile = all => download(all.length === 1 ? `sheet-${all[0].no}-${date(all[0].made)}.txt` : `night-desk-${date()}.txt`, `${all.map(asText).join(`\n${'-'.repeat(40)}\n\n`)}`, 'text/plain;charset=utf-8');
const backupFile = t => { download(`night-desk-backup-${date()}.json`, t, 'application/json'); note('The backup file is in your downloads. Keep it in a second place.'); };
async function backup() { await saveNow(); if (!sheets.length) { note('There is no sheet yet, so there is nothing to back up.'); return; } if (safe.phrase) backupFile(await safe.backup()); else phraseCard('file'); }
by('pickFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 60e6) { note('This file is too large for a journal backup.'); return; } const t = await f.text(); phraseCard('read'); job.text = t; });
function print() { collect(); $('.jd-out')?.remove(); document.body.append(el('pre.jd-out', null, asText(now))); doc.classList.add('jd-printing'); const end = () => { doc.classList.remove('jd-printing'); $('.jd-out')?.remove(); removeEventListener('afterprint', end); }; addEventListener('afterprint', end); window.print(); }

// ---- everything that can be pressed ----------------------------------------------------------------------------------
let question = ''; const next = () => { question = ask(); by('question').textContent = question; };
const DO = {
  write: () => write(), fresh: () => fresh(), tray, back, file: () => { open('file'); $('#pn-file input[value=""]').checked = true; if (now?.stamp) $(`#pn-file input[value=${now.stamp}]`).checked = true; $('#pn-file input:checked').focus(); }, lock,
  lamp: () => { set.lamp = !set.lamp; keep(); lampOn(set.lamp); sound.lamp(); }, sound: () => { sound.set(!sound.on); by('btSound').setAttribute('aria-pressed', sound.on); },
  ring: async () => { sound.ring(); await d?.ring(); if (view === 'desk' && !panel) { next(); open('ask'); } }, again: () => { sound.ring(); d?.ring(); next(); },
  answer: async () => { const q = question; shut(false); if (now && empty(now)) { by('about').value = now.title = q.slice(0, 90); await write(); } else await fresh({ title: q.slice(0, 90) }); },
  full: async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await doc.requestFullscreen(); } catch { note('This browser does not allow full screen here.'); } }, more: () => { locks(); open('more'); },
  saveOne: () => { collect(); textFile([now]); }, saveAll: () => { collect(); const all = sheets.filter(s => s.state !== 'basket').sort((a, b) => a.no - b.no); if (all.length) { textFile(all); note('Careful: a text file is not encrypted. Anybody can read it.'); } else note('There is no sheet yet.'); }, print,
  throw: async () => { if (busy) return; collect(); const s = now; close(); if (empty(s) && !sheets.includes(s)) { await back(); return; } s.state = 'basket'; s.fresh = true; await saveNow(); now = null; page.clear(); by('tagWrite').textContent = 'Write'; busy = true; d?.feed(0); await toDesk(); busy = false; refresh(); note(`Sheet ${s.no} is in the basket.`, 'Undo', () => { if (!now) reopen(s); else change(s, { state: 'filed' }); }); },
  phrase: () => phraseCard(safe.phrase ? 'change' : 'set'), backup, restore: () => by('pickFile').click(),
  wipe: async () => { const n = sheets.length; if (await sure('Delete the whole journal?', `${n ? `${n} ${n === 1 ? 'sheet is' : 'sheets are'} destroyed` : 'Everything is deleted'}, together with the passphrase. It cannot be brought back.`, 'Delete everything', 'Keep the journal')) await start(true); },
  forgot: async () => { if (await sure('The passphrase is lost?', 'Nobody can open the sheets without it. If you have a backup file with another passphrase, you can open that. You can only delete this journal and begin a new one.', 'Delete and begin again', 'Try once more')) await start(true); }, here: () => take(),
};
async function start(wipe) { if (wipe) { clearTimeout(timer); await saving; const was = view; forget(); await safe.wipe(); await safe.start(); set.asked = false; keep(); if (was === 'write') await toDesk(); await enter(); lampOn(set.lamp); note('The journal is empty.'); } }
root.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) { moved = Date.now(); DO[b.dataset.do]?.(); } else if (e.target.closest('[data-close]')) close(); });
by('pn-file').addEventListener('submit', e => { e.preventDefault(); file(new FormData(e.target).get('stamp') ?? ''); });
for (const [id, k] of [['swStrike', 'strike'], ['swBright', 'bright']]) { by(id).checked = page[k] = set[k]; by(id).addEventListener('change', e => { set[k] = page[k] = e.target.checked; keep(); }); } by('rest').addEventListener('change', e => { set.rest = Number(e.target.value); keep(); });
by('mood').append(...MOODS.map(m => el('option', { value: m }, m || 'mood?'))); for (const x of ['about', 'mood']) by(x).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(saveNow, 800); }); by('about').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); page.start(); } });
const HIT = { machine: 'write', blank: 'fresh', tray: 'tray', phone: 'ring', lamp: 'lamp' }, place = e => { const r = by('scene').getBoundingClientRect(); return d?.pick(e.clientX - r.left, e.clientY - r.top); };
by('scene').addEventListener('click', e => { if (view === 'desk' && !panel && !busy) DO[HIT[place(e)]]?.(); else if (panel) close(); }); let over = null; by('scene').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const n = view === 'desk' && !panel && !busy ? place(e) : null; if (n !== over) { over = n; by('scene').style.cursor = n ? 'pointer' : ''; d.lift(n); } });
addEventListener('keydown', e => {
  moved = Date.now(); const ctrl = e.ctrlKey || e.metaKey; if (e.key === 'Escape') { if (panel) { e.preventDefault(); close(); } else if (view === 'write') { e.preventDefault(); back(); } return; }
  if (view === 'write' && ctrl && e.key === 'Enter' && !panel) { e.preventDefault(); DO.file(); } else if (view === 'write' && ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(true); }
  else if (view === 'desk' && !panel && !busy && !ctrl && !e.altKey && e.key.length === 1 && e.key !== ' ' && !e.target.closest('input, textarea, select, [contenteditable]') && root.getBoundingClientRect().bottom > 200) { e.preventDefault(); write(e.key); }
});

// ---- life of the page ------------------------------------------------------------------------------------------------
async function enter() { const r = await safe.list(); sheets = r.sheets; const on = sheets.filter(s => s.state === 'desk'); now = on[0] ?? null; for (const s of on.slice(1)) await change(s, { state: 'filed' }); if (now) lay(); else by('tagWrite').textContent = 'Write'; show('desk'); refresh(); locks(); d?.feed(long()); layout(true); if (r.broken) note(`${r.broken} ${r.broken === 1 ? 'sheet is' : 'sheets are'} damaged and cannot be read.`); }
async function begin() { mine = true; try { box = await shelf(); safe = await vault(box); if (await safe.start()) { lampOn(set.lamp); await enter(); } else { lampOn(false); show('locked'); layout(true); } } catch (e) { note(why(e)); } if (box && !box.lasting) note('This window cannot keep anything. Save your sheet as a text file before you close it.'); }
const id = crypto.randomUUID?.() ?? String(Math.random()), line = 'BroadcastChannel' in window ? new BroadcastChannel('apnama-night-desk') : null; let answer = null; const tell = what => line?.postMessage({ what, id });
line?.addEventListener('message', async ({ data: m }) => { if (m.id === id) return; if (m.what === 'hello' && mine) tell('here'); else if (m.what === 'here' || m.what === 'free') answer?.(m.what); else if (m.what === 'mine' && mine) { await saveNow(); await saving; mine = false; close(); safe?.lock(); forget(); if (view === 'write') await toDesk('elsewhere'); else show('elsewhere'); lampOn(false); tell('free'); } });
const hear = ms => new Promise(done => { answer = done; setTimeout(() => done(null), ms); });
async function take() { tell('mine'); await hear(900); await begin(); }
addEventListener('pagehide', () => saveNow()); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); else tired(); });
const tired = () => { if (safe?.phrase && safe.open && set.rest && Date.now() - moved > set.rest * 6e4) lock(); }; setInterval(tired, 15000); for (const e of ['pointerdown', 'input', 'wheel']) addEventListener(e, () => { moved = Date.now(); }, { passive: true });
new ResizeObserver(() => layout()).observe(root); vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); new MutationObserver(() => layout()).observe(doc, { attributes: true, attributeFilter: ['data-bg'] }); document.fonts?.load('19px "Special Elite"').then(() => { tags(); if (view === 'write') page.follow(false); }, () => {});
layout(true); if (!window.isSecureContext || !crypto.subtle) note('This browser cannot encrypt here. Open the page with https.'); else if (line) { tell('hello'); if (await hear(180) === 'here') { lampOn(false); show('elsewhere'); } else await begin(); } else await begin();
