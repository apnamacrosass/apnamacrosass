// Market lab: connects the big picture, the chart, the strategies, the practice game and the calculator.
import { $, $$, el, svg, store, sharp, again, clamp, tell } from '../kit.js';
import * as M from './core.js';
import { open as openData, market, share } from './data.js';
import { candles, paint, money, percent } from './chart.js';
import { flow } from './flow.js';

const now = { bars: null, t: 0, blocks: [], gaps: [], swings: [], strategy: 'block', own: false };
const show = new Set(['blocks', 'levels', 'vwap']);
const chart = candles($('#mkcandles'), i => say(i));
let stage, turn = 0; // turn: only the newest wish is shown, however long the older ones take to load

// ---- one share ----------------------------------------------------------------------------------------------
async function openShare(symbol, t, scroll = true) {
  const msg = $('#mkmsg'), mine = ++turn; try { msg.textContent = ''; const b = await share(symbol); if (mine !== turn) return; use(b, t ?? b.n - 1, false); if (scroll) { $('#chart').scrollIntoView({ behavior: 'smooth', block: 'start' }); tell(`Chart of ${b.name} opened`); } }
  catch { msg.textContent = 'This chart could not be loaded. Check the internet and press the share again.'; }
}
function use(b, t, own) {
  if (own) turn++;
  Object.assign(now, { bars: b, t: Math.max(30, t), own, blocks: M.orderBlocks(b), gaps: M.gaps(b).map(z => ({ ...z, kind: 'gap' })), swings: M.swings(b), vwap: M.vwap(b), sma50: M.sma(b.c, 50), sma200: M.sma(b.c, 200), vol: M.sma(b.v, 20) });
  $('#mkname').textContent = own ? b.name : `${b.name} (${b.symbol})`; chart.set({ bars: b, last: now.t, showNow: now.t < b.n - 1 }); layers(); facts(); runOne();
}
function layers() {
  const b = now.bars; if (!b) return; const lv = M.levels(b, now.t, now.swings);
  chart.set({ zones: [...(show.has('gaps') ? now.gaps : []), ...(show.has('blocks') ? now.blocks : [])], levels: show.has('levels') ? [{ name: 'Support', price: lv.support, tone: 'up' }, { name: 'R1', price: lv.r1, tone: 'down' }, { name: 'R2', price: lv.r2, tone: 'down' }] : [], lines: [...(show.has('vwap') ? [{ values: now.vwap, tone: 'now' }] : []), ...(show.has('sma') ? [{ values: now.sma50, tone: 'blue' }, { values: now.sma200, tone: 'violet', dash: [6, 4] }] : [])] });
}
function say(i) { const b = now.bars; if (!b) return; i ??= now.t; $('#mkohlc').textContent = `${M.dayText(b.days[i])}: open ${money(b.o[i])}, high ${money(b.h[i])}, low ${money(b.l[i])}, close ${money(b.c[i])}${i ? ` (${percent(b.c[i] / b.c[i - 1] - 1)})` : ''}, volume ${Math.round(b.v[i]).toLocaleString('en-US')}`; }
function facts() {
  const b = now.bars, t = now.t, lv = M.levels(b, t, now.swings), box = $('#mkfacts'), i = now.own ? -1 : market.at.get(b.symbol);
  const own = [...now.blocks].reverse().find(z => z.type === 'bull' && z.born <= t && M.zoneOn(z, t) !== 'broken' && z.bottom < b.c[t]), flowNow = M.moneyFlow(b)[t];
  const sc = now.own ? M.score(b, t, clamp((b.c[t] / b.c[Math.max(0, t - 20)] - 1) / 0.3 + 0.5, 0, 1)) : M.score(b, t, rankOf(i, t)); const entry = b.c[t], stop = Number.isFinite(lv.support) ? lv.support : NaN, rr = (lv.r1 - entry) / (entry - stop);
  const row = (k, v, more) => el('div', null, el('dt', null, k), el('dd', null, v, more ? el('small', null, more) : null));
  box.replaceChildren(el('div.mk-ring', { style: `--q:${Number.isNaN(sc) ? 0 : sc}`, role: 'img', 'aria-label': `Buying score ${sc} of 100` }, el('b', null, Number.isNaN(sc) ? '–' : String(sc)), el('span', null, 'buying score')),
    el('p.mk-state', null, M.STATES[M.state(b, t, now.vol)]),
    el('dl', null, row('Day shown', M.dayText(b.days[t])), row('Close', money(b.c[t])), row('Money flow, 20 days', Number.isNaN(flowNow) ? '–' : flowNow.toFixed(2), 'from −1 selling to +1 buying'), row('Last open buy block', own ? `${money(own.bottom)} to ${money(own.top)}` : 'none', own ? `made on ${M.dayText(b.days[own.at])}, ${M.zoneOn(own, t)}` : null), row('Support', money(lv.support)), row('Resistance', `${money(lv.r1)}${Number.isFinite(lv.r2) ? ` and ${money(lv.r2)}` : ''}`), row('Reward against risk', Number.isFinite(rr) ? `${rr.toFixed(1)} to 1` : '–', 'to the first resistance and to the support')),
    t < b.n - 1 ? el('button', { type: 'button', onclick: () => { now.t = Math.min(b.n - 1, t + 20); chart.set({ last: now.t, end: now.t, showNow: now.t < b.n - 1 }); chart.toDay(now.t); layers(); facts(); say(); } }, 'What happened in the next 20 days?') : null,
    el('p.dim', null, now.own ? 'The score uses this file only.' : 'The score adds money flow (30), rank among 240 shares (25), distance to the 50-day average (20), volume (10) and nearness to the year’s high (15). It describes the past, it does not predict.'));
  say();
}
const rankOf = (i, t) => { let less = 0; const n = market.n, x = market.close, me = x[i * n + t] / x[i * n + t - 20]; let any = 0; for (let s = 0; s < market.shares.length; s++) { const a = x[s * n + t - 20], z = x[s * n + t]; if (!a || !z) continue; any++; if (z / a < me) less++; } return any > 1 ? less / (any - 1) : 0.5; };

