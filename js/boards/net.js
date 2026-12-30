// What is joined with what on the bench: holes of the breadboard, pins of the board, legs of parts and wires. No picture here, only names.
export const COLS = 30, PITCH = 2.54, ROWS = 'jihgfedcba', ROW_Z = { j: -13.97, i: -11.43, h: -8.89, g: -6.35, f: -3.81, e: 3.81, d: 6.35, c: 8.89, b: 11.43, a: 13.97 }, RAIL_Z = { 'T+': -22.86, 'T-': -20.32, 'B+': 20.32, 'B-': 22.86 };
export const colX = c => (c - (COLS + 1) / 2) * PITCH;
// every hole: name, the strip it belongs to, place on the breadboard
export const HOLES = [...ROWS].flatMap(r => Array.from({ length: COLS }, (_, i) => ({ id: `${r}${i + 1}`, node: `${r > 'e' ? 'U' : 'L'}${i + 1}`, x: colX(i + 1), z: ROW_Z[r], row: r, col: i + 1 })))
  .concat(Object.entries(RAIL_Z).flatMap(([r, z]) => Array.from({ length: 25 }, (_, i) => ({ id: `${r}${i + 1}`, node: r, x: colX(2 + i + Math.floor(i / 5)), z, rail: r, col: i + 1 }))));
const HOLE = new Map(HOLES.map(h => [h.id, h]));

// The parts: legs as [name, columns from the first leg, fixed row], what they hide, what they are called
export const KINDS = {
  led: { name: 'LED', legs: [['a', 0], ['k', 1]], leg: { a: 'long leg', k: 'short leg' } },
  resistor: { legs: [['1', 0], ['2', 4]], over: 1 }, diode: { name: 'Diode', legs: [['a', 0], ['k', 4]], over: 1, leg: { a: 'side without ring', k: 'side with ring' } },
  button: { name: 'Button', legs: [['a1', 0, 'g'], ['a2', 0, 'd'], ['b1', 2, 'g'], ['b2', 2, 'd']], leg: { a1: 'left side', a2: 'left side', b1: 'right side', b2: 'right side' } },
  pot: { name: 'Potentiometer', legs: [['1', 0], ['2', 2], ['3', 4]], leg: { 1: 'outer leg', 2: 'middle leg', 3: 'outer leg' } }, ldr: { name: 'Light sensor', legs: [['1', 0], ['2', 2]] },
  npn: { name: 'Transistor', legs: [['c', 0], ['b', 1], ['e', 2]], leg: { c: 'collector C', b: 'base B', e: 'emitter E' } }, buzzer: { name: 'Buzzer', legs: [['1', 0], ['2', 3]] },
  sonar: { name: 'Distance sensor', legs: [['gnd', 0], ['echo', 1], ['trig', 2], ['vcc', 3]], leg: { gnd: 'GND', echo: 'Echo', trig: 'Trig', vcc: 'VCC' } },
  motor: { name: 'Motor', free: [['1', 'first contact'], ['2', 'second contact']] }, servo: { name: 'Servo', free: [['gnd', 'brown wire'], ['vcc', 'red wire'], ['sig', 'orange wire']] },
};
const span = k => Math.max(...KINDS[k].legs.map(l => l[1]));
// leg → hole for a part whose left end is in column c. Turned round, the legs change places.
export const isTurned = (kind, q) => (kind === 'pot' ? q.row <= 'e' : !!q.turn && kind !== 'button');                   // the potentiometer always looks outwards
export function legsAt(kind, q) { const out = {}, { c, row } = q, turn = isTurned(kind, q); for (const [n, d, fixed] of KINDS[kind].legs) { const col = c + (turn ? span(kind) - d : d), id = `${fixed ?? row}${col}`; if (!HOLE.has(id)) return null; out[n] = id; } return out; }
// holes that the body of a part hides
export function hidden(kind, { c, row }) {
  const out = [], put = (rows, a, b) => { for (const r of rows) for (let i = a; i <= b; i++) if (HOLE.has(`${r}${i}`)) out.push(`${r}${i}`); }, at = ROWS.indexOf(row); if (KINDS[kind].over) put(row, c + 1, c + span(kind) - 1); if (kind === 'button') put('ef', c - 1, c + 3);
  if (kind === 'pot') put(row > 'e' ? ROWS.slice(0, at) : ROWS.slice(at + 1), c, c + 4); if (kind === 'pot') put(row, c + 1, c + 3); if (kind === 'buzzer') put([...ROWS].filter((r, i) => Math.abs(ROW_Z[r] - ROW_Z[row]) < 6), c, c + 3); return out;
}

export class Net {
  // pins: [{ id, name }], same: names that are one and the same on the board
  constructor(pins, same = {}) { this.pins = new Map(pins.map(p => [p.id, p.name])); this.same = same; this.parts = new Map(); this.wires = []; this.solve(); }
  node(id) { return HOLE.get(id)?.node ?? (this.pins.has(id) ? this.pinNode(this.pins.get(id)) : id); }                  // a free contact, for example servo.sig, is its own node
  pinNode(name) { return `:${this.same[name] ?? name}`; }
  solve() {
    this.up = new Map(); const join = (p, q) => { const a = this.root(this.node(p)), b = this.root(this.node(q)); if (a !== b) this.up.set(a, b); }; for (const w of this.wires) join(w.a, w.b);
    for (const p of this.parts.values()) if (p.kind === 'button') { join(p.legs.a1, p.legs.a2); join(p.legs.b1, p.legs.b2); }           // each side of a button is one piece of metal
  }
  root(n) { while (this.up.has(n)) n = this.up.get(n); return n; }
  net(id) { return this.root(this.node(id)); }

