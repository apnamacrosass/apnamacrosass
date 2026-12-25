// The arithmetic of the market lab. Pure functions, no page and no network, so the same file runs in the
// browser, in the tool that prepares the data and in the tests.
// bars = { n, o, h, l, c, v } with one number per trading day. Averages are NaN until enough days exist.

const nan = n => new Float64Array(n).fill(NaN);
export const sma = (x, k) => { const r = nan(x.length); let s = 0, bad = 0; for (let i = 0; i < x.length; i++) { if (Number.isNaN(x[i])) bad = k; else { s += x[i]; if (bad > 0) bad--; } if (i >= k && !Number.isNaN(x[i - k])) s -= x[i - k]; if (i >= k - 1 && !bad) r[i] = s / k; } return r; };
export const ema = (x, k) => { const r = nan(x.length), a = 2 / (k + 1); let i = 0; while (i < x.length && Number.isNaN(x[i])) i++; if (i + k > x.length) return r; let s = 0; for (let j = i; j < i + k; j++) s += x[j]; let e = s / k; r[i + k - 1] = e; for (let j = i + k; j < x.length; j++) { e += a * (x[j] - e); r[j] = e; } return r; };
// Wilder's average: the one used by RSI, ATR and ADX
export const rma = (x, k) => { const r = nan(x.length); let i = 0; while (i < x.length && Number.isNaN(x[i])) i++; if (i + k > x.length) return r; let s = 0; for (let j = i; j < i + k; j++) s += x[j]; let e = s / k; r[i + k - 1] = e; for (let j = i + k; j < x.length; j++) { e = (e * (k - 1) + x[j]) / k; r[j] = e; } return r; };
export const highest = (x, k) => x.map((_, i) => { if (i < k - 1) return NaN; let m = -Infinity; for (let j = i - k + 1; j <= i; j++) m = Math.max(m, x[j]); return m; });
export const lowest = (x, k) => x.map((_, i) => { if (i < k - 1) return NaN; let m = Infinity; for (let j = i - k + 1; j <= i; j++) m = Math.min(m, x[j]); return m; });
export const stdev = (x, k) => { const m = sma(x, k); return x.map((_, i) => { if (Number.isNaN(m[i])) return NaN; let s = 0; for (let j = i - k + 1; j <= i; j++) s += (x[j] - m[i]) ** 2; return Math.sqrt(s / k); }); };
export const rsi = (x, k = 14) => { const up = nan(x.length), dn = nan(x.length); for (let i = 1; i < x.length; i++) { const d = x[i] - x[i - 1]; up[i] = Math.max(d, 0); dn[i] = Math.max(-d, 0); } const u = rma(up, k), d = rma(dn, k); return x.map((_, i) => Number.isNaN(u[i]) ? NaN : d[i] === 0 ? (u[i] === 0 ? 50 : 100) : 100 - 100 / (1 + u[i] / d[i])); };
export const trueRange = b => b.c.map((_, i) => i ? Math.max(b.h[i] - b.l[i], Math.abs(b.h[i] - b.c[i - 1]), Math.abs(b.l[i] - b.c[i - 1])) : b.h[i] - b.l[i]);
export const atr = (b, k = 14) => rma(trueRange(b), k);
export const macd = (x, a = 12, z = 26, s = 9) => { const f = ema(x, a), g = ema(x, z), line = x.map((_, i) => f[i] - g[i]); return { line, signal: ema(line, s) }; };
// Volume weighted average price of the last k days
export const vwap = (b, k = 20) => { const t = b.c.map((c, i) => (b.h[i] + b.l[i] + c) / 3 * b.v[i]), a = sma(t, k), v = sma(b.v, k); return t.map((_, i) => a[i] / v[i]); };
// Chaikin money flow, -1 to 1: did the shares change hands near the top or near the bottom of each day?
export const moneyFlow = (b, k = 20) => { const m = b.c.map((c, i) => b.h[i] > b.l[i] ? ((c - b.l[i]) - (b.h[i] - c)) / (b.h[i] - b.l[i]) * b.v[i] : 0), a = sma(m, k), v = sma(b.v, k); return m.map((_, i) => v[i] ? a[i] / v[i] : NaN); };
export const obv = b => { const r = new Float64Array(b.n); for (let i = 1; i < b.n; i++) r[i] = r[i - 1] + Math.sign(b.c[i] - b.c[i - 1]) * b.v[i]; return r; };
export const stoch = (b, k = 14, d = 3) => { const h = highest(b.h, k), l = lowest(b.l, k), fast = b.c.map((c, i) => h[i] > l[i] ? (c - l[i]) / (h[i] - l[i]) * 100 : Number.isNaN(h[i]) ? NaN : 50); return { k: fast, d: sma(fast, d) }; };
export const adx = (b, k = 14) => {
  const p = nan(b.n), m = nan(b.n), tr = trueRange(b); tr[0] = NaN;
  for (let i = 1; i < b.n; i++) { const u = b.h[i] - b.h[i - 1], d = b.l[i - 1] - b.l[i]; p[i] = u > d && u > 0 ? u : 0; m[i] = d > u && d > 0 ? d : 0; }
  const t = rma(tr, k), pp = rma(p, k), mm = rma(m, k), up = t.map((x, i) => 100 * pp[i] / x), dn = t.map((x, i) => 100 * mm[i] / x);
  return { up, dn, adx: rma(up.map((u, i) => u + dn[i] ? 100 * Math.abs(u - dn[i]) / (u + dn[i]) : 0).map((x, i) => Number.isNaN(up[i]) ? NaN : x), k) };
};
export const supertrend = (b, k = 10, m = 3) => {
  const a = atr(b, k), line = nan(b.n), up = new Uint8Array(b.n); let hi = NaN, lo = NaN, dir = 1;
  for (let i = 0; i < b.n; i++) {
    if (Number.isNaN(a[i])) continue;
    const mid = (b.h[i] + b.l[i]) / 2, H = mid + m * a[i], L = mid - m * a[i], prev = i ? b.c[i - 1] : b.c[i];
    lo = Number.isNaN(lo) || L > lo || prev < lo ? L : lo; hi = Number.isNaN(hi) || H < hi || prev > hi ? H : hi;
    if (dir > 0 && b.c[i] < lo) { dir = -1; hi = H; } else if (dir < 0 && b.c[i] > hi) { dir = 1; lo = L; }
    line[i] = dir > 0 ? lo : hi; up[i] = dir > 0 ? 1 : 0;
  }
  return { line, up };
};

