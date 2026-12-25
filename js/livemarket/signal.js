// The numbers behind "could it fall in the next hour?". Pure arithmetic without any page code: the very same functions
// were used to learn the weights from a year of past minutes and run in the visitor's browser, so nothing can differ.
//
// one  = the last 61 or more one-minute bars, five = the last 289 or more five-minute bars (typed arrays, newest last):
//        c close, h high, l low, q money traded, b part of it that buyers started. The newest bar may still be growing.
export const NAMES = ['one', 'v60', 'v240', 'v1440', 'v2', 'z1', 'z5', 'z15', 'z60', 'z240', 'a5', 'a60', 'far4', 'far24', 'place', 'rsi', 'busy', 'buy15', 'buy60', 'sin1', 'cos1', 'sin2', 'cos2', 'weekend', 'btc5', 'btc60', 'btcv', 'wide60'];
export const SIZE = NAMES.length, HOUR = 60, DAY = 1440, STEP = 0.01;
const cut = (x, m) => x > m ? m : x < -m ? -m : Number.isNaN(x) ? 0 : x;

// What every other price is compared with: how Bitcoin moves and how many coins fall.
export const calm = { btc5: 0, btc60: 0, btcv: 0, wide60: 0 };

export function look(one, five, time, market = calm, out = new Float64Array(SIZE)) {
  const n = one.c.length - 1, m = five.c.length - 1, p = one.c[n], back = k => Math.log(p / one.c[n - k]);
  let v60 = 0, q15 = 0, q60 = 0, b15 = 0, b60 = 0;
  for (let i = n - 59; i <= n; i++) { const r = Math.log(one.c[i] / one.c[i - 1]); v60 += r * r; q60 += one.q[i]; b60 += one.b[i]; if (i > n - 15) { q15 += one.q[i]; b15 += one.b[i]; } }
  let v4 = 0, v24 = 0, q4 = 0, w4 = 0, q24 = 0, w24 = 0, hi = -Infinity, lo = Infinity, up = 0, down = 0;
  for (let i = m - 287; i <= m; i++) {
    const r = Math.log(five.c[i] / five.c[i - 1]), mid = (five.h[i] + five.l[i] + five.c[i]) / 3, q = five.q[i] + 1e-9;
    v24 += r * r; q24 += q; w24 += q * mid; if (five.h[i] > hi) hi = five.h[i]; if (five.l[i] < lo) lo = five.l[i];
    if (i > m - 48) { v4 += r * r; q4 += q; w4 += q * mid; }
    if (i > m - 14) { if (r > 0) up += r; else down -= r; }
  }
  const s60 = Math.sqrt(v60), s4 = Math.sqrt(v4 / 4), s24 = Math.sqrt(v24 / 24) + 1e-5, L = s => Math.log((s + 2e-4) / STEP);
  const z = k => cut(back(k) / (s24 * Math.sqrt(k / 60)), 6), long = Math.log(p / five.c[m - 48]) / (s24 * 2), day = new Date(time), h = (day.getUTCHours() + day.getUTCMinutes() / 60) / 24 * 2 * Math.PI, w = day.getUTCDay();
  const all = 0.4 * L(s60) + 0.35 * L(s4) + 0.25 * L(s24);
  out.set([1, L(s60), L(s4), L(s24), all * all, z(1), z(5), z(15), z(60), cut(long, 6), Math.abs(z(5)), Math.abs(z(60)),
    cut(Math.log(p / (w4 / q4)) / (s24 * 2), 5), cut(Math.log(p / (w24 / q24)) / (s24 * Math.sqrt(24)), 5), hi > lo ? (p - lo) / (hi - lo) - 0.5 : 0, up + down > 0 ? up / (up + down) - 0.5 : 0,
    cut(Math.log((q15 + 1) / (q24 / 96 + 1)), 4), q15 > 0 ? b15 / q15 - 0.5 : 0, q60 > 0 ? b60 / q60 - 0.5 : 0,
    Math.sin(h), Math.cos(h), Math.sin(2 * h), Math.cos(2 * h), w === 0 || w === 6 ? 1 : 0, market.btc5, market.btc60, market.btcv, market.wide60]);
  return out;
}
// Bitcoin's own line gives the first three; wide60 is the mean hour move of all coins in their own usual steps.
export const fromBitcoin = f => ({ btc5: f[6], btc60: f[8], btcv: f[1] - f[3], wide60: 0 });

export const chance = (weights, f) => { let s = 0; for (let i = 0; i < SIZE; i++) s += weights[i] * f[i]; return 1 / (1 + Math.exp(-s)); };
