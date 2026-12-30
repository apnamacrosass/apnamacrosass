// Puts the drawing together: the circuit board, copper traces, parts, pads and the white print beside them.
// The same code paints the bench, the small pictures of parts and examples, and the page for the printer.
import { PARTS, pinOf, boxOf, turned, printed } from './parts.js';
import { SYMBOLS, ring, plate, line } from './symbols.js';
import { MODULES } from './modules.js';

const base = { silk: '#f3f8f4', soft: 'rgba(243,248,244,.74)', pad: '#e9c766', hole: '#0a0f0d', chip: '#15181b', tin: '#d5dadc', live: '#ffd75e', pick: '#ffd75e', rim: '#a99254', copper: '#e08e45' };
export const SKINS = {
  dark: { ...base, mask: '#0b0b0d', shine: '#1b1d22', via: '#33363e', body: '#17181c', uno: '#0f6473' },
  white: { ...base, mask: '#ffffff', shine: '#ffffff', via: '#cfd7e6', body: '#eef2fb', uno: '#0b5a78', silk: '#0f1a33', soft: '#33415f', pick: '#f59e0b', rim: '#b88a3a', light: true },
  blue: { ...base, mask: '#052478', shine: '#0f359b', via: '#4a72cc', body: '#041e66', uno: '#0b6a78' },
  paper: { ...base, paper: true, mask: '#fff', shine: '#fff', via: '#ddd', silk: '#111', soft: '#333', pad: '#111', hole: '#fff', chip: '#fff', body: '#fff', tin: '#111', live: '#111', rim: '#bbb', copper: '#111' },
};
const WIRE = { copper: '#e08e45', red: '#ff5a4a', black: '#23282b', blue: '#5ba4ff', green: '#4fd27e', yellow: '#ffd23f', violet: '#bd90ff', white: '#f1f4f6' };
export const wireColour = c => WIRE[c] ?? WIRE.copper;

// Voltage as a colour: 0 V grey, plus over copper to bright yellow, minus violet
const mix = (a, b, t) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`, ZERO = [143, 163, 176], HALF = [232, 138, 62], FULL = [255, 221, 92], LOW = [196, 138, 255];
export const tint = (v, most) => { const t = Math.max(-1, Math.min(1, v / most)); return t < 0 ? mix(ZERO, LOW, -t) : t < 0.5 ? mix(ZERO, HALF, t * 2) : mix(HALF, FULL, t * 2 - 1); };

export function drawBoard(c, [x1, y1, x2, y2], skin, bench, name, k) {
  const w = x2 - x1, h = y2 - y1; c.save(); c.shadowColor = skin.paper ? 'transparent' : 'rgba(0,0,0,.45)'; c.shadowBlur = 14 * (c.getTransform().a / k); c.shadowOffsetY = 4 * (c.getTransform().a / k); plate(c, x1, y1, w, h, 1.5, skin.rim); c.restore();
  const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, skin.shine); g.addColorStop(0.55, skin.mask); g.addColorStop(1, skin.mask); const e = Math.max(0.14, 2 / k); plate(c, x1 + e, y1 + e, w - 2 * e, h - 2 * e, 1.5 - e, g);
  c.fillStyle = skin.via; if (k > 6.5 || skin.paper) { const s = Math.max(0.13, 1.3 / k); c.beginPath(); for (let y = y1 + 1; y < y2; y++) for (let x = x1 + 1; x < x2; x++) c.rect(x - s / 2, y - s / 2, s, s); c.fill(); }
  if (!skin.paper) for (const x of [x1 + 1.7, x2 - 1.7]) for (const y of [y1 + 1.7, y2 - 1.7]) { ring(c, x, y, 1.02, skin.mask); ring(c, x, y, 0.92, skin.pad); ring(c, x, y, 0.55, bench); }
  if (name && k > 5) { const s = Math.max(1.15, 13 / k); c.font = `700 ${s}px Archivo, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = skin.soft; c.fillText(name, x1 + 3.4, y2 - 1.3, w - 7); }
}

