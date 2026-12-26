// The running circuit: gives the drawing to the solver, lets time pass, runs the program of the Arduino beside it
// and tells the page what it needs to show: voltages, currents of the wires, lights, messages.
import { Circuit } from './solver.js';
import { PARTS } from './parts.js';
import { Net } from './net.js';
import { Uno, plugs } from './uno.js';
import { compile, machine } from '../arduino/index.js';

const ENDS = { R: 2, SW: 2, C: 2, L: 2, I: 2, V: 2, D: 2, LED: 2, MOTOR: 2, NPN: 3, PNP: 3, NMOS: 3, PMOS: 3, OPAMP: 3, REG: 3, PIN: 1 };

// What a part may see and do: its own voltages and currents, now (small letters) or as the mean of the last picture (capitals)
class Hand {
  constructor(sim, p) { this.sim = sim; this.p = p; this.name = p.id; this.ids = {}; this.s = sim.memory.get(p.id) ?? {}; sim.memory.set(p.id, this.s); }
  i(key, k) { const id = this.ids[key]; return id === undefined ? 0 : k === undefined ? this.sim.c.i(id) : this.sim.c.into(id, k); }
  u(key) { return this.sim.c.volt(this.ids[key]); }
  I(key, k = 0) { return this.sim.mean(this.ids[key], k); }
  U(key) { const e = this.sim.els.get(this.ids[key]); return e ? this.sim.level(e.n[0]) - this.sim.level(e.n.at(-1)) : 0; }
  node(pin) { return this.sim.nodeOf(this.p, pin); }
  v(pin) { return this.sim.c.v(this.node(pin)); }
  V(pin) { return this.sim.level(this.node(pin)); }
  has(key) { return key in this.ids; }
  wired(pin) { return this.sim.net.wired(this.p, pin); }
  set(key, values) { this.sim.put(this.ids[key], values); }
  get uno() { return this.sim.uno; }
  supply() { return this.sim.top; }
  say(kind, text) { this.sim.say(kind, text, this.p.id); }
  fail(text) { this.sim.fail(text, this.p.id); }
  rebuild() { this.sim.dirty = true; }
}

export class Sim {
  // on = { say({kind, text, part, time}), stop({text, part, line}), serial(text) }
  constructor(doc, on = {}) { Object.assign(this, { doc, on, speed: doc.speed, time: 0, memory: new Map(), failed: null, dirty: false, slow: false, m: null, uno: null, flow: new Map(), told: 0 }); }

  start() {
    const board = [...this.doc.parts.values()].find(p => p.t === 'uno'); this.plug = plugs(board ? this.doc.code : '');
    if (board) { this.uno = new Uno(this, board); if (this.doc.code.trim()) { const r = compile(this.doc.code, { board: 'uno' }); if (!r.ok) return { ok: false, error: r.error }; this.program = r.program; this.restart(); for (const w of r.warnings) this.say('note', `Line ${w.line}: ${w.text}`, board.id); } }
    this.build(); this.begin(); this.finish(0); return { ok: true };
  }
  restart() { this.m = machine(this.program, this.uno.hw); this.zero = this.time; this.told = 0; }

