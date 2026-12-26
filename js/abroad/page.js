// Starts the page: load the countries, then every section. A link like abroad.html#japan opens that country.
import { $, $$, el } from '../kit.js';
import { load } from './data.js';
import { startBoard } from './board.js';
import { startTimeline } from './timeline.js';
import { startCountries } from './country.js';
import { startCompare } from './compare.js';
import { startPlan } from './plan.js';
import { startMoney } from './money.js';

startMoney();
const list = await load();
if (list.length) {
  const app = { list, by: id => list.find(c => c.id === id) ?? list[0], onChange: [], changed() { for (const f of this.onChange) f(); } };
  for (const start of [startBoard, startTimeline, startCountries, startCompare, startPlan]) start(app);
  const go = () => { const id = location.hash.slice(1); if (list.some(c => c.id === id)) app.open(id); else if (id) document.getElementById(id)?.scrollIntoView(); };
  addEventListener('hashchange', go); go();
} else {
  // Without a country the forms could not answer, so only the board says what happened.
  for (const n of $$('#ask, #timeline, #countries, #compare, #plan, .ab-jump')) n.hidden = true;
  $('#bdtitle').textContent = 'The board is empty'; $('#bdnote').textContent = '';
  $('#rows').replaceChildren(el('p.bd-wait', null, 'The countries could not be loaded. Check your connection. The rules about money below still work.'), el('button', { type: 'button', onclick: () => location.reload() }, 'Load again'));
}
