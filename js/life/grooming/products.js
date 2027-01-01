// What to look for when buying, the search links of shops, and the open list of products (Open Beauty Facts). Written after the public
// documentation of the service: 15 questions for one product and 10 searches a minute, no search while typing, licence ODbL for the
// data and CC BY-SA for the photos. Asked only after a press; sent are the number or the words, nothing else.
import { $, el } from '../../kit.js';
import { both, t, w } from '../words.js';
import { country, lang } from '../local.js';
import { attempt } from '../frame.js';
import { input } from '../quick.js';
import * as store from '../store.js';
import { SHOPS, domain, link as shop } from '../../data/shops.js';
import { child, data, link, sources, young } from './window.js';

const HOST = 'https://world.openbeautyfacts.org', FIELDS = 'code,product_name,product_name_en,brands,quantity,ingredients_text,ingredients_text_en,image_front_small_url';
const NOWAY = w('The list of products cannot be reached right now. Please try again later.'), FULL = w('Too many questions in a short time. Please wait a minute.'), ODD = w('The list of products gave an answer that this page does not understand.');
const trouble = why => Object.assign(new Error(why), { why }), kept = new Map(), word = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
async function ask(url) {
  if (kept.has(url)) return kept.get(url); let answer; try { answer = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(15000) }); } catch { throw trouble(NOWAY); }
  if ([429, 503].includes(answer.status)) throw trouble(FULL); if (!answer.ok && answer.status !== 404) throw trouble(NOWAY);
  let d; try { d = await answer.json(); } catch { throw trouble(answer.ok ? ODD : NOWAY); } if (!d || typeof d !== 'object') throw trouble(ODD); kept.set(url, d); return d;
}
// The last digit of a barcode is a sum of the others, so a typing mistake is seen before anybody is asked
export function barcode(text) { const s = String(text).replace(/[\s-]/g, ''); if (!/^\d+$/.test(s)) return null; if (![8, 12, 13, 14].includes(s.length)) throw trouble(w('A barcode has 8, 12, 13 or 14 digits.')); const sum = [...s.slice(0, -1)].reverse().reduce((n, c, i) => n + +c * (i % 2 ? 1 : 3), 0); if ((10 - sum % 10) % 10 !== +s.at(-1)) throw trouble(w('One digit of this number is wrong. Please compare it with the pack.')); return s; }
export function product(p) {
  if (!p || typeof p !== 'object') return null; const code = word(String(p.code ?? ''), 20), name = word(p.product_name_en, 120) || word(p.product_name, 120), photo = word(p.image_front_small_url, 300);
  return name || word(p.brands, 80) ? { code: /^\d+$/.test(code) ? code : '', name: name || t('Without a name'), brand: word(p.brands, 80), size: word(p.quantity, 40), stuff: word(p.ingredients_text_en, 4000) || word(p.ingredients_text, 4000), photo: /^https:\/\/images\.openbeautyfacts\.org\/[\w./-]+$/.test(photo) ? photo : '' } : null;
}
export async function byCode(code) { const d = await ask(`${HOST}/api/v2/product/${code}.json?fields=${FIELDS}`); return d.status === 0 || !d.product ? null : product({ code, ...d.product }); }
export async function byName(text) { const d = await ask(`${HOST}/cgi/search.pl?search_terms=${encodeURIComponent(text.slice(0, 80))}&search_simple=1&action=process&json=1&page_size=12&fields=${FIELDS}`); if (!Array.isArray(d.products)) throw trouble(ODD); return d.products.map(product).filter(Boolean); }

// Ingredients that this page explains, as they are written on packs (INCI names)
const KNOWN = { glycerin: /\bglycer(in|ine|ol)\b/i, hyaluronic: /hyaluron/i, ceramide: /ceramide/i, petrolatum: /petrolatum|petroleum jelly/i, zinc: /zinc oxide|titanium dioxide/i, vitc: /ascorb(ic|yl)/i, salicylic: /salicylic acid/i, benzoyl: /benzoyl peroxide/i, azelaic: /azelaic acid/i, retinol: /\bretin(ol|al|yl|aldehyde)|tretinoin|adapalene/i, aha: /glycolic acid|lactic acid/i, fragrance: /\b(parfum|perfume|fragrance|aroma)\b/i, white: /mercur|calomel|hydroquinone/i };
export const known = text => Object.keys(KNOWN).filter(k => KNOWN[k].test(text));

