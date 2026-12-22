// Real people on the map. You are seen only after you press "Go online", only at your place in the game, and never by your GPS.
// The server is a Supabase database whose tables cannot be read from here: the browser may only call the functions in db/live_people.sql.
// This key is the public ("publishable") one that is made to be in a page. It opens nothing but those functions.
import * as ML from '../vendor/maplibre/maplibre-gl.mjs';
import { away } from './roads.js';
import { where } from './live.js';
import { CITIES } from './cities.js';
const URL0 = 'https://zsnltxufxeqgdlpdgrsk.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_alZqe7Rd214dc_qoUgAHvg_wcu2ke73', EVERY = 4000;
const rpc = async (f, body, keepalive = false) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(URL0 + f, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive, signal: c.signal }); if (!r.ok) throw Error(r.status); const s = await r.text(); return s ? JSON.parse(s) : null; } finally { clearTimeout(t); } };

// Names are made from fixed lists, so nobody can write something bad in a name or give away who they are.
const HOW = ['Brave', 'Happy', 'Quick', 'Calm', 'Clever', 'Kind', 'Bright', 'Bold', 'Lucky', 'Gentle', 'Swift', 'Sunny', 'Wise', 'Cool', 'Jolly', 'Proud', 'Quiet', 'Royal', 'Merry', 'Star'];
const WHO = [['Tiger', '🐯'], ['Panda', '🐼'], ['Fox', '🦊'], ['Lion', '🦁'], ['Koala', '🐨'], ['Rabbit', '🐰'], ['Bear', '🐻'], ['Frog', '🐸'], ['Penguin', '🐧'], ['Owl', '🦉'], ['Elephant', '🐘'], ['Dolphin', '🐬'], ['Turtle', '🐢'], ['Parrot', '🦜'], ['Horse', '🐴'], ['Wolf', '🐺'], ['Whale', '🐳'], ['Bee', '🐝'], ['Butterfly', '🦋'], ['Octopus', '🐙'], ['Unicorn', '🦄'], ['Camel', '🐫'], ['Peacock', '🦚'], ['Deer', '🦌']];
const TINT = ['#1d4ed8', '#b91c1c', '#15803d', '#7e22ce', '#b45309', '#0e7490', '#be185d', '#334155'], MODES = [['🚶', 'walking'], ['🚲', 'riding'], ['🚗', 'driving']];
const named = n => { n = Math.abs(n | 0); const w = WHO[Math.floor(n / 20) % 24]; return { t: `${HOW[n % 20]} ${w[0]} ${10 + Math.floor(n / 480) % 90}`, i: w[1] }; };
const SAY = { 1: '👋 Hello!', 2: '🤝 Come with me!', 3: '👍 Yes, I am coming.', 4: '🙏 Not now, thank you.', 5: '😍 This place is beautiful!', 6: '🏁 Let us race!', 7: '😊 Thank you!', 8: '👋 Goodbye!' }, WHY = [[1, 'Follows or disturbs me'], [2, 'Spam'], [3, 'I feel unsafe'], [4, 'Something else']];
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join(''), b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const metres = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
const cityAt = (lat, lng) => { let b = null, d = 45000; for (const c of CITIES) { const e = away([lng, lat], [c.lng, c.lat]); if (e < d) { d = e; b = c; } } return b; };

