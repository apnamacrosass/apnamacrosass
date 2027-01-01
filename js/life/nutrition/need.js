// What I need: a few answers that are all optional, and the reference values that follow from them, each with its origin. Energy only for adults and only to keep the weight.
import { el } from '../../kit.js';
import { attempt } from '../frame.js';
import { country, imperial, land, num } from '../local.js';
import { band } from '../settings.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { energy } from './calc.js';
import { DIET, HAS, NUT, SET, WHOSE } from './names.js';
import { AS, extra } from './side.js';
import { from } from './sources.js';
import { S, amount, goalText, guide, listen, short, want, who } from './state.js';
import { chips } from './ui.js';

const ACTIVE = { low: w('Mostly sitting'), some: w('Some walking every day'), much: w('On my feet or sport most days'), very: w('Hard physical work or training') }, set = fn => attempt(() => store.change('me', fn)), later = fn => setTimeout(() => set(fn)); // a text field is saved when the focus has already moved on, so that it is not lost
const ROWS = ['protein', 'carbs', 'fat', 'sat', 'sugar', 'fibre', 'omega3', 'omega6', 'iron', 'calcium', 'magnesium', 'zinc', 'potassium', 'sodium', 'a', 'c', 'd', 'e', 'k', 'b12', 'folate'];
const number = (name, label, unit, factor, digits = 0) => { const v = store.me()[name], i = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', name, value: v ? num(v / factor, digits).replace(/,/g, '') : '', onchange: () => later(m => { const x = parseFloat(i.value.replace(',', '.')); m[name] = i.value.trim() ? Math.round(x * factor * 10) / 10 : undefined; }) }); return el('label.f.nu-num', null, el('span', null, label), el('span.nu-unit', null, i, unit ? el('em', null, unit) : null)); };

function questions(box) {
  const me = store.me(), p = who(), oz = imperial(), year = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', name: 'born', maxlength: 4, value: me.born ?? '', onchange: () => later(m => { const y = parseInt(year.value, 10); m.born = year.value.trim() ? y : undefined; if (m.born) m.age = band(y); }) });
  box.replaceChildren(el('label.f.nu-num', null, el('span', null, t('Born in the year')), el('span.nu-unit', null, year)),
    ...(p.minor ? [] : [number('height', t('Height'), oz ? 'in' : 'cm', oz ? 2.54 : 1, oz ? 1 : 0), number('weight', t('Weight'), oz ? 'lb' : 'kg', oz ? .45359 : 1, oz ? 0 : 1)]),
    chips('nuBody', t('Body'), [['female', t('Female')], ['male', t('Male')], ['', t('No answer')]], me.body ?? '', v => set(m => { m.body = v || undefined; if (v === 'male') m.now = undefined; })),
    p.age >= 12 && p.age < 56 && me.body !== 'male' ? chips('nuNow', t('At the moment'), [['', t('Neither')], ['pregnant', t('Pregnant')], ['breastfeeding', t('Breastfeeding')]], me.now ?? '', v => set(m => { m.now = v || undefined; })) : '',
    chips('nuActive', t('Movement'), Object.entries(ACTIVE).map(([k, x]) => [k, t(x)]), me.active, v => set(m => { m.active = v; }), '.wide'), chips('nuDiet', t('What do you eat?'), Object.entries(DIET).map(([k, x]) => [k, t(x)]), me.diet, v => set(m => { m.diet = v; }), '.wide'),
    el('fieldset.nu-set.wide', null, el('legend', null, t('I avoid (allergy or own wish)')), el('div.lf-chips', null, Object.entries(HAS).map(([k, x]) => el('label', null, el('input', { type: 'checkbox', name: 'nuAvoid', value: k, checked: me.avoid?.includes(k), onchange: e => set(m => { m.avoid = e.target.checked ? [...m.avoid ?? [], k] : (m.avoid ?? []).filter(y => y !== k); }) }), el('span', null, t(x)))), (me.avoid ?? []).filter(x => S.db.by[x]).map(x => el('button.lf-quiet', { type: 'button', onclick: () => set(m => { m.avoid = m.avoid.filter(y => y !== x); }) }, short(x), ' ✕', el('span.sr', null, t('Remove')))))),
    chips('nuGuide', t('Reference values from'), Object.entries(SET).map(([k, x]) => [k, t(x)]), guide(), v => set(m => { m.guide = v; }), '.wide'), el('p.dim.wide', null, t('Your answers stay on this device, encrypted.')));
}
function power(p) {
  const e = energy(S.needs.energy, p), src = S.needs.sources, more = S.needs.energy.more?.icmr?.[p.now], links = [src.mifflin, src.pal].map(x => [x.name, x.year, x.link]);
  if (p.minor) return el('div.nu-box', null, el('h3', null, t('You are still growing')), el('p', null, t('So there are no calories and no targets for protein here. Eat from all groups, have regular meals and trust your hunger. If you worry about eating or about your weight, talk to your parents or to a doctor.')));
  if (p.now) return el('div.nu-box', null, el('h3', null, t('Energy')), el('p', null, t('There is no calculation here while you are pregnant or breastfeeding, and eating less is not a good idea now. Your doctor or midwife knows your needs.')), guide() === 'icmr' && more ? el('p', null, p.now === 'pregnant' ? t('In India about {n} kcal more a day are recommended from the fourth month on.', { n: num(more[1]) }) : t('In India about {a} kcal more a day are recommended in the first six months, {b} kcal later.', { a: num(more[1]), b: num(more[0]) })) : '', from([], [[src.icmr.name, src.icmr.year, src.icmr.link]]));
  if (!e) return el('div.nu-box', null, el('h3', null, t('Energy')), el('p', null, t('With year, height and weight you also see how much energy keeps your weight as it is.')));
  return el('div.nu-box', null, el('h3', null, t('Energy')), el('p.nu-big', null, t('{a} to {b} kcal', { a: num(e.low), b: num(e.high) })), el('p', null, t('keep your weight as it is, estimated from age, height, weight and movement. People differ by several hundred kcal; how you feel over weeks says more than a formula.')), from([], links));
}
function values(box) {
  const p = who(), id = guide(), goal = want(), set = S.needs.sets[id], me = store.me(), about = [p.now === 'pregnant' ? t('pregnant') : p.now === 'breastfeeding' ? t('breastfeeding') : p.body === 'f' ? t('woman') : p.body === 'm' ? t('man') : '', me.born ? t('{n} years', { n: num(p.age) }) : p.minor ? t('under 18') : t('adult')].filter(Boolean).join(', ');
  const cell = (n, g) => g.portions ? t('some with every meal') : g.ask ? t('ask your doctor') : g.better ? t('at most {a}, better {b}', { a: amount(n, g.v), b: amount(n, g.better) }) : g.as === 'limit' ? t('at most {n}', { n: amount(n, g.v) }) : g.as === 'least' ? t('at least {n}', { n: amount(n, g.v) }) : goalText(n, g);
  box.replaceChildren(power(p), el('h3', null, t('Your values for one day')), el('p.dim', null, `${t(SET[id])}. ${p.minor && !me.body ? '' : `${t('Shown for')}: ${about}.`}`),
    el('dl.nu-vals', null, ROWS.filter(n => goal[n]).map(n => { const g = goal[n]; return el('div', null, el('dt', null, el('a', { href: '#nutrients', onclick: () => { S.about = n; } }, n === 'sugar' ? t('Free sugar') : t(NUT[n][0])), g.v ? el('small', null, [['limit', 'least'].includes(g.as) ? '' : t(AS[g.as] ?? AS.RDA), g.from === id ? '' : t(WHOSE[g.from])].filter(Boolean).join(', ')) : null, g.plus ? el('small', null, extra(g)) : null, g.split && !p.body ? el('small', null, t('women {a}, men {b}', { a: amount(n, g.split[0]), b: amount(n, g.split[1]) })) : null), el('dd', null, cell(n, g))); })),
    from([], [[set.name, set.year, set.link]]), id === 'efsa' && ['GB', 'NO', 'IS', 'LI', 'CH'].includes(country()) ? el('p.dim', null, t('{land} has partly its own values. Here you see those of the European Union.', { land: land() })) : '',
    el('details.nu-more', null, el('summary', null, t('What the words mean')), el('dl.nu-words', null, [
      ['RDA, PRI', t('The recommended amount: enough for almost all healthy people of this age. Less on one day is no problem.')], ['AI', t('Adequate intake: an estimate from what healthy people eat, where the exact need is not known.')],
      [t('Upper limit (UL)'), t('The highest amount that causes no harm when taken every day. It is mostly about tablets, not about food.')], [t('Your own need'), t('With an illness, medicines or a pregnancy it can be quite different. Then the value comes from a doctor or dietitian, not from a table.')]].flatMap(([a, b]) => [el('dt', null, a), el('dd', null, b)]))));
}
export default function need(box) {
  if (!S.needs) { box.replaceChildren(el('p', null, t('The reference values could not be loaded. Please check the connection.'))); return; }
  const ask = el('div.nu-me'), out = el('div.nu-out'); box.replaceChildren(el('div.nu-two', null, ask, out));
  const paint = what => { if (what && what !== 'me') return; const name = document.activeElement?.closest?.('.nu-me') ? [document.activeElement.name, document.activeElement.value, document.activeElement.type] : null; questions(ask); values(out); if (name?.[0]) ask.querySelector(name[2] === 'text' ? `[name="${name[0]}"]` : `[name="${name[0]}"][value="${name[1]}"]`)?.focus({ preventScroll: true }); };
  listen(paint); paint();
}
