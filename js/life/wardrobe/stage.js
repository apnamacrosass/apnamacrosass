// The upper part of the page: the weather, the wishes, the dressed figure, its layers and the advice.
import { $, el, svg } from '../../kit.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { imperial, num, time as clock, warmth } from '../local.js';
import { OCCASION } from '../names.js';
import { attempt, reason, say } from '../frame.js';
import { field, input } from '../quick.js';
import { key } from '../plan.js';
import { KIND, STYLE, bagOf, coresOf, mineOf, piece } from './kinds.js';
import { chill, choose, need, rainy, snowy, total, verdict } from './warm.js';
import { BUILD, scene } from './figure.js';
import { alone } from './draw.js';
import { here, search, weather } from './weather.js';
import { PLACE, clo, go, link, options, panel } from './window.js';

const MOVES = { wait: w('standing or waiting'), slow: w('walking slowly'), brisk: w('walking fast') }, FEELS = { '-1': w('cold easily'), 0: w('comfortable'), 1: w('warm easily') }, HEADS = { '': w('what the weather asks for'), hijab: w('Hijab'), turban: w('Turban') }, BUILDS = { slim: w('slim'), medium: w('medium'), broad: w('broad') };
const s = { set: { t: 12, wind: 4, rain: 0, uv: 1 }, room: 21, live: null, hour: 0, hand: true, mine: false, list: [], touched: false, tired: {}, place: null, error: '', wish: { fits: 'casual', move: 'slow', feel: 0, style: 'trousers', head: '', build: 'medium', cover: false } };
const inside = () => s.wish.fits === 'home', speed = v => imperial() ? t('{n} mph', { n: num(v * 2.237) }) : t('{n} km/h', { n: num(v * 3.6) });
const now = () => inside() ? { t: s.room, wind: 0, rain: 0, uv: 0, code: -1, day: true } : s.hand || !s.live ? { ...s.set, chance: 0, code: s.set.rain ? s.set.t <= 1 ? 73 : 61 : s.set.uv >= 3 ? 0 : 3, day: true } : s.live[s.hour];
const wish = () => ({ ...s.wish, inside: inside() }), tuck = () => ['formal', 'smart', 'work', 'student'].includes(s.wish.fits), today = () => key();
const hour = at => clock(at.slice(11)), when = i => { const at = s.live[i].at; return i === 0 ? t('Now, {time}', { time: hour(at) }) : at.slice(0, 10) > s.live[0].at.slice(0, 10) ? t('Tomorrow, {time}', { time: hour(at) }) : t('Today, {time}', { time: hour(at) }); };

function propose() {
  const own = s.mine ? mineOf(store.list('wear'), s.wish, today()) : { bag: bagOf(s.wish), cores: coresOf(s.wish) }, old = g => ({ ...g, tired: (g.tired ?? 0) + (s.tired[g.id] ?? 0) });
  return choose(own.bag.map(old), own.cores.map(c => c.map(old)), now(), wish())?.list ?? null;
}
export function paint(fresh = !s.touched) {
  const sky = now(); if (fresh) { s.list = propose() ?? []; s.touched = false; } figure(sky); numbers(sky); layers(); warm(sky); advice(sky); buttons();
}
const nameOf = g => (g.label ?? t(g.name)) + (g.thick ? ` (${t('thick cloth')})` : '');
function figure(sky) {
  const seen = s.list.filter(g => !(['thermtop', 'thermlegs'].includes(g.kind) && !s.list.some(x => x.slot === 'legs' && x.short)) || g.slot === 'thermtop' && !s.list.some(x => ['top', 'set', 'mid', 'outer'].includes(x.slot)));
  $('#fig').replaceChildren(scene(seen, { ...sky, wet: !inside() && rainy(sky), snow: snowy(sky) }, { build: s.wish.build, tuck: tuck(), label: t('A figure without a face that wears: {list}', { list: s.list.map(nameOf).join(', ') }) }));
}

