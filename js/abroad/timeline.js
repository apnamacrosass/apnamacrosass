// The time line 2027 to 2040, by country or by skill. A skill collects every row that names it, in all countries.
import { $, el, tabs } from '../kit.js';
import { JOBS, job as jobOf, skillOf } from './data.js';
import { jobOptions } from './board.js';
import { NEED, axis, link, options, row, source, sourceOf } from './parts.js';

const WEF = ['World Economic Forum: Future of Jobs 2025', 'https://www.weforum.org/press/2025/01/future-of-jobs-report-2025-jobs-of-the-future-and-the-skills-you-need-to-get-them/', '170 million new jobs, 92 million lost by 2030'];
const WORLD = [
  { jobs: 'nurse', from: 2030, to: 2030, kind: 'number', est: true, text: '5.8 million nurses were missing in the world in 2023. In 2030 it could still be 4.1 million.', s: ['World Health Organization, May 2025', 'https://www.who.int/news/item/11-05-2025-nursing-workforce-grows--but-inequities-threaten-global-health-goals', '5.8 million missing in 2023, 4.1 million in 2030'] },
  { jobs: 'nurse care', from: 2040, to: 2040, kind: 'number', est: true, text: 'All OECD countries together need 60% more care workers for old people by 2040 to keep the care of today. That is 13.5 million people.', s: ['OECD: care workers for old people, 2020', 'https://www.oecd.org/health/health-systems/LTC-Who-Cares-Facts-and-Figures-June-2020.pdf', '60% more care workers needed by 2040'] },
  { jobs: 'electrician plumber solar wind ev', kind: 'now', text: 'More than half of the energy companies that were asked cannot find enough people, above all electricians, pipe fitters and line workers.', s: ['International Energy Agency: World Energy Employment 2025', 'https://www.iea.org/reports/world-energy-employment-2025/executive-summary', 'electricians and fitters are missing'] },
  { jobs: 'chips', from: 2030, to: 2030, kind: 'number', est: true, text: 'The chip industry of the world needs more than 1 million extra skilled workers by 2030.', s: ['Deloitte: people for the chip industry', 'https://www.deloitte.com/us/en/Industries/tmt/articles/global-semiconductor-talent-shortage.html', 'more than 1 million extra people by 2030'] },
  { jobs: 'farming', from: 2027, to: 2030, kind: 'number', est: true, text: '35 million more farm jobs are expected in the world by 2030.', s: WEF },
  { jobs: 'software data security cloud robotics accounts driver warehouse construction', from: 2027, to: 2030, kind: 'number', est: true, text: 'For all work in the world: 170 million new jobs and 92 million lost jobs are expected by 2030. About 39% of the skills that people need at work change.', s: WEF }];

// Two texts tell the same if they share a big number and stand on the same page.
const big = text => (text.match(/\d[\d,.]{3,}\d/g) ?? []).filter(n => !/^(19|20)\d\d$/.test(n));
const same = (s, d) => s.src === d.src || big(s.why).some(n => big(d.text).includes(n));
const block = (name, rows) => el('div.tl-block', null, name ? el('h3', null, name) : null, axis(), el('ol.tl-rows', null, ...rows));
function byCountry(c) {
  const rows = [...c.demand].sort((a, b) => a.from - b.from || a.to - b.to).map(d => row(d, source(c, d.src)));
  return [block('', rows), c.differ?.length ? el('div.tl-differ', null, el('h3', null, 'The sources do not agree'), ...c.differ.map(d => el('p', null, d.text, ' ', ...[d.src].flat().flatMap((i, n, l) => [source(c, i, l.length > 1 ? `Source ${n + 1}` : 'Source'), ' '])))) : null];
}
function bySkill(list, id) {
  const j = jobOf(id), found = list.map(c => {
    const s = skillOf(c, id), rows = c.demand.filter(d => j.words.test(d.text));
    return { c, need: s?.need ?? 0, rows: [s && !rows.some(d => same(s, d)) ? row({ kind: 'now', label: NEED[s.need], text: s.why }, source(c, s.src)) : null, ...rows.sort((a, b) => a.from - b.from).map(d => row(d, source(c, d.src)))].filter(Boolean) };
  }).filter(x => x.rows.length).sort((a, b) => b.need - a.need || a.c.name.localeCompare(b.c.name));
  const world = WORLD.filter(w => w.jobs.split(' ').includes(id)).map(w => row(w, sourceOf(w.s))), silent = list.filter(c => !found.some(f => f.c === c)).map(c => c.name);
  return [world.length ? block('The world', world) : null, ...found.map(f => block(f.c.name, f.rows)), silent.length ? el('p.dim', null, `No page that we read names this work for ${silent.join(', ')}.`) : null];
}
export function startTimeline(app) {
  const what = $('#tlwhat'), out = $('#tlrows'), kept = { country: app.list[0].id, skill: app.me.job }; let mode = 'country';
  const draw = () => { kept[mode] = what.value; out.replaceChildren(...(mode === 'country' ? byCountry(app.by(what.value)) : bySkill(app.list, what.value)).filter(Boolean)); };
  const fill = () => { $('#tllabel').textContent = mode === 'country' ? 'Country' : 'Skill'; what.replaceChildren(...(mode === 'country' ? options(app.list.map(c => [c.id, c.name]), kept.country) : jobOptions(kept.skill))); what.value = kept[mode]; draw(); };
  what.addEventListener('change', draw);
  tabs($('#timeline .tabs'), m => { mode = m; fill(); }); fill();
  app.onChange.push(() => { if (mode === 'skill' || !JOBS.some(j => j.id === app.me.job)) return; kept.skill = app.me.job; });
  $('#differ').replaceChildren(...app.list.filter(c => c.differ?.length).map(c => el('details', null, el('summary', null, c.name), ...c.differ.map(d => el('p', null, d.text)), el('p', null, ...[...new Set(c.differ.flatMap(d => [d.src].flat()))].flatMap((i, n) => [n ? ', ' : 'Sources: ', link(c.sources[i][1], c.sources[i][0])])))));
}
