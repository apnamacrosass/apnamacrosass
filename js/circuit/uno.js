// The pins of the Arduino as electric parts: what the program writes becomes voltage, what it reads is measured.
import { PORTS, portOf } from './parts.js';

const SLOW = 510 * 64 / 16e6, FAST = 256 * 64 / 16e6;       // one PWM wave: 490 Hz, on the pins 5 and 6 977 Hz
const noise = (t, pin, every) => { const x = Math.sin((Math.floor(t / every) + 1) * 12.9898 + pin * 78.233) * 43758.5453; return x - Math.floor(x); };

export class Uno {
  constructor(sim, part) {
    Object.assign(this, { sim, part, mode: new Array(20).fill('INPUT'), level: new Uint8Array(20), seen: new Uint8Array(20), waves: new Map(), servo: new Map(), next: Infinity, wrote: false, high: 0, share: 0, lcd: null, oled: null, matrix: [], sent: 0, used: new Set(), loose: new Set() });
    const later = fn => (pin, ...more) => { this.used.add(pin); sim.sync(0); fn(pin, ...more); this.wrote = true; };
    this.hw = {
      pinMode: later((p, how) => { this.mode[p] = how; this.waves.delete(p); if (how !== 'OUTPUT') this.level[p] = 0; this.put(p); }),
      digitalWrite: (p, v) => { if (this.level[p] === v && !this.waves.has(p)) return; sim.sync(0); this.waves.delete(p); this.level[p] = v; this.put(p); this.wrote = true; },
      analogWrite: later((p, v) => { this.servo.delete(p); if (v <= 0 || v >= 255) { this.waves.delete(p); this.level[p] = v > 0 ? 1 : 0; this.put(p); } else p === 5 || p === 6 ? this.wave(p, FAST, (v + 1) / 256) : this.wave(p, SLOW, v / 255); }),
      tone: later((p, hz) => this.wave(p, 1 / hz, 0.5)), noTone: later(p => { this.waves.delete(p); this.level[p] = 0; this.put(p); }),
      servo: later((p, deg) => { this.servo.set(p, deg); this.wave(p, 0.02, (544 + 1856 * deg / 180) / 20000); }),
      digitalRead: p => this.read(p), analogRead: p => { this.used.add(p); if (!sim.net.wired(part, `A${p - 14}`)) return Math.floor(250 + 300 * noise(sim.clock(), p, 0.05)); sim.sync(0); const k = sim.nodeOf(part, `A${p - 14}`); return sim.floating(k) && this.mode[p] !== 'INPUT_PULLUP' ? Math.floor(250 + 300 * noise(sim.time, p, 0.05)) : Math.min(1023, Math.max(0, Math.floor(sim.c.v(k) / 5 * 1024 + 1e-6))); },
      pulseIn: (p, want, most) => this.pulse(p, want, most / 1e6), serial: text => { this.sent = sim.time; sim.on.serial?.(text); },
      lcd: (lines, more) => { this.lcd = { lines, ...more }; }, oled: o => { this.oled = o; }, matrix: (n, rows) => { this.matrix[n] = rows; },
    };
  }
  drive(p) { return { mode: this.mode[p] === 'OUTPUT' ? 'out' : this.mode[p] === 'INPUT_PULLUP' ? 'pullup' : 'in', level: this.level[p], volt: 5 }; }
  put(p) { this.plan(); this.sim.put(`${this.part.id}:${PORTS[p][0]}`, this.drive(p)); }

  // ---- waves: PWM, tones and the pulses for a servo. The circuit gets a step that ends exactly at every edge ----
  wave(p, long, share) {
    const t = this.sim.time, old = this.waves.get(p); this.mode[p] = 'OUTPUT';
    if (old && old.long === long) { old.share = share; if (this.level[p]) old.next = Math.max(t, old.from + share * long); }
    else { this.waves.set(p, { long, share, from: t, next: t + share * long }); this.level[p] = 1; }
    this.put(p);
  }
  plan() { let n = Infinity; for (const w of this.waves.values()) n = Math.min(n, w.next); this.next = n; }
  flip(t) { for (const [p, w] of this.waves) if (w.next <= t + 1e-10) { if (this.level[p]) { this.level[p] = 0; w.from += w.long; w.next = w.from; } else { this.level[p] = 1; w.next = w.from + w.share * w.long; } this.sim.put(`${this.part.id}:${PORTS[p][0]}`, this.drive(p)); } this.plan(); }

