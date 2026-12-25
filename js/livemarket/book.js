// The memory of the page: the last 76 minutes and 25 hours of every name, renewed each second, and what follows from them.
import { look, chance, fromBitcoin, calm, SIZE } from './signal.js';
import { DOWN, UP, SIDE, USUAL, COINS, GOLD, SHARES } from './numbers.js';
export const ONE = 76, FIVE = 301, SECS = 900, MIN = 60000, SLOT = 300000;
const BACK = 36, KEYS = ['t', 'o', 'h', 'l', 'c', 'q', 'b'];
export const ALL = [
  ...COINS.map(([id, name]) => ({ id, tag: id, name, pair: `${id}USDT`, kind: 'coin' })),
  ...GOLD.map(([id, name]) => ({ id, tag: { PAXG: 'GOLD', XAUT: 'XAUT', EUR: 'EURO' }[id], name, pair: `${id}USDT`, kind: 'gold' })),
  ...SHARES.map(([id, name]) => ({ id: `${id}B`, tag: id, name, pair: `${id}BUSDT`, kind: 'share' })),
];
const empty = n => Object.fromEntries(KEYS.map(k => [k, new Float64Array(n)]));
const fresh = x => ({ ...x, price: NaN, dir: 0, at: 0, open: NaN, high: NaN, low: NaN, turn: NaN, secs: new Float64Array(SECS).fill(NaN), one: null, five: null, f: new Float64Array(SIZE), down: NaN, up: NaN, side: NaN, usualHour: NaN, hour: NaN, above: NaN, often: NaN, ready: false, told: {}, trail: [] });
const push = (a, t) => { const n = a.t.length - 1, c = a.c[n]; for (const k of KEYS) a[k].copyWithin(0, 1); a.t[n] = t; a.o[n] = a.h[n] = a.l[n] = a.c[n] = c; a.q[n] = a.b[n] = 0; };

export class Book {
  constructor(list, on) { this.list = list.map(fresh); this.by = new Map(this.list.map(x => [x.id, x])); this.on = on; this.skew = null; this.beats = 0; this.told = {}; }
  now() { return Date.now() + (this.skew ?? 0); }
  clock(time) { if (!Number.isFinite(time)) return; const d = time - Date.now(); if (this.skew === null || d > this.skew || d < this.skew - 5000) this.skew = d; }                          // the exchange's own clock: a phone may be minutes wrong
  tick(id, d) { const x = this.by.get(id); if (!x || !(d.price > 0)) return; this.clock(d.time); x.dir = d.price > x.price ? 1 : d.price < x.price ? -1 : x.dir; x.moved = x.moved || d.price !== x.price; x.price = d.price; x.at = Date.now(); x.open = d.open; x.high = d.high; x.low = d.low; x.turn = d.turn; this.last(x, d.price); }
  last(x, p) { const a = x.one; if (!a) return; for (const s of [a, x.five]) { const n = s.t.length - 1; s.c[n] = p; if (p > s.h[n]) s.h[n] = p; if (p < s.l[n]) s.l[n] = p; } }
  // the past of one name from the exchange, then the stream continues it
  load(id, one, five) {
    const x = this.by.get(id); if (!x || one.t.length < 62 || five.t.length < 290) return false;
    const fit = (a, n, step) => { const r = empty(n), m = a.t.length; for (let i = 0; i < n; i++) { const j = m - n + i; for (const k of KEYS) r[k][i] = j >= 0 ? a[k][j] : k === 't' ? a.t[0] + j * step : k === 'q' || k === 'b' ? 0 : a.o[0]; } return r; };
    x.one = fit(one, ONE, MIN); x.five = fit(five, FIVE, SLOT); if (!(x.price > 0)) { x.price = x.one.c[ONE - 1]; x.at = Date.now(); } if (!(x.open > 0)) { x.open = x.five.o[FIVE - 289]; x.turn = x.five.q.slice(-288).reduce((s, v) => s + v, 0); }
    x.ready = true; this.count(x); this.recent(x); return true;
  }
  bar(id, k) {
    const x = this.by.get(id); if (!x || !(k.c > 0)) return; this.clock(k.time); if (!(x.at > Date.now() - 1500 && x.price > 0)) { x.dir = k.c > x.price ? 1 : k.c < x.price ? -1 : x.dir; x.moved = x.moved || k.c !== x.price; x.price = k.c; x.at = Date.now(); }
    const a = x.one, n = ONE - 1; if (!a || k.t < a.t[n]) return; if (k.t - a.t[n] > 5 * MIN) { x.gap = true; return; } this.roll(x, k.t); a.o[n] = k.o; a.h[n] = k.h; a.l[n] = k.l; a.c[n] = k.c; a.q[n] = k.q; a.b[n] = k.b; this.slot(x);
  }
  roll(x, t) { while (x.one.t[ONE - 1] < t) push(x.one, x.one.t[ONE - 1] + MIN); }
  slot(x) { const a = x.one, z = x.five, m = FIVE - 1, s = Math.floor(a.t[ONE - 1] / SLOT) * SLOT; let grown = false; while (z.t[m] < s) { push(z, z.t[m] + SLOT); grown = true; }
    let h = -Infinity, l = Infinity, q = 0, b = 0, o = NaN; for (let i = ONE - 6; i < ONE; i++) if (a.t[i] >= s) { if (Number.isNaN(o)) o = a.o[i]; h = Math.max(h, a.h[i]); l = Math.min(l, a.l[i]); q += a.q[i]; b += a.b[i]; } z.o[m] = o; z.h[m] = h; z.l[m] = l; z.c[m] = a.c[ONE - 1]; z.q[m] = q; z.b[m] = b; if (grown) this.count(x); }
  // of all moments of the last 23 hours: after how many did the price fall 1% or more within the hour? Simply counted.
  count(x) { const z = x.five, m = FIVE - 1; let n = 0, k = 0; for (let i = m - 288; i <= m - 12; i++) { const p = z.c[i] * 0.99; n++; for (let j = i + 1; j <= i + 12; j++) if (z.l[j] <= p) { k++; break; } } x.often = k / n; }
  // big moves of the last three hours, so that the list of events is not empty when the page opens
  recent(x) { const z = x.five; let v = 0; for (let i = FIVE - 288; i < FIVE; i++) v += Math.log(z.c[i] / z.c[i - 1]) ** 2; const step = Math.sqrt(v / 288) + 1e-6; let hi = -Infinity, lo = Infinity; for (let i = 0; i < FIVE - BACK; i++) { hi = Math.max(hi, z.h[i]); lo = Math.min(lo, z.l[i]); }
    for (let i = FIVE - BACK; i < FIVE - 1; i++) { const r = Math.log(z.c[i] / z.c[i - 1]) / step, time = z.t[i] + SLOT, old = true; if (r <= -3) this.event(x, r <= -5.9 ? 'bigfall' : r <= -4 ? 'fall' : 'dip', z.c[i] / z.c[i - 1] - 1, time, old); else if (r >= 3) this.event(x, r >= 5.9 ? 'bigjump' : r >= 4 ? 'jump' : 'hop', z.c[i] / z.c[i - 1] - 1, time, old); if (z.h[i] > hi) { hi = z.h[i]; this.event(x, 'top', hi, time, old); } if (z.l[i] < lo) { lo = z.l[i]; this.event(x, 'bottom', lo, time, old); } } }
  event(x, kind, value, time, old = false) { const who = x ?? this, same = { bigfall: 'fall', dip: 'fall', hop: 'jump', bigjump: 'jump' }[kind] ?? kind, rank = { dip: 1, hop: 1, fall: 2, jump: 2, bigfall: 3, bigjump: 3 }[kind] ?? 1, was = who.told[same]; if (was && time - was.time < 30 * MIN && rank <= was.rank) return; who.told[same] = { time, rank }; this.on({ x, kind, value, time, old, price: x?.price }); }

