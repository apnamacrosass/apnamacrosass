// All twenty nutrients: what they do, what too little and too much mean, the reference value, the upper limit, and the foods of this visitor that bring most.
import { $, el } from '../../kit.js';
import { num } from '../local.js';
import { both, t } from '../words.js';
import { richest, suits } from './calc.js';
import { icon } from './draw.js';
import { NUT, WHOSE } from './names.js';
import { AS, adder, extra } from './side.js';
import { from } from './sources.js';
import { S, amount, data, listen, goalText, percent, short, want, who } from './state.js';
import { chips } from './ui.js';

const LIST = ['protein', 'carbs', 'fat', 'omega3', 'omega6', 'fibre', 'sugar', 'iron', 'calcium', 'magnesium', 'zinc', 'potassium', 'sodium', 'a', 'c', 'd', 'e', 'k', 'b12', 'folate'], CUT = ['sugar', 'sodium'];
const title = n => n === 'sugar' ? t('Added sugar') : n === 'fat' ? t('Healthy fats') : t(NUT[n][0]);
// the foods that bring most in their usual portion; fat counts without the saturated part, carbohydrates without sweets
function best(n, me) {
  const db = S.db, v = f => n === 'fat' ? (db.of(f.id, 'fat', f.g) ?? 0) - (db.of(f.id, 'sat', f.g) ?? 0) : db.of(f.id, n, f.g) ?? 0;
  if (!['fat', 'carbs', 'sugar', 'protein'].includes(n)) return richest(db, n, me, 6).map(f => [f, v(f)]);
  return db.foods.filter(f => suits(f, me) && (n === 'sugar' ? f.free : f.group !== 'other') && !(n === 'fat' && db.of(f.id, 'sat') > db.of(f.id, 'fat') / 3) && v(f) > 0).sort((a, b) => v(b) - v(a)).slice(0, 6).map(f => [f, v(f)]);
}
export default async function nutrients(box) {
  const { nut } = await data('nutrition'), set = el('div'), out = el('div.nu-two.even.nu-about', { tabindex: -1 }); let now = 'protein';
  const limit = g => !g?.ul ? '' : el('p', null, el('b', null, t('Upper limit: ')), amount(now, g.ul.v), ' ', g.ul.only === 'supplements' ? t('from tablets and enriched foods. Normal food is not meant.') : g.ul.only === 'retinol' ? t('of the kind in liver, milk and tablets. Carrots and leaves do not count.') : t('a day, from food and tablets together.'), ` (${t(WHOSE.nasem)})`);
  function paint() {
    const x = nut[now], me = who(), g = want()[now], plain = me.minor && now === 'protein', cut = CUT.includes(now), foods = best(now, me), part = v => g?.v ? `, ${percent(v / g.v)}` : '';
    out.replaceChildren(el('div', null, el('h3', null, title(now)), el('p.nu-lead', null, both(x.does)), x.less ? el('p', null, el('b', null, t('Too little: ')), both(x.less)) : '', x.more ? el('p', null, el('b', null, t('Too much: ')), both(x.more)) : '',
      x.note ? el('p', null, both(x.note)) : '', plain ? el('p', null, t('You do not have to count it: some with every meal is enough.')) : g?.v ? el('p', null, el('b', null, `${t('Your reference for a day')}: `), goalText(now, g), `, ${t(AS[g.as] ?? AS.RDA)}, ${t(WHOSE[g.from])}`, g.better ? ` ${t('Less than {n} is better still.', { n: amount(now, g.better) })}` : '', g.plus ? ` ${extra(g)}` : '') : g?.ask ? el('p', null, t('For your needs now there is no general value: ask your doctor.')) : '', limit(g), from(x.src)),
    el('div.nu-tips', null, el('h3', null, cut ? t('Here it is') : t('Foods that bring much of it')), cut ? el('p.dim', null, t('For one portion. Looking at the label helps: most of it is in ready-made food.')) : el('p.dim', null, t('Only foods that fit you, for one portion. A touch puts them on your plate.')),
      ...foods.map(([f, v]) => cut ? el('p.nu-add', null, icon(f), el('span', null, el('b', null, short(f.id)), el('small', null, `${amount(now, v)}, ${t(f.say)}`))) : adder(f.id, plain ? t(f.say) : `${amount(now, v)}${part(v)}, ${t(f.say)}`)), foods.length ? '' : el('p', null, t('None of the foods that you eat gives much of it.'))));
  }
  const top = () => { set.replaceChildren(chips('nuNut', t('Nutrient'), LIST.map(n => [n, title(n)]), now, n => { now = n; paint(); }, '.nu-slide')); };
  const ask = () => { if (!S.about || !LIST.includes(S.about)) return; now = S.about; S.about = null; top(); paint(); const on = $('input:checked', set); on?.closest('label').scrollIntoView({ block: 'nearest', inline: 'center' }); out.focus({ preventScroll: true }); };
  box.replaceChildren(set, out); listen(what => { if (!what || what === 'me') paint(); }); addEventListener('nu-open', e => { if (e.detail === 'nutrients') ask(); }); top(); paint();
}
