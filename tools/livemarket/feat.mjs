// builds the learning table with the same functions the page uses. Usage: node feat.mjs coin|token part parts
import fs from 'node:fs'; import { look, SIZE, calm, fromBitcoin } from '../../js/livemarket/signal.js';
const [, , group, part = 0, parts = 1] = process.argv, N = 560160, T0 = Date.UTC(2025, 11, 1), every = 15;
const chosen = JSON.parse(fs.readFileSync('chosen.json')); chosen.coin = chosen.coin.filter(s => s !== 'ANTBUSDT'); if (!chosen.token.includes('ANTBUSDT')) chosen.token.push('ANTBUSDT');
const load = s => { const b = fs.readFileSync(`raw/${s}.f32`), a = new Float32Array(b.buffer, b.byteOffset, b.length / 4), g = k => a.subarray(k * N, (k + 1) * N); return { h: g(0), l: g(1), c: g(2), q: g(3), b: g(4) }; };
const five = o => { const M = N / 5, r = { c: new Float64Array(M), h: new Float64Array(M), l: new Float64Array(M), q: new Float64Array(M), b: new Float64Array(M) }; for (let i = 0; i < M; i++) { let h = -Infinity, l = Infinity, q = 0, b = 0; for (let j = i * 5; j < i * 5 + 5; j++) { h = Math.max(h, o.h[j]); l = Math.min(l, o.l[j]); q += o.q[j]; b += o.b[j]; } r.c[i] = o.c[i * 5 + 4]; r.h[i] = h; r.l[i] = l; r.q[i] = q; r.b[i] = b; } return r; };
const sub = (o, a, z) => ({ c: o.c.subarray(a, z), h: o.h.subarray(a, z), l: o.l.subarray(a, z), q: o.q.subarray(a, z), b: o.b.subarray(a, z) });
const steps = []; for (let i = 1500 - 1; i + 61 < N; i += every) steps.push(i);              // i = last finished minute, always the end of a five-minute bar
const table = (s, market) => { // one row of numbers per step, NaN where history is missing
  const o = load(s), f = five(o), out = new Float32Array(steps.length * SIZE).fill(NaN), row = new Float64Array(SIZE); let bad = -1; const lastBad = new Int32Array(N); for (let i = 0; i < N; i++) { if (!(o.c[i] > 0)) bad = i; lastBad[i] = bad; }
  steps.forEach((i, k) => { if (i - lastBad[i] < 1500 || lastBad[i + 60] > i) return; look(sub(o, i - 60, i + 1), sub(f, (i + 1) / 5 - 289, (i + 1) / 5), T0 + (i + 1) * 60000, market ? market(k) : calm, row); out.set(row, k * SIZE); });
  return [out, o];
};
if (part === 'market') { // Bitcoin and the mean of all coins, needed by everybody
  const btc = table('BTCUSDT')[0], wide = new Float64Array(steps.length), n = new Float64Array(steps.length);
  for (const s of chosen.coin) { const t = table(s)[0]; for (let k = 0; k < steps.length; k++) { const v = t[k * SIZE + 8]; if (!Number.isNaN(v)) { wide[k] += v; n[k]++; } } }
  const m = new Float32Array(steps.length * 4); for (let k = 0; k < steps.length; k++) { const f = btc.subarray(k * SIZE, (k + 1) * SIZE), q = fromBitcoin(f); m.set([q.btc5, q.btc60, q.btcv, n[k] ? wide[k] / n[k] : 0].map(x => x === x ? x : 0), k * 4); }
  fs.writeFileSync('market.f32', Buffer.from(m.buffer)); console.log('market', steps.length, 'steps'); process.exit();
}
const mb = fs.readFileSync('market.f32'), m = new Float32Array(mb.buffer, mb.byteOffset, mb.length / 4), market = k => ({ btc5: m[k * 4], btc60: m[k * 4 + 1], btcv: m[k * 4 + 2], wide60: m[k * 4 + 3] });
const list = chosen[group].filter((s, i) => i % parts === +part && fs.existsSync(`raw/${s}.f32`)), rows = []; let count = 0;
for (const s of list) {
  const [t, o] = table(s, market); const keep = []; steps.forEach((i, k) => { if (t[k * SIZE] === 1) keep.push(k); }); const W = SIZE + 7, out = new Float32Array(keep.length * W);
  keep.forEach((k, r) => { const i = steps[k], p = o.c[i]; let down = 99, up = 99, lo = Infinity, hi = -Infinity; for (let j = 1; j <= 60; j++) { const l = o.l[i + j], h = o.h[i + j]; if (l <= p * 0.99 && down === 99) down = j; if (h >= p * 1.01 && up === 99) up = j; lo = Math.min(lo, l); hi = Math.max(hi, h); }
    out.set(t.subarray(k * SIZE, (k + 1) * SIZE), r * W); out.set([down, up, o.c[i + 60] / p - 1, lo / p - 1, hi / p - 1, i, chosen[group].indexOf(s)], r * W + SIZE); });
  rows.push(Buffer.from(out.buffer)); count += keep.length;
}
fs.writeFileSync(`table_${group}_${part}.f32`, Buffer.concat(rows)); console.log(group, part, list.length, 'names', count, 'rows');
