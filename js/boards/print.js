// The printed side of a board: solder mask with copper lines, white print, soft shadows under the parts, and below it
// on the same canvas the small prints that sit on the chips. One picture per board.
import { dice } from '../journal/shape.js';
const mix = (hex, to, a) => { const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [p, q] = [n(hex), n(to)]; return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * a)).join()})`; };
const PAD = 0.6;                                                                       // a border, so that no colour creeps in from outside

export function sheet(data, extra, signs, scale) {
  const [w, h] = data.size, wide = Math.max(w, 40) + 2 * PAD, spots = []; let x = PAD, y = h + 3 * PAD + 1.6, row = 0;             // signs lie in rows under the board
  for (const s of signs) { if (x + s.w > wide) { x = PAD; y += row + PAD; row = 0; } spots.push([x, y, s.w, s.h]); x += s.w + PAD; row = Math.max(row, s.h); }
  const high = y + row + PAD, canvas = document.createElement('canvas'); canvas.width = Math.round(wide * scale); canvas.height = Math.round(high * scale); const c = canvas.getContext('2d');
  const uv = (a, b) => [(a + PAD) / wide, 1 - (b + PAD) / high], patch = (i) => [(PAD + 1 + i * 2) / wide, 1 - (h + 2 * PAD + 0.9) / high];
  // o: names, marks, shadows (true or a set of part ids), places = [[letter, part or header block]]
  const paint = (o = {}) => { c.setTransform(scale, 0, 0, scale, 0, 0); c.clearRect(0, 0, wide, high); c.save(); c.translate(PAD, PAD); board(c, data, extra, o, scale); c.restore();
    ['edge', 'mask'].forEach((k, i) => { c.fillStyle = k === 'edge' ? extra.edge : data.colour; c.fillRect(PAD + i * 2, h + 2 * PAD, 2, 1.8); });
    signs.forEach((s, i) => { const [a, b] = spots[i]; c.save(); c.beginPath(); c.rect(a, b, s.w, s.h); c.clip(); c.translate(a + s.w / 2, b + s.h / 2); s.draw(c); c.restore(); }); };
  return { canvas, uv, patch, spot: i => { const [a, b, sw, sh] = spots[i]; return [a / wide, 1 - (b + sh) / high, (a + sw) / wide, 1 - b / high]; }, paint, wide, high };
}

export const outline = (c, data) => { c.beginPath(); data.outline.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const holesOf = data => data.headers.flatMap(r => (r.pads ? [] : r.pins.map((_, i) => [r.x + i * r.dx, r.y + i * r.dy])));

function board(c, data, extra, o, scale) {
  const [w, h] = data.size, base = data.colour, r = dice(data.id.length * 97 + data.id.charCodeAt(0)), light = mix(base, '#ffffff', 0.11), deep = mix(base, '#000000', 0.3), dark = mix(base, '#000000', 0.42);
  c.fillStyle = base; c.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); const g = c.createRadialGradient(w * 0.4, h * 0.3, 2, w * 0.5, h * 0.5, w * 0.75); g.addColorStop(0, mix(base, '#ffffff', 0.05)); g.addColorStop(1, mix(base, '#000000', 0.1)); c.fillStyle = g; c.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD);
  // copper lines under the mask: a dark gap on both sides, the line itself a little lighter
  const ways = routes(data, extra, r); c.lineJoin = 'round'; c.lineCap = 'round'; for (const [wide, colour] of [[0.56, deep], [0.26, light]]) { c.lineWidth = wide; c.strokeStyle = colour; for (const p of ways) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } }
  const dot = (x, y, a, b) => { c.fillStyle = light; c.beginPath(); c.arc(x, y, a, 0, 7); c.fill(); c.fillStyle = dark; c.beginPath(); c.arc(x, y, b, 0, 7); c.fill(); }; for (const p of ways) dot(...p.at(-1), 0.34, 0.16); for (let i = 0; i < w * h / 45; i++) dot(1.5 + r() * (w - 3), 1.5 + r() * (h - 3), 0.3, 0.14);
  c.fillStyle = dark; for (const [x, y] of holesOf(data)) { c.beginPath(); c.arc(x, y, 1.12, 0, 7); c.fill(); } for (const [x, y, a] of data.holes) { c.beginPath(); c.arc(x, y, a + 0.9, 0, 7); c.fill(); }
  // soft shadows where a part stands. The part itself is drawn far outside, only its blurred shadow falls on the board.
  if (o.shadows) { c.save(); outline(c, data); c.clip(); c.shadowColor = 'rgba(0,0,0,.72)'; c.shadowOffsetX = 4000; c.fillStyle = '#000'; const k = 4000 / scale; const put = (x, y, a, b, z) => { c.shadowBlur = Math.min(30, 0.35 + z * 0.22) * scale; c.fillRect(x - a / 2 - k, y - b / 2, a, b); };
    for (const p of data.parts) if (!p.under && !p.flat) if (o.shadows === true || o.shadows.has(p.id)) put(p.x, p.y, p.w * 0.98, p.h * 0.98, Math.min(8, p.z)); for (const q of data.headers) if (!q.pads && !q.down && (o.shadows === true || o.shadows.has(q.block ?? q.id))) put(q.x + q.dx * (q.n - 1) / 2, q.y + q.dy * (q.n - 1) / 2, q.dx * (q.n - 1) + 2.5, q.dy * (q.n - 1) + 2.5, q.female ? 6 : 2); c.restore(); }
  // coloured fields, then the white print
  if (o.marks !== false) for (const [tone, points] of extra.fields ?? []) { c.fillStyle = tone; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); }
  c.fillStyle = c.strokeStyle = data.ink; c.textBaseline = 'middle'; const text = (s, x, y, size, turn = 0, align = 'left', weight = 600, tone = data.ink) => { c.save(); c.fillStyle = tone; c.translate(x, y); c.rotate(turn * Math.PI / 180); c.scale(0.1, 0.1); c.font = `${weight} ${size * 10}px ${weight > 700 ? 'Archivo' : 'Inter'}, sans-serif`; c.textAlign = align; c.fillText(s, 0, 0); c.restore(); };
  if (o.marks !== false) {
    c.lineWidth = 0.16; for (const p of data.parts) { if (p.fixed || p.under) continue; const a = p.w / 2 + 0.35, b = p.h / 2 + 0.35, e = Math.min(a, b) * 0.55; c.beginPath(); if (o.places) { c.rect(p.x - a, p.y - b, 2 * a, 2 * b); } else for (const sx of [-1, 1]) for (const sy of [-1, 1]) { c.moveTo(p.x + sx * a, p.y + sy * (b - e)); c.lineTo(p.x + sx * a, p.y + sy * b); c.lineTo(p.x + sx * (a - e), p.y + sy * b); } c.stroke(); }
    for (const q of data.headers) { if (q.pads || (q.down && !o.places)) continue; c.strokeRect(q.x - 1.4, q.y - 1.4, q.dx * (q.n - 1) + 2.8, q.dy * (q.n - 1) + 2.8); } if (!o.places) for (const m of extra.marks ?? []) text(...m); if (!o.places) for (const l of extra.lines ?? []) { c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
    for (const [id, [side, size, flat]] of Object.entries(extra.rows ?? {})) { const q = data.headers.find(q => q.id === id); q.pins.forEach((n, i) => { const s = extra.names?.[n] ?? n, x = q.x + i * q.dx, y = q.y + i * q.dy; if (!s) return; if (q.dy) text(s, x + side * 1.75, y, size, 0, side > 0 ? 'left' : 'right'); else if (flat) text(s, x, y + side * 1.95, s.length > 2 ? size * 0.86 : size, 0, 'center'); else text(s, x, y + side * 1.75, size, -90, side > 0 ? 'right' : 'left'); }); }
  }
  for (const [letter, p] of o.places ?? []) { if (p.strip) continue; const x0 = Math.max(0.5, p.x - p.w / 2), x1 = Math.min(data.size[0] - 0.5, p.x + p.w / 2), y0 = Math.max(0.5, p.y - p.h / 2), y1 = Math.min(data.size[1] - 0.5, p.y + p.h / 2), s = Math.min(5.5, Math.max(1.9, Math.min(x1 - x0, y1 - y0) * 0.8)); text(letter, (x0 + x1) / 2, (y0 + y1) / 2 + s * 0.05, s, 0, 'center', 800); }   // in the middle of what lies on the board
}

// Lines from the pins to a chip: straight down, then all turn by 45 degrees, so they never cross
function routes(data, extra, r) {
  const out = []; for (const [row, part, share] of extra.fans ?? []) {
    const q = data.headers.find(q => q.id === row), p = data.parts.find(p => p.id === part), flat = !q.dy, [px, py, pw, ph] = flat ? [p.x, p.y, p.w, p.h] : [p.y, p.x, p.h, p.w], line = flat ? q.y : q.x, way = Math.sign(py - line), edge = py - way * (ph / 2 - 0.4), room = Math.abs(edge - line) - 2.4, first = flat ? q.x : q.y;
    q.pins.forEach((_, i) => { const x = first + i * 2.54, to = px + ((i - (q.n - 1) / 2) / q.n) * pw * share, d = Math.abs(to - x), y = line + way * 1.6, pts = d <= room ? [[x, line], [x, y], [to, y + way * d], [to, edge]] : [[x, line], [x, y + way * (0.6 + r() * 2)], [x + Math.sign(to - x) * (1 + r() * 1.6), y + way * (1.6 + r() * 2.4)]]; out.push(flat ? pts : pts.map(([a, b]) => [b, a])); });
  }
  for (const [, x, y] of extra.tiny ?? []) { const s = r() < 0.5 ? -1 : 1, a = 1.2 + r() * 3, b = 0.8 + r() * 2.2, v = r() < 0.5 ? -1 : 1; out.push([[x, y], [x + s * a, y], [x + s * (a + b), y + v * b], [x + s * (a + b), y + v * (b + r() * 3)]].map(([m, n]) => [Math.min(data.size[0] - 0.9, Math.max(0.9, m)), Math.min(data.size[1] - 0.9, Math.max(0.9, n))])); }
  return out;
}