// ---- strategies ---------------------------------------------------------------------------------------------
function listTests() {
  const by = new Map(market.tests.map(x => [x.id, x])), S = market.shares.length, base = by.get('hold'), all = M.STRATEGIES.filter(s => s.id !== 'hold').sort((a, b) => by.get(b.id).yearly - by.get(a.id).yearly), most = Math.max(base.yearly, ...all.map(s => by.get(s.id).yearly)), best = Math.max(...all.map(s => by.get(s.id).beat));
  $('#mktestline').textContent = `Each one was run on all ${S} shares, from ${M.dayText(market.days[market.testFrom])} to ${M.dayText(market.days.at(-1))}, with 0.1% cost per purchase and sale and always at the next morning's price. No strategy beat holding in more than ${best} of ${S} shares.`;
  const row = s => { const x = by.get(s.id), w = Math.abs(x.yearly) / most * 100; return el('button', { type: 'button', 'data-id': s.id, 'aria-pressed': 'false', onclick: () => { now.strategy = s.id; runOne(true); } }, el('b', null, s.name), el('small', null, s.kind), el('span.bar', null, el('i', { class: x.yearly >= 0 ? 'u' : 'd', style: `width:${w.toFixed(1)}%` })), el('span.y', null, `${percent(x.yearly)} a year`), el('span.w', null, s.id === 'hold' ? 'the one to beat' : `beat holding in ${x.beat} of ${S}`)); };
  $('#mkstrats').replaceChildren(row(M.STRATEGIES[0]), ...all.map(row), el('p.dim', null, 'Middle value of all shares: half did better, half did worse.'));
}
const curve = $('#mkcurve'); let last = null;
function runOne(focus) {
  const b = now.bars, s = M.STRATEGIES.find(x => x.id === now.strategy); if (!b) return; $$('#mkstrats button').forEach(x => x.setAttribute('aria-pressed', x.dataset.id === s.id));
  const cost = $('#mkcost').value / 20000, from = Math.min(b.n > 400 ? 200 : Math.floor(b.n / 5), b.n - 30), a = M.test(b, s, { cost, from }), h = M.test(b, M.STRATEGIES[0], { cost, from }); last = { a, h, from }; $('#mkcostv').textContent = `${(cost * 100).toFixed(2)}%`;
  $('#mkonet').textContent = `${s.name} on ${b.name}`; $('#mkoneh').textContent = s.how; drawCurve();
  const cell = (k, v, w) => el('div', null, el('small', null, k), el('b', null, v), el('span', null, w));
  $('#mkonef').replaceChildren(cell('Whole time', percent(a.total), `holding ${percent(h.total)}`), cell('Worst fall on the way', `−${(a.fall * 100).toFixed(1)}%`, `holding −${(h.fall * 100).toFixed(1)}%`), cell('Trades', String(a.trades.length), a.trades.length ? `${Math.round(a.won * 100)}% ended with a gain` : 'it never bought'), cell('Days with the share', `${Math.round(a.inMarket * 100)}%`, 'of all days'));
  $('#mkonew').textContent = s.id === 'hold' ? 'This is holding itself.' : a.total > h.total ? 'Here the strategy did better than holding. One share proves nothing: look at the list for all 240.' : 'Here simply holding did better.';
  chart.set({ marks: s.id === 'hold' ? [] : a.trades.flatMap(t => [{ i: t.in, buy: true }, ...(t.still ? [] : [{ i: t.out, buy: false }])]) }); if (focus) tell(`${s.name}: ${percent(a.total)}, holding ${percent(h.total)}`);
}
// Both lines on a logarithmic scale: the same height always means the same change in percent
function drawCurve() {
  if (!last) return; const [c, W, H] = sharp(curve), p = paint(), { a, h, from } = last, n = a.curve.length; c.clearRect(0, 0, W, H); if (W < 40) return; const hi = Math.log(Math.max(1.05, ...a.curve, ...h.curve) * 1.04), lo = Math.log(Math.max(0.02, Math.min(0.95, ...a.curve, ...h.curve) * 0.96)), x = i => i / (n - 1) * (W - 58), y = v => 8 + (hi - Math.log(Math.max(0.02, v))) / (hi - lo) * (H - 34);
  c.font = '12px Inter, system-ui, sans-serif'; c.textBaseline = 'middle'; for (const v of [1, 1.1, 0.9, 1.25, 0.8, 1.5, 0.65, 2, 0.5, 3, 0.3, 5, 0.2, 10, 0.1, 20]) { const Y = y(v); if (Math.log(v) > hi || Math.log(v) < lo || Math.abs(Y - y(1)) < 17 && v !== 1) continue; if (v !== 1 && drawCurve.used.some(u => Math.abs(u - Y) < 20)) continue; drawCurve.used.push(Y); c.strokeStyle = p.line; c.globalAlpha = v === 1 ? 1 : 0.5; c.beginPath(); c.moveTo(0, Y); c.lineTo(W - 58, Y); c.stroke(); c.globalAlpha = 1; c.fillStyle = p.mute; c.fillText(v === 1 ? '0%' : percent(v - 1, 0), W - 52, Y); } drawCurve.used = [];
  c.fillStyle = p.mute; c.textAlign = 'left'; c.fillText(M.dayText(now.bars.days[from]), 0, H - 8); c.textAlign = 'right'; c.fillText(M.dayText(now.bars.days.at(-1)), W - 58, H - 8); c.textAlign = 'left';
  for (const [v, col, w, d] of [[h.curve, p.mute, 1.8, [5, 4]], [a.curve, p.blue, 2.2, []]]) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(d); c.beginPath(); v.forEach((q, i) => i ? c.lineTo(x(i), y(q)) : c.moveTo(x(0), y(q))); c.stroke(); } c.setLineDash([]);
}
drawCurve.used = [];

