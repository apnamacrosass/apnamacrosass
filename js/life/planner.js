// The timetable: a week that can be moved with the finger, the mouse or the keys, a proposal from a few answers, a look at what does
// not fit, the month, and the calendar file for the phone.
import { $, $$, el, save, clamp } from '../kit.js';
import { start, say, attempt } from './frame.js';
import * as store from './store.js';
import { t } from './words.js';
import { date, firstDay, num, span, time } from './local.js';
import { DAY, SLEEP, begins, clashes, clock, gaps, key, length, mins, monthOf, pieces, plus, sums, weekOf, weekday } from './plan.js';
import { KINDS } from './types.js';
import { KIND } from './names.js';
import { ask, field, input, pick } from './quick.js';
import { PROFILES, propose, wanted } from './build.js';
import { toCalendar } from './ics.js';

await start();
let shown = key(), offer = null; // offer: a proposal that is only shown, not saved
const phone = matchMedia('(max-width: 760px)'), blocks = () => offer?.blocks ?? store.list('block'), age = () => store.me().age ?? 'adult', undo = [];
const names = Object.fromEntries(['Morning care', 'Evening care', 'Breakfast', 'Lunch', 'Dinner', 'Exercise', 'Study', 'Work', 'Home', 'Sleep'].map(n => [n, t(n)]));

