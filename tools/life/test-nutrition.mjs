// Checks the food page without a browser: node tools/life/test-nutrition.mjs
// The data (foods, meals, reference values, prices, texts) and the arithmetic in js/life/nutrition/calc.js.
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8'), J = n => JSON.parse(read(`data/life/${n}.json`));
let right = 0; const wrong = []; const ok = (x, text) => { if (x) right++; else wrong.push(text); }, near = (a, b, by = .01) => Math.abs(a - b) <= by * Math.max(1, Math.abs(b));
const C = await import(new URL('js/life/nutrition/calc.js', root)), foods = J('foods'), meals = J('meals'), N = J('needs'), T = J('nutrition'), K = J('foodcost'), db = C.table(foods), code = n => read(`js/life/nutrition/${n}.js`), who = (me, y = 2026) => C.person(me, y), plate = list => list.map(([id, g]) => ({ id, g })), DIETS = ['all', 'egg', 'veg', 'vegan'];

// ---- foods: every one can be drawn, named and bought
const looks = code('draw'), items = new Set(K.items.map(i => i.id));
for (const f of foods.foods) { ok(f.name.en && f.name.hi && f.say && f.g > 0, `${f.id}: name or portion`); ok(new RegExp(`['{ ,]${f.id}'?: `).test(looks) || looks.includes(`'${f.id}'`), `${f.id}: no picture`); ok(!f.buy || items.has(f.buy[0]) && f.buy[1] > 0, `${f.id}: price item`); ok(f.v.length === foods.n.length && f.v.every(v => v === null || v >= 0), `${f.id}: values`); ok(C.PARTS[f.group], `${f.id}: part of the plate`); }

// ---- amounts
const two = C.sum(plate([['rice', 200], ['dal', 100]]), db); ok(near(two.total.kcal, db.of('rice', 'kcal', 200) + db.of('dal', 'kcal', 100)), 'sum of two foods'); ok(db.of('rice', 'iron', 0) === 0 && db.of('nothing', 'iron', 10) === null, 'nothing and unknown');
const gap = foods.foods.find(f => f.v.includes(null)); if (gap) { const n = foods.n[gap.v.indexOf(null)]; ok(C.sum(plate([[gap.id, 100]]), db).open[n][0] === gap.id, 'not measured stays visible'); ok(db.of(gap.id, n) === null, 'not measured is not zero'); }
ok(C.sum(plate([['apple', 150], ['milk', 200]]), db).total.free === 0 && C.sum(plate([['sugar', 10]]), db).total.free > 9, 'only added sugar is free sugar');

// ---- what fits: nothing that somebody does not eat is ever offered
const KIND = { vegan: ['plant'], veg: ['plant', 'milk'], egg: ['plant', 'milk', 'egg'], all: ['plant', 'milk', 'egg', 'fish', 'meat'] }, HAS = [...new Set(foods.foods.flatMap(f => f.has ?? []))];
for (const diet of DIETS) for (const no of ['', ...HAS]) {
  const me = { ...who({ born: 1990, diet, avoid: no ? [no] : [] }), shy: [] }, want = C.needs(N, 'who', me);
  for (const f of foods.foods) { const fit = !C.fits(f, me), may = KIND[diet].includes(f.kind) && !(diet === 'vegan' && f.id === 'honey') && !(no && f.has?.includes(no)); ok(fit === may, `${diet} without ${no || 'nothing'}: ${f.id}`); }
  const start = C.suits(db.by.rice, me) ? [['rice', 150]] : [['potato', 150]], tips = C.ideas(plate(start), db, want, me); ok(tips.length <= 3 && tips.every(x => !C.fits(x.f, me)), `${diet} without ${no}: suggestion that does not fit`); ok(new Set(tips.map(x => x.f.group)).size === tips.length, 'suggestions from different groups');
  for (const n of C.RIM) ok(C.richest(db, n, me, 5).every(f => !C.fits(f, me)), `${diet} without ${no}: richest in ${n}`);
}
ok(!C.suits(db.by.beef, { ...who({}), shy: ['beef'] }) && !C.fits(db.by.beef, who({})), 'shy foods are not suggested but can be chosen'); ok(C.fits(db.by.rice, who({ avoid: ['rice'] })) === 'own', 'own list');

