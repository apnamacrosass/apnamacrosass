// What all parts of the food page share: the food table, the reference values, the visitor and the plate. The plate stands in the address of the page, so it comes back after a reload.
import { attempt } from '../frame.js';
import { byId, country, currency, exchange, grams, imperial, lang, money, num, rates } from '../local.js';
import { key } from '../plan.js';
import * as store from '../store.js';
import { both, t, w } from '../words.js';
import { bill, energy, fits, gap, needs, PARTS, person, price, readPlate, setFor, table, write } from './calc.js';
import { NUT } from './names.js';

const kept = {}; export const data = name => kept[name] ??= fetch(new URL(`../../../data/life/${name}.json`, import.meta.url)).then(r => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json(); }).catch(e => { delete kept[name]; throw e; });
export const S = { db: null, needs: null, cost: null, rates: null, plate: [], sample: false, view: 'plate', chosen: null, about: null, people: 1 };
const heard = new Set(); export const listen = fn => { heard.add(fn); }; export const tell = what => { for (const fn of heard) fn(what); };

export const who = () => ({ ...person(store.me()), shy: store.me().diet ? RARE[region()] ?? [] : ['beef', 'pork', 'goat', 'lamb', 'liver', ...(region() === 'india' ? ['egg', 'chicken', 'chicken-leg', ...S.db.foods.filter(f => f.kind === 'fish').map(f => f.id)] : [])] }), guide = () => S.needs ? setFor(S.needs, country(), store.me().guide) : null, kcal = () => { const e = S.needs && energy(S.needs.energy, who()); return e ? (e.low + e.high) / 2 : 2000; }, want = () => S.needs ? needs(S.needs, guide(), who(), undefined, kcal()) : {};
export const name = id => both(S.db.by[id].name), short = id => name(id).split(/,| \(| \/ /)[0], low = text => lang() === 'en' ? text.charAt(0).toLowerCase() + text.slice(1) : text, inText = id => low(short(id)), and = list => new Intl.ListFormat(lang(), { type: 'conjunction' }).format(list.map(low)); // names inside a sentence are written small
export const digits = v => v >= 100 ? 0 : v >= 10 ? 0 : v >= 1 ? 1 : 2, amount = (n, v) => `${num(v, NUT[n][2] ? digits(v) : v < 1 ? 1 : 0)}\u00a0${NUT[n][1]}`, percent = x => `${num(Math.round(x * 100))}\u00a0%`, reach = (n, a, b) => `${num(a, NUT[n][2] ? digits(b) : 0)} – ${amount(n, b)}`, goalText = (n, g) => g.as === 'range' || g.plus ? reach(n, g.low, g.high) : amount(n, g.v); // number and unit stay on one line

// foods that many people of a region do not eat: never suggested there, but everybody finds them in the lists
export const rare = cc => RARE[region(cc)] ?? [];
const RARE = { india: ['beef', 'pork'], orient: ['pork'] };

// ---- the plate
const keep = () => { const u = new URL(location.href); if (S.plate.length && !S.sample) u.searchParams.set('plate', write(S.plate)); else u.searchParams.delete('plate'); if (S.people > 1) u.searchParams.set('people', S.people); else u.searchParams.delete('people'); history.replaceState(history.state, '', u); };
// how many people eat along: for the shopping list and the costs. In the address, so that a list can be passed on, and among the settings for the next visit
const heads = n => Math.max(1, Math.min(30, n || 1));
export const people = n => { S.people = heads(n); keep(); tell('people'); attempt(() => store.change('me', me => { me.people = S.people; })); };
// the settings without the number of people: that number changes only two places of the page
export const settings = () => JSON.stringify(store.me(), (k, v) => ['people', 'made', 'stamp'].includes(k) ? undefined : v);
export const today = () => { const all = {}; for (const e of store.day(key()).eat ?? []) for (const { id, g } of e.food ?? []) if (S.db.by[id]) all[id] = (all[id] ?? 0) + g; return Object.entries(all).map(([id, g]) => ({ id, g })); };
export const shown = () => S.view === 'day' ? today() : S.plate;
export function lay(list, sample = false) { S.plate = list.map(p => ({ id: p.id, g: p.g })); S.sample = sample; S.view = 'plate'; if (S.chosen?.kind === 'food' && !list.some(p => p.id === S.chosen.id)) S.chosen = null; keep(); tell('plate'); }
export const amountOf = id => S.plate.find(p => p.id === id)?.g ?? 0;
export function put(id, g) { const list = S.plate.filter(p => p.id !== id || g > 0).map(p => p.id === id ? { id, g: Math.min(2000, g) } : p); if (g > 0 && !list.some(p => p.id === id)) list.push({ id, g }); lay(list); }
export const choose = (kind, id) => { S.chosen = S.chosen?.kind === kind && S.chosen.id === id ? null : kind ? { kind, id } : null; tell('chosen'); };

// ---- a first plate that people of the region know; what does not fit the visitor is exchanged
const REGION = { 'Southern Asia': 'india', 'Eastern Asia': 'east', 'South-Eastern Asia': 'southeast', 'Western Asia': 'orient', 'Northern Africa': 'orient', 'Central Asia': 'orient', 'Middle Africa': 'africa', 'Western Africa': 'africa', 'Southern Africa': 'africa', 'Eastern Africa': 'africa', 'Central America': 'latin', 'South America': 'latin', Caribbean: 'latin', Polynesia: 'pacific', Melanesia: 'pacific', Micronesia: 'pacific' };
export const region = (cc = country()) => cc === 'IR' ? 'orient' : REGION[byId[cc]?.sub] ?? 'west';
const FIRST = {
  india: [['rice', 150], ['dal', 200], ['curd', 100], ['spinach', 100], ['tomato', 90], ['carrot', 60], ['lemon', 20]], east: [['rice', 150], ['tofu', 100], ['egg', 50], ['pak-choi', 100], ['carrot', 60], ['mushroom', 60]], southeast: [['rice', 150], ['fish', 90], ['beans', 90], ['cucumber', 70], ['papaya', 100], ['peanuts', 20]],
  orient: [['bulgur', 150], ['chickpeas', 130], ['curd', 100], ['tomato', 100], ['cucumber', 80], ['olive-oil', 9]], africa: [['ugali', 200], ['cowpeas', 130], ['greens', 120], ['tomato', 80], ['orange', 120], ['peanuts', 20]], latin: [['rice', 130], ['blackbeans', 140], ['maize', 70], ['tomato', 80], ['avocado', 60], ['orange', 120]],
  pacific: [['sweetpotato', 180], ['fish', 110], ['greens', 110], ['papaya', 120], ['coconut', 20]], west: [['potato', 180], ['lentils', 120], ['egg', 50], ['broccoli', 120], ['carrot', 70], ['rapeseed-oil', 9]]
}, INSTEAD = { strong: ['chickpeas', 'tofu', 'lentils', 'egg', 'chicken', 'pumpkinseeds'], grain: ['rice', 'potato', 'millet', 'maize'], green: ['broccoli', 'tomato', 'apple', 'carrot', 'cabbage'], small: ['oil', 'olive-oil', 'rapeseed-oil'] };
export function first() { const me = who(), out = []; for (const [id, g] of FIRST[region()]) { const f = S.db.by[id], use = !fits(f, me) ? id : INSTEAD[PARTS[f.group]].find(x => !fits(S.db.by[x], me) && !FIRST[region()].some(p => p[0] === x) && !out.some(p => p.id === x)); if (use) out.push({ id: use, g: use === id ? g : S.db.by[use].g }); } return out; }

// ---- money
export const priceOf = (item, id, cc = country()) => { const own = store.get(`price:${cc}:${item ?? id}`); if (!item) return own ? { v: own.amount, low: own.amount, high: own.amount, cur: own.cur, how: 'own', date: own.date } : null; return S.cost ? price(S.cost, item, cc, own) : null; };
export const inMoney = (n, from) => exchange(n, from, currency(), S.rates) ?? (from === currency() ? n : null);
export function costOf(plate) { if (!S.cost) return null; const b = bill(plate, S.db, priceOf, (n, from) => inMoney(n, from) ?? NaN); return b.open.length === plate.length || Number.isNaN(b.v) ? null : b; }
// sums and estimates without false precision: 98 instead of 97.67
export const about = (v, cur = currency()) => { const p = v >= 1000 ? 10 ** (Math.floor(Math.log10(v)) - 2) : v >= 10 ? 1 : v >= 1 ? .1 : .01, x = Math.round(v / p) * p; return money(x, cur); };
export const costText = b => b && about(b.v), rough = (yes, text) => yes ? `≈\u00a0${text}` : text;
// A sum never hides what it leaves out. In a few words, for a card: when more than a tenth of the meal has no price, there is no sum at all, because the meal would look cheaper than it is.
export function costShort(plate) {
  const b = costOf(plate); if (!b) return ''; const g = id => plate.find(x => x.id === id).g, open = and([...b.open].sort((x, y) => g(y) - g(x)).slice(0, 2).map(inText));
  return !b.open.length ? rough(b.rough, costText(b)) : gap(plate, b) > .1 ? t('no price known for {list}', { list: open }) : t('{m} plus {list}', { m: rough(b.rough, costText(b)), list: open });
}
export const costLong = b => `${t(b.rough ? w('costs about {m} (estimate)') : w('costs about {m}'), { m: costText(b) })}${b.open.length ? `, ${t('no price known for {list}', { list: and(b.open.map(inText)) })}` : ''}`;

export async function load() {
  const [foods, values] = await Promise.all([data('foods'), data('needs').catch(() => null)]); S.db = table(foods); S.needs = values;
  const asked = new URL(location.href).searchParams, old = readPlate(asked.get('plate'), S.db); S.people = heads(parseInt(asked.get('people'), 10) || store.me().people); if (old.length) S.plate = old; else { S.plate = first(); S.sample = true; }
  S.ready = Promise.all([data('foodcost').catch(() => null), rates().catch(() => null)]).then(([c, r]) => { S.cost = c; S.rates = r; if (c) tell('cost'); });
}
export { grams, imperial };
