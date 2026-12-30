// Where to find help. The numbers stand in the page itself (list "lines"), each with the page that confirms it; here the one of the chosen country comes to the front.
import { $, $$, el } from '../../kit.js';
import { t } from '../words.js';
import { byId, country, lang } from '../local.js';
import { EMERGENCY } from '../../data/emergency.js';

const named = id => { try { return lang() === 'en' ? byId[id].n : new Intl.DisplayNames([lang()], { type: 'region' }).of(id); } catch { return byId[id]?.n ?? id; } }; // the country in the language of the page
export const line = () => $(`#lines [data-land~="${country()}"]`);
export const call = n => el('a.we-call', { href: `tel:${n.replace(/[^\d+]/g, '')}` }, n);
export function help() {
  const own = line(), e = EMERGENCY[country()] ?? {}, now = e.any || e.ambulance || e.police, land = named(country()), copy = own?.cloneNode(true); if (copy) { copy.removeAttribute('data-land'); copy.hidden = false; copy.classList.add('we-own'); }
  $('#mine').replaceChildren(...[own ? el('ul.we-lines', null, copy) : el('p', null, t('There is no number here for your country ({land}), because none could be confirmed on an official page.', { land }), ' ', el('a', { href: 'https://findahelpline.com/', rel: 'noopener' }, t('Find a helpline in your country'))),
    now ? el('p.we-danger', null, el('b', null, t('In danger right now?')), ' ', t('Emergency number ({land}):', { land }), ' ', call(now)) : el('p.we-danger', null, el('b', null, t('In danger right now?')), ' ', t('Call the emergency number of your country.'))]); for (const li of $$('#lines li')) li.hidden = li === own;
}
