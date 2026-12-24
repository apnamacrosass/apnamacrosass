// Downloads the AI's files into the browser cache, in parts. A dropped connection goes on where it stopped, finished
// parts are kept, and a file is stored only when every byte is there.
import { MODELS, HOSTS, ENGINE, ENGINE_SIZE, WORDS_SIZE, CACHE, folder } from './models.js';

const own = u => u.origin === self.location.origin;
export const may = a => { try { const u = new URL(a, self.location.href); return own(u) || (u.protocol === 'https:' && HOSTS.some(h => (h[0] === '.' ? u.hostname.endsWith(h) : u.hostname === h))); } catch { return false; } };
export const fail = (code, text = code) => Object.assign(new Error(text), { code });
const FATAL = ['gone', 'size', 'blocked', 'space'], TRIES = 7, SILENCE = 30000, TOGETHER = 3;

const pause = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal.addEventListener('abort', () => { clearTimeout(t); no(fail('stopped')); }, { once: true }); });
function inTime(p, ms) { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(fail('slow')), ms); })]).finally(() => clearTimeout(t)); }
async function open(url, from, signal) {
  if (!may(url)) throw fail('blocked');
  // no-store: the browser must not keep a second copy of 300 MB in its normal cache
  const r = await inTime(fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: own(new URL(url)) ? 'default' : 'no-store', headers: from ? { Range: `bytes=${from}-` } : {} }), SILENCE);
  if (r.status === 404 || r.status === 401 || r.status === 403) throw fail('gone', `HTTP ${r.status}`);
  if (!r.ok || !r.body) throw fail('server', `HTTP ${r.status}`);
  if (!may(r.url)) throw fail('blocked');
  if (/text\/html/.test(r.headers.get('content-type') ?? '')) throw fail('server', 'not a file');
  return r;
}
// One file as one unbroken stream. size 0: not known. seen(n): n more bytes are here; lost(yes): waiting for the network.
// why(): what went wrong, because the browser gives only "network error" to whoever reads the stream
export function steady(url, size, signal, seen, lost = () => {}) {
  let at = 0, rd = null, skip = 0, tries = 0, ended = -1, err = null;
  const stop = (c, e) => { seen(-at); err = e; c.error(e); };
  const stream = new ReadableStream({
    async pull(c) {
      for (;;) {
        try {
          // every second try asks for the whole file: some servers refuse a request for the rest
          if (!rd) { const part = at > 0 && tries % 2 === 1, r = await open(url, part ? at : 0, signal); skip = r.status === 206 ? 0 : at; rd = r.body.getReader(); }
          let { done, value: v } = await inTime(rd.read(), SILENCE);
          if (done) { if (size && at !== size) { const same = at === ended; ended = at; throw fail(same ? 'size' : 'cut'); } c.close(); return; } // twice the same end: the file is shorter
          if (skip) { const n = Math.min(skip, v.length); skip -= n; v = v.subarray(n); if (!v.length) continue; }
          if (size && at + v.length > size) throw fail('size');
          if (tries) { tries = 0; lost(false); }
          at += v.length; seen(v.length); c.enqueue(v); return;
        } catch (e) {
          rd?.cancel().catch(() => {}); rd = null;
          if (signal.aborted || FATAL.includes(e.code) || ++tries > TRIES) { stop(c, signal.aborted ? fail('stopped') : e.code ? e : fail('network', String(e.message))); return; }
          lost(true);
          try { await pause(Math.min(500 * 2 ** tries, 20000), signal); } catch (x) { stop(c, x); return; }
        }
      }
    },
    cancel() { rd?.cancel().catch(() => {}); },
  }, { highWaterMark: 1 });
  return { stream, why: () => err };
}

let direct = null; // may a stream go straight into the cache? Some browsers cannot; there the part is collected first
async function canStream() {
  if (direct === null) {
    try { const c = await caches.open('ams-try'); await c.put(new URL('try', self.location.href).href, new Response(new ReadableStream({ start(s) { s.enqueue(new Uint8Array(1)); s.close(); } }))); direct = true; } catch { direct = false; }
    await caches.delete('ams-try').catch(() => {});
  }
  return direct;
}
async function keep(name, url, { stream, why }, type) {
  const c = await caches.open(name), headers = { 'Content-Type': type };
  try { await c.put(url, new Response(await canStream() ? stream : await new Response(stream).blob(), { headers })); }
  catch (e) { await c.delete(url).catch(() => {}); throw why() ?? (e.name === 'QuotaExceededError' ? fail('space') : e); }
}
async function small(url, signal, lost) { const { stream, why } = steady(url, 0, signal, () => {}, lost); try { return await new Response(stream).text(); } catch (e) { throw why() ?? e; } }

