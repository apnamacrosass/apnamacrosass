// The locked box of the night desk. Every sheet is encrypted (AES-GCM) before it is stored on this device. The key of the
// sheets is random; a pass phrase wraps it (PBKDF2, SHA-256) and is never stored. Without a phrase the browser keeps the key.
const E = new TextEncoder(), D = new TextDecoder(), S = crypto.subtle, AES = 'AES-GCM', KIND = 'night-desk', MOST = 5e6;
export const ROUNDS = 600000, SHORTEST = 8;
const random = n => crypto.getRandomValues(new Uint8Array(n)), about = id => E.encode(`${KIND} ${id}`);
const out = u => { const b = new Uint8Array(u); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const back = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export class Trouble extends Error { constructor(why) { super(why); this.why = why; } } // why: phrase, short, file, full, locked

async function fromPhrase(phrase, salt, rounds) {
  const raw = await S.importKey('raw', E.encode(phrase.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, raw, { name: AES, length: 256 }, false, ['wrapKey', 'unwrapKey']);
}
async function wrap(key, phrase, rounds) {
  if ([...phrase].length < SHORTEST) throw new Trouble('short');
  const salt = random(16), iv = random(12), box = await S.wrapKey('raw', key, await fromPhrase(phrase, salt, rounds), { name: AES, iv, additionalData: about('key') });
  return { rounds, salt: out(salt), iv: out(iv), box: out(box) };
}
async function unwrap(lock, phrase, takeOut = false) {
  if (!(lock?.rounds >= 1000 && lock.rounds <= MOST)) throw new Trouble('file');
  try { return await S.unwrapKey('raw', back(lock.box), await fromPhrase(phrase, back(lock.salt), lock.rounds), { name: AES, iv: back(lock.iv), additionalData: about('key') }, AES, takeOut, ['encrypt', 'decrypt']); } catch { throw new Trouble('phrase'); }
}
async function seal(key, { id, ...rest }) { const iv = random(12); return { id, iv, data: await S.encrypt({ name: AES, iv, additionalData: about(id) }, key, E.encode(JSON.stringify(rest))) }; }
async function unseal(key, { id, iv, data }) { return { ...JSON.parse(D.decode(await S.decrypt({ name: AES, iv, additionalData: about(id) }, key, data))), id }; }
const same = (a, b) => ['title', 'mood', 'text', 'stamp', 'made'].every(k => (a[k] ?? '') === (b[k] ?? ''));

// shelf: where the closed records lie, with all, get, put, del, clear. rounds: only the tests use fewer.
export async function vault(shelf, rounds = ROUNDS) {
  let head = await shelf.get('head'), key = null; const put = async x => { try { await shelf.put(x); } catch (e) { throw e?.name === 'QuotaExceededError' ? new Trouble('full') : e; } }, need = () => { if (!key) throw new Trouble('locked'); return key; };
  const read = async k => { const good = [], bad = []; for (const x of await shelf.all()) if (x.id !== 'head') try { good.push(await unseal(k, x)); } catch { bad.push(x.id); } return { sheets: good.sort((a, b) => b.no - a.no), broken: bad.length }; };
  return {
    get open() { return Boolean(key); }, get phrase() { return Boolean(head?.lock); },
    async start() { if (head?.lock) return false; if (!head) { head = { id: 'head', key: await S.generateKey({ name: AES, length: 256 }, true, ['encrypt', 'decrypt']) }; await put(head); } key = head.key; return true; },
    async unlock(phrase) { key = await unwrap(head.lock, phrase); },
    lock() { if (head?.lock) key = null; return !key; },
    async setPhrase(next, old) { const bare = head.lock ? await unwrap(head.lock, old, true) : head.key, lock = await wrap(bare, next, rounds); await put({ id: 'head', lock }); head = { id: 'head', lock }; key = await unwrap(lock, next); },
    list: () => read(need()),
    async save(sheet) { await put(await seal(need(), sheet)); },
    remove: id => shelf.del(id),
    async wipe() { await shelf.clear(); head = key = null; },
    // A copy for another device. It stays encrypted; without a lock on the desk the file gets its own pass phrase.
    async backup(phrase) { need(); const lock = head.lock ?? await wrap(head.key, phrase, rounds), sheets = (await shelf.all()).filter(x => x.id !== 'head').map(x => ({ id: x.id, iv: out(x.iv), data: out(x.data) })); return JSON.stringify({ kind: KIND, version: 1, lock, sheets }); },
    async restore(text, phrase) {
      let file; try { file = JSON.parse(text); } catch { throw new Trouble('file'); } if (file?.kind !== KIND || file.version !== 1 || !Array.isArray(file.sheets)) throw new Trouble('file');
      const k = await unwrap(file.lock, phrase), have = await read(need()), mine = new Map(have.sheets.map(x => [x.id, x])), done = { added: 0, same: 0, both: 0, broken: 0 }, fresh = [];
      for (const x of file.sheets) try { fresh.push(await unseal(k, { id: String(x.id), iv: back(x.iv), data: back(x.data) })); } catch { done.broken++; }
      const taken = new Set(have.sheets.map(x => x.no)); let no = Math.max(0, ...taken, ...fresh.map(x => x.no || 0)); // two sheets never share a number
      for (const s of fresh) { const old = mine.get(s.id); if (old && same(old, s)) { done.same++; continue; } if (old) { s.id = crypto.randomUUID(); done.both++; } else done.added++; if (!s.no || taken.has(s.no)) s.no = ++no; taken.add(s.no); await this.save(s); }
      return done; },
  };
}

// The shelf in the browser. A window that allows no storage gets a shelf that lasts until it is closed.
export function memory() { const m = new Map(); return { lasting: false, get: async id => m.get(id), all: async () => [...m.values()], put: async x => { m.set(x.id, x); }, del: async id => { m.delete(id); }, clear: async () => m.clear() }; }
export async function shelf(name = 'apnama-night-desk') {
  try {
    const db = await new Promise((yes, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('box', { keyPath: 'id' }); r.onsuccess = () => yes(r.result); r.onerror = r.onblocked = () => no(r.error); }); db.onversionchange = () => db.close();
    const run = (mode, job) => new Promise((yes, no) => { const t = db.transaction('box', mode), q = job(t.objectStore('box')); t.oncomplete = () => yes(q.result); t.onerror = t.onabort = () => no(t.error ?? q.error); });
    return { lasting: true, get: id => run('readonly', s => s.get(id)), all: () => run('readonly', s => s.getAll()), put: x => run('readwrite', s => s.put(x)), del: id => run('readwrite', s => s.delete(id)), clear: () => run('readwrite', s => s.clear()) };
  } catch { return memory(); }
}
