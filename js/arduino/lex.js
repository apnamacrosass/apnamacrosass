// Step 1 of the interpreter: cuts a sketch into tokens and carries out the lines that start with #.
// Token: { k: 'id' | 'op' | 'num' | 'str' | 'chr' | 'end', s: text of names and signs, v: value, line, col, to: column behind it, first: first on its line }
// Texts are kept as bytes (UTF-8), one JavaScript character per byte, because that is what the board stores and counts.

export class Fault extends Error {
  constructor(text, at) { super(text); this.line = at?.line ?? 1; this.column = at?.col ?? 1; }
}
export const fail = (at, text) => { throw new Fault(text, at); };

const encoder = new TextEncoder(), decoder = new TextDecoder();
export const toBytes = text => /^[\x00-\x7f]*$/.test(text) ? text : Array.from(encoder.encode(text), b => String.fromCharCode(b)).join('');
export const fromBytes = bytes => /^[\x00-\x7f]*$/.test(bytes) ? bytes : decoder.decode(Uint8Array.from(bytes, c => c.charCodeAt(0)));

const PART = new RegExp([
  /(?<gap>[\s\u00a0\ufeff\u200b]+|\\\r?\n|\/\/[^\n]*|\/\*[^]*?\*\/)/,
  /(?<raw>R"(?<mark>[^()\\\s"]{0,16})\((?<inner>[^]*?)\)\k<mark>")/,
  /(?<str>"(?:[^"\\\n]|\\\r?\n|\\.)*")/,
  /(?<chr>'(?:[^'\\\n]|\\.)+')/,
  /(?<num>0[xX][0-9a-fA-F](?:'?[0-9a-fA-F])*[uUlL]*|0[bB][01](?:'?[01])*[uUlL]*|(?:\d(?:'?\d)*(?:\.(?:\d(?:'?\d)*)?)?|\.\d+)(?:[eE][+-]?\d+)?[uUlLfF]*)/,
  /(?<id>[A-Za-z_$]\w*)/,
  /(?<op><<=|>>=|\.\.\.|::|->|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||[-+*/%&|^]=|##|[-+*/%&|^~!<>=?:;,.(){}[\]#])/,
].map(r => r.source).join('|'), 'y');
const INCLUDE = /#[ \t]*include[ \t]*([<"])([^<>"\n]*)([>"])/y;
const WORDS = new Map([['and', '&&'], ['or', '||'], ['not', '!']]);
const ESCAPES = { n: '\n', t: '\t', r: '\r', 0: '\0', a: '\x07', b: '\b', f: '\f', v: '\v', e: '\x1b' };
const unescape = text => toBytes(text.replace(/\\\r?\n/g, '')).replace(/\\(?:x([0-9a-fA-F]{1,2})|([0-7]{1,3})|(.))/g, (_, hex, oct, c) => hex ? String.fromCharCode(parseInt(hex, 16)) : oct ? String.fromCharCode(parseInt(oct, 8) & 255) : ESCAPES[c] ?? c);

