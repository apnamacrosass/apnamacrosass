// The personal plan: steps in order, a calendar in months, ticks, print and text file. Everything stays on this device.
import { $, el, save, still, store, tell } from '../kit.js';
import { CHECKED, LESSONS, MONTHS, job as jobOf } from './data.js';
import { find, until } from './finder.js';
import { jobOptions, time } from './board.js';
import { link, options, plain } from './parts.js';

const KEY = 'apnama-abroad-plan';
const day = (ym, n = 0) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1 + n, 15); };
const named = (ym, n) => day(ym, n).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const code = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

// One step: key, name, text, and sometimes months, links, the papers to tick or a leaf of the passport to open.
function stepsOf(c, j, w) {
  const f = w.fit, page = c.sources[w.way.src], learn = w.tongue.filter(t => t.months), talk = learn[0] ?? w.tongue[0], official = page ? [[page[1], page[0]]] : [];
  return [
    { key: 'rule', name: 'Read the official page', text: `Is "${w.way.name}" still open? Write down what has changed since ${CHECKED}.`, links: official },
    talk && { key: 'talk', months: w.talk, name: learn.length ? `Learn ${learn.map(t => t.name).join(' and ')}` : `Show your ${talk.name}`, text: learn.length ? 'Learn one hour on most days, and speak aloud from the first week.' : 'Ask which language test counts, and book it early.', links: LESSONS[talk.l] ? [LESSONS[talk.l]] : [] },
    { key: 'skill', months: w.train, name: w.train ? `Learn ${j.work}` : f.learn ? `Get a first idea of ${j.work}` : `Repeat your ${j.work}`, text: w.train ? 'Learn it at a school or at work, and ask for a certificate. The playlist helps you to begin.' : f.learn ? 'You learn the job there. The playlist gives you a good start.' : 'Go through the playlist and repeat what you forgot.', links: [[`skills.html#${j.playlist}`, `Playlist: ${j.name}`]] },
    f.test && { key: 'test', months: MONTHS.test, name: 'Pass the skills test', text: 'Ask for the next dates and places. Practise with old questions if the office shows them.', links: official },
    { key: 'papers', name: 'Collect the papers', text: 'Begin while you learn. Tick what you have.', papers: c.papers },
    { key: 'ask', name: 'Practise the questions', text: 'Visa officers and employers ask about your work, your contract and your plans.', open: 'questions' },
    (f.offer || f.money || f.luck) && { key: 'offer', months: MONTHS.offer, name: f.learn ? 'Find a place to learn' : f.offer || f.money ? 'Find an employer' : 'Apply for the ballot or the invitation', text: f.offer || f.money ? 'Begin with the official pages of the country. An agent in India needs a licence.' : 'Nobody can say how long this takes, and nobody can sell you a better chance.', links: c.official.slice(0, 2).map(([n, u]) => [u, n]) },
    { key: 'check', name: 'Check the agent and the offer', text: 'Do this before you sign or pay.', links: [['#money', 'Check my offer']] },
    { key: 'visa', months: MONTHS.visa, name: 'Apply for the visa', text: f.luck ? 'This way has a ballot, a quota or an invitation. Have a second country ready.' : 'Fill in the form yourself or read every line before you sign. Everything must be true.', links: official },
    { key: 'fly', name: 'Before you fly', text: 'ECR in your passport: get the emigration clearance if the country is on the list. Get the insurance. Leave copies of the passport, the visa and the contract with your family.', links: [['#money', 'ECR and insurance']] },
  ].filter(Boolean);
}
// Language and skill run side by side; test, employer and visa come one after the other.
function calendar(steps, plan, from) {
  const of = k => plan.months[k] ?? steps.find(s => s.key === k)?.months ?? 0, rows = ['talk', 'skill'].filter(of).map(k => [k, 0, of(k)]); let at = Math.max(of('talk'), of('skill'));
  for (const k of ['test', 'offer', 'visa']) if (steps.some(s => s.key === k)) { if (k === 'visa' && from) at = Math.max(at, until(from, day(plan.begin))); rows.push([k, at, of(k)]); at += of(k); }
  return { rows, total: at };
}

