// Prepares the price files of market.html from two public files. Run only when the source changes:
//   node tools/market_data.mjs all_stocks_5yr.csv constituents.csv
// Prices: https://github.com/plotly/datasets (all_stocks_5yr.csv, MIT licence), 8 Feb 2013 to 7 Feb 2018.
// Company names and sectors: https://github.com/datasets/s-and-p-500-companies (from Wikipedia, CC BY-SA 4.0).
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import * as M from '../js/market/core.js';

const [prices, companies] = process.argv.slice(2), OUT = new URL('../data/market/', import.meta.url);
const MANY = 240;
// Companies that split into two or whose rows are damaged in the source: a jump there is not a real price move.
const LEFT_OUT = new Set('NI EBAY DISCK DISCA LNT BAX ARNC YUM CAG NWL FLR MRO EFX MPC'.split(' '));
const RENAME = { GE: 'General Electric', GOOGL: 'Alphabet (Google)', AAPL: 'Apple', 'BRK.B': 'Berkshire Hathaway', IR: 'Ingersoll Rand', PCG: 'PG&E', BK: 'BNY', APA: 'Apache' };

const csv = line => { const out = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
const info = new Map(readFileSync(companies, 'utf8').trim().split('\n').slice(1).map(csv).map(r => [r[0], { name: r[1], sector: r[2] }]));
const all = new Map();
for (const line of readFileSync(prices, 'utf8').trim().split('\n').slice(1)) {
  const [date, o, h, l, c, v, name] = line.trim().split(','), row = [M.readDate(date), +o, +h, +l, +c, +v];
  if (row.slice(1).some(x => !(x > 0))) continue;
  if (!all.has(name)) all.set(name, []); all.get(name).push(row);
}
const full = [...all].filter(([k, r]) => r.length === 1259 && info.has(k) && !LEFT_OUT.has(k));
// A broken day: for many shares the whole day lies far away from both the day before and the day after.
const lonely = new Map();
for (const [, r] of full) for (let i = 1; i < r.length - 1; i++) { const [a, b, c] = [r[i - 1], r[i], r[i + 1]], near = Math.abs(c[1] / a[4] - 1) < 0.03; if (near && (b[3] > Math.max(a[2], c[2]) * 1.02 || b[2] < Math.min(a[3], c[3]) * 0.98)) lonely.set(b[0], (lonely.get(b[0]) ?? 0) + 1); }
const broken = [...lonely].filter(([, n]) => n >= 5).map(([d]) => d); console.log('days left out:', broken.map(M.dayText), 'next highest', [...lonely].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([d, n]) => `${M.dayText(d)}: ${n}`));
const list = full.map(([k, r]) => [k, r.filter(x => !broken.includes(x[0]))])
  .filter(([, r]) => !r.some((x, i) => i > 1 && Math.abs(r[i - 1][4] / r[i - 2][4] - 1) > 0.16 && Math.abs(x[4] / r[i - 1][4] - 1) > 0.16 && (r[i - 1][4] - r[i - 2][4]) * (x[4] - r[i - 1][4]) < 0))
  .sort((a, b) => b[1].reduce((s, x) => s + x[4] * x[5], 0) - a[1].reduce((s, x) => s + x[4] * x[5], 0)).slice(0, MANY).sort((a, b) => a[0] < b[0] ? -1 : 1);

const days = list[0][1].map(r => r[0]), n = days.length;
if (list.some(([, r]) => r.length !== n || r.some((x, i) => x[0] !== days[i]))) throw new Error('days differ');
const month = Int32Array.from(days, d => { const x = new Date(d * 864e5); return x.getUTCFullYear() * 12 + x.getUTCMonth(); });
const shares = list.map(([k, r]) => { const f = j => Float64Array.from(r, x => x[j]); return { k, b: { n, o: f(1), h: f(2), l: f(3), c: f(4), v: f(5), month } }; });
const sectors = [...new Set(shares.map(s => info.get(s.k).sector))].sort();

rmSync(OUT, { recursive: true, force: true }); mkdirSync(new URL('s/', OUT), { recursive: true });
let bytes = 0; const put = (name, data) => { writeFileSync(new URL(name, OUT), data); bytes += data.length; };
for (const s of shares) { const p = M.packBars(s.b); put(`s/${s.k}.bin`, p); s.b = { ...M.unpackBars(p.buffer, n), month }; }  // go on with exactly what the page will read