// ---- Zones -------------------------------------------------------------------------------------------------
// Order block: the last candle against the move before a strong candle that closes beyond the last `look` days.
// Strong = its body is at least `strong` times the average daily range. born = the day the zone becomes known.
// touched = first day the price comes back to it, broken = first day that closes through it.
export function orderBlocks(b, { look = 10, strong = 1.2 } = {}) {
  const a = atr(b, 14), found = [];
  for (let i = Math.max(look, 14); i < b.n; i++) {
    const body = b.c[i] - b.o[i]; if (!(Math.abs(body) >= strong * a[i - 1])) continue;
    const bull = body > 0; let edge = bull ? -Infinity : Infinity;
    for (let j = i - look; j < i; j++) edge = bull ? Math.max(edge, b.h[j]) : Math.min(edge, b.l[j]);
    if (bull ? b.c[i] <= edge : b.c[i] >= edge) continue;
    let k = i - 1; while (k >= i - 5 && (bull ? b.c[k] >= b.o[k] : b.c[k] <= b.o[k])) k--;
    if (k < i - 5 || k < 0) continue;
    const z = { type: bull ? 'bull' : 'bear', at: k, born: i, top: b.h[k], bottom: b.l[k], power: Math.abs(body) / a[i - 1], touched: -1, broken: -1 };
    if (found.some(f => f.type === z.type && f.at === k)) continue;
    follow(b, z); found.push(z);
  }
  return found;
}
// Fair value gap: three candles where the first and the third do not overlap.
export function gaps(b, { min = 0.25 } = {}) {
  const a = atr(b, 14), found = [];
  for (let i = 15; i < b.n; i++) {
    const up = b.l[i] - b.h[i - 2], down = b.l[i - 2] - b.h[i];
    if (up > min * a[i - 1]) { const z = { type: 'bull', at: i - 1, born: i, top: b.l[i], bottom: b.h[i - 2], touched: -1, broken: -1 }; follow(b, z); found.push(z); }
    else if (down > min * a[i - 1]) { const z = { type: 'bear', at: i - 1, born: i, top: b.l[i - 2], bottom: b.h[i], touched: -1, broken: -1 }; follow(b, z); found.push(z); }
  }
  return found;
}
function follow(b, z) {
  for (let j = z.born + 1; j < b.n; j++) {
    if (z.touched < 0 && (z.type === 'bull' ? b.l[j] <= z.top : b.h[j] >= z.bottom)) z.touched = j;
    if (z.type === 'bull' ? b.c[j] < z.bottom : b.c[j] > z.top) { z.broken = j; break; }
  }
}
// What a zone looked like on day t: never uses anything that happened later.
export const zoneOn = (z, t) => z.born > t ? 'unknown' : z.broken >= 0 && z.broken <= t ? 'broken' : z.touched >= 0 && z.touched <= t ? 'tested' : 'fresh';

