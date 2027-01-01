// Beside the plate: what the plate gives and what would go well with it, or the one food or nutrient that was touched.
import { el } from '../../kit.js';
import { grams, num } from '../local.js';
import { t, w } from '../words.js';
import { RIM, energy, ideas, pairs, reading, richest } from './calc.js';
import { icon } from './draw.js';
import { NUT, WHOSE } from './names.js';
import { src } from './sources.js';
import { S, amount, amountOf, and, choose, costOf, costLong, goalText, imperial, inText, name, percent, put, short, shown, want, who } from './state.js';

export const AS = { RDA: w('recommended amount (RDA)'), PRI: w('recommended amount (PRI)'), AI: w('adequate intake (AI)'), limit: w('not more than'), least: w('at least'), range: w('recommended range') };
const SHOWN = RIM.filter(n => n !== 'omega6'), nut = n => t(NUT[n][0]), close = () => el('button.nu-close', { type: 'button', onclick: () => choose() }, '✕', el('span.sr', null, t('Close')));
// A food that can be put on the plate with one touch; more is what stands below its name
export const adder = (id, more, g = S.db.by[id].g) => el('button.nu-add', { type: 'button', onclick: () => put(id, amountOf(id) + g) }, icon(S.db.by[id]), el('span', null, el('b', null, short(id)), el('small', null, more)), el('span.nu-plus', { 'aria-hidden': 'true' }, '+'));
// The shares of a day as bars: [[nutrient, amount]]
export function bars(list, goal, plain) {
  return el('ul.nu-bars', null, list.map(([n, v]) => { const x = goal[n]?.v ? v / goal[n].v : null; return el('li', null, el('span', null, nut(n)), plain && n === 'protein' ? null : el('b', null, amount(n, v)), el('i', { style: `--x:${Math.min(1, x ?? 0)}` }), el('em', null, x === null ? '' : percent(x))); }));
}
// Protein in pregnancy and while breastfeeding: what comes on top, in words
export const extra = ({ plus, v }) => { const g = x => num(x, 1); return who().now === 'breastfeeding' ? t('including {a} g on top in the first six months after birth, {b} g later', { a: g(plus[1]), b: g(plus[0]) }) : plus.length === 3 ? t('including {c} g on top in the last three months, before that {a} g and {b} g', { a: g(plus[0]), b: g(plus[1]), c: g(plus[2]) }) : t('including {b} g on top in the last three months, {a} g in the three months before', { a: g(plus[0]), b: g(plus[1]) }); };
export const portion = (id, g) => { const f = S.db.by[id], n = g / f.g; return Math.abs(n - 1) < .02 ? t(f.say) : t('{n} portions', { n: num(n, 1) }); };

function overall(box) {
  const list = shown(), day = S.view === 'day', me = who(), goal = want(), r = reading(list, S.db, goal, day ? .9 : 1 / 3, day ? .4 : .12), bill = costOf(list);
  if (!list.length) { box.replaceChildren(el('h2', null, day ? t('Nothing from today yet') : t('The plate is empty')), el('p', null, day ? t('Meals that you add to your day appear here together.') : t('Choose foods below. Half vegetables and fruit, a quarter grains or roots, a quarter pulses, nuts, eggs, fish or meat is a good start.'))); return; }
  const sums = [...(me.minor ? [] : [amount('kcal', r.total.kcal), t('{g} g protein', { g: num(r.total.protein) })]), ...(bill ? [costLong(bill)] : [])], p = pairs(list, S.db), tips = ideas(list, S.db, goal, me), sour = richest(S.db, 'c', me, 3, list.map(x => x.id)).map(f => short(f.id));
  const said = [
    p.protein && [t('{a} and {b} complement each other: grains have little of the building block lysine, pulses have much of it.', { a: short(p.protein[0]), b: inText(p.protein[1]) }), 'maize'],
    p.iron && [t('The vitamin C in {a} helps your body take up the iron in {b}.', { a: inText(p.iron[1]), b: inText(p.iron[0]) }), 'iron'], p.sour && [t('The iron in {a} is plant iron. Something with vitamin C beside it helps your body take it up, for example {list}.', { a: inText(p.sour[0]), list: and(sour) }), 'iron'],
    p.fibre && [t('Most of the fibre here comes from {a}.', { a: inText(p.fibre[0]) })], p.fat && [t('The fat in {a} is mostly unsaturated.', { a: inText(p.fat[0]) })]
  ].filter(Boolean).slice(0, 3);
  box.replaceChildren(el('h2', null, day ? t('What today gave you so far') : t('What this plate gives')), sums.length && el('p.nu-sums', null, sums.join(' · ')),
    r.good.length ? el('p', null, el('b', null, day ? t('A whole day or nearly: ') : t('A third of a day or more: ')), and(r.good.map(nut)), '.') : '', r.low.length ? el('p', null, el('b', null, t('Only little of: ')), and(r.low.slice(0, 5).map(nut)), '.') : '',
    said.length ? el('ul.nu-said', null, said.map(([text, key]) => el('li', null, text, key ? [' ', src(key)] : null))) : '',
    tips.length ? el('div.nu-tips', null, el('h3', null, t('This would go well with it')), tips.map(x => adder(x.f.id, x.brings.map(nut).join(', ')))) : '',
    r.low.includes('b12') && me.diet === 'vegan' ? el('p.dim', null, t('Vitamin B12 does not occur naturally in plant foods. Vegans need foods with added B12 or another reliable source; ask a doctor or dietitian.'), ' ', src('b12')) : el('p.dim', null, t('One plate does not have to bring everything. What counts is the week.')));
}

