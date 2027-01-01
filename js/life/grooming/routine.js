// A short routine for the skin and hair of the visitor, the ingredients in plain words, the test on the arm, what does not go together
// and the signs that need a dermatologist. All texts stand in data/life/grooming.json with their sources.
import { $, el, svg } from '../../kit.js';
import { both, t, w } from '../words.js';
import { date, num } from '../local.js';
import { key, plus } from '../plan.js';
import { attempt, say } from '../frame.js';
import { field, input } from '../quick.js';
import * as store from '../store.js';
import { picture } from './draw.js';
import { child, data, grown, onList, person, sources, young } from './window.js';

export const SKIN = { dry: w('Dry'), oily: w('Oily'), combination: w('Combination'), sensitive: w('Sensitive'), unsure: w('Not sure') };
export const HAIR = { straight: w('Straight'), wavy: w('Wavy'), curly: w('Curly'), coily: w('Very curly'), short: w('Short or none') };
const LINE = { straight: 'M3,9 H49', wavy: 'M3,9 q5.75,-10 11.5,0 t11.5,0 t11.5,0 t11.5,0', curly: 'M3,12 c9,2 13,-9 6,-9 c-7,0 -2,11 7,9 c9,-2 11,-9 5,-9 c-7,0 -2,11 7,9 c9,-2 11,-9 5,-9 c-7,0 -2,11 7,9 c5,-1 8,-4 9,-7', coily: 'M3,9 l3.8,-6 l3.8,12 l3.8,-12 l3.8,12 l3.8,-12 l3.8,12 l3.8,-12 l3.8,12 l3.8,-12 l3.8,12 l3.8,-12 l3.8,6', short: 'M6,14 v-5 M14,14 v-5 M22,14 v-5 M30,14 v-5 M38,14 v-5 M46,14 v-5' };
const GROUP = { water: w('Keep water in the skin'), sun: w('Against the sun'), active: w('For one special aim, only for adults'), leave: w('Better leave out') };
const skin = () => SKIN[store.me().skin] ? store.me().skin : 'unsure', hair = () => HAIR[store.me().hair] ? store.me().hair : 'straight';

