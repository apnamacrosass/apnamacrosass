// What the parts of the money page share: the month in view, the chosen day, the currency, and all entries turned into this currency.
import * as store from '../store.js';
import { byId, country, currency, exchange, lang, money, num, rates } from '../local.js';
import { key } from '../plan.js';
import { Wrong } from '../types.js';
import { w } from '../words.js';
import { amount } from './calc.js';

export const view = { m: key().slice(0, 7), day: null, again() {} }; // again: draws everything again, set by budget.js
export const cash = (n, cur = currency()) => money(Math.abs(n) < 0.005 ? 0 : n, cur);
// A number for a field, written exactly as the amounts on the page, only without the sign of the currency
const parts = (n, cur) => { const places = Number.isInteger(n) ? 0 : undefined; for (const l of [`${lang()}-${country()}`, 'en-IN']) try { return new Intl.NumberFormat(l, { style: 'currency', currency: cur, minimumFractionDigits: places, maximumFractionDigits: places }).formatToParts(n); } catch { /* this browser does not know the language or the currency */ } return [{ type: 'integer', value: num(n, 2) }]; };
export const typed = (n, cur = currency()) => n ? parts(n, cur).filter(p => p.type !== 'currency' && p.type !== 'literal').map(p => p.value).join('') : '';
const three = cur => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur }).resolvedOptions().maximumFractionDigits === 3; } catch { return false; } };
// The amount in a field. What cannot be read is refused beside this field.
export function read(text, field = 'amount', least = 0.001, cur = currency()) {
  const n = amount(text, parts(1.5, cur).find(p => p.type === 'decimal')?.value ?? '.', three(cur)); if (Number.isNaN(n)) throw new Wrong(field, w('Please write an amount, for example 250.'));
  if (n < least) throw new Wrong(field, w('Please write an amount above zero.')); if (n > 1e12) throw new Wrong(field, w('This amount is too large.')); return Math.round(n * 1000) / 1000;
}

// Exchange rates are asked for only when an entry or a plan needs them
let table = null, asked = false, done = false; const wait = new Set();
export function needRates(fn) { if (fn) wait.add(fn); if (!asked) { asked = true; rates().catch(() => null).then(r => { table = r; done = true; for (const f of wait) f(); }); } return table; }
export const rated = () => ({ table, done });
export const into = (n, from, to = currency()) => !from || from === to ? n : needRates() ? exchange(n, from, to, table) : null;

export const entries = () => store.list('money').map(x => ({ ...x, kind: x.kind ?? 'out', sum: into(x.amount, x.cur) }));
export const bills = () => store.list('bill').map(b => ({ ...b, kind: b.kind ?? 'out', sum: into(b.amount, b.cur) }));
export function planOf(m = view.m) {
  const r = store.get(`month:${m}`), has = r && (r.income > 0 || Object.keys(r.limits ?? {}).length); if (!has) return { none: true, income: 0, limits: {}, warn: r?.warn ?? 80 };
  const f = into(1, r.cur); if (f === null) return { lost: r.cur, income: 0, limits: {}, warn: r.warn ?? 80, scene: r.scene };
  const go = x => Math.round((x ?? 0) * f * 100) / 100; return { income: go(r.income), limits: Object.fromEntries(Object.entries(r.limits ?? {}).map(([c, x]) => [c, go(x)])), warn: r.warn ?? 80, scene: r.scene, from: f === 1 ? undefined : r.cur };
}
export function land(id) { try { return lang() === 'en' ? byId[id].n : new Intl.DisplayNames([lang()], { type: 'region' }).of(id); } catch { return byId[id]?.n ?? id; } }
