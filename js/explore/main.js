// World Explorer: walk, ride or drive along the real streets of any city, with live time and weather, real photos and real places.
import * as ML from '../vendor/maplibre/maplibre-gl.mjs';
import { Roads, turn, away } from './roads.js';
import { find, where, weather, sunUp, places, photos } from './live.js';
import { CITIES, VIDEOS } from './cities.js';
import { COUNTRIES } from '../data/countries.js';
import { say, canSay } from '../say.js';
import { place } from '../spoken.js';
import { People } from './people.js';

const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k.filter(x => x != null)); return n; };
const KEY = 'ams-explorer', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }, book = { km: 0, found: {}, cities: {}, ...load() }, save = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* private mode: progress lasts for this visit */ } };
if (!book.v) { for (const n in book.cities) { const c = book.cities[n], k = CITIES.find(x => x.n === n); c.lat = k?.lat ?? Math.round(c.lat * 100) / 100; c.lng = k?.lng ?? Math.round(c.lng * 100) / 100; } book.v = 1; save(); } // older passports could hold an exact own location
const MODE = { walk: ['🚶', 17.4, 5], ride: ['🚲', 16.9, 5], drive: ['🚗', 16.3, 2] }, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const metres = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
let map, me, roads = null, st = null, mode = 'walk', rate = 5, going = false, auto = false, want = null, follow = true, pos = [72.8347, 18.922], head = 0, bear = 0, city = null, dirty = false, built = 0, last = 0, spot = [], pics = [], pic = 0, lastPic = null, lastPlaces = null, lastWhere = null, wx = null, target = null, path = null, gps = null, trail = [], token = 0, tab = 'live', seen = new Map(), hudAt = 0, kmSave = 0, begun = 0, failed = { places: false, photos: false }, people = null, real = false, lastFound = null;

const msg = (t, ms = 5000) => { const m = $('exMsg'); m.textContent = t; m.hidden = !t; clearTimeout(msg.t); if (t && ms) msg.t = setTimeout(() => { m.hidden = true; }, ms); };
const press = (id, on) => $(id).setAttribute('aria-pressed', on);

// ---------- streets ----------
function build() {
  if (map.getZoom() < 14 || !map.getSource('openmaptiles') || !roads && !map.areTilesLoaded() && performance.now() - begun < 8000) return; const all = (l) => { const f = map.querySourceFeatures('openmaptiles', { sourceLayer: l }), z = Math.max(...f.map(x => x._z ?? 14)); return f.filter(x => (x._z ?? z) === z); };
  const f = all('transportation'); if (!f.length) return; const r = new Roads(f, all('transportation_name'), mode, pos); if (!r.segs) return; const s = r.snap(pos, st ? head : null); if (!s) return;
  const first = !roads; roads = r; st = s; built = performance.now(); dirty = false; if (first) { pos = r.at(s); head = r.head(s.a, s.b); bear = head; } if (target) plan();
}
function plan() { if (!target || !roads || !st) { path = null; line(); return; } const r = roads.route(st.b, [target.lng, target.lat]); path = r.path; target.end = r.left; line(); }
function line() { const s = map.getSource('exway'); s?.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: path && path.length > 1 ? path.map(i => roads.ll(roads.x[i], roads.y[i])) : [] } }); map.getSource('extrail')?.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: trail.length > 1 ? trail : [] } }); }
function choose(list, s) {
  if (path) { while (path.length && path[0] !== s.b) path.shift(); if (path.length > 1) { const n = list.find(x => x.i === path[1]); if (n) { path.shift(); return n; } } }
  if (want) { const L = want === 'left', t = list.filter(n => L ? n.turn < -28 : n.turn > 28); if (t.length) { want = null; press('exL', false); press('exR', false); return t.sort((a, b) => Math.abs(Math.abs(a.turn) - 85) - Math.abs(Math.abs(b.turn) - 85))[0]; } }
  const k = n => s.b + '>' + n.i; if (auto && list.length > 1) { const v = n => Math.abs(n.turn) / 90 + (seen.get(k(n)) ?? 0) * 1.5 + Math.random() * 0.9; const n = list.sort((a, b) => v(a) - v(b))[0]; seen.set(k(n), (seen.get(k(n)) ?? 0) + 1); return n; }
  return list.sort((a, b) => Math.abs(a.turn) - Math.abs(b.turn))[0];
}
function around() { if (!st) return; [st.a, st.b] = [st.b, st.a]; st.d = st.w - st.d; head = roads.head(st.a, st.b); if (target) plan(); }

