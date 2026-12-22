// Reads text aloud with the voice built into the visitor's device. One voice at a time.
// say(text, button, lang) toggles: pressing the same button again stops it.
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let current = null, run = 0;
const reset = () => { if (current) { current.textContent = current.dataset.l; current.setAttribute('aria-pressed', 'false'); current = null; } };
export const canSay = !!synth;
export function hush() { run++; synth?.cancel(); reset(); }
export function say(text, btn, lang = 'en') {
  const same = btn && btn === current; hush(); if (same) return;
  if (!synth) { if (btn) btn.textContent = 'No voice on this device'; return; }
  const my = run; if (btn) { current = btn; btn.dataset.l ||= btn.textContent; btn.textContent = '■ Stop voice'; btn.setAttribute('aria-pressed', 'true'); }
  const vs = synth.getVoices(), low = v => v.lang.toLowerCase().replace('_', '-'), want = lang === 'hi' ? ['hi'] : ['en-in', 'en-gb', 'en'];
  const voice = want.map(w => vs.find(v => low(v).startsWith(w))).find(Boolean), parts = (text.match(/[^.!?।]+[.!?।]*/g) || [text]).map(s => s.trim()).filter(Boolean); let i = 0;
  const next = () => { if (my !== run) return; if (i >= parts.length) { reset(); return; } const u = new SpeechSynthesisUtterance(parts[i++]); if (voice) u.voice = voice; u.lang = voice?.lang ?? (lang === 'hi' ? 'hi-IN' : 'en-US'); u.rate = 0.97; u.onend = next; u.onerror = () => { if (my === run) reset(); }; synth.speak(u); }; next();
}
synth?.getVoices(); addEventListener('pagehide', () => synth?.cancel());
