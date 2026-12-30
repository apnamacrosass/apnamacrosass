// Payments, income and monthly bills: the windows to note and change them, the history that can be searched, and what is due next.
import { $, el } from '../../kit.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { COUNTRIES, currency, date, num, symbol } from '../local.js';
import { CATS } from '../types.js';
import { CAT } from '../names.js';
import { key, plus } from '../plan.js';
import { ask, field, input, pick } from '../quick.js';
import { attempt, say } from '../frame.js';
import { cash, entries, planOf, read, typed, view } from './view.js';
import { dayOf, dueOn, isNeeded, isSaved, isSteady, monthBy, nextDue, report, state } from './calc.js';

export const catNames = () => Object.fromEntries(CATS.map(c => [c, CAT[c]]));
export const dayMonth = k => date(k, { day: 'numeric', month: 'long' });
const currencies = () => [...new Map(COUNTRIES.filter(c => c.cur?.[0]).map(c => [c.cur[0], `${c.cur[0]}, ${c.cur[1]}`]))].sort((a, b) => a[0].localeCompare(b[0]));
export const check = (name, text, on) => el('label.lf-check', null, el('input', { type: 'checkbox', name, value: 1, checked: Boolean(on) }), el('span', null, text));
export const chips = (name, list, now, legend) => el('fieldset', null, el('legend.sr', null, legend), el('div.lf-chips', null, list.map(([v, text]) => el('label', null, el('input', { type: 'radio', name, value: v, checked: v === now }), el('span', null, text)))));
export const remove = (id, close) => el('button.lf-quiet.lf-danger', { type: 'button', onclick: async () => { close(); await attempt(async () => { const gone = await store.del(id), rest = id.startsWith('bill:') && store.get(taskOf(id)) ? await store.del(taskOf(id)) : null; say(t('Deleted.'), async () => { await store.put(id.split(':')[0], gone); if (rest) await store.put('task', rest); }); }); } }, t('Delete'));

// What the message says after a payment: how the amount of the plan stands now
export function noted(x) {
  const sum = cash(x.amount, x.cur), m = x.date.slice(0, 7); if (x.kind === 'in') return t('{sum} received.', { sum }); if (isSaved(x)) return t('{sum} set aside.', { sum });
  const p = planOf(m), limit = p.limits[x.cat], used = report(m, entries()).by[x.cat] ?? 0, name = t(CAT[x.cat]), first = t('{sum} noted.', { sum }); if (!limit) return first;
  return `${first} ${{ over: t('{name}: {more} over your amount.', { name, more: cash(used - limit) }), full: t('{name}: your amount is used up.', { name }), near: t('{name}: {n} percent of your amount is used.', { name, n: num(used / limit * 100) }) }[state(used, limit, p.warn)] ?? t('{name}: {left} left.', { name, left: cash(limit - used) })}`;
}

export function entry(old = {}) {
  const was = old.kind ?? 'out', cur = old.cur ?? currency(), kind = chips('kind', [['out', t('Spent')], ['in', t('Received')]], was, t('Spent or received?')), cat = field(t('For'), pick('cat', catNames(), old.cat ?? 'food')), need = check('need', t('I needed this'), isNeeded({ cat: 'food', ...old })), fixed = check('fixed', '', isSteady({ cat: 'food', ...old })), sum = field(t('Amount'), input('amount', 'text', { inputmode: 'decimal', value: typed(old.amount, cur), required: true, autocomplete: 'off' }));
  const show = () => { const inside = $('input:checked', kind).value === 'in'; cat.hidden = need.hidden = inside; $('span', fixed).textContent = inside ? t('This is the income of my plan, not extra money') : t('This comes every month'); }; kind.addEventListener('change', show); show(); if (!old.id) $('select', cat).addEventListener('change', e => { $('input', need).checked = isNeeded({ cat: e.target.value }); $('input', fixed).checked = isSteady({ cat: e.target.value }); });
  const more = el('details.bu-more', { open: Boolean(old.shop) || cur !== currency() }, el('summary', null, t('More: shop, other currency')), el('div.lf-two', null, field(t('Shop'), input('shop', 'text', { value: old.shop ?? '', maxlength: 60 })), field(t('Currency'), el('select', { name: 'cur' }, currencies().map(([c, n]) => el('option', { value: c, selected: c === cur }, n))))));
  const box = ask(old.id ? t('Change') : t('Note a payment or an income'), [kind, el('div.lf-two', null, sum, field(t('Day'), input('date', 'date', { value: old.date ?? key(), required: true }))), cat, field(t('What was it?'), input('name', 'text', { value: old.name ?? '', maxlength: 80 }), t('May stay empty')), need, fixed, more, old.id ? remove(old.id, () => box.close()) : null].filter(Boolean),
    async d => { const out = d.kind === 'out', x = await store.put('money', { ...old, ...d, amount: read(d.amount, 'amount', 0.001, d.cur), cat: out ? d.cat : undefined, need: out ? Boolean(d.need) : undefined, fixed: Boolean(d.fixed) }); if (!old.id) { Object.assign(view, { m: x.date.slice(0, 7), day: +x.date.slice(8) }); view.again(); } say(noted(x), old.id ? () => store.put('money', old) : () => store.del(x.id)); });
  return box;
}

