// Money and budget: the month as a strip of days on top, below the plan, payments, bills, savings, the report and a look at other countries.
import { $, el, svg } from '../kit.js';
import { start, say, attempt } from './frame.js';
import * as store from './store.js';
import { t } from './words.js';
import { country, currency, date, lang, num, symbol } from './local.js';
import { CATS } from './types.js';
import { CAT } from './names.js';
import { key } from './plan.js';
import { bills, cash, entries, needRates, planOf, rated, read, view } from './budget/view.js';
import { GROUPS, dayOf, dueOn, easy, isNeeded, isSteady, monthBy, report, run, step } from './budget/calc.js';
import { strip } from './budget/strip.js';
import { dayMonth, entry, noted, paintBills, paintBook, pay, remind, row, setUpBook } from './budget/book.js';
import { building, loadParity, paintPlan, parityOf, stop } from './budget/limits.js';
import { paintFund, paintGoals } from './budget/save.js';
import { paintReport, setUpWorld } from './budget/sheet.js';

await Promise.all([start(), loadParity()]);
let ctx; const word = (k, o) => date(k, o), chosen = () => view.day ?? (ctx.r.now || 1);

// An invented month for new visitors: a share of an income with easy digits, shown on its 17th day
const MONTH = /* words */ [['Rent', 'rent', 1, 0.26, 1], ['Groceries', 'food', 3, 0.05], ['Bus pass', 'transport', 4, 0.03], ['Mobile and internet', 'net', 6, 0.02, 1], ['Groceries', 'food', 8, 0.04], ['Film', 'fun', 10, 0.02], ['Electricity', 'power', 12, 0.03, 1], ['Groceries', 'food', 13, 0.05], ['Shirt', 'clothes', 15, 0.04], ['Course fee', 'learning', 21, 0.06, 1], ['Insurance', 'other', 27, 0.03, 1]];
function example() {
  const income = currency() === 'INR' ? 25000 : easy(parityOf(country())?.v ?? 1), unit = step(income) / 2, list = [], hang = []; for (const [name, cat, day, share, bill] of MONTH) { const sum = Math.round(income * share / unit) * unit, id = `bill:x${day}`; if (bill) hang.push({ id, name: t(name), day, cat, sum, amount: sum, kind: 'out' }); if (day <= 17) list.push({ id: `money:x${day}`, date: dayOf(view.m, day), name: t(name), cat, sum, amount: sum, kind: 'out', ...(bill ? { bill: id } : {}) }); }
  return run({ m: view.m, today: dayOf(view.m, 17), income, entries: list, bills: hang });
}
function collect() {
  const list = entries(), hang = bills(), p = planOf(), used = Boolean(list.length || hang.length || store.list('month').length), r = run({ m: view.m, today: key(), income: p.income, entries: list, bills: hang });
  return { list, bills: hang, p, r, used, sample: used ? null : example(), again: all };
}
const seen = () => ctx.sample ?? ctx.r;