export function startPlan(app) {
  const form = $('#plform'), out = $('#plout'), all = store.get(KEY, { now: null, plans: {} }), keep = () => store.set(KEY, all), now = new Date();
  // At the end of a month a plan begins with the next one.
  const begin = code(new Date(now.getFullYear(), now.getMonth() + (now.getDate() > 20 ? 1 : 0), 15));
  const place = el('select', { name: 'id' }, ...options(app.list.map(c => [c.id, c.name]))), work = el('select', { name: 'job' }, ...jobOptions(app.me.job)), way = el('select', { name: 'way' });
  form.append(el('label.f', null, 'Country', place), el('label.f', null, 'Work', work), el('label.f', null, 'Way', way), el('button.pri', { type: 'submit' }, 'Make my plan'));
  const ways = () => find({ ...app.person(), job: work.value }, [app.by(place.value)])[0].ways;
  const fill = name => { const list = ways(); way.disabled = !list.length; way.replaceChildren(...options(list.length ? list.map(w => [w.way.name, w.way.name]) : [['', 'No way found for this work']], name)); };
  place.addEventListener('change', () => fill()); work.addEventListener('change', () => fill());

  function nothing(c, j) { out.replaceChildren(el('p', null, `In the pages that we read we found no way to ${c.name} for ${j.work}. Choose another country, or ask on the official pages.`), el('ul.pl', null, ...c.official.map(([n, u]) => el('li', null, link(u, n))))); }
  function draw(id, jobId, name) {
    const c = app.by(id), j = jobOf(jobId); place.value = c.id; work.value = j.id; fill(name);
    const list = ways(), w = list.find(x => x.way.name === way.value) ?? list[0]; if (!w) return nothing(c, j);
    const key = `${c.id} ${j.id}`, plan = all.plans[key] ??= { begin, months: {}, done: {} }; if (plan.way !== w.way.name) { plan.way = w.way.name; plan.months = {}; } if (plan.begin < begin) plan.begin = begin;
    all.now = key; keep();
    const steps = stepsOf(c, j, w), sum = el('p.pl-sum', { 'aria-live': 'polite' }), cal = el('div.cal', { 'aria-hidden': 'true' }), count = el('p.pl-count'), when = {};
    function update() {
      const { rows, total } = calendar(steps, plan, w.fit.from), at = Object.fromEntries(rows.map(r => [r[0], r])), wide = Math.max(1, total);
      sum.replaceChildren(el('b', null, `${time(w, total)}. `), `You begin in ${named(plan.begin, 0)} and can start work in ${named(plan.begin, total)}${w.fit.luck ? ' at the earliest' : ''}.`);
      const marks = Array.from({ length: wide + 1 }, (_, i) => i).filter(i => i === 0 || day(plan.begin, i).getMonth() === 0);
      cal.replaceChildren(el('div.cal-top', null, el('span'), el('div', null, ...marks.filter((m, i) => i || !(marks[1] / wide < 0.2)).map(m => el('i', { style: `left:${Math.min(m / wide * 100, 88)}%` }, m ? String(day(plan.begin, m).getFullYear()) : day(plan.begin).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }))))),
        ...rows.map(([k, a, n]) => el('div', null, el('span', null, steps.find(s => s.key === k).name), el('div', null, el('b', { style: `left:${a / wide * 100}%;width:${Math.max(n / wide * 100, 1)}%` })))));
      for (const s of steps) if (when[s.key]) { const r = at[s.key]; when[s.key].textContent = r && r[2] ? r[2] === 1 ? named(plan.begin, r[1]) : `${named(plan.begin, r[1])} to ${named(plan.begin, r[1] + r[2] - 1)}` : 'This does not need extra time.'; }
      count.textContent = `${steps.filter(s => plan.done[s.key]).length} of ${steps.length} steps done`;
    }
    const tick = (k, text, big) => el(big ? 'label.tick.big' : 'label.tick', null, el('input', { type: 'checkbox', checked: Boolean(plan.done[k]), onchange(e) { plan.done[k] = e.target.checked; keep(); update(); } }), el('span', null, text));
    const item = s => el('li', null, tick(s.key, s.name, true), 'months' in s ? when[s.key] = el('p.pl-when') : null, el('p', null, s.text),
      s.papers ? el('ul.pl-papers', null, ...s.papers.map((t, i) => el('li', null, tick(`paper ${i}`, plain(t))))) : null,
      s.links?.length || s.open ? el('p.pl-links', null, ...(s.links ?? []).map(([u, n]) => u.startsWith('http') ? link(u, n) : el('a', { href: u }, n)), s.open ? el('button', { type: 'button', onclick: () => app.open(c.id, s.open) }, `Questions for ${c.name}`) : null) : null,
      'months' in s ? el('label.pl-months', null, 'Months ', el('input', { type: 'number', min: '0', max: '60', inputmode: 'numeric', value: String(plan.months[s.key] ?? s.months), oninput(e) { const n = Math.round(+e.target.value); if (e.target.value === '' || !(n >= 0 && n <= 60)) return; plan.months[s.key] = n; keep(); update(); } })) : null);
    const starts = Array.from({ length: 13 }, (_, i) => code(day(begin, i))), title = `${j.name} in ${c.name === 'United Kingdom' || c.name === 'United States' || c.name === 'United Arab Emirates' ? 'the ' : ''}${c.name}`;
    const text = () => [title, plan.way, sum.textContent, '', ...steps.flatMap(s => [`[${plan.done[s.key] ? 'x' : ' '}] ${s.name}${when[s.key] ? ` (${when[s.key].textContent})` : ''}`, `    ${s.text}`, ...(s.papers ?? []).map((t, i) => `    [${plan.done[`paper ${i}`] ? 'x' : ' '}] ${plain(t)}`), ...(s.links ?? []).filter(l => l[0].startsWith('http')).map(l => `    ${l[0]}`)]), '', `Rules checked on ${CHECKED}. The months are planning values, not a promise.`].join('\n');
    out.replaceChildren(el('article.paper', null, el('h3', null, title), el('p', null, `Way: ${w.way.name}`), sum, el('label.f.pl-begin', null, 'I begin in', el('select', { onchange(e) { plan.begin = e.target.value; keep(); update(); } }, ...options(starts.map(s => [s, named(s, 0)]), plan.begin))), cal, count,
      el('ol.pl-steps', null, ...steps.map(item)), el('p.dim', null, `The months are planning values of this page, not times of an office, and not a promise. Change them when you know better. Rules checked on ${CHECKED}.`)),
      el('div.row.pl-do', null, el('button.pri', { type: 'button', onclick: () => print() }, 'Print the plan'), el('button', { type: 'button', onclick: () => save('plan-work-abroad.txt', text()) }, 'Save as a text file'), el('button', { type: 'button', onclick() { delete all.plans[key]; all.now = null; keep(); out.replaceChildren(); tell('The plan is deleted.'); place.focus(); } }, 'Delete this plan')));
    update();
  }
  form.addEventListener('submit', e => { e.preventDefault(); draw(place.value, work.value, way.value); tell('Your plan is ready.'); });
  app.plan = ({ id, job, way: name }) => { draw(id, job, name); $('#plan').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); tell('Your plan is ready.'); };
  app.onChange.push(() => { if (all.now) return; work.value = app.me.job; fill(); });
  if (all.now && all.plans[all.now]) draw(...all.now.split(' '), all.plans[all.now].way); else fill();
}