// ---- meals
const SLOT = ['breakfast', 'lunch', 'dinner', 'snack', 'before', 'after'], LIMIT = { breakfast: [350, 750], lunch: [450, 850], dinner: [450, 850], snack: [120, 420], before: [150, 420], after: [330, 800] }, seen = new Set(); ok(meals.length >= 48, 'at least 48 meals');
for (const m of meals) { const p = plate(m.food), fits = p.every(x => db.by[x.id]); ok(!seen.has(m.id), `${m.id} twice`); seen.add(m.id); ok(fits, `${m.id}: unknown food`); if (!fits) continue; const { kcal } = C.sum(p, db).total; ok(SLOT.includes(m.slot) && kcal >= LIMIT[m.slot][0] && kcal <= LIMIT[m.slot][1], `${m.id}: ${Math.round(kcal)} kcal`); ok(C.dietOf(p.map(x => db.by[x.id])) === m.diet, `${m.id}: diet`); ok(m.name.en && m.name.hi && m.why.en && m.why.hi && m.name.en.length <= 80 && m.name.hi.length <= 80, `${m.id}: words`); ok(m.food.every(x => x[1] > 0 && x[1] <= 500), `${m.id}: amounts`); }
for (const diet of DIETS) for (const slot of SLOT) ok(meals.filter(m => m.slot === slot && m.food.every(([id]) => !C.fits(db.by[id], who({ diet })))).length >= 1, `no ${slot} for ${diet}`);
for (const k of ['india-n', 'india-s', 'india-e', 'india-w', 'east', 'southeast', 'orient', 'africa', 'europe', 'americas']) ok(meals.some(m => m.from === k), `no meal from ${k}`);

// ---- reference values: every age, both bodies, every state, every set
for (const id of Object.keys(N.sets)) { ok((N.sets[id].rest ?? []).every(k => N.sets[k]), `${id}: rest`); for (let age = 1; age < 95; age += 1) for (const body of ['female', 'male', '']) for (const now of body === 'female' && age >= 18 && age < 50 ? ['', 'pregnant', 'breastfeeding'] : ['']) {
  const me = who({ born: 2026 - age, body: body || undefined, now: now || undefined, weight: 60 }), all = C.needs(N, id, me); let fine = true;
  for (const [n, g] of Object.entries(all)) { if (g.portions || g.ask) { if (g.ask && !now) fine = false; continue; } if (!(g.v > 0) || g.low > g.high + 1e-9 || !N.sets[g.from]) fine = false; if (n === 'iron' && (g.v < 3 || g.v > 45)) fine = false; if (n === 'protein' && (age < 18 || g.v < 40 || g.v > 90)) fine = false; }
  ok(fine && (age < 18 ? all.protein?.portions : all.protein?.v || now && all.protein?.ask), `${id}, ${age} years, ${body} ${now}`); // no row for this state in any set: the page sends to the doctor ok(C.RIM.filter(n => all[n]).length >= 15, `${id}, ${age} years: too few values`);
} }
const w34 = who({ born: 1992, body: 'female', weight: 62 }); ok(near(C.need(N, 'efsa', w34, 'protein').v, 51.46), 'protein per kilogram'); ok(C.need(N, 'icmr', w34, 'iron').v === 29, 'iron for women in India'); ok(C.need(N, 'icmr', who({ body: 'male' }), 'iron').v === 19, 'iron for men in India'); const open = C.need(N, 'icmr', who({}), 'iron'); ok(open.v === 29 && open.low === 19 && open.split, 'without a body the higher value counts');
ok(C.need(N, 'icmr', w34, 'fibre').from === 'who' && C.need(N, 'icmr', w34, 'e').from === 'nasem', 'the page says whose value it is'); const later = C.need(N, 'icmr', who({ born: 1996, body: 'female', now: 'pregnant', weight: 58 }), 'protein'); ok(near(later.low, .83 * 58 + 9.5) && near(later.high, .83 * 58 + 22) && later.plus.length === 2, 'protein in pregnancy is a range');
ok(C.setFor(N, 'IN') === 'icmr' && C.setFor(N, 'US') === 'nasem' && C.setFor(N, 'DE') === 'efsa' && C.setFor(N, 'GB') === 'efsa' && C.setFor(N, 'KE') === 'who' && C.setFor(N, 'IN', 'who') === 'who', 'set of a country'); ok(C.upper(N, w34, 'magnesium').only === 'supplements' && C.upper(N, w34, 'iron').v === 45, 'upper limits');