// ---- practice -----------------------------------------------------------------------------------------------
const game = candles($('#mkgame')), g = { on: false }; const KEY = 'apnama-market-practice';
async function newGame() {
  const s = market.shares[Math.floor(Math.random() * market.shares.length)][0]; let b; try { b = await share(s); } catch { $('#mkgsay').textContent = 'The practice chart could not be loaded. Check the internet and press New chart.'; return; }
  const start = 260 + Math.floor(Math.random() * (b.n - 320)), k = 100 / b.c[start], f = x => x.map(v => v * k), days = b.days.map((_, i) => i); Object.assign(g, { on: true, b, start, t: start, cash: 100, shares: 0, trades: 0 });
  g.hidden = { ...b, o: f(b.o), h: f(b.h), l: f(b.l), c: f(b.c), days: days.map(i => i + 10957) }; game.set({ bars: g.hidden, last: start, wide: 80, marks: [], showNow: true, dates: false }); buttons(); $('#mkgsay').textContent = 'You have 100. The price is set to 100 too. Day 0 of 40.'; record();
}
const worth = () => g.cash + g.shares * g.hidden.c[g.t], buttons = () => { $('#mkgbuy').disabled = !g.on || g.shares > 0; $('#mkgsell').disabled = !g.on || !g.shares; $('#mkgwait').disabled = !g.on; };
function step(act) {
  if (!g.on) return; g.t++; const p = g.hidden.o[g.t]; if (act === 'buy' && !g.shares) { g.shares = g.cash * 0.999 / p; g.cash = 0; g.trades++; game.view.marks.push({ i: g.t, buy: true }); } if (act === 'sell' && g.shares) { g.cash = g.shares * p * 0.999; g.shares = 0; game.view.marks.push({ i: g.t, buy: false }); }
  const day = g.t - g.start; game.set({ last: g.t, end: g.t }); const w = worth(), held = g.hidden.c[g.t] / g.hidden.c[g.start] * 100;
  if (day >= 40) { g.on = false; const r = store.get(KEY, { games: 0, beat: 0, sum: 0 }); r.games++; r.sum += w - held; if (w > held) r.beat++; store.set(KEY, r); game.set({ bars: { ...g.hidden, days: g.b.days }, last: g.t, wide: 120, showNow: false, dates: true }); $('#mkgsay').textContent = `It was ${g.b.name}, ${M.dayText(g.b.days[g.start])} to ${M.dayText(g.b.days[g.t])}. You ended with ${w.toFixed(1)}, holding gave ${held.toFixed(1)}. ${w > held ? 'You did better than holding this time.' : w === held ? 'The same as holding.' : 'Holding did better this time.'}`; record(); }
  else $('#mkgsay').textContent = `Day ${day} of 40. You have ${w.toFixed(1)}${g.shares ? ', invested in the share' : ', in cash'}. Buying orders and selling orders go through at the next morning's price.`;
  buttons();
}
function record() { const r = store.get(KEY, null); $('#mkgrec').textContent = r?.games ? `Your practice so far: better than holding in ${r.beat} of ${r.games} charts, on average ${r.sum / r.games >= 0 ? '+' : '−'}${Math.abs(r.sum / r.games).toFixed(1)} against holding.` : ''; }

