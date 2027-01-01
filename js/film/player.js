// The player: stage, controls, keyboard, full screen, and the next film by itself.
import { el, svg, tell } from '../kit.js';
import { lang, lesson as load, title, count } from '../lang/data.js';
import { state, set, changed } from '../lang/state.js';
import { makeClock } from './clock.js';
import { scenesOf, sceneAt } from './scenes.js';
import { acts } from './acts.js';
import { film, src, cover, picture, unitOf, clock as mmss } from './data.js';

const PATHS = { play: 'M8 5v14l11-7z', pause: 'M7 5h3.5v14H7zM13.500 5H17v14h-3.500z', back: 'M18 5v14L8.500 12zM5.500 5H8v14H5.500z', skip: 'M6 5v14l9.500-7zM16 5h2.500v14H16z', full: 'M4 9V4h5v2H6v3zM15 4h5v5h-2V6h-3zM4 15h2v3h3v2H4zM18 15h2v5h-5v-2h3z', small: 'M7 4h2v5H4V7h3zM15 4h2v3h3v2h-5zM4 15h5v5H7v-3H4zM15 15h5v2h-3v3h-2z', again: 'M12 5V1.500L6.500 6 12 10.500V7a5.500 5.500 0 1 1-5.500 5.500h-2A7.500 7.500 0 1 0 12 5z' };
const icon = name => svg('svg', { viewBox: '0 0 24 24', class: 'fm-i', 'aria-hidden': 'true' }, svg('path', { d: PATHS[name] }));
const SPEEDS = [0.75, 1, 1.25, 1.5], WAIT = 4;                                                 // seconds before the next film begins