  // ---- parts ----
  put(key, kind, at) { this.parts.set(key, { kind, at, legs: legsAt(kind, at) }); this.solve(); }
  take(key) { this.parts.delete(key); this.solve(); }
  wire(a, b, more) { const w = { a, b, ...more }; this.wires.push(w); this.solve(); return w; }
  cut(w) { this.wires = this.wires.filter(x => x !== w); this.solve(); }
  free(key, kind) { this.parts.set(key, { kind, legs: Object.fromEntries(KINDS[kind].free.map(([n]) => [n, `${key}.${n}`])) }); }     // stands beside the breadboard
  used(except) { const s = new Set(this.wires.flatMap(w => [w.a, w.b])); for (const [k, p] of this.parts) if (k !== except && p.at) for (const h of [...Object.values(p.legs), ...hidden(p.kind, p.at)]) s.add(h); return s; }
  fits(key, kind, at) { const legs = legsAt(kind, at), used = this.used(key); return !!legs && Object.values(legs).every(h => !used.has(h)) && (kind === 'button' || hidden(kind, at).every(h => !this.wires.some(w => w.a === h || w.b === h) && ![...this.parts].some(([k, p]) => k !== key && p.at && Object.values(p.legs).includes(h)))); }

  // ---- places by name: 'D9', 'led.a', 'r' (all legs), 'r!led.a' (the leg that is not there), 'ldr&rd' (where both meet), or a list ----
  find(ref) {
    if (Array.isArray(ref)) return [...new Set(ref.flatMap(r => this.find(r)))]; let m = /^(.+)&(.+)$/.exec(ref); if (m) { const b = this.find(m[2]); return this.find(m[1]).filter(n => b.includes(n)); }
    m = /^(.+)!(.+)$/.exec(ref); if (m) { const all = this.find(m[1]), b = this.find(m[2]); return all.some(n => b.includes(n)) ? all.filter(n => !b.includes(n)) : []; }
    const [key, leg] = ref.split('.'), p = this.parts.get(key); if (p) return [...new Set((leg ? [p.legs[leg]] : Object.values(p.legs)).map(h => this.net(h)))]; return leg || (KINDS[key] && !this.parts.has(key)) ? [] : [this.root(this.pinNode(ref))];
  }
  ok(step) {
    if (step.join) { const [a, b] = step.join.map(r => this.find(r)); return a.some(n => b.includes(n)); }
    const p = this.parts.get(step.put); if (!p) return false; return Object.entries(step.meets ?? {}).every(([leg, ref]) => { const there = this.find(ref); return (leg === '*' ? Object.values(p.legs) : [p.legs[leg]]).some(h => there.includes(this.net(h))); });
  }
  // holes and pins where a wire for a place can start: free, and in the right net
  spots(ref) { const nets = this.find(ref), used = this.used(); return [...[...this.pins.keys()], ...HOLES.map(h => h.id), ...[...this.parts.values()].filter(p => !p.at).flatMap(p => Object.values(p.legs))].filter(id => !used.has(id) && nets.includes(this.net(id))); }

  // The next right move for a step: { put, kind, at } or { a, b }. far(a, b) says how far two points are from each other; of several places the first one is preferred.
  suggest(step, kind, far = () => 0) {
    if (step.join) { const [A, B] = step.join.map(r => [r].flat().flatMap((q, i) => this.spots(q).map(id => [id, i * 500]))); let best = null, near = Infinity; for (const [a, p] of A) for (const [b, q] of B) { const d = far(a, b) + p + q; if (d < near) { near = d; best = { a, b }; } } return best; }
    const old = this.parts.get(step.put), tries = [step.at]; for (let c = 1; c <= COLS; c++) for (const row of kind === 'button' ? 'g' : ROWS) for (const turn of [0, 1]) tries.push({ c, row, turn }); const wish = holeOf(`${step.at.row}${step.at.c}`), from = q => { const h = holeOf(`${q.row}${q.c}`); return h ? Math.hypot(h.x - wish.x, h.z - wish.z) + ((q.turn ?? 0) === (step.at.turn ?? 0) ? 0 : 0.5) : Infinity; }; let best = null, near = Infinity;
    for (const at of tries) { const d = from(at); if (d >= near || !this.fits(step.put, kind, at)) continue; const legs = Object.values(legsAt(kind, at)), busy = new Set([...this.used(step.put)].map(h => this.net(h))), meets = Object.entries(step.meets ?? {}).map(([leg, ref]) => [leg, this.find(ref)]); this.put(step.put, kind, at); const ok = this.ok(step), clean = legs.every(h => { const n = this.net(h); return !busy.has(n) || meets.some(([, nets]) => nets.includes(n)); }), one = !step.meets || legs.filter(h => meets.some(([, nets]) => nets.includes(this.net(h)))).length === 1; if (old) this.parts.set(step.put, old); else this.parts.delete(step.put); this.solve(); if (ok && clean && one) { near = d; best = { put: step.put, kind, at }; } }
    return best;
  }
}
export const holeOf = id => HOLE.get(id);
