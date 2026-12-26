// Reads the lessons aloud, one sentence after the other, with the voice of the device. Without an English voice the sentences
// light up at reading speed instead. ended() is called after the last line, step(-1 or 1) asks for another lesson.
import { el, still, store } from '../kit.js';
import { speak, hush, canSay, hasVoice } from '../say.js';
import { icon } from './icons.js';
const KEY = 'apnama-skills-speed', WORDS = 2.6; // words in one second at normal speed

export function player({ step, ended }) {
  let lines = [], i = 0, on = false, turn = 0, speed = store.get(KEY, 1), awake = null, follow = true, seconds = [];
  const voice = () => canSay && hasVoice('en'), wait = s => new Promise(ok => { setTimeout(ok, s * 1000, true); });
  const play = el('button.pri.sk-pl', { type: 'button', 'aria-label': 'Play', onclick: () => on ? stop() : start() }, icon('play'));
  const title = el('p.sk-now'), left = el('span.sk-left-time'), place = el('input', { type: 'range', min: '1', max: '1', value: '1', 'aria-label': 'Place in the lesson', oninput: () => { i = place.value - 1; if (on) run(); else { light(true); paint(); } } });
  const rate = el('select', { 'aria-label': 'Reading speed', onchange: () => { speed = Number(rate.value); store.set(KEY, speed); if (on) run(); else paint(); } }, [[0.75, 'Slow'], [1, 'Normal'], [1.25, 'Faster'], [1.5, 'Fast']].map(([v, name]) => el('option', { value: String(v), selected: v === speed }, name)));
  const node = el('div.sk-player', { role: 'group', 'aria-label': 'Player' }, el('div.sk-mid', null, title, place), el('div.sk-keys', null, el('button', { type: 'button', 'aria-label': 'Lesson before', onclick: () => step(-1) }, icon('back')), play, el('button', { type: 'button', 'aria-label': 'Next lesson', onclick: () => step(1) }, icon('next')), left, rate));

  function light(show) { lines.forEach((l, k) => l.node.classList.toggle('now', show && k === i)); }
  function paint() {
    play.setAttribute('aria-label', on ? 'Pause' : 'Play'); play.replaceChildren(icon(on ? 'pause' : 'play')); node.classList.toggle('on', on);
    place.value = i + 1; place.setAttribute('aria-valuetext', `Line ${i + 1} of ${lines.length}`); place.style.setProperty('--at', `${lines.length > 1 ? i / (lines.length - 1) * 100 : 0}%`);
    const rest = seconds.slice(i).reduce((a, s) => a + s, 0) / speed; left.textContent = rest > 50 ? `${Math.round(rest / 60)} min left` : 'under 1 min';
  }
  // The page follows the voice until the visitor scrolls away; it follows again when the spoken line is on the screen.
  function keepInView(target) {
    const r = target.getBoundingClientRect(), seen = r.top > 80 && r.bottom < innerHeight - node.offsetHeight - 12; if (seen) follow = true; else if (follow) target.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  }
  for (const move of ['wheel', 'touchmove']) addEventListener(move, () => { follow = false; }, { passive: true });
  async function sleepless(yes) { try { if (yes && !awake) awake = await navigator.wakeLock?.request('screen'); else if (!yes) { awake?.release(); awake = null; } } catch { awake = null; /* low battery or not allowed: the voice works anyway */ } }

  async function run() {
    const my = ++turn; on = true; sleepless(true);
    while (i < lines.length) {
      light(true); paint(); keepInView(lines[i].node); const { text } = lines[i];
      const ok = voice() ? await speak(text, { rate: 0.95 * speed }) : await wait(seconds[i] / speed);
      if (my !== turn) return; if (!ok) { stop(); return; } i++;
    }
    i = Math.max(0, lines.length - 1); light(false); ended();
  }
  function start() { follow = true; if (!voice()) title.textContent = 'This device has no English voice. The lines light up at reading speed.'; if (i >= lines.length - 1) i = 0; run(); }
  function stop() { if (!on) return; turn++; on = false; hush(); sleepless(false); paint(); }
  function load(list, name) { turn++; if (on) hush(); on = false; lines = list; seconds = list.map(l => l.text.split(/\s+/).length / WORDS + 0.35); i = 0; title.textContent = name; place.max = lines.length; paint(); }
  return { node, load, start, stop, get on() { return on; }, say: text => { title.textContent = text; } };
}
