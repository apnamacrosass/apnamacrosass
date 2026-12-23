// Edge function "feed-files" (Supabase). Two jobs the browser may not do itself:
//  look:  the HumindHub team sees photos and videos that wait for review (short private links)
//  sweep: files of deleted or unfinished posts are removed from storage
// It has no login of Supabase: "look" is checked by the team member's own key inside feed_queue().
const URL0 = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const head = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey', 'Access-Control-Allow-Methods': 'POST' };
const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
async function ask(path: string, body: unknown, method = 'POST') {
  const r = await fetch(URL0 + path, { method, headers: head, body: JSON.stringify(body) }), t = await r.text();
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return t ? JSON.parse(t) : null;
}
async function sweep() {
  const paths: string[] = await ask('/rest/v1/rpc/feed_doomed', {});
  if (!paths.length) return 0;
  await ask('/storage/v1/object/feed', { prefixes: paths }, 'DELETE');
  await ask('/rest/v1/rpc/feed_swept', { paths });
  return paths.length;
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return out({ error: 'POST only' }, 405);
  try {
    const q = await req.json();
    if (q.do === 'sweep') return out({ removed: await sweep() });
    if (q.do !== 'look' || !/^[0-9a-f]{32}$/.test(q.k)) return out({ error: 'bad request' }, 400);
    const list = await ask('/rest/v1/rpc/feed_queue', { k: q.k });
    if (!list) return out({ error: 'not allowed' }, 403);
    const paths = [...list.posts.flatMap((p: { files: { path: string }[]; sound: string | null }) => [...p.files.map(f => f.path), p.sound]), ...list.people.map((p: { pic: string | null }) => p.pic)].filter(Boolean), url: Record<string, string> = {};
    if (paths.length) for (const s of await ask('/storage/v1/object/sign/feed', { expiresIn: 900, paths })) if (s.signedURL) url[s.path] = s.signedURL;
    return out({ ...list, url });
  } catch (e) { console.error(e); return out({ error: 'server problem' }, 500); }
});
