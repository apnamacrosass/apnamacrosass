// Circuit solver: works out every voltage and every current of a circuit, step by step in time.
//
//   const c = new Circuit([{ id: 'v1', type: 'V', n: [1, 0], volt: 5 }, { id: 'r1', type: 'R', n: [1, 0], ohm: 1000 }]);
//   c.step(0.0001) → { ok, time, message, part, coarse }     c.v(1) → 5     c.i('r1') → 0.005     c.volt('r1') → 5
//   ok false: message says in plain words what is wrong, part is the id of the part at fault or null.
//   coarse true: the circuit is too fast for this dt and was followed only roughly.
//
// n = node numbers or names, 0 is ground, null = nothing connected. Order of the connections and values with their defaults:
//   R [a, b] ohm            SW [a, b] closed               C [a, b] farad, v0 (volt at the start), ohm 0 (inside)
//   L [a, b] henry, i0, ohm 0 (of the wire)                I [a, b] ampere, flows through the part from a to b (0 A and a message without a way back)
//   V [plus, minus] volt, ohm 0 (inside)   or   wave 'sine' 'square' 'triangle', amp, hz, offset 0, duty 0.5, phase 0…360
//       (a square wave jumps between offset + amp and offset − amp)
//   D [anode, cathode] is, nf, rs, bv (Zener voltage)      LED [anode, cathode] colour, vf (volt at 10 mA, if known)
//   NPN PNP [collector, base, emitter] beta 200            NMOS PMOS [drain, gate, source] vt 2, k 0.3 (saturated: k/2·(vgs − vt)²)
//       (transistors break down at vmax: 45 V for NPN and PNP, 60 V for NMOS and PMOS)
//   OPAMP [plus, minus, out] hi 12, lo -12, amax 0.04      REG [in, ground, out] volt 5, drop 2 (needs so much more at the input), amax 1.5
//   MOTOR [plus, minus] ohm 5, henry 0.001, ke 0.005 (V·s/rad), load 0 (braking torque in N·m), mass, drag
//   PIN [node] mode 'in' 'out' 'pullup' 'pulldown', level 0 or 1, volt 5
//
// c.i(id): current that enters the part at its first connection and leaves at the second. A battery that feeds a
//   circuit therefore has a negative current, and so has a PIN that delivers current. NPN, PNP, NMOS: current into
//   the first connection. OPAMP: current out of the output. REG: current from in to out.
// c.volt(id): first connection minus second. NPN, PNP, NMOS: first minus third. OPAMP: output. REG: output minus ground.
// c.into(id, k): current from the wire into connection number k, for every type.     c.watt(id): power used up as heat, light or motion
// c.speed(id): speed of a motor in rad/s       c.set(id, { closed: true })       c.set('c1', { v0: 0 }) discharges a capacitor
// c.adopt(old): takes over charge, coil currents, motor speed and time of another circuit, for parts with the same id
//
// How it works: modified nodal analysis with a sparse matrix. Coils and capacitors are followed with an implicit method
// of second order (two stages, L-stable); step(dt) divides dt itself where the error would be too large, at edges of
// square waves and when something flips. Curved parts are solved with Newton's method. Op-amps have a limited speed
// (1.6 MHz) and transistors a small capacitance as real ones do, so that flip-flops and oscillators really flip.
import { Sparse } from './solver-matrix.js';
import { VT, diode, bipolar, fieldEffect, driver, wanted, led } from './solver-models.js';
export { resistorBands, parseValue, showValue } from './solver-values.js';

const PINS = { R: 2, SW: 2, C: 2, L: 2, I: 2, V: 2, D: 2, LED: 2, MOTOR: 2, NPN: 3, PNP: 3, NMOS: 3, PMOS: 3, OPAMP: 3, REG: 3, PIN: 1 };
const STAGE = 1 - Math.SQRT1_2;                                  // share of a step that both stages use, so one matrix serves both
const AMP_GAIN = 1e6, AMP_SPEED = 1e7, AMP_OHM = 1;              // open loop gain, gain × rad/s, output resistance
const KNEE = 0.62;                                               // from here on the current of a silicon junction rises steeply
const TOO_MUCH = 100;                                            // ampere out of a source that nobody wants on a breadboard
const NO_WAY = 'The current source has no closed path, so its voltage would rise without end. Connect both sides.';
const WAVES = ['sine', 'square', 'triangle'], waving = p => p.type === 'V' && WAVES.includes(p.has.wave);
const num = (x, other, min = -1e12, max = 1e12) => { const y = typeof x === 'string' && x.trim() ? Number(x) : x; return Number.isFinite(y) ? Math.min(max, Math.max(min, y)) : other; };
const table = (list, width, size, names) => {
  const t = { n: list.length, at: new Int32Array(list.length * width), pos: new Int32Array(list.length * width * width), width };
  list.forEach((at, k) => at.forEach((n, j) => { t.at[k * width + j] = n < 0 ? size : n; }));
  for (const name of names) t[name] = new Float64Array(list.length);
  return t;
};
// conductance g between the two connections of part k
const spread = (a, pos, k, g) => { const p = 4 * k; a[pos[p]] += g; a[pos[p + 1]] -= g; a[pos[p + 2]] -= g; a[pos[p + 3]] += g; };

export class Circuit {
  constructor(parts = []) {
    this.time = 0; this.out = { ok: true, time: 0, message: '', part: null, coarse: false };
    this.list = []; this.parts = new Map(); this.wrong = null;
    for (const p of parts) { const q = { id: p.id, type: p.type, n: p.n, has: { ...p } }; this.list.push(q); this.parts.set(q.id, q); }   // has = values as the page gave them
    this._build();
  }

