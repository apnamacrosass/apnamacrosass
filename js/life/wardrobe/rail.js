// All clothes on their rails, and the window that explains one of them
import { $, el } from '../../kit.js';
import { both, t } from '../words.js';
import { country, num } from '../local.js';
import { OCCASION } from '../names.js';
import { SHOPS, domain, link as shop } from '../../data/shops.js';
import * as store from '../store.js';
import { DAYS, FABRIC, GROUPS, KIND, SOURCE } from './kinds.js';
import { alone } from './draw.js';
import { clo, go, link, options, panel } from './window.js';

let text; const SHELF = ['head', 'feet', 'under'];
export function rails(data) {
  text = data; const box = $('#kinds'), pick = el('select', { onchange: () => show(pick.value) }, options({ '': t('every occasion'), ...Object.fromEntries(Object.entries(OCCASION).map(([k, v]) => [k, t(v)])) }));
  $('#allFilter').replaceChildren(el('label.wa-f', null, el('span', null, t('Show clothes for')), pick));
  const show = fits => box.replaceChildren(...GROUPS.map(g => { const kinds = g.kinds.filter(id => !fits || KIND[id].fits.includes(fits)); return kinds.length ? el('section', null, el('h3', null, t(g.name)), rail(kinds.map(id => ({ kind: id, name: t(KIND[id].name), press: () => about(id) })), SHELF.includes(g.id))) : null; }).filter(Boolean)); show('');
}
// items: [{ kind, name, colour, photo, note, press }]. On a rail all pieces have the same scale, so that a coat is longer than a shirt.
export function rail(items, shelf) {
  const made = items.map(x => { const pic = x.photo ? el('img.wa-photo', { src: x.photo, alt: '', decoding: 'async' }) : alone(x.kind, { colour: x.colour, hang: shelf ? true : 'rail' }), b = x.photo ? [0, 0, 1, 230] : pic.getAttribute('viewBox').split(' ').map(Number); return { ...x, pic, high: b[3] }; }), most = Math.max(...made.map(x => x.high));
  return el(`ul.wa-rail.scroll${shelf ? '.shelf' : ''}`, null, made.map(x => { if (!shelf) x.pic.style.height = `${(x.high / most * 100).toFixed(1)}%`; return el('li', x.id ? { 'data-id': x.id } : { 'data-kind': x.kind }, el('button', { type: 'button', onclick: x.press }, el('span.wa-hung', null, x.pic), el('b', null, x.name), x.note ? el('small', null, x.note) : null)); }));
}
export function shops(q) { const cc = country(), who = { women: ' women', men: ' men' }[store.me().wearing] ?? ''; return SHOPS.filter(s => s.in(cc) && (s.kinds.includes('f') || s.kinds.includes('c'))).slice(0, 8).map(s => el('a', { href: shop(s, q + who, cc), target: '_blank', rel: 'noopener noreferrer nofollow', title: domain(s) }, s.name)); }
export function about(id) {
  const k = KIND[id]; if (!k) return; const src = SOURCE[k.from], more = text?.about?.[id], line = (name, ...value) => el('div', null, el('dt', null, name), el('dd', null, ...value)), low = s => s.join(', ');
  const box = panel(t(k.name), [el('div.wa-about', null, el('div.wa-large', null, alone(id, { hang: true, label: t(k.name) })), el('div', null, more ? el('p', null, both(more), ...(more.url ? [' ', link(more.url, more.source)] : [])) : null,
    el('dl', null, k.clo ? line(t('Warmth'), clo(k.clo), k.up ? ` ${t('(thick cloth up to {n})', { n: num(k.up, 2) })}` : '', ' ', src ? link(src.url, `${src.name}, ${src.year}`) : el('em', null, t('estimated: {like}', { like: t(k.basis) }))) : null, line(t('Good for'), low(k.fits.map(o => t(OCCASION[o])))), line(t('Weather'), low(k.days.map(d => t(DAYS[d])))), k.fabrics.length ? line(t('Usual cloth'), low(k.fabrics.map(f => t(FABRIC[f])))) : null, line(t('Care'), both(text.care[k.care])), line(t('So that it lasts'), both(text.last[k.last]))))),
    el('div', null, el('h3', null, t('Look for it')), el('p.dim', null, t('These links only open a search in shops of your country. They are not a recommendation. Second-hand shops, tailors and swapping are often cheaper.')), el('p.wa-shops', null, shops(k.q))), el('div.lf-row', null, el('button.pri', { type: 'button', onclick: () => { box.close(); go.add(id); } }, t('I have this')))], true);
}
