// The oscilloscope: keeps what the two channels measured, finds the start of the picture and measures the wave.
import { $, el, sharp } from '../kit.js';
import { PARTS } from './parts.js';
import { showValue } from './solver.js';
import { field } from './panel.js';

const KEEP = 12000, COL = ['#ffd84d', '#6db8ff'];
export class Scope {
  constructor(app, box) { Object.assign(this, { app, box, data: new Map(), id: null, key: '', net: null }); }
  reset() { this.data.clear(); this.net = null; }
  look(id) { return this.app.doc.parts.get(id)?.v; }
  // The solver must look often enough for the chosen time per square
  step(ids) { this.net = this.app.sim?.net ?? this.net; let h = 1; for (const id of ids) h = Math.min(h, (this.look(id)?.time ?? 1) / 25); return h; }
  add(id, t, a, b) { let d = this.data.get(id); if (!d) this.data.set(id, d = { t: new Float64Array(KEEP), v: [new Float64Array(KEEP), new Float64Array(KEEP)], n: 0 }); if (d.n && t - d.t[(d.n - 1) % KEEP] < (this.look(id)?.time ?? 1) / 420) return; const i = d.n++ % KEEP; d.t[i] = t; d.v[0][i] = a; d.v[1][i] = b; }
  // Where the picture begins: at the newest passage of the trigger level that already has a full picture behind it
  begin(d, v) {
    const last = d.t[(d.n - 1) % KEEP], span = v.time * 10, from = Math.max(0, d.n - KEEP); if (!v.trig || last < span * 1.02) return Math.max(d.t[from % KEEP], last - span); const y = d.v[v.trig - 1], up = v.edge === 'up' ? 1 : -1;
    for (let i = d.n - 1; i > from; i--) { const t = d.t[i % KEEP]; if (t > last - v.time * 9) continue; if (t < last - span * 3) break; const a = (y[(i - 1) % KEEP] - v.level) * up, b = (y[i % KEEP] - v.level) * up; if (a < 0 && b >= 0) { const t0 = d.t[(i - 1) % KEEP]; return t0 + (t - t0) * a / (a - b) - v.time; } } return last - span;
  }
  first(d, t) { let lo = Math.max(0, d.n - KEEP), hi = d.n; while (lo < hi) { const m = (lo + hi) >> 1; if (d.t[m % KEEP] < t) lo = m + 1; else hi = m; } return lo; }
  trace(c, id, x, y, w, h, wide) {
    const d = this.data.get(id), v = this.look(id), p = this.app.doc.parts.get(id); if (!d?.n || !v) return; const t0 = this.begin(d, v), span = v.time * 10, base = v.zero === 'low' ? 7 : 4, cols = Math.max(80, Math.round(w * wide)), { net } = this;
    for (const ch of [1, 0]) {
      if (net && !net.wired(p, String(ch + 1))) continue; const q = d.v[ch], per = v[`v${ch + 1}`], at = i => y + (base - Math.max(-9, Math.min(9, q[i % KEEP] / per))) / 8 * h; c.strokeStyle = COL[ch]; c.lineWidth = 1.7 / wide; c.lineJoin = 'round'; c.beginPath(); let i = Math.max(0, this.first(d, t0) - 1), col = -1, lo = 0, hi = 0, on = false;
      for (; i < d.n; i++) { const f = (d.t[i % KEEP] - t0) / span; if (f > 1.01) break; const k = Math.round(f * cols), yy = at(i), X = x + f * w; if (k !== col) { if (on && hi - lo > 0) { const px = x + col / cols * w; c.moveTo(px, lo); c.lineTo(px, hi); c.moveTo(px, this.y); } if (!on) { c.moveTo(X, yy); on = true; } else c.lineTo(X, yy); col = k; lo = hi = yy; } else { lo = Math.min(lo, yy); hi = Math.max(hi, yy); } this.y = yy; }
      c.stroke();
    }
  }
  // Highest, lowest, mean and frequency of what is kept from the last pictures
  measure(id, ch) {
    const d = this.data.get(id), v = this.look(id); if (!d?.n || !v) return null; const q = d.v[ch], last = d.t[(d.n - 1) % KEEP], from = this.first(d, Math.max(0, last - v.time * 10)); let lo = Infinity, hi = -Infinity, sum = 0, time = 0; for (let i = from; i < d.n; i++) { const x = q[i % KEEP]; lo = Math.min(lo, x); hi = Math.max(hi, x); if (i > from) { const h = d.t[i % KEEP] - d.t[(i - 1) % KEEP]; sum += (x + q[(i - 1) % KEEP]) / 2 * h; time += h; } }
    const mid = (lo + hi) / 2, slack = (hi - lo) * 0.15, ups = []; let low = false; if (hi - lo > Math.max(0.002, Math.abs(hi) * 0.004)) for (let i = from + 1; i < d.n; i++) { const a = q[(i - 1) % KEEP], b = q[i % KEEP]; if (b < mid - slack) low = true; if (low && b >= mid) { const t = d.t[(i - 1) % KEEP]; ups.push(a < mid ? t + (d.t[i % KEEP] - t) * (mid - a) / (b - a) : t); low = false; } }
    return { hi, lo, mean: time ? sum / time : hi, hz: ups.length > 2 ? (ups.length - 1) / (ups.at(-1) - ups[0]) : 0 };
  }

