// Puts the live market page together: one heartbeat a second feeds every list, picture, alarm and game.
import { $, $$, el, svg, store, tell, tabs, save, colour } from '../kit.js';
import { speak, hush, book as recorded } from '../say.js';
import { MARKET } from '../spoken.js';
import { Feed } from './feed.js';
import { Book, ALL, ONE } from './book.js';
import { sea } from './sea.js';
import { wall } from './wall.js';
import { focus } from './focus.js';
import { alarms, wakeSound, ring, KINDS } from './alarm.js';
import { guess } from './guess.js';
import { hours } from './hours.js';
import { proof } from './proof.js';
import { CHECK, TEST } from './numbers.js';
import { pct, price, usd, chanceText, time, label, tone, sentence, afterwards, spoken, size } from './words.js';

const phone = matchMedia('(max-width: 760px)').matches, thrifty = phone || !!navigator.connection?.saveData, KEY = 'apnama-live', set = { many: thrifty ? 40 : 99, win: 5, view: 'sea', voice: false, lang: 'en', ...store.get(KEY, {}) }, keep = () => store.set(KEY, set);
const PARTS = { 40: [28, 2, 10], 70: [50, 3, 17], 99: [72, 3, 24] }, WINDOWS = [[1, '1 minute'], [5, '5 minutes'], [60, '1 hour'], [1440, '24 hours']], inWords = { 1: 'the last minute', 5: '5 minutes', 60: 'the last hour', 1440: '24 hours' };
if (!PARTS[set.many]) set.many = 40; if (!inWords[set.win]) set.win = 5;
const names = () => { const [c, g, s] = PARTS[set.many], of = (kind, n) => ALL.filter(x => x.kind === kind).slice(0, n); return [...of('coin', c), ...of('gold', g), ...of('share', s)]; };
let book, feed, live = [], chosen = null, status = { how: 'off' }, since = 0, loading = 0, missing = 0, poor = 0, later = 0, ever = false;

/* the past prices of every name, a few at a time, the most traded first */
async function fill() {
  const turn = ++loading, queue = feed.list.filter(x => !x.ready || x.gap), again = new Map(); let row = 0; missing = queue.length; poor = 0; if (chosen && queue.includes(chosen)) queue.unshift(...queue.splice(queue.indexOf(chosen), 1));
  await Promise.all(Array.from({ length: phone ? 4 : 6 }, async () => { for (let x; turn === loading && (x = queue.shift());) {
    if (row > 10) return;                                                          // eleven failures in a row: the past is out of reach just now
    try { const [one, five] = await Promise.all([feed.history(x, '1m', 120), feed.history(x, '5m', 305)]); if (turn !== loading) return; row = 0; x.gap = false; if (!book.load(x.id, one, five)) x.young = true; missing--; if (!chosen && x.id === start) choose(x); }
    catch (e) { if (turn !== loading) return; row++; const n = (again.get(x) ?? 0) + 1; again.set(x, n); if (n < 4) { await new Promise(r => setTimeout(r, /429|418/.test(e.message) ? 15000 : 1200 * n)); queue.push(x); } } } }));
  if (turn !== loading) return; if (!chosen) choose(live[0] ?? feed.list.find(x => x.ready)); if (missing > 0) { poor = missing; clearTimeout(later); later = setTimeout(() => { if (turn === loading && status.how === 'live') fill(); }, 60000); } }

