// Sixteen haircuts for all kinds of hair, and the words for the barber or the salon. Numbers of the clipper after Wahl, growth of the
// hair (about 15 cm a year) after the American Academy of Dermatology.
import { $, el } from '../../kit.js';
import { t, w } from '../words.js';
import { imperial, num } from '../local.js';
import { key } from '../plan.js';
import { attempt, say } from '../frame.js';
import { field } from '../quick.js';
import * as store from '../store.js';
import { portrait } from './draw.js';
import { onList, panel, person, sources } from './window.js';
import { HAIR } from './routine.js';

export const GUARD = { 0: 0, .5: 1.5, 1: 3, 1.5: 4.5, 2: 6, 3: 9, 4: 13, 5: 16, 6: 19, 7: 22, 8: 25 }; // number of the clipper comb: millimetres
const LEN = { none: w('Very short'), short: w('Short'), middle: w('Medium'), long: w('Long') };
const NECK = { taper: w('tapered, getting shorter to the bottom'), round: w('rounded'), square: w('straight across') };
const TO = { chin: w('to the chin'), shoulder: w('to the shoulders'), chest: w('to the chest'), waist: w('to the waist') };
const ALL = ['straight', 'wavy', 'curly', 'coily'];
// sides: number of the clipper; top in centimetres; to: length of long hair; more: what else to say; keep: upkeep
export const CUTS = [
  { id: 'shaved', look: 'none', name: w('Shaved head'), len: 'none', hair: ALL, sides: 0, more: w('Everything to the skin, with the clipper first and then with a razor.'), keep: w('Stays smooth for a few days only. The scalp now needs sunscreen or a hat.') },
  { id: 'buzz', look: 'buzz', name: w('Buzz cut'), len: 'none', hair: ALL, sides: 2, top: .6, more: w('The same length everywhere, with one comb of the clipper.'), keep: w('Easy to do at home. No comb, no dryer.') },
  { id: 'crew', look: 'crew', name: w('Crew cut'), len: 'short', hair: ['straight', 'wavy', 'curly'], sides: 3, top: 2.5, neck: 'taper', more: w('A little longer in front than at the crown.'), keep: w('Hardly any work in the morning.') },
  { id: 'crop', look: 'crop', name: w('Crop with a short fringe'), len: 'short', hair: ALL, sides: 1.5, top: 3, neck: 'taper', more: w('Sides fading upwards, the fringe cut with small uneven steps.'), keep: w('Dry it with the hands and pull it forward.') },
  { id: 'part', look: 'part', name: w('Side parting'), len: 'short', hair: ['straight', 'wavy'], sides: 5, top: 7, neck: 'taper', more: w('Sides blended with scissors, the parting where the hair falls by itself.'), keep: w('Comb it while it is damp, then it stays.') },
  { id: 'quiff', look: 'quiff', name: w('Long on top'), len: 'short', hair: ['straight', 'wavy', 'curly'], sides: 2, top: 10, neck: 'taper', more: w('Sides fading upwards, the top thinned out only a little.'), keep: w('Needs a dryer or some styling cream when it should stand up.') },
  { id: 'taper', look: 'taper', name: w('Taper with a sharp line'), len: 'short', hair: ['coily', 'curly'], sides: 1, top: 2, neck: 'round', more: w('A clear line at forehead and temples, following my own hairline and not pushed back.'), keep: w('The line is the first thing that grows out.') },
  { id: 'afro', look: 'afro', name: w('Round afro'), len: 'middle', hair: ['coily', 'curly'], top: 10, more: w('Shaped round with scissors when dry, the same length on all sides.'), keep: w('Loosen it with a wide comb, protect it at night with satin or silk.') },
  { id: 'braids', look: 'braids', name: w('Box braids'), len: 'long', hair: ['coily', 'curly', 'wavy'], to: 'chest', more: w('Not tight at the hairline, not too thin and not too heavy. If it hurts, please loosen it.'), keep: w('Take them out after six to eight weeks at the latest and give the hair a rest.'), src: 'aad-styles' },
  { id: 'locs', look: 'locs', name: w('Locs'), len: 'middle', hair: ['coily', 'curly'], to: 'chin', more: w('Twist the roots only as far as nothing pulls.'), keep: w('They last for years. Wash the scalp regularly and let them dry well.'), src: 'aad-styles' },
  { id: 'curls', look: 'curls', name: w('Curls in layers'), len: 'middle', hair: ['curly', 'coily', 'wavy'], to: 'shoulder', more: w('Layers all around, so that it does not become a triangle. Please cut it dry, curl by curl.'), keep: w('Curls get shorter when they dry, so rather cut less.') },
  { id: 'pixie', look: 'pixie', name: w('Pixie'), len: 'short', hair: ['straight', 'wavy', 'curly'], sides: 7, top: 7, neck: 'taper', more: w('Soft around the ears, the front long and to one side.'), keep: w('Grows out of shape within weeks, but dries in minutes.') },
  { id: 'bob', look: 'bob', name: w('Bob'), len: 'middle', hair: ['straight', 'wavy', 'curly'], to: 'chin', more: w('One length, a clear line at the bottom.'), keep: w('The line looks best freshly cut.') },
  { id: 'lob', look: 'lob', name: w('Shoulder length with a full fringe'), len: 'middle', hair: ['straight', 'wavy'], to: 'shoulder', more: w('The fringe down to the eyebrows, cut a little longer at the sides.'), keep: w('The fringe grows into the eyes first; many salons cut only that.') },
  { id: 'shag', look: 'shag', name: w('Shag'), len: 'middle', hair: ['wavy', 'straight', 'curly'], to: 'shoulder', more: w('Many layers, the shortest at the cheekbones, soft tips.'), keep: w('May look untidy. That is the idea.') },
  { id: 'plait', look: 'plait', name: w('Long, in a plait'), len: 'long', hair: ALL, to: 'waist', more: w('Only the tips, one length, so that a thick plait remains.'), keep: w('A loose plait at night saves the tips. Do not always wear it at the same place, and never tight.'), src: 'aad-styles' },
];
const mm = n => imperial() ? `${num(n / 25.4, 2)} in` : `${num(n, 1)} mm`, cm = n => imperial() ? `${num(n / 2.54, 1)} in` : `${num(n, 1)} cm`;
export const GROW = 150 / 365.25 * 28; // millimetres in four weeks
export function sentence(c, o) {
  return [t('I would like this: {name}.', { name: t(c.name) }), o.sides === undefined ? null : o.sides === 0 ? t('Sides and back: clipper without a comb.') : t('Sides and back: clipper number {n}, that is {long}.', { n: o.sides === .5 ? '½' : o.sides === 1.5 ? '1½' : num(o.sides), long: mm(GUARD[o.sides]) }),
    o.top ? t('On top: {long}.', { long: cm(o.top) }) : null, o.to ? t('Length: {to}.', { to: t(TO[o.to]) }) : null, t(c.more), o.neck ? t('Neck: {how}.', { how: t(NECK[o.neck]) }) : null].filter(Boolean);
}
export const later = o => o.sides ? t('Hair grows about {n} in four weeks. The sides are then about {b} long instead of {a}.', { n: mm(GROW), a: mm(GUARD[o.sides]), b: mm(Math.round(GUARD[o.sides] + GROW)) }) : t('Hair grows about {n} in four weeks.', { n: mm(GROW) });

