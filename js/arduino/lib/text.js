// The String class and the serial port.
import { change, wait, read } from './define.js';
import { float } from './core.js';
const code = c => String.fromCharCode(c & 255), upper = s => s.replace(/[a-z]+/g, x => x.toUpperCase()), lower = s => s.replace(/[A-Z]+/g, x => x.toLowerCase());
const whole = s => { const v = /^\s*([-+]?\d+)/.exec(s); return v ? Number(BigInt.asIntN(32, BigInt(v[1]))) : 0; };
export const text = read({
  'length():uint': (m, s) => s.length, 'charAt(uint place):char': (m, s, i) => i < s.length ? m.avr ? s.charCodeAt(i) << 24 >> 24 : s.charCodeAt(i) : 0, 'isEmpty():bool': (m, s) => s ? 0 : 1, 'c_str():text': (m, s) => m.keep(s),
  'indexOf(char sign, uint from=0):int': (m, s, c, i) => s.indexOf(code(c), i), 'indexOf(str part, uint from=0):int': (m, s, t, i) => i >= s.length ? -1 : s.indexOf(t, i), 'lastIndexOf(char sign):int': (m, s, c) => s.lastIndexOf(code(c)), 'lastIndexOf(str part):int': (m, s, t) => s.lastIndexOf(t), 'lastIndexOf(char sign, uint from):int': (m, s, c, i) => s.lastIndexOf(code(c), i), 'lastIndexOf(str part, uint from):int': (m, s, t, i) => s.lastIndexOf(t, i),
  'substring(uint from):String': (m, s, a) => s.slice(a), 'substring(uint from, uint to):String': (m, s, a, b) => a > b ? s.slice(b, a) : s.slice(a, b),
  'toInt():long': (m, s) => whole(s), 'toFloat():float': (m, s) => Math.fround(float(s)), 'toDouble():double': (m, s) => m.avr ? Math.fround(float(s)) : float(s),
  'equals(str other):bool': (m, s, t) => s === t ? 1 : 0, 'equalsIgnoreCase(str other):bool': (m, s, t) => lower(s) === lower(t) ? 1 : 0, 'compareTo(str other):int': (m, s, t) => { for (let i = 0; i < s.length || i < t.length; i++) { const d = (s.charCodeAt(i) || 0) - (t.charCodeAt(i) || 0); if (d) return d; } return 0; },
  'startsWith(str part):bool': (m, s, t) => s.startsWith(t) ? 1 : 0, 'startsWith(str part, uint from):bool': (m, s, t, i) => s.startsWith(t, i) ? 1 : 0, 'endsWith(str part):bool': (m, s, t) => s.endsWith(t) ? 1 : 0, 'reserve(uint size):bool': () => 1,
  'toCharArray(ptr to, uint size, uint from=0)': (m, s, a, n, i) => { if (n) m.write(a, s.slice(i), n); }, 'getBytes(ptr to, uint size, uint from=0)': (m, s, a, n, i) => { if (n) m.write(a, s.slice(i), n); }, 'concat(any value):bool': () => 1,
  'trim()': change((m, s) => s.replace(/^[\s\0]+|[\s\0]+$/g, '')), 'toUpperCase()': change((m, s) => upper(s)), 'toLowerCase()': change((m, s) => lower(s)), 'clear()': change(() => ''),
  'replace(char old, char other)': change((m, s, a, b) => s.replaceAll(code(a), code(b))), 'replace(str old, str other)': change((m, s, a, b) => a ? s.split(a).join(b) : s), 'remove(uint from)': change((m, s, i) => s.slice(0, i)), 'remove(uint from, uint count)': change((m, s, i, n) => s.slice(0, i) + s.slice(i + n)), 'setCharAt(uint place, char sign)': change((m, s, i, c) => i < s.length ? s.slice(0, i) + code(c) + s.slice(i + 1) : s),
});

// Reads letters until done(letter) says stop or no new letter comes for the time of setTimeout(). Between two tries the program sleeps.
export function gather(m, port, done) {
  port.text ??= { s: '', at: m.now() }; const t = port.text;
  while (port.peek() >= 0) { const stop = done(port.peek(), t.s); if (stop !== 'leave') { const c = port.next(); t.at = m.now(); if (stop !== 'skip' && stop !== 'end') t.s += code(c); } if (stop === 'leave' || stop === 'end' || stop === 'last') { port.text = null; return t; } }
  const over = t.at + port.timeout * 1000; if (m.now() >= over) { port.text = null; t.over = true; return t; } m.until(Math.min(over, port.got[0]?.[1] ?? Infinity)); return null;
}
const digits = point => (c, s) => { const sign = code(c); if (/\d/.test(sign)) return 'take'; if (!s) return sign === '-' ? 'take' : 'skip'; if (point && sign === '.' && !s.includes('.')) return 'take'; if (s === '-') return 'skip'; return 'leave'; };
const got = (m, port, done, f) => { if (!port.open) { m.note('Serial is not started. Write Serial.begin(9600); in setup().'); } const t = gather(m, port, done); return t ? f(t) : m.WAIT; };
const own = (m, o) => o.port ?? m.port;
export const serial = {
  HardwareSerial: {
    name: 'Serial', out: { run: (m, o, s) => o.port ? s.length : m.send(s), us: [10, 1] },
    does: read({
      'begin(ulong baud, int mode=0, int rx=0, int tx=0)': (m, o, baud) => { if (baud < 1) m.stop('Serial.begin() needs a speed such as 9600.'); Object.assign(own(m, o), { baud, open: true }); }, 'end()': (m, o) => { own(m, o).open = false; }, 'flush()': (m, o) => { m.sleep(own(m, o).busy - m.now()); }, 'setTimeout(ulong ms)': (m, o, ms) => { own(m, o).timeout = ms; },
      'available():int': (m, o) => own(m, o).open ? own(m, o).count() : 0, 'read():int': (m, o) => own(m, o).open ? own(m, o).next() : -1, 'peek():int': (m, o) => own(m, o).peek(), 'availableForWrite():int': m => m.avr ? 63 : 127,
      'readString():String': wait((m, o) => got(m, own(m, o), () => 'take', t => t.s)), 'readStringUntil(char end):String': wait((m, o, e) => got(m, own(m, o), c => c === (e & 255) ? 'end' : 'take', t => t.s)),
      'parseInt():long': wait((m, o) => got(m, own(m, o), digits(false), t => whole(t.s))), 'parseFloat():float': wait((m, o) => got(m, own(m, o), digits(true), t => Math.fround(float(t.s)))),
      'readBytes(ptr to, uint count):uint': wait((m, o, a, n) => n ? got(m, own(m, o), (c, s) => s.length >= n - 1 ? 'last' : 'take', t => { for (let i = 0; i < t.s.length; i++) m.U8[a + i] = t.s.charCodeAt(i); return t.s.length; }) : 0), 'readBytesUntil(char end, ptr to, uint count):uint': wait((m, o, e, a, n) => n ? got(m, own(m, o), (c, s) => c === (e & 255) ? 'end' : s.length >= n - 1 ? 'last' : 'take', t => { for (let i = 0; i < t.s.length; i++) m.U8[a + i] = t.s.charCodeAt(i); return t.s.length; }) : 0),
      'find(str part):bool': wait((m, o, s) => got(m, own(m, o), (c, have) => (have + code(c)).endsWith(s) ? 'last' : 'take', t => t.s.endsWith(s) ? 1 : 0)),
    }),
  },
};
