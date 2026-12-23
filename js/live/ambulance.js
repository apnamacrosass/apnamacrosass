// Ambulance Run: the page. The city, the traffic and the people are 3D; the rules are in sim.js.
import { CITIES, flag } from './cities.js';
import { game, RUNS, UP, PRICE } from './sim.js';
import { street } from '../world/street.js';
import { traffic } from '../world/traffic.js';
import { ambulance, beams } from '../world/kit.js';
const $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, LIST = CITIES.slice(0, 20), KEY = 'ams_ambulance';
let book = {}; try { book = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* a private window */ }
const stars = (c, r) => Math.min(3, Math.max(0, Number(book[c.n]?.[r]) || 0)), open = (c, r) => r === 0 || stars(c, r - 1) > 0, total = () => LIST.reduce((s, c) => s + [0, 1, 2].reduce((a, r) => a + stars(c, r), 0), 0);
const coins = () => Math.max(0, Number(book._coins) || 0), ups = () => book._up ?? {}, save = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* not saved in a private window */ } };
let city = LIST.find(c => c.n.toLowerCase() === new URLSearchParams(location.search).get('city')?.toLowerCase()) ?? LIST[0], run = 0, g = null, raf = 0, last = 0, tries = 0, msgT = 0, sirenOn = true, S = null, cars = null, me = null, walkers = new Map(), px = 0, shake = 0, view = 0;
const cv = $('amCanvas'), press = (id, on) => $(id).setAttribute('aria-pressed', String(on));

// ---------- siren, made in the browser ----------
let ac = null, osc = null, amp = null;
function siren() { const on = !!g && !g.over && g.siren && sirenOn && !document.hidden; if (on && !ac) { try { ac = new (window.AudioContext ?? window.webkitAudioContext)(); osc = ac.createOscillator(); amp = ac.createGain(); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; osc.type = 'sawtooth'; amp.gain.value = 0; osc.connect(f).connect(amp).connect(ac.destination); osc.start(); } catch { ac = null; } } if (!ac) return; ac.resume?.(); amp.gain.setTargetAtTime(on ? .045 : 0, ac.currentTime, .05); if (on) osc.frequency.setTargetAtTime(820 + 420 * Math.sin(performance.now() / (g.call > 0 ? 160 : 620)), ac.currentTime, .03); }
function call() { if (!g?.announce()) return; const s = window.speechSynthesis; if (!s || !sirenOn) return; const hi = city.cc === 'IN', v = s.getVoices().find(v => v.lang.toLowerCase().startsWith(hi ? 'hi' : 'en')), u = new SpeechSynthesisUtterance(hi && v ? 'कृपया एम्बुलेंस को रास्ता दीजिए' : 'Please give way to the ambulance'); if (v) { u.voice = v; u.lang = v.lang; } u.rate = 1.1; s.cancel(); s.speak(u); }