// The numbers of the weather and the slider: the hours of the next day, or the visitor's own weather
function numbers(sky) {
  const line = (name, value) => el('div', null, el('dt', null, name), el('dd', null, value)), box = $('#sky');
  box.replaceChildren(el('p.wa-deg', null, warmth(sky.t)), el('dl', null, inside() ? line(t('Where'), t('in the room')) : [s.live && !s.hand && sky.feel !== undefined ? line(t('Feels like'), warmth(sky.feel)) : null, line(t('Wind'), speed(sky.wind)), line(t('Rain'), s.live && !s.hand ? t('{n} %', { n: num(sky.chance) }) : sky.rain ? t('yes') : t('no')), line(t('UV index'), num(sky.uv))]));
  if (!inside() && s.live && !s.hand) box.append(el('p.wa-from1', null, t('Weather:'), ' ', link('https://open-meteo.com/', 'Open-Meteo')));
}
function sliders() {
  const box = $('#hours'), range = (id, name, low, high, step, value, text, set) => { const out = el('output', { for: id }, text(value)), bar = el('input', { type: 'range', id, min: String(low), max: String(high), step: String(step), value: String(value), 'aria-valuetext': text(value), oninput: () => { set(+bar.value); out.textContent = text(+bar.value); bar.setAttribute('aria-valuetext', text(+bar.value)); paint(); } }); return el('div.wa-range', null, el('label', { for: id }, name), out, bar); };
  if (inside()) { box.replaceChildren(range('room', t('Temperature of the room'), 10, 35, 1, s.room, warmth, v => { s.room = v; })); return; }
  if (s.live && !s.hand) {
    const temps = s.live.map(h => h.t), low = Math.min(...temps), high = Math.max(...temps), n = s.live.length - 1, X = i => (i / Math.max(1, n) * 296 + 2).toFixed(1), Y = v => (44 - (v - low) / Math.max(4, high - low) * 34).toFixed(1), at = v => hour(s.live[temps.indexOf(v)].at);
    const chart = svg('svg', { viewBox: '0 0 300 54', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s.live.map((h, i) => { const from = Math.max(0, X(i) - 5), to = Math.min(300, +X(i) + 5); return h.chance >= 20 ? svg('rect', { class: 'wa-chance', x: from.toFixed(1), width: (to - from).toFixed(1), y: (52 - h.chance * 0.44).toFixed(1), height: (h.chance * 0.44).toFixed(1) }) : null; }), svg('path', { class: 'wa-curve', d: s.live.map((h, i) => `${i ? 'L' : 'M'}${X(i)},${Y(h.t)}`).join(' ') }), svg('line', { class: 'wa-hand', x1: X(s.hour), x2: X(s.hour), y1: 0, y2: 54 }));
    const bar = range('hour', t('When do you go out?'), 0, n, 1, s.hour, when, v => { s.hour = v; for (const k of ['x1', 'x2']) $('.wa-hand', chart).setAttribute(k, X(v)); });
    box.replaceChildren(bar, chart, el('p.dim', null, t('Lowest {a} at {b}, highest {c} at {d}. The bars show the chance of rain.', { a: warmth(low), b: at(low), c: warmth(high), d: at(high) })), el('button.lf-quiet', { type: 'button', onclick: () => { s.set = { t: Math.round(now().t), wind: Math.round(now().wind), rain: rainy(now()) ? 1 : 0, uv: now().uv >= 3 ? 6 : 1 }; s.hand = true; sliders(); paint(); } }, t('Set the weather myself'))); return;
  }
  const tick = (id, name, on, set) => el('label.lf-check', null, el('input', { type: 'checkbox', id, checked: on, onchange: e => { set(e.target.checked); paint(); } }), el('span', null, name));
  box.replaceChildren(...[s.error ? el('p.wa-note', { role: 'status' }, s.error) : s.place ? null : el('p.dim', null, t('This is only an example. Move the sliders, or choose your place for the real weather.')),
    range('temp', t('Temperature'), -25, 45, 1, s.set.t, warmth, v => { s.set.t = v; }), range('wind', t('Wind'), 0, 20, 1, s.set.wind, speed, v => { s.set.wind = v; }),
    el('div.lf-row', null, tick('wet', t('Rain or snow'), Boolean(s.set.rain), v => { s.set.rain = v ? 1 : 0; }), tick('sun', t('Strong sun'), s.set.uv >= 3, v => { s.set.uv = v ? 6 : 1; })),
    s.live ? el('button.lf-quiet', { type: 'button', onclick: () => { s.hand = false; sliders(); paint(); } }, t('Back to the weather of {place}', { place: town() })) : s.error && s.place ? el('button', { type: 'button', onclick: () => load() }, t('Try again')) : null].filter(Boolean));
}

// The clothes of the figure as a list; every piece can be exchanged
function layers() {
  const list = s.list, box = $('#layers'); if (!list.length) { box.replaceChildren(); return; }
  box.replaceChildren(...list.map((g, i) => { const same = others(g), must = ['top', 'legs', 'set'].includes(g.slot), pick = el('select', { 'aria-label': t(PLACE[g.slot]), onchange: () => { const v = pick.value; s.list = v ? list.map((x, k) => k === i ? same.find(o => o.id === v) : x) : list.filter((_, k) => k !== i); s.touched = true; paint(false); $('#layers')?.children[Math.min(i, s.list.length - 1)]?.querySelector('select')?.focus(); } }, same.map(o => el('option', { value: o.id, selected: o.id === g.id }, nameOf(o))), must ? null : el('option', { value: '' }, t('leave it out')));
    return el('li', { 'data-kind': g.kind }, el('button.wa-pic', { type: 'button', 'aria-label': t('About: {name}', { name: nameOf(g) }), onclick: () => go.about(g.kind) }, alone(g.kind, { colour: g.colour })), el('span.wa-slot', null, t(PLACE[g.slot])), pick, el('span.wa-clo', null, g.clo ? num(g.clo, 2) : '')); }), more());
}
function others(g) {
  const slots = g.slot === 'thermtop' && !s.list.some(x => x.slot === 'top') ? ['thermtop', 'top'] : [g.slot], taken = new Set(s.list.filter(x => x !== g).map(x => x.id)), from = s.mine && g.mine ? store.list('wear').length ? mineOf(store.list('wear').map(r => ({ ...r, dirty: false })), s.wish, today()).bag.filter(x => x.mine) : [] : Object.keys(KIND).map(piece);
  const out = from.filter(x => slots.includes(x.slot) && !taken.has(x.id) && (x.slot !== 'robe' || x.id === g.id)); const k = out.findIndex(x => x.id === g.id); if (k < 0) out.unshift(g); else out[k] = g; return out;
}
function more() {
  const free = ['thermtop', 'thermlegs', 'mid', 'outer', 'head', 'neck', 'hands', 'extra'], taken = new Set(s.list.map(x => x.id)), from = s.mine ? mineOf(store.list('wear').map(r => ({ ...r, dirty: false })), { ...s.wish, head: null }, today()).bag.filter(x => x.mine) : Object.keys(KIND).map(piece), list = from.filter(x => free.includes(x.slot) && !taken.has(x.id)); if (!list.length) return null;
  const pick = el('select', { 'aria-label': t('Add a piece'), onchange: () => { const g = list.find(x => x.id === pick.value); if (!g) return; const order = Object.keys(PLACE), at = s.list.findIndex(x => order.indexOf(x.slot) > order.indexOf(g.slot)); s.list = at < 0 ? [...s.list, g] : [...s.list.slice(0, at), g, ...s.list.slice(at)]; s.touched = true; paint(false); $('.wa-more select')?.focus(); } }, el('option', { value: '' }, t('Add a piece')), list.map(x => el('option', { value: x.id }, nameOf(x)))); return el('li.wa-more', null, pick);
}
function warm(sky) {
  const have = total(s.list), want = need(sky.t, inside() ? 0 : sky.wind, s.wish.move, s.wish.feel), say = verdict(have, want), box = $('#warm'), most = 3.6, x = v => `${Math.min(100, Math.max(0, v / most * 100)).toFixed(1)}%`;
  if (!s.list.length) { box.replaceChildren(el('p.wa-note', null, s.mine ? t('For a proposal from your own clothes the page needs at least one clean top with trousers or a skirt, or a dress.') : ''), ...(s.mine ? [el('button.pri', { type: 'button', onclick: () => go.add() }, t('Write down a piece'))] : [])); return; }
  const hot = want < 0.3 && sky.t >= 27, word = say === 'cold' ? s.touched || s.mine ? t('Too thin for this weather') : t('Not enough for a long time outside') : say === 'cool' ? t('A little cool when you stand still') : hot ? t('As light as possible is right') : say === 'warm' ? t('Warmer than needed') : t('Fits the weather');
  box.dataset.say = say; box.replaceChildren(el('p.wa-say', { role: 'status' }, el('b', null, word)), el('div.wa-bar', { 'aria-hidden': 'true' }, el('i.want', { style: `left:${x(want - 0.35)};right:calc(100% - ${x(want + 0.45)})` }), el('i.have', { style: `left:${x(have)}` })), el('p.dim', null, t('The clothes give {a}, needed are about {b}. 1 clo is about a business suit.', { a: clo(have), b: clo(want) })));
}

const WHO = 'https://www.who.int/news-room/fact-sheets/detail/ultraviolet-radiation', HEAT = 'https://www.who.int/news-room/questions-and-answers/item/heatwaves-how-to-stay-cool', NWS = 'https://www.weather.gov/safety/cold-wind-chill-chart';
function advice(sky) {
  const out = [], tip = (text, url, name) => out.push(el('p', null, text, ...(url ? [' ', link(url, name)] : []))), next = s.live && !s.hand && !inside() ? s.live.slice(s.hour, s.hour + 11) : [], cold = chill(sky.t, sky.wind);
  if (!inside()) {
    if (cold <= -28) tip(t('With this wind uncovered skin can freeze within 30 minutes. Cover ears, nose and hands, stay outside only for a short time, and go inside when skin gets numb or pale.'), NWS, 'National Weather Service'); else if (sky.t <= 0) tip(t('Below 0 °C uncovered skin can freeze, and wind makes it faster. Cover ears, nose and hands, keep moving and warm up inside.'), NWS, 'National Weather Service');
    if (sky.t >= 30) tip(t('Heat: thin, loose, light clothes and a wide hat help. Stay in the shade, drink water and rest in the hottest hours.'), HEAT, 'WHO');
    if (sky.uv >= 3) tip(t('From UV index 3 on the WHO advises protection: shade, clothes that cover the skin, a wide hat, sunglasses and sunscreen.'), WHO, 'WHO, 2022');
    if (rainy(sky) && sky.wind >= 11) tip(t('In this wind an umbrella turns over. A raincoat with a hood is better.'));
    const low = next.reduce((a, b) => b.t < a.t ? b : a, next[0] ?? sky), high = next.reduce((a, b) => b.t > a.t ? b : a, next[0] ?? sky), rain = !rainy(sky) && next.find(rainy);
    if (low.t <= sky.t - 5) tip(t('At {time} it will be {t}. Take one more layer with you.', { time: hour(low.at), t: warmth(low.t) })); else if (high.t >= sky.t + 6) tip(t('At {time} it will be {t}. Choose layers that you can take off.', { time: hour(high.at), t: warmth(high.t) })); if (rain) tip(t('Rain is likely around {time}. Take an umbrella or a raincoat.', { time: hour(rain.at) }));
  }
  if (s.wish.fits === 'formal' && s.wish.style === 'trousers' && !s.list.some(g => g.kind === 'blazer')) tip(t('A jacket is usual for business formal. Carry it and put it on inside.'));
  if (s.wish.fits === 'sport') tip(t('You get warm when you start. Take the outer layer off before you sweat and put it on again afterwards.')); $('#tips').replaceChildren(...out.slice(0, 4));
}
function buttons() {
  const own = s.list.filter(g => g.mine), box = $('#do'), b = (text, job, cls = '') => el(`button${cls}`, { type: 'button', onclick: job }, text); $('#fromAll').setAttribute('aria-pressed', String(!s.mine)); $('#fromMine').setAttribute('aria-pressed', String(s.mine));
  box.replaceChildren(...(s.list.length ? [own.length ? b(t('Wear it today'), () => go.wear(own.map(g => g.id)), '.pri') : null, own.length > 1 ? b(t('Save this outfit'), () => go.compose({ parts: own.map(g => g.id), fits: s.wish.fits })) : null, b(t('Another idea'), () => { for (const g of s.list) if (['top', 'legs', 'set', 'mid', 'outer', 'shoes'].includes(g.slot)) s.tired[g.id] = (s.tired[g.id] ?? 0) + 0.18; paint(true); }), s.touched ? b(t('Back to the proposal'), () => { s.tired = {}; paint(true); }, '.lf-quiet') : null] : []).filter(Boolean));
}

// The place: chosen by the visitor, kept only after a yes
const town = () => s.place?.name?.split(',')[0] ?? t('this place');
function placeButton() { const b = $('#place'); b.replaceChildren(el('span', null, s.place ? s.place.name ? town() : t('My position') : t('Choose a place'))); b.title = s.place?.name ?? ''; b.classList.toggle('pri', !s.place); }
async function load() {
  s.error = ''; placeButton(); const box = $('#hours'); box.setAttribute('aria-busy', 'true'); const p = s.place;
  try { const live = await weather(p); if (p !== s.place) return; s.live = live; s.hour = 0; s.hand = false; s.asked = Date.now(); } catch (e) { if (p !== s.place) return; s.live = null; s.hand = true; s.error = reason(e); }
  box.removeAttribute('aria-busy'); sliders(); paint(); keep();
}
function keep() {
  $('.wa-keep')?.remove(); const p = s.place, old = store.me().place; if (!p?.name || (old && old.lat === p.lat && old.lon === p.lon) || s.refused === p.name) return;
  const box = el('div.wa-keep', null, el('p', null, t('Use {place} next time too? It is kept on this device only.', { place: town() })), el('div.lf-row', null, el('button.pri', { type: 'button', onclick: async () => { if (await attempt(() => store.change('me', m => { m.place = { name: p.name, lat: p.lat, lon: p.lon }; }))) { box.remove(); say(t('Place kept.')); } } }, t('Yes, keep it')), el('button', { type: 'button', onclick: () => { s.refused = p.name; box.remove(); } }, t('No')))); $('#hours').before(box);
}
const take = (p, box) => { s.place = p; s.live = null; box.close(); load(); };
function choosePlace() {
  const list = el('ul.wa-places', { 'aria-live': 'polite' }), word = input('q', 'text', { inputmode: 'search', enterkeyhint: 'search', required: true, minlength: 2, maxlength: 80, autocomplete: 'off', placeholder: t('Name of your town') }), state = el('p.lf-bad', { role: 'alert', hidden: true }), wrong = e => { state.hidden = false; state.textContent = reason(e); };
  const form = el('form.lf-form', { onsubmit: async e => { e.preventDefault(); const b = $('.pri', form); b.disabled = true; state.hidden = true; try { const found = await search(word.value.trim()); list.replaceChildren(...(found.length ? found.map(p => el('li', null, el('button', { type: 'button', onclick: () => take(p, box) }, p.name))) : [el('li.dim', null, t('Nothing found. Try the name of a larger town nearby.'))])); } catch (x) { wrong(x); } b.disabled = false; } }, field(t('Town or village'), word), el('div.lf-row', null, el('button.pri', null, t('Search')), el('button', { type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; state.hidden = true; try { take(await here(), box); } catch (x) { wrong(x); } b.disabled = false; } }, t('Use my position'))));
  const old = store.me().place, box = panel(t('Your place'), [form, state, list, el('p.dim', null, t('The search goes to Photon, the weather to Open-Meteo. They get the name or a position rounded to about one kilometre, nothing else from this page.'), ' ', link('https://www.openstreetmap.org/copyright', '© OpenStreetMap')), old ? el('div.lf-row', null, el('button', { type: 'button', onclick: async () => { if (await attempt(() => store.change('me', m => { delete m.place; }))) { s.place = null; s.live = null; s.hand = true; s.error = ''; $('.wa-keep')?.remove(); box.close(); placeButton(); sliders(); paint(); say(t('Place forgotten.')); } } }, t('Forget {place}', { place: old.name }))) : null].filter(Boolean)); word.focus();
}