// ---- the week ----
const HOUR = () => phone.matches ? 46 : 40, grid = $('#week');
function week() {
  const days = weekOf(shown, firstDay()), h = HOUR(), list = blocks(), one = phone.matches, seen = one ? [shown] : days, all = days.flatMap(k => pieces(list, k)), nights = all.filter(p => p.kind === 'sleep');
  // the hours in which only sleep lies are folded away
  const awake = all.filter(p => p.kind !== 'sleep'), from = Math.floor(clamp(Math.min(...awake.map(p => p.a), ...nights.filter(p => p.tail).map(p => p.b), 420) - 30, 0, 600) / 60) * 60, to = Math.ceil(clamp(Math.max(...awake.map(p => p.b), ...nights.filter(p => !p.tail).map(p => p.a), 1320) + 30, 900, DAY) / 60) * 60;
  $('#weekT').textContent = one ? date(shown, { weekday: 'long', day: 'numeric', month: 'long' }) : `${date(days[0], { day: 'numeric', month: 'long' })} – ${date(days[6], { day: 'numeric', month: 'long', year: 'numeric' })}`;
  $('#days').replaceChildren(...days.map(k => el(k === key() ? 'button.now' : 'button', { type: 'button', 'aria-pressed': k === shown, onclick: () => { shown = k; week(); check(); } }, el('span', null, date(k, { weekday: 'short' })), el('b', null, date(k, { day: 'numeric' })))));
  const rule = el('div.pl-hours', { 'aria-hidden': 'true' }, Array.from({ length: (to - from) / 60 }, (_, i) => el('span', { style: `top:${i * h}px` }, time(clock(from + i * 60)))));
  const column = k => {
    const ps = pieces(list, k).filter(p => p.b > from && p.a < to), lanes = [], bad = new Set(clashes(pieces(list, k)).flat().map(p => p.id));
    for (const p of ps) { let n = lanes.findIndex(end => end <= p.a); if (n < 0) { n = lanes.length; lanes.push(0); } lanes[n] = p.b; p.lane = n; }
    for (const p of ps) p.wide = Math.max(1, ...ps.filter(q => q.a < p.b && p.a < q.b).map(q => q.lane + 1));
    const col = el(`div.pl-col${k === key() ? '.now' : ''}`, { 'data-day': k, style: `height:${(to - from) / 60 * h}px`, onclick: e => { if (e.target !== col || offer) return; const m = Math.round((e.offsetY / h * 60 + from) / 15) * 15; edit({ from: clock(m), to: clock(m + 60), days: [weekday(k)] }, k); } });
    for (const p of ps) {
      const top = (Math.max(p.a, from) - from) / 60 * h, tall = (Math.min(p.b, to) - Math.max(p.a, from)) / 60 * h, way = p.block.way && !p.tail ? p.block.way / 60 * h : 0;
      if (way) col.append(el('i.pl-way', { style: `top:${top - way}px;height:${tall + 2 * way}px;left:${p.lane / p.wide * 100}%;width:${100 / p.wide}%`, 'aria-hidden': 'true' }));
      const b = el(`button.pl-b.k-${p.kind}${bad.has(p.id) ? '.bad' : ''}${tall < 36 ? '.low' : ''}${tall < 17 ? '.tiny' : ''}`, { type: 'button', 'data-id': p.id, style: `top:${top}px;height:${Math.max(tall - 2, 12)}px;left:${p.lane / p.wide * 100}%;width:calc(${100 / p.wide}% - 2px)`, 'aria-label': `${p.name}, ${date(k, { weekday: 'long' })}, ${time(p.block.from)} – ${time(p.block.to)}`, title: `${p.name}, ${time(p.block.from)} – ${time(p.block.to)}` }, el('b', null, p.name), el('small', null, `${time(p.block.from)} – ${time(p.block.to)}`), el('i.pl-pull', { 'aria-hidden': 'true' }));
      if (!offer) hold(b, p, k, h); col.append(b);
    }
    if (k === key()) { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); if (m > from && m < to) col.append(el('i.pl-now', { style: `top:${(m - from) / 60 * h}px`, 'aria-hidden': 'true' })); }
    return col;
  };
  $('#heads').replaceChildren(...(one ? [] : days.map(k => el(k === key() ? 'span.now' : 'span', null, date(k, { weekday: 'short', day: 'numeric' }))))); grid.style.setProperty('--n', seen.length); grid.replaceChildren(rule, ...seen.map(column)); grid.classList.toggle('offer', Boolean(offer));
}
// Move with the mouse or the finger, pull the lower edge for the length; arrow keys move by 15 minutes, with Shift they change the length
function hold(b, p, k, h) {
  const change = async (from, to, day) => { const old = store.get(p.id); if (!old) return; const next = { ...old, from: clock(from), to: clock(to) }; if (day && day !== k && old.days?.length) next.days = [...new Set(old.days.map(d => d === weekday(k) ? weekday(day) : d))].sort(); if (old.date) next.date = day ?? old.date; await attempt(() => store.put('block', next)); undo.push(old); say(t('{name}: {a} – {b}', { name: old.name, a: time(next.from), b: time(next.to) }), () => store.put('block', undo.pop())); };
  let grip = null; b.addEventListener('pointerdown', e => { if (e.button || p.tail || p.over && !e.target.classList.contains('pl-pull') && p.kind === 'sleep') return; if (e.pointerType === 'touch' && !b.classList.contains('up')) return; grip = { y: e.clientY, x: e.clientX, pull: e.target.classList.contains('pl-pull'), m: 0, day: k }; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => { if (!grip) return; const m = Math.round((e.clientY - grip.y) / h * 4) * 15; grip.m = m; if (grip.pull) b.style.height = `${Math.max(14, (p.b - p.a + m) / 60 * h - 2)}px`; else { b.style.translate = `0 ${m / 60 * h}px`; if (!phone.matches) { const c = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList.contains('pl-col')); if (c && c.dataset.day !== grip.day) { grip.day = c.dataset.day; c.append(b); } } } b.classList.add('drag'); });
  const drop = () => { if (!grip) return; const { m, pull, day } = grip; grip = null; b.classList.remove('drag'); if (!m && day === k) return; const n = length(p.block); if (pull) change(p.a, p.a + Math.max(15, n + m)); else change(clamp(p.a + m, 0, DAY - 15), clamp(p.a + m, 0, DAY - 15) + n, day); b.dataset.moved = 1; setTimeout(() => delete b.dataset.moved); };
  b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', () => { grip = null; week(); });
  b.addEventListener('click', () => { if (!b.dataset.moved) edit(p.block, k); });
  b.addEventListener('keydown', e => { const m = { ArrowUp: -15, ArrowDown: 15 }[e.key]; if (!m || p.tail) return; e.preventDefault(); const a = mins(p.block.from), n = length(p.block); if (e.shiftKey) change(a, a + Math.max(15, n + m)); else change((a + m + DAY) % DAY, (a + m + DAY) % DAY + n); setTimeout(() => $(`[data-id="${CSS.escape(p.id)}"]`, grid)?.focus(), 90); });
}

