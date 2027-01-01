// Barbers and salons nearby, from OpenStreetMap through photon.komoot.io. Asked only after a press; sent is a position rounded to about
// 100 metres (or the words of a search), nothing else. The answers of one visit are kept in memory, so nothing is asked twice.
import { $, el } from '../../kit.js';
import { t, w } from '../words.js';
import { num, way } from '../local.js';
import { attempt } from '../frame.js';
import { input } from '../quick.js';
import * as store from '../store.js';
import { link } from './window.js';

const HOST = 'https://photon.komoot.io', NOWAY = w('The search for places cannot be reached right now. Please try again later, or look at the map directly.');
const trouble = why => Object.assign(new Error(why), { why }), near = v => Math.round(v * 1000) / 1000, seen = new Map();
async function ask(url) {
  if (seen.has(url)) return seen.get(url); let answer;
  try { answer = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(12000) }); } catch { throw trouble(NOWAY); }
  if (!answer.ok) throw trouble(NOWAY); let d; try { d = await answer.json(); } catch { throw trouble(NOWAY); } if (!Array.isArray(d?.features)) throw trouble(NOWAY); seen.set(url, d.features); return d.features;
}
const word = (v, n = 80) => { const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''; return s.length > n ? `${s.slice(0, n - 1).trim()}…` : s; }, spot = f => { const [lon, lat] = f?.geometry?.coordinates ?? []; return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null; };
export function distance(a, b) { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))); }
export function read(features, from) {
  const known = new Set(), KIND = { N: 'node', W: 'way', R: 'relation' };
  return features.map(f => { const p = f?.properties ?? {}, at = spot(f), name = word(p.name); if (!at || !name) return null; const road = [word(p.street), word(p.housenumber, 12)].filter(Boolean).join(' '), town = [word(p.postcode, 12), word(p.city ?? p.district ?? p.county)].filter(Boolean).join(' '), mark = `${name}|${road || `${at.lat.toFixed(4)},${at.lon.toFixed(4)}`}`.toLowerCase(); if (known.has(mark)) return null; known.add(mark);
    return { name, where: [road, town].filter(Boolean).join(', '), km: distance(from, at), url: KIND[p.osm_type] && /^\d+$/.test(p.osm_id) ? `https://www.openstreetmap.org/${KIND[p.osm_type]}/${p.osm_id}` : `https://www.openstreetmap.org/?mlat=${at.lat}&mlon=${at.lon}#map=18/${at.lat}/${at.lon}` }; }).filter(Boolean).sort((a, b) => a.km - b.km);
}
const salons = async (from, km) => read(await ask(`${HOST}/reverse?lat=${near(from.lat)}&lon=${near(from.lon)}&radius=${km}&limit=50&lang=en&osm_tag=shop:hairdresser`), from).filter(x => x.km <= km * 1.05);
export async function towns(text) { const known = new Set(); return (await ask(`${HOST}/api/?lang=en&limit=8&layer=city&q=${encodeURIComponent(text.slice(0, 80))}`)).map(f => { const p = f?.properties ?? {}, at = spot(f), name = [...new Set([word(p.name), word(p.state), word(p.country)])].filter(Boolean).join(', ').slice(0, 80); return at && name && !known.has(name) && known.add(name) ? { name, ...at } : null; }).filter(Boolean); }
const here = () => new Promise((yes, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => yes({ name: t('your position'), lat: p.coords.latitude, lon: p.coords.longitude }), () => no(trouble(w('The browser did not give a position. Please search for your town instead.'))), { timeout: 15000, maximumAge: 6e5 }) : no(trouble(w('This browser knows no position. Please search for your town instead.'))));

let from = null, radius = 3, all = [], shown = 10, turn = 0;
const box = () => $('#salons'), wait = text => box().replaceChildren(el('p.dim', null, text));
async function look(place, km = radius) {
  const my = ++turn; from = place; radius = km; shown = 10; wait(t('Looking around {place} …', { place: place.name })); let found = null;
  const ok = await attempt(async () => { found = await salons(place, km); }); if (my !== turn) return; if (!ok) return wait(t(NOWAY)); all = found; list();
}
function list() {
  const wide = [1, 3, 10, 25].find(n => n > radius), more = wide ? el('button', { type: 'button', onclick: () => look(from, wide) }, t('Look within {way}', { way: way(wide) })) : null;
  box().replaceChildren(...[el('p', { tabindex: '-1' }, all.length ? t('{n} entries within {way} of {place}, the nearest first.', { n: num(all.length), way: way(radius), place: from.name }) : t('The map shows no barber or salon within {way} of {place}. That does not mean that there is none.', { way: way(radius), place: from.name })),
    all.length ? el('ul.gr-places', null, all.slice(0, shown).map(x => el('li', null, el('span.gr-way', null, x.km < .095 ? t('here') : way(x.km < 10 ? x.km : Math.round(x.km))), el('div', null, el('b', null, x.name), x.where ? el('p', null, x.where) : null), link(x.url, t('Map'))))) : null,
    el('div.lf-row', null, ...[all.length > shown ? el('button', { type: 'button', onclick: () => { shown += 10; list(); } }, t('Show more')) : null, all.length < 50 ? more : null].filter(Boolean)), el('p.dim', null, link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors'), '. ', t('Volunteers draw this map, so places can be missing or closed. There are no ratings here; opening hours and prices you hear from the salon itself.'))].filter(Boolean));
}
export function places() {
  const q = input('q', 'text', { inputmode: 'search', enterkeyhint: 'search', required: true, minlength: 2, maxlength: 80, autocomplete: 'off', placeholder: t('Name of your town') }), hits = el('ul.gr-hits', { 'aria-live': 'polite' }), home = store.me().place;
  const form = el('form.gr-find', { onsubmit: async e => { e.preventDefault(); hits.replaceChildren(el('li.dim', null, t('Looking …'))); let found = null; const ok = await attempt(async () => { found = await towns(q.value.trim()); }, form); hits.replaceChildren(...!ok ? [] : found.length ? found.map(p => el('li', null, el('button', { type: 'button', onclick: () => { hits.replaceChildren(); q.value = p.name; look(p); } }, p.name))) : [el('li.dim', null, t('No town with this name was found. Please check the spelling.'))]); } }, el('label.gr-f', null, el('span', null, t('Town')), q), el('button', null, t('Search')));
  $('#where').replaceChildren(...[el('div.lf-row', null, ...[home ? el('button', { type: 'button', onclick: () => look(home) }, t('Around {place}', { place: home.name })) : null, el('button', { type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; await attempt(async () => look(await here())); b.disabled = false; } }, t('Use my position'))].filter(Boolean)), form, hits].filter(Boolean));
}