// the list of parts of one model; it is itself a file of the model
async function manifest(v, signal, lost) {
  const url = folder(v) + 'tensor-cache.json', c = await caches.open(CACHE.weights), old = await c.match(url);
  const read = t => { const l = JSON.parse(t).records; if (!Array.isArray(l) || !l.length || l.some(r => !/^[\w-][\w.-]*$/.test(r.dataPath) || !(r.nbytes > 0 && r.nbytes < 5e8))) throw fail('server', 'bad list'); return l; };
  if (old) return read(await old.text());
  if (!signal) return null;
  let t; try { t = await small(url, signal, lost); } catch (e) { if (e.code !== 'gone') throw e; t = await small(folder(v) + 'ndarray-cache.json', signal, lost); } // older name of the same list
  const l = read(t); await c.put(url, new Response(t, { headers: { 'Content-Type': 'application/json' } })); return l;
}
const files = (v, list) => [
  ...list.map(r => ({ url: folder(v) + r.dataPath, name: CACHE.weights, size: r.nbytes, exact: true, type: 'application/octet-stream' })),
  { url: folder(v) + 'tokenizer.json', name: CACHE.weights, size: WORDS_SIZE, type: 'application/json' }, { url: folder(v) + 'mlc-chat-config.json', name: CACHE.config, size: 1000, type: 'application/json' },
  { url: MODELS[v].wasm, name: CACHE.wasm, size: MODELS[v].size, exact: true, type: 'application/wasm' }, { url: ENGINE, name: CACHE.engine, size: ENGINE_SIZE, exact: true, type: 'text/javascript' }];
async function here(l) { const names = [...new Set(l.map(f => f.name))], keys = await Promise.all(names.map(async n => new Set((await (await caches.open(n)).keys()).map(r => r.url)))); return l.filter(f => keys[names.indexOf(f.name)].has(f.url)); }

// { done, total, ready } for one model, without any download
export async function state(v) {
  let list = null; try { list = await manifest(v); } catch { /* damaged list: as if nothing were here */ }
  if (!list) return { done: 0, total: 0, ready: false };
  const l = files(v, list), h = await here(l), sum = x => x.reduce((a, f) => a + f.size, 0); return { done: sum(h), total: sum(l), ready: h.length === l.length };
}
// tell({ done, total }) while it runs, lost(true) when the connection is gone for the moment
export async function download(v, signal, tell, lost) {
  const l = files(v, await manifest(v, signal, lost)), h = new Set(await here(l)), total = l.reduce((a, f) => a + f.size, 0), todo = l.filter(f => !h.has(f)); let done = [...h].reduce((a, f) => a + f.size, 0);
  const stop = new AbortController(), end = () => stop.abort(); signal.addEventListener('abort', end); tell({ done, total });
  const work = async () => { for (let f; (f = todo.shift());) { await keep(f.name, f.url, steady(f.url, f.exact ? f.size : 0, stop.signal, n => { done += n; tell({ done: Math.min(done, total), total }); }, lost), f.type); } };
  try { const r = await Promise.allSettled(Array.from({ length: TOGETHER }, () => work().catch(e => { end(); throw e; }))), bad = r.map(x => x.reason).filter(Boolean); if (bad.length) throw signal.aborted ? fail('stopped') : bad.find(e => e.code !== 'stopped') ?? bad[0]; }
  finally { signal.removeEventListener('abort', end); }
  tell({ done: total, total });
}
export async function remove() {
  for (const n of [CACHE.weights, CACHE.config, CACHE.wasm]) { const c = await caches.open(n); for (const r of await c.keys()) if (Object.keys(MODELS).some(v => r.url.startsWith(folder(v)) || r.url === MODELS[v].wasm)) await c.delete(r); if (!(await c.keys()).length) await caches.delete(n); }
  await caches.delete(CACHE.engine);
}
