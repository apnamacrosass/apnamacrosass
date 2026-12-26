// Memory that survives a restart: EEPROM and Preferences. It belongs to the program object, so a new machine finds it again.
import { read } from './define.js';
const place = (m, i) => { if (i < 0 || i >= m.flash.eeprom.length) m.stop(`EEPROM has the places 0 to ${m.flash.eeprom.length - 1}, not ${i}.`); return i; }, get = (m, o, i) => m.flash.eeprom[place(m, i)], put = (m, o, i, v) => { m.flash.eeprom[place(m, i)] = v; };
const box = (m, o) => { if (!o.name) m.stop('Preferences needs begin("name", false); first.'); const all = m.flash.prefs; if (!all.has(o.name)) all.set(o.name, new Map()); return all.get(o.name); };
const table = { 'begin(str name, bool readOnly=0):bool': (m, o, n, ro) => { o.name = n; o.ro = ro; return 1; }, 'end()': (m, o) => { o.name = null; }, 'clear():bool': (m, o) => { box(m, o).clear(); return 1; }, 'remove(str key):bool': (m, o, k) => box(m, o).delete(k) ? 1 : 0, 'isKey(str key):bool': (m, o, k) => box(m, o).has(k) ? 1 : 0 };
for (const [name, t] of Object.entries({ Int: 'int', UInt: 'uint', Long: 'long', ULong: 'ulong', Short: 'short', UShort: 'ushort', Char: 'char', UChar: 'uchar', Bool: 'bool', Float: 'float', Double: 'double', String: 'str' })) {
  table[`put${name}(str key, ${t} value):uint`] = (m, o, k, v) => { const b = box(m, o); if (o.ro) { m.note('Preferences is open for reading only. Write begin("name", false) to store values.'); return 0; } if (k.length > 15) m.stop('A key of Preferences has at most 15 letters.'); b.set(k, v); return name === 'String' ? v.length : 4; };
  table[`get${name}(str key, ${t} other=${t === 'str' ? '' : 0}):${t === 'str' ? 'String' : t}`] = (m, o, k, d) => box(m, o).get(k) ?? d;
}
export const classes = {
  EEPROMClass: {
    name: 'EEPROM', from: ['EEPROM.h'], at: { get: { run: get }, put: { run: put } },
    special: { put: { run: (m, o, i, a, n) => { place(m, i); place(m, i + n - 1); m.flash.eeprom.set(m.U8.subarray(a, a + n), i); } }, get: { run: (m, o, i, a, n) => { place(m, i); place(m, i + n - 1); m.U8.set(m.flash.eeprom.subarray(i, i + n), a); } } },
    does: read({ 'read(int place):uchar': get, 'write(int place, uchar value)': put, 'update(int place, uchar value)': put, 'length():uint': m => m.flash.eeprom.length, 'begin(uint size=0):bool': () => 1, 'commit():bool': () => 1, 'end()': () => {} }, { write: [3300, 1], update: [40, 1] }),
  },
  Preferences: { name: 'Preferences', from: ['Preferences.h'], board: 'esp32', make: read({ 'Preferences()': () => ({ name: null, ro: 0 }) }).get('Preferences'), does: read(table, {}) },
};
export const objects = { EEPROM: ['EEPROMClass', ['EEPROM.h']] };
