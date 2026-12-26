// Pieces that several sections share: a source that opens in place, a text with sources, a bar on the years 2027 to 2040.
import { el } from '../kit.js';
import { CHECKED, estimate } from './data.js';

export const link = (url, text) => el('a', { href: url, target: '_blank', rel: 'noopener' }, text);
export const lessonLink = ([url, text]) => url.startsWith('http') ? el('a.btn', { href: url, target: '_blank', rel: 'noopener' }, text) : el('a.btn', { href: url }, text);
const box = (name, url, says) => el('span.src-in', { hidden: true }, link(url, name), says ? `: ${says}. ` : '. ', `Checked on ${CHECKED}.`);
// The source opens under the sentence, so nobody loses the place on the page.
export function sourceOf([name, url, says], label = 'Source') {
  const inner = box(name, url, says), press = el('button', { type: 'button', 'aria-expanded': 'false', 'aria-label': `${label}: ${name}`, onclick() { inner.hidden = !inner.hidden; press.setAttribute('aria-expanded', !inner.hidden); } }, label);
  return el('span.src', null, press, inner);
}
export const source = (country, i, label) => country.sources[i] ? sourceOf(country.sources[i], label) : null;
// "text [3]" becomes the text and a button for source 3.
export function rich(country, text) {
  const marks = [...text.matchAll(/\[(\d+)\]/g)].map(m => +m[1] - 1).filter(i => country.sources[i]);
  return [text.replace(/\s*\[\d+\]/g, ''), ...marks.flatMap(i => [' ', source(country, i)])];
}
// "Software and IT" becomes "software and IT".
export const small = text => text.replace(/\b[A-Z][a-z]+/g, w => w.toLowerCase());
export const plain = text => text.replace(/\s*\[\d+\]/g, '');

export const KIND = { num: 'Number', est: 'Estimate', dir: 'Direction', now: 'Today' };
export const kindOf = r => r.kind === 'now' ? 'now' : r.kind === 'direction' ? 'dir' : estimate(r) ? 'est' : 'num';
export const years = r => r.from === undefined ? r.label ?? 'Today' : r.from === r.to ? String(r.from) : `${r.from} to ${r.to}`;
export function row(r, src) {
  const kind = kindOf(r);
  return el(`li.tl-row.is-${kind}`, null, el('div.strip', { 'aria-hidden': 'true' }, r.from === undefined ? null : el(`i.${kind}`, { style: `grid-column:${r.from - 2026}/${r.to - 2025}` })),
    el('div', null, el('p.tl-when', null, el('b', null, years(r)), kind === 'now' ? null : el('span', null, KIND[kind])), el('p', null, r.text, ' ', src)));
}
export const axis = () => el('div.tl-axis', { 'aria-hidden': 'true' }, el('div', null, ...[2027, 2030, 2035, 2040].map(y => el('span', { style: `grid-column:${y - 2026}` }, String(y)))));
export const flaps = code => el('span.flaps', { 'aria-hidden': 'true' }, ...[...code].map((c, i) => el('b', { style: `--i:${i}` }, c)));
export const options = (list, chosen) => list.map(([value, text]) => el('option', { value, selected: value === chosen }, text));
export const NEED = { 3: 'A source calls it a shortage', 2: 'A source names this work', 1: 'Little is said about it' };
