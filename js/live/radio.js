// Local radio from Radio Browser, a free public list of stations (no key). The sound comes straight from the station.
const HOSTS = ['de1', 'de2', 'fi1', 'nl1', 'at1'].map(h => `https://${h}.api.radio-browser.info`); let good = null;
async function ask(path) { for (const h of good ? [good, ...HOSTS.filter(x => x !== good)] : HOSTS) { try { const r = await fetch(h + path, { signal: AbortSignal.timeout(7000), referrerPolicy: 'no-referrer' }); if (!r.ok) continue; const d = await r.json(); if (Array.isArray(d)) { good = h; return d; } } catch { /* the next server */ } } throw new Error('No radio list'); }
const str = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
export async function stations(city, cc) {
  const q = p => ask('/json/stations/search?' + new URLSearchParams({ hidebroken: 'true', is_https: 'true', order: 'clickcount', reverse: 'true', ...(cc ? { countrycode: cc } : {}), ...p }));
  const jobs = [q({ name: city, limit: 15 }), q({ state: city, limit: 20 }), ...(cc ? [q({ limit: 40 })] : [])], got = await Promise.allSettled(jobs); if (got.every(g => g.status === 'rejected')) throw new Error('No radio list');
  const seen = new Set(), out = [];
  got.forEach((g, i) => { for (const s of g.status === 'fulfilled' ? g.value : []) { const url = str(s.url_resolved, 600) || str(s.url, 600), n = str(s.name, 70); if (!n || !url.startsWith('https://') || s.hls || /\.m3u8|\.pls|\.m3u(\?|$)/i.test(url) || seen.has(n.toLowerCase()) || seen.has(url)) continue; seen.add(n.toLowerCase()); seen.add(url); out.push({ n, url, near: i < 2, tag: str(s.tags, 200).split(',').slice(0, 2).join(', ').slice(0, 40), lang: str(s.language, 40).split(',')[0] }); } });
  return out.slice(0, 40);
}