// ---- one block ----
const two = n => [1, 2, 3, 4, 5, 6, 0].map(i => ({ i, name: date(plus('2024-01-07', i), { weekday: n }) }));
export function edit(old = {}, k = shown) {
  const known = Boolean(old.id && store.get(old.id)), once = Boolean(old.date), days = new Set(old.days?.length ? old.days : once ? [] : [0, 1, 2, 3, 4, 5, 6]), when = el('select', { name: 'when' }, [['week', t('every week')], ['once', t('only on one day')]].map(([v, x]) => el('option', { value: v, selected: (v === 'once') === once }, x)));
  const chips = el('fieldset', null, el('legend', null, t('On these days')), el('div.lf-chips', null, two('short').map(({ i, name }) => el('label', null, el('input', { type: 'checkbox', name: 'days', value: i, checked: days.has(i) }), el('span', null, name))))), day = field(t('Day'), input('date', 'date', { value: old.date ?? k })), every = field(t('How often?'), el('select', { name: 'every' }, [[1, t('every week')], [2, t('every second week')], [3, t('every third week')], [4, t('every fourth week')]].map(([v, x]) => el('option', { value: v, selected: v === (old.every ?? 1) }, x))));
  const show = () => { const o = when.value === 'once'; chips.hidden = every.hidden = o; day.hidden = !o; }; when.onchange = show; show();
  const ring = el('select', { name: 'ring' }, [['', t('no reminder')], [0, t('when it begins')], [5, t('5 minutes before')], [10, t('10 minutes before')], [30, t('30 minutes before')], [60, t('1 hour before')]].map(([v, x]) => el('option', { value: v, selected: String(old.ring ?? '') === String(v) }, x)));
  const more = el('details', { open: Boolean(old.way || old.place || old.note || old.prio) }, el('summary', null, t('More: way, place, importance')), el('div.lf-form', { style: 'padding-top:12px' }, el('div.lf-two', null, field(t('Way there in minutes'), input('way', 'number', { value: old.way ?? '' }), t('The same time is kept free for the way back')), field(t('How important?'), el('select', { name: 'prio' }, [['', t('not set')], [1, t('very important')], [2, t('important')], [3, t('can wait')]].map(([v, x]) => el('option', { value: v, selected: v === (old.prio ?? '') }, x))))), field(t('Place'), input('place', 'text', { value: old.place ?? '', maxlength: 80 })), field(t('Note'), el('textarea', { name: 'note', rows: 2, maxlength: 400 }, old.note ?? '')), el('label.lf-check', null, el('input', { type: 'checkbox', name: 'flex', value: 1, checked: Boolean(old.flex) }), el('span', null, t('The time is flexible')))));
  const remove = async all => { w.close(); await attempt(async () => { if (all) { const gone = await store.del(old.id); say(t('Deleted.'), () => store.put('block', gone)); } else { await store.put('block', { ...old, skip: [...(old.skip ?? []), k] }); say(t('Left out on this day.'), () => store.put('block', old)); } }); };
  const w = ask(known ? t('Change') : t('New in the timetable'), [field(t('Name'), input('name', 'text', { value: old.name ?? '', required: true, maxlength: 60 })), field(t('Kind'), pick('kind', KIND, old.kind ?? 'work')), el('div.lf-two', null, field(t('From'), input('from', 'time', { value: old.from ?? '09:00', required: true, step: 300 })), field(t('To'), input('to', 'time', { value: old.to ?? '10:00', required: true, step: 300 }), t('May be after midnight'))), field(t('When?'), when), chips, day, every, field(t('Remind me'), ring), more, known ? el('div.lf-row', null, once ? null : el('button.lf-quiet', { type: 'button', onclick: () => remove(false) }, t('Leave out on this day')), el('button.lf-quiet.lf-danger', { type: 'button', onclick: () => remove(true) }, t('Delete'))) : null].filter(Boolean),
    async (d, form) => { const chosen = new FormData(form).getAll('days').map(Number); if (d.when === 'week' && !chosen.length) throw Object.assign(new Error(), { why: 'Please choose at least one day.', field: 'days' }); const o = d.when === 'once'; if (d.ring !== '' && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {}); await store.put('block', { ...old, ...d, days: o || chosen.length === 7 ? undefined : chosen, date: o ? d.date : undefined, every: o || +d.every === 1 ? undefined : +d.every, start: +d.every > 1 && !o ? old.start ?? k : old.start, ring: d.ring === '' ? undefined : +d.ring, prio: d.prio ? +d.prio : undefined, flex: Boolean(d.flex) || undefined }); say(t('Saved.')); });
}

