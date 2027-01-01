// Meal ideas with what they bring and cost, the next seven days, and the shopping list that follows from them. Planned meals are saved in the days.
import { el } from '../../kit.js';
import { attempt, say } from '../frame.js';
import { date, drink, grams, num, weight } from '../local.js';
import { SLOT } from '../names.js';
import { key, plus } from '../plan.js';
import { ask, field, pick } from '../quick.js';
import * as store from '../store.js';
import { both, t, w } from '../words.js';
import { dietOf, reading, shopping } from './calc.js';
import { KITCHEN, ahead, asPlate, days, entry, fitting, into } from './kitchen.js';
import { itemName, itemOf } from './money.js';
import { DIET, GROUP, NUT } from './names.js';
import { addDay } from './picker.js';
import { about, and, costShort, data, inMoney, lay, listen, low, people, percent, priceOf, rough, S, short, want, who } from './state.js';
import { chips, mini, stepper } from './ui.js';

const FEW = 6, COLS = [['breakfast', ['breakfast']], ['lunch', ['lunch']], ['snack', ['snack', 'before', 'after']], ['dinner', ['dinner']]];
export default async function meals(box) {
  const all = await data('meals'), cards = el('div.nu-cards'), under = el('p'), count = el('p.dim', { role: 'status' }), sign = el('p.dim'), week = el('div'), buy = el('div'), small = new Map(), got = new Set(); let slot = '', kitchen = '', diet = '', few = FEW, self = false;
  const pictureOf = m => { if (!small.has(m.id)) small.set(m.id, mini(asPlate(m), 124)); return small.get(m.id); };
  function card(m) {
    const food = asPlate(m), { share } = reading(food, S.db, want()), best = Object.entries(share).filter(([n]) => n !== 'omega6').sort((a, b) => b[1] - a[1]).slice(0, 3), price = costShort(food), title = both(m.name), own = el('span.sr', null, `: ${title}`);
    return el('article.nu-card', null, pictureOf(m), el('div', null, el('h3', null, title), el('p.dim', null, [t(SLOT[m.slot]), t(KITCHEN[m.from]), t(DIET[dietOf(food.map(p => S.db.by[p.id]))] === DIET.all ? w('with fish or meat') : DIET[dietOf(food.map(p => S.db.by[p.id]))]), price].filter(Boolean).join(' · ')), el('p', null, both(m.why)), el('p.nu-best', null, `${t('Of a day')}: ${best.map(([n, x]) => `${low(t(NUT[n][0]))} ${x > 1 ? t('over 100 %') : percent(x)}`).join(', ')}`),
      el('div.nu-acts', null, el('button', { type: 'button', onclick: () => { const old = S.plate, was = S.sample; lay(food); document.getElementById('plate').scrollIntoView(); say(t('{name} is on the plate.', { name: title }), () => lay(old, was)); } }, t('Put on my plate'), own), el('button.lf-quiet', { type: 'button', onclick: () => addDay(food, title, m.slot) }, t('Add to my day'), own.cloneNode(true)))));
  }
  function ideas() {
    const me = who(), list = fitting(all, diet || undefined).filter(m => (!slot || m.slot === slot) && (!kitchen || m.from === kitchen)); cards.replaceChildren(...list.slice(0, few).map(card)); sign.textContent = cards.textContent.includes('≈') ? t('≈ stands for an estimate.') : ''; sign.hidden = !sign.textContent; count.textContent = me.avoid.length ? t('{n} meals. Those with foods that you avoid are left out.', { n: num(list.length) }) : t('{n} meals', { n: num(list.length) });
    under.replaceChildren(list.length > few ? el('button.nu-all', { type: 'button', onclick: () => { const at = few; few += 12; ideas(); cards.children[at]?.querySelector('button')?.focus({ preventScroll: true }); } }, t('Show more meals')) : list.length ? '' : t('No idea fits this choice yet. Put your own meal together on the plate and save it.'));
  }

  // ---- seven days
  const dates = () => Array.from({ length: 7 }, (_, i) => plus(key(), i)), planned = () => dates().flatMap(d => (store.day(d).eat ?? []).map((e, i) => ({ ...e, d, i })).filter(e => e.food?.length && (d > key() || ahead(d, e.slot ?? 'dinner')))), mine = () => store.list('meal').filter(m => m.food?.length);
  function choose(d, name, e) {
    const pool = [...mine(), ...fitting(all).filter(m => COLS.find(c => c[0] === name)[1].includes(m.slot)), ...fitting(all).filter(m => !COLS.find(c => c[0] === name)[1].includes(m.slot))], of = Object.fromEntries(pool.map(m => [m.id, m]));
    ask(`${d === key() ? t('Today') : date(d, { weekday: 'long' })}, ${t(SLOT[name])}`, [field(t('Meal'), pick('meal', { ...(e ? { '': t('Take it out') } : {}), ...Object.fromEntries(pool.map(m => [m.id, both(m.name)])) }, e ? pool.find(m => both(m.name) === e.name)?.id : pool[0]?.id))], async x => {
      const old = structuredClone(store.day(d).eat ?? []); await store.change(`day:${d}`, y => { const list = y.eat ??= [], fresh = of[x.meal] && { ...entry(of[x.meal], name), ...(e ? { at: e.at } : {}) }; if (e) { if (fresh) list[e.i] = fresh; else list.splice(e.i, 1); } else list.push(fresh); }); say(x.meal ? t('Planned.') : t('Taken out.'), () => store.change(`day:${d}`, y => { y.eat = old; }));
    }, x => x);
  }
  async function suggest() {
    const now = planned(), had = all.filter(m => now.some(e => e.name === both(m.name))).map(m => m.id), plan = days(all, 7, COLS.map(c => c[0]), had), back = [];
    await attempt(async () => { for (const [i, d] of dates().entries()) { const fresh = plan[i].filter(([s]) => ahead(d, s) && !now.some(e => e.d === d && COLS.find(c => c[0] === s)[1].includes(e.slot))).map(([s, m]) => entry(m, s)); if (fresh.length) back.push(await into(d, fresh)); } }); if (back.length) say(t('The empty places are filled.'), async () => { for (const b of back) await b(); });
  }
  function seven() {
    const list = planned(), full = list.length || self, on = d => d === key() ? t('Today') : date(d, { weekday: 'short', day: 'numeric', month: 'short' }), busy = document.activeElement?.dataset?.cell;
    week.replaceChildren(el('h3', null, t('My next seven days')), full ? '' : el('p', null, t('Let the page suggest a week from the meals that fit you, and change what you do not like. Out of it comes a shopping list.')), el('div.lf-row', null, el('button', { type: 'button', class: list.length ? null : 'pri', onclick: suggest }, list.length ? t('Fill the empty places') : t('Suggest a week')), full ? '' : el('button.lf-quiet', { type: 'button', onclick: () => { self = true; seven(); } }, t('I choose myself')), list.length ? el('button.lf-quiet', { type: 'button', onclick: clear }, t('Take everything out')) : ''),
      full ? el('table.nu-week', null, el('caption.sr', null, t('My next seven days')), el('thead', null, el('tr', null, el('td'), COLS.map(([s]) => el('th', { scope: 'col' }, t(SLOT[s]))))), el('tbody', null, dates().map(d => el('tr', null, el('th', { scope: 'row' }, on(d)), COLS.map(([s, both]) => { const here = list.filter(e => e.d === d && both.includes(e.slot)), cell = `${d}:${s}`; return el('td', null, el('small', null, t(SLOT[s])), here.map(e => el('button.nu-meal', { type: 'button', 'data-cell': cell, onclick: () => choose(d, s, e) }, e.name)), here.length || !ahead(d, s) ? '' : el('button.nu-none', { type: 'button', 'data-cell': cell, onclick: () => choose(d, s) }, '+', el('span.sr', null, t('Choose a meal')))); }))))) : '');
    if (busy) week.querySelector(`[data-cell="${busy}"]`)?.focus({ preventScroll: true }); if (list.length) { const r = reading(list.flatMap(e => e.food.filter(p => S.db.by[p.id])), S.db, want(), Infinity, 0), n = new Set(list.map(e => e.d)).size, goal = want(), share = Object.entries(r.share).map(([k, x]) => [k, x / n]).filter(([k]) => k !== 'omega6' && goal[k]), good = share.filter(x => x[1] >= .9).map(x => t(NUT[x[0]][0])), low = share.filter(x => x[1] < .6).sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => t(NUT[x[0]][0])); if (n > 2) week.append(el('p', null, good.length ? t('On average these days cover at least nine tenths of: {list}.', { list: and(good) }) : '', low.length ? ` ${t('Rather little of: {list}.', { list: and(low) })}` : '')); }
  }
  async function clear() { const old = dates().map(d => [d, structuredClone(store.day(d).eat ?? [])]).filter(x => x[1].length), now = planned(); await attempt(async () => { for (const [d] of old) { const out = new Set(now.filter(e => e.d === d).map(e => e.i)); if (out.size) await store.change(`day:${d}`, x => { x.eat = x.eat.filter((_, i) => !out.has(i)); }); } }); say(t('The plan is empty.'), async () => { for (const [d, eat] of old) await store.change(`day:${d}`, x => { x.eat = eat; }); }); }

  // ---- what to buy for them
  const amountText = (id, x) => { const per = itemOf(id)?.per; return per === 'dozen' ? t('{n} pieces', { n: num(Math.ceil(x * 12 - .01)) }) : per === 'l' ? drink(Math.ceil(x * 20) * 50) : x < 1 ? grams(Math.ceil(x * 100) * 10) : weight(Math.ceil(x * 10) / 10); };
  function shop() {
    const list = planned(); if (!list.length) { buy.replaceChildren(); return; } const n = S.people, { items, rest } = shopping(list.map(e => e.food.filter(p => S.db.by[p.id]).map(p => ({ id: p.id, g: p.g * n }))), S.db), groupOf = id => S.db.foods.find(f => f.buy?.[0] === id)?.group ?? 'other', sum = { v: 0, rough: false, open: 0 }, named = S.cost?.items, text = [];
    const line = (id, name, much, v, guess) => { text.push(`${name}: ${much}`); return el('li', null, el('label.lf-check', null, el('input', { type: 'checkbox', checked: got.has(id), onchange: e => { if (e.target.checked) got.add(id); else got.delete(id); } }), el('span', null, name), el('b', null, much)), el('em', null, v === null ? '–' : rough(guess, about(v)))); };
    const rows = named ? Object.entries(items).map(([id, x]) => { const p = priceOf(id), v = p && inMoney(p.v * x, p.cur); if (v) { sum.v += v; if (p.how === 'estimate') sum.rough = true; } else sum.open++; return [groupOf(id), id, itemName(id), amountText(id, x), v ?? null, p?.how === 'estimate']; }) : []; for (const [id, g] of Object.entries(rest)) { const p = priceOf(null, id), v = p && inMoney(p.v * g / 1000, p.cur); if (v) sum.v += v; else sum.open++; rows.push([S.db.by[id].group, id, short(id), grams(Math.ceil(g / 5) * 5), v || null]); }
    const parts = Object.keys(GROUP).map(k => [k, rows.filter(r => r[0] === k).sort((a, b) => a[2].localeCompare(b[2]))]).filter(x => x[1].length);
    const copy = el('button', { type: 'button', onclick: async () => { const all = `${t('Shopping list')}\n${text.join('\n')}`; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: all }); else { await navigator.clipboard.writeText(all); say(t('The list is copied.')); } } catch (e) { if (e.name !== 'AbortError') say(t('Copying did not work in this browser.')); } } }, t('Copy or send the list'));
    buy.replaceChildren(el('h3', null, t('Shopping list')), el('div.nu-for', null, stepper(t('People who eat along'), n, people), el('p', null, sum.v ? el('b', null, t(sum.rough ? w('About {m} together') : w('{m} together'), { m: about(sum.v) })) : '', sum.open && sum.v ? ` ${t('without {n} things that have no known price', { n: num(sum.open) })}` : '')), named ? el('div.nu-buy', null, parts.map(([k, list]) => el('section', null, el('h4', null, t(GROUP[k])), el('ul', null, list.map(([, id, name, much, v, guess]) => line(id, name, much, v, guess)))))) : el('p', null, t('The list needs the price file, which could not be loaded.')), copy, el('p.dim', null, t('Amounts as you buy them, with peel and cooking loss. Salt, spices and tea are not counted. What you still have at home you can tick off.'), sum.rough ? ` ${t('≈ stands for an estimate.')}` : ''));
  }
  const choice = (label, list, now, pick) => el('label.f', null, el('span', null, label), el('select', { onchange: e => { pick(e.target.value); few = FEW; ideas(); } }, list.map(([v, text]) => el('option', { value: v, selected: v === now }, text))));
  box.replaceChildren(el('div.nu-tools', null, chips('nuSlot', t('Which meal?'), [['', t('All')], ...Object.entries(SLOT).map(([k, x]) => [k, t(x)])], '', v => { slot = v; few = FEW; ideas(); }, '.wide'), choice(t('Kitchen'), [['', t('All kitchens')], ...Object.entries(KITCHEN).map(([k, x]) => [k, t(x)])], '', v => { kitchen = v; }), choice(t('Diet'), [['', t('My diet')], ...Object.entries(DIET).map(([k, x]) => [k, t(x)])], '', v => { diet = v; })), count, sign, cards, under, el('div.nu-plan', null, week, buy));
  listen(what => { if (!what || ['me', 'cost', 'price'].includes(what)) ideas(); if (!what || ['me', 'day', 'meal'].includes(what)) seven(); if (!what || ['me', 'day', 'people', 'cost', 'price'].includes(what)) { const at = document.activeElement, step = at?.dataset?.step; shop(); if (step) buy.querySelector(`[data-step="${step}"]`)?.focus({ preventScroll: true }); } }); ideas(); seven(); shop();
}