// ---------- screens ----------
// ---------- the 3D street ----------
function build(r) {
  S?.close(); walkers.clear(); S = street(cv, { city, lanes: g.lanes, side: city.side, length: g.run.dist, marks: g.marks, light: ['morning', 'day', 'night'][r], seed: r + 1 }); S.red = m => g.isRed(m); S.stops = y => g.marks.some(m => m.k === 'signal' && g.isRed(m) && y - m.y > 9 && y - m.y < 12);
  cars = traffic(S, city.cc, { busy: r === 1 ? 1.3 : 1 }); me = ambulance(); S.scene.add(me); beams(S, me); px = g.x; S.cam.position.set(g.x, 5, 12); $('amGame')._s = S;
}
const VIEWS = ['Behind', 'Driver', 'High'], nextView = () => { view = (view + 1) % 3; $('amView').textContent = `🎥 ${VIEWS[view]}`; };
function draw(dt) {
  const t = performance.now(), side = (g.x - px) / Math.max(.001, dt); px = g.x; me.position.set(g.x, 0, -g.y); me.rotation.y += (Math.max(-.2, Math.min(.2, -side / Math.max(6, g.v))) - me.rotation.y) * Math.min(1, dt * 8); me.rotation.z = -me.rotation.y * .22; me.rotation.x = (g.brake ? -.018 : g.gas && g.v < 20 ? .012 : 0);
  const fl = g.siren && Math.floor(t / 110) % 4; me.lamps[0].material.color.set(g.siren && fl < 2 ? 0xff2a2a : 0x4a0d0d); me.lamps[1].material.color.set(g.siren && fl > 1 ? 0x2f7bff : 0x0d1f4a); me.beam.color.set(fl < 2 ? 0xff3030 : 0x3070ff); me.beam.intensity = g.siren ? (S.L.night ? 1.4 : .7) : 0;
  cars.sync([...g.cars, ...g.cross.map(c => Object.assign(c, { ry: -c.dir * Math.PI / 2 }))], dt, g.y); S.live(dt, g.y);
  for (const m of g.marks) if (m.who && !walkers.has(m)) { const l = []; walkers.set(m, l); for (let i = 0; i < Math.min(4, m.who.n); i++) S.walker().then(a => a && l.push(a)); }
  for (const [m, l] of walkers) l.forEach((a, i) => { a.o.visible = !!m.who; if (!m.who) return; a.play(m.who.wait ? 'idle' : 'walk', 1.15); a.o.position.x = m.who.x - i * 1.05; a.o.position.z = -m.y + (i % 2 ? .7 : -.6); a.o.rotation.y = -Math.PI / 2; a.step(dt); });
  const c = S.cam, k = 1 - Math.exp(-dt * 6), tall = cv.clientHeight > cv.clientWidth, up = view === 2 ? 17 : tall ? 6.2 : 4.4, back = view === 2 ? 15 : (tall ? 12.5 : 10) + g.v * .06; shake = Math.max(0, shake - dt * 2);
  if (view === 1) { c.position.set(g.x + (city.side === 'L' ? .4 : -.4), 1.98, -g.y - 1.75); c.lookAt(g.x - me.rotation.y * 14, 1.7, -g.y - 30); } else { if (Math.abs(c.position.z + g.y) > 60) c.position.z = -g.y + back; c.position.x += (g.x * .82 - c.position.x) * k; c.position.y += (up - c.position.y) * k; c.position.z += (-g.y + back - c.position.z) * (1 - Math.exp(-dt * 14)); c.lookAt(g.x * .86, view === 2 ? 0 : 1.7, -g.y - (view === 2 ? 9 : 13)); }
  if (shake > 0) { c.position.x += (Math.random() - .5) * shake * .5; c.position.y += (Math.random() - .5) * shake * .3; } me.visible = view !== 1; const fov = (tall ? 68 : 56) + g.v * .35; if (Math.abs(c.fov - fov) > .3) { c.fov = fov; c.updateProjectionMatrix(); }
  S.draw(dt, { x: g.x, z: -g.y - 24 });
}

