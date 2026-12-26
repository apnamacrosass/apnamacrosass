// The security course: five parts behind tabs, lessons by address (#ch03-2), progress on this device only.
import { $, $$, el, store, tabs, again, still } from '../kit.js';
import { player } from './lesson.js';
const by = id => document.getElementById(id), KEY = 'apnama-security', mine = { done: {}, last: '', ...store.get(KEY, {}) }, keep = () => store.set(KEY, mine), read = async name => { const r = await fetch(`data/security/${name}.json`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json(); };
const links = $$('#list a[data-id]'), order = links.map(a => a.dataset.id), chapters = new Map(); let now = '', part = 'learn';
const play = player(by('lesson'), { onDone(id, right, all) { mine.done[id] = Math.max(mine.done[id] ?? 0, right); keep(); marks(); window.apnamaProgress?.quiz?.(`security-${id}`, right, all); } });

function marks() {
  for (const a of links) { const n = mine.done[a.dataset.id]; a.classList.toggle('done', n !== undefined); a.querySelector('.sr')?.remove(); if (n !== undefined) a.append(el('span.sr', null, ', done')); a.setAttribute('aria-current', a.dataset.id === now ? 'page' : 'false'); }
  for (const d of $$('#list details')) { const all = $$('a[data-id]', d), n = all.filter(a => a.classList.contains('done')).length; d.querySelector('summary b').textContent = `${n}/${all.length}`; }
  const n = Object.keys(mine.done).filter(id => order.includes(id)).length; by('howfar').textContent = n ? `${n} of ${order.length} lessons done` : `${order.length} lessons, about 3 minutes each`; by('meter').style.width = `${n / order.length * 100}%`;
}
async function open(id, jump) {
  if (!order.includes(id)) id = order.includes(mine.last) ? mine.last : order[0]; if (id === now) return; const ch = id.split('-')[0], box = by('lesson'); box.setAttribute('aria-busy', 'true');
  try { if (!chapters.has(ch)) chapters.set(ch, await read(ch)); } catch { by('say').textContent = 'This lesson could not be loaded. Check your connection and open it again.'; box.removeAttribute('aria-busy'); return; }
  const c = chapters.get(ch), les = c.lessons.find(x => x.id === id), i = order.indexOf(id); now = mine.last = id; keep();
  by('l-ch').textContent = c.title; by('l-title').textContent = les.title; by('l-line').textContent = les.line; by('l-text').replaceChildren(...les.text.map(t => el('p', null, t))); by('l-do').replaceChildren(...les.do.map(t => el('li', null, t))); by('l-words').replaceChildren(...les.words.flatMap(([w, t]) => [el('dt', null, w), el('dd', { lang: 'hi-Latn' }, t)])); by('l-src').replaceChildren(...les.sources.map(([n, h]) => el('li', null, el('a', { href: h, target: '_blank', rel: 'noopener' }, n))));
  for (const [b, k] of [['l-prev', i - 1], ['l-next', i + 1]]) { const a = by(b), to = order[k]; a.hidden = !to; if (to) { a.href = `#${to}`; a.lastChild.textContent = links[k].firstChild.textContent; } }
  const d = links[i].closest('details'); d.open = true; marks(); box.removeAttribute('aria-busy'); play.open(les); if (jump) { if (matchMedia('(max-width: 999px)').matches) by('listbox').open = false; box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); by('l-title').focus({ preventScroll: true }); }
}
by('list').addEventListener('click', e => { const a = e.target.closest('a[data-id]'); if (a && a.dataset.id === now && matchMedia('(max-width: 999px)').matches) by('listbox').open = false; });
by('search').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); let n = 0; for (const a of links) { const on = !q || `${a.textContent} ${a.title} ${a.dataset.w ?? ''}`.toLowerCase().includes(q); a.hidden = !on; n += on; } for (const d of $$('#list details')) { d.hidden = !$$('a:not([hidden])', d).length; d.open = q ? true : d.contains(links[order.indexOf(now)]); } by('nothing').hidden = n > 0; });

// ---- the other parts are loaded when somebody opens them --------------------------------------------------------------
const PARTS = { challenges: () => import('./games.js').then(m => m.default(by('games'), mine, keep)), sandbox: () => import('./lab.js').then(m => m.default(by('tools'))), cases: async () => (await import('./cases.js')).default(by('files'), await read('cases')), words: async () => words(await read('index')) }, ready = new Set();
function words(index) {
  const all = new Map(index.flatMap(c => c.lessons.flatMap(l => l.words.map(([w, t]) => [w, { t, id: l.id, title: l.title }])))), list = [...all].sort((a, b) => a[0].localeCompare(b[0])), box = by('wordlist'), draw = q => { const hit = list.filter(([w, x]) => !q || `${w} ${x.t}`.toLowerCase().includes(q)); box.replaceChildren(...hit.map(([w, x]) => el('div', null, el('dt', null, w), el('dd', null, el('span', { lang: 'hi-Latn' }, x.t), el('a', { href: `#${x.id}` }, x.title))))); by('wordcount').textContent = hit.length ? `${hit.length} words` : 'No word fits. Try a shorter piece of it.'; };
  by('wordfind').addEventListener('input', e => draw(e.target.value.trim().toLowerCase())); draw('');
}
const pick = tabs(by('parts'), name => { part = name; for (const s of ['learn', 'challenges', 'sandbox', 'cases', 'words']) by(s).hidden = s !== name; if (name !== 'learn') play.stop(); if (PARTS[name] && !ready.has(name)) { ready.add(name); PARTS[name]().catch(() => { ready.delete(name); const p = by(name).querySelector('.cy-load'); p.hidden = false; p.textContent = 'This part could not be loaded. Check your connection and press the tab again.'; }); } });
by('parts').addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) history.replaceState(null, '', t.dataset.tab === 'learn' ? `#${now}` : `#${t.dataset.tab}`); });
function route(first) { const h = decodeURIComponent(location.hash.slice(1)); if (['challenges', 'sandbox', 'cases', 'words'].includes(h.split('/')[0])) { pick(h.split('/')[0]); if (first) open(''); if (!first) by('parts').scrollIntoView({ block: 'start' }); } else if (/^ch\d\d-\d$/.test(h)) { if (part !== 'learn') pick('learn'); open(h, !first || true); } else if (first) open(''); }
const wide = matchMedia('(min-width: 1000px)'), shape = () => { by('listbox').open = wide.matches; }; wide.addEventListener('change', shape); shape(); addEventListener('hashchange', () => route(false)); again(() => play.redraw()); marks(); route(true);