const on = {
  tick(id, d) { book.tick(id, d); close.tick(id, d); hidden(); }, bar(id, k) { book.bar(id, k); close.bar(id, k); hidden(); }, second: (id, k) => close.second(id, k), trade: (id, t) => close.trade(id, t), depth: (id, d) => close.depth(id, d),
  state(s) { const was = status.how; status = s; since = Date.now(); if (s.fresh) { ever = true; fill(); close.again(); } if (was !== s.how && (s.how === 'live' || was === 'live')) tell(stateText()); state(); },
};
const start = new URLSearchParams(location.search).get('name')?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || 'BTC', every = x => !thrifty || set.many === 99 || x === chosen || names().slice(0, 14).some(n => n.id === x.id);
feed = new Feed(on, every); makeBook(); function makeBook() { book = new Book(names(), news); }
const close = focus($('#close'), { get by() { return book.by; }, now: () => book.now(), change: (x, m) => book.change(x, m), why: x => book.why(x) }, feed, WINDOWS);
function choose(x, go = false) { if (!x) return; chosen = x; close.open(x); if (document.activeElement?.form !== $('#lvaform')) { $('#lvaname').value = x.id; unit(); } const u = new URL(location.href); if (go) { u.searchParams.set('name', x.id); history.replaceState(null, '', u.pathname + u.search); $('#close').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }

/* what the connection does, in words */
function stateText() { const s = status, who = s.source?.name ?? 'the exchange'; return { off: 'Starting', connecting: `Connecting to ${who}`, live: `Live from ${who}`, again: 'The connection broke', offline: 'This device is offline. Prices continue when the internet is back.', resting: 'Paused, because nobody looked at this tab.' }[s.how]; }
function state() {
  const s = status, box = $('#lvstate'); box.dataset.how = s.how; const age = Math.max(0, Math.round((Date.now() - feed.last) / 1000)), left = s.wait ? Math.max(0, Math.ceil(s.wait - (Date.now() - since) / 1000)) : 0, mb = feed.bytes / 1e6;
  $('#lvhow').textContent = s.how === 'live' ? `${stateText()}. Last price ${age < 2 ? 'just now' : `${age} seconds ago`}, ${time(book.now())}.${poor > 0 ? ` The past prices of ${poor} ${poor === 1 ? 'name' : 'names'} did not arrive, so their chances are missing. The page asks again every minute.` : missing > 0 ? ` Loading the past prices, ${missing} names left.` : ''}` : s.how === 'again' ? `${stateText()}. Trying again${left ? ` in ${left} ${left === 1 ? 'second' : 'seconds'}` : ' now'}.${feed.last ? ` The prices below are from ${time(feed.last)}.` : ''}` : stateText(); $('#lvdata').textContent = mb < 0.05 ? '' : `${mb.toFixed(mb < 10 ? 1 : 0)} MB received`;
  $('#lvhelp').hidden = ever || !(s.how === 'again' && feed.fails >= 3); }

/* the sentence on top: what the whole market does, renewed each second */
function headline() {
  if (!live.length) { $('#lvsay').textContent = ever ? 'The first prices arrive…' : 'Waiting for the first price from the exchange…'; return; }
  const v = live.map(x => [x, book.change(x, set.win)]).filter(([, c]) => Number.isFinite(c)), down = v.filter(([, c]) => c < 0).length, up = v.filter(([, c]) => c > 0).length, [low, worst] = !v.length ? [null, 0] : v.reduce((a, b) => b[1] < a[1] ? b : a), [high, best] = !v.length ? [null, 0] : v.reduce((a, b) => b[1] > a[1] ? b : a);
  if (!v.length) { $('#lvsay').textContent = `Prices arrive. What they did over ${inWords[set.win]} is known in a moment. The change over 24 hours is ready.`; return; }
  $('#lvsay').replaceChildren(`Over ${inWords[set.win]} ${down} of ${v.length} fall and ${up} rise. `, ...(worst < 0 ? [`${label(low)} falls most, `, el('b.d', {}, pct(worst)), best > 0 ? '. ' : '.'] : []), ...(best > 0 ? [`${label(high)} rises most, `, el('b.u', {}, pct(best)), '.'] : [])); }

/* small line of the last hour */
const spark = () => { const line = svg('path', { fill: 'none', 'stroke-width': 1.6 }), box = svg('svg', { viewBox: '0 0 72 24', class: 'lv-spark', 'aria-hidden': 'true' }, line); return { box, draw(x) { if (!x.one) return; const c = x.one.c, n = 60, a = ONE - n; let hi = -Infinity, lo = Infinity; for (let i = a; i < ONE; i++) { hi = Math.max(hi, c[i]); lo = Math.min(lo, c[i]); } const h = hi - lo || 1; let d = ''; for (let i = 0; i < n; i++) d += `${i ? 'L' : 'M'}${(i / (n - 1) * 70 + 1).toFixed(1)} ${(22 - (c[a + i] - lo) / h * 20).toFixed(1)}`; line.setAttribute('d', d); line.setAttribute('class', c[ONE - 1] < c[a] ? 'd' : 'u'); } }; };
/* a list that keeps its rows, so nothing jumps while someone reads or points at it */
function listing(ol, count, sort, cells) {
  let order = [], turn = 0; const rows = new Map(), busy = () => ol.matches(':hover') || ol.contains(document.activeElement);
  return () => { if (turn++ % 3 === 0 && !(busy() && order.length)) order = sort(live).slice(0, count);
    order.forEach((x, i) => { let r = rows.get(x); if (!r) { const s = spark(), a = el('span.v'), b = el('span.w'); r = { s, a, b, li: el('li', {}, el('button', { type: 'button', onclick: () => choose(x, true) }, el('b', {}, x.tag), el('span.n', {}, label(x)), s.box, a, b)) }; rows.set(x, r); s.draw(x); } if (ol.children[i] !== r.li) ol.insertBefore(r.li, ol.children[i] ?? null); if (turn % 5 === 0) r.s.draw(x); cells(x, r.a, r.b); });
    for (const [x, r] of rows) if (!order.includes(x)) { r.li.remove(); rows.delete(x); } $('p.none', ol.parentNode)?.toggleAttribute('hidden', order.length > 0); }; }
const by = f => l => l.map(x => [x, f(x)]).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]).map(([x]) => x), put = (n, text, cls = '') => { if (n.textContent !== text) n.textContent = text; if (n.dataset.c !== cls) { n.dataset.c = cls; n.className = `${n.className.split(' ')[0]} ${cls}`.trim(); } };
const rowsOf = 7, lists = [
  listing($('#lvfalling'), rowsOf, l => by(x => -book.change(x, set.win))(l).filter(x => book.change(x, set.win) < 0), (x, a, b) => { put(a, pct(book.change(x, set.win)), 'd'); put(b, price(x.price)); }),
  listing($('#lvrising'), rowsOf, l => by(x => book.change(x, set.win))(l).filter(x => book.change(x, set.win) > 0), (x, a, b) => { put(a, pct(book.change(x, set.win)), 'u'); put(b, price(x.price)); }),
  listing($('#lvnext'), rowsOf, by(x => x.down), (x, a, b) => { put(a, chanceText(x.down), 'd'); put(b, `to rise ${chanceText(x.up)}`); }),
  listing($('#lvhigh'), rowsOf, l => by(x => x.days)(l).filter(x => x.days > 0), (x, a, b) => { put(a, pct(x.above), ''); put(b, `${x.days.toFixed(1)} usual days`); }),
];

