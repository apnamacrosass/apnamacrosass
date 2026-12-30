// Safety page: what to do first in 12 dangerous situations (15 languages), emergency numbers by country, women's safety,
// self-defence lessons, martial arts, a one-step-at-a-time coach, a loud alarm and a location message.
// Nothing here contacts anyone by itself. Kept in this browser: ams-safety (lessons learned), ams-arts (practice days), ams-lang, ams-country.
import { LESSONS, ARTS, HELP } from './data/safety.js';
import { L as HL, A as HA, UI as HU } from './data/safety.hi.js';
import { MORE, GOALS, CONTACT, EN } from './data/artsMore.js';
import { MEDIA } from './data/safetyMedia.js';
import { LANGS } from './data/sos/list.js';
import { EMERGENCY } from './data/emergency.js';
import { country, setCountry } from './data/zones.js';
import { COUNTRIES } from './data/countries.js';
import { say, hush, hasVoice, book } from './say.js';
import { list, ANY } from './spoken.js';
const $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* private window */ } };
const IDS = ['follow', 'cab', 'lift', 'bus', 'door', 'grab', 'vehicle', 'group', 'weapon', 'drink', 'home', 'online'], ICON = ['👣', '🚕', '🛗', '🚌', '🚪', '✋', '🚐', '👥', '🔪', '🥤', '🏠', '📱'];
let done = load('ams-safety', []); if (!Array.isArray(done)) done = [];
let days = load('ams-arts', {}); if (!days || typeof days !== 'object' || Array.isArray(days)) days = {};
let lang = 'en', T = null, land = country(), goal = '';
const hi = () => lang === 'hi', U = () => hi() ? HU : EN, two = (e, h) => hi() ? h : e;
const lesson = l => hi() ? [l[0], ...HL[l[0]]] : l, artOf = a => hi() ? [a[0], ...HA[a[0]]] : a;
const voiceLang = () => hi() ? 'hi' : 'en';

/* ---------- numbers of the chosen country ---------- */
const em = () => EMERGENCY[land] || { any: '', police: '', ambulance: '', fire: '' };
const main = () => { const e = em(); return e.any || e.police || '112'; };
// Aloud: only the number of India is recorded. Elsewhere the recorded voice says "the emergency number", and the page shows it.
const aloud = x => main() !== '112' && ANY[lang] ? x.replace(/(?<!\d)112(?!\d)/g, ANY[lang]) : local(x);
const local = (t, medical) => t.replace(/(?<!\d)112(?!\d)/g, medical && !em().any && em().ambulance || main());

