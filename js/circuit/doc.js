// The drawing: parts, wires, name, program. All changes go through this file, so that undo, saving and links stay simple.
import { PARTS, fresh, pinOf, boxOf } from './parts.js';
import { layAll, fits, corners } from './route.js';

export const COLOURS = [['copper', 'Copper'], ['red', 'Red'], ['black', 'Black'], ['blue', 'Blue'], ['green', 'Green'], ['yellow', 'Yellow'], ['violet', 'Violet'], ['white', 'White']];
export const SPEEDS = [1, 0.1, 0.01, 0.001, 1e-4, 1e-5, 1e-6];
const MOST = { parts: 300, wires: 700, code: 60000, name: 60, place: 400 };
const text = (x, most) => typeof x === 'string' ? x.slice(0, most) : '';
const whole = x => Number.isInteger(x) && Math.abs(x) <= MOST.place;

export class Doc {
  constructor() { this.parts = new Map(); this.wires = new Map(); this.name = ''; this.code = ''; this.speed = 1; this.log = []; this.at = -1; this.count = 0; }

  // ---- parts ----
  name4(t) { const ref = PARTS[t].ref; let n = 1; while (this.parts.has(ref + n)) n++; return ref + n; }
  add(t, x, y, more = {}) { const p = { id: more.id ?? this.name4(t), t, x, y, r: more.r ?? 0, m: more.m ? 1 : 0, v: { ...fresh(t), ...more.v } }; this.parts.set(p.id, p); return p; }
  wiresOf(ids) { return new Set([...this.wires.values()].filter(w => ids.has(w.a[0]) || ids.has(w.b[0])).map(w => w.id)); }
  // Moves parts; wires with both ends on them travel along, wires with one end look for a new way
  move(ids, dx, dy) {
    if (!dx && !dy) return; for (const id of ids) { const p = this.parts.get(id); p.x += dx; p.y += dy; }
    const again = new Set(); for (const id of this.wiresOf(ids)) { const w = this.wires.get(id); if (ids.has(w.a[0]) && ids.has(w.b[0])) { for (const q of w.path) { q[0] += dx; q[1] += dy; } for (const q of w.via) { q[0] += dx; q[1] += dy; } } else again.add(id); }
    layAll(this, again);
  }
  // After a part has found its place: wires that now run through it go around it
  settle(ids) {
    const boxes = [...ids].map(id => this.parts.get(id)).filter(p => p && PARTS[p.t].box).map(boxOf), pins = new Map([...ids].map(id => this.parts.get(id)).filter(Boolean).flatMap(p => PARTS[p.t].pins.map(d => { const q = pinOf(p, d[0]); return [`${q.x},${q.y}`, p.id]; }))), bad = new Set();
    for (const w of this.wires.values()) for (let i = 1; i < w.path.length; i++) {
      const [ax, ay] = w.path[i - 1], [bx, by] = w.path[i], x1 = Math.min(ax, bx), x2 = Math.max(ax, bx), y1 = Math.min(ay, by), y2 = Math.max(ay, by);
      if (boxes.some(b => x1 <= b[2] && x2 >= b[0] && y1 <= b[3] && y2 >= b[1])) bad.add(w.id);
      for (const [k, id] of pins) { const [x, y] = k.split(',').map(Number); if (x >= x1 && x <= x2 && y >= y1 && y <= y2 && !((x === w.path[0][0] && y === w.path[0][1]) || (x === w.path.at(-1)[0] && y === w.path.at(-1)[1])) && w.a[0] !== id && w.b[0] !== id) bad.add(w.id); }
    }
    layAll(this, bad);
  }
  turn(ids, how) {
    const list = [...ids].map(id => this.parts.get(id)); if (!list.length) return; const one = list.length === 1;
    const b = list.map(boxOf), cx = Math.round((Math.min(...b.map(q => q[0])) + Math.max(...b.map(q => q[2]))) / 2), cy = Math.round((Math.min(...b.map(q => q[1])) + Math.max(...b.map(q => q[3]))) / 2);
    for (const p of list) { if (how === 'turn') { p.r = (p.r + 1) % 4; if (!one) [p.x, p.y] = [cx - (p.y - cy), cy + p.x - cx]; } else { if (!PARTS[p.t].rigid) { if (p.r % 2) p.r = (p.r + 2) % 4; p.m = p.m ? 0 : 1; } if (!one) p.x = 2 * cx - p.x; } }
    for (const id of this.wiresOf(ids)) this.wires.get(id).via = []; layAll(this, this.wiresOf(ids)); this.settle(ids);
  }
  // Turns a part with two pins around where it stands: the wires stay, plus and minus change places
  swap(id) { const p = this.parts.get(id), [[a], [b]] = PARTS[p.t].pins; for (const w of this.wires.values()) for (const e of [w.a, w.b]) if (e[0] === id) e[1] = e[1] === a ? b : a; p.r = (p.r + 2) % 4; this.nets(); layAll(this, new Set([...this.wiresOf(new Set([id]))].filter(k => !fits(this, this.wires.get(k))))); }