/* what just happened */
let story = [], fresh = false; const queue = []; let talking = 0;
function news(e) { story.push(e); story.sort((a, b) => b.time - a.time); story.length = Math.min(story.length, 60); fresh = true; if (!e.old && set.voice && ['fall', 'bigfall', 'jump', 'bigjump', 'allfall', 'allrise', 'risk'].includes(e.kind)) queue.push(e); }
async function talk() { if (!set.voice || talking || !queue.length || Date.now() - talk.last < 5000) return; const e = queue.splice(0).sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0]; talking = 1; await speak(spoken(e, set.lang), { lang: set.lang, rate: 1 }); talking = 0; talk.last = Date.now(); } talk.last = 0;
function stories() { if (!fresh) return; fresh = false; $('#lvnews').replaceChildren(...story.slice(0, 40).map(e => { const more = afterwards(e), head = [el('time', {}, time(e.time, !e.old)), el('span', {}, sentence(e))], mark = `li.${tone(e)}`; return el(mark, {}, e.x ? el('button', { type: 'button', onclick: () => choose(e.x, true) }, ...head) : el('p', {}, ...head), more && el('details', {}, el('summary', {}, 'What came after such moments'), el('p', {}, more))); })); $('#lvnonews').hidden = story.length > 0; }

/* the table of all names, which is also the picture of the sea in numbers */
const COLS = [['tag', 'Name', x => x.tag], ['price', 'Price', x => x.price], ['m1', '1 min', x => book.change(x, 1)], ['m5', '5 min', x => book.change(x, 5)], ['h1', '1 hour', x => book.change(x, 60)], ['d1', '24 hours', x => book.change(x, 1440)], ['down', 'Could fall 1%', x => x.down], ['up', 'Could rise 1%', x => x.up], ['above', 'From its average', x => x.above], ['turn', 'Traded in 24 hours', x => x.turn]];
const table = (() => { const body = $('#lvall tbody'), rows = new Map(); let col = 'turn', dir = -1, turn = 0, find = '', sorted = [];
  $('#lvall thead tr').append(...COLS.map(([k, name]) => el('th', { scope: 'col', 'aria-sort': k === col ? 'descending' : null }, el('button', { type: 'button', onclick: e => { dir = col === k ? -dir : k === 'tag' ? 1 : -1; col = k; for (const t of $$('#lvall th')) t.removeAttribute('aria-sort'); e.currentTarget.parentNode.setAttribute('aria-sort', dir < 0 ? 'descending' : 'ascending'); turn = 0; draw(); } }, name))));
  $('#lvfind').addEventListener('input', e => { find = e.target.value.trim().toLowerCase(); turn = 0; draw(); });
  function draw() { const f = COLS.find(c => c[0] === col)[2]; if (turn++ % 3 === 0 && !(sorted.length && turn > 1 && body.matches(':hover'))) sorted = live.filter(x => !find || `${x.tag} ${x.name}`.toLowerCase().includes(find)).sort((a, b) => { const p = f(a), q = f(b); return (typeof p === 'string' ? p.localeCompare(q) : (p || 0) - (q || 0)) * dir; });
    sorted.forEach((x, i) => { let r = rows.get(x); if (!r) { r = { cells: COLS.slice(1).map(() => el('td')) }; r.tr = el('tr', {}, el('th', { scope: 'row' }, el('button', { type: 'button', onclick: () => choose(x, true) }, el('b', {}, x.tag), el('span.n', {}, label(x)))), ...r.cells); rows.set(x, r); } if (body.children[i] !== r.tr) body.insertBefore(r.tr, body.children[i] ?? null);
      const t = (n, v, c = '') => { const q = r.cells[n]; if (q.textContent !== v) q.textContent = v; if (q.className !== c) q.className = c; }, s = v => v < 0 ? 'd' : v > 0 ? 'u' : ''; t(0, price(x.price)); [1, 5, 60, 1440].forEach((m, k) => { const v = book.change(x, m); t(k + 1, pct(v), s(v)); }); t(5, chanceText(x.down)); t(6, chanceText(x.up)); t(7, pct(x.above, 1)); t(8, usd(x.turn)); });
    for (const [x, r] of rows) if (!sorted.includes(x)) { r.tr.remove(); rows.delete(x); } }
  return { draw, clear() { rows.clear(); body.replaceChildren(); sorted = []; turn = 0; } }; })();