// Corners of a trace are cut like on a real circuit board
function track(c, path) { c.beginPath(); c.moveTo(...path[0]); for (let i = 1; i < path.length - 1; i++) { const [a, b, d] = [path[i - 1], path[i], path[i + 1]], u = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), v = Math.abs(d[0] - b[0]) + Math.abs(d[1] - b[1]), t = Math.min(0.45, u / 2, v / 2); c.lineTo(b[0] - Math.sign(b[0] - a[0]) * t, b[1] - Math.sign(b[1] - a[1]) * t); c.lineTo(b[0] + Math.sign(d[0] - b[0]) * t, b[1] + Math.sign(d[1] - b[1]) * t); } c.lineTo(...path.at(-1)); }
export function drawWire(c, path, colour, skin, picked, dark) {
  if (path.length < 2) return; c.lineJoin = c.lineCap = 'round'; track(c, path); if (picked) { c.strokeStyle = skin.pick; c.globalAlpha = 0.55; c.lineWidth = 0.95; c.stroke(); c.globalAlpha = 1; } if (skin.paper) { c.strokeStyle = '#111'; c.lineWidth = 0.17; c.stroke(); return; }
  c.strokeStyle = dark ? 'rgba(255,255,255,.62)' : 'rgba(0,0,0,.42)'; c.lineWidth = 0.5; c.stroke(); c.strokeStyle = colour; c.lineWidth = 0.3; c.stroke();
}
// The current as beads on the wire: more current, bigger and faster beads. from = how far they have moved
export const pace = i => { const a = Math.abs(i); return a < 2e-6 ? 0 : Math.sign(i) * Math.min(12, 1.45 * Math.log10(a / 1e-6)); };
// px = pixels for one grid step. Tiny dots are squares, larger ones are painted once for each size and then stamped: slow phones
// need that. The rings at both ends stay free, so it does not matter whether a part was painted before or after the dots
const DOT = '#fffdf2', EDGE = 'rgba(40,20,0,.75)', RING = 0.45, beads = new Map();
function bead(n, px) {
  const key = `${n} ${px.toFixed(1)}`; let s = beads.get(key); if (s) return s; if (beads.size > 60) beads.clear(); const edge = 0.07 * px, size = Math.ceil(n + edge) + 2; s = document.createElement('canvas'); s.width = s.height = size;
  const c = s.getContext('2d'); c.beginPath(); c.arc(size / 2, size / 2, n / 2, 0, 7); c.fillStyle = DOT; c.fill(); c.strokeStyle = EDGE; c.lineWidth = edge; c.stroke(); beads.set(key, s); return s;
}
export function drawBeads(c, path, i, from, px, still) {
  const a = Math.abs(i); if (a < 2e-6) return; const r = Math.min(0.27, 0.075 + 0.036 * Math.log10(a / 1e-6)), gap = still ? 3.2 : Math.max(1.7, 17 / px), dir = Math.sign(i), spots = []; let at = ((from % gap) + gap) % gap, gone = 0, all = 0;
  for (let k = 1; k < path.length; k++) all += Math.abs(path[k][0] - path[k - 1][0]) + Math.abs(path[k][1] - path[k - 1][1]);
  for (let k = 1; k < path.length; k++) { const [ax, ay] = path[k - 1], [bx, by] = path[k], len = Math.abs(bx - ax) + Math.abs(by - ay), dx = Math.sign(bx - ax), dy = Math.sign(by - ay); for (; at < len; at += gap) if (gone + at > RING && gone + at < all - RING) spots.push([ax + dx * at, ay + dy * at, dx, dy]); at -= len; gone += len; }
  if (still) { c.beginPath(); for (const [x, y, dx, dy] of spots) { const s = r * 1.9 * dir, t = r * 1.6; c.moveTo(x + dx * s, y + dy * s); c.lineTo(x - dx * s - dy * t, y - dy * s - dx * t); c.lineTo(x - dx * s + dy * t, y - dy * s + dx * t); c.closePath(); } c.fillStyle = DOT; c.fill(); c.strokeStyle = EDGE; c.lineWidth = 0.07; c.stroke(); return; }
  const n = Math.max(2, Math.round(r * px * 2));
  if (n < 4) for (const [size, colour] of [[(n + 1.4) / px, EDGE], [n / px, DOT]]) { c.fillStyle = colour; for (const [x, y] of spots) c.fillRect(x - size / 2, y - size / 2, size, size); }
  else { const dot = bead(n, px), size = dot.width / px; for (const [x, y] of spots) c.drawImage(dot, x - size / 2, y - size / 2, size, size); }
}

