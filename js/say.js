// Reads text aloud on every phone and computer. Each sentence is spoken by the first of three voices that can do it:
//   1. our own recording (audio/say, made by tools/say), 2. the voice of the device, 3. a small English voice that comes with the site (js/voice).
// say(text, button, lang) toggles: the same button again stops it. speak(text, { lang, rate }) is one line for a playlist.
import { split, key } from './spoken.js';

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null, home = new URL('..', import.meta.url);
const LOCALE = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', mr: 'mr-IN', gu: 'gu-IN', pa: 'pa-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN', ur: 'ur-PK', or: 'or-IN', es: 'es-ES', fr: 'fr-FR', ar: 'ar-SA', ja: 'ja-JP', de: 'de-DE' };
const code = lang => String(lang).slice(0, 2).toLowerCase(), wait = ms => new Promise(ok => { setTimeout(ok, ms); });
let turn = 0, held = false, button = null;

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

// One sound element for everything, because phones let a page speak only through an element that a finger has started.
const audio = new Audio(); let playing = null, rest = 0, started = false; audio.preload = 'auto';
function sound({ src, from = 0, to = Infinity }, rate) {
  clearTimeout(rest); playing?.end('stop');
  return new Promise(done => {
    // The next sentence of the same file is already on its way: let it run on instead of jumping.
    const ahead = from - audio.currentTime, runs = audio.dataset.src === src && !audio.paused && ahead > -0.06 && ahead < 0.7, born = performance.now(); let timer = 0;
    const me = playing = { end(how) { if (playing !== me) return; playing = null; clearInterval(timer); if (how === 'end' && to < Infinity) rest = setTimeout(() => audio.pause(), 220); else audio.pause(); done(how); } };
    if (audio.dataset.src !== src) { audio.src = src; audio.dataset.src = src; }
    if (!runs) audio.currentTime = Math.max(0, from - 0.03);
    audio.playbackRate = audio.defaultPlaybackRate = rate; started = true;
    timer = setInterval(() => {
      const t = audio.currentTime; if (held) return; if (audio.ended || t >= to + 0.06) me.end('end'); else if (audio.error) me.end('lost');
      else if (audio.paused && performance.now() - born > 400) me.end('stop');                               // headphones pulled out, a phone call
      else if (audio.readyState > 1 && t < from - 0.5) audio.currentTime = from; else if (t <= from && performance.now() - born > 9000) me.end('lost');
    }, 25);
    audio.play().catch(e => { if (e.name !== 'AbortError') me.end(e.name === 'NotAllowedError' ? 'stop' : 'lost'); });
  }).then(how => { if (how === 'lost') delete audio.dataset.src; return how; });
}
function wav(samples, hz) {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2)), put = (i, s) => [...s].forEach((c, k) => v.setUint8(i + k, c.charCodeAt(0)));
  put(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true)); return URL.createObjectURL(new Blob([v], { type: 'audio/wav' }));
}
// Called inside the press: a moment of silence, so that the element may speak later, when a list or a voice had to be loaded first.
function touch() { if (started) return; started = true; audio.src = wav(new Float32Array(400), 8000); audio.dataset.src = 'touch'; audio.play().catch(() => { started = false; }); }

// ---------- 2. the voice of the device ----------
const mute = new Set(), keep = new Set(); let talking = null;                                                 // mute: languages in which this device stayed silent
const voices = () => synth?.getVoices() ?? [], low = v => v.lang.toLowerCase().replace('_', '-');
const pick = l => { for (const w of l === 'en' ? ['en-in', 'en-gb', 'en'] : [(LOCALE[l] ?? l).toLowerCase(), l]) { const v = voices().find(x => low(x).startsWith(w)); if (v) return v; } return null; };
async function device(text, l, rate, my) {
  if (!synth || mute.has(l)) return 'lost';
  if (!voices().length) await Promise.race([new Promise(ok => { synth.addEventListener?.('voiceschanged', ok, { once: true }); }), wait(700)]);
  if (my === turn && (synth.speaking || synth.pending)) { synth.cancel(); await wait(90); }                    // Chrome loses a sentence that comes right after a cancel
  if (my !== turn) return 'stop'; const voice = pick(l); if (!voice && voices().length) return 'lost';
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(text), born = performance.now(); let begun = false, left = 5000 + text.length * 260 / rate, timer = 0;
    const out = how => { clearInterval(timer); keep.delete(u); if (talking === out) talking = null; done(how); }; talking = out; keep.add(u);   // kept, or some browsers throw it away and never report the end
    if (voice) u.voice = voice; u.lang = voice?.lang ?? LOCALE[l] ?? l; u.rate = 0.97 * rate; u.onstart = u.onboundary = () => { begun = true; };
    u.onend = () => out(begun || performance.now() - born > 400 ? 'end' : 'lost'); u.onerror = e => out(['interrupted', 'canceled', 'not-allowed'].includes(e.error) ? 'stop' : 'lost');
    timer = setInterval(() => { if (held) return; left -= 250; if (!begun && performance.now() - born > (voice ? voice.localService ? 2500 : 6000 : 1500)) { mute.add(l); synth.cancel(); out('lost'); } else if (left < 0) out('end'); }, 250);
    synth.resume(); synth.speak(u);
  });
}

