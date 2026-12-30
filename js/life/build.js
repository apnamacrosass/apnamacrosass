// Makes a proposal for a week from a few answers. First come sleep and the fixed times with the way there, then care and meals, then
// exercise, study and flexible work in the free gaps, with breaks. Free time stays free on purpose. No page, no storage.
import { DAY, SLEEP, clock, mins } from './plan.js';
const ALL = [1, 2, 3, 4, 5, 6, 0], WORK = [1, 2, 3, 4, 5];

// Ten beginnings. They are only examples; the visitor changes every number. fixed: name, kind, from, to, days, way in minutes.
export const PROFILES = {
  student: { name: 'Full-time student', fixed: [['College', 'school', '09:00', '15:00', WORK, 30]], study: 14, move: 4, minutes: 40 },
  part: { name: 'Part-time student', fixed: [['Classes', 'school', '10:00', '13:00', [1, 3, 5], 30]], study: 8, move: 4, minutes: 40 },
  both: { name: 'Student with a job', fixed: [['College', 'school', '08:30', '13:00', WORK, 30], ['Work', 'work', '15:00', '19:00', [1, 2, 4, 5], 20]], study: 8, move: 3, minutes: 30 },
  employee: { name: 'Full-time employee', fixed: [['Work', 'work', '09:00', '17:30', WORK, 45]], study: 2, move: 4, minutes: 40 },
  pro: { name: 'Professional', fixed: [['Work', 'work', '09:00', '18:00', WORK, 40]], study: 4, move: 3, minutes: 45 },
  athlete: { name: 'Athlete', fixed: [['Morning training', 'move', '07:30', '09:30', [1, 2, 3, 4, 5, 6], 15], ['Afternoon training', 'move', '16:30', '18:00', [1, 2, 4, 5], 15]], study: 3, move: 0, minutes: 0 },
  young: { name: 'Student and athlete', fixed: [['School', 'school', '08:00', '14:00', WORK, 30], ['Training', 'move', '16:00', '18:00', [1, 2, 4, 5], 20]], study: 9, move: 1, minutes: 60 },
  free: { name: 'Freelancer', fixed: [], work: 32, study: 3, move: 4, minutes: 40 },
  general: { name: 'General lifestyle', fixed: [], home: 7, study: 2, move: 5, minutes: 40 },
  custom: { name: 'My own', fixed: [], study: 0, move: 0, minutes: 0 },
};
// The middle of the hours that health bodies name for the age
export const wanted = age => { const [a, b] = SLEEP[age] ?? SLEEP.adult; return age === 'adult' || !age ? 8 : (a + b) / 2; };

