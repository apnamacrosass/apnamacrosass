// For what? Five ways of living: what changes, numbers only where a source confirms them and only for adults, and an example day made of the meals.
import { el } from '../../kit.js';
import { say } from '../frame.js';
import { num } from '../local.js';
import { SLOT } from '../names.js';
import { key } from '../plan.js';
import { ask, field, input } from '../quick.js';
import { both, t, w } from '../words.js';
import { energy, reading } from './calc.js';
import { asPlate, days, entry, into } from './kitchen.js';
import { NUT } from './names.js';
import { from } from './sources.js';
import { S, amount, and, data, lay, listen, want, who } from './state.js';
import { chips, list, mini } from './ui.js';

const SLOTS = { general: ['breakfast', 'snack', 'lunch', 'snack', 'dinner'], active: ['breakfast', 'snack', 'lunch', 'snack', 'dinner'], endurance: ['breakfast', 'snack', 'lunch', 'before', 'after', 'dinner'], strength: ['breakfast', 'snack', 'lunch', 'before', 'after', 'dinner'], recovery: ['breakfast', 'snack', 'lunch', 'snack', 'dinner'] };
const ROW = { 'carbs:day:1': w('Carbohydrates with about one hour of training a day'), 'carbs:day:3': w('Carbohydrates with one to three hours a day'), 'carbs:during': w('Carbohydrates during long sessions, for every hour'), 'protein:day': w('Protein over the whole day'), 'protein:after': w('Protein in one meal, for example after training') };
const span = (a, b, digits = 0) => a === b ? num(a, digits) : `${num(a, digits)} – ${num(b, digits)}`;

function numbers(id, me) {
  const rows = S.needs?.sport?.[id] ?? []; if (!['endurance', 'strength'].includes(id) || !rows.length) return '';
  if (me.now) return el('p', null, t('Ask your doctor or midwife which sport is good for you now. General numbers do not fit this time.'));
  return el('div', null, el('table.nu-table', null, el('caption.sr', null, t('What sport changes')), el('thead', null, el('tr', null, el('th', { scope: 'col' }, t('What sport changes')), el('th.num', { scope: 'col' }, t('per kg of body weight')), el('th.num', { scope: 'col' }, t('for you')))), el('tbody', null, rows.map(r => {
    const name = ROW[`${r.what}:${r.when}:${r.hours}`] ?? ROW[`${r.what}:${r.when}`]; if (!name) return null; const body = r.per.startsWith('kg');
    return el('tr', null, el('th', { scope: 'row' }, t(name)), el('td.num', null, body ? `${span(r.low, r.high, 2)} g` : '–'), el('td.num', null, !body ? `${span(r.low, r.high)} g` : me.kg ? `${span(r.low * me.kg, r.high * me.kg)} g` : r.about ? t('about {n}', { n: `${span(...r.about)} g` }) : '–'));
  }))), me.kg ? '' : el('p.dim', null, el('a', { href: '#need' }, t('With your weight you see the amounts for you'))), from([], [...new Set(rows.map(r => r.source))].map(k => S.needs.sources[k]).filter(Boolean).map(s => [s.name, s.year, s.link])));
}
function example(box, meals, id, turn, other) {
  const me = who(), day = days(meals, turn + 1, SLOTS[id])[turn], all = day.flatMap(([, m]) => asPlate(m)), goal = want(), r = reading(all, S.db, goal, .9, .5), need = S.needs && energy(S.needs.energy, me), low = need && r.total.kcal < need.low - 100;
  box.replaceChildren(el('h3', null, t('An example day')), el('ol.nu-day', null, day.map(([slot, m]) => el('li', null, el('button', { type: 'button', onclick: () => { const old = S.plate, was = S.sample; lay(asPlate(m)); document.getElementById('plate').scrollIntoView(); say(t('{name} is on the plate.', { name: both(m.name) }), () => lay(old, was)); } }, mini(asPlate(m), 84), el('span', null, el('small', null, t(SLOT[slot])), el('b', null, both(m.name)), el('span.sr', null, t('Put on my plate'))))))),
    el('p', null, me.minor ? '' : el('b', null, t('Together {kcal} and {g} g protein. ', { kcal: amount('kcal', Math.round(r.total.kcal / 10) * 10), g: num(r.total.protein) })), r.good.length ? t('That covers at least nine tenths of a day for: {list}.', { list: and(r.good.map(n => t(NUT[n][0]))) }) : '', r.low.length ? ` ${t('Less than half of: {list}.', { list: and(r.low.map(n => t(NUT[n][0]))) })}` : ''),
    low ? el('p', null, t('For you about {n} kcal are missing here. Take larger portions of grains, roots or nuts, or one more snack.', { n: num(Math.round((need.low - r.total.kcal) / 50) * 50) })) : '',
    el('div.lf-row', null, el('button', { type: 'button', onclick: () => ask(t('Add this day to my days'), [field(t('Day'), input('date', 'date', { required: true, value: key() }))], async d => { const back = await into(d.date, day.map(([slot, m]) => entry(m, slot))); say(t('Added to your day.'), back); }) }, t('Add this day to my days')), el('button.lf-quiet', { type: 'button', onclick: other }, t('Another day'))));
}
export default async function goal(box) {
  const [{ goals }, meals] = await Promise.all([data('nutrition'), data('meals')]), set = el('div'), words = el('div'), day = el('div'); let now = 'general', turn = 0;
  box.replaceChildren(set, el('div.nu-two.even', null, words, day)); const can = () => who().minor ? ['general', 'active', 'recovery'] : goals.map(g => g.id);
  const show = () => example(day, meals, now, turn, () => { turn = (turn + 1) % 7; show(); day.querySelector('.lf-quiet').focus(); });
  function paint() {
    const me = who(), g = goals.find(x => x.id === now);
    words.replaceChildren(el('h3', null, both(g.name)), el('p.nu-lead', null, both(g.lead)), list(g.point.map(both)), numbers(now, me), el('p', null, el('b', null, t('Not needed: ')), both(g.without)), me.minor ? el('p', null, t('For sport under 18 the same holds: eat enough, drink water and sleep well. Training diets and powders are not made for a growing body.')) : '',
      ['endurance', 'strength'].includes(now) ? el('p', null, t('Always tired, often ill, a stress fracture, or periods that stay away: then you may be eating too little for your sport. See a doctor.'), ' ', from(['reds']).firstChild) : '', from(g.src)); show();
  }
  const top = () => { if (!can().includes(now)) now = 'general'; set.replaceChildren(chips('nuGoal', t('What fits you best?'), goals.filter(g => can().includes(g.id)).map(g => [g.id, both(g.name)]), now, id => { now = id; turn = 0; paint(); })); };
  listen(what => { if (!what || what === 'me') { top(); paint(); } }); top(); paint();
}