// Where name and value stand: on the sides that have no pins
const CORNER = { lcd: 1, mat: 1, osc: 1, srv: 1, t555: 1, reg: 1, oled: 2, seg: 3, bar: 3, rel: 3, rgb: 4, opa: 4 }, FAR = { sw: 0.7, btn: 0.9, led: 0.75, ldr: 1.5, bat: 0.35, ntc: 0.6 }, UNDER = { ntc: 0.65 };
export function printOf(p, look) {
  const d = PARTS[p.t]; if (!d.box || p.t === 'gnd' || p.t === 'uno') return []; const [x1, y1, x2, y2] = boxOf(p), s = look.on ? look.s : null, k = look.k, big = Math.max(0.95, 11.5 / k), out = [], kind = CORNER[p.t], value = s?.text ?? (p.t === 'pot' ? `${printed(p)}, ${Math.round(p.v.pos)} %` : p.t === 'ldr' ? `${p.v.lux < 10 ? +p.v.lux.toFixed(1) : Math.round(p.v.lux)} lux` : p.t === 'ntc' ? `${Math.round(p.v.temp)} °C` : printed(p)), read = !!s?.text;
  const say = (t, x, y, align, more) => { if (t) out.push({ t, x, y, align, size: big, ...more }); };
  if (kind === 1) say(p.id, x1 + 0.1, y1 - big * 0.72, 'left'); else if (kind === 2) say(p.id, x1 + 0.1, y2 + big * 0.8, 'left'); else if (kind === 3) say(p.id, x2 + 0.5, p.y, 'left'); else if (kind === 4) say(p.id, p.x + 1.5, y1 + big * 0.2, 'left');
  if (kind) return out;
  const ways = new Set(d.pins.map(q => pinOf(p, q[0]).way)), cx = p.t === 'led' && p.r === 0 ? p.x - 1.2 : (x1 + x2) / 2, up = y1 - big * (p.t === 'led' ? 1.1 : p.t === 'res' || p.t === 'cap' || p.t === 'ind' || p.t === 'dio' || p.t === 'zen' ? 0.7 : 0.8), low = y2 + big * 0.85 + (UNDER[p.t] ?? 0), two = { value: true, read };
  if (!ways.has(3) && !ways.has(1)) { say(p.id, cx, p.t === 'sw' || p.t === 'btn' ? up - 0.75 : p.t === 'ldr' ? up - 1.2 : up, 'center'); say(value, (x1 + x2) / 2, low, 'center', two); }
  else if (!ways.has(0) || !ways.has(2)) { const right = !ways.has(0), x = right ? x2 + 0.45 : x1 - 0.45, a = right ? 'left' : 'right', far = FAR[p.t] ?? 0; say(p.id, x + (right ? far : -far), p.y - (value ? big * 0.62 : p.t === 'led' ? big * 0.75 : 0), a); say(value, x + (right ? far : -far), p.y + big * 0.62, a, two); }
  else { const y = ways.has(3) ? low : up, x = p.x; say(value ? `${p.id}  ${value}` : p.id, x, y, 'center', { read }); }
  return out;
}
// The room that the drawing needs together with its print; width of the letters is estimated
const wide = q => { const w = q.t.length * q.size * 0.57; return [q.align === 'left' ? q.x : q.align === 'right' ? q.x - w : q.x - w / 2, q.y - q.size * 0.7, q.align === 'left' ? q.x + w : q.align === 'right' ? q.x : q.x + w / 2, q.y + q.size * 0.7]; };
export function bounds(doc, k) { const b = doc.size(); if (!b) return null; for (const p of doc.parts.values()) for (const q of printOf(p, { k, on: false })) { const r = wide(q); b[0] = Math.min(b[0], r[0]); b[1] = Math.min(b[1], r[1]); b[2] = Math.max(b[2], r[2]); b[3] = Math.max(b[3], r[3]); } return b; }
// Values that would lie on a neighbour are not printed; the name stays
export function crowded(doc, k) { const boxes = [...doc.parts.values()].filter(p => PARTS[p.t].box).map(p => [p.id, boxOf(p)]), out = new Set(); for (const p of doc.parts.values()) for (const q of printOf(p, { k, on: false })) if (q.value) { const r = wide(q); if (boxes.some(([id, b]) => id !== p.id && r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1])) out.add(p.id); } return out; }
export function drawPrint(c, list, skin) {
  c.textBaseline = 'middle'; for (const q of list) { c.font = `${q.value && !q.read ? 500 : 650} ${q.size}px Inter, sans-serif`; c.textAlign = q.align;
    if (q.read && !skin.paper) { const w = c.measureText(q.t).width + q.size * 0.7, x = q.align === 'left' ? q.x - q.size * 0.1 : q.align === 'right' ? q.x - w + q.size * 0.1 : q.x - w / 2; plate(c, x, q.y - q.size * 0.78, w, q.size * 1.5, q.size * 0.3, '#0a0f0d'); c.fillStyle = skin.live; c.fillText(q.t, q.align === 'left' ? q.x + q.size * 0.25 : q.align === 'right' ? q.x - q.size * 0.25 : q.x, q.y + q.size * 0.03); continue; }
    c.lineJoin = 'round'; c.lineWidth = q.size * 0.34; c.strokeStyle = skin.mask; c.strokeText(q.t, q.x, q.y); c.fillStyle = q.value ? skin.soft : skin.silk; c.fillText(q.t, q.x, q.y); }
}

