// The virtual board: memory, clock, pins, serial port, interrupts. It runs the linked program piece by piece.
// Time only moves forward by the work the program does (a small price per instruction) and by delay().
import { toBytes, fromBytes } from './lex.js';
import { link, Stop } from './link.js';

const WAIT = Symbol('wait');
const MODES = [{ 0: 'INPUT', 1: 'OUTPUT', 2: 'INPUT_PULLUP' }, { 1: 'INPUT', 2: 'OUTPUT', 3: 'OUTPUT', 5: 'INPUT_PULLUP', 9: 'INPUT_PULLDOWN' }];
const ADC = new Set([0, 2, 4, 12, 13, 14, 15, 25, 26, 27, 32, 33, 34, 35, 36, 37, 38, 39]);

export function machine(program, hardware = {}, options = {}) {
  const hw = hardware ?? {}, avr = program.board !== 'esp32', room = program.room, most = options.steps ?? 1000000;
  const buffer = new ArrayBuffer(room.size), U8 = new Uint8Array(buffer), C = new Float64Array(2);
  // m is what the library functions see
  const m = { D: new DataView(buffer), U8, I8: new Int8Array(buffer), S: new Map(), O: new Map(), C, room, avr, hw, WAIT, tick: avr ? 0.75 : 0.25, flash: program.flash, board: program.board };
  let error = null, wake = 0, keepAt = room.keep, masked = false, enabled = true, waiting = false, steps = 0; const timers = [], due = [], notes = [];
  for (const [at, bytes] of program.image) if (typeof bytes === 'string') for (let i = 0; i < bytes.length; i++) U8[at + i] = bytes.charCodeAt(i); else U8.set(bytes, at);
  for (const [name, o] of program.lib.objects) m.O.set(o.at, /^Serial\d/.test(name) ? { port: { baud: 9600, timeout: 1000, open: false, busy: 0, got: [], count: () => 0, peek: () => -1, next: () => -1 } } : {});
  const run0 = link(program, m), line = () => run0.lines[Math.min(run0.lines.length - 1, Math.max(0, wake > C[0] && !waiting ? run0.pc - 1 : run0.pc))];

  // ---- helpers for the library ----
  m.now = () => C[0]; m.line = () => run0.lines[Math.max(0, run0.pc - 1)] ?? 0;
  m.stop = text => { throw new Stop(text, m.line()); };
  m.note = text => { if (!notes.some(n => n.text === text)) notes.push({ line: m.line(), text }); };
  // The program goes on only after this many microseconds. C[1] = -1 makes the inner loop stop at once.
  m.sleep = us => { if (us > 0) { wake = Math.max(wake, C[0]) + us; C[1] = -1; } };
  m.until = time => { waiting = true; wake = Math.max(time, C[0] + 1); C[1] = -1; return WAIT; };
  m.at = (time, f) => { const t = { time, f }; let i = timers.length; while (i && timers[i - 1].time > time) i--; timers.splice(i, 0, t); C[1] = -1; return t; };
  m.cancel = t => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); };
  m.visit = (id, args) => { due.push({ id, args }); C[1] = -1; };
  m.read = a => { if (a < 16) return ''; let s = '', c; while (a < room.size && (c = U8[a++])) s += String.fromCharCode(c); return s; };
  m.bytes = (a, n) => { let s = ''; for (let i = 0; i < n && a + i < room.size; i++) s += String.fromCharCode(U8[a + i]); return s; };
  m.write = (a, text, max = Infinity) => { if (a < 16) m.stop('This text has no place to go: the pointer is empty (null).'); const n = Math.min(text.length, max - 1); for (let i = 0; i < n; i++) U8[a + i] = text.charCodeAt(i); if (max > 0) U8[a + n] = 0; return n; };
  // a text for a moment in memory, for c_str() and for libraries that hand over char pointers
  m.keep = text => { const n = text.length + 1; if (keepAt + n > room.keepEnd) keepAt = room.keep; if (n > room.keepEnd - room.keep) m.stop('This text is too long for the memory of the board.'); const a = keepAt; for (let i = 0; i < text.length; i++) U8[a + i] = text.charCodeAt(i); U8[a + text.length] = 0; keepAt += n; return a; };

  // ---- pins ----
  const mode = new Array(64).fill('INPUT'), level = new Uint8Array(64), isr = new Map(), beeps = new Map();
  m.mode = mode; m.level = level; m.isr = isr;
  function pin(p, out) {
    if (avr) { if (p < 0 || p > 21) m.stop(`The Arduino Uno has no pin ${p}. It has the pins 0 to 13 and A0 to A5.`); return p; }
    if (p < 0 || p > 39 || [20, 24, 28, 29, 30, 31].includes(p)) m.stop(`The ESP32 has no GPIO ${p}.`); if (p >= 6 && p <= 11) m.stop(`GPIO ${p} belongs to the memory chip of the ESP32. Use another pin, for example 4 or 5.`);
    if (out && p >= 34) m.stop(`GPIO ${p} of the ESP32 can only read. For an output use another pin, for example 4 or 5.`); return p;
  }
  m.pinMode = (p, how) => { const name = MODES[avr ? 0 : 1][how]; if (!name) m.stop('pinMode() knows INPUT, OUTPUT and INPUT_PULLUP.'); pin(p, name === 'OUTPUT'); if (!avr && p >= 34 && name !== 'INPUT') m.note(`GPIO ${p} of the ESP32 has no inner resistor. Use ${name} on another pin or add a resistor.`); mode[p] = name; if (avr && name === 'INPUT') level[p] = 0; hw.pinMode?.(p, name); };
  m.output = p => { if (mode[pin(p, true)] !== 'OUTPUT') { mode[p] = 'OUTPUT'; hw.pinMode?.(p, 'OUTPUT'); } };
  m.digitalWrite = (p, v) => {
    const b = v ? 1 : 0; pin(p, true); level[p] = b; if (beeps.has(p)) m.noTone(p);
    if (mode[p] === 'OUTPUT') { hw.digitalWrite?.(p, b); return; }
    m.note(`Pin ${name(p)} is still an input. Write pinMode(${name(p)}, OUTPUT); in setup(), otherwise nothing lights up.`);
    if (avr) { const n = b ? 'INPUT_PULLUP' : 'INPUT'; if (mode[p] !== n) { mode[p] = n; hw.pinMode?.(p, n); } }
  };
  const name = p => avr && p > 13 ? `A${p - 14}` : p;
  m.digitalRead = p => { if (mode[pin(p)] === 'OUTPUT') return level[p]; const v = hw.digitalRead?.(p); return v === undefined || v === null ? (mode[p] === 'INPUT_PULLUP' ? 1 : 0) : v ? 1 : 0; };
  let bits = avr ? 10 : 12; m.resolution = n => { bits = Math.min(16, Math.max(1, n)); };
  m.analogRead = p => {
    if (avr && p < 8) p += 14; pin(p); if (avr && p < 14) m.stop(`Pin ${p} of the Arduino Uno cannot measure a voltage. Use A0 to A5.`); if (!avr && !ADC.has(p)) m.stop(`GPIO ${p} of the ESP32 cannot measure a voltage. Use 32, 33, 34, 35, 36 or 39.`);
    const full = avr ? 1023 : 4095, v = Math.min(full, Math.max(0, Math.trunc(Number(hw.analogRead?.(p) ?? 0)) || 0)), own = avr ? 10 : 12; return bits === own ? v : bits < own ? v >> (own - bits) : v << (bits - own);
  };
  m.pwm = (p, v) => { m.output(p); if (beeps.has(p)) m.noTone(p); level[p] = v > 127 ? 1 : 0; hw.analogWrite ? hw.analogWrite(p, v) : hw.digitalWrite?.(p, level[p]); };
  m.analogWrite = (p, v) => { if (avr && ![3, 5, 6, 9, 10, 11].includes(p)) { m.output(p); m.note(`Pin ${name(p)} of the Arduino Uno knows only on and off. analogWrite() works on the pins 3, 5, 6, 9, 10 and 11.`); return m.digitalWrite(p, v < 128 ? 0 : 1); } m.pwm(p, avr && (p === 9 || p === 10) ? Math.min(255, v & 65535) : avr ? v & 255 : Math.min(255, Math.max(0, v))); };
  m.tone = (p, hz, ms) => { m.output(p); m.cancel(beeps.get(p)); beeps.delete(p); if (hz <= 0) return m.noTone(p); hw.tone?.(p, hz, ms); beeps.set(p, ms > 0 ? m.at(C[0] + ms * 1000, () => { beeps.delete(p); hw.noTone?.(p); }) : null); };
  m.noTone = p => { m.cancel(beeps.get(p)); beeps.delete(p); hw.noTone?.(p); };
  m.enable = on => { enabled = on; if (on) C[1] = -1; };

  // ---- serial port: letters need time, as at the chosen speed on a real wire ----
  const port = m.port = { baud: avr ? 9600 : 115200, timeout: 1000, open: false, busy: 0, got: [], last: 0, text: null, since: 0 }; let sent = '';
  const each = () => 1e7 / port.baud, flush = force => { if (!sent) return; let keep = ''; if (!force) { const t = /[\xc0-\xff][\x80-\xbf]*$/.exec(sent); if (t) { const c = t[0].charCodeAt(0), need = c >= 0xf0 ? 4 : c >= 0xe0 ? 3 : 2; if (t[0].length < need) keep = t[0]; } } const text = fromBytes(sent.slice(0, sent.length - keep.length)).replace(/\r/g, ''); sent = keep; if (text) hw.serial?.(text); };
  m.send = text => { if (!port.open || !text) return text.length; sent += text; if (sent.length > 4000) flush(); const time = each(), full = (avr ? 64 : 128) * time; port.busy = Math.max(port.busy, C[0]) + text.length * time; if (port.busy - C[0] > full) m.sleep(port.busy - C[0] - full); return text.length; };
  port.count = () => { let n = 0; while (n < port.got.length && port.got[n][1] <= C[0]) n++; return n; };
  port.peek = () => port.got.length && port.got[0][1] <= C[0] ? port.got[0][0] : -1; port.next = () => port.peek() < 0 ? -1 : port.got.shift()[0];

  // ---- the course of time ----
  function run(ms) {
    let n = 0; const end = C[0] + Math.max(0, Number(ms) || 0) * 1000;
    if (!error) try {
      for (;;) {
        while (timers.length && timers[0].time <= C[0]) timers.shift().f();
        if (due.length && enabled && !masked && run0.safe) { const v = due.shift(), was = [wake, waiting]; masked = true; wake = 0; waiting = false; run0.visit(v.id, v.args, () => { masked = false; [wake, waiting] = was; C[1] = -1; }); }
        if (wake > C[0]) { const to = Math.min(wake, end, timers[0]?.time ?? Infinity); if (to > C[0]) C[0] = to; if (C[0] >= end) break; if (wake > C[0]) continue; }
        waiting = false; if (C[0] >= end || n >= most) break;
        C[1] = Math.min(end, timers[0]?.time ?? Infinity); n += run0.go(due.length && !masked ? 1 : most - n);
      }
    } catch (e) {
      if (e instanceof Stop) error = { line: e.line, text: e.message };
      else if (e instanceof RangeError) error = { line: m.line(), text: 'The program used an address outside of the memory. Check the array places and pointers in this line.' };
      else { flush(true); throw e; }
    }
    steps += n; flush(!!error); return { time: C[0] / 1000, steps: n, error };
  }
  m.halt = () => masked;
  const self = {
    run, get time() { return C[0] / 1000; }, get error() { return error; }, get line() { return error ? error.line : line(); }, get steps() { return steps; }, get notes() { return notes; },
    type(text) { let at = Math.max(port.last, C[0]); for (const c of toBytes(String(text))) port.got.push([c.charCodeAt(0), at += each()]); port.last = at; if (waiting) wake = Math.min(wake, port.got[0]?.[1] ?? wake); },
    interrupt(p) { const i = isr.get(Number(p)); if (!i) return; const v = hw.digitalRead ? m.digitalRead(Number(p)) : null; if (v !== null && ((i.how === 'RISING' && !v) || (i.how === 'FALLING' && v) || (i.how === 'LOW' && v) || (i.how === 'HIGH' && !v))) return; if (!due.some(d => d.pin === p)) { due.push({ id: i.f, args: i.args, pin: p }); C[1] = -1; } },
    visit(path = '/', more) { m.ask?.(path, more); }, message(topic, text) { m.hear?.(String(topic), String(text)); },
    // the global variables with their present values, for a watch window
    vars() { return program.globals.filter(v => !['obj', 'struct'].includes(v.t.k)).map(v => ({ name: v.name, value: look(v.t, v.ref ? m.D[avr ? 'getUint16' : 'getUint32'](v.at, true) : v.at) })); },
  };
  function look(t, a) {
    if (t.k === 'arr') { if (t.of.letter) return m.read(a); return Array.from({ length: Math.min(t.n, 64) }, (_, i) => look(t.of, a + i * t.of.size)); }
    if (t.k === 'str') return fromBytes(m.S.get(a) ?? ''); if (t.bool) return !!U8[a]; if (t.k === 'struct' || t.k === 'obj') return null;
    const v = m.D[{ i8: 'getInt8', u8: 'getUint8', i16: 'getInt16', u16: 'getUint16', i32: 'getInt32', u32: 'getUint32', f32: 'getFloat32', f64: 'getFloat64', i64: 'getBigInt64', u64: 'getBigUint64' }[t.c]](a, true);
    return t.letter ? String.fromCharCode(v & 255) : t.k === 'enum' ? [...t.items].find(([, x]) => x === v)?.[0] ?? v : typeof v === 'bigint' ? String(v) : v;
  }
  return self;
}
