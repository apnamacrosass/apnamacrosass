// The money of a month as plain calculation: reading an amount, the proposal, the row of days, bills, goals, the report and the
// purchasing power. No page and no storage. Entries come in with sum: the amount in the currency that is shown (null without a rate).
import { CATS } from '../types.js';
import { between } from '../plan.js';
import { w } from '../words.js';

export const GROUPS = { need: ['rent', 'power', 'food', 'transport', 'hygiene', 'health', 'net', 'learning'], wish: ['skin', 'clothes', 'shoes', 'sport', 'fun', 'other'], later: ['emergency', 'savings'] };
const LATER = GROUPS.later, MONTHLY = ['rent', 'power', 'net', 'learning', ...LATER]; // MONTHLY: usually paid once a month
const add = (list, of = x => x) => list.reduce((a, x) => a + (of(x) ?? 0), 0), cent = n => Math.round(n * 100) / 100;
export const isSaved = x => LATER.includes(x.cat), isNeeded = x => x.need ?? [...GROUPS.need, ...LATER].includes(x.cat), isSteady = x => x.fixed ?? (Boolean(x.bill) || MONTHLY.includes(x.cat));

export const daysIn = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
export const dayOf = (m, n) => `${m}-${String(n).padStart(2, '0')}`;
export const monthBy = (m, n) => { const x = +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1 + n; return `${Math.floor(x / 12)}-${String(x % 12 + 1).padStart(2, '0')}`; };

