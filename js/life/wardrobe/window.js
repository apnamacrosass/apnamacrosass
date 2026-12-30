// Small windows of the wardrobe page and helpers that several of its parts use
import { el } from '../../kit.js';
import { t, w } from '../words.js';
import { num } from '../local.js';
import { KIND } from './kinds.js';
import { alone } from './draw.js';
import { amount } from './number.js';

export function panel(title, kids, wide) {
  const main = document.querySelector('#main'), box = el(`dialog.lf-box${wide ? '' : '.small'}`, { 'aria-labelledby': 'waT', lang: main.lang, dir: main.dir, onclose: () => box.remove(), onclick: e => { if (e.target === box) box.close(); } }, el('div.lf-in', null, el('div.lf-head', null, el('h2#waT', null, title), el('button', { type: 'button', onclick: () => box.close(), 'aria-label': t('Close') }, '✕')), ...kids));
  document.body.append(box); box.showModal(); return box;
}
export const clo = v => t('{n} clo', { n: num(v, 2) });
export const picture = (r, hang) => r.photo ? el('img.wa-photo', { src: r.photo, alt: '', decoding: 'async' }) : KIND[r.kind] ? alone(r.kind, { colour: r.colour, hang }) : null;
export const link = (url, text) => el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);
export const options = (map, now) => Object.entries(map).map(([value, text]) => el('option', { value, selected: value === String(now ?? '') }, text));
export const PLACE = { under: w('On the skin'), thermtop: w('On the skin'), thermlegs: w('On the skin'), top: w('Top'), legs: w('Legs'), set: w('Dress or robe'), robe: w('Over it'), mid: w('Warm layer'), outer: w('Outer layer'), socks: w('Feet'), shoes: w('Feet'), head: w('Head'), neck: w('Neck'), hands: w('Hands'), extra: w('With you') };
// A number that was typed in, read with the marks of the visitor's country
export const typed = v => amount(v, num(123456.5, 1).match(/[^\d]/)?.[0]);
export const go = {}; // what one part of the page offers to the others: about(kind), add(kind), repaint()
