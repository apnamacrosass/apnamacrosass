// The ten lists: what is enough for two weeks, what is there, what is still missing and what it costs with the visitor's own prices
import { $, el } from '../../kit.js';
import * as store from '../store.js';
import { t } from '../words.js';
import { country, currency, money, num, symbol } from '../local.js';
import { OCCASION } from '../names.js';
import { attempt } from '../frame.js';
import { key } from '../plan.js';
import { KIND } from './kinds.js';
import { LISTS, isList, pack, rowsFor, unpack } from './lists.js';
import { enough } from './warm.js';
import { alone } from './draw.js';
import { go, options, typed } from './window.js';
import { way } from './stage.js';

const s = { fits: 'work', days: null, wash: 7 }, count = kind => store.list('wear').filter(r => r.kind === kind && !r.off).length, priceId = kind => `price:${country()}:wear-${kind}`, record = fits => store.list('outfit').find(o => isList(o) && o.fits === fits);
const read = v => { const n = String(v).trim() && typed(String(v).trim()); return typeof n === 'number' ? n : null; };
function rows() {
  const kept = unpack(record(s.fits)?.parts), days = s.days ?? kept.days ?? LISTS[s.fits].days, wash = kept.wash ?? s.wash, asked = rowsFor(s.fits, way().style, way().head);
  return { days, wash, budget: kept.budget || 0, list: asked.map(x => ({ kind: x.kind, idea: enough(x, days, wash), want: kept.rows[x.kind]?.want ?? enough(x, days, wash), have: Math.max(kept.rows[x.kind]?.have ?? 0, count(x.kind)), price: store.get(priceId(x.kind))?.amount ?? null })) };
}
const keep = p => attempt(async () => { const old = record(s.fits); await store.put('outfit', { ...old, name: t('Two weeks: {name}', { name: t(OCCASION[s.fits]) }), fits: s.fits, parts: pack(p.list, p.budget, p.days, p.wash) }); });

export function needs() {
  const p = rows(), cur = currency(), small = (label, value, job, more) => { const field = el('input', { inputmode: 'numeric', value: String(value ?? ''), 'aria-label': label, autocomplete: 'off', onchange: async () => { const n = read(field.value), bad = field.value.trim() !== '' && (n === null || n < 0 || n > (more?.most ?? 99) || (!more?.part && !Number.isInteger(n))) || (field.value.trim() === '' && !more?.empty); field.toggleAttribute('aria-invalid', bad); if (bad) { field.setAttribute('aria-invalid', 'true'); return; } await job(n); needs(); const next = [...document.querySelectorAll('#two input, #two select')].find(x => x.getAttribute('aria-label') === label); if (document.activeElement === document.body) next?.focus(); } }); return field; };
  const which = el('select', { onchange: () => { s.fits = which.value; s.days = null; needs(); } }, options(Object.fromEntries(Object.entries(OCCASION).map(([k, v]) => [k, t(v)])), s.fits)), changed = Boolean(record(s.fits));
  $('#plan').replaceChildren(el('label.wa-f', null, el('span', null, t('List for')), which), el('label.wa-f', null, el('span', null, t('Days a week')), el('select', { onchange: async e => { const q = rows(); q.days = +e.target.value; for (const [i, x] of q.list.entries()) x.want = enough(rowsFor(s.fits, way().style, way().head)[i], q.days, q.wash); await keep(q); needs(); } }, options(Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(n => [n, num(n)])), p.days))), el('label.wa-f', null, el('span', null, t('I wash every')), el('select', { onchange: async e => { const q = rows(); q.wash = +e.target.value; for (const [i, x] of q.list.entries()) x.want = enough(rowsFor(s.fits, way().style, way().head)[i], q.days, q.wash); await keep(q); needs(); } }, options({ 3: t('3 days'), 7: t('week'), 14: t('2 weeks') }, p.wash))));
  const line = (x, i) => { const still = Math.max(0, x.want - x.have), name = t(KIND[x.kind].name), put = (what, n) => { const q = rows(); q.list[i][what] = n; return keep(q); };
    return el('li', { 'data-kind': x.kind, class: still ? 'open' : 'done' }, el('button.wa-pic', { type: 'button', 'aria-label': t('About: {name}', { name }), onclick: () => go.about(x.kind) }, alone(x.kind)), el('b', null, name), el('label', null, el('span', null, t('Enough')), small(t('{name}: enough', { name }), x.want, n => put('want', n))), el('label', null, el('span', null, t('I have')), small(t('{name}: I have', { name }), x.have, n => put('have', n))), el('span.wa-still', null, still ? t('still {n}', { n: num(still) }) : t('enough')),
      el('label.price', null, el('span', null, t('Price for one, {cur}', { cur: symbol(cur) })), small(t('{name}: price for one', { name }), x.price ?? '', n => attempt(async () => { if (n === null) { if (store.get(priceId(x.kind))) await store.del(priceId(x.kind)); } else await store.put('price', { id: priceId(x.kind), amount: n, cur, per: 'piece', date: key() }); }), { empty: true, part: true, most: 1e9 }))); };
  $('#needs').replaceChildren(el('ul.wa-need', null, p.list.map(line)));
  const open = p.list.filter(x => x.want > x.have), missing = open.reduce((n, x) => n + x.want - x.have, 0), sum = open.reduce((n, x) => n + (x.price ?? 0) * (x.want - x.have), 0), blank = open.filter(x => x.price === null).length, over = p.budget && sum > p.budget;
  $('#money').replaceChildren(el('div.wa-sum', null, el('p', null, el('b.lf-big', null, missing === 1 ? t('1 piece still to find') : missing ? t('{n} pieces still to find', { n: num(missing) }) : t('You have enough'))), missing ? el('p', null, sum ? t('About {sum} with your prices.', { sum: money(sum, cur) }) : t('Write your own prices to see the sum.'), blank && sum ? ` ${t('{n} kinds have no price yet.', { n: num(blank) })}` : '') : null,
    el('label.wa-f', null, el('span', null, t('I can spend, in {cur}', { cur: symbol(cur) })), small(t('I can spend'), p.budget || '', n => { const q = rows(); q.budget = n ?? 0; return keep(q); }, { empty: true, part: true, most: 1e9 })), p.budget && sum ? el('div', null, el('div.lf-meter', { 'aria-hidden': 'true' }, el(`i${over ? '.over' : ''}`, { style: `width:${Math.min(100, sum / p.budget * 100)}%` })), el('p', { role: 'status' }, over ? t('{sum} more than you can spend. Begin with what you need most, look second-hand, or borrow.', { sum: money(sum - p.budget, cur) }) : t('{sum} stay free.', { sum: money(p.budget - sum, cur) }))) : null,
    changed ? el('button.lf-quiet', { type: 'button', onclick: async () => { const old = record(s.fits); if (old && await attempt(() => store.del(old.id))) needs(); } }, t('Back to the first numbers')) : null));
}
