// "Check it yourself": the visitor's own device fetches the last hours again and counts how often the formula was right.
import { look, chance, calm, fromBitcoin, SIZE } from './signal.js';
import { DOWN } from './numbers.js';
const MIN = 60000, SLOT = 300000, cut = (a, i, n) => Object.fromEntries(['c', 'h', 'l', 'q', 'b'].map(k => [k, a[k].subarray(i - n + 1, i + 1)]));
export async function proof(feed, list, say) {
  const btc = list.find(x => x.id === 'BTC'), names = [btc, ...list.filter(x => x !== btc && x.kind === 'coin').slice(0, 11)].filter(Boolean), data = []; let done = 0;
  const queue = [...names]; await Promise.all(Array.from({ length: 4 }, async () => { for (let x; (x = queue.shift());) { const [one, five] = await Promise.all([feed.history(x, '1m', 1000), feed.history(x, '5m', 600)]); data.push({ x, one, five }); say(`${++done} of ${names.length} names fetched`); } }));
  const b = data.find(d => d.x === btc); if (!b) throw new Error('no Bitcoin prices');
  const at = d => { d.min = new Map(); d.one.t.forEach((t, i) => d.min.set(t, i)); d.slot = new Map(); d.five.t.forEach((t, i) => d.slot.set(t, i)); }; data.forEach(at);
  const first = b.one.t[0] + 76 * MIN, last = b.one.t[b.one.t.length - 1] - 60 * MIN, rows = [], order = [];
  for (let t = Math.ceil(first / SLOT) * SLOT; t <= last; t += SLOT) {
    const now = []; for (const d of data) { const i = d.min.get(t - MIN), j = d.slot.get(t - SLOT); if (i === undefined || j === undefined || i < 75 || j < 288 || i + 60 >= d.one.t.length) continue; const f = new Float64Array(SIZE); look(cut(d.one, i, 76), cut(d.five, j, Math.min(j + 1, 301)), t, calm, f); let hit = false; const p = d.one.c[i] * 0.99; for (let k = i + 1; k <= i + 60; k++) if (d.one.l[k] <= p) { hit = true; break; } now.push({ d, f, hit }); }
    const m = now.find(n => n.d === b); if (!m) continue; const q = fromBitcoin(m.f), wide = now.reduce((s, n) => s + n.f[8], 0) / now.length; for (const n of now) { n.f[24] = q.btc5; n.f[25] = q.btc60; n.f[26] = q.btcv; n.f[27] = wide; n.p = chance(DOWN, n.f); rows.push(n); }
    if (now.length >= 8) { now.sort((x, y) => y.p - x.p); const part = l => l.filter(n => n.hit).length / l.length; order.push([part(now.slice(0, 3)), part(now.slice(-3))]); }
  }
  if (!rows.length) throw new Error('not enough prices'); const mean = (l, f) => l.reduce((s, n) => s + f(n), 0) / l.length, group = (from, to) => { const l = rows.filter(n => n.p >= from && n.p < to); return l.length < 20 ? null : { from, to, n: l.length, said: mean(l, n => n.p), was: mean(l, n => +n.hit) }; };
  return { n: rows.length, names: data.length, from: first, to: last, said: mean(rows, n => n.p), was: mean(rows, n => +n.hit), groups: [[0, 0.1], [0.1, 0.25], [0.25, 0.5], [0.5, 1.01]].map(g => group(...g)).filter(Boolean), top: order.length ? mean(order, o => o[0]) : NaN, low: order.length ? mean(order, o => o[1]) : NaN };
}