// ---- the strip and the chosen day ----
const left = d => { const r = seen(); if (!r.known) return d.n <= r.now ? t('{sum} spent so far', { sum: cash(d.spent) }) : ''; const v = d.n <= r.now ? d.left : d.guess; return v === undefined ? '' : d.n <= r.now ? v < 0 ? t('{sum} missing', { sum: cash(-v) }) : t('{sum} still there', { sum: cash(v) }) : v < 0 ? t('about {sum} missing at this pace', { sum: cash(-v) }) : t('about {sum} left at this pace', { sum: cash(v) }); };
const billWord = b => b.paid ? t('paid') : b.late ? t('late') : t('open'), titleOf = x => x.name || (x.kind === 'in' ? t('Received') : t(CAT[x.cat ?? 'other']));
const tell = d => [word(d.k, { day: 'numeric', month: 'long' }), left(d), ...d.list.map(x => `${titleOf(x)} ${x.kind === 'in' ? '+' : '−'}${cash(x.sum)}`), ...d.bills.map(b => `${t('bill')} ${b.name} ${cash(b.sum ?? b.amount, b.sum === null ? b.cur : undefined)}, ${billWord(b)}`)].filter(Boolean).join(', ');
const face = strip($('#strip'), { read: () => ({ r: seen(), sel: view.day ?? (seen().now || 1), example: ctx.sample }), pick: (d, look) => { if (!look) view.day = d; day(d); }, cash, today: () => ctx.sample ? '' : key(), tell, label: b => ({ before: b.paid ? '✓ ' : b.late ? '! ' : b.kind === 'in' ? '+ ' : '', name: b.name, sum: cash(b.sum ?? b.amount, b.sum === null ? b.cur : undefined) }) });
function day(n = view.day ?? (seen().now || 1)) {
  const r = seen(), d = r.days[Math.min(n, r.n) - 1], today = !ctx.sample && d.k === key(), what = ctx.sample ? x => el('li.bu-item', null, el('span', null, titleOf(x)), el('b', null, `−${cash(x.sum)}`), el('span')) : row;
  $('#day').replaceChildren(el('h2', null, today ? t('Today, {day}', { day: word(d.k, { day: 'numeric', month: 'long' }) }) : word(d.k)), el('p', null, left(d) || t('This day is still to come.')), d.list.length || d.bills.some(b => !b.paid) ? el('ul.lf-list', null, d.list.map(what), d.bills.filter(b => !b.paid).map(b => el('li.bu-item', null, el('span', null, b.name, el(`small${b.late ? '.bu-bad' : ''}`, null, b.late ? t('late') : t('bill, still open'))), el('b', null, cash(b.sum ?? b.amount, b.sum === null ? b.cur : undefined)), ctx.sample ? el('span') : el('button', { type: 'button', onclick: () => pay(b, { k: b.k, m: r.m }), 'aria-label': `${b.kind === 'in' ? t('Received') : t('Paid')}: ${b.name}` }, b.kind === 'in' ? t('Received') : t('Paid'))))) : el('p.dim', null, t('Nothing is noted on this day.'))); fastDay();
}
function legend() {
  const r = seen(), hang = r.days.flatMap(d => d.bills), item = (draw, text) => el('span', null, draw, text), box = (w, ...k) => svg('svg', { width: w, height: 16, viewBox: `0 0 ${w} 16`, 'aria-hidden': 'true' }, ...k), paper = c => box(24, svg('g', { class: `bu-tag ${c}` }, svg('rect', { class: 'bu-paper', x: 1, y: 2, width: 22, height: 12, rx: 3 })));
  $('#key').replaceChildren(...[r.now ? item(box(12, svg('path', { class: `bu-c${r.known ? '' : ' spent'}`, d: 'M1 16V5Q1 2 4 2H8Q11 2 11 5V16Z' })), r.known ? t('still there in the evening') : t('spent so far')) : null, r.end !== null ? item(box(30, svg('path', { class: 'bu-pace', d: 'M1 8H29' })), r.now ? t('at this pace') : t('after the bills')) : null, hang.some(b => !b.paid) ? item(paper('open'), t('open bill')) : null, hang.some(b => b.paid) ? item(paper('paid'), t('paid bill')) : null].filter(Boolean));
}
function table() {
  const box = $('#table'), r = seen(); if (!box.open) return; const money = x => x.kind === 'in' ? `+${cash(x.sum)}` : `−${cash(x.sum)}`;
  box.lastElementChild.replaceChildren(el('table', null, el('thead', null, el('tr', null, el('th', { scope: 'col' }, t('Day')), el('th', { scope: 'col' }, t('What happened')), el('th.r', { scope: 'col' }, r.known ? t('Still there') : t('Spent so far')))), el('tbody', null, r.days.map(d => el(`tr${d.n === r.now ? '.now' : ''}`, null, el('th', { scope: 'row' }, word(d.k, { day: 'numeric', month: 'short' })), el('td', null, [...d.list.map(x => `${titleOf(x)} ${money(x)}`), ...d.bills.filter(b => !b.paid).map(b => `${b.name} ${cash(b.sum ?? b.amount, b.sum === null ? b.cur : undefined)} (${billWord(b)})`)].join(', ') || '–'), el('td.r', null, d.n <= r.now ? cash(r.known ? d.left : d.spent) : d.guess === undefined ? '–' : `≈ ${cash(d.guess)}`))))));
}
$('#table').addEventListener('toggle', table);

