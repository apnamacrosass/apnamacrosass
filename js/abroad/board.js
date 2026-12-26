// The departure board. It lists the countries; after the questions it sorts them and says in plain words why.
import { $, $$, el, still, store, tell } from '../kit.js';
import { CHECKED, JOBS, LESSONS, LEVELS, MONTHS, PLACES, job as jobOf } from './data.js';
import { find } from './finder.js';
import { flaps, lessonLink, link, options, small, source } from './parts.js';

const GROUPS = [['Health', 'nurse care'], ['Trades', 'electrician plumber welder construction ev solar wind'], ['Transport and storage', 'driver warehouse'], ['Hotel, kitchen, farm', 'hotel cook farming'], ['Computers and engineering', 'software data security cloud robotics chips'], ['Office', 'accounts']];
const TITLES = { now: 'You meet the rules that we read', check: 'Possible, but ask first', learn: 'Possible after learning', later: 'Later than you want', none: 'No way found in the pages that we read', closed: 'Closed now' };
const HEADS = { ok: 'You have', miss: 'Still missing', plan: 'Not in the rule, but wise', check: 'Ask first', todo: 'Good to know' };
export const jobOptions = chosen => GROUPS.map(([name, ids]) => el('optgroup', { label: name }, ...options(ids.split(' ').map(id => [id, jobOf(id).name]), chosen)));
export const months = n => n === 1 ? '1 month' : `${n} months`;
// Nobody knows when an invitation comes, so those ways never get an "about".
export const time = (w, n = w.total) => w.fit.luck ? `At least ${months(n)}, if you are chosen` : `About ${months(n)}`;

function wayBlock(country, w) {
  const groups = Object.keys(HEADS).map(k => [k, w.reasons.filter(r => r.mark === k)]).filter(g => g[1].length), page = country.sources[w.way.src];
  return el('div.bd-way', null, el('h4', null, w.way.name), el('dl.reasons', null, ...groups.flatMap(([k, list]) => [el(`dt.is-${k}`, null, HEADS[k]), ...list.map(r => el('dd', null, r.text))])),
    page ? el('p.bd-page', null, 'Official page: ', link(page[1], page[0]), `. Checked on ${CHECKED}.`) : null);
}
function detail(app, r, person) {
  const c = r.country, j = jobOf(person.job), lesson = LESSONS[r.best?.tongue.find(t => t.months)?.l];
  return [
    r.skill ? el('p', null, r.skill.why, ' ', source(c, r.skill.src)) : el('p', null, `No page that we read says how many people are missing in ${j.work}.`),
    r.shut ? el('p', null, el('b', null, r.shut.check ? 'Look closely: ' : 'Closed: '), r.shut.text, ' ', source(c, r.shut.src)) : null,
    r.best ? wayBlock(c, r.best) : null,
    r.ways.length > 1 ? el('details.bd-more', null, el('summary', null, `Other ways in this country (${r.ways.length - 1})`), ...r.ways.slice(1).map(w => wayBlock(c, w))) : null,
    el('div.row', null, el('button', { type: 'button', onclick: () => app.open(c.id) }, `Read about ${r.name}`), r.best ? el('button', { type: 'button', onclick: () => app.plan({ id: c.id, job: person.job, way: r.best.way.name }) }, 'Make a plan') : null,
      el('a.btn', { href: `skills.html#${j.playlist}` }, `Learn ${j.work}`), lesson ? lessonLink(lesson) : null)];
}
const said = r => r.state === 'closed' ? 'Closed' : r.state === 'none' ? 'Look first' : r.best ? time(r.best) : '';

export function startBoard(app) {
  const form = $('#ask'), rows = $('#rows'), title = $('#bdtitle'), note = $('#bdnote');
  form.job.append(...jobOptions('electrician'));
  for (const l of ['en', 'de', 'ja']) form[l].append(...options(LEVELS.map((x, i) => [String(i), x]), '0'));
  $('#howmonths').textContent = `These are planning values of this page, not times of an office. One language level at about an hour a day: A1 ${MONTHS.step[1]} months, A2 ${MONTHS.step[2]}, B1 ${MONTHS.step[3]}, B2 ${MONTHS.step[4]}, C1 ${MONTHS.step[5]}. A trade course 12 months, a degree or nursing 36. A skills test ${MONTHS.test}, finding the employer or waiting for an invitation ${MONTHS.offer}, papers and visa ${MONTHS.visa}. Learning a language and a trade can go on at the same time. In your plan you can change every number.`;

  // One line of the board: a button, and below it a room that is filled when it opens for the first time.
  const line = (code, name, sub, press, state, status) => {
    const room = el('div.bd-in', { hidden: true }), button = el('button', { type: 'button', onclick: () => press(room, button) }, flaps(code), el('span.bd-name', null, el('b', null, name), el('span', null, sub)), status ? el(`span.bd-state.is-${state}`, null, status) : null);
    if (state) button.setAttribute('aria-expanded', 'false');
    return el('li', null, button, state ? room : null);
  };
  const wanted = c => c.skills.filter(s => s.need === 3).slice(0, 3).map(s => small(s.name)).join(', ') || small(c.skills[0].name);
  // Before the questions the board is a list of all countries.
  function all() { title.textContent = 'All countries'; rows.replaceChildren(el('ol', null, ...app.list.map(c => line(PLACES[c.id][0], c.name, `Looks for: ${wanted(c)}`, () => app.open(c.id))))); }
  const unfold = (r, p) => (room, button) => { if (!room.childNodes.length) room.append(...detail(app, r, p).filter(Boolean)); room.hidden = !room.hidden; button.setAttribute('aria-expanded', !room.hidden); };
  function person() { const v = Object.fromEntries(new FormData(form)); return { job: v.job, school: +v.school, years: +v.years, en: +v.en, de: +v.de, ja: +v.ja, soon: +v.soon }; }
  function answer(quiet) {
    const p = person(), list = find(p, app.list), j = jobOf(p.job); app.me = p; app.found = list; store.set('apnama-abroad-me', p);
    const good = list.filter(r => ['now', 'check', 'learn'].includes(r.state)).length, first = list[0];
    title.textContent = `Your board: ${small(j.name)}`;
    note.textContent = good ? `${good} of ${list.length} countries fit your time. Press a country to see why.` : 'No country fits your time yet. The countries with the shortest way stand first under "Later than you want".';
    const states = Object.keys(TITLES).filter(s => list.some(r => r.state === s));
    rows.replaceChildren(...states.flatMap(s => [el('h3', null, TITLES[s]), el('ol', null, ...list.filter(r => r.state === s).map(r => line(PLACES[r.id][0], r.name, r.best?.way.name ?? r.shut?.text ?? 'Read the official page or choose another work.', unfold(r, p), s, said(r))))]));
    rows.classList.toggle('flip', !quiet && !still);
    if (!quiet) { const b = $('button', rows); if (first?.best) b.click(); tell(note.textContent); if (innerWidth < 900) $('.ab-board').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); }
    app.changed();
  }
  form.addEventListener('submit', e => { e.preventDefault(); answer(false); });
  const old = store.get('apnama-abroad-me', null), asked = new URLSearchParams(location.search).get('job');
  if (old) for (const [k, v] of Object.entries(old)) if (form[k] && $$('option', form[k]).some(o => o.value === String(v))) form[k].value = String(v);
  if (JOBS.some(j => j.id === asked)) form.job.value = asked;
  app.me = person(); app.person = person;
  if (old) answer(true); else all();
}
