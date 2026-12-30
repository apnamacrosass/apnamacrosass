// The settings: country, currency, language, measures, the few facts for reference values, and the privacy tools.
import { el, save } from '../kit.js';
import * as store from './store.js';
import { t, LANGS } from './words.js';
import { COUNTRIES, byId, country, currency, lang, imperial, firstDay, num } from './local.js';
import { attempt, reason, say } from './frame.js';
import { key } from './plan.js';

const choice = (name, list, now) => el('select', { name }, list.map(([v, text]) => el('option', { value: v, selected: String(v) === String(now ?? '') }, text)));
const field = (label, node, hint) => el('label.f', null, el('span', null, label), node, hint ? el('small.dim', null, hint) : null);
const money = () => { const names = new Map(); for (const c of COUNTRIES) if (c.cur?.[0]) names.set(c.cur[0], c.cur[1]); return [...names].sort((a, b) => a[0].localeCompare(b[0])).map(([c, n]) => [c, `${c}, ${n}`]); };

export function settings(part = 'you') {
  const me = store.me(), first = () => [[1, t('Monday')], [0, t('Sunday')], [6, t('Saturday')]];
  const land = choice('country', COUNTRIES.map(c => [c.id, c.n]), country()), cur = choice('cur', money(), currency());
  land.addEventListener('change', () => { const c = byId[land.value]?.cur?.[0]; if (c) cur.value = c; });
  const you = el('form.lf-form', { onsubmit: async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(you)), before = lang();
    const ok = await attempt(() => store.change('me', m => { Object.assign(m, d, { week: +d.week, born: d.born || undefined, age: d.born ? band(+d.born) : d.age || undefined }); for (const k of ['height', 'weight', 'body', 'now']) m[k] = d[k] || undefined; }), you);
    if (ok) { box.close(); if (lang() !== before) location.reload(); else say(t('Saved.')); }
  } },
  el('div.lf-two', null, field(t('Country'), land), field(t('Currency'), cur), field(t('Language'), choice('lang', Object.entries(LANGS), lang())), field(t('Measures'), choice('units', [['metric', t('kilogram, metre, Celsius')], ['imperial', t('pound, foot, Fahrenheit')]], imperial() ? 'imperial' : 'metric')), field(t('The week begins on'), choice('week', first(), firstDay()))),
  el('h3', null, t('For health values')), el('p.dim', null, t('Reference values for food and sleep depend on age and body. All of this may stay empty.')),
  el('div.lf-two', null, field(t('Year of birth'), el('input', { name: 'born', type: 'number', inputmode: 'numeric', min: 1900, max: new Date().getFullYear(), value: me.born ?? '' })), field(t('Age group'), choice('age', [['', t('not given')], ['child', t('child, up to 12')], ['teen', t('teenager, 13 to 17')], ['adult', t('adult, 18 to 64')], ['older', t('65 or older')]], me.age)),
    field(t('Reference values for'), choice('body', [['', t('not given')], ['female', t('female body')], ['male', t('male body')]], me.body)), field(t('At the moment'), choice('now', [['', t('nothing special')], ['pregnant', t('pregnant')], ['breastfeeding', t('breastfeeding')]], me.now)),
    field(t('Height in cm'), el('input', { name: 'height', inputmode: 'decimal', value: me.height ?? '' })), field(t('Weight in kg'), el('input', { name: 'weight', inputmode: 'decimal', value: me.weight ?? '' }))),
  el('div.lf-row', null, el('button.pri', null, t('Save')), el('button', { type: 'button', onclick: () => box.close() }, t('Cancel'))));

  const pass = el('form.lf-form', { onsubmit: async e => { e.preventDefault(); const d = new FormData(pass); if (d.get('one') !== d.get('two')) { say(t('The two passwords are not the same.')); return; } if (await attempt(() => store.setPhrase(d.get('one'), d.get('old') ?? undefined), pass)) { box.close(); say(t('The password is set. Without it nobody can read the entries, so keep it well.')); } } },
    store.state.phrase ? field(t('Old password'), el('input', { name: 'old', type: 'password', autocomplete: 'current-password', required: true })) : null,
    el('div.lf-two', null, field(t('New password'), el('input', { name: 'one', type: 'password', autocomplete: 'new-password', minlength: 8, required: true })), field(t('The same again'), el('input', { name: 'two', type: 'password', autocomplete: 'new-password', required: true }))), el('div.lf-row', null, el('button', null, t('Lock with this password'))));
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; file.value = ''; if (!f) return; try { if (f.size > 6e7) throw new store.Trouble('file'); const s = await store.restore(await f.text()); say(t('{a} new, {n} newer, {s} already here, {r} not readable.', { a: num(s.added), n: num(s.newer), s: num(s.same), r: num(s.refused) })); } catch (e) { say(reason(e)); } } });
  const privacy = el('section', null, el('h3', null, t('Your data')), el('p', null, t('Everything you enter stays on this device, encrypted. There is no login, and nothing is sent to this website. If you clear the browser data, the entries are gone, so save a copy from time to time.')),
    el('div.lf-row', null, el('button', { type: 'button', onclick: () => { save(`my-life-${key()}.json`, store.backup(), 'application/json'); say(t('The copy is in your downloads. Anybody who has the file can read it.')); } }, t('Save a copy')), el('button', { type: 'button', onclick: async e => { e.target.disabled = true; try { await (await import('./excel.js')).excel(); } catch (x) { say(reason(x)); } e.target.disabled = false; } }, t('Save as an Excel file')), el('button', { type: 'button', onclick: () => file.click() }, t('Read a copy')), file),
    el('h3', null, t('Password')), el('p.dim', null, store.state.phrase ? t('A password is set.') : t('Useful when other people use this device, too. Nobody can bring back a forgotten password.')), pass,
    el('h3', null, t('Delete')), el('div.lf-row', null, el('button.lf-danger', { type: 'button', onclick: async () => { if (!confirm(t('Delete all entries of the life pages on this device? This cannot be undone.'))) return; await store.wipe(); location.reload(); } }, t('Delete everything'))));

  const box = el('dialog.lf-box', { 'aria-labelledby': 'lfBoxT', onclose: () => box.remove(), onclick: e => { if (e.target === box) box.close(); } }, el('div.lf-in', null, el('div.lf-head', null, el('h2#lfBoxT', null, t('Settings')), el('button', { type: 'button', onclick: () => box.close(), 'aria-label': t('Close') }, '✕')), you, privacy));
  document.body.append(box); box.lang = document.querySelector('#main').lang; box.dir = document.querySelector('#main').dir; box.showModal(); if (part === 'privacy') privacy.scrollIntoView();
}
export const band = born => { const y = new Date().getFullYear() - born; return y < 13 ? 'child' : y < 18 ? 'teen' : y < 65 ? 'adult' : 'older'; };
