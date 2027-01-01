// Writes data/life/foodcost.json: what food costs in every country, in its own money.
// Usage: node tools/life/foodcost.mjs FOLDER [show]
// FOLDER holds unchanged copies of: FAO "Cost and affordability of a healthy diet" (cahd/N.json.gz), retail prices of the World Food
// Programme (wfp/retail.csv), the daily price list of the Indian Department of Consumer Affairs (chennai.csv), average prices of the
// United States (rich/bls2.csv), Canada (rich/x1.csv) and the United Kingdom (rich/gb1.csv, rich/gb2.csv).
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { COUNTRIES, byId } from '../../js/data/countries.js';
const dir = process.argv[2], root = new URL('../../', import.meta.url), show = process.argv[3], text = f => readFileSync(`${dir}/${f}`, 'utf8').replace(/^\uFEFF/, '');
const rates = JSON.parse(readFileSync(new URL('data/life/rates.json', root))), ppp = JSON.parse(readFileSync(new URL('data/life/ppp.json', root)));
const A3 = 'AFG ALA ALB DZA ASM AND AGO AIA ATA ATG ARG ARM ABW AUS AUT AZE BHS BHR BGD BRB BLR BEL BLZ BEN BMU BTN BOL BIH BWA BVT BRA IOT VGB BRN BGR BFA BDI KHM CMR CAN CPV BES CYM CAF TCD CHL CHN CXR CCK COL COM COK CRI HRV CUB CUW CYP CZE DNK DJI DMA DOM COD ECU EGY SLV GNQ ERI EST SWZ ETH FLK FRO FJI FIN FRA GUF PYF ATF GAB GMB GEO DEU GHA GIB GRC GRL GRD GLP GUM GTM GGY GIN GNB GUY HTI HMD HND HKG HUN ISL IND IDN IRN IRQ IRL IMN ISR ITA CIV JAM JPN JEY JOR KAZ KEN KIR UNK KWT KGZ LAO LVA LBN LSO LBR LBY LIE LTU LUX MAC MDG MWI MYS MDV MLI MLT MHL MTQ MRT MUS MYT MEX FSM MDA MCO MNG MNE MSR MAR MOZ MMR NAM NRU NPL NLD NCL NZL NIC NER NGA NIU NFK PRK MKD MNP NOR OMN PAK PLW PSE PAN PNG PRY PER PHL PCN POL PRT PRI QAT COG REU ROU RUS RWA BLM SHN KNA LCA MAF SPM VCT WSM SMR STP SAU SEN SRB SYC SLE SGP SXM SVK SVN SLB SOM ZAF SGS KOR SSD ESP LKA SDN SUR SJM SWE CHE SYR TWN TJK TZA THA TLS TGO TKL TON TTO TUN TUR TKM TCA TUV UGA UKR ARE GBR USA UMI VIR URY UZB VUT VAT VEN VNM WLF ESH YEM ZMB ZWE'.split(' '), id3 = Object.fromEntries(COUNTRIES.map((c, i) => [A3[i], c.id]));
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }, at = (a, q) => { const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * q, l = Math.floor(i); return s[l] + (s[Math.ceil(i)] - s[l]) * (i - l); };
const round = (x, n = 3) => +x.toPrecision(n);
function csv(t) { const out = [[]]; let cell = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === ',' || c === '\n') { out.at(-1).push(cell.replace(/\r$/, '')); cell = ''; if (c === '\n') out.push([]); } else cell += c; } if (cell) out.at(-1).push(cell); return out.filter(r => r.length > 1); }

