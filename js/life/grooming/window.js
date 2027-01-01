// Helpers that several parts of the hygiene page use: the texts, small windows, links with their sources, the age rule, the people
// in the drawings.
import { el } from '../../kit.js';
import { t } from '../words.js';
import { date } from '../local.js';
import * as store from '../store.js';

export const data = {}; // data/life/grooming.json, filled once by js/life/grooming.js
export const child = () => store.me().age === 'child', young = () => child() || store.me().age === 'teen', grown = () => ['adult', 'older'].includes(store.me().age);

// Who is drawn: a tone of skin (0 to 5) and a colour of hair (0 to 5). Nothing chosen means many different people, one after the other.
export const look = { tone: null, hair: null };
const PEOPLE = [[2, 0], [4, 0], [0, 2], [5, 0], [1, 1], [3, 0], [0, 5], [1, 3], [4, 4], [2, 1]];
export const person = i => ({ tone: look.tone ?? PEOPLE[i % 10][0], hair: look.hair ?? PEOPLE[i % 10][1] });

export function panel(title, kids, wide) {
  const main = document.querySelector('#main'), box = el(`dialog.lf-box${wide ? '' : '.small'}`, { 'aria-labelledby': 'grT', lang: main.lang, dir: main.dir, onclose: () => box.remove(), onclick: e => { if (e.target === box) box.close(); } }, el('div.lf-in', null, el('div.lf-head', null, el('h2#grT', null, title), el('button', { type: 'button', onclick: () => box.close(), 'aria-label': t('Close') }, '✕')), ...kids));
  document.body.append(box); box.showModal(); return box;
}
export const link = (url, text) => el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);
// "Sources, read in December 2026. NHS: Gum disease, … " : the organization once, then its pages, with the year where the page names one
export function sources(ids) {
  const by = new Map(); for (const id of ids) if (data.sources[id]) { const [name, url, year] = data.sources[id], n = name.indexOf(', '), org = n < 0 ? name : name.slice(0, n), page = n < 0 ? name : name.slice(n + 2); by.set(org, [...by.get(org) ?? [], link(url, year ? `${page}, ${year}` : page)]); }
  return el('p.gr-src', null, `${t('Sources, read in {month}.', { month: date(`${data.read}-15`, { month: 'long', year: 'numeric' }) })} `, ...[...by].flatMap(([org, links]) => [el('b', null, `${org}: `), ...links.flatMap((a, i) => i ? [' · ', a] : [a]), '. ']));
}
// Puts tasks on the list of the day, but none twice. One press takes them back.
export async function onList(tasks) {
  const now = store.list('task'), made = []; for (const x of tasks) if (!now.some(o => o.guide === x.guide && (o.slot ?? 'any') === x.slot)) made.push(await store.put('task', x));
  return made;
}