  // ---- the big picture beside the board ----
  show(force) {
    const { app, box } = this, all = [...app.doc.parts.values()].filter(p => p.t === 'osc'), p = all.find(q => app.picked.has(q.id)) ?? all.find(q => q.id === this.id) ?? all[0], key = `${all.map(q => q.id).join()}|${p?.id}|${p ? JSON.stringify(p.v) : ''}`; if (!force && key === this.key) return; this.key = key; this.id = p?.id ?? null; const kept = box.contains(document.activeElement) ? document.activeElement.id : '';
    if (!p) { box.replaceChildren(el('h2', {}, 'Oscilloscope'), el('p', {}, 'It draws the voltage over time. Put one on the board and join channel 1 with the point you want to see.'), el('button.pri', { type: 'button', onclick: () => app.place('osc', undefined) }, 'Add an oscilloscope')); this.canvas = null; return; }
    if (!this.canvas || this.canvas.dataset.id !== p.id) this.canvas = el('canvas.osc', { 'data-id': p.id, role: 'img', 'aria-label': 'Voltage over time. The measured values stand below as text.' }); this.table = el('table.meas');
    box.replaceChildren(el('h2', {}, `${p.id} `, el('span', {}, 'Oscilloscope')), this.canvas, this.table, all.length > 1 ? el('p.dim', {}, 'Tap another oscilloscope on the board to see it here.') : '', el('div.vals', {}, PARTS.osc.vals.map((v, i) => field(app, p, v, `o${i}`)))); if (kept) $(`#${kept}`, box)?.focus({ preventScroll: true }); this.tick();
  }
  draw() {
    const { canvas: g, id } = this; if (!g?.isConnected || !g.offsetWidth) return; const [c, w, h] = sharp(g), v = this.look(id); if (!v) return; c.clearRect(0, 0, w, h); c.fillStyle = '#06110d'; c.fillRect(0, 0, w, h); c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 10; i++) { c.moveTo(i * w / 10, 0); c.lineTo(i * w / 10, h); } for (let i = 1; i < 8; i++) { c.moveTo(0, i * h / 8); c.lineTo(w, i * h / 8); } c.strokeStyle = 'rgba(140,220,180,.2)'; c.stroke();
    const y0 = (v.zero === 'low' ? 7 : 4) * h / 8; c.beginPath(); c.moveTo(0, y0); c.lineTo(w, y0); c.strokeStyle = 'rgba(190,240,215,.5)'; c.stroke(); c.fillStyle = 'rgba(210,240,225,.85)'; c.font = '600 12px Inter, sans-serif'; c.textBaseline = 'bottom'; c.fillText('0 V', 5, y0 - 2); this.trace(c, id, 0, 0, w, h, 1);
  }
  tick() {
    this.draw(); if (!this.table?.isConnected) return; const p = this.app.doc.parts.get(this.id), { net } = this; if (!p) return; const rows = [1, 2].filter(n => net?.wired(p, String(n))).map(n => [n, this.measure(this.id, n - 1)]).filter(([, m]) => m);
    this.table.replaceChildren(el('thead', {}, el('tr', {}, ['Channel', 'Highest', 'Lowest', 'Peak to peak', 'Frequency'].map(t => el('th', { scope: 'col' }, t)))), el('tbody', {}, rows.length ? rows.map(([n, m]) => el('tr', {}, el('th', { scope: 'row' }, el('i', { style: `background:${COL[n - 1]}` }), String(n)), [showValue(m.hi, 'V'), showValue(m.lo, 'V'), showValue(m.hi - m.lo, 'V'), m.hz ? showValue(m.hz, 'Hz') : 'none'].map(t => el('td', {}, t.replace('-', '−'))))) : el('tr', {}, el('td', { colspan: '5' }, this.app.sim ? 'Nothing is joined with a channel yet.' : 'Press Start to measure.'))));
  }
}