// ---- what does not fit ----
function check() {
  const days = weekOf(shown, firstDay()), list = blocks(), out = [], [low] = SLEEP[age()], total = {};
  if (!list.length) { $('#check').replaceChildren(el('p.dim', null, t('Nothing to check yet.'))); $('#sums').replaceChildren(); return; }
  const add = (id, text, fix) => { const o = out.find(x => x.id === id); if (o) o.days.push(fix.k); else out.push({ id, text, days: [fix.k], ...fix }); };
  for (const k of days) {
    const ps = pieces(list, k), s = sums(ps); for (const [a, b] of Object.entries(s)) total[a] = (total[a] ?? 0) + b;
    for (const [a, b] of clashes(ps)) add(`c${a.id}${b.id}`, a.b > b.a && b.b > a.a ? t('{a} and {b} need the same time.', { a: a.name, b: b.name }) : t('Between {a} and {b} there is not enough time for the way.', { a: a.name, b: b.name }), { k, block: b.block });
    const night = ps.filter(p => p.kind === 'sleep').find(p => p.tail || p.a < 600); if (night) { const n = night.tail ? length(night.block) : night.b - night.a; if (n < low * 60) add('sleep', t('Only {n} of sleep. Health bodies name at least {low} hours for this age.', { n: span(n), low: num(low) }), { k, block: night.block }); } else if (!ps.some(p => p.kind === 'sleep')) add('nosleep', t('There is no time for sleep.'), { k });
    const eats = ps.filter(p => p.kind === 'food').map(p => p.a), up = night?.b ?? 420, bed = ps.find(p => p.kind === 'sleep' && p.a > 900)?.a ?? 1320; if (eats.length) { const marks = [up, ...eats, bed]; for (let i = 1; i < marks.length; i++) if (marks[i] - marks[i - 1] > 420) { add('food', t('More than 7 hours without a meal.'), { k }); break; } } else add('nofood', t('There is no meal in the timetable.'), { k });
    let run = 0, end = 0; for (const p of ps.filter(p => ['work', 'school', 'study'].includes(p.kind))) { run = p.a - end < 10 ? run + p.b - p.a : p.b - p.a; end = p.b; if (run > 360) { add('pause', t('More than 6 hours of work or study without a break of 10 minutes.'), { k, block: p.block }); break; } }
    if (ps.length > 3 && gaps(ps, up, bed, 1).reduce((a, [x, y]) => a + y - x, 0) + (s.rest ?? 0) + (s.people ?? 0) < 60) add('free', t('Less than one hour of free time.'), { k });
  }
  $('#check').replaceChildren(out.length ? el('ul.lf-list.pl-check', null, out.map(o => el('li', null, el('span', null, o.text, el('small', null, ` ${o.days.length === 7 ? t('every day') : o.days.map(k => date(k, { weekday: 'short' })).join(', ')}`)), o.block && !offer ? el('button', { type: 'button', onclick: () => edit(o.block, o.days[0]) }, t('Change')) : null))) : el('p.pl-ok', null, t('Everything fits: nothing overlaps, there is enough sleep, and free time is left.')));
  const most = Math.max(...Object.values(total)); $('#sums').replaceChildren(...KINDS.filter(x => total[x]).sort((a, b) => total[b] - total[a]).map(x => el(`div.pl-sum.k-${x}`, null, el('span', null, t(KIND[x])), el('b', null, span(total[x])), el('i', { style: `width:${total[x] / most * 100}%` }))));
}

