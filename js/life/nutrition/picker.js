// Adding foods to the plate (search and groups), and what can be done with a finished plate: into the day, as an own meal, as a table.
import { $, el } from '../../kit.js';
import { say } from '../frame.js';
import { grams, num } from '../local.js';
import { SLOT } from '../names.js';
import { key } from '../plan.js';
import { ask, field, input, pick } from '../quick.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { find, fits, sum } from './calc.js';
import { icon } from './draw.js';
import { GROUP, HAS, NUT, WHOSE } from './names.js';
import { AS } from './side.js';
import { S, amount, amountOf, and, choose, goalText, lay, name, percent, put, short, shown, want, who } from './state.js';

const ROWS = [['veg', GROUP.veg], ['fruit', GROUP.fruit], ['grain', GROUP.grain], ['root', GROUP.root], ['pulse', GROUP.pulse], ['nut', GROUP.nut], ['milk egg', w('Milk and eggs')], ['fish meat', w('Fish and meat')], ['fat other', w('Fats and more')], ['mine', w('My meals')]], FEW = 9;
export const reason = (f, me) => { const k = fits(f, me); return !k ? '' : k === 'diet' ? t(me.diet === 'vegan' ? w('not vegan') : w('not vegetarian')) : k === 'avoid' ? t('contains {what}', { what: t(HAS[f.has.find(h => me.avoid.includes(h))]) }) : t('you avoid it'); };
export function picker(box) {
  let group = 'veg', words = '', all = false; const wide = matchMedia('(min-width: 720px)'), grid = el('div.nu-grid'), chips = el('div.lf-chips.nu-groups', { role: 'group', 'aria-label': t('Food groups') }), search = el('input', { type: 'search', id: 'nuFind', autocomplete: 'off', maxlength: 40, oninput: () => { words = search.value.trim(); all = false; paint(); } });
  function one(f, me) { const why = reason(f, me), on = amountOf(f.id) > 0; return el(`button.nu-food1${on ? '.nu-has' : ''}`, { type: 'button', disabled: Boolean(why), onclick: () => { if (amountOf(f.id)) choose('food', f.id); else put(f.id, f.g); } }, icon(f, 60), el('b', null, short(f.id)), el('small', null, why || (on ? t('on the plate') : `${t(f.say)}, ${grams(f.g)}`))); }
  function paint() {
    const me = who(), mine = store.list('meal').filter(m => m.food?.length); chips.replaceChildren(...ROWS.filter(([id]) => id !== 'mine' || mine.length).map(([id, text]) => el('label', null, el('input', { type: 'radio', name: 'nuGroup', value: id, checked: !words && id === group, onchange: () => { group = id; words = search.value = ''; all = false; paint(); $(`[name=nuGroup][value="${id}"]`, box)?.focus(); } }), el('span', null, t(text)))));
    if (!words && group === 'mine') { grid.replaceChildren(...mine.map(m => el('button.nu-food1.nu-meal1', { type: 'button', onclick: () => { lay(m.food.filter(p => S.db.by[p.id])); say(t('{name} is on the plate.', { name: m.name })); } }, el('b', null, m.name), el('small', null, and(m.food.slice(0, 3).filter(p => S.db.by[p.id]).map(p => short(p.id))))))); return; }
    const list = (words ? find(S.db.foods, words, f => Object.values(f.name).join(' ')) : S.db.foods.filter(f => group.split(' ').includes(f.group))).sort((a, b) => Boolean(fits(a, me)) - Boolean(fits(b, me))), few = all || wide.matches ? list : list.slice(0, FEW);
    grid.replaceChildren(...few.map(f => one(f, me)), ...(few.length < list.length ? [el('button.nu-all', { type: 'button', onclick: () => { all = true; paint(); grid.children[FEW]?.focus(); } }, t('Show all {n}', { n: num(list.length) }))] : []), ...(list.length ? [] : [el('p', null, t('Nothing found. Try another word.'))]));
  }
  wide.addEventListener('change', paint); box.replaceChildren(el('div.nu-find', null, el('h2', null, t('Add food')), el('label', { for: 'nuFind' }, el('span.sr', null, t('Search for a food')), search)), chips, grid); search.placeholder = t('Search for a food'); paint(); return paint;
}

// ---- what to do with the plate
const slotNow = () => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 19 ? 'snack' : 'dinner'; }, called = () => { const n = S.plate.map(p => short(p.id)).join(', '); return n.length > 80 ? `${n.slice(0, 78)}…` : n; };
export const clock = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export async function toDay(food, title, slot, date = key()) { const id = `day:${date}`; await store.change(id, x => { (x.eat ??= []).push({ at: clock(), slot, name: title, food }); }); return () => store.change(id, x => { const i = x.eat?.findLastIndex(e => e.name === title && e.slot === slot) ?? -1; if (i >= 0) x.eat.splice(i, 1); }); }
export function addDay(food = S.plate, title = called(), slot = slotNow()) {
  ask(t('Add to my day'), [field(t('Which meal?'), pick('slot', SLOT, slot)), field(t('Name'), input('name', 'text', { required: true, maxlength: 80, value: title })), field(t('Day'), input('date', 'date', { required: true, value: key() }))], async d => { const back = await toDay(food.map(p => ({ id: p.id, g: Math.round(p.g * 10) / 10 })), d.name, d.slot, d.date); say(t('Added to your day.'), back); });
}
export function keepMeal(food = S.plate, title = '', slot = slotNow()) {
  ask(t('Save as my meal'), [field(t('Name'), input('name', 'text', { required: true, maxlength: 80, value: title })), field(t('Which meal?'), pick('slot', SLOT, slot))], async d => { const r = await store.put('meal', { name: d.name, slot: d.slot, serves: 1, food: food.map(p => ({ id: p.id, g: Math.round(p.g * 10) / 10 })) }); say(t('Saved. You find it under "My meals".'), () => store.del(r.id)); });
}
// Every number of the plate as a table, with the kind of reference value
export function numbers(box) {
  const me = who(), goal = want(), list = shown(), { total, open } = sum(list, S.db), rows = Object.keys(NUT).filter(n => !(me.minor && ['kcal', 'protein'].includes(n)));
  box.replaceChildren(el('table.nu-table', null, el('caption.sr', null, t('What the plate contains')), el('thead', null, el('tr', null, [t('Nutrient'), t('On the plate'), t('Reference for a day'), t('Share')].map((x, i) => el('th', { scope: 'col', class: i ? 'num' : null }, x)))), el('tbody', null, rows.map(n => { const g = n === 'sugar' ? null : goal[n === 'free' ? 'sugar' : n], v = total[n]; return el('tr', null, el('th', { scope: 'row', class: n === 'free' ? 'sub' : null }, t(NUT[n][0]), open[n]?.length ? el('small', null, t('not measured for {list}', { list: and(open[n].map(short)) })) : null), el('td.num', null, amount(n, v)), el('td.num', null, g?.v ? [goalText(n, g), el('small', null, `${t(AS[g.as] ?? AS.RDA)}, ${t(WHOSE[g.from])}`)] : g?.ask ? t('ask your doctor') : '–'), el('td.num', null, g?.v ? percent(v / g.v) : '–')); }))));
}