const and = list => { try { return new Intl.ListFormat(lang() === 'en' ? 'en-GB' : lang(), { type: 'conjunction' }).format(list); } catch { return list.join(', '); } };
// ---- the sentences above the strip ----
function head() {
  const r = seen(), m = r.m, current = m === key().slice(0, 7), month = word(dayOf(m, 1), { month: 'long' }), last = dayMonth(r.days.at(-1).k), box = $('#now'), rest = $('#more'); $('#monthT').textContent = word(dayOf(m, 1), { month: 'long', year: 'numeric' }); $('#back').hidden = current; $('#example').hidden = !ctx.sample; $('#after').disabled = m >= monthBy(key().slice(0, 7), 12); $('#strip').setAttribute('aria-label', t('The days of {month}', { month: word(dayOf(m, 1), { month: 'long', year: 'numeric' }) }));
  const big = (n, text) => el('div', null, el('p.lf-big', null, cash(n)), el('p.say', null, text)), more = [], add = (text, kind) => more.push(el(`p${kind ? `.${kind}` : ''}`, null, text));
  if (!r.known) {
    const income = el('input', { name: 'income', inputmode: 'decimal', autocomplete: 'off', required: true }), form = el('form', { onsubmit: async e => { e.preventDefault(); await attempt(async () => { const old = store.get(`month:${m}`); await store.put('month', { ...old, id: `month:${m}`, cur: currency(), income: read(income.value, 'income') }); say(t('Saved.')); }, form); } }, el('label.f', null, el('span', null, t('Income in {month}, in {cur}', { month, cur: symbol() })), income), el('button', null, t('Show what is left')));
    box.replaceChildren(big(r.spent, t('spent in {month}.', { month }))); rest.replaceChildren(el('p', null, t('Write your income, then the strip shows what is still there on each day.')), form); return;
  }
  const all = r.base + r.days.slice(0, r.now).reduce((a, d) => a + d.got, 0), by = ctx.sample ? {} : report(m, ctx.list).by, limits = ctx.sample ? {} : ctx.p.limits, later = GROUPS.later.reduce((a, c) => a + Math.max(0, (limits[c] ?? 0) - (by[c] ?? 0)), 0);
  // rent and other fixed costs of the plan that are neither paid nor entered as a bill: this money is not free
  const fixed = CATS.filter(c => limits[c] && !by[c] && !GROUPS.later.includes(c) && isSteady({ cat: c }) && !ctx.bills.some(b => b.kind !== 'in' && b.cat === c && dueOn(b, m))).reduce((a, c) => a + limits[c], 0);
  const free = r.left - r.open - later - fixed, days = r.n - r.now + 1, needs = and([r.open ? t('open bills of {sum}', { sum: cash(r.open) }) : '', later ? t('{sum} that you want to set aside', { sum: cash(later) }) : '', fixed ? t('{sum} for rent and other fixed costs', { sum: cash(fixed) }) : ''].filter(Boolean));
  if (r.now && (current || ctx.sample) && r.left >= 0) {
    if (free < -0.5) add(t('This is not enough for {needs}: {sum} are missing.', { needs, sum: cash(-free) }), 'bu-warn'); else { const daily = cash(Math.floor(free / days)); add(days === 1 ? needs ? t('After {needs} you have {free} for today.', { needs, free: cash(free) }) : t('Today is the last day of this month.') : needs ? t('After {needs} you have {free}, about {daily} for each of the {n} days that are left.', { needs, free: cash(free), daily, n: num(days) }) : t('That is about {daily} for each of the {n} days that are left.', { daily, n: num(days) })); }
  }
  if (r.now && r.end !== null) add(r.end >= 0 ? t('At this pace about {sum} will be left on {day}, with all bills paid.', { sum: cash(r.end), day: last }) + (later > r.end + 0.5 ? ` ${t('That is less than you want to set aside.')}` : '') : t('At this pace about {sum} will be missing on {day}.', { sum: cash(-r.end), day: last }), r.end < 0 ? 'bu-warn' : ''); else if (current && r.now < r.n && !ctx.sample) add(t('As soon as you have noted payments for three days, a dashed line shows where the month is going.'), 'dim');
  if (fixed && (current || !r.now)) { add(t('Rent and other fixed costs of your plan are not in the strip yet. Enter them as monthly bills, then they hang from their day.'), 'dim'); more.at(-1).append(' ', el('a', { href: '#billpart' }, t('Enter my bills'))); }
  if (!r.now && r.open) add(t('After the bills {sum} will be left.', { sum: cash(r.base - r.open) }));
  const here = ctx.sample ? [] : ctx.list.filter(x => x.date.startsWith(m) && x.cur && x.cur !== currency()), lost = here.filter(x => x.sum === null); if (lost.length && rated().done) add(t('Not counted, because there is no exchange rate: {list}.', { list: lost.map(x => cash(x.amount, x.cur)).join(', ') }), 'dim'); if ((here.length > lost.length || ctx.p.from) && rated().table) add(t('Other currencies are converted with the rates of {day}.', { day: word(rated().table.date, { day: 'numeric', month: 'long', year: 'numeric' }) }), 'dim');
  box.replaceChildren(r.left < 0 ? big(-r.left, t('are missing in {month}.', { month })) : big(r.left, r.now ? t('still there of {sum} for {month}.', { sum: cash(all), month }) : t('for {month}, before the bills.', { month }))); rest.replaceChildren(...more);
}

