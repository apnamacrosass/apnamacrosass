// Step 3 of the interpreter: tokens become a tree. Every node knows its line and column.
// Expressions have x (kind of the node), statements have s, declarations at the top of the sketch have d.
import { elsewhere } from './hints.js';
import { fail } from './lex.js';

const BASIC = new Set(['void', 'bool', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', 'auto']);
const EXTRA = new Set(['const', 'constexpr', 'static', 'volatile', 'extern', 'register', 'inline', 'mutable', 'explicit', 'virtual', 'PROGMEM', 'IRAM_ATTR', 'ICACHE_RAM_ATTR', 'DRAM_ATTR', 'RTC_DATA_ATTR', '__attribute__']);
const RECORD = new Set(['struct', 'class', 'union']);
export const KEYWORDS = new Set([...BASIC, ...EXTRA, ...RECORD, 'enum', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'goto', 'sizeof', 'new', 'delete', 'true', 'false', 'this', 'nullptr', 'typedef', 'using', 'public', 'private', 'protected', 'template', 'typename', 'namespace', 'operator', 'try', 'catch', 'throw', 'static_cast', 'reinterpret_cast', 'const_cast', 'dynamic_cast']);
const LEVEL = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
const STORES = new Set(['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '&=', '|=', '^=']);
export const show = t => t.k === 'end' ? 'the end of the program' : t.s ?? (t.k === 'str' ? `"${t.v}"` : t.k === 'chr' ? `'${String.fromCharCode(t.v)}'` : String(t.v));

// names: Set of the type names known so far. macros: to find a #define that ends with ; . unknown(name, what): text for a name nobody knows
export function parse(toks, { names, macros, unknown }) {
  let p = 0, tok = toks[0], anon = 0, inside = null; const items = [], locals = [], braces = []; let odd = null;
  const next = () => { const t = tok; if (p < toks.length - 1) p++; tok = toks[p]; return t; };
  const look = (n = 1) => toks[Math.min(p + n, toks.length - 1)], last = () => toks[p - 1] ?? tok;
  const is = s => tok.s === s, eat = s => tok.s === s ? next() : null;
  const behind = () => ({ line: last().line, col: last().to });
  const node = (x, at, more) => ({ x, line: at.line, col: at.col, ...more });
  const indent = t => { let i = toks.indexOf(t); while (i > 0 && !toks[i].first) i--; return toks[i].col; };

  function macroSemicolon(t) {
    if (t.s !== ';' || !t.mac) return; const m = macros.get(t.mac);
    fail(m ?? t, `The line #define ${t.mac} ends with a semicolon. Delete it, otherwise the ; is copied to every place where ${t.mac} is used.`);
  }
  function semi() {
    if (eat(';')) return; const t = last();
    if (tok.k !== 'end' && tok.line === t.line) {
      if (is(')') || is(']')) fail(tok, `There is one ${tok.s} too many here.`);
      if (is(':')) fail(tok, 'A colon : does not end a line. Type a semicolon ; instead.');
      if (is('=')) fail(tok, 'There is one = too many, or the left side is not a variable.');
      if (!is('}') && !is('{')) fail(tok, `Something is missing before “${show(tok)}”: a sign like + or , or a semicolon ; between two commands.`);
    }
    fail(behind(), 'A semicolon ; is missing at the end of this line.');
  }
  function close(what) {
    if (eat(')')) return; macroSemicolon(tok);
    if (tok.first || is(';') || is('{') || is('}') || tok.k === 'end') fail(behind(), `The closing parenthesis ) is missing${what ? ` ${what}` : ''}.`);
    if (is('=')) fail(tok, 'This = is not possible here. To compare two values write ==.');
    fail(tok, `“${show(tok)}” does not fit here. An operator or the closing ) is missing before it.`);
  }

  // ---- types ----
  const word = text => (tok.k === 'id' ? next() : fail(tok.k === 'end' ? behind() : tok, text));
  const typeStart = (t = tok) => t.k === 'id' && (BASIC.has(t.s) || EXTRA.has(t.s) || RECORD.has(t.s) || t.s === 'enum' || names.has(t.s));
  function spec() {
    const s = { line: tok.line, col: tok.col, base: null, const: false, static: false, extern: false, prog: false, def: null }; let sign = '', longs = 0, short = false, core = '';
    for (; tok.k === 'id'; next()) {
      const w = tok.s;
      if (EXTRA.has(w)) { if (w === 'const' || w === 'constexpr') s.const = true; if (w === 'static') s.static = true; if (w === 'extern') s.extern = true; if (w === 'PROGMEM') s.prog = true; if (w === 'virtual') fail(tok, 'virtual functions are not part of this simulator. Use a normal function.'); if (w === '__attribute__') { next(); let d = 0; do { if (is('(')) d++; if (is(')')) d--; next(); } while (d && tok.k !== 'end'); p--; tok = toks[p]; } continue; }
      if (w === 'signed' || w === 'unsigned') sign = w; else if (w === 'long') longs++; else if (w === 'short') short = true;
      else if (BASIC.has(w)) { if (core || s.base) break; core = w; }
      else if (!s.base && !core && !sign && !longs && !short && (RECORD.has(w) || w === 'enum')) { const r = w === 'enum' ? choice() : record(); s.base = r.name; if (r.def) s.def = r.def; p--; tok = toks[p]; }
      else if (!s.base && !core && !sign && !longs && !short && names.has(w)) s.base = w; else break;
    }
    if (!s.base) {
      if (!core && !sign && !longs && !short) fail(tok, tok.k === 'id' ? unknown(tok.s, 'type') : `A type such as int is missing before “${show(tok)}”.`);
      const wide = longs > 1 ? 'long long' : longs ? 'long' : short ? 'short' : core === 'char' ? 'char' : core && core !== 'int' ? core : 'int';
      s.base = wide === 'long' && core === 'double' ? 'double' : sign === 'unsigned' ? `unsigned ${wide}` : sign === 'signed' && wide === 'char' ? 'signed char' : wide;
    }
    return s;
  }
  // * & name [ ] and the parameters of a pointer to a function
  function declarator(s) {
    const type = { base: s.base, const: s.const, ptr: 0, ref: false, dims: [], fp: null, line: s.line, col: s.col }; let name = null, owner = null;
    for (;;) { if (eat('*')) { type.ptr++; while (is('const') || is('volatile')) next(); } else if (is('&') || is('&&')) { next(); type.ref = true; } else break; }
    if (is('(') && look().s === '*') { next(); next(); name = tok.k === 'id' ? next() : null; if (eat('[')) { type.dims.push(is(']') ? null : assign()); need(']', 'The closing ] is missing.'); } close(); type.fp = params(); return { type, name }; }
    if (tok.k === 'id' && !KEYWORDS.has(tok.s)) name = next(); else if (tok.k === 'id' && KEYWORDS.has(tok.s) && !EXTRA.has(tok.s)) fail(tok, `“${tok.s}” is a word of the language and cannot be used as a name. Choose another name.`);
    if (name && is('::')) { next(); owner = name; name = tok.k === 'id' ? next() : fail(tok, 'A name is missing after ::'); }
    while (is('[')) { next(); type.dims.push(is(']') ? null : assign()); need(']', 'The closing ] is missing.'); }
    while (tok.k === 'id' && EXTRA.has(tok.s)) { if (tok.s === 'PROGMEM') s.prog = true; next(); }
    return { type, name, owner };
  }
  const need = (s, text) => eat(s) ?? fail(tok.first || tok.k === 'end' ? behind() : tok, text);
  function params() {
    const list = []; need('(', 'An opening parenthesis ( is missing here.');
    if (is('void') && look().s === ')') next();
    while (!is(')')) {
      if (tok.k === 'end' || is('{') || is(';')) close('after the last value of the function');
      if (eat('...')) break;
      if (!typeStart()) fail(tok, tok.k === 'id' && (look().k === 'id') ? unknown(tok.s, 'type') : tok.k === 'id' ? `The type of “${tok.s}” is missing. Write for example int ${tok.s}.` : `“${show(tok)}” does not fit here. Between the ( ) stand values like int pin.`);
      const s = spec(), d = declarator(s); if (d.type.dims.length) { d.type.dims.shift(); d.type.inner = d.type.dims; d.type.dims = []; d.type.array = true; }
      const q = { ...d.type, x: 'param', name: d.name?.s ?? null, line: (d.name ?? s).line, col: (d.name ?? s).col, type: d.type, def: null }; if (eat('=')) q.def = assign();
      list.push(q); if (!eat(',') && !is(')')) { if (is(';')) fail(tok, 'The values of a function are separated by a comma , not by a semicolon.'); close('after the last value of the function'); }
    }
    next(); return list;
  }
  function record() {
    const kind = next(), name = tok.k === 'id' ? next() : null; let base;
    if (is(':') || is('{')) {
      const def = { d: 'struct', name: name?.s ?? `struct${++anon}`, fields: [], fns: [], line: kind.line, col: kind.col, base: null, union: kind.s === 'union' }; names.add(def.name);
      if (eat(':')) { while (is('public') || is('private') || is('protected')) next(); base = word('After : public comes the name of the other class.'); if (!names.has(base.s)) fail(base, unknown(base.s, 'type')); def.base = base.s; }
      const open = next(); braces.push(open);
      while (!is('}')) {
        if (tok.k === 'end') unclosed();
        if ((is('public') || is('private') || is('protected')) && look().s === ':') { next(); next(); continue; }
        if (eat(';')) continue;
        if (is('~')) fail(tok, 'Destructors (functions with ~) are not part of this simulator. Delete this function.');
        while (is('explicit') || is('inline')) next();
        if (tok.s === def.name && look().s === '(') { const at = next(), f = fn(at, null, def.name); f.maker = true; def.fns.push(f); continue; }
        if (!typeStart()) fail(tok, tok.k === 'id' && look().k === 'id' ? unknown(tok.s, 'type') : `“${show(tok)}” does not fit here. Inside ${kind.s} { } stand variables and functions with their type.`);
        const s = spec(); if (s.def) def.fns.push(s.def); if (eat(';')) continue;
        do {
          const d = declarator(s);
          if (is('operator')) fail(tok, 'Own operators are not part of this simulator. Write a normal function instead.');
          if (!d.name) fail(tok, `A name is missing before “${show(tok)}”.`);
          if (is('(')) { def.fns.push(fn(d.name, d.type, def.name)); break; }
          if (is(':')) fail(tok, 'Bit fields are not part of this simulator. Delete the : and the number.');
          const f = { d: 'var', name: d.name.s, type: d.type, line: d.name.line, col: d.name.col, init: null, static: s.static, const: s.const }; if (eat('=')) f.init = is('{') ? list() : assign(); else if (is('{')) f.init = list();
          def.fields.push(f); if (is(',') || is(';')) continue; semi();
        } while (eat(','));
        eat(';');
      }
      braces.pop(); next(); return { name: def.name, def };
    }
    if (!name) fail(tok, `A name is missing after ${kind.s}.`);
    return { name: name.s };
  }
  function choice() {
    const kind = next(); const cls = eat('class') ?? eat('struct'), name = tok.k === 'id' ? next() : null; let base;
    if (is(':')) { next(); base = spec().base; }
    if (!is('{')) { if (!name) fail(tok, 'A name or { is missing after enum.'); return { name: name.s }; }
    next(); const def = { d: 'enum', name: name?.s ?? `enum${++anon}`, items: [], cls: !!cls, base, line: kind.line, col: kind.col }; names.add(def.name);
    while (!is('}')) { if (tok.k !== 'id') fail(tok.k === 'end' ? behind() : tok, `In enum { } stand names separated by commas. “${show(tok)}” does not fit here.`); const n = next(); def.items.push({ name: n.s, line: n.line, col: n.col, e: eat('=') ? ternary() : null }); if (!eat(',') && !is('}')) fail(tok.first ? behind() : tok, 'A comma is missing between two names of the enum.'); }
    next(); return { name: def.name, def };
  }

  // ---- functions and variables ----
  function fn(name, type, owner) {
    const f = { d: 'fn', name: name.s, type, owner, line: name.line, col: name.col, params: params(), body: null, inits: [] };
    while (['const', 'override', 'noexcept', 'final'].includes(tok.s)) next();
    if (is(':')) { do { next(); if (tok.k !== 'id') fail(tok, `After the : stand the names of variables with their first value, for example : pin(p). “${show(tok)}” is not a name.`); const n = next(); f.inits.push(node('init', n, { name: n.s, args: is('{') ? list().items : args() })); } while (is(',')); }
    if (is('{')) { if (inside) fail(name, `The function ${inside.name}() from line ${inside.line} is not closed yet. Add a } before this line.`); inside = f; f.body = block(); inside = null; return f; }
    if (tok.first && look(-1).s === ')' && !is(';')) fail(behind(), tok.s === '}' || tok.k === 'end' ? 'A semicolon ; is missing at the end of this line.' : `After ${name.s}( ) comes an opening { with the commands of the function.`);
    semi(); return f;
  }
  const likeParams = () => { const a = look(), b = look(2); return a.s === ')' || (typeStart(a) && (b.s !== '(' || look(3).s === '*')) || (a.k === 'id' && b.k === 'id'); };
  function declare(s, out, global) {
    do {
      const d = declarator(s);
      if (!d.name) { if (tok.k === 'num') fail(tok, `A name is missing between ${s.base} and ${tok.v}.`); fail(tok, `A name is missing before “${show(tok)}”.`); }
      if (is('(') && (s.base === 'void' && !d.type.ptr || likeParams())) { const f = fn(d.name, d.type, d.owner?.s ?? null); f.static = s.static; out.push(f); return false; }
      const v = { d: 'var', name: d.name.s, owner: d.owner?.s, type: d.type, init: null, args: null, static: s.static, extern: s.extern, prog: s.prog, const: s.const, line: d.name.line, col: d.name.col };
      if (eat('=')) { if (is(';')) fail(tok, `The value of ${v.name} is missing after the =.`); v.init = is('{') ? list() : assign(); }
      else if (is('(')) v.args = args(); else if (is('{')) v.init = list();
      else if (is('==')) fail(tok, 'To store a value write one =, not ==.');
      else if (tok.line === last().line && (tok.k === 'num' || tok.k === 'str' || tok.k === 'chr')) fail(tok, `An = is missing between ${v.name} and ${show(tok)}.`);
      else if (tok.line === last().line && tok.k === 'id' && !KEYWORDS.has(tok.s)) fail(tok, `“${v.name} ${tok.s}” are two names. A name must be one word: ${v.name}_${tok.s}. If these are two variables, put a comma between them.`);
      out.push(v); if (!global) locals.push({ name: v.name, line: v.line, fn: inside?.name });
    } while (eat(','));
    return true;
  }
  function top() {
    if (eat(';')) return;
    if (is('}')) fail(tok, 'There is one } too many here. Compare the number of { and } above this line.');
    if (is('typedef')) { next(); const s = spec(); if (s.def) items.push(s.def); const d = declarator(s); if (!d.name) fail(tok, 'A name is missing after typedef.'); names.add(d.name.s); items.push({ d: 'type', name: d.name.s, type: d.type, line: d.name.line, col: d.name.col }); return semi(); }
    if (is('using')) { next(); if (is('namespace')) { while (!is(';') && tok.k !== 'end') next(); return semi(); } const n = next(); need('=', 'After using and the name comes =.'); const s = spec(), d = declarator(s); names.add(n.s); items.push({ d: 'type', name: n.s, type: d.type, line: n.line, col: n.col }); return semi(); }
    if (is('template') || is('namespace')) fail(tok, `“${tok.s}” is not part of this simulator. Write a normal function for each type you need.`);
    if (tok.k === 'id' && names.has(tok.s) && look().s === '::' && look(2).s === tok.s && look(3).s === '(') { const owner = next(); next(); const f = fn(next(), null, owner.s); f.maker = true; items.push(f); return; }
    if (!typeStart()) outside();
    const s = spec(); if (s.def) { items.push(s.def); if (eat(';')) return; if (tok.first && !is('*')) fail(behind(), `A semicolon ; is missing behind the closing } of ${s.def.name}.`); }
    if (declare(s, items, true)) semi();
  }
  function outside() {
    const t = tok, n = look();
    if (t.k === 'id' && (n.k === 'id' || elsewhere(t.s, 'type') || (n.s === '*' && look(2).k === 'id' && !KEYWORDS.has(t.s)))) fail(t, unknown(t.s, 'type'));
    if (t.k === 'id' && n.s === '(') { let i = p + 1, d = 0; do { if (toks[i].s === '(') d++; if (toks[i].s === ')') d--; i++; } while (d && i < toks.length); if (toks[i]?.s === '{' && !KEYWORDS.has(t.s)) fail(t, `The type is missing before ${t.s}. Write void ${t.s}( ) if the function gives nothing back.`); }
    if (KEYWORDS.has(t.s) || n.s === '(' || n.s === '.' || STORES.has(n.s) || n.s === '++' || n.s === '--') fail(t, `“${show(t)}” stands outside of every function. Commands belong between the { } of setup() or loop(). Perhaps a } above this line is too much.`);
    fail(t, `“${show(t)}” does not fit here. Outside of the functions stand only variables, functions and lines with #.`);
  }

  // ---- statements ----
  function unclosed() { const b = odd ?? braces.at(-1); fail(b, `This { is never closed. Add a } where the block ends${inside && !odd ? ` (it belongs to ${inside.name}())` : ''}.`); }
  const S = (s, at, more) => ({ s, line: at.line, col: at.col, ...more });
  function block() {
    const open = next(), body = []; braces.push(open);
    while (!is('}')) { if (tok.k === 'end') unclosed(); body.push(statement()); }
    if (tok.first && !odd && tok.col !== indent(open) && tok.line !== open.line) odd = open;
    braces.pop(); const end = next(); return S('block', open, { body, end: end.line });
  }
  function condition(word, example) { need('(', `After ${word} comes a condition in parentheses, for example ${example}`); if (is(')')) fail(tok, `The condition of ${word} is empty. Write for example ${example}`); const e = expression(); close(`after the condition of ${word}`); return e; }
  const empty = () => is(';') ? { line: tok.line, col: tok.col } : null;
  function statement() {
    const at = tok;
    if (is('{')) return block();
    if (eat(';')) return S('none', at);
    if (tok.k === 'id') switch (tok.s) {
      case 'if': { next(); if (is('constexpr')) next(); const q = condition('if', 'if (x > 5)'), stop = empty(), a = statement(); let b = null; if (is('else')) { next(); b = statement(); } return S('if', at, { q, a, b, stop }); }
      case 'else': return fail(at, 'This else has no if. Often a semicolon behind if ( ) or a missing { } is the reason.');
      case 'while': { next(); const q = condition('while', 'while (x < 5)'), stop = empty(); return S('while', at, { q, a: statement(), stop }); }
      case 'do': { next(); const a = statement(); if (!eat('while')) fail(tok, 'After do { } comes while (condition);'); const q = condition('while', 'while (x < 5)'); semi(); return S('do', at, { a, q }); }
      case 'for': return loop();
      case 'switch': { next(); const q = condition('switch', 'switch (x)'); if (!is('{')) fail(tok, 'After switch (x) comes { with the cases.'); return S('switch', at, { q, a: block() }); }
      case 'case': { next(); const e = ternary(); if (!eat(':')) fail(tok.first ? behind() : tok, 'After case and its value comes a colon : .'); return S('case', at, { e }); }
      case 'default': next(); if (!eat(':')) fail(tok.first ? behind() : tok, 'After default comes a colon : .'); return S('case', at, { e: null });
      case 'break': case 'continue': next(); semi(); return S(at.s, at);
      case 'return': { next(); const e = is(';') ? null : is('{') ? list() : tok.first && tok.line !== at.line && (is('}') || KEYWORDS.has(tok.s)) ? null : expression(); semi(); return S('return', at, { e }); }
      case 'goto': { next(); const n = word('After goto comes the name of a place in this function.'); semi(); return S('goto', at, { name: n.s }); }
      case 'typedef': case 'using': return fail(at, `Put ${at.s} outside of the functions, at the top of the program.`);
      case 'try': case 'catch': case 'throw': case 'asm': case 'template': case 'namespace': return fail(at, `“${at.s}” is not part of this simulator.`);
      case 'elif': case 'elseif': return fail(at, 'In C++ this is written as two words: else if (condition)');
      default:
        if (look().s === ':' && look(2).s !== ':' && !KEYWORDS.has(at.s)) { next(); next(); return S('label', at, { name: at.s }); }
        if (starts()) { const s = spec(), body = []; if (s.def) { if (s.def.d === 'struct' && s.def.fns.length) fail(at, 'Put a struct with functions outside of setup() and loop(), at the top of the program.'); body.push(S('def', at, { def: s.def })); if (eat(';')) return body[0]; } const list = []; if (declare(s, list, false)) semi(); for (const v of list) body.push(S(v.d === 'fn' ? 'proto' : 'var', v, { v })); return S('many', at, { body }); }
        if (look().k === 'id' && look().line === at.line && !KEYWORDS.has(at.s) && [';', '=', '(', '[', ',', '{'].includes(look(2).s)) fail(at, unknown(at.s, 'type'));
    }
    const e = expression(); semi(); return S('do1', at, { e });
  }
  function starts() {
    if (BASIC.has(tok.s) || EXTRA.has(tok.s)) return look().s !== '(' || (look(2).s === '*' && look(4).s === ')' && look(5).s === '('); // int (*f)(int) = …
    if (RECORD.has(tok.s) || tok.s === 'enum') return true;
    const n = look(); return names.has(tok.s) && ((n.k === 'id' && !locals.some(v => v.name === tok.s)) || n.s === '*' || n.s === '&');
  }
  function loop() {
    const at = next(), hint = 'The three parts of for ( ) are separated by semicolons: for (int i = 0; i < 10; i++)'; need('(', `After for come parentheses: for (int i = 0; i < 10; i++)`);
    let a = null, q = null, step = null;
    if (!is(';')) {
      if (starts()) { const s = spec(), list = []; declare(s, list, false); if (is(':') && list.length === 1) { next(); const over = expression(); close(); return S('each', at, { v: list[0], over, a: statement() }); } a = S('many', at, { body: list.map(v => S('var', v, { v })) }); }
      else { const e = expression(); a = S('do1', e, { e }); }
    }
    if (!eat(';')) fail(tok, hint); if (!is(';')) q = expression(); if (!eat(';')) fail(tok, hint);
    if (!is(')')) step = expression(); if (is(';')) fail(tok, 'After the third part of for ( ) comes ) and no semicolon.'); close('of for ( )');
    const stop = empty(); return S('for', at, { a, q, step, body: statement(), stop });
  }

  // ---- expressions ----
  function expression() { let e = assign(); while (is(',')) { const at = next(); e = node('comma', at, { l: e, r: assign() }); } return e; }
  function assign() { const l = ternary(); if (!STORES.has(tok.s)) return l; const at = next(); return node('set', at, { o: at.s, l, r: is('{') ? list() : assign() }); }
  function ternary() { const q = many(1); if (!is('?')) return q; const at = next(), a = assign(); if (!eat(':')) fail(tok, 'The short form condition ? a : b needs a colon : between the two values.'); return node('sel', at, { q, a, b: assign() }); }
  function many(min) {
    let l = unary();
    while (LEVEL[tok.s] >= min) { const at = next(); if (at.s === '<' && is('=')) fail(at, 'Write <= without a space.'); if (at.s === '&' && is('&')) fail(at, 'Write && without a space.'); const r = many(LEVEL[at.s] + 1); if (l.x === 'bin' && !l.wrapped && '< > <= >='.split(' ').includes(l.o) && '< > <= >='.split(' ').includes(at.s)) fail(at, 'Two comparisons cannot be joined like this. Write (a < b && b < c).'); l = node('bin', at, { o: at.s, l, r }); }
    if (min === 1 && is('=') && look().s === '>') fail(tok, '=> does not exist. Greater or equal is written >=.'); if (min === 1 && is('=') && look().s === '<') fail(tok, '=< does not exist. Less or equal is written <=.');
    return l;
  }
  // Is this ( the start of a cast such as (int) or (const char *)?
  function castAhead() { let i = p + 1; if (!typeStart(toks[i])) return false; while (typeStart(toks[i])) i++; if (toks[i].s === '(') return false; while (['*', '&', 'const'].includes(toks[i].s)) i++; return toks[i].s === ')' && !(toks[i + 1].s === '.' ); }
  function plainType() { const s = spec(), t = declarator(s); return t.type; }
  function unary() {
    const at = tok;
    if (at.k === 'op') switch (at.s) {
      case '!': case '~': case '-': case '+': case '*': case '&': next(); return node('un', at, { o: at.s, e: unary() });
      case '++': case '--': next(); return node('inc', at, { d: at.s === '++' ? 1 : -1, post: false, e: unary() });
      case '(': if (castAhead()) { next(); const type = plainType(); next(); return node('cast', at, { type, e: unary() }); }
    }
    if (at.k === 'id') {
      if (at.s === 'sizeof') { next(); if (is('(') && typeStart(look())) { next(); const type = plainType(); close(); return node('size', at, { type }); } return node('size', at, { e: unary() }); }
      if (at.s === 'new') { next(); const s = spec(), type = { base: s.base, const: s.const, ptr: 0, ref: false, dims: [], line: s.line, col: s.col }; while (eat('*')) type.ptr++; let n = null; if (eat('[')) { n = expression(); need(']', 'The closing ] is missing.'); } return postfix(node('new', at, { type, n, args: is('(') ? args() : [] })); }
      if (at.s === 'delete') { next(); if (eat('[')) need(']', 'The closing ] is missing.'); return node('del', at, { e: unary() }); }
    }
    return postfix(primary());
  }
  function postfix(e) {
    for (;;) {
      const at = tok;
      if (is('(')) e = node('call', e, { f: e, a: args() });
      else if (is('[')) { next(); if (is(']')) fail(tok, 'The number of the place is missing between [ ].'); const i = expression(); need(']', 'The closing ] is missing.'); e = node('idx', at, { b: e, i }); }
      else if (is('.') || is('->')) { next(); if (tok.k !== 'id') fail(tok, `A name is missing after ${at.s}`); const n = next(); e = node('mem', n, { b: e, name: n.s, arrow: at.s === '->' }); }
      else if (is('++') || is('--')) { next(); e = node('inc', at, { d: at.s === '++' ? 1 : -1, post: true, e }); }
      else return e;
    }
  }
  function args() {
    const open = next(), out = []; if (eat(')')) return out;
    for (;;) {
      if (is(',')) fail(tok, 'There is a value missing before this comma, or one comma too many.');
      out.push(is('{') ? list() : assign());
      if (eat(',')) { if (is(')')) fail(tok, 'After the last comma a value is missing. Add it or delete the comma.'); continue; }
      if (eat(')')) return out; macroSemicolon(tok);
      if (tok.first || is(';') || is('{') || is('}') || tok.k === 'end') fail(behind(), `The closing parenthesis ) is missing. The ( stands in line ${open.line}.`);
      if (is('=')) fail(tok, 'An = is not possible here. To compare two values write ==.');
      fail(tok, `A comma is missing before “${show(tok)}”. The values between ( ) are separated by commas.`);
    }
  }
  function list() {
    const at = next(), items = [];
    while (!is('}')) {
      if (is('.') && look().k === 'id' && look(2).s === '=') { next(); const n = next(); next(); items.push({ ...(is('{') ? list() : assign()), field: n.s }); }
      else items.push(is('{') ? list() : assign());
      if (!eat(',') && !is('}')) { if (tok.k === 'end' || is(';')) fail(behind(), 'The closing } of the list is missing.'); fail(tok, `A comma is missing before “${show(tok)}” in the list.`); }
    }
    next(); return node('list', at, { items });
  }
  function primary() {
    const at = tok;
    if (at.k === 'num') { next(); return node('num', at, { v: at.v, real: at.real, end: at.end, free: at.free }); }
    if (at.k === 'chr') { next(); return node('chr', at, { v: at.v }); }
    if (at.k === 'str') { let v = ''; while (tok.k === 'str') v += next().v; return node('str', at, { v }); }
    if (is('(')) { next(); const e = expression(); close(); if (e.x === 'bin') e.wrapped = true; return e.x === 'set' ? { ...e, wrapped: true } : e; }
    if (is('::') && look().k === 'id') { next(); const n = next(); return node('id', n, { name: n.s, top: true }); }
    if (is('[')) return lambda();
    if (is('{')) return list();
    if (at.k === 'id') {
      if (at.s === 'true' || at.s === 'false') { next(); return node('bool', at, { v: at.s === 'true' ? 1 : 0 }); }
      if (at.s === 'nullptr') { next(); return node('null', at); }
      if (at.s === 'this') { next(); return node('this', at); }
      if (/_cast$/.test(at.s) && KEYWORDS.has(at.s)) { next(); need('<', `After ${at.s} comes the type in < >.`); const type = plainType(); need('>', 'The closing > is missing.'); need('(', 'The value in ( ) is missing.'); const e = expression(); close(); return node('cast', at, { type, e }); }
      if (at.s === 'std' && look().s === '::') fail(at, `std::${show(look(2))} is not part of this simulator. ${look(2).s === 'string' ? 'Use String instead.' : 'Use an array instead.'}`);
      if (typeStart()) { const n = look(); if (n.s === '(' || n.s === '{' || BASIC.has(at.s)) { const s = spec(); if (is('(')) return node('make', at, { base: s.base, a: args() }); if (is('{')) return node('make', at, { base: s.base, a: list().items }); fail(at, `The type ${at.s} does not fit here. ${last().s === ')' ? '' : 'To change the type of a value write (int)x. When you call a function, write only the names without types.'}`.trim()); }
        if (n.s === '::') { next(); next(); const m = word(`After ${at.s}:: comes one of its names.`); return node('id', m, { name: m.s, of: at.s }); }
        if (n.k === 'id') fail(at, `The type ${at.s} does not fit here. When you call a function, write only the name of the value, without its type.`); }
      if (KEYWORDS.has(at.s)) fail(at, last().first === undefined ? `“${at.s}” does not fit here.` : `“${at.s}” cannot stand here. Look at the line before: a ; or a value may be missing.`);
      next(); if (is('::') && look().k === 'id') { next(); const m = next(); return node('id', m, { name: m.s, of: at.s }); }
      return node('id', at, { name: at.s });
    }
    macroSemicolon(at);
    if (at.k === 'end') unclosed();
    const before = last();
    if ([')', ';', ',', ']', '}'].includes(at.s) && before) fail(before.line === at.line ? at : behind(), before.k === 'op' && !')]}'.includes(before.s) ? `A value is missing after “${show(before)}”.` : `A value is missing before “${at.s}”.`);
    if (at.s === '=') fail(at, 'This = does not fit here. Compare with ==, store with one = after a variable name.');
    fail(at, `“${show(at)}” does not fit here. Look for a missing value, a missing sign or a missing quote before it.`);
  }
  function lambda() {
    const at = next(), captures = []; while (!is(']')) { if (tok.k === 'end') fail(at, 'The closing ] is missing.'); captures.push(show(next())); } next();
    const f = { d: 'fn', name: `function in line ${at.line}`, type: null, owner: null, line: at.line, col: at.col, params: is('(') ? params() : [], body: null, inits: [], captures };
    if (is('mutable')) next(); if (eat('->')) f.type = plainType();
    if (!is('{')) fail(tok, 'After [ ]( ) comes { with the commands.'); const keep = inside; inside = f; f.body = block(); inside = keep; return node('lambda', at, { f });
  }
  while (tok.k !== 'end') top();
  return { items, locals };
}
