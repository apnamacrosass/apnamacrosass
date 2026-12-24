// The small AI runs here, in its own thread, so that the page never freezes. What the visitor types never leaves this
// thread: it can only open files of this website and, for the weights, of Hugging Face.
import { MODELS, ENGINE, WINDOW, folder } from './models.js';
import { may, state, download, remove } from './fetcher.js';
import { messages, makeGuard } from './guard.js';

const net = self.fetch.bind(self);
self.fetch = (r, o) => (may(typeof r === 'string' ? r : r?.url ?? String(r)) ? net(r, o) : Promise.reject(new TypeError('This address is not allowed here')));
for (const n of ['XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'EventSource', 'WebTransport', 'Worker', 'SharedWorker']) if (n in self) Object.defineProperty(self, n, { value: undefined, writable: false, configurable: false });

const post = (t, o) => self.postMessage({ t, ...o });
let engine = null, now = '', ctl = null, busy = 0, cut = false, next = null, letGo = null;

// one tab at a time: two copies would not fit in the memory of most devices
const claim = () => (letGo ? Promise.resolve(true) : new Promise(ok => { navigator.locks.request('ams-ai', { ifAvailable: true }, l => { if (!l) { ok(false); return undefined; } return new Promise(free => { letGo = () => { letGo = null; free(); }; ok(true); }); }).catch(() => ok(true)); }));
const oops = (e, where) => post('fail', { where, code: e?.code ?? ({ DeviceLostError: 'memory', WebGPUNotAvailableError: 'gpu', WebGPUNotFoundError: 'gpu', ShaderF16SupportError: 'gpu', FeatureSupportError: 'gpu', QuotaExceededError: 'space' })[e?.name] ?? (/memory|lost|allocat|createBuffer|mapAsync/i.test(e?.message ?? '') ? 'memory' : 'other'), text: String(e?.message ?? e).slice(0, 300) });

async function start(v) {
  const m = MODELS[v], { MLCEngine } = await import(ENGINE);
  const e = new MLCEngine({ logLevel: 'WARN', initProgressCallback: x => post('start', { p: x.progress }), appConfig: { model_list: [{ model_id: m.id, model: folder(v), model_lib: m.wasm, required_features: m.needs, overrides: { context_window_size: WINDOW } }] } });
  await e.reload(m.id);
  // a test before the visitor sees anything: some graphics drivers give broken words
  const t = performance.now(), r = await e.chat.completions.create({ messages: [{ role: 'user', content: 'Say hello.' }], temperature: 0, max_tokens: 6 });
  if (!/hello/i.test(r.choices[0]?.message?.content ?? '')) { await e.unload().catch(() => {}); throw Object.assign(new Error('test answer: ' + r.choices[0]?.message?.content), { code: 'broken' }); }
  engine = e; now = v; return Math.round((performance.now() - t) / Math.max(1, r.usage?.completion_tokens ?? 1));
}
async function load(v) {
  if (!await claim()) { post('fail', { where: 'start', code: 'tab' }); return; }
  let where = 'get'; ctl = new AbortController();
  try {
    let last = 0; await download(v, ctl.signal, p => { const n = Date.now(); if (n - last > 200 || p.done >= p.total) { last = n; post('get', p); } }, gone => post('net', { gone }));
    where = 'start'; ctl = null; post('start', { p: 0 }); post('ready', { ms: await start(v) });
  } catch (e) { ctl = null; engine = null; letGo?.(); if (e?.code === 'stopped') post('paused', await state(v)); else oops(e, where); }
}
async function answer(id, job) {
  const g = makeGuard(job), own = job.notes.length > 0; let whole = false, n = 0;
  const s = await engine.chat.completions.create({ messages: messages(job), temperature: own ? 0 : .5, top_p: .9, repetition_penalty: 1.05, max_tokens: own ? 130 : 220, stream: true });
  for await (const k of s) {
    const c = k.choices[0], d = c?.delta?.content ?? ''; if (c?.finish_reason === 'stop') whole = true;
    if (d) { n++; const x = g.push(d); if (x) post('text', { id, x }); }
    if ((cut || g.full) && !whole) engine.interruptGenerate();
  }
  const x = cut ? '' : g.end(whole); if (x) post('text', { id, x }); post('done', { id, kept: g.kept, dropped: g.dropped, cut, n });
}
async function ask(m) {
  const { id, job } = m; if (busy) { next = m; cut = true; engine?.interruptGenerate(); return; } // the newest question wins
  if (!engine) { post('done', { id, kept: 0, dropped: 0, cut: true, n: 0 }); return; }
  busy = id; cut = false;
  try {
    try { await answer(id, job); }
    catch (e) { // a phone takes the graphics memory away from a page in the background: start once more, then answer
      if (cut || !/DeviceLost|ModelNotLoaded|NotLoaded/.test(e?.name) && !/lost|not loaded|unload/i.test(e?.message ?? '')) throw e;
      post('again', { id }); await start(now); await answer(id, job);
    }
  } catch (e) { engine = null; letGo?.(); oops(e, 'answer'); } finally { busy = 0; }
  const x = next; next = null; if (x && engine) ask(x);
}
async function off() { const e = engine; engine = null; next = null; if (busy) { cut = true; e?.interruptGenerate(); } try { await e?.unload(); } catch { /* it is gone either way */ } letGo?.(); }

self.onmessage = async ({ data: m }) => {
  if (m.t === 'state') post('state', { v: m.v, ...await state(m.v) });
  else if (m.t === 'load') load(m.v);
  else if (m.t === 'pause') ctl?.abort();
  else if (m.t === 'ask') ask(m);
  else if (m.t === 'stop') { next = null; if (busy) { cut = true; engine?.interruptGenerate(); } }
  else if (m.t === 'off') { await off(); post('off'); }
  else if (m.t === 'remove') { ctl?.abort(); await off(); await remove(); post('removed'); }
};
