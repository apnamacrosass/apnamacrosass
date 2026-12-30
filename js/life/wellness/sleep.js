// The nights: fourteen rows on one time line, the usual pattern in words, the sleep times of the timetable, an evening routine that stands on the list, and screen time.
import { $, el, save } from '../../kit.js';
import { attempt, say } from '../frame.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { date, firstDay, num, span, time } from '../local.js';
import { SLEEP, begins, clock, key, length, mins, plus } from '../plan.js';
import { ask, field, input, slept } from '../quick.js';
import { columns } from '../charts.js';
import { toCalendar } from '../ics.js';
import { asleep, axis, before, hand, off, pattern } from './calc.js';

const EVERY = [0, 1, 2, 3, 4, 5, 6], range = () => SLEEP[store.me().age ?? 'adult'], sleeps = () => store.list('block').filter(b => b.kind === 'sleep');
export const plan = (k = key()) => { const all = sleeps(); return all.find(b => begins(b, k)) ?? all[0] ?? null; };
const last = n => Array.from({ length: n }, (_, i) => plus(key(), -i)), weekdays = () => EVERY.map(i => (i + firstDay()) % 7), nameOf = (d, how = 'short') => date(plus('2026-01-04', d), { weekday: how }); // 4 January 2026 was a Sunday
const five = m => Math.round(m / 5) * 5, about = m => time(clock(five(m)));

// ---- the last fourteen nights
function chart() {
  const days = last(14), of = days.map(k => store.day(k).sleep), p = plan(), line = axis([...of.filter(Boolean), ...(p ? [{ bed: p.from, up: p.to }] : [])]), pct = x => `${(x * 100).toFixed(2)}%`;
  const rows = days.map((k, i) => { const s = of[i], n = asleep(s); return el('li', null, el('button.we-night', { type: 'button', onclick: () => slept(k) },
    el('span.d', null, i ? date(k, { weekday: 'short', day: 'numeric' }) : t('Today')), el('span.we-line', null, n ? el('i', { style: `left:${pct(line.at(s.bed))};width:${pct(line.size(n))}` }, Array.from({ length: s.rest ?? 0 }, () => el('b'))) : null), el('span.sr', null, n ? `, ${t('{a} to {b}', { a: time(s.bed), b: time(s.up) })}${s.rest ? `, ${t('rested {n} of 5', { n: num(s.rest) })}` : ''}, ` : ', '), el(`span.h${n ? '' : '.no'}`, null, n ? span(n) : t('Note it')))); });
  $('#nights').replaceChildren(el('div.we-hours', { 'aria-hidden': 'true' }, line.hours.map((h, i) => el(`span${i % 2 ? '.odd' : ''}`, { style: `left:${pct(h.at)}` }, time(h.time).replace(/[:.]00/, '')))), el(`ul.we-rows${p ? '.plan' : ''}`, { style: `--n:${line.hours.length - 1};${p ? `--a:${pct(line.at(p.from))};--b:${pct(line.at(p.from) + line.size(length(p)))}` : ''}` }, rows),
    el('p.we-key', null, t('Every row is the night that ended on that morning. The dots in the bar: how rested you felt, 1 to 5.'), p ? ` ${t('The two lines are your plan, {bed} to {up}.', { bed: time(p.from), up: time(p.to) })}` : ''));
}