// ---- the proposal ----
const form = $('#ask'), fixed = $('#fixed');
function row(f = {}) {
  const on = new Set(f.days ?? [1, 2, 3, 4, 5]), li = el('li.pl-fix', null, field(t('Name'), input('fname', 'text', { value: f.name ?? '', maxlength: 60 })), field(t('Kind'), pick('fkind', Object.fromEntries(['work', 'school', 'study', 'move', 'people', 'rest'].map(k => [k, KIND[k]])), f.kind ?? 'work')), field(t('From'), input('ffrom', 'time', { value: f.from ?? '09:00', step: 300 })), field(t('To'), input('fto', 'time', { value: f.to ?? '17:00', step: 300 })), field(t('Way in minutes'), input('fway', 'number', { value: f.way ?? 0 })), el('fieldset', null, el('legend.sr', null, t('On these days')), el('div.lf-chips', null, two('narrow').map(({ i, name }) => el('label', null, el('input', { type: 'checkbox', value: i, checked: on.has(i), 'aria-label': two('long').find(d => d.i === i).name }), el('span', { 'aria-hidden': 'true' }, name))))), el('button.lf-quiet', { type: 'button', onclick: () => li.remove() }, t('Remove'))); return li;
}
function profile(id) {
  const p = PROFILES[id]; fixed.replaceChildren(...p.fixed.map(([name, kind, from, to, days, way]) => row({ name: t(name), kind, from, to, days, way }))); for (const k of ['study', 'work', 'home', 'move', 'minutes']) form.elements[k].value = p[k] ?? 0; form.elements.minutes.value = p.minutes || 40; form.hidden = false;
}
for (const [id, p] of Object.entries(PROFILES)) $('#profiles').append(el('label', null, el('input', { type: 'radio', name: 'profile', value: id, onchange: () => profile(id) }), el('span', null, t(p.name))));
form.elements.hours.value = wanted(age()); $('#more').onclick = () => fixed.append(row()); $('#hoursHint').textContent = t('Health bodies name {a} to {b} hours for this age.', { a: num(SLEEP[age()][0]), b: num(SLEEP[age()][1]) });
form.onsubmit = async e => {
  e.preventDefault(); const v = k => Number(String(form.elements[k].value).replace(',', '.')) || 0, list = $$('.pl-fix', fixed).map(li => ({ name: $('[name=fname]', li).value.trim(), kind: $('[name=fkind]', li).value, from: $('[name=ffrom]', li).value, to: $('[name=fto]', li).value, way: clamp(Number($('[name=fway]', li).value) || 0, 0, 240), days: $$('input:checked', li).map(x => +x.value) })).filter(f => f.name && f.from && f.to && f.days.length);
  const r = propose({ age: age(), up: form.elements.up.value || '06:30', hours: clamp(v('hours'), 4, 14), best: form.elements.best.value, study: clamp(v('study'), 0, 60), work: clamp(v('work'), 0, 70), home: clamp(v('home'), 0, 40), move: clamp(v('move'), 0, 14), minutes: clamp(v('minutes'), 10, 240), fixed: list, names });
  offer = { blocks: r.blocks.map((b, i) => ({ ...b, id: `block:offer${i}` })) }; const left = r.notes.filter(n => n.left), early = r.notes.filter(n => n.early);
  $('#offer').hidden = false; $('#offerText').textContent = [t('This is a proposal. Nothing is saved yet.'), ...early.map(n => t('{name} begins early: getting up at {time} would leave time for breakfast.', { name: n.early, time: time(n.up) })), ...left.map(n => t('There is no room for {n} of {name}. That is a sign to plan less.', { n: span(n.left), name: n.what }))].join(' ');
  week(); check(); $('#weekpart').scrollIntoView({ behavior: 'smooth' });
};
$('#take').onclick = async () => { const old = store.list('block'), made = offer.blocks; if (await attempt(async () => { for (const b of old) if (!b.date) await store.del(b.id); for (const { id, ...b } of made) await store.put('block', b); })) { offer = null; $('#offer').hidden = true; all(); say(t('This is now your timetable.'), async () => { for (const b of store.list('block')) await store.del(b.id); for (const b of old) await store.put('block', b); }); } };
$('#leave').onclick = () => { offer = null; $('#offer').hidden = true; all(); };

