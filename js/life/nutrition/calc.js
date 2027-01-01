// The arithmetic of the food page, without page and without storage: what lies on a plate, what a body needs, what fits, what it costs.
export const RIM = ['protein', 'fibre', 'omega3', 'omega6', 'iron', 'calcium', 'magnesium', 'zinc', 'potassium', 'a', 'c', 'd', 'e', 'k', 'b12', 'folate'];
export const PARTS = { veg: 'green', fruit: 'green', grain: 'grain', root: 'grain', pulse: 'strong', nut: 'strong', egg: 'strong', milk: 'strong', fish: 'strong', meat: 'strong', fat: 'small', other: 'small' };

// foods.json made ready: of('rice', 'iron', 150) is what 150 g contain, null when nobody has measured it
export function table(raw) {
  const at = Object.fromEntries(raw.n.map((k, i) => [k, i])), by = Object.fromEntries(raw.foods.map(f => [f.id, f]));
  return { ...raw, at, by, of: (id, n, g = 100) => { const v = by[id]?.v[at[n]]; return v === null || v === undefined ? null : v * g / 100; } };
}
export function sum(plate, db) {
  const total = {}, open = {};
  total.free = plate.reduce((s, { id, g }) => s + (db.by[id].free ? db.of(id, 'sugar', g) ?? 0 : 0), 0); // only added sugar, honey and the like count against the limit
  for (const n of db.n) { total[n] = 0; for (const { id, g } of plate) { const v = db.of(id, n, g); if (v === null) (open[n] ??= []).push(id); else total[n] += v; } }
  return { total, open };
}

// ---- the visitor, as far as he or she wants to say it
const MIDDLE = { child: 8, teen: 15, adult: 30, older: 70 };
export function person(me, year = new Date().getFullYear()) {
  const age = me.born ? Math.max(0, year - me.born) : MIDDLE[me.age] ?? 30;
  return { age, told: Boolean(me.born || me.age), body: me.body === 'female' ? 'f' : me.body === 'male' ? 'm' : '', now: me.body === 'male' || age < 12 ? '' : me.now ?? '', kg: me.weight, cm: me.height, active: me.active ?? 'some', diet: me.diet ?? 'all', avoid: me.avoid ?? [], minor: age < 18 };
}
const PER = { fat: 9, sat: 9, omega3: 9, omega6: 9, carbs: 4, sugar: 4, protein: 4 }, KG = { icmr: { f: 55, m: 65 }, nasem: { f: 57, m: 70 } };
const holds = (e, age) => age >= (e.from ?? 0) && age < (e.to ?? 200);
function inSet(set, id, who, n, kcal) {
  const all = (set?.of?.[n] ?? []).filter(e => holds(e, who.age)), list = all.filter(e => (e.now ?? '') === who.now), found = [];
  for (const sex of who.now ? ['f'] : who.body ? [who.body] : ['f', 'm']) { const e = list.filter(x => x.who === 'all' || x.who === sex).sort((a, b) => (b.from ?? 0) - (a.from ?? 0) || (a.who === 'all') - (b.who === 'all'))[0]; if (e) found.push([sex, e]); }
  if (!found.length) return null;
  const ends = found.map(([sex, e]) => { const v = Array.isArray(e.v) ? e.v : [e.v, e.v], kg = who.kg ?? (KG[id] ?? KG.icmr)[sex], f = e.per === 'kg' ? kg : e.per === 'energy' ? kcal / 100 / PER[n] : 1, plus = e.plus ?? [0]; return [v[0] * f + Math.min(...plus), v[1] * f + Math.max(...plus)]; }), e = found[0][1];
  // without a body the values for women and men both count, and the higher one is the measure
  const range = e.as === 'range' || Boolean(e.plus); return { v: Math.max(...ends.map(x => x[e.as === 'range' ? 0 : 1])), low: Math.min(...ends.map(x => x[0])), high: Math.max(...ends.map(x => x[1])), as: e.as, per: e.per, raw: e.v, better: e.better && e.better * kcal / 100 / PER[n], range, plus: e.plus, split: found.length > 1 && ends[0][1] !== ends[1][1] ? ends.map(x => x[1]) : null, from: id };
}
// The reference value of one nutrient: from the chosen set, and where it has none, from the sets that it names in rest
export function need(data, id, who, n, kcal = 2000) {
  if (who.minor && n === 'protein') return { portions: true }; // no grams for children and teenagers: some with every meal
  for (const k of [id, ...data.sets[id].rest ?? []]) { const r = inSet(data.sets[k], k, who, n, kcal); if (r) return { ...r, ul: upper(data, who, n) }; } return who.now ? { ask: true } : null; // nothing for this state anywhere: a question for the doctor
}
export const upper = (data, who, n) => { const u = data.upper?.of[n], row = u?.v.find(([a, b]) => who.age >= a && who.age < b); return row ? { v: row[2], only: u.only } : null; };
export const needs = (data, id, who, list = Object.keys(NEEDED), kcal) => Object.fromEntries(list.map(n => [n, need(data, id, who, n, kcal)]).filter(x => x[1]));
const NEEDED = Object.fromEntries([...RIM, 'carbs', 'fat', 'sat', 'sugar', 'sodium'].map(n => [n, 1]));
export const setFor = (data, cc, own) => data.sets[own] ? own : Object.keys(data.sets).find(k => data.sets[k].for?.includes(cc)) ?? 'who';