// 1. A healthy day, food only, for one grown person (FAO). Some countries are counted in another money than the one on this site.
const fao = n => JSON.parse(gunzipSync(readFileSync(`${dir}/cahd/${n}.json.gz`))), day = fao(1), diet = { year: day.y1, of: {}, est: {}, parts: {} }, notes = [];
const last = (v, y0, back = 2) => { for (let i = v.length - 1; i >= v.length - 1 - back; i--) if (v[i] > 0) return [v[i], y0 + i]; };
const SWAP = { BG: ['EUR', 1 / 1.95583], SO: ['USD', 1], SY: ['SYP', .01], SL: ['SLE', .001] };   // Bulgaria pays in euro since 2026, at this fixed rate; Somalia is counted in dollars; Syria took two zeros off its money in 2026; Sierra Leone three in 2022
const rate = c => c === 'SYP' && rates.of.SYP > 1000 ? rates.of.SYP / 100 : rates.of[c], usd = (x, cur) => x / rate(cur);
for (const [a3, v] of Object.entries(day.d)) {
  const id = id3[a3], x = last(v, day.y0); if (!id || !x) { notes.push(`diet ${a3}: ${id ? 'no value since ' + (day.y1 - 2) : 'unknown country'}`); continue; }
  const [cur, f] = SWAP[id] ?? [byId[id].cur[0], 1], amount = x[0] * f, dollars = usd(amount, cur);
  if (!(dollars > .3 && dollars < 9)) { notes.push(`diet ${id}: ${x[0]} does not look like ${cur} (${dollars.toFixed(2)} dollars)`); continue; }
  diet.of[id] = [round(amount), cur, ...(x[1] === day.y1 ? [] : [x[1]])];
}
const groups = [21, 5, 13, 25, 9, 17].map(fao);   // starchy food, animal food, pulses with nuts and seeds, vegetables, fruit, oils
for (const a3 of Object.keys(groups[0].d)) { const id = id3[a3], v = groups.map(g => (last(g.d[a3] ?? [], g.y0, 20) ?? [0])[0]), sum = v.reduce((a, b) => a + b, 0); if (id && v.every(x => x > 0)) diet.parts[id] = v.map(x => round(x / sum, 3)); }