  // ---- reading: above 3 V high, below 1.5 V low, in between it stays as it was; a loose pin picks up noise ----
  read(p) {
    const { sim, part } = this, name = PORTS[p][0]; this.used.add(p); if (!sim.net.wired(part, name)) return this.mode[p] === 'INPUT_PULLUP' ? 1 : noise(sim.clock(), p, 0.037) > 0.5 ? 1 : 0;
    sim.sync(this.wrote ? 0 : 1e-4); this.wrote = false; const k = sim.nodeOf(part, name); if (this.mode[p] === 'INPUT' && sim.floating(k)) { this.loose.add(p); return noise(sim.time, p, 0.037) > 0.5 ? 1 : 0; }
    const v = sim.c.v(k); return this.seen[p] = v > 3 ? 1 : v < 1.5 ? 0 : this.seen[p];
  }
  // Waits for the next pulse and measures it. The circuit runs ahead, the program follows.
  pulse(p, want, most) {
    const { sim } = this, at = sim.clock(), end = at + Math.min(most, 1), stop = performance.now() + 60; sim.sync(0); let from = -1, was = this.read(p) === want;
    while (sim.time < end && !sim.failed && performance.now() < stop) { sim.run(Math.min(end, sim.time + 2e-5)); const is = this.read(p) === want; if (is && !was) from = sim.time; if (!is && was && from >= 0) return Math.round((sim.time - from) * 1e6); was = is; }
    return 0;
  }
  // The program is told when the level of pin 2 or 3 changes
  watch(m) { for (const p of [2, 3]) { const now = this.read(p); this.was ??= []; if (this.was[p] !== undefined && this.was[p] !== now) m.interrupt(p); this.was[p] = now; } }

  // ---- what is connected where ----
  pinAt(node) { for (const [name, p] of PORTS) if (node && this.sim.net.wired(this.part, name) && this.sim.nodeOf(this.part, name) === node) return p; }
  i2c(q) { return q.node('sda') === this.sim.nodeOf(this.part, 'A4') && q.node('scl') === this.sim.nodeOf(this.part, 'A5'); }
  matrixAt(q) { const [data, clock, select] = this.sim.plug.matrix ?? []; const at = n => this.pinAt(q.node(n)); return data === undefined ? ['din', 'clk', 'cs'].every(n => at(n) !== undefined) : at('din') === data && at('clk') === clock && at('cs') === select; }
  light(p) { return p === 13 ? this.share : this.level[p]; }
}

// Numbers that the program gives to its libraries: which pins drive the LED matrix, which address the text display has
export function plugs(code) {
  const plain = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ' '), value = s => { s = s.trim(); if (/^(0x[\da-f]+|\d+)$/i.test(s)) return Number(s); if (/^A[0-5]$/.test(s)) return portOf(s); const m = /^[a-z_]\w*$/i.test(s) && new RegExp(`(?:#define\\s+${s}\\s+|\\b${s}\\s*=\\s*)(0x[\\da-f]+|\\d+|A[0-5])\\b`, 'i').exec(plain); return m ? value(m[1]) : undefined; };
  const args = name => { const m = new RegExp(`\\b${name}\\b[^;(]*\\(([^)]*)\\)`).exec(plain); return m?.[1].split(',').map(value); }, matrix = args('LedControl'), lcd = args('LiquidCrystal_I2C');
  return { matrix: matrix?.slice(0, 3).every(x => x !== undefined) ? matrix : null, lcd: lcd?.[0], parallel: /\bLiquidCrystal\s+\w+\s*\(/.test(plain), interrupts: /\battachInterrupt\b/.test(plain) };
}