// ---------- screens ----------
function msg(t) { const m = $('amMsg'); m.textContent = t; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => m.hidden = true, 1900); }
function chips() { $('amCities').replaceChildren(...LIST.map(c => { const n = [0, 1, 2].filter(r => stars(c, r)).length; return el('button', { type: 'button', ariaPressed: String(c === city), onclick: () => { city = c; menu(); } }, `${flag(c.cc)} ${c.n} `, el('i', { textContent: '★'.repeat(n), ariaLabel: `${n} of 3 levels done` })); })); $('amTotal').textContent = `${total()} of ${LIST.length * 9} stars`; }
function panel(...k) { $('amPanel').replaceChildren(...k); $('amPanel').hidden = false; }
function menu() {
  stop(); document.body.classList.remove('driving'); $('amMsg').hidden = true; chips(); g = game(city, 0, 1); build(0); view = 0; $('amView').textContent = '🎥 Behind'; hud();
  const idle = now => { if (!g || g.over || document.body.classList.contains('driving')) return; const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; if (!document.hidden) { draw(dt); } raf = requestAnimationFrame(idle); }; last = performance.now(); raf = requestAnimationFrame(idle);
  panel(el('h2', { textContent: `${flag(city.cc)} ${city.n}` }), el('p', { textContent: 'A patient is on board. Get through the traffic to the hospital in time.' }), el('div', { className: 'runs' }, ...RUNS.map((r, i) => el('button', { type: 'button', disabled: !open(city, i), onclick: () => begin(i) }, el('span', { textContent: `${i + 1}. ${r.n} · ${(r.dist / 1000).toFixed(1)} km` }), el('span', { textContent: open(city, i) ? '★'.repeat(stars(city, i)) + '☆'.repeat(3 - stars(city, i)) : '🔒' })))), el('button', { type: 'button', textContent: `🔧 Garage · 🪙 ${coins()}`, onclick: garage }), el('ul', {}, el('li', { textContent: 'Keep the siren on: drivers move aside.' }), el('li', { textContent: 'Change lanes to the emptiest side.' }), el('li', { textContent: 'Slow down at red signals, crossings and speed breakers.' }), el('li', { textContent: 'Green corridor turns the signals ahead green for a short time.' })));
}
function garage() {
  const c = coins(), u = ups(); panel(el('h2', { textContent: '🔧 Garage' }), el('p', { textContent: `🪙 ${c} coins. You earn coins in every run.` }), el('div', { className: 'runs gar' }, ...Object.entries(UP).map(([k, [n, i, t]]) => { const v = Math.min(3, u[k] | 0), p = PRICE[v]; return el('button', { type: 'button', disabled: v > 2 || c < p, ariaLabel: `${n}, step ${v} of 3. ${t}. ${v > 2 ? 'Complete' : `Costs ${p} coins`}`, onclick: () => { book._coins = c - p; book._up = { ...u, [k]: v + 1 }; save(); garage(); } }, el('span', {}, `${i} ${n} ${'●'.repeat(v)}${'○'.repeat(3 - v)}`, el('small', { textContent: t })), el('span', { textContent: v > 2 ? 'Complete' : `🪙 ${p}` })); })), el('button', { type: 'button', className: 'pri', textContent: 'Back to the levels', onclick: menu }));
}
function begin(r) { stop(); run = r; g = game(city, r, 1 + (tries++), ups()); g.siren = true; build(r); press('amSiren', true); $('amPanel').hidden = true; $('amMsg').hidden = true; document.body.classList.add('driving'); last = performance.now(); raf = requestAnimationFrame(loop); msg(coarse ? 'Hold Go. Tap Left or Right to change lane.' : 'Hold the up arrow to drive. Left and right change lane.'); cv.focus({ preventScroll: true }); $('amGame').scrollIntoView({ block: 'nearest' }); }
const coarse = matchMedia('(pointer: coarse)').matches;
function stop() { cancelAnimationFrame(raf); if (g) g.over ??= 'left'; siren(); }
function finish() {
  siren(); $('amMsg').hidden = true; const won = g.over === 'saved', best = stars(city, run), pay = (won ? 40 + g.stars * 25 + run * 10 : 5) + g.helped * 2; if (won && g.stars > best) (book[city.n] ??= {})[run] = g.stars; book._coins = coins() + pay; save(); chips();
  const i = LIST.indexOf(city), more = won && run < 2 ? el('button', { type: 'button', className: 'pri', textContent: `Next: ${RUNS[run + 1].n}`, onclick: () => begin(run + 1) }) : won ? el('button', { type: 'button', className: 'pri', textContent: `Next city: ${LIST[(i + 1) % LIST.length].n}`, onclick: () => { city = LIST[(i + 1) % LIST.length]; menu(); } }) : null;
  panel(el('h2', { textContent: won ? 'You reached the hospital!' : 'Too late this time' }), won ? el('p', { className: 'big', textContent: '★'.repeat(g.stars) + '☆'.repeat(3 - g.stars), ariaLabel: g.stars + ' of 3 stars' }) : '', el('p', { textContent: won ? `The patient is at ${Math.round(g.patient)}%. Time ${clock(g.t)}, ${g.helped} vehicles made way, ${g.crashes} ${g.crashes === 1 ? 'mistake' : 'mistakes'}.` : `You were ${Math.round(g.run.dist - g.y)} m away. Keep the siren on, press Announce when you are stuck, and look for the emptiest lane.` }), el('p', { textContent: `🪙 +${pay} coins. You have ${coins()}.` }), el('div', { className: 'row', style: 'justify-content:center' }, more ?? '', el('button', { type: 'button', textContent: '🔧 Garage', onclick: garage }), el('button', { type: 'button', className: won ? '' : 'pri', textContent: 'Play again', onclick: () => begin(run) }), el('button', { type: 'button', textContent: 'All levels', onclick: menu })));
  $('amPanel').querySelector('.pri')?.focus({ preventScroll: true });
}
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function hud() { const p = g?.patient ?? 100; $('amSpeed').textContent = Math.round((g?.v ?? 0) * 3.6); $('amDist').textContent = g ? Math.max(0, Math.round(g.run.dist - g.y)) + ' m' : '–'; $('amTime').textContent = clock(g?.t ?? 0); $('amPat').textContent = Math.round(p) + '%'; const b = $('amBar'); b.style.transform = `scaleX(${p / 100})`; b.style.background = p > 45 ? '#22c55e' : p > 22 ? '#f59e0b' : '#ef4444'; const c = $('amCall'), w = Math.ceil(g?.call ?? 0); c.disabled = w > 0; c.querySelector('b').textContent = w > 0 ? w + ' s' : 'Announce'; const n = $('amGreen'), t = Math.ceil(g?.greenT ?? 0); n.disabled = !t && !g?.greens; n.setAttribute('aria-pressed', String(t > 0)); n.querySelector('b').textContent = t ? t + ' s' : `Green ${g?.greens ?? 0}`; }
function loop(now) {
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; if (!g || document.hidden) { raf = requestAnimationFrame(loop); return; }
  for (let t = dt; t > 1e-4; t -= 1 / 60) g.step(Math.min(t, 1 / 60));
  for (const e of g.log.splice(0)) { msg(e.text); if (e.k === 'crash' || e.k === 'people') { shake = 1; navigator.vibrate?.(160); } if (e.k === 'hump') shake = .6; }
  draw(dt); hud(); siren(); if (g.over) { finish(); return; } raf = requestAnimationFrame(loop);
}