// ---- calculator ---------------------------------------------------------------------------------------------
function risk() {
  const f = Object.fromEntries([...new FormData($('#mkrisk'))].map(([k, v]) => [k, parseFloat(v)])), box = $('#mkanswer'), n = x => x.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  if (!(f.money > 0 && f.risk > 0 && f.entry > 0 && f.stop > 0)) { box.replaceChildren(el('p', null, 'Fill in all numbers. They have to be greater than zero.')); return; } if (f.stop >= f.entry) { box.replaceChildren(el('p', null, 'The price where you give up has to be lower than the price you buy at.')); return; }
  const r = M.size({ money: f.money, risk: f.risk / 100, entry: f.entry, stop: f.stop }), rr = (f.goal - f.entry) / (f.entry - f.stop); let left = 1; for (let i = 0; i < 10; i++) left *= 1 - f.risk / 100;
  box.replaceChildren(el('p.big', null, `${n(r.shares)} shares`), el('p', null, r.shares ? `They cost ${n(r.needs)}. If the price falls to ${n(f.stop)}, you lose about ${n(r.loses)}, plus the costs of your broker.` : 'With this rule even one share is too much. A closer selling price or a smaller share price is needed.'), rr > 0 ? el('p', null, `You hope for ${rr.toFixed(1)} times what you risk. So you must be right in more than ${Math.ceil(M.breakEven(rr) * 100)} of 100 trades only to end at zero.`) : el('p', null, 'Your goal has to be higher than the price you buy at.'), el('p', null, `Ten mistakes in a row would leave ${Math.round(left * 100)}% of your money. With 10% per mistake only ${Math.round(0.9 ** 10 * 100)}% would be left.`), el('p.dim', null, 'In a sudden fall the next price can be far below your selling price. Then the loss is bigger than planned.'));
}