// Turning points: a high (low) with k lower highs (higher lows) on both sides. Known only k days later.
export function swings(b, k = 5) {
  const out = [];
  for (let i = k; i < b.n - k; i++) {
    let hi = true, lo = true;
    for (let j = i - k; j <= i + k && (hi || lo); j++) { if (j === i) continue; if (b.h[j] >= b.h[i]) hi = false; if (b.l[j] <= b.l[i]) lo = false; }
    if (hi) out.push({ i, price: b.h[i], high: true, known: i + k }); if (lo) out.push({ i, price: b.l[i], high: false, known: i + k });
  }
  return out;
}
// Nearest support below and two resistances above the close of day t, from turning points of the last 250 days.
export function levels(b, t, sw = swings(b)) {
  const now = b.c[t], known = sw.filter(s => s.known <= t && s.i > t - 250), below = known.filter(s => s.price < now * 0.998).map(s => s.price).sort((x, y) => y - x), above = known.filter(s => s.price > now * 1.002).map(s => s.price).sort((x, y) => x - y);
  const r1 = above[0] ?? NaN, r2 = above.find(p => p > r1 * 1.01) ?? NaN;
  return { support: below[0] ?? NaN, r1, r2 };
}

// ---- Strategies --------------------------------------------------------------------------------------------
// want(b) gives for every day 1 = own the share, 0 = do not, decided with prices up to that day's close.
// The test buys or sells at the NEXT day's opening price, so no strategy can see the future.
const hold = (n, enter, leave) => { const w = new Uint8Array(n); let on = 0; for (let i = 0; i < n; i++) { if (!on && enter(i)) on = 1; else if (on && leave(i)) on = 0; w[i] = on; } return w; };
const above = (x, y) => i => x[i] > y[i];
const forDays = (n, enter, days, stop = () => false) => { const w = new Uint8Array(n); let left = 0; for (let i = 0; i < n; i++) { if (left > 0) { left--; if (stop(i)) left = 0; } if (!left && enter(i)) left = days; w[i] = left > 0 ? 1 : 0; } return w; };
const zoneTrade = (b, zones, days) => { const start = new Map(); for (const z of zones) if (z.type === 'bull' && z.touched > 0 && z.touched !== z.broken && !start.has(z.touched)) start.set(z.touched, z); let z = null; return forDays(b.n, i => { if (start.has(i)) { z = start.get(i); return true; } return false; }, days, i => z && b.c[i] < z.bottom); };

