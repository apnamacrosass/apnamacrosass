// How are you: check-ins on a calendar in one single colour, words that came often, good things, a question for the journal and small habits.
// Nothing is rated here: the height of a dot says only how it felt, no colour calls a day good or bad, and nothing counts days in a row.
import { $, el } from '../../kit.js';
import { attempt, say } from '../frame.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { date, firstDay, num, time } from '../local.js';
import { SLEEP, key, plus, weekOf } from '../plan.js';
import { ask, field, input, mood } from '../quick.js';
import { MOOD } from '../names.js';
import { beside, heavy, words } from './calc.js';
import { call, line } from './help.js';

let shown = null; const WEEKS = 5, days = () => Array.from({ length: WEEKS }, (_, i) => weekOf(plus(key(), (i + 1 - WEEKS) * 7), firstDay())).flat(), long = k => date(k, { weekday: 'long', day: 'numeric', month: 'long' }), of = k => store.day(k).mood ?? [], feel = m => t(MOOD[m.level - 1]);

// ---- five weeks, one dot for each check-in: high in the field means it felt good, low means it felt low
function calendar() {
  const today = key(), list = days(), focus = document.activeElement?.closest?.('.we-day')?.dataset.k; shown ??= today;
  const cell = k => { const m = of(k), y = x => `${88 - (x.level - 1) / 4 * 60}%`, all = m.map(x => x.level), text = m.length ? m.map(feel).join(', ') : t('no entry'); return el('td', null, el(`button.we-day${k === today ? '.now' : ''}`, { type: 'button', disabled: k > today, 'data-k': k, 'aria-pressed': String(k === shown), 'aria-label': `${long(k)}: ${text}`, onclick: () => { shown = k; calendar(); panel(); } }, el('span', null, date(k, { day: 'numeric' })), m.length > 1 ? el('i', { style: `top:${y({ level: Math.max(...all) })};bottom:calc(100% - ${y({ level: Math.min(...all) })})` }) : null, [...new Set(all)].map(l => el('b', { style: `top:${y({ level: l })}` })))); };
  $('#calendar').replaceChildren(el('table.we-weeks', null, el('caption.sr', null, t('Check-ins of the last five weeks')), el('thead', null, el('tr', null, list.slice(0, 7).map(k => el('th', { scope: 'col', 'aria-label': date(k, { weekday: 'long' }) }, date(k, { weekday: 'short' }))))), el('tbody', null, Array.from({ length: WEEKS }, (_, i) => el('tr', null, list.slice(i * 7, i * 7 + 7).map(cell))))));
  if (focus) $(`.we-day[data-k="${focus}"]`)?.focus({ preventScroll: true });
}
function panel() {
  const k = shown, m = of(k), good = store.day(k).good ?? []; $('#dayT').textContent = k === key() ? t('Today') : long(k);
  $('#dayBox').replaceChildren(...[m.length ? el('ul.lf-list', null, m.map((x, i) => el('li', null, el('span.we-when', null, el('b', null, feel(x)), el('small', null, [time(x.at), (x.words ?? []).map(y => t(y)).join(', ')].filter(Boolean).join(', ')), x.note ? el('small.note', null, x.note) : null), el('button', { type: 'button', 'aria-label': `${t('Remove')}: ${time(x.at)}, ${feel(x)}`, onclick: () => attempt(async () => { await store.change(`day:${k}`, d => { d.mood = d.mood.filter((_, j) => j !== i); }); say(t('Removed.'), () => store.change(`day:${k}`, d => { (d.mood ??= []).splice(i, 0, x); })); }) }, t('Remove'))))) : el('p.dim', null, k === key() ? t('No check-in yet today.') : t('Nothing is noted for this day.')), good.length && k !== key() ? el('p', null, el('b', null, t('Good things')), ': ', good.join('; ')) : null, k === key() ? null : el('button', { type: 'button', onclick: () => mood(k) }, t('Add a check-in for this day'))].filter(Boolean));
}

// ---- what came up often, and the one calm sentence when several days were very low
function often() {
  const since = Array.from({ length: 35 }, (_, i) => store.day(plus(key(), -i))), list = words(since).slice(0, 6), low = SLEEP[store.me().age ?? 'adult'][0], b = beside(since, low * 60), most = list[0]?.[1];
  $('#often').replaceChildren(...(list.length ? [el('ul.we-often', null, list.map(([x, n]) => el('li', null, el('span', null, t(x)), el('i', { style: `width:${(n / most * 100).toFixed(1)}%` }), el('span', null, n === 1 ? t('1 day') : t('{n} days', { n: num(n) }))))), b ? el('p', null, t('After nights shorter than {h} hours "{word}" came up on {a} of {of} days, after longer ones on {b} of {from}. That is what you wrote down, not proof of a cause.', { h: num(low), word: t(b.word), a: num(b.a), of: num(b.of), b: num(b.b), from: num(b.from) })) : null].filter(Boolean) : [el('p.dim', null, t('The words of your check-ins are counted here.'))]));
  const hard = heavy(Array.from({ length: 7 }, (_, i) => store.day(plus(key(), -i)))), own = line(), n = own?.querySelector('a[href^="tel:"]')?.textContent; $('#heavy').hidden = !hard;
  if (hard) $('#heavy').replaceChildren(el('p', null, t('The last days were heavy, and you do not have to carry that alone: talk to somebody you trust or to a doctor.')), el('p', null, ...(n ? [t('Somebody also listens on the phone:'), ' ', call(n), ' (', own.querySelector('[data-who]').textContent, ')'] : [el('a', { href: 'https://findahelpline.com/', rel: 'noopener' }, t('Find a helpline in your country'))])), el('p', null, el('a', { href: '#help' }, t('All ways to help'))));
}

