// The overview: one day from all parts of the life system. The dial shows the timetable, the list what is open, below stand money, sleep,
// the week, goals and the way to every module.
import { $, el } from '../kit.js';
import { start, say, attempt } from './frame.js';
import * as store from './store.js';
import { t } from './words.js';
import { byId, country, currency, date, firstDay, money, num, span, time, drink } from './local.js';
import { SLEEP, between, clock, due, key, mins, pieces, plus, tasksOn, weekOf } from './plan.js';
import { AREA, CAT, KIND, MOOD, PART } from './names.js';
import { dial } from './dial.js';
import { cells, columns, meter } from './charts.js';
import { ask, expense, field, glass, input, meal, mood, moved, pick, slept } from './quick.js';

await start();
const EXAMPLE = /* words */ [['Sleep', 'sleep', '22:45', '06:30'], ['Work', 'work', '09:00', '13:00'], ['Lunch', 'food', '13:00', '13:45'], ['Work', 'work', '13:45', '17:30'], ['Walk', 'move', '18:00', '18:40'], ['Dinner', 'food', '19:30', '20:15'], ['Time for myself', 'rest', '20:30', '22:00']].map(([name, kind, from, to], i) => ({ id: `block:example${i}`, name: t(name), kind, from, to }));
let shown = key(); const today = () => shown === key();
const place = () => store.me().place ?? { lat: byId[country()]?.lat ?? 20, lon: byId[country()]?.lng ?? 77 };
const blocks = () => store.list('block'), tasks = () => store.list('task'), nice = (k, o) => date(k, o);

const face = dial($('#dial'), () => { const own = blocks(), list = own.length ? own : EXAMPLE; return { date: shown, pieces: pieces(list, shown), tasks: tasksOn(tasks(), shown, store.day(shown).done), place: place(), today: today(), example: !own.length }; });

function head() {
  $('#dayname').textContent = today() ? t('Today') : shown === plus(key(), 1) ? t('Tomorrow') : shown === plus(key(), -1) ? t('Yesterday') : nice(shown, { weekday: 'long' });
  $('#daydate').textContent = nice(shown, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); $('#back').disabled = false;
}
$('#before').onclick = () => { shown = plus(shown, -1); all(); }; $('#after').onclick = () => { shown = plus(shown, 1); all(); }; $('#back').onclick = () => { shown = key(); all(); };