  // ---- Building ----------------------------------------------------------------------------------------------
  _build() {
    const names = this.names = new Map([['0', -1]]), list = this.list; let nodes = 0;
    const node = n => { if (n === null || n === undefined || Number.isNaN(n)) return nodes++; const key = String(n); if (!names.has(key)) names.set(key, nodes++); return names.get(key); };
    for (const p of list) { const want = PINS[p.type] ?? 0; if (!want) this.wrong ??= p; p.at = Array.from({ length: want }, (_, k) => node(p.n?.[k])); }

    // Sources without inner resistance that form a ring (two batteries side by side) get a very small one
    const ground = nodes, up = Array.from({ length: nodes + 1 }, (_, k) => k), find = k => { while (up[k] !== k) k = up[k]; return k; }, ring = [];
    const ideal = p => p.type === 'V' && !(num(p.has.ohm, 0) >= 1e-3), key = k => k < 0 ? ground : k;
    for (const p of list) if (ideal(p)) { const a = find(key(p.at[0])), b = find(key(p.at[1])); if (a === b) ring.push(a); else up[a] = b; }
    const rings = new Set(ring.map(find));

    const g = [], v = [], c = [], l = [], m = [], d = [], t = [], f = [], o = [], q = [], add = (to, ...at) => to.push(at) - 1;
    for (const p of list) switch (p.type) {
      case 'R': case 'SW': case 'I': p.slot = add(g, ...p.at); break;
      case 'PIN': p.slot = add(g, p.at[0], -1); break;
      case 'V': p.ideal = ideal(p) && !rings.has(find(key(p.at[0]))); p.slot = add(p.ideal ? v : g, ...p.at); break;
      case 'C': p.slot = add(c, ...p.at); break;
      case 'L': p.slot = add(l, ...p.at); break;
      case 'MOTOR': p.slot = add(m, ...p.at); break;
      case 'D': case 'LED': p.slot = add(d, ...p.at); break;
      case 'NPN': case 'PNP': { const inner = nodes++; p.slot = add(t, p.at[0], inner, p.at[2]); p.base = add(g, p.at[1], inner); p.body = p.type === 'NPN' ? add(d, p.at[2], p.at[0]) : add(d, p.at[0], p.at[2]); break; }
      case 'NMOS': case 'PMOS': p.slot = add(f, ...p.at); p.body = p.type === 'NMOS' ? add(d, p.at[2], p.at[0]) : add(d, p.at[0], p.at[2]); break;
      case 'OPAMP': p.slot = add(o, ...p.at); break;
      case 'REG': p.slot = add(q, ...p.at); p.bleed = add(g, p.at[2], p.at[1]); break;
    }
    const size = this.size = nodes + v.length; this.nodes = nodes;

    // Ideal sources are removed first, from the far ends towards ground: their pivots are then always exactly 1 or -1
    const used = [], chain = [], first = [];
    const grow = root => { for (const todo = [root]; todo.length;) { const at = todo.shift(); v.forEach(([a, b], k) => { if (used[k] || (a !== at && b !== at)) return; used[k] = true; const to = a === at ? b : a; chain.push([nodes + k, to]); todo.push(to); }); } };
    grow(-1); v.forEach(([a], k) => { if (!used[k]) grow(a); });
    for (const [row, to] of chain.reverse()) first.push([row, to], [to, row]);

    const T = (list_, width, ...names_) => table(list_, width, size, names_), entries = [];
    this.G = T(g, 2, 'g', 'j'); this.V = T(v, 2, 'e'); this.C = T(c, 2, 'farad', 'ohm', 'g'); this.L = T(l, 2, 'henry', 'ohm', 'g', 'z');
    this.M = T(m, 2, 'ohm', 'henry', 'ke', 'load', 'mass', 'drag'); this.D = T(d, 2, 'is', 'nvt', 'rs', 'ln', 'bv', 'rz', 'knee', 'back', 'last');
    this.T = T(t, 3, 'sign', 'is', 'beta', 'back', 'u', 'v'); this.F = T(f, 3, 'sign', 'vt', 'k', 'lambda', 'u', 'v');
    this.O = T(o, 3, 'hi', 'lo', 'top', 'off', 'zone', 'last'); this.Q = T(q, 3, 'volt', 'drop', 'top', 'last', 'seen');
    const groups = [this.G, this.C, this.L, this.M, this.D, this.T, this.F, this.O, this.Q];
    for (let k = 0; k < nodes; k++) entries.push([k, k]);
    v.forEach((at, k) => { for (const n of at) if (n >= 0) entries.push([n, nodes + k], [nodes + k, n]); });
    for (const { n, at, width: w } of groups) for (let k = 0; k < n; k++) for (let r = 0; r < w; r++) for (let s = 0; s < w; s++) entries.push([at[k * w + r], at[k * w + s]]);
    const lu = this.lu = new Sparse(size, entries, first);
    for (const { n, at, pos, width: w } of groups) for (let k = 0; k < n; k++) for (let r = 0; r < w; r++) for (let s = 0; s < w; s++) pos[(k * w + r) * w + s] = lu.at(at[k * w + r], at[k * w + s]);
    for (let k = 0; k < v.length; k++) { const a = this.V.at[2 * k], b = this.V.at[2 * k + 1], r = nodes + k; this.V.pos.set([lu.at(a, r), lu.at(b, r), lu.at(r, a), lu.at(r, b)], 4 * k); }
    this.diag = Int32Array.from({ length: nodes }, (_, k) => lu.at(k, k)); lu.place = null;

    // Everything with a memory: capacitor voltages, coil currents, motor currents, motor speeds, op-amp outputs, stray charge
    this.sL = c.length; this.sM = this.sL + l.length; this.sW = this.sM + m.length; this.sO = this.sW + m.length; this.sN = this.sO + o.length;
    this.stray = new Float64Array(nodes); for (const [parts, pF] of [[d, 1], [t, 5], [f, 5]]) for (const at of parts) at.forEach((n, j) => { if (n >= 0) this.stray[n] += (j === 1 && parts !== d ? 60 : pF) * 1e-12; });
    this.states = this.sN + (this.stray.some(x => x > 0) ? nodes : 0);
    const F = n => new Float64Array(n);
    for (const name of ['y', 'z', 'hist', 'k1', 'k2', 's0', 'near', 'share']) this[name] = F(this.states);
    for (const name of ['x', 'good', 'd', 'r', 'f']) this[name] = F(size + 1);
    this.near.fill(1e-5, 0, this.sL).fill(0.02, this.sW, this.sO).fill(0.02, this.sO, this.sN); this.share.fill(5e-5, 0, this.sO).fill(5e-3, this.sO);
    this.faint = (at, k, henry) => 1e-7 + 20 * Math.sqrt(Math.max(this.stray[at[2 * k]] ?? 0, this.stray[at[2 * k + 1]] ?? 0) / henry);
    this.base = F(lu.length + 1); this.w = F(8); this.leak = F(nodes); this.up = new Int32Array(nodes + 1);
    this.curved = d.length + t.length + f.length + o.length + q.length + m.length > 0;
    this.touchy = o.length > 0 || t.length + f.length > 1;       // these circuits can flip from one state to another
    this.waves = []; this.squares = [];
    this.H = 0; this.dirty = true; this.ready = false; this.far = false; this.gain = 1; this.keep = 1; this.rough = false; this.tired = 0;
    this.event = true; this.blind = 2; this.calm = 0; this.h = Infinity; this.rounds = 0; this.subs = 0;
    // Newton rounds for about 4 ms on a computer; after that the rest of dt is done in a few rough steps
    this.budget = Math.round(1.8e6 / (lu.work + 40 * (d.length + t.length + f.length + o.length + q.length) + 230));
    for (const p of list) this._load(p, true);
    this._islands();
  }