// ---- what fourteen nights have in common
function figures() {
  const of = last(14).map(k => store.day(k).sleep), p = pattern(of.filter(Boolean)), [low, high] = range(), box = $('#pattern');
  if (!p) { box.replaceChildren(el('h3', null, t('How long and how regular')), el('p', null, t('Note when you fell asleep and woke up. After a few nights you see here how long and how regularly you sleep.')), el('button.pri', { type: 'button', onclick: () => slept() }, t('Note last night'))); return; }
  const same = (a, x) => five(x) < 5 ? t('{time}, almost to the minute', { time: about(a) }) : t('{time}, give or take {n}', { time: about(a), n: span(five(x)) });
  box.replaceChildren(...[el('h3', null, t('How long and how regular')), el('p.lf-big', null, span(five(p.mean))), el('p', null, p.n === 1 ? t('One night is noted. The average comes with the next ones.') : t('on average, {n} of the last 14 nights are noted', { n: num(p.n) })), el('dl.we-pair', null, ...(p.n > 2 ? [el('dt', null, t('To bed')), el('dd', null, same(p.bed, p.bedOff)), el('dt', null, t('Up')), el('dd', null, same(p.up, p.upOff))] : []), el('dt', null, t('Advised')), el('dd', null, t('{a} to {b} hours at your age', { a: num(low), b: num(high) }), ' ', ...source())),
    el('p', null, t('One short night is no reason to worry.')), el('div.lf-row', null, store.day(key()).sleep ? null : el('button.pri', { type: 'button', onclick: () => slept() }, t('Note last night')), el('button', { type: 'button', onclick: file }, t('Save my nights as a table')))].filter(Boolean));
}
const source = () => { const a = store.me().age ?? 'adult', link = (url, name) => el('a', { href: url, rel: 'noopener' }, name); return a === 'adult' ? [link('https://aasm.org/advocacy/position-statements/adult-sleep-duration-health-advisory/', 'AASM')] : a === 'older' ? [link('https://www.thensf.org/how-many-hours-of-sleep-do-you-really-need/', 'National Sleep Foundation')] : [link('https://jcsm.aasm.org/doi/10.5664/jcsm.5866', 'AASM, 2016')]; };
function file() { // for one's own archive or for a talk with a doctor
  const all = store.list('day').filter(d => asleep(d.sleep)).sort((a, b) => a.id.localeCompare(b.id)), rows = [[t('Date'), t('Asleep at about'), t('Awake at'), t('Hours'), t('Rested, 1 to 5')], ...all.map(d => [d.id.slice(4), d.sleep.bed, d.sleep.up, (asleep(d.sleep) / 60).toFixed(2), d.sleep.rest ?? ''])];
  save('my-nights.csv', `\ufeff${rows.map(r => r.map(x => /[",;\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')).join('\r\n')}\r\n`, 'text/csv;charset=utf-8'); say(t('{n} nights are in the file "my-nights.csv".', { n: num(all.length) }));
}

