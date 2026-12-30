// The timetable as plain calculation: which blocks and tasks belong to a day, what overlaps, what stays free. No page, no storage.
export const DAY = 1440;
export const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
export const clock = m => { const x = ((Math.round(m) % DAY) + DAY) % DAY; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export const key = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8)) / 864e5; // whole days, free of summer time
export const plus = (k, n) => new Date((utc(k) + n) * 864e5).toISOString().slice(0, 10);
export const between = (a, b) => utc(b) - utc(a);
export const weekday = k => (utc(k) + 4) % 7; // 0 is Sunday
export const length = b => { const n = mins(b.to) - mins(b.from); return n > 0 ? n : n + DAY; };
export const weekOf = (k, first = 1) => { const s = plus(k, -((weekday(k) - first + 7) % 7)); return Array.from({ length: 7 }, (_, i) => plus(s, i)); };
export function monthOf(k, first = 1) { const s = `${k.slice(0, 7)}-01`, from = weekOf(s, first)[0], days = []; for (let d = from; d.slice(0, 7) <= k.slice(0, 7) || days.length % 7; d = plus(d, 1)) days.push(d); return days; }

// Does a block begin on this day?
export function begins(b, k) {
  if (b.skip?.includes(k)) return false; if (b.date) return b.date === k;
  if (b.start && k < b.start || b.end && k > b.end) return false;
  if (b.days?.length && !b.days.includes(weekday(k))) return false;
  if (b.every > 1) { const a = b.start ?? '2024-01-01'; return Math.floor(between(weekOf(a)[0], k) / 7) % b.every === 0; }
  return true;
}
// All pieces of one day, sorted. A block that passes midnight gives one piece today and its rest tomorrow (tail).
export function pieces(blocks, k) {
  const out = [], before = plus(k, -1);
  for (const b of blocks) {
    const a = mins(b.from), n = length(b), over = a + n - DAY;
    if (begins(b, k)) out.push({ block: b, id: b.id, name: b.name, kind: b.kind, a, b: Math.min(DAY, a + n), over: over > 0 });
    if (over > 0 && begins(b, before)) out.push({ block: b, id: b.id, name: b.name, kind: b.kind, a: 0, b: over, tail: true });
  }
  return out.sort((x, y) => x.a - y.a || y.b - x.b);
}
// Pairs that need the same minutes. The way to a block and back counts, too.
export function clashes(list) {
  const wide = list.map(p => ({ p, a: p.a - (p.tail ? 0 : p.block?.way ?? 0), b: p.b + (p.over ? 0 : p.block?.way ?? 0) })), out = [];
  for (let i = 0; i < wide.length; i++) for (let j = i + 1; j < wide.length; j++) if (wide[i].a < wide[j].b && wide[j].a < wide[i].b) out.push([wide[i].p, wide[j].p]);
  return out;
}
export function gaps(list, from = 0, to = DAY, least = 15) {
  const out = []; let at = from;
  for (const p of [...list].sort((x, y) => x.a - y.a)) { const a = p.a - (p.tail ? 0 : p.block?.way ?? 0); if (a - at >= least) out.push([at, Math.min(a, to)]); at = Math.max(at, p.b + (p.over ? 0 : p.block?.way ?? 0)); if (at >= to) return out; }
  if (to - at >= least) out.push([at, to]); return out;
}
// Minutes per kind on one day (sleep of the night before counts to the day of getting up)
export function sums(list) { const s = {}; for (const p of list) s[p.kind] = (s[p.kind] ?? 0) + p.b - p.a; return s; }

// Is a task due on this day, and how often is it done?
export function due(task, k) {
  if (task.off || task.from && k < task.from) return false;
  if (task.days?.length) return task.days.includes(weekday(k));
  return (task.every ?? 1) === 1 || between(task.from ?? '2024-01-01', k) % task.every === 0;
}
const SLOT = { morning: 0, day: 1, any: 2, evening: 3 };
export const tasksOn = (tasks, k, done = {}) => tasks.filter(t => due(t, k)).map(t => ({ task: t, need: t.times ?? 1, done: done[t.id] ?? 0 })).sort((a, b) => SLOT[a.task.slot ?? 'any'] - SLOT[b.task.slot ?? 'any'] || (a.task.at ?? '').localeCompare(b.task.at ?? ''));

// Sleep that health bodies name per age (American Academy of Sleep Medicine 2016 for children and teenagers, AASM and Sleep
// Research Society 2015 for adults: 7 or more; the National Sleep Foundation names 7 to 8 from 65 years on). Hours.
export const SLEEP = { child: [9, 12], teen: [8, 10], adult: [7, 9], older: [7, 8] };

// Height of the sun over the horizon in degrees, good to about half a degree. minute: minutes of the local clock, zone: minutes east of UTC.
export function sun(k, minute, lat, lon, zone = -new Date(`${k}T12:00`).getTimezoneOffset()) {
  const r = Math.PI / 180, n = utc(k) - 10957.5 + (minute - zone) / DAY, L = (280.46 + 0.9856474 * n) * r, g = (357.528 + 0.9856003 * n) * r, e = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, tilt = 23.439 * r;
  const decl = Math.asin(Math.sin(tilt) * Math.sin(e)), ra = Math.atan2(Math.cos(tilt) * Math.sin(e), Math.cos(e)), star = (280.46062 + 360.98564737 * n + lon) * r;
  return Math.asin(Math.sin(lat * r) * Math.sin(decl) + Math.cos(lat * r) * Math.cos(decl) * Math.cos(star - ra)) / r;
}
