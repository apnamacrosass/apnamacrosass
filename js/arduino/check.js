// Step 4 of the interpreter: looks up every name, checks every type and turns the tree into a flat list of instructions.
// The machine executes the list one by one and can stop between any two of them. Calls of the sketch's own functions
// are therefore never hidden inside an expression: lift() puts each of them into an instruction of its own.
import { fail } from './lex.js';
import { isNumber, isWhole, isText, isChar, isBlock, same, nameOf, calc, convert, compare, range, wrap } from './types.js';
import { nearest } from './hints.js';

// which properties of a node hold further nodes
const KIDS = { at: ['p'], idx: ['b', 'i'], pidx: ['p', 'i'], mem: ['b'], addr: ['l'], conv: ['e'], bin: ['l', 'r'], cmp: ['l', 'r'], neg: ['e'], inv: ['e'], not: ['e'], truth: ['e'], and: ['l', 'r'], or: ['l', 'r'], sel: ['q', 'a', 'b'], set: ['l', 'r'], upd: ['l', 'r'], inc: ['l'], add: ['l', 'r'], text: ['e', 'b'], cat: ['l', 'r'], char: ['e', 'i'], put: ['l', 'i', 'r'], cstr: ['e', 'n'], keep: ['e'], zero: ['l'], blob: ['l'], comma: ['l', 'r'], lib: ['a'], call: ['a'], via: ['p', 'a'], change: ['l', 'a'], list: ['a'] };
const PLACE = new Set(['var', 'at', 'idx', 'pidx', 'mem']);