// ---- the history ----
const find = $('#find'), FIRST = 12; let many = FIRST, asked = '';
const KINDS = { all: w('All'), out: w('Spent'), in: w('Received'), need: w('Needed'), wish: w('Wished'), steady: w('Every month the same'), loose: w('Changing') };
export function setUpBook(paint) {
  find.elements.kind.append(...Object.entries(KINDS).map(([v, n]) => el('option', { value: v }, t(n)))); find.elements.cat.append(el('option', { value: '' }, t('All')), ...CATS.map(c => el('option', { value: c }, t(CAT[c])))); find.elements.when.append(...['this', 'three', 'all'].map(v => el('option', { value: v })));
  find.addEventListener('input', paint); find.addEventListener('submit', e => e.preventDefault());
}
const plain = s => String(s ?? '').toLocaleLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
export function paintBook({ list }) {
  const f = Object.fromEntries(new FormData(find)), box = $('#book'), names = [date(dayOf(view.m, 1), { month: 'long', year: 'numeric' }), t('Last three months'), t('All months')]; [...find.elements.when.options].forEach((o, i) => { o.textContent = names[i]; }); find.hidden = !list.length;
  const add = el('div.lf-row', { style: 'margin-top:12px' }, el('button', { type: 'button', onclick: () => entry() }, t('Note a payment or an income'))); if (!list.length) { box.replaceChildren(el('p.dim', null, t('Nothing is noted yet. One week is enough to see where the money goes.')), add); return; }
  const from = f.when === 'all' ? '' : dayOf(f.when === 'three' ? monthBy(view.m, -2) : view.m, 1), to = f.when === 'all' ? '9' : `${view.m}-99`, need = plain(f.text).trim(), now = JSON.stringify([f, view.m]); if (now !== asked) { many = FIRST; asked = now; }
  const seen = list.filter(x => x.date >= from && x.date <= to && (!f.cat || x.kind !== 'in' && x.cat === f.cat) && (f.kind === 'all' || f.kind === x.kind || x.kind !== 'in' && !isSaved(x) && (f.kind === 'need' && isNeeded(x) || f.kind === 'wish' && !isNeeded(x) || f.kind === 'steady' && isSteady(x) || f.kind === 'loose' && !isSteady(x))) && (!need || [x.name, x.shop, x.kind === 'in' ? t('Received') : t(CAT[x.cat ?? 'other']), x.amount, typed(x.amount)].some(s => plain(s).includes(need)))).sort((a, b) => b.date.localeCompare(a.date) || b.made - a.made);
  if (!seen.length) { box.replaceChildren(el('p.dim', null, need || f.cat || f.kind !== 'all' ? t('Nothing fits this search.') : t('Nothing is noted in this month.')), add); return; }
  const total = k => seen.filter(x => (x.kind === 'in') === k).reduce((a, x) => a + (x.sum ?? 0), 0), out = total(false), got = total(true), days = [...new Set(seen.slice(0, many).map(x => x.date))];
  box.replaceChildren(el('p.bu-sum', null, `${seen.length === 1 ? t('1 entry') : t('{n} entries', { n: num(seen.length) })}: ${[out ? t('{sum} went out', { sum: cash(out) }) : '', got ? t('{sum} came in', { sum: cash(got) }) : ''].filter(Boolean).join(', ')}`),
    ...days.flatMap(k => [el('h3', null, date(k, { weekday: 'long', day: 'numeric', month: 'long', ...(k.slice(0, 4) === key().slice(0, 4) ? {} : { year: 'numeric' }) })), el('ul.lf-list', null, seen.slice(0, many).filter(x => x.date === k).map(row))]), add); if (seen.length > many) add.prepend(el('button', { type: 'button', onclick: () => { many += 40; paintBook({ list }); } }, t('Show more')));
}
export function row(x) {
  const inside = x.kind === 'in', title = x.name || (inside ? t('Received') : t(CAT[x.cat ?? 'other'])), about = [x.name && !inside ? t(CAT[x.cat ?? 'other']) : '', x.shop, !inside && !isSaved(x) && !isNeeded(x) ? t('wished') : '', x.cur && x.cur !== currency() ? x.sum === null ? t('no rate for {cur}', { cur: x.cur }) : `≈ ${cash(x.sum)}` : ''].filter(Boolean).join(', ');
  return el('li.bu-item', null, el('span', null, title, about ? el('small', null, about) : null), el(`b${inside ? '.in' : ''}`, null, `${inside ? '+' : '−'}${cash(x.amount, x.cur)}`), el('button.lf-quiet', { type: 'button', onclick: () => entry(store.get(x.id)), 'aria-label': t('Change {name}', { name: title }) }, t('Change')));
}