// ---- what fits
// Honey comes from bees: the food table counts it as a plant, a vegan does not
const kindOf = f => f.id === 'honey' ? 'milk' : f.kind, EATS = { vegan: ['plant'], veg: ['plant', 'milk'], egg: ['plant', 'milk', 'egg'], all: ['plant', 'milk', 'egg', 'fish', 'meat'] };
export const fits = (food, who) => !EATS[who.diet].includes(kindOf(food)) ? 'diet' : food.has?.some(h => who.avoid.includes(h)) ? 'avoid' : who.avoid.includes(food.id) ? 'own' : '';
export const suits = (food, who) => !fits(food, who) && !who.shy?.includes(food.id); // may be suggested
export const dietOf = foods => foods.some(f => ['fish', 'meat'].includes(f.kind)) ? 'all' : foods.some(f => f.kind === 'egg') ? 'egg' : foods.some(f => kindOf(f) === 'milk') ? 'veg' : 'vegan';
export const richest = (db, n, who, count = 3, skip = []) => db.foods.filter(f => suits(f, who) && !skip.includes(f.id) && db.of(f.id, n, f.g) > 0).sort((a, b) => db.of(b.id, n, b.g) - db.of(a.id, n, a.g)).slice(0, count);

// ---- one look at the plate: a third of the day is what one of three meals can bring
export function reading(plate, db, want, much = 1 / 3, little = .12) {
  const { total, open } = sum(plate, db), share = {}; for (const n of RIM) if (want[n]?.v) share[n] = total[n] / want[n].v;
  if (want.protein?.portions) share.protein = Math.min(1, plate.filter(p => PARTS[db.by[p.id].group] === 'strong').reduce((s, p) => s + p.g / db.by[p.id].g, 0) / 3);
  const known = Object.keys(share).filter(n => n !== 'omega6');
  return { total, open, share, good: known.filter(n => share[n] >= much).sort((a, b) => share[b] - share[a]), low: known.filter(n => share[n] < little).sort((a, b) => share[a] - share[b]) };
}
// Foods that bring what is missing: at most three, from different groups, in their usual portion
export function ideas(plate, db, want, who, count = 3) {
  const { share, low } = reading(plate, db, want), staple = plate.some(p => PARTS[db.by[p.id].group] === 'grain'), gaps = RIM.filter(n => n !== 'omega6' && want[n]?.v && share[n] < .25), here = plate.map(p => p.id), groups = new Set(plate.map(p => db.by[p.id]?.group)), out = []; if (!gaps.length) return out;
  const value = f => gaps.map(n => { const gain = Math.min(.34, (db.of(f.id, n, f.g) ?? 0) / want[n].v); return [n, gain, gain * (low.includes(n) ? 1.6 : 1)]; });
  const list = db.foods.filter(f => suits(f, who) && !here.includes(f.id) && f.group !== 'fat' && f.group !== 'other' && !(staple && PARTS[f.group] === 'grain')).map(f => { const v = value(f).filter(x => x[1] >= .06).sort((a, b) => b[2] - a[2]); return { f, brings: v.slice(0, 2).map(x => x[0]), points: v.reduce((s, x) => s + x[2], 0) * (groups.has(f.group) ? .8 : 1) * (f.buy ? 1.25 : 1) }; }).filter(x => x.brings.length).sort((a, b) => b.points - a.points);
  const covered = new Set(), had = new Set(); for (const x of list) { if (out.length >= count) break; if (had.has(x.f.group) || x.brings.every(n => covered.has(n))) continue; had.add(x.f.group); x.brings.forEach(n => covered.add(n)); out.push(x); } return out;
}
// Combinations that are known to help each other
export function pairs(plate, db) {
  const foods = plate.map(p => ({ ...db.by[p.id], g: p.g })).filter(f => f.id), out = {}, much = (n, list = foods) => [...list].sort((a, b) => (db.of(b.id, n, b.g) ?? 0) - (db.of(a.id, n, a.g) ?? 0))[0], total = sum(plate, db).total;
  const plants = foods.filter(f => f.kind === 'plant'), iron = much('iron', plants), sour = much('c');
  if (iron && db.of(iron.id, 'iron', iron.g) >= 1.2) { if (total.c >= 25 && sour) out.iron = [iron.id, sour.id]; else out.sour = [iron.id]; }
  const grain = foods.find(f => f.group === 'grain'), pulse = foods.find(f => f.group === 'pulse'); if (grain && pulse) out.protein = [grain.id, pulse.id];
  if (total.fibre >= 8) out.fibre = [much('fibre').id];
  const fat = foods.filter(f => ['nut', 'fish'].includes(f.group) || f.group === 'fat' && db.of(f.id, 'sat') < 25).sort((a, b) => db.of(b.id, 'fat', b.g) - db.of(a.id, 'fat', a.g))[0]; if (fat && db.of(fat.id, 'fat', fat.g) >= 3) out.fat = [fat.id];
  return out;
}