export const STRATEGIES = [
  { id: 'hold', name: 'Buy once and hold', kind: 'Base', how: 'Buy on the first day and do nothing. Every other strategy has to beat this one.', want: b => new Uint8Array(b.n).fill(1) },
  { id: 'sma2050', name: 'Averages 20 and 50 cross', kind: 'Trend', how: 'Own the share while the 20-day average is above the 50-day average.', want: b => { const x = sma(b.c, 20), y = sma(b.c, 50); return b.c.map((_, i) => x[i] > y[i] ? 1 : 0); } },
  { id: 'golden', name: 'Golden cross 50 and 200', kind: 'Trend', how: 'Own the share while the 50-day average is above the 200-day average.', want: b => { const x = sma(b.c, 50), y = sma(b.c, 200); return b.c.map((_, i) => x[i] > y[i] ? 1 : 0); } },
  { id: 'ema921', name: 'Fast averages 9 and 21', kind: 'Trend', how: 'Own the share while the 9-day exponential average is above the 21-day one.', want: b => { const x = ema(b.c, 9), y = ema(b.c, 21); return b.c.map((_, i) => x[i] > y[i] ? 1 : 0); } },
  { id: 'over200', name: 'Price above its 200-day average', kind: 'Trend', how: 'Own the share only while the price closes above its 200-day average.', want: b => { const y = sma(b.c, 200); return b.c.map((c, i) => c > y[i] ? 1 : 0); } },
  { id: 'macd', name: 'MACD 12, 26, 9', kind: 'Trend', how: 'Own the share while the MACD line is above its signal line.', want: b => { const m = macd(b.c); return b.c.map((_, i) => m.line[i] > m.signal[i] ? 1 : 0); } },
  { id: 'super', name: 'Supertrend 10, 3', kind: 'Trend', how: 'Follow a line three average ranges away from the price until the price closes on the other side.', want: b => supertrend(b).up },
  { id: 'adx', name: 'Strong trend only (ADX)', kind: 'Trend', how: 'Buy when buyers lead and ADX is above 20. Leave when sellers lead.', want: b => { const a = adx(b); return hold(b.n, i => a.adx[i] > 20 && a.up[i] > a.dn[i], i => a.up[i] < a.dn[i]); } },
  { id: 'turtle20', name: 'Turtle breakout 20 and 10', kind: 'Breakout', how: 'Buy a close above the highest price of 20 days. Sell a close below the lowest price of 10 days.', want: b => { const h = highest(b.h, 20), l = lowest(b.l, 10); return hold(b.n, i => b.c[i] > h[i - 1], i => b.c[i] < l[i - 1]); } },
  { id: 'turtle55', name: 'Slow breakout 55 and 20', kind: 'Breakout', how: 'The same idea with 55 days in and 20 days out.', want: b => { const h = highest(b.h, 55), l = lowest(b.l, 20); return hold(b.n, i => b.c[i] > h[i - 1], i => b.c[i] < l[i - 1]); } },
  { id: 'volbreak', name: 'Breakout on double volume', kind: 'Breakout', how: 'Buy a 20-day high only when twice the usual number of shares changed hands. Sell below the 20-day average.', want: b => { const h = highest(b.h, 20), v = sma(b.v, 20), m = sma(b.c, 20); return hold(b.n, i => b.c[i] > h[i - 1] && b.v[i] > 2 * v[i - 1], i => b.c[i] < m[i]); } },
  { id: 'squeeze', name: 'Bollinger squeeze', kind: 'Breakout', how: 'Wait until the bands are the narrowest of 100 days, buy a close above the upper band, sell below the middle.', want: b => { const m = sma(b.c, 20), s = stdev(b.c, 20), w = s.map((x, i) => x / m[i]), lo = lowest(w, 100); let calm = -99; return hold(b.n, i => { if (w[i] <= lo[i] * 1.1) calm = i; return i - calm <= 10 && b.c[i] > m[i] + 2 * s[i]; }, i => b.c[i] < m[i]); } },
  { id: 'keltner', name: 'Keltner channel breakout', kind: 'Breakout', how: 'Buy a close two average ranges above the 20-day exponential average, sell below that average.', want: b => { const m = ema(b.c, 20), a = atr(b, 10); return hold(b.n, i => b.c[i] > m[i] + 2 * a[i], i => b.c[i] < m[i]); } },
  { id: 'inside', name: 'Inside day breakout', kind: 'Breakout', how: 'After a day that stays inside the day before it, buy a close above that small range. Keep it 10 days.', want: b => forDays(b.n, i => i > 1 && b.h[i - 1] < b.h[i - 2] && b.l[i - 1] > b.l[i - 2] && b.c[i] > b.h[i - 2], 10) },
  { id: 'rsi', name: 'RSI 30 and 70', kind: 'Bounce', how: 'Buy when RSI climbs back over 30, sell when it reaches 70.', want: b => { const r = rsi(b.c); return hold(b.n, i => r[i - 1] < 30 && r[i] >= 30, i => r[i] >= 70); } },
  { id: 'rsi2', name: 'Short dip in a long rise', kind: 'Bounce', how: 'Price above its 200-day average and 2-day RSI under 10: buy. Sell above the 5-day average.', want: b => { const r = rsi(b.c, 2), y = sma(b.c, 200), f = sma(b.c, 5); return hold(b.n, i => b.c[i] > y[i] && r[i] < 10, i => b.c[i] > f[i]); } },
  { id: 'boll', name: 'Bollinger band bounce', kind: 'Bounce', how: 'Buy a close under the lower band, sell at the middle line.', want: b => { const m = sma(b.c, 20), s = stdev(b.c, 20); return hold(b.n, i => b.c[i] < m[i] - 2 * s[i], i => b.c[i] >= m[i]); } },
  { id: 'stoch', name: 'Stochastic 14, 3', kind: 'Bounce', how: 'Buy when the fast line crosses up under 20, sell when it crosses down over 80.', want: b => { const s = stoch(b), u = above(s.k, s.d); return hold(b.n, i => s.k[i] < 25 && u(i) && !u(i - 1), i => s.k[i] > 75 && !u(i) && u(i - 1)); } },
  { id: 'three', name: 'Three red days', kind: 'Bounce', how: 'Buy after three falling days in a row, sell after the first rising day.', want: b => hold(b.n, i => i > 2 && b.c[i] < b.c[i - 1] && b.c[i - 1] < b.c[i - 2] && b.c[i - 2] < b.c[i - 3], i => b.c[i] > b.c[i - 1]) },
  { id: 'gapdown', name: 'Buy the morning gap', kind: 'Bounce', how: 'The day opened 2% lower but closed above its opening price: buy and keep it 5 days.', want: b => forDays(b.n, i => i > 0 && b.o[i] < b.c[i - 1] * 0.98 && b.c[i] > b.o[i], 5) },
  { id: 'momentum', name: 'Half-year momentum', kind: 'Momentum', how: 'Own the share while it costs more than 126 trading days ago.', want: b => b.c.map((c, i) => i >= 126 && c > b.c[i - 126] ? 1 : 0) },
  { id: 'obv', name: 'Volume trend (OBV)', kind: 'Volume', how: 'Own the share while on-balance volume is above its own 20-day average.', want: b => { const o = obv(b), m = sma(o, 20); return o.map((x, i) => x > m[i] ? 1 : 0); } },
  { id: 'flow', name: 'Money flow above 0.05', kind: 'Volume', how: 'Own the share while 20-day Chaikin money flow is above 0.05, leave under -0.05.', want: b => { const m = moneyFlow(b); return hold(b.n, i => m[i] > 0.05, i => m[i] < -0.05); } },
  { id: 'vwap', name: 'Above the 20-day VWAP', kind: 'Volume', how: 'Own the share while it closes above the average price paid in the last 20 days.', want: b => { const w = vwap(b); return b.c.map((c, i) => c > w[i] ? 1 : 0); } },
  { id: 'block', name: 'Order block retest', kind: 'Zones', how: 'Buy when the price comes back to a bullish order block. Keep it 20 days, leave at once if a day closes under the block.', want: b => zoneTrade(b, orderBlocks(b), 20) },
  { id: 'fvg', name: 'Fair value gap retest', kind: 'Zones', how: 'Buy when the price comes back into a bullish gap. Keep it 20 days, leave at once if a day closes under the gap.', want: b => zoneTrade(b, gaps(b), 20) },
  { id: 'month', name: 'Turn of the month', kind: 'Calendar', how: 'Own the share only from 4 trading days before the end of a month to the 3rd trading day of the next.', want: b => { const m = b.month, w = new Uint8Array(b.n); if (!m) return w; for (let i = 0; i < b.n; i++) { let s = i; while (s > 0 && m[s - 1] === m[i]) s--; let e = i; while (e < b.n - 1 && m[e + 1] === m[i]) e++; w[i] = (i - s < 3 && s > 0) || (e - i < 4 && e < b.n - 1) ? 1 : 0; } return w; } },
];

