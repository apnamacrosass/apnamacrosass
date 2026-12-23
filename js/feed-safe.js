// Posts are for watching, not for taking. Files are locked before they leave the phone and are opened only inside this page, the player has no download,
// and the owner's name is printed into every new video and photo: no website can stop a screen recorder, so the name travels with the recording.
// The key comes with the post, because everyone may watch. This keeps download tools out; it is not a secret from a programmer.
export const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(Boolean)); return e; }, B = (textContent, onclick, className = '', more = {}) => el('button', { type: 'button', textContent, onclick, className, ...more });
const TYPES = ['', 'image/jpeg', 'video/mp4', 'video/webm', 'audio/wav'], IV = 12, ROOM = 48e6, EMPTY = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=', CHROMIUM = !!navigator.userAgentData;
let links = async () => ({}); export const setup = o => { links = o.links; };

// ---------- the lock: 12 random bytes, then AES-GCM over one byte for the kind of file and the file ----------
const keyOf = seal => crypto.subtle.importKey('raw', Uint8Array.from(seal.match(/../g), h => parseInt(h, 16)), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function lock(blob, seal) {
  const kind = TYPES.indexOf(blob.type), iv = crypto.getRandomValues(new Uint8Array(IV)), body = new Uint8Array(blob.size + 1); if (kind < 1) throw Error('This kind of file cannot be posted.');
  body[0] = kind; body.set(new Uint8Array(await blob.arrayBuffer()), 1); return new Blob([iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(seal), body)], { type: 'application/octet-stream' });
}
async function unlock(b, seal) { const x = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, IV) }, await keyOf(seal), b.subarray(IV))); return new Blob([x.subarray(1)], { type: TYPES[x[0]] ?? '' }); }
async function get(url, step = () => {}) { // given up when nothing arrives for 20 seconds
  const c = new AbortController(); let t = 0; const wait = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 20000); };
  try {
    wait(); const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw Error(r.status); const all = +r.headers.get('content-length'), type = r.headers.get('content-type') ?? '', from = r.body.getReader(), bits = []; let n = 0;
    for (;;) { wait(); const { done, value } = await from.read(); if (done) break; bits.push(value); n += value.length; if (all) step(Math.min(1, n / all)); } const b = new Uint8Array(n); let at = 0; for (const x of bits) { b.set(x, at); at += x.length; } return { b, type };
  } finally { clearTimeout(t); }
}
// a small memory of opened files, so that a photo is not fetched again for every place that shows it
const have = new Map(); let held = 0;
export function open(path, url, seal, step) {
  const was = have.get(path); if (was) { have.delete(path); have.set(path, was); return was.file; } const me = { size: 0 };
  me.file = (async () => { let r; try { if (!url) throw 0; r = await get(url, step); } catch { const u = (await links([path]))[path]; if (!u) throw Error('gone'); r = await get(u, step); } /* a link ends after some hours */ return seal ? unlock(r.b, seal) : new Blob([r.b], { type: r.type }); })();
  have.set(path, me); me.file.then(b => { held += me.size = b.size; for (const [k, o] of have) { if (held <= ROOM) break; if (o !== me && o.size) { held -= o.size; have.delete(k); } } }, () => have.delete(path)); return me.file;
}
export const address = async (path, url, seal) => URL.createObjectURL(await open(path, url, seal));

// ---------- pictures: fetched when they come near the screen; the inner address is thrown away as soon as the picture is there ----------
export const show = (img, blob) => { const u = URL.createObjectURL(blob); img.addEventListener('load', () => URL.revokeObjectURL(u), { once: true }); img.src = u; };
const jobs = new WeakMap(), near = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); jobs.get(e.target)?.(); jobs.delete(e.target); }), { rootMargin: '700px' });
export function picture(f, url, seal, more = {}) { const i = el('img', { src: EMPTY, alt: '', draggable: false, decoding: 'async', ...more }); jobs.set(i, () => open(f.path, url[f.path], seal).then(b => show(i, b), () => i.removeAttribute('src'))); near.observe(i); return i; }

