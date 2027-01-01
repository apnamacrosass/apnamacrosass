// Small pieces that several parts of the food page share.
import { el, svg } from '../../kit.js';
import { picture } from './draw.js';
import { places } from './plate.js';
import { num } from '../local.js';
import { t } from '../words.js';
import { S } from './state.js';
// One choice out of several; the group stays when the content below is painted again, so the focus stays, too
export const chips = (name, legend, list, now, pick, more = '') => el(`fieldset.nu-set${more}`, null, el('legend', null, legend), el('div.lf-chips', null, list.map(([v, text]) => el('label', null, el('input', { type: 'radio', name, value: v, checked: String(v) === String(now ?? ''), onchange: () => pick(v) }), el('span', null, text)))));
export const list = (items, kind = '') => el(`ul.nu-list${kind}`, null, items.map(x => el('li', null, x)));
// The same plate as on top, small and without its rim
export function mini(food, size = 132) {
  const plate = food.filter(p => S.db.by[p.id]), at = places(plate, S.db.by, 2.6);
  return svg('svg', { viewBox: '-164 -164 328 328', width: size, height: size, 'aria-hidden': 'true', class: 'nu-mini' }, svg('circle', { class: 'nu-dish', r: 162 }), svg('circle', { class: 'nu-well', r: 146 }), plate.map(p => { const { x, y, r } = at.get(p.id); return svg('image', { href: picture(p.id, S.db.by[p.id].group), x: (x - r * 1.04).toFixed(1), y: (y - r * 1.04).toFixed(1), width: (r * 2.08).toFixed(1), height: (r * 2.08).toFixed(1) }); }));
}
// A number with − and +
export const stepper = (label, n, change) => el('div.nu-step.nu-many', { role: 'group', 'aria-label': label }, el('span', null, label), el('button', { type: 'button', 'data-step': 'less', disabled: n < 2, onclick: () => change(n - 1) }, '−', el('span.sr', null, t('Less'))), el('output', null, num(n)), el('button', { type: 'button', 'data-step': 'more', disabled: n > 29, onclick: () => change(n + 1) }, '+', el('span.sr', null, t('More'))));
