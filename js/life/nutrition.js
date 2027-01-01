// Food and nutrition: the plate on top, below it the own needs, goals, meals, foods, nutrients, costs and ages. The parts below the plate are loaded when they come near.
import { $, $$, el } from '../kit.js';
import { say, start } from './frame.js';
import * as store from './store.js';
import { t } from './words.js';
import { reading } from './nutrition/calc.js';
import { NUT } from './nutrition/names.js';
import { addDay, keepMeal, numbers, picker } from './nutrition/picker.js';
import { plate } from './nutrition/plate.js';
import { side } from './nutrition/side.js';
import { S, amount, choose, first, lay, listen, load, name, percent, settings, shown, tell, today, want } from './nutrition/state.js';
import { grams } from './local.js';

const LATER = { need: () => import('./nutrition/need.js'), goal: () => import('./nutrition/goal.js'), meals: () => import('./nutrition/meals.js'), foods: () => import('./nutrition/foods.js'), nutrients: () => import('./nutrition/nutrients.js'), cost: () => import('./nutrition/cost.js'), ages: () => import('./nutrition/ages.js'), sources: () => import('./nutrition/list.js') };
await start();
const dish = $('#dish'), made = {}, fail = box => box.replaceChildren(el('p.lf-note', { role: 'alert' }, t('This part could not be loaded. Please check the connection.'), ' ', el('button.lf-quiet', { type: 'button', onclick: () => location.reload() }, t('Load again'))));
const ready = await load().then(() => true, () => false);
if (!ready) fail($('#side')); else {
  const draw = plate(dish, S.db, choose), beside = side($('#side')), foods = picker($('#pick')), table = $('#asTable'), acts = $('#acts'), view = $('#view'), note = $('#dishNote');
  S.undo = (text, old) => say(text, () => lay(old));
  function paint(what) {
    if (what === 'people') return;
    const list = shown(), { share } = reading(list, S.db, want()), eaten = today().length; if (what !== 'cost') draw.show(list, share, S.chosen, p => `${name(p.id)}, ${grams(p.g)}`); if (what !== 'cost' || !S.chosen) beside();
    view.hidden = !eaten; for (const i of $$('input', view)) i.checked = i.value === S.view; acts.hidden = !S.plate.length || S.view === 'day'; note.textContent = S.view === 'day' ? t('Everything from today on one plate') : S.sample ? t('An example. Change it or start with an empty plate.') : ''; if (!what || ['plate', 'me', 'meal'].includes(what)) foods(); if (table.open) numbers($('div', table));
    $('#dishSay').textContent = S.chosen?.kind === 'nut' ? `${t(NUT[S.chosen.id][0])}: ${share[S.chosen.id] === undefined ? '–' : percent(share[S.chosen.id])}` : '';
  }
  listen(paint); paint(); let known = settings();
  store.on(['me', 'day', 'meal', 'price'], id => { const kind = id.split(':')[0]; if (kind === 'me') { if (known === settings()) return; known = settings(); if (S.sample) S.plate = first(); } tell(kind); });
  $('#toDay').onclick = () => addDay(); $('#keep').onclick = () => keepMeal(); $('#clear').onclick = () => { const old = S.plate, was = S.sample; lay([]); say(t('The plate is empty.'), () => lay(old, was)); }; table.ontoggle = () => { if (table.open) numbers($('div', table)); };
  view.onchange = e => { S.view = e.target.value; S.chosen = null; tell('view'); };
  const make = id => made[id] ??= LATER[id]().then(m => m.default($(`#${id}Box`))).catch(e => { console.warn(e); delete made[id]; fail($(`#${id}Box`)); }), ids = Object.keys(LATER);
  // a jump goes to its place only when everything above it stands, so that nothing moves afterwards
  const jump = async id => { const at = ids.indexOf(id); if (at >= 0) await Promise.all(ids.slice(0, at + 1).map(make)); document.getElementById(id)?.scrollIntoView(); if (at >= 0) dispatchEvent(new CustomEvent('nu-open', { detail: id })); };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), id = a?.hash.slice(1); if (ids.includes(id)) { e.preventDefault(); history.replaceState(null, '', a.hash); jump(id); } });
  const near = new IntersectionObserver(list => { for (const x of list) if (x.isIntersecting) { near.unobserve(x.target); make(x.target.id); } }, { rootMargin: '700px 0px' }); for (const id of ids) near.observe(document.getElementById(id));
  if (ids.includes(location.hash.slice(1))) jump(location.hash.slice(1));
}