export function check(ast, { T, lib, room, headers, unknown: hint }) {
  const types = new Map(), globals = new Map(), fns = new Map(), list = [], code = [], image = [], warnings = [], texts = new Map(), esp = !T.avr;
  let globalAt = room.data, textAt = room.text, ram = 0, scopes = null, cur = null, mark = -1;
  const warn = (at, text) => { if (!warnings.some(w => w.line === at.line && w.text === text)) warnings.push({ line: at.line, column: at.col, text }); };

  // ---- small builders ----
  const N = (op, t, at, more) => { const n = { op, t, line: at.line, col: at.col, calls: false, ...more }; n.calls ||= (KIDS[op] ?? []).some(k => Array.isArray(n[k]) ? n[k].some(x => x.calls) : n[k]?.calls); return n; };
  const K = (t, v, at) => ({ op: 'k', t, v, line: at.line, col: at.col, calls: false });
  const NONE = at => ({ op: 'none', t: T.void, line: at.line, col: at.col, calls: false });
  const V = (v, at) => v.ref ? N('at', v.t, at, { p: { op: 'var', t: T.ptr(v.t), v, line: at.line, col: at.col, calls: false }, name: v.name }) : { op: 'var', t: v.t, v, line: at.line, col: at.col, calls: false };
  const literal = text => { if (!texts.has(text)) { texts.set(text, textAt); image.push([textAt, text + '\0']); textAt += text.length + 1; if (textAt > room.end) fail({ line: 1, col: 1 }, 'The texts and tables of this program are too long for the simulator.'); } return texts.get(text); };
  const up = (n, a) => Math.ceil(n / a) * a;

  // ---- instructions ----
  const label = () => ({ at: -1 }), put = l => { l.at = mark = code.length; };
  const holds = (e, node) => e === node || (e && KIDS[e.op]?.some(k => Array.isArray(e[k]) ? e[k].some(x => holds(x, node)) : holds(e[k], node)));
  function emit(i, line, more = {}) {
    const last = code.at(-1), q = { i, line, ...more };
    // the value of the call just before needs no place in memory when this instruction uses it at once
    if (last?.save && mark !== code.length && [q.e, q.q, q.p, ...(q.a ?? [])].some(e => holds(e, last.save))) { code.pop(); last.save.op = 'ret'; }
    code.push(q); return q;
  }
  const slot = t => { const at = up(cur.size, T.align(t)); cur.size = at + t.size; cur.max = Math.max(cur.max, cur.size); return at; };
  const temp = (t, at) => V({ name: '', t, at: slot(t) }, at);
  const store = (l, r) => N(isBlock(l.t) ? 'copy' : 'set', l.t, r, { l, r, calls: l.calls || r.calls });
  function hold(e) { if (e.t.k === 'void') return NONE(e); const n = temp(e.t, e); emit('do', e.line, { e: store(n, { op: 'ret', t: e.t, line: e.line, col: e.col, calls: false }), save: n }); return n; }
  function lift(e) {
    if (!e?.calls) return e;
    const c = { ...e, calls: false };
    if (e.op === 'and' || e.op === 'or') { const n = temp(T.bool, e), end = label(); emit('do', e.line, { e: store(n, lift(e.l)) }); emit(e.op === 'and' ? 'no' : 'yes', e.line, { e: n, to: end }); emit('do', e.line, { e: store(n, lift(e.r)) }); put(end); return n; }
    if (e.op === 'sel') { const n = e.t.k === 'void' ? null : temp(e.t, e), other = label(), end = label(); jump(e.q, other, false); if (n) emit('do', e.line, { e: store(n, lift(e.a)) }); else run(e.a); emit('go', e.line, { to: end }); put(other); if (n) emit('do', e.line, { e: store(n, lift(e.b)) }); else run(e.b); put(end); return n ?? NONE(e); }
    if (e.op === 'comma') { run(e.l); return lift(e.r); }
    if (e.op === 'list') { e.a.forEach(run); return NONE(e); }
    for (const k of KIDS[e.op] ?? ['l', 'r']) c[k] = Array.isArray(e[k]) ? e[k].map(lift) : lift(e[k]);
    if (e.op === 'call' || e.op === 'via') { emit('call', e.line, { f: e.f, p: c.p, a: c.a, at: e.at }); return hold(e); }
    if (e.op === 'lib' && (e.f.wait || e.f.back)) { emit(e.f.wait ? 'wait' : 'back', e.line, { e: c }); return hold(e); }
    return c;
  }
  // an expression whose value nobody needs
  function run(e) {
    if (e.op === 'none' || e.op === 'k' || (PLACE.has(e.op) && !e.calls)) return;
    if (e.op === 'comma') { run(e.l); run(e.r); }
    else if (e.op === 'list') e.a.forEach(run);
    else if (e.op === 'sel' && (e.calls || e.t.k === 'void')) { const other = label(), end = label(); jump(e.q, other, false); run(e.a); emit('go', e.line, { to: end }); put(other); run(e.b); put(end); }
    else if ((e.op === 'and' || e.op === 'or') && e.calls) { const end = label(); jump(e.l, end, e.op === 'or'); run(e.r); put(end); }
    else if (e.op === 'call' || e.op === 'via') { const p = lift(e.p), a = e.a.map(lift); emit('call', e.line, { f: e.f, p, a, at: e.at }); }
    else if (e.op === 'lib' && (e.f.wait || e.f.back)) emit(e.f.wait ? 'wait' : 'back', e.line, { e: { ...e, calls: false, a: e.a.map(lift) } });
    else emit('do', e.line, { e: lift(e) });
  }
  function jump(e, to, when) {
    if (e.op === 'k') { if (!!e.v === when) emit('go', e.line, { to }); return; }
    if (e.op === 'not') return jump(e.e, to, !when);
    if (e.calls && (e.op === 'and' || e.op === 'or')) {
      if ((e.op === 'and') !== when) { jump(e.l, to, when); jump(e.r, to, when); } else { const skip = label(); jump(e.l, skip, !when); jump(e.r, to, when); put(skip); }
      return;
    }
    emit(when ? 'yes' : 'no', e.line, { e: lift(e), to });
  }

  // ---- types written in the sketch ----
  function base(q) {
    const own = types.get(q.base) ?? T.named.get(q.base); if (own) return own;
    const cls = lib.classes.get(q.base); if (!cls) fail(q, hint(q.base, 'type'));
    if (cls.from && !cls.from.some(h => headers.has(h))) fail(q, `“${q.base}” belongs to a library. Write #include <${lib.header(cls)}> at the top of the program.`);
    return cls.type;
  }
  function whole(n, what) { const e = value(n); if (e.op !== 'k' || !isWhole(e.t)) fail(n, `${what} must be a fixed whole number, for example 10 or a const int.`); return Number(e.v); }
  function typeOf(q, auto) {
    let t = q.base === 'auto' ? auto ?? fail(q, 'With auto the variable needs a value at once, for example auto x = 5;') : base(q); if (q.base === 'auto') return t;
    for (let i = 0; i < q.ptr; i++) t = T.ptr(t);
    if (q.fp) { t = T.fn(t, q.fp.map(p => typeOf(p.type))); return dims(t, q.dims); }
    if (q.array) return T.ptr(dims(t, q.inner ?? []));
    return dims(t, q.dims);
  }
  function dims(t, d) { for (let i = d.length - 1; i >= 0; i--) { let n = null; if (d[i]) { n = whole(d[i], 'The number of places in an array'); if (n < 1) fail(d[i], `An array needs at least 1 place, not ${n}.`); } else if (i) fail(d[1] ?? t, 'Only the first [ ] of an array may be empty.'); if (t.k === 'void') fail(d[i], 'An array of void is not possible.'); t = T.arr(t, n); } return t; }

  function struct(def) {
    if (types.has(def.name)) fail(def, `The name ${def.name} is already used for another type.`);
    const t = { k: 'struct', c: 'A', name: def.name, size: 0, align: 1, fields: new Map(), fns: new Map(), makers: [], line: def.line, base: null }; types.set(def.name, t);
    if (def.base) { const b = types.get(def.base); if (b?.k !== 'struct') fail(def, `${def.base} is not a struct or class of this program.`); t.base = b; t.size = b.size; t.align = b.align; for (const [k, f] of b.fields) t.fields.set(k, f); for (const [k, l] of b.fns) t.fns.set(k, [...l]); }
    for (const f of def.fields) {
      const q = typeOf(f.type); if (q === t) fail(f, `${def.name} cannot contain itself. Use a pointer ${def.name}*.`); if (q.k === 'void') fail(f, 'A variable cannot have the type void.'); if (q.k === 'arr' && !q.n) fail(f, `Inside ${def.name} an array needs its number of places, for example ${f.name}[10].`);
      if (t.fields.has(f.name) && !t.base?.fields.has(f.name)) fail(f, `“${f.name}” exists twice in ${def.name}.`);
      if (f.static) { const v = { name: `${def.name}::${f.name}`, t: q, g: true, at: global(q, f), line: 0 }; t.fields.set(f.name, { name: f.name, t: q, fixed: v }); if (f.init) later.push([v, f]); continue; }
      const a = T.align(q), off = def.union ? 0 : up(t.size, a); t.align = Math.max(t.align, a); t.fields.set(f.name, { name: f.name, t: q, off, init: f.init, line: f.line }); t.size = def.union ? Math.max(t.size, q.size) : off + q.size;
    }
    t.size = Math.max(1, up(t.size, t.align));
    for (const f of def.fns) { if (f.d) { if (f.d === 'fn') announce({ ...f, owner: def.name }); else item(f); } }
  }
  function enumeration(def) {
    const t = { ...(def.base ? T.named.get(def.base) ?? T.int : T.int), k: 'enum', name: def.name, cls: def.cls, items: new Map() }; types.set(def.name, t); let next = 0;
    for (const i of def.items) { if (i.e) next = whole(i.e, 'The value of an enum name'); if (t.items.has(i.name)) fail(i, `“${i.name}” exists twice in this enum.`); t.items.set(i.name, next); if (!def.cls) { const old = globals.get(i.name); if (old) fail(i, `The name “${i.name}” already exists${old.line ? ` (line ${old.line})` : ''}. Choose another one.`); (scopes ? scopes.at(-1) : globals).set(i.name, { name: i.name, t, g: true, const: true, val: next, line: i.line }); } next++; }
  }

  // ---- functions of the sketch ----
  function announce(d) {
    const self = d.owner ? types.get(d.owner) : null; if (d.owner && self?.k !== 'struct') fail(d, `${d.owner} is not a struct or class of this program.`);
    const f = { name: d.name, line: d.line, col: d.col, body: d.body, inits: d.inits, self, maker: d.maker, params: [], id: 0, captures: d.captures };
    let at = 0; if (self) at = T.ptr(self).size; const names = new Set();
    for (const p of d.params) {
      let t = typeOf(p.type); const ref = p.type.ref; if (t.k === 'arr') t = T.ptr(t.of); if (t.k === 'void') fail(p, 'A value of a function cannot have the type void.');
      if (p.name && names.has(p.name)) fail(p, `“${p.name}” is used twice between the ( ).`); names.add(p.name);
      const lies = ref ? T.ptr(t) : t; at = up(at, T.align(lies)); f.params.push({ name: p.name, t, ref, soft: ref && p.type.const, def: p.def, at, line: p.line, col: p.col, const: p.type.const && !p.type.ptr && !p.type.array }); at += lies.size;
    }
    f.top = at; f.ret = d.type ? typeOf(d.type) : T.void; if (f.ret.k === 'arr') fail(d, 'A function cannot give back a whole array. Use a pointer or a struct.');
    const pool = d.maker ? self.makers : self ? self.fns.get(d.name) ?? self.fns.set(d.name, []).get(d.name) : fns.get(d.name) ?? fns.set(d.name, []).get(d.name);
    const twin = pool.find(o => o.params.length === f.params.length && o.params.every((p, i) => same(p.t, f.params[i].t) && p.ref === f.params[i].ref) && (o.self === self));
    if (twin) {
      if (twin.body && f.body) fail(d, `The function ${d.name}() exists twice: line ${twin.line} and line ${d.line}. Delete or rename one of them.`);
      if (f.body) { twin.params.forEach((p, i) => { p.name = f.params[i].name; p.line = f.params[i].line; p.const = f.params[i].const; p.def ??= f.params[i].def; }); Object.assign(twin, { body: f.body, line: f.line, col: f.col, inits: f.inits }); } return twin;
    }
    const inherited = self && !d.maker ? pool.findIndex(o => o.self !== self && o.params.length === f.params.length) : -1; if (inherited >= 0) pool.splice(inherited, 1);
    list.push(f); f.id = list.length; pool.push(f); return f;
  }
  const sign = f => `${f.name}(${f.params.map(p => `${nameOf(p.t)}${p.ref ? '&' : ''} ${p.name ?? ''}`.trim()).join(', ')})`;
  const amount = n => n === 1 ? '1 value' : `${n} values`;
  function pick(pool, args, at, name) {
    const fit = pool.filter(f => args.length <= f.params.length && args.length >= f.params.filter(p => !p.def).length);
    if (!fit.length) { const f = pool[0]; fail(at, pool.length > 1 ? `No function ${name}() takes ${amount(args.length)}. Known are ${pool.map(sign).join(' and ')}.` : f.params.length ? `${name}() needs ${amount(f.params.length)} between the ( ), but you gave ${args.length || 'none'}. Write ${sign(f)}.` : `${name}() takes no value between the ( ), but you gave ${args.length}.`); }
    if (fit.length === 1) return fit[0];
    const cost = f => args.reduce((s, a, i) => s + distance(a.t, f.params[i].t), 0); return fit.reduce((a, b) => cost(b) < cost(a) ? b : a);
  }
  const distance = (a, b) => { if (a.k === 'arr') a = T.ptr(a.of); if (same(a, b)) return 0; if (isNumber(a) && isNumber(b)) return a.k === 'enum' ? 1 : (a.k === 'flt') !== (b.k === 'flt') ? 4 : b === T.int && a.rank < 3 ? 1 : 2 + (b.rank < a.rank ? 1 : 0); if (b.k === 'str' && isText(a)) return 2; if (a.k === 'ptr' && b.k === 'ptr') return b.to.k === 'void' ? 3 : 50; return 1000; };
  function callOwn(f, args, at, self) {
    if (!f.body && !list.some(o => o === f && o.body)) uses.push([f, at]);
    const a = f.params.map((p, i) => { const e = args[i] ?? value(p.def); if (!p.ref) return convertTo(e, p.t, `${f.name}()`); if (PLACE.has(e.op) && (same(e.t, p.t) || derived(e.t, p.t))) { touch(e); return address(e); } if (!p.soft) fail(e, `${f.name}() changes this value (${nameOf(p.t)}&), so it needs a variable of the type ${nameOf(p.t)} here.`); const n = temp(p.t, e); return N('comma', T.ptr(p.t), e, { l: store(n, convertTo(e, p.t, `${f.name}()`)), r: address(n) }); });
    return N('call', f.ret, at, { f, a: self ? [self, ...a] : a, calls: true });
  }
  const derived = (a, b) => { for (let t = a; t?.k === 'struct'; t = t.base) if (t === b) return true; return false; };
  const uses = [], later = [], serial = { begun: false, used: null };

  // ---- names ----
  function find(name) { if (scopes) for (let i = scopes.length - 1; i >= 0; i--) { const v = scopes[i].get(name); if (v) return v; } return null; }
  const here = at => N('at', cur.self, at, { p: V(cur.this, at) });
  function field(l, name, at) { const f = l.t.fields.get(name); if (!f) return null; return f.fixed ? V(f.fixed, at) : N('mem', f.t, at, { b: l, off: f.off, name }); }
  function identifier(n, keep) {
    if (n.of) return member(n);
    const local = n.top ? null : find(n.name), v = local ?? (!n.top && cur?.self?.fields.has(n.name) ? null : globals.get(n.name));
    if (v) {
      if (!local && v.line > n.line && !v.any) fail(n, `“${n.name}” is used here, but it is created only in line ${v.line}. Move that line above this one.`);
      if (v.val !== undefined && !keep) return K(v.t, v.val, n);
      if (v.fresh && !keep && !isBlock(v.t)) { warn(n, `“${n.name}” has no value yet when it is used here. Give it one: ${nameOf(v.t)} ${n.name} = 0;`); v.fresh = false; }
      return V(v, n);
    }
    if (cur?.self) { const f = field(here(n), n.name, n); if (f) return f; }
    const c = lib.constants.get(n.name); if (c) { if (c.from && !headers.has(c.from)) fail(n, `“${n.name}” belongs to a library. Write #include <${c.from}> at the top of the program.`); return K(T.named.get(c.t) ?? T[c.t], c.v, n); }
    const o = lib.objects.get(n.name); if (o) { const cls = lib.classes.get(o.cls); if (o.from && !o.from.some(h => headers.has(h))) fail(n, o.from.includes('WiFi.h') && T.avr ? 'The Arduino Uno has no WiFi. Choose the ESP32 board for this program.' : `“${n.name}” belongs to a library. Write #include <${o.from[0]}> at the top of the program.`); return V({ name: n.name, t: cls.type, g: true, at: o.at }, n); }
    if (fns.has(n.name)) { const f = fns.get(n.name)[0]; return { ...K(T.fn(f.ret, f.params.map(p => p.t)), f.id, n), own: f }; }
    if (lib.functions.has(n.name)) fail(n, `${n.name} is a function. Write it with parentheses: ${n.name}( ).`);
    const away = ast.locals.filter(l => l.name === n.name);
    if (away.length) { const same = away.find(l => l.fn === cur?.name) , l = same ?? away[0]; fail(n, same ? l.line > n.line ? `“${n.name}” is used here, but it is created only in line ${l.line}.` : `“${n.name}” exists only inside the { } where it is created (line ${l.line}). Create it before that block.` : `“${n.name}” is created inside ${l.fn}() (line ${l.line}) and is only known there. Create it above setup(), then every function can use it.`); }
    fail(n, unknown(n.name, 'name'));
  }
  function unknown(name, what) {
    const pool = [...(scopes ?? []).flatMap(s => [...s.keys()]), ...globals.keys(), ...(cur?.self?.fields.keys() ?? []), ...(what === 'function' ? [...fns.keys(), ...lib.functions.keys(), ...lib.macros] : [...lib.constants.keys(), ...lib.objects.keys(), ...fns.keys(), 'true', 'false'])];
    return hint(name, what, pool);
  }
  function member(n) {
    const t = types.get(n.of), v = t?.k === 'enum' ? t.items.get(n.name) : t?.k === 'struct' ? t.fields.get(n.name)?.fixed : undefined;
    if (v === undefined) fail(n, t ? `“${n.name}” does not exist in ${n.of}.${near(n.name, t.k === 'enum' ? t.items.keys() : t.fields.keys())}` : hint(n.of, 'type')); return t.k === 'enum' ? K(t, v, n) : V(v, n);
  }
  const near = (name, pool) => { const best = nearest(name, pool); return best ? ` Did you mean ${best}?` : ''; };

  // ---- conversions ----
  const promote = e => { const t = e.t; return t.rank < 3 ? number(e, t.c === 'u16' && T.avr ? T.uint : T.int) : t.k === 'enum' ? { ...e, t: T.int.c === t.c ? T.int : t } : e; };
  function common(a, b) {
    if (a.k === 'flt' || b.k === 'flt') return a.k !== 'flt' ? b : b.k !== 'flt' ? a : a.rank >= b.rank ? a : b;
    const p = t => t.rank < 3 ? t.c === 'u16' && T.avr ? T.uint : T.int : t.k === 'enum' ? T.int : t; a = p(a); b = p(b);
    if (a.signed === b.signed) return a.rank >= b.rank ? a : b; const u = a.signed ? b : a, s = a.signed ? a : b;
    return u.rank >= s.rank ? u : s.size > u.size ? s : s.rank === 4 ? T.ulong : s.rank === 5 ? T.ullong : T.uint;
  }
  function number(e, t, loud) {
    if (t.bool) return truth(e, t);
    if (e.op === 'k') { const v = convert(e.t.c, t.c, e.v, T.avr); if (loud && isWhole(e.t) && t.k === 'int' && v != e.v && !(e.v < 0 && !t.signed)) { const [a, b] = range(t.c); warn(e, `${e.v} does not fit into ${nameOf(t)} (${a} to ${b}). It becomes ${v}.`); } return K(t, v, e); }
    return e.t.c === t.c ? { ...e, t } : N('conv', t, e, { e, from: e.t.c });
  }
  function truth(e, t = T.bool) {
    if (e.t.bool) return e; if (e.op === 'k') return K(t, e.v ? 1 : 0, e);
    if (e.t.k === 'arr') return K(t, 1, e); if (e.t.k === 'str') return N('comma', t, e, { l: e, r: K(t, 1, e) });
    if (e.t.k === 'obj') { const f = e.t.cls.truth; return f ? N('lib', t, e, { f, a: [e] }) : K(t, 1, e); }
    if (e.t.k === 'void') nothing(e); if (e.t.k === 'struct') fail(e, `A whole ${e.t.name} is neither true nor false. Compare one of its values.`);
    return N('truth', t, e, { e });
  }
  const nothing = e => fail(e, e.f?.name ? `${e.f.name}() is void: it gives nothing back, so there is no value to use here.` : 'This gives nothing back, so there is no value to use here.');
  function convertTo(e, t, why) {
    const f = e.t; if (f.k === 'void') nothing(e);
    if (isNumber(t)) {
      if (isNumber(f)) return number(e, t, true);
      if (t.bool && (f.k === 'ptr' || f.k === 'obj')) return truth(e, t);
      if (f.k === 'str') fail(e, `This is a String, but ${why} needs a number (${nameOf(t)}). Write .toInt() or .toFloat() behind the String.`);
      if (isText(f)) fail(e, isChar(t) && (e.text?.length ?? 1) === 1 ? `One character stands in single quotes: '${e.text ?? 'A'}'. Double quotes "…" make a text.` : `This is a text, but ${why} needs a number (${nameOf(t)}).`);
      if (e.own) fail(e, `${e.own.name} is a function. Write ${e.own.name}() with parentheses to get its value.`);
      if (e.was) fail(e, `This is a whole array, but ${why} needs one number. Choose one place with [ ].`);
      fail(e, `${nameOf(f)} cannot be changed into ${nameOf(t)} here.`);
    }
    if (t.k === 'str') { if (f.k === 'str') return e; if (isText(f)) return toText(e); if (isNumber(f)) fail(e, 'A number does not become a String by itself. Write String( ) around it.'); fail(e, `${nameOf(f)} cannot be changed into a String.`); }
    if (t.k === 'ptr') {
      const d = decay(e); if (d.op === 'k' && Number(d.v) === 0 && !d.own) return K(t, 0, e);
      if (d.t.k === 'ptr') {
        if (t.to.k === 'fn') { if (d.t.to.k !== 'fn') fail(e, 'The name of a function is needed here.'); if (d.t.to.params.length !== t.to.params.length) fail(e, `The function given here must take ${amount(t.to.params.length)}, not ${d.t.to.params.length}.`); return d; }
        if (same(d.t.to, t.to) || t.to.k === 'void' || d.t.to.k === 'void' || derived(d.t.to, t.to) || (isChar(d.t.to) && isChar(t.to)) || t.to.k === 'fn') return { ...d, t };
        fail(e, `The types do not match: ${why} needs ${nameOf(t)}, but this is ${nameOf(d.t)}.`);
      }
      if (f.k === 'str') fail(e, `${why} needs a text of the type ${nameOf(t)}. Write .c_str() behind the String.`);
      if (isNumber(f)) fail(e, isText(t) ? `${why} needs a text, but this is a number.` : `${why} needs a pointer (an address such as &x), not a number.`);
      if (t.to && same(f, t.to)) fail(e, `${why} needs an address. Write & before the name.`);
    }
    if (same(f, t) || derived(f, t)) return e;
    if (t.k === 'struct') { const fit = t.makers.filter(m => m.params.length && m.params.filter(p => !p.def).length <= 1); if (fit.length) return construct(t, [e], e); }
    if (t.k === 'obj' && t.cls.make) return build(t, [e], e);
    fail(e, `${nameOf(f)} cannot be changed into ${nameOf(t)}.`);
  }
  function decay(e) { if (e.op === 'var' && e.v.val !== undefined) return K(e.t, e.v.val, e); if (e.t.k !== 'arr') return e; return { ...address(e), t: T.ptr(e.t.of), text: e.text, was: e.t }; }
  function address(l) {
    if (l.op === 'at') return { ...l.p, t: T.ptr(l.t) };
    if (l.op === 'comma') return N('comma', T.ptr(l.t), l, { l: l.l, r: address(l.r) });
    if (!PLACE.has(l.op)) { const n = temp(l.t, l); return N('comma', T.ptr(l.t), l, { l: store(n, l), r: address(n) }); }
    if (l.op === 'var') { settle(l.v, l); if (l.v.g) return { ...K(T.ptr(l.t), l.v.at, l), text: l.text, named: l.v.name }; }
    return N('addr', T.ptr(l.t), l, { l });
  }
  // a const number lives only in the program; when somebody wants its address it gets a place in memory
  function settle(v, at) { if (v.val === undefined || v.placed) return; v.placed = v.g = true; v.at = global(v.t, at); image.push([v.at, bytesOf([{ off: 0, e: K(v.t, v.val, at) }], v.t.size)]); }
  // the text that print() and + make of a value
  function toText(e, how, join) {
    const t = e.t;
    if (t.k === 'str') return e; if (t.k === 'void') nothing(e);
    if (e.own) fail(e, `${e.own.name} is a function. Write ${e.own.name}() with parentheses to get its value.`);
    if (t.k === 'obj' && t.cls.text) return N('lib', T.String, e, { f: t.cls.text, a: [e] });
    if (isText(t)) return e.text !== undefined ? K(T.String, e.text, e) : N('cstr', T.String, e, { e: decay(e), n: null });
    if (!isNumber(t)) fail(e, t.k === 'arr' ? 'A whole array cannot be shown at once. Show each place in a for loop.' : t.k === 'struct' ? `A whole ${t.name} cannot be shown at once. Show its values one by one${t.fields.size ? `, for example .${[...t.fields.keys()][0]}` : ''}.` : t.k === 'ptr' ? 'This is an address. Write * before it to get the value behind it.' : `${nameOf(t)} cannot be changed into a text.`);
    const kind = t.k === 'flt' ? 'f' : t.letter && !how ? 'c' : 'i';
    if (how && !isNumber(how.t)) fail(how, 'The second value must be a number: the count of decimals or DEC, HEX, OCT, BIN.');
    return N('text', T.String, e, { e, kind, b: how ? number(how, T.int) : null, join });
  }

  // ---- expressions ----
  const value = n => { const e = expression(n); if (e.t.k === 'void') nothing(e); return decay(e); };
  function touch(e) { for (let l = e; l; l = l.b) { if (l.op === 'var') { l.v.fresh = false; break; } if (l.op === 'at' && l.p?.op === 'var') { break; } } }
  function changeable(e, n, how) {
    if (!PLACE.has(e.op)) fail(n, n.x === 'call' ? 'The result of a function cannot be changed. Store it in a variable first.' : `Only a variable can stand on the left side of ${how}.`);
    for (let l = e; l; l = l.b) { const v = l.op === 'var' ? l.v : l.op === 'at' && l.p.op === 'var' ? l.p.v : null; if (v?.const) fail(n, `“${v.name}” is const, so it cannot be changed. Delete the word const${v.line ? ` in line ${v.line}` : ''} or use another variable.`); if (l.op !== 'mem' && l.op !== 'idx') break; }
    touch(e); return e;
  }
  function expression(n, keep) {
    switch (n.x) {
      case 'num': return numeral(n);
      case 'chr': return K(T.char, wrap[T.char.c](n.v), n);
      case 'bool': return K(T.bool, n.v, n);
      case 'null': return K(T.ptr(T.void), 0, n);
      case 'str': return { ...V({ name: 'text', t: T.arr(T.char, n.v.length + 1), g: true, at: literal(n.v), const: true, line: 0 }, n), text: n.v };
      case 'id': return identifier(n, keep);
      case 'this': if (!cur?.self) fail(n, '“this” exists only inside the functions of a struct or class.'); return V(cur.this, n);
      case 'comma': { const l = expression(n.l), r = expression(n.r); return N('comma', r.t, n, { l, r }); }
      case 'set': return assign(n);
      case 'sel': return choose(n);
      case 'bin': return binary(n);
      case 'un': return unary(n);
      case 'inc': return step(n);
      case 'cast': return cast(n);
      case 'make': return make(n);
      case 'size': return K(T.uint, (n.type ? typeOf(n.type) : expression(n.e, true).t).size, n);
      case 'idx': return index(n);
      case 'mem': return part(n);
      case 'call': return call(n);
      case 'lambda': return lambda(n);
      case 'list': return fail(n, 'A list in { } is only possible when a variable is created, for example int a[] = {1, 2, 3};');
      case 'new': return create(n);
      case 'del': { const e = value(n.e); if (e.t.k !== 'ptr') fail(n, 'delete needs a pointer that came from new.'); return N('lib', T.void, n, { f: lib.functions.get('free')[0], a: [e] }); }
    }
    fail(n, 'This expression is not part of this simulator.');
  }
  function numeral(n) {
    if (n.real) { const t = n.end.includes('f') ? T.float : T.double; return K(t, wrap[t.c](n.v), n); }
    const u = n.end.includes('u'), l = n.end.replace(/[^l]/g, '').length, v = BigInt(n.v);
    for (const t of l > 1 ? [T.llong, T.ullong] : l ? [T.long, T.ulong, T.llong, T.ullong] : [T.int, T.uint, T.long, T.ulong, T.llong, T.ullong]) {
      if (t.signed ? u : !u && !n.free) continue; const bits = BigInt(t.size * 8 - (t.signed ? 1 : 0)); if (v < 1n << bits) return K(t, t.size === 8 ? v : Number(v), n);
    }
    fail(n, `The number ${n.v} is too big for every type.`);
  }
  function assign(n) {
    if (n.o === '=' && n.l.x === 'idx') { const b = expression(n.l.b, true); if (b.t.k === 'obj' && b.t.cls.at) return N('lib', T.void, n, { f: b.t.cls.at.put, a: [b, number(value(n.l.i), T.int), number(value(n.r), T.int)] }); }
    const l = expression(n.l, true);
    if (l.op === 'char') { if (n.o !== '=') fail(n, 'Change one character of a String with s[i] = x.'); changeable(l.e, n.l, n.o); return N('put', T.char, n, { l: l.e, i: l.i, r: convertTo(value(n.r), T.char, 'one character') }); }
    changeable(l, n.l, n.o); const t = l.t;
    if (n.r.x === 'list') { if (t.k !== 'struct') fail(n.r, 'A list in { } can only be given when an array is created. Later set each place: a[0] = 1;'); return assignList(l, n.r); }
    if (t.k === 'arr') fail(n, isChar(t.of) ? 'A char array cannot be filled with = here. Use strcpy(name, "text") or a String.' : 'A whole array cannot be copied with =. Copy each place in a for loop.');
    if (n.o === '=') { const r = value(n.r); if (t.k === 'obj') { if (!same(r.t, t)) fail(n, `${nameOf(r.t)} cannot be stored in ${nameOf(t)}.`); return N('set', t, n, { l, r }); } return store(l, convertTo(r, t, l.name ?? l.v?.name ? `“${l.name ?? l.v.name}”` : 'this variable')); }
    const o = n.o.slice(0, -1), r = value(n.r);
    if (t.k === 'str') { if (o !== '+') fail(n, `A String knows only = and +=, not ${n.o}`); return N('add', t, n, { l, r: toText(r, null, true) }); }
    if (t.k === 'ptr') { if ((o !== '+' && o !== '-') || !isWhole(r.t)) fail(n, 'A pointer can only be moved by a whole number.'); return N('upd', t, n, { o, c: t.c, l, r: scaled(r, t.to.size, t) }); }
    if (!isNumber(t)) fail(n, `${nameOf(t)} cannot be used with ${n.o}`);
    if (!isNumber(r.t)) convertTo(r, t, 'this variable');
    if ('%&|^<<>>'.includes(o) && (t.k === 'flt' || r.t.k === 'flt')) fail(n, `${n.o} works only with whole numbers.`);
    if ((o === '/' || o === '%') && r.op === 'k' && !r.v && r.t.k !== 'flt' && t.k !== 'flt') fail(n.r, 'Division by zero is not possible.');
    const c = o === '<<' || o === '>>' ? promote(K(t, 0, n)).t : common(t, r.t); return N('upd', t, n, { o, c: c.c, l, r: o === '<<' || o === '>>' ? number(r, T.int) : number(r, c) });
  }
  const assignList = (l, n) => { const parts = []; fill(l.t, { items: [n], i: 0 }, 0, parts); return N('list', l.t, n, { a: [N('zero', T.void, n, { l }), ...parts.map(p => store(spot(l, p), p.e))] }); };
  const spot = (l, p) => N('mem', p.t, p.e, { b: l, off: p.off });
  const scaled = (e, size, t) => { const i = number(promote(e), t.c === 'u16' ? T.int : T.int); return i.op === 'k' ? K(T.int, i.v * size, e) : size === 1 ? i : N('bin', T.int, e, { o: '*', c: T.int.c, l: i, r: K(T.int, size, e) }); };
  function choose(n) {
    const q = truth(value(n.q)); let a = expression(n.a), b = expression(n.b);
    if (a.t.k === 'void' || b.t.k === 'void') return N('sel', T.void, n, { q, a, b, calls: true });
    a = decay(a); b = decay(b); let t;
    if (isNumber(a.t) && isNumber(b.t)) { t = same(a.t, b.t) ? a.t : common(a.t, b.t); a = number(a, t); b = number(b, t); }
    else if (a.t.k === 'str' || b.t.k === 'str') { t = T.String; a = convertTo(a, t, 'this value'); b = convertTo(b, t, 'this value'); }
    else if (isNumber(a.t) !== isNumber(b.t)) fail(n, 'The two values around the : must have the same type, for example two numbers or two texts.');
    else { t = a.t; b = convertTo(b, t, 'this value'); }
    if (q.op === 'k') return q.v ? a : b; return N('sel', t, n, { q, a, b });
  }
  const zero = () => 'Division by zero is not possible.';
  function binary(n) {
    const o = n.o;
    if (o === '&&' || o === '||') { const l = truth(value(n.l)), r = truth(value(n.r)); if (l.op === 'k') { if (o === '&&' ? !l.v : l.v) return l; return r; } return N(o === '&&' ? 'and' : 'or', T.bool, n, { l, r }); }
    let l = value(n.l), r = value(n.r); const compares = o in compare;
    if (l.own || r.own) { const e = l.own ? l : r, other = l.own ? r : l; if (other.t.k !== 'ptr') fail(e, `${e.own.name} is a function. Write ${e.own.name}() with parentheses to get its value.`); }
    if (l.t.k === 'str' || r.t.k === 'str') {
      if (o === '+') { l = toText(l, null, true); r = toText(r, null, true); return l.op === 'k' && r.op === 'k' ? K(T.String, l.v + r.v, n) : N('cat', T.String, n, { l, r }); }
      if (compares) { if (isNumber(l.t) || isNumber(r.t)) fail(n, 'A String and a number cannot be compared. Write .toInt() behind the String, or compare with a text in "…".'); return N('cmp', T.bool, n, { o, c: 'S', l: toText(l), r: toText(r) }); }
      fail(n, `A String knows only + and comparisons, not ${o}`);
    }
    if (l.t.k === 'ptr' || r.t.k === 'ptr') return pointers(n, o, l, r, compares);
    if (!isNumber(l.t) || !isNumber(r.t)) { const bad = isNumber(l.t) ? r : l; fail(bad, bad.t.k === 'obj' ? `The object ${nameOf(bad.t)} is not a number. Call one of its functions.` : `${nameOf(bad.t)} cannot be used with ${o}. Use one of its values.`); }
    if ('%&|^<<>>'.includes(o) && o !== '<' && o !== '>' && (l.t.k === 'flt' || r.t.k === 'flt')) fail(n, o === '%' ? '% works only with whole numbers. For numbers with a decimal point write fmod(a, b).' : `${o} works only with whole numbers.`);
    if (o === '<<' || o === '>>') { l = promote(l); r = number(promote(r), T.int); return fold(n, o, l.t, l, r); }
    const t = common(l.t, r.t); l = number(l, t); r = number(r, t);
    if (compares) return l.op === 'k' && r.op === 'k' ? K(T.bool, compare[o](l.v, r.v) ? 1 : 0, n) : N('cmp', T.bool, n, { o, c: t.c, l, r });
    if ((o === '/' || o === '%') && r.op === 'k' && !r.v && t.k !== 'flt') fail(n.r, zero());
    return fold(n, o, t, l, r);
  }
  function fold(n, o, t, l, r) {
    if (l.op !== 'k' || r.op !== 'k') return N('bin', t, n, { o, c: t.c, l, r });
    const v = calc(o, t.c, l.v, r.v);
    if (t.k === 'int' && t.signed && t.size < 8 && '+-*'.includes(o)) { const x = BigInt(l.v), y = BigInt(r.v), real = o === '+' ? x + y : o === '-' ? x - y : x * y; if (real !== BigInt(v)) warn(n, `${l.v} ${o} ${r.v} is ${real}, too big for ${nameOf(t)}. The board calculates ${v}. Write L behind the first number (${l.v}L) to calculate with long.`); }
    if (o === '<<' && t.size === 2 && r.v > 14) warn(n, `1 << ${r.v} does not fit into a 16 bit int. Write 1UL << ${r.v}.`);
    return K(t, v, n);
  }
  function pointers(n, o, l, r, compares) {
    if (compares) {
      if (isNumber(l.t) !== isNumber(r.t) && !(l.op === 'k' && !Number(l.v) && isNumber(l.t)) && !(r.op === 'k' && !Number(r.v) && isNumber(r.t))) { const e = isNumber(l.t) ? r : l, other = e === l ? r : l; fail(e, isText(e.t) ? e.text?.length === 1 && isChar(other.t) ? `One character stands in single quotes: '${e.text}'. Double quotes "…" make a text.` : 'A text and a number cannot be compared.' : 'An address and a number cannot be compared. Write * before the pointer to get its value.'); }
      if (isText(l.t) && isText(r.t) && (l.text !== undefined || r.text !== undefined)) warn(n, 'This compares two addresses, not the letters. Write strcmp(a, b) == 0 or use a String.');
      return N('cmp', T.bool, n, { o, c: 'u32', l: number2(l), r: number2(r) });
    }
    if (o === '-' && l.t.k === 'ptr' && r.t.k === 'ptr') return N('gap', T.int, n, { l, r, size: l.t.to.size, calls: l.calls || r.calls });
    if (isText(l.t) && isText(r.t)) fail(n, 'Two texts in "…" cannot be joined with +. Write String("first") + "second", or use two print commands.');
    if (o !== '+' && o !== '-') fail(n, `An address cannot be used with ${o}. Write * before the pointer to get its value.`);
    const p = l.t.k === 'ptr' ? l : r, i = p === l ? r : l; if (!isWhole(i.t) || (o === '-' && p === r)) fail(n, isText(p.t) ? 'A text and a number cannot be joined like this. Write two print commands, or String("text") + number.' : 'To a pointer you can only add a whole number.');
    if (p.text !== undefined) warn(n, `This does not join text and number. It skips the first letters of "${p.text}". Write two print commands, or String("${p.text}") + number.`);
    const by = scaled(i, p.t.to.size, p.t); if (p.op === 'k' && by.op === 'k') return { ...K(p.t, wrap[p.t.c](o === '+' ? p.v + by.v : p.v - by.v), n) };
    return N('bin', p.t, n, { o, c: p.t.c, l: p, r: by });
  }
  const number2 = e => e.op === 'k' ? { ...e, v: Number(e.v) } : e;
  function unary(n) {
    const o = n.o;
    if (o === '&') { if (n.e.x === 'idx') n.e.peek = true; const l = expression(n.e, true); if (l.own) return l; if (!PLACE.has(l.op)) fail(n, 'Only a variable has an address. & cannot stand before this value.'); touch(l); return address(l.op === 'idx' ? { ...l, end: true } : l); }
    if (o === '*') { const p = value(n.e); if (p.t.k !== 'ptr') fail(n, `* before a name works only with pointers. This is ${nameOf(p.t)}.`); if (p.t.to.k === 'fn') return p; if (p.t.to.k === 'void') fail(n, 'A void* has no type. Change it first, for example *(int*)p.'); return N('at', p.t.to, n, { p }); }
    const e = value(n.e);
    if (o === '!') { const b = truth(e); return b.op === 'k' ? K(T.bool, b.v ? 0 : 1, n) : N('not', T.bool, n, { e: b }); }
    if (!isNumber(e.t)) fail(n, `${o} works only with numbers, not with ${nameOf(e.t)}.`); const p = promote(e), t = p.t;
    if (o === '+') return p; if (o === '~' && t.k === 'flt') fail(n, '~ works only with whole numbers.');
    if (p.op === 'k') return K(t, wrap[t.c](o === '-' ? -p.v : ~p.v), n); return N(o === '-' ? 'neg' : 'inv', t, n, { e: p, c: t.c });
  }
  function step(n) {
    const l = expression(n.e, true), sign = n.d > 0 ? '++' : '--'; if (l.v?.fresh) warn(n, `“${l.v.name}” has no value yet when it is used here. Give it one: ${nameOf(l.t)} ${l.v.name} = 0;`);
    changeable(l, n.e, sign); if (!isNumber(l.t) && l.t.k !== 'ptr') fail(n, `${sign} works only with numbers, not with ${nameOf(l.t)}.`);
    return N('inc', l.t, n, { l, d: l.t.k === 'ptr' ? n.d * l.t.to.size : n.d, post: n.post });
  }
  function cast(n) {
    const t = typeOf(n.type); if (t.k === 'void') { const e = expression(n.e); return N('comma', T.void, n, { l: e, r: NONE(n) }); }
    if (t.k === 'str') return textOf([n.e], n); const e = value(n.e), f = e.t;
    if (isNumber(t)) { if (isNumber(f)) return number(e, t); if (f.k === 'ptr' && t.k === 'int') { if (e.text !== undefined || isText(f)) warn(n, 'This gives the address of the text, not a number in it. Use atoi(text) to read a number.'); return e.op === 'k' ? K(t, convert('u32', t.c, Number(e.v)), n) : N('conv', t, n, { e, from: f.c }); } return convertTo(e, t, 'this'); }
    if (t.k === 'ptr') { if (f.k === 'ptr') return { ...e, t }; if (isWhole(f)) return e.op === 'k' ? K(t, Number(e.v), n) : N('conv', t, n, { e: number(e, T.uint), from: T.uint.c }); }
    return convertTo(e, t, 'this');
  }
  function textOf(args, n) {
    if (!args.length) return K(T.String, '', n); const e = value(args[0]), how = args[1] ? value(args[1]) : null; if (args.length > 2) fail(n, 'String( ) takes a value and at most one more: the count of decimals or the base such as HEX.');
    const r = toText(e, how); return r.op === 'text' ? { ...r, low: true } : r; // String(255, HEX) writes ff, print(255, HEX) writes FF
  }
  function make(n) {
    const t = typeOf({ base: n.base, ptr: 0, dims: [], line: n.line, col: n.col });
    if (t.k === 'str') return textOf(n.a, n);
    if (isNumber(t)) { if (n.a.length > 1) fail(n, `${nameOf(t)}( ) takes one value.`); return n.a.length ? cast({ ...n, x: 'cast', type: { base: n.base, ptr: 0, dims: [] }, e: n.a[0] }) : K(t, wrap[t.c](t.size === 8 && t.k === 'int' ? 0n : 0), n); }
    if (t.k === 'obj') return build(t, n.a.map(a => expression(a, true)), n);
    if (t.k === 'struct') return construct(t, n.a.map(a => a.x === 'list' ? a : value(a)), n, n.a);
    fail(n, `${n.base}( ) is not possible here.`);
  }
  // a new object of a library class
  function build(t, args, at) { const f = choice(t.cls.make, args, at, t.cls.name); return N('lib', t, at, { f, a: values(f, args, t.cls.name) }); }
  // a new struct in a temporary place
  function construct(t, args, at, tree) {
    const n = temp(t, at), parts = [N('zero', T.void, at, { l: n }), ...birth(n, at, true)];
    if (t.makers.length) { const f = pick(t.makers, args, at, t.name); return N('comma', t, at, { l: N('list', T.void, at, { a: [...parts, callOwn(f, args, at, address(n))] }), r: n }); }
    const got = []; fill(t, { items: [{ x: 'list', items: tree ?? [], line: at.line, col: at.col }], i: 0 }, 0, got); return N('comma', t, at, { l: N('list', T.void, at, { a: [...parts, ...got.map(p => store(spot(n, p), p.e))] }), r: n });
  }
  function create(n) {
    const t = typeOf(n.type), count = n.n ? number(value(n.n), T.uint) : K(T.uint, 1, n), bytes = count.op === 'k' ? K(T.uint, Number(count.v) * t.size, n) : N('bin', T.uint, n, { o: '*', c: T.uint.c, l: count, r: K(T.uint, t.size, n) });
    const p = temp(T.ptr(t), n), got = N('lib', T.ptr(t), n, { f: lib.functions.get('calloc')[0], a: [K(T.uint, 1, n), bytes] }), l = N('at', t, n, { p }), parts = [store(p, got)];
    if (t.k === 'obj') { if (n.n) fail(n, 'new with [ ] works here only for numbers and structs.'); parts.push(N('set', t, n, { l, r: build(t, n.args.map(a => expression(a, true)), n) })); }
    else if (t.k === 'struct' && !n.n) { parts.push(...birth(l, n, true)); if (t.makers.length) { const a = n.args.map(value); parts.push(callOwn(pick(t.makers, a, n, t.name), a, n, p)); } }
    else if (n.args.length) parts.push(store(l, convertTo(value(n.args[0]), t, 'this value')));
    return N('comma', T.ptr(t), n, { l: N('list', T.void, n, { a: parts }), r: p });
  }
  function index(n) {
    const b = expression(n.b, true), i = value(n.i); if (!isWhole(i.t)) fail(n.i, `The number in [ ] must be a whole number, not ${nameOf(i.t)}.`);
    if (b.t.k === 'str') return N('char', T.char, n, { e: b, i: number(i, T.int) });
    if (b.t.k === 'obj' && b.t.cls.at) return N('lib', T.uchar, n, { f: b.t.cls.at.get, a: [b, number(i, T.int)] });
    if (b.t.k === 'ptr') { if (b.t.to.k === 'void') fail(n, 'A void* has no type. Change it first, for example ((byte*)p)[0].'); return N('pidx', b.t.to, n, { p: b, i: promote(i), size: b.t.to.size, name: b.v?.name }); }
    if (b.t.k !== 'arr') fail(n, `“${n.b.name ?? 'This'}” is not an array, so [ ] is not possible. It is ${nameOf(b.t)}.`);
    const size = b.t.n, name = b.v?.name || b.name; if (i.op === 'k' && (i.v < 0 || i.v >= size) && !(i.v == size && n.peek)) fail(n.i, outside(name, size, i.v)); return N('idx', b.t.of, n, { b, i: number(promote(i), i.t.rank > 3 ? T.long : T.int), n: size, size: b.t.of.size, name });
  }
  function part(n) {
    let b = expression(n.b, true);
    if (n.arrow) { b = decay(b); if (b.t.k !== 'ptr') fail(n, `“${n.b.name ?? 'This'}” is not a pointer. Write a point: ${n.b.name ?? 'x'}.${n.name}`); b = N('at', b.t.to, n, { p: b }); }
    else if (b.t.k === 'ptr' && (b.t.to.k === 'struct' || b.t.to.k === 'obj')) fail(n, `“${n.b.name ?? 'This'}” is a pointer. Write -> instead of the point: ${n.b.name ?? 'x'}->${n.name}`);
    if (b.t.k === 'struct') {
      if (!PLACE.has(b.op)) b = N('at', b.t, n, { p: address(b) });
      const f = field(b, n.name, n); if (f) return f; if (b.t.fns.has(n.name)) fail(n, `${n.name} is a function. Write it with parentheses: ${n.name}( ).`);
      fail(n, `${b.t.name} has no “${n.name}”.${near(n.name, [...b.t.fields.keys(), ...b.t.fns.keys()])}`);
    }
    if (b.t.k === 'obj' && b.t.cls.parts?.[n.name]) { const [t, f] = b.t.cls.parts[n.name]; return N('lib', T[t], n, { f, a: [b] }); }
    const known = b.t.k === 'str' ? lib.text : b.t.k === 'obj' ? b.t.cls.does : null; if (known?.has(n.name)) fail(n, `${n.name} is a function. Write it with parentheses: ${n.name}( ).`);
    if (known) fail(n, `${nameOf(b.t)} has no “${n.name}”.${near(n.name, known.keys())}`);
    fail(n, `${nameOf(b.t)} has no parts, so .${n.name} is not possible.${b.t.k === 'arr' && /len|size/.test(n.name) ? ' The number of places is sizeof(a) / sizeof(a[0]).' : ''}`);
  }
  function lambda(n) {
    const f = { name: n.f.name, line: n.line, col: n.col, body: n.f.body, inits: [], self: null, params: [], id: 0 }; let at = 0;
    for (const p of n.f.params) { const t = typeOf(p.type), lies = p.type.ref ? T.ptr(t) : t; at = up(at, T.align(lies)); f.params.push({ name: p.name, t, ref: p.type.ref, at, line: p.line, col: p.col }); at += lies.size; }
    f.top = at; f.ret = n.f.type ? typeOf(n.f.type) : back(n.f.body) ?? T.void; list.push(f); f.id = list.length; return { ...K(T.fn(f.ret, f.params.map(p => p.t)), f.id, n), own: f };
  }
  function back(b) { let t = null; const walk = s => { if (!s || t) return; if (s.s === 'return' && s.e) t = s.e.x === 'num' ? numeral(s.e).t : s.e.x === 'bool' ? T.bool : s.e.x === 'str' ? T.ptr(T.char) : T.int; for (const k of ['a', 'b', 'body']) Array.isArray(s[k]) ? s[k].forEach(walk) : s[k]?.s && walk(s[k]); }; walk(b); return t; }

  // ---- calls ----
  function call(n) {
    const f = n.f;
    if (f.x === 'mem') return method(n, f);
    if (f.x === 'id' && !f.of) {
      const own = find(f.name) ?? (cur?.self?.fields.has(f.name) ? { t: cur.self.fields.get(f.name).t } : null) ?? globals.get(f.name);
      if (own && own.t.k !== 'ptr') fail(f, own.t.k === 'obj' ? `“${f.name}” is an object. After it comes a point and the name of a function.` : `“${f.name}” is a variable (${nameOf(own.t)}), not a function, so ( ) is not possible.`);
      if (!own) {
        if (cur?.self?.fns.has(f.name)) { const a = n.a.map(x => expression(x, true)).map(decay); return callOwn(pick(cur.self.fns.get(f.name), a, n, f.name), a, n, V(cur.this, n)); }
        if (fns.has(f.name)) { const a = n.a.map(x => decay(expression(x, true))); return callOwn(pick(fns.get(f.name), a, n, f.name), a, n); }
        if (special[f.name]) return special[f.name](n, f);
        const pool = lib.functions.get(f.name); if (!pool) { if (T.named.has(f.name) || types.has(f.name)) return make({ ...n, x: 'make', base: f.name }); const v = lib.constants.has(f.name) || lib.objects.has(f.name); fail(f, v ? `“${f.name}” is not a function, so ( ) is not possible.` : unknown(f.name, 'function')); }
        const only = pool[0].board; if (only && (only === 'esp32') !== esp) fail(f, only === 'esp32' ? `${f.name}() exists only on the ESP32, not on the Arduino Uno.${pool[0].tip ? ` ${pool[0].tip}` : ''}` : `${f.name}() exists only on the Arduino Uno, not on the ESP32.`);
        const from = pool[0].from; if (from && !from.some(h => headers.has(h))) fail(f, `${f.name}() belongs to a library. Write #include <${from[0]}> at the top of the program.`);
        const a = n.a.map(x => expression(x, true)), g = choice(pool, a, n, f.name); return N('lib', T.named.get(g.ret) ?? T[g.ret] ?? lib.classes.get(g.ret).type, n, { f: g, a: values(g, a, f.name), calls: g.wait || g.back });
      }
    }
    if (f.x === 'id' && f.of) { const t = types.get(f.of); if (t?.k === 'struct' && t.fns.has(f.name)) { const a = n.a.map(value); return callOwn(pick(t.fns.get(f.name), a, n, f.name), a, n, cur?.this ? V(cur.this, n) : K(T.ptr(t), 0, n)); } }
    if (f.x === 'id' && lib.classes.has(f.of)) { const c = base({ base: f.of, line: f.line, col: f.col }).cls, pool = c.does.get(f.name); if (!pool) fail(f, `${f.of} has no function “${f.name}”.${near(f.name, c.does.keys())}`); const a = n.a.map(x => expression(x, true)), g = choice(pool, a, n, f.name); return N('lib', T.named.get(g.ret) ?? T[g.ret], n, { f: g, a: [K(T.int, 0, n), ...values(g, a, f.name)] }); }
    const p = value(f); if (p.t.k !== 'ptr' || p.t.to.k !== 'fn') fail(f, `This is ${nameOf(p.t)}, not a function, so ( ) is not possible.`); return through(p, n);
  }
  function through(p, n) {
    if (p.own) return callOwn(p.own, n.a.map(value), n); const { ret, params } = p.t.to; if (n.a.length !== params.length) fail(n, `This function needs ${amount(params.length)}, but you gave ${n.a.length}.`);
    let at = 0; const ats = params.map(t => { at = up(at, T.align(t)); const x = at; at += t.size; return x; }); return N('via', ret, n, { p, a: n.a.map((x, i) => convertTo(value(x), params[i], 'this function')), at: ats, calls: true });
  }
  function method(n, f) {
    let b = expression(f.b, true); if (f.arrow) { b = decay(b); if (b.t.k !== 'ptr') fail(f, `“${f.b.name ?? 'This'}” is not a pointer. Write a point: ${f.b.name ?? 'x'}.${f.name}( )`); b = N('at', b.t.to, f, { p: b }); }
    else if (b.t.k === 'ptr' && (b.t.to.k === 'struct' || b.t.to.k === 'obj' || b.t.to.k === 'str')) fail(f, `“${f.b.name ?? 'This'}” is a pointer. Write -> instead of the point: ${f.b.name ?? 'x'}->${f.name}( )`);
    const t = b.t;
    if (t.k === 'struct') {
      if (!PLACE.has(b.op)) b = N('at', t, f, { p: address(b) });
      if (t.fns.has(f.name)) { touch(b); const a = n.a.map(x => decay(expression(x, true))); return callOwn(pick(t.fns.get(f.name), a, f, f.name), a, n, address(b)); }
      const p = field(b, f.name, f); if (p?.t.k === 'ptr' && p.t.to.k === 'fn') return through(p, n);
      fail(f, `${t.name} has no function “${f.name}”.${near(f.name, [...t.fns.keys(), ...t.fields.keys()])}`);
    }
    if (t.k === 'str') return textCall(n, f, b);
    if (t.k !== 'obj') fail(f, isText(t) ? `A char array has no functions such as ${f.name}(). Use strlen(name) for the length, or a String.` : `${nameOf(t)} has no functions, so .${f.name}( ) is not possible.`);
    const c = t.cls, short = c.name;
    if (f.b.name === 'Serial') { if (f.name === 'begin') serial.begun = true; else if (/^print/.test(f.name)) serial.used ??= f; }
    if (c.out && ['print', 'println', 'printf', 'write'].includes(f.name)) return print(n, f, b, c);
    if (c.special && Object.hasOwn(c.special, f.name)) return stores(n, f, b, c.special[f.name]);
    const pool = c.does.get(f.name); if (!pool) fail(f, `${f.b.name && lib.objects.has(f.b.name) ? f.b.name : short} has no function “${f.name}”.${near(f.name, [...c.does.keys(), ...(c.out ? ['print', 'println', 'write'] : [])])}`);
    const a = n.a.map(x => expression(x, true)), g = choice(pool, a, n, `${f.b.name ?? short}.${f.name}`); return N('lib', T.named.get(g.ret) ?? T[g.ret] ?? lib.classes.get(g.ret).type, n, { f: g, a: [b, ...values(g, a, `${f.name}()`)], calls: b.calls || g.wait || g.back });
  }
  // String: functions that read take the text, functions that change take the variable
  function textCall(n, f, b) {
    const pool = lib.text.get(f.name); if (!pool) fail(f, `String has no function “${f.name}”.${near(f.name, lib.text.keys())}`);
    const a = n.a.map(x => expression(x, true)); if (f.name === 'c_str') return N('keep', T.ptr(T.char), n, { e: b });
    if (f.name === 'concat') { changeable(b, f.b, 'concat'); if (a.length !== 1) fail(n, 'concat() needs 1 value.'); return N('add', T.String, n, { l: b, r: toText(a[0], null, true) }); }
    const g = choice(pool, a, n, f.name); if (g.change) { changeable(b, f.b, f.name); return N('change', T.void, n, { f: g, l: b, a: values(g, a, f.name) }); }
    return N('lib', T.named.get(g.ret) ?? T[g.ret], n, { f: g, a: [b, ...values(g, a, f.name)] });
  }
  const outside = (name, n, i) => `The place ${i} does not exist in ${name ? `the array “${name}”` : 'this array'}. It has ${n} place${n === 1 ? '' : 's'}: ${n === 1 ? 'only 0' : `0 to ${n - 1}`}.`;
  function choice(pool, args, at, name) {
    const fit = pool.filter(g => (args.length <= g.params.length || g.more) && args.length >= g.need);
    if (!fit.length) { const g = pool.reduce((a, b) => Math.abs(b.params.length - args.length) < Math.abs(a.params.length - args.length) ? b : a), shown = g.params.map(p => p.n).join(', '); fail(at, g.params.length ? `${name}(${shown}) needs ${g.need === g.params.length ? amount(g.need) : `${g.need} to ${amount(g.params.length)}`} between the ( ), but you gave ${args.length || 'none'}.` : `${name}() takes no value between the ( ), but you gave ${args.length}.`); }
    if (fit.length === 1) return fit[0];
    const cost = g => args.reduce((s, a, i) => { const p = g.params[i]; if (!p) return s + 1; const text = a.t.k === 'str' || isText(a.t); if (p.t === 'str') return s + (text ? 0 : 1000); if (p.t === 'any') return s + 3; if (p.t === 'ptr') return s + (a.t.k === 'arr' || a.t.k === 'ptr' ? 1 : 1000); if (p.t === 'fn') return s + (a.own || a.t.to?.k === 'fn' ? 0 : 1000); if (lib.classes.has(p.t)) return s + ((a.t.k === 'ptr' ? a.t.to : a.t).cls?.key === p.t ? 0 : 1000); return s + (isNumber(a.t) ? distance(a.t, T[p.t]) : 1000); }, 0);
    return fit.reduce((a, b) => cost(b) < cost(a) ? b : a);
  }
  // gives every value the type the library function asks for
  function values(g, args, name) {
    const out = g.params.map((p, i) => {
      const e = args[i]; if (!e) return p.t === 'str' ? K(T.String, p.d ?? '', { line: 0, col: 0 }) : K(T[p.t] ?? T.int, p.d ?? 0, { line: 0, col: 0 }); if (e.t.k === 'void' && p.t !== 'fn') nothing(e);
      const why = `${name.replace(/\(\)$/, '')}()`;
      if (p.t === 'str') { if (e.t.k === 'str' || isText(e.t)) return e.op === 'keep' ? e.e : toText(e); if (e.t.k === 'obj' && e.t.cls.text) return toText(e); fail(e, `${why} needs a text in "…" or a String for “${p.n}”, not ${nameOf(e.t)}.`); }
      if (p.t === 'any') return decay(e);
      if (p.t === 'ptr') { const d = decay(e); if (d.t.k !== 'ptr' && !(d.op === 'k' && !d.v)) fail(e, d.t.k === 'str' ? `${why} needs a char array here, not a String.` : `${why} needs an array or an address (&name) for “${p.n}”.`); touch(e); return d; }
      if (p.t === 'fn') { const d = decay(e); if (d.t.k !== 'ptr' || d.t.to.k !== 'fn') { if (d.op === 'k' && !Number(d.v)) return d; fail(e, e.op === 'call' ? `${why} needs only the name of the function, without ( ).` : `${why} needs the name of a function for “${p.n}”.`); } return d; }
      if (lib.classes.has(p.t)) { const l = e.t.k === 'ptr' && e.t.to.k === 'obj' ? N('at', e.t.to, e, { p: e }) : e; if (l.t.k !== 'obj' || l.t.cls.key !== p.t) { if (e.op === 'k' && !e.v) return e; if (lib.classes.get(p.t).make && l.t.k !== 'obj') return build(lib.classes.get(p.t).type, [e], e); fail(e, `${why} needs an object of the type ${p.t} for “${p.n}”.`); } return l; }
      return convertTo(decay(e), T.named.get(p.t) ?? T[p.t], why);
    });
    for (const e of g.more ? args.slice(g.params.length) : []) { const d = decay(e); if (d.t.k === 'str') fail(e, `${name}() cannot take a String here. Write .c_str() behind it.`); if (d.t.k === 'void') nothing(e); out.push(isNumber(d.t) ? promote(d) : d); }
    return out;
  }
  function print(n, f, b, c) {
    const a = n.a.map(x => expression(x, true)), line = f.name === 'println', send = r => N('lib', T.uint, n, { f: c.out, a: [b, r] });
    if (f.name === 'printf') { if (T.avr) fail(f, 'printf() does not exist on the Arduino Uno. Use print() several times, or sprintf() with a char array.'); return send(N('lib', T.String, n, { f: lib.functions.get('#format')[0], a: values(lib.functions.get('#format')[0], check2(a, n), 'printf') })); }
    if (f.name === 'write') { if (a.length === 2) return send(N('cstr', T.String, n, { e: decay(a[0]), n: number(decay(a[1]), T.int) })); if (a.length !== 1) fail(f, 'write() needs 1 value.'); return send(isNumber(a[0].t) ? N('text', T.String, n, { e: number(a[0], T.uchar), kind: 'c', b: null }) : toText(a[0])); }
    if (a.length > 2 || (!a.length && !line)) fail(f, a.length ? `${f.name}() takes one value, and at most one more for decimals or HEX. To show several values write several print commands${a.length > 2 ? ' or join them with String( ) + …' : ''}.` : 'print() needs a value between the ( ).');
    if (a.length === 2 && (a[0].t.k === 'str' || isText(a[0].t))) fail(a[1], `After a text ${f.name}() takes no second value. Write two print commands, one for the text and one for the value.`);
    const e = a.length ? toText(a[0], a[1] ? decay(a[1]) : null) : K(T.String, '', n), end = K(T.String, '\r\n', n); return send(!line ? e : e.op === 'k' ? K(T.String, e.v + '\r\n', n) : N('cat', T.String, n, { l: e, r: end }));
  }
  // printf: do the signs in the text and the values belong together?
  function check2(a, n) {
    const text = a[0]?.text; if (text === undefined) return a; const signs = [...text.matchAll(/%[-+ #0]*(\*|\d+)?(?:\.(\*|\d+))?(?:hh|h|ll|l|z)?([diuoxXcsfFeEgGp%])/g)].filter(m => m[3] !== '%'), given = a.slice(1);
    if (signs.some(m => m[1] === '*' || m[2] === '*')) return a;
    if (signs.length !== given.length) fail(n, `The text has ${signs.length} sign${signs.length === 1 ? '' : 's'} with %, but there ${given.length === 1 ? 'is 1 value' : `are ${given.length} values`} after it.`);
    signs.forEach((m, i) => { const t = decay(given[i]).t, k = m[3]; if (k === 's' ? isNumber(t) : isText(t) && t.k === 'ptr') fail(given[i], k === 's' ? `${m[0]} stands for a text, but this is a number. Use %d or %f.` : `${m[0]} stands for a number, but this is a text. Use %s.`); if (t.k === 'flt' && 'diuxXoc'.includes(k)) fail(given[i], `${m[0]} stands for a whole number, but this has a decimal point. Use %.2f or change it with (int).`); if (isWhole(t) && 'fFeEgG'.includes(k)) fail(given[i], `${m[0]} stands for a number with a decimal point, but this is a whole number. Use %d.`); if (T.avr && 'fFeEgG'.includes(k)) warn(n, `On the Arduino Uno sprintf() cannot write ${m[0]}, it writes ? instead. Use dtostrf() or String(value, 2).`); });
    return a;
  }
  // EEPROM.put(place, x) and EEPROM.get(place, x) work with every type: they get the address and the size
  function stores(n, f, b, g) { if (n.a.length !== 2) fail(n, `${f.name}() needs 2 values: the place and the variable.`); let x = expression(n.a[1], true); if (x.t.k === 'str') fail(n.a[1], `A String cannot be stored with ${f.name}(). Use a char array.`); if (!PLACE.has(x.op)) { if (f.name === 'get') fail(n.a[1], 'get() needs a variable that takes the value.'); } else touch(x); return N('lib', T.void, n, { f: g, a: [b, number(value(n.a[0]), T.int), address(x), K(T.int, x.t.size, n)] }); }
  const readAs = t => n => { if (n.a.length !== 1) fail(n, `${n.f.name}() needs 1 value: an address such as &table[i].`); const p = value(n.a[0]); if (p.t.k !== 'ptr' && !isWhole(p.t)) fail(n.a[0], `${n.f.name}() needs an address. Write & before the name.`); return N('at', t(), n, { p: { ...p, t: T.ptr(t()) } }); };
  const extreme = o => n => { if (n.a.length !== 2) fail(n, `${o}() needs 2 values between the ( ), but you gave ${n.a.length || 'none'}.`); let l = value(n.a[0]), r = value(n.a[1]); if (!isNumber(l.t) || !isNumber(r.t)) fail(n, `${o}() works only with numbers.`); const t = common(l.t, r.t); return fold(n, o, t, number(l, t), number(r, t)); };
  const plain = n => { if (n.a.length !== 1) fail(n, `${n.f.name}() needs 1 value between the ( ).`); return expression(n.a[0], true); };
  const special = {
    __proto__: null, F: plain, PSTR: plain, FPSTR: plain, pgm_read_byte: readAs(() => T.uchar), pgm_read_byte_near: readAs(() => T.uchar), pgm_read_word: readAs(() => T.ushort), pgm_read_word_near: readAs(() => T.ushort), pgm_read_dword: readAs(() => T.ulong), pgm_read_float: readAs(() => T.float), pgm_read_ptr: readAs(() => T.ptr(T.void)),
    digitalPinToInterrupt: n => { const e = number(value(n.a[0] ?? fail(n, 'digitalPinToInterrupt() needs the pin between the ( ).')), T.int); if (esp) return e; if (e.op === 'k') { if (e.v !== 2 && e.v !== 3) fail(n.a[0], `On the Arduino Uno only the pins 2 and 3 can start an interrupt, not pin ${e.v}.`); return K(T.int, e.v - 2, n); } return N('bin', T.int, n, { o: '-', c: T.int.c, l: e, r: K(T.int, 2, n) }); },
    printf: (n, f) => fail(f, 'Write Serial.printf( ) on the ESP32, or Serial.print( ) on the Uno.'),
  };
  if (esp) Object.assign(special, { min: extreme('min'), max: extreme('max'), abs: n => { if (n.a.length !== 1) fail(n, 'abs() needs 1 value between the ( ).'); const e = value(n.a[0]); if (!isNumber(e.t)) fail(n, 'abs() works only with numbers.'); const p = promote(e); if (p.op === 'k') return K(p.t, p.v < 0 ? wrap[p.t.c](-p.v) : p.v, n); const v = temp(p.t, n); return N('comma', p.t, n, { l: store(v, p), r: N('sel', p.t, n, { q: N('cmp', T.bool, n, { o: '<', c: p.t.c, l: v, r: K(p.t, p.t.size === 8 && p.t.k === 'int' ? 0n : 0, n) }), a: N('neg', p.t, n, { e: v, c: p.t.c }), b: v }) }); } });
  for (const name of ['sprintf', 'snprintf', 'snprintf_P', 'sprintf_P']) special[name] = n => {
    const a = n.a.map(x => expression(x, true)), k = name.startsWith('sn') ? 2 : 1; if (a.length <= k) fail(n, `${name}() needs ${k === 2 ? 'a char array, its size' : 'a char array'} and a text such as "%d".`); if (decay(a[0]).t.k !== 'ptr') fail(n.a[0], `${name}() writes into a char array, not into ${nameOf(a[0].t)}.`); touch(a[0]);
    const g = lib.functions.get('#format')[0], text = N('lib', T.String, n, { f: g, a: values(g, check2(a.slice(k), n), name) }), max = k === 2 ? number(decay(a[1]), T.int) : K(T.int, a[0].t.k === 'arr' ? a[0].t.size : 0, n); return N('lib', T.int, n, { f: lib.functions.get(k === 2 ? '#fillText' : '#fillAll')[0], a: [decay(a[0]), max, text] });
  };

  // ---- creating variables ----
  function global(t, at, prog) {
    if (prog) { const a = up(textAt, T.align(t)); textAt = a + t.size; if (textAt > room.end) fail(at, 'The tables of this program are too big for the simulator.'); return a; }
    const a = up(globalAt, T.align(t)); globalAt = a + t.size; ram += t.size; if (ram > room.ram) fail(at, `The variables need ${ram} bytes, but ${esp ? `the ESP32 has room for about ${room.ram}` : 'the Arduino Uno has only 2048 bytes of memory'}. Make “${at.name ?? 'this array'}” smaller${T.avr ? ' or put fixed tables into PROGMEM' : ''}.`); return a;
  }
  const alive = t => t.k === 'obj' || (t.k === 'arr' && alive(t.of)) || (t.k === 'struct' && (t.makers.length > 0 || [...t.fields.values()].some(f => !f.fixed && (f.init || alive(f.t)))));
  // what happens when a variable without a value in the sketch comes into being
  function birth(l, at, inner) {
    const t = l.t, out = []; if (!alive(t)) return out;
    if (t.k === 'obj') { if (!t.cls.make) fail(at, `${t.cls.name} cannot be created here.`); if (!t.cls.make.some(g => g.need === 0)) fail(at, `${t.cls.name} needs its values: ${t.cls.make[0].text}.`); return [N('set', t, at, { l, r: build(t, [], at) })]; }
    if (t.k === 'arr') { for (let i = 0; i < t.n; i++) out.push(...birth(N('idx', t.of, at, { b: l, i: K(T.int, i, at), n: t.n, size: t.of.size }), at)); return out; }
    for (const f of t.fields.values()) { if (f.fixed) continue; const m = N('mem', f.t, at, { b: l, off: f.off }); if (f.init) { const got = []; if (f.init.x === 'list' || f.t.k === 'arr') { fill(f.t, { items: [f.init], i: 0 }, 0, got); out.push(...got.map(p => store(spot(m, p), p.e))); } else out.push(store(m, convertTo(value(f.init), f.t, `“${f.name}”`))); } else out.push(...birth(m, at)); }
    if (!inner && t.makers.length) { const f = t.makers.find(m => m.params.every(p => p.def)); if (!f) fail(at, `${t.name} needs its values: ${sign(t.makers[0])}.`); out.push(callOwn(f, [], at, address(l))); }
    return out;
  }
  // values in { } for arrays and structs; inner { } may be left out as in C++
  function fill(t, from, off, out) {
    const n = from.items[from.i];
    if (!isBlock(t)) { from.i++; const one = n.x === 'list' ? n.items.length === 1 ? n.items[0] : fail(n, `One value of the type ${nameOf(t)} is needed here, not a list.`) : n; out.push({ off, t, e: convertTo(value(one), t, 'this place') }); return; }
    if (t.k === 'arr' && isChar(t.of) && (n.x === 'str' || (n.x === 'list' && n.items.length === 1 && n.items[0].x === 'str'))) { from.i++; const s = n.x === 'str' ? n : n.items[0]; if (s.v.length + 1 > t.n) fail(s, `“${s.v}” needs ${s.v.length + 1} places (its letters and a 0 at the end), but the array has only ${t.n}.`); for (let i = 0; i < t.n; i++) out.push({ off: off + i, t: t.of, e: K(t.of, wrap[t.of.c](s.v.charCodeAt(i)), s) }); return; }
    if (n.x === 'list') { from.i++; const sub = { items: n.items, i: 0 }; parts(t, sub, off, out); if (sub.i < sub.items.length) fail(sub.items[sub.i], t.k === 'arr' ? `The array has ${t.n} place${t.n === 1 ? '' : 's'}, but there are ${n.items.length} values in { }.` : `${t.name} has fewer parts than there are values in { }.`); return; }
    if (t.k === 'struct') { const e = n.x === 'num' || n.x === 'str' || n.x === 'chr' ? null : value(n); if (e && (same(e.t, t))) { from.i++; out.push({ off, t, e }); return; } if (t.makers.length) { from.i++; out.push({ off, t, e: construct(t, [value(n)], n) }); return; } }
    if (off === 0 && !out.length && from.items.length === 1 && !from.nested) fail(n, t.k === 'arr' ? 'The values of an array stand in { }, for example {1, 2, 3}.' : `The values of ${t.name} stand in { }.`);
    parts(t, from, off, out);
  }
  function parts(t, from, off, out) {
    from.nested = true;
    if (t.k === 'arr') { for (let i = 0; i < t.n && from.i < from.items.length; i++) fill(t.of, from, off + i * t.of.size, out); return; }
    if (t.makers.length) { const f = pick(t.makers, from.items.map(value), from.items[0] ?? t, t.name); from.i = from.items.length; out.push({ off, t, e: construct(t, from.items.map(value), from.items[0] ?? { line: t.line, col: 1 }) }); return f; }
    for (const f of t.fields.values()) { if (f.fixed || from.i >= from.items.length) continue; const named = from.items[from.i].field; if (named && named !== f.name) { if (!t.fields.has(named)) fail(from.items[from.i], `${t.name} has no “${named}”.`); continue; } fill(f.t, from, off + f.off, out); }
  }
  function lengthOf(t, init) {
    if (!init) return 0; if (init.x === 'str' && isChar(t.of)) return init.v.length + 1; if (init.x !== 'list') return 0; if (init.items.length === 1 && init.items[0].x === 'str' && isChar(t.of)) return init.items[0].v.length + 1;
    if (t.of.k !== 'arr' && t.of.k !== 'struct') return init.items.length; if (init.items.some(i => i.x === 'list' || i.x === 'str' && t.of.k === 'arr' || i.x === 'make' || i.x === 'call' || i.x === 'id' && t.of.k === 'struct')) return init.items.length;
    const flat = x => x.k === 'arr' ? x.n * flat(x.of) : x.k === 'struct' ? [...x.fields.values()].reduce((s, f) => s + flat(f.t), 0) : 1; return Math.ceil(init.items.length / flat(t.of));
  }
  const bytesOf = (parts, size) => { const d = new DataView(new ArrayBuffer(size)); for (const { off, e } of parts) { const c = e.t.c; ({ i8: 'setInt8', u8: 'setUint8', i16: 'setInt16', u16: 'setUint16', i32: 'setInt32', u32: 'setUint32', f32: 'setFloat32', f64: 'setFloat64', i64: 'setBigInt64', u64: 'setBigUint64' })[c] && d[{ i8: 'setInt8', u8: 'setUint8', i16: 'setInt16', u16: 'setUint16', i32: 'setInt32', u32: 'setUint32', f32: 'setFloat32', f64: 'setFloat64', i64: 'setBigInt64', u64: 'setBigUint64' }[c]](off, e.v, true); } return new Uint8Array(d.buffer); };
  function variable(d, isGlobal) {
    if (d.owner) { const v = types.get(d.owner)?.fields?.get(d.name)?.fixed; if (!v) fail(d, `${d.owner} has no static variable “${d.name}”. Write static ${nameOf(typeOf(d.type))} ${d.name}; inside of it.`); if (d.init) later.push([v, d]); return; }
    const home = isGlobal ? globals : scopes.at(-1), old = home.get(d.name);
    if (old && !old.extern) fail(d, `“${d.name}” already exists${old.line ? ` (line ${old.line})` : ''}. ${old.line === d.line ? 'Use each name once.' : `If you only want to change its value, write ${d.name} = … without the type.`}`);
    if (isGlobal && d.extern && !d.init) { return; }
    if (isGlobal && fns.has(d.name)) fail(d, `“${d.name}” is already the name of a function. Choose another name.`);
    let auto = null, first = null; if (d.type.base === 'auto') { if (!d.init) fail(d, 'With auto the variable needs a value at once, for example auto x = 5;'); first = value(d.init); auto = first.t; }
    let t = typeOf(d.type, auto); if (t.k === 'void') fail(d, 'A variable cannot have the type void. Write for example int.');
    if (t.k === 'arr' && t.n === null) { const n = lengthOf(t, d.init); if (!n) fail(d, `The size of the array is missing. Write ${nameOf(t.of)} ${d.name}[10]; or give the values in { }.`); t = T.arr(t.of, n); }
    if (d.type.ref) { const e = expression(d.init ?? fail(d, `The reference ${d.name} needs a variable at once: ${nameOf(t)} &${d.name} = other;`), true); if (!PLACE.has(e.op) || !same(e.t, t)) fail(d.init, `${d.name} needs a variable of the type ${nameOf(t)} here.`); touch(e); const p = T.ptr(t), v = { name: d.name, t, ref: true, g: isGlobal, at: isGlobal ? global(p, d) : slot(p), line: d.line, const: d.const }; home.set(d.name, v); run(store({ op: 'var', t: p, v: { ...v, ref: false }, line: d.line, col: d.col, calls: false }, address(e))); return; }
    const fixed = isGlobal || d.static, v = { name: d.name, t, g: fixed, at: 0, line: d.line, const: d.const && !d.type.ptr }; const l = V(v, d);
    const single = d.init && d.init.x !== 'list' ? d.init : d.init && !isBlock(t) && t.k !== 'obj' ? d.init.items.length > 1 ? fail(d.init, `One value is enough for ${nameOf(t)} ${d.name}. For several values write ${nameOf(t)} ${d.name}[].`) : d.init.items[0] : d.args && !isBlock(t) && t.k !== 'obj' ? d.args.length === 1 ? d.args[0] : fail(d, `One value is needed for ${d.name}.`) : null;
    // a number that never changes needs no memory
    let e = null; if (single && !isBlock(t) && t.k !== 'obj') { e = t.k === 'str' && d.args ? textOf(d.args, d) : convertTo(first ?? value(single), t, `“${d.name}”`); if (v.const && e.op === 'k' && isNumber(t)) { v.val = e.v; home.set(d.name, v); return; } }
    v.at = fixed ? global(t, d, d.prog || (v.const && t.k === 'arr' && !alive(t) && t.of.k !== 'str')) : slot(t); home.set(d.name, v);
    const put0 = r => { if (r.op === 'k' && t.k !== 'str' && fixed) image.push([v.at, bytesOf([{ off: 0, e: r }], t.size)]); else begin(() => run(store(l, r))); };
    function begin(f) { if (isGlobal || !d.static) return f(); const flag = V({ name: '', t: T.bool, g: true, at: global(T.bool, d) }, d), end = label(); jump(flag, end, true); emit('do', d.line, { e: store(flag, K(T.bool, 1, d)) }); f(); put(end); }
    if (e) return put0(e);
    if (t.k === 'obj') { const args = d.args ?? (d.init?.x === 'list' ? d.init.items : null); return begin(() => { if (d.init && !args) { const r = value(d.init); if (!same(r.t, t)) { run(N('set', t, d, { l, r: build(t, [r], d) })); return; } run(N('set', t, d, { l, r })); } else if (args?.length) run(N('set', t, d, { l, r: build(t, args.map(a => expression(a, true)), d) })); else for (const x of birth(l, d)) run(x); }); }
    if (!d.init && !d.args) {
      if (!isGlobal && !d.static) { if (!isBlock(t)) { v.fresh = t.k !== 'str'; run(store(l, t.k === 'str' ? K(t, '', d) : K(t, t.size === 8 && t.k === 'int' ? 0n : 0, d))); } else run(N('zero', T.void, d, { l })); }
      if (t.k === 'str') return; return begin(() => { for (const x of birth(l, d)) run(x); });
    }
    if (t.k === 'struct' && (d.args || d.init.x === 'list') && t.makers.length) return begin(() => { if (!fixed) run(N('zero', T.void, d, { l })); for (const x of birth(l, d, true)) run(x); const a = (d.args ?? d.init.items).map(value); run(callOwn(pick(t.makers, a, d, t.name), a, d, address(l))); });
    if (d.args) fail(d, `The values of ${d.name} stand in { }.`);
    if (t.k === 'struct' && d.init.x !== 'list') { const r = value(d.init); return begin(() => run(store(l, convertTo(r, t, `“${d.name}”`)))); }
    const got = []; if (d.init.x === 'list' || d.init.x === 'str') fill(t, { items: [d.init], i: 0 }, 0, got); else fail(d.init, `The values of the array ${d.name} stand in { }, for example {1, 2, 3}.`);
    const flat = got.every(p => p.e.op === 'k' && p.t.k !== 'str');
    if (flat && fixed && !alive(t)) { image.push([v.at, bytesOf(got, t.size)]); return; }
    begin(() => { if (!fixed || alive(t)) { if (flat && !alive(t)) { emit('do', d.line, { e: N('blob', T.void, d, { l, bytes: bytesOf(got, t.size) }) }); return; } run(N('zero', T.void, d, { l })); for (const x of partsBirth(t, l, d, got)) run(x); } for (const p of got) run(store(spot(l, p), p.e)); });
  }
  const partsBirth = (t, l, d, got) => t.k === 'struct' && !t.makers.length ? birth(l, d, true) : t.k === 'arr' && alive(t.of) ? Array.from({ length: t.n }, (_, i) => i).filter(i => !got.some(p => p.off <= i * t.of.size && p.off + p.t.size > i * t.of.size && p.t === t.of)).flatMap(i => birth(N('idx', t.of, d, { b: l, i: K(T.int, i, d), n: t.n, size: t.of.size }), d, got.some(p => p.off >= i * t.of.size && p.off < (i + 1) * t.of.size))) : [];

  // ---- statements ----
  const stopWarn = (s, word) => { if (s.stop && s.stop.line === s.line) warn(s.stop, word === 'if' ? 'The semicolon directly behind if ( ) ends it, so the next lines always run. Delete this semicolon.' : `The semicolon directly behind ${word} ( ) makes a loop that does nothing. Delete it if the next lines belong to the loop.`); };
  function condition(n) { if (n.x === 'set' && n.o === '=' && !n.wrapped) warn(n, 'One = stores a value. To compare two values write ==.'); return truth(value(n)); }
  function scoped(f) { const size = cur.size; scopes.push(new Map()); f(); scopes.pop(); cur.size = size; }
  function loop(more, f) { const end = label(), next = label(); cur.breaks.push(end); cur.nexts.push(next); f(end, next); cur.breaks.pop(); cur.nexts.pop(); }
  function statement(s) {
    const size = cur.size;
    switch (s.s) {
      case 'none': break;
      case 'block': scoped(() => { for (const x of s.body) statement(x); }); break;
      case 'many': for (const x of s.body) statement(x); return;
      case 'def': item(s.def); break;
      case 'proto': announce(s.v); break;
      case 'var': variable(s.v, false); return;
      case 'do1': {
        const n = s.e; if (n.x === 'bin' && n.o === '==') warn(n, 'This line only compares and stores nothing. To store a value write one =.'); else if (n.x === 'id' && !n.of && (fns.has(n.name) || lib.functions.has(n.name))) warn(n, `This does not call the function. Write ${n.name}( );`); else if (['num', 'str', 'bin', 'idx'].includes(n.x) && !(n.x === 'bin' && (n.o === '&&' || n.o === '||'))) warn(n, 'This line has no effect.');
        if (n.x === 'id' && lib.functions.has(n.name) && !find(n.name) && !globals.has(n.name)) break;
        run(expression(n)); break;
      }
      case 'if': {
        stopWarn(s, 'if'); const q = condition(s.q), other = label(), end = label(); jump(q, other, false); cur.size = size; scoped(() => statement(s.a));
        if (s.b) { emit('go', s.line, { to: end }); put(other); scoped(() => statement(s.b)); put(end); } else put(other); break;
      }
      case 'while': { stopWarn(s, 'while'); loop(s, (end, next) => { const top = label(), q = condition(s.q); jump(q, end, false); put(top); scoped(() => statement(s.a)); put(next); jump(q, top, true); put(end); }); break; }
      case 'do': loop(s, (end, next) => { const top = label(); put(top); scoped(() => statement(s.a)); put(next); jump(condition(s.q), top, true); put(end); }); break;
      case 'for': stopWarn(s, 'for'); scoped(() => { if (s.a) statement(s.a); loop(s, (end, next) => {
        const top = label(), q = s.q ? condition(s.q) : null; if (q) jump(q, end, false); put(top); scoped(() => statement(s.body)); put(next); const step = s.step ? expression(s.step) : null;
        if (step && q && !step.calls && !q.calls && q.op !== 'k') emit('next', s.line, { e: step, q, to: top }); else { if (step) run(step); if (q) jump(q, top, true); else emit('go', s.line, { to: top }); } put(end); }); }); break;
      case 'each': scoped(() => {
        const a = expression(s.over, true); if (a.t.k !== 'arr') fail(s.over, 'This short form of for works only with an array of known size.');
        const i = temp(T.int, s), top = label(), el = N('idx', a.t.of, s, { b: a, i, n: a.t.n, size: a.t.of.size }), t = s.v.type.base === 'auto' ? a.t.of : typeOf(s.v.type), ref = s.v.type.ref; run(store(i, K(T.int, 0, s)));
        const v = { name: s.v.name, t, ref, at: slot(ref ? T.ptr(t) : t), line: s.v.line }; scopes.at(-1).set(v.name, v);
        loop(s, (end, next) => { put(top); run(ref ? store({ op: 'var', t: T.ptr(t), v: { ...v, ref: false }, line: s.line, col: s.col, calls: false }, address(el)) : store(V(v, s), convertTo(el, t, 'this variable'))); scoped(() => statement(s.a)); put(next); emit('next', s.line, { e: N('inc', T.int, s, { l: i, d: 1, post: false }), q: N('cmp', T.bool, s, { o: '<', c: T.int.c, l: i, r: K(T.int, a.t.n, s) }), to: top }); put(end); });
      }); break;
      case 'switch': {
        const e = value(s.q); if (!isWhole(e.t)) fail(s.q, e.t.k === 'str' || isText(e.t) ? 'switch works only with whole numbers and single characters, not with a text. Use if (text == "…") else if …' : 'switch works only with whole numbers.');
        const end = label(), map = new Map(), pickOne = emit('pick', s.line, { e: lift(promote(e)), map, other: end }), keep = cur.cases; cur.cases = { map, pickOne }; cur.breaks.push(end); scoped(() => { for (const x of s.a.body) statement(x); }); cur.breaks.pop(); cur.cases = keep; put(end); break;
      }
      case 'case': {
        if (!cur.cases) fail(s, `${s.e ? 'case' : 'default'} stands only inside switch (x) { }.`); const l = label(); put(l); if (!s.e) { cur.cases.pickOne.other = l; break; }
        const e = value(s.e); if (e.op !== 'k' || !isWhole(e.t)) fail(s.e, e.t.k === 'ptr' ? 'After case stands a number or one character like \'a\', not a text.' : 'After case stands a fixed whole number, not a variable or a comparison.'); if (cur.cases.map.has(Number(e.v))) fail(s.e, `case ${Number(e.v)} exists twice in this switch.`); cur.cases.map.set(Number(e.v), l); break;
      }
      case 'break': if (!cur.breaks.length) fail(s, 'break stands only inside a loop or a switch.'); emit('go', s.line, { to: cur.breaks.at(-1) }); break;
      case 'continue': if (!cur.nexts.length) fail(s, 'continue stands only inside a loop.'); emit('go', s.line, { to: cur.nexts.at(-1) }); break;
      case 'return': {
        cur.returns = true; if (!s.e) { if (cur.ret.k !== 'void') fail(s, `${cur.name}() promises a value (${nameOf(cur.ret)}). Write it after return.`); emit('end', s.line); break; }
        if (cur.ret.k === 'void') { const e = s.e.x === 'list' ? null : expression(s.e); if (e?.t.k === 'void') { run(e); emit('end', s.line); break; } fail(s, `${cur.name}() is void and gives nothing back. Write ${e ? nameOf(e.t) : 'a type'} instead of void before its name, or only return;`); }
        const e = s.e.x === 'list' ? construct(cur.ret, s.e.items.map(value), s, s.e.items) : convertTo(value(s.e), cur.ret, `${cur.name}()`); emit('end', s.line, { e: lift(isBlock(cur.ret) ? address(e) : e) }); break;
      }
      case 'label': { const l = cur.labels.get(s.name) ?? cur.labels.set(s.name, label()).get(s.name); put(l); l.set = true; break; }
      case 'goto': { const l = cur.labels.get(s.name) ?? cur.labels.set(s.name, label()).get(s.name); l.use ??= s; emit('go', s.line, { to: l }); break; }
    }
    if (s.s !== 'var') cur.size = size;
  }
  function write(f) {
    Object.assign(f, { entry: code.length, size: f.top ?? 0, max: f.top ?? 0, breaks: [], nexts: [], labels: new Map(), cases: null, returns: false }); cur = f; mark = code.length; scopes = [new Map()];
    if (f.self) f.this = { name: 'this', t: T.ptr(f.self), at: 0 };
    for (const p of f.params) if (p.name) scopes[0].set(p.name, { name: p.name, t: p.t, ref: p.ref, at: p.at, line: p.line, const: p.const });
    for (const i of f.inits ?? []) { const l = field(here(i), i.name, i); if (!l) { const b = f.self?.base; if (b?.name === i.name) { const a = i.args.map(value); run(callOwn(pick(b.makers, a, i, b.name), a, i, { ...V(f.this, i), t: T.ptr(b) })); continue; } fail(i, `${f.self.name} has no “${i.name}”.`); } if (l.t.k === 'obj') run(N('set', l.t, i, { l, r: build(l.t, i.args.map(a => expression(a, true)), i) })); else if (l.t.k === 'struct') run(store(l, construct(l.t, i.args.map(value), i, i.args))); else if (i.args.length === 1) run(store(l, convertTo(value(i.args[0]), l.t, `“${i.name}”`))); }
    scopes.push(new Map()); for (const s of f.body.body) statement(s);
    if (f.ret.k !== 'void' && !f.returns) warn(f, `${f.name}() promises a value (${nameOf(f.ret)}) but has no return.`);
    for (const [name, l] of f.labels) if (!l.set) fail(l.use, `There is no line “${name}:” for this goto.`);
    emit('end', f.body.end ?? f.line, f.ret.k === 'void' ? {} : { e: f.ret.k === 'str' ? K(T.String, '', f) : K(T.int, 0, f) }); f.stop = code.length; f.frame = up(f.max, 8) + 8; scopes = null; cur = null;
  }

  // ---- the whole sketch ----
  function item(d) {
    if (d.d === 'struct') struct(d); else if (d.d === 'enum') enumeration(d); else if (d.d === 'type') types.set(d.name, typeOf(d.type));
    else if (d.d === 'fn') announce(d); else if (d.d === 'var') variable(d, true);
  }
  const start = { name: 'start', params: [], line: 1, entry: 0, size: 0, max: 0, breaks: [], nexts: [], labels: new Map(), ret: T.void }; list.push(start); start.id = 1;
  // functions may be used above their place, as the Arduino program also allows; types and variables may not
  const wait = []; for (const d of ast.items) if (d.d === 'fn') wait.push(d);
  const early = new Set(ast.items.filter(d => d.d === 'fn').map(d => d.name)); cur = start;
  for (const d of ast.items) {
    if (d.d === 'fn') { if (!d.done) { d.done = true; announce(d); } continue; }
    if (d.d === 'var' && usesOwn(d, early)) for (const f of wait) if (!f.done && early.has(f.name)) { try { const n = list.length; announce(f); f.done = list.length > n || true; } catch { /* its types come later */ } }
    cur = start; const size = cur.size; item(d); cur.size = size;
  }
  for (const [v, f] of later) { cur = start; if (f.init) { const got = []; if (isBlock(v.t)) { fill(v.t, { items: [f.init], i: 0 }, 0, got); for (const p of got) run(store(spot(V(v, f), p), p.e)); } else run(store(V(v, f), convertTo(value(f.init), v.t, `“${f.name}”`))); } }
  for (const [name, text] of [['setup', 'It runs once at the start'], ['loop', 'It runs again and again after setup()']]) { const f = fns.get(name)?.[0]; if (!f?.body) { const other = nearest(name, fns.keys()); fail(other ? fns.get(other)[0] : { line: 1, col: 1 }, other ? `The function ${name}() is missing. Rename ${other}() to ${name}().` : `The function void ${name}() { } is missing. ${text}, and every program needs it.`); } if (f.params.length) fail(f, `${name}() takes no values. Write void ${name}() {`); }
  emit('zero', fns.get('setup')[0].line); emit('call', fns.get('setup')[0].line, { f: fns.get('setup')[0], a: [] }); const again = label(); put(again); emit('call', fns.get('loop')[0].line, { f: fns.get('loop')[0], a: [] });
  const event = fns.get('serialEvent')?.[0]; if (event?.body) { const skip = label(); emit('no', event.line, { e: N('lib', T.int, event, { f: lib.functions.get('#waiting')[0], a: [] }), to: skip }); emit('call', event.line, { f: event, a: [] }); put(skip); }
  emit('go', fns.get('loop')[0].line, { to: again }); start.stop = code.length; start.frame = up(start.max, 8) + 8; start.first = 0;
  for (let i = 0; i < list.length; i++) if (list[i].body) write(list[i]);
  for (const [f, at] of uses) if (!f.body) fail(at, `The function ${f.name}() is announced in line ${f.line} but never written. Add ${f.name}(…) { … }.`);
  if (serial.used && !serial.begun) fail(serial.used, `Serial.begin(${T.avr ? 9600 : 115200}); is missing in setup(). Without it Serial.${serial.used.name}() sends nothing.`);
  return { code, fns: list, image, warnings, ram, globals: [...globals.values()].filter(v => v.val === undefined && v.name).map(v => ({ name: v.name, t: v.t, at: v.at, ref: v.ref })) };
}
// does the first value of a global variable call a function of the sketch?
const usesOwn = (d, names) => { const look = n => n && typeof n === 'object' && ((n.x === 'call' && names.has(n.f?.name)) || (n.x === 'id' && names.has(n.name)) || Object.values(n).some(v => Array.isArray(v) ? v.some(look) : typeof v === 'object' && v?.x && look(v))); return look(d.init) || d.args?.some(look); };