export function People({ map, el, $, state, start, chase, msg, open, title }) {
  const store = 'ams-people', fresh = () => Math.random() * 43200 | 0; let me = {}; try { me = JSON.parse(localStorage.getItem(store)) ?? {}; } catch { /* private mode */ }
  if (!/^[0-9a-f]{32}$/.test(me.k)) me = { k: hex(16), nm: fresh(), av: Math.random() * 8 | 0 }; const keep = () => { try { localStorage.setItem(store, JSON.stringify(me)); } catch { /* private mode */ } };
  let on = false, bad = '', timer = 0, mate = null, last = 0, busy = false, world = null, worldAt = 0; const near = new Map(), labels = new Map();
  const nameOf = p => named(p.n), doing = p => `${p.g ? MODES[p.m]?.[1] ?? 'moving' : 'looking around'}${p.g && state().street([p.x, p.y]) ? ' on ' + state().street([p.x, p.y]) : ''}`;

  // ---------- being seen, and seeing ----------
  async function ping() {
    clearTimeout(timer); if (!on || document.hidden) return; const s = state(); timer = setTimeout(ping, EVERY);
    if (s.real) { if (last) { last = 0; rpc('live_leave', { k: me.k }).catch(() => {}); clear(); } bad = 'You are at a real location now, so nobody can see you. Choose a city to meet people.'; draw(); return; }
    if (busy) return; busy = true;
    try {
      const r = await rpc('live_ping', { k: me.k, la: +s.pos[1].toFixed(6), ln: +s.pos[0].toFixed(6), hd: Math.round(s.head) % 360, md: s.mode, mv: s.going, nm: me.nm, av: me.av, fd: s.found }); if (!on || state().real) return;
      if (r.full) { bad = 'Too many people joined from your network. Try again later.'; draw(); return; } bad = ''; last = performance.now(); if (r.wait) return;
      const ids = new Set(r.near.map(p => p.id)); for (const [id, p] of near) if (!ids.has(id)) { p.mark.remove(); near.delete(id); }
      for (const p of r.near) place(p); for (const m of r.msgs) heard(m);
      if (mate) { const p = near.get(mate); if (!p) { msg('Your friend in the game left or went far away.'); mate = null; } else if (away(s.pos, [p.x, p.y]) > 80) chase({ id: 'mate', person: true, n: nameOf(p).t, lat: p.y, lng: p.x }); }
      draw();
    } catch { bad = 'The people server cannot be reached. We keep trying.'; if (performance.now() - last > 20000) clear(); draw(); } finally { busy = false; }
  }
  function place(p) {
    const q = near.get(p.id); if (q) { Object.assign(q, p, { from: q.at, t: performance.now() }); face(q); return; }
    const b = el('button', { type: 'button', className: 'exwho noinv' }, el('b', {}), el('span', {})), o = { ...p, at: [p.x, p.y], from: [p.x, p.y], t: performance.now(), b }; b.onclick = e => { e.stopPropagation(); card(o.id); };
    o.mark = new ML.Marker({ element: b }).setLngLat(o.at).addTo(map); near.set(p.id, o); face(o);
  }
  function face(p) { const n = nameOf(p); p.b.firstChild.textContent = n.i; p.b.firstChild.style.background = TINT[p.a % 8]; p.b.lastChild.textContent = `${p.g ? MODES[p.m]?.[0] ?? '' : ''} ${n.t}`; p.b.setAttribute('aria-label', `${n.t}, a real person, ${doing(p)}`); }
  function frame(now) { for (const p of near.values()) { const f = Math.min(1, (now - p.t) / (EVERY * 1.1)), far = away(p.from, [p.x, p.y]) > 3000; p.at = far ? [p.x, p.y] : [p.from[0] + (p.x - p.from[0]) * f, p.from[1] + (p.y - p.from[1]) * f]; p.mark.setLngLat(p.at); const o = away(p.at, state().pos) < 14; if (o !== p.side) { p.side = o; p.mark.setOffset([o ? 58 : 0, o ? 14 : 0]); } } } // beside you, not on top of you
  function clear() { for (const p of near.values()) p.mark.remove(); near.clear(); mate = null; }
  function online(v) { on = v; bad = ''; const b = $('exOn'); b.setAttribute('aria-pressed', v); if (v) { $('exHelp').hidden = true; keep(); ping(); setTimeout(() => look(true), 1500); msg(`You are online as ${named(me.nm).t}.`); } else { clearTimeout(timer); rpc('live_leave', { k: me.k }, true).catch(() => {}); clear(); last = 0; msg('You are offline. Nobody can see you.'); } draw(); }

  // ---------- meeting ----------
  async function tell(id, kind) { const p = near.get(id), n = p ? nameOf(p).t : 'them'; try { msg(await rpc('live_say', { k: me.k, who: id, kind }) ? `Sent to ${n}: ${SAY[kind]}` : 'It was not sent. Wait a moment, or the person has left.'); } catch { msg('It was not sent. The people server cannot be reached.'); } }
  function join(m) { mate = m.id; $('exAsk').hidden = true; tell(m.id, 3); if (away(state().pos, [m.x, m.y]) > 1500) jump(m.y, m.x); else setTimeout(ping, 300); draw(); }
  function jump(lat, lng) { const c = cityAt(lat, lng); start({ n: c?.n ?? 'A place with people', cc: c?.cc, lat, lng }); setTimeout(ping, 1300); }
  function heard(m) {
    const n = named(m.n), who = `${n.i} ${n.t}`, k = m.k; if (!SAY[k]) return; if (k === 3) mate = mate ?? null; if (k !== 2) { msg(`${who}: ${SAY[k]}`, 7000); return; }
    const a = $('exAsk'), hide = () => { a.hidden = true; }; a.replaceChildren(el('p', {}, el('b', { textContent: who }), ' asks you to come along.'), el('div', { className: 'row' }, el('button', { type: 'button', className: 'pri', textContent: '🤝 Go together', onclick: () => join(m) }), el('button', { type: 'button', textContent: 'Not now', onclick: () => { hide(); tell(m.id, 4); } }), el('button', { type: 'button', textContent: 'Block', onclick: () => { hide(); block(m.id, 0); } }))); a.hidden = false; clearTimeout(heard.t); heard.t = setTimeout(hide, 30000);
  }
  async function block(id, why) { try { if (!await rpc('live_block', { k: me.k, who: id, why })) throw 0; near.get(id)?.mark.remove(); near.delete(id); if (mate === id) mate = null; $('exCard').hidden = true; msg(why ? 'Reported and blocked. You two cannot see each other now.' : 'Blocked. You two cannot see each other now.'); draw(); } catch { msg('That did not work. Try again in a moment.'); } }
  function card(id) {
    const p = near.get(id); if (!p) return; const c = $('exCard'), n = nameOf(p), B = (t, f, cls = '') => el('button', { type: 'button', className: cls, textContent: t, onclick: f }), shut = () => { c.hidden = true; $('exWrap').focus({ preventScroll: true }); }, place = p.f && state().place(p.f), d = away(state().pos, p.at); $('exHelp').hidden = true;
    const why = el('div', { className: 'row', hidden: true }, ...WHY.map(([k, t]) => B(t, () => block(id, k)))), more = el('div', { className: 'row' }, ...[5, 6, 7, 8].map(k => B(SAY[k], () => { tell(id, k); shut(); })));
    c.replaceChildren(el('button', { type: 'button', className: 'x', textContent: '✕', ariaLabel: 'Close', onclick: shut }), el('h3', { textContent: `${n.i} ${n.t}` }), el('p', { textContent: `A real person, ${doing(p)}, ${metres(d)} from you in the game.${place ? ` Last found: ${place}.` : ''}` }), el('div', { className: 'row' }, B('👋 Say hello', () => { tell(id, 1); shut(); }, 'pri'), B('🤝 Come with me', () => { tell(id, 2); shut(); }), mate === id ? B('Stop going together', () => { mate = null; shut(); draw(); }) : B('🧭 Go with them', () => { mate = id; shut(); ping(); })), more, el('div', { className: 'row' }, B('🚫 Block', () => block(id, 0)), B('⚠ Report', () => { why.hidden = false; })), why); c.hidden = false;
  }

  // ---------- where people are ----------
  async function look(force) {
    if (document.hidden || !force && performance.now() - worldAt < 30000) return; worldAt = performance.now();
    try { const w = await rpc('live_world', {}), by = new Map(); for (const q of w) { const c = cityAt(q.y, q.x), k = c?.n ?? `${q.y},${q.x}`, o = by.get(k) ?? { c, k, n: 0, y: q.y, x: q.x }; o.n += q.n; by.set(k, o); } world = [...by.values()].sort((a, b) => b.n - a.n); chips(); let i = 0; for (const o of world) if (!o.c && !labels.has(o.k) && i++ < 3) where([o.x, o.y]).then(r => { labels.set(o.k, [r?.city ?? r?.area, r?.cc?.toUpperCase()].filter(Boolean).join(', ')); draw(); }).catch(() => {}); } catch { world = world ?? false; } draw();
  }
  const total = () => world ? world.reduce((a, o) => a + o.n, 0) : 0;
  function chips() { for (const b of $('exChips').children) { const n = world.find(o => o.k === b.dataset.n)?.n; b.textContent = b.dataset.n + (n ? ` 👤${n}` : ''); if (n) b.setAttribute('aria-label', `${b.dataset.n}, ${n} online`); else b.removeAttribute('aria-label'); } }

  // ---------- a friend sees your real location, by a private link ----------
  let give = null, view = null, dot = null;
  const seal = async (key, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new TextEncoder().encode(JSON.stringify(o).padEnd(96)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, d)), a = new Uint8Array(12 + c.length); a.set(iv); a.set(c, 12); return b64(a); };
  const unseal = async (key, s) => { const a = un64(s); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, key, a.slice(12)))); };
  async function shareOn() {
    if (!navigator.geolocation) { msg('This browser cannot give a location.'); return; } if (give) return; const g = give = { w: hex(16), ends: Date.now() + 3600e3, got: null, sent: 0 }; draw();
    g.gps = navigator.geolocation.watchPosition(p => { g.got = { y: +p.coords.latitude.toFixed(6), x: +p.coords.longitude.toFixed(6), a: Math.round(p.coords.accuracy), t: Date.now() }; send(g); }, e => { if (give !== g || g.got) return; shareOff(); msg(e.code === 1 ? 'You did not allow the location, so nothing is shared.' : 'Your location could not be found, so nothing is shared.', 8000); }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 25000 });
    try { const raw = crypto.getRandomValues(new Uint8Array(16)); g.key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']); const id = await rpc('live_share_new', { w: g.w }); if (give !== g) { rpc('live_share_end', { w: g.w }).catch(() => {}); return; } if (!id) throw 0; g.link = `${location.origin}${location.pathname}#f=${id}.${b64(raw)}`; send(g); g.tick = setInterval(() => { if (Date.now() > g.ends) { shareOff(); msg('One hour is over. Your location is not shared any more.', 9000); } else { send(g); draw(); } }, 10000); draw(); } catch { if (give === g) { shareOff(); msg('The people server cannot be reached, so nothing is shared.', 8000); } }
  }
  async function send(g) { if (give !== g || !g.link || !g.got || g.got.t === g.sentT || Date.now() - g.sent < 4500) return; g.sent = Date.now(); const o = g.got; try { if (await rpc('live_share_put', { w: g.w, body: await seal(g.key, o) })) { g.sentT = o.t; g.ok = Date.now(); } else if (give === g) { shareOff(); msg('The sharing has ended.'); } } catch { /* the next position tries again */ } draw(); }
  function shareOff(quick) { const g = give; if (!g) return; give = null; clearInterval(g.tick); navigator.geolocation.clearWatch(g.gps); rpc('live_share_end', { w: g.w }, !!quick).catch(() => {}); draw(); }
  async function watch(code) {
    unwatch(); const m = /^([0-9a-f]{64})\.([A-Za-z0-9_-]{22})$/.exec(code ?? ''); if (!m) { msg('This link is not complete. Ask your friend to send it again.', 9000); return false; } const v = view = { id: m[1], at: null }; v.key = await crypto.subtle.importKey('raw', un64(m[2]), 'AES-GCM', false, ['decrypt']);
    const poll = async () => { if (view !== v) return; try { const r = await rpc('live_share_get', { r: v.id }); if (view !== v) return; if (!r) { v.end = true; v.note = v.at ? 'Your friend stopped sharing. This is the last place.' : 'This link has ended. A link works for one hour at most.'; draw(); return; }
      if (r.b) { const o = await unseal(v.key, r.b); if (view !== v) return; const first = !v.at; v.at = [o.x, o.y]; v.acc = o.a; v.left = r.left; v.ago = r.ago; v.note = ''; if (first) { start({ n: 'Your friend', lat: o.y, lng: o.x, quiet: true }); dot = new ML.Marker({ element: el('div', { className: 'exfriend noinv' }, el('b', { textContent: '📡' }), el('span', { textContent: 'Your friend' })) }).setLngLat(v.at).addTo(map); open(); } dot.setLngLat(v.at); if (!state().follow) map.easeTo({ center: v.at, duration: 900 }); } else v.note = 'Waiting for your friend’s first position…'; } catch { v.note = 'The position could not be read. We keep trying.'; } draw(); v.t = setTimeout(poll, 5000); }; poll(); open(); return true;
  }
  function unwatch() { if (view) clearTimeout(view.t); view = null; dot?.remove(); dot = null; }

  // ---------- the panel ----------
  let shown = false;
  function panel() { shown = true; look(); const b = $('exBody'); b.replaceChildren(el('div', { id: 'exMeBox' }), el('div', { id: 'exNear' }), el('div', { id: 'exWorld' }), el('div', { id: 'exGive' })); panel.sig = {}; draw(); }
  const fill = (id, sig, ...k) => { const n = $(id); if (!n || panel.sig?.[id] === sig) return; if (n.contains(document.activeElement) && id === 'exNear') return; panel.sig[id] = sig; n.replaceChildren(...k.filter(Boolean)); };
  const button = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
  function draw() {
    const o = $('exOn'), n = near.size, w = total(); o.textContent = on ? (state().real ? '👥 Hidden' : `👥 Online · ${n} near`) : `👥 Go online${w ? ` · ${w}` : ''}`; o.setAttribute('aria-label', on ? `You are online. ${n} people near you. Press to go offline.` : `Go online${w ? `. ${w} people online` : ''}`); $('exSharing').hidden = !give?.ok; if (give?.ok) $('exSharing').textContent = `📡 A friend can see your real location, ${Math.max(1, Math.ceil((give.ends - Date.now()) / 60000))} min left. Press to stop.`;
    if (!shown || !$('exMeBox')) return; const my = named(me.nm);
    if (view) { fill('exMeBox', JSON.stringify([view.note, view.ago, view.end, Math.ceil((view.left ?? 0) / 60)]), el('h3', { textContent: '📡 Your friend’s live location' }), el('p', { textContent: view.note || `Updated ${view.ago < 8 ? 'just now' : view.ago + ' seconds ago'}, accurate to about ${view.acc} m. The link ends in ${Math.ceil(view.left / 60)} min.` }), view.at ? el('div', { className: 'row' }, button('Centre on my friend', () => map.easeTo({ center: view.at, zoom: 16.5 })), el('a', { className: 'btn', href: `https://www.google.com/maps/dir/?api=1&destination=${view.at[1]},${view.at[0]}`, target: '_blank', rel: 'noopener', textContent: 'Way to them in Google Maps ↗' })) : null, el('p', { className: 'exsmall', textContent: 'Choose any city above to leave this view and play.' })); for (const i of ['exNear', 'exWorld', 'exGive']) fill(i, 'view'); return; }
    fill('exMeBox', `${on}${state().real}${bad}${me.nm}${me.av}`, el('h3', { textContent: on ? (state().real ? 'You are hidden now' : 'You are online') : 'Meet real people here' }), el('p', { className: 'exmeid' }, el('b', { textContent: my.i, style: `background:${TINT[me.av]}`, className: 'noinv' }), el('span', { textContent: my.t })), bad ? el('p', { className: 'exwarn', textContent: bad }) : null, el('div', { className: 'row' }, button(on ? 'Go offline' : '👥 Go online', () => online(!on), on ? '' : 'pri'), button('🎲 Another name', () => { me.nm = fresh(); me.av = Math.random() * 8 | 0; if (on) keep(); draw(); })), el('p', { className: 'exsmall', textContent: 'People see this name and your place in the game. They never see your GPS location. Do not start the game at your own home.' }));
    const L = [...near.values()].map(p => ({ p, d: away(state().pos, [p.x, p.y]) })).sort((a, b) => a.d - b.d), m = mate && near.get(mate);
    if (!on) fill('exNear', 'off'); else fill('exNear', JSON.stringify([bad, mate, L.map(x => [x.p.id, x.p.n, x.p.m, x.p.g, Math.round(x.d / 20)])]), el('h3', { textContent: L.length ? `${L.length} ${L.length === 1 ? 'person' : 'people'} near you` : 'Nobody else is here now' }), m ? el('p', {}, `You are going together with ${nameOf(m).t}. `, button('Stop', () => { mate = null; draw(); })) : null, L.length ? el('ul', { className: 'explaces' }, ...L.map(({ p, d }) => el('li', {}, el('span', { className: 'exno noinv', textContent: nameOf(p).i }), el('button', { type: 'button', className: 'exname', onclick: () => card(p.id) }, el('b', { textContent: nameOf(p).t }), el('span', { textContent: `${metres(d)} · ${doing(p)}` })), el('button', { type: 'button', textContent: '👋', ariaLabel: `Say hello to ${nameOf(p).t}`, onclick: () => tell(p.id, 1) })))) : el('p', { textContent: bad ? '' : 'We show only real people, so the map can be empty. Go where people are, or send this page to a friend and meet here.' }), L.length ? null : button('📤 Invite a friend to this place', invite));
    fill('exWorld', JSON.stringify([world, [...labels]]), el('h3', { textContent: world ? (total() ? `${total()} online in the world now` : 'Nobody is online in the world now') : world === false ? 'Online people could not be loaded' : 'Loading who is online…' }), world?.length ? el('div', { className: 'row' }, ...world.slice(0, 12).map(q => button(`${q.c?.n ?? (labels.get(q.k) || 'Another place')} 👤${q.n}`, () => { jump(q.y, q.x); }))) : null);
    fill('exGive', give ? `${!!give.link}${!!give.ok}${Math.ceil((give.ends - Date.now()) / 60000)}` : 'no', el('h3', { textContent: '📡 Show a friend where you really are' }), ...(give ? [el('p', { textContent: give.link ? (give.ok ? `On. It stops by itself in ${Math.max(1, Math.ceil((give.ends - Date.now()) / 60000))} min. Keep this page open.` : 'Waiting for your location. Your browser asks you first.') : 'Preparing a private link…' }), el('div', { className: 'row' }, give.link ? button('📤 Send the link', () => pass(give.link, 'See my live location for one hour')) : null, button('■ Stop sharing', () => { shareOff(); msg('Stopped. The link does not work any more.'); }))] : [el('p', { textContent: 'You get a private link that works for one hour. Whoever has the link sees your real location, so send it only to someone you trust. If you are under 18, ask a parent first.' }), button('Make a private link', shareOn)]), el('p', { className: 'exsmall', textContent: 'The location is locked on your device. Our server passes it on but cannot read it. This is not an emergency service: in danger, call your local emergency number.' }));
  }
  async function pass(url, text) { try { if (navigator.share) { await navigator.share({ title: 'World Explorer', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); msg('The link is copied. Paste it in a message to your friend.'); } catch { prompt('Copy this link:', url); } }
  function invite() { const s = state(); pass(`${location.origin}${location.pathname}#at=${s.pos[1].toFixed(4)},${s.pos[0].toFixed(4)}&n=${encodeURIComponent(title())}`, `Meet me in ${title()} in World Explorer. Press “Go online” there.`); }

  $('exOn').onclick = () => { online(!on); open(); }; $('exSharing').onclick = () => { shareOff(); msg('Stopped. The link does not work any more.'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (on) { clearTimeout(timer); rpc('live_leave', { k: me.k }, true).catch(() => {}); clear(); } } else { if (on) ping(); look(); } });
  addEventListener('pagehide', () => { if (on) rpc('live_leave', { k: me.k }, true).catch(() => {}); shareOff(true); }); setInterval(look, 45000); look(true);
  return { panel, hide: () => { shown = false; }, frame, watch, unwatch, isViewing: () => !!view, moved: () => { if (on) setTimeout(ping, 1200); }, unmate: () => { if (mate) { mate = null; draw(); } } };
}