function show(c, n) {
  const o = { sides: c.sides, top: c.top, to: c.to, neck: c.neck }, words = el('div.gr-words', { 'aria-live': 'polite' }), grow = el('p.dim'), paint = () => { words.replaceChildren(...sentence(c, o).map(x => el('p', null, x))); grow.textContent = later(o); };
  const choice = (name, title, list) => field(title, el('select', { name, onchange: e => { o[name] = ['sides', 'top'].includes(name) ? +e.target.value : e.target.value; paint(); } }, list.map(([v, text]) => el('option', { value: v, selected: String(v) === String(o[name]) }, text))));
  const tops = [...new Set([.6, 1, 2, 2.5, 3, 4, 5, 7, 10, 12, 15, 20, c.top])].filter(Boolean).sort((a, b) => a - b); paint();
  panel(t(c.name), [el('div.gr-wish', null, el('div', null, portrait(c.look, { ...person(n), label: t('Drawing: {name}', { name: t(c.name) }) })), el('div.lf-form', null,
    c.sides > 0 ? choice('sides', t('Sides and back'), Object.entries(GUARD).filter(([k]) => +k).sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, t('Number {n} ({long})', { n: k === '0.5' ? '½' : k === '1.5' ? '1½' : num(+k), long: mm(v) })])) : null, c.top && c.id !== 'buzz' ? choice('top', t('On top'), tops.map(v => [v, cm(v)])) : null, c.to ? choice('to', t('Length'), Object.entries(TO).map(([k, v]) => [k, t(v)])) : null, c.neck ? choice('neck', t('Neck'), Object.entries(NECK).map(([k, v]) => [k, t(v)])) : null)),
  el('h3', null, t('Show or read this out')), words, el('div.lf-row', null, el('button.pri', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(sentence(c, o).join('\n')); say(t('Copied.')); } catch { say(t('Copying is not possible here. Please mark the text.')); } } }, t('Copy the words')), el('button', { type: 'button', onclick: async () => { let made = []; if (await attempt(async () => { made = await onList([{ name: t('Haircut'), area: 'hair', slot: 'any', every: 30, times: 1, from: key(), guide: 'haircut' }]); })) say(made.length ? t('It stands on your list, every 30 days.') : t('All of this already stands on your list.'), made.length ? () => attempt(() => store.del(made[0].id)) : null); } }, t('Remind me every 30 days'))),
  el('h3', null, t('Upkeep')), el('p', null, t(c.keep)), grow, sources(['wahl', 'aad-grow', c.src].filter(Boolean))], true);
}
let kind = null, long = '';
function gallery() {
  const list = CUTS.map((c, n) => [c, n]).filter(([c]) => (!kind || c.hair.includes(kind)) && (!long || c.len === long));
  $('#cuts').replaceChildren(...list.map(([c, n]) => el('li', null, el('button', { type: 'button', onclick: () => show(c, n) }, portrait(c.look, person(n)), el('b', null, t(c.name)), el('span', null, t(LEN[c.len])))))); $('#cutN').textContent = list.length ? t('{n} of {m} haircuts', { n: num(list.length), m: num(CUTS.length) }) : t('Nothing fits both choices. Please change one of them.');
}
export function haircuts() {
  const pick = (name, title, map, now) => el('label.gr-f', null, el('span', null, title), el('select', { name }, el('option', { value: '' }, t('All')), Object.entries(map).map(([k, v]) => el('option', { value: k, selected: k === now }, t(v))))); const { short, ...kinds } = HAIR;
  $('#cutF').replaceChildren(pick('kind', t('Kind of hair'), kinds, kind), pick('long', t('Length'), LEN, long)); $('#cutF').onchange = e => { if (e.target.name === 'kind') kind = e.target.value || null; else long = e.target.value; gallery(); }; gallery();
}
export { gallery };