// ---- energy: a range for keeping the weight, only for adults
for (const active of ['low', 'some', 'much', 'very']) for (const [kg, cm, born] of [[45, 150, 2001], [62, 168, 1992], [90, 185, 1970], [55, 158, 1948]]) { const e = C.energy(N.energy, who({ born, weight: kg, height: cm, body: 'female', active })), rest = 10 * kg + 6.25 * cm - 5 * (2026 - born) - 161; ok(e.low < e.high && e.low >= rest * 1.35 - 30, `energy ${kg} kg ${active}: never below what keeps the weight`); }
ok([who({ born: 2010, weight: 50, height: 160 }), who({ age: 'teen', weight: 50, height: 160 }), who({ born: 1995, body: 'female', now: 'pregnant', weight: 60, height: 165 }), who({ born: 1995, weight: 60 })].every(me => C.energy(N.energy, me) === null), 'no energy for minors, in pregnancy or without the answers');
ok(C.person({ born: 2026 - 17 }, 2026).minor && !C.person({ born: 2026 - 18 }, 2026).minor && !C.person({}, 2026).minor, 'who is a minor'); ok(!who({ body: 'male', now: 'pregnant' }).now, 'state does not fit the body');

// ---- reading a plate
const thali = plate([['rice', 150], ['dal', 200], ['spinach', 100], ['tomato', 90], ['lemon', 20]]), want = C.needs(N, 'icmr', w34), r = C.reading(thali, db, want); ok(r.good.includes('folate') && r.low.includes('d') && !r.good.some(n => r.low.includes(n)), 'good and low'); ok(!r.low.includes('omega6') && !r.good.includes('omega6'), 'omega-6 is not praised or missed');
const pair = C.pairs(thali, db); ok(pair.protein?.join() === 'rice,dal' && pair.iron && !pair.sour, 'grain with pulse, iron with vitamin C'); ok(C.pairs(plate([['lentils', 150]]), db).sour?.[0] === 'lentils', 'iron without vitamin C'); ok(Object.keys(C.pairs([], db)).length === 0, 'empty plate');
const child = who({ born: 2014 }), small = C.reading(thali, db, C.needs(N, 'icmr', child)); ok(small.share.protein > 0 && small.share.protein <= 1, 'protein of a child is counted in portions');

// ---- the plate in the address
ok(C.write(C.readPlate(C.write(thali), db)) === C.write(thali), 'there and back'); ok(C.readPlate('rice.150_<b>.3_nothing.5_dal.0_dal.99999_tofu.50', db).map(p => p.id).join() === 'rice,tofu', 'nonsense is left out'); ok(C.readPlate('', db).length === 0 && C.readPlate(null, db).length === 0 && C.readPlate('rice.9000', db)[0].g === 2000, 'empty and too much'); ok(C.find(foods.foods, 'MUNG', f => f.name.hi).length > 0 && C.find(foods.foods, 'चावल', f => f.name.hi).length > 0, 'search in both languages');

