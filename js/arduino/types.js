// Step 2 of the interpreter: the C++ types with the sizes of the chosen board, and the arithmetic that belongs to them.
// c = how a value lies in memory: i8 u8 i16 u16 i32 u32 i64 u64 f32 f64, S String, O library object, A array or struct, V nothing

export function makeTypes(board) {
  const avr = board !== 'esp32', word = avr ? 2 : 4, T = { avr };
  const int = (key, name, c, rank, more) => { T[key] = { k: 'int', name, c, size: Number(c.slice(1)) / 8, rank, signed: c[0] === 'i', ...more }; };
  int('bool', 'bool', 'u8', 0, { bool: true }); int('char', 'char', avr ? 'i8' : 'u8', 1, { letter: true }); /* the compiler of the ESP32 has a char without minus sign */ int('schar', 'signed char', 'i8', 1); int('uchar', 'unsigned char', 'u8', 1);
  int('short', 'short', 'i16', 2); int('ushort', 'unsigned short', 'u16', 2); int('int', 'int', avr ? 'i16' : 'i32', 3); int('uint', 'unsigned int', avr ? 'u16' : 'u32', 3);
  int('long', 'long', 'i32', 4); int('ulong', 'unsigned long', 'u32', 4); int('llong', 'long long', 'i64', 5); int('ullong', 'unsigned long long', 'u64', 5);
  T.float = { k: 'flt', name: 'float', c: 'f32', size: 4, rank: 6, signed: true };
  T.double = { k: 'flt', name: 'double', c: avr ? 'f32' : 'f64', size: avr ? 4 : 8, rank: 7, signed: true };
  T.void = { k: 'void', name: 'void', c: 'V', size: 1 };
  T.String = { k: 'str', name: 'String', c: 'S', size: avr ? 6 : 16 };
  const made = new Map(), once = (of, key, make) => { let m = made.get(of); if (!m) made.set(of, m = new Map()); if (!m.has(key)) m.set(key, make()); return m.get(key); };
  T.ptr = to => once(to, '*', () => ({ k: 'ptr', c: avr ? 'u16' : 'u32', size: word, signed: false, to }));
  T.arr = (of, n) => once(of, n, () => ({ k: 'arr', c: 'A', of, n, size: of.size * (n ?? 0) }));
  T.text = T.ptr(T.char); T.data = T.ptr(T.void);
  T.fn = (ret, params) => ({ k: 'ptr', c: avr ? 'u16' : 'u32', size: word, signed: false, to: { k: 'fn', ret, params, size: 1, c: 'V' } });
  T.align = t => avr ? 1 : t.k === 'arr' ? T.align(t.of) : t.k === 'struct' ? t.align ?? 1 : Math.min(8, t.k === 'str' || t.k === 'obj' ? 4 : t.size);
  // the names of the Arduino core and of <stdint.h>; the word shown in messages is the one the person typed
  const named = T.named = new Map([['unsigned', T.uint], ['long double', T.double], ['String', T.String]]);
  for (const t of Object.values(T)) if (t?.name) named.set(t.name, t);
  const also = { byte: 'uchar', boolean: 'bool', word: avr ? 'uint' : 'ushort', int8_t: 'schar', uint8_t: 'uchar', int16_t: 'short', uint16_t: 'ushort', int32_t: 'long', uint32_t: 'ulong', int64_t: 'llong', uint64_t: 'ullong', size_t: 'uint', ssize_t: 'int', intptr_t: 'int', uintptr_t: 'uint', time_t: 'long', prog_char: 'char', esp_err_t: 'int', TickType_t: 'ulong', BaseType_t: 'int', UBaseType_t: 'uint' };
  for (const [name, key] of Object.entries(also)) named.set(name, { ...T[key], name });
  if (avr) { named.set('int16_t', { ...T.int, name: 'int16_t' }); named.set('uint16_t', { ...T.uint, name: 'uint16_t' }); }
  return T;
}