  // Copies the values of one part into the tables
  _load(p, fresh = false) {
    const { G, C, L, M, T, F, O, Q } = this, k = p.slot, has = p.has;
    switch (p.type) {
      case 'R': G.g[k] = 1 / num(has.ohm, 1000, 1e-3); break;
      case 'SW': G.g[k] = has.closed && has.closed !== 'false' ? 1000 : 0; break;
      case 'PIN': {
        const mode = String(has.mode ?? 'in').toLowerCase(), volt = num(has.volt, 5), out = mode.includes('out');
        G.g[k] = out ? 1 / 25 : mode.includes('up') ? 1 / 35000 : mode.includes('down') ? 1 / 45000 : 1e-8;
        G.j[k] = -G.g[k] * (out ? volt * num(Number(has.level ?? 0), 0, 0, 1) : mode.includes('up') ? volt : 0); break;
      }
      case 'V':
        if (!p.ideal) G.g[k] = 1 / num(has.ohm, 1e-3, 1e-3);
        p.amp = num(has.amp, 1); p.hz = num(has.hz, 50, 0, 1e9); p.off = num(has.offset, 0); p.duty = num(has.duty, 0.5, 0, 1); p.phase = num(has.phase, 0) / 360;
        if (!waving(p)) this._give(p, num(has.volt, 0));
        this.waves = this.list.filter(s => waving(s) && s.has.wave !== 'square'); this.squares = this.list.filter(s => waving(s) && s.has.wave === 'square'); break;
      case 'C': C.farad[k] = num(has.farad, 1e-6, 1e-15, 1e4); C.ohm[k] = num(has.ohm, 0, 0); if (fresh) this.y[k] = num(has.v0, 0); break;
      case 'L': L.henry[k] = num(has.henry, 1e-3, 1e-12, 1e6); L.ohm[k] = num(has.ohm, 0, 0); this.near[this.sL + k] = this.faint(L.at, k, L.henry[k]); if (fresh) this.y[this.sL + k] = num(has.i0, 0); break;
      case 'MOTOR': {
        const ohm = M.ohm[k] = num(has.ohm, 5, 1e-3), ke = M.ke[k] = Math.max(1e-6, Math.abs(num(has.ke, 0.005)));
        M.henry[k] = num(has.henry, 1e-3, 1e-9); M.load[k] = Math.abs(num(has.load, 0)); this.near[this.sM + k] = 1e-6 + this.faint(M.at, k, M.henry[k]);
        M.mass[k] = num(has.mass, 0.08 * ke * ke / ohm, 1e-15); M.drag[k] = num(has.drag, 0.04 * ke * ke / ohm, 1e-18);     // speeds up in about 0.1 s, runs on for about 2 s
        if (fresh) { this.y[this.sM + k] = num(has.i0, 0); this.y[this.sW + k] = num(has.w0, 0); } break;
      }
      case 'D': this._diode(k, num(has.is, 7e-9, 1e-30, 1), num(has.nf, 1.8, 0.5, 20) * VT, num(has.rs, 0.034, 1e-3), has.bv ? Math.abs(num(has.bv, 0)) : 0, num(has.rz, 3, 1e-3)); break;
      case 'LED': { const { is, nvt, rs } = led(has.colour ?? has.color, has.vf); this._diode(k, is, nvt, rs, 0, 1); break; }
      case 'NPN': case 'PNP':                                    // no two transistors are the same: a few percent decide which one switches first
        T.sign[k] = p.type === 'NPN' ? 1 : -1; T.is[k] = 1e-14 * (1 + 0.03 * (k % 5)); T.beta[k] = num(has.beta, 200, 1e-3); T.back[k] = 1; G.g[p.base] = 0.1; this._diode(p.body, 1e-30, 10 * VT, 1, num(has.vmax, 45, 1), 1); break;
      case 'NMOS': case 'PMOS':
        F.sign[k] = p.type === 'NMOS' ? 1 : -1; F.vt[k] = Math.abs(num(has.vt, 2)) + 1e-3 * (k % 5); F.k[k] = Math.abs(num(has.k, 0.3)); F.lambda[k] = num(has.lambda, 0, 0); this._diode(p.body, 1e-12, VT, 0.02, num(has.vmax, 60, 1), 1); break;
      case 'OPAMP': O.hi[k] = Math.max(num(has.hi, 12), num(has.lo, -12)); O.lo[k] = Math.min(num(has.hi, 12), num(has.lo, -12)); O.top[k] = num(has.amax, 0.04, 1e-6); O.off[k] = 1e-6 * (1 + k % 3); if (fresh) this.y[this.sO + k] = Math.min(O.hi[k], Math.max(O.lo[k], 0)); break;
      case 'REG': Q.volt[k] = Math.abs(num(has.volt, 5)); Q.drop[k] = num(has.drop, 2, 0); Q.top[k] = num(has.amax, 1.5, 1e-6); G.g[p.bleed] = 1e-4; break;
    }
  }
  _diode(k, is, nvt, rs, bv, rz) {
    const D = this.D; D.is[k] = is; D.nvt[k] = nvt; D.rs[k] = rs; D.bv[k] = bv; D.rz[k] = rz; D.ln[k] = Math.log(is * rs / nvt);
    D.knee[k] = nvt * Math.log(1e-3 / is + 1) + 1e-3 * rs; D.back[k] = bv > 0 ? -bv : -Infinity;
  }
  _give(p, volt) { if (p.ideal) this.V.e[p.slot] = volt; else this.G.j[p.slot] = -this.G.g[p.slot] * volt; }

