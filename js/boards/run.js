// Runs the program of a project on the wired circuit: pins become voltages, the circuit answers, and light, motor, servo and sound follow.
import { compile, machine } from '../arduino/index.js';
import { Circuit } from '../circuit/solver.js';
const PWM = 0.002, noise = (t, p) => { const x = Math.sin((Math.floor(t / 37) + 1) * 12.9898 + p * 78.233) * 43758.5453; return x - Math.floor(x); };
const ldrOhm = lux => Math.min(1e6, 15000 * (10 / lux) ** 0.7);                    // a common small light sensor: about 15 kΩ at 10 lux
export const MOTOR = { ohm: 20, henry: 0.002, ke: 0.01, load: 0.0002, mass: 1.2e-6 };     // a small 5 V motor: about 25 mA without load, 250 mA when it is held

export class Run {
  // world = { pressed, knob 0…1, lux, cm }: what the visitor does. say = { serial(text), stop(text, line) }
  constructor(code, setup, net, data, partOf, world, say = {}) {
    Object.assign(this, { s: setup, net, data, partOf, world, say, pin: new Map(), out: { led: 0, ledMax: 0, speed: 0, angle: null, sound: null, heard: false, cm: null, loose: null }, stale: true, ms: 0 }); const r = compile(code, { board: setup.chip }); if (!r.ok) { this.fault = `Line ${r.error.line}: ${r.error.text}`; return; }
    const at = p => this.pin.get(p) ?? this.pin.set(p, { mode: 'in', level: 0, share: null, hz: 0, servo: null, last: 0, edges: 0 }).get(p), change = (p, v) => { const q = at(p); for (const k in v) if (q[k] !== v[k]) { q[k] = v[k]; this.stale = true; } };
    const hw = { pinMode: (p, how) => change(p, { mode: how === 'OUTPUT' ? 'out' : how === 'INPUT_PULLUP' ? 'pullup' : 'in', share: null, hz: 0, level: how === 'OUTPUT' ? at(p).level : 0 }), digitalWrite: (p, v) => { if (at(p).level && !v) at(p).edges++; change(p, { level: v ? 1 : 0, share: null, hz: 0 }); }, analogWrite: (p, v) => change(p, { mode: 'out', share: v >= 255 ? 1 : Math.max(0, v / 255), hz: 0 }), tone: (p, hz) => change(p, { mode: 'out', share: 0.5, hz }), noTone: p => change(p, { level: 0, share: null, hz: 0 }), servo: (p, deg) => change(p, { mode: 'out', servo: deg, level: 0 }),
      digitalRead: p => this.digital(p), analogRead: p => this.analog(p), pulseIn: (p, want, most) => this.echo(p, want, most), serial: t => say.serial?.(t) }; this.m = machine(r.program, hw, { board: setup.chip }); this.build();
  }
  name(p) { return this.s.number(p); }
  root(ref) { return this.net.find(ref)[0]; }
  // the wiring as a list of electric parts; called again when the visitor changes a wire
  build() {
    const { net, s } = this, num = new Map([[net.root(':GND'), 0]]), n = r => num.get(r) ?? num.set(r, num.size).get(r), live = new Set([...net.wires.map(w => net.net(w.a)), ...[...net.parts.values()].flatMap(p => Object.values(p.legs).map(h => net.net(h)))]), list = [], was = new Set(); this.live = live; this.num = num;
    for (const [name, volt] of Object.entries(s.supply)) { const r = net.root(net.pinNode(name)); if (live.has(r) && r !== net.root(':GND') && !was.has(r)) { was.add(r); list.push({ id: `+${name}`, type: 'V', n: [n(r), 0], volt, ohm: 0.15 }); } }
    for (const name of new Set(net.pins.values())) { const use = this.data.pins[name]?.use ?? [], node = net.pinNode(name), r = net.root(node); if (name === (s.same[name] ?? name) && !(name in s.supply) && (use.includes('gpio') || use.includes('analog')) && live.has(r)) list.push({ id: node, type: 'PIN', n: [n(r)], mode: 'in', level: 0, volt: s.volt }); } this.pins = new Set(list.filter(e => e.type === 'PIN').map(e => e.id));
    for (const [key, p] of net.parts) { const L = Object.fromEntries(Object.entries(p.legs).map(([l, h]) => [l, n(net.net(h))])), add = (type, nodes, more, id = key) => list.push({ id, type, n: nodes, ...more }), w = this.world;
      if (p.kind === 'led') add('LED', [L.a, L.k], { colour: 'red' }); if (p.kind === 'resistor') add('R', [L[1], L[2]], { ohm: this.partOf(key).ohm }); if (p.kind === 'button') add('SW', [L.a1, L.b1], { closed: w.pressed }); if (p.kind === 'ldr') add('R', [L[1], L[2]], { ohm: ldrOhm(w.lux) }); if (p.kind === 'pot') { add('R', [L[1], L[2]], { ohm: 1 + 1e4 * w.knob }); add('R', [L[2], L[3]], { ohm: 1 + 1e4 * (1 - w.knob) }, `${key}~`); }
      if (p.kind === 'npn') add('NPN', [L.c, L.b, L.e], { beta: 160 }); if (p.kind === 'diode') add('D', [L.a, L.k], {}); if (p.kind === 'buzzer') add('R', [L[1], L[2]], { ohm: 1000 }); if (p.kind === 'motor') add('MOTOR', [L[1], L[2]], MOTOR); if (p.kind === 'servo') { add('R', [L.vcc, L.gnd], { ohm: 250 }); add('R', [L.sig, L.gnd], { ohm: 1e5 }, `${key}~`); } if (p.kind === 'sonar') { add('R', [L.vcc, L.gnd], { ohm: 330 }); add('PIN', [L.echo], { mode: 'in', level: 0, volt: 5 }, `${key}~`); } }
    const old = this.c; this.c = list.length ? new Circuit(list) : null; if (old && this.c) this.c.adopt?.(old); this.stale = true; this.key = kind => [...net.parts].find(([, p]) => p.kind === kind)?.[0];
  }
  touch() { // the visitor pressed, turned, darkened
    const w = this.world, set = (kind, f) => { const k = this.key(kind); if (k && this.c) f(k); }; set('button', k => this.c.set(k, { closed: w.pressed })); set('ldr', k => this.c.set(k, { ohm: ldrOhm(w.lux) })); set('pot', k => { this.c.set(k, { ohm: 1 + 1e4 * w.knob }); this.c.set(`${k}~`, { ohm: 1 + 1e4 * (1 - w.knob) }); }); this.stale = true;
  }
  drive(high) { for (const [p, q] of this.pin) { const id = this.net.pinNode(this.name(p) ?? ''); if (this.pins.has(id)) this.c.set(id, { mode: q.mode, level: q.share === null ? q.level : q.share > 0 && (high || q.share >= 1) ? 1 : 0 }); } }
  settle() { if (!this.stale || !this.c) return; this.drive(true); this.check(this.c.step(1e-4)); this.stale = false; }
  check(r) { if (r && !r.ok) { this.fault = r.message; this.say.stop?.(r.message); } }
  volt(root) { const k = this.num.get(root); return k === undefined ? 0 : k === 0 ? 0 : this.c.v(k); }

