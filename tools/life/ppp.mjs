// Writes data/life/ppp.json: how much money of a country buys what one US dollar buys in the United States (World Bank, purchasing
// power parity for the whole economy). Source: github.com/datasets/ppp, a copy of the World Bank series PA.NUS.PPP, CC BY 4.0.
// Usage: node tools/life/ppp.mjs [file.csv]   (without a file it is fetched)
import { readFileSync, writeFileSync } from 'node:fs';
import { COUNTRIES } from '../../js/data/countries.js';
const SOURCE = 'https://raw.githubusercontent.com/datasets/ppp/main/data/ppp-gdp.csv', root = new URL('../../', import.meta.url);
const csv = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : await (await fetch(SOURCE)).text(), rates = JSON.parse(readFileSync(new URL('data/life/rates.json', root)));
// The World Bank counts some countries in another currency than the table of this site: Bulgaria in euro (since 2026), Somalia, Liberia,
// Palestine and Micronesia in US dollars, Sierra Leone in new leones (1 new = 1000 old).
const CUR = { BG: 'EUR', SO: 'USD', LR: 'USD', PS: 'USD', FM: 'USD' }, TIMES = { SL: 1000 };
const last = {}; for (const line of csv.trim().split('\n').slice(1)) { const m = line.match(/^(?:"(?:[^"]|"")*"|[^,]*),([A-Z]{2}),(\d{4}),([\d.eE+-]+)\s*$/); if (m && +m[3] > 0 && !(last[m[1]]?.year > +m[2])) last[m[1]] = { year: +m[2], v: +m[3] }; }
const newest = Math.max(...Object.values(last).map(x => x.year)), of = {}, gone = [];
for (const c of COUNTRIES) {
  const x = last[c.id]; if (!x) { gone.push(`${c.id} no value`); continue; }
  const cur = CUR[c.id] ?? c.cur?.[0], v = +(x.v * (TIMES[c.id] ?? 1)).toPrecision(6), level = v / rates.of[cur]; // level: prices compared with the United States
  if (x.year < newest - 2) { gone.push(`${c.id} only ${x.year}`); continue; }
  if (!(level > 0.05 && level < 1.5)) { gone.push(`${c.id} does not fit its currency (${level.toFixed(2)})`); continue; }
  if (c.id === 'ZW') { gone.push('ZW currency unclear'); continue; }
  of[c.id] = x.year === newest && !CUR[c.id] ? v : [v, x.year, ...(CUR[c.id] ? [CUR[c.id]] : [])];
}
writeFileSync(new URL('data/life/ppp.json', root), `${JSON.stringify({ year: newest, got: new Date().toISOString().slice(0, 10), from: 'World Bank, PPP conversion factor, GDP (PA.NUS.PPP)', link: 'https://data.worldbank.org/indicator/PA.NUS.PPP', copy: 'https://github.com/datasets/ppp', licence: 'CC BY 4.0', of }).replace(/,"([A-Z]{2})":/g, ',\n"$1":')}\n`);
console.log(newest, Object.keys(of).length, 'countries; left out:', gone.join(', '));