// 2. Prices of single foods: [id, name, per, part of the healthy day, names in the list of the World Food Programme]
const ITEMS = [
  ['rice', 'Rice', 'kg', 0, 'Rice(?: \\((?!paddy|.*unmilled|.*glutinous|.*broken|.*Broken|.*paddy).*\\))?'],
  ['wheat-flour', 'Wheat flour', 'kg', 0, 'Wheat flour(?: \\(.*\\))?'],
  ['millet', 'Millet', 'kg', 0, 'Millet(?: \\((?:finger|bulrush)\\))?'],
  ['sorghum', 'Sorghum', 'kg', 0, 'Sorghum(?: \\((?!food aid|taghalit).*\\))?'],
  ['bread', 'Bread', 'kg', 0, 'Bread(?: \\(.*\\))?'],
  ['maize-flour', 'Maize flour', 'kg', 0, 'Maize (?:flour|meal)(?: \\(.*\\))?'],
  ['maize', 'Maize', 'kg', 0, 'Maize(?: \\((?!crushed).*\\))?'],
  ['oats', 'Oats', 'kg', 0, 'Oat flakes|Oat'],
  ['pasta', 'Pasta', 'kg', 0, 'Pasta(?: \\(.*\\))?|Noodles \\(short\\)'],
  ['bulgur', 'Bulgur', 'kg', 0, 'Bulgur(?: \\(.*\\))?'],
  ['buckwheat', 'Buckwheat', 'kg', 0, 'Buckwheat(?: grits)?'],
  ['teff', 'Teff', 'kg', 0, 'Teff \\(.*\\)'],
  ['potatoes', 'Potatoes', 'kg', 0, 'Potatoes(?: \\(.*\\))?'],
  ['sweet-potatoes', 'Sweet potatoes', 'kg', 0, 'Sweet potatoes(?: \\(.*\\))?'],
  ['cassava', 'Cassava', 'kg', 0, 'Cassava(?: \\(fresh\\))?'],
  ['yam', 'Yam', 'kg', 0, 'Yam(?: \\((?!flour|dry).*\\))?'],
  ['plantains', 'Plantains', 'kg', 0, 'Plantains'],
  ['lentils', 'Lentils', 'kg', 2, 'Lentils(?: \\((?:masur|red|green|broken|black)\\))?'],
  ['pigeon-peas', 'Pigeon peas', 'kg', 2, 'Pigeon peas(?: \\(dry\\))?'],
  ['mung', 'Mung beans', 'kg', 2, 'Lentils \\(moong\\)|Beans? \\(mung.*\\)'],
  ['urad', 'Black gram', 'kg', 2, 'Lentils \\(urad\\)|Beans\\(mash\\)'],
  ['chickpeas', 'Chickpeas', 'kg', 2, 'Chickpeas|Lentils \\(gram\\)'],
  ['beans', 'Dried beans', 'kg', 2, 'Beans(?: \\((?:white|red|black|dry|white, dry|kidney.*|haricot.*|silk red|sugar.*|butter|pois de cap)\\))?'],
  ['cowpeas', 'Cowpeas', 'kg', 2, 'Beans \\(niebe.*\\)|Cowpeas(?: \\(dry\\))?'],
  ['soybeans', 'Soybeans', 'kg', 2, 'Soybeans(?: \\(dry\\))?'],
  ['groundnuts', 'Groundnuts', 'kg', 2, 'Groundnuts \\(shelled\\)|Peanut'],
  ['cashews', 'Cashew nuts', 'kg', 2, 'Cashew nut'],
  ['sesame', 'Sesame', 'kg', 2, 'Sesame'],
  ['leafy', 'Green leaves', 'kg', 3, 'Spinach(?: \\(.*\\))?|Leafy vegetables|Kale(?: \\(.*\\))?|Sukuma wiki|Amaranth.*|Mustard leaves|Rape leaves|Cassava leaves|Water spinach'],
  ['cabbage', 'Cabbage', 'kg', 3, 'Cabbage(?: \\(.*\\))?'],
  ['cauliflower', 'Cauliflower', 'kg', 3, 'Cauliflower'],
  ['carrots', 'Carrots', 'kg', 3, 'Carrots'],
  ['tomatoes', 'Tomatoes', 'kg', 3, 'Tomatoes(?: \\((?:local|red.*|greenhouse)\\))?'],
  ['onions', 'Onions', 'kg', 3, 'Onions(?: \\((?!shallot).*\\))?'],
  ['garlic', 'Garlic', 'kg', 3, 'Garlic(?: \\(.*\\))?'],
  ['ginger', 'Ginger', 'kg', 3, 'Ginger(?: \\(.*\\))?'],
  ['cucumbers', 'Cucumbers', 'kg', 3, 'Cucumbers?(?: \\(.*\\))?'],
  ['aubergines', 'Aubergines', 'kg', 3, 'Eggplants(?: \\(.*\\))?'],
  ['okra', 'Okra', 'kg', 3, 'Okra \\(fresh\\)|Gombo'],
  ['pumpkin', 'Pumpkin', 'kg', 3, 'Pumpkin|Squashes'],
  ['beetroots', 'Beetroots', 'kg', 3, 'Beetroots'],
  ['lettuce', 'Lettuce', 'kg', 3, 'Lettuce'],
  ['avocados', 'Avocados', 'kg', 4, 'Avocados'],
  ['bananas', 'Bananas', 'kg', 4, 'Bananas(?: \\((?!green).*\\))?'],
  ['apples', 'Apples', 'kg', 4, 'Apples(?: \\((?!dried).*\\))?'],
  ['oranges', 'Oranges', 'kg', 4, 'Oranges(?: \\(.*\\))?'],
  ['mangoes', 'Mangoes', 'kg', 4, 'Mango(?:es)?(?: \\(.*\\))?'],
  ['papayas', 'Papayas', 'kg', 4, 'Papaya'],
  ['watermelons', 'Watermelons', 'kg', 4, 'Watermelons'],
  ['lemons', 'Lemons', 'kg', 4, 'Lemons'],
  ['dates', 'Dates', 'kg', 4, 'Dates'],
  ['milk', 'Milk', 'l', 1, 'Milk(?: \\((?:pasteurized|non-pasteurized|fresh|UHT|cow.*)\\))?'],
  ['yogurt', 'Yogurt', 'kg', 1, 'Yogurt|Curd'],
  ['cheese', 'Cheese', 'kg', 1, 'Cheese(?: \\(.*\\))?'],
  ['eggs', 'Eggs', 'dozen', 1, 'Eggs(?: \\((?!duck).*\\))?'],
  ['sardines', 'Sardines in a tin', 'kg', 1, 'Fish \\(sardine, canned\\)'],
  ['tuna', 'Tuna in a tin', 'kg', 1, 'Fish \\(tuna, canned\\)'],
  ['fish', 'Fish', 'kg', 1, 'Fish(?: \\((?:fresh|tilapia|tilapia, farmed|catfish|frozen|mackerel, fresh|live.*|striped catfish|milkfish|roundscad|bonga|herring|barbel, sole|mullet, catfish|goldstripe sardinella|snake head)\\))?'],
  ['chicken', 'Chicken', 'kg', 1, 'Meat \\(chicken(?:, (?:whole|farm|broiler|fresh|frozen|plucked|local|legs))?\\)|Poultry'],
  ['goat', 'Goat or mutton', 'kg', 1, 'Meat \\((?:goat|mutton|lamb|sheep)(?:,.*)?\\)'],
  ['beef', 'Beef', 'kg', 1, 'Meat \\(beef(?:, (?:chops with bones|without bones|second quality|first quality|with bones|minced))?\\)'],
  ['pork', 'Pork', 'kg', 1, 'Meat \\(pork(?:, (?:first quality|second quality|with fat|with bones|hock))?\\)'],
  ['oil', 'Cooking oil', 'l', 5, 'Oil(?: \\((?:vegetable.*|Vegetable.*|sunflower|soybean.*|cotton|cooking|maize)\\))?'],
  ['mustard-oil', 'Mustard oil', 'l', 5, 'Oil \\(mustard\\)'],
  ['peanut-oil', 'Peanut oil', 'l', 5, 'Oil \\(groundnut\\)'],
  ['olive-oil', 'Olive oil', 'l', 5, 'Oil \\(olive\\)'],
  ['palm-oil', 'Palm oil', 'l', 5, 'Oil \\(palm\\)'],
  ['ghee', 'Ghee', 'kg', 5, 'Ghee \\(desi\\)'],
  ['butter', 'Butter', 'kg', 5, 'Butter(?: \\(.*\\))?'],
  ['sugar', 'Sugar', 'kg', 6, 'Sugar(?: \\((?!jaggery).*\\))?'],
  ['salt', 'Salt', 'kg', 6, 'Salt(?: \\(.*\\))?']
];
const prices = {}, put = (id, item, price, month, markets, source) => { const old = (prices[id] ??= {})[item]; if (!old || month > old[1]) prices[id][item] = [round(price, 3), month, markets, source]; };
const KG = { KG: 1, G: .001, Pound: .453592, Libra: .453592, Quintal: 100 }, LITRE = { L: 1, ML: .001, Gallon: 3.785 }, PIECE = { Unit: 1, pcs: 1, piece: 1, Dozen: 12 };
// how many kilograms, litres or dozens one unit of the list is
function size(unit, per) {
  const m = unit.match(/^([\d.]+)?\s*(\w+)$/); if (!m) return 0; const n = m[1] ? +m[1] : 1, u = m[2];
  if (per === 'kg') return n * (KG[u] ?? 0);
  if (per === 'l') return LITRE[u] ? n * LITRE[u] : n * (KG[u] ?? 0) / .92;
  if (per === 'l-milk') return LITRE[u] ? n * LITRE[u] : n * (KG[u] ?? 0) / 1.03;
  return PIECE[u] ? n * PIECE[u] / 12 : n * (KG[u] ?? 0) / .66;   // a dozen eggs: about 660 g with the shells
}
const WFP = ITEMS.filter(x => x[4]).map(x => [x[0], x[2], new RegExp(`^(?:${x[4]})$`)]), seen = {};
for (const [a3, month, market, , name, unit, , cur, price, usd] of csv(text('wfp/retail.csv'))) {
  const id = id3[a3]; if (!id || !(+price > 0)) continue;
  for (const [item, per, re] of WFP) if (re.test(name)) {
    const s = size(unit, item === 'milk' ? 'l-milk' : per); if (!s) continue;
    const own = byId[id].cur[0]; let p = +price / s;
    if (cur === 'SLL') p /= 1000; else if (cur !== own) { if (!rate(cur) || !rate(own)) { seen[`${id} ${cur}>${own}`] = 1; continue; } p = p / rate(cur) * rate(own); }
    (((seen[id] ??= {})[item] ??= {})[month.slice(0, 7)] ??= {})[market] ??= []; seen[id][item][month.slice(0, 7)][market].push(p);
  }
}
for (const [id, items] of Object.entries(seen)) if (typeof items === 'object') for (const [item, months] of Object.entries(items)) {
  const all = Object.keys(months).sort(), newest = all.at(-1), three = all.filter(m => m > `${+newest.slice(0, 4) - (+newest.slice(5) <= 3)}-${String((+newest.slice(5) + 8) % 12 + 1).padStart(2, '0')}`), use = Object.keys(months[newest]).length >= 3 ? [newest] : three;
  const at1 = {}; for (const m of use) for (const [k, v] of Object.entries(months[m])) at1[k] = median(v);
  put(id, item, median(Object.values(at1)), newest, Object.keys(at1).length, 'wfp');
}
// India: one list for the whole country
{ const r = csv(text('chennai.csv')), C = Object.fromEntries(r[0].map((n, i) => [n, i])), IN = { rice: 'Rice', 'wheat-flour': 'Atta (Wheat)', chickpeas: 'Gram Dal', 'pigeon-peas': 'Tur/Arhar Dal', urad: 'Urad Dal', mung: 'Moong Dal', lentils: 'Masoor Dal', sugar: 'Sugar', milk: 'Milk @', 'peanut-oil': 'Groundnut Oil (Packed)', 'mustard-oil': 'Mustard Oil (Packed)', oil: 'Sunflower Oil (Packed)', 'palm-oil': 'Palm Oil (Packed)', salt: 'Salt Pack (Iodised)', potatoes: 'Potato', onions: 'Onion', tomatoes: 'Tomato', millet: 'Bajra (whole)', sorghum: 'Jowar (whole)', ghee: 'Desi Ghee', butter: 'Butter (Pasteurised)', eggs: 'Eggs', aubergines: 'Brinjal', bananas: 'Banana', ginger: 'Ginger', garlic: 'Garlic' };
  for (const [item, col] of Object.entries(IN)) { const i = C[col], u = r[1][i].toLowerCase(), q = u.startsWith('1 kg') ? 1 : u.startsWith('1 ltr') ? 1 : u.startsWith('dozen') ? 1 : parseFloat(u) / 1000; put('IN', item, +r[2][i] / q * (/oil/.test(item) ? .92 : 1), '2026-12', r.slice(6).filter(l => +l[i] > 0).length, 'india'); } }