// ---------- every frame ----------
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!map) return;
  if (dirty && now - built > 900) build();
  if (going && !gps && roads && st) {
    const v = roads.limit(st, mode) / 3.6 * rate, d = v * dt, ok = roads.move(st, d, choose); pos = roads.at(st); head = roads.head(st.a, st.b); book.km += d / 1000; kmSave += d; if (kmSave > 200) { kmSave = 0; save(); }
    if (!ok) { if (dirty || !map.areTilesLoaded()) msg('Loading the next streets…', 1500); else if (auto || target) around(); else { go(false); msg('This street ends here. Press “Turn round” or choose another way.'); } }
    if (!trail.length || away(trail.at(-1), pos) > 12) { trail.push(pos); if (trail.length > 1500) trail.shift(); line(); }
  }
  me?.setLngLat(pos); const dh = turn(bear, head); bear += dh * Math.min(1, dt * (reduce ? 60 : 3.2)); me?.getElement().style.setProperty('--h', (follow && !gps ? head - bear : head - map.getBearing()) + 'deg');
  people?.frame(now); if (follow) map.jumpTo({ center: pos, bearing: gps ? 0 : bear }); if (now - hudAt > 350) { hudAt = now; hud(); near(); }
}
function hud() {
  const v = going && !gps && st && roads ? roads.limit(st, mode) : 0, n = roads?.name(pos); $('exStreet').textContent = n || (!roads ? 'Loading streets…' : { path: 'Footpath', service: 'Small side road', track: 'Track' }[st?.c] ?? 'Street without a name'); $('exArea').textContent = city?.area && city.area !== city.n ? city.area : '';
  $('exSpeed').textContent = gps ? `Live GPS, accurate to about ${Math.round(gps.acc)} m` : going ? `${v} km/h · time ×${rate}` : 'Stopped'; $('exPos').textContent = `${pos[1].toFixed(5)}, ${pos[0].toFixed(5)}`; if (wx && $('exClock')) $('exClock').textContent = clock();
  $('exSV').href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${pos[1].toFixed(6)},${pos[0].toFixed(6)}&heading=${Math.round(head)}`;
}
const clock = () => new Date(Date.now() + wx.off * 1000).toLocaleTimeString('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', second: '2-digit' });

// ---------- what is near ----------
function near() {
  if (!city || people?.isViewing()) return; const now = performance.now();
  for (const p of spot) if (!book.found[p.id] && away(pos, [p.lng, p.lat]) < 70) { discover(p); break; }
  if (target && away(pos, [target.lng, target.lat]) < 70 || target && path && path.length < 2 && !dirty && target.end < 250) { const t = target; stopTarget(); go(false); if (t.person) return; msg(`You have arrived near ${t.n}.`); if (!book.found[t.id]) discover(t); }
  if (!lastPlaces || away(pos, lastPlaces) > 2200) getPlaces(); if ((!lastPic || away(pos, lastPic) > 130) && now - (getPics.t ?? -1e9) > 7000) getPics(); if (lastWhere && away(pos, lastWhere) > 500 && now - (area.t ?? 0) > 9000) area();
  if (tab === 'places' && now - (near.t ?? 0) > 2000) { near.t = now; list(); }
}
async function area() { area.t = performance.now(); lastWhere = pos; const my = token, w = await where(pos).catch(() => null); if (my === token && w) { city.area = w.area; if (!city.cc) city.cc = w.cc; city.city = w.city; if (city.live) { city.n = w.city ?? city.n; city.live = false; stamp(); } } }
async function getPlaces() { lastPlaces = pos; const my = token; try { const p = await places(pos); if (my !== token) return; failed.places = false; list.ready = true; spot.forEach(x => x.mark?.remove()); spot = p; pins(); } catch { if (my === token) { failed.places = true; setTimeout(() => { if (my === token) lastPlaces = null; }, 60000); } } if (tab === 'places') list(); }
function pins() { for (const p of spot) { const b = el('button', { type: 'button', className: 'expin noinv' + (book.found[p.id] ? ' got' : ''), textContent: book.found[p.id] ? '★' : '?', title: book.found[p.id] ? p.n : 'A place to find' }); b.setAttribute('aria-label', p.n); b.onclick = e => { e.stopPropagation(); card(p); }; p.pin = b; p.mark = new ML.Marker({ element: b }).setLngLat([p.lng, p.lat]).addTo(map); } }
async function getPics() { getPics.t = performance.now(); lastPic = pos; const my = token; try { let p = await photos(pos, 400); if (p.length < 3) p = await photos(pos, 2500); if (my !== token) return; failed.photos = false; pics = p; pic = 0; } catch { if (my === token) { failed.photos = true; pics = []; getPics.t += 50000; } } shot(); if (tab === 'photos') gallery(); }
function shot() { const p = pics[pic], b = $('exShot'); b.hidden = !p; if (!p) return; const i = $('exShotImg'); i.src = p.src; i.alt = p.n; $('exShotCap').textContent = `Real photo, ${metres(away(pos, p.at))} from you${p.year ? ', ' + p.year : ''}`; const c = $('exShotBy'); c.textContent = `${p.by}${p.lic ? ', ' + p.lic : ''}`; Object.assign(c, { href: p.url, target: '_blank', rel: 'noopener' }); }
function discover(p) { book.found[p.id] = { n: p.n, c: city.n, cc: city.cc, t: Date.now() }; lastFound = p.id; save(); p.pin?.classList.add('got'); if (p.pin) p.pin.textContent = '★'; card(p, true); score(); }
function card(p, fresh) {
  $('exHelp').hidden = true;
  const c = $('exCard'), d = away(pos, [p.lng, p.lat]), listen = el('button', { type: 'button', textContent: '🔊 Listen', hidden: !canSay }); listen.onclick = () => say(place(p), listen); if (fresh) go(false);
  c.replaceChildren(el('button', { type: 'button', className: 'x', textContent: '✕', ariaLabel: 'Close', onclick: () => { c.hidden = true; $('exWrap').focus(); } }), ...(p.img ? [el('img', { src: p.img, alt: p.n, className: 'exbig' })] : []), el('h3', { textContent: (fresh ? '★ You found: ' : '') + p.n }), el('p', { textContent: p.about || p.what || 'No description yet.' }), el('div', { className: 'row' }, fresh ? el('button', { type: 'button', className: 'pri', textContent: 'Keep exploring', onclick: () => { c.hidden = true; go(true); $('exWrap').focus(); } }) : el('button', { type: 'button', className: 'pri', textContent: `Go there (${metres(d)})`, onclick: () => goTo(p) }), listen, el('a', { className: 'btn', href: p.url, target: '_blank', rel: 'noopener', textContent: 'Wikipedia ↗' }))); c.hidden = false;
}
function chase(p) { target = p; plan(); if (path?.length > 1) { if (!going) go(true); } else stopTarget(); }
function goTo(p) { people?.unmate(); if (gps) live(false); target = p; seen.clear(); $('exCard').hidden = true; plan(); go(true); follow = true; back(); msg(`On the way to ${p.n}. Follow the yellow line.`); $('exWrap').scrollIntoView({ block: 'nearest' }); $('exWrap').focus({ preventScroll: true }); }
function stopTarget() { target = null; path = null; line(); }

// ---------- side panel ----------
const TABS = [['live', '🕒 Live now'], ['people', '👥 People'], ['places', '📍 Places'], ['photos', '📷 Photos'], ['videos', '🎬 Videos'], ['book', '🛂 Passport']];
function show(t) { tab = t; people?.hide(); for (const [k] of TABS) $('ext-' + k).setAttribute('aria-selected', k === t); const b = $('exBody'); b.replaceChildren(); b.setAttribute('aria-labelledby', 'ext-' + t); ({ live: now, places: list, photos: gallery, videos, book: passport, people: () => people?.panel() })[t](); }
const facts = rows => el('dl', { className: 'pfacts' }, ...rows.filter(r => r[1] != null && r[1] !== '').flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', {}, v)]));
function now() {
  const b = $('exBody'), c = city && COUNTRIES.find(x => x.id === city.cc?.toUpperCase()); if (tab !== 'live') return;
  b.replaceChildren(el('h3', { textContent: city ? `${city.n} now` : 'Choose a city' }), wx ? el('div', {}, wx.ok ? el('p', { className: 'exnow' }, el('span', { textContent: wx.icon }), el('b', { textContent: `${Math.round(wx.t)}°C` }), el('span', { textContent: wx.sky })) : el('p', { textContent: `${wx.day ? '☀️ It is day here.' : '🌙 It is night here.'} The weather service is busy. Try again in a moment.` }), facts([['Local time', el('b', { id: 'exClock', textContent: clock() })], ['Time zone', wx.zone.replace(/_/g, ' ')], ...(wx.ok ? [['Feels like', `${Math.round(wx.feel)}°C`], ['Humidity', `${wx.hum}%`], ['Wind', `${Math.round(wx.wind)} km/h`]] : []), ['Air quality', wx.aqi == null ? '' : `${wx.aqi} (${wx.air})`], ['Sunrise and sunset', wx.ok ? `${wx.rise} and ${wx.set}` : ''], ['Country', c?.n], ['People speak', c?.lang]]), wx.ok ? el('p', { className: 'exsmall', textContent: `Weather from ${wx.at} local time. It is updated every 15 minutes.` }) : '') : el('p', { textContent: now.bad ? 'The weather service is busy or cannot be reached. Try again in a moment.' : 'Loading live weather…' }),
    el('div', { className: 'row' }, el('button', { type: 'button', textContent: '↻ Update', onclick: sky })), el('button', { type: 'button', textContent: '📋 Copy my exact spot', onclick: async e => { const t = `${pos[1].toFixed(6)}, ${pos[0].toFixed(6)}`; try { await navigator.clipboard.writeText(t); e.target.textContent = '✓ ' + t; } catch { e.target.textContent = t; } } }));
}
async function sky() { const my = token; try { const w = await weather(pos); if (my !== token) return; wx = w; now.bad = false; $('exNight').hidden = w.day; } catch { if (my !== token) return; wx = null; now.bad = true; $('exNight').hidden = sunUp(pos[1], pos[0]); } now(); }
function list() {
  if (tab !== 'places') return; const b = $('exBody'), L = spot.map(p => ({ p, d: away(pos, [p.lng, p.lat]) })).sort((a, c) => a.d - c.d), got = L.filter(x => book.found[x.p.id]).length, keep = b.querySelector('.explaces')?.scrollTop ?? 0;
  const ul = el('ul', { className: 'explaces' }, ...L.map(({ p, d }) => el('li', { className: book.found[p.id] ? 'got' : '' }, p.img ? el('img', { src: p.img, alt: '', loading: 'lazy' }) : el('span', { className: 'exno', textContent: '📍' }), el('button', { type: 'button', className: 'exname', onclick: () => card(p) }, el('b', { textContent: (book.found[p.id] ? '★ ' : '') + p.n }), el('span', { textContent: `${metres(d)}${p.what ? ' · ' + p.what : ''}` })), el('button', { type: 'button', textContent: 'Go', ariaLabel: 'Go to ' + p.n, onclick: () => goTo(p) }))));
  b.replaceChildren(el('h3', { textContent: 'Real places around you' }), el('p', { id: 'exPlacesNote', textContent: L.length ? `Found ${got} of ${L.length}. Come within 70 m to collect a place.` : failed.places ? 'Wikipedia is busy or cannot be reached. We try again in a minute.' : lastPlaces && list.ready ? 'No places with an English Wikipedia page within 4 km. Move on or choose another area.' : 'Loading places…' }), ul); ul.scrollTop = keep;
}
function gallery() { if (tab !== 'photos') return; $('exBody').replaceChildren(el('h3', { textContent: 'Real photos from here' }), el('p', { textContent: pics.length ? 'Taken by people at this spot or close to it.' : failed.photos ? 'Wikimedia Commons is busy or cannot be reached. We try again in a minute.' : 'No photos with a location found here yet. Move on a little.' }), el('div', { className: 'expics' }, ...pics.slice(0, 16).map((p, i) => el('figure', {}, el('button', { type: 'button', ariaLabel: 'Show ' + p.n + ' on the map', onclick: () => { pic = i; shot(); } }, el('img', { src: p.src, alt: p.n, loading: 'lazy' })), el('figcaption', {}, `${metres(p.d)}${p.year ? ' · ' + p.year : ''} · `, el('a', { href: p.url, target: '_blank', rel: 'noopener', textContent: `${p.by}${p.lic ? ', ' + p.lic : ''}` })))))); }
function videos() {
  const b = $('exBody'), n = [city?.n, city?.city, city?.city?.replace('New Delhi', 'Delhi')].find(x => VIDEOS[x]) ?? city?.city ?? city?.n ?? 'Mumbai', v = VIDEOS[n] ?? [], q = encodeURIComponent, yt = t => `https://www.youtube.com/results?search_query=${q(t)}`, box = el('div', { className: 'exvid' });
  const play = ([id, t]) => box.replaceChildren(el('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, title: t, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin' }));
  const a = (t, u) => el('a', { className: 'btn', href: u, target: '_blank', rel: 'noopener', textContent: t });
  b.replaceChildren(el('h3', { textContent: `Real video from ${n}` }), v.length ? el('div', { className: 'exvl' }, ...v.map(x => el('button', { type: 'button', textContent: '▶ ' + x[1], onclick: () => play(x) }))) : el('p', { textContent: 'We have no checked video for this city yet. These searches open YouTube.' }), box, el('p', {}, el('a', { className: 'btn', href: 'listen.html', textContent: '📻 Drive and Listen: 3D drive with local radio' })), el('p', {}, el('b', { textContent: 'Search on YouTube' })), el('div', { className: 'row' }, a('🔴 Live cameras', yt(`${n} live camera`) + '&sp=EgJAAQ%253D%253D'), a('🚗 Driving', yt(`driving in ${n} 4K`)), a('🚶 Walking', yt(`${n} walking tour 4K`)), a('🚲 Riding', yt(`${n} cycling ride 4K`))), el('p', { className: 'note', textContent: 'Videos are recordings, except the ones that YouTube marks as live. A video plays in this page only after you press it.' }));
}
function passport() { const f = Object.values(book.found), cs = Object.entries(book.cities).sort((a, b) => b[1].t - a[1].t); $('exBody').replaceChildren(el('h3', { textContent: 'Your passport' }), el('div', { className: 'exnums' }, ...[[f.length, 'places found'], [cs.length, 'cities visited'], [new Set(cs.map(c => c[1].cc).filter(Boolean)).size, 'countries'], [book.km.toFixed(1), 'km travelled']].map(([n, t]) => el('p', {}, el('b', { textContent: n }), t))), el('ul', { className: 'exstamps' }, ...cs.slice(0, 40).map(([n, c]) => el('li', {}, el('button', { type: 'button', textContent: `${n} · ${f.filter(x => x.c === n).length} found`, onclick: () => start({ n, ...c }) })))), el('p', { className: 'note', textContent: 'Saved only in this browser.' }), el('button', { type: 'button', textContent: 'Clear my passport', onclick: e => { if (e.target.dataset.sure) { Object.assign(book, { km: 0, found: {}, cities: {} }); save(); score(); passport(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Press again to clear everything'; } } })); }
const score = () => { $('exScore').textContent = `★ ${Object.keys(book.found).length} found`; }, stamp = () => { if (city?.n) { const r = x => real ? Math.round(x * 10) / 10 : x; book.cities[city.n] = { lng: r(city.lng), lat: r(city.lat), cc: city.cc, sub: city.sub, t: Date.now() }; save(); } };

// ---------- control ----------
function go(on) { if (on && people?.isViewing()) { msg('Choose a city first, then you can move.'); return; } going = on; $('exGo').textContent = on ? '⏸ Stop' : '▶ Go'; press('exGo', on); if (on) { if (gps) live(false); $('exHelp').hidden = true; } }
function setAuto(on) { if (on) people?.unmate(); auto = on; press('exAuto', on); if (on) { stopTarget(); go(true); } }
function setMode(m) { mode = m; for (const k in MODE) press('exm-' + k, k === m); me.getElement().querySelector('b').textContent = MODE[m][0]; setRate(MODE[m][2]); map.easeTo({ zoom: MODE[m][1], duration: 0 }); build(); }
function setRate(r) { rate = r; $('exRate').textContent = `Time ×${r}`; }
function ask(w) { people?.unmate(); want = want === w ? null : w; press('exL', want === 'left'); press('exR', want === 'right'); if (want && target) { stopTarget(); } if (want && !going) go(true); }
function back() { follow = true; $('exBack').hidden = true; if (map.getZoom() < 14) map.jumpTo({ zoom: MODE[mode][1] }); }
function start(p) {
  token++; begun = performance.now(); failed.places = failed.photos = list.ready = false; city = { ...p }; real = !!(p.live || p.quiet); if (!p.quiet) people?.unwatch(); me.getElement().hidden = !!p.quiet; if (gps && !p.live) live(false); pos = [p.lng, p.lat]; roads = st = path = target = wx = null; trail = []; pics = []; lastPic = lastPlaces = null; lastWhere = pos; want = null; seen.clear(); spot.forEach(x => x.mark?.remove()); spot = []; $('exShot').hidden = $('exCard').hidden = true; go(false); setAuto(false); follow = !p.quiet; $('exBack').hidden = true; bear = 0; $('exHits').hidden = true;
  map.jumpTo({ center: pos, zoom: MODE[mode][1] }); dirty = true; line(); if (!p.quiet) { area(); sky(); } if (!real) stamp(); people?.moved(); show(tab); $('exTitle').textContent = p.n; if (!p.quiet) history.replaceState(null, '', real ? location.pathname : `#at=${p.lat.toFixed(5)},${p.lng.toFixed(5)}&n=${encodeURIComponent(p.n)}`);
}
const friend = () => new URLSearchParams(location.hash.slice(1)).get('f');
function live(on) {
  if (!on) { if (gps) navigator.geolocation.clearWatch(gps.id); gps = null; press('exLive', false); $('exLive').textContent = '📍 My live location'; dirty = true; return; }
  if (!navigator.geolocation) { msg('This browser cannot give a location.'); return; } msg('Waiting for your location. Your browser asks you first.', 0); let first = true;
  const id = navigator.geolocation.watchPosition(g => { const q = [g.coords.longitude, g.coords.latitude]; if (first) { first = false; msg('This is your live location. The map moves when you move.'); gps = { id, acc: g.coords.accuracy }; start({ n: 'My location', lng: q[0], lat: q[1], live: true }); press('exLive', true); $('exLive').textContent = '📍 Live: on'; } if (!gps) return; gps.acc = g.coords.accuracy; if (g.coords.heading != null && !isNaN(g.coords.heading)) head = g.coords.heading; if (away(pos, q) > 3) { trail.push(q); line(); } pos = q; }, e => { navigator.geolocation.clearWatch(id); gps = null; press('exLive', false); msg(e.code === 1 ? 'You did not allow the location. Choose a city instead.' : 'Your location could not be found. Try again outside or choose a city.', 8000); }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 });
}
let searchRun = 0;
async function search(q) {
  const h = $('exHits'), my = ++searchRun; q = q.trim(); if (q.length < 2) { h.hidden = true; return; } const own = CITIES.filter(c => c.n.toLowerCase().startsWith(q.toLowerCase())).slice(0, 3), draw = (l, note) => { if (my !== searchRun) return; h.replaceChildren(...l.map(p => el('li', {}, el('button', { type: 'button', onclick: () => { $('exQ').value = ''; start(p); $('exWrap').focus({ preventScroll: true }); } }, el('b', { textContent: p.n }), el('span', { textContent: p.sub ?? '' })))), ...(note ? [el('li', { className: 'exnote', textContent: note })] : [])); h.hidden = false; };
  draw(own, 'Searching the whole world…'); try { const l = await find(q); draw(l, l.length ? '' : 'Nothing found. Check the spelling.'); return l; } catch { draw(own, 'The search service could not be reached. Try again in a moment.'); }
}
async function fromHash() {
  const h = new URLSearchParams(location.hash.slice(1)), at = h.get('at')?.split(',').map(Number), c = h.get('c') && COUNTRIES.find(x => x.id === h.get('c').toUpperCase());
  if (at?.length === 2 && Math.abs(at[0]) <= 85 && Math.abs(at[1]) <= 180) return { n: (h.get('n') || 'Chosen place').slice(0, 60), lat: at[0], lng: at[1] };
  if (c) { const own = CITIES.find(x => x.cc === c.id && c.cap.endsWith(x.n)); if (own) return own; try { const p = (await find(`${c.cap || c.n}, ${c.n}`)).find(x => x.cc?.toUpperCase() === c.id); if (p) return p; } catch { /* the message below tells the visitor */ } setTimeout(() => msg(`The search service is busy, so ${c.cap || c.n} could not be opened. Try again in a moment.`, 9000), 600); }
  const l = Object.entries(book.cities).sort((a, b) => b[1].t - a[1].t)[0]; return !c && l ? { n: l[0], ...l[1] } : CITIES[0];
}

async function init() {
  const link = friend(), p = await fromHash(); pos = [p.lng, p.lat];
  map = new ML.Map({ container: 'exMap', style: 'https://tiles.openfreemap.org/styles/liberty', center: pos, zoom: MODE.walk[1], pitch: 45, maxPitch: 60, keyboard: false, attributionControl: false, fadeDuration: 100 }); window.__exmap = map;
  const m = el('div', { className: 'exme noinv' }, el('i'), el('b', { textContent: '🚶' })); me = new ML.Marker({ element: m }).setLngLat(pos).addTo(map);
  map.on('style.load', () => { for (const l of map.getStyle().layers) if (l.type === 'fill-extrusion') map.setLayoutProperty(l.id, 'visibility', 'none'); const E = { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }; map.addSource('extrail', E); map.addSource('exway', E); map.addLayer({ id: 'extrail', type: 'line', source: 'extrail', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#2563eb', 'line-width': 5, 'line-opacity': 0.55 } }); map.addLayer({ id: 'exway', type: 'line', source: 'exway', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#facc15', 'line-width': 8, 'line-opacity': 0.9 } }); $('exLoad').hidden = true; });
  map.on('sourcedata', e => { if (e.sourceId === 'openmaptiles' && e.tile) dirty = true; }); map.on('idle', () => { if (!roads) dirty = true; }); let bad = 0; map.on('error', e => { if (!map.isStyleLoaded() && !bad++) { $('exLoad').textContent = 'The map service could not be reached. Check your connection and load the page again.'; } });
  const free = () => { follow = false; $('exBack').hidden = false; }; map.on('dragstart', free); map.on('rotatestart', e => { if (e.originalEvent) free(); });
  $('exTabs').append(...TABS.map(([k, t]) => { const b = el('button', { type: 'button', id: 'ext-' + k, textContent: t, onclick: () => show(k) }); b.setAttribute('role', 'tab'); return b; }));
  $('exGo').onclick = () => go(!going); $('exAuto').onclick = () => setAuto(!auto); $('exL').onclick = () => ask('left'); $('exR').onclick = () => ask('right'); $('exU').onclick = around; $('exBack').onclick = back; $('exLive').onclick = () => live(!gps); $('exRate').onclick = () => setRate({ 1: 2, 2: 5, 5: 10, 10: 20, 20: 1 }[rate]); for (const k in MODE) $('exm-' + k).onclick = () => setMode(k);
  $('exB').onclick = () => { const on = $('exB').getAttribute('aria-pressed') !== 'true'; press('exB', on); for (const l of map.getStyle().layers) if (l.type === 'fill-extrusion') map.setLayoutProperty(l.id, 'visibility', on ? 'visible' : 'none'); };
  $('exFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('exWrap').requestFullscreen?.(); $('exNext').onclick = () => { pic = (pic + 1) % pics.length; shot(); }; $('exShotBtn').onclick = () => show('photos');
  $('exRand').onclick = () => start(CITIES[Math.random() * CITIES.length | 0]); $('exChips').append(...CITIES.slice(0, 14).map(c => { const b = el('button', { type: 'button', textContent: c.n, onclick: () => start(c) }); b.dataset.n = c.n; return b; }));
  const sel = $('exCountry'); sel.append(...COUNTRIES.filter(c => c.cap).map(c => el('option', { value: c.id, textContent: `${c.n}: ${c.cap}` }))); sel.onchange = async () => { const id = sel.value; sel.selectedIndex = 0; location.hash = 'c=' + id; };
  let t; $('exQ').oninput = e => { clearTimeout(t); t = setTimeout(() => search(e.target.value), 450); }; $('exForm').onsubmit = async e => { e.preventDefault(); clearTimeout(t); const l = await search($('exQ').value); if (l?.[0]) { $('exQ').value = ''; start(l[0]); } }; document.addEventListener('click', e => { if (!e.target.closest('#exForm')) $('exHits').hidden = true; });
  addEventListener('hashchange', async () => { if (friend()) { people.watch(friend()); return; } if (/[#&](c|at)=/.test(location.hash)) start(await fromHash()); });
  $('exWrap').addEventListener('keydown', e => { if (e.target.closest('input, a, select') || e.ctrlKey || e.metaKey || e.altKey) return; const k = { ArrowUp: () => going || go(true), w: () => going || go(true), ArrowDown: () => going ? go(false) : around(), s: () => going ? go(false) : around(), ArrowLeft: () => ask('left'), a: () => ask('left'), ArrowRight: () => ask('right'), d: () => ask('right'), 1: () => setMode('walk'), 2: () => setMode('ride'), 3: () => setMode('drive') }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k && !e.repeat) k(); if (k) e.preventDefault(); });
  setInterval(() => { if (!document.hidden) sky(); }, 15 * 60e3); addEventListener('pagehide', save); score(); show('live'); setRate(5); press('exm-walk', true); start(p); requestAnimationFrame(tick);
  people = People({ map, el, $, msg, start, chase, open: () => show('people'), title: () => city?.n ?? 'this place', state: () => ({ pos, head, going, real, follow, mode: ['walk', 'ride', 'drive'].indexOf(mode), found: lastFound, street: q => roads?.name(q), place: id => spot.find(x => x.id === id)?.n }) }); if (link) people.watch(link);
}
init().catch(e => { console.error(e); $('exLoad').textContent = 'The map could not start. Your browser may have graphics (WebGL) turned off.'; });
