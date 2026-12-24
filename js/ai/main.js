// The assistant page. Every question gets a quick answer from the site's own pages (find.js). When the visitor has
// loaded the offline AI, a small model on the device (worker.js) adds a few sentences. Nothing typed here is sent anywhere.
import { makeHelper } from './find.js';
import { orLibrary } from './library.js';
import { checkDevice } from './device.js';
import { MB, MIN_GB, FREE_MB } from './models.js';
import { country } from '../data/zones.js';
import { saved, saveSite, SITE_MB } from './offline.js';

const $ = id => document.getElementById(id), here = f => new URL(f, import.meta.url);
function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null) { if (k in e && k !== 'role') e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter(k => k !== null && k !== undefined && k !== '')); return e; }
// "?find=" takes the visitor to one entry of a long page (seek in js/site.js); robots, planets, countries and safety steps have their own addresses
const at = (href, mark) => !mark || /^https?:|\?|\/$|#(?:[rpc]=|art-|s-)/.test(href) ? href : href.replace(/(?=#|$)/, '?find=' + encodeURIComponent(mark));
const link = (label, href, cls = 'btn') => el('a', /^https?:/.test(href) ? { className: cls, href, target: '_blank', rel: 'noopener noreferrer' } : { className: cls, href }, label + (/^https?:/.test(href) ? ' ↗' : ''));