// United States, in pounds and gallons
{ const US = { 'wheat-flour': 'Flour, white, all purpose', rice: 'Rice, white, long grain, uncooked', pasta: 'Spaghetti and macaroni', bread: 'Bread, white, pan', beef: 'Ground beef, 100% beef', pork: 'Chops, boneless', chicken: 'Chicken, fresh, whole', eggs: 'Eggs, grade A, large', milk: 'Milk, fresh, whole, fortified', cheese: 'Cheddar cheese, natural', bananas: 'Bananas', oranges: 'Oranges, Navel', lemons: 'Lemons', potatoes: 'Potatoes, white', lettuce: 'Lettuce, iceberg', tomatoes: 'Tomatoes, field grown', beans: 'Beans, dried, any type, all sizes', sugar: 'Sugar, white, all sizes' }, r = csv(text('rich/bls2.csv')), h = Object.fromEntries(r[0].map((n, i) => [n, i]));
  for (const [item, name] of Object.entries(US)) { const x = r.find(l => l[h.item] === name); if (x && x[h.observed] >= '2026') put('US', item, +x[h.price] / (/pound|lb/.test(x[h.unit]) ? .453592 : /gallon/.test(x[h.unit]) ? 3.785 : 1), x[h.observed].slice(0, 7), 0, 'bls'); } }