const FILL = { child: 25, teen: 40 }; // minutes of study before a break
export function propose({ age = 'adult', up = '06:30', hours = wanted(age), fixed = [], study = 0, work = 0, home = 0, move = 0, minutes = 40, best = 'evening', names = {} }) {
  const say = k => names[k] ?? k, rise = mins(up), bed = (rise - Math.round(hours * 60) + DAY) % DAY, late = bed < rise ? DAY + bed : bed; // late: bedtime counted from this morning
  const week = Object.fromEntries(ALL.map(d => [d, []])), notes = [];
  const busy = (d, a, b) => week[d].some(x => x.a - (x.way ?? 0) < b && x.b + (x.way ?? 0) > a), add = (d, name, kind, a, b, more = {}) => { week[d].push({ name, kind, a, b, ...more }); return true; };
  for (const f of fixed) { const a = mins(f.from), n = (mins(f.to) - a + DAY) % DAY || DAY; const at = a < rise - 240 ? a + DAY : a; // after midnight belongs to the night before
    if (at - (f.way || 0) < rise + 20) notes.push({ early: f.name, up: clock(at - (f.way || 0) - 45) }); if (at + n + (f.way || 0) > late - 15) notes.push({ late: f.name });
    for (const d of f.days?.length ? f.days : ALL) add(d, f.name, f.kind, at, at + n, { way: f.way || 0, own: true }); }
  // the nearest free place for something of n minutes around a wished time
  const near = (d, wish, n, from = rise, to = late) => { for (let s = 0; s <= 240; s += 5) for (const a of [wish + s, wish - s]) if (a >= from && a + n <= to && !busy(d, a, a + n)) return a; return null; };
  const holes = (d, from, to) => { const list = week[d].map(x => [x.a - (x.way ?? 0), x.b + (x.way ?? 0)]).sort((x, y) => x[0] - y[0]), out = []; let at = from; for (const [a, b] of list) { if (a > at) out.push([at, Math.min(a, to)]); at = Math.max(at, b); if (at >= to) return out; } if (to > at) out.push([at, to]); return out; };
  for (const d of ALL) {
    const early = Math.min(...week[d].map(x => x.a - (x.way ?? 0)), DAY), care = early - rise < 60 ? 15 : 30, eat = early - rise < 60 ? 15 : 25;
    if (!busy(d, rise + 5, rise + 5 + care)) add(d, say('Morning care'), 'care', rise + 5, rise + 5 + care);
    for (const [name, wish, n] of [['Breakfast', rise + 10 + care, eat], ['Lunch', Math.max(rise + 270, 780), 35], ['Dinner', Math.min(late - 165, Math.max(rise + 660, 1170)), 40]]) { const a = near(d, wish, n); if (a !== null) add(d, say(name), 'food', a, a + n); else notes.push({ day: d, what: name }); }
    if (!busy(d, late - 25, late - 5)) add(d, say('Evening care'), 'care', late - 25, late - 5);
  }
  // spreads minutes of a week over the days with the most room; never more than `most` a day, and an hour of the evening stays free
  function spread(name, kind, total, piece, most, wish, pause) {
    let left = total; const had = {}; for (let round = 0; left >= 15 && round < 60; round++) {
      let best2 = null; for (const d of ALL) { if ((had[d] ?? 0) + Math.min(piece, left) > most) continue; for (const [a, b] of holes(d, rise + 45, late - 85)) { const n = Math.min(piece, left), room = b - a - pause; if (room < n) continue; const s = wish === null ? a : Math.min(Math.max(a, wish), b - n), cost = Math.abs(s - (wish ?? s)) + (had[d] ?? 0) * 3 + ([0, 6].includes(d) && kind !== 'move' ? 120 : 0); if (!best2 || cost < best2.cost) best2 = { d, s, n, cost }; } }
      if (!best2) break; add(best2.d, name, kind, best2.s, best2.s + best2.n, { flex: true, way: 0, rest: pause }); if (pause) week[best2.d].push({ a: best2.s + best2.n, b: best2.s + best2.n + pause, gap: true }); had[best2.d] = (had[best2.d] ?? 0) + best2.n; left -= best2.n;
    }
    if (left >= 15) notes.push({ what: name, left });
  }
  const mark = best === 'morning' ? rise + 75 : best === 'day' ? 14 * 60 : late - 300;
  if (move && minutes) spread(say('Exercise'), 'move', move * minutes, minutes, minutes, best === 'evening' ? 1080 : mark, 0);
  if (work) spread(say('Work'), 'work', work * 60, 90, 420, rise + 120, 10);
  if (study) spread(say('Study'), 'study', study * 60, FILL[age] ?? 50, age === 'child' ? 90 : 240, mark, 10);
  if (home) spread(say('Home'), 'rest', home * 60, 60, 120, 660, 0);
  // equal pieces on several days become one block with several days
  const out = new Map(); for (const d of ALL) for (const x of week[d]) if (!x.gap) { const k = [x.name, x.kind, x.a % DAY, x.b % DAY, x.way ?? 0, x.flex ? 1 : 0].join('|'); if (!out.has(k)) out.set(k, { name: x.name, kind: x.kind, from: clock(x.a), to: clock(x.b), way: x.way || undefined, flex: x.flex || undefined, days: [] }); out.get(k).days.push(x.a >= DAY ? (d + 1) % 7 : d); }
  const list = [{ name: say('Sleep'), kind: 'sleep', from: clock(bed), to: up, days: undefined }, ...out.values()].map(b => ({ ...b, days: b.days?.length === 7 ? undefined : b.days?.sort() }));
  return { blocks: list, notes };
}
