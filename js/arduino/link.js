// Step 5 of the interpreter: every instruction becomes one small JavaScript function that already knows its addresses
// and types. They all share the four registers below: pc (next instruction), fp (start of the variables of the running
// function), ret (value of the last call) and depth (calls that are still open).
import { isBlock, nameOf, wrap, calc, convert, range } from './types.js';
import { decimal, fixed, integer } from './print.js';

export class Stop extends Error { constructor(text, line) { super(text); this.line = line; } }
const WIDE = c => c === 'i64' || c === 'u64', FLOAT = c => c === 'f32' || c === 'f64', fround = Math.fround;

export function link(program, m) {
  const { D, U8, I8, S, O, C, tick, room } = m, avr = m.avr, fns = program.fns, src = program.code, code = [], calls = new Int32Array(8192), visits = [];
  let pc = 0, fp = room.stack, ret = 0, depth = 0;
  const lines = Int32Array.from(src, q => q.line), frames = new Int32Array(src.length + 1), after = new Uint8Array(src.length + 2);
  for (const f of fns) if (f.stop !== undefined) for (let i = f.entry; i < f.stop; i++) frames[i] = f.frame;
  const stop = (e, text) => { throw new Stop(text, e.line); };
  const LONGEST = avr ? 4000 : 200000, grown = (s, e) => { if (s.length > LONGEST) stop(e, `This String has more than ${LONGEST} letters. That does not fit into the memory of the board. Set it back to "" from time to time.`); return s; };

  // ---- memory ----
  const peek = { i8: a => D.getInt8(a), u8: a => D.getUint8(a), i16: a => D.getInt16(a, true), u16: a => D.getUint16(a, true), i32: a => D.getInt32(a, true), u32: a => D.getUint32(a, true), f32: a => D.getFloat32(a, true), f64: a => D.getFloat64(a, true), i64: a => D.getBigInt64(a, true), u64: a => D.getBigUint64(a, true) };
  const poke = { i8: (a, v) => D.setInt8(a, v), u8: (a, v) => D.setUint8(a, v), i16: (a, v) => D.setInt16(a, v, true), u16: (a, v) => D.setUint16(a, v, true), i32: (a, v) => D.setInt32(a, v, true), u32: (a, v) => D.setUint32(a, v, true), f32: (a, v) => D.setFloat32(a, v, true), f64: (a, v) => D.setFloat64(a, v, true), i64: (a, v) => D.setBigInt64(a, v, true), u64: (a, v) => D.setBigUint64(a, v, true) };
  // where a variable lives: { g } a fixed address, { l } an offset from fp, { f } a function that finds out
  function where(e) {
    switch (e.op) {
      case 'var': return e.v.g ? { g: e.v.at } : { l: e.v.at };
      case 'ret': return { f: () => ret };
      case 'mem': { const w = where(e.b), o = e.off; if (w.g !== undefined) return { g: w.g + o }; if (w.l !== undefined) return { l: w.l + o }; if (!o) return w; const f = w.f; return { f: () => f() + o }; }
      case 'at': { if (e.p.op === 'k' && e.p.v >= 16) return { g: Number(e.p.v) }; const p = val(e.p); return { f: () => { const a = p(); if (a < 16) stop(e, `This pointer${e.p.v?.name && e.p.v.name !== 'this' ? ` “${e.p.v.name}”` : ''} points to nothing (null). Give it an address before you use it.`); return a; } }; }
      case 'pidx': { const p = val(e.p), i = val(e.i), size = e.size; return { f: () => { const a = p(); if (a < 16) stop(e, `The pointer${e.name ? ` “${e.name}”` : ''} points to nothing (null). Give it an address before you use it.`); return a + i() * size; } }; }
      case 'idx': {
        const w = where(e.b), n = e.end ? e.n + 1 : e.n, size = e.size, i = val(e.i);
        const bad = k => stop(e, `The place ${k} does not exist in ${e.name ? `the array “${e.name}”` : 'this array'}. It has ${e.n} place${e.n === 1 ? '' : 's'}: ${e.n === 1 ? 'only 0' : `0 to ${e.n - 1}`}.`);
        if (e.i.op === 'k') { const o = Number(e.i.v) * size; return w.g !== undefined ? { g: w.g + o } : w.l !== undefined ? { l: w.l + o } : { f: () => w.f() + o }; }
        if (w.g !== undefined) { const a = w.g; return { f: () => { const k = i(); if (k >>> 0 >= n) bad(k); return a + k * size; } }; }
        if (w.l !== undefined) { const o = w.l; return { f: () => { const k = i(); if (k >>> 0 >= n) bad(k); return fp + o + k * size; } }; }
        const f = w.f; return { f: () => { const a = f(), k = i(); if (k >>> 0 >= n) bad(k); return a + k * size; } };
      }
    }
    const f = val(e); return { f };
  }
  const place = w => { if (w.g !== undefined) { const a = w.g; return () => a; } if (w.l !== undefined) { const o = w.l; return () => fp + o; } return w.f; };
  function load(c, w) {
    if (w.g !== undefined) { const a = w.g; switch (c) { case 'i8': return () => I8[a]; case 'u8': return () => U8[a]; case 'i16': return () => D.getInt16(a, true); case 'u16': return () => D.getUint16(a, true); case 'i32': return () => D.getInt32(a, true); case 'u32': return () => D.getUint32(a, true); case 'f32': return () => D.getFloat32(a, true); case 'f64': return () => D.getFloat64(a, true); case 'i64': return () => D.getBigInt64(a, true); case 'u64': return () => D.getBigUint64(a, true); } }
    if (w.l !== undefined) { const o = w.l; switch (c) { case 'i8': return () => I8[fp + o]; case 'u8': return () => U8[fp + o]; case 'i16': return () => D.getInt16(fp + o, true); case 'u16': return () => D.getUint16(fp + o, true); case 'i32': return () => D.getInt32(fp + o, true); case 'u32': return () => D.getUint32(fp + o, true); case 'f32': return () => D.getFloat32(fp + o, true); case 'f64': return () => D.getFloat64(fp + o, true); case 'i64': return () => D.getBigInt64(fp + o, true); case 'u64': return () => D.getBigUint64(fp + o, true); } }
    const f = w.f; switch (c) { case 'i8': return () => D.getInt8(f()); case 'u8': return () => D.getUint8(f()); case 'i16': return () => D.getInt16(f(), true); case 'u16': return () => D.getUint16(f(), true); case 'i32': return () => D.getInt32(f(), true); case 'u32': return () => D.getUint32(f(), true); case 'f32': return () => D.getFloat32(f(), true); case 'f64': return () => D.getFloat64(f(), true); case 'i64': return () => D.getBigInt64(f(), true); case 'u64': return () => D.getBigUint64(f(), true); }
  }
  function save(c, w, r) {
    if (w.g !== undefined) { const a = w.g; switch (c) { case 'i8': return () => I8[a] = r(); case 'u8': return () => U8[a] = r(); case 'i16': return () => { const v = r(); D.setInt16(a, v, true); return v; }; case 'u16': return () => { const v = r(); D.setUint16(a, v, true); return v; }; case 'i32': return () => { const v = r(); D.setInt32(a, v, true); return v; }; case 'u32': return () => { const v = r(); D.setUint32(a, v, true); return v; }; case 'f32': return () => { const v = r(); D.setFloat32(a, v, true); return v; }; } }
    if (w.l !== undefined) { const o = w.l; switch (c) { case 'i8': return () => I8[fp + o] = r(); case 'u8': return () => U8[fp + o] = r(); case 'i16': return () => { const v = r(); D.setInt16(fp + o, v, true); return v; }; case 'u16': return () => { const v = r(); D.setUint16(fp + o, v, true); return v; }; case 'i32': return () => { const v = r(); D.setInt32(fp + o, v, true); return v; }; case 'u32': return () => { const v = r(); D.setUint32(fp + o, v, true); return v; }; case 'f32': return () => { const v = r(); D.setFloat32(fp + o, v, true); return v; }; } }
    const f = place(w), p = poke[c]; return () => { const v = r(); p(f(), v); return v; };
  }
  // the Strings and library objects inside a struct or array lie beside the memory, so copying has to carry them along
  function pieces(t, at = 0, out = []) { if (t.k === 'str') out.push([at, S]); else if (t.k === 'obj') out.push([at, O]); else if (t.k === 'arr') { if (pieces(t.of).length) for (let i = 0; i < t.n; i++) pieces(t.of, at + i * t.of.size, out); } else if (t.k === 'struct') for (const f of t.fields.values()) if (!f.fixed) pieces(f.t, at + f.off, out); return out; }

  // ---- arithmetic ----
  const zero = e => stop(e, 'Division by zero is not possible. Check with if (x != 0) before you divide.');
  const SUM = { i16: (l, r) => () => l() + r() << 16 >> 16, u16: (l, r) => () => l() + r() & 65535, i32: (l, r) => () => l() + r() | 0, u32: (l, r) => () => l() + r() >>> 0, f32: (l, r) => () => fround(l() + r()), f64: (l, r) => () => l() + r() };
  const SUMK = { i16: (l, k) => () => l() + k << 16 >> 16, u16: (l, k) => () => l() + k & 65535, i32: (l, k) => () => l() + k | 0, u32: (l, k) => () => l() + k >>> 0, f32: (l, k) => () => fround(l() + k), f64: (l, k) => () => l() + k };
  const LESS = { i16: (l, r) => () => l() - r() << 16 >> 16, u16: (l, r) => () => l() - r() & 65535, i32: (l, r) => () => l() - r() | 0, u32: (l, r) => () => l() - r() >>> 0, f32: (l, r) => () => fround(l() - r()), f64: (l, r) => () => l() - r() };
  const TIMES = { i16: (l, r) => () => l() * r() << 16 >> 16, u16: (l, r) => () => l() * r() & 65535, i32: (l, r) => () => Math.imul(l(), r()), u32: (l, r) => () => Math.imul(l(), r()) >>> 0, f32: (l, r) => () => fround(l() * r()), f64: (l, r) => () => l() * r() };
  function binary(e) {
    const { o, c } = e, l = val(e.l), r = val(e.r), k = e.r.op === 'k' ? e.r.v : undefined, w = wrap[c];
    if (WIDE(c)) return () => { const a = l(), b = r(); if ((o === '/' || o === '%') && !b) zero(e); return calc(o, c, a, b); };
    switch (o) {
      case '+': return k !== undefined ? SUMK[c](l, k) : SUM[c](l, r);
      case '-': return k !== undefined ? SUMK[c](l, -k) : LESS[c](l, r);
      case '*': return TIMES[c](l, r);
      case '/': if (c === 'f32') return () => fround(l() / r()); if (c === 'f64') return () => l() / r(); if (k) return c === 'i16' || c === 'i32' ? () => l() / k | 0 : () => l() / k >>> 0; return () => { const a = l(), b = r(); if (b === 0) zero(e); return w(a / b); };
      case '%': if (k) return c === 'u32' ? () => l() % k >>> 0 : () => l() % k | 0; return () => { const a = l(), b = r(); if (b === 0) zero(e); return w(a % b); };
      case '&': return c === 'u32' ? () => (l() & r()) >>> 0 : () => l() & r();
      case '|': return c === 'u32' ? () => (l() | r()) >>> 0 : () => l() | r();
      case '^': return c === 'u32' ? () => (l() ^ r()) >>> 0 : () => l() ^ r();
    }
    return () => calc(o, c, l(), r());
  }
  const CMP = { '<': (l, r) => () => l() < r(), '>': (l, r) => () => l() > r(), '<=': (l, r) => () => l() <= r(), '>=': (l, r) => () => l() >= r(), '==': (l, r) => () => l() === r(), '!=': (l, r) => () => l() !== r() };
  const CMPK = { '<': (l, k) => () => l() < k, '>': (l, k) => () => l() > k, '<=': (l, k) => () => l() <= k, '>=': (l, k) => () => l() >= k, '==': (l, k) => () => l() === k, '!=': (l, k) => () => l() !== k };
  // a condition may stay true or false, a value has to be 1 or 0
  function test(e) {
    switch (e.op) {
      case 'cmp': return e.r.op === 'k' ? CMPK[e.o](val(e.l), e.r.v) : CMP[e.o](val(e.l), val(e.r));
      case 'and': { const l = test(e.l), r = test(e.r); return () => l() && r(); }
      case 'or': { const l = test(e.l), r = test(e.r); return () => l() || r(); }
      case 'not': { const f = test(e.e); return () => !f(); }
      case 'truth': { const f = val(e.e); return () => !!f(); }
    }
    return val(e);
  }
  const inside = (from, to) => { if (FLOAT(from) || WIDE(from) || WIDE(to) || FLOAT(to)) return false; const [a, b] = range(from), [c, d] = range(to); return a >= c && b <= d; };
  function change(from, to, f) {
    if (from === to || inside(from, to) || (from === 'f32' && to === 'f64') || (FLOAT(to) && ['i8', 'u8', 'i16', 'u16'].includes(from)) || (to === 'f64' && !WIDE(from))) return f;
    if (!WIDE(from) && !WIDE(to) && !FLOAT(from)) switch (to) { case 'i8': return () => f() << 24 >> 24; case 'u8': return () => f() & 255; case 'i16': return () => f() << 16 >> 16; case 'u16': return () => f() & 65535; case 'i32': return () => f() | 0; case 'u32': return () => f() >>> 0; case 'f32': return () => fround(f()); }
    if (from === 'f64' && to === 'f32') return () => fround(f()); return () => convert(from, to, f(), avr);
  }
  function update(e) {
    const t = e.l.t, lc = t.c, { o, c } = e, w = where(e.l), r = val(e.r), s = o === '+' ? 1 : o === '-' ? -1 : 0;
    if (s && !t.bool && !WIDE(c) && !WIDE(lc) && FLOAT(c) === FLOAT(lc) && !(lc === 'f32' && c === 'f64')) {
      if (w.g !== undefined) { const a = w.g; switch (lc) { case 'i8': return () => I8[a] = I8[a] + s * r() << 24 >> 24; case 'u8': return () => U8[a] = U8[a] + s * r() & 255; case 'i16': return () => { const v = D.getInt16(a, true) + s * r() << 16 >> 16; D.setInt16(a, v, true); return v; }; case 'u16': return () => { const v = D.getUint16(a, true) + s * r() & 65535; D.setUint16(a, v, true); return v; }; case 'i32': return () => { const v = D.getInt32(a, true) + s * r() | 0; D.setInt32(a, v, true); return v; }; case 'u32': return () => { const v = D.getUint32(a, true) + s * r() >>> 0; D.setUint32(a, v, true); return v; }; case 'f32': return () => { const v = fround(D.getFloat32(a, true) + s * r()); D.setFloat32(a, v, true); return v; }; } }
      if (w.l !== undefined) { const p = w.l; switch (lc) { case 'i16': return () => { const v = D.getInt16(fp + p, true) + s * r() << 16 >> 16; D.setInt16(fp + p, v, true); return v; }; case 'i32': return () => { const v = D.getInt32(fp + p, true) + s * r() | 0; D.setInt32(fp + p, v, true); return v; }; case 'u32': return () => { const v = D.getUint32(fp + p, true) + s * r() >>> 0; D.setUint32(fp + p, v, true); return v; }; case 'f32': return () => { const v = fround(D.getFloat32(fp + p, true) + s * r()); D.setFloat32(fp + p, v, true); return v; }; } }
    }
    const at = place(w), get = peek[lc], put = poke[lc]; return () => { const b = r(), a = at(); if (!b && (o === '/' || o === '%') && !FLOAT(c)) zero(e); const n = calc(o, c, convert(lc, c, get(a), avr), b), v = t.bool ? (n ? 1 : 0) : convert(c, lc, n, avr); put(a, v); return v; };
  }
  function step(e) {
    const c = e.l.t.c, d = e.d, w = where(e.l), post = e.post;
    if (e.l.t.bool) { const at = place(w); return () => { const a = at(), old = U8[a]; U8[a] = d > 0 ? 1 : old ? 0 : 1; return post ? old : U8[a]; }; }
    if (w.g !== undefined) { const a = w.g; switch (c) { case 'i16': return post ? () => { const v = D.getInt16(a, true); D.setInt16(a, v + d, true); return v; } : () => { const v = D.getInt16(a, true) + d << 16 >> 16; D.setInt16(a, v, true); return v; }; case 'i32': return post ? () => { const v = D.getInt32(a, true); D.setInt32(a, v + d, true); return v; } : () => { const v = D.getInt32(a, true) + d | 0; D.setInt32(a, v, true); return v; }; } }
    if (w.l !== undefined) { const o = w.l; switch (c) { case 'i16': return post ? () => { const v = D.getInt16(fp + o, true); D.setInt16(fp + o, v + d, true); return v; } : () => { const v = D.getInt16(fp + o, true) + d << 16 >> 16; D.setInt16(fp + o, v, true); return v; }; case 'i32': return post ? () => { const v = D.getInt32(fp + o, true); D.setInt32(fp + o, v + d, true); return v; } : () => { const v = D.getInt32(fp + o, true) + d | 0; D.setInt32(fp + o, v, true); return v; }; } }
    const at = place(w), get = peek[c], put = poke[c], add = WIDE(c) ? BigInt(d) : d, fix = wrap[c]; return () => { const a = at(), old = get(a), v = fix(old + add); put(a, v); return post ? old : v; };
  }

  // ---- values ----
  function val(e) {
    switch (e.op) {
      case 'k': { const v = e.v; return () => v; }
      case 'ret': return () => ret;
      case 'none': return () => 0;
      case 'var': case 'at': case 'idx': case 'pidx': case 'mem': {
        if (e.op === 'var' && e.v.val !== undefined) { const v = e.v.val; return () => v; }
        const w = where(e), t = e.t; if (isBlock(t)) return place(w);
        if (t.k === 'str') { const a = place(w); return () => S.get(a()) ?? ''; }
        if (t.k === 'obj') { const a = place(w); return () => O.get(a()) ?? stop(e, `This ${nameOf(t)} does not exist yet. A pointer to it needs new or & first.`); }
        return load(t.c, w);
      }
      case 'addr': return place(where(e.l));
      case 'conv': return change(e.from, e.t.c, val(e.e));
      case 'bin': return binary(e);
      case 'cmp': case 'and': case 'or': case 'not': case 'truth': { const f = test(e); return () => f() ? 1 : 0; }
      case 'neg': { const f = val(e.e), w = wrap[e.c]; return FLOAT(e.c) ? () => -f() : () => w(-f()); }
      case 'inv': { const f = val(e.e), w = wrap[e.c]; return () => w(~f()); }
      case 'sel': { const q = test(e.q), a = val(e.a), b = val(e.b); return () => q() ? a() : b(); }
      case 'comma': { const l = val(e.l), r = val(e.r); return () => { l(); return r(); }; }
      case 'list': { const a = e.a.map(val); return () => { for (const f of a) f(); return 0; }; }
      case 'set': { const t = e.l.t, r = val(e.r); if (t.k === 'str') { const a = place(where(e.l)); return () => { const v = grown(r(), e); S.set(a(), v); return v; }; } if (t.k === 'obj') { const a = place(where(e.l)); return () => { const v = r(); O.set(a(), v); return v; }; } return save(t.c, where(e.l), r); }
      case 'copy': { const a = place(where(e.l)), b = place(where(e.r)), size = e.t.size, more = pieces(e.t); return () => { const from = b(), to = a(); if (from !== to) { U8.copyWithin(to, from, from + size); for (const [o, box] of more) { const v = box.get(from + o); if (v === undefined) box.delete(to + o); else box.set(to + o, v); } } return to; }; }
      case 'zero': { const a = place(where(e.l)), size = e.l.t.size, more = pieces(e.l.t); return () => { const at = a(); U8.fill(0, at, at + size); for (const [o, box] of more) box.delete(at + o); return at; }; }
      case 'blob': { const a = place(where(e.l)), bytes = e.bytes; return () => { U8.set(bytes, a()); return 0; }; }
      case 'upd': return update(e);
      case 'inc': return step(e);
      case 'add': { const a = place(where(e.l)), r = val(e.r); return () => { const at = a(), v = grown((S.get(at) ?? '') + r(), e); S.set(at, v); return v; }; }
      case 'cat': { const l = val(e.l), r = val(e.r); return () => grown(l() + r(), e); }
      case 'gap': { const l = val(e.l), r = val(e.r), size = e.size; return () => Math.trunc((l() - r()) / size); }
      case 'text': return words(e);
      case 'cstr': { const p = val(e.e); if (e.n) { const n = val(e.n); return () => m.bytes(p(), n()); } return () => m.read(p()); }
      case 'keep': { const f = val(e.e); return () => m.keep(f()); }
      case 'char': { const s = val(e.e), i = val(e.i), w = wrap[e.t.c]; return () => { const v = s(), k = i(); return k < 0 || k >= v.length ? 0 : w(v.charCodeAt(k)); }; }
      case 'put': { const a = place(where(e.l)), i = val(e.i), r = val(e.r); return () => { const at = a(), k = i(), c = r(), s = S.get(at) ?? ''; if (k >= 0 && k < s.length) S.set(at, s.slice(0, k) + String.fromCharCode(c & 255) + s.slice(k + 1)); return c; }; }
      case 'change': { const at = place(where(e.l)), f = e.f.run, a = e.a.map(val); return () => { const p = at(); S.set(p, f(m, S.get(p) ?? '', ...a.map(g => g()))); return 0; }; }
      case 'lib': return library(e);
    }
    throw new Error(`no code for ${e.op}`);
  }
  function words(e) {
    const f = val(e.e), c = e.e.t.c;
    if (e.kind === 'c') return () => String.fromCharCode(f() & 255);
    if (e.kind === 'f') { const d = e.b ? val(e.b) : null; if (e.join || e.low) return () => { const n = d ? Math.max(0, d()) : 2, v = f(); return Number.isFinite(v) ? fixed(v, n, avr).padStart(e.join ? 4 : n + 2) : decimal(v, 0); }; return d ? () => decimal(f(), Math.max(0, d()), avr) : () => decimal(f(), 2, avr); }
    if (!e.b) return () => String(f()); const b = val(e.b); if (e.low) return () => integer(f(), b()).toLowerCase(); return WIDE(c) ? () => integer(f(), b()) : () => { const n = b(); return n === 0 ? String.fromCharCode(f() & 255) : integer(f(), n); };
  }
  function library(e) {
    const g = e.f, f = g.run, us = g.us?.[avr ? 0 : 1] ?? 0, a = e.a.map(val), [x, y, z, w] = a; let go;
    switch (a.length) { case 0: go = () => f(m); break; case 1: go = () => f(m, x()); break; case 2: go = () => f(m, x(), y()); break; case 3: go = () => f(m, x(), y(), z()); break; case 4: go = () => f(m, x(), y(), z(), w()); break; default: go = () => f(m, ...a.map(k => k())); }
    return us ? () => { C[0] += us; return go(); } : go;
  }

  // ---- calls ----
  const deep = e => stop(e, 'The memory is full because functions call each other without end. Check where a function calls itself.');
  const passer = (t, at, r, ref) => { if (ref) { const p = poke[avr ? 'u16' : 'u32']; return b => p(b + at, r()); } if (t.k === 'str') return b => { S.set(b + at, r()); }; if (t.k === 'obj') return b => { O.set(b + at, r()); }; if (isBlock(t)) { const size = t.size, more = pieces(t); return b => { const from = r(), to = b + at; U8.copyWithin(to, from, from + size); for (const [o, box] of more) { const v = box.get(from + o); if (v === undefined) box.delete(to + o); else box.set(to + o, v); } }; } if (t.c === 'i16') return b => { D.setInt16(b + at, r(), true); }; if (t.c === 'i32') return b => { D.setInt32(b + at, r(), true); }; const p = poke[t.c]; return b => p(b + at, r()); };
  function caller(q, i) {
    const frame = frames[i], top = room.stackEnd; after[i + 1] = 1;
    if (q.p) { const p = val(q.p), a = q.a.map((e, k) => passer(e.t, q.at[k], val(e))); return () => { const f = fns[p() - 1]; if (!f) stop(q, 'This pointer to a function is still empty.'); const n = fp + frame; if (n + f.frame > top || depth > 8000) deep(q); for (const s of a) s(n); calls[depth++] = pc; calls[depth++] = fp; fp = n; pc = f.entry; }; }
    const f = q.f, need = f.frame, self = f.self ? 1 : 0, a = q.a.map((e, k) => self && !k ? passer(e.t, 0, val(e)) : passer(f.params[k - self].t, f.params[k - self].at, val(e), f.params[k - self].ref)), entry = f.entry, [x, y] = a;
    const enter = n => { calls[depth++] = pc; calls[depth++] = fp; fp = n; pc = entry; };
    if (!a.length) return () => { const n = fp + frame; if (n + need > top || depth > 8000) deep(q); calls[depth++] = pc; calls[depth++] = fp; fp = n; pc = entry; };
    if (a.length === 1) return () => { const n = fp + frame; if (n + need > top || depth > 8000) deep(q); x(n); enter(n); };
    if (a.length === 2) return () => { const n = fp + frame; if (n + need > top || depth > 8000) deep(q); x(n); y(n); enter(n); };
    return () => { const n = fp + frame; if (n + need > top || depth > 8000) deep(q); for (const s of a) s(n); enter(n); };
  }
  // calls a function of the sketch from outside of its normal course: interrupts and answers of libraries
  function visit(id, args = [], done = null) {
    const f = fns[id - 1]; if (!f) return; const n = fp + frames[pc]; if (n + f.frame > room.stackEnd || depth > 8000) throw new Stop('The memory is full because functions call each other without end.', lines[pc]);
    f.params.forEach((p, i) => { const v = args[i] ?? 0; if (p.ref) poke[avr ? 'u16' : 'u32'](n + p.at, v); else if (p.t.k === 'str') S.set(n + p.at, String(v)); else if (p.t.k === 'obj') O.set(n + p.at, v); else if (!isBlock(p.t)) poke[p.t.c](n + p.at, WIDE(p.t.c) ? BigInt(v) : v); });
    visits.push({ pc, ret, done }); calls[depth++] = src.length; calls[depth++] = fp; fp = n; pc = f.entry;
  }

  // ---- instructions ----
  for (let i = 0; i < src.length; i++) {
    const q = src[i], to = q.to?.at;
    switch (q.i) {
      case 'do': code.push(val(q.e)); break;
      case 'go': code.push(() => { pc = to; }); break;
      case 'no': { const f = test(q.e); code.push(() => { if (!f()) pc = to; }); break; }
      case 'yes': { const f = test(q.e); code.push(() => { if (f()) pc = to; }); break; }
      case 'next': { const f = val(q.e), t = test(q.q); code.push(() => { f(); if (t()) pc = to; }); break; }
      case 'pick': { const f = val(q.e), map = new Map([...q.map].map(([v, l]) => [v, l.at])), other = q.other.at; code.push(() => { pc = map.get(Number(f())) ?? other; }); break; }
      case 'call': code.push(caller(q, i)); break;
      case 'end': { if (q.e) { const f = val(q.e); code.push(() => { ret = f(); fp = calls[--depth]; pc = calls[--depth]; }); } else code.push(() => { fp = calls[--depth]; pc = calls[--depth]; }); break; }
      case 'wait': { const f = val(q.e); code.push(() => { const v = f(); if (v === m.WAIT) pc--; else ret = v; }); break; }
      case 'back': { const f = val(q.e); code.push(() => { const v = f(); if (v && typeof v === 'object') { ret = v.v ?? 1; visit(v.f, v.a, v.done); } else ret = v ?? 0; }); break; }
      case 'zero': code.push(() => { C[0] = 0; }); break;
    }
  }
  // the instruction behind the last one: a visit is over
  code.push(() => { const v = visits.pop(); pc = v.pc; ret = v.ret; v.done?.(); });
  return {
    lines, visit, get pc() { return pc; }, get fp() { return fp; }, get safe() { return !after[pc]; }, get visiting() { return visits.length > 0; },
    go(max) { let n = 0; while (C[0] < C[1] && n < max) { n++; C[0] += tick; code[pc++](); } return n; },
  };
}
