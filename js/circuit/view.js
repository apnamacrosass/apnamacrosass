// The window onto the board: camera, painting, and which thing lies under a point.
import { PARTS, pinOf, callPin, boxOf, printed } from './parts.js';
import { SKINS, drawBoard, drawWire, drawBeads, drawPart, drawPrint, printOf, crowded, bounds, joints, extent, spread, pace, tint, wireColour, ring, plate, line } from './draw.js';
import { still, clamp } from '../kit.js';

const FAR = 3.2, NEAR = 46;                                    // pixels per step of the grid
// What a part remembers but does not show
const UNSEEN = new Set(['heat', 'low', 'high', 'base', 'told', 'based', 'last', 'gap', 'swing']);
export class View {
  constructor(canvas, app) {
    Object.assign(this, { canvas, app, c: canvas.getContext('2d'), back: document.createElement('canvas'), front: document.createElement('canvas'), base: document.createElement('canvas'), edits: 0, turn: 0, same: 0, done: '', under: '', shown: new Map(), most: 2, k: 14, x: 0, y: 0, w: 0, h: 0, ratio: 1, board: [-20, -12, 20, 12], old: true, asked: false, moved: new Map(), free: { top: 10, right: 10, bottom: 10, left: 10 } });
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
  }
  resize(force) {
    const r = this.canvas.parentElement.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (!w || !h || (!force && w === this.w && h === this.h)) return; const first = !this.w, dx = (w - this.w) / 2, dy = (h - this.h) / 2; this.w = w; this.h = h; this.ratio = Math.min(this.most, devicePixelRatio || 1);
    for (const c of [this.canvas, this.back, this.front, this.base]) { c.width = w * this.ratio; c.height = h * this.ratio; } this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`; if (first || !this.hands) this.fit(); else { this.x += dx; this.y += dy; } this.stale(); this.paint();
  }
  // A device that cannot keep up gets a less sharp picture instead of a jerky one
  soften() { if (this.ratio > 1) { this.most = this.ratio > 1.4 ? 1.4 : 1; this.resize(true); } }
  // Shows the whole circuit; the board gets the size of the window, so its edge and its holes are in sight
  fit() {
    const { free: f } = this, w = Math.max(80, this.w - f.left - f.right), h = Math.max(80, this.h - f.top - f.bottom); let b, k = 16;
    for (let i = 0; i < 3; i++) { b = bounds(this.app.doc, k) ?? [-13, -9, 13, 9]; k = clamp(Math.min(w / (b[2] - b[0] + 5), h / (b[3] - b[1] + 6.5)), FAR, 26); }
    this.k = k; this.x = f.left + w / 2 - (b[0] + b[2]) / 2 * k; this.y = f.top + h / 2 - ((b[1] + b[3]) / 2 + 0.6) * k; const [a, c] = this.grid(f.left, f.top), [d, e] = this.grid(this.w - f.right, this.h - f.bottom); this.board = [a, c, d, e]; this.hands = false; this.grow(); this.stale(); this.draw();
  }
  grow() { const b = this.app.doc.size(), q = this.board; if (!b) return; const to = [Math.min(q[0], b[0] - 3), Math.min(q[1], b[1] - 3), Math.max(q[2], b[2] + 3), Math.max(q[3], b[3] + 4)]; if (to.some((v, i) => v !== q[i])) { this.board = to; this.stale(); } }
  grid(px, py) { return [(px - this.x) / this.k, (py - this.y) / this.k]; }
  zoom(by, px = this.w / 2, py = this.h / 2) { const k = clamp(this.k * by, FAR, NEAR), [gx, gy] = this.grid(px, py); this.k = k; this.x = px - gx * k; this.y = py - gy * k; this.hands = true; this.stale(); this.draw(); }
  pan(dx, dy) { this.x = clamp(this.x + dx, 60 - this.board[2] * this.k, this.w - 60 - this.board[0] * this.k); this.y = clamp(this.y + dy, 60 - this.board[3] * this.k, this.h - 60 - this.board[1] * this.k); this.hands = true; this.stale(); this.draw(); }
  // Brings a place into sight when it lies outside or under a panel
  reach(gx, gy) { const { free: f, hands } = this, px = gx * this.k + this.x, py = gy * this.k + this.y, m = 34, into = (p, a, b) => p < a ? a - p : p > b ? b - p : 0, dx = into(px, f.left + m, this.w - f.right - m), dy = into(py, f.top + m, this.h - f.bottom - m); if (dx || dy) { this.pan(dx, dy); this.hands = hands; } }

  stale() { this.old = true; this.edits++; }
  changed() { this.hush = this.solder = null; this.edits++; this.grow(); this.draw(); }
  draw() { if (this.asked || this.app.sim) return; this.asked = true; requestAnimationFrame(() => { this.asked = false; if (!this.app.sim) this.paint(); }); }

  // ---- painting; step = seconds since the last picture, only while the circuit runs ----
  paint(step = 0) {
    const { c, app, k, w, h, ratio: r } = this; if (!w) return; const { doc, sim } = app, skin = SKINS[app.skin], on = !!sim, set = g => g.setTransform(k * r, 0, 0, k * r, this.x * r, this.y * r), wipe = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); };
    if (this.old) { this.old = false; const b = this.back.getContext('2d'); wipe(b); set(b); drawBoard(b, this.board, skin, app.bench, doc.name, k); }
    this.solder ??= joints(doc); if (!this.hush || Math.abs(this.hushed / k - 1) > 0.05) { this.hushed = k; this.hush = crowded(doc, k); }
    const [x1, y1] = this.grid(-20, -20), [x2, y2] = this.grid(w + 20, h + 20), seen = b => b[0] < x2 && b[2] > x1 && b[1] < y2 && b[3] > y1, most = on ? Math.max(1, sim.top) : 1, looks = new Map();
    const look = { skin, k, on, s: null, talk: on && sim.uno && sim.time - sim.uno.sent < 0.05 * Math.max(1, 1 / sim.speed / 20) && sim.uno.sent > 0, trace: app.trace };
    const parts = [...doc.parts.values()].filter(p => seen(extent(p))), list = [...doc.wires.values()].filter(q => seen(spread(q.path))), tones = on ? list.map(q => Math.round(clamp(sim.volt(q.a[0], q.a[1]) / most, -1, 1) * 24)) : [];
    const wires = g => list.forEach((q, n) => drawWire(g, q.path, on ? tint(tones[n] / 24, 1) : wireColour(q.c), skin, app.wire === q.id, !on && q.c === 'black'));
    const frames = g => { for (const id of app.picked) { const p = doc.parts.get(id); if (p) this.frame(g, p, skin.pick, true); } if (app.marks) for (const id of app.marks) { const p = doc.parts.get(id); if (p) this.frame(g, p, '#ff7a6b', false); } };
    const dots = g => { for (const [x, y] of this.solder) ring(g, x, y, 0.36, skin.tin); }, put = (g, some, solder) => { for (const p of some) { look.s = looks.get(p.id) ?? null; drawPart(g, p, look); } if (solder) dots(g); if (k > 6.2) for (const p of some) { look.s = looks.get(p.id) ?? null; drawPrint(g, printOf(p, look).filter(q => !q.value || q.read || !this.hush.has(p.id) || app.picked.has(p.id)), skin); } };
    if (!on) { this.done = this.under = ''; wipe(c); c.drawImage(this.back, 0, 0); set(c); wires(c); frames(c); put(c, parts, true); }
    else {
      // What has looked the same for a while is painted once and kept. A picture then needs only the dots and the parts that change
      const turn = ++this.turn, live = [], calm = []; for (const p of parts) { const s = sim.see(p.id), text = p.t === 'osc' ? turn : JSON.stringify(s, (name, v) => UNSEEN.has(name) ? undefined : typeof v === 'number' ? +v.toPrecision(4) : v) + (p.t === 'uno' && look.talk); const old = this.shown.get(p.id), now = old?.text === text ? old : { text, turn: old ? turn : -99 }; looks.set(p.id, s); this.shown.set(p.id, now); (turn - now.turn < 40 ? live : calm).push(p); }
      const done = [this.x, this.y, k, r, this.edits, app.skin, [...app.picked], [...app.marks ?? []], live.map(p => p.id)].join('|'), under = `${done}|${app.wire}|${tones}`; this.same = under === this.under ? this.same + 1 : 0; this.under = under;
      const run = () => { for (const q of list) { const i = sim.flow.get(q.id) ?? 0, go = pace(i), at = (this.moved.get(q.id) ?? 0) + (still ? 0 : go * step); this.moved.set(q.id, at); if (go) drawBeads(c, q.path, i, at, k * r, still); } };
      if (this.same === 8) { const b = this.base.getContext('2d'); wipe(b); b.drawImage(this.back, 0, 0); set(b); wires(b); frames(b); put(b, calm, true); }
      if (this.same >= 8) { wipe(c); c.drawImage(this.base, 0, 0); set(c); run(); }
      else { if (done !== this.done) { this.done = done; const f = this.front.getContext('2d'); wipe(f); set(f); frames(f); put(f, calm, true); } wipe(c); c.drawImage(this.back, 0, 0); set(c); wires(c); run(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.front, 0, 0); set(c); }
      put(c, live);
    }
    this.tools(skin); c.setTransform(r, 0, 0, r, 0, 0); this.bubble();
  }
  frame(c, p, colour, dash) { const { k } = this, [a, b, d, e] = extent(p), m = 0.7; c.save(); c.strokeStyle = colour; c.lineWidth = Math.max(0.14, 2 / k); if (dash) c.setLineDash([0.7, 0.45]); c.beginPath(); c.roundRect(a - m, b - m, d - a + 2 * m, e - b + 2 * m, 0.7); c.stroke(); c.restore(); }
  // What the hand is doing: a part to put down, a wire that grows, the pin that will be taken
  tools(skin) {
    const { c, app, k } = this, { tool, draft, box, cross } = app;
    if (tool?.at) { c.save(); c.globalAlpha = 0.72; drawPart(c, { id: '', t: tool.t, x: tool.at[0], y: tool.at[1], r: tool.r, m: tool.m, v: tool.v }, { skin, k, on: false, s: null }); c.restore(); }
    if (draft) { if (draft.path?.length > 1) { c.save(); c.setLineDash([]); c.globalAlpha = 0.9; drawWire(c, draft.path, wireColour(app.ink), skin, false, app.ink === 'black'); c.restore(); } const a = pinOf(app.doc.parts.get(draft.from[0]), draft.from[1]); this.target(a.x, a.y, skin.pick); for (const [x, y] of draft.via) ring(c, x, y, 0.28, skin.pick); }
    if (app.aim) this.target(app.aim.x, app.aim.y, skin.pick);
    if (box) { c.save(); c.strokeStyle = skin.pick; c.lineWidth = 1.5 / k; c.setLineDash([6 / k, 4 / k]); c.strokeRect(box[0], box[1], box[2] - box[0], box[3] - box[1]); c.restore(); }
    if (cross) { c.save(); c.strokeStyle = skin.pick; c.lineWidth = Math.max(0.12, 2 / k); const [x, y] = cross; line(c, x - 1.6, y, x - 0.55, y); line(c, x + 0.55, y, x + 1.6, y); line(c, x, y - 1.6, x, y - 0.55); line(c, x, y + 0.55, x, y + 1.6); c.restore(); }
  }
  target(x, y, colour) { const { c, k } = this; c.save(); c.strokeStyle = colour; c.lineWidth = Math.max(0.16, 2.4 / k); ring(c, x, y, Math.max(0.75, 11 / k)); c.restore(); }
  bubble() {
    const { c, app } = this, a = app.aim; if (!a?.text) return; const px = a.x * this.k + this.x, py = a.y * this.k + this.y, up = app.touch ? 44 : 26; c.font = '600 14px Inter, sans-serif'; const w = c.measureText(a.text).width + 18, x = clamp(px - w / 2, 6, this.w - w - 6), y = py - up - 28 < 4 ? py + up : py - up - 28; plate(c, x, y, w, 28, 8, '#0a0f0d'); c.strokeStyle = 'rgba(255,215,94,.9)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(a.text, x + 9, y + 15);
  }

  // ---- what lies here? places in grid steps, r = how far away a finger or the mouse may be ----
  pinAt(gx, gy, r, but) { let best = null, far = r; for (const p of this.app.doc.parts.values()) for (const d of PARTS[p.t].pins) { if (but && but[0] === p.id && but[1] === d[0]) continue; const q = pinOf(p, d[0]), e = Math.hypot(q.x - gx, q.y - gy) + (p.t === 'dot' ? 0.05 : 0); if (e < far) { far = e; best = { pin: [p.id, d[0]], x: q.x, y: q.y, d: e }; } } return best; }
  partAt(gx, gy, r = 0) { let best = null, size = Infinity; for (const p of this.app.doc.parts.values()) { if (p.t === 'dot') continue; const [a, b, c, d] = boxOf(p); if (gx < a - 0.5 - r || gx > c + 0.5 + r || gy < b - 0.5 - r || gy > d + 0.5 + r) continue; const s = (c - a + 1) * (d - b + 1); if (s <= size) { size = s; best = p; } } return best; }
  wireAt(gx, gy, r, but) { let best = null, far = r; for (const w of this.app.doc.wires.values()) { if (but?.has(w.id)) continue; for (let i = 1; i < w.path.length; i++) { const [ax, ay] = w.path[i - 1], [bx, by] = w.path[i], x = clamp(gx, Math.min(ax, bx), Math.max(ax, bx)), y = clamp(gy, Math.min(ay, by), Math.max(ay, by)), e = Math.hypot(x - gx, y - gy); if (e < far) { far = e; best = { wire: w.id, x: Math.round(x), y: Math.round(y), d: e }; } } } return best; }
  nameOf([id, pin]) { const p = this.app.doc.parts.get(id); return p.t === 'dot' ? 'solder dot' : p.t === 'gnd' ? 'ground' : `${id}, ${callPin(p, PARTS[p.t].at.get(pin))}`; }
  about(p) { const d = PARTS[p.t], v = printed(p); return `${p.id}, ${d.name}${v ? ` ${v}` : ''}`; }
}