  // ---- wires ----
  joined(a, b) { return [...this.wires.values()].some(w => (w.a[0] === a[0] && w.a[1] === a[1] && w.b[0] === b[0] && w.b[1] === b[1]) || (w.a[0] === b[0] && w.a[1] === b[1] && w.b[0] === a[0] && w.b[1] === a[1])); }
  connect(a, b, more = {}) {
    if (!a || !b || (a[0] === b[0] && a[1] === b[1]) || this.joined(a, b)) return null; const p = pinOf(this.parts.get(a[0]), a[1]), q = pinOf(this.parts.get(b[0]), b[1]); if (p.x === q.x && p.y === q.y) return null;
    const w = { id: `W${++this.count}`, a: [...a], b: [...b], c: more.c ?? 'copper', via: more.via ?? [], path: [] }; while (this.wires.has(w.id)) w.id = `W${++this.count}`; this.wires.set(w.id, w); this.nets(); if (more.path) w.path = more.path; if (!fits(this, w)) layAll(this, new Set([w.id])); return w;
  }
  // Puts a solder dot on a wire, so that other wires can join there
  split(id, x, y) {
    const w = this.wires.get(id), ends = [w.path[0], w.path.at(-1)]; if (ends[0][0] === x && ends[0][1] === y) return w.a; if (ends[1][0] === x && ends[1][1] === y) return w.b;
    let i = 1; while (i < w.path.length - 1 && !on([x, y], w.path[i - 1], w.path[i])) i++; const dot = this.add('dot', x, y), pin = [dot.id, 'p'], one = corners([...w.path.slice(0, i), [x, y]]), two = corners([[x, y], ...w.path.slice(i)]);
    const near = q => { let k = 1; while (k < w.path.length - 1 && !on(q, w.path[k - 1], w.path[k])) k++; return k < i || (k === i && Math.abs(q[0] - w.path[i - 1][0]) + Math.abs(q[1] - w.path[i - 1][1]) < Math.abs(x - w.path[i - 1][0]) + Math.abs(y - w.path[i - 1][1])); };
    this.wires.delete(id); this.connect(w.a, pin, { c: w.c, path: one, via: w.via.filter(near) }); this.connect(pin, w.b, { c: w.c, path: two, via: w.via.filter(q => !near(q)) }); return pin;
  }
  // Dots that join only two wires become part of one wire again; loose ends disappear
  clean() {
    for (let again = true; again;) { again = false;
      for (const p of [...this.parts.values()]) if (p.t === 'dot') {
        const list = [...this.wires.values()].filter(w => w.a[0] === p.id || w.b[0] === p.id); if (list.length > 2) continue; again = true; for (const w of list) this.wires.delete(w.id); this.parts.delete(p.id);
        if (list.length === 2) { const [u, w] = list, back = l => l.map(q => [...q]).reverse(), a = u.a[0] === p.id ? u.b : u.a, b = w.a[0] === p.id ? w.b : w.a, first = u.a[0] === p.id ? back(u.path) : u.path, last = w.a[0] === p.id ? w.path : back(w.path); this.connect(a, b, { c: u.c, path: corners([...first, ...last]), via: [...(u.a[0] === p.id ? back(u.via) : u.via), ...(w.a[0] === p.id ? w.via : back(w.via))] }); }
      }
    }
    this.nets();
  }
  remove(parts, wires = new Set()) { for (const id of [...wires, ...this.wiresOf(parts)]) this.wires.delete(id); for (const id of parts) this.parts.delete(id); this.clean(); }
  // Which wires are joined: the same number means the same net
  nets() { const up = new Map(), top = k => { while (up.has(k)) k = up.get(k); return k; }; for (const w of this.wires.values()) { const a = top(w.a.join('.')), b = top(w.b.join('.')); if (a !== b) up.set(a, b); } const no = new Map(); for (const w of this.wires.values()) { const k = top(w.a.join('.')); if (!no.has(k)) no.set(k, no.size + 1); w.net = no.get(k); } }

  // ---- copy ----
  take(ids) { const parts = [...ids].map(id => this.parts.get(id)).filter(Boolean); return { parts: structuredClone(parts), wires: structuredClone([...this.wires.values()].filter(w => ids.has(w.a[0]) && ids.has(w.b[0]))) }; }
  put(piece, dx, dy) { const names = new Map(), ids = new Set(); for (const p of piece.parts) { if (PARTS[p.t].one && [...this.parts.values()].some(q => q.t === p.t)) continue; const q = this.add(p.t, p.x + dx, p.y + dy, { r: p.r, m: p.m, v: p.v }); names.set(p.id, q.id); ids.add(q.id); } const go = l => l.map(([x, y]) => [x + dx, y + dy]); for (const w of piece.wires) if (names.has(w.a[0]) && names.has(w.b[0])) this.connect([names.get(w.a[0]), w.a[1]], [names.get(w.b[0]), w.b[1]], { c: w.c, via: go(w.via), path: go(w.path) }); return ids; }