// Canada, in packets
{ const CA = { 'wheat-flour': ['Wheat flour, 2.5', 2.5], rice: ['White rice, 2 kilograms', 2], pasta: ['Dry or fresh pasta, 500', .5], bread: ['White bread, 675', .675], beef: ['Ground beef, per', 1], pork: ['Pork loin cuts, per', 1], chicken: ['Whole chicken, per', 1], eggs: ['Eggs, 1 dozen', 1], milk: ['Milk, 2 litres', 2], cheese: ['Block cheese, 500', .5], yogurt: ['Yogurt, 500', .5], butter: ['Butter, 454', .454], tuna: ['Canned tuna, 170', .17], apples: ['Apples, per', 1], oranges: ['Oranges, per', 1], bananas: ['Bananas, per', 1], potatoes: ['Potatoes, 4.54', 4.54], 'sweet-potatoes': ['Sweet potatoes, per', 1], tomatoes: ['Tomatoes, per', 1], cabbage: ['Cabbage, per', 1], carrots: ['Carrots, 1.36', 1.36], onions: ['Onions, 1.36', 1.36], pumpkin: ['Squash, per', 1], lentils: ['Dried lentils, 900', .9], beans: ['Dry beans and legumes, 900', .9], groundnuts: ['Peanuts, 450', .45], sugar: ['White sugar, 2', 2], oil: ['Vegetable oil, 3', 3], 'olive-oil': ['Olive oil, 1', 1], fish: ['Salmon, per', 1] }, r = csv(text('rich/x1.csv')), head = r.find(l => l[0].startsWith('Products')), m = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], [mon, y] = head.at(-1).split(' ');
  for (const [item, [name, q]] of Object.entries(CA)) { const x = r.find(l => l[0].startsWith(name)); if (x && +x.at(-1) > 0) put('CA', item, +x.at(-1) / q, `${y}-${String(m.indexOf(mon) + 1).padStart(2, '0')}`, 0, 'statcan'); else notes.push(`Canada: no ${item}`); } }
