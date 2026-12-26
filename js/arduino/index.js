// An interpreter for Arduino sketches: compile() reads and checks the text, machine() runs it on a virtual board.
//
//   const r = compile(source, { board: 'uno' | 'esp32' });   { ok: true, program, warnings } or { ok: false, error: { line, column, text } }
//   const m = machine(r.program, hardware, { board });       m.run(ms) → { time, steps, error }, m.time, m.error, m.line, m.type(text), m.interrupt(pin)
//   highlight(source)                                        lines of [kind, text] for an editor
//
// Beyond that a page may use: r.warnings and m.notes ([{ line, text }], hints that do not stop the program), m.visit(path) and
// m.message(topic, text) for the simulated web server and MQTT, m.vars() for a list of the global variables.
// Every way of time is virtual. A new machine from the same program starts again, EEPROM and Preferences keep their content.
import { Fault, prepare, readMacros } from './lex.js';
import { makeTypes } from './types.js';
import { parse } from './parse.js';
import { check } from './check.js';
import { elsewhere, nearest } from './hints.js';
import { library } from './lib/index.js';
export { machine } from './machine.js';
export { highlight } from './highlight.js';

// Where things lie in the memory of the virtual board. The first 256 bytes belong to objects such as Serial.
const ROOMS = {
  uno: { size: 0x10000, data: 0x100, ram: 2048, stack: 0x2000, stackEnd: 0x3000, keep: 0x3000, keepEnd: 0x4000, heap: 0x4000, heapEnd: 0x5000, text: 0x5000, end: 0xffff },
  esp32: { size: 0x100000, data: 0x100, ram: 320000, stack: 0x50000, stackEnd: 0x5c000, keep: 0x5c000, keepEnd: 0x70000, heap: 0x70000, heapEnd: 0xa0000, text: 0xa0000, end: 0xfffff },
};
const BASICS = ['void', 'int', 'float', 'long', 'bool', 'boolean', 'char', 'byte', 'double', 'String', 'unsigned', 'const', 'static', 'struct', 'enum', 'uint8_t', 'uint16_t', 'uint32_t', 'int16_t', 'int32_t', 'return', 'else', 'while', 'for', 'if', 'switch'];
const OTHER = { __proto__: null, string: 'String', integer: 'int', str: 'String', number: 'int', function: 'void', def: 'void', var: 'int', let: 'int' };

export function compile(source, { board = 'uno' } = {}) {
  const kind = board === 'esp32' ? 'esp32' : 'uno';
  try {
    const T = makeTypes(kind), lib = library(kind), room = ROOMS[kind], macros = readMacros(lib.text0), headers = new Set();
    // the text for a name that nobody knows
    const unknown = (name, what, pool = []) => {
      const real = elsewhere(name, what); if (real) return real;
      if (what === 'type') {
        const c = lib.classes.get(name); if (c?.from && !c.from.some(h => headers.has(h))) return `“${name}” belongs to a library. Write #include <${lib.header(c)}> at the top of the program.`;
        const best = OTHER[name] ?? nearest(name, [...BASICS, ...[...lib.classes.keys()].filter(k => !lib.classes.get(k).from || lib.classes.get(k).from.some(h => headers.has(h)))]);
        return `“${name}” is not a type or command that is known here.${best ? ` Did you mean ${best}?` : ' Perhaps a sign or a #include is missing.'}`;
      }
      const best = nearest(name, pool.filter(n => n && n[0] !== '#')); if (best && best.toLowerCase() === name.toLowerCase()) return `Capital and small letters matter: write ${best}, not ${name}.`;
      const other = !best && nearest(name, [...lib.functions.keys(), ...lib.constants.keys(), ...lib.objects.keys(), ...lib.classes.keys()].filter(n => n[0] !== '#'));
      return `The ${what === 'function' ? 'function' : 'name'} “${name}” is unknown.${best || other ? ` Did you mean ${best || other}?` : what === 'function' ? ` Write it yourself, for example void ${name}() { }, or look for a missing #include.` : ` Create it first, for example int ${name} = 0;`}`;
    };
    const tokens = prepare(String(source).replace(/\r\n?/g, '\n'), { macros, include: (name, tok) => lib.include(name, tok, headers) });
    const names = new Set([...T.named.keys(), ...lib.classes.keys()]), tree = parse(tokens, { names, macros, unknown });
    const done = check(tree, { T, lib, room, headers, unknown });
    const program = { ...done, board: kind, room, lib, flash: { eeprom: new Uint8Array(kind === 'esp32' ? 4096 : 1024).fill(255), prefs: new Map() } };
    return { ok: true, program, warnings: done.warnings };
  } catch (e) {
    if (e instanceof Fault) return { ok: false, error: { line: e.line, column: e.column, text: e.message } };
    return { ok: false, error: { line: 1, column: 1, text: 'This program uses something the simulator does not understand. Try a simpler form of the last line you changed.', cause: e } };
  }
}