// ---- three good things
function good() {
  const have = store.day(key()).good ?? [], fields = [...$('#goodForm').querySelectorAll('input')]; if (!fields.includes(document.activeElement)) fields.forEach((f, i) => { f.value = have[i] ?? ''; });
  const old = Array.from({ length: 60 }, (_, i) => plus(key(), -i - 1)).filter(k => store.day(k).good?.length).slice(0, 4); $('#goodOld').replaceChildren(...old.map(k => el('li', null, el('small', null, date(k, { weekday: 'short', day: 'numeric', month: 'short' })), el('span', null, store.day(k).good.join('; ')))));
}

// ---- one question a day for the journal
const ASK = [w('What took your strength today, and what gave some back?'), w('What did you need today, and did you get it?'), w('What was different from what you had planned?'), w('Which thought came back again and again?'), w('What would you like to say to somebody and have not said?'), w('What was hard, and how did you get through it?'), w('What may wait until tomorrow?'), w('Whom did you think of today?'), w('Where did you feel at ease?'), w('What made you angry, and what is behind it?'), w('What have you learned about yourself this week?'), w('What do you want to stop doing?'), w('Which small thing worked?'), w('What would you tell a friend who had your day?')]; let turn = 0;
function question() { const n = Math.round(Date.parse(`${key()}T12:00:00Z`) / 864e5); $('#question').textContent = t(ASK[(n + turn) % ASK.length]); }

// ---- small habits: tasks of the list with their last seven days
const IDEA = [['out', w('Ten minutes outside'), 'move', 'day'], ['read', w('Read a few pages'), 'rest', 'evening'], ['call', w('Call or meet somebody I like'), 'mind', 'any', 3], ['music', w('Listen to music I like'), 'mind', 'any'], ['nothing', w('Ten minutes without doing anything'), 'rest', 'any'], ['breath', w('Breathe slowly for 5 minutes'), 'rest', 'any'], ['good', w('Write down good things'), 'mind', 'evening'], ['news', w('Follow the news only once a day'), 'mind', 'any']];
const habits = () => store.list('task').filter(x => !x.off && (x.id.startsWith('task:we-h-') || x.area === 'mind' || (x.area === 'rest' && !x.id.startsWith('task:we-bed-'))));
function paintHabits() {
  const list = habits().slice(0, 12), week = Array.from({ length: 7 }, (_, i) => plus(key(), i - 6)), focus = document.activeElement?.closest?.('#habits') ? document.activeElement.dataset.at : null;
  $('#habits').replaceChildren(...list.map(h => el('div.we-habit', null, el('div', null, el('b', null, h.name), el('button.lf-quiet', { type: 'button', 'aria-label': `${t('Remove')}: ${h.name}`, onclick: () => attempt(async () => { const old = await store.del(h.id); say(t('Removed from your list.'), () => store.put('task', old)); }) }, t('Remove'))),
    el('div.we-seven', null, week.map(k => { const need = h.times ?? 1, n = store.day(k).done?.[h.id] ?? 0, on = n >= need, today = k === key(); return el(`button${on ? '.on' : ''}${today ? '.now' : ''}`, { type: 'button', 'data-at': `${h.id} ${k}`, 'aria-pressed': String(on), 'aria-label': `${h.name}, ${date(k, { weekday: 'long', day: 'numeric', month: 'long' })}`, onclick: () => attempt(() => store.change(`day:${k}`, d => { d.done = { ...d.done }; if (on) delete d.done[h.id]; else d.done[h.id] = need; })) }, el('small', null, date(k, { weekday: 'narrow' })), el('i')); })))));
  if (focus) $(`#habits [data-at="${focus}"]`)?.focus(); const free = IDEA.filter(([id, name]) => !store.get(`task:we-h-${id}`) && !list.some(h => h.name === t(name)));
  $('#ideas').replaceChildren(...free.map(([id, name, area, slot, every]) => el('button', { type: 'button', onclick: () => add({ id: `task:we-h-${id}`, name: t(name), area, slot, every }) }, t(name))), el('button.lf-quiet', { type: 'button', onclick: () => ask(t('My own habit'), [field(t('What does you good?'), input('name', 'text', { required: true, maxlength: 60 }))], async d => { await add({ id: `task:we-h-own-${Date.now().toString(36)}`, name: d.name, area: 'mind', slot: 'any' }); }) }, t('Something of my own')));
}
const add = x => attempt(async () => { await store.put('task', { ...x, from: key() }); say(t('{name} stands on your list.', { name: x.name }), () => store.del(x.id)); });
export function mind() {
  $('#checkIn').onclick = () => { shown = key(); mood(); }; $('#otherQ').onclick = () => { turn++; question(); }; question();
  $('#goodForm').addEventListener('submit', e => { e.preventDefault(); const form = e.currentTarget; attempt(async () => { const list = [...form.querySelectorAll('input')].map(i => i.value.trim()).filter(Boolean); await store.change(`day:${key()}`, d => { d.good = list.length ? list : undefined; }); document.activeElement?.blur(); good(); say(list.length ? t('Kept for this day.') : t('Nothing is kept for this day. That is fine, too.')); }, form); });
}
export function paintMind() { calendar(); panel(); often(); good(); paintHabits(); }
export const freshDay = () => { shown = null; question(); };