function open() {
  const list = tasksOn(tasks(), shown, store.day(shown).done), box = $('#open'), done = list.filter(x => x.done >= x.need).length, groups = Object.groupBy ? Object.groupBy(list, x => x.task.slot ?? 'any') : list.reduce((g, x) => ((g[x.task.slot ?? 'any'] ??= []).push(x), g), {});
  $('#openT').textContent = list.length ? t('{n} of {m} done', { n: num(done), m: num(list.length) }) : t('Your checklist');
  if (!list.length) { box.replaceChildren(el('p.dim', null, t('Nothing to tick off yet. Add what you want to do every day or every week, for example brushing teeth, a walk or watering the plants.')), el('div.lf-row', null, el('button', { type: 'button', onclick: starter }, t('Begin with six simple things')), el('button', { type: 'button', onclick: () => task() }, t('Write my own')))); return; }
  box.replaceChildren(...['morning', 'day', 'any', 'evening'].filter(s => groups[s]).map(s => el('section', null, el('h3', null, t(PART[s])), el('ul.lf-list', null, groups[s].map(({ task: x, need, done: n }) => el('li', null, el('label', null, el('input', { type: 'checkbox', checked: n >= need, onchange: () => tick(x, need, n) }), el('span', { class: n >= need ? 'on' : null }, x.name), need > 1 ? el('small', null, t('{n} of {m}', { n: num(n), m: num(need) })) : null), x.at ? el('small', null, time(x.at)) : null, SHOWN.test(x.guide ?? '') ? el('a.lf-quiet', { href: `grooming.html#${x.guide}`, 'aria-label': t('Show how: {name}', { name: x.name }) }, t('Show how')) : null, el('button.lf-quiet', { type: 'button', onclick: () => task(x), 'aria-label': t('Change {name}', { name: x.name }) }, t('Change'))))))), el('div.lf-row', { style: 'margin-top:12px' }, el('button', { type: 'button', onclick: () => task() }, t('Add something'))));
}
const SHOWN = /^(brush|between|tongue|rinse|hands|gel|nails|feet|bathe|deo|linen|period|face|cream|lotion|sun|hairwash|shave|beard|hairless)$/;   // the guides of the hygiene page
const tick = (x, need, n) => attempt(() => store.change(`day:${shown}`, d => { (d.done ??= {})[x.id] = n >= need ? 0 : n + 1; }));
const SIX = /* words */ [['Brush teeth', 'care', 'morning', 'brush'], ['Drink a glass of water', 'food', 'morning'], ['Eat fruit or vegetables', 'food', 'day', null, 5], ['Walk outside', 'move', 'day'], ['Brush teeth', 'care', 'evening', 'brush'], ['Put the phone away before bed', 'rest', 'evening']];
async function starter() { if (await attempt(async () => { for (const [name, area, slot, guide, times] of SIX) await store.put('task', { name: t(name), area, slot, guide, times, from: key() }); })) say(t('Added. Change or remove what does not fit you.')); }
export function task(old = {}) {
  const every = el('select', { name: 'every' }, [[1, t('every day')], [2, t('every second day')], [3, t('every third day')], [7, t('once a week')], [14, t('every two weeks')], [30, t('every 30 days')], [90, t('every 90 days')]].map(([v, x]) => el('option', { value: v, selected: v === (old.every ?? 1) }, x)));
  const w = ask(old.id ? t('Change') : t('Add something'), [field(t('What do you want to do?'), input('name', 'text', { value: old.name ?? '', required: true, maxlength: 60 })), el('div.lf-two', null, field(t('When?'), pick('slot', PART, old.slot ?? 'any')), field(t('How often?'), every), field(t('Times a day'), input('times', 'number', { value: old.times ?? 1 })), field(t('At a fixed time'), input('at', 'time', { value: old.at ?? '' }), t('May stay empty'))), field(t('Belongs to'), pick('area', AREA, old.area ?? 'own')), old.id ? el('button.lf-quiet.lf-danger', { type: 'button', onclick: async () => { w.close(); await attempt(async () => { const gone = await store.del(old.id); say(t('Deleted.'), () => store.put('task', gone)); }); } }, t('Delete')) : null].filter(Boolean),
    async d => { await store.put('task', { ...old, ...d, every: +d.every, from: old.from && +d.every === (old.every ?? 1) ? old.from : key() }); say(t('Saved.')); });
}

