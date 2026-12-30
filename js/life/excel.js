// All entries as an Excel file: one sheet per subject, with a sum under the money. Numbers stay numbers.
import { toXlsx, blankSheet } from '../tools/xlsx.js';
import { save } from '../kit.js';
import * as store from './store.js';
import { t } from './words.js';
import { say } from './frame.js';
import { date } from './local.js';
import { key, length, plus } from './plan.js';
import { AREA, CAT, KIND, MOOD, MOVE, OCCASION, SLOT } from './names.js';

const letter = n => String.fromCharCode(65 + n), two = n => Math.round(n * 100) / 100;
// rows: lists of numbers and texts. sum: the column whose numbers are added up below
function sheet(name, wide, heads, rows, sum) {
  if (!rows.length) return null; const s = blankSheet(t(name).slice(0, 31).replace(/[\\/?*[\]:]/g, ' ')), v = {}; s.freeze = 1;
  const put = (r, c, x, look) => { if (x === undefined || x === null || x === '') return; const k = letter(c) + (r + 1), text = typeof x === 'number' ? x : String(x); s.cells[k] = typeof text === 'string' && text.startsWith('=') && !look?.sum ? ` ${text}` : String(text); v[k] = look?.sum ?? (typeof x === 'number' ? x : s.cells[k]); if (look?.b) s.fmt[k] = { b: 1 }; };
  heads.forEach((h, c) => { put(0, c, t(h), { b: 1 }); s.w[c] = wide[c] ?? 90; }); rows.forEach((r, i) => r.forEach((x, c) => put(i + 1, c, x)));
  if (sum !== undefined) { put(rows.length + 1, 0, t('Sum'), { b: 1 }); put(rows.length + 1, sum, `=SUM(${letter(sum)}2:${letter(sum)}${rows.length + 1})`, { b: 1, sum: two(rows.reduce((a, r) => a + (r[sum] || 0), 0)) }); }
  return { s, v };
}
export function book() {
  const days = store.list('day').map(d => [d.id.slice(4), d]).sort((a, b) => a[0].localeCompare(b[0])), names = new Map(store.list('task').map(x => [x.id, x.name])), wear = new Map(store.list('wear').map(x => [x.id, x.name]));
  const week = i => date(plus('2024-01-07', i), { weekday: 'short' }), hours = d => d.sleep?.bed && d.sleep.up ? two(length({ from: d.sleep.bed, to: d.sleep.up }) / 60) : undefined;
  return [
    sheet('Money', [100, 200, 160, 110, 70, 90, 140], ['Day', 'What for?', 'Category', 'Amount', 'Currency', 'Kind', 'Shop'], store.list('money').sort((a, b) => a.date.localeCompare(b.date)).map(m => [m.date, m.name, t(CAT[m.cat] ?? ''), m.kind === 'in' ? m.amount : -m.amount, m.cur, t(m.kind === 'in' ? 'Income' : 'Expense'), m.shop]), new Set(store.list('money').map(m => m.cur)).size < 2 ? 3 : undefined),
    sheet('Bills', [180, 110, 70, 160, 90], ['Name', 'Amount', 'Currency', 'Category', 'Day of the month'], store.list('bill').map(b => [b.name, b.amount, b.cur, t(CAT[b.cat] ?? ''), b.day])),
    sheet('Timetable', [180, 140, 70, 70, 200, 100, 180], ['Name', 'Kind', 'From', 'To', 'Days', 'Date', 'Place'], store.list('block').map(b => [b.name, t(KIND[b.kind] ?? ''), b.from, b.to, b.date ? '' : (b.days?.length ? b.days : [0, 1, 2, 3, 4, 5, 6]).map(week).join(', '), b.date, b.place])),
    sheet('Checklist', [100, 220, 90], ['Day', 'What?', 'Times'], days.flatMap(([k, d]) => Object.entries(d.done ?? {}).filter(([, n]) => n).map(([id, n]) => [k, names.get(id) ?? t('deleted entry'), n]))),
    sheet('Sleep and mood', [100, 70, 70, 80, 90, 90, 260, 260], ['Day', 'To bed', 'Got up', 'Hours', 'Rested, 1 to 5', 'Water in ml', 'How I felt', 'Good things'], days.filter(([, d]) => d.sleep || d.mood || d.good || d.water).map(([k, d]) => [k, d.sleep?.bed, d.sleep?.up, hours(d), d.sleep?.rest, d.water, (d.mood ?? []).map(m => [`${m.at} ${t(MOOD[m.level - 1])}`, ...(m.words ?? []).map(w => t(w)), m.note].filter(Boolean).join(', ')).join('; '), (d.good ?? []).join('; ')])),
    sheet('Meals', [100, 70, 130, 260], ['Day', 'Time', 'Meal', 'What?'], days.flatMap(([k, d]) => (d.eat ?? []).map(e => [k, e.at, t(SLOT[e.slot] ?? ''), [e.name, ...(e.food ?? []).map(f => `${f.id} ${f.g} g`)].filter(Boolean).join(', ')]))),
    sheet('Exercise', [100, 70, 140, 90, 90], ['Day', 'Time', 'Kind', 'Minutes', 'Kilometres'], days.flatMap(([k, d]) => (d.move ?? []).map(m => [k, m.at, t(MOVE[m.kind] ?? m.kind), m.min, m.km])), 3),
    sheet('Goals', [220, 110, 110, 90, 100, 100], ['Goal', 'Wanted', 'Reached', 'Unit', 'Until', 'Done on'], store.list('goal').map(g => [g.name, g.want, g.have, g.cur ?? g.unit, g.due, g.done])),
    sheet('Clothes', [180, 120, 180, 100, 70, 100, 90], ['Name', 'Kind', 'For', 'Price', 'Currency', 'Bought', 'Times worn'], store.list('wear').map(w => [w.name, t(w.kind), (w.fits ?? []).map(o => t(OCCASION[o])).join(', '), w.price, w.cur, w.bought, w.worn?.length ?? 0])),
    sheet('Outfits', [180, 320, 120], ['Name', 'Clothes', 'For'], store.list('outfit').map(o => [o.name, (o.parts ?? []).map(p => wear.get(p) ?? p).join(', '), t(OCCASION[o.fits] ?? '')])),
    sheet('Meal plans', [180, 130, 320, 80], ['Name', 'Meal', 'Food', 'Persons'], store.list('meal').map(m => [m.name, t(SLOT[m.slot] ?? ''), (m.food ?? []).map(f => `${f.id} ${f.g} g`).join(', '), m.serves])),
    sheet('Own prices', [160, 80, 110, 70, 80, 110], ['Food', 'Country', 'Amount', 'Currency', 'For', 'Day'], store.list('price').map(p => { const [, land, id] = p.id.split(':'); return [id, land, p.amount, p.cur, p.per, p.date]; })),
  ].filter(Boolean);
}
export async function excel() {
  const all = book(); if (!all.length) { say(t('There are no entries yet.')); return null; }
  const file = toXlsx(all.map(x => x.s), all.map(x => x.v)); save(`my-life-${key()}.xlsx`, file, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); say(t('The Excel file is in your downloads. Anybody who has the file can read it.')); return file;
}
