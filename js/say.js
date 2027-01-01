// Reads text aloud on every phone and computer. Each sentence is spoken by the first of three voices that can do it:
//   1. our own recording (audio/say, made by tools/say), 2. the voice of the device, 3. a small English voice that comes with the site (js/voice).
// say(text, button, lang) toggles: the same button again stops it. speak(text, { lang, rate }) is one line for a playlist.
// voice() tells who is speaking at this moment, so that a page can show it: 'recording', 'device', 'site', 'loading' or ''.
import { split, key } from './spoken.js';
import { clip, recording, stream, place, play, pause, quiet, state, touch, wav } from './clip.js';
export { touch, place };

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null, home = new URL('..', import.meta.url);
const LOCALE = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', mr: 'mr-IN', gu: 'gu-IN', pa: 'pa-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN', ur: 'ur-PK', or: 'or-IN', es: 'es-ES', fr: 'fr-FR', ar: 'ar-SA', ja: 'ja-JP', de: 'de-DE' };
const code = lang => String(lang).slice(0, 2).toLowerCase(), wait = ms => new Promise(ok => { setTimeout(ok, ms); });
let turn = 0, held = false, button = null, by = '';

// ---------- 1. our recordings ----------
const at = new Map(), books = new Map(), langs = new Set(); let open = 0;
// A page names the recordings it may need. Only a small list is loaded; the sound comes when somebody listens.
export function book(name, ...speaks) {
  for (const l of speaks.length ? speaks : ['en']) langs.add(l);
  if (!books.has(name)) {
    open++;
    books.set(name, fetch(new URL(`data/say/${name}.json`, home), { priority: 'low' }).then(r => r.ok ? r.json() : Promise.reject(new Error(r.status))).then(d => d.f.forEach((list, n) => {
      const src = new URL(`audio/say/${name}-${n + 1}.mp3?v=${d.v[n]}`, home).href; for (let i = 0; i < list.length; i += 3) at.set(list[i], { src, from: list[i + 1], to: list[i + 2] });
    })).catch(() => { books.delete(name); }).finally(() => { open--; }));
  }
  return books.get(name);
}
const known = (text, l) => at.get(key(text, l));
// A single sentence with its recording { src, from, to }, where no list is needed.
export const learn = (text, l, piece) => { langs.add(l); at.set(key(text, l), piece); };

// ---------- 2. the voice of the device ----------
const mute = new Set(), keep = new Set(); let talking = null;                                                 // mute: languages in which this device stayed silent
const voices = () => synth?.getVoices() ?? [], low = v => v.lang.toLowerCase().replace('_', '-');
const pick = l => { for (const w of l === 'en' ? ['en-in', 'en-gb', 'en'] : [(LOCALE[l] ?? l).toLowerCase(), l]) { const v = voices().find(x => low(x).startsWith(w)); if (v) return v; } return null; };
// Some phones report that they speak and yet stay silent. No page can notice that, so the visitor can switch to the voice of the site (js/hear).
const CHOICE = 'apnama-voice-site'; let site = false; try { site = localStorage.getItem(CHOICE) === '1'; } catch { /* no storage: the phone's voice stays */ }
export const siteVoice = on => { if (on !== undefined) { site = on; try { if (on) localStorage.setItem(CHOICE, '1'); else localStorage.removeItem(CHOICE); } catch { /* only until the page closes */ } } return site; };
async function device(text, l, rate, my) {
  if (!synth || mute.has(l) || (site && l === 'en')) return 'lost';
  if (!voices().length) await Promise.race([new Promise(ok => { synth.addEventListener?.('voiceschanged', ok, { once: true }); }), wait(700)]);
  if (my === turn && (synth.speaking || synth.pending)) { synth.cancel(); await wait(90); }                    // Chrome loses a sentence that comes right after a cancel
  if (my !== turn) return 'stop'; const voice = pick(l); if (!voice && voices().length) return 'lost';
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(text), born = performance.now(); let begun = false, left = 5000 + text.length * 260 / rate, timer = 0;
    const out = how => { clearInterval(timer); keep.delete(u); if (talking === out) talking = null; done(how); }; talking = out; keep.add(u);   // kept, or some browsers throw it away and never report the end
    if (voice) u.voice = voice; u.lang = voice?.lang ?? LOCALE[l] ?? l; u.rate = 0.97 * rate; u.onstart = u.onboundary = () => { begun = true; by = 'device'; };
    u.onend = () => out(begun || performance.now() - born > 400 ? 'end' : 'lost'); u.onerror = e => out(e.error === 'not-allowed' ? 'blocked' : ['interrupted', 'canceled'].includes(e.error) ? 'stop' : 'lost');
    timer = setInterval(() => { if (held) return; left -= 250; if (!begun && performance.now() - born > (voice ? voice.localService ? 2500 : 6000 : 1500)) { mute.add(l); synth.cancel(); out('lost'); } else if (left < 0) out('end'); }, 250);
    synth.resume(); synth.speak(u);
  });
}

