// Finds clean right-angle ways for wires: short, few corners, around parts, not on top of other wires.
// A* search on the grid; every place knows from which direction the wire came, because corners cost something.
import { PARTS, boxOf, pinOf, turned } from './parts.js';

const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const BEND = 3, CROSS = 2.5, OWN = 2, OTHER = 60, BODY = 25, PIN = 80, LABEL = 1.2, NEAR = 0.25;
let room = 0, cost, from, seen, heap, rank, turn = 0;

// What stands on the grid: bodies, pins, names and all wires except those that look for a way now
export class Ground {
  constructor(doc, without = new Set(), points = []) {
    let x1 = 0, y1 = 0, x2 = 0, y2 = 0; const grow = (x, y) => { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); };
    const boxes = []; for (const p of doc.parts.values()) { const [x, y, z, w] = boxOf(p), b = [Math.ceil(x), Math.ceil(y), Math.floor(z), Math.floor(w)]; boxes.push([p, b]); grow(b[0], b[1]); grow(b[2], b[3]); for (const d of PARTS[p.t].pins) grow(...turned(p, d[1], d[2])); }
    for (const w of doc.wires.values()) for (const [x, y] of w.path) grow(x, y); for (const [x, y] of points) grow(x, y);
    this.x = x1 - 6; this.y = y1 - 6; this.w = x2 - x1 + 13; this.h = y2 - y1 + 13; const n = this.w * this.h;
    this.body = new Uint8Array(n); this.pins = new Uint8Array(n); this.soft = new Uint8Array(n); this.runs = new Uint8Array(n); this.near = new Uint8Array(n); this.nets = new Int32Array(n);
    for (const [p, [a, b, c, d]] of boxes) {
      if (PARTS[p.t].box) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) this.body[this.at(x, y)] = 1;
      if (!PARTS[p.t].box || p.t === 'gnd') { /* no name beside it */ } else if (c - a > d - b || PARTS[p.t].pins.length > 3) for (let x = a; x <= c; x++) { this.soft[this.at(x, b - 1)] = 1; this.soft[this.at(x, d + 1)] = 1; } else for (let x = c + 1; x <= c + 3; x++) for (let y = p.y - 1; y <= p.y + 1; y++) this.soft[this.at(x, y)] = 1;
      for (const q of PARTS[p.t].pins) this.pins[this.at(...turned(p, q[1], q[2]))] = 1;
    }
    for (const w of doc.wires.values()) if (!without.has(w.id)) this.lay(w.path, w.net ?? -1);
  }
  at(x, y) { return (y - this.y) * this.w + x - this.x; }
  // marks a wire: bit 1 runs left and right, bit 2 runs up and down, both at corners
  lay(path, net) {
    for (let i = 1; i < path.length; i++) { let [x, y] = path[i - 1]; const [a, b] = path[i], dx = Math.sign(a - x), dy = Math.sign(b - y), bit = dx ? 1 : 2; for (let k = Math.abs(a - x) + Math.abs(b - y); k >= 0; k--) { const c = this.at(x, y); this.runs[c] |= bit; this.nets[c] = net; this.near[c + (dx ? this.w : 1)] |= bit; this.near[c - (dx ? this.w : 1)] |= bit; x += dx; y += dy; } }
  }
}