function budget() {
  const m = shown.slice(0, 7), cur = store.get(`month:${m}`)?.cur ?? currency(), out = store.list('money').filter(x => x.kind !== 'in' && x.date.startsWith(m) && (x.cur ?? cur) === cur), spent = out.reduce((s, x) => s + x.amount, 0), limits = store.get(`month:${m}`)?.limits ?? {}, plan = Object.values(limits).reduce((a, b) => a + b, 0), box = $('#money');
  if (!out.length && !plan) { box.replaceChildren(el('p.dim', null, t('Note what you spend for one week. Then you see where the money goes.')), el('button', { type: 'button', onclick: () => expense() }, t('Note the first expense'))); return; }
  const by = {}; for (const x of out) by[x.cat ?? 'other'] = (by[x.cat ?? 'other'] ?? 0) + x.amount; const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4), most = Math.max(...top.map(x => x[1]), 1);
  box.replaceChildren(el('p.lf-big', null, money(spent, cur)), el('p.dim', null, plan ? t('spent of {plan} planned for {month}', { plan: money(plan, cur), month: nice(shown, { month: 'long' }) }) : t('spent in {month}', { month: nice(shown, { month: 'long' }) })), plan ? meter(spent, plan, t('{a} of {b}', { a: money(spent, cur), b: money(plan, cur) })) : '',
    el('div.lf-lines', null, top.map(([c, n]) => el('div', null, el('span', null, t(CAT[c])), el('span', null, limits[c] ? t('{a} of {b}', { a: money(n, cur), b: money(limits[c], cur) }) : money(n, cur)), meter(n, limits[c] || most, `${t(CAT[c])}: ${money(n, cur)}`, limits[c] ? undefined : false)))), el('button', { type: 'button', onclick: () => expense() }, t('Money spent')));
}
function nights() {
  const [low, high] = SLEEP[store.me().age ?? 'adult'], days = Array.from({ length: 14 }, (_, i) => plus(shown, i - 13)), of = days.map(k => { const s = store.day(k).sleep; return s?.bed && s.up ? (mins(s.up) - mins(s.bed) + 1440) % 1440 / 60 : null; }), have = of.filter(x => x !== null), box = $('#sleep');
  if (!have.length) { box.replaceChildren(el('p.dim', null, t('Note when you fell asleep and woke up. After a few nights you see your own pattern.')), el('button', { type: 'button', onclick: () => slept(shown) }, t('Note last night'))); return; }
  const mean = have.reduce((a, b) => a + b) / have.length;
  box.replaceChildren(el('p.lf-big', null, span(mean * 60)), el('p.dim', null, t('average of {n} nights. The green field shows {a} to {b} hours, which health bodies name for this age.', { n: num(have.length), a: num(low), b: num(high) })), columns({ label: t('Sleep of the last 14 nights'), kind: 'k-sleep', band: [low, high], most: Math.max(high + 1, ...have), items: days.map((k, i) => ({ name: nice(k, { weekday: 'short', day: 'numeric', month: 'short' }), short: nice(k, { day: 'numeric' }), value: of[i], low: of[i] !== null && of[i] < low, tip: of[i] === null ? t('not noted') : span(of[i] * 60) })) }), el('button', { type: 'button', style: 'margin-top:14px', onclick: () => slept(shown) }, t('Note the sleep')));
}
function week() {
  const days = weekOf(shown, firstDay()), list = tasks(), areas = Object.keys(AREA).filter(a => list.some(x => x.area === a)), box = $('#week');
  if (!areas.length) { box.replaceChildren(el('p.dim', null, t('Your week appears here as soon as your checklist has entries.'))); return; }
  const rows = areas.map(a => ({ name: t(AREA[a]), of: days.map(k => { const d = store.day(k).done ?? {}, l = list.filter(x => x.area === a && due(x, k)); return l.length && k <= key() ? l.reduce((s, x) => s + Math.min(1, (d[x.id] ?? 0) / (x.times ?? 1)), 0) / l.length : null; }) }));
  const moves = days.reduce((s, k) => s + (store.day(k).move ?? []).reduce((a, x) => a + x.min, 0), 0);
  box.replaceChildren(cells(rows, days.map(k => nice(k, { weekday: 'narrow' })), (r, i, v) => `${r.name}, ${nice(days[i], { weekday: 'long' })}: ${v === null ? t('nothing planned') : t('{n} percent done', { n: num(v * 100) })}`), el('p.dim', { style: 'margin-top:12px' }, moves ? t('Exercise this week: {time}.', { time: span(moves) }) : t('No exercise noted this week.')));
}
function goals() {
  const list = store.list('goal').filter(g => !g.done), box = $('#goals'), say2 = (g, n) => g.cur ? money(n, g.cur) : `${num(n, 1)}${g.unit ? ` ${g.unit}` : ''}`;
  box.replaceChildren(...(list.length ? list.map(g => { const f = g.want ? (g.have ?? 0) / g.want : 0, left = g.due ? between(key(), g.due) : null; return el('div.lf-goal', null, el('div', null, el('b', null, g.name), el('span', null, t('{a} of {b}', { a: say2(g, g.have ?? 0), b: say2(g, g.want ?? 0) }))), meter(g.have ?? 0, g.want, `${num(f * 100)} %`, false), el('div.lf-row', null, el('button', { type: 'button', onclick: () => add(g) }, t('Add progress')), el('button.lf-quiet', { type: 'button', onclick: () => goal(g) }, t('Change')), left !== null ? el('small', null, left >= 0 ? t('{n} days left', { n: num(left) }) : t('the day has passed')) : null)); }) : [el('p.dim', null, t('A goal needs a number and, if you like, a day: 10,000 saved until June, 20 books, 50 walks.'))]), el('button', { type: 'button', onclick: () => goal(), style: 'margin-top:14px' }, t('Set a goal')));
}
const add = g => ask(g.name, [field(t('How much more?'), input('add', 'number', { required: true }), g.cur ?? g.unit)], async d => { const n = Number(String(d.add).replace(',', '.')); await store.put('goal', { ...g, have: Math.max(0, (g.have ?? 0) + n), log: [...(g.log ?? []), { date: key(), add: n }], done: g.want && (g.have ?? 0) + n >= g.want ? key() : undefined }); say((g.have ?? 0) + n >= g.want ? t('Goal reached: {name}.', { name: g.name }) : t('Saved.')); });
function goal(old = {}) {
  const kind = pick('kind', { save: 'Save money', count: 'Reach a number' }, old.kind ?? 'save'), unit = field(t('Unit'), input('unit', 'text', { value: old.unit ?? '', maxlength: 16 }), t('for example books, walks, hours')), show = () => { unit.hidden = kind.value === 'save'; }; kind.onchange = show; show();
  const w = ask(old.id ? t('Change') : t('Set a goal'), [field(t('Name of the goal'), input('name', 'text', { value: old.name ?? '', required: true, maxlength: 80 })), field(t('Kind'), kind), el('div.lf-two', null, field(t('Goal'), input('want', 'number', { value: old.want ?? '', required: true })), field(t('Until'), input('due', 'date', { value: old.due ?? '' }), t('May stay empty'))), unit, old.id ? el('button.lf-quiet.lf-danger', { type: 'button', onclick: async () => { w.close(); const gone = await store.del(old.id); say(t('Deleted.'), () => store.put('goal', gone)); } }, t('Delete')) : null].filter(Boolean), async d => { await store.put('goal', { ...old, ...d, cur: d.kind === 'save' ? old.cur ?? currency() : undefined, unit: d.kind === 'save' ? undefined : d.unit }); say(t('Saved.')); });
}
// One line of life for every module: what stands there now
const LIVE = {
  planner: () => { const p = pieces(blocks(), key()).filter(x => !x.tail && x.a > new Date().getHours() * 60 + new Date().getMinutes())[0]; return p ? t('Next: {name} at {time}', { name: p.name, time: time(clock(p.a)) }) : null; },
  budget: () => { const n = store.list('money').filter(x => x.kind !== 'in' && x.date === key()).reduce((s, x) => s + x.amount, 0); return n ? t('Spent today: {sum}', { sum: money(n) }) : null; },
  wellness: () => { const m = store.day(key()).mood?.at(-1); return m ? t('Last check-in: {mood}', { mood: t(MOOD[m.level - 1]) }) : null; },
  nutrition: () => { const d = store.day(key()), n = d.eat?.length ?? 0; return n || d.water ? [n ? t('Meals noted today: {n}', { n: num(n) }) : null, d.water ? t('water {n}', { n: drink(d.water) }) : null].filter(Boolean).join(', ') : null; },
  wardrobe: () => { const n = store.list('wear').filter(x => !x.off).length; return n ? t('{n} pieces in your wardrobe', { n: num(n) }) : null; },
  grooming: () => { const l = tasksOn(tasks().filter(x => ['care', 'skin', 'hair', 'groom'].includes(x.area)), key(), store.day(key()).done); return l.length ? t('{n} of {m} done today', { n: num(l.filter(x => x.done >= x.need).length), m: num(l.length) }) : null; },
};
function modules() { for (const a of document.querySelectorAll('#parts a')) { const s = a.querySelector('span'), live = LIVE[a.getAttribute('href').replace('.html', '')]?.(); s.dataset.t ||= s.textContent; s.textContent = live ?? t(s.dataset.t); } }

for (const [id, fn] of Object.entries({ qMoney: () => expense({ date: shown }), qMeal: () => meal(shown), qWater: () => attempt(async () => { const d = await glass(shown); say(t('Water today: {n}', { n: drink(d.water) }), () => store.change(d.id, x => { x.water -= 250; })); }), qMove: () => moved(shown), qSleep: () => slept(shown), qMood: () => mood(shown) })) $(`#${id}`).onclick = fn;
function example() { $('#example').hidden = blocks().length > 0; }
function all() { head(); face.paint(); open(); budget(); nights(); week(); goals(); modules(); example(); }
all(); store.on('block', () => { face.paint(); modules(); example(); }); store.on(['task', 'day'], () => { face.paint(); open(); nights(); week(); modules(); }); store.on(['money', 'month', 'me'], () => { budget(); modules(); face.paint(); }); store.on('goal', goals); store.on('wear', modules);
