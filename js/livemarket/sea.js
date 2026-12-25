// The market sea. Height: how far a price stands above or below its own average of 24 hours, which is the water line.
// To the right the water gets rougher: the chance to fall 1% or more within the next hour. The waves show the same thing.
import { sharp, colour, again, clamp, still, whileSeen } from '../kit.js';
const L = 46, R = 16, T = 12, B = 40, XT = [0.5, 0.1, 0.2, 0.3, 0.7, 0.9, 0.05, 0.4, 0.6, 0.8, 0.02, 0.15, 0.01], YT = [0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002].flatMap(v => [v, -v]);
export function sea(canvas, { list, change, chosen, onhover, onpick }) {
  const small = matchMedia('(max-width: 760px)').matches; let W = 0, H = 0, c, p = null, far = 0.5, tall = 0.06, seen = new Map(), hover = null, clock = 0, dirty = true;
  const look = () => { p = Object.fromEntries(['sky1', 'sky2', 'sea1', 'sea2', 'foam', 'up', 'down', 'ink', 'mute', 'now', 'flat'].map(k => [k, colour(`--${k}`)])); dirty = true; }; look(); again(look);
  // both scales follow the market: in a calm hour the picture comes closer, in a storm it steps back
  const bend = v => Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / tall)); const X = q => L + (W - L - R) * Math.min(1, clamp(q, 0, 1) / far) ** 0.7, mid = () => T + (H - T - B) * 0.52, Y = a => mid() - bend(a) * (a >= 0 ? mid() - T - 14 : H - B - mid() - 14);
  const wave = (x, t) => { const k = clamp((x - L) / (W - L - R), 0, 1) * Math.min(1, far * 1.5), size = 1.2 + 30 * k ** 1.7; return Math.sin(x * 0.021 - t * (0.5 + k)) * size * 0.6 + Math.sin(x * 0.047 + t * (0.9 + k * 1.3)) * size * 0.32 + Math.sin(x * 0.11 - t * 2.1) * size * 0.16; };
  const radius = x => clamp(5 + 4.1 * Math.log10((x.turn || 0) / 1e6 + 1), 5, W < 560 ? 15 : 19);
  function water(t, alpha, y0 = mid()) { c.beginPath(); c.moveTo(0, H); c.lineTo(0, y0); for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, y0 + wave(x, t)); c.lineTo(W, H); c.closePath(); const g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, p.sea1); g.addColorStop(1, p.sea2); c.globalAlpha = alpha; c.fillStyle = g; c.fill(); c.globalAlpha = 1; }
  function draw(now, step) {
    [c, W, H] = sharp(canvas, small ? 2 : 2.5); if (W < 60) return; const t = still ? 0 : now, m = mid(), ready = list().filter(x => x.ready && !Number.isNaN(x.down)), pull = still || dirty ? 1 : 1 - Math.exp(-step * 3.2); dirty = false;
    if (ready.length) { let q = 0, a = 0; for (const x of ready) { q = Math.max(q, x.down); a = Math.max(a, Math.abs(x.above)); } far += (clamp(q * 1.14, 0.16, 1) - far) * pull; tall += (clamp(a * 1.2, 0.015, 0.25) - tall) * pull; }
    const g = c.createLinearGradient(0, 0, 0, m); g.addColorStop(0, p.sky1); g.addColorStop(1, p.sky2); c.fillStyle = g; c.fillRect(0, 0, W, H); water(t, 1);
    c.font = '12px Inter, system-ui, sans-serif'; c.textBaseline = 'middle'; c.lineWidth = 1;
    const xs = []; for (const q of XT) { const x = X(q); if (q > far * 0.985 || xs.some(u => Math.abs(u - x) < 46)) continue; xs.push(x); c.strokeStyle = p.mute; c.globalAlpha = 0.16; c.beginPath(); c.moveTo(x, T); c.lineTo(x, H - B); c.stroke(); c.globalAlpha = 1; c.fillStyle = p.ink; c.textAlign = 'center'; c.fillText(`${Math.round(q * 100)}%`, x, H - B + 11); }
    c.textAlign = 'left'; const ys = [m]; for (const q of YT) { const y = Y(q); if (Math.abs(q) > tall || y < T + 16 || y > H - B - 16 || ys.some(u => Math.abs(u - y) < 24)) continue; ys.push(y); c.fillStyle = p.ink; c.globalAlpha = 0.8; c.fillText(`${q > 0 ? '+' : '−'}${+Math.abs(q * 100).toFixed(1)}%`, 6, y); c.globalAlpha = 1; }
    c.fillStyle = p.ink; c.textAlign = 'center'; c.font = '600 12.5px Inter, system-ui, sans-serif'; c.fillText(W < 560 ? 'Chance to fall 1% or more within the hour' : 'Chance that the price falls 1% or more within the next hour', L + (W - L - R) / 2, H - 13);
    const me = chosen(), all = [];
    for (const x of ready) { let s = seen.get(x.id); const tx = X(x.down), ty = Y(x.above); if (!s) seen.set(x.id, s = { x: tx, y: ty, r: radius(x) }); s.x += (tx - s.x) * pull; s.y += (ty - s.y) * pull; s.r += (radius(x) - s.r) * pull; s.of = x; all.push(s); }
    all.sort((a, b) => b.r - a.r); c.globalAlpha = 0.8;
    for (const [t, right, y] of [['high and restless', 1, T + 8], ['low and restless', 1, H - B - 8], ['high and calm', 0, T + 8], ['low and calm', 0, H - B - 8]]) if (!all.some(s => Math.abs(s.y - y) < s.r + 28 && (right ? s.x > W - R - 130 : s.x < L + 130))) { c.textAlign = right ? 'right' : 'left'; c.fillText(t, right ? W - R : L, y); } c.globalAlpha = 1;
    for (const s of all) { const h = s.of.trail; if (h.length < 2) continue; c.beginPath(); h.forEach(([q, a], i) => c[i ? 'lineTo' : 'moveTo'](X(q), Y(a))); c.lineTo(s.x, s.y); c.strokeStyle = s.of === me || s.of === hover ? p.now : p.ink; c.globalAlpha = s.of === me || s.of === hover ? 0.9 : 0.2; c.lineWidth = s.of === me ? 2 : 1.3; c.stroke(); } c.globalAlpha = 1;
    for (const s of all) { const v = change(s.of), k = clamp(Math.abs(v) / (s.of.usualHour * 0.9), 0, 1); c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fillStyle = p.flat; c.fill(); c.globalAlpha = 0.25 + 0.75 * k; c.fillStyle = v < 0 ? p.down : p.up; if (v) c.fill(); c.globalAlpha = 1; c.lineWidth = 1.5; c.strokeStyle = p.sky1; c.stroke();
      if (Math.abs(v) > 0.0004) { const d = v < 0 ? 1 : -1, y = s.y + d * (s.r + 4), w = 3.2 + 2 * k; c.beginPath(); c.moveTo(s.x - w, y); c.lineTo(s.x + w, y); c.lineTo(s.x, y + d * (3.5 + 3 * k)); c.closePath(); c.fillStyle = v < 0 ? p.down : p.up; c.fill(); }
      if (s.of === me || s.of === hover) { c.beginPath(); c.arc(s.x, s.y, s.r + 4.5, 0, 7); c.lineWidth = 2; c.strokeStyle = p.now; c.stroke(); } }
    water(t, 0.2); c.beginPath(); for (let x = 0; x <= W + 6; x += 6) c[x ? 'lineTo' : 'moveTo'](x, m + wave(x, t)); c.strokeStyle = p.foam; c.lineWidth = 2; c.stroke();
    names(all, me); c.font = '12px Inter, system-ui, sans-serif'; c.textAlign = 'right'; c.lineWidth = 3; c.strokeStyle = p.sea1; c.strokeText(W < 560 ? 'average of 24 hours' : 'water line: average price of the last 24 hours', W - R, m + 34); c.fillStyle = p.ink; c.fillText(W < 560 ? 'average of 24 hours' : 'water line: average price of the last 24 hours', W - R, m + 34);
  }
  function names(all, me) { // the important names first; a name that would cover another one stays away
    const used = all.map(s => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]), order = [...all].sort((a, b) => (b.of === me) - (a.of === me) || (b.of === hover) - (a.of === hover) || worth(b.of) - worth(a.of)), put = []; c.textAlign = 'left'; c.textBaseline = 'middle';
    for (const s of order) { const big = s.of === me || s.of === hover; c.font = `${big ? 700 : 600} ${big ? 13 : 12}px Inter, system-ui, sans-serif`; const w = c.measureText(s.of.tag).width; let at = null;
      for (const [x, y] of [[s.x + s.r + 4, s.y], [s.x - s.r - 4 - w, s.y], [s.x - w / 2, s.y - s.r - 9], [s.x - w / 2, s.y + s.r + 9]]) { const b = [x - 2, y - 7, x + w + 2, y + 7]; if (x < L - 4 || x + w > W - 2 || y < 8 || y > H - B - 2) continue; const hit = q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]; if (put.some(hit) || (!big && used.some(hit))) continue; at = [x, y, b]; break; }
      if (!at) continue; put.push(at[2]); c.lineWidth = 3; c.strokeStyle = p.sky1; c.globalAlpha = 0.7; c.strokeText(s.of.tag, at[0], at[1]); c.globalAlpha = 1; c.fillStyle = p.ink; c.fillText(s.of.tag, at[0], at[1]); }
  }
  const worth = x => Math.log10((x.turn || 1) + 1) + x.down * 6 + Math.abs(bend(x.above)) * 4;
  const near = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, d = 30; for (const s of seen.values()) { if (!s.of?.ready || !list().includes(s.of)) continue; const q = Math.max(0, Math.hypot(s.x - x, s.y - y) - s.r); if (q < d) { d = q; best = s; } } return best; };
  const show = s => { hover = s?.of ?? null; canvas.style.cursor = s ? 'pointer' : ''; onhover(s && { x: s.of, left: s.x, top: s.y, r: s.r, W, H }); };
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') show(near(e)); }); canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') show(null); });
  canvas.addEventListener('click', e => { const s = near(e); show(s); if (s) onpick(s.of); });
  canvas.addEventListener('keydown', e => { const l = list().filter(x => x.ready).sort((a, b) => b.down - a.down), i = l.indexOf(hover ?? chosen()), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key]; if (e.key === 'Enter' && hover) return onpick(hover); if (e.key === 'Escape') return show(null); if (to === undefined || !l.length) return; e.preventDefault(); show(seen.get(l[(to + l.length) % l.length].id)); });
  const slow = small ? 1 / 21 : 1 / 40; let left = 0, wait = 0; whileSeen(canvas, (now, step) => { left += step; if (still ? (wait += step) < 1 : left < slow) return; wait = 0; draw(now, left); clock = now; left = 0; }); new ResizeObserver(() => { dirty = true; draw(clock, 1); }).observe(canvas);
  return { place: () => hover && seen.get(hover.id) && show(seen.get(hover.id)), forget: () => seen.clear() };
}