// ---------- control ----------
const steer = d => { if (g && !g.over) g.steer(d); }, toggle = () => { if (!g) return; g.siren = !g.siren; press('amSiren', g.siren); siren(); };
const holdKey = (id, k) => { const b = $(id), set = on => e => { if (on) e.preventDefault(); if (g) g[k] = on; }; b.addEventListener('pointerdown', set(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) b.addEventListener(n, set(false)); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') set(true)(e); }); b.addEventListener('keyup', set(false)); };
holdKey('amGas', 'gas'); holdKey('amBrake', 'brake'); $('amL').onclick = () => steer(-1); $('amR').onclick = () => steer(1); $('amSiren').onclick = toggle; $('amCall').onclick = call; $('amGreen').onclick = () => g?.green();
$('amSound').onclick = () => { sirenOn = !sirenOn; press('amSound', sirenOn); $('amSound').textContent = sirenOn ? '🔊 Sound on' : '🔇 Sound off'; if (!sirenOn) window.speechSynthesis?.cancel(); siren(); }; $('amMenu').onclick = menu; $('amView').onclick = nextView;
cv.addEventListener('pointerdown', e => { if (g && !g.over) steer(e.offsetX < cv.clientWidth / 2 ? -1 : 1); });
addEventListener('keydown', e => { if (!g || g.over || e.target.closest?.('input,select,textarea,a') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'arrowup' || k === 'w') g.gas = true; else if (k === 'arrowdown' || k === 's') g.brake = true; else if (!e.repeat && (k === 'arrowleft' || k === 'a')) steer(-1); else if (!e.repeat && (k === 'arrowright' || k === 'd')) steer(1); else if (!e.repeat && k === 'q') toggle(); else if (!e.repeat && k === 'e') call(); else if (!e.repeat && k === 'g') g.green(); else return; e.preventDefault(); });
addEventListener('keyup', e => { if (!g) return; const k = e.key.toLowerCase(); if (k === 'arrowup' || k === 'w') g.gas = false; if (k === 'arrowdown' || k === 's') g.brake = false; });
addEventListener('blur', () => { if (g) g.gas = g.brake = false; }); document.addEventListener('visibilitychange', () => { siren(); last = performance.now(); }); addEventListener('resize', () => { if (S && (!g || g.over)) S.draw(0); });
$('amFull').hidden = !document.fullscreenEnabled; $('amFull').onclick = () => $('amGame').requestFullscreen?.().catch(() => {});
window.__amb = { begin, get g() { return g; } };
menu();