// ---- words --------------------------------------------------------------------------------------------------
// Little candles: [open, high, low, close] on a scale of 0 to 100
const WORDS = [
  ['Order block', [[40, 46, 34, 44], [44, 47, 30, 34], [34, 72, 33, 70], [70, 82, 66, 78], [78, 80, 52, 56], [56, 60, 42, 46], [46, 74, 44, 72]], [[1, 6, 30, 47, 'u']], 'The last falling candle before a strong rise. Many people watch this area when the price comes back.', 'Tez upar jaane se pehle ki aakhri laal candle. Price wapas aaye to log is jagah par nazar rakhte hain.'],
  ['Fair value gap', [[30, 36, 26, 34], [34, 40, 32, 38], [38, 70, 37, 68], [68, 80, 58, 76], [76, 78, 50, 54], [54, 74, 48, 72]], [[1, 5, 40, 58, 'u']], 'Three candles where the first and the third do not touch. The price jumped over this space.', 'Teen candle, jismein pehli aur teesri aapas mein nahi milti. Beech ki jagah price ne chhalaang laga kar chhod di.'],
  ['Support', [[60, 64, 34, 38], [38, 58, 32, 55], [55, 62, 40, 42], [42, 46, 32, 44], [44, 66, 40, 63], [63, 65, 38, 40], [40, 60, 33, 57]], [[0, 6.6, 31, 34, 'u']], 'A price where the fall stopped several times. It can also break.', 'Woh daam jahan girna baar-baar ruka. Yeh toot bhi sakta hai.'],
  ['Resistance', [[30, 62, 28, 58], [58, 68, 40, 44], [44, 67, 42, 64], [64, 68, 46, 50], [50, 69, 48, 60], [60, 67, 36, 40]], [[0, 5.6, 67, 70, 'd']], 'A price where the rise stopped several times.', 'Woh daam jahan badhna baar-baar ruka.'],
  ['VWAP', [[34, 44, 30, 42], [42, 52, 40, 50], [50, 54, 38, 41], [41, 58, 40, 56], [56, 66, 52, 63], [63, 68, 54, 57]], [], 'The average price that was paid, where a day with much trade counts more. Above it, the average buyer has a gain.', 'Logon ne ausat kitna daam diya, zyada volume wale din zyada gine jaate hain. Price iske upar hai to ausat kharidaar faayde mein hai.', [36, 41, 43, 46, 51, 54]],
  ['Volume', [[40, 46, 38, 44], [44, 48, 42, 46], [46, 78, 45, 76], [76, 80, 72, 78], [78, 79, 70, 72]], [], 'How many shares changed hands. A big move on small volume is weaker news than a big move on big volume.', 'Kitne share ek haath se doosre haath gaye. Kam volume par bada move kamzor khabar hai.', null, [20, 18, 90, 40, 30]],
  ['Stop', [[60, 66, 56, 64], [64, 70, 60, 62], [62, 63, 50, 52], [52, 54, 38, 42], [42, 44, 22, 26]], [[0, 4.6, 46, 48, 'd']], 'The price at which you admit that you were wrong and sell. Set it before you buy.', 'Woh daam jis par aap maan lete ho ki galat the aur bech dete ho. Kharidne se pehle tay karo.'],
  ['Risk and reward', [[44, 50, 40, 48], [48, 52, 46, 50]], [[1.6, 5, 50, 86, 'u'], [1.6, 5, 38, 50, 'd']], 'Way to the goal divided by the way to the stop. 3 to 1 sounds good, but the goal is reached less often.', 'Goal tak ka raasta bhaag stop tak ka raasta. 3 bata 1 achchha lagta hai, par goal kam baar milta hai.'],
];
function words() {
  $('#mkwords').replaceChildren(...WORDS.map(([name, cs, zones, en, hi, line, vol]) => {
    const w = 26, X = i => 12 + i * w, Y = v => 104 - v, W = Math.max(cs.length, 6.6) * w + 10, pic = svg('svg', { viewBox: `0 0 ${W} 108`, role: 'img', 'aria-label': `Drawing: ${name}` });
    zones.forEach(([a, b, lo, hi, t]) => pic.append(svg('rect', { x: X(a) - 8, y: Y(hi), width: (b - a) * w + 12, height: Math.max(3, hi - lo), class: `z ${t}` }))); vol?.forEach((v, i) => pic.append(svg('rect', { x: X(i) - 7, y: 106 - v * 0.3, width: 14, height: v * 0.3, class: 'v' })));
    cs.forEach(([o, h, l, c], i) => pic.append(svg('path', { d: `M${X(i)} ${Y(h)}V${Y(Math.max(o, c))}M${X(i)} ${Y(Math.min(o, c))}V${Y(l)}`, class: c >= o ? 'u' : 'd' }), svg('rect', { x: X(i) - 6, y: Y(Math.max(o, c)), width: 12, height: Math.max(2, Math.abs(c - o)), class: c >= o ? 'cu' : 'cd' }))); if (line) pic.append(svg('path', { d: line.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(''), class: 'l' }));
    return el('article', null, pic, el('h3', null, name), el('p', null, en), el('p.hi', { lang: 'hi-Latn' }, hi));
  }));
}