export function makePlayer(host) {
  let n = 0, l = null, f = null, scenes = [], at = -1, act = null, picked = {}, moving = false, countdown = 0, saved = 0, lock = null, turn = 0; const watch = [];
  const back = el('div.fm-back'), stage = el('div.fm-stage', null, back), message = el('p.fm-msg', { role: 'status', hidden: true });
  const big = el('button.fm-big', { type: 'button', onclick: e => { e.stopPropagation(); toggle(); play.focus({ preventScroll: true }); } });        // it hides while the film plays: the keys go on at the small button
  const key = (symbol, label, act, cls = '') => el(`button.fm-key${cls}`, { type: 'button', 'aria-label': label, title: label, onclick: act }, icon(symbol));
  const play = key('play', 'Play', () => toggle(), '.fm-go1'), prev = key('back', 'Previous video', () => open(n - 1, { play: true })), next = key('skip', 'Next video', () => open(n + 1, { play: true })), again = key('again', 'Repeat this part', () => { seek(scenes[Math.max(0, at)].at); if (clock.state !== 'play') start(); });
  const fullKey = key('full', 'Full screen', () => fullscreen()), speed = el('button.fm-key.fm-speed', { type: 'button', onclick: () => { set({ speed: SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length] ?? 1 }); clock.speed(state.speed); look(); } });
  const range = el('input', { type: 'range', min: 0, step: 0.1, 'aria-label': 'Position in the video' }), chaps = el('div.fm-chaps', { 'aria-hidden': 'true' }), tip = el('span.fm-tip', { hidden: true, 'aria-hidden': 'true' }), time = el('span.fm-time');
  const bar = el('div.fm-bar', null, el('div.fm-seek', null, chaps, range, tip), el('div.fm-keys', null, prev, play, next, again, time, speed, fullKey));
  const box = el('div.fm-box', { role: 'group', 'aria-label': 'Lesson video', tabindex: -1 }, stage, bar); stage.append(big, message); host.append(box);

  const clock = makeClock({ time: draw, change: look });
  // ---------------------------------------------------------------- what is on the stage
  function draw(t) {
    if (!f) return; const k = sceneAt(scenes, t);
    if (k !== at) { at = k; const s = scenes[k], made = acts[s.kind]({ n, l, f, scene: s, picked, pick: (q, j) => { if (t < f.q[q][1] + 5) picked[q] = j; }, next: () => open(n + 1, { play: true }) }); act?.node.remove(); act = made; stage.insertBefore(made.node, big); box.dataset.scene = s.kind; }
    act.at(t);
    if (!moving) range.value = t; const s = scenes[k]; [...chaps.children].forEach((c, i) => { c.firstChild.style.width = i < k ? '100%' : i > k ? '0' : `${Math.min(100, (t - s.at) / (s.to - s.at) * 100)}%`; });
    const text = `${mmss(t)} / ${mmss(f.d)}`; if (time.textContent !== text) { time.textContent = text; range.setAttribute('aria-valuetext', `${mmss(t)} of ${mmss(f.d)}, ${s.label}`); }
    if (Math.abs(t - saved) > 4) keep(t);
  }
  function keep(t) { saved = t; const part = Math.round(t / f.d * 100) / 100, old = state.seen?.[n] ?? 0; if (old < 1 && part > 0.02) set({ seen: { ...state.seen, [n]: part > 0.96 ? 1 : part } }); }
  function look() {
    const s = clock.state, on = s === 'play' || s === 'wait'; box.dataset.state = s; if (!f) return;
    play.replaceChildren(icon(on ? 'pause' : 'play')); for (const [k, v] of [['aria-label', on ? 'Pause' : 'Play'], ['title', on ? 'Pause' : 'Play']]) { play.setAttribute(k, v); big.setAttribute(k, v); }
    const begun = clock.now > 5 && s === 'rest' && !box.dataset.started; big.replaceChildren(icon('play'), ...(begun ? [el('span', null, `Go on from ${mmss(clock.now)}`)] : []));
    speed.textContent = `${state.speed}×`; speed.setAttribute('aria-label', `Speed ${state.speed}`); prev.disabled = n <= 1; next.disabled = n >= count();
    message.hidden = s !== 'fail'; if (s === 'fail') message.textContent = 'The sound could not be loaded. Check your connection, then press play again.';
    if (s === 'end') { keep(f.d); after(); } else stop(); awake(on); if (navigator.mediaSession) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
    watch.forEach(fn => fn(n, on));
  }

  // ---------------------------------------------------------------- opening, playing, going on
  async function open(k, { play: yes = false, from } = {}) {
    if (k < 1 || k > count()) return; const mine = ++turn, same = k === n && f; stop();
    if (!same) {
      if (yes && clock.state !== 'play') clock.play(state.speed);                             // keeps the permission of the finger while the texts are loaded
      let data; try { data = await load(k); } catch { if (mine !== turn) return; message.hidden = false; message.textContent = 'This lesson could not be loaded. Check your connection, then press play again.'; return; }
      if (mine !== turn) return; n = k; l = data; f = film(n); scenes = scenesOf(l, f); at = -1; picked = {}; delete box.dataset.started; const seen = state.seen?.[n] ?? 0, t = from ?? (seen > 0.06 && seen < 0.95 ? seen * f.d : 0); saved = t;
      box.dataset.unit = unitOf(n) + 1; range.max = f.d; chaps.replaceChildren(...scenes.map(s => el('span', { style: `flex:${(s.to - s.at).toFixed(2)}` }, el('i')))); set({ last: n }); clock.load(src(n), t);
    } else if (from !== undefined) clock.seek(from);
    if (yes) start(); look();
  }
  function start() { box.dataset.started = 1; before(); if (at >= 0 && clock.state === 'end') at = -1; for (const p of f.p) new Image().src = picture(p); clock.play(state.speed); card(); }
  function pause() { clock.pause(); }
  function toggle() { if (!f) return; const s = clock.state; if (s === 'play' || s === 'wait') pause(); else { if (s === 'end') { stop(); at = -1; } start(); } }
  function seek(t) { stop(); clock.seek(Math.max(0, Math.min(f.d - 0.2, t))); }
  function after() {
    if (countdown || n >= count() || state.auto === false) return; if (document.hidden) { open(n + 1, { play: true }); return; }
    const begin = performance.now(); countdown = setInterval(() => { const left = 1 - (performance.now() - begin) / 1000 / WAIT; act?.count?.(Math.max(0, left)); if (left <= 0) open(n + 1, { play: true }); }, 50);
  }
  function stop() { clearInterval(countdown); countdown = 0; act?.count?.(0); }
  let before = () => {};
  async function awake(yes) { try { if (yes && !lock) lock = await navigator.wakeLock?.request('screen') ?? null; else if (!yes && lock) { lock.release(); lock = null; } } catch { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && clock.state === 'play') { lock = null; awake(true); } });
  // The name and the buttons on the lock screen of a phone
  function card() {
    const m = navigator.mediaSession; if (!m || !window.MediaMetadata) return; m.metadata = new MediaMetadata({ title: `${n}. ${title(n)[0]}`, artist: 'ApNamaCroSasS', album: lang === 'en' ? '100 English videos' : '100 Japanese videos', artwork: [{ src: new URL(picture(cover(n)), document.baseURI).href, sizes: '224x224', type: 'image/webp' }] });
    for (const [name, fn] of [['play', start], ['pause', pause], ['previoustrack', () => open(n - 1, { play: true })], ['nexttrack', () => open(n + 1, { play: true })], ['seekbackward', () => seek(clock.now - 5)], ['seekforward', () => seek(clock.now + 5)], ['seekto', e => seek(e.seekTime)]]) try { m.setActionHandler(name, fn); } catch { /* not every browser knows every button */ }
  }

  // ---------------------------------------------------------------- finger, mouse and keyboard
  stage.addEventListener('click', () => { if (countdown) { stop(); return; } toggle(); });
  range.addEventListener('input', () => { moving = true; seek(+range.value); }); range.addEventListener('change', () => { moving = false; });
  const hint = e => { const r = chaps.getBoundingClientRect(), t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * f.d; tip.hidden = false; tip.textContent = `${scenes[sceneAt(scenes, t)].label}, ${mmss(t)}`; const half = tip.offsetWidth / 2; tip.style.left = `${Math.max(half, Math.min(r.width - half, e.clientX - r.left))}px`; };
  range.addEventListener('pointermove', e => f && hint(e)); for (const x of ['pointerleave', 'pointerup', 'pointercancel']) range.addEventListener(x, () => { tip.hidden = true; });
  box.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !f) return; const k = e.key.toLowerCase(), button = e.target.closest('button');
    const go = { k: toggle, arrowleft: () => seek(clock.now - 5), arrowright: () => seek(clock.now + 5), f: fullscreen, r: () => seek(scenes[at].at), n: () => open(n + 1, { play: true }), p: () => open(n - 1, { play: true }), ...(button ? {} : { ' ': toggle }) }[k];
    if (go) { e.preventDefault(); go(); } if (k === 'escape' && box.classList.contains('fm-full')) fullscreen();
  });

  // Full screen; an iPhone cannot do that with a page, there the player fills the window instead
  const isFull = () => document.fullscreenElement === box || box.classList.contains('fm-full');
  async function fullscreen() {
    if (isFull()) { if (document.fullscreenElement) await document.exitFullscreen(); fill(false); return; }
    try { if (!box.requestFullscreen) throw 0; await box.requestFullscreen(); } catch { fill(true); }
  }
  function fill(yes) { box.classList.toggle('fm-full', yes); document.documentElement.classList.toggle('fm-lock', yes); sign(); }
  const sign = () => { const on = isFull(); fullKey.replaceChildren(icon(on ? 'small' : 'full')); const t = on ? 'Leave full screen' : 'Full screen'; fullKey.setAttribute('aria-label', t); fullKey.title = t; };
  document.addEventListener('fullscreenchange', sign);

  // One unit of size (--u) is a hundredth of the picture, so everything on the stage grows with it
  new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight, tall = w / h < 1.15; stage.dataset.form = tall ? 'tall' : 'wide'; stage.style.setProperty('--u', `${Math.min(w / 100, h / (tall ? 125 : 56.25))}px`); }).observe(stage);
  changed(v => { if (!f) return; if ('view' in v) { at = -1; draw(clock.now); } if ('auto' in v && state.auto === false) stop(); });
  addEventListener('pagehide', () => f && clock.now > 3 && keep(clock.now));

  return { open, pause, toggle, get number() { return n; }, get playing() { return clock.state === 'play' || clock.state === 'wait'; }, onChange: fn => watch.push(fn), beforePlay: fn => { before = fn; }, sentence(i) { const s = scenes.find(x => x.kind === 'sentence' && x.i === i); if (!s) return; seek(s.at); start(); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); tell(`Playing sentence ${i + 1}`); }, box };
}
