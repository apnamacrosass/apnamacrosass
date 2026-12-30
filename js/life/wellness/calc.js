// Pure calculations of the page "Sleep and calm": one breath, the nights, the timer, and what the check-ins say when they are counted.
// Nothing here touches the page or the store, so tools/life/test-wellness.mjs can check every rule.
import { DAY, clock, mins } from '../plan.js';

const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

// ---- the breath: a list of parts, each with its kind and its seconds; "full" waits with air, "empty" waits without
export const RHYTHMS = { long: [['in', 4], ['out', 6]], even: [['in', 5], ['out', 5]], box: [['in', 4], ['full', 4], ['out', 4], ['empty', 4]] };
export const breath = id => RHYTHMS[id].reduce((s, [, n]) => s + n, 0);
export const breaths = (id, minutes) => Math.max(1, Math.round(minutes * 60 / breath(id)));
const soft = x => (1 - Math.cos(Math.PI * x)) / 2;
// Where the breath stands after so many seconds: part, count from 1, second of the whole breath, place on the ring (0 to 1) and air (0 to 1)
export function moment(id, sec) {
  const whole = breath(id), parts = RHYTHMS[id], turn = Math.floor(sec / whole); let s = sec - turn * whole, before = 0, i = 0;
  while (i < parts.length - 1 && s >= parts[i][1]) { s -= parts[i][1]; before += parts[i][1]; i++; }
  const [kind, n] = parts[i], x = Math.min(1, s / n);
  return { turn, part: i, kind, count: Math.min(n, Math.floor(s) + 1), second: Math.min(whole - 1, before + Math.floor(s)), at: (before + s) / whole, air: kind === 'in' ? soft(x) : kind === 'out' ? 1 - soft(x) : kind === 'full' ? 1 : 0 };
}

// ---- the nights: { bed: 'HH:MM', up: 'HH:MM' }
export const asleep = s => s?.bed && s.up ? (mins(s.up) - mins(s.bed) + DAY) % DAY || null : null;
export const off = (a, b) => (((a - b) % DAY) + DAY * 1.5) % DAY - DAY / 2; // how many minutes a comes after b on the clock, from -720 to 719
// The middle of several times of the clock: 23:30 and 00:30 have their middle at 00:00, not at noon
export function centre(list) { let x = 0, y = 0; for (const m of list) { const r = m / DAY * 2 * Math.PI; x += Math.cos(r); y += Math.sin(r); } return ((Math.atan2(y, x) / (2 * Math.PI) * DAY) + DAY) % DAY; }
export function pattern(list) {
  const ok = list.filter(asleep); if (!ok.length) return null;
  const beds = ok.map(s => mins(s.bed)), ups = ok.map(s => mins(s.up)), bed = centre(beds), up = centre(ups);
  return { n: ok.length, mean: mean(ok.map(asleep)), bed, up, bedOff: mean(beds.map(m => Math.abs(off(m, bed)))), upOff: mean(ups.map(m => Math.abs(off(m, up)))) };
}
// The time line below the nights: it starts and ends at even hours and has room for every night, also for people who sleep by day
export function axis(list) {
  const ok = list.filter(asleep); if (!ok.length) ok.push({ bed: '23:00', up: '07:00' });
  const c = centre(ok.map(s => mins(s.bed) + asleep(s) / 2)), a = ok.map(s => off(mins(s.bed), c)), b = ok.map((s, i) => a[i] + asleep(s));
  let lo = Math.floor((c + Math.min(...a) - 15) / 120) * 120, hi = Math.ceil((c + Math.max(...b) + 15) / 120) * 120; while (hi - lo < 600) { hi += 120; if (hi - lo < 600) lo -= 120; }
  const each = hi - lo > 960 ? 240 : 120;
  return { lo, hi, at: hm => (c + off(mins(hm), c) - lo) / (hi - lo), size: min => min / (hi - lo), hours: Array.from({ length: Math.floor((hi - lo) / each) + 1 }, (_, i) => ({ at: i * each / (hi - lo), time: clock(lo + i * each) })) };
}
export const before = (bed, minutes) => clock(mins(bed) - minutes);
// New sleep times for some evenings: the other sleep entries give these evenings up. Returns what must change: { keep: [[block, days]], drop: [block] }
export function hand(others, days) {
  const keep = [], drop = []; for (const b of others) { const now = b.days?.length ? b.days : [0, 1, 2, 3, 4, 5, 6], left = now.filter(d => !days.includes(d)); if (!left.length) drop.push(b); else if (left.length !== now.length) keep.push([b, left]); }
  return { keep, drop };
}

// ---- the timer: work and breaks one after the other, in minutes from the start; no break after the last round
export function tape(work, rest, rounds) { const out = []; let a = 0; for (let i = 1; i <= rounds; i++) { out.push({ kind: 'work', round: i, a, b: a + work }); a += work; if (i < rounds) { out.push({ kind: 'rest', round: i, a, b: a + rest }); a += rest; } } return out; }
export const part = (list, minute) => list.findIndex(p => minute < p.b); // -1 when all is done

// ---- the check-ins: only counted, never judged
export const level = d => d?.mood?.length ? mean(d.mood.map(m => m.level)) : null;
// Several heavy days: on three or more of these days somebody chose "very low", and the rest of that day was not much lighter
export const heavy = days => days.filter(d => d?.mood?.some(m => m.level === 1) && level(d) <= 2).length >= 3;
const said = d => new Set((d?.mood ?? []).flatMap(m => m.words ?? []));
export function words(days) { const n = new Map(); for (const d of days) for (const x of said(d)) n.set(x, (n.get(x) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); }
// Short nights beside longer ones: the word whose share differs most. Only with three days or more on both sides and a clear difference.
export function beside(days, least) {
  const all = days.filter(d => asleep(d?.sleep) && said(d).size), few = all.filter(d => asleep(d.sleep) < least), more = all.filter(d => asleep(d.sleep) >= least); if (few.length < 3 || more.length < 3) return null;
  const count = (list, x) => list.filter(d => said(d).has(x)).length; let best = null;
  for (const [x] of words(few)) { const a = count(few, x), b = count(more, x), gap = a / few.length - b / more.length; if (a >= 2 && gap >= .3 && (!best || gap > best.gap)) best = { word: x, a, of: few.length, b, from: more.length, gap }; }
  return best;
}
