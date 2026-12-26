// The passport of one country: five leaves with ways, skills, papers, questions and daily life.
import { $, el, still, tabs } from '../kit.js';
import { CHECKED, LESSONS, PLACES, TONGUES } from './data.js';
import { NEED, flaps, lessonLink, link, plain, rich, row, source } from './parts.js';
import { practice } from './practice.js';

const list = (c, items) => el('ul.pl', null, ...items.map(t => el('li', null, ...rich(c, t))));
const ways = c => el('div.broad', null, el('h4', null, 'Legal ways to work there'), el('div.ways', null, ...c.ways.map(w => { const page = c.sources[w.src]; return el('div.way', null, el('h5', null, w.name), el('p', null, w.who), list(c, w.needs), el('p', null, el('b', null, 'How long: '), ...rich(c, w.stay)), page ? el('p.way-page', null, 'Official page: ', link(page[1], page[0]), `. Checked on ${CHECKED}.`) : null); })));
const language = c => el('div', null, el('h4', null, 'The language you need'), el('dl.lv', null, ...c.language.flatMap(l => [el('dt', null, `${l.name}: ${l.level}`), el('dd', null, l.for, ' ', source(c, l.src))])),
  el('div.row', null, ...Object.keys(LESSONS).filter(l => l === 'en' || c.language.some(x => x.name.includes(TONGUES[l]))).map(l => lessonLink(LESSONS[l]))));
const care = c => el('div', null, el('h4', null, 'Take care'), list(c, c.care));
const skills = c => el('div', null, el('h4', null, 'Skills that are asked for'), ...c.skills.map(s => el('div.sk', null, el('h5', null, s.name), el(`p.need.n${s.need}`, null, NEED[s.need]), el('p', null, s.why, ' ', source(c, s.src)), s.playlist ? el('a.btn', { href: `skills.html#${s.playlist}` }, `Learn: ${s.name}`) : null)));
const demand = c => el('div', null, el('h4', null, 'From 2027 to 2040'), el('ol.tl-rows.small', null, ...c.demand.map(d => row(d, source(c, d.src)))));
const LEAVES = [['ways', 'Ways to work', c => [ways(c), language(c), care(c)]], ['skills', 'Skills', c => [skills(c), demand(c)]],
  ['papers', 'Papers', c => [el('div', null, el('h4', null, 'Papers people normally need'), list(c, c.papers), el('p.dim', null, 'Your office can ask for more. The official page has the full list.')), el('div', null, el('h4', null, 'Official pages'), el('ul.pl', null, ...c.official.map(([n, u]) => el('li', null, link(u, n)))))]],
  ['questions', 'Questions', c => [practice(c)]], ['life', 'Daily life', c => [el('div', null, el('h4', null, 'Living and working there'), list(c, c.life)), care(c)]]];

export function startCountries(app) {
  const places = $('#places'), pass = $('#pass'); let leaf = 'ways';
  places.append(...app.list.map((c, i) => el('button', { type: 'button', role: 'tab', 'data-tab': c.id, 'aria-selected': i ? 'false' : 'true', tabIndex: i ? -1 : 0, 'aria-controls': 'pass' }, c.name)));
  function show(id) {
    const c = app.by(id), bar = el('div.tabs.leaves', { role: 'tablist', 'aria-label': `Pages about ${c.name}` }, ...LEAVES.map(([key, name]) => el('button', { type: 'button', role: 'tab', 'data-tab': key, 'aria-selected': String(key === leaf), tabIndex: key === leaf ? 0 : -1 }, name))), page = el('div.leaf', { role: 'tabpanel' });
    const turn = key => { leaf = key; page.classList.toggle('alone', key === 'questions'); page.setAttribute('aria-label', LEAVES.find(l => l[0] === key)[1]); page.replaceChildren(...LEAVES.find(l => l[0] === key)[2](c)); };
    pass.setAttribute('aria-label', c.name);
    pass.replaceChildren(el('header.pass-top', null, flaps(PLACES[id][0]), el('div', null, el('h3', null, c.name), el('p', null, c.line)), el('p.stamp', null, 'Checked', el('b', null, CHECKED.replace('December', 'Dec')))),
      el('dl.pass-data', null, el('dt', null, 'Capital'), el('dd', null, c.capital), el('dt', null, 'Money'), el('dd', null, c.currency), el('dt', null, 'Ways to work'), el('dd', null, String(c.ways.length)), el('dt', null, 'Language'), el('dd', null, [...new Set(c.language.flatMap(l => plain(l.name).split(/ or |, /)))].join(', '))), bar, page);
    tabs(bar, turn); turn(leaf);
  }
  const choose = tabs(places, id => { show(id); history.replaceState(null, '', `#${id}`); });
  show(app.list[0].id);
  app.open = (id, key) => { if (key) leaf = key; choose(id); $('#countries').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); pass.focus({ preventScroll: true }); };
}
