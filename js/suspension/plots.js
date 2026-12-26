// Curves on a canvas: thin lines, a quiet grid, one axis, a line that marks the moment.
import { colour, sharp } from '../kit.js';
const nice = span => { const p = 10 ** Math.floor(Math.log10(span)), m = span / p; return (m > 5 ? 2 : m > 2 ? 1 : m > 1 ? 0.5 : 0.2) * p; };
// lines: [{ y: list, colour: '--x', thin }], area: { y, colour }, unit, min, max: at least this much, x: seconds for each value
export function plot(canvas, { time, lines, area = null, unit, least = [0, 1], now = null, dots = null, red = null, bare = false }) {
  const [c, w, h] = sharp(canvas); if (!w || !h) return null; const [L, R, B, A] = bare ? [10, 10, 8, 8] : [46, 10, 24, 10]; let lo = least[0], hi = least[1]; for (const { y } of [...lines, ...(area ? [area] : [])]) for (const v of y) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const step = nice((hi - lo) / (h > 150 ? 1.6 : 0.9)); lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step; const X = t => L + t / time * (w - L - R), Y = v => A + (hi - v) / (hi - lo) * (h - A - B), ink = colour('--mute'); c.clearRect(0, 0, w, h); c.font = '12px Inter, system-ui, sans-serif'; c.textBaseline = 'middle'; c.lineWidth = 1; c.lineJoin = 'round';
  for (let v = lo; v <= hi + step / 9; v += step) { const y = Math.round(Y(v)) + 0.5, zero = Math.abs(v) < step / 9; c.strokeStyle = colour('--line'); c.globalAlpha = zero ? 1 : 0.45; c.beginPath(); c.moveTo(L, y); c.lineTo(w - R, y); c.stroke(); c.globalAlpha = 1; c.fillStyle = ink; c.textAlign = 'right'; if (!bare) c.fillText(`${+v.toFixed(2)}`.replace('-', '−'), L - 7, y); }
  if (!bare) { c.textAlign = 'center'; const ts = nice(time / 1.4); for (let t = 0; t <= time + 1e-6; t += ts) if (X(t) < w - 26) c.fillText(`${+t.toFixed(2)}${t ? '' : ' s'}`, X(t), h - 9); c.textAlign = 'left'; c.fillText(unit, 2, h - 9); }
  const trace = y => { const n = y.length - 1, skip = Math.max(1, Math.floor(n / (w * 2))); c.beginPath(); for (let i = 0; i <= n; i += skip) c.lineTo(X(i / n * time), Y(y[i])); };
  if (area) { trace(area.y); c.lineTo(X(time), Y(0)); c.lineTo(X(0), Y(0)); c.closePath(); c.fillStyle = colour(area.colour); c.fill(); }
  if (red) { c.fillStyle = colour('--bad'); const n = red.length - 1; for (let i = 0, from = -1; i <= n + 1; i++) { const on = i <= n && red[i]; if (on && from < 0) from = i; if (!on && from >= 0) { c.globalAlpha = 0.28; c.fillRect(X(from / n * time), A, Math.max(1.5, X(i / n * time) - X(from / n * time)), h - A - B); c.globalAlpha = 1; from = -1; } } }
  for (const l of lines) { trace(l.y); c.strokeStyle = colour(l.colour); c.lineWidth = l.thin ? 1.25 : 2; c.globalAlpha = l.thin ? 0.5 : 1; c.stroke(); c.globalAlpha = 1; }
  if (dots) { c.fillStyle = colour(dots.colour); for (const [t, v] of dots.at) { c.beginPath(); c.arc(X(t), Y(v), 4, 0, 7); c.fill(); } }
  if (now !== null) { const x = X(now); c.strokeStyle = colour('--ink'); c.lineWidth = 1; c.beginPath(); c.moveTo(x, A); c.lineTo(x, h - B); c.stroke(); for (const l of lines) if (!l.thin) { const n = l.y.length - 1, y = Y(l.y[Math.min(n, Math.round(now / time * n))]); c.fillStyle = colour('--panel'); c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.fillStyle = colour(l.colour); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } }
  return px => Math.max(0, Math.min(time, (px - L) / (w - L - R) * time)); // place on the canvas → moment
}