// ---- start --------------------------------------------------------------------------------------------------
words(); risk(); $('#mkrisk').addEventListener('input', risk); $('#mkrisk').addEventListener('submit', e => e.preventDefault());
$$('[data-show]').forEach(x => { x.checked = show.has(x.dataset.show); x.addEventListener('change', () => { if (x.checked) show.add(x.dataset.show); else show.delete(x.dataset.show); layers(); }); });
$('.mk-under').addEventListener('click', e => { const a = e.target.dataset.c; if (a === 'back') chart.move(-30); if (a === 'on') chart.move(30); if (a === 'in') chart.zoom(0.7); if (a === 'out') chart.zoom(1.4); if (a === 'end' && now.bars) { now.t = now.bars.n - 1; chart.set({ last: now.t, end: now.t, showNow: false }); chart.move(0); layers(); facts(); } });
$('#mkcost').addEventListener('input', () => runOne()); $('#mkgbuy').addEventListener('click', () => step('buy')); $('#mkgsell').addEventListener('click', () => step('sell')); $('#mkgwait').addEventListener('click', () => step('wait')); $('#mkgnew').addEventListener('click', newGame);
new ResizeObserver(drawCurve).observe(curve); again(drawCurve);
$('#mkcsv').addEventListener('change', async e => {
  const file = e.target.files[0], msg = $('#mkmsg'); if (!file) return; e.target.value = ''; if (file.size > 12e6) { msg.textContent = 'This file is larger than 12 MB. Export fewer days.'; return; }
  try { const b = M.readCsv(await file.text()); b.month = Int32Array.from(b.days, d => { const x = new Date(d * 864e5); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }); b.name = file.name.replace(/\.[a-z]+$/i, '').slice(0, 60); use(b, b.n - 1, true); msg.textContent = `${b.n} days read from your file${b.skipped ? `, ${b.skipped} ${b.skipped === 1 ? 'line' : 'lines'} without prices skipped` : ''}. It stays on this device.`; } catch (x) { msg.textContent = `${x.message} Nothing was changed.`; }
});
try {
  await openData();
  const list = $('#mklist'), names = new Map(); market.shares.forEach(([k, name]) => { list.append(el('option', { value: name }, k)); names.set(name.toLowerCase(), k); names.set(k.toLowerCase(), k); });
  const find = $('#mkfind'), look = exact => { const q = find.value.trim().toLowerCase(); if (!q) return; const hit = names.get(q) ?? (exact ? null : [...names].find(([k]) => k.startsWith(q))?.[1] ?? [...names].find(([k]) => k.includes(q))?.[1]); if (hit) openShare(hit, stage.day, false); else if (!exact) $('#mkmsg').textContent = `No share called "${find.value.trim()}" is in this list of 240 American companies. You can open your own file instead.`; };
  find.addEventListener('input', () => look(true)); find.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); look(false); } }); find.addEventListener('change', () => look(false));
  listTests(); stage = flow($('#flow'), { open: openShare }); await stage.go(market.days.findIndex(d => d >= 17114)); if (!now.own) await openShare('NVDA', 1000, false); newGame();
} catch (e) { console.error(e); $('#mkmsg').textContent = 'The prices could not be loaded. Check the internet and reload the page. Your own file can still be opened.'; $('#mkfeed').textContent = ''; }