// Runs one strategy. cost = part of the money lost on every purchase and every sale (0.001 = 0.1%).
export function test(b, strategy, { cost = 0.001, from = 0, to = b.n - 1 } = {}) {
  const want = strategy.id === 'hold' ? new Uint8Array(b.n).fill(1) : strategy.want(b), curve = new Float64Array(to - from + 1), trades = [];
  let cash = 1, shares = 0, open = null, days = 0, peak = 1, fall = 0;
  for (let i = from; i <= to; i++) {
    const yes = i > from ? want[i - 1] : strategy.id === 'hold' ? 1 : 0;
    if (yes && !shares) { shares = cash * (1 - cost) / b.o[i]; open = { in: i, price: b.o[i], money: cash }; cash = 0; }
    else if (!yes && shares) { cash = shares * b.o[i] * (1 - cost); trades.push({ ...open, out: i, end: b.o[i], gain: cash / open.money - 1 }); shares = 0; open = null; }
    if (shares) days++;
    const worth = cash + shares * b.c[i]; curve[i - from] = worth; peak = Math.max(peak, worth); fall = Math.max(fall, 1 - worth / peak);
  }
  if (shares) { const worth = shares * b.c[to] * (1 - cost); trades.push({ ...open, out: to, end: b.c[to], gain: worth / open.money - 1, still: true }); curve[curve.length - 1] = worth; }
  const years = (to - from + 1) / 252, end = curve.at(-1), won = trades.filter(t => t.gain > 0).length;
  return { curve, trades, total: end - 1, yearly: end ** (1 / years) - 1, fall, won: trades.length ? won / trades.length : NaN, inMarket: days / (to - from + 1) };
}

