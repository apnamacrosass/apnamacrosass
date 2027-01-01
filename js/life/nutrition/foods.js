// All foods with all their values: search, group, sorting by any nutrient, for one portion or for 100 g. A touch opens everything about one food.
import { $, el } from '../../kit.js';
import { country, grams, money, num } from '../local.js';
import { t } from '../words.js';
import { find, fits } from './calc.js';
import { icon } from './draw.js';
import { itemName, origin, ownPrice, PER, itemOf } from './money.js';
import { GROUP, HAS, NUT } from './names.js';
import { reason } from './picker.js';
import { S, about, amount, amountOf, and, choose, listen, name, percent, priceOf, put, tell, want, who } from './state.js';
import { chips } from './ui.js';

const FEW = 12, MORE = ['kcal', 'protein', 'carbs', 'fat', 'fibre', 'iron', 'calcium'];
export default function foods(box) {
  let words = '', group = '', n = 'fibre', per = 'portion', mine = false, all = false, open = ''; const db = S.db, body = el('tbody'), head = el('thead'), rest = el('p'), count = el('p.dim', { role: 'status' });
  const search = el('input', { type: 'search', id: 'nuSeek', autocomplete: 'off', maxlength: 40, oninput: () => { words = search.value.trim(); all = false; paint(); } }), much = f => per === '100' ? 100 : f.g;
  const choice = (label, list, now, pick) => el('label.f', null, el('span', null, label), el('select', { onchange: e => { pick(e.target.value); all = false; paint(); } }, list.map(([v, text]) => el('option', { value: v, selected: v === now }, text))));
  function cost(f) {
    const [item] = f.buy ?? [], p = priceOf(item, f.id); if (!S.cost) return ''; const own = el('button.lf-quiet', { type: 'button', onclick: () => ownPrice(item ?? f.id, item ? itemName(item) : name(f.id)) }, t('My price'));
    return el('p', null, p ? `${item ? `${itemName(item)}, ${t(PER[itemOf(item)?.per ?? 'kg'])}` : t(PER.kg)}: ${p.how === 'estimate' ? about(p.v, p.cur) : money(p.v, p.cur)}, ${origin(p)}. ` : `${t('No price is known for this food.')} `, own);
  }
  function one(f) {
    const g = much(f), me = who(), goal = want(), why = reason(f, me), list = Object.keys(NUT).filter(k => k !== 'free' && !(me.minor && k === 'kcal')), mix = typeof f.usda === 'object' ? Object.entries(f.usda) : null;
    return el('div.nu-one', null, el('p', null, `${t('One portion')}: ${t(f.say)}, ${grams(f.g)}.`, f.has?.length ? ` ${t('Contains: {list}.', { list: and(f.has.map(h => t(HAS[h]))) })}` : '', why ? ` ${t('For you')}: ${why}.` : ''),
      el('dl.nu-all20', null, list.map(k => { const v = db.of(f.id, k, g); return el('div', null, el('dt', null, t(NUT[k][0])), el('dd', null, v === null ? t('not measured') : amount(k, v), v && goal[k]?.v && !(me.minor && k === 'protein') ? el('small', null, percent(v / goal[k].v)) : null)); })), cost(f),
      el('p.dim', null, t('Values for {g}, percent of your reference for a day.', { g: grams(g) }), ' ', mix ? t('Calculated from a recipe with the USDA foods {list}.', { list: and(mix.map(([id, x]) => `${id} (${num(x * 100, 1)} %)`)) }) : t('USDA food number {n}.', { n: f.usda })),
      why ? '' : el('button', { type: 'button', onclick: () => { if (!amountOf(f.id)) put(f.id, f.g); S.chosen = null; choose('food', f.id); document.getElementById('plate').scrollIntoView(); } }, t('Put on the plate')));
  }
  function paint() {
    const me = who(), cols = (me.minor ? MORE.filter(k => !['kcal', 'protein'].includes(k)) : MORE).filter(k => k !== n), v = f => db.of(f.id, n, much(f)), list = (words ? find(db.foods, words, f => Object.values(f.name).join(' ')) : db.foods).filter(f => (!group || f.group === group) && (!mine || !fits(f, me))).sort((a, b) => (v(b) ?? -1) - (v(a) ?? -1)), few = all ? list : list.slice(0, FEW), most = Math.max(...list.map(f => v(f) ?? 0), 1e-9), digits = (k, x) => x === null ? '–' : num(x, x >= 10 || !NUT[k][2] ? 0 : x >= 1 ? 1 : 2);
    const th = (k, main) => el('th', { scope: 'col', class: `num${main ? ' main' : ' far'}`, 'aria-sort': main ? 'descending' : null }, main ? el('span', null, t(NUT[k][0]), ' ↓ ', el('small', null, NUT[k][1])) : el('button', { type: 'button', onclick: () => { n = k; sort.querySelector('select').value = k; paint(); } }, t(NUT[k][0]), el('small', null, NUT[k][1])));
    head.replaceChildren(el('tr', null, el('th', { scope: 'col' }, t('Food')), th(n, true), cols.map(k => th(k)))); count.textContent = t('{n} foods', { n: num(list.length) });
    body.replaceChildren(...few.flatMap(f => { const x = v(f), on = open === f.id, row = el('tr', { class: on ? 'on' : null }, el('th', { scope: 'row' }, el('button.nu-name', { type: 'button', 'aria-expanded': String(on), 'data-food': f.id, onclick: () => { open = on ? '' : f.id; paint(); $(`[data-food="${f.id}"]`, body)?.focus({ preventScroll: true }); } }, icon(f, 40), el('span', null, el('b', null, name(f.id)), el('small', null, `${t(f.say)}, ${grams(f.g)}`)))), el('td.num.main', null, el('span', null, digits(n, x), el('i', { style: `--x:${(x ?? 0) / most}` }))), cols.map(k => el('td.num.far', null, digits(k, db.of(f.id, k, much(f)))))); return on ? [row, el('tr.nu-open', null, el('td', { colspan: cols.length + 2 }, one(f)))] : [row]; }));
    rest.replaceChildren(list.length ? few.length < list.length ? el('button.nu-all', { type: 'button', onclick: () => { all = true; paint(); $$at(FEW); } }, t('Show all {n}', { n: num(list.length) })) : '' : t('Nothing found. Try another word.'));
  }
  const $$at = i => body.querySelectorAll('.nu-name')[i]?.focus({ preventScroll: true }), sort = choice(t('Sort by'), Object.keys(NUT).filter(k => k !== 'free' && !(who().minor && k === 'kcal')).map(k => [k, t(NUT[k][0])]), n, v => { n = v; });
  box.replaceChildren(el('div.nu-tools', null, el('label.f', { for: 'nuSeek' }, el('span', null, t('Search')), search), choice(t('Group'), [['', t('All groups')], ...Object.entries(GROUP).map(([k, x]) => [k, t(x)])], '', v => { group = v; }), sort, chips('nuPer', t('Amounts for'), [['portion', t('One portion')], ['100', '100 g']], per, v => { per = v; paint(); }), el('label.lf-check', null, el('input', { type: 'checkbox', onchange: e => { mine = e.target.checked; all = false; paint(); } }), el('span', null, t('Only what fits me')))), count,
    el('div.nu-wide', null, el('table.nu-table.nu-foods', null, el('caption.sr', null, t('Foods and their values')), head, body)), rest);
  listen(what => { if (!what || ['me', 'price', 'cost'].includes(what)) paint(); }); paint();
}