  // Looks at the wiring, once per change
  _islands() {
    const { up, G, V, L, M, Q, O, leak, nodes, size, list } = this, ground = nodes, at = n => n === size || n < 0 ? ground : n;
    const find = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }, join = (a, b) => { up[find(at(a))] = find(at(b)); }, apart = () => { for (let k = 0; k <= nodes; k++) up[k] = k; };

    // A current source needs a way back through other parts. Without one it is switched off and reported.
    apart(); this.loose = null;
    for (const p of list) if (p.type !== 'I' && (p.type !== 'SW' || G.g[p.slot] > 0)) {
      const way = p.type === 'OPAMP' ? [p.at[2], -1] : p.type === 'PIN' ? [p.at[0], -1] : /MOS$/.test(p.type) ? [p.at[0], p.at[2]] : p.at;      // no current at a gate and at the inputs of an op-amp
      for (const n of way) join(way[0], n);
    }
    for (const p of list) if (p.type === 'I') { const i = num(p.has.ampere, 0), open = i !== 0 && find(at(p.at[0])) !== find(at(p.at[1])); G.j[p.slot] = open ? 0 : i; if (open) this.loose ??= p; }

    // Groups of nodes that no wire, resistor or coil joins with ground are held by a very large resistor
    apart();
    for (let k = 0; k < G.n; k++) if (G.g[k] > 0) join(G.at[2 * k], G.at[2 * k + 1]);
    for (const { n, at: t } of [V, L, M]) for (let k = 0; k < n; k++) join(t[2 * k], t[2 * k + 1]);
    for (let k = 0; k < Q.n; k++) join(Q.at[3 * k], Q.at[3 * k + 1]);
    for (let k = 0; k < O.n; k++) join(O.at[3 * k + 2], size);
    leak.fill(0);
    const hold = (n, g) => { if (n < nodes && find(n) !== find(ground)) { leak[n] = g; up[find(n)] = find(ground); } };
    for (const p of list) if (p.type === 'V') { const n = p.at[1]; if (n >= 0) hold(n, 1e-9); }   // minus of the battery becomes 0 V
    for (let k = 0; k < nodes; k++) hold(k, 1e-11);
    this.dirty = true;
  }

  // ---- For the page ------------------------------------------------------------------------------------------
  set(id, values) {
    const p = this.parts.get(id); if (!p || !values) return this;
    let changed = false;
    for (const key of Object.keys(values)) if (key !== 'id' && key !== 'type' && key !== 'n' && !Object.is(p.has[key], values[key])) { p.has[key] = values[key]; changed = true; }
    const start = p.type === 'C' ? 'v0' : p.type === 'L' || p.type === 'MOTOR' ? 'i0' : '', y = this.y;
    if (start && start in values) { y[p.type === 'C' ? p.slot : (p.type === 'L' ? this.sL : this.sM) + p.slot] = num(values[start], 0); changed = true; }
    if (!changed || !PINS[p.type]) return this;
    if (p.type === 'V' && 'ohm' in values) { this._build(); this.y.set(y); return this; }   // an ideal source is another set of equations
    this._load(p); if (p.type === 'SW' || p.type === 'I') this._islands();
    this.dirty = this.event = true; this.tired = 0;
    return this;
  }
  adopt(old) {
    if (!(old instanceof Circuit)) return this;
    for (const p of this.list) {
      const q = old.parts.get(p.id), take = (to, from) => { this.y[to + p.slot] = old.y[from + q.slot]; }; if (!q || q.type !== p.type) continue;
      if (p.type === 'C') take(0, 0); else if (p.type === 'L') take(this.sL, old.sL); else if (p.type === 'MOTOR') { take(this.sM, old.sM); take(this.sW, old.sW); } else if (p.type === 'OPAMP') take(this.sO, old.sO);
    }
    this.time = old.time; this.event = true; return this;
  }

  v(node) { const k = this.names.get(String(node)); return k >= 0 ? this.x[k] : 0; }
  _pin(p, k) { const n = p.at[k]; return n >= 0 ? this.x[n] : 0; }
  volt(id) {
    const p = this.parts.get(id); if (!p || !PINS[p.type]) return 0;
    return p.type === 'OPAMP' ? this._pin(p, 2) : p.type === 'REG' ? this._pin(p, 2) - this._pin(p, 1) : PINS[p.type] === 1 ? this._pin(p, 0) : this._pin(p, 0) - this._pin(p, PINS[p.type] - 1);
  }
  i(id) { const p = this.parts.get(id); return !p ? 0 : p.type === 'OPAMP' ? -this.into(id, 2) : p.type === 'REG' ? this.into(id, 0) - this.w[7] : this.into(id, 0); }
  into(id, k = 0) {
    const p = this.parts.get(id), { w, x, y, G } = this; if (!p || !(k >= 0 && k < PINS[p.type])) return 0;
    const v = j => this._pin(p, j), line = (j, u) => G.g[j] * u + G.j[j];
    switch (p.type) {
      case 'NPN': case 'PNP': { const s = this.T.sign[p.slot], b = x[this.T.at[3 * p.slot + 1]]; bipolar(this.T, p.slot, s * (b - v(2)), s * (b - v(0)), w); const ic = s * w[0], ib = s * w[1]; diode(this.D, p.body, s * (v(2) - v(0)), w); const by = s * w[0]; return k === 0 ? ic - by : k === 1 ? ib : by - ic - ib; }
      case 'NMOS': case 'PMOS': { if (k === 1) return 0; const s = this.F.sign[p.slot]; fieldEffect(this.F, p.slot, s * (v(1) - v(2)), s * (v(0) - v(2)), w); const i = s * w[0]; diode(this.D, p.body, s * (v(2) - v(0)), w); return (i - s * w[0]) * (k ? -1 : 1); }
      case 'OPAMP': { if (k < 2) return 0; driver(y[this.sO + p.slot] - v(2), AMP_OHM, this.O.top[p.slot], w); return -w[0]; }
      case 'REG': { this._regulate(p.slot, v(0) - v(1), v(2) - v(1), NaN, NaN); const through = w[0], own = w[3], bleed = line(p.bleed, v(2) - v(1)); w[7] = own; return k === 0 ? through + own : k === 1 ? -own - bleed : bleed - through; }
    }
    const u = this.volt(id), i = p.type === 'V' && p.ideal ? x[this.nodes + p.slot] : p.type === 'C' ? this.C.farad[p.slot] * this.s0[p.slot] : p.type === 'L' ? y[this.sL + p.slot] : p.type === 'MOTOR' ? y[this.sM + p.slot]
      : p.type === 'D' || p.type === 'LED' ? (diode(this.D, p.slot, u, w), w[0]) : line(p.slot, u);
    return k ? -i : i;
  }
  watt(id) { const p = this.parts.get(id); let s = 0; if (p) for (let k = 0; k < (PINS[p.type] ?? 0); k++) s += this._pin(p, k) * this.into(id, k); return s; }
  speed(id) { const p = this.parts.get(id); return p?.type === 'MOTOR' ? this.y[this.sW + p.slot] : 0; }

  // ---- Time --------------------------------------------------------------------------------------------------
  step(dt) {
    const { out } = this, start = this.time; out.ok = true; out.message = ''; out.part = null; out.coarse = false; out.time = start;
    if (this.wrong) return this._bad(`The simulator does not know the part type "${this.wrong.type}".`, this.wrong);
    if (!(dt > 0 && dt < 1e9)) return out;
    let done = 0, limit = this.rounds + this.budget; this.rough = this.tired > 0; if (this.rough) this.tired--;
    while (done < dt) {
      let end = dt;                                              // a piece ends where a square wave jumps
      if (this.squares.length) { const e = this._edges(start + done, dt); if (!this.rough && e < (dt - done) * 0.999999) end = done + e; }
      while (done < end) {
        if (this.event) { this.event = false; this.blind = 2; if (this.sN || this.touchy) this.h = Math.min(this.h, dt / 64, this.touchy ? 1e-8 : Infinity); }
        const left = end - done, h = this.h >= left ? left : this.h > left / 2 ? left / 2 : this.h, error = this._try(start + done, h, this.blind > 0 || this.rough);
        this.subs++; if (this.rounds > limit && !this.rough) { this.rough = true; this.tired = 30; limit += this.budget; }
        if (error < 0 || error > 1) {                            // not good enough: once more with a shorter step
          this.x.set(this.good); this.O.last.fill(0);
          if (h < 1e-14 || this.rounds > limit) { this.time = start + done; this.h = dt / 64; this.event = true; return this._bad('The circuit does not come to rest: the simulator finds no voltages that fit. Check the connections.'); }
          this.h = error < 0 ? h / 8 : h * Math.max(0.1, 0.9 / Math.cbrt(error)); this.calm = error < 0 ? 4 : 1; continue;
        }
        this.good.set(this.x); this.y.set(this.z); this.s0.set(this.k2); done = h === left ? end : done + h;
        const grow = error > 1e-3 ? Math.min(8, 0.9 / Math.cbrt(error)) : 8; if (this.calm > 0) this.calm--;
        this.h = this.blind > 1 ? h : Math.min(4 * dt, h * (this.calm > 0 ? Math.min(2, grow) : grow > 1 && grow < 1.3 ? 1 : grow)); if (this.rough) this.h = Math.max(this.h, dt / 16); if (this.blind > 0) this.blind--;
      }
      if (end < dt) this.event = true;
    }
    this.time = out.time = start + dt; out.coarse = this.rough;
    return this._check();
  }
  _bad(message, p = null) { const { out } = this; out.ok = false; out.time = this.time; out.message = message; out.part = p?.id ?? null; return out; }

  // One step of length h from time t. → largest error in units of what is allowed, -1 = no solution found
  _try(t, h, simple) {
    const { y, z, hist, k1, k2, s0, near, share, states, sN } = this;
    hist.set(y);
    if (simple) {                                                // backward Euler: needs no past, damps everything
      if (!this._stage(t + h, h)) return -1;
      for (let k = 0; k < states; k++) k2[k] = (z[k] - y[k]) / h;
      return 0;
    }
    const H = STAGE * h; if (!this._stage(t + H, H)) return -1;
    for (let k = 0; k < states; k++) { const s = k1[k] = (z[k] - y[k]) / H; hist[k] = y[k] + (h - H) * s; }
    if (!this._stage(t + h, H)) return -1;
    let worst = 0;
    for (let k = 0; k < states; k++) k2[k] = (z[k] - hist[k]) / H;
    for (let k = 0; k < sN; k++) {                               // third derivative from the slopes at 0, H and h
      const e = 0.138 * h * Math.abs((k2[k] - k1[k]) / (1 - STAGE) - (k1[k] - s0[k]) / STAGE) / (near[k] + share[k] * Math.max(Math.abs(y[k]), Math.abs(z[k])));
      if (e > worst) worst = e;
    }
    return worst;
  }

  // Level of all square waves just after t. → time until the next jump
  _edges(t, dt) {
    let next = Infinity; const e = 1e-7 * dt + 4e-16 * t;
    for (const p of this.squares) {
      const a = (t + e) * p.hz + p.phase, f = a - Math.floor(a), high = f < p.duty; if (high !== p.high) { p.high = high; this.event = true; } this._give(p, high ? p.off + p.amp : p.off - p.amp);
      if (p.duty > 0 && p.duty < 1 && p.hz > 0) next = Math.min(next, ((high ? p.duty : 1) - f) / p.hz + e);
    }
    return next;
  }

  // ---- One set of equations ----------------------------------------------------------------------------------
  // Everything straight goes into base, once per step length H
  _base(H) {
    const { base, G, V, C, L, nodes, diag, leak, stray, states, sN } = this; base.fill(0);
    for (let k = 0; k < G.n; k++) spread(base, G.pos, k, G.g[k]);
    for (let k = 0; k < V.n; k++) { const p = 4 * k; base[V.pos[p]] = 1; base[V.pos[p + 1]] = -1; base[V.pos[p + 2]] = -1; base[V.pos[p + 3]] = 1; }
    for (let k = 0; k < C.n; k++) spread(base, C.pos, k, C.g[k] = 1 / (H / C.farad[k] + C.ohm[k]));
    for (let k = 0; k < L.n; k++) { L.z[k] = L.henry[k] / H; spread(base, L.pos, k, L.g[k] = 1 / (L.ohm[k] + L.z[k])); }
    for (let k = 0; k < nodes; k++) base[diag[k]] += leak[k] + (states > sN ? stray[k] / H : 0);
    const s = H * AMP_SPEED; this.keep = 1 / (1 + s / AMP_GAIN); this.gain = s * this.keep;
    this.H = H; this.dirty = this.ready = false;
  }
  // Currents that do not depend on the voltages: sources and what coils and capacitors remember
  _known(t, H) {
    const { f, hist, G, V, C, L, waves, nodes, stray, sL, sN, states } = this; f.fill(0);
    for (let k = 0; k < waves.length; k++) {
      const p = waves[k], a = t * p.hz + p.phase, q = a - Math.floor(a);
      this._give(p, p.off + p.amp * (p.has.wave === 'triangle' ? (q < 0.25 ? 4 * q : q < 0.75 ? 2 - 4 * q : 4 * q - 4) : Math.sin(2 * Math.PI * q)));
    }
    for (let k = 0; k < G.n; k++) { const j = G.j[k]; f[G.at[2 * k]] -= j; f[G.at[2 * k + 1]] += j; }
    for (let k = 0; k < V.n; k++) f[nodes + k] = -V.e[k];
    for (let k = 0; k < C.n; k++) { const j = C.g[k] * hist[k]; f[C.at[2 * k]] += j; f[C.at[2 * k + 1]] -= j; }
    for (let k = 0; k < L.n; k++) { const j = L.g[k] * L.z[k] * hist[sL + k]; f[L.at[2 * k]] -= j; f[L.at[2 * k + 1]] += j; }
    if (states > sN) for (let k = 0; k < nodes; k++) f[k] += stray[k] / H * hist[sN + k];
  }

  _stage(t, H) {
    const { lu, x, d, r, f, base, size, nodes } = this;
    if (H !== this.H || this.dirty) this._base(H);
    this._known(t, H);
    if (!this.curved) {
      if (!this.ready) { lu.a.set(base); if (!lu.factor()) return false; this.ready = true; }
      lu.rest(base, x, f, r); lu.solve(r, d); this.rounds++;
      for (let k = 0; k < size; k++) { const s = d[k]; if (s - s !== 0) return false; x[k] += s; }                   // false: not a number
      this._collect(H); return true;
    }
    for (let round = 0; round < 40; round++) {
      lu.a.set(base); lu.rest(base, x, f, r); this.far = false; this.rounds++;
      const first = round === 0;
      if (this.D.n) this._diodes(first); if (this.T.n) this._bipolars(first); if (this.F.n) this._fets(first);
      if (this.O.n) this._amps(first); if (this.Q.n) this._regulators(first); if (this.M.n) this._motors(H);
      const sign = lu.factor(); if (!sign) return false;
      lu.solve(r, d);
      let moving = 0;
      for (let k = 0; k < size; k++) { const s = d[k]; if (s - s !== 0) return false; x[k] += s; if (k < nodes && Math.abs(s) > 1e-6 + 1e-6 * Math.abs(x[k])) moving++; }
      if (!moving && !this.far) {
        // A negative determinant means a point like a pencil standing on its tip. Shorter steps show where it falls.
        if (sign < 0 && !this.rough) return false;
        this._collect(H); return true;
      }
    }
    return false;
  }

  // The state of everything with a memory at the end of a stage
  _collect(H) {
    const { x, z, w, hist, C, L, M, O, sL, sM, sW, sO, sN, states } = this;
    for (let k = 0; k < C.n; k++) { const v = x[C.at[2 * k]] - x[C.at[2 * k + 1]]; z[k] = v - C.ohm[k] * C.g[k] * (v - hist[k]); }
    for (let k = 0; k < L.n; k++) z[sL + k] = L.g[k] * (x[L.at[2 * k]] - x[L.at[2 * k + 1]] + L.z[k] * hist[sL + k]);
    for (let k = 0; k < M.n; k++) { const v = x[M.at[2 * k]] - x[M.at[2 * k + 1]]; this._motor(k, v, H); z[sM + k] = w[0] * v + w[1]; z[sW + k] = w[2]; }
    for (let k = 0; k < O.n; k++) z[sO + k] = Math.min(O.hi[k], Math.max(O.lo[k], this.gain * (x[O.at[3 * k]] - x[O.at[3 * k + 1]] + O.off[k]) + this.keep * hist[sO + k]));
    if (states > sN) for (let k = sN; k < states; k++) z[k] = x[k - sN];
  }

  // Every curved part is replaced by a straight line at its present voltage u. Where the line of the last round would
  // lead too far away, u stops earlier and one more round is needed (far).
  _diodes(first) {
    const { D, x, r, w, lu } = this, a = lu.a;
    for (let k = 0; k < D.n; k++) {
      const p = D.at[2 * k], m = D.at[2 * k + 1], v = x[p] - x[m]; let u = v;
      if (!first) { if (v > D.knee[k] && D.last[k] < D.knee[k]) { u = D.knee[k]; this.far = true; } else if (v < D.back[k] && D.last[k] > D.back[k]) { u = D.back[k]; this.far = true; } }
      D.last[k] = u; diode(D, k, u, w);
      const g = w[1], i = w[0] + g * (v - u); r[p] -= i; r[m] += i; spread(a, D.pos, k, g);
    }
  }
  _bipolars(first) {
    const { T, x, r, w, lu } = this, a = lu.a, pos = T.pos;
    for (let k = 0; k < T.n; k++) {
      const c = T.at[3 * k], b = T.at[3 * k + 1], e = T.at[3 * k + 2], s = T.sign[k], v1 = s * (x[b] - x[e]), v2 = s * (x[b] - x[c]); let u = v1, v = v2;
      if (!first) {
        const p = T.u[k], q = T.v[k];
        if (u > KNEE && u > p + 0.05) { u = p < KNEE ? KNEE : p + VT * Math.log(1 + (u - p) / VT); this.far = true; }
        if (v > KNEE && v > q + 0.05) { v = q < KNEE ? KNEE : q + VT * Math.log(1 + (v - q) / VT); this.far = true; }
      }
      T.u[k] = u; T.v[k] = v; bipolar(T, k, u, v, w);
      const cu = w[2], cv = w[3], bu = w[4], bv = w[5], ic = s * (w[0] + cu * (v1 - u) + cv * (v2 - v)), ib = s * (w[1] + bu * (v1 - u) + bv * (v2 - v)), o = 9 * k;
      r[c] -= ic; r[b] -= ib; r[e] += ic + ib;
      a[pos[o]] -= cv; a[pos[o + 1]] += cu + cv; a[pos[o + 2]] -= cu;
      a[pos[o + 3]] -= bv; a[pos[o + 4]] += bu + bv; a[pos[o + 5]] -= bu;
      a[pos[o + 6]] += cv + bv; a[pos[o + 7]] -= cu + cv + bu + bv; a[pos[o + 8]] += cu + bu;
    }
  }
  _fets(first) {
    const { F, x, r, w, lu } = this, a = lu.a, pos = F.pos;
    for (let k = 0; k < F.n; k++) {
      const d = F.at[3 * k], g = F.at[3 * k + 1], q = F.at[3 * k + 2], s = F.sign[k], v1 = s * (x[g] - x[q]), v2 = s * (x[d] - x[q]); let u = v1, v = v2;
      if (!first) {
        const p = F.u[k], m = 1 + Math.abs(p - F.vt[k]), o = F.v[k], l = 2 + 2 * Math.abs(o);
        if (u > p + m) { u = p + m; this.far = true; } else if (u < p - m) { u = p - m; this.far = true; }
        if (v > o + l) { v = o + l; this.far = true; } else if (v < o - l) { v = o - l; this.far = true; }
      }
      F.u[k] = u; F.v[k] = v; fieldEffect(F, k, u, v, w);
      const gm = w[1], gd = w[2], i = s * (w[0] + gm * (v1 - u) + gd * (v2 - v)), o = 9 * k; r[d] -= i; r[q] += i;
      a[pos[o]] += gd; a[pos[o + 1]] += gm; a[pos[o + 2]] -= gm + gd; a[pos[o + 6]] -= gd; a[pos[o + 7]] -= gm; a[pos[o + 8]] += gm + gd;
    }
  }
  _amps(first) {
    const { O, x, r, w, lu, hist, sO, gain, keep } = this, a = lu.a, pos = O.pos;
    for (let k = 0; k < O.n; k++) {
      const p = O.at[3 * k], m = O.at[3 * k + 1], o = O.at[3 * k + 2], y = gain * (x[p] - x[m] + O.off[k]) + keep * hist[sO + k]; let zone = y > O.hi[k] ? 1 : y < O.lo[k] ? -1 : 0, stop = false;
      if (!first && zone * O.zone[k] < 0) { zone = 0; stop = true; }                       // from one end to the other only through the middle
      const e = (zone > 0 ? O.hi[k] : zone < 0 ? O.lo[k] : y) - x[o]; let u = e;
      if (first) { u = O.last[k]; if (Math.abs(e - u) > 1e-6) this.far = true; }           // its memory has just moved on, so e is not to be trusted yet
      if (stop || (!first && e * O.last[k] < 0 && Math.abs(e) > AMP_OHM * O.top[k])) { u = 0; this.far = true; }
      O.zone[k] = zone; O.last[k] = u; driver(u, AMP_OHM, O.top[k], w);
      const s = w[1], g = zone ? 0 : s * gain, q = 9 * k + 6; r[o] += w[0] + s * (e - u); a[pos[q]] -= g; a[pos[q + 1]] += g; a[pos[q + 2]] += s;
    }
  }
  // u = input minus ground, v = output minus ground. w[0] current in → out, w[1] w[2] its slopes for u and v, w[3] own current of the part, w[4] slope
  _regulate(k, u, v, last, seen) {
    const { Q, w } = this, r = 0.02; wanted(Q.volt[k], Q.drop[k], u, w);
    const e = w[0] - v, dx = w[1]; let at = e, off; if (last * e < 0 && Math.abs(e) > 1e-4) { at = 0; this.far = true; } Q.last[k] = at;
    driver(Math.max(0, at), r, Q.top[k], w);                     // it can deliver current, but not take any
    const s = at >= 0 ? w[1] : 0; off = w[0] + s * (e - at); w[0] = off; w[1] = s * dx; w[2] = -s;
    const c = seen * u < 0 ? 0 : u, h = 1 / Math.sqrt(1 + c * c); if (c !== u) this.far = true; Q.seen[k] = c;       // with an open input u would jump to and fro, further each time
    w[4] = 0.005 * h * h * h; w[3] = 0.005 * c * h + w[4] * (u - c);
  }
  _regulators(first) {
    const { Q, x, r, w, lu } = this, a = lu.a, pos = Q.pos;
    for (let k = 0; k < Q.n; k++) {
      const p = Q.at[3 * k], g = Q.at[3 * k + 1], o = Q.at[3 * k + 2]; this._regulate(k, x[p] - x[g], x[o] - x[g], first ? 0 : Q.last[k], first ? 0 : Q.seen[k]);
      const i = w[0], su = w[1], sv = w[2], own = w[3], h = w[4], q = 9 * k; r[p] -= i + own; r[g] += own; r[o] += i;
      a[pos[q]] += su + h; a[pos[q + 1]] -= su + sv + h; a[pos[q + 2]] += sv;
      a[pos[q + 3]] -= h; a[pos[q + 4]] += h;
      a[pos[q + 6]] -= su; a[pos[q + 7]] += su + sv; a[pos[q + 8]] -= sv;
    }
  }
  // Coil, back voltage, inertia and friction of a motor together are again a straight line: i = w[0]·v + w[1], w[2] = speed.
  _motor(k, v, H) {
    const { M, w, hist, sM, sW } = this, ke = M.ke[k], a = M.ohm[k] + M.henry[k] / H, b = M.mass[k] / H + M.drag[k], e = M.henry[k] / H * hist[sM + k], m = M.mass[k] / H * hist[sW + k], push = ke * (v + e) / a + m;
    if (Math.abs(push) <= M.load[k]) { w[0] = 1 / a; w[1] = e / a; w[2] = 0; return; }     // the brake is stronger
    const n = push > 0 ? m - M.load[k] : m + M.load[k], g = 1 / (a + ke * ke / b); w[0] = g; w[1] = g * (e - ke * n / b); w[2] = (ke * (g * v + w[1]) + n) / b;
  }
  _motors(H) {
    const { M, x, r, w, lu } = this;
    for (let k = 0; k < M.n; k++) { const p = M.at[2 * k], m = M.at[2 * k + 1], v = x[p] - x[m]; this._motor(k, v, H); const i = w[0] * v + w[1]; r[p] -= i; r[m] += i; spread(lu.a, M.pos, k, w[0]); }
  }

  // Finds what a beginner did wrong
  _check() {
    const { out, C, s0 } = this; if (this.loose) return this._bad(NO_WAY, this.loose);
    let rush = 0; for (let k = 0; k < C.n; k++) rush += Math.abs(C.farad[k] * s0[k]);
    let worst = null, most = TOO_MUCH;
    for (const p of this.list) {
      if (p.type === 'V') { const i = Math.abs(this.into(p.id, 0)); if (i > most && rush < i / 2) { most = i; worst = p; } }
      if (p.type === 'I' && Math.abs(this.volt(p.id)) > 1e5) return this._bad(NO_WAY, p);
    }
    if (!worst) return out;
    const others = this.list.some(p => p !== worst && p.type === 'V' && Math.abs(this.into(p.id, 0)) > most / 3);
    return this._bad(worst.at[0] === worst.at[1] ? 'Short circuit: a wire joins plus and minus of the same source. Take this wire away.'
      : others ? 'Two sources with different voltages are joined directly and fight each other. Take one of them away or put a resistor in between.'
        : 'Short circuit: the current runs from plus to minus and almost nothing limits it. Put a resistor or a lamp in between.', worst);
  }
}