// ---------- 3. the small voice of the site ----------
async function small(text, rate, my) {
  if (!('WebAssembly' in window)) return 'lost';
  try {
    const { voice } = await import('./voice/small.js'), { sound: samples, rate: hz } = await voice(text); if (my !== turn) return 'stop';
    const src = wav(samples, hz); try { return await sound({ src }, rate); } finally { URL.revokeObjectURL(src); }
  } catch { return 'lost'; }
}

// ---------- one sentence after the other ----------
async function line(text, l, rate, my) {
  let piece = known(text, l); if (!piece && open) { await Promise.race([Promise.all(books.values()), wait(5000)]); if (my !== turn) return 'stop'; piece = known(text, l); }
  let how = piece ? await sound(piece, rate) : 'lost'; if (how === 'lost' && my === turn) how = await device(text, l, rate, my); if (how === 'lost' && my === turn && l === 'en') how = await small(text, rate, my);
  return my === turn ? how : 'stop';
}
const reset = () => { if (button) { button.textContent = button.dataset.l; button.setAttribute('aria-pressed', 'false'); button = null; } };
function stop() { turn++; held = false; playing?.end('stop'); if (talking) { synth.cancel(); talking('stop'); } reset(); }

export const canSay = true;                                                                                   // there is always a voice: in the worst case the small one
// false only when nothing can speak this language here
export const hasVoice = lang => { const l = code(lang), all = voices(); return l === 'en' || langs.has(l) || !!synth && !mute.has(l) && (!all.length || all.some(v => low(v).startsWith(l))); };
export function hush() { stop(); clearTimeout(rest); audio.pause(); }
export function hold(on) { held = on; if (playing) { if (on) audio.pause(); else audio.play().catch(() => playing?.end('stop')); } else if (talking) { if (on) synth.pause(); else synth.resume(); } }
export function say(text, btn, lang = 'en') {
  const same = btn && btn === button; hush(); if (same) return;
  const my = turn, l = code(lang), lines = split(text); if (!lines.length) return; if (!known(lines[0], l)) touch();
  if (btn) { button = btn; btn.dataset.l ||= btn.textContent; btn.textContent = '■ Stop voice'; btn.setAttribute('aria-pressed', 'true'); }
  (async () => {
    let how = 'end'; for (const s of lines) { how = await line(s, l, 1, my); if (how !== 'end') break; } if (my !== turn) return;
    reset(); if (btn && how === 'lost') { btn.textContent = 'No voice for this language here'; setTimeout(() => { if (button !== btn) btn.textContent = btn.dataset.l; }, 4000); }
  })();
}
// text: sentences, or a list of recorded pieces that make one. Resolves to 'end', 'stop' (another voice, or hush), or 'lost' (nothing could speak it).
export async function read(text, { lang = 'en', rate = 1 } = {}) {
  stop(); const my = turn, l = code(lang), lines = Array.isArray(text) ? text : split(text); if (!known(lines[0] ?? '', l)) touch();
  if (Array.isArray(text) && !open && !text.every(x => known(x, l))) lines.splice(0, lines.length, text.join(' '));
  for (const s of lines) { const how = await line(s, l, rate, my); if (how !== 'end') return how; } return my === turn ? 'end' : 'stop';
}
export const speak = async (text, how) => await read(text, how) === 'end';
voices(); addEventListener('pagehide', hush);
