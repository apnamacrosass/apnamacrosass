// Safety page: self-defence lessons, martial arts guide, practice timer, loud alarm, location message.
// "Learned" marks stay in this browser (key ams-safety). Nothing here contacts anyone by itself.
import { LESSONS, ARTS, HELP } from './data/safety.js';
import { MEDIA } from './data/safetyMedia.js';
import { say, canSay } from './say.js';
const $ = i => document.getElementById(i), KEY = 'ams-safety', el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
let done = []; try { const d = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(d)) done = d; } catch { /* first visit */ }
const isNum = n => /^\d+$/.test(n);
$('sfHelp').replaceChildren(...HELP.filter(h => isNum(h[0])).map(([n, a, b]) => el('a', { className: 'sfnum' + (n === '112' ? ' big' : ''), href: 'tel:' + n, ariaLabel: `Call ${n}, ${a}, ${b}` }, el('b', { textContent: n }), el('span', { textContent: a }), el('small', { textContent: b }))));

// Pictures come from Wikimedia Commons only when a lesson or an art is opened; a clip only after you press play.
function media(id) {
  const l = MEDIA.filter(m => m.at.includes(id)); if (!l.length) return [];
  return [el('div', { className: 'sfmedia' + (l.length > 1 ? ' many' : '') }, ...l.map(m => {
    const lost = () => pic.replaceWith(el('p', { className: 'sflost' }, 'This did not load. ', el('a', { href: m.src, target: '_blank', rel: 'noopener noreferrer', textContent: 'Open it on Wikimedia Commons ↗' })));
    const pic = m.v ? Object.assign(el('video', { poster: m.f, controls: true, muted: true, playsInline: true, preload: 'none', width: m.w, height: m.h }, ...m.v.map(u => el('source', { src: u, type: u.endsWith('.mov') ? 'video/mp4' : u.endsWith('.ogv') ? 'video/ogg' : 'video/webm' }))), { ariaLabel: m.alt }) : el('img', { alt: m.alt, loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer', width: m.w, height: m.h, onerror: () => lost(), src: m.f });
    if (m.v) pic.lastChild.onerror = () => lost();
    return el('figure', {}, pic, el('figcaption', { textContent: `${m.v ? '▶ ' : ''}${m.cap}. ${m.by}, ${m.lic}.` }));
  }))];
}
function bar() { const n = done.filter(d => LESSONS.some(l => l[0] === d)).length; $('sfDone').textContent = `${n} of ${LESSONS.length} learned`; $('sfBar').style.width = n / LESSONS.length * 100 + '%'; }
function voice(text) { const b = el('button', { type: 'button', textContent: '🔊 Read aloud' }); b.onclick = () => say(text, b); b.hidden = !canSay; return b; }
$('sfLessons').replaceChildren(...LESSONS.map(([id, t, when, steps, bad, drill], i) => {
  const ok = el('button', { type: 'button', className: 'pri' }), show = () => { const y = done.includes(id); ok.textContent = y ? '✓ Learned' : 'Mark as learned'; ok.setAttribute('aria-pressed', String(y)); d.classList.toggle('ok', y); };
  ok.onclick = () => { done = done.includes(id) ? done.filter(x => x !== id) : [...done, id]; try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private window */ } show(); bar(); };
  const d = el('details', { className: 'card sfles', id: 'l-' + id, open: i === 0 }, el('summary', {}, el('b', { textContent: t }), el('small', { textContent: when })), el('div', { className: 'sfbody' }, el('div', {}, el('ol', {}, ...steps.map(s => el('li', { textContent: s }))), el('p', {}, el('b', { textContent: 'Common mistake: ' }), bad), el('p', {}, el('b', { textContent: 'Practise: ' }), drill), el('div', { className: 'row' }, ok, voice([t.replace(/^\d+\. /, ''), ...steps, 'Common mistake. ' + bad, 'Practise. ' + drill].join('. '))))));
  const pics = () => { if (d.open && !d.dataset.pics) { d.dataset.pics = 1; d.querySelector('.sfbody').prepend(...media(id)); } }; d.addEventListener('toggle', pics); pics(); show(); return d;
}));
function art(id) {
  const a = ARTS.find(x => x[0] === id) || ARTS[0];
  [...$('sfArts').children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === a[0])));
  $('sfArt').replaceChildren(el('h3', { textContent: `${a[1]} · ${a[2]}` }), el('p', { className: 'wktag', textContent: 'Good for: ' + a[3] }), el('div', { className: 'sfbody' }, ...media('a-' + a[0]), el('div', {}, el('h4', { textContent: 'Your first five lessons' }), el('ol', {}, ...a[4].map(s => el('li', { textContent: s }))), el('p', {}, el('b', { textContent: 'A good first class: ' }), a[5]),
    el('div', { className: 'row' }, el('a', { className: 'btn pri', target: '_blank', rel: 'noopener noreferrer', href: 'https://www.google.com/maps/search/' + encodeURIComponent(a[1] + ' classes near me'), textContent: 'Find a class near you ↗' }), voice([a[1], ...a[4]].join('. '))))));
}
$('sfArts').replaceChildren(...ARTS.map(a => { const b = el('button', { type: 'button', textContent: a[1], onclick: () => art(a[0]) }); b.dataset.id = a[0]; return b; }));

