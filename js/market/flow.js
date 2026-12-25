// The big picture of one day: a line for each of the 240 shares, the 20 with the most buying and the 20 with the
// most selling, and cards that grow with the rank. The day can be played like a film. Everything is computed from
// real past prices; nothing after the chosen day is used.
import { $, el, svg, sharp, again, clamp, still, tell } from '../kit.js';
import { STATES, dayText } from './core.js';
import { market, need, have, events } from './data.js';
import { paint, percent, money } from './chart.js';

export function flow(root, { open }) {
  const canvas = $('canvas', root), cards = $('.mk-cards', root), sectorList = $('.mk-sectors', root), slider = $('#mkday', root), out = $('#mkdate', root), count = $('.mk-count', root), feed = $('#mkfeed'), table = $('#mktable');
  const S = market.shares.length, n = market.n, F = 60, f = { t: n - 1, wide: 60, sector: -1, hover: -1, play: 0, order: [], today: new Float32Array(S) };
  const close = (s, t) => market.close[s * n + t], score = (s, t) => market.score[s * n + t];
  slider.min = F; slider.max = n - 1;

  // ---- cards ----
  const made = { up: [], down: [] };
  for (const side of ['up', 'down']) {
    const box = el(`div.mk-side.${side}`, { role: 'group', 'aria-label': side === 'up' ? 'Most buying' : 'Most selling' });
    for (let i = 8; i >= 0; i--) {
      const big = i < 3, path = svg('path'), more = el('span.sr'), b = el(`button.mk-card${big ? '.big' : ''}`, { type: 'button', 'data-tilt': big ? '' : null, onclick: () => b.dataset.s && open(b.dataset.s, f.t) },
        el('b.sym'), el('span.pc'), svg('svg', { viewBox: '0 0 100 30', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, path), el('span.sc'), big ? el('span.nm') : null, big ? el('span.st') : null, more);
      made[side][i] = { b, path, more, sym: $('.sym', b), pc: $('.pc', b), sc: $('.sc', b), nm: $('.nm', b), st: $('.st', b) }; box.append(b);
    }
    cards.append(box);
  }
  const rows = market.sectors.map((name, i) => { const bar = el('i'), num = el('span'), b = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => { f.sector = f.sector === i ? -1 : i; show(); } }, el('b', null, name), el('u', null, bar), num); sectorList.append(b); return { b, bar, num }; });

  // ---- one day ----
  let asked = 0;
  async function show() {
    const from = Math.max(0, f.t - f.wide), my = ++asked; slider.value = f.t; out.textContent = dayText(market.days[f.t]); slider.setAttribute('aria-valuetext', out.textContent);
    if (!have(from, f.t)) { root.classList.add('wait'); try { await need(from, f.t); } catch { out.textContent = 'The prices of this year could not be loaded. Check the internet and move the slider again.'; return; } finally { root.classList.remove('wait'); } if (my !== asked) return; }
    const t = f.t, on = s => f.sector < 0 || market.shares[s][2] === f.sector; let up = 0, down = 0;
    for (let s = 0; s < S; s++) f.today[s] = close(s, t) / close(s, t - 1) - 1;
    f.order = [...Array(S).keys()].filter(s => on(s) && score(s, t) < 255).sort((a, b) => score(b, t) - score(a, t) || f.today[b] - f.today[a]);
    for (const s of f.order) if (f.today[s] >= 0) up++; else down++;
    count.replaceChildren(el('b.u', null, `▲ ${up}`), ' rose, ', el('b.d', null, `▼ ${down}`), ' fell');
    const means = market.sectors.map((_, i) => { let sum = 0, k = 0; for (let s = 0; s < S; s++) if (market.shares[s][2] === i) { sum += f.today[s]; k++; } return sum / k; }), most = Math.max(0.01, ...means.map(Math.abs));
    rows.forEach((r, i) => { r.num.textContent = percent(means[i]); r.bar.style.cssText = `width:${(Math.abs(means[i]) / most * 50).toFixed(1)}%;${means[i] >= 0 ? 'left:50%' : 'right:50%'}`; r.b.className = means[i] >= 0 ? 'u' : 'd'; r.b.setAttribute('aria-pressed', f.sector === i); });
    for (const side of ['up', 'down']) made[side].forEach((c, i) => {
      const s = side === 'up' ? f.order[i] : f.order[f.order.length - 1 - i], none = s === undefined || (side === 'down' && f.order.length - 1 - i <= i); c.b.hidden = none; if (none) return;
      const [sym, name] = market.shares[s]; c.b.dataset.s = sym; c.sym.textContent = sym; c.pc.textContent = percent(f.today[s]); c.pc.className = `pc ${f.today[s] >= 0 ? 'u' : 'd'}`; c.sc.textContent = score(s, t); c.sc.style.setProperty('--q', score(s, t));
      if (c.nm) { c.nm.textContent = name; c.st.textContent = `${STATES[market.state[s * n + t]]}, $${money(close(s, t))}`; }
      let lo = Infinity, hi = -Infinity; for (let i = t - 30; i <= t; i++) { lo = Math.min(lo, close(s, i)); hi = Math.max(hi, close(s, i)); } let d = ''; for (let k = 0; k <= 30; k += 2) d += `${k ? 'L' : 'M'}${(k / 30 * 100).toFixed(1)} ${(28 - (close(s, t - 30 + k) - lo) / (hi - lo || 1) * 26).toFixed(1)}`; c.path.setAttribute('d', d);
      c.more.textContent = `${c.nm ? '' : ` ${name}`}, score ${score(s, t)} of 100. Open the chart`;
    });
    draw(); if (!f.play) { alerts(); fillTable(); }
  }

  // ---- drawing ----
  let place = null, queued = 0; const draw = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; render(); }); };
  function render() {
    const [c, W, H] = sharp(canvas), p = paint(), t = f.t, from = Math.max(0, t - f.wide), wideCards = getComputedStyle(cards).position === 'absolute', right = wideCards ? cards.offsetWidth + 20 : 0, list = W < 620 ? 92 : 170, L = W - right - list, top = 26, base = H - 22, many = Math.min(H > 560 ? 20 : 12, Math.floor(f.order.length / 2));
    c.clearRect(0, 0, W, H); if (!f.order.length || !have(from, t)) return; c.font = '12px Inter, system-ui, sans-serif'; c.textBaseline = 'middle';
    const ends = f.order.map(s => close(s, t) / close(s, from) - 1).sort((a, b) => a - b), hi = Math.max(0.04, ends[Math.floor(ends.length * 0.985)]) * 1.12, lo = Math.min(-0.04, ends[Math.floor(ends.length * 0.015)]) * 1.12;
    const x = i => (i - from) / f.wide * (L - 8), y = v => top + (hi - clamp(v, lo * 1.15, hi * 1.15)) / (hi - lo) * (base - top); place = { L, x, y, from, list: [] };
    c.strokeStyle = p.line; c.fillStyle = p.mute; c.lineWidth = 1; const tick = [0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1].find(k => (hi - lo) / k <= 7) ?? 1; c.textAlign = 'left';
    for (let v = Math.ceil(lo / tick) * tick; v <= hi; v += tick) { c.globalAlpha = Math.abs(v) < 1e-9 ? 0.9 : 0.35; c.beginPath(); c.moveTo(0, y(v)); c.lineTo(L - 8, y(v)); c.stroke(); c.globalAlpha = 1; c.fillText(Math.abs(v) < 1e-9 ? '0%' : percent(v, tick < 0.02 ? 1 : 0), 4, y(v) - 8); }
    const lineOf = s => { const b = close(s, from); c.beginPath(); for (let i = from; i <= t; i++) { const Y = y(close(s, i) / b - 1); if (i === from) c.moveTo(x(i), Y); else c.lineTo(x(i), Y); } c.stroke(); };
    const best = new Set(f.order.slice(0, many)), worst = new Set(f.order.slice(-many)); c.lineJoin = 'round';
    c.lineWidth = 1; for (const s of f.order) { if (best.has(s) || worst.has(s)) continue; c.strokeStyle = close(s, t) >= close(s, from) ? p.up : p.down; c.globalAlpha = 0.2; lineOf(s); }
    c.lineWidth = 1.5; for (const s of f.order) { if (!best.has(s) && !worst.has(s)) continue; c.strokeStyle = best.has(s) ? p.up : p.down; c.globalAlpha = 0.8; lineOf(s); }
    c.globalAlpha = 1; c.strokeStyle = p.now; c.lineWidth = 2; c.beginPath(); c.moveTo(L - 8, 8); c.lineTo(L - 8, base + 8); c.stroke();
    // the two lists beside the line of today
    const half = (base - top - 26) / 2, step = half / Math.max(many, 1), font = Math.min(12, Math.max(9.5, step - 2)), X = L + 14;
    const listOf = (ids, y0, col, title) => { c.fillStyle = p.ink; c.font = '700 12.5px Inter, system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(title, X, y0 - 10); c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X - 4, y0); c.lineTo(X - 9, y0); c.lineTo(X - 9, y0 + half); c.lineTo(X - 4, y0 + half); c.stroke(); c.font = `600 ${font}px Inter, system-ui, sans-serif`;
      ids.forEach((s, i) => { const Y = y0 + (i + 0.5) * step, len = (Math.abs(score(s, t) - 50) / 50) * (list - 74); c.fillStyle = p.ink; c.globalAlpha = f.hover === s ? 1 : 0.92; c.fillText(market.shares[s][0], X, Y); c.fillStyle = col; c.globalAlpha = 0.85; c.fillRect(X + 46, Y - step * 0.32, Math.max(2, len), step * 0.64); c.globalAlpha = 1; place.list.push({ s, y: Y, h: step, x: X }); }); };
    const buy = f.order.slice(0, many), sell = f.order.slice(-many).reverse(); listOf(buy, top + 4, p.up, W < 620 ? 'Buying' : 'Most buying'); listOf(sell, top + half + 34, p.down, W < 620 ? 'Selling' : 'Most selling');
    if (wideCards) { const r0 = canvas.getBoundingClientRect(); for (const [side, ids, col] of [['up', buy, p.up], ['down', sell, p.down]]) made[side].forEach((k, i) => { if (k.b.hidden || !ids[i]) return; const q = place.list.find(o => o.s === ids[i]), r = k.b.getBoundingClientRect(), x1 = X + list - 26, x2 = r.left - r0.left, y2 = r.top - r0.top + r.height / 2; c.strokeStyle = col; c.globalAlpha = i < 3 ? 0.75 : 0.4; c.lineWidth = i < 3 ? 1.8 : 1; c.beginPath(); c.moveTo(x1, q.y); c.bezierCurveTo(x1 + 34, q.y, x2 - 40, y2, x2, y2); c.stroke(); }); c.globalAlpha = 1; }
    if (f.hover >= 0) { const s = f.hover, Y = y(close(s, t) / close(s, from) - 1); c.strokeStyle = p.ink; c.lineWidth = 2.6; lineOf(s); c.font = '700 13px Inter, system-ui, sans-serif'; const text = `${market.shares[s][1]}  ${percent(close(s, t) / close(s, from) - 1)}`, w = c.measureText(text).width + 16; const bx = clamp(L - 20 - w, 4, L), by = clamp(Y - 30, 4, H - 30); c.fillStyle = p.ink; c.fillRect(bx, by, w, 24); c.fillStyle = p.panel; c.textAlign = 'left'; c.fillText(text, bx + 8, by + 12.5); }
    canvas.setAttribute('aria-label', `Lines of ${f.order.length} shares for ${f.wide} trading days up to ${dayText(market.days[t])}. Most buying: ${buy.slice(0, 5).map(s => market.shares[s][1]).join(', ')}. Most selling: ${sell.slice(0, 5).map(s => market.shares[s][1]).join(', ')}.`);
  }
  const near = e => { if (!place) return -1; const r = canvas.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; if (X > place.L) { const q = place.list.find(o => Math.abs(o.y - Y) <= o.h / 2 && X >= o.x - 6 && X < o.x + 170); return q ? q.s : -1; } const i = clamp(Math.round(place.from + X / (place.L - 8) * f.wide), place.from, f.t); let best = -1, d = 26; for (const s of f.order) { const k = Math.abs(place.y(close(s, i) / close(s, place.from) - 1) - Y); if (k < d) { d = k; best = s; } } return best; };
  canvas.addEventListener('pointermove', e => { const s = near(e); canvas.style.cursor = s >= 0 ? 'pointer' : ''; if (s !== f.hover) { f.hover = s; draw(); } });
  canvas.addEventListener('pointerleave', () => { if (f.hover >= 0) { f.hover = -1; draw(); } });
  canvas.addEventListener('click', e => { const s = near(e); if (s >= 0) open(market.shares[s][0], f.t); });

  // ---- alerts and table of the day ----
  async function alerts() {
    const my = asked; let all; try { all = await events(); } catch { feed.textContent = 'The alert list could not be loaded.'; return; } if (my !== asked) return;
    const by = new Map(); for (const [s, e] of all[f.t]) { if (f.sector >= 0 && market.shares[s][2] !== f.sector) continue; if (!by.has(e)) by.set(e, []); if (!by.get(e).includes(s)) by.get(e).push(s); }
    const good = new Set([0, 2, 4, 6, 7, 9]);
    feed.replaceChildren(...[...by].sort((a, b) => a[0] - b[0]).map(([e, ids]) => el(`div.mk-alert.${good.has(e) ? 'u' : 'd'}`, null, el('b', null, `${good.has(e) ? '▲' : '▼'} ${market.events[e]}`), el('div', null, ids.slice(0, 14).map(s => el('button', { type: 'button', title: market.shares[s][1], onclick: () => open(market.shares[s][0], f.t) }, market.shares[s][0])), ids.length > 14 ? el('span.dim', null, `and ${ids.length - 14} more`) : null))));
    if (!by.size) feed.replaceChildren(el('p.dim', null, 'Nothing special happened on this day.'));
  }
  let sort = { k: 4, d: -1 };
  function fillTable() {
    if (!table.open) return; const t = f.t, body = $('tbody', table), rows = f.order.map(s => [market.shares[s][0], market.shares[s][1], market.sectors[market.shares[s][2]], f.today[s], score(s, t), market.flow[s * n + t], market.vol[s * n + t], STATES[market.state[s * n + t]]]);
    rows.sort((a, b) => (a[sort.k] > b[sort.k] ? 1 : a[sort.k] < b[sort.k] ? -1 : 0) * sort.d);
    body.replaceChildren(...rows.map(r => el('tr', null, el('th', { scope: 'row' }, el('button.lnk', { type: 'button', onclick: () => open(r[0], t) }, r[0])), el('td', null, r[1]), el('td', null, r[2]), el(`td.num.${r[3] >= 0 ? 'u' : 'd'}`, null, percent(r[3])), el('td.num', null, r[4]), el('td.num', null, Number.isNaN(r[5]) ? '–' : r[5].toFixed(2)), el('td.num', null, Number.isNaN(r[6]) ? '–' : `${r[6].toFixed(1)}×`), el('td', null, r[7]))));
    table.querySelectorAll('thead button').forEach((b, i) => b.parentElement.setAttribute('aria-sort', i === sort.k ? (sort.d > 0 ? 'ascending' : 'descending') : 'none'));
  }
  table.addEventListener('toggle', fillTable); table.querySelectorAll('thead button').forEach((b, i) => b.addEventListener('click', () => { sort = { k: i, d: sort.k === i ? -sort.d : i > 2 && i < 7 ? -1 : 1 }; fillTable(); }));

  // ---- time ----
  const playButton = $('#mkplay', root); let timer = 0;
  const stop = () => { clearInterval(timer); f.play = 0; playButton.textContent = '▶ Play the days'; playButton.setAttribute('aria-pressed', 'false'); };
  const go = t => { f.t = clamp(t, F, n - 1); return show(); };
  playButton.addEventListener('click', () => { if (f.play) { stop(); show(); return; } if (f.t >= n - 1) f.t = F; f.play = 1; playButton.textContent = '❚❚ Pause'; playButton.setAttribute('aria-pressed', 'true'); timer = setInterval(() => { if (document.hidden || root.classList.contains('wait')) return; if (f.t >= n - 1) { stop(); show(); return; } go(f.t + 1); }, still ? 900 : 260); });
  $('#mkback', root).addEventListener('click', () => { stop(); go(f.t - 1).then(() => tell(out.textContent)); }); $('#mknext', root).addEventListener('click', () => { stop(); go(f.t + 1).then(() => tell(out.textContent)); });
  slider.addEventListener('input', () => { if (f.play) stop(); go(+slider.value); });
  $('#mkwide', root).addEventListener('change', e => { f.wide = +e.target.value; show(); });
  $('#mkjump', root).addEventListener('click', e => { const b = e.target.closest('button[data-day]'); if (!b) return; stop(); const d = Math.round(Date.parse(b.dataset.day) / 864e5); let i = market.days.findIndex(x => x >= d); if (i < 0) i = n - 1; go(i); });
  new ResizeObserver(draw).observe(canvas); again(draw);
  return { go, get day() { return f.t; }, stop };
}
