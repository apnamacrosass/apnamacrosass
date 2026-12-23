// Drive and Listen: a 3D ride through a city, with a live radio station from there.
import { CITIES, flag } from './cities.js';
import { ROADS } from './sim.js';
import { stations } from './radio.js';
import { street as build } from '../world/street.js';
import { traffic } from '../world/traffic.js';
import { vehicle, rng, beams } from '../world/kit.js';
const $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, press = (id, on) => $(id).setAttribute('aria-pressed', String(on));
const LIST = [...CITIES, { n: 'Varanasi', cc: 'IN', land: 'India', side: 'L', tz: 'Asia/Kolkata' }, { n: 'Amsterdam', cc: 'NL', land: 'Netherlands', side: 'R', tz: 'Europe/Amsterdam' }];
let city = null, place = null, list = [], on = -1, token = 0, fails = 0, street = true, S = null, tr = null, me = null, you = null, cars = [], raf = 0, last = 0, pace = 1, view = 0, light = 0, seen = false;
const cv = $('liCanvas'), audio = new Audio(); audio.preload = 'none'; audio.volume = .8;

// ---------- the ride ----------
const LOOP = 1300, MARKS = [{ k: 'signal', y: 330, off: 0 }, { k: 'zebra', y: 610 }, { k: 'signal', y: 960, off: 9 }], LIGHTS = ['city time', 'day', 'evening', 'night', 'rain', 'fog'], PACE = { slow: .6, normal: 1, fast: 1.6 };
const hour = () => Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', ...(city.tz ? { timeZone: city.tz } : {}) }).format(new Date()));
const sky = () => light ? ['', 'day', 'dusk', 'night', 'rain', 'fog'][light] : (h => h < 6 || h > 18 ? 'night' : h < 9 ? 'morning' : h > 16 ? 'dusk' : 'day')(hour());
let T0 = 0; const red = m => (T0 + m.off) % 24 < 7;
function scene() {
  S?.close(); const lanes = Math.min(4, ROADS[city.n]?.[0] ?? 3), R = rng(city.n.length * 7 + 1), IN = city.cc === 'IN', mix = IN ? ['car', 'auto', 'bike', 'auto', 'car', 'bus', 'suv', 'bike', 'taxi', 'truck'] : ['car', 'taxi', 'suv', 'car', 'van', 'bus', 'car', 'truck'], cx = l => (l - (lanes - 1) / 2) * 3.3;
  S = build(cv, { city, lanes, side: city.side ?? 'R', length: LOOP, marks: MARKS, light: sky(), loop: true, seed: 5 }); S.red = red; S.stops = y => MARKS.some(m => m.k === 'signal' && red(m) && y - m.y > 9 && y - m.y < 12); tr = traffic(S, city.cc);
  const L = { bus: 10.5, truck: 8, van: 5.2, suv: 4.6, auto: 2.8, bike: 2 }; cars = []; for (let l = 0; l < lanes; l++) for (let y = 8 + R() * 10; y < 175; y += 17 + R() * 20) { const kind = mix[Math.floor(R() * mix.length)]; cars.push({ kind, hue: Math.floor(R() * 8), l: L[kind] ?? 4.2, lane: l, x: cx(l), y, v: 8, max: (9 + R() * 3.5) * (['bus', 'truck', 'auto'].includes(kind) ? .82 : 1) }); }
  you = { y: 0, l: 4.6, lane: lanes >> 1, x: cx(lanes >> 1), v: 6, max: 11, me: true, wait: 0 }; cars = cars.filter(c => c.lane !== you.lane || Math.abs(c.y - you.y) > 11); me = vehicle('suv', 0, city.cc); S.scene.add(me); beams(S, me); S.cam.position.set(you.x, 4, 11); S.lanes = lanes; S.cx = cx; seen = false;
}
function step(dt) {
  T0 += dt; const all = [...cars, you]; for (const c of all) { let gap = 200, lv = 0; for (const o of all) if (o !== c && o.lane === c.lane && o.y > c.y) { const q = o.y - c.y - (o.l + c.l) / 2; if (q < gap) { gap = q; lv = o.v; } } for (const m of MARKS) if (m.k === 'signal' && red(m)) for (const y of [m.y, m.y + LOOP]) { const q = y - 3.4 - c.y - c.l / 2; if (q > -1 && q < gap) { gap = q; lv = 0; } }
    const top = c.max * (c.me ? pace : 1), vt = Math.min(top, Math.max(0, (gap - 2) * .75 + lv * .75)); c.v = Math.max(0, c.v + Math.max(-7, Math.min(2.2, (vt - c.v) * 1.6)) * dt); c.y += c.v * dt; c.x += Math.sign(S.cx(c.lane) - c.x) * Math.min(Math.abs(S.cx(c.lane) - c.x), dt * 1.5);
    if (c.me && gap < 24 && lv < top * .8 && gap > 0 && (c.wait += dt) > 1.6 && c.v > 1.5) { const to = [1, -1].map(d => c.lane + d).find(l => l >= 0 && l < S.lanes && cars.every(o => o.lane !== l || o.y - c.y > 20 || o.y - c.y < -11)); if (to !== undefined) { c.lane = to; c.wait = -4; } } }
  for (const c of cars) { if (c.y < you.y - 32 || c.y > you.y + 185) { const to = c.y < you.y ? you.y + 165 : you.y - 24; if (all.every(o => o === c || o.lane !== c.lane || Math.abs(o.y - to) > 14)) { c.y = to; c.v = 8; } } }
  if (you.y > LOOP) { for (const c of all) c.y -= LOOP; for (const a of S.crowd) a.w.y -= LOOP; S.cam.position.z += LOOP; }
}
function loop(now) {
  raf = requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; if (!S || document.hidden || !seen) return; for (let t = dt; t > 1e-4; t -= 1 / 40) step(Math.min(t, 1 / 40));
  const c = S.cam, x = you.x, z = -you.y, sw = Math.sin(now / 1900) * .012, turn = (S.cx(you.lane) - x) * -.05; me.position.set(x, 0, z); me.rotation.y = turn; me.children.forEach(o => { if (o.isMesh) o.visible = view > 0; }); tr.sync(cars, dt, you.y); S.live(dt, you.y);
  if (view === 0) { c.position.set(x + (city.side === 'L' ? .35 : -.35), 1.62 + Math.abs(sw) * .6, z - .9); c.lookAt(x + sw * 20 - turn * 20, 1.55, z - 30); } else if (view === 1) { c.position.x += (x * .85 - c.position.x) * Math.min(1, dt * 4); c.position.y += (3.5 - c.position.y) * Math.min(1, dt * 4); c.position.z = z + 9.5; c.lookAt(x * .9, 1.6, z - 12); } else { const a = now / 9000; c.position.set(x + Math.sin(a) * 9 * .7, 3.4 + Math.sin(a * .7) * 1.4, z + Math.cos(a) * 11); c.lookAt(x, 1.5, z - 2); }
  const f = cv.clientHeight > cv.clientWidth ? 74 : 60; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } S.wide = view === 2; S.draw(dt, { x, z: z - 24 }); $('liKmh').textContent = Math.round(you.v * 3.6); if (eng) { eng.f.frequency.setTargetAtTime(110 + you.v * 26, ac.currentTime, .2); if (Math.random() < dt * (city.cc === 'IN' ? .16 : .03)) horn(); }
}
new IntersectionObserver(e => { seen = e[0].isIntersecting; last = performance.now(); }).observe(cv);
// street sound, made in the browser
let ac = null, eng = null; const hum = () => { if (eng) eng.g.gain.setTargetAtTime(street && !document.hidden ? (on >= 0 && !audio.paused ? .025 : .09) : 0, ac.currentTime, .2); };
function wake() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext ?? window.webkitAudioContext)(); const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * .97 + (Math.random() * 2 - 1) * .03; d[i] = v * 9; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0; s.connect(f).connect(g).connect(ac.destination); s.start(); eng = { f, g }; hum(); } catch { ac = null; } }
function horn() { if (!street || document.hidden || !ac) return; const t = ac.currentTime, g = ac.createGain(), p = ac.createStereoPanner?.(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(on >= 0 ? .008 : .022, t + .02); g.gain.setValueAtTime(.01, t + .22); g.gain.linearRampToValueAtTime(0, t + .3); for (const h of [420, 530]) { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = h * (.9 + Math.random() * .2); o.connect(g); o.start(t); o.stop(t + .32); } if (p) { p.pan.value = Math.random() * 1.6 - .8; g.connect(p).connect(ac.destination); } else g.connect(ac.destination); }
addEventListener('pointerdown', wake); document.addEventListener('visibilitychange', hum);

function choose(c) { city = place = c; chips(); clock(); radio(); $('liWhere').textContent = `${flag(c.cc)} ${c.n}, ${c.land}`; cancelAnimationFrame(raf); scene(); seen = true; last = performance.now(); raf = requestAnimationFrame(loop); history.replaceState(null, '', '?city=' + encodeURIComponent(c.n)); }
function chips() { $('liCities').replaceChildren(...LIST.map(c => el('button', { type: 'button', ariaPressed: String(c === city), onclick: () => choose(c) }, `${flag(c.cc)} ${c.n}`))); const b = $('liCities').querySelector('[aria-pressed=true]'); if (b) $('liCities').scrollLeft = b.offsetLeft - $('liCities').clientWidth / 2; }
function clock() { if (!city) return; const d = new Date(), f = o => new Intl.DateTimeFormat('en-GB', { ...o, ...(city.tz ? { timeZone: city.tz } : {}) }).format(d); $('liTime').textContent = f({ hour: '2-digit', minute: '2-digit' }); $('liDay').textContent = f({ weekday: 'short' }); }

// ---------- radio ----------
const say = t => { $('liRadioNote').textContent = t; };
async function radio() {
  const my = ++token, was = on >= 0 && !audio.paused; tune(-1); list = []; rows(); say('Looking for radio stations…');
  try { const l = await stations(place.n, place.cc); if (my !== token) return; list = l; rows(); say(l.length ? `${l.filter(s => s.near).length ? 'Stations from ' + place.n + ' first, then ' : 'Popular stations in '}${place.land}. Press one to listen.` : 'No station found for this city.'); if (was && l.length) { fails = 0; tune(0); } } catch { if (my === token) say('The radio list cannot be reached right now. You can still drive.'); }
}
function rows() { $('liRadio').replaceChildren(...list.map((s, i) => el('li', {}, el('button', { type: 'button', ariaPressed: String(i === on), onclick: () => { fails = 0; tune(i === on ? -1 : i); } }, el('span', { textContent: i === on ? '⏸' : '▶' }), el('span', {}, s.n, el('small', { textContent: [s.near ? 'near ' + place.n : '', s.tag || s.lang].filter(Boolean).join(' · ') })))))); $('liPlay').textContent = on >= 0 ? '⏸ Stop radio' : '📻 Play radio'; press('liPlay', on >= 0); hum(); }
function tune(i) { const at = $('liRadio').scrollTop; on = i; if (i < 0) { $('liNow').textContent = ''; audio.pause(); audio.removeAttribute('src'); audio.load(); } else { audio.src = list[i].url; say(`Opening ${list[i].n}…`); const my = i, t = token; audio.play().catch(e => { if (on === my && t === token && e.name !== 'AbortError') bad(); }); } rows(); $('liRadio').scrollTop = at; }
let busy = 0; function bad() { if (on < 0 || Date.now() - busy < 300) return; busy = Date.now(); const s = list[on]; if (++fails < 6 && list.length > 1) { const n = (on + 1) % list.length; tune(n); say(`${s.n} does not answer. Trying ${list[n].n}…`); } else { tune(-1); say('These stations do not answer right now. Press another one.'); } }
audio.addEventListener('playing', () => { if (on < 0) return; fails = 0; say(`Live: ${list[on].n}`); $('liNow').textContent = `📻 ${list[on].n}`; hum(); }); audio.addEventListener('error', () => { if (audio.getAttribute('src')) bad(); });

$('liPlay').onclick = () => { if (on >= 0) tune(-1); else if (list.length) { fails = 0; tune(0); } else if (city) radio(); };
$('liStreet').onclick = () => { street = !street; press('liStreet', street); hum(); }; $('liVol').oninput = e => audio.volume = e.target.value / 100;
$('liSpeed').onclick = () => { const k = Object.keys(PACE), i = (k.findIndex(n => PACE[n] === pace) + 1) % 3; pace = PACE[k[i]]; $('liSpeed').textContent = `Speed: ${k[i]}`; };
$('liView').onclick = () => { view = (view + 1) % 3; $('liView').textContent = '🎥 ' + ['Driver', 'Behind', 'Around'][view]; }; $('liLight').onclick = () => { light = (light + 1) % 6; $('liLight').textContent = `Light: ${LIGHTS[light]}`; scene(); seen = true; };
$('liFull').hidden = !document.fullscreenEnabled; $('liFull').onclick = () => $('liGame').requestFullscreen?.().catch(() => {});
$('liRand').onclick = () => { let c; do c = LIST[Math.floor(Math.random() * LIST.length)]; while (c === city); choose(c); };
$('liForm').onsubmit = e => { e.preventDefault(); const t = $('liOwn').value.trim().slice(0, 60); if (!t) return; const known = LIST.find(c => c.n.toLowerCase() === t.toLowerCase()); if (known) { choose(known); return; } place = { n: t, cc: '', land: 'that area' }; radio(); };
document.addEventListener('visibilitychange', clock); setInterval(clock, 15000); window.__lis = { get you() { return you; }, get S() { return S; } };
const want = new URLSearchParams(location.search).get('city'); choose(LIST.find(c => c.n.toLowerCase() === want?.toLowerCase()) ?? LIST[0]);
