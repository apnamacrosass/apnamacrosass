// Prices straight from the public stream of an exchange to this browser: no server of ours in between, no key, no account.
// First choice is Binance's market-data-only address; if it cannot be reached twice in a row, Coinbase takes over.
// The connection repairs itself, rests while nobody looks, and always says how old the last price is.
const num = x => { const n = +x; return Number.isFinite(n) ? n : NaN; };
const bars = (rows, pick) => { const n = rows.length, r = { t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), q: new Float64Array(n), b: new Float64Array(n) }; rows.forEach((row, i) => { const v = pick(row); for (const k of 'tohlcqb') r[k][i] = num(v[k]); }); return r; };

const binance = {
  name: 'Binance', rest: 'https://data-api.binance.vision/api/v3/', site: 'https://developers.binance.com/docs/binance-spot-api-docs/faqs/market_data_only',
  async ready() { return null; },                                                     // every name of the list exists here
  url: list => `wss://data-stream.binance.vision/stream?streams=${list[0].pair.toLowerCase()}@miniTicker`,
  hello(send, list, every) { const s = list.flatMap(x => { const p = x.pair.toLowerCase(); return every(x) ? [`${p}@kline_1m`, `${p}@miniTicker`] : [`${p}@kline_1m`]; }); send({ method: 'SUBSCRIBE', params: s, id: 1 }); },
  focus: (send, x, on) => { const p = x.pair.toLowerCase(); send({ method: on ? 'SUBSCRIBE' : 'UNSUBSCRIBE', params: [`${p}@kline_1s`, `${p}@aggTrade`, `${p}@depth10@1000ms`, `${p}@miniTicker`], id: on ? 2 : 3 }); },
  read(m, byPair, on) {
    const d = m.data; if (!d) return;
    if (d.e === '24hrMiniTicker') { const x = byPair.get(d.s); if (x) on.tick(x.id, { price: num(d.c), open: num(d.o), high: num(d.h), low: num(d.l), turn: num(d.q), time: num(d.E) }); }
    else if (d.e === 'kline') { const x = byPair.get(d.s), k = d.k; if (x) on[k.i === '1s' ? 'second' : 'bar'](x.id, { t: num(k.t), o: num(k.o), h: num(k.h), l: num(k.l), c: num(k.c), q: num(k.q), b: num(k.Q), time: num(d.E) }); }
    else if (d.e === 'aggTrade') { const x = byPair.get(d.s); if (x) on.trade(x.id, { price: num(d.p), money: num(d.p) * num(d.q), buyer: !d.m, time: num(d.T) }); }
    else if (d.bids && m.stream) { const x = byPair.get(m.stream.split('@')[0].toUpperCase()); if (x) on.depth(x.id, { bids: d.bids.map(r => r.map(num)), asks: d.asks.map(r => r.map(num)) }); }
  },
  async history(x, every, count, get, before) {
    const rows = await get(`${this.rest}klines?symbol=${x.pair}&interval=${every}&limit=${count}${before ? `&endTime=${before}` : ''}`);
    return bars(rows, r => ({ t: r[0], o: r[1], h: r[2], l: r[3], c: r[4], q: r[7], b: r[10] }));
  },
};
const coinbase = {
  name: 'Coinbase', rest: 'https://api.exchange.coinbase.com/products', site: 'https://docs.cdp.coinbase.com/exchange/websocket-feed/overview',
  async ready(list, get) { const have = new Set((await get(this.rest)).filter(p => p.status === 'online').map(p => p.id)); return list.filter(x => have.has(x.other = `${x.id}-USD`)); },
  url: () => 'wss://ws-feed.exchange.coinbase.com',
  hello(send, list) { send({ type: 'subscribe', product_ids: list.map(x => x.other), channels: ['ticker'] }); },
  focus() { /* the ticker already brings every trade */ },
  read(d, byPair, on) {
    if (d.type !== 'ticker') return; const x = byPair.get(d.product_id); if (!x) return; const price = num(d.price), money = price * num(d.last_size), time = Date.parse(d.time) || Date.now(), t = Math.floor(time / 60000) * 60000;
    if (x.bar?.t !== t) x.bar = { t, o: price, h: price, l: price, c: price, q: 0, b: 0 }; const k = x.bar; k.h = Math.max(k.h, price); k.l = Math.min(k.l, price); k.c = price; k.q += money || 0; k.b += (money || 0) / 2; k.time = time;
    on.tick(x.id, { price, open: num(d.open_24h), high: num(d.high_24h), low: num(d.low_24h), turn: num(d.volume_24h) * price, time }); on.bar(x.id, k); on.trade(x.id, { price, money, buyer: null, time });
  },
  async history(x, every, count, get) {
    const s = every === '1m' ? 60 : 300, rows = (await get(`${this.rest}/${x.other}/candles?granularity=${s}`)).slice(0, Math.min(count, 300)).reverse();
    return bars(rows, r => ({ t: r[0] * 1000, l: r[1], h: r[2], o: r[3], c: r[4], q: r[5] * r[4], b: r[5] * r[4] / 2 }));
  },
};