// Rank of every share among all shares by its change over 20 days
const rank = shares.map(() => new Float64Array(n));
for (let t = 20; t < n; t++) { const ch = shares.map((s, i) => [s.b.c[t] / s.b.c[t - 20], i]).sort((a, b) => a[0] - b[0]); ch.forEach(([, i], j) => { rank[i][t] = j / (shares.length - 1); }); }
// One file per year for the big picture: close, money flow, volume against its average, score and state of every share
const years = []; days.forEach((d, i) => { const y = Math.min(2017, new Date(d * 864e5).getUTCFullYear()); if (years.at(-1)?.y !== y) years.push({ y, from: i, to: i }); else years.at(-1).to = i; });
for (const s of shares) { const b = s.b; s.k2 = { flow: M.moneyFlow(b), mid: M.sma(b.c, 50), vol: M.sma(b.v, 20), hi: M.highest(b.h, 250) }; }
for (const y of years) {
  const w = new M.Writer();
  shares.forEach((s, i) => { let p = 0; for (let t = y.from; t <= y.to; t++) { const c = Math.round(s.b.c[t] * 100); w.s(c - p); p = c; }
    for (let t = y.from; t <= y.to; t++) { const f = s.k2.flow[t], v = s.b.v[t] / s.k2.vol[t], q = M.score(s.b, t, rank[i][t], s.k2); w.byte(Number.isNaN(f) ? 0 : 128 + Math.max(-127, Math.min(127, Math.round(f * 200)))); w.byte(Number.isNaN(q) ? 255 : q); w.byte((Number.isNaN(v) ? 0 : Math.max(1, Math.min(63, Math.round(v * 12)))) * 4 + (t >= 20 ? M.state(s.b, t, s.k2.vol) : 0)); } });
  put(`y${y.y}.bin`, Uint8Array.from(w.a));
}
// What happened on which day, for the alert list
const EVENTS = ['New bullish order block', 'New bearish order block', 'Bullish order block touched', 'Bearish order block touched', 'Gap up left open', 'Gap down left open', '20-day high on double volume', 'Highest price of a year', 'Lowest price of a year', '50-day average crosses over the 200-day', '50-day average crosses under the 200-day'];
const ev = days.map(() => []);
shares.forEach(({ b, k2 }, i) => {
  const add = (t, e) => { if (t > 0) ev[t].push([i, e]); };
  for (const z of M.orderBlocks(b)) { add(z.born, z.type === 'bull' ? 0 : 1); if (z.touched > 0) add(z.touched, z.type === 'bull' ? 2 : 3); }
  for (const z of M.gaps(b, { min: 0.6 })) add(z.born, z.type === 'bull' ? 4 : 5);
  const h20 = M.highest(b.h, 20), lo = M.lowest(b.l, 250), a = k2.mid, z = M.sma(b.c, 200);
  for (let t = 21; t < n; t++) { if (b.c[t] > h20[t - 1] && b.v[t] > 2 * k2.vol[t - 1]) add(t, 6); if (b.h[t] > k2.hi[t - 1] && !(b.h[t - 1] > k2.hi[t - 2])) add(t, 7); if (b.l[t] < lo[t - 1] && !(b.l[t - 1] < lo[t - 2])) add(t, 8); if (a[t] > z[t] && a[t - 1] <= z[t - 1]) add(t, 9); if (a[t] < z[t] && a[t - 1] >= z[t - 1]) add(t, 10); }
});
{ const w = new M.Writer(); for (const list of ev) { w.u(list.length); let p = 0; for (const [i, e] of list.sort((x, y) => x[0] - y[0] || x[1] - y[1])) { w.u(i - p); w.byte(e); p = i; } } put('events.bin', Uint8Array.from(w.a)); }
// Every strategy on every share, from day 200 on so that all of them start with the same facts
const mid = x => { const a = [...x].filter(v => !Number.isNaN(v)).sort((p, q) => p - q); return a.length ? a[Math.floor(a.length / 2)] : NaN; }, r4 = x => Number.isNaN(x) ? null : Math.round(x * 1e4) / 1e4;
const FROM = 200, base = shares.map(s => M.test(s.b, M.STRATEGIES[0], { from: FROM }));
const tests = M.STRATEGIES.map(st => { const r = shares.map(s => M.test(s.b, st, { from: FROM })); return { id: st.id, yearly: r4(mid(r.map(x => x.yearly))), low: r4([...r.map(x => x.yearly)].sort((a, b) => a - b)[Math.floor(r.length * 0.1)]), high: r4([...r.map(x => x.yearly)].sort((a, b) => a - b)[Math.floor(r.length * 0.9)]), fall: r4(mid(r.map(x => x.fall))), won: r4(mid(r.map(x => x.won))), trades: mid(r.map(x => x.trades.length)), inMarket: r4(mid(r.map(x => x.inMarket))), beat: r.filter((x, i) => x.total > base[i].total).length, plus: r.filter(x => x.total > 0).length }; });
const index = { source: 'plotly/datasets, all_stocks_5yr.csv (MIT)', from: days[0], days: days.slice(1).map((d, i) => d - days[i]), leftOut: broken, sectors, shares: shares.map(s => [s.k, RENAME[s.k] ?? info.get(s.k).name.replace(/ \((Class|the).*?\)/i, '').replace(/,? (Inc\.?|Corporation|Corp\.?|Company|Co\.|plc|Ltd\.?|Incorporated)$/i, ''), sectors.indexOf(info.get(s.k).sector)]), years, events: EVENTS, testFrom: FROM, cost: 0.001, tests };
put('index.json', JSON.stringify(index));
console.log(shares.length, 'shares', n, 'days', years, Math.round(bytes / 1024), 'KB', 'events', ev.reduce((s, l) => s + l.length, 0));
for (const t of tests) console.log(t.id.padEnd(10), t.yearly, 'fall', t.fall, 'won', t.won, 'trades', t.trades, 'beat hold', t.beat, 'plus', t.plus);