// ---- bills ----
const taskOf = id => `task:b-${id.slice(5)}`;
// A reminder is an entry on the checklist of the overview. It moves on to the next open day by itself.
export async function remind(b, list = entries()) {
  const id = taskOf(b.id), has = store.get(id), next = b.ring && store.get(b.id) ? nextDue(b, key(), list) : null; if (!next) { if (has) await store.del(id); return; }
  const from = next.k < key() ? key() : next.k, name = [...(b.kind === 'in' ? b.name : t('Pay: {name}', { name: b.name }))].slice(0, 60).join(''); if (has?.from !== from || has.name !== name) await store.put('task', { id, name, area: 'money', slot: 'day', every: 366, from, ring: true });
}
export async function pay(b, due) {
  const today = key(), early = due.m !== today.slice(0, 7), { id, ...x } = store.get(b.id);
  await attempt(async () => { const made = await store.put('money', { date: early ? due.k : today, amount: x.amount, cur: x.cur ?? currency(), cat: b.kind === 'in' ? undefined : x.cat, kind: b.kind, need: b.kind === 'in' ? undefined : x.need, fixed: true, name: x.name, bill: id }); await remind(b); say(early ? t('{name}: noted for {day}, because it belongs to that month.', { name: x.name, day: dayMonth(due.k) }) : `${x.name}: ${noted(made)}`, async () => { await store.del(made.id); await remind(b); }); });
}
export function bill(old = {}) {
  const fresh = !old.id, cur = old.cur ?? currency(), today = key(), m = today.slice(0, 7), kind = chips('kind', [['out', t('I pay it')], ['in', t('I receive it')]], old.kind ?? 'out', t('Spent or received?')), cat = field(t('Category'), pick('cat', catNames(), old.cat ?? 'rent')), need = check('need', t('I need this'), isNeeded({ cat: 'rent', ...old })), day = input('day', 'text', { inputmode: 'numeric', value: old.day ?? '', required: true });
  const now = field(t('And this month?'), el('select', { name: 'now' }, [['next', t('begin with the next month')], ['paid', t('it is done, note it for that day')], ['open', t('it is still open')]].map(([v, x]) => el('option', { value: v }, x)))), show = () => { cat.hidden = need.hidden = $('input:checked', kind).value === 'in'; now.hidden = !(fresh && +day.value >= 1 && +day.value <= 31 && dueOn({ day: +day.value }, m) <= today); }; kind.addEventListener('change', show); day.addEventListener('input', show); $('select', cat).addEventListener('change', e => { $('input', need).checked = isNeeded({ cat: e.target.value }); }); show();
  const box = ask(fresh ? t('A monthly bill or income') : t('Change'), [kind, field(t('Name'), input('name', 'text', { value: old.name ?? '', required: true, maxlength: 60 })), el('div.lf-two', null, field(t('Amount in {cur}', { cur: symbol(cur) }), input('amount', 'text', { inputmode: 'decimal', value: typed(old.amount, cur), required: true, autocomplete: 'off' })), field(t('On which day of the month?'), day, t('31 means the last day'))), cat, now, need, check('ring', t('Put a reminder on my list on this day'), old.ring), field(t('Ends on'), input('until', 'date', { value: old.until ?? '' }), t('May stay empty')), fresh ? null : remove(old.id, () => box.close())].filter(Boolean),
    async d => {
      const past = fresh && !now.hidden, inside = d.kind === 'in', b = await store.put('bill', { ...old, ...d, amount: read(d.amount, 'amount', 0.001, cur), cur, cat: inside ? undefined : d.cat, need: inside ? undefined : Boolean(d.need), ring: Boolean(d.ring), until: d.until || undefined, from: old.from ?? (past && d.now === 'next' ? plus(today, 1) : dayOf(m, 1)) });
      if (past && d.now === 'paid') await store.put('money', { date: dueOn(b, m), amount: b.amount, cur, cat: b.cat, kind: b.kind, need: b.need, fixed: true, name: b.name, bill: b.id }); await remind(b); say(t('Saved.'));
    });
  return box;
}
export function paintBills({ list, bills }) {
  const box = $('#bills'), today = key(), start = (name, more) => el('button', { type: 'button', onclick: () => bill({ name, ...more }) }, name), plusOne = el('div.lf-row', null, el('button', { type: 'button', onclick: () => bill() }, t('Add a monthly bill or income')));
  if (!bills.length) { box.replaceChildren(el('p', null, t('Enter it once, then you see in time what is coming. Which one first?')), el('div.lf-row', null, start(t('Rent'), { cat: 'rent' }), start(t('Electricity'), { cat: 'power' }), start(t('Mobile and internet'), { cat: 'net' }), start(t('School or college fee'), { cat: 'learning' }), start(t('Salary'), { kind: 'in' }), start(t('Something else'), { cat: 'other', name: '' }))); return; }
  const all = bills.map(b => ({ b, due: nextDue(b, today, list) })).sort((x, y) => (x.due?.k ?? '9').localeCompare(y.due?.k ?? '9')), when = n => n < -1 ? t('{n} days late', { n: num(-n) }) : n === -1 ? t('one day late') : n === 0 ? t('today') : n === 1 ? t('tomorrow') : t('in {n} days', { n: num(n) }), total = kind => bills.filter(b => b.kind === kind && nextDue(b, today, [])).reduce((a, b) => a + (b.sum ?? 0), 0), out = total('out'), got = total('in');
  box.replaceChildren(el('p.bu-sum', null, [out ? t('{sum} go out every month', { sum: cash(out) }) : '', got ? t('{sum} come in every month', { sum: cash(got) }) : ''].filter(Boolean).join(', ')), el('ul.lf-list.bu-bills', null, all.map(({ b, due }) => el('li.bu-item', null, el('span.bu-date', null, el('b', null, due ? date(due.k, { day: 'numeric' }) : '–'), due ? date(due.k, { month: 'short' }) : ''), el('span', null, b.name, el(`small${due?.days < 0 ? '.bu-bad' : ''}`, null, due ? `${when(due.days)}${b.ring ? `, ${t('stands on your list')}` : ''}` : t('ended'))), el(`b${b.kind === 'in' ? '.in' : ''}`, null, `${b.kind === 'in' ? '+' : ''}${cash(b.amount, b.cur)}`), el('div.lf-row', null, due && (due.days <= 7 || due.m === today.slice(0, 7)) ? el('button', { type: 'button', onclick: () => pay(b, due), 'aria-label': `${b.kind === 'in' ? t('Received') : t('Paid')}: ${b.name}, ${dayMonth(due.k)}` }, b.kind === 'in' ? t('Received') : t('Paid')) : null, el('button.lf-quiet', { type: 'button', onclick: () => bill(store.get(b.id)), 'aria-label': t('Change {name}', { name: b.name }) }, t('Change')))))), plusOne);
}