// United Kingdom
{ const GB = { 'wheat-flour': ['Flour - self-raising', 1.5], rice: ['Rice - basmati or jasmine', .75], oats: ['Oats or porridge', .75], pasta: ['Pasta - dry', .5], bread: ['Bread - sliced white', .8], beef: ['Beef - minced or diced', 1], pork: ['Pork - steak or chops', 1], chicken: ['Chicken - whole', 1], eggs: ['Eggs - free-range', 1], milk: ["Milk - cow's (whole, fresh)", 2.272], cheese: ['Cheese - Cheddar', 1], butter: ['Butter - dairy (block or tub)', .25], tuna: ['Fish - canned tuna', .15], fish: ['Fish - fresh cod', 1], apples: ['Apples - not cooking', 1], bananas: ['Bananas', 1], potatoes: ['Potatoes - white', 1], 'sweet-potatoes': ['Potatoes - sweet', 1], tomatoes: ['Tomatoes', 1], carrots: ['Carrots', 1], onions: ['Onions', 1], sugar: ['Sugar - white', 1], 'olive-oil': ['Oil - olive', .75] }, r = csv(text('rich/gb1.csv')), sizes = Object.fromEntries(csv(text('rich/gb2.csv')).map(l => [l[1], l[10]]));
  for (const [item, [name, q]] of Object.entries(GB)) { const x = r.find(l => l[0] === name), want = item === 'eggs' ? '12 pack' : /oil|milk/.test(item) ? `${q * 1000} ml` : `${q * 1000} g`; if (x && +x.at(-1) > 0 && sizes[name] === want) put('GB', item, +x.at(-1) / q, r[0].at(-1).slice(0, 7), 0, 'ons'); else notes.push(`United Kingdom: no ${item} (${sizes[name]})`); } }
for (const [id, item] of [['DJ', 'oil'], ['KH', 'milk']]) delete prices[id]?.[item];   // four times the usual share: the size of the pack does not fit, and 140 ml packets
if (show === 'raw') { console.log(notes.join('\n')); console.log('currencies skipped', Object.keys(seen).filter(k => seen[k] === 1)); console.log('diet', Object.keys(diet.of).length, 'parts', Object.keys(diet.parts).length, 'countries with prices', Object.keys(prices).length, 'prices', Object.values(prices).reduce((a, p) => a + Object.keys(p).length, 0)); console.log('without diet:', COUNTRIES.filter(c => !diet.of[c.id]).map(c => c.id).join(' ')); for (const id of ['IN', 'US', 'GB', 'CA', 'NG', 'PH', 'SY', 'SL', 'IR', 'LB', 'PK', 'TR']) console.log(id, byId[id].cur[0], JSON.stringify(diet.of[id]), JSON.stringify(prices[id])); process.exit(); }
// 3. Where no price was measured, it is worked out: every food costs about the same share of a healthy day in most countries, so
//    price = day x usual share (the middle of all countries that measure it). Tried out below by leaving out one country after the other.
//    Cleverer ways (purchasing power, the parts of the day, only the nearest countries) were tried too: 35 instead of 40 percent off.
const own = id => diet.of[id] && diet.of[id][0] / rate(diet.of[id][1]) * rate(byId[id].cur[0]), measured = id => Object.keys(prices[id] ?? {});
const shares = (item, without) => Object.keys(prices).filter(id => id !== without && own(id) && prices[id][item]).map(id => prices[id][item][0] / own(id));
const typical = {}, miss = {}, off = (a, b) => Math.abs(Math.log(a / b)), pct = e => Math.round((Math.exp(e) - 1) * 100);
for (const [item] of ITEMS) { const r = shares(item); if (r.length) typical[item] = r.length < 3 ? [round(median(r)), null, null, r.length] : [round(median(r)), round(at(r, .25)), round(at(r, .75)), r.length]; }
// the day of a country with its own prices, in today's money: the middle over its foods (needs five of them)
const level = (id, without) => { const r = measured(id).filter(k => k !== without && typical[k]?.[3] >= 4).map(k => prices[id][k][0] / typical[k][0]); return r.length >= 5 ? [median(r), r.length] : null; };
const all = [[], []]; for (const [item] of ITEMS) { const e = [[], []]; for (const id of Object.keys(prices)) { const p = prices[id][item]?.[0], r = p && shares(item, id); if (!r || r.length < 3) continue; if (own(id)) e[0].push(off(own(id) * median(r), p)); const l = level(id, item); if (l) e[1].push(off(l[0] * median(r), p)); } if (e[0].length) miss[item] = pct(median(e[0])); e.forEach((v, i) => all[i].push(...v)); }
diet.now = {}; for (const id of Object.keys(prices)) { const l = level(id); if (l) diet.now[id] = [round(l[0]), l[1], measured(id).map(k => prices[id][k][1]).sort().at(-1)]; }