/* ---------- the quick answers ---------- */
const HINT = {
  page: ['Open this page', 'Yeh page kholiye', 'यह पेज खोलिए'],
  see: ['See also', 'Yeh bhi dekhiye', 'यह भी देखिए'], wiki: ['Search Wikipedia for this', 'Wikipedia par dhundhiye', 'विकिपीडिया पर ढूँढिए'],
  load: ['For questions that are not about this website, load the offline AI (button above).', 'Jo sawal is website ke baare mein nahi hain, unke liye Offline AI load kijiye (upar wala button). Woh English mein likhta hai.', 'जो सवाल इस वेबसाइट के बारे में नहीं हैं, उनके लिए ऑफ़लाइन AI लोड कीजिए (ऊपर वाला बटन)। वह अंग्रेज़ी में लिखता है।'],
  first: ['Load it with the button above, then ask again.', 'Upar wale button se load kijiye, phir English mein puchhiye.', 'ऊपर वाले बटन से लोड कीजिए, फिर अंग्रेज़ी में पूछिए।'],
  not: ['It does not run on this device.', 'Woh is device par nahi chalta.', 'वह इस डिवाइस पर नहीं चलता।'],
  english: ['', 'Chhota AI sirf English samajhta hai. Yahi sawal English mein likhiye, to woh koshish karega.', 'छोटा AI सिर्फ़ अंग्रेज़ी समझता है। यही सवाल अंग्रेज़ी में लिखिए, तो वह कोशिश करेगा।'],
};
const L = { en: 0, hg: 1, hi: 2 }, log = $('aLog'), box = $('aQ');
let helper = null, talk = [], n = 0, wait = null; // wait: { id, out, note, q, own, of } while the AI writes
const helperReady = fetch(here('site-index.json')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(i => (helper = makeHelper(i, country())));
const loadSos = l => import(`../data/sos/${l}.js`).then(m => m.default);

function show(node) { log.append(node); node.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return node; }
function draw(a, q) {
  const i = L[a.lang], m = el('div', { className: `amsg bot ${a.kind}` });
  if (a.note) m.append(el('p', { className: 'asrc' }, a.note));
  if (a.title) m.append(el('p', { className: 'attl' }, a.title));
  if (!a.mute) m.append(el('p', { className: 'atxt' }, a.text));
  if (a.steps?.length) m.append(el('ol', { className: 'astp' }, ...a.steps.map(s => el('li', {}, s))));
  if (a.calls?.length) m.append(el('div', { className: 'acts call' }, ...a.calls.map(([w, t]) => el('a', { className: 'btn', href: 'tel:' + t }, `📞 ${w}: ${t}`))));
  const wiki = (a.kind === 'none' || a.kind === 'maybe') && (!a.care || a.care === 'news') ? [link(HINT.wiki[i], `https://${a.lang === 'hi' ? 'hi' : 'en'}.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`)] : [];
  if (a.kind === 'maybe') m.append(el('div', { className: 'acts' }, ...a.more.map(x => link(x[0], at(x[1], x[2]))), ...wiki));
  else if (a.links.length || wiki.length) m.append(el('div', { className: 'acts' }, ...a.links.map(x => link(a.kind === 'page' ? HINT.page[i] : x[0], at(x[1], x[2]))), ...wiki));
  if (a.kind !== 'maybe' && a.more.length) m.append(el('p', { className: 'asee' }, HINT.see[i] + ': ', ...a.more.flatMap((x, k) => [k ? ' · ' : '', link(x[0], at(x[1], x[2]), '')])));
  if (a.hint) m.append(el('p', { className: 'anote' }, a.hint));
  return m;
}
function hint(a) { // what to do when our pages have no answer
  const i = L[a.lang]; if (a.care || !['none', 'maybe', 'make'].includes(a.kind)) return '';
  return ai.on ? HINT.english[i] : a.kind === 'make' ? HINT[ai.can ? 'first' : 'not'][i] : ai.can ? HINT.load[i] : '';
}

/* ---------- the chat belongs to this page in the tab's history: opening one of our pages and pressing Back brings it back ---------- */
let chat = []; // [question, answer, what the small AI wrote or null]
function keep() { try { history.replaceState({ chat: chat.slice(-20) }, ''); } catch { /* then Back opens an empty chat */ } }
function again() {
  const old = history.state?.chat; if (!Array.isArray(old) || !old.length) return; chat = old; $('aEx').hidden = true;
  for (const [q, a, w] of old) { const m = draw(a, q); if (w) m.append(aiBox(w)[0]); log.append(mine(q), m); }
}
const mine = q => el('div', { className: 'amsg me' }, el('p', { className: 'atxt' }, q));

async function ask(q) {
  q = q.trim().slice(0, 400); if (!q) { box.focus(); return; }
  stop(); $('aEx').hidden = true; show(mine(q));
  let a; try { await helperReady; a = await orLibrary(await helper.ask(q, loadSos), q, loadSos); }
  catch { show(el('div', { className: 'amsg bot' }, el('p', { className: 'atxt' }, 'The list of answers did not load. Please check the internet and reload this page. In danger, call your emergency number (112 in India).'))); return; }
  a.hint = hint(a); a.mute = a.kind === 'make' && ai.on && a.lang === 'en'; const m = show(draw(a, q)); m.scrollIntoView({ block: 'nearest' }); const entry = [q, a, null]; chat.push(entry); keep();
  if (!ai.on || a.care) return;
  const own = a.kind === 'page' || a.kind === 'faq', job = { q: a.lang === 'en' ? q : `${a.key}?`, notes: own ? a.notes.slice(0, 3) : [], past: own ? [] : talk.slice(-2) };
  // a ready answer needs no help: the small AI would only make up steps. After a weak match it may try on its own
  if (own && !a.sure && a.lang === 'en') { const b = el('button', { type: 'button', className: 'abtn' }, '🧠 Not what you meant? Ask the small AI'); b.onclick = () => { b.remove(); write(m, { q, notes: [], past: talk.slice(-2) }, q, entry); }; m.append(b); }
  if (a.kind === 'page' || (!own && a.lang === 'en')) write(m, job, q, entry);
}

/* ---------- the words of the small AI ---------- */
function aiBox({ own, text, note }) {
  const t = el('p', { className: 'atxt' }, text), n = el('p', { className: 'anote' }, note);
  return [el('div', { className: 'aiout' }, el('p', { className: 'asrc' }, own ? '🧠 Small AI, from our pages' : '🧠 Small AI, general answer, not from our pages'), t, n), t, n];
}
function write(m, job, q, of) {
  if (!ai.on) return; stop();
  const own = job.notes.length > 0, [node, out, note] = aiBox({ own, text: '', note: 'Writing…' }), id = ++n; m.append(node);
  wait = { id, out, note, q, own, of }; $('aStop').hidden = false; ai.w.postMessage({ t: 'ask', id, job }); m.scrollIntoView({ block: 'nearest' });
}
function finish(note) { wait.note.textContent = note; wait.of[2] = { own: wait.own, text: wait.out.textContent.trim(), note }; wait = null; $('aStop').hidden = true; keep(); }
function stop() { if (!wait) return; ai.w?.postMessage({ t: 'stop' }); finish('Stopped.'); }
function wrote(d) {
  if (!wait || d.id !== wait.id) return;
  if (d.t === 'again') { wait.note.textContent = 'The AI had to start again. One moment…'; return; }
  if (d.t === 'text') { wait.out.textContent += d.x; wait.out.parentNode.scrollIntoView({ block: 'nearest' }); return; }
  const t = wait.out.textContent = wait.out.textContent.trim();
  if (t && !wait.own) talk = [...talk, [wait.q, t.slice(0, 600)]].slice(-2);
  finish(d.cut ? 'Stopped.' : !t ? (wait.own ? 'The small AI had nothing to add that our pages back up.' : 'The small AI has no answer to this that we want to show.') : wait.own ? 'A small AI can be wrong. The text above it is from our page.' : 'This small AI is often wrong with names, dates and numbers. Check important things.');
}

/* ---------- loading, starting and deleting the AI ---------- */
const TRY = 'ams-ai-start', mark = on => { try { if (on) localStorage.setItem(TRY, '1'); else localStorage.removeItem(TRY); } catch { /* private window */ } };
const marked = () => { try { return localStorage.getItem(TRY) === '1'; } catch { return false; } };
const mb = b => Math.round(b / 1e6), of = p => `${mb(p.done)} of about ${p.total ? mb(p.total) : MB} MB`;
const WHY = {
  old: () => 'This browser is too old for it, or this page is not open over https.', webgpu: () => 'This browser has no WebGPU. A recent Chrome or Edge has it.', gpu: () => 'The browser found no graphics chip that it can use.',
  limits: () => 'The graphics chip is too small for it.', memory: d => `This device has ${d.gb} GB of memory. The AI needs about ${MIN_GB} GB.`, space: () => `There is not enough free space (about ${FREE_MB} MB is needed), or this is a private window.`,
};
const WARN = { software: 'There is no graphics chip here, only a slow replacement: answers will take very long.', memory: 'This browser does not say how much memory there is. With less than 4 GB this page may close.', data: 'You seem to be on mobile data. Wi-Fi is better for this.' };
const FAIL = {
  gone: 'The files were not found at Hugging Face. Please tell us on the Feedback page.', size: 'A file came with the wrong size and was not kept. Please try again.', space: 'The browser has no room for it. Free some space, then continue: finished parts are kept.',
  memory: 'There was not enough free memory. Close other tabs and apps, then try again.', broken: 'The AI started, but this graphics chip gives broken words, so it was switched off. The quick answers still work.', gpu: 'The graphics chip of this device did not start. The quick answers still work.',
  tab: 'The AI is already open in another tab of this browser. Use it there, or close that tab first.', blocked: 'A file came from an address that is not allowed here, so it was refused.',
};
const ai = { on: false, can: false, w: null, d: null, pace: [] };
let lock = null; // the screen stays on while 300 MB come in, otherwise a phone goes to sleep and stops
async function awake(on) { try { if (on) lock ??= await navigator.wakeLock?.request('screen') ?? null; else { await lock?.release(); lock = null; } } catch { lock = null; } }

const B = { load: () => load(), go: () => load(), pause: () => { ai.w.postMessage({ t: 'pause' }); say('Pausing…', []); }, off: () => { stop(); ai.w.postMessage({ t: 'off' }); }, remove: () => { stop(); ai.on = false; say('Deleting…', []); ai.w.postMessage({ t: 'remove' }); }, check: () => begin() };
const DEL = ['remove', 'Delete from this device'];
// text, buttons [[what, label, main]], progress 0 to 1 or undefined, state for the colour of the dot
function say(text, buttons, p, state = '', extra = []) {
  $('aiSt').className = 'dot ' + state; $('aiTxt').replaceChildren(text, ...extra.map(x => el('span', { className: 'awarn' }, x)));
  const old = document.activeElement?.dataset?.b, list = buttons.map(([b, label, main]) => el('button', { type: 'button', className: main ? 'pri' : '', 'data-b': b }, label));
  const same = [...$('aiBtn').children].map(x => x.textContent).join() === list.map(x => x.textContent).join(); if (!same) { $('aiBtn').replaceChildren(...list); if (old) list[0]?.focus({ preventScroll: true }); }
  $('aiBar').hidden = p === undefined; if (p !== undefined) { const x = Math.min(100, Math.floor(p * 100)); $('aiBar').setAttribute('aria-valuenow', x); $('aiBar').firstElementChild.style.width = x + '%'; $('aiPc').textContent = x + ' %'; } $('aiPc').hidden = p === undefined; if (buttons.length) $('aiBox').removeAttribute('aria-busy');
}
$('aiBtn').addEventListener('click', e => { const b = e.target.closest('button')?.dataset.b; if (b) B[b](); });

function worker() {
  if (ai.w) return ai.w;
  ai.w = new Worker(here('worker.js'), { type: 'module', name: 'ams-ai' });
  ai.w.onmessage = ({ data: d }) => { if (d.t === 'text' || d.t === 'done' || d.t === 'again') wrote(d); else ON[d.t]?.(d); };
  ai.w.onerror = e => { e.preventDefault?.(); ai.w?.terminate(); ai.w = null; ON.fail({ where: 'start', code: 'other', text: e.message || 'the AI thread did not open' }); };
  return ai.w;
}
const ON = {
  state(d) {
    if (d.ready) say(`It is on this device (${mb(d.total)} MB). Starting takes some seconds.`, [['go', 'Start Offline AI', true], DEL], undefined, 'have', marked() ? [CRASH] : []);
    else if (d.done > 1e6) say(`Part of it is already here: ${of(d)}.`, [['load', 'Continue the download', true], DEL], d.done / d.total, 'have', warns());
    else if (ai.can) say(`A small AI that runs on this device, also without internet. It downloads once, about ${MB} MB, from Hugging Face.`, [['load', `Load Offline AI (~${MB} MB)`, true]], undefined, '', warns());
  },
  get(d) {
    const t = Date.now(); ai.pace = [...ai.pace.filter(x => t - x[0] < 12000), [t, d.done]]; const [t0, b0] = ai.pace[0], s = (d.done - b0) / Math.max(1, t - t0) * 1000, left = (d.total - d.done) / s;
    say(`Downloading: ${of(d)}${t - t0 > 2500 && s > 0 ? `, ${(s / 1e6).toFixed(1)} MB a second, ${left < 60 ? 'less than a minute' : `about ${Math.round(left / 60)} min`} left` : ''}.`, [['pause', 'Pause']], d.done / d.total, 'busy');
  },
  net(d) { if (!d.gone) return; ai.pace = []; if (!$('aiTxt').querySelector('.agone')) $('aiTxt').append(el('span', { className: 'awarn agone' }, 'No answer from the internet right now. It goes on by itself when the connection is back.')); },
  start(d) { mark(true); say('Starting the AI on this device…', [], d.p, 'busy'); },
  ready(d) { mark(false); awake(false); ai.on = true; say(`The offline AI is on. It writes simple English and can be wrong.${d.ms > 700 ? ' On this device it is slow.' : ''}`, [['off', 'Turn off'], DEL], undefined, 'on'); navigator.serviceWorker?.controller && saveSite().then(savedNow, () => {}); },
  paused(d) { awake(false); say(`Paused at ${of(d)}. What is here is kept.`, [['load', 'Continue the download', true], DEL], d.done / (d.total || 1), 'have'); },
  off() { ai.on = false; begin(); }, removed() { ai.on = false; mark(false); ai.w?.terminate(); ai.w = null; /* the browser frees the space only when nobody holds the files */ say('Deleted. The AI’s files are gone from this device.', [['check', 'Load it again']]); },
  fail(d) {
    mark(false); awake(false); ai.on = false; if (wait) finish('The AI stopped.');
    const get = d.where === 'get' && !FAIL[d.code]; say(get ? 'The download stopped: no connection to Hugging Face. Finished parts are kept.' : FAIL[d.code] ?? 'The AI could not start. ' + (d.text || ''), [['load', 'Try again', true], ...(d.code === 'tab' ? [] : [DEL])], undefined, 'bad');
  },
};
const CRASH = 'Last time this page closed while the AI was starting. This device probably has too little free memory: close other apps first.';
const warns = () => [...(marked() ? [CRASH] : []), ...(ai.d?.warn ?? []).map(w => WARN[w])];
async function load() { ai.pace = []; awake(true); navigator.storage?.persist?.().catch(() => {}); say('One moment…', [], undefined, 'busy'); worker().postMessage({ t: 'load', v: ai.d.v }); }
// nothing is downloaded here: is the device able, and is the AI already on it?
async function begin() {
  say('Checking this device…', []); const d = ai.d = await checkDevice(); ai.can = d.ok;
  if (!d.ok && d.code !== 'space') { say(`Not on this device. ${WHY[d.code](d)} The quick answers work here.`, [['check', 'Check again']], undefined, 'no'); return; }
  if (!d.ok) { ai.d.v = (await checkDevice(0)).v; const have = await caches.has('webllm/model').catch(() => false); if (!have) { say(`Not on this device. ${WHY.space()} The quick answers work here.`, [['check', 'Check again']], undefined, 'no'); return; } ai.can = true; }
  if (await caches.has('webllm/model').catch(() => false)) worker().postMessage({ t: 'state', v: ai.d.v }); else ON.state({ done: 0, total: 0, ready: false });
}

/* ---------- the page ---------- */
$('aForm').addEventListener('submit', e => { e.preventDefault(); const q = box.value; box.value = ''; ask(q); });
$('aEx').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
$('aStop').addEventListener('click', stop);
$('aNew').addEventListener('click', () => { stop(); log.replaceChildren(); talk = []; chat = []; keep(); helper?.reset(); $('aEx').hidden = false; box.focus(); });
const net = () => { $('aNet').hidden = navigator.onLine; }; addEventListener('online', net); addEventListener('offline', net); net();
const fromLink = () => { const q = new URLSearchParams(location.hash.slice(1)).get('q'); if (q) { history.replaceState(history.state, '', location.pathname); ask(q); } }; addEventListener('hashchange', fromLink); again(); fromLink(); // after "#" a question stays in the browser
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && lock?.released) { lock = null; awake(true); } });

function savedNow(k) { $('svTxt').textContent = k ? `Saved: ${k} files. The main pages open without internet now.` : `About ${SITE_MB} MB. After that the main pages open without internet.`; $('svBtn').textContent = k ? 'Save the newest version' : 'Save the website on this device'; }
saved().then(savedNow, () => {});
$('svBtn').addEventListener('click', async () => {
  const b = $('svBtn'); b.disabled = true;
  try { savedNow(await saveSite((i, all) => { $('svTxt').textContent = `Saving ${i} of ${all} files…`; })); } catch (e) { $('svTxt').textContent = e?.name === 'QuotaExceededError' ? 'The browser has no room for it.' : 'Not everything was saved. Please check the internet and try again.'; } finally { b.disabled = false; }
});
if (!('caches' in self) || !('serviceWorker' in navigator)) { $('svBtn').disabled = true; $('svTxt').textContent = 'This browser cannot save websites, or this is a private window.'; }
begin();