// ---------- the owner's name ----------
const SPOTS = [[.66, .52], [.36, .68], [.64, .24], [.5, .44], [.3, .58], [.68, .7], [.4, .2], [.32, .34]], STAY = 3;
export const credit = who => `HumindHub · ${who.handle ? '@' + who.handle : who.name}`;
// in a video the name moves every three seconds and stays away from the edges, so it cannot be cut off; on a photo it stands at the bottom
export function print(x, w, h, text, sec) {
  let size = Math.max(12, Math.min(w, h) * (sec == null ? .04 : .05), w * .031); const font = () => { x.font = `700 ${size.toFixed(1)}px Inter, Arial, sans-serif`; }; x.save(); font(); const wide = x.measureText(text).width; if (wide > w * .62) { size *= w * .62 / wide; font(); }
  const half = x.measureText(text).width / 2 + size * .4, [a, b] = sec == null ? [.5, 1 - 1.3 * size / h] : SPOTS[Math.floor(sec / STAY) % SPOTS.length], cx = Math.max(half, Math.min(w - half, a * w)); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size / 5;
  x.globalAlpha = .7; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(text, cx, b * h); x.fillStyle = '#fff'; x.fillText(text, cx, b * h); x.restore();
}
// posts from before the name was printed get it on top
export const stamp = (p, still) => p.seal ? '' : el('span', { className: 'fdmark' + (still ? ' still' : ''), textContent: credit(p.by), ariaHidden: 'true' });