  step() {
    const now = this.now(), sec = Math.floor(now / 1000), minute = Math.floor(now / MIN) * MIN; let sum = 0, n = 0; this.beats++;
    for (const x of this.list) {
      if (!(x.price > 0)) continue; const gap = sec - (x.sec ?? sec - 1); for (let s = Math.max(sec - gap + 1, sec - SECS + 1); s <= sec; s++) x.secs[s % SECS] = x.price; x.sec = sec;
      if (!x.ready || x.gap || this.skew === null) continue; const late = minute - x.one.t[ONE - 1]; if (late > 5 * MIN) { x.gap = true; continue; } if (late > 0) { this.roll(x, minute); this.slot(x); } look(x.one, x.five, now, calm, x.f); if (x.kind === 'coin') { sum += x.f[8]; n++; }
    }
    const btc = this.by.get('BTC'), m = btc?.ready ? fromBitcoin(btc.f) : calm, wide = n ? sum / n : 0;
    if (this.skew === null) return [];   // before the first message of the stream the exchange's time is unknown, and this device's clock may be wrong
    for (const x of this.list) {
      if (!x.ready || x.gap) continue; const f = x.f; f[24] = m.btc5; f[25] = m.btc60; f[26] = m.btcv; f[27] = wide; x.down = chance(DOWN, f); x.up = chance(UP, f); x.side = chance(SIDE, f);
      x.usualHour = Math.max(1e-5, Math.exp(f[3]) * 0.01 - 2e-4); x.hour = Math.max(0, Math.exp(f[1]) * 0.01 - 2e-4); x.above = Math.exp(f[13] * x.usualHour * 4.898979) - 1; x.days = f[13];
      if (this.beats > 3) this.watch(x, now); if (this.beats % 5 === 0) { x.trail.push([x.down, x.above]); if (x.trail.length > 60) x.trail.shift(); }
    }
    const live = this.list.filter(x => x.ready && !x.gap && !Number.isNaN(x.down)), falls = live.filter(x => this.change(x, 5) < 0).length; if (live.length > 20 && this.beats > 3) { const s = falls / live.length; if (s >= 0.85) this.event(null, 'allfall', [falls, live.length], now); if (s <= 0.15) this.event(null, 'allrise', [live.filter(x => this.change(x, 5) > 0).length, live.length], now); }
    return this.list.filter(x => x.price > 0 && !x.gap);   // a name without its past still shows its price and what it did since
  }
  watch(x, now) {
    const f = x.f, z = f[6], z1 = this.change(x, 5), a = x.five, m = FIVE - 1;
    if (z <= -3) this.event(x, z <= -5.9 ? 'bigfall' : z <= -4 ? 'fall' : 'dip', z1, now); else if (z >= 3) this.event(x, z >= 5.9 ? 'bigjump' : z >= 4 ? 'jump' : 'hop', z1, now);
    if (x.high24 === undefined || this.beats % 60 === 0) { let hi = -Infinity, lo = Infinity; for (let i = m - 288; i < m; i++) { hi = Math.max(hi, a.h[i]); lo = Math.min(lo, a.l[i]); } x.high24 = hi; x.low24 = lo; }
    if (x.price > x.high24) { x.high24 = x.price; this.event(x, 'top', x.price, now); } if (x.price < x.low24) { x.low24 = x.price; this.event(x, 'bottom', x.price, now); }
    const busy = f[16] >= Math.log(8); if (busy && x.busy === false) this.event(x, 'busy', Math.exp(f[16]), now); if (busy || f[16] < Math.log(6) || x.busy === undefined) x.busy = busy; if (x.down >= 0.5 && x.calm) { x.calm = false; this.event(x, 'risk', x.down, now); } if (x.down < 0.42) x.calm = true;
  }
  // change of the price over 1, 5, 60 or 1440 minutes, as a share: 0.01 is 1%
  change(x, minutes) { if (!(x.price > 0)) return NaN; if (minutes === 1440) return x.price / x.open - 1; if (minutes === 1) { const s = x.secs[(x.sec - 60 + SECS * 2) % SECS]; if (s > 0 && this.beats > 61) return x.price / s - 1; } if (x.one) return x.price / x.one.c[ONE - 1 - minutes] - 1; const s = minutes < 15 && this.beats > minutes * 60 ? x.secs[(x.sec - minutes * 60 + SECS * 2) % SECS] : 0; return s > 0 ? x.price / s - 1 : NaN; }
  // why the chance is what it is: every group of facts, by how many points it lifts or lowers the number
  why(x) {
    const f = x.f, logit = Math.log(x.down / (1 - x.down)), part = ids => { let c = 0; for (const i of ids) c += DOWN[i] * (f[i] - USUAL[i]); return Math.round((x.down - 1 / (1 + Math.exp(c - logit))) * 100); }, pc = (v, d = 1) => `${(Math.abs(v) * 100).toFixed(d)}%`, btc = this.by.get('BTC'), ratio = x.hour / x.usualHour, hourly = this.change(x, 60), sell = 0.5 - f[17], times = Math.exp(f[16]);
    return [
      { by: part([1, 2, 3, 4, 10, 11]), text: `Its usual hour is a move of ${pc(x.usualHour, 2)}${btc && btc !== x && btc.ready ? `, Bitcoin's ${pc(btc.usualHour, 2)}` : ''}. In the last hour it moved ${ratio > 1.25 ? `${ratio.toFixed(1)} times as much as usual` : ratio < 0.8 ? `only ${Math.round(ratio * 100)}% of its usual` : 'about as much as usual'}.` },
      { by: part([5, 6, 7, 8, 9, 12, 13, 14, 15]), text: `It stands ${pc(x.above)} ${x.above >= 0 ? 'above' : 'below'} its average price of 24 hours and ${hourly >= 0 ? 'rose' : 'fell'} ${pc(hourly)} in the last hour.` },
      { by: part([16, 17, 18]), text: `In 15 minutes ${times >= 1.3 ? `${times.toFixed(1)} times the usual money` : times <= 0.75 ? `only ${Math.round(times * 100)}% of the usual money` : 'about the usual money'} changed hands${Math.abs(sell - 0.5) > 0.04 ? `, ${Math.round(Math.max(sell, 1 - sell) * 100)}% of it started by ${sell > 0.5 ? 'sellers' : 'buyers'}` : ', buyers and sellers about equal'}.` },
      { by: part([24, 25, 26, 27]), text: `Bitcoin is ${f[26] > 0.25 ? 'more restless than usual' : f[26] < -0.35 ? 'calmer than usual' : 'as restless as usual'}, and the whole market ${wide(f[27])}.` },
      { by: part([19, 20, 21, 22, 23]), text: 'The time of the day and the weekday: at some hours prices always move more.' },
    ].sort((p, q) => Math.abs(q.by) - Math.abs(p.by));
  }
}
const wide = v => v > 0.35 ? 'rose in the last hour' : v < -0.35 ? 'fell in the last hour' : 'hardly moved in the last hour';
