// Keeps a copy of every page that was opened, so that the website also works without internet. With a connection the
// newest version always wins: a page's copy is used only when the network does not answer. Only two kinds of files come from
// the copy at once, without waiting for the network: a file whose address names exactly this version (?v=…), because it can never
// change, and our own pictures and fonts, which are renewed in the background for the next visit. Nothing outside this folder is touched.
// To switch it off for everybody, publish this file with only these two lines:
//   self.addEventListener('install', () => self.skipWaiting());
//   self.addEventListener('activate', e => e.waitUntil(caches.delete('ams-pages').then(() => self.registration.unregister())));
const PAGES = 'ams-pages', AI = 'ams-ai', SLOW = 5000, root = new URL('./', self.location);
const LIST = 'js/ai/offline-files.json'; // its first files are saved on the first visit: assistant, safety, offline page
const LEAVE = /^(?:videos|assets\/hub|db|server|tools)\/|\.(?:mp4|webm|mp3|m4a|ogg|wav|zip|bin|apk)$|^sw\.js$/i; // big, or not ours to keep
const STILL = /^assets\/(?:home|fonts|space|people)\//; // pictures and fonts: the copy now, the newest one next time
const key = u => u.origin + u.pathname.replace(/\/$/, '/index.html'); // "?v=…" is the same file
const copy = k => caches.match(k, { cacheName: PAGES });
let slowTill = 0;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(PAGES), get = async f => { const u = new URL(f, root).href, r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || r.redirected) throw new Error(f); await c.put(u, r); };
    await get('offline.html'); const l = await (await fetch(new URL(LIST, root))).json(); await Promise.allSettled(l.files.slice(0, l.first).map(get));
  })());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function keep(k, r) { // r: our own copy of a good answer
  const c = await caches.open(PAGES), old = await c.match(k), tag = r.headers.get('etag'); if (old && tag && old.headers.get('etag') === tag && old.url === r.url) return;
  await c.put(k, r);
}
async function sorry() { // the offline page, for any address: <base> makes its links count from the top folder
  const r = await copy(new URL('offline.html', root).href); if (!r) return Response.error();
  return new Response((await r.text()).replace('<head>', `<head>\n<base href="${root.href}">`), { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
const load = (e, k, ask = e.request) => fetch(ask).then(r => { if (r.ok && r.type === 'basic' && !r.redirected) { const x = r.clone(); e.waitUntil(keep(k, x).catch(() => {})); } return r; });
async function page(e, k) {
  // A tab that the browser brings back after hours asks only for its old copy. So the page is always asked for anew: an answer "unchanged" costs almost nothing.
  const net = load(e, k, new Request(e.request.url, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin' })), old = await copy(k); e.waitUntil(net.catch(() => {}));
  if (!old) return net.catch(sorry);
  const r = await Promise.race([net.catch(() => null), new Promise(ok => { setTimeout(ok, SLOW, null); })]); if (r && r.status < 500) return r;
  slowTill = Date.now() + 30000; return old; // a very slow network counts as none for a while, or every file would wait again
}
async function file(e, k, p) {
  const have = await copy(k); if (have && (Date.now() < slowTill || (have.url === e.request.url && /\?v=\w+$/.test(have.url)))) return have;
  if (have && STILL.test(p)) { e.waitUntil(load(e, k).catch(() => {})); return have; }
  try { const r = await load(e, k); return r.status < 500 ? r : (await copy(k)) ?? r; } catch (x) { const pic = /^(assets\/home\/[a-z]+)[\w-]*\.avif$/.exec(p), old = (await copy(k)) ?? (pic && await copy(new URL(`${pic[1]}.webp`, root).href)); if (old) return old; throw x; }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== root.origin || !u.pathname.startsWith(root.pathname) || r.headers.has('range')) return;
  const p = u.pathname.slice(root.pathname.length), open = r.mode === 'navigate'; if (LEAVE.test(p)) { if (open) e.respondWith(fetch(r).catch(sorry)); return; }
  if (p.startsWith('js/vendor/ai/')) { e.respondWith(caches.match(key(u), { cacheName: AI }).then(x => x ?? fetch(r))); return; } // has its version in its name
  e.respondWith(open ? page(e, key(u)) : file(e, key(u), p));
});
