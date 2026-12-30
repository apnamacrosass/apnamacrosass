// A small English voice that comes with the website: SVOX Pico (Apache 2.0, see LICENSE.txt) as WebAssembly, about 1.2 MB to load.
// It speaks sentences that nobody could record before, on phones that have no voice of their own. Everything runs on the device.
import build from './svoxpico.js';
const RATE = 16000, NAME = 'v', file = f => new URL(f, import.meta.url).href;
let ready = null;
const bytes = async f => { const r = await fetch(file(f)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };

async function start() {
  const [m, ...files] = await Promise.all([build({ locateFile: file, print() {}, printErr() {} }), bytes('en-GB_ta.dat'), bytes('en-GB_kh0_sg.dat')]);
  const slot = m._malloc(8), space = m._malloc(4e6), word = t => { const b = new TextEncoder().encode(`${t}\0`), p = m._malloc(b.length); m.HEAPU8.set(b, p); return [p, b.length]; };
  const ok = (code, what) => { if (code < 0) throw new Error(`voice: ${what} ${code}`); }, at = () => m.HEAP32[slot >> 2];
  ok(m._pico_initialize(space, 4e6, slot), 'start'); const system = at(), [voice] = word(NAME); ok(m._pico_createVoiceDefinition(system, voice), 'voice');
  files.forEach((data, i) => {
    m.FS.writeFile(`/${i}.bin`, data); const [path] = word(`/${i}.bin`); // the engine wants this ending
    ok(m._pico_loadResource(system, path, slot), 'file'); const r = at(), name = m._malloc(200);
    ok(m._pico_getResourceName(system, r, name), 'name'); ok(m._pico_addResourceToVoiceDefinition(system, voice, name), 'part');
  });
  ok(m._pico_newEngine(system, voice, slot), 'engine'); const engine = at(), room = m._malloc(4096), kind = m._malloc(4);
  return text => {
    const [p, size] = word(text), out = []; let given = 0; m._pico_resetEngine(engine, 0);
    for (let state = 201, turn = 0; (given < size || state === 201) && turn < 2e5; turn++) {
      if (given < size) { ok(m._pico_putTextUtf8(engine, p + given, Math.min(size - given, 2000), slot), 'text'); given += m.HEAP16[slot >> 1]; }
      state = m._pico_getData(engine, room, 4096, slot, kind); if (state !== 200 && state !== 201) throw new Error(`voice: sound ${state}`);
      const n = m.HEAP16[slot >> 1] >> 1; if (n > 0) out.push(m.HEAP16.slice(room >> 1, (room >> 1) + n));
    }
    m._free(p); const all = new Float32Array(out.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of out) for (const v of x) all[i++] = v / 32768; return all;
  };
}
export const wake = () => ready ??= start().catch(e => { ready = null; throw e; });
// One sentence as sound: { sound: Float32Array, rate }
export async function voice(text) { const speak = await wake(); return { sound: speak(text), rate: RATE }; }