  // ---- from the drawing to the solver. While it runs, charges, currents and speeds are kept ----
  elements(p, q) {
    const list = [], end = n => n === 0 ? 0 : n[0] === '~' ? p.id + n : this.net.node(`${p.id}.${n}`);
    PARTS[p.t].net(p, (type, pins, values, key) => { const id = `${p.id}:${key}`; q.ids[key] = id; list.push({ id, type, n: pins.map(end), pins, values }); }, q); return list;
  }
  build() {
    const old = this.c, { doc } = this; this.dirty = false; this.net = new Net(doc); this.els = new Map(); this.hands = new Map(); this.ticking = []; this.seeing = []; this.clocks = []; this.float = null; this.scopes = [];
    for (const id of this.memory.keys()) if (!doc.parts.has(id)) this.memory.delete(id);
    const terms = []; this.top = 0; let quick = Infinity; this.wave = 0;
    for (const p of doc.parts.values()) {
      const d = PARTS[p.t], q = new Hand(this, p); this.hands.set(p.id, q);
      for (const e of this.elements(p, q)) { this.els.set(e.id, e); e.first = terms.length; for (let k = 0; k < ENDS[e.type]; k++) terms.push({ e, k, pin: e.pins[k] === 0 ? 0 : `${p.id}.${e.pins[k]}` }); }
      if (d.tick) this.ticking.push([d, p, q]); if (d.see) this.seeing.push([d, p, q]); if (p.t === 't555') this.clocks.push(q.s); if (p.t === 'osc') this.scopes.push(p.id);
      if (p.t === 'gen') { quick = Math.min(quick, 1 / p.v.hz / 50); this.wave = Math.max(this.wave, 1 / p.v.hz); this.top = Math.max(this.top, p.v.amp + p.v.offset); } if (p.t === 'uno') this.top = Math.max(this.top, 5); if (p.v.volt && (p.t === 'bat' || p.t === 'src')) this.top = Math.max(this.top, p.v.volt);
    }
    this.quick = quick; this.terms = terms; this.sum = new Float64Array(terms.length); this.now = new Float64Array(terms.length); this.names = [...new Set([...this.els.values()].flatMap(e => e.n).filter(n => n !== 0))]; this.place = new Map(this.names.map((n, i) => [n, i])); this.volts = new Float64Array(this.names.length); this.means = new Float64Array(this.names.length);
    this.net.prepare(terms.map((t, i) => [t.pin, i])); this.c = new Circuit([...[...this.els.values()].map(e => ({ id: e.id, type: e.type, n: e.n, ...e.values })), ...this.islands()]); if (old) this.c.adopt(old); this.span = 0;
  }
  // Circuits without a ground sign hang in the air. Each gets 0 V at one single point, the minus of its source: through one point no current can flow
  islands() {
    const up = new Map(), top = k => { while (up.has(k)) k = up.get(k); return k; }, own = new Map(), all = [...this.els.values()];
    for (const e of all) if (e.type !== 'I' && !(e.type === 'SW' && !e.values.closed)) for (const [i, k] of e.type === 'PIN' ? [[0, -1]] : e.type === 'OPAMP' ? [[2, -1]] : e.n.map((_, k) => [0, k])) { const a = top(e.n[i]), b = top(k < 0 ? 0 : e.n[k]); if (a !== b) up.set(a, b); }
    for (const e of all) for (const n of e.type === 'V' ? [e.n[1], e.n[0]] : e.n) { const t = top(n); if (t !== top(0) && (!own.has(t) || (e.type === 'V' && !own.get(t)[1]))) own.set(t, [n, e.type === 'V']); }
    return [...own.values()].map(([n], i) => ({ id: `~${i}`, type: 'R', n: [n, 0], ohm: 1 }));
  }
  // A value was changed by hand (slider, button, switch): the solver only gets what is new
  refresh(p) { const q = this.hands?.get(p.id); if (!q) return; const list = this.elements(p, q); for (const e of list) { const old = this.els.get(e.id); if (!old || old.type !== e.type) { this.dirty = true; return; } this.put(e.id, e.values); } }
  put(id, values) { const e = this.els?.get(id); if (!e) return; if (e.type === 'SW' && values.closed !== e.values.closed) this.dirty = true; Object.assign(e.values, values); this.c.set(id, values); this.float = null; }
  press(p, down) { const q = this.hands?.get(p.id); if (q && !!q.s.down !== down) { q.s.down = down; this.refresh(p); } }