// ---- costs
const { COUNTRIES } = await import(new URL('js/data/countries.js', root)), rates = J('rates'), empty = new Set(K.diet.empty); ok(COUNTRIES.length === 250, '250 countries');
for (const c of COUNTRIES) { const d = C.dietCost(K, c.id); ok(empty.has(c.id) ? !d : d && d.v > 0 && rates.of[d.cur] > 0 && ['fao', 'own', 'like', 'power', 'region'].includes(d.how), `${c.id}: no healthy day`); if (!d) continue; for (const i of K.items) { const p = C.price(K, i.id, c.id); ok(p && p.v > 0 && p.cur === d.cur && (p.how === 'measured' ? /^\d{4}-\d\d$/.test(p.date) && K.sources[p.source] : p.low === null || p.low <= p.v && p.v <= p.high), `${c.id} ${i.id}: price`); } }
const mine = { amount: 50, cur: 'INR', date: '2026-12-30', per: 'kg' }; ok(C.price(K, 'rice', 'IN', mine).how === 'own' && C.price(K, 'rice', 'IN').how === 'measured' && C.price(K, 'rice', 'DE').how === 'estimate', 'own before measured before estimate');
const get = (item, id) => item ? C.price(K, item, 'IN') : null, b = C.bill(plate([['rice', 200], ['guava', 100]]), db, get); ok(near(b.v, K.prices.IN.rice[0] * db.by.rice.buy[1] * 200) && b.open.join() === 'guava' && !b.rough, 'price times factor times grams'); ok(C.bill(plate([['guava', 250]]), db, (item, id) => id === 'guava' ? { v: 80, low: 80, high: 80, cur: 'INR', how: 'own' } : null).v === 20, 'own price of a food without an item'); ok(C.bill(plate([['bread', 100]]), db, get).rough, 'an estimate makes the sum an estimate'); ok(near(C.bill(plate([['rice', 200]]), db, get, n => n / 90).v, b.v / 90), 'other money');
const shop = C.shopping([plate([['rice', 200], ['guava', 100]]), plate([['rice', 100]])], db); ok(near(shop.items.rice, 300 * db.by.rice.buy[1]) && shop.rest.guava === 100, 'shopping list'); for (const id of ['lentils', 'chickpeas', 'peanuts', 'milk', 'egg', 'chicken', 'fish', 'beef']) ok(near(db.of(id, 'protein', C.forProtein(db, id)), 20), `20 g of protein from ${id}`);
for (const f of foods.foods) ok(code('names').includes(`w('${f.say}')`), `portion ${f.say} is missing in the list for the translation`);
// a sum never hides what has no price
for (const m of meals) for (const cc of ['IN', 'DE', 'US', 'NG']) { const food = m.food.map(([id, g]) => ({ id, g })), b = C.bill(food, db, item => item ? C.price(K, item, cc) : null), x = C.gap(food, b); ok(b.open.length + Object.keys(b.each).length === food.length, `${m.id} ${cc}: a food is neither priced nor named as open`); ok(x >= 0 && x <= 1 && !x === !b.open.length, `${m.id} ${cc}: weight without a price ${x}`); }
const names = code('money').match(/ITEMS = \/\* words \*\/ \[(.*?)\]/)[1]; for (const i of K.items) ok(names.includes(`'${i.name}'`), `${i.name} is missing in the list for the translation`);

// ---- texts: both languages, a source for everything, no promises
const SRC = new Set([...code('sources').matchAll(/(?:^|[,{]) *(\w+): \['/gm)].map(m => m[1])), both = x => x?.en && x.hi && !/[a-z]{4,}/.test(x.hi.replace(/DNA|NIH/g, '')), twenty = ['protein', 'carbs', 'fat', 'omega3', 'omega6', 'fibre', 'sugar', 'iron', 'calcium', 'magnesium', 'zinc', 'potassium', 'sodium', 'a', 'c', 'd', 'e', 'k', 'b12', 'folate'];
ok(twenty.every(n => both(T.nut[n]?.does)) && Object.keys(T.nut).length === 20, 'all twenty nutrients'); for (const [n, x] of Object.entries(T.nut)) { ok(x.src.length && x.src.every(s => SRC.has(s)), `${n}: source`); for (const k of ['less', 'more', 'note']) ok(!x[k] || both(x[k]), `${n}: ${k}`); }
ok(T.goals.map(g => g.id).join() === 'general,active,endurance,strength,recovery', 'five ways'); for (const g of T.goals) ok(both(g.name) && both(g.lead) && both(g.without) && g.point.every(both) && g.src.every(s => SRC.has(s)), `${g.id}: texts`); for (const a of T.ages) ok(both(a.name) && a.good.every(both) && (a.care ?? []).every(both) && both(a.help) && a.src.every(s => SRC.has(s)), `${a.id}: texts`);
ok(['baby', 'child', 'teen', 'adult', 'older', 'pregnant', 'diabetes', 'kidney', 'coeliac', 'allergy', 'swallow'].every(id => T.ages.some(a => a.id === id)), 'every age and need'); ok([...code('sources').matchAll(/'(https?:[^']+)'|`\$\{(ODS|NHS)\}/g)].every(m => !m[1] || m[1].startsWith('https://')), 'sources are https');
const all = [JSON.stringify(T), JSON.stringify(meals), ...readdirSync(new URL('js/life/nutrition/', root)).map(f => read(`js/life/nutrition/${f}`)), read('js/life/nutrition.js'), read('nutrition.html')].join('\n'); for (const bad of [/complete nutrition/i, /perfect/i, /lose weight(?! without wanting)/i, /weight loss/i, /burn fat/i, /detox/i, /superfood/i, /\bBMI\b/, /miracle/i, /cures? (?:cancer|diabetes)/i, /innerHTML/, /\beval\(/, /localStorage/, /new Function/]) ok(!bad.test(all), `not on this page: ${bad}`);

console.log(`${right} right, ${wrong.length} wrong`); if (wrong.length) { console.log([...new Set(wrong)].slice(0, 30).join('\n')); process.exitCode = 1; }