// ---- the sleep times: the same entries as in the timetable
const evenings = b => !b.days?.length || b.days.length === 7 ? t('every evening') : weekdays().filter(d => b.days.includes(d)).map(d => nameOf(d)).join(', ');
function times() {
  const list = sleeps(), box = $('#plan'); box.replaceChildren(el('h3', null, t('My sleep times')), ...(list.length ? [el('ul.lf-list', null, list.map(b => el('li', null, el('span.we-when', null, el('b', null, t('{a} to {b}', { a: time(b.from), b: time(b.to) })), el('small', null, `${span(length(b))}, ${evenings(b)}`)), el('button', { type: 'button', onclick: () => set(b) }, t('Change'))))),
    el('p.dim', null, t('A web page cannot wake you up: set the alarm in the clock of your phone. For the evening you can save a calendar entry that rings half an hour before bed.')), el('button', { type: 'button', onclick: alarm }, t('Save the evening alarm'))] : [el('p', null, t('Choose when you want to get up, then you see when to go to bed. The times also stand in your timetable.')), el('button', { type: 'button', onclick: () => set() }, t('Set my sleep times'))]));
}
function set(old) {
  const [low, high] = range(), mid = (low + high) / 2, up = input('up', 'time', { value: old?.to ?? '06:30', required: true }), bed = input('bed', 'time', { value: old?.from ?? before('06:30', mid * 60), required: true }), out = el('p.lf-sum', { role: 'status' }), have = old?.days?.length ? old.days : EVERY;
  const sum = () => { if (!up.value || !bed.value) { out.textContent = ''; return; } const n = asleep({ bed: bed.value, up: up.value }) ?? 0; out.textContent = n < low * 60 ? t('That is {n}, less than the {a} to {b} hours for your age.', { n: span(n), a: num(low), b: num(high) }) : t('That is {n}.', { n: span(n) }); }; up.oninput = bed.oninput = sum; sum();
  const steps = Array.from({ length: Math.round((high - low) * 2) + 1 }, (_, i) => low + i / 2);
  ask(t('My sleep times'), [field(t('Get up at'), up), el('div', null, el('p', null, t('So many hours of sleep:')), el('div.lf-row.we-hoursof', null, steps.map(h => el('button', { type: 'button', onclick: () => { if (up.value) { bed.value = before(up.value, h * 60); sum(); } } }, span(h * 60))))), field(t('To bed at'), bed), out,
    el('fieldset', { name: 'evenings' }, el('legend', null, t('On these evenings')), el('div.lf-chips', null, weekdays().map(d => el('label', null, el('input', { type: 'checkbox', name: 'days', value: d, checked: have.includes(d) }), el('span', null, nameOf(d))))))],
    async (d, form) => {
      const days = new FormData(form).getAll('days').map(Number).sort(); if (!days.length) throw Object.assign(new Error(), { why: 'Please choose at least one evening.', field: 'evenings' }); if (d.bed === d.up) throw Object.assign(new Error(), { why: 'Both times are the same.', field: 'bed' });
      const was = plan()?.from, others = sleeps().filter(b => b.id !== old?.id), moved = old && (old.from !== d.bed || old.to !== d.up), rest = old ? have.filter(x => !days.includes(x)) : [], { keep, drop } = hand(others, days);
      for (const [b, now] of keep) await store.change(b.id, x => { x.days = now; }); for (const b of drop) await store.del(b.id); if (moved && rest.length) await store.change(old.id, x => { x.days = rest; }); // the old times stay for the other evenings
      const base = moved && rest.length ? {} : old ?? {}; await store.put('block', { ...base, name: base.name ?? t('Sleep'), kind: 'sleep', from: d.bed, to: d.up, days: days.length === 7 ? undefined : days }); const now = plan()?.from; if (was && now && was !== now) for (const s of listed()) await store.change(s.id, x => { x.at = clock(mins(x.at) + off(mins(now), mins(was))); });
      say(t('Your sleep times are saved. They also stand in your timetable.'));
    });
}
function alarm() { const list = sleeps().map((b, i) => ({ id: `block:bed${i}`, name: t('Get ready for bed'), from: before(b.from, 30), to: b.from, days: b.days, ring: 0 })); save('evening.ics', toCalendar(list, key()), 'text/calendar;charset=utf-8'); say(t('Open the file "evening.ics" on your phone. The calendar adds the entry and rings.')); }

