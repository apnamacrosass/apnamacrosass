// Colours for an editor: a list of lines, each a list of [kind, text]. The texts of a line joined give the line again.
// kinds: keyword type number string comment name pre other. It also works while a program is only half typed.
import { KEYWORDS } from './parse.js';
import { library } from './lib/index.js';
const TYPES = new Set(['void', 'bool', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', 'auto', 'boolean', 'byte', 'word', 'String', 'size_t', 'int8_t', 'uint8_t', 'int16_t', 'uint16_t', 'int32_t', 'uint32_t', 'int64_t', 'uint64_t']);
const PIECE = /(\/\/.*|\/\*.*?(?:\*\/|$))|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(\b(?:0[xX][\da-fA-F]+|0[bB][01]+|\d+(?:\.\d*)?(?:[eE][-+]?\d+)?)[uUlLfF]*\b|\.\d+)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_"'/\d]+|.)/g;
let known = null;
export function highlight(source) {
  if (!known) { known = new Set(); for (const b of ['uno', 'esp32']) { const l = library(b); for (const m of [l.functions, l.constants, l.objects]) for (const n of m.keys()) if (n[0] !== '#') known.add(n); for (const n of l.classes.keys()) known.add(n); for (const n of l.macros) known.add(n); } for (const c of library('uno').classes.values()) for (const n of c.does.keys()) known.add(n); for (const n of ['print', 'println', 'printf', 'write', 'setup', 'loop', 'F', ...library('uno').text.keys()]) known.add(n); }
  let open = false;
  return String(source).split('\n').map(line => {
    const out = [], put = (kind, text) => { const last = out.at(-1); if (last && last[0] === kind) last[1] += text; else out.push([kind, text]); }; let at = 0;
    if (open) { const end = line.indexOf('*/'); if (end < 0) return line ? [['comment', line]] : []; put('comment', line.slice(0, end + 2)); at = end + 2; open = false; }
    const pre = /^\s*#\s*\w*/.exec(line.slice(at)); let include = false; if (pre && !out.length) { put('pre', pre[0]); at += pre[0].length; include = /include$/.test(pre[0]); }
    PIECE.lastIndex = at;
    for (let m; (m = PIECE.exec(line));) {
      if (m[1]) { put('comment', m[1]); if (m[1].startsWith('/*') && !(m[1].length > 3 && m[1].endsWith('*/'))) open = true; } else if (m[2]) put('string', m[2]); else if (include && m[0].trim() && !m[5]) put('string', m[0]); else if (m[3]) put('number', m[3]);
      else if (m[4]) put(TYPES.has(m[4]) ? 'type' : KEYWORDS.has(m[4]) ? 'keyword' : known.has(m[4]) ? 'name' : 'other', m[4]); else put('other', m[0]);
    }
    return out;
  });
}
