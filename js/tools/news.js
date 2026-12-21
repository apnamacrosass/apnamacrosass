// Live tech news from two public APIs that allow browser requests:
// Hacker News (Y Combinator, via its Firebase API) and DEV Community (dev.to).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const ago = t => { const s = (Date.now() - t) / 1000; return s < 3600 ? `${Math.max(1, Math.round(s / 60))} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`; };
const safe = u => (/^https?:\/\//i.test(u || '') ? u : '#');
const TTL = 10 * 60 * 1000;

async function hn() {
  const ids = await (await fetch('https://hacker-news.firebaseio.com/v0/topstories.json')).json();
  const items = await Promise.all(ids.slice(0, 30).map(id => fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then(r => r.json()).catch(() => null)));
  return items.filter(x => x && x.title && !x.dead && !x.deleted).map(x => ({
    t: x.title, u: x.url || `https://news.ycombinator.com/item?id=${x.id}`, src: x.url ? host(x.url) : 'news.ycombinator.com',
    m: `${x.score} points · ${ago(x.time * 1000)}`, c: `https://news.ycombinator.com/item?id=${x.id}`, cn: `${x.descendants || 0} comments`
  }));
}
async function dev() {
  const list = await (await fetch('https://dev.to/api/articles?top=1&per_page=30')).json();
  return list.map(x => ({ t: x.title, u: x.url, src: `dev.to · ${x.user?.name || ''}`, m: `${x.public_reactions_count} reactions · ${x.reading_time_minutes} min read · ${ago(Date.parse(x.published_at))}`, c: x.url + '#comments', cn: `${x.comments_count} comments`, tags: x.tag_list }));
}
const SRC = { hn, dev };

export function initNews() {
  const $ = id => document.getElementById(id); const list = $('nwList'); if (!list) return;
  let cur = 'hn', started = false;
  async function load(force) {
    const key = 'apnama-news-' + cur;
    let c = null; try { c = JSON.parse(sessionStorage.getItem(key)); } catch { }
    if (!force && c && Date.now() - c.at < TTL) return show(c.items, c.at);
    list.innerHTML = '<li class="empty">Loading the latest stories…</li>'; $('nwWhen').textContent = '';
    try {
      const items = await SRC[cur](); const at = Date.now();
      try { sessionStorage.setItem(key, JSON.stringify({ at, items })); } catch { }
      show(items, at);
    } catch {
      list.innerHTML = '<li class="empty">Could not load the news right now. Check your connection and press Refresh. (Some networks and preview frames block these public news services.)</li>';
    }
  }
  function show(items, at) {
    list.innerHTML = items.map(x => `<li><a class="t" href="${esc(safe(x.u))}" target="_blank" rel="noopener noreferrer">${esc(x.t)}</a>
      <span class="m">${esc(x.src)} · ${esc(x.m)} · <a href="${esc(safe(x.c))}" target="_blank" rel="noopener noreferrer">${esc(x.cn)}</a>${x.tags && x.tags.length ? ' · ' + x.tags.slice(0, 3).map(t => '#' + esc(t)).join(' ') : ''}</span></li>`).join('') || '<li class="empty">No stories right now.</li>';
    $('nwWhen').textContent = `Updated ${new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  $('nwSrc').addEventListener('click', e => { const b = e.target.closest('[data-src]'); if (!b) return; cur = b.dataset.src; $('nwSrc').querySelectorAll('[data-src]').forEach(x => x.setAttribute('aria-selected', x === b)); load(); });
  $('nwRefresh').addEventListener('click', () => load(true));
  const io = new IntersectionObserver(es => { if (!started && es.some(x => x.isIntersecting)) { started = true; io.disconnect(); load(); } }, { rootMargin: '400px' });
  io.observe(list);
}