  // ---- what the program reads ----
  wired(p) { const id = this.net.pinNode(this.name(p) ?? ''); return this.c && this.live.has(this.net.root(id)) ? this.net.root(id) : null; }
  digital(p) { const q = this.pin.get(p), r = this.wired(p); if (r === null) { if (q?.mode === 'pullup') return 1; this.out.loose = this.name(p); return noise(this.m.time, p) > 0.5 ? 1 : 0; } this.settle(); const v = this.volt(r); if (q) q.last = v > this.s.high ? 1 : v < this.s.low ? 0 : q.last; return q?.last ?? 0; }
  analog(p) { const r = this.wired(p), { most, volt } = this.s; if (r === null) { this.out.loose = this.name(p); return Math.floor(most * (0.2 + 0.35 * noise(this.m.time, p))); } this.settle(); return Math.min(most, Math.max(0, Math.floor(this.volt(r) / volt * (most + 1) + 1e-6))); }
  // the distance sensor: a pulse on Trig, then Echo is high as long as the sound flies: 58.3 millionths of a second per centimetre, there and back
  echo(p, want, most) {
    const key = this.key('sonar'), r = this.wired(p), o = this.out; o.heard = false; if (!key || !r || !want || !this.powered(key)) return 0; const trig = this.net.find(`${key}.trig`)[0], from = [...this.pin].find(([q, v]) => v.edges && this.wired(q) === trig); if (!from) return 0; from[1].edges = 0;
    this.c.set(`${key}~`, { mode: 'out', level: 1 }); this.drive(true); this.check(this.c.step(1e-4)); const v = this.volt(r); this.c.set(`${key}~`, { mode: 'out', level: 0 }); this.stale = true; const time = Math.round(this.world.cm * 58.3); if (v < this.s.high || time > most || this.world.cm > 400) return 0; o.heard = true; o.cm = this.world.cm; return time;
  }
  powered(key) { this.settle(); return this.volt(this.root(`${key}.vcc`)) - this.volt(this.root(`${key}.gnd`)) > 4; }

  // ---- one picture of time: the program runs ahead, then the circuit follows in the on and off parts of the pulses ----
  frame(dt) {
    if (this.fault || !this.m) return this.out; const o = this.out, ms = Math.min(50, dt * 1000), r = this.m.run(ms); this.ms += ms; if (r?.error) { this.fault = `Line ${r.error.line}: ${r.error.text}`; this.say.stop?.(this.fault, r.error.line); return o; } if (!this.c) return o;
    const wave = [...this.pin].find(([p, q]) => q.share > 0 && q.share < 1 && this.wired(p) !== null)?.[1], share = wave ? wave.share : 1, motor = this.key('motor'), rounds = motor ? 4 : 1, led = this.key('led'), buz = this.key('buzzer'), long = Math.max(PWM, motor ? ms / 1000 / rounds : PWM); let light = 0, peak = 0, sound = 0;
    for (let i = 0; i < rounds; i++) for (const high of wave ? [true, false] : [true]) { this.drive(high); const part = wave ? (high ? share : 1 - share) : 1; for (const k of motor ? [0.2, 0.8] : [1]) this.check(this.c.step(long * part * k)); if (led) { const a = Math.max(0, this.c.i(led)); light += a * part / rounds; peak = Math.max(peak, a); } if (buz && high) sound = Math.abs(this.c.volt(buz)); }
    this.stale = true; o.led = light; o.ledMax = peak; o.speed = motor ? this.c.speed(motor) : 0; const tone = [...this.pin].find(([p, q]) => q.hz > 0 && this.wired(p) !== null)?.[1]; o.sound = tone && buz && sound > 1.2 ? { hz: tone.hz, loud: Math.min(1, sound / 5) } : null;
    const servo = this.key('servo'); if (servo) { const sig = this.net.find(`${servo}.sig`)[0], q = [...this.pin].find(([p, v]) => v.servo !== null && this.wired(p) === sig)?.[1]; if (q && this.powered(servo)) o.angle = q.servo; } return o;
  }
}
