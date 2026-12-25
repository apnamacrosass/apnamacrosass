// Reads text aloud with the voice built into the visitor's device. One voice at a time.
// say(text, button, lang) toggles: pressing the same button again stops it.
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const LOCALE = { hi: 'hi-IN', bn: 'bn-IN', mr: 'mr-IN', gu: 'gu-IN', pa: 'pa-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN', ur: 'ur-PK', or: 'or-IN', es: 'es-ES', fr: 'fr-FR', ar: 'ar-SA', ja: 'ja-JP', de: 'de-DE' };
let current = null, run = 0;
// false only when the device has told us its voices and none speaks this language
export const hasVoice = lang => { const v = synth?.getVoices() ?? []; return !!synth && (!v.length || v.some(x => x.lang.toLowerCase().startsWith(lang))); };
const reset = () => { if (current) { current.textContent = current.dataset.l; current.setAttribute('aria-pressed', 'false'); current = null; } };
export const canSay = !!synth;
export function hush() { run++; synth?.cancel(); reset(); }
export function say(text, btn, lang = 'en') {
  const same = btn && btn === current; hush(); if (same) return;
  if (!synth) { if (btn) btn.textContent = 'No voice on this device'; return; }
  const my = run; if (btn) { current = btn; btn.dataset.l ||= btn.textContent; btn.textContent = '■ Stop voice'; btn.setAttribute('aria-pressed', 'true'); }
  const vs = synth.getVoices(), low = v => v.lang.toLowerCase().replace('_', '-'), want = lang === 'en' ? ['en-in', 'en-gb', 'en'] : [lang];
  const voice = want.map(w => vs.find(v => low(v).startsWith(w))).find(Boolean), parts = (text.match(/[^.!?।؟۔。？！]+[.!?।؟۔。？！]*/g) || [text]).map(s => s.trim()).filter(Boolean); let i = 0;
  const next = () => { if (my !== run) return; if (i >= parts.length) { reset(); return; } const u = new SpeechSynthesisUtterance(parts[i++]); if (voice) u.voice = voice; u.lang = voice?.lang ?? LOCALE[lang] ?? 'en-US'; u.rate = 0.97; u.onend = next; u.onerror = () => { if (my === run) reset(); }; synth.speak(u); }; next();
}
// One sentence for a playlist: resolves true when it was read to the end, false when it was stopped or the device has no voice for it.
export function speak(text, { lang = 'en', rate = 0.95 } = {}) {
  if (!synth || !hasVoice(lang)) return Promise.resolve(false);
  hush(); const my = run, low = v => v.lang.toLowerCase().replace('_', '-'), want = lang === 'en' ? ['en-in', 'en-gb', 'en'] : [lang], voice = want.map(w => synth.getVoices().find(v => low(v).startsWith(w))).find(Boolean);
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.lang = voice?.lang ?? LOCALE[lang] ?? 'en-US'; u.rate = rate;
    // some browsers never report the end: stop waiting after a generous time
    const late = setTimeout(() => done(my === run), 4000 + text.length * 260 / rate); u.onend = () => { clearTimeout(late); done(my === run); }; u.onerror = () => { clearTimeout(late); done(false); }; synth.speak(u);
  });
}
synth?.getVoices(); addEventListener('pagehide', () => synth?.cancel());