// 4. Countries FAO has no day for: by purchasing power from the countries around them, or from the country whose shops and money they share
const pp = id => { const x = ppp.of[id]; if (!x) return null; const [v, , cur] = Array.isArray(x) ? x : [x]; return cur && cur !== byId[id].cur[0] ? v / rate(cur) * rate(byId[id].cur[0]) : v; };
const around = (id, f, without) => { for (const key of ['sub', 'reg']) { const r = COUNTRIES.filter(c => c.id !== without && c.id !== id && c[key] === byId[id][key] && own(c.id) && f(c.id)).map(c => own(c.id) / f(c.id)); if (r.length >= 4) return median(r); } return null; };
const PACIFIC = ['KI', 'MH', 'FM', 'NR', 'PW', 'PG', 'WS', 'SB', 'TO', 'TV', 'VU'], fiji = own('FJ') / pp('FJ');   // measured against Fiji
const TWIN = { AX: 'FI', AS: 'US', AI: 'AG', BQ: 'CW', CX: 'AU', CC: 'AU', CK: 'NZ', FK: 'GB', GF: 'FR', PF: 'FR', GI: 'GB', GP: 'FR', GU: 'US', GG: 'GB', IM: 'GB', JE: 'GB', LI: 'CH', MQ: 'FR', YT: 'FR', MC: 'FR', MS: 'AG', NC: 'FR', NU: 'NZ', NF: 'AU', MP: 'US', PN: 'NZ', RE: 'FR', BL: 'FR', MF: 'FR', SH: 'GB', PM: 'FR', SJ: 'NO', TK: 'NZ', VI: 'US', VA: 'IT', WF: 'FR', EH: 'MA' };
const EMPTY = ['AQ', 'BV', 'TF', 'HM', 'GS', 'IO', 'UM'];   // nobody lives there for good, there are no shops
const tried = COUNTRIES.filter(c => own(c.id) && pp(c.id)).map(c => { const a = around(c.id, pp, c.id); return a && off(a * pp(c.id), own(c.id)); }).filter(x => x !== null);
for (const c of COUNTRIES) if (!diet.of[c.id] && !diet.now[c.id] && !EMPTY.includes(c.id)) {
  const t = TWIN[c.id], a = !t && pp(c.id) && (PACIFIC.includes(c.id) ? fiji : around(c.id, pp)); if (t && own(t)) diet.est[c.id] = [round(own(t) / rate(byId[t].cur[0]) * rate(c.cur[0])), c.cur[0], 'like', t];
  else if (a) diet.est[c.id] = [round(a * pp(c.id)), c.cur[0], 'power'];
  else { const d = around(c.id, i => rate(byId[i].cur[0])); if (d) diet.est[c.id] = [round(d), 'USD', 'region']; }   // no usable exchange rate: in dollars
}
diet.empty = EMPTY;
// The number to show for a country: FAO, unless the prices of this autumn are far away from it (fast inflation) or FAO has none
diet.day = {}; for (const c of COUNTRIES) { const f = diet.of[c.id], n = diet.now[c.id], e = diet.est[c.id], q = f && n && n[0] / own(c.id);
  if (f && !(q > 1.5 || q < .6)) diet.day[c.id] = [f[0], f[1], 'fao', f[2] ?? diet.year]; else if (n) diet.day[c.id] = [n[0], c.cur[0], 'own', n[2], n[1]]; else if (f) diet.day[c.id] = [f[0], f[1], 'fao', f[2] ?? diet.year]; else if (e) diet.day[c.id] = e; }