/* the big picture */
const canvas = $('#lvsea'), tip = $('#lvtip'); let byKey = false; const change = x => book.change(x, set.win) || 0;
const water = sea(canvas, { list: () => live, change, chosen: () => chosen, onpick: x => { choose(x); byKey && choose(x, true); }, onhover(s) {
  tip.hidden = !s; if (!s) return; const { x, left, top, r, W } = s; tip.replaceChildren(el('b', {}, `${label(x)} ${price(x.price)}`), el('span', {}, ...WINDOWS.flatMap(([m, n], i) => [i ? ', ' : '', `${n} `, el(`b.${book.change(x, m) < 0 ? 'd' : 'u'}`, {}, pct(book.change(x, m)))])), el('span', {}, `Within the hour: could fall 1% ${chanceText(x.down)}, could rise 1% ${chanceText(x.up)}`), el('span', {}, `${size(x.above)} ${x.above < 0 ? 'below' : 'above'} its average of 24 hours, ${usd(x.turn)} traded`), el('button', { type: 'button', onclick: () => choose(x, true) }, 'Open the chart'));
  const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = `${Math.max(6, Math.min(W - w - 6, left - w / 2))}px`; tip.style.top = `${top - r - h - 10 > 4 ? top - r - h - 10 : top + r + 10}px`; if (byKey) tell(`${label(x)}, ${pct(change(x))}, could fall ${chanceText(x.down)}`); } });
