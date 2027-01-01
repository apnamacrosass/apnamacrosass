// Country, currency, measures and dates of the visitor. The guess comes from the clock and the language of the device; nothing is sent.
import { COUNTRIES, byId } from '../data/countries.js';
import { store } from '../kit.js';
import { me } from './store.js';
import { LANGS, t } from './words.js';
export { COUNTRIES, byId };

function guess() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (const c of COUNTRIES) try { const l = new Intl.Locale('und', { region: c.id }); if ((l.getTimeZones?.() ?? l.timeZones)?.includes(zone)) return c.id; } catch { /* an old browser */ }
  for (const l of navigator.languages ?? []) try { const r = new Intl.Locale(l).region; if (byId[r]) return r; } catch { /* no region in it */ }
  return 'IN';
}
let guessed;
export const country = () => me().country ?? (guessed ??= guess());
// The name of a country in the language of the visitor
export const land = (id = country()) => { try { return lang() === 'en' ? byId[id].n : new Intl.DisplayNames([lang()], { type: 'region' }).of(id); } catch { return byId[id]?.n ?? ''; } };
export const currency = () => me().cur ?? byId[country()]?.cur?.[0] ?? 'USD';
export const lang = () => me().lang ?? (LANGS[navigator.language?.slice(0, 2)] ? navigator.language.slice(0, 2) : 'en');
export const imperial = () => (me().units ?? (['US', 'LR', 'MM'].includes(country()) ? 'imperial' : 'metric')) === 'imperial';
export const firstDay = () => me().week ?? (() => { try { const l = new Intl.Locale('und', { region: country() }); return ((l.getWeekInfo?.() ?? l.weekInfo)?.firstDay ?? 1) % 7; } catch { return 1; } })();
const place = () => `${lang()}-${country()}`;
const made = new Map(), once = (kind, opt) => { const k = kind.name + place() + JSON.stringify(opt); if (!made.has(k)) made.set(k, new kind(place(), opt)); return made.get(k); };

export const num = (n, digits = 0) => once(Intl.NumberFormat, { maximumFractionDigits: digits }).format(n);
// Some places write sums with other marks than plain numbers (English in Germany: 1.000 and €1,000). One page uses one kind.
function marks() { const p = once(Intl.NumberFormat, { minimumFractionDigits: 1 }).formatToParts(123456.5), of = kind => p.find(x => x.type === kind)?.value; return { group: of('group'), decimal: of('decimal') }; }
export function money(n, cur = currency(), exact) {
  const opt = { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' }; if (!exact && (Math.abs(n) >= 100 || Number.isInteger(n))) Object.assign(opt, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  try { const m = marks(); return once(Intl.NumberFormat, opt).formatToParts(n).map(p => m[p.type] ?? p.value).join(''); } catch { return `${cur} ${num(n, 2)}`; }
}
export const symbol = (cur = currency()) => byId[country()]?.cur?.[0] === cur ? byId[country()].cur[2] ?? cur : cur;
export const date = (k, opt = { weekday: 'long', day: 'numeric', month: 'long' }) => once(Intl.DateTimeFormat, { timeZone: 'UTC', ...opt }).format(new Date(`${k}T12:00:00Z`));
export const time = hm => once(Intl.DateTimeFormat, { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(new Date(`2026-01-01T${hm}:00Z`));
export const span = min => { const h = Math.floor(min / 60), m = Math.round(min % 60); return !h ? t('{m} min', { m: num(m) }) : m ? t('{h} h {m} min', { h: num(h), m: num(m) }) : t('{h} h', { h: num(h) }); };
export const grams = g => imperial() ? `${num(g / 28.35, g < 100 ? 1 : 0)} oz` : `${num(g)} g`;
export const weight = kg => imperial() ? `${num(kg * 2.2046, 0)} lb` : `${num(kg, 1)} kg`;
export const warmth = c => imperial() ? `${num(c * 1.8 + 32)} °F` : `${num(c)} °C`;
export const drink = ml => imperial() ? `${num(ml / 29.57)} fl oz` : ml >= 1000 ? `${num(ml / 1000, 2)} l` : `${num(ml)} ml`;
export const way = km => imperial() ? `${num(km / 1.609, 1)} mi` : `${num(km, 1)} km`;

// Exchange rates of all currencies, at most twelve hours old. Without internet the dated file of the website is used.
const KEEP = 'apnama-life-rates'; let asked;
async function fetchRates() {
  const old = store.get(KEEP); if (old?.of?.USD && Date.now() - old.got < 432e5) return old;
  try { const r = await (await fetch('https://open.er-api.com/v6/latest/USD', { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(6000) })).json(); if (r.result !== 'success' || !(r.rates?.EUR > 0)) throw new Error('rates'); if (r.rates.SYP > 1000) r.rates.SYP /= 100; /* old Syrian pounds: two zeros went in 2026 */ const x = { of: r.rates, date: new Date(r.time_last_update_unix * 1000).toISOString().slice(0, 10), live: true, got: Date.now() }; store.set(KEEP, x); return x; } catch { /* the saved ones */ }
  if (old?.of?.USD) return { ...old, live: false };
  try { return { ...await (await fetch(new URL('../../data/life/rates.json', import.meta.url))).json(), live: false }; } catch { return null; }
}
export const rates = () => (asked ??= fetchRates());
export const exchange = (n, from, to, r) => from === to ? n : r?.of?.[from] && r.of[to] ? n / r.of[from] * r.of[to] : null;