// ---- the evening before: steps that count back from bedtime and stand on the list of the day
const STEPS = [['light', w('Dim the lights'), 60], ['wash', w('Warm shower, bath or wash'), 50], ['bag', w('Put clothes and bag ready for tomorrow'), 40], ['phone', w('Put the phone away'), 30], ['mind', w('Write down what is still on my mind'), 25], ['teeth', w('Brush teeth'), 20], ['read', w('Read a few pages'), 15], ['breathe', w('Breathe slowly for 5 minutes'), 5]];
const listed = () => store.list('task').filter(x => x.id.startsWith('task:we-bed-') && x.at), bedtime = () => plan()?.from ?? '23:00';
async function toggle(id, name, minutes, on) { await attempt(async () => { const it = `task:we-bed-${id}`; if (on) { await store.put('task', { id: it, name, area: 'rest', slot: 'evening', at: before(bedtime(), minutes), from: key() }); say(t('{name} stands on your list for {time}.', { name, time: time(before(bedtime(), minutes)) })); } else { const old = await store.del(it); say(t('Removed from your list.'), () => store.put('task', old)); } }); }
function routine() {
  const have = listed(), bed = bedtime(), known = new Set(STEPS.map(s => `task:we-bed-${s[0]}`)), rows = [...STEPS.map(([id, name, m]) => { const it = have.find(x => x.id === `task:we-bed-${id}`); return { id, name: it?.name ?? t(name), at: it?.at ?? before(bed, m), m, on: Boolean(it) }; }), ...have.filter(x => !known.has(x.id)).map(x => ({ id: x.id.slice(12), name: x.name, at: x.at, m: (mins(bed) - mins(x.at) + 1440) % 1440, on: true }))].sort((a, b) => off(mins(a.at), mins(bed)) - off(mins(b.at), mins(bed)));
  const focus = document.activeElement?.closest?.('#routine')?.contains(document.activeElement) ? document.activeElement.dataset.step : null;
  $('#routine').replaceChildren(el('ol.we-eve', null, rows.map(r => el(`li${r.on ? '.on' : ''}`, null, el('label.lf-check', null, el('input', { type: 'checkbox', checked: r.on, 'data-step': r.id, onchange: e => toggle(r.id, r.name, r.m, e.target.checked) }), el('time', null, time(r.at)), el('span', null, r.name)))), el('li.end', null, el('span'), el('time', null, time(bed)), el('b', null, t('To bed')))),
    el('div.lf-row', null, el('button', { type: 'button', onclick: own }, t('Add my own step')), plan() ? null : el('span.dim', null, t('Counted back from {time} until you set your own sleep times.', { time: time(bed) }))));
  if (focus) $(`#routine [data-step="${focus}"]`)?.focus();
}
function own() { ask(t('Add my own step'), [field(t('What do you want to do?'), input('name', 'text', { required: true, maxlength: 60 })), field(t('Minutes before bed'), input('m', 'number', { value: 30, required: true }))], async d => { const m = Math.round(+d.m); if (!(m >= 0 && m <= 240)) throw Object.assign(new Error(), { why: 'Please enter 0 to 240 minutes.', field: 'm' }); await store.put('task', { id: `task:we-bed-own-${Date.now().toString(36)}`, name: d.name, area: 'rest', slot: 'evening', at: before(bedtime(), m), from: key() }); say(t('It stands on your list.')); }); }

// ---- screen time: one number a day, looked up in the phone
function screens() {
  const days = last(14).reverse(), of = days.map(k => store.day(k).screen ?? null), have = of.filter(x => x !== null), now = store.day(key()).screen, h = $('#screenH'), m = $('#screenM'); if (document.activeElement !== h && document.activeElement !== m) { h.value = now === undefined ? '' : Math.floor(now / 60); m.value = now === undefined ? '' : now % 60; }
  $('#screens').replaceChildren(...(have.length ? [el('p', null, el('b', null, span(have.reduce((s, x) => s + x, 0) / have.length)), ' ', have.length === 1 ? t('on the one day that is noted') : t('on average on {n} noted days', { n: num(have.length) })), columns({ label: t('Screen time of the last 14 days'), kind: 'we-screens', items: days.map((k, i) => ({ name: date(k, { weekday: 'short', day: 'numeric', month: 'short' }), short: date(k, { day: 'numeric' }), value: of[i] === null ? null : of[i] / 60, tip: of[i] === null ? t('not noted') : span(of[i]) })) })] : [el('p.dim', null, t('No day is noted yet.'))]));
}
export function sleep() {
  $('#screenForm').addEventListener('submit', e => { e.preventDefault(); const form = e.currentTarget, h = $('#screenH').value.trim(), m = $('#screenM').value.trim(); attempt(async () => { const n = Math.round((+h.replace(',', '.') || 0) * 60 + (+m || 0)); if ((!h && !m) || !(n >= 0 && n <= 1440) || /[^\d.,]/.test(h + m)) throw Object.assign(new Error(), { why: 'Please enter hours and minutes, together up to 24 hours.', field: 'screenH' }); const old = store.day(key()).screen; await store.change(`day:${key()}`, x => { x.screen = n; }); document.activeElement?.blur(); screens(); say(t('Screen time today: {n}', { n: span(n) }), () => store.change(`day:${key()}`, x => { x.screen = old; })); }, form); });
}
export function paintSleep() { chart(); figures(); times(); routine(); screens(); }