const chips = (name, title, map, now, icon) => el('fieldset', null, el('legend', null, title), el('div.lf-chips.gr-kinds', null, Object.entries(map).map(([k, text]) => el('label', null, el('input', { type: 'radio', name, value: k, checked: k === now }), el('span', null, icon ? svg('svg', { viewBox: '0 0 52 18', 'aria-hidden': 'true' }, svg('path', { d: LINE[k] })) : null, t(text))))));
const row = (n, pic, title, text, guide) => el('li', null, el('div.gr-small', { 'aria-hidden': 'true' }, picture(pic, person(n)).node), el('div', null, el('h4', null, title), el('p', null, text), el('a', { href: `#${guide}`, 'aria-label': t('Show how: {name}', { name: title }) }, t('Show how'))));
function routine() {
  const s = data.skin[skin()], h = data.hair[hair()], every = h.every === 1 ? t('every day') : t('about every {n} days', { n: num(h.every) });
  $('#routine').replaceChildren(...[el('p.gr-how', null, both(s.how)),
    el('div.gr-day', null, el('section', null, el('h3', null, t('In the morning')), el('ol', null, row(0, 'face:wet', t('Wash'), both(s.wash), 'face'), row(1, 'face:dots', t('Cream'), both(s.cream), 'cream'), row(2, 'face:sun', t('Sunscreen'), both(data.sun), 'sun'))),
      el('section', null, el('h3', null, t('In the evening')), el('ol', null, row(3, 'face:foam', t('Wash'), both(s.wash), 'face'), row(4, 'face:spread', t('Cream'), both(s.cream), 'cream'))),
      el('section', null, el('h3', null, `${t('Hair')}: ${every}`), el('ol', null, row(5, hair() === 'short' ? 'face:beardoil' : 'face:hairfoam', t('Wash'), both(h.wash), 'hairwash'), row(6, hair() === 'short' ? 'face:sun' : 'face:haircream', t('Care'), both(h.care), 'hairwash'), row(7, hair() === 'short' ? 'body:shade' : 'face:haircomb', t('Go easy on it'), both(h.calm), 'hairwash')))),
    young() ? el('p.lf-note', null, t('Under 18 a gentle wash, a cream without fragrance and sunscreen are all that skin needs. Leave retinol, vitamin C and peeling acids alone, unless a dermatologist advises them.')) : el('p.lf-note', null, el('span', null, grown() ? null : el('b', null, `${t('For adults:')} `), both(data.one))),
    el('div.lf-row', null, el('button.pri', { type: 'button', onclick: list }, t('Put this routine on my list'))), sources(['aad-types', 'aad-moist', 'aad-order', 'aad-teens', 'aad-hair', 'aad-curly', 'aad-black', 'aad-sun'])].filter(Boolean));
}
async function list() {
  let made = []; const from = key(), h = data.hair[hair()], all = [{ name: t('Skin: wash, cream, sunscreen'), area: 'skin', slot: 'morning', every: 1, times: 1, from, guide: 'face' }, { name: t('Skin: wash, cream'), area: 'skin', slot: 'evening', every: 1, times: 1, from, guide: 'face' }, { name: t('Wash hair'), area: 'hair', slot: 'any', every: h.every, times: 1, from, guide: 'hairwash' }];
  if (await attempt(async () => { made = await onList(all); })) say(made.length ? t('{n} new tasks stand on your list.', { n: num(made.length) }) : t('All of this already stands on your list.'), made.length ? () => attempt(async () => { for (const x of made) await store.del(x.id); }) : null);
}
function ingredients() {
  const kid = child(), wide = matchMedia('(min-width: 940px)').matches; $('#stuff').replaceChildren(...Object.entries(GROUP).filter(([k]) => !(kid && k === 'active')).map(([k, name]) => el('details', { open: wide || k === 'water' }, el('summary', null, el('h3', null, t(name))), el('ul.gr-stuff', null, data.ingredients.filter(x => x.group === k).map(x => el('li', null, el('b', null, both(x.name)), el('p', null, both(x.for)), el('p', null, both(x.watch))))))), sources([...new Set(data.ingredients.flatMap(x => x.src))]));
}
function test() {
  const from = input('from', 'date', { value: key(), required: true }), out = el('output.gr-when'), show = () => { out.textContent = /^\d{4}-\d\d-\d\d$/.test(from.value) ? t('If nothing itches, burns or turns red until {a}, better {b}, you can use it.', { a: date(plus(from.value, 7)), b: date(plus(from.value, 10)) }) : ''; };
  $('#test').replaceChildren(el('ol', null, [t('Put a spot as large as a coin on the inner side of your arm or in the bend of the elbow.'), t('Twice a day, on the same spot, for seven to ten days. Leave it on as long as you would on the face.'), t('If the skin reacts, wash it off and do not use it again.')].map(x => el('li', null, x))), el('div.gr-change', { oninput: show }, field(t('First day'), from), out), sources(['aad-patch'])); show();
}
export function care() {
  const top = () => { $('#mySkin').replaceChildren(chips('skin', t('My skin'), SKIN, store.me().skin), chips('hair', t('My hair'), HAIR, store.me().hair, true)); };
  top(); routine(); ingredients(); test(); $('#mySkin').onchange = e => attempt(() => store.change('me', m => { m[e.target.name] = e.target.value; }));
  $('#mix').replaceChildren(...data.mix.map(x => el('li', null, el('b', null, both(x.a), el('i', { 'aria-hidden': 'true' }, ' + '), el('span.sr', null, ` ${t('with')} `), both(x.b)), el('p', null, both(x.say))))); $('#mixS').replaceChildren(sources([...new Set(data.mix.flatMap(x => x.src))]));
  $('#signs').replaceChildren(el('p.gr-urgent', { role: 'note' }, both(data.signs.now)), el('ul', null, data.signs.soon.map(x => el('li', null, both(x)))), sources(data.signs.src));
  store.on('me', () => { if (!$('#mySkin').contains(document.activeElement)) top(); routine(); ingredients(); });
}
export const redraw = () => routine();