/* ---------- pictures: from Wikimedia Commons, only when something is opened; a clip only after you press play ---------- */
function media(id) {
  const l = MEDIA.filter(m => m.at.includes(id)); if (!l.length) return [];
  const box = el('div', { className: 'sfmedia' + (l.length > 1 ? ' many' : '') });
  box.append(...l.map(m => {
    const gone = () => { f.remove(); if (!box.children.length) box.remove(); };
    const full = m.f.includes('/thumb/') ? m.f.replace('https://thumb.', 'https://upload.').replace('/thumb/', '/').replace(/\/[^/]+$/, '') : '';
    let pic; if (m.v) { pic = el('video', { poster: m.f, controls: true, muted: true, playsInline: true, preload: 'none', width: m.w, height: m.h, ariaLabel: m.alt }, ...m.v.map(u => el('source', { src: u, type: u.endsWith('.mov') ? 'video/mp4' : u.endsWith('.ogv') ? 'video/ogg' : 'video/webm' }))); pic.lastChild.onerror = gone; }
    else { let tried = false; pic = el('img', { alt: m.alt, loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer', width: m.w, height: m.h }); pic.onerror = () => { if (full && !tried) { tried = true; pic.src = full; } else gone(); }; pic.src = m.f; }
    const f = el('figure', {}, pic, el('figcaption', { textContent: `${m.v ? '▶ ' : ''}${m.cap}. ${m.by}, ${m.lic}.` })); return f;
  })); return [box];
}
const readBtn = (label, text, l) => { const b = el('button', { type: 'button', textContent: label }); b.onclick = () => say(text, b, l); b.hidden = !hasVoice(l); return b; };
// "Straight punch: from the hip" becomes a heading and a line
const stepCard = (s, i) => { const m = s.match(/^([^:।.]{2,46}): (.+)$/s); return el('li', {}, el('i', { textContent: i + 1, ariaHidden: 'true' }), m ? el('div', {}, el('b', { textContent: m[1] }), el('span', { textContent: m[2][0].toUpperCase() + m[2].slice(1) })) : el('div', {}, el('span', { textContent: s }))); };

/* ---------- danger now ---------- */
function drawNow() {
  const [title, lead, call, alarmT, stop, where, , , leave, , what] = T.ui, rtl = ['ur', 'ar'].includes(lang) ? 'rtl' : 'ltr';
  for (const e of [$('sfTop'), $('sfWomen')]) { e.lang = lang; e.dir = rtl; } $('sfSmall').lang = 'en'; $('sfSmall').dir = 'ltr';
  $('now-h').textContent = title; $('sfLead').textContent = lead; $('sfCall').textContent = '📞 ' + local(call); $('sfCall').href = 'tel:' + main();
  $('sfAlarm').textContent = siren ? '■ ' + stop : '🔔 ' + alarmT; $('sfWhere').textContent = '📍 ' + where; $('sfLeave').textContent = '✕ ' + leave; $('sfWhat').textContent = what; $('sfNote').textContent = T.note;
  $('sfAnyH').textContent = T.first[0]; $('sfAny').replaceChildren(...T.first.slice(1).map(s => el('li', { textContent: local(s) })));
  $('sfTiles').replaceChildren(...T.s.map((s, i) => el('a', { href: '#s-' + IDS[i], className: 'sftile' }, el('span', { textContent: ICON[i], ariaHidden: 'true' }), el('b', { textContent: s[0] }))));
  $('sfWomen').replaceChildren(el('div', { className: 'card' }, el('h2', { textContent: T.kit[0] }), el('ul', { className: 'sfkit' }, ...T.kit.slice(1).map(s => el('li', { textContent: local(s) })))), el('div', { className: 'card' }, el('h2', { textContent: T.law[0] }), el('ul', { className: 'sfkit law' }, ...T.law.slice(1).map(s => el('li', {}, ...s.split(/((?<!\d)(?:15100|7827170170|14490)(?!\d))/).map(x => /^\d{5,}$/.test(x) ? el('a', { href: 'tel:' + x, textContent: x }) : x)))), el('div', { className: 'row' }, readBtn('🔊 ' + T.ui[6], list(...T.kit, ...T.law), lang))));
}
function openNow(id) {
  const i = IDS.indexOf(id), s = i < 0 ? null : T.s[i]; $('sfPanel').hidden = !s; $('sfList').hidden = !!s; if (!s) return;
  const steps = s.slice(1).map((x, k) => local(x, id === 'drink' && k === 2)), coach = el('button', { type: 'button', className: 'pri', textContent: `▶ 1 → 2 → 3 → 4`, ariaLabel: 'One step at a time', onclick: () => openCoach(s[0], steps, lang, T.ui[9], s.slice(1).map(aloud)) });
  $('sfPanel').replaceChildren(el('a', { href: '#now', className: 'btn', textContent: (['ur', 'ar'].includes(lang) ? '→ ' : '← ') + T.ui[7] }), el('h2', { textContent: `${ICON[i]} ${s[0]}` }),
    el('ol', { className: 'sfsteps' }, ...steps.map((x, k) => el('li', { className: k ? '' : 'one' }, el('i', { textContent: k + 1, ariaHidden: 'true' }), el('div', {}, ...(k ? [] : [el('small', { textContent: T.ui[9] })]), el('span', { textContent: x }))))),
    el('div', { className: 'row' }, el('a', { className: 'btn sfred', href: 'tel:' + main(), textContent: '📞 ' + local(T.ui[2]) }), coach, readBtn('🔊 ' + T.ui[6], list(...s.map(aloud)), lang)));
}

/* ---------- emergency numbers ---------- */
function drawNumbers() {
  const c = COUNTRIES.find(x => x.id === land), e = em(), names = { any: two('Any emergency', 'हर आपात स्थिति'), police: two('Police', 'पुलिस'), ambulance: two('Ambulance', 'एंबुलेंस'), fire: two('Fire', 'आग') };
  const card = (n, a, b, big) => el('a', { className: 'sfnum' + (big ? ' big' : ''), href: 'tel:' + n, ariaLabel: `Call ${n}, ${a}` }, el('b', { textContent: n }), el('span', { textContent: a }), el('small', { textContent: b }));
  const by = new Map(); for (const k of ['any', 'police', 'ambulance', 'fire']) if (e[k]) by.set(e[k], [...(by.get(e[k]) || []), names[k]]);
  $('help-h').textContent = two('Emergency numbers: ', 'आपातकालीन नंबर: ') + (c?.n || land); $('sfHelpP').textContent = two('Press a number to call. Choose another country at the top of this page.', 'कॉल करने के लिए नंबर दबाएँ। दूसरा देश इस पेज के ऊपर चुनें।');
  const l = [...by].map(([n, a], i) => card(n, a.length > 3 ? names.any : a.join(', '), c?.n || land, i === 0));
  if (!l.length) l.push(card('112', names.any, 'We have no checked number for this country. 112 works on many mobile networks.', true));
  if (land === 'IN') l.push(...HELP.map(h => card(...h)));
  $('sfHelp').replaceChildren(...l); $('sfSrc').textContent = 'Numbers can change. Learn the one of the place you are in before you need it. Sources: Google libphonenumber, the emergency-numbers list, and Indian government pages.';
}

/* ---------- lessons ---------- */
function bar() { const n = done.filter(d => LESSONS.some(l => l[0] === d)).length; $('sfDone').textContent = `${n} / ${LESSONS.length} ${U().of}`; $('sfBar').style.width = n / LESSONS.length * 100 + '%'; }
function drawLessons() {
  const was = new Set([...document.querySelectorAll('.sfles[open]')].map(d => d.id)), first = !$('sfLessons').children.length, u = U();
  $('sfLessons').replaceChildren(...LESSONS.map(lesson).map(([id, t, when, steps, bad, drill], i) => {
    const ok = el('button', { type: 'button' }), show = () => { const y = done.includes(id); ok.textContent = y ? u.learned : u.mark; ok.setAttribute('aria-pressed', String(y)); d.classList.toggle('ok', y); };
    ok.onclick = () => { done = done.includes(id) ? done.filter(x => x !== id) : [...done, id]; keep('ams-safety', done); show(); bar(); };
    const d = el('details', { className: 'card sfles', id: 'l-' + id, open: first ? i === 0 : was.has('l-' + id) }, el('summary', {}, el('b', { textContent: t }), el('small', { textContent: when })), el('div', { className: 'sfbody' }, el('div', {}, el('ol', { className: 'sfsteps' }, ...steps.map((s, k) => el('li', {}, el('i', { textContent: k + 1, ariaHidden: 'true' }), el('div', {}, el('span', { textContent: s }))))), el('p', {}, el('b', { textContent: u.bad }), bad), el('p', {}, el('b', { textContent: u.drill }), drill),
      el('div', { className: 'row' }, el('button', { type: 'button', className: 'pri', textContent: u.coach, onclick: () => openCoach(t, steps, voiceLang()) }), ok, readBtn(u.read, list(t.replace(/^\d+\. /, ''), ...steps, u.bad + bad, u.drill + drill), voiceLang())))));
    const pics = () => { if (d.open && !d.dataset.pics) { d.dataset.pics = 1; d.querySelector('.sfbody').prepend(...media(id)); } }; d.addEventListener('toggle', pics); pics(); show(); return d;
  })); bar();
}

/* ---------- martial arts ---------- */
const emblem = id => { const e = el('span', { className: 'sfemb', textContent: MORE[id][0], ariaHidden: 'true' }); e.style.setProperty('--ac', MORE[id][1]); return e; };
const goalName = k => { const g = GOALS.find(x => x[0] === k); return g[hi() ? 2 : 1]; };
function drawArts() {
  const i = hi() ? 2 : 1; $('arts-h').textContent = two('12 martial arts, step by step', '12 मार्शल आर्ट, क़दम दर क़दम'); $('sfArtsP').textContent = two('What do you want? Pick a goal, open an art, and start with its first five lessons today.', 'आपको क्या चाहिए? लक्ष्य चुनें, कला खोलें और आज ही उसके पहले पाँच पाठ शुरू करें।');
  $('sfGoals').replaceChildren(...GOALS.map(g => { const b = el('button', { type: 'button', textContent: g[i], onclick: () => { goal = g[0]; drawArts(); $('sfGoals').querySelector('[aria-pressed=true]').focus(); } }); b.setAttribute('aria-pressed', String(goal === g[0])); return b; }));
  $('sfArts').replaceChildren(...ARTS.filter(a => !goal || MORE[a[0]][2].split(' ').includes(goal)).map(artOf).map(a => el('a', { className: 'sfart', href: '#art-' + a[0] }, emblem(a[0]), el('b', { textContent: a[1] }), el('small', { textContent: a[2] }), el('span', { textContent: a[3] }), el('em', { textContent: U().open }))));
}
function openArt(id) {
  const raw = ARTS.find(a => a[0] === id); $('sfArt').hidden = !raw; $('sfArtList').hidden = !!raw; if (!raw) return;
  const a = artOf(raw), m = MORE[id], u = U(), ticks = new Set(Array.isArray(days[id]) ? days[id] : []), count = el('b'), show = () => count.textContent = `${ticks.size} / 12`;
  const head = el('header', { className: 'sfahead' }, emblem(id), el('div', {}, el('h3', { textContent: a[1] }), el('p', { textContent: `${a[2]} · ${a[3]}` }), el('p', { className: 'sftags' }, el('span', { textContent: CONTACT[m[3]][hi() ? 1 : 0] }), ...m[2].split(' ').map(k => el('span', { textContent: goalName(k) })))));
  const plan = u.w.map((w, k) => el('div', { className: 'sfweek' }, el('b', { textContent: `${u.week} ${k + 1}` }), el('span', { textContent: w }), el('div', {}, ...[0, 1, 2].map(j => { const n = k * 3 + j, b = el('button', { type: 'button', textContent: j + 1, ariaLabel: `${u.week} ${k + 1}, ${u.day} ${j + 1}` }); b.setAttribute('aria-pressed', String(ticks.has(n))); b.onclick = () => { ticks.has(n) ? ticks.delete(n) : ticks.add(n); days[id] = [...ticks]; keep('ams-arts', days); b.setAttribute('aria-pressed', String(ticks.has(n))); show(); }; return b; })))); show();
  $('sfArt').style.setProperty('--ac', m[1]);
  $('sfArt').replaceChildren(el('a', { href: '#arts', className: 'btn', textContent: u.all }), head, el('div', { className: 'sfbody' }, ...media('a-' + id), el('div', {}, el('h4', { textContent: u.five }), el('ol', { className: 'sfsteps' }, ...a[4].map(stepCard)), el('div', { className: 'row' }, el('button', { type: 'button', className: 'pri', textContent: u.coach, onclick: () => openCoach(a[1], a[4], voiceLang()) }), readBtn(u.read, list(a[1], ...a[4]), voiceLang())))),
    el('h4', {}, u.plan + ' · ', count), el('p', { className: 'wktag', textContent: u.planp }), el('div', { className: 'sfplan' }, ...plan),
    el('p', {}, el('b', { textContent: u.need }), m[hi() ? 5 : 4]), el('p', {}, el('b', { textContent: u.good }), a[5]), el('div', { className: 'row' }, el('a', { className: 'btn pri', target: '_blank', rel: 'noopener noreferrer', href: 'https://www.google.com/maps/search/' + encodeURIComponent(raw[1] + ' classes near me'), textContent: u.find })));
}

/* ---------- coach: one big step at a time ---------- */
let co = null, coT = 0; const D = $('sfCoach');
function openCoach(title, steps, l, one, heard = steps) { co = { title, steps, l, one, heard, i: 0 }; const u = U(); D.lang = l; D.dir = ['ur', 'ar'].includes(l) ? 'rtl' : 'ltr'; $('coT').textContent = title; $('coAt').textContent = u.auto; $('coB').textContent = u.back; $('coX').textContent = u.close; $('coV').textContent = u.read; $('coV').hidden = !hasVoice(l); delete $('coV').dataset.l; $('coA').checked = false; D.showModal(); coStep(0); }
function coStep(i) {
  const u = U(); clearInterval(coT); $('coC').textContent = ''; if (i >= co.steps.length) { $('coN').textContent = '✓'; $('coS').textContent = u.done; $('coF').textContent = u.close; co.i = co.steps.length; return; }
  co.i = Math.max(0, i); $('coN').textContent = co.one && !co.i ? co.one : `${u.step} ${co.i + 1} / ${co.steps.length}`; $('coS').textContent = co.steps[co.i]; $('coF').textContent = u.next; $('coB').disabled = !co.i; D.classList.toggle('one', !!co.one && !co.i);
  if ($('coA').checked) { if (hasVoice(co.l)) say(co.heard[co.i], null, co.l); const end = Date.now() + 30000, run = () => { const s = Math.ceil((end - Date.now()) / 1000); $('coC').textContent = s; if (s <= 0) { beep(880, .4); coStep(co.i + 1); } }; run(); coT = setInterval(run, 250); }
}
$('coF').onclick = () => { hush(); co.i >= co.steps.length ? D.close() : coStep(co.i + 1); }; $('coB').onclick = () => { hush(); coStep(co.i - 1); }; $('coX').onclick = () => D.close(); $('coV').onclick = () => say(co.heard[co.i] ?? $('coS').textContent, $('coV'), co.l); $('coA').onchange = () => { audio(); hush(); coStep(co.i); }; D.onclose = () => { clearInterval(coT); hush(); };

/* ---------- sound: one audio context, made on the first press ---------- */
let ac, siren; const audio = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; };
function beep(f, s = .15) { const c = audio(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + s); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + s); }
function alarm(on) {
  $('sfAlarm').textContent = on ? '■ ' + T.ui[4] : '🔔 ' + T.ui[3]; $('sfAlarm').setAttribute('aria-pressed', String(on)); document.documentElement.classList.toggle('sfflash', on);
  if (!on) { siren?.forEach(n => n.stop()); siren = 0; return; }
  const c = audio(), o = c.createOscillator(), l = c.createOscillator(), d = c.createGain(), g = c.createGain(); o.type = 'square'; o.frequency.value = 2100; l.frequency.value = 3; d.gain.value = 700; g.gain.value = .9; l.connect(d).connect(o.frequency); o.connect(g).connect(c.destination); o.start(); l.start(); siren = [o, l]; navigator.vibrate?.([400, 200, 400, 200, 400]);
}
$('sfAlarm').onclick = () => alarm(!siren); addEventListener('pagehide', () => siren && alarm(false));
$('sfLeave').onclick = () => location.replace('https://www.google.com/search?q=weather');
$('sfWhere').onclick = () => {
  const out = $('sfMsg'), t = m => out.textContent = m; if (!navigator.geolocation) return t('This browser cannot give your location.'); t('Finding your location…');
  navigator.geolocation.getCurrentPosition(p => {
    const { latitude: a, longitude: b, accuracy: r } = p.coords, text = `I need help. I am here: https://maps.google.com/?q=${a.toFixed(6)},${b.toFixed(6)} (within ${Math.round(r)} m, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`, q = encodeURIComponent(text);
    const copy = el('button', { type: 'button', textContent: 'Copy', onclick: async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy blocked'; } } });
    out.replaceChildren(el('p', { textContent: `Location found, within ${Math.round(r)} m. Not sent yet: choose how to send it.` }), el('div', { className: 'row' }, el('a', { className: 'btn pri', href: 'https://wa.me/?text=' + q, target: '_blank', rel: 'noopener noreferrer', textContent: 'WhatsApp' }), el('a', { className: 'btn', href: 'sms:?&body=' + q, textContent: 'SMS' }), copy));
  }, e => t(e.code === 1 ? 'Location is off for this site. Allow it in the browser, or tell people the nearest shop or road name.' : 'No location right now. Move near a window and try again.'), { enableHighAccuracy: true, timeout: 12000 });
};

/* ---------- practice timer: 30 s work, 15 s rest ---------- */
let tick; function stop(m) { clearInterval(tick); tick = 0; $('sfGo').textContent = '▶ Start practice'; $('sfClock').textContent = m; }
$('sfGo').onclick = () => {
  if (tick) return stop('Stopped'); const rounds = +$('sfRounds').value; let r = 1, work = true, end = Date.now() + 33000, last = 0; $('sfGo').textContent = '■ Stop'; audio();
  const run = () => { let s = Math.ceil((end - Date.now()) / 1000); if (s <= 0) { if (work && r === rounds) { beep(990, .8); return stop('Done. Drink water.'); } if (work) { work = false; end = Date.now() + 15000; beep(440, .5); } else { work = true; r++; end = Date.now() + 30000; beep(880, .5); } s = Math.ceil((end - Date.now()) / 1000); }
    const ready = r === 1 && work && s > 30; if (s !== last && (s <= 3 || ready)) beep(660, .1); last = s; $('sfClock').textContent = ready ? `Get ready ${s - 30}` : `${work ? 'Round ' + r + ' of ' + rounds : 'Rest'} · ${s}`; };
  run(); tick = setInterval(run, 200);
};
$('sfCredits').replaceChildren(...MEDIA.map(m => el('li', {}, el('a', { href: m.src, target: '_blank', rel: 'noopener noreferrer', textContent: m.cap }), `, by ${m.by}, `, m.lurl ? el('a', { href: m.lurl, target: '_blank', rel: 'license noopener noreferrer', textContent: m.lic }) : m.lic, '. From Wikimedia Commons, shown resized.')));

/* ---------- which part is open: the address decides, so the phone's back button works ---------- */
const HEADS = { Now: 'अभी ख़तरा', Women: 'महिला सुरक्षा', Numbers: 'नंबर', Lessons: '13 पाठ', Arts: 'मार्शल आर्ट' };
function route(move) {
  const h = location.hash.slice(1), s = h.startsWith('s-') && IDS.includes(h.slice(2)) ? h.slice(2) : '', a = h.startsWith('art-') && MORE[h.slice(4)] ? h.slice(4) : '';
  openNow(s); openArt(a); const to = s ? $('sfPanel') : a ? $('sfArt') : h && $(h); if (!to || !move) return;
  if (to.tagName === 'DETAILS') to.open = true; to.scrollIntoView(); if (s || a) to.focus({ preventScroll: true });
}
async function setLang(c) {
  if (ANY[c]) book(c === 'en' || c === 'hi' ? 'safety' : `safety-${c}`, c); const m = await import(`./data/sos/${c}.js`); hush(); lang = c; T = m.default; $('sfLang').value = c; document.querySelectorAll('.sfjump [data-t]').forEach(e => { e.dataset.en ||= e.textContent; e.textContent = hi() ? HEADS[e.dataset.t] : e.dataset.en; });
  $('learn-h').textContent = two('13 lessons, in order', '13 पाठ, क्रम से'); $('sfLearnP').textContent = two('Read the steps, try them slowly with a friend, then practise one step at a time.', 'क़दम पढ़ें, दोस्त के साथ धीरे आज़माएँ, फिर एक-एक क़दम का अभ्यास करें।'); document.querySelector('.sfonly').hidden = ['en', 'hi'].includes(c);
  for (const i of ['learn', 'arts']) $(i).lang = voiceLang(); drawNow(); drawNumbers(); drawLessons(); drawArts(); route(false);
}
$('sfLang').replaceChildren(...LANGS.map(([c, n]) => el('option', { value: c, textContent: n, lang: c }))); $('sfLang').onchange = e => { keep('ams-lang', e.target.value); setLang(e.target.value); };
$('sfLand').replaceChildren(...COUNTRIES.map(c => el('option', { value: c.id, textContent: c.n }))); if (!COUNTRIES.some(c => c.id === land)) land = 'IN'; $('sfLand').value = land;
$('sfLand').onchange = e => { land = e.target.value; setCountry(land); drawNow(); drawNumbers(); route(false); };
let saved = ''; try { saved = localStorage.getItem('ams-lang') || ''; } catch { /* private window */ }
const first = [saved, ...(navigator.languages || [navigator.language || 'en']).map(x => x.slice(0, 2).toLowerCase())].find(x => LANGS.some(l => l[0] === x)) || 'en';
setLang(first).catch(() => setLang('en')).then(() => { route(true); addEventListener('hashchange', () => route(true)); });
