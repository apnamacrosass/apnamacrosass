// The playlist: reads lesson after lesson by itself. Each sentence, its meaning, and the sentence again.
import { el } from '../kit.js';
import { hush } from '../say.js';
import { lesson, title, count } from './data.js';
import { state, set } from './state.js';
import { sentence, meaning, voice, meaningVoice } from './text.js';
import { can, warn, quiet, silent, read, beforeListen, LEARN, MEANING, NAME } from './voice.js';
import { icon } from './icons.js';
const SPEEDS = [0.75, 1, 1.25], wait = ms => new Promise(r => setTimeout(r, ms));

export function makePlayer() {
  let n = 1, i = 0, rows = [], run = 0, on = false, lock = null; const watch = [];
  const name = el('a.lg-plname', { href: '#playlist' }), say = el('p.lg-plsay'), means = el('p.lg-plmean'), info = el('p.lg-plinfo', { hidden: true });
  const toggle = el('button.pri', { type: 'button', onclick: () => on ? pause() : go() }), speed = el('button', { type: 'button', onclick: () => { set({ speed: SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % 3] ?? 1 }); look(); if (on) go(); } });
  const key = (symbol, label, act) => el('button', { type: 'button', 'aria-label': label, title: label, onclick: act }, icon(symbol));
  const node = document.body.appendChild(el('section.lg-player', { hidden: true, 'aria-label': 'Playlist' }, el('div.wrap', null, el('div.lg-pltext', null, name, say, means, info),
    el('div.lg-plkeys', null, key('back', 'Previous sentence', () => move(-1)), toggle, key('skip', 'Next sentence', () => move(1)), speed, el('button', { type: 'button', onclick: () => { n = Math.min(count(), n + 1); i = 0; on ? go() : show(); } }, 'Next lesson')), key('close', 'Close the playlist', close))));

  function look() {
    toggle.replaceChildren(icon(on ? 'pause' : 'play'), on ? 'Pause' : 'Play'); speed.replaceChildren(el('span.lg-word', null, 'Speed '), `${state.speed}×`); speed.setAttribute('aria-label', `Speed ${state.speed}`);
    const missing = !can(LEARN) ? LEARN : !can(MEANING) ? MEANING : ''; info.hidden = !missing;
    if (missing) info.replaceChildren(missing === LEARN ? `No ${NAME[LEARN]} voice on this device, so the sentences are only shown. ` : `No ${NAME[MEANING]} voice on this device, so the meaning is only shown. `, el('a', { href: '#voices' }, 'How to add one'));
    watch.forEach(fn => fn(on ? n : 0));
  }
  async function show() {
    const l = await lesson(n); rows = l.s; name.href = `#lesson-${n}`; name.textContent = `Lesson ${n}, sentence ${i + 1} of ${rows.length}: ${title(n)[0]}`;
    say.replaceChildren(sentence(rows[i])); means.replaceChildren(meaning(rows[i])); set({ heard: n });
  }
  // Without a voice the text stays long enough to be read
  async function aloud(text, code, mine) {
    const heard = can(code) && await read(text, code, 0.92 * state.speed); if (heard || !mine()) return;
    if (can(code) && silent()) { hush(); look(); } await wait(900 + text.length * 45);
  }
  async function go() {
    const me = ++run, mine = () => me === run; on = true; quiet(); hush(); node.hidden = false; document.body.classList.add('lg-playing'); look(); awake(true);
    try {
      while (mine()) {
        await show(); if (!mine()) return; const row = rows[i];
        for (const [text, code, rest] of [[voice(row), LEARN, 350], [meaningVoice(row), MEANING, 350], [voice(row), LEARN, 800]]) { await aloud(text, code, mine); if (!mine()) return; await wait(rest); if (!mine()) return; }
        if (!step(1)) { pause(); info.hidden = false; info.textContent = 'That was the last lesson.'; return; }
      }
    } catch { pause(); info.hidden = false; info.textContent = 'This lesson could not be loaded. Check your connection, then press Play.'; }
  }
  function step(d) { i += d; if (i >= rows.length) { if (n >= count()) { i = rows.length - 1; return false; } n++; i = 0; } if (i < 0) { if (n > 1) { n--; i = 7; } else i = 0; } return true; }
  function move(d) { step(d); on ? go() : show(); }
  function pause() { run++; if (on) hush(); on = false; awake(false); look(); }
  function close() { pause(); node.hidden = true; document.body.classList.remove('lg-playing'); }
  async function awake(yes) { try { if (yes && !lock) lock = await navigator.wakeLock?.request('screen'); if (!yes) { lock?.release(); lock = null; } } catch { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on) { lock = null; awake(true); } });
  beforeListen(() => { if (on) pause(); });
  return { play(from) { n = from ?? Math.min(state.heard ?? 1, count()); i = 0; if (!can(LEARN)) warn(LEARN); go(); }, onChange: fn => watch.push(fn), pause };
}