canvas.addEventListener('keydown', () => { byKey = true; }, true); canvas.addEventListener('pointermove', () => { byKey = false; }); tip.addEventListener('pointerenter', () => { tip.hidden = false; }); tip.addEventListener('pointerleave', () => { tip.hidden = true; });
const heat = wall($('#lvwall'), { list: () => live, change, over: () => set.win, chosen: () => chosen, onpick: x => choose(x, true) });
const view = tabs($('#lvview'), name => { set.view = name; keep(); $('#lvseabox').hidden = name !== 'sea'; $('#lvwall').hidden = name !== 'wall'; $('#lvkeysea').hidden = name !== 'sea'; $('#lvkeywall').hidden = name !== 'wall'; heat.again(); }); view(set.view === 'wall' ? 'wall' : 'sea');
const win = $('#lvwin'); const mark = () => { for (const b of win.children) b.setAttribute('aria-pressed', +b.value === set.win); for (const n of $$('.lv-over')) n.textContent = inWords[set.win]; }; mark(); win.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; set.win = +b.value; keep(); mark(); beat(); heat.draw(); });
const many = $('#lvmany'); many.value = set.many; many.addEventListener('change', () => { set.many = +many.value; keep(); const was = chosen?.id; loading++; feed.stop(); live = []; story = []; fresh = true; table.clear(); water.forget(); makeBook(); chosen = null; feed.shown = null; heat.again(); options(); bells = makeBells(); const x = book.by.get(was); if (x) queueMicrotask(() => {}); feed.start(book.list); });
$('#lvfull').addEventListener('click', () => { const s = $('#sea'); if (document.fullscreenElement) document.exitFullscreen(); else s.requestFullscreen?.().catch(() => tell('This browser has no full screen.')); }); if (!document.fullscreenEnabled) $('#lvfull').hidden = true; document.addEventListener('fullscreenchange', () => { $('#lvfull').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
$('#lvshare').addEventListener('click', () => { // the sea as it is now, with the time and the address of this page below it
  if (set.view !== 'sea') view('sea'); requestAnimationFrame(() => requestAnimationFrame(() => { const r = canvas.width / canvas.clientWidth, pad = 58 * r, out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height + pad; const c = out.getContext('2d'); c.fillStyle = colour('--sky1'); c.fillRect(0, 0, out.width, out.height); c.drawImage(canvas, 0, 0); c.fillStyle = colour('--ink'); c.textBaseline = 'middle'; c.font = `700 ${15 * r}px Inter, system-ui, sans-serif`; c.fillText(`Live market, ${new Date(book.now()).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}`, 14 * r, canvas.height + pad * 0.33); c.font = `${13 * r}px Inter, system-ui, sans-serif`; c.fillText(location.host + location.pathname, 14 * r, canvas.height + pad * 0.72);
    out.toBlob(async b => { if (!b) return; const f = new File([b], 'live-market.png', { type: 'image/png' }); if (phone && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Live market', text: location.origin + location.pathname }); return; } catch (e) { if (e.name === 'AbortError') return; } } save('live-market.png', b, 'image/png'); tell('Picture saved'); }, 'image/png'); })); });
const voice = $('#lvvoice'), lang = $('#lvlang'); voice.checked = false; set.voice = false; lang.value = set.lang; const words = () => recorded(`market-${set.lang}`, set.lang); $('#lvvoicebox').addEventListener('pointerenter', words, { once: true }); voice.addEventListener('change', () => { set.voice = voice.checked; keep(); if (voice.checked) { wakeSound(); words(); speak([MARKET[set.lang]], { lang: set.lang }); } else { queue.length = 0; hush(); } }); lang.addEventListener('change', () => { set.lang = lang.value; keep(); words(); if (voice.checked) speak([MARKET[set.lang]], { lang: set.lang }); });

/* alarms */
const pick = $('#lvaname'), kind = $('#lvakind'), value = $('#lvavalue'), wrong = $('#lvawrong'); function options() { pick.replaceChildren(...book.list.map(x => el('option', { value: x.id }, x.kind === 'share' ? `${x.name} (${x.id})` : `${x.name}${x.kind === 'coin' ? ` (${x.id})` : ''}`))); if (chosen) pick.value = chosen.id; } options();
kind.replaceChildren(...Object.entries(KINDS).map(([k, [t]]) => el('option', { value: k }, t))); const unit = () => { const x = book.by.get(pick.value), k = kind.value; $('#lvaunit').textContent = KINDS[k][1] === '%' ? '%' : 'dollars'; value.value = k === 'fall' ? 1 : k === 'risk' ? 50 : x?.price > 0 ? +(x.price * (k === 'below' ? 0.99 : 1.01)).toPrecision(4) : ''; wrong.textContent = ''; }; pick.addEventListener('change', unit); kind.addEventListener('change', unit);
const makeBells = () => alarms($('#lvalist'), book, { changed(any) { feed.keep = any; $('#lvakeep').hidden = !any; }, fired(x, line) { news({ x, kind: 'alarm', value: line, time: book.now() }); if (set.voice) speak(line.replace(/−/g, 'minus '), { lang: 'en' }); } }); let bells = makeBells();
$('#lvaform').addEventListener('submit', e => { e.preventDefault(); wakeSound(); const bad = bells.add({ id: pick.value, kind: kind.value, value: parseFloat(value.value) }); wrong.textContent = bad; if (!bad) { ring(true); tell('Alarm set'); } }); $('#lvatest').addEventListener('click', () => { wakeSound(); setTimeout(ring, 60); });
const ask = $('#lvanote'); if (!('Notification' in window) || Notification.permission !== 'default') ask.hidden = true; ask.addEventListener('click', async () => { const r = await Notification.requestPermission(); ask.hidden = r !== 'default'; tell(r === 'granted' ? 'Notes are on' : 'Notes stay off'); });

const game = guess($('#guess'), { now: () => book.now() }, () => chosen);

/* how good is the formula? the points of the test, and the visitor's own check */
(() => { const S = 340, A = 56, Z = 294, at = v => A + 266 * v / 100, up = v => Z - 276 * v / 100, most = Math.max(...CHECK.map(c => c[2])), grid = [0, 25, 50, 75, 100].flatMap(v => [svg('line', { x1: at(v), x2: at(v), y1: up(0), y2: up(100), class: 'g' }), svg('line', { y1: up(v), y2: up(v), x1: at(0), x2: at(100), class: 'g' }), svg('text', { x: at(v), y: up(0) + 16, 'text-anchor': 'middle' }, `${v}%`), svg('text', { x: at(0) - 6, y: up(v) + 4, 'text-anchor': 'end' }, `${v}%`)]);
  $('#lvproofpic').append(svg('svg', { viewBox: `0 0 ${S} ${S}`, role: 'img', 'aria-label': 'What the formula said against what really happened. All points lie close to the line where both are equal. The numbers are in the table.' }, ...grid, svg('line', { x1: at(0), y1: up(0), x2: at(100), y2: up(100), class: 'same' }), ...CHECK.map(([, , n, said, was]) => svg('circle', { cx: at(said), cy: up(was), r: 5 + 7 * Math.sqrt(n / most) }, svg('title', {}, `Said ${said}%, really ${was}%`))), svg('text', { x: at(50), y: S - 8, 'text-anchor': 'middle' }, 'What the formula said'), svg('text', { transform: `translate(12 ${up(50)}) rotate(-90)`, 'text-anchor': 'middle' }, 'What really happened')));
  $('#lvprooftab tbody').append(...CHECK.map(([a, b, n, said, was]) => el('tr', {}, el('th', { scope: 'row' }, `${a} to ${b}%`), el('td', {}, n.toLocaleString('en-US')), el('td', {}, `${said}%`), el('td', {}, `${was}%`))));
  for (const [id, v] of Object.entries({ lvtn: TEST.moments.toLocaleString('en-US'), lvtnames: TEST.names, lvtnew: TEST.unseen, lvthigh: Math.round(TEST.ten.high), lvtlow: Math.round(TEST.ten.low), lvtall: Math.round(TEST.ten.all), lvtside: Math.round(TEST.side) })) for (const n of $$(`.${id}`)) n.textContent = v;
  const go = $('#lvcheck'), out = $('#lvcheckout'); go.addEventListener('click', async () => { if (feed.how !== 'live' || !live.some(x => x.id === 'BTC')) { out.textContent = 'This needs the connection. Wait until the top of the page says live and shows prices.'; return; } go.disabled = true; out.textContent = 'Fetching the prices of the last hours…';
    try { const r = await proof(feed, live, t => { out.textContent = `${t}…`; }), p = v => `${Math.round(v * 100)}%`; out.replaceChildren(el('p', {}, `Checked on your device just now: ${r.n.toLocaleString('en-US')} moments of ${r.names} names, from ${time(r.from, false)} to ${time(r.to, false)}. On average the formula said ${(r.said * 100).toFixed(1)}%, and really ${(r.was * 100).toFixed(1)}% fell 1% or more within the hour.`), el('table', {}, el('thead', {}, el('tr', {}, ...['It said', 'Moments', 'Average', 'Really fell'].map(t => el('th', { scope: 'col' }, t)))), el('tbody', {}, ...r.groups.map(g => el('tr', {}, el('th', { scope: 'row' }, g.to > 1 ? 'over 50%' : `${p(g.from)} to ${p(g.to)}`), el('td', {}, g.n.toLocaleString('en-US')), el('td', {}, p(g.said)), el('td', {}, p(g.was)))))), el('p', {}, Number.isFinite(r.top) ? `The three names on top of the list fell in ${p(r.top)} of the cases, the three at the bottom in ${p(r.low)}. A few hours are a small sample, so single days can differ a lot from the long test.` : 'A few hours are a small sample, so single days can differ a lot from the long test.')); tell('The check is ready'); }
    catch (e) { console.warn('check:', e); out.textContent = 'The exchange did not send all prices. Try again in a minute.'; } go.disabled = false; }); })();

hours($('#lvhours'));
/* shares of the exchanges come from an official widget, loaded only when someone scrolls there */
const shares = $('#lvshares'); if (shares) new IntersectionObserver((l, me) => { if (!l.at(-1).isIntersecting) return; me.disconnect(); import('./shares.js').then(m => m.shares(shares)); }, { rootMargin: '300px' }).observe(shares);

/* one heartbeat a second; in the background only for alarms, driven by the stream itself, because browsers slow down hidden timers */
let last = 0; function beat() { last = Date.now(); live = book.step(); bells.check(); game.tick(); if (document.hidden) return; headline(); state(); lists.forEach(f => f()); stories(); talk(); heat.draw(); if (tableSeen) table.draw(); if (!tip.hidden) water.place(); }
function hidden() { if (document.hidden && Date.now() - last > 1000) beat(); }
let tableSeen = false; new IntersectionObserver(l => { tableSeen = l.at(-1).isIntersecting; if (tableSeen) table.draw(); }, { rootMargin: '200px' }).observe($('#lvall')); setInterval(() => { if (Date.now() - last > 900) beat(); }, 1000);
$('#lvnow').addEventListener('click', () => { feed.fails = 0; feed.stop(); feed.open(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); }); feed.start(book.list);
