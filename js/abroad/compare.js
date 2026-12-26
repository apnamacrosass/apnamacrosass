// Two or three countries side by side, always for one kind of work and with the answers from the finder.
import { $, el, store } from '../kit.js';
import { find } from './finder.js';
import { jobOptions, time } from './board.js';
import { KIND, NEED, kindOf, options, plain, rich, source, years } from './parts.js';

const KEY = 'apnama-abroad-compare', SAYS = { now: 'You meet the rules that we read.', check: 'Possible, but ask first.', learn: 'Possible after learning.', later: 'Later than you want.', none: 'No way found in the pages that we read.', closed: 'Closed now.' };
const says = (c, list) => list.length ? list.map(d => el('p', null, el('b', null, `${KIND[kindOf(d)]}, ${years(d)}: `), d.text, ' ', source(c, d.src))) : ['Nothing found.'];
const ROWS = [
  ['Is the work asked for?', (c, r) => r.skill ? [el('b', null, `${NEED[r.skill.need]}. `), r.skill.why, ' ', source(c, r.skill.src)] : ['No page that we read names this work.']],
  ['With your answers', (c, r) => [el('b', null, SAYS[r.state]), r.best ? ` ${r.best.way.name}. ${time(r.best)}.` : null]],
  ['Ways for this work', (c, r) => r.ways.length ? [el('ul.pl', null, ...r.ways.map(w => el('li', null, w.way.name)))] : r.shut ? [r.shut.text, ' ', source(c, r.shut.src)] : ['No way found in the pages that we read.']],
  ['Language', c => c.language.map(l => el('p', null, el('b', null, `${l.name}, ${l.level}: `), plain(l.for), ' ', source(c, l.src)))],
  ['What the sources say to 2030', c => says(c, c.demand.filter(d => d.from <= 2030).slice(0, 2))],
  ['2031 to 2040', c => says(c, c.demand.filter(d => d.to > 2030).slice(-2))],
  ['Take care', c => rich(c, c.care[0])],
  ['Money', c => [c.currency]]];

export function startCompare(app) {
  const form = $('#cpform'), out = $('#cptable'), old = store.get(KEY, {}), names = app.list.map(c => [c.id, c.name]), known = id => names.some(n => n[0] === id);
  const pick = (name, label, list, value) => el('label.f', null, label, el('select', { name }, ...options(list, value)));
  const first = (app.found ?? []).filter(r => r.best).map(r => r.id), start = [...new Set([old.a, old.b, ...first, ...names.map(n => n[0])].filter(known))];
  form.append(pick('a', 'First country', names, start[0]), pick('b', 'Second country', names, start[1]), pick('c', 'Third country', [['', 'No third country'], ...names], known(old.c) ? old.c : ''), el('label.f', null, 'Work', el('select', { name: 'job' }, ...jobOptions(old.job ?? app.me.job))));
  function draw() {
    const v = Object.fromEntries(new FormData(form)), list = [...new Set([v.a, v.b, v.c].filter(Boolean))].map(app.by); store.set(KEY, v);
    if (list.length < 2) return out.replaceChildren(el('p.dim', null, 'Choose two different countries.'));
    const found = list.map(c => find({ ...app.person(), job: v.job }, [c])[0]);
    // The roles keep the table readable for screen readers, because on a phone the cells stand below each other.
    out.replaceChildren(el('table', { role: 'table', style: `--n:${list.length}` }, el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, el('td', { role: 'cell' }), ...list.map(c => el('th', { scope: 'col', role: 'columnheader' }, c.name)))),
      el('tbody', { role: 'rowgroup' }, ...ROWS.map(([title, cell]) => el('tr', { role: 'row' }, el('th', { scope: 'row', role: 'rowheader' }, title), ...list.map((c, i) => el('td', { role: 'cell' }, el('b.cp-name', { 'aria-hidden': 'true' }, c.name), el('div', null, ...cell(c, found[i])))))))));
  }
  form.addEventListener('change', draw); form.addEventListener('submit', e => e.preventDefault());
  app.onChange.push(() => { form.job.value = app.me.job; draw(); }); draw();
}
