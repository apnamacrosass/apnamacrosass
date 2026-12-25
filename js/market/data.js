// Loads the prepared price files (made by tools/market_data.mjs) piece by piece: a year only when it is looked at,
// one share only when it is opened.
import { Reader, unpackBars } from './core.js';
const BASE = new URL('../../data/market/', import.meta.url), once = new Map();
const get = (name, read) => { if (!once.has(name)) once.set(name, fetch(new URL(name, BASE)).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return read(r); }).catch(e => { once.delete(name); throw e; })); return once.get(name); };

export const market = { days: [], shares: [], sectors: [], n: 0 };
export async function open() {
  const x = await get('index.json', r => r.json()); if (market.n) return market;
  let d = x.from; const days = [d]; for (const s of x.days) days.push(d += s);
  Object.assign(market, x, { days, n: days.length, month: Int32Array.from(days, t => { const u = new Date(t * 864e5); return u.getUTCFullYear() * 12 + u.getUTCMonth(); }), at: new Map(x.shares.map((s, i) => [s[0], i])) });
  const size = market.shares.length * market.n;
  market.close = new Float32Array(size); market.flow = new Float32Array(size).fill(NaN); market.score = new Uint8Array(size).fill(255); market.vol = new Float32Array(size).fill(NaN); market.state = new Uint8Array(size); market.ready = new Uint8Array(market.years.length);
  return market;
}
const fill = y => async r => {
  const f = new Reader(await r.arrayBuffer()), { from, to } = market.years[y], n = market.n;
  for (let s = 0; s < market.shares.length; s++) {
    let p = 0; for (let t = from; t <= to; t++) { p += f.s(); market.close[s * n + t] = p / 100; }
    for (let t = from; t <= to; t++) { const k = s * n + t, a = f.byte(), q = f.byte(), v = f.byte(); market.flow[k] = a ? (a - 128) / 200 : NaN; market.score[k] = q; market.vol[k] = v >> 2 ? (v >> 2) / 12 : NaN; market.state[k] = v & 3; }
  }
  market.ready[y] = 1; return true;
};
// Makes sure that the days a to z are in memory
export const need = (a, z) => Promise.all(market.years.map((y, i) => y.to < a || y.from > z || market.ready[i] ? null : get(`y${y.y}.bin`, fill(i))));
export const have = (a, z) => market.years.every((y, i) => y.to < a || y.from > z || market.ready[i]);
export const share = symbol => get(`s/${symbol}.bin`, async r => ({ ...unpackBars(await r.arrayBuffer(), market.n), month: market.month, days: market.days, symbol, name: market.shares[market.at.get(symbol)][1] }));
export const events = () => get('events.bin', async r => { const f = new Reader(await r.arrayBuffer()), out = []; for (let t = 0; t < market.n; t++) { const list = [], many = f.u(); let i = 0; for (let k = 0; k < many; k++) { i += f.u(); list.push([i, f.byte()]); } out.push(list); } return out; });