function number(text, at) {
  const plain = text.replace(/'/g, ''), hex = /^0[xX]/.test(plain), real = !hex && !/^0[bB]/.test(plain) && /[.eEfF]/.test(plain), end = (hex ? /[uUlL]*$/ : /[uUlLfF]*$/).exec(plain)[0].toLowerCase(), body = plain.slice(0, plain.length - end.length);
  if (real) return { v: Number(body), real: true, end };
  let v; if (/^0[0-7]+$/.test(body)) v = parseInt(body, 8); else if (/^0\d+$/.test(body)) fail(at, `${body} starts with 0. That means an octal number, where only the digits 0 to 7 exist. Remove the 0 in front.`); else v = Number(body);
  if (!Number.isSafeInteger(v)) v = BigInt(body);
  return { v, real: false, end, free: /^0/.test(body) && body !== '0' };
}

export function scan(source) {
  const list = []; let pos = 0, line = 1, start = 0, first = true, space = false;
  const at = () => ({ line, col: pos - start + 1 });
  const lines = text => { for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) { line++; start = pos + i + 1; } };
  const push = (k, text, more) => { const t = { k, s: undefined, v: undefined, line, col: pos - start + 1, to: pos - start + 1 + text.length, first, space, ...more }; list.push(t); first = space = false; lines(text); if (line !== t.line) t.to = t.col + 1; pos += text.length; };
  while (pos < source.length) {
    if (source[pos] === '#' && first) { INCLUDE.lastIndex = pos; const m = INCLUDE.exec(source); if (m) { push('inc', m[0], { v: m[2].trim() }); continue; } }
    PART.lastIndex = pos; const m = PART.exec(source);
    if (!m) strange(source, pos, at());
    const g = m.groups, text = m[0];
    if (g.gap !== undefined) { const joined = text[0] === '\\'; lines(text); pos += text.length; space = true; if (!joined && text[0] !== '/' && text.includes('\n')) first = true; continue; }
    if (g.id !== undefined) push(...(WORDS.has(text) ? ['op', text, { s: WORDS.get(text) }] : ['id', text, { s: text }]));
    else if (g.op !== undefined) { if (text === '/' && source[pos + 1] === '*') strange(source, pos, at()); push('op', text, { s: text }); }
    else if (g.num !== undefined) { if (/[\w$]/.test(source[pos + text.length] ?? '')) { const all = /^[\w$.]+/.exec(source.slice(pos))[0]; fail(at(), `“${all}” is neither a number nor a name. Names cannot start with a digit, and units are not written into the program.`); } push('num', text, number(text, at())); }
    else if (g.raw !== undefined) push('str', text, { v: toBytes(g.inner) });
    else if (g.str !== undefined) push('str', text, { v: unescape(text.slice(1, -1)) });
    else { const v = unescape(text.slice(1, -1)); if (v.length > 1 && /^[\x20-\x7e]+$/.test(v)) fail(at(), `Single quotes hold exactly one character, like 'A'. For a text write "${v}" with double quotes.`); push('chr', text, { v: v.charCodeAt(v.length - 1) }); }
  }
  list.push({ k: 'end', line, col: Math.max(1, pos - start + 1), to: pos - start + 1, first: true });
  return list;
}

function strange(source, pos, at) {
  const c = String.fromCodePoint(source.codePointAt(pos)), two = source.slice(pos, pos + 2);
  if (c === '"') fail(at, 'This text starts with " but has no closing " on the same line. Add the second ".');
  if (two === "''") fail(at, "There is nothing between the two ' signs. Write one character between them, like 'A'.");
  if (c === "'") fail(at, "This character starts with ' but the closing ' is missing. Write it like 'A'.");
  if (two === '/*') fail(at, 'This comment starts with /* but never ends. Add */ behind it.');
  if ('“”„‟″«»'.includes(c)) fail(at, `This is a printed quotation mark ${c}. Delete it and type the straight sign " from your keyboard.`);
  if ('‘’‚′`´'.includes(c)) fail(at, `This sign ${c} is not the straight quote. Delete it and type ' from your keyboard.`);
  if ('–—−'.includes(c)) fail(at, `This is a long dash ${c}, not a minus sign. Delete it and type - from your keyboard.`);
  if ('；'.includes(c)) fail(at, 'This semicolon comes from another keyboard. Type ; again.');
  fail(at, /\p{L}/u.test(c) ? `The letter “${c}” is not allowed here. Names use only a to z, A to Z, digits and _.` : `The sign “${c}” has no meaning at this place. Delete it.`);
}

