// Tests of the calculating part of the money page. Usage: node tools/life/test-budget.mjs   (no browser needed)
import { readFileSync } from 'node:fs';
import { CATS } from '../../js/life/types.js';
import { CAT } from '../../js/life/names.js';
import * as B from '../../js/life/budget/calc.js';
import { COUNTRIES, byId } from '../../js/data/countries.js';
let good = 0, bad = 0; const ok = (name, yes, more = '') => { if (yes) good++; else { bad++; console.log('WRONG', name, more); } }, is = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`), near = (name, a, b, d = 0.01) => ok(name, Math.abs(a - b) <= d, `${a} instead of ${b}`);

// amounts as people write them
for (const [text, n, point, three] of [['18000', 18000], ['18,000', 18000], ['1,20,000', 120000], ['1,234,567', 1234567], ['120,50', 120.5], ['120.50', 120.5], ['₹18,000', 18000], ['Rs. 500/-', 500], ['Rs 1,200', 1200], ['1,234.50', 1234.5], ['1.234,50', 1234.5], ['1.200', 1200, ','], ['1,200', 1200, ','], ['1.200', 1200], ['1.200', 1.2, '.', true], ['1,200', 1.2, ',', true], ['1,200', 1200, '.', true], ['1.000,250', 1000.25, ',', true], ['12 500', 12500], ["12'500", 12500], ['0,500', 0.5], ['.5', 0.5], ['१८,०००', 18000], ['١٢٠', 120], ['120 kr', 120], ['120 zł', 120], ['12 د.إ', 12], [250, 250], ['0', 0]]) is(`amount ${text} (${point ?? '.'})`, B.amount(text, point, three), n);
for (const text of ['', 'abc', '12k', '1.2.3', '1,2,3', '-50', '−50', '12abc34', '1,234.567,8', '<b>5</b>', '1e9', null]) ok(`amount ${text} is refused`, Number.isNaN(B.amount(text)), B.amount(text));

// the proposal always adds up, has no negative amount, and keeps what the visitor has set
is('every category stands in one group', Object.values(B.GROUPS).flat().sort(), [...CATS].sort());
for (const [id, s] of Object.entries(B.SCENES)) for (const row of s.of) { is(`${id}: parts`, row.length, CATS.length); is(`${id}: parts add up`, row.reduce((a, x) => a + x, 0), 100); }
let sums = 0; for (const income of [1, 47, 650, 900, 1000, 1234.56, 2750, 18000, 18055, 25000, 32000, 50000, 100000, 3500000, 10000000]) for (const id of Object.keys(B.SCENES)) for (const place of [0, 0.4, 1]) { const p = B.propose(income, id, place), sum = Object.values(p).reduce((a, x) => a + x, 0); if (Math.abs(sum - income) > 0.005 || Object.values(p).some(x => x < 0 || !Number.isFinite(x)) || Object.keys(p).length !== 16) { sums++; console.log(income, id, sum); } }
is('proposals that do not add up', sums, 0);
{ const p = B.propose(25000, 'student', 0.3, { rent: 0, net: 299 }); is('own amounts stay', [p.rent, p.net], [0, 299]); near('and the rest still adds up', Object.values(p).reduce((a, x) => a + x, 0), 25000); is('more fixed than there is', B.propose(1000, 'student', 0, { rent: 1500 }).food, 0); }
{ const a = B.propose(18000, 'employee', B.room(18000, 19.95)), b = B.propose(50000, 'employee', B.room(50000, 19.95)); ok('50,000 is not 18,000 made larger', a.food / 18000 > b.food / 50000 && a.savings / 18000 < b.savings / 50000); is('round amounts', a.food % 100, 0); }
is('steps', [18000, 50000, 1000, 900, 250000, 60].map(B.step), [100, 500, 10, 5, 1000, 1]); near('room at 18,000 rupees', B.room(18000, 19.95), 0, 0.02); near('room at 50,000 rupees', B.room(50000, 19.95), 1, 0.01); is('room without a value', B.room(1000, undefined), 0.5); is('easy numbers', [1, 156, 0.94, 3.67, 16600].map(B.easy), [1000, 100000, 1000, 10000, 10000000]);

// months and bills
is('days', ['2026-02', '2028-02', '2026-12', '2027-04'].map(B.daysIn), [28, 29, 31, 30]); is('months over the year', [B.monthBy('2026-12', 1), B.monthBy('2026-01', -1), B.monthBy('2026-05', -17)], ['2027-01', '2025-12', '2024-12']);
const rent = { id: 'bill:r', name: 'Rent', day: 31, kind: 'out', sum: 6500, cat: 'rent' }, net = { id: 'bill:n', name: 'Net', day: 20, kind: 'out', sum: 300, cat: 'net', from: '2026-12-10' }, pay = { id: 'bill:s', name: 'Pay', day: 1, kind: 'in', sum: 25000 };
is('the 31st in short months', ['2027-02', '2026-11', '2026-12'].map(m => B.dueOn(rent, m)), ['2027-02-28', '2026-11-30', '2026-12-31']); is('not before it begins', B.dueOn(net, '2026-11'), null); is('not after it ends', B.dueOn({ ...net, until: '2026-12-15' }, '2026-12'), null);
is('next day of a bill', B.nextDue(net, '2026-12-17', []), { k: '2026-12-20', m: '2026-12', days: 3 }); is('late bill', B.nextDue(net, '2026-12-22', []).days, -2); is('paid, so next month', B.nextDue(net, '2026-12-17', [{ bill: 'bill:n', date: '2026-12-16' }]).k, '2027-01-20'); is('ended bill', B.nextDue({ ...net, until: '2026-11-01' }, '2026-12-17', []), null);

// the row of days
const E = [['2026-12-01', 'out', 'rent', 6500, { bill: 'bill:x' }], ['2026-12-05', 'out', 'food', 900], ['2026-12-10', 'out', 'fun', 600, { need: false }], ['2026-12-12', 'in', undefined, 2000], ['2026-12-15', 'out', 'savings', 1000], ['2026-11-20', 'out', 'food', 5000]].map(([date, kind, cat, sum, more]) => ({ id: `money:${date}`, date, kind, cat, sum, amount: sum, ...more }));
{ const r = B.run({ m: '2026-12', today: '2026-12-15', income: 18000, entries: E, bills: [rent, net] });
  is('day by day', [1, 5, 10, 12, 15].map(d => r.days[d - 1].left), [11500, 10600, 10000, 12000, 11000]); is('spent without savings', r.spent, 8000); near('pace without fixed payments', r.pace, 1500 / 15); is('open bills', r.open, 6800);
  near('guess after one day', r.days[15].guess, 10900); near('guess on the day of the bill', r.days[19].guess, 11000 - 5 * 100 - 300); near('end of the month', r.end, 11000 - 16 * 100 - 6800); is('days that have passed have no guess', r.days[14].guess, undefined); }
{ const late = { ...net, day: 12 }, r = B.run({ m: '2026-12', today: '2026-12-15', income: 18000, entries: E, bills: [late] }); ok('a late bill is told', r.days[11].bills[0].late); near('and counted from tomorrow on', r.days[15].guess, 11000 - 100 - 300); }
{ const r = B.run({ m: '2026-12', today: '2026-12-02', income: 18000, entries: E, bills: [] }); is('no pace after two days', [r.pace, r.end], [null, null]); }
{ const go = (from, today, more = []) => B.run({ m: '2026-12', today, income: 18000, entries: [...more, { id: 'money:l', date: from, cat: 'food', kind: 'out', sum: 400, amount: 400 }], bills: [] }).pace; is('no pace on the day of the first payment', go('2026-12-17', '2026-12-17'), null); is('pace counts from the first payment', go('2026-12-14', '2026-12-17'), 100); is('who noted last month counts from day 1', go('2026-12-14', '2026-12-16', [{ id: 'money:o', date: '2026-11-20', cat: 'food', kind: 'out', sum: 50, amount: 50 }]), 25); is('no payment, no pace', B.run({ m: '2026-12', today: '2026-12-17', income: 18000, entries: [], bills: [] }).pace, null); }
{ const r = B.run({ m: '2027-01', today: '2026-12-15', income: 18000, entries: E, bills: [rent] }); is('next month: only the bills', [r.now, r.left, r.end], [0, 18000, 11500]); }
{ const r = B.run({ m: '2026-11', today: '2026-12-15', income: 0, entries: E, bills: [] }); is('without an income only what was spent', [r.known, r.spent, r.now, r.end], [false, 5000, 30, null]); }
{ const got = { id: 'money:p', date: '2026-12-01', kind: 'in', fixed: true, sum: 18500 }, r = B.run({ m: '2026-12', today: '2026-12-31', income: 18000, entries: [got], bills: [] }); is('the salary counts once, more than planned on top', r.left, 18500); is('monthly income without a plan', B.run({ m: '2026-12', today: '2026-12-31', entries: [], bills: [pay] }).left, 25000); is('and not twice when it has come', B.run({ m: '2026-12', today: '2026-12-31', entries: [{ ...got, sum: 25000, bill: 'bill:s' }], bills: [pay] }).left, 25000); }
is('an entry without a rate is not counted', B.run({ m: '2026-12', today: '2026-12-31', income: 100, entries: [{ date: '2026-12-02', kind: 'out', sum: null, cat: 'food' }] }).left, 100);
is('28 days in February', B.run({ m: '2027-02', today: '2027-02-28', income: 100, entries: [] }).days.length, 28);

// report, warnings, savings
{ const r = B.report('2026-12', E, 18000); is('report', [r.income, r.spent, r.saved, r.left, r.need, r.wish, r.steady, r.loose], [20000, 8000, 1000, 11000, 7400, 600, 6500, 1500]); is('per category', r.by, { rent: 6500, food: 900, fun: 600, savings: 1000 }); is('empty month', B.report('2026-10', E).count, 0); }
is('warnings', [B.state(0, 100), B.state(79, 100), B.state(80, 100), B.state(100, 100), B.state(101, 100), B.state(5, 0), B.state(0, 0), B.state(50, 100, 50)], ['fine', 'fine', 'near', 'full', 'over', 'none', 'fine', 'near']);
is('per month', B.perMonth({ want: 12000, have: 0, due: '2027-06-30' }, '2026-12-30'), { months: 6, sum: 2000 }); is('no day, no sum', B.perMonth({ want: 100, have: 0 }, '2026-12-30'), null); is('reached', B.perMonth({ want: 100, have: 100, due: '2027-06-30' }, '2026-12-30'), null); is('the day has passed', B.perMonth({ want: 100, have: 0, due: '2026-06-30' }, '2026-12-30'), null);
is('needed costs from whole months', B.needCost([{ date: '2026-10-02', kind: 'out', cat: 'food', sum: 3000 }, { date: '2026-11-05', kind: 'out', cat: 'rent', sum: 5000 }, { date: '2026-11-06', kind: 'out', cat: 'fun', sum: 999 }], {}, '2026-12-15'), { sum: 4000, months: 2 });
is('a month that began late does not count', B.needCost([{ date: '2026-11-25', kind: 'out', cat: 'food', sum: 100 }], { rent: 5000, food: 4000, fun: 900 }, '2026-12-15'), { sum: 9000, months: 0 }); is('nothing known', B.needCost([], {}, '2026-12-15'), null);

// purchasing power
const table = JSON.parse(readFileSync(new URL('../../data/life/ppp.json', import.meta.url))), rates = JSON.parse(readFileSync(new URL('../../data/life/rates.json', import.meta.url))), IN = B.parity(table, 'IN', 'INR'), US = B.parity(table, 'US', 'USD');
ok('file with year, source and licence', table.year >= 2024 && /^https:\/\/data\.worldbank\.org/.test(table.link) && /CC BY/.test(table.licence) && Object.keys(table.of).length > 180); is('one dollar in the United States', US.v, 1); near('25,000 rupees', B.alike(25000, IN, US), 25000 / 19.9513, 0.1); is('Bulgaria counts in euro', B.parity(table, 'BG', 'BGN').cur, 'EUR'); is('no value', B.parity(table, 'AQ', 'USD'), null);
ok('prices of all countries fit their currency', Object.keys(table.of).every(id => { const p = B.parity(table, id, byId[id].cur?.[0]), level = p.v / rates.of[p.cur]; return level > 0.05 && level < 1.5; })); ok('names for all categories', CATS.every(c => CAT[c])); ok('all known countries', Object.keys(table.of).every(id => COUNTRIES.some(c => c.id === id)));
console.log(`${good} right, ${bad} wrong`); process.exit(bad ? 1 : 0);
