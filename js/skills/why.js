// Why this skill: the countries, the numbers with their sources and what is needed before one may work. And the view of a skill
// whose lessons are not written yet: what is planned, who asks for this work, and what is ready to learn now.
import { el } from '../kit.js';
const out = (href, ...text) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, ...text);
// "… until 2030 [1]" with a link to the first source
const cited = (text, sources) => text.split(/(\[\d+\])/).map(x => { const s = sources[x.match(/^\[(\d+)\]$/)?.[1] - 1]; return s ? el('a.sk-src', { href: s[1], target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Source ${x.slice(1, -1)}: ${s[0]}` }, x) : x; });
function countries(skill, lands) {
  // the name of the job there, when it is another one: "Germany, plumber and heating engineer"
  const names = c => skill.asked.filter(([id, job]) => id === lands[c] && ![skill.name, skill.short].includes(job)).map(([, job]) => job).join(', ');
  return el('ul.sk-lands', null, skill.countries.map(c => el('li', null, lands[c] ? el('a', { href: `abroad.html#${lands[c]}` }, c) : el('b', null, c), names(c) ? el('small', null, names(c)) : null)));
}
const abroad = () => el('a.btn', { href: 'abroad.html' }, 'Compare the countries and their rules');

export const why = (skill, d, lands) => el('div.sk-why', null,
  el('div', null, el('h3', null, 'Who needs this work'), el('p', null, cited(d.why, d.sources)), el('h4', null, 'Countries'), countries(skill, lands)),
  el('div', null, el('h3', null, 'Before you may work'), el('p', null, d.start), abroad()),
  el('div.sk-all-src', null, el('h4', null, 'Sources'), el('ol.sk-from', null, d.sources.map(([name, link]) => el('li', null, out(link, name))))));

export const planned = (skill, { lands, skills }) => {
  const ready = skills.filter(s => s.lessons), near = [...ready.filter(s => s.group === skill.group), ...ready.filter(s => s.group !== skill.group)].slice(0, 5);
  return el('div.sk-why.wrap', null,
    el('div', null, el('h3', null, 'The lessons for this skill are not written yet'), skill.plan?.length ? [el('p', null, 'This is what they will be about:'), el('ul.sk-plan', null, skill.plan.map(x => el('li', null, x)))] : null, near.length ? [el('h4', null, 'You can learn this now'), el('ul.sk-near', null, near.map(s => el('li', null, el('a', { href: `#${s.id}` }, s.name), ` ${s.lessons.length} lessons`)))] : null),
    skill.countries.length ? el('div', null, el('h3', null, 'Countries that ask for this work'), el('p', null, 'Open a country to see the reason, the papers and the language it wants.'), countries(skill, lands), abroad()) : null);
};