// How strong the buying looks on day t, 0 to 100, from five plain facts. `rank` = part of all shares it beat in 20 days (0 to 1).
export function score(b, t, rank, k = {}) {
  const flow = k.flow ?? moneyFlow(b), mid = k.mid ?? sma(b.c, 50), vol = k.vol ?? sma(b.v, 20), hi = k.hi ?? highest(b.h, 250);
  if (t < 50) return NaN;
  const top = Number.isNaN(hi[t]) ? Math.max(...b.h.slice(0, t + 1)) : hi[t], c = (x, a, z) => Math.min(1, Math.max(0, (x - a) / (z - a)));
  const parts = [30 * c(flow[t], -0.25, 0.25), 25 * rank, 20 * c(b.c[t] / mid[t] - 1, -0.08, 0.08), 10 * c(b.v[t] / vol[t] * Math.sign(b.c[t] - b.c[t - 1] || 1), -2, 2), 15 * c(b.c[t] / top, 0.75, 1)];
  return Math.round(parts.reduce((s, x) => s + x, 0));
}
// Price and volume of the last 5 days against the 20-day average: four plain states.
export function state(b, t, vol = sma(b.v, 20)) { const up = b.c[t] >= b.c[Math.max(0, t - 5)], v = (b.v[t] + b.v[t - 1] + b.v[t - 2] + b.v[t - 3] + b.v[t - 4]) / 5 > vol[t]; return up ? (v ? 0 : 1) : v ? 2 : 3; }
export const STATES = ['Buyers strong', 'Rise on low volume', 'Sellers strong', 'Fall on low volume'];

// How many shares to buy so that a wrong trade costs only `risk` of the money.
export function size({ money, risk, entry, stop }) { const each = Math.abs(entry - stop); if (!(each > 0) || !(money > 0)) return { shares: 0, loses: 0, needs: 0 }; const shares = Math.max(0, Math.min(Math.floor(money * risk / each), Math.floor(money / entry))); return { shares, loses: shares * each, needs: shares * entry }; }
export const breakEven = reward => 1 / (1 + reward);

// ---- Files -------------------------------------------------------------------------------------------------
// Numbers are stored as small differences: 7 bits per byte, the highest bit says that another byte follows.
export class Reader {
  constructor(buffer) { this.b = new Uint8Array(buffer); this.i = 0; }
  u() { let x = 0, m = 1, c; do { c = this.b[this.i++]; x += (c & 127) * m; m *= 128; } while (c > 127); return x; }
  s() { const x = this.u(); return x % 2 ? -(x + 1) / 2 : x / 2; }
  byte() { return this.b[this.i++]; }
}
export class Writer {
  constructor() { this.a = []; }
  u(x) { while (x > 127) { this.a.push(x % 128 + 128); x = Math.floor(x / 128); } this.a.push(x); }
  s(x) { this.u(x < 0 ? -x * 2 - 1 : x * 2); }
  byte(x) { this.a.push(x & 255); }
}
// One share: open, high, low, close in cents and volume in hundreds.
export function packBars(b) { const w = new Writer(), k = x => Math.round(x * 100); let p = 0; for (let i = 0; i < b.n; i++) { const o = k(b.o[i]), c = k(b.c[i]), h = Math.max(k(b.h[i]), o, c), l = Math.min(k(b.l[i]), o, c); w.s(o - p); w.s(c - o); w.u(h - Math.max(o, c)); w.u(Math.min(o, c) - l); w.u(Math.round(b.v[i] / 100)); p = c; } return Uint8Array.from(w.a); }
export function unpackBars(buffer, n) { const r = new Reader(buffer), b = { n, o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), v: new Float64Array(n) }; let p = 0; for (let i = 0; i < n; i++) { const o = p + r.s(), c = o + r.s(), h = Math.max(o, c) + r.u(), l = Math.min(o, c) - r.u(); b.o[i] = o / 100; b.c[i] = c / 100; b.h[i] = h / 100; b.l[i] = l / 100; b.v[i] = r.u() * 100; p = c; } return b; }