  // ---- size of the drawing: [left, top, right, bottom] or null ----
  size() { let b = null; const grow = (x, y) => { b = b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)] : [x, y, x, y]; }; for (const p of this.parts.values()) { const q = boxOf(p); grow(q[0], q[1]); grow(q[2], q[3]); for (const d of PARTS[p.t].pins) { const e = pinOf(p, d[0]); grow(e.x, e.y); } } for (const w of this.wires.values()) for (const [x, y] of w.path) grow(x, y); return b; }

  // ---- undo and redo: a list of whole drawings. The program belongs to a step only when everything was replaced ----
  state() { return JSON.stringify({ name: this.name, parts: [...this.parts.values()], wires: [...this.wires.values()].map(({ net, ...w }) => w) }); }
  mark(all = false) { const now = this.state(); if (this.at >= 0 && this.log[this.at].now === now && !all) return false; this.log.length = this.at + 1; this.log.push({ now, all, code: this.code, speed: this.speed }); if (this.log.length > 120) this.log.shift(); this.at = this.log.length - 1; return true; }
  before() { if (this.at >= 0) { this.log[this.at].code = this.code; this.log[this.at].speed = this.speed; } }
  go(step) { const i = this.at + step; if (i < 0 || i >= this.log.length) return false; const now = this.log[this.at], to = this.log[i], whole = step < 0 ? now.all : to.all; if (whole) { now.code = this.code; now.speed = this.speed; } const s = JSON.parse(to.now); this.name = s.name; this.parts = new Map(s.parts.map(p => [p.id, p])); this.wires = new Map(s.wires.map(w => [w.id, w])); this.nets(); if (whole) { this.code = to.code; this.speed = to.speed; } this.at = i; return whole ? 'all' : 'part'; }

  // ---- saving. Files and links come from outside: everything is checked, and what does not fit is left out ----
  save() { const out = { circuit: 1, name: this.name, parts: [...this.parts.values()].map(p => { const v = {}, d = fresh(p.t); for (const k in p.v) if (p.v[k] !== d[k]) v[k] = p.v[k]; return [p.id, p.t, p.x, p.y, p.r, p.m, v]; }), wires: [...this.wires.values()].map(w => [w.a.join(' '), w.b.join(' '), w.c, w.via.flat(), w.path.flat()]) }; if (this.code && [...this.parts.values()].some(p => p.t === 'uno')) out.code = this.code; if (this.speed !== 1) out.speed = this.speed; return out; }
  load(o) {
    if (!o || typeof o !== 'object' || o.circuit !== 1 || !Array.isArray(o.parts) || !Array.isArray(o.wires)) return false;
    this.before(); this.parts = new Map(); this.wires = new Map(); this.name = text(o.name, MOST.name); this.code = text(o.code, MOST.code); this.speed = SPEEDS.includes(o.speed) ? o.speed : 1; let uno = false;
    for (const q of o.parts.slice(0, MOST.parts)) {
      if (!Array.isArray(q)) continue; const [id, t, x, y, r, m, v] = q; if (typeof id !== 'string' || !/^[A-Z]{1,4}\d{1,4}$/.test(id) || this.parts.has(id) || !Object.hasOwn(PARTS, t) || !whole(x) || !whole(y) || (PARTS[t].one && uno)) continue; if (PARTS[t].one) uno = true;
      const clean = {}; for (const d of PARTS[t].vals) { const z = v?.[d.k]; if (d.of ? d.of.some(([k]) => k === z) : Number.isFinite(z) && z >= d.min && z <= d.max) clean[d.k] = z; }
      this.add(t, x, y, { id, r: [0, 1, 2, 3].includes(r) ? r : 0, m: m === 1, v: clean });
    }
    const end = s => { const [id, pin, more] = String(s).split(' '); return more === undefined && this.parts.has(id) && PARTS[this.parts.get(id).t].at.has(pin) ? [id, pin] : null; }, pairs = l => Array.isArray(l) && l.length <= 400 && l.length % 2 === 0 && l.every(whole) ? l.flatMap((n, i) => i % 2 ? [] : [[n, l[i + 1]]]) : [];
    const lay = new Set(); for (const q of o.wires.slice(0, MOST.wires)) { if (!Array.isArray(q)) continue; const a = end(q[0]), b = end(q[1]); if (!a || !b || (a[0] === b[0] && a[1] === b[1]) || this.joined(a, b)) continue; const w = { id: `W${++this.count}`, a, b, c: COLOURS.some(([k]) => k === q[2]) ? q[2] : 'copper', via: pairs(q[3]).slice(0, 40), path: pairs(q[4]) }; this.wires.set(w.id, w); if (!fits(this, w)) { w.path = []; lay.add(w.id); } }
    this.nets(); layAll(this, lay); this.clean(); this.mark(true); return true;
  }
  empty() { this.before(); this.parts = new Map(); this.wires = new Map(); this.name = ''; this.code = ''; this.speed = 1; this.mark(true); }
}
const on = ([x, y], [ax, ay], [bx, by]) => x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by);