// ---------- 3. the small voice of the site ----------
async function small(text, rate, my) {
  if (!('WebAssembly' in window)) return 'lost';
  try {
    const { voice } = await import('./voice/small.js'), { sound: samples, rate: hz } = await voice(text); if (my !== turn) return 'stop';
    await free(my); if (my !== turn) return 'stop'; by = 'site'; return await play(wav(samples, hz), rate);
  } catch { return 'lost'; }
}

// ---------- one sentence after the other ----------
let later = 0;                                                                                               // a slow or missing connection: for twenty seconds the other voices speak at once
const free = async my => { while (held && my === turn) await wait(100); };                                   // Pause was pressed while the voice was still loading
const other = l => !!synth && !mute.has(l) && !(site && l === 'en') && !!pick(l);                             // can this device say it at once? If not, a slow recording is still the best voice there is
async function recorded(piece, l, rate, my) {
  if (!piece || performance.now() < later) return 'lost';
  let sound; try { sound = await recording(piece, other(l) ? 8000 : 30000); } catch { if (other(l)) later = performance.now() + 20000; return 'lost'; }
  await free(my); if (my !== turn) return 'stop'; by = 'recording'; return play(sound, rate);
}
async function line(text, l, rate, my) {
  by = 'loading'; let piece = known(text, l); if (!piece && open) { await Promise.race([Promise.all(books.values()), wait(other(l) ? 5000 : 20000)]); if (my !== turn) return 'stop'; piece = known(text, l); }
  let how = await recorded(piece, l, rate, my); if (how === 'lost' && my === turn) { by = 'loading'; await free(my); how = await device(text, l, rate, my); } if (how === 'lost' && my === turn && l === 'en') { by = 'loading'; how = await small(text, rate, my); }
  return my === turn ? how : 'stop';
}
const reset = () => { if (button) { button.textContent = button.dataset.l; button.setAttribute('aria-pressed', 'false'); button = null; } };
function stop(going) { turn++; held = false; by = ''; if (!going) quiet(); if (talking) { const end = talking; synth.cancel(); end('stop'); } reset(); }

export const canSay = true;                                                                                   // there is always a voice: in the worst case the small one
// false only when nothing can speak this language here
export const hasVoice = lang => { const l = code(lang), all = voices(); return l === 'en' || langs.has(l) || !!synth && !mute.has(l) && (!all.length || all.some(v => low(v).startsWith(l))); };
export const voice = () => { const s = state(); return s ? s === 'waiting' ? 'loading' : by : talking || by === 'loading' ? by : ''; };
export function hush() { stop(); }
export function hold(on) { held = on; if (!pause(on) && talking) { if (on) synth.pause(); else synth.resume(); } }
export function say(text, btn, lang = 'en') {
  const same = btn && btn === button; hush(); if (same) return;
  const my = turn, l = code(lang), lines = split(text); if (!lines.length) return; touch();
  if (btn) { button = btn; btn.dataset.l ||= btn.textContent; btn.textContent = '■ Stop voice'; btn.setAttribute('aria-pressed', 'true'); }
  (async () => {
    let how = 'end'; for (const s of lines) { how = await line(s, l, 1, my); if (how !== 'end') break; } if (my !== turn) return;
    by = ''; reset(); if (btn && (how === 'lost' || how === 'blocked')) { btn.textContent = how === 'lost' ? 'No voice for this language here' : 'Press once more for the voice'; setTimeout(() => { if (button !== btn) btn.textContent = btn.dataset.l; }, 4000); }
  })();
}
// text: sentences, or a list of recorded pieces that make one. Resolves to 'end', 'stop' (another voice, or hush), 'blocked' (the browser wants a press first) or 'lost' (nothing could speak it).
export async function read(text, { lang = 'en', rate = 1 } = {}) {
  stop(); const my = turn, l = code(lang), lines = Array.isArray(text) ? text : split(text); touch();
  if (Array.isArray(text) && !open && !text.every(x => known(x, l))) lines.splice(0, lines.length, text.join(' '));
  for (const s of lines) { const how = await line(s, l, rate, my); if (how !== 'end') { if (my === turn) by = ''; return how; } } if (my !== turn) return 'stop'; by = ''; return 'end';
}
// One whole sound file: the first words of a page, or a number of the sound test. going: the press has started it already.
export async function whole(src, going, from) { stop(going); const my = turn; by = 'recording'; const how = await stream(src, { going, from }); if (my !== turn) return 'stop'; by = ''; return how; }
// The next sentence is on its way while this one is heard.
export const soon = (text, lang = 'en') => { const piece = known(text, code(lang)); if (piece) clip(piece).catch(() => { /* asked for again when it is its turn */ }); };
export const speak = async (text, how) => await read(text, how) === 'end';
voices(); addEventListener('pagehide', hush);