export class Feed {
  // on = { tick, bar, second, trade, depth, state }; every(x) says which names get a price each second
  constructor(on, every) { Object.assign(this, { on, every, list: [], how: 'off', bytes: 0, fails: 0, source: binance, last: 0, keep: false, shown: null, gate: 0, born: Date.now() }); this.wake = this.wake.bind(this);
    document.addEventListener('visibilitychange', this.wake); addEventListener('online', this.wake); addEventListener('offline', this.wake); setInterval(() => this.watch(), 2000); }
  say(how, more = {}) { this.how = how; this.on.state({ how, source: this.source, ...more }); }
  get = async (url) => { const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(`${r.status}`); const t = await r.text(); this.bytes += t.length / 4; return JSON.parse(t); };       // the answer travels packed, about a quarter of its size
  async start(list) { this.stop(); this.all = list; await this.open(); }
  stop() { this.gate++; clearTimeout(this.timer); if (this.socket) { this.socket.onclose = this.socket.onmessage = this.socket.onerror = null; try { this.socket.close(); } catch { /* already gone */ } this.socket = null; } }
  async open() {
    const gate = ++this.gate; if (navigator.onLine === false) return this.say('offline'); this.say(this.last ? 'again' : 'connecting');
    try { const here = await this.source.ready(this.all, this.get); if (gate !== this.gate) return; this.list = here ?? this.all; } catch { if (gate === this.gate) this.retry(); return; }
    this.byPair = new Map(this.list.map(x => [this.source === binance ? x.pair : x.other, x])); let ws; try { ws = this.socket = new WebSocket(this.source.url(this.list)); } catch { return this.retry(); }
    const send = m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }; this.send = send; this.opened = Date.now(); this.got = 0;
    ws.onopen = () => { this.source.hello(send, this.list, this.every); if (this.shown) this.source.focus(send, this.shown, true); };
    ws.onmessage = e => { this.bytes += e.data.length; let m; try { m = JSON.parse(e.data); } catch { return; } this.last = this.got = Date.now(); if (this.how !== 'live') { this.fails = 0; this.say('live', { fresh: true }); } this.source.read(m, this.byPair, this.on); };
    ws.onclose = ws.onerror = () => { if (this.socket === ws) { this.stop(); this.retry(); } };
  }
  retry() { this.stop(); if (document.hidden && !this.keep) return this.say('resting'); this.fails++; if (this.fails % 3 === 2) this.source = this.source === binance ? coinbase : binance; const wait = Math.min(30, 2 ** Math.min(this.fails - 1, 5)); this.say('again', { wait }); this.timer = setTimeout(() => this.open(), wait * 1000); }
  watch() { const now = Date.now(); if (this.socket && ((this.how === 'live' && now - this.last > 12000) || (this.how !== 'live' && now - this.opened > 9000))) return this.retry(); if (this.socket && now - this.opened > 23 * 36e5) { this.stop(); this.open(); } }
  wake() { clearTimeout(this.sleep); if (navigator.onLine === false) { this.stop(); return this.say('offline'); }
    if (document.hidden) { if (!this.keep) this.sleep = setTimeout(() => { if (document.hidden && !this.keep) { this.stop(); this.say('resting'); } }, 60000); }
    else if (!this.socket && this.all) { this.fails = 0; clearTimeout(this.timer); this.open(); } }
  show(x) { if (this.shown === x) return; const old = this.shown; this.shown = x; if (this.how !== 'live') return; if (old) this.source.focus(this.send, old, false); if (old && this.every(old)) setTimeout(() => this.send({ method: 'SUBSCRIBE', params: [`${old.pair.toLowerCase()}@miniTicker`], id: 4 }), 400); if (x) setTimeout(() => { if (this.shown === x) this.source.focus(this.send, x, true); }, 800); }
  history(x, every, count, before) { return this.source.history(x, every, count, this.get, before); }
}