export function drawPart(c, p, look) {
  const { skin } = look, texts = []; c.save(); c.translate(p.x, p.y); c.rotate(p.r * Math.PI / 2); if (p.m) c.scale(-1, 1); c.strokeStyle = skin.silk; c.lineWidth = 0.17; c.lineCap = c.lineJoin = 'round';
  (SYMBOLS[p.t] ?? MODULES[p.t])(c, p, look, (t, x, y, size, colour) => texts.push([t, ...turned(p, x, y), size, colour])); c.restore(); if (look.pads !== false && p.t !== 'dot') drawPads(c, p, skin);
  c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, x, y, size, colour] of texts) { c.font = `600 ${size}px Inter, sans-serif`; c.fillStyle = colour && !skin.paper ? colour : skin.silk; c.fillText(t, x, y); }
}
function drawPads(c, p, skin) { const small = p.t === 'uno', r = small ? 0.33 : 0.4, q = PARTS[p.t].pins.map(d => turned(p, d[1], d[2])); c.fillStyle = skin.pad; c.beginPath(); for (const [x, y] of q) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.fillStyle = skin.hole; c.beginPath(); for (const [x, y] of q) { c.moveTo(x + r * 0.44, y); c.arc(x, y, r * 0.44, 0, 7); } c.fill(); }

// Points where three or more ends meet, or where two pins touch, get solder
export function joints(doc) { const count = new Map(), add = (x, y, n) => { const k = `${x},${y}`; count.set(k, (count.get(k) ?? 0) + n); }; for (const w of doc.wires.values()) for (const q of [w.path[0], w.path.at(-1)]) add(q[0], q[1], 1); for (const p of doc.parts.values()) for (const d of PARTS[p.t].pins) { const q = pinOf(p, d[0]); add(q.x, q.y, p.t === 'dot' ? 0 : 1); } return [...count].filter(([, n]) => n > 2).map(([k]) => k.split(',').map(Number)); }

// ---- a whole circuit in one picture: for the examples and for the printer ----
export function sheet(canvas, doc, { skin, bench = 'transparent', width, height, ratio = 1, board = true, name = '', names = true, most = 40, margin = 1.6 }) {
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); const c = canvas.getContext('2d'), pad = board ? 8 : 0, foot = name ? 26 : 0; let k = most, b; for (let i = 0; i < 3; i++) { b = bounds(doc, k) ?? [0, 0, 20, 12]; k = Math.min(most, (width - 2 * pad) / (b[2] - b[0] + 2 * margin), (height - 2 * pad - foot) / (b[3] - b[1] + 2 * margin)); }
  const s = k * ratio, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2 + foot / 2 / k; c.setTransform(s, 0, 0, s, (width / 2 - cx * k) * ratio, (height / 2 - cy * k) * ratio); if (board) { const x = (width / 2 - pad) / k, y = (height / 2 - pad) / k; drawBoard(c, [cx - x, cy - y, cx + x, cy + y], skin, bench, name, k); }
  for (const w of doc.wires.values()) drawWire(c, w.path, wireColour(w.c), skin, false, w.c === 'black'); const look = { skin, k, on: false, s: null }, hush = crowded(doc, k); for (const p of doc.parts.values()) drawPart(c, p, look); for (const [x, y] of joints(doc)) ring(c, x, y, 0.34, skin.tin); if (names && k > 5.5) for (const p of doc.parts.values()) drawPrint(c, printOf(p, look).filter(q => !q.value || !hush.has(p.id)), skin);
}
// One part alone, for the list
export function stamp(canvas, t, v, skin, size, ratio) { const p = { id: '', t, x: 0, y: 0, r: 0, m: 0, v }, [a, b, d, e] = extent(p), [w, h] = size; canvas.width = w * ratio; canvas.height = h * ratio; const c = canvas.getContext('2d'), k = Math.min(w / (d - a + 1), h / (e - b + 1), 9.5) * ratio; c.setTransform(k, 0, 0, k, w * ratio / 2 - (a + d) / 2 * k, h * ratio / 2 - (b + e) / 2 * k); drawPart(c, p, { skin, k: k / ratio, on: false, s: null }); }
export const spread = path => { let a = Infinity, b = Infinity, d = -Infinity, e = -Infinity; for (const [x, y] of path) { a = Math.min(a, x); b = Math.min(b, y); d = Math.max(d, x); e = Math.max(e, y); } return [a, b, d, e]; };
export function extent(p) { const b = [...boxOf(p)]; for (const d of PARTS[p.t].pins) { const [x, y] = turned(p, d[1], d[2]); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; }
export { ring, plate, line };