// ---- the month, the calendar file, reminders ----
let month = key();
function calendar() {
  const list = store.list('block'), single = list.filter(b => b.date), days = monthOf(month, firstDay()); $('#monthT').textContent = date(month, { month: 'long', year: 'numeric' });
  $('#month').replaceChildren(...days.slice(0, 7).map(k => el('span.pl-wd', { 'aria-hidden': 'true' }, date(k, { weekday: 'short' }))), ...days.map(k => { const here = single.filter(b => b.date === k), kinds = [...new Set(pieces(list, k).filter(p => !['sleep', 'food', 'care'].includes(p.kind)).map(p => p.kind))].slice(0, 5); return el(`button.pl-d${k.slice(0, 7) !== month.slice(0, 7) ? '.out' : ''}${k === key() ? '.now' : ''}`, { type: 'button', onclick: () => edit({ date: k, kind: 'people', from: '10:00', to: '11:00' }, k), 'aria-label': `${date(k)}${here.length ? `: ${here.map(b => b.name).join(', ')}` : ''}` }, el('b', null, date(k, { day: 'numeric' })), el('span.pl-dots', null, kinds.map(x => el(`i.k-${x}`))), ...here.slice(0, 2).map(b => el(`em.k-${b.kind}`, null, b.name))); }));
}
$('#mBefore').onclick = () => { month = `${plus(`${month.slice(0, 7)}-01`, -1).slice(0, 7)}-01`; calendar(); }; $('#mAfter').onclick = () => { month = plus(`${month.slice(0, 7)}-28`, 7).slice(0, 7) + '-01'; calendar(); };
$('#wBefore').onclick = () => { shown = plus(shown, phone.matches ? -1 : -7); all(); }; $('#wAfter').onclick = () => { shown = plus(shown, phone.matches ? 1 : 7); all(); }; $('#wNow').onclick = () => { shown = key(); all(); };
$('#new').onclick = () => edit({ kind: 'work', days: [weekday(shown)] }); $('#print').onclick = () => print();
$('#ics').onclick = () => { const list = store.list('block'); if (!list.length) { say(t('Nothing is planned yet.')); return; } save('my-timetable.ics', toCalendar(list, key()), 'text/calendar;charset=utf-8'); say(t('Open the file on your phone, then its calendar takes over the times and alarms.')); };
$('#clear').onclick = async () => { const old = store.list('block'); if (!old.length || !confirm(t('Empty the whole timetable?'))) return; await attempt(async () => { for (const b of old) await store.del(b.id); }); say(t('The timetable is empty.'), async () => { for (const b of old) await store.put('block', b); }); };
function all() { week(); check(); calendar(); $('#empty').hidden = blocks().length > 0; $('#main').dataset.up = ''; }
// Many entries saved at once are drawn once, and never while something is being pulled
let soon = 0; const later = () => { soon ||= requestAnimationFrame(() => { soon = 0; if ($('.drag', grid)) later(); else if (!offer) all(); }); };
all(); store.on(['block', 'me'], later); phone.addEventListener('change', all); setInterval(() => { if (!document.hidden && !$('.drag', grid) && !grid.contains(document.activeElement)) week(); }, 60000);
if (location.hash === '#new') edit(); export { begins };
