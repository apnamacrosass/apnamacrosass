// A candle chart on one canvas: drag or arrow keys to move through time, wheel, pinch or + and - to zoom,
// zones and lines on top, volume below. Rising candles are hollow and falling ones are filled, so nobody needs to tell colours apart.
import { colour, sharp, again, clamp } from '../kit.js';
import { dayText, zoneOn } from './core.js';
export const money = (x, sign = '') => Number.isFinite(x) ? sign + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '–';
export const percent = (x, d = 1) => Number.isFinite(x) ? `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(d)}%` : '–';
export const paint = () => ({ ink: colour('--ink'), mute: colour('--mute'), line: colour('--line'), up: colour('--up'), down: colour('--down'), now: colour('--now'), panel: colour('--stage'), blue: colour('--c1'), violet: colour('--c2'), acc: colour('--acc') });

export function candles(canvas, onmove = () => {}) {
  const v = { bars: null, end: 0, wide: 90, last: 0, cross: -1, zones: [], lines: [], marks: [], levels: [], dates: true };
  let queued = 0; const draw = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; render(); }); };
  const FOOT = 20;
  function box() { const w = canvas.clientWidth - (v.axis ?? 58), step = w / v.wide; return { w, step, from: v.end - v.wide + 1 }; }
  function render() {
    const [c, W, H] = sharp(canvas); c.clearRect(0, 0, W, H); const b = v.bars; if (!b || W < 50) return;
    const p = paint(), { w, step, from } = box(), a = Math.max(0, from), z = Math.min(v.last, v.end), volume = H * 0.14, top = 10, base = H - FOOT - volume - 8;
    let hi = -Infinity, lo = Infinity; for (let i = a; i <= z; i++) { hi = Math.max(hi, b.h[i]); lo = Math.min(lo, b.l[i]); }
    for (const q of v.levels) if (Number.isFinite(q.price) && q.price < hi * 1.12 && q.price > lo * 0.88) { hi = Math.max(hi, q.price); lo = Math.min(lo, q.price); }
    const pad = (hi - lo || 1) * 0.06; hi += pad; lo -= pad;
    const x = i => (i - from + 0.5) * step, y = q => top + (hi - q) / (hi - lo) * (base - top);
    c.font = '12px Inter, system-ui, sans-serif'; c.textBaseline = 'middle';
    // price lines
    const raw = (hi - lo) / 6, mag = 10 ** Math.floor(Math.log10(raw)), tick = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw);
    c.textAlign = 'left'; for (let q = Math.ceil(lo / tick) * tick; q <= hi; q += tick) { c.strokeStyle = p.line; c.globalAlpha = 0.45; c.beginPath(); c.moveTo(0, Math.round(y(q)) + 0.5); c.lineTo(w, Math.round(y(q)) + 0.5); c.stroke(); c.globalAlpha = 1; if (v.levels.some(k => Number.isFinite(k.price) && Math.abs(y(k.price) - y(q)) < 17)) continue; c.fillStyle = p.mute; c.fillText(v.text ? v.text(q, tick) : q >= 1000 ? q.toFixed(0) : q.toFixed(2), w + 6, y(q)); }
    // months
    c.textAlign = 'center'; let lastX = -99; if (v.dates) for (let i = a; i <= z; i++) { const d = new Date(b.days[i] * 864e5), e = i ? new Date(b.days[i - 1] * 864e5) : null; if (e && d.getUTCMonth() === e.getUTCMonth()) continue; if (x(i) - lastX < 62) continue; lastX = x(i); c.fillStyle = p.mute; c.fillText(d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }), clamp(x(i), 24, w - 24), H - FOOT / 2); }
    // times of the day, for bars shorter than a day
    if (v.clock) { const s = v.clock(b, a, z), every = s.every; for (let i = a; i <= z; i++) { if (b.t[i] % every) continue; const X = x(i); if (X - lastX < 58) continue; lastX = X; c.fillStyle = p.mute; c.fillText(s.text(b.t[i]), clamp(X, 24, w - 24), H - FOOT / 2); } }
    // zones: only what was known on the last day shown
    const named = []; c.save(); c.beginPath(); c.rect(0, 0, w, base + 4); c.clip();
    for (const q of v.zones) {
      if (q.born > z || q.at > z || q.bottom > hi || q.top < lo) continue; const how = zoneOn(q, z), stop = q.broken >= 0 && q.broken <= z ? q.broken : z; if (stop < a) continue; if (how === 'broken' && z - q.broken > 25) continue;
      const x1 = Math.max(0, x(q.at) - step / 2), x2 = Math.min(w, x(stop) + step / 2), y1 = y(q.top), y2 = y(q.bottom); c.fillStyle = q.type === 'bull' ? p.up : p.down;
      c.globalAlpha = how === 'broken' ? 0.07 : how === 'tested' ? 0.16 : 0.26; c.fillRect(x1, y1, x2 - x1, Math.max(2, y2 - y1)); c.globalAlpha = how === 'broken' ? 0.3 : 0.9; c.strokeStyle = c.fillStyle; c.lineWidth = 1; if (q.kind === 'gap') c.setLineDash([4, 3]); c.strokeRect(x1 + 0.5, y1 + 0.5, x2 - x1 - 1, Math.max(2, y2 - y1)); c.setLineDash([]);
      const Y = clamp((y1 + y2) / 2, top + 6, base - 6), X = Math.max(x1, x2 - 66); if (x2 - x1 > 74 && how !== 'broken' && !named.some(k => Math.abs(k - Y) < 14)) { named.push(Y); c.textAlign = 'left'; c.fillStyle = p.ink; c.globalAlpha = 0.9; c.fillText(q.kind === 'gap' ? 'Gap' : `${q.type === 'bull' ? 'Buy' : 'Sell'} block`, X + 4, Y); }
      c.globalAlpha = 1;
    }
    c.restore();
    // volume and candles
    let vm = 1; for (let i = a; i <= z; i++) vm = Math.max(vm, b.v[i]); const body = Math.max(1, Math.min(14, step * 0.66));
    for (let i = a; i <= z; i++) {
      const up = b.c[i] >= b.o[i], X = x(i); c.strokeStyle = c.fillStyle = up ? p.up : p.down;
      c.globalAlpha = 0.4; const vh = b.v[i] / vm * volume; c.fillRect(X - body / 2, H - FOOT - vh, body, vh); c.globalAlpha = 1; c.lineWidth = 1.2; c.beginPath();
      const y1 = y(Math.max(b.o[i], b.c[i])), y2 = Math.max(y1 + 1, y(Math.min(b.o[i], b.c[i]))); c.moveTo(X, y(b.h[i])); c.lineTo(X, y1); c.moveTo(X, y2); c.lineTo(X, y(b.l[i])); c.stroke();
      if (up && body > 3) c.strokeRect(X - body / 2 + 0.6, y1 + 0.6, body - 1.2, Math.max(0.6, y2 - y1 - 1.2)); else c.fillRect(X - body / 2, y1, body, y2 - y1);
    }
    for (const L of v.lines) { c.strokeStyle = p[L.tone] ?? p.acc; c.lineWidth = 1.8; if (L.dash) c.setLineDash(L.dash); c.beginPath(); let on = false; for (let i = a; i <= z; i++) { const q = L.values[i]; if (!Number.isFinite(q)) { on = false; continue; } const Y = clamp(y(q), -20, base + 20); if (on) c.lineTo(x(i), Y); else c.moveTo(x(i), Y); on = true; } c.stroke(); c.setLineDash([]); }
    // names of levels at the right side, never on top of each other
    let used = []; for (const q of v.levels) { if (!Number.isFinite(q.price)) continue; const Y = y(q.price); if (Y < top - 4 || Y > base + 4) continue; c.strokeStyle = p[q.tone]; c.setLineDash([6, 4]); c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, Y); c.lineTo(w, Y); c.stroke(); c.setLineDash([]); let T = Y; while (used.some(u => Math.abs(u - T) < 17)) T -= 17; used.push(T); tag(c, w + 2, T, q.name, p[q.tone], p.panel); }
    for (const m of v.marks) { if (m.i < a || m.i > z) continue; const X = x(m.i), Y = m.buy ? y(b.l[m.i]) + 11 : y(b.h[m.i]) - 11; c.fillStyle = m.buy ? p.up : p.down; c.strokeStyle = p.panel; c.lineWidth = 2; c.beginPath(); const s = m.buy ? 1 : -1; c.moveTo(X, Y - 6 * s); c.lineTo(X + 6, Y + 5 * s); c.lineTo(X - 6, Y + 5 * s); c.closePath(); c.stroke(); c.fill(); }
    if (z === v.last && v.showNow) { c.strokeStyle = p.now; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x(z) + step / 2 + 1, 0); c.lineTo(x(z) + step / 2 + 1, H - FOOT); c.stroke(); }
    if (v.cross >= a && v.cross <= z) { const i = v.cross; c.strokeStyle = p.mute; c.setLineDash([3, 3]); c.lineWidth = 1; c.beginPath(); c.moveTo(x(i), 0); c.lineTo(x(i), H - FOOT); c.moveTo(0, y(b.c[i])); c.lineTo(w, y(b.c[i])); c.stroke(); c.setLineDash([]); tag(c, w + 2, y(b.c[i]), v.text ? v.text(b.c[i]) : money(b.c[i]), p.ink, p.panel, true); }
  }
  function tag(c, x, y, text, col, back, full) { c.font = '600 11.5px Inter, system-ui, sans-serif'; const w = c.measureText(text).width + 8; c.fillStyle = full ? col : back; c.fillRect(x, y - 8, Math.max(w, 30), 16); if (!full) { c.strokeStyle = col; c.lineWidth = 1; c.strokeRect(x + 0.5, y - 7.5, Math.max(w, 30) - 1, 15); } c.fillStyle = full ? back : colour('--ink'); c.textAlign = 'left'; c.fillText(text, x + 4, y + 0.5); c.font = '12px Inter, system-ui, sans-serif'; }
  const setEnd = e => { v.end = clamp(e, Math.min(20, v.last), v.last + 6); draw(); };
  const zoom = k => { v.wide = clamp(Math.round(v.wide * k), 25, Math.max(60, Math.min(520, v.last + 1))); draw(); };
  const point = i => { v.cross = i === null ? -1 : clamp(i, 0, v.last); draw(); onmove(v.cross < 0 ? null : v.cross); };
  const under = e => { const r = canvas.getBoundingClientRect(), { step, from } = box(); return Math.floor((e.clientX - r.left) / step) + from; };
  const down = new Map(); let grab = null, spread = 0;
  canvas.addEventListener('pointerdown', e => { down.set(e.pointerId, e.clientX); canvas.setPointerCapture(e.pointerId); if (down.size === 1) grab = { x: e.clientX, end: v.end, moved: false }; if (down.size === 2) { const [p, q] = [...down.values()]; spread = Math.abs(p - q); grab = null; } });
  canvas.addEventListener('pointermove', e => {
    if (!v.bars) return; if (down.has(e.pointerId)) down.set(e.pointerId, e.clientX);
    if (down.size === 2) { const [p, q] = [...down.values()], s = Math.abs(p - q); if (spread > 10 && Math.abs(s - spread) > 6) { zoom(spread / s); spread = s; } return; }
    if (grab && Math.abs(e.clientX - grab.x) > 5) { grab.moved = true; setEnd(grab.end - Math.round((e.clientX - grab.x) / box().step)); return; }
    if (e.pointerType === 'mouse' || !grab) point(under(e));
  });
  const up = e => { if (grab && !grab.moved && v.bars) point(under(e)); down.delete(e.pointerId); if (!down.size) grab = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => { down.delete(e.pointerId); grab = null; });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !grab) point(null); });
  canvas.addEventListener('wheel', e => { if (!v.bars || !(e.ctrlKey || e.shiftKey || document.activeElement === canvas)) return; e.preventDefault(); if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) setEnd(v.end + Math.sign(e.deltaX || e.deltaY) * Math.ceil(v.wide / 20)); else zoom(e.deltaY > 0 ? 1.12 : 0.89); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    if (!v.bars) return; const i = v.cross < 0 ? Math.min(v.end, v.last) : v.cross, big = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const to = clamp(i + (e.key === 'ArrowLeft' ? -big : big), 0, v.last); point(to); if (to < v.end - v.wide + 2) setEnd(to + v.wide - 3); if (to > v.end) setEnd(to); }
    else if (e.key === '+' || e.key === '=') zoom(0.8); else if (e.key === '-') zoom(1.25); else if (e.key === 'Home') setEnd(v.wide - 1); else if (e.key === 'End') setEnd(v.last); else return; e.preventDefault();
  });
  new ResizeObserver(draw).observe(canvas); again(draw);
  return { view: v, draw, zoom, move: n => setEnd(v.end + n), set(o) { Object.assign(v, o); if (o.bars) { v.last = o.last ?? o.bars.n - 1; v.end = v.last; v.cross = -1; v.wide = Math.min(v.wide, v.last + 1); } draw(); }, toDay(t) { setEnd(Math.min(v.last, t + Math.round(v.wide * 0.25))); } };
}
export { dayText };
