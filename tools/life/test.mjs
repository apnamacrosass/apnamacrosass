// Tests of the calculating parts of the life pages. Usage: node tools/life/test.mjs
// They need no browser: data model, timetable, proposal, calendar file, exchange rates, Excel table, translations.
import { readFileSync } from 'node:fs';
import { check, Wrong } from '../../js/life/types.js';
import * as P from '../../js/life/plan.js';
import { PROFILES, propose, wanted } from '../../js/life/build.js';
import { toCalendar } from '../../js/life/ics.js';
let good = 0, bad = 0; const ok = (name, yes) => { if (yes) good++; else { bad++; console.log('WRONG', name); } }, is = (name, a, b) => ok(`${name}: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`, JSON.stringify(a) === JSON.stringify(b));
const refused = (name, type, data, id) => { try { check(type, data, id); ok(`${name} was not refused`, false); } catch (e) { ok(`${name}: ${e.message}`, e instanceof Wrong); } };

// the data model refuses what is wrong and drops what is unknown
refused('30 February', 'money', { date: '2026-02-30', amount: 5 }, 'money:a'); refused('text as an amount', 'money', { date: '2026-02-20', amount: 'many' }, 'money:a'); refused('negative amount', 'money', { date: '2026-02-20', amount: -5 }, 'money:a');
refused('empty name', 'block', { name: '  ', from: '09:00', to: '10:00' }, 'block:a'); refused('time 25:00', 'block', { name: 'x', from: '25:00', to: '10:00' }, 'block:a'); refused('strange id', 'goal', { name: 'x' }, 'goal:../../x'); refused('unknown type', 'admin', { name: 'x' }, 'admin:a');
refused('script as a picture', 'wear', { name: 'x', kind: 'shirt', photo: 'data:text/html;base64,PHNjcmlwdD4=' }, 'wear:a'); refused('country as a word', 'me', { country: 'India' }, 'me'); refused('height of 9000', 'me', { height: 9000 }, 'me');
is('unknown fields are dropped', check('goal', { name: 'Read', admin: true, want: '20' }, 'goal:a'), { name: 'Read', want: 20 }); is('decimal comma', check('money', { date: '2026-02-20', amount: '12,5' }, 'money:a').amount, 12.5); is('control characters', check('goal', { name: 'a\u0000b\u202e' }, 'goal:a').name.includes('\u0000'), false);
{ const x = check('day', { done: JSON.parse('{"__proto__": 5, "task:a": 2}') }, 'day:2026-02-20'); ok('no entry can change the program', ({}).polluted === undefined && !Object.hasOwn(x.done, '__proto__')); }

// time
is('minutes', P.mins('07:30'), 450); is('clock', P.clock(1500), '01:00'); is('next day over the year', P.plus('2026-12-31', 1), '2027-01-01'); is('leap day', P.plus('2028-02-28', 1), '2028-02-29'); is('length over midnight', P.length({ from: '23:00', to: '06:30' }), 450); is('week from Monday', P.weekOf('2026-12-30', 1)[0], '2026-12-28'); is('week from Sunday', P.weekOf('2026-12-30', 0)[0], '2026-12-27'); ok('a month has whole weeks', P.monthOf('2026-02-10', 1).length % 7 === 0);
const night = { id: 'block:n', name: 'Sleep', kind: 'sleep', from: '23:00', to: '06:30' }, second = { id: 'block:s', name: 'Class', kind: 'study', from: '10:00', to: '11:00', days: [3], every: 2, start: '2026-12-30' };
is('sleep lies in two pieces', P.pieces([night], '2026-12-30').map(p => [p.a, p.b]), [[0, 390], [1380, 1440]]); ok('every second week', P.begins(second, '2026-12-30') && !P.begins(second, '2027-01-06') && P.begins(second, '2027-01-13')); ok('left out on one day', !P.begins({ ...second, skip: ['2026-12-30'] }, '2026-12-30'));
is('the way counts as a clash', P.clashes(P.pieces([{ id: 'block:1', name: 'A', kind: 'work', from: '09:00', to: '12:00', way: 30 }, { id: 'block:2', name: 'B', kind: 'food', from: '12:10', to: '12:40' }], '2026-12-30')).length, 1);

// the proposal: many kinds of life, no overlaps, enough sleep, and what does not fit is told
let weeks = 0, over = 0, short = 0, silent = 0;
for (const age of ['child', 'teen', 'adult', 'older']) for (const p of Object.values(PROFILES)) for (const up of ['05:00', '06:30', '08:00']) for (const best of ['morning', 'day', 'evening']) {
  const fixed = p.fixed.map(([name, kind, from, to, days, way]) => ({ name, kind, from, to, days, way })), r = propose({ age, up, best, ...p, fixed }), own = r.blocks.map((b, i) => ({ ...check('block', b, `block:${i}`), id: `block:${i}` })), mine = new Set(fixed.map(f => f.name)); weeks++;
  for (const k of P.weekOf('2026-12-30')) { const list = P.pieces(own, k), hit = P.clashes(list); if (hit.some(([a, b]) => !mine.has(a.name) && !mine.has(b.name))) over++; if (hit.length && !r.notes.length) silent++; }
  const s = own.find(b => b.kind === 'sleep'); if (P.length(s) < wanted(age) * 60 - 1) short++;
  const study = P.weekOf('2026-12-30').reduce((a, k) => a + (P.sums(P.pieces(own, k)).study ?? 0), 0), left = r.notes.filter(n => n.what === 'Study').reduce((a, n) => a + (n.left ?? 0), 0); if (p.study && Math.abs(study + left - p.study * 60) > 15) silent++;
}
is(`${weeks} proposals: overlaps`, over, 0); is('too little sleep', short, 0); is('something missing that was not told', silent, 0);

// the calendar file
const cal = toCalendar([{ ...second, name: 'Maths; long, very long name that has to be folded because a line may only have seventy-five bytes, हिन्दी', from: '23:30', to: '00:20', skip: ['2027-01-13'], ring: 10, end: '2027-03-31' }], '2026-12-30', new Date('2026-12-30T10:00:00Z'));
ok('lines end with CRLF', !/[^\r]\n/.test(cal)); ok('no line has more than 75 bytes', cal.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); ok('ends on the next day', cal.includes('DTEND:20261231T002000')); ok('rule', cal.includes('RRULE:FREQ=WEEKLY;INTERVAL=2;UNTIL=20270331T235959;BYDAY=WE')); ok('left out', cal.includes('EXDATE:20270113T233000')); ok('alarm', cal.includes('TRIGGER:-PT10M')); ok('marks are escaped', cal.replace(/\r\n /g, '').includes('Maths\\; long\\, very'));

// data files
const rates = JSON.parse(readFileSync(new URL('../../data/life/rates.json', import.meta.url))); ok('rates have a date and a source', /^\d{4}-\d\d-\d\d$/.test(rates.date) && rates.from.startsWith('https://') && rates.of.INR > 20 && Object.keys(rates.of).length > 140);
const hi = JSON.parse(readFileSync(new URL('../../data/life/words/hi.json', import.meta.url))); ok('Hindi keeps the places for numbers', Object.entries(hi).every(([a, b]) => String(a.match(/\{\w+\}/g)?.sort()) === String(b.match(/\{\w+\}/g)?.sort())));
console.log(`${good} right, ${bad} wrong`); process.exit(bad ? 1 : 0);
