// The report of a month beside the month before, and what the same amount buys in another country.
import { $, el } from '../../kit.js';
import { t } from '../words.js';
import { COUNTRIES, byId, country, currency, date, num } from '../local.js';
import { CAT } from '../names.js';
import { cash, into, land, needRates, planOf, rated, read, typed, view } from './view.js';
import { GROUPS, alike, dayOf, daysIn, easy, monthBy, report, run, step } from './calc.js';
import { loadParity, parityOf } from './limits.js';
import { key } from '../plan.js';

const nameOf = (m, year) => date(dayOf(m, 1), { month: 'long', ...(year ? { year: 'numeric' } : {}) });
export function paintReport({ list, r: now, bills }) {
  // A month that is still running is compared with the same days of the month before
  const m = view.m, before = monthBy(m, -1), running = m === key().slice(0, 7), n = Math.min(+key().slice(8), daysIn(before)), then = running ? list.filter(x => !x.date.startsWith(before) || +x.date.slice(8) <= n) : list, r = report(m, list, now.base), q = report(before, then, run({ m: before, today: key(), income: planOf(before).income, entries: list, bills }).base), old = running && n < daysIn(before) ? t('{month} up to day {n}', { month: nameOf(before), n: num(n) }) : nameOf(before), box = $('#report'); $('#reportT').textContent = t('Report for {month}', { month: nameOf(m, true) });
  if (!r.count) { box.replaceChildren(el('p.dim', null, t('There is nothing to report yet. The report grows with your entries.'))); return; }
  const diff = (a, b) => !q.count ? '' : Math.abs(a - b) < 0.5 ? t('the same as in {month}', { month: old }) : a > b ? t('{sum} more than in {month}', { sum: cash(a - b), month: old }) : t('{sum} less than in {month}', { sum: cash(b - a), month: old });
  const fig = (name, n, small) => el('div', null, el('dt', null, name), el('dd', null, el('b', null, cash(n)), small ? el('small', null, small) : null)), cats = Object.keys(r.by).filter(c => !GROUPS.later.includes(c)).sort((a, b) => r.by[b] - r.by[a]), top = cats.slice(0, 6), most = Math.max(1, ...top.flatMap(c => [r.by[c], q.by[c] ?? 0]));
  const change = q.count ? [...new Set([...cats, ...Object.keys(q.by).filter(c => !GROUPS.later.includes(c))])].map(c => [c, (r.by[c] ?? 0) - (q.by[c] ?? 0)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0] : null, part = (n, of) => of ? num(n / of * 100) : num(0);
  const split = (name, a, b) => el('section', null, el('h3', null, name), r.spent ? el('div.bu-split', { role: 'img', 'aria-label': `${a[0]}: ${cash(a[1])}, ${b[0]}: ${cash(b[1])}` }, a[1] ? el(`i.${a[2]}`, { style: `flex:${a[1]} 1 0` }) : '', b[1] ? el(`i.${b[2]}`, { style: `flex:${b[1]} 1 0` }) : '') : '', el('ul.bu-legend', null, [a, b].map(([n, v, k]) => el('li', null, el(`i.bu-sq.${k}`), t('{name}: {sum}, {n} percent', { name: n, sum: cash(v), n: part(v, r.spent) })))));
  box.replaceChildren(el('dl.bu-fig', null, r.income ? fig(t('Income'), r.income, r.noted ? '' : t('as planned')) : '', fig(t('Spent'), r.spent, diff(r.spent, q.spent)), fig(t('Set aside'), r.saved, diff(r.saved, q.saved)), r.income ? fig(r.left < 0 ? t('Missing') : t('Left over'), Math.abs(r.left), running ? t('the month is still running') : '') : ''),
    el('div.lf-duo', null, el('section', null, el('h3', null, t('Where most of the money went')), ...top.map(c => el('div.bu-cat', null, el('span', null, t(CAT[c])), el('span', null, cash(r.by[c])), el('i', { style: `width:${r.by[c] / most * 100}%` }), q.by[c] ? el('i.old', { style: `width:${q.by[c] / most * 100}%`, title: `${old}: ${cash(q.by[c])}` }) : '')), q.count ? el('ul.bu-legend', null, el('li', null, el('i.bu-sq.plain'), nameOf(m)), el('li', null, el('i.bu-sq.old'), old)) : '', change && Math.abs(change[1]) >= 0.5 ? el('p.dim', { style: 'margin-top:10px' }, change[1] > 0 ? t('The largest difference from {month}: {name}, {sum} more.', { month: old, name: t(CAT[change[0]]), sum: cash(change[1]) }) : t('The largest difference from {month}: {name}, {sum} less.', { month: old, name: t(CAT[change[0]]), sum: cash(-change[1]) })) : ''),
      el('div', null, split(t('Needed and wished'), [t('Needed'), r.need, 'need'], [t('Wished'), r.wish, 'wish']), split(t('Every month the same, and changing'), [t('The same'), r.steady, 'plain'], [t('Changing'), r.loose, 'soft']))), el('div.lf-row', { style: 'margin-top:18px' }, el('button', { type: 'button', onclick: () => print() }, t('Print the report'))));
}

// ---- other countries ----
const about = n => Math.round(n / step(n)) * step(n);
export async function setUpWorld() {
  const box = $('#world'); if (!await loadParity()) { box.replaceChildren(el('p.dim', null, t('The values could not be loaded. Please open the page again.'))); return; }
  const ids = COUNTRIES.filter(c => parityOf(c.id)).map(c => [c.id, land(c.id)]).sort((a, b) => a[1].localeCompare(b[1])), own = parityOf(country()) ? country() : 'IN', choice = now => el('select', null, ids.map(([id, n]) => el('option', { value: id, selected: id === now }, n))), a = choice(own), b = choice(own === 'US' ? 'IN' : 'US'), pa = () => parityOf(a.value), first = () => { const p = planOf(key().slice(0, 7)), x = p.income && currency() === pa().cur ? p.income : a.value === 'IN' ? 25000 : easy(pa().v); return typed(x, pa().cur); };
  const sum = el('input', { inputmode: 'decimal', autocomplete: 'off', value: first() }), name = el('span'), out = el('div#worldOut', { 'aria-live': 'polite' });
  const show = () => {
    const p = pa(), q = parityOf(b.value); name.textContent = t('Amount in {cur}', { cur: p.cur }); let n; try { n = read(sum.value, 'amount', 0.001, p.cur); } catch { out.replaceChildren(el('p.dim', null, t('Please write an amount, for example 250.'))); return; }
    const buys = alike(n, p, q), rate = into(n, p.cur, q.cur), most = Math.max(buys, rate ?? 0), [A, B] = [land(a.value), land(b.value)], bar = (text, v) => el('div.bu-cat', null, el('span', null, text), el('span', null, cash(about(v), q.cur)), el('i', { style: `width:${v / most * 100}%` }));
    out.replaceChildren(el('p.bu-buys', null, a.value === b.value ? t('Please choose two different countries.') : t('{a} ({from}) buys about as much as {b} ({to}).', { a: cash(n, p.cur), from: A, b: cash(about(buys), q.cur), to: B })), ...(a.value === b.value ? [] : [bar(t('What it buys, shown in {cur}', { cur: q.cur }), buys), rate === null ? el('p.dim', null, rated().done ? t('There is no exchange rate for this pair.') : t('The exchange rate is being fetched.')) : bar(t('Only exchanged, rate of {day}', { day: date(rated().table?.date ?? key(), { day: 'numeric', month: 'short', year: 'numeric' }) }), rate), rate === null ? '' : el('p.dim', { style: 'margin-top:12px' }, t('Price level: {to} 100, {from} about {n}.', { from: A, n: num(rate / buys * 100), to: B })),
      el('p.dim', { style: 'margin-top:12px' }, p.year === q.year ? t('World Bank, values of {year}.', { year: p.year }) : t('World Bank, values of {year} and {other}.', { year: p.year, other: q.year }), ' ', t('They are averages for a whole country and all its goods and services, not only for what a household buys. Rents in large cities can be far higher, and where prices rise fast the value is soon too old.'))]));
  };
  a.addEventListener('change', () => { sum.value = first(); show(); }); b.addEventListener('change', show); sum.addEventListener('input', show); box.replaceChildren(el('div.bu-world', null, el('label.f', null, name, sum), el('label.f', null, el('span', null, t('earned in')), a), el('label.f', null, el('span', null, t('compared with')), b)), out); show();
  new IntersectionObserver((seen, eye) => { if (seen.some(x => x.isIntersecting)) { eye.disconnect(); needRates(show); if (rated().done) show(); } }, { rootMargin: '300px' }).observe(box);
}