// what missing foods are worked out from: the level of the own prices, otherwise the day, in the money of the country
diet.level = {}; for (const [id, d] of Object.entries(diet.day)) diet.level[id] = diet.now[id]?.[0] ?? (d[1] === byId[id].cur[0] ? d[0] : d[1] === 'USD' && !rate(byId[id].cur[0]) ? null : d[2] === 'region' ? null : round(d[0] / rate(d[1]) * rate(byId[id].cur[0])));
for (const [id, l] of Object.entries(diet.level)) if (l === null) diet.level[id] = [diet.day[id][0], 'USD'];   // no usable exchange rate: these countries are counted in dollars
// the official exchange rate is far from the one people get when a simple day would cost more than seven dollars there
diet.rateOff = Object.keys(diet.now).filter(id => diet.now[id][0] / rate(byId[id].cur[0]) > 7); diet.rateOff.push(...Object.keys(diet.est).filter(id => diet.est[id][2] === 'region'));
if (show) { console.log(notes.join('\n')); console.log('estimate off by (middle / 4 of 5), from the day:', all.map(v => `${pct(median(v))} % / ${pct(at(v, .8))} % (${v.length})`).join('   with own foods: ')); console.log('day by purchasing power off by', pct(median(tried)), '% /', pct(at(tried, .8)), '%', tried.length);
  console.log('now : FAO', Object.entries(diet.now).filter(([id]) => own(id)).map(([id, n]) => [id, n[0] / own(id)]).sort((a, b) => a[1] - b[1]).map(x => `${x[0]} ${x[1].toFixed(2)}`).join(' ')); console.log('now only', Object.entries(diet.now).filter(([id]) => !own(id)).map(([id, n]) => `${id} ${n[0]} ${byId[id].cur[0]} ${(n[0] / rate(byId[id].cur[0])).toFixed(2)}$`).join('; '));
  console.log('est', Object.entries(diet.est).map(([id, n]) => `${id} ${n[0]} ${n[1]} ${n[2]}${n[3] ?? ''} ${(n[0] / rate(n[1])).toFixed(2)}$`).join('; ')); console.log('missing', COUNTRIES.filter(c => !diet.of[c.id] && !diet.now[c.id] && !diet.est[c.id] && !EMPTY.includes(c.id)).map(c => c.id).join(' ') || 'none');
  console.log('rate off', diet.rateOff.join(' '), '| own instead of FAO', Object.entries(diet.day).filter(([id, d]) => d[2] === 'own' && diet.of[id]).map(x => x[0]).join(' ')); console.log('few', ITEMS.filter(([i]) => !typical[i] || typical[i][3] < 5).map(([i]) => `${i}:${typical[i]?.[3] ?? 0}`).join(' ')); const odd = []; for (const id of Object.keys(prices)) { const l = diet.now[id]?.[0] ?? own(id); for (const k of measured(id)) if (typical[k] && l) { const q = prices[id][k][0] / l / typical[k][0]; if (q > 4 || q < .25) odd.push(`${id} ${k} ${prices[id][k][0]} x${q.toFixed(2)}`); } } console.log('odd', odd.length, odd.join('; ')); }
const LINKS = {
  fao: { name: 'FAO: Cost and affordability of a healthy diet, release of July 2026', link: 'https://www.fao.org/faostat/en/#data/CAHD', copy: 'https://github.com/GuidoCostalonga/open-data', licence: 'CC BY 4.0' },
  wfp: { name: 'World Food Programme: Global food prices', link: 'https://data.humdata.org/dataset/global-wfp-food-prices', copy: 'https://github.com/rasala-srinivas/Global-Food-Price-Shock-Intelligence-Dashboard-Power-BI', licence: 'CC BY-IGO' },
  india: { name: 'Government of India, Department of Consumer Affairs: Daily retail prices, 27 December 2026', link: 'https://fcainfoweb.nic.in/', copy: 'https://github.com/elseasama/OpenDataChennai' },
  bls: { name: 'United States, Bureau of Labor Statistics: Average price data', link: 'https://www.bls.gov/cpi/factsheets/average-prices.htm', copy: 'https://github.com/ACG84/Stiglerizer-3000', licence: 'public domain' },
  statcan: { name: 'Statistics Canada: Monthly average retail prices, table 18-10-0245-01', link: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810024501', copy: 'https://github.com/lazyrunner/guess-the-inflation', licence: 'Statistics Canada Open Licence' },
  ons: { name: 'United Kingdom, Office for National Statistics: Average prices of items', link: 'https://www.ons.gov.uk/economy/inflationandpriceindices/articles/shoppingpricescomparisontool/2023-05-03', copy: 'https://github.com/ONSdigital/cpi-items-actions', licence: 'Open Government Licence 3.0' } };
const { of, est, parts, ...rest } = diet, out = { got: '2027-01-01', diet: { ...rest, fao: of, parts }, items: ITEMS.map(([id, name, per, part]) => ({ id, name, per, part })), prices, typical, miss, off: { day: pct(median(all[0])), dayMost: pct(at(all[0], .8)), own: pct(median(all[1])), ownMost: pct(at(all[1], .8)), power: pct(median(tried)) }, sources: LINKS };
writeFileSync(new URL('data/life/foodcost.json', root), `${JSON.stringify(out)}\n`); console.log('countries', Object.keys(diet.of).length, 'by FAO,', Object.keys(diet.now).filter(id => !diet.of[id]).length, 'by own prices,', Object.keys(diet.est).length, 'estimated;', Object.keys(prices).length, 'countries with', Object.values(prices).reduce((a, p) => a + Object.keys(p).length, 0), 'measured prices;', Math.round(JSON.stringify(out).length / 1024), 'KB');
