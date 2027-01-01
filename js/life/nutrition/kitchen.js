// The meals: which of them fit this visitor, those of the own region first, whole days made of them, and how they get into the days.
import { key } from '../plan.js';
import * as store from '../store.js';
import { both, w } from '../words.js';
import { fits, suits } from './calc.js';
import { S, region, who } from './state.js';

export const KITCHEN = { 'india-n': w('North India'), 'india-s': w('South India'), 'india-e': w('East India'), 'india-w': w('West India'), east: w('East Asia'), southeast: w('Southeast Asia'), orient: w('Middle East'), africa: w('Africa'), europe: w('Europe'), americas: w('The Americas') };
const HOME = { india: ['india-n', 'india-s', 'india-e', 'india-w'], east: ['east'], southeast: ['southeast'], orient: ['orient'], africa: ['africa'], latin: ['americas'], pacific: ['southeast', 'americas'], west: ['europe', 'americas'] };
export const TIMES = { breakfast: '08:00', lunch: '13:00', snack: '16:30', before: '17:00', after: '19:00', dinner: '19:30' };
export const asPlate = m => m.food.map(([id, g]) => ({ id, g })), home = m => HOME[region()].includes(m.from);
export const fitting = (meals, diet) => { const me = { ...who(), ...(diet ? { diet } : {}) }; return meals.filter(m => m.food.every(([id]) => !fits(S.db.by[id], me))).sort((a, b) => home(b) - home(a)); };
// Whole days: no meal comes again before all the others were there, those of the own region come first. had holds the meals that are already planned.
export function days(meals, count, slots, had = []) {
  const me = who(), list = meals.filter(m => m.food.every(([id]) => suits(S.db.by[id], me))), used = Object.fromEntries(had.map(id => [id, 1]));
  return Array.from({ length: count }, () => slots.map(slot => { const m = list.filter(x => x.slot === slot).sort((a, b) => (used[a.id] ?? 0) - (used[b.id] ?? 0) || home(b) - home(a))[0]; if (m) used[m.id] = (used[m.id] ?? 0) + 1; return [slot, m]; }).filter(x => x[1]));
}
export const entry = (m, slot = m.slot) => ({ at: TIMES[slot], slot, name: both(m.name).slice(0, 80), food: m.food.map(p => Array.isArray(p) ? { id: p[0], g: p[1] } : { id: p.id, g: p.g }) });
// Saves meals into a day; what comes back takes exactly these out again
export async function into(date, entries) {
  await store.change(`day:${date}`, x => { (x.eat ??= []).push(...entries); });
  return () => store.change(`day:${date}`, x => { for (const e of entries) { const i = x.eat?.findLastIndex(y => y.name === e.name && y.slot === e.slot && y.at === e.at) ?? -1; if (i >= 0) x.eat.splice(i, 1); } });
}
export const ahead = (date, slot) => date > key() || TIMES[slot].slice(0, 2) >= String(new Date().getHours()).padStart(2, '0');