// ---- the lines with # --------------------------------------------------------------------------------------
const DIRECTIVES = ['define', 'include', 'ifdef', 'ifndef', 'if', 'elif', 'else', 'endif', 'undef', 'pragma', 'error', 'warning', 'line'];
export const readMacros = text => { const map = new Map(); prepare(text, { macros: map }); for (const m of map.values()) m.core = true; return map; };
const TYPE = /^(void|int|long|short|float|double|bool|boolean|char|byte|word|unsigned|String|u?int\d+_t)$/;

// macros: Map that is filled; include(name, token): called for every #include
export function prepare(source, { macros = new Map(), include = () => {} } = {}) {
  const src = scan(source), out = [], ifs = []; let part = [], i = 0;
  const live = () => ifs.every(f => f.on), flush = () => { out.push(...expand(part, macros)); part = []; };
  while (i < src.length - 1) {
    const t = src[i];
    if (t.k === 'inc') { flush(); if (live()) include(t.v, t); i++; continue; }
    if (t.s !== '#' || !t.first) { if (live()) part.push(t); i++; continue; }
    flush(); const row = []; for (i++; !src[i].first; i++) row.push(src[i]);
    const [d, ...rest] = row; if (!d) continue;
    if (d.s === 'ifdef' || d.s === 'ifndef') { if (!rest[0]) fail(d, `A name is missing after #${d.s}.`); const on = macros.has(rest[0].s) === (d.s === 'ifdef'); ifs.push({ on, done: on, at: t }); continue; }
    if (d.s === 'if') { const on = live() ? !!condition(rest, macros, d) : false; ifs.push({ on, done: on, at: t }); continue; }
    if (d.s === 'elif' || d.s === 'else' || d.s === 'endif') {
      const f = ifs.at(-1); if (!f) fail(t, `#${d.s} has no #if before it.`);
      if (d.s === 'endif') ifs.pop(); else { f.on = !f.done && (d.s === 'else' || !!condition(rest, macros, d)); f.done ||= f.on; } continue;
    }
    if (!live()) continue;
    if (d.s === 'define') define(rest, macros, d);
    else if (d.s === 'undef') macros.delete(rest[0]?.s);
    else if (d.s === 'include') fail(rest[0] ?? d, 'Write the name of the library between < and >, for example #include <Servo.h>');
    else if (d.s === 'error') fail(t, rest.map(raw).join(' ') || 'The program stops here because of #error.');
    else if (!DIRECTIVES.includes(d.s)) fail(t, `#${raw(d)} is unknown. Known are #define, #include, #ifdef, #if, #else and #endif.`);
  }
  if (ifs.length) fail(ifs.at(-1).at, 'This #if is never closed. Add #endif behind the lines that belong to it.');
  flush(); out.push(src.at(-1)); return out;
}
const raw = t => t.s ?? (t.k === 'str' ? JSON.stringify(t.v) : t.k === 'chr' ? `'${String.fromCharCode(t.v)}'` : String(t.v));

function define(rest, macros, d) {
  const name = rest[0]; if (name?.k !== 'id') fail(name ?? d, 'After #define comes a name and then its value, for example #define LED 13');
  let params = null, i = 1, any = false;
  if (rest[1]?.s === '(' && !rest[1].space) { params = []; for (i = 2; rest[i] && rest[i].s !== ')'; i++) { if (rest[i].s === '...') { any = true; params.push('__VA_ARGS__'); } else if (rest[i].k === 'id') params.push(rest[i].s); } if (!rest[i]) fail(name, `The closing ) is missing in #define ${name.s}(…)`); i++; }
  const body = rest.slice(i);
  if (body[0]?.s === '=') fail(body[0], `#define needs no = sign. Write #define ${name.s} ${body.slice(1).filter(t => t.s !== ';').map(raw).join(' ')}`);
  macros.set(name.s, { params, body, any, line: name.line, col: name.col });
}

