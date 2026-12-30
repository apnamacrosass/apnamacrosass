// Small forms to note something in a few seconds: money, sleep, mood, exercise, a meal. Used by the overview and by the module pages.
import { el } from '../kit.js';
import * as store from './store.js';
import { t } from './words.js';
import { currency, money, span, symbol, time } from './local.js';
import { CATS } from './types.js';
import { CAT, FEEL, MOOD, MOVE, SLOT } from './names.js';
import { attempt, say } from './frame.js';
import { key, mins } from './plan.js';

export const pick = (name, map, now) => el('select', { name }, Object.entries(map).map(([v, text]) => el('option', { value: v, selected: v === now }, t(text))));
export const field = (label, node, hint) => el('label.f', null, el('span', null, label), node, hint ? el('small.dim', null, hint) : null);
export const input = (name, type = 'text', more) => el('input', { name, type, ...(type === 'number' ? { type: 'text', inputmode: 'decimal' } : {}), ...more });

// ask('Title', [nodes], async values => …): a small window with a form. The job may refuse; then the window stays open.
export function ask(title, kids, job, button = t('Save')) {
  const form = el('form.lf-in.lf-form', { onsubmit: async e => { e.preventDefault(); const go = form.querySelector('.pri'); go.disabled = true; if (await attempt(() => job(Object.fromEntries(new FormData(form)), form), form)) box.close(); go.disabled = false; } }, el('div.lf-head', null, el('h2#lfAskT', null, title), el('button', { type: 'button', onclick: () => box.close(), 'aria-label': t('Close') }, '✕')), ...kids, el('div.lf-row', null, el('button.pri', null, button)));
  const main = document.querySelector('#main'), box = el('dialog.lf-box.small', { 'aria-labelledby': 'lfAskT', lang: main.lang, dir: main.dir, onclose: () => box.remove(), onclick: e => { if (e.target === box) box.close(); } }, form); document.body.append(box); box.showModal(); form.querySelector('input:not([type=radio],[type=checkbox]),select')?.focus(); return box;
}
const chips = (name, list, type = 'radio', now) => el('div.lf-chips', null, list.map(([v, text]) => el('label', null, el('input', { type, name, value: v, checked: String(v) === String(now ?? '') }), el('span', null, text))));

export const NEED = ['rent', 'power', 'food', 'transport', 'hygiene', 'health', 'net', 'learning', 'emergency']; // usually needed; the visitor decides per entry
export function expense(old = {}) {
  const cur = old.cur ?? currency(), cat = pick('cat', Object.fromEntries(CATS.map(c => [c, CAT[c]])), old.cat ?? 'food'), need = el('input', { type: 'checkbox', name: 'need', value: 1, checked: old.need ?? true });
  if (old.need === undefined) cat.addEventListener('change', () => { need.checked = NEED.includes(cat.value); });
  return ask(old.id ? t('Change this expense') : t('Money spent'), [el('div.lf-two', null, field(t('Amount in {cur}', { cur: symbol(cur) }), input('amount', 'number', { value: old.amount ?? '', required: true })), field(t('Day'), input('date', 'date', { value: old.date ?? key(), required: true }))), field(t('For'), cat), field(t('What was it?'), input('name', 'text', { value: old.name ?? '', maxlength: 80 }), t('May stay empty')), el('label.lf-check', null, need, el('span', null, t('I needed this')))],
    async d => { await store.put('money', { ...old, ...d, cur, kind: 'out', need: Boolean(d.need) }); say(t('{sum} noted.', { sum: money(+String(d.amount).replace(',', '.'), cur) })); });
}
export function slept(date = key()) {
  const old = store.day(date).sleep ?? {}, night = store.list('block').find(b => b.kind === 'sleep'), bed = input('bed', 'time', { value: old.bed ?? night?.from ?? '23:00', required: true }), up = input('up', 'time', { value: old.up ?? night?.to ?? '06:30', required: true }), out = el('output.lf-sum'), sum = () => { out.textContent = bed.value && up.value ? span((mins(up.value) - mins(bed.value) + 1440) % 1440) : ''; }; bed.oninput = up.oninput = sum; sum();
  return ask(t('How did you sleep?'), [el('div.lf-two', null, field(t('Asleep at about'), bed), field(t('Awake at'), up)), out, el('fieldset', null, el('legend', null, t('How rested do you feel?')), chips('rest', [1, 2, 3, 4, 5].map(n => [n, n]), 'radio', old.rest), el('small.dim', null, t('1 is not at all, 5 is very well')))], async d => { await store.change(`day:${date}`, x => { x.sleep = { ...d, rest: d.rest ? +d.rest : undefined }; }); say(t('Sleep noted.')); });
}
export function mood(date = key()) {
  return ask(t('How do you feel right now?'), [el('p.dim', null, t('Every feeling is allowed here, also sadness, stress and anger. Nothing is rated.')), chips('level', MOOD.map((m, i) => [i + 1, t(m)])), el('fieldset', null, el('legend', null, t('Words that fit')), chips('words', FEEL.map(f => [f, t(f)]), 'checkbox')), field(t('A few words, if you like'), el('textarea', { name: 'note', rows: 3, maxlength: 600 }))],
    async (d, form) => { if (!d.level) { say(t('Please choose one of the five.')); throw Object.assign(new Error(), { why: 'Please choose one of the five.' }); } await store.change(`day:${date}`, x => { (x.mood ??= []).push({ at: now(), level: +d.level, words: new FormData(form).getAll('words'), note: d.note }); }); say(t('Noted.')); });
}
const now = () => new Date().toTimeString().slice(0, 5);
export function moved(date = key()) {
  return ask(t('Exercise'), [field(t('What did you do?'), pick('kind', MOVE, 'walk')), el('div.lf-two', null, field(t('Minutes'), input('min', 'number', { required: true })), field(t('Kilometres'), input('km', 'number'), t('May stay empty')))], async d => { await store.change(`day:${date}`, x => { (x.move ??= []).push({ at: now(), kind: d.kind, min: d.min, km: d.km }); }); say(t('Noted.')); });
}
export function meal(date = key()) {
  const h = new Date().getHours(), slot = h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 19 ? 'snack' : 'dinner';
  return ask(t('A meal'), [field(t('Which one?'), pick('slot', SLOT, slot)), field(t('What did you eat?'), input('name', 'text', { required: true, maxlength: 80 }))], async d => { await store.change(`day:${date}`, x => { (x.eat ??= []).push({ at: now(), slot: d.slot, name: d.name }); }); say(t('Noted.')); });
}
export const glass = (date = key()) => store.change(`day:${date}`, d => { d.water = (d.water ?? 0) + 250; });
export { time };