function food(box, id) {
  const f = S.db.by[id], oz = imperial(), show = g => oz ? num(g / 28.35, 1) : String(Math.round(g)), step = Math.max(1, f.g >= 40 ? Math.round(f.g / 2 / 5) * 5 : f.g / 2), field = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: 'nuGrams', value: show(amountOf(id)), onchange: () => { const v = parseFloat(field.value.replace(',', '.')) * (oz ? 28.35 : 1); if (v > 0) put(id, Math.round(v * 10) / 10); else field.value = show(amountOf(id)); } }), word = el('p.dim'), more = el('div');
  const move = d => put(id, Math.max(step, amountOf(id) + d)), fresh = () => {
    const g = amountOf(id), goal = want(), me = who(), v = n => S.db.of(id, n, g), list = SHOWN.filter(n => v(n) > 0 && goal[n]?.v).sort((a, b) => v(b) / goal[b].v - v(a) / goal[a].v).slice(0, 4).map(n => [n, v(n)]), bill = costOf([{ id, g }]);
    if (document.activeElement !== field) field.value = show(g); word.textContent = `${portion(id, g)}${f.usda && typeof f.usda === 'object' ? ` · ${t('values calculated from the ingredients')}` : ''}`; more.replaceChildren(list.length ? bars(list, goal, me.minor) : el('p', null, t('It mainly brings energy or taste.')), ...(bill ? [el('p', null, costLong(bill))] : []));
  };
  box.replaceChildren(close(), el('div.nu-what', null, icon(f, 76), el('div', null, el('h2', null, name(id)), word)), el('div.nu-step', null, el('button', { type: 'button', onclick: () => move(-step) }, '−', el('span.sr', null, t('Less'))), el('label', null, field, el('span', null, oz ? 'oz' : 'g'), el('span.sr', null, t('Amount'))), el('button', { type: 'button', onclick: () => move(step) }, '+', el('span.sr', null, t('More'))), el('button.lf-quiet', { type: 'button', onclick: () => { const old = S.plate; put(id, 0); S.undo?.(t('{name} was taken off the plate.', { name: short(id) }), old); } }, t('Take away'))), more); fresh(); return fresh;
}

function nutrient(box, n) {
  const list = shown(), me = who(), goal = want()[n]?.v ? want()[n] : null, ask = want()[n]?.ask, plain = me.minor && n === 'protein', { total, share } = reading(list, S.db, want()), from = list.filter(p => S.db.of(p.id, n, p.g) > 0).sort((a, b) => S.db.of(b.id, n, b.g) - S.db.of(a.id, n, a.g)).slice(0, 2), give = richest(S.db, n, me, 3, list.map(p => p.id));
  box.replaceChildren(close(), el('h2', null, nut(n)), plain ? el('p', null, t('Protein helps you grow. You do not have to count it: some pulses, nuts, milk, eggs, fish or meat with every meal is enough.')) : goal ? el('div', null, bars([[n, total[n]]], { [n]: goal }), el('p', null, `${t(AS[goal.as] ?? AS.RDA)}: `, el('b', null, goalText(n, goal)), ` (${t(WHOSE[goal.from])})`), goal.plus ? el('p.dim', null, extra(goal)) : '') : el('p', null, t('On this plate: {n}.', { n: amount(n, total[n]) }), ' ', ask ? t('For your needs now there is no general value: ask your doctor.') : t('There is no general reference value for it.')),
    from.length ? el('p', null, t('On this plate it comes mostly from: {list}.', { list: and(from.map(p => short(p.id))) })) : '', give.length ? el('div.nu-tips', null, el('h3', null, t('You eat these, and they give much of it')), give.map(f => adder(f.id, plain ? t(f.say) : `${amount(n, S.db.of(f.id, n, f.g))}, ${t(f.say)}`))) : el('p', null, t('None of the foods that you eat gives much of it.')),
    el('p', null, el('a', { href: '#nutrients', onclick: () => { S.about = n; } }, t('What it is good for'))));
}

// paint() after every change; the panel of a food only changes its numbers, so that the buttons keep the focus
export function side(box) {
  let now = '', fresh; return () => { const c = S.chosen, key = c ? `${c.kind}:${c.id}` : ''; if (c?.kind === 'food' && key === now && fresh) return fresh(); now = key; fresh = null; if (!c || c.kind === 'food' && !S.plate.some(p => p.id === c.id)) { now = ''; overall(box); } else if (c.kind === 'food') fresh = food(box, c.id); else nutrient(box, c.id); };
}
