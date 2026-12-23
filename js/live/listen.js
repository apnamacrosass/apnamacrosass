// Drive and Listen: a real drive through a city, with a radio station from there.
import { CITIES, flag } from './cities.js';
import { CITIES as PLACES, VIDEOS } from '../explore/cities.js';
import { player, videoId } from './player.js';
import { stations } from './radio.js';
const $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, press = (id, on) => $(id).setAttribute('aria-pressed', String(on));
const LIST = CITIES.map(c => { const have = new Set(c.v.map(v => v[0])), more = (VIDEOS[c.n] ?? []).filter(v => !have.has(v[0])); return { ...c, v: [...c.v, ...more] }; });
for (const n in VIDEOS) if (!LIST.some(c => c.n === n)) { const p = PLACES.find(c => c.n === n); if (p) LIST.push({ n, cc: p.cc, land: p.sub, lat: p.lat, lng: p.lng, tz: { Varanasi: 'Asia/Kolkata', Amsterdam: 'Europe/Amsterdam' }[n], v: VIDEOS[n] }); }
let city = null, pick = 0, rate = 1, list = [], on = -1, token = 0, fails = 0, own = false, street = true;
const audio = new Audio(); audio.preload = 'none'; audio.volume = .8;
const vid = player($('liVid'), { onFail: c => { if (own) { note(c === 101 || c === 150 ? 'The owner of this video does not allow other websites to show it. Open it on YouTube instead.' : 'This video cannot be played.'); return; } if (++pick < city.v.length) play(); else note('The videos of this city cannot be shown right now. Try another city.'); } });
const note = t => { $('liNote').textContent = t; $('liNote').hidden = !t; };
function by(id, title, who) { $('liBy').hidden = false; $('liBy').replaceChildren('Video: ', el('a', { href: 'https://www.youtube.com/watch?v=' + id, target: '_blank', rel: 'noopener', textContent: title }), who ? ` by ${who} on YouTube` : ' on YouTube'); }
function play() { note(''); const v = city.v[pick]; vid.load(v[0], `Real drive in ${city.n}: ${v[1]}`, own ? 0 : 60); vid.sound(street ? 40 : 0); vid.play(true); vid.rate(rate); by(...v); kinds(); }
function kinds() { $('liVideos').replaceChildren(...city.v.map((v, i) => el('button', { type: 'button', ariaPressed: String(i === pick), title: v[1], onclick: () => { pick = i; play(); } }, (/walk/i.test(v[1]) ? '🚶 ' : /bike|bicycle|cycl/i.test(v[1]) ? '🚲 ' : /night/i.test(v[1]) ? '🌙 ' : '🚗 ') + (v[1].length > 34 ? v[1].slice(0, 32) + '…' : v[1])))); }
function choose(c) { own = false; city = c; pick = 0; chips(); play(); clock(); radio(); $('liMore').replaceChildren(...[['🔴 Live cameras', `${c.n} live camera`, '&sp=EgJAAQ%253D%253D'], ['🚗 More drives', `driving in ${c.n} 4K`, ''], ['🌙 At night', `${c.n} night drive 4K`, ''], ['🌧️ In the rain', `${c.n} rain drive 4K`, '']].map(([t, q, s]) => el('a', { className: 'btn', target: '_blank', rel: 'noopener', textContent: t, href: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}${s}` }))); history.replaceState(null, '', '?city=' + encodeURIComponent(c.n)); }
function chips() { $('liCities').replaceChildren(...LIST.map(c => el('button', { type: 'button', ariaPressed: String(c === city), onclick: () => choose(c) }, `${flag(c.cc)} ${c.n}`))); $('liCities').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
function clock() { if (!city) return; const d = new Date(), f = o => new Intl.DateTimeFormat('en-GB', { ...o, ...(city.tz ? { timeZone: city.tz } : {}) }).format(d); $('liWhere').textContent = `${flag(city.cc)} ${city.n}, ${city.land}`; $('liTime').textContent = f({ hour: '2-digit', minute: '2-digit' }); $('liDay').textContent = f({ weekday: 'long', day: 'numeric', month: 'long' }) + ' there now'; }

// ---------- radio ----------
const say = t => { $('liRadioNote').textContent = t; };
async function radio() {
  const my = ++token, was = on >= 0 && !audio.paused; tune(-1); list = []; draw(); say('Looking for radio stations…');
  try { const l = await stations(city.n, city.cc); if (my !== token) return; list = l; draw(); say(l.length ? `${l.filter(s => s.near).length ? 'Stations from ' + city.n + ' first, then ' : 'Popular stations in '}${city.land}. Press one to listen.` : 'No station found for this city.'); if (was && l.length) { fails = 0; tune(0); } } catch { if (my === token) say('The radio list cannot be reached right now. The sound of the street still works.'); }
}
function draw() { $('liRadio').replaceChildren(...list.map((s, i) => el('li', {}, el('button', { type: 'button', ariaPressed: String(i === on), onclick: () => { fails = 0; tune(i === on ? -1 : i); } }, el('span', { textContent: i === on ? '⏸' : '▶' }), el('span', {}, s.n, el('small', { textContent: [s.near ? 'near ' + city.n : '', s.tag || s.lang].filter(Boolean).join(' · ') })))))); $('liPlay').textContent = on >= 0 ? '⏸ Stop radio' : '📻 Play radio'; press('liPlay', on >= 0); }
function tune(i) { const at = $('liRadio').scrollTop; on = i; if (i < 0) { audio.pause(); audio.removeAttribute('src'); audio.load(); } else { audio.src = list[i].url; say(`Opening ${list[i].n}…`); const my = i, t = token; audio.play().catch(e => { if (on === my && t === token && e.name !== 'AbortError') bad(); }); } draw(); $('liRadio').scrollTop = at; }
let busy = 0; function bad() { if (on < 0 || Date.now() - busy < 300) return; busy = Date.now(); const s = list[on]; if (++fails < 6 && list.length > 1) { const n = (on + 1) % list.length; tune(n); say(`${s.n} does not answer. Trying ${list[n].n}…`); } else { tune(-1); say('These stations do not answer right now. Press another one.'); } }
audio.addEventListener('playing', () => { if (on < 0) return; fails = 0; say(`Live: ${list[on].n}`); if (street) setStreet(false); }); audio.addEventListener('error', () => { if (audio.getAttribute('src')) bad(); });
function setStreet(v) { street = v; press('liStreet', v); vid.sound(v ? 40 : 0); }

$('liPlay').onclick = () => { if (on >= 0) tune(-1); else if (list.length) { fails = 0; tune(0); } else if (city) radio(); };
$('liStreet').onclick = () => setStreet(!street); $('liVol').oninput = e => audio.volume = e.target.value / 100;
$('liSpeed').onclick = () => { rate = { 0.5: 1, 1: 1.5, 1.5: 2, 2: 0.5 }[rate]; vid.rate(rate); $('liSpeed').textContent = `Speed ×${rate}`; };
$('liRand').onclick = () => { let c; do c = LIST[Math.floor(Math.random() * LIST.length)]; while (c === city); choose(c); };
$('liForm').onsubmit = e => { e.preventDefault(); const t = $('liOwn').value.trim(); if (!t) return; const known = LIST.find(c => c.n.toLowerCase() === t.toLowerCase()); if (known) { choose(known); return; } const id = videoId(t); if (id) { own = true; city = { ...(city ?? LIST[0]), v: [[id, 'your video', '']] }; pick = 0; play(); note('Your own YouTube video. The radio and the clock stay with the last city.'); return; }
  const q = encodeURIComponent(`driving in ${t} 4K`); $('liNote').hidden = false; $('liNote').replaceChildren(`We have no checked video for “${t.slice(0, 60)}” yet. `, el('a', { href: `https://www.youtube.com/results?search_query=${q}`, target: '_blank', rel: 'noopener', textContent: 'Find a drive on YouTube' }), ', copy its link and paste it here. It then plays on this page.'); };
document.addEventListener('visibilitychange', clock); setInterval(clock, 15000);
const want = new URLSearchParams(location.search).get('city'); choose(LIST.find(c => c.n.toLowerCase() === want?.toLowerCase()) ?? LIST[0]);
