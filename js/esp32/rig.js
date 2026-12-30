// Runs a sketch together with the small world around it: the program really runs in js/arduino, the world gives it
// levels, light and temperature, and this file writes down what the pins do. No page in here, so tests need no browser.
import { compile, machine } from '../arduino/index.js';

const SLICE = 8;           // milliseconds of board time between two looks at the world
// Deep sleep: the interpreter does not know it, so the two functions are added below the sketch and the rig does the sleeping.
const SLEEP = '\nunsigned long long rigWake = 0; bool rigSleep = false;\nvoid esp_sleep_enable_timer_wakeup(unsigned long long us) { rigWake = us; }\nvoid esp_deep_sleep_start() { rigSleep = true; ESP.restart(); }\n';

export class Rig {
  constructor(project) { this.p = project; this.world = structuredClone(project.world ?? {}); this.when = {}; this.touched = new Set(); this.load(project.code); this.reset(); }
  // new sketch text. Returns { ok, error, warnings }, like compile()
  load(source) { this.source = source; this.sleepy = /esp_deep_sleep_start\s*\(/.test(source); const lines = source.split('\n').length, r = compile(this.kept(source), { board: 'esp32' }); if (!r.ok && r.error.line > lines) r.error.line = lines; this.built = r; return r; }
  // RTC_DATA_ATTR variables stay alive in deep sleep: their last value becomes the start value of the next run
  kept(source, vars = null) { if (!this.sleepy && !/esp_deep_sleep_start\s*\(/.test(source)) return source; if (vars) source = source.replace(/(RTC_DATA_ATTR\s+[\w ]+?\s+(\w+)\s*=\s*)([^;]+);/g, (all, a, name, b) => { const v = vars.find(x => x.name === name); return v ? `${a}${v.value};` : all; }); return source + SLEEP; }
  reset() {
    this.io = { level: Array(40).fill(0), pwm: Array(40).fill(null), mode: Array(40).fill(''), hz: Array(40).fill(0), deg: {}, leds: {}, pixels: null, page: null, wifi: null, mqtt: [], sent: 0 };
    this.time = 0; this.serial = ''; this.fresh = ''; this.error = null; this.log = Array.from({ length: 40 }, () => []); this.beeps = []; this.boots = 0; this.asleep = 0; this.mem = {}; this.when = {}; this.m = null; this.off = false; this.running = false; this.rest = 0; this.touched.clear(); this.p.start?.(this.world, this);
  }
  start() { this.reset(); if (!this.built.ok) return false; this.boot(this.built.program); this.running = true; return true; }
  boot(program) { this.boots++; this.birth = this.time; this.m = machine(program, this.hardware(), { steps: 400000 }); }
  // current away or EN pressed: everything stops. Current back: the program begins again.
  power(on) { this.off = !on; this.asleep = 0; const { io } = this; io.level.fill(0); io.pwm.fill(null); io.hz.fill(0); if (!on) this.m = null; else if (this.running) this.boot(this.built.program); }
  // how strong a pin is driven, 0 to 1
  out(pin) { const { io } = this; return io.hz[pin] ? 0.5 : io.pwm[pin] !== null ? io.pwm[pin] / 255 : io.level[pin]; }
  read(pin) { const r = this.p.read?.[pin]; return typeof r === 'function' ? r(this.world, this) : r; }
  hardware() {
    const { io, p, log } = this, note = (pin, v) => { const l = log[pin], old = l.length ? l.at(-1)[1] : 0; if (v === old) return; l.push([this.now(), v]); if (l.length > 400) l.shift(); };
    const beep = (pin, hz) => { if (io.hz[pin] === hz) return; io.hz[pin] = hz; this.beeps.push([this.now(), hz, pin]); if (this.beeps.length > 300) this.beeps.shift(); };
    return {
      pinMode: (pin, mode) => { io.mode[pin] = mode; }, digitalWrite: (pin, v) => { io.pwm[pin] = null; io.level[pin] = v; note(pin, v); if (pin === p.beeper) beep(pin, v ? 2700 : 0); }, analogWrite: (pin, v) => { io.pwm[pin] = v; note(pin, Math.round(v)); },
      digitalRead: pin => { const v = this.read(pin); return v === undefined ? undefined : v ? 1 : 0; }, analogRead: pin => Math.round(Math.min(4095, Math.max(0, this.read(pin) ?? 0))), touchRead: pin => this.read(pin) ?? 75,
      tone: beep, noTone: pin => beep(pin, 0), // a project names its active buzzer as `beeper`: that one sounds as soon as its pin is HIGH
      pulseIn: () => p.echo?.(this.world, this) ?? 0, serial: text => { this.serial = (this.serial + text).slice(-6000); this.fresh = (this.fresh + text).slice(-6000); }, servo: (pin, deg) => { io.deg[pin] = deg; }, leds: (pin, list) => { io.leds[pin] = list; }, oled: ({ pixels }) => { io.pixels = pixels.slice(); },
      dht: () => p.dht?.(this.world, this) ?? { t: 20, h: 50 }, wifi: w => { io.wifi = w; }, page: (html, info) => { io.page = { html, ...info }; }, mqtt: (topic, text) => { io.mqtt.push({ t: this.time, topic, text }); io.sent++; if (io.mqtt.length > 200) io.mqtt.shift(); },
    };
  }
  now() { return this.birth + (this.m?.time ?? 0); }
  // something around the board changed: open the door, make it dark. Interrupt pins notice it at once.
  set(id, value) {
    if (this.world[id] === value) return; const pins = Object.keys(this.p.read ?? {}), before = pins.map(p => this.read(+p) ? 1 : 0); this.world[id] = value; this.when[id] = this.time; this.touched.add(id); this.p.changed?.(this.world, id, this);
    if (this.running && this.m && !this.asleep) pins.forEach((p, i) => { if ((this.read(+p) ? 1 : 0) !== before[i]) this.m.interrupt(+p); });
  }
  run(ms) {
    let left = ms; while (left > 1e-6 && this.running) {
      const step = Math.min(left, SLICE); left -= step;
      if (this.off) { this.time += step; this.p.tick?.(this.world, this, step / 1000); continue; }
      if (this.asleep) { this.asleep -= step; if (this.asleep <= 0) { this.asleep = 0; const vars = this.last; const next = compile(this.kept(this.source, vars), { board: 'esp32' }); this.boot(next.program); } }
      else { this.m.run(step); if (this.m.error) this.stopped(); }
      this.time += step; this.p.tick?.(this.world, this, step / 1000);
    }
  }
  // Line by line: shows each line for a moment. A program that waits in delay() waits at its normal speed.
  crawl(ms, show = 380) {
    const { m } = this; if (!m || this.off || this.asleep) return this.run(ms); this.rest -= ms; if (this.rest > 0) return;
    const line = m.line, begin = m.time; let steps = m.steps; m.run(0.0005);
    if (m.steps === steps) while (m.time - begin < ms && m.steps === steps && !m.error) m.run(0.004);
    else { for (let i = 0; i < 4000 && m.line === line && m.steps !== steps && !m.error; i++) { steps = m.steps; m.run(0.0005); } this.rest = show; }
    const gone = m.time - begin; if (m.error) this.stopped(); this.time += gone; this.p.tick?.(this.world, this, gone / 1000);
  }
  stopped() {
    const vars = this.m.vars(), sleep = vars.find(v => v.name === 'rigSleep'); if (sleep && String(sleep.value) !== 'false' && String(sleep.value) !== '0') { this.last = vars; const us = Number(vars.find(v => v.name === 'rigWake').value); this.asleep = us > 0 ? us / 1000 : Infinity; this.naps = (this.naps ?? 0) + 1; this.io.level.fill(0); this.io.pwm.fill(null); this.io.hz.fill(0); return; }
    this.error = this.m.error; this.running = false; this.io.hz.fill(0);
  }
  stop() { this.running = false; this.io.hz.fill(0); }

  // ---- questions for the tasks and the tests ----
  heard() { return this.beeps.some(b => b[1] > 0); }
  sounds() { return this.io.hz.some(hz => hz > 0); }
  // milliseconds between the last two moments a pin went up
  period(pin) { const up = this.log[pin].filter(e => e[1]).map(e => e[0]); return up.length > 2 ? up.at(-1) - up.at(-2) : null; }
  rises(pin) { return this.log[pin].filter(e => e[1]).length; }
  since(id) { return id in this.when ? this.time - this.when[id] : null; }
}