// The way of dressing is kept in the visitor's settings as short words: style:sari, head:hijab, build:broad, covered
function readWay() { const d = store.me().dress ?? [], of = k => d.find(x => x.startsWith(`${k}:`))?.slice(k.length + 1); Object.assign(s.wish, { style: STYLE[of('style')] ? of('style') : 'trousers', head: ['hijab', 'turban'].includes(of('head')) ? of('head') : '', build: BUILD[of('build')] ? of('build') : 'medium', feel: ['-1', '1'].includes(of('feel')) ? +of('feel') : 0, cover: d.includes('covered') }); }
const keepWay = () => attempt(() => store.change('me', m => { const own = /^(style|head|build|feel):|^covered$/; m.dress = [...(m.dress ?? []).filter(x => !own.test(x)), `style:${s.wish.style}`, ...(s.wish.head ? [`head:${s.wish.head}`] : []), ...(s.wish.build !== 'medium' ? [`build:${s.wish.build}`] : []), ...(s.wish.feel ? [`feel:${s.wish.feel}`] : []), ...(s.wish.cover ? ['covered'] : [])].slice(0, 12); }));
export const way = () => s.wish;
export function useOutfit(parts) { const all = mineOf(store.list('wear').map(r => ({ ...r, dirty: false, off: false })), { ...s.wish, head: null }, today()).bag, list = parts.map(id => all.find(g => g.id === id)).filter(Boolean); if (!list.length) return; const order = Object.keys(PLACE); s.mine = true; s.touched = true; s.list = [...list, ...all.filter(g => !g.mine && ['under', 'socks'].includes(g.kind) && !list.some(x => x.slot === g.slot))].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot)); paint(false); $('.wa-top').scrollIntoView({ block: 'start' }); }