// ---------- the player: play, place, sound and full screen, and nothing to save with ----------
let wanted = null, quiet = false; const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, hush = but => document.querySelectorAll('.fdfilm video').forEach(v => v !== but && v.pause());
const away = new IntersectionObserver(l => l.forEach(e => { e.target.far = e.intersectionRatio < .2; if (e.target.far) e.target.pause(); }), { threshold: .2 }); // a video that is scrolled away stops, so its sound does not follow you
const once = (v, name, ms) => new Promise(y => { const t = setTimeout(y, ms); v.addEventListener(name, () => { clearTimeout(t); y(); }, { once: true }); });
// loads a file into a video element; a clip recorded by a browser may not know its own length until it was asked for the end
export async function fill(v, blob) {
  const u = URL.createObjectURL(blob), bad = new Promise((_, n) => v.addEventListener('error', () => n(Error('This browser cannot play this video.')), { once: true })); bad.catch(() => {}); v.preload = 'auto'; v.src = u; await Promise.race([once(v, 'loadedmetadata', 1500), bad]);
  if (v.duration === Infinity) { const end = once(v, 'durationchange', 1500); v.currentTime = 1e7; await end; const back = once(v, 'seeked', 1500); v.currentTime = 0; await back; } if (CHROMIUM) once(v, 'canplaythrough', 5000).then(() => URL.revokeObjectURL(u)); return u;
}
export function film(p, url) {
  const [f, c] = p.files, v = el('video', { playsInline: true, preload: 'none', disablePictureInPicture: true, disableRemotePlayback: true, tabIndex: -1, ariaHidden: 'true' }), cover = c && picture(c, url, p.seal, { className: 'fdcover' }), go = el('span', { className: 'fdgo', ariaHidden: 'true' }), note = el('span', { className: 'fdnotice', role: 'status' }), tap = B('', () => press(), 'fdtap');
  const bar = el('input', { type: 'range', min: 0, max: 1, step: .01, value: 0, ariaLabel: 'Place in the video' }), time = el('small'), snd = B('', () => { quiet = !quiet; v.muted = quiet; paint(); }, '', { ariaLabel: 'Sound' }), wide = B('⛶', () => full(), '', { ariaLabel: 'Full screen' }), ctl = el('div', { className: 'fdctl', hidden: true }, bar, time, snd, wide), box = el('div', { className: 'fdfilm new', style: `--r:${(f.w / f.h).toFixed(4)}` }, v, cover, stamp(p), tap, note, ctl);
  let busy = false, ready = false, nap = 0; tap.append(go); away.observe(v); wide.hidden = !box.requestFullscreen && !box.showPopover;
  const paint = () => { const on = !v.paused && !v.ended; box.classList.toggle('on', on); go.classList.toggle('busy', busy); go.textContent = busy ? '' : v.ended ? '↻' : '▶'; tap.ariaLabel = `${on ? 'Pause' : 'Play'} video by ${p.by.name}`; snd.textContent = v.muted ? '🔇' : '🔊'; snd.ariaPressed = String(!v.muted); };
  const wake = () => { box.classList.add('awake'); clearTimeout(nap); nap = setTimeout(() => box.classList.remove('awake'), 2600); }, start = () => { v.muted = quiet; return v.play().catch(() => paint()); }; // a phone may want one more press
  const lost = () => { ready = false; ctl.hidden = true; v.removeAttribute('src'); v.load(); note.textContent = 'This video could not be loaded. Press to try again.'; };
  async function press() {
    wake(); if (busy) return; if (ready) { v.paused || v.ended ? start() : v.pause(); return; }
    wanted = v; busy = true; note.textContent = ''; v.load(); /* inside the press, so that a phone allows the sound later */ go.style.setProperty('--q', 0); paint();
    try { await fill(v, await open(f.path, url[f.path], p.seal, q => go.style.setProperty('--q', q * 100))); ready = true; ctl.hidden = false; box.classList.remove('new'); if (cover) cover.hidden = true; } catch { lost(); }
    busy = false; paint(); if (ready && wanted === v && !v.far && box.isConnected) await start();
  }
  const tell = () => { bar.value = v.currentTime; bar.style.setProperty('--p', `${100 * v.currentTime / (bar.max || 1)}%`); time.textContent = `${clock(v.currentTime)} / ${clock(+bar.max)}`; }, isFull = () => document.fullscreenElement === box || box.popover === 'manual';
  function full(leave = isFull()) { // an iPhone cannot make a page part full screen, so there it is laid over the page
    if (document.fullscreenElement === box) { document.exitFullscreen(); return; } if (leave) { if (box.popover) { box.hidePopover(); box.removeAttribute('popover'); document.documentElement.style.overflow = ''; } return; }
    const over = () => { if (!box.showPopover) return; box.popover = 'manual'; box.showPopover(); document.documentElement.style.overflow = 'hidden'; }; if (box.requestFullscreen) box.requestFullscreen({ navigationUI: 'hide' }).catch(over); else over();
  }
  v.onplay = () => { wanted = v; hush(v); paint(); wake(); }; v.onpause = v.onended = () => paint(); v.ontimeupdate = tell; v.ondurationchange = () => { if (isFinite(v.duration)) { bar.max = v.duration; tell(); } }; v.onerror = () => { if (ready) { lost(); paint(); } }; bar.oninput = () => { v.currentTime = +bar.value; tell(); wake(); };
  for (const t of ['pointermove', 'pointerdown', 'focusin']) box.addEventListener(t, wake, { passive: true }); box.addEventListener('keydown', e => { if (e.key === 'Escape' && box.popover === 'manual') { e.stopPropagation(); full(true); } }); paint(); return box;
}

// ---------- the page: no save menu, no dragging, and what is on the screen goes dark when a screenshot key is pressed ----------
const MEDIA = '.fdmedia, .fdtile, .fdbig, .fdstory, .fdface'; let dark = 0; const veil = () => { document.documentElement.classList.add('fdveil'); clearTimeout(dark); dark = setTimeout(() => document.documentElement.classList.remove('fdveil'), 2500); };
for (const t of ['contextmenu', 'dragstart']) document.addEventListener(t, e => { if (e.target.closest?.(MEDIA)) e.preventDefault(); }, true);
for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if (e.key === 'PrintScreen' || (t === 'keydown' && e.metaKey && e.shiftKey)) veil(); }, true);
addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) hush(); }, 300)); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
