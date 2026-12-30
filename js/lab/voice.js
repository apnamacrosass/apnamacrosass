// The voice of the 3D lab, sentence by sentence with subtitles, on top of js/say.js; and dictation through the page platform.
import { speak, hush, hold, book } from '../say.js';
import { split } from '../spoken.js';
book('lab', 'en', 'hi');
export function createVoice({ subEl, statusEl, onEnd }) {
  let queue = [], at = 0, run = 0, last = '', lang = 'en', rate = 1, state = 'idle';
  const set = s => { state = s; if (statusEl) statusEl.textContent = { speaking: 'Speaking', paused: 'Paused' }[s] ?? ''; };
  // When nothing can speak a sentence here, its subtitle stays as long as one needs to read it.
  const read = async (text, my) => { for (let left = Math.max(1800, text.length * 70 / rate); left > 0 && my === run; left -= 100) { await new Promise(ok => { setTimeout(ok, 100); }); if (state === 'paused') left += 100; } };
  async function go() {
    const my = ++run; set('speaking');
    for (; at < queue.length; at++) { subEl.textContent = queue[at]; if (!await speak(queue[at], { lang, rate }) && my === run) await read(queue[at], my); if (my !== run) return; }
    set('idle'); onEnd?.();
  }
  return {
    get state() { return state; },
    speak(text, l = 'en') { last = text; lang = l; queue = split(text); at = 0; go(); },
    pause() { if (state === 'speaking') { set('paused'); hold(true); } },
    resume() { if (state === 'paused') { set('speaking'); hold(false); } },
    stop(silent) { run++; set('idle'); hush(); if (!silent) subEl.textContent = ''; },
    replay() { if (last) this.speak(last, lang); },
    setRate(r) { rate = r; }, setLang(l) { lang = l; },
  };
}

// Voice input: uses the platform dictation capability when the page is opened on claude.ai.
// The page frame blocks the browser microphone directly, so there is no other path.
export async function getDictation() {
  try { return window.claude && window.claude.use ? await window.claude.use('dictation') : null; } catch (e) { return null; }
}