export function stage() {
  readWay(); const set = (id, map, value) => $(id).replaceChildren(...options(Object.fromEntries(Object.entries(map).map(([k, v]) => [k, t(v)])), value)), kinds = Object.fromEntries(Object.entries(STYLE).map(([k, v]) => [k, v.name]));
  set('#fits', OCCASION, s.wish.fits); set('#move', MOVES, s.wish.move); $('#feel').replaceChildren(...['-1', '0', '1'].map(v => el('option', { value: v, selected: +v === s.wish.feel }, t(FEELS[v])))); set('#style', kinds, s.wish.style); set('#head', HEADS, s.wish.head); set('#build', BUILDS, s.wish.build); $('#cover').checked = s.wish.cover;
  $('#wish').addEventListener('submit', e => e.preventDefault());
  $('#wish').addEventListener('change', e => { const x = e.target, before = s.wish.fits; if (!x.name) return; s.wish[x.name] = x.type === 'checkbox' ? x.checked : x.name === 'feel' ? +x.value : x.value; if (x.name === 'fits') { const m = { sport: 'brisk', home: 'wait' }; s.wish.move = m[x.value] ?? (m[before] ? 'slow' : s.wish.move); $('#move').value = s.wish.move; if (before === 'home' || x.value === 'home') sliders(); } s.tired = {}; paint(!s.touched || ['fits', 'style', 'head', 'cover'].includes(x.name)); if (['style', 'head', 'build', 'cover', 'feel'].includes(x.name)) keepWay(); if (['style', 'head', 'fits'].includes(x.name)) go.way?.(x.name); });
  $('#place').addEventListener('click', choosePlace); $('#fromAll').addEventListener('click', () => { s.mine = false; s.tired = {}; paint(true); }); $('#fromMine').addEventListener('click', () => { s.mine = true; s.tired = {}; paint(true); });
  s.place = store.me().place ?? null; placeButton(); sliders(); paint(); if (s.place) load();
  store.on('wear', () => { if (s.mine) { const ids = new Set(store.list('wear').map(r => r.id)); if (s.touched && s.list.every(g => !g.mine || ids.has(g.id))) layers(); else paint(true); } });
  let units = `${imperial()}`; store.on('me', () => { if (`${imperial()}` !== units) { units = `${imperial()}`; sliders(); paint(false); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && s.live && Date.now() - s.asked > 18e5) load(); });
}