export const isNumber = t => t.k === 'int' || t.k === 'flt' || t.k === 'enum';
export const isWhole = t => t.k === 'int' || t.k === 'enum';
export const isText = t => (t.k === 'ptr' && isChar(t.to)) || (t.k === 'arr' && isChar(t.of));
export const isChar = t => t.k === 'int' && t.size === 1 && !t.bool;
export const isBlock = t => t.k === 'arr' || t.k === 'struct';
export function same(a, b) {
  if (a === b) return true; if (a.k !== b.k) return false;
  if (a.k === 'int') return a.c === b.c && !a.bool === !b.bool && !a.letter === !b.letter;
  if (a.k === 'flt') return a.c === b.c;
  if (a.k === 'ptr') return same(a.to, b.to);
  if (a.k === 'arr') return a.n === b.n && same(a.of, b.of);
  if (a.k === 'fn') return a.params.length === b.params.length;
  if (a.k === 'obj') return a.cls === b.cls;
  return a.k === 'void' || a.k === 'str';
}
export function nameOf(t) {
  if (t.k === 'ptr') return t.to.k === 'fn' ? 'function' : `${nameOf(t.to)}*`;
  if (t.k === 'arr') { let d = '', x = t; while (x.k === 'arr') { d += `[${x.n ?? ''}]`; x = x.of; } return nameOf(x) + d; }
  return t.name ?? t.k;
}

// ---- arithmetic ------------------------------------------------------------------------------------------------
// A value is always kept in the range of its type: numbers up to 32 bits and floats as Number, 64 bits as BigInt.
export const wrap = {
  i8: x => x << 24 >> 24, u8: x => x & 255, i16: x => x << 16 >> 16, u16: x => x & 65535, i32: x => x | 0, u32: x => x >>> 0,
  i64: x => BigInt.asIntN(64, x), u64: x => BigInt.asUintN(64, x), f32: Math.fround, f64: x => x,
};
const LOW = { i8: -128, u8: 0, i16: -32768, u16: 0, i32: -2147483648, u32: 0 }, HIGH = { i8: 127, u8: 255, i16: 32767, u16: 65535, i32: 2147483647, u32: 4294967295 };
export const range = c => [LOW[c], HIGH[c]];
const big = c => c === 'i64' || c === 'u64', real = c => c === 'f32' || c === 'f64';

export function convert(from, to, v, avr) {
  if (from === to) return v;
  if (real(from)) {
    if (real(to)) return wrap[to](v);
    if (Number.isNaN(v)) return big(to) ? 0n : 0;
    if (big(to)) return wrap[to](BigInt(Number.isFinite(v) ? Math.trunc(v) : 0));
    // the ESP32 stops at the largest value, the small chip of the Uno keeps the lowest bits
    const t = Math.min(4294967295, Math.max(-2147483648, Math.trunc(v)));
    return wrap[to](avr ? t : to === 'u32' ? Math.max(0, t) : Math.min(2147483647, t));
  }
  if (big(from)) return real(to) ? wrap[to](Number(v)) : big(to) ? wrap[to](v) : wrap[to](Number(BigInt.asIntN(32, v)));
  return big(to) ? wrap[to](BigInt(v)) : wrap[to](v);
}

export class Zero extends Error {}
const divide = (a, b, c) => { if (!b && !real(c)) throw new Zero(); return big(c) || real(c) ? a / b : Math.trunc(a / b); };
export function calc(o, c, a, b) {
  const w = wrap[c];
  switch (o) {
    case '+': return w(a + b);
    case '-': return w(a - b);
    case '*': return c === 'i32' ? Math.imul(a, b) : c === 'u32' ? Math.imul(a, b) >>> 0 : w(a * b);
    case '/': return w(divide(a, b, c));
    case '%': if (!b) throw new Zero(); return w(a % b);
    case '&': return w(a & b);
    case '|': return w(a | b);
    case '^': return w(a ^ b);
    case '<<': return big(c) ? w(a << BigInt(b)) : b < 0 || b >= Number(c.slice(1)) ? 0 : w(a << b);
    case '>>': return big(c) ? w(a >> BigInt(b)) : b < 0 || b >= Number(c.slice(1)) ? (a < 0 ? w(-1) : 0) : c === 'u32' ? a >>> b : a >> b;
    case 'min': return a < b ? a : b;
    case 'max': return a > b ? a : b;
  }
}
export const compare = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '==': (a, b) => a === b, '!=': (a, b) => a !== b };