// Reads an amount as people write it: 18,000 or 1,20,000 or 120,50 or 1.234,50 or Rs. 500/- or १८०००. 1.200 and 1,200 are both 1200;
// only a currency with three decimals (three: true, for example the dinar of Kuwait) reads the mark before its decimals (point) as such.
// What is not clearly a number gives NaN.
const ZERO = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xf20, 0x1040, 0x17e0, 0xff10];
export function amount(text, point = '.', three = false) {
  if (typeof text === 'number') return text;
  const s = String(text ?? '').replace(/\p{Nd}/gu, c => { const n = c.codePointAt(0), z = ZERO.find(x => n >= x && n < x + 10); return z === undefined ? c : String(n - z); }).replace(/[\s'’٬_]/g, '').replace(/٫/g, '.');
  if (/^\p{Sc}?[.,]\d+$/u.test(s)) return Number(`0.${s.replace(/\D/g, '')}`);
  const m = s.match(/^(\D*?)(\d(?:[\d.,]*\d)?)(\D*)$/), mark = /^(?:[\p{L}.]{0,5}\p{Sc}|\p{L}[\p{L}.]{1,4})?(?:\/-)?$/u; if (!m || !mark.test(m[1]) || !mark.test(m[3])) return NaN; // a sign of the currency may stand before or after it
  const body = m[2], marks = body.replace(/\d/g, ''), end = marks.at(-1);
  if (!marks) return Number(body);
  if (new Set(marks).size > 1) return marks.indexOf(end) === marks.length - 1 ? Number(body.replaceAll(end === '.' ? ',' : '.', '').replace(end, '.')) : NaN;
  if (marks.length > 1) return /^\d{1,3}(?:[.,]\d{2,3})*[.,]\d{3}$/.test(body) ? Number(body.replace(/[.,]/g, '')) : NaN;
  const [a, b] = body.split(end); return b.length === 3 && a.length < 4 && Number(a) > 0 && !(three && end === point) ? Number(a + b) : Number(`${a || 0}.${b}`);
}

// ---- the proposal ----
// Beginnings for seven kinds of life, in parts of 100 and in the order of CATS: rent, power, food, transport, hygiene, skin, clothes, shoes,
// learning, net, health, sport, fun, emergency, savings, other. The first row is for an income that is just enough, the second for one with
// more room; in between the values glide. These numbers are an estimate of this website (December 2026), no statistic and no rule. For
// comparison, households in Indian cities spent 39.68 % on food, 8.46 % on transport and 6.58 % on rent (survey 2023-24, all families).
export const SCENES = {
  student: { name: w('Student'), of: [[30, 3, 28, 5, 2, 1, 3, 1, 10, 2, 2, 1, 3, 4, 3, 2], [26, 3, 20, 5, 2, 2, 4, 2, 13, 2, 3, 2, 4, 5, 5, 2]] },
  studentjob: { name: w('Student with part-time work'), of: [[28, 3, 27, 8, 2, 1, 3, 2, 9, 2, 2, 1, 3, 4, 3, 2], [25, 3, 20, 7, 2, 2, 4, 2, 11, 2, 3, 2, 4, 5, 6, 2]] },
  employee: { name: w('Full-time employee'), of: [[28, 5, 27, 9, 2, 1, 3, 2, 2, 3, 4, 1, 3, 5, 3, 2], [25, 4, 19, 8, 2, 2, 4, 2, 3, 2, 4, 2, 5, 6, 10, 2]] },
  professional: { name: w('Professional'), of: [[28, 5, 25, 8, 2, 2, 4, 2, 3, 3, 4, 1, 3, 5, 3, 2], [25, 4, 17, 7, 2, 2, 5, 2, 5, 2, 4, 2, 5, 6, 10, 2]] },
  independent: { name: w('Independent worker'), of: [[27, 5, 26, 6, 2, 1, 2, 1, 3, 4, 4, 1, 2, 10, 4, 2], [23, 4, 18, 5, 2, 1, 3, 1, 4, 3, 4, 2, 4, 14, 10, 2]] },
  athlete: { name: w('Athlete'), of: [[25, 4, 33, 6, 2, 1, 2, 4, 2, 2, 4, 6, 1, 4, 2, 2], [23, 3, 26, 6, 2, 1, 3, 4, 3, 2, 5, 8, 3, 5, 4, 2]] },
  household: { name: w('Household'), of: [[24, 6, 36, 5, 3, 1, 3, 1, 5, 2, 4, 1, 1, 4, 2, 2], [22, 5, 28, 6, 3, 1, 4, 1, 7, 2, 5, 1, 3, 5, 5, 2]] },
};
// Where an income stands between the two rows: 900 to 2,500 dollars of purchasing power a month, that is about 18,000 to 50,000 rupees in India
export const room = (income, ppp) => ppp > 0 && income > 0 ? Math.min(1, Math.max(0, Math.log(income / ppp / 900) / Math.log(2500 / 900))) : 0.5;
// A round number of about one percent
export const step = n => { const p = 10 ** Math.floor(Math.log10(Math.max(n, 100) / 100)); return n / 100 >= 5 * p ? 5 * p : p; };
// Amounts that add up to the income exactly. keep: amounts that the visitor has set; they stay, and the others share what is left.
export function propose(income, scene, place = 0.5, keep = {}) {
  const [a, b] = SCENES[scene].of, unit = step(income), out = {}, free = CATS.filter(c => !(c in keep)), rest = cent(income - add(Object.values(keep))); for (const c of CATS) out[c] = keep[c] ?? 0;
  if (rest <= 0 || !free.length) return out;
  const weight = Object.fromEntries(free.map(c => { const i = CATS.indexOf(c); return [c, a[i] + (b[i] - a[i]) * place]; })), all = add(Object.values(weight)) || 1, units = Math.floor(rest / unit + 1e-9), raw = free.map(c => ({ c, x: weight[c] / all * units }));
  let left = units; for (const r of raw) { out[r.c] = Math.floor(r.x + 1e-9) * unit; left -= Math.floor(r.x + 1e-9); }
  for (const r of raw.sort((x, y) => (y.x % 1) - (x.x % 1)).slice(0, left)) out[r.c] += unit;
  const small = cent(rest - units * unit), last = free.includes('savings') ? 'savings' : free[0]; out[last] = cent(out[last] + small); return out;
}
// An income with easy digits for the example of a currency, near 1,000 US dollars. It says nothing about wages.
export const easy = rate => 10 ** Math.round(Math.log10(1000 * (rate > 0 ? rate : 1)));

// ---- bills ----
export const dueOn = (b, m) => { const k = dayOf(m, Math.min(b.day ?? 1, daysIn(m))); return b.from && k < b.from || b.until && k > b.until ? null : k; };
export const paidIn = (b, m, entries) => entries.find(x => x.bill === b.id && x.date.slice(0, 7) === m);
// The next day on which the bill is open: late ones of this month, too
export function nextDue(b, today, entries) {
  for (let i = 0, m = today.slice(0, 7); i < 13; i++, m = monthBy(m, 1)) { const k = dueOn(b, m); if (b.until && dayOf(m, 1) > b.until) return null; if (k && !paidIn(b, m, entries)) return { k, m, days: between(today, k) }; }
  return null;
}

// ---- the row of days ----
// base: the income of the plan, or of the monthly income entries. An income marked as fixed belongs to it; any other one comes on top.
export function run({ m, today, income = 0, entries, bills = [] }) {
  const n = daysIn(m), here = entries.filter(x => x.date.slice(0, 7) === m && x.sum !== null).sort((a, b) => a.date.localeCompare(b.date)), now = today.slice(0, 7) === m ? +today.slice(8) : today.slice(0, 7) > m ? n : 0;
  const days = Array.from({ length: n }, (_, i) => ({ n: i + 1, k: dayOf(m, i + 1), list: [], bills: [], got: 0, out: 0 })), hang = bills.map(b => ({ b, k: dueOn(b, m) })).filter(x => x.k), base = income > 0 ? income : add(hang.filter(x => x.b.kind === 'in'), x => x.b.sum); let regular = 0;
  for (const { b, k } of hang) { const paid = paidIn(b, m, entries); days[+k.slice(8) - 1].bills.push({ ...b, k, paid, late: !paid && k < today }); }
  for (const x of here) { const d = days[+x.date.slice(8) - 1]; d.list.push(x); if (x.kind !== 'in') d.out += x.sum; else if (x.fixed) { d.got += Math.max(0, regular + x.sum - base) - Math.max(0, regular - base); regular += x.sum; } else d.got += x.sum; }
  let left = base, spent = 0; for (const d of days) { left += d.got - d.out; spent += add(d.list, x => x.kind !== 'in' && !isSaved(x) ? x.sum : 0); d.left = cent(left); d.spent = cent(spent); }
  const known = base > 0 || here.some(x => x.kind === 'in'), edge = now ? dayOf(m, now) : '', open = days.flatMap(d => d.bills).filter(b => !b.paid && b.kind !== 'in'), due = open.filter(b => b.k <= edge), loose = entries.filter(x => x.kind !== 'in' && x.date <= edge && !isSteady(x)), first = loose.map(x => x.date).sort()[0];
  // The pace counts from the first payment ever noted: who begins on the 17th has not lived 16 days for free. It needs three days.
  const lived = !first ? 0 : first >= dayOf(m, 1) ? now - +first.slice(8) + 1 : now, pace = lived > 2 ? add(loose.filter(x => x.date >= dayOf(m, 1)), x => x.sum) / lived : null;
  if (known && now < n && (pace !== null || !now)) { let at = now ? days[now - 1].left : base; days.slice(now).forEach((d, i) => { at += d.got - d.out - (pace ?? 0) - add(d.bills.filter(b => open.includes(b)), b => b.sum) - (i ? 0 : add(due, b => b.sum)); d.guess = cent(at); }); }
  return { m, n, now, base, known, days, pace, open: add(open, b => b.sum), left: now ? days[now - 1].left : base, spent: now ? days[now - 1].spent : 0, end: days.at(-1).guess ?? null };
}

// ---- the report ----
export function report(m, entries, base = 0) {
  const here = entries.filter(x => x.date.slice(0, 7) === m && x.sum !== null), out = here.filter(x => x.kind !== 'in'), got = here.filter(x => x.kind === 'in'), used = out.filter(x => !isSaved(x)), by = {}; for (const x of out) by[x.cat ?? 'other'] = cent((by[x.cat ?? 'other'] ?? 0) + x.sum);
  const income = cent(Math.max(base, add(got.filter(x => x.fixed), x => x.sum)) + add(got.filter(x => !x.fixed), x => x.sum)), spent = cent(add(used, x => x.sum)), saved = cent(add(out.filter(isSaved), x => x.sum)), need = cent(add(used.filter(isNeeded), x => x.sum)), steady = cent(add(used.filter(isSteady), x => x.sum));
  return { m, count: here.length, noted: got.length > 0, income, spent, saved, left: cent(income - spent - saved), need, wish: cent(spent - need), steady, loose: cent(spent - steady), by };
}
// How an amount of the plan stands: fine, near (the chosen percent is reached), full, over
export const state = (used, limit, warn = 80) => !(limit > 0) ? used > 0 ? 'none' : 'fine' : used > limit ? 'over' : used === limit ? 'full' : used / limit * 100 >= warn ? 'near' : 'fine';

// ---- savings ----
export const perMonth = (g, today) => { const left = Math.max(0, (g.want ?? 0) - (g.have ?? 0)); if (!g.due || g.due < today || !left) return null; const months = Math.max(1, Math.ceil(between(today, g.due) / 30.4375)); return { months, sum: left / months }; };
// The needed costs of a month: the average of up to three whole months, or the needed amounts of the plan
export function needCost(entries, limits, today) {
  const out = entries.filter(x => x.kind !== 'in' && x.sum !== null), first = out.reduce((a, x) => x.date < a ? x.date : a, '9999'), whole = [1, 2, 3].map(i => monthBy(today.slice(0, 7), -i)).filter(m => (m > first.slice(0, 7) || m === first.slice(0, 7) && +first.slice(8) <= 5) && out.some(x => x.date.startsWith(m)));
  if (whole.length) return { sum: add(whole, m => report(m, out).need) / whole.length, months: whole.length };
  const plan = add(GROUPS.need, c => limits?.[c]); return plan ? { sum: plan, months: 0 } : null;
}

// ---- other countries ----
// The entry of a country in data/life/ppp.json: a number, or [value, year, currency] when year or currency differ from the rest
export const parity = (table, id, own) => { const x = table?.of?.[id]; return x === undefined ? null : Array.isArray(x) ? { v: x[0], year: x[1], cur: x[2] ?? own } : { v: x, year: table.year, cur: own }; };
export const alike = (sum, from, to) => sum / from.v * to.v;