  // ---- time ----
  clock() { return this.m ? this.zero + this.m.time / 1000 : this.time; }
  sync(slack) { const t = this.clock(); if (this.c && t - this.time > slack) this.run(t); }
  step0() { let h = Math.min(1e-3, Math.max(1e-7, this.speed / 480), this.quick, this.on.scope?.step(this.scopes) ?? 1); for (const s of this.clocks) if (s.next) h = Math.min(h, s.next); return Math.max(h, 1e-9); }
  run(until) {
    while (this.time < until - 1e-12 && !this.failed) {
      if (this.dirty) { this.settle(); this.build(); this.begin(); }
      let h = Math.min(until - this.time, this.step0()), edge = false; const u = this.uno; if (u && u.next - this.time <= h) { h = Math.max(u.next - this.time, 1e-10); edge = true; }
      const r = this.c.step(h); if (!r.ok) { const part = r.part?.split?.(':')[0] ?? null; this.fail(/short/i.test(r.message) ? `Short circuit${part ? ` at ${part}` : ''}: the current runs from plus to minus and almost nothing limits it. Put a resistor or a bulb in between.` : r.message, part); return; }
      this.time += h; if (u) u.high += u.level[13] * h; this.span += h; const { c, terms, now, sum, names, volts } = this;
      for (let i = 0; i < terms.length; i++) { const t = terms[i], two = ENDS[t.e.type] === 2; if (two && t.k) { now[i] = -now[i - 1]; } else now[i] = c.into(t.e.id, t.k); sum[i] += now[i] * h; }
      for (let i = 0; i < names.length; i++) volts[i] += c.v(names[i]) * h;
      for (const [d, p, q] of this.ticking) { d.tick(p, q, h); if (this.failed) return; }
      if (edge) u.flip(this.time);
    }
  }
  // One picture: real = seconds since the last one, budget = milliseconds this may take
  frame(real, budget = 9) {
    if (this.failed) return; const stop = performance.now() + budget, from = this.time, goal = from + real * this.speed; if (this.dirty) this.build(); this.begin(); this.slow = false;
    const u = this.uno, most = this.m ? (this.plug.interrupts ? 1e-4 : 1e-3) : Math.max(this.step0() * 6, real * this.speed / 40);
    while (!this.failed && this.time < goal - 1e-12) {
      const h = Math.min(most, goal - this.time);
      if (this.m && !this.held()) {
        const r = this.m.run(h * 1000); this.run(this.clock()); if (this.plug.interrupts) u.watch(this.m);
        if (r.error) this.fail(`The program stopped in line ${r.error.line}: ${r.error.text}`, u.part.id, r.error.line);
        for (; this.told < this.m.notes.length; this.told++) { const n = this.m.notes[this.told]; this.say('note', n.line ? `Line ${n.line}: ${n.text}` : n.text, u.part.id); }
      } else this.run(this.time + h);
      if (performance.now() > stop) { this.slow = this.time < goal - 1e-9; break; }
    }
    this.pace = real > 0 ? (this.time - from) / real : this.speed; this.finish(real);
  }
  // The reset pin: joined with ground the program stands still, afterwards it starts anew
  held() { const p = this.uno.part, now = this.net.wired(p, 'RST') && this.c.v(this.nodeOf(p, 'RST')) < 1; if (this.asleep && !now) { this.uno = Object.assign(new Uno(this, p), {}); this.restart(); this.dirty = true; } this.asleep = now; return now; }
  begin() { this.sum.fill(0); this.volts.fill(0); this.span = 0; if (this.uno) this.uno.high = 0; }
  settle() { if (this.span > 0) for (let i = 0; i < this.names.length; i++) this.means[i] = this.volts[i] / this.span; }
  finish(real) {
    if (this.span > 0) { this.settle(); const k = 1 / this.span; this.currents = this.sum.map(x => x * k); if (this.uno) this.uno.share = this.uno.high * k; this.flow = this.net.wires(this.currents); } else this.currents ??= new Float64Array(this.terms.length);
    if (this.currents.length !== this.terms.length) this.currents = new Float64Array(this.terms.length);
    for (const [d, p, q] of this.seeing) d.see(p, q, real);
  }
  // Meters take the mean over about a tenth of a second and over whole waves
  window() { const wide = Math.max(0.1 * Math.min(1, this.speed), this.step0() * 20), t = this.wave && this.wave < 2 ? this.wave : this.uno?.waves.size ? [...this.uno.waves.values()][0].long : 0; return t ? Math.max(1, Math.round(wide / t)) * t : wide; }

  // ---- questions from the page ----
  nodeOf(p, pin) { return this.net.node(`${p.id}.${pin}`); }
  level(node) { return node === 0 ? 0 : this.means[this.place.get(node)] ?? 0; }
  volt(id, pin) { return this.level(this.net.node(`${id}.${pin}`)); }
  known(id, pin) { const n = this.net.node(`${id}.${pin}`); return n === 0 || this.place.has(n); }
  mean(id, k) { const e = this.els.get(id); return e && this.currents ? this.currents[e.first + k] : 0; }
  // current into a pin of a part, over all its elements
  into(id, pin) { const key = `${id}.${pin}`; let s = 0; this.terms.forEach((t, i) => { if (t.pin === key) s += this.currents[i]; }); return s; }
  watt(id) { let s = 0; for (const t of this.terms) if (t.e.id.startsWith(`${id}:`)) s += this.level(t.e.n[t.k]) * this.currents[t.e.first + t.k]; return s; }
  see(id) { return this.memory.get(id) ?? {}; }

  // A node floats when nothing holds its voltage: no way through parts to ground
  floating(node) {
    if (node === 0) return false;
    if (!this.float) {
      const up = new Map(), top = k => { while (up.has(k)) k = up.get(k); return k; }, join = (a, b) => { a = top(a); b = top(b); if (a !== b) up.set(a, b); };
      for (const e of this.els.values()) { const v = e.values, n = e.n; if (e.type === 'PIN') { if (v.mode !== 'in') join(n[0], 0); } else if (e.type === 'SW') { if (v.closed) join(n[0], n[1]); } else if (e.type === 'R') { if (v.ohm < 2.5e6) join(n[0], n[1]); } else if (e.type === 'I') { /* gives current, no voltage */ } else if (e.type === 'OPAMP') join(n[2], 0); else if (e.type === 'NMOS' || e.type === 'PMOS') join(n[0], n[2]); else for (let k = 1; k < n.length; k++) join(n[0], n[k]); }
      const ground = top(0); this.float = k => top(k) !== ground;
    }
    return this.float(node);
  }

  say(kind, text, part) { this.on.say?.({ kind, text, part, time: this.time }); }
  fail(text, part, line) { if (this.failed) return; this.failed = { text, part, line }; this.on.stop?.(this.failed); }
}