export function expand(list, macros, hide = null) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const t = list[i], m = t.k === 'id' && !hide?.has(t.s) ? macros.get(t.s) : undefined;
    if (!m || (m.params && list[i + 1]?.s !== '(')) { out.push(t); continue; }
    // int max(int a, int b) { … }: the sketch writes its own function with the name of a macro of the core
    if (m.core && m.params && TYPE.test(list[i - 1]?.s ?? '')) { macros.delete(t.s); out.push(t); continue; }
    const args = [];
    if (m.params) {
      let depth = 0, part = []; i++;
      for (i++; ; i++) {
        const a = list[i]; if (!a) fail(t, `The closing ) of ${t.s}( is missing.`);
        if (a.s === ')' && !depth) break;
        if ('([{'.includes(a.s ?? '?')) depth++; else if (')]}'.includes(a.s ?? '?')) depth--;
        if (a.s === ',' && !depth && !(m.any && args.length === m.params.length - 1)) { args.push(part); part = []; } else part.push(a);
      }
      if (part.length || args.length || m.params.length === 1) args.push(part);
      while (m.any && args.length < m.params.length) args.push([]);
      if (args.length !== m.params.length || (m.params.length === 1 && !args[0].length && !m.any)) fail(t, `${t.s}( ) needs ${m.params.length} value${m.params.length === 1 ? '' : 's'} (${m.params.join(', ')}), but there ${args.flat().length ? args.length === 1 ? 'is 1' : `are ${args.length}` : 'is none'}.`);
    }
    const mine = new Set(hide); mine.add(t.s);
    const place = b => ({ ...b, line: t.line, col: t.col, to: t.to, first: false, mac: t.mac ?? t.s }), body = [];
    for (let j = 0; j < m.body.length; j++) {
      const b = m.body[j], at = m.params ? m.params.indexOf(b.s) : -1;
      if (b.s === '#' && m.params?.includes(m.body[j + 1]?.s)) { const a = args[m.params.indexOf(m.body[++j].s)]; body.push(place({ k: 'str', v: a.map(raw).join(a.some(x => x.space) ? ' ' : '') })); continue; }
      if (m.body[j + 1]?.s === '##' && m.body[j + 2]) { const side = x => { const k = m.params ? m.params.indexOf(x.s) : -1; return k >= 0 ? args[k].map(raw).join('') : raw(x); }; body.push(...scan(side(b) + side(m.body[j + 2])).slice(0, -1).map(place)); j += 2; continue; }
      if (at >= 0) body.push(...expand(args[at], macros, hide)); else body.push(place(b));
    }
    out.push(...expand(body, macros, mine));
  }
  return out;
}

// #if with numbers, names, defined( ) and the usual operators
function condition(row, macros, at) {
  const list = []; for (let i = 0; i < row.length; i++) { if (row[i].s !== 'defined') { list.push(row[i]); continue; } const open = row[i + 1]?.s === '(', name = row[i + (open ? 2 : 1)]; list.push({ k: 'num', v: macros.has(name?.s) ? 1 : 0 }); i += open ? 3 : 1; }
  const t = expand(list, macros); let p = 0;
  const LEVEL = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  const DO = { '||': (a, b) => a || b ? 1 : 0, '&&': (a, b) => a && b ? 1 : 0, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '&': (a, b) => a & b, '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b), '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '<<': (a, b) => a << b, '>>': (a, b) => a >> b, '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => b ? Math.trunc(a / b) : 0, '%': (a, b) => b ? a % b : 0 };
  const one = () => { const x = t[p++]; if (!x) fail(at, 'The condition of this #if is not complete.'); if (x.s === '!') return one() ? 0 : 1; if (x.s === '-') return -one(); if (x.s === '(') { const v = many(1); p++; return v; } return x.k === 'num' ? Number(x.v) : x.k === 'chr' ? x.v : 0; };
  const many = min => { let a = one(); while (LEVEL[t[p]?.s] >= min) { const o = t[p++].s; a = DO[o](a, many(LEVEL[o] + 1)); } return a; };
  return many(1);
}