// One way from a to b, both [x, y, way out or −1]; dir = the direction the wire already has (after a corner set by hand)
function search(g, a, b, net, dir = -1) {
  const n = g.w * g.h; if (n * 4 > room) { room = n * 4; cost = new Float32Array(room); from = new Int32Array(room); seen = new Uint32Array(room); rank = new Float32Array(room); turn = 0; heap = []; }
  turn += 2; heap.length = 0; const goal = g.at(b[0], b[1]), start = g.at(a[0], a[1]), W = g.w;
  const guess = (x, y) => { const dx = Math.abs(b[0] - x), dy = Math.abs(b[1] - y); return dx + dy + (dx && dy ? BEND : 0); };
  const push = (s, f) => { rank[s] = f; let i = heap.push(s) - 1; while (i) { const up = (i - 1) >> 1; if (rank[heap[up]] <= f) break; heap[i] = heap[up]; i = up; } heap[i] = s; };
  const pop = () => { const top = heap[0], last = heap.pop(), size = heap.length; if (size) { const f = rank[last]; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= size) break; if (k + 1 < size && rank[heap[k + 1]] < rank[heap[k]]) k++; if (rank[heap[k]] >= f) break; heap[i] = heap[k]; i = k; } heap[i] = last; } return top; };
  for (let d = 0; d < 4; d++) { const s = start * 4 + d; cost[s] = dir >= 0 ? (d === dir ? 0 : (d + 2) % 4 === dir ? 40 : BEND) : a[2] >= 0 && d !== a[2] ? ((d + 2) % 4 === a[2] ? 8 : BEND * 0.8) : 0; from[s] = -1; seen[s] = turn; push(s, cost[s] + guess(a[0], a[1])); }
  while (heap.length) {
    const s = pop(); if (seen[s] === turn + 1) continue; seen[s] = turn + 1; const c = s >> 2, d = s & 3;
    if (c === goal) { const list = []; for (let k = s; k >= 0; k = from[k]) list.push([(k >> 2) % W + g.x, Math.floor((k >> 2) / W) + g.y]); return list.reverse(); }
    const cx = c % W, cy = (c - cx) / W;
    for (let e = 0; e < 4; e++) {
      if ((e + 2) % 4 === d && c !== start) continue; const x = cx + DX[e], y = cy + DY[e]; if (x < 1 || y < 1 || x >= W - 1 || y >= g.h - 1) continue;
      const to = y * W + x, t = to * 4 + e, bit = DX[e] ? 1 : 2; if (seen[t] === turn + 1) continue;
      let more = 1 + (c === start ? (e === d ? 0 : 1000) : e === d ? 0 : BEND);
      if (to === goal) { if (b[2] >= 0 && (e + 2) % 4 !== b[2]) more += e === b[2] ? 8 : BEND * 0.8; }
      else {
        if (g.body[to]) more += BODY; if (g.pins[to]) more += PIN; if (g.soft[to]) more += LABEL; if (g.near[to] & bit) more += NEAR;
        if (g.runs[to]) more += g.runs[to] & bit ? (g.nets[to] === net ? OWN : OTHER) : g.nets[to] === net ? OWN : CROSS;
      }
      const sum = cost[s] + more; if (seen[t] === turn && cost[t] <= sum) continue; seen[t] = turn; cost[t] = sum; from[t] = s; push(t, sum + guess(x + g.x, y + g.y));
    }
  }
  return [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]]];
}

// Leaves only the corners; a wire that runs back over itself loses the detour
export function corners(list) {
  const out = []; for (const [x, y] of list) { while (out.length && out.at(-1)[0] === x && out.at(-1)[1] === y) out.pop(); while (out.length > 1) { const [ax, ay] = out.at(-2), [bx, by] = out.at(-1); if ((ax === bx && bx === x) || (ay === by && by === y)) out.pop(); else break; } if (out.length && out.at(-1)[0] === x && out.at(-1)[1] === y) continue; out.push([x, y]); }
  return out;
}

const end = (doc, [id, pin]) => { const p = doc.parts.get(id), q = pinOf(p, pin); return [q.x, q.y, q.way]; };
export function route(doc, wire, ground) {
  const a = end(doc, wire.a), b = end(doc, wire.b), stops = [...(wire.via ?? []).map(([x, y]) => [x, y, -1]), b]; let at = a, dir = -1, list = [[a[0], a[1]]];
  for (const to of stops) { if (to[0] === at[0] && to[1] === at[1]) continue; const way = search(ground, at, to, wire.net ?? -1, dir); list.push(...way.slice(1)); const [x, y] = way.at(-1), [px, py] = way.at(-2) ?? way[0]; dir = x > px ? 0 : y > py ? 1 : x < px ? 2 : 3; at = to; }
  const path = corners(list); return path.length > 1 ? path : [[a[0], a[1]], [b[0], b[1]]];
}

// The way of a wire that is just being drawn: to = [x, y, way out or −1]
export function sketch(doc, from, via, to, ground) { const a = end(doc, from); let at = a, dir = -1, list = [[a[0], a[1]]]; for (const q of [...via.map(([x, y]) => [x, y, -1]), to]) { if (q[0] === at[0] && q[1] === at[1]) continue; const way = search(ground, at, q, -1, dir); list.push(...way.slice(1)); const [x, y] = way.at(-1), [px, py] = way.at(-2); dir = x > px ? 0 : y > py ? 1 : x < px ? 2 : 3; at = q; } return corners(list); }

// Lays the given wires anew, short ones first
export function layAll(doc, ids) {
  if (!ids.size) return; const list = [...ids].map(id => doc.wires.get(id)).filter(Boolean), points = list.flatMap(w => w.via ?? []), ground = new Ground(doc, ids, points);
  const far = w => { const a = end(doc, w.a), b = end(doc, w.b); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); };
  for (const w of list.sort((v, w) => far(v) - far(w))) { w.path = route(doc, w, ground); ground.lay(w.path, w.net ?? -1); }
}

// A path from a file is only taken when it really is one: whole numbers, right angles, both ends on the pins
export function fits(doc, w) {
  const p = w.path; if (!Array.isArray(p) || p.length < 2 || p.length > 200) return false; const a = end(doc, w.a), b = end(doc, w.b);
  return p.every((q, i) => Array.isArray(q) && q.length === 2 && q.every(n => Number.isInteger(n) && Math.abs(n) < 2000) && (!i || (q[0] === p[i - 1][0]) !== (q[1] === p[i - 1][1]))) && p[0][0] === a[0] && p[0][1] === a[1] && p.at(-1)[0] === b[0] && p.at(-1)[1] === b[1];
}