function show(p) {
  const has = known(p.stuff), named = id => data.ingredients.find(x => x.id === id), bad = has.includes('white');
  return el('article.gr-item', null, ...[p.photo ? el('img', { src: p.photo, alt: '', width: 120, height: 160, loading: 'lazy', referrerpolicy: 'no-referrer', onerror: e => e.target.remove() }) : null, el('div', null, ...[el('h4', null, p.name), el('p.dim', null, [p.brand, p.size, p.code].filter(Boolean).join(' · ')),
    bad ? el('p.gr-urgent', { role: 'note' }, both(named('white').watch)) : null, p.stuff ? el('details', null, el('summary', null, t('All ingredients')), el('p.gr-inci', null, p.stuff)) : el('p', null, t('Nobody has entered the ingredients yet. They stand on the pack.')),
    has.length ? el('div', null, el('p', null, el('b', null, t('In plain words:'))), el('ul', null, has.filter(k => k !== 'white').map(k => { const x = named(k); return el('li', null, el('b', null, both(x.name)), ': ', both(x.for), ' ', both(x.watch)); }))) : p.stuff ? el('p.dim', null, t('None of the ingredients explained on this page is in it. That says nothing good or bad about the product.')) : null, p.code ? link(`${HOST}/product/${p.code}`, t('This entry at Open Beauty Facts')) : null].filter(Boolean))].filter(Boolean));
}
let turn = 0;
async function search(e, form, q) {
  e.preventDefault(); const my = ++turn, out = $('#found'), go = form.querySelector('.pri'); go.disabled = true; out.replaceChildren(el('p.dim', null, t('Looking …'))); let nodes = [];
  const ok = await attempt(async () => { const text = q.value.trim(); if (text.length < 3) throw Object.assign(trouble(w('Please write at least three letters or a barcode.')), { field: 'q' }); let code; try { code = barcode(text); } catch (x) { throw Object.assign(x, { field: 'q' }); }
    if (code) { const p = await byCode(code); nodes = p ? [show(p)] : [el('p', null, t('This number is not in the list yet. It is made by volunteers and still has gaps. You can search for the name instead.'))]; }
    else { const all = await byName(text); nodes = all.length ? [el('p', null, t('Found for “{text}”. Press an entry to open it.', { text })), ...all.map(p => el('details.gr-hit', null, el('summary', null, el('b', null, p.name), [p.brand, p.size].filter(Boolean).length ? el('small', null, [p.brand, p.size].filter(Boolean).join(' · ')) : null), show(p)))] : [el('p', null, t('Nothing was found for “{text}”. Try fewer words, or the barcode.', { text }))]; } }, form);
  go.disabled = false; if (my === turn) out.replaceChildren(...ok ? [...nodes, el('p.dim', null, link(HOST, 'Open Beauty Facts'), ', ', link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL'), ', ', t('photos'), ' ', link('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0'), '. ', t('Volunteers type this list, so it can be wrong or old. The pack is right.'))] : []);
}
function kinds() {
  const cc = country(), age = store.me().age, list = data.kinds.filter(k => !k.no?.includes(age)), shops = SHOPS.filter(s => s.in(cc) && ['f', 'm', 'c'].some(k => s.kinds.includes(k))).slice(0, 8);
  $('#kinds').replaceChildren(...list.map(k => el('details', null, el('summary', null, both(k.name)), el('ul', null, k.look.map(x => el('li', null, both(x)))), young() ? el('p', null, t('Ask at home before you buy something. Often it is already in the bathroom.')) : shops.length ? el('p.gr-shops', null, el('span', null, t('Look for it at:')), ...shops.map(s => el('a', { href: shop(s, k.q, cc), target: '_blank', rel: 'noopener noreferrer nofollow', title: domain(s) }, s.name))) : null, sources(k.src))));
  $('#kindsNote').textContent = (young() ? t('Simple, cheap products are enough. You need no brand and no large collection.') : t('The links only open a search in shops of your country. They are not a recommendation. Simple, cheap products are often enough.')) + (age ? '' : ` ${t('Under 18? Please ask at home first.')}`);
}
export function products() {
  const q = input('q', 'text', { inputmode: 'search', enterkeyhint: 'search', required: true, maxlength: 80, autocomplete: 'off' }), form = el('form.gr-find', { onsubmit: e => search(e, form, q) }, el('label.gr-f', null, el('span', null, t('Barcode or name')), q), el('button.pri', null, t('Look it up')));
  $('#lookup').replaceChildren(form); kinds(); store.on('me', kinds);
}
