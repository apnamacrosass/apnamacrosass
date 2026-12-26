// Saves the main pages for use without internet. Opened pages are saved anyway (sw.js); this gets the rest in one go.
const NAME = 'ams-pages', root = new URL('../../', import.meta.url), LIST = new URL('offline-files.json', import.meta.url);
export const SITE_MB = 10; // tools/offline_files.mjs checks this number
// how many files of the list are here; 0 when the whole list was never saved
export async function saved() { const c = await caches.open(NAME), l = await c.match(LIST.href); if (!l) return 0; const { files } = await l.json(), k = new Set((await c.keys()).map(r => r.url)); return files.every(f => k.has(new URL(f, root).href)) ? files.length : 0; }
export async function saveSite(tell = () => {}) {
  const r = await fetch(LIST, { cache: 'no-cache' }); if (!r.ok) throw new Error('list'); const text = await r.text(), { files } = JSON.parse(text), c = await caches.open(NAME), todo = [...files]; let i = 0;
  const one = async () => { for (let f; (f = todo.shift());) { const u = new URL(f, root).href, x = await fetch(u, { cache: 'no-cache' }); if (!x.ok || x.redirected) throw new Error(f); await c.put(u, x); tell(++i, files.length); } };
  await Promise.all(Array.from({ length: 6 }, one)); await c.put(LIST.href, new Response(text, { headers: { 'Content-Type': 'application/json' } })); return files.length;
}
