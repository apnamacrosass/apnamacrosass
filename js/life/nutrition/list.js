// The end of the page: where every number and every fact comes from.
import { el } from '../../kit.js';
import { t } from '../words.js';
import { SOURCES } from './sources.js';
import { S, data } from './state.js';
export default async function sources(box) {
  const cost = await data('foodcost').catch(() => null), one = (name, year, href, licence) => el('li', null, el('a', { href, rel: 'noopener' }, name), year ? `, ${year}` : '', licence ? `, ${licence}` : ''), by = S.db, rows = [
    [t('Values of the foods'), [one(by.from, by.year, by.link, by.licence)]], [t('Reference values, energy and sport'), Object.values(S.needs?.sources ?? {}).map(s => one(s.name, s.year, s.link))], [t('Prices'), Object.values(cost?.sources ?? {}).map(s => one(s.name, s.year, s.link, s.licence)), Object.values(cost?.sources ?? {}).some(s => s.copy) && t('These price files were read from public copies of the originals.')],
    [t('Facts about nutrients, ages and sport'), Object.values(SOURCES).map(s => one(...s))]];
  box.replaceChildren(...rows.filter(r => r[1].length).map(([name, links, more]) => el('div', null, el('h3', null, name), el('ul.nu-sources', null, links), more ? el('p.dim', null, more) : '')), el('p.dim', null, t('Links without a year lead to pages that their authors keep up to date; read in December 2026 and January 2027. All meals are our own compositions.')));
}