// ---- energy: only for adults, only as a range that keeps the weight
export function energy(form, who) {
  if (who.minor || who.now || !who.kg || !who.cm || !form) return null; // never under 18, never a deficit
  const sexes = who.body ? [who.body] : ['f', 'm'], [a, b] = form.active[who.active];
  const rest = sexes.map(s => { const [, , kg, cm, year, plus] = form.form[s].find(r => who.age >= r[0] && who.age < r[1]) ?? form.form[s].at(-1); return kg * who.kg + cm * who.cm + year * who.age + plus; }), round = x => Math.round(x / 50) * 50;
  return { low: round(Math.min(...rest) * a), high: round(Math.max(...rest) * b), rest: rest.map(round) };
}

// ---- costs. A healthy day in a country: FAO's number, or where it comes from instead; then the price of one unit (kg, litre, dozen) in the money of the country
export const dietCost = (cost, cc) => { const d = cost.diet.day[cc]; return d ? { v: d[0], cur: d[1], how: d[2], ref: d[3], n: d[4] } : null; };
// own price first, then a measured one, then the usual share of a healthy day; low and high are missing when fewer than three countries know the food
export function price(cost, item, cc, own) {
  if (own) return { v: own.amount, low: own.amount, high: own.amount, cur: own.cur, how: 'own', date: own.date, per: own.per };
  const m = cost.prices[cc]?.[item], cur = cost.diet.day[cc]?.[1]; if (m) return { v: m[0], low: m[0], high: m[0], cur, how: 'measured', date: m[1], n: m[2], source: m[3] };
  const k = cost.typical[item], l = cost.diet.level[cc], [v, money] = Array.isArray(l) ? l : [l, cur]; return k && v ? { v: k[0] * v, low: k[1] === null ? null : k[1] * v, high: k[2] === null ? null : k[2] * v, cur: money, how: 'estimate', n: k[3] } : null;
}
// What the foods cost: { v, low, high, open } in the money of the country. get(item, food) gives a price as above, change(n, from) turns other money into it.
// buy is [item, factor]: price of the item * factor * grams on the plate; the factor already holds the water of cooked food and what is thrown away.
export function bill(plate, db, get, change = n => n) {
  const out = { v: 0, low: 0, high: 0, open: [], each: {}, rough: false };
  for (const { id, g } of plate) { const [item, f] = db.by[id]?.buy ?? [], own = get(null, id), p = own ?? (item && get(item)); if (!p) { out.open.push(id); continue; } const k = own ? g / 1000 : f * g; if (p.how === 'estimate') out.rough = true; for (const x of ['v', 'low', 'high']) { const c = change((p[x] ?? p.v) * k, p.cur); out[x] += c; if (x === 'v') out.each[id] = c; } }
  return out;
}
// how much of the weight has no price, from 0 to 1
export const gap = (plate, b) => { const w = list => list.reduce((n, x) => n + x.g, 0); return w(plate) ? w(plate.filter(x => b.open.includes(x.id))) / w(plate) : 0; };
// One shopping list from many meals: units of each price item (kg, litre, dozen); foods without a price item in grams
export function shopping(meals, db) { const items = {}, rest = {}; for (const food of meals) for (const { id, g } of food) { const [item, f] = db.by[id]?.buy ?? []; if (item) items[item] = (items[item] ?? 0) + g * f; else rest[id] = (rest[id] ?? 0) + g; } return { items, rest }; }
// Twenty grams of protein from a food: grams on the plate
export const forProtein = (db, id, grams = 20) => { const p = db.of(id, 'protein'); return p ? grams / p * 100 : null; };

// ---- the plate in the address of the page, so that it comes back and can be sent to somebody: rice.150_dal.200
export const write = plate => plate.map(p => `${p.id}.${Math.round(p.g)}`).join('_');
export const readPlate = (text, db) => (text ?? '').split('_').map(x => x.match(/^([a-z][\w-]*)\.(\d{1,4})$/)).filter(m => m && db.by[m[1]] && +m[2] > 0).slice(0, 20).map(m => ({ id: m[1], g: Math.min(2000, +m[2]) }));
export const find = (foods, text, name) => { const words = text.toLowerCase().normalize('NFKD').split(/\s+/).filter(Boolean); return foods.filter(f => { const all = `${f.id} ${f.name.en} ${name(f)}`.toLowerCase().normalize('NFKD'); return words.every(x => all.includes(x)); }); };