// ---- noting quickly ----
const fast = $('#fast'), plan = $('#fastNeed').cloneNode(true); plan.id = 'fastPlan'; plan.firstChild.name = 'fixed'; plan.lastChild.removeAttribute('data-t'); plan.lastChild.textContent = t('This is the income of my plan, not extra money'); $('#fastNeed').after(plan); fast.elements.cat.append(...CATS.map(c => el('option', { value: c, selected: c === 'food' }, t(CAT[c]))));
const when = () => { const k = ctx.sample ? key() : dayOf(ctx.r.m, Math.min(chosen(), ctx.r.n)); return k > key() ? key() : k; }, kindNow = () => fast.elements.kind.value;
function fastDay() { const k = when(); $('#fastT').textContent = k === key() ? t('Note it now') : t('Note it for {day}', { day: dayMonth(k) }); $('#fastCur').textContent = t('Amount in {cur}', { cur: symbol() }); }
function fastKind() { const inside = kindNow() === 'in'; $('#fastCat').hidden = $('#fastNeed').hidden = inside; plan.hidden = !inside; if (inside) fast.elements.fixed.checked = ctx.r.base > 0 && !ctx.list.some(x => x.kind === 'in' && x.fixed && x.date.startsWith(ctx.r.m)); }
fast.addEventListener('change', e => { if (e.target.name === 'kind') fastKind(); if (e.target.name === 'cat') fast.elements.need.checked = isNeeded({ cat: e.target.value }); });
fast.addEventListener('submit', async e => { e.preventDefault(); const f = fast.elements, inside = kindNow() === 'in'; await attempt(async () => { const x = await store.put('money', { date: when(), amount: read(f.amount.value), cur: currency(), kind: kindNow(), name: f.name.value, ...(inside ? { fixed: f.fixed.checked } : { cat: f.cat.value, need: f.need.checked }) }); f.amount.value = f.name.value = ''; if (matchMedia('(pointer: fine)').matches) f.amount.focus(); else f.amount.blur(); say(noted(x), () => store.del(x.id)); }, fast); });

// ---- everything together ----
const go = m => { view.m = m; view.day = null; stop(); all(); }; $('#before').onclick = () => go(monthBy(view.m, -1)); $('#after').onclick = () => go(monthBy(view.m, 1)); $('#back').onclick = () => go(key().slice(0, 7));
// A list that is drawn again keeps the keyboard where it was
function keep(job) {
  const a = document.activeElement, part = a?.closest?.('#main [id]:not(button, input, select)'), all = part ? [...part.querySelectorAll('button, a, input, select, summary')] : [], i = all.indexOf(a), name = a?.getAttribute?.('aria-label') ?? a?.textContent; job();
  if (i < 0 || a.isConnected) return; const now = [...part.querySelectorAll('button, a, input, select, summary')]; (now.find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) ?? now[Math.min(i, now.length - 1)])?.focus({ preventScroll: true });
}
function all() { keep(() => { ctx = collect(); head(); face.paint(); legend(); day(); table(); fastKind(); paintPlan(ctx); paintBook(ctx); paintBills(ctx); paintGoals(); paintFund(ctx); paintReport(ctx); }); $('#main').dataset.up = ''; }
let soon = 0; const later = view.again = () => { soon ||= requestAnimationFrame(() => { soon = 0; all(); }); };
setUpBook(() => paintBook(ctx)); all(); store.on(['money', 'bill', 'month', 'goal'], later); store.on('me', () => { if (!building()) { stop(); } later(); setUpWorld(); }); needsRates(); setUpWorld();
function needsRates() { if ([...store.list('money'), ...store.list('bill'), ...store.list('month')].some(x => x.cur && x.cur !== currency())) needRates(later); } store.on(['money', 'month', 'bill', 'me'], needsRates);
(async () => { for (const b of bills()) if (b.ring) await remind(b); })().catch(() => {}); let today = key(); setInterval(() => { if (!document.hidden && key() !== today) { if (view.m === today.slice(0, 7)) view.m = key().slice(0, 7); today = key(); view.day = null; all(); } }, 30000);
if (location.hash === '#new') entry(); else if (location.hash.length > 1 && document.getElementById(location.hash.slice(1))) document.getElementById(location.hash.slice(1)).scrollIntoView();