// sound: one audio context, made on the first press
let ac, siren; const audio = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; };
function beep(f, s = .15) { const c = audio(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + s); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + s); }
function alarm(on) {
  $('sfAlarm').textContent = on ? '■ Stop alarm' : '🔔 Loud alarm'; $('sfAlarm').setAttribute('aria-pressed', String(on)); document.documentElement.classList.toggle('sfflash', on);
  if (!on) { siren?.forEach(n => n.stop()); siren = 0; return; }
  const c = audio(), o = c.createOscillator(), l = c.createOscillator(), d = c.createGain(), g = c.createGain(); o.type = 'square'; o.frequency.value = 2100; l.frequency.value = 3; d.gain.value = 700; g.gain.value = .9; l.connect(d).connect(o.frequency); o.connect(g).connect(c.destination); o.start(); l.start(); siren = [o, l]; navigator.vibrate?.([400, 200, 400, 200, 400]);
}
$('sfAlarm').onclick = () => alarm(!siren); addEventListener('pagehide', () => siren && alarm(false));
$('sfWhere').onclick = () => {
  const out = $('sfMsg'), t = m => out.textContent = m; if (!navigator.geolocation) return t('This browser cannot give your location.'); t('Finding your location…');
  navigator.geolocation.getCurrentPosition(p => {
    const { latitude: a, longitude: b, accuracy: r } = p.coords, text = `I need help. I am here: https://maps.google.com/?q=${a.toFixed(6)},${b.toFixed(6)} (within ${Math.round(r)} m, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`, q = encodeURIComponent(text);
    const copy = el('button', { type: 'button', textContent: 'Copy', onclick: async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy blocked'; } } });
    out.replaceChildren(el('p', { textContent: `Location found, within ${Math.round(r)} m. Not sent yet: choose how to send it.` }), el('div', { className: 'row' }, el('a', { className: 'btn pri', href: 'https://wa.me/?text=' + q, target: '_blank', rel: 'noopener noreferrer', textContent: 'WhatsApp' }), el('a', { className: 'btn', href: 'sms:?&body=' + q, textContent: 'SMS' }), copy));
  }, e => t(e.code === 1 ? 'Location is off for this site. Allow it in the browser, or tell people the nearest shop or road name.' : 'No location right now. Move near a window and try again.'), { enableHighAccuracy: true, timeout: 12000 });
};

// practice timer: 30 s work, 15 s rest
let tick; function stop(m) { clearInterval(tick); tick = 0; $('sfGo').textContent = '▶ Start practice'; $('sfClock').textContent = m; }
$('sfGo').onclick = () => {
  if (tick) return stop('Stopped'); const rounds = +$('sfRounds').value; let r = 1, work = true, end = Date.now() + 33000, last = 0; $('sfGo').textContent = '■ Stop'; audio();
  const run = () => { let s = Math.ceil((end - Date.now()) / 1000); if (s <= 0) { if (work && r === rounds) { beep(990, .8); return stop('Done. Drink water.'); } if (work) { work = false; end = Date.now() + 15000; beep(440, .5); } else { work = true; r++; end = Date.now() + 30000; beep(880, .5); } s = Math.ceil((end - Date.now()) / 1000); }
    const ready = r === 1 && work && s > 30; if (s !== last && (s <= 3 || ready)) beep(660, .1); last = s; $('sfClock').textContent = ready ? `Get ready ${s - 30}` : `${work ? 'Round ' + r + ' of ' + rounds : 'Rest'} · ${s}`; };
  run(); tick = setInterval(run, 200);
};
$('sfCredits').replaceChildren(...MEDIA.map(m => el('li', {}, el('a', { href: m.src, target: '_blank', rel: 'noopener noreferrer', textContent: m.cap }), `, by ${m.by}, `, m.lurl ? el('a', { href: m.lurl, target: '_blank', rel: 'license noopener noreferrer', textContent: m.lic }) : m.lic, '. From Wikimedia Commons, shown resized.')));
bar(); art(ARTS[0][0]);
const open = () => { const d = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } }; addEventListener('hashchange', open); open();
if (['#arts', '#help'].includes(location.hash)) requestAnimationFrame(() => document.querySelector(location.hash).scrollIntoView());
