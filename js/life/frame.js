// The frame around every page of the life system: opens the storage (with the password, if there is one), sets the language, shows the
// settings and says what went wrong. Each page begins with: await start(); and may then use the store.
import { $, el, tell } from '../kit.js';
import * as store from './store.js';
import { t, language, translate } from './words.js';
import { byId, country, currency, lang, num } from './local.js';
import { reads } from './types.js';

const WHY = { full: 'This device has no room left. Please delete something and try again.', phrase: 'This is not the right password.', short: 'Please use at least 8 letters.', file: 'This file is not a copy of your life data.', locked: 'The page is locked. Please open it with your password.' };
export const reason = e => t(WHY[e?.why] ?? e?.why ?? 'Something went wrong. Please try again.', e?.data);

// A short message at the lower edge, with one way back: say(t('Deleted.'), () => put(...))
let slip, timer;
export function say(text, back) {
  slip ??= document.body.appendChild(el('div.lf-slip', { hidden: true })); clearTimeout(timer);
  slip.replaceChildren(el('span', null, text), ...(back ? [el('button', { type: 'button', onclick: () => { slip.hidden = true; back(); } }, t('Undo'))] : [])); slip.hidden = false; tell(text);
  timer = setTimeout(() => { slip.hidden = true; }, back ? 9000 : 4500);
}
// Runs something that saves; a refusal is shown beside the field or as a message. Returns true when it worked.
export async function attempt(job, form) {
  for (const x of form?.querySelectorAll('.lf-bad') ?? []) x.remove();
  try { await job(); return true; } catch (e) {
    const field = e?.field && form?.elements?.[e.field.split('.')[0]]; if (!field?.closest) { say(reason(e)); if (!e?.why) console.error(e); return false; }
    field.setAttribute('aria-invalid', 'true'); field.addEventListener('input', () => { field.removeAttribute('aria-invalid'); field.closest('label,fieldset')?.querySelector('.lf-bad')?.remove(); }, { once: true });
    (field.closest('label,fieldset') ?? form).append(el('span.lf-bad', { role: 'alert' }, reason(e))); field.focus(); return false;
  }
}

async function open(main) {
  if (!store.state.locked) return;
  const rest = [...main.children].filter(n => !n.classList.contains('lf-bar')); for (const n of rest) n.hidden = true;
  await new Promise(done => {
    const field = el('input', { type: 'password', name: 'phrase', required: true, autocomplete: 'current-password' }), form = el('form.wrap.lf-lock', { onsubmit: async e => { e.preventDefault(); const go = $('button', form); go.disabled = true; if (await attempt(() => store.unlock(field.value), form)) { form.remove(); done(); } go.disabled = false; } },
      el('h1', null, t('This page is locked')), el('p.dim', null, t('Your entries lie encrypted on this device. The password opens them.')), el('label.f', null, t('Password'), field), el('button.pri', null, t('Open')),
      el('button.lf-quiet', { type: 'button', onclick: async () => { if (confirm(t('Without the password nobody can read the entries, also not this website. Delete everything and start again?'))) { await store.wipe(); form.remove(); done(); } } }, t('I forgot the password')));
    main.append(form); field.focus();
  });
  for (const n of rest) n.hidden = false;
}

let ready;
export function start() {
  return ready ??= (async () => {
    const main = $('#main'), chosen = await language(lang()); main.lang = chosen; main.dir = ['ar', 'ur', 'fa', 'he'].includes(chosen) ? 'rtl' : 'ltr'; translate(main); document.documentElement.classList.add('lf-on');
    reads(() => num(123456.5, 1).match(/[^\d]/)?.[0]);
    const where = $('#lfSet'); const show = () => { if (where) { where.querySelector('span').textContent = `⚙ ${byId[country()]?.n ?? ''}, ${currency()}`; }
      // on a phone the bar is longer than the screen, and the button beside it takes its share
      $('.lf-nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }; show(); store.on('me', show);
    where?.addEventListener('click', async () => { where.disabled = true; try { (await import('./settings.js')).settings(); } catch (e) { say(reason(e)); } where.disabled = false; });
    await open(main);
    if (!store.state.lasting) say(t('This window does not allow saving. Your entries are lost when you close it.'));
    else if (store.state.broken) say(t('{n} entries could not be read.', { n: store.state.broken }));
    if (!store.state.phrase) navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear the entries when space gets short
    return store;
  })();
}