// Reads a price file the visitor opens: NSE, BSE, Yahoo and most brokers use one line per day with a heading line.
export function readCsv(text) {
  const rows = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(x => x.trim()).map(line => { const out = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') q = !q; else if (!q && (ch === ',' || ch === ';' || ch === '\t')) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; });
  if (rows.length < 3) throw new Error('This file has no price rows.');
  const at = rows.findIndex(r => r.some(x => /date|timestamp/i.test(x)) && r.some(x => /close|ltp/i.test(x))); if (at < 0) throw new Error('No heading line with "Date" and "Close" was found in this file.');
  const head = rows[at].map(x => x.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim());
  const find = (...names) => { for (const n of names) { const i = head.findIndex(h => h === n); if (i >= 0) return i; } for (const n of names) { const i = head.findIndex(h => h.startsWith(n) && !h.startsWith('prev')); if (i >= 0) return i; } return -1; };
  const col = { d: find('date', 'timestamp'), o: find('open', 'open price'), h: find('high', 'high price'), l: find('low', 'low price'), c: find('close', 'close price', 'ltp', 'last'), v: find('volume', 'total traded quantity', 'no of shares', 'shares traded', 'vol') };
  if (Math.min(col.d, col.o, col.h, col.l, col.c) < 0) throw new Error('The file needs the columns Date, Open, High, Low and Close.');
  const num = x => { const n = parseFloat(String(x ?? '').replace(/[,\s₹$]/g, '')); return Number.isFinite(n) ? n : NaN; };
  const list = []; for (const r of rows.slice(at + 1)) { const day = readDate(r[col.d]), v = [col.o, col.h, col.l, col.c].map(i => num(r[i])); if (day === null || v.some(x => !(x > 0))) continue; list.push([day, ...v, col.v >= 0 ? num(r[col.v]) || 0 : 0]); }
  list.sort((x, y) => x[0] - y[0]); const clean = list.filter((r, i) => !i || r[0] !== list[i - 1][0]); if (clean.length < 60) throw new Error(`Only ${clean.length} usable days were found. At least 60 are needed.`);
  const n = clean.length, f = k => Float64Array.from(clean, r => r[k]);
  return { n, days: clean.map(r => r[0]), o: f(1), h: Float64Array.from(clean, r => Math.max(r[1], r[2], r[4])), l: Float64Array.from(clean, r => Math.min(r[1], r[3], r[4])), c: f(4), v: f(5), skipped: rows.length - at - 1 - n };
}
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
// Days since 1970. Knows 2024-01-31, 31-Jan-2024, 31/01/2024, 31-01-2024 and "Jan 31, 2024".
export function readDate(s) {
  s = String(s ?? '').trim(); let y, m, d, t;
  if ((t = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/))) [, y, m, d] = t.map(Number);
  else if ((t = s.match(/^(\d{1,2})[-/ ]([a-z]{3})[a-z]*[-/ ,]+(\d{2,4})/i))) { d = +t[1]; m = MONTHS.indexOf(t[2].toLowerCase()) + 1; y = +t[3]; }
  else if ((t = s.match(/^([a-z]{3})[a-z]* (\d{1,2}),? (\d{4})/i))) { m = MONTHS.indexOf(t[1].toLowerCase()) + 1; d = +t[2]; y = +t[3]; }
  else if ((t = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) { d = +t[1]; m = +t[2]; y = +t[3]; if (m > 12) [d, m] = [m, d]; }
  else return null;
  if (y < 100) y += 2000; if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null; return Math.round(Date.UTC(y, m - 1, d) / 864e5);
}
export const dayText = d => { const x = new Date(d * 864e5); return `${x.getUTCDate()} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
