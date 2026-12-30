// Where the life system keeps its records: encrypted in this browser and nowhere else. Pages read from memory at once and write
// through put(), which checks every record first. Other open pages of the system hear about a change and read again.
import { vault, shelf, Trouble } from '../journal/vault.js';
import { VERSION, check, fresh } from './types.js';
export { Trouble };
const NAME = 'apnama-life', box = await shelf(NAME), safe = await vault(box), all = new Map(), ears = new Map();
let radio, last = 0, line = Promise.resolve(); // line: one write after the other, so that an older one never overtakes a newer one
try { radio = new BroadcastChannel(NAME); } catch { /* an old browser: only this page */ }

const kindOf = id => id.split(':', 1)[0];
const call = id => { for (const fn of [...(ears.get(kindOf(id)) ?? []), ...(ears.get('*') ?? [])]) fn(id); };
async function load() { const { sheets, broken } = await safe.list(); all.clear(); for (const s of sheets) all.set(s.id, s); state.broken = broken; }
const write = job => { const mine = line.then(job); line = mine.catch(() => {}); return mine; };

export const state = { lasting: box.lasting, broken: 0, get locked() { return !safe.open; }, get phrase() { return safe.phrase; } };
if (await safe.start()) await load();
radio?.addEventListener('message', async ({ data }) => { if (data === 'again') { location.reload(); return; } if (!state.locked) { await load(); call(String(data)); } });

export const get = id => all.get(id);
export const list = type => [...all.values()].filter(r => kindOf(r.id) === type).sort((a, b) => (a.made ?? 0) - (b.made ?? 0)); // in the order in which they were made
export const me = () => all.get('me') ?? { id: 'me' };
export const day = date => all.get(`day:${date}`) ?? { id: `day:${date}` };
export function on(types, fn) { for (const t of [types].flat()) { if (!ears.has(t)) ears.set(t, new Set()); ears.get(t).add(fn); } return () => { for (const t of [types].flat()) ears.get(t).delete(fn); }; }

// Saves a record. Shows at once; if the device refuses (storage full), the old state comes back and the error goes to the page.
export async function put(type, data) {
  const id = data.id ?? (type === 'me' ? 'me' : fresh(type)), old = all.get(id), now = last = Math.max(Date.now(), last + 1), r = { ...check(type, data, id), id, made: old?.made ?? data.made ?? now, stamp: now };
  all.set(id, r); call(id);
  try { await write(() => safe.save(r)); } catch (e) { if (all.get(id) === r) { if (old) all.set(id, old); else all.delete(id); call(id); } throw e; }
  radio?.postMessage(id); return r;
}
// Reads, changes and saves: change('day:2026-12-30', d => { d.water = 500; })
export function change(id, fn) { const r = structuredClone(all.get(id) ?? { id }); fn(r); return put(kindOf(id), r); }
export async function del(id) { const old = all.get(id); all.delete(id); call(id); try { await write(() => safe.remove(id)); } catch (e) { if (old) all.set(id, old); call(id); throw e; } radio?.postMessage(id); return old; }

export async function unlock(phrase) { await safe.unlock(phrase); await load(); }
export async function setPhrase(next, old) { await safe.setPhrase(next, old); }
export async function wipe() { await write(() => safe.wipe()); all.clear(); await safe.start(); radio?.postMessage('again'); for (const t of ['me', 'day', 'money']) call(t); }

export const backup = () => JSON.stringify({ kind: NAME, version: VERSION, made: new Date().toISOString(), records: [...all.values()] });
// Takes a file back in. The newer entry wins; damaged entries are counted and left out.
export async function restore(text) {
  let file; try { file = JSON.parse(text); } catch { throw new Trouble('file'); }
  if (file?.kind !== NAME || !(file.version <= VERSION) || !Array.isArray(file.records) || file.records.length > 60000) throw new Trouble('file');
  const sum = { added: 0, newer: 0, same: 0, refused: 0 };
  for (const x of file.records) {
    try {
      const id = String(x?.id), old = all.get(id), stamp = x.stamp > 0 && x.stamp <= Date.now() ? x.stamp : 1, r = { ...check(kindOf(id), x, id), id, made: x.made > 0 && x.made <= Date.now() ? x.made : stamp, stamp };
      if (old && old.stamp >= stamp) { sum.same++; continue; }
      await write(() => safe.save(r)); all.set(id, r); sum[old ? 'newer' : 'added']++;
    } catch (e) { if (e?.why === 'full') throw e; sum.refused++; }
  }
  radio?.postMessage('me'); for (const t of ears.keys()) if (t !== '*') call(t); return sum;
}
