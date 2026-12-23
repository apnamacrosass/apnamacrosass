// Reads text aloud with the voices already on the visitor's device: no server, no key, no cost.
const LOCALE: Record<string, string> = { en: 'en-US', hi: 'hi-IN', ja: 'ja-JP', ar: 'ar-SA', fr: 'fr-FR', es: 'es-ES' };
const low = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-');
export const PAUSE = 'apnama-videos:pause';
let run = 0;

/** Some browsers fill the voice list a moment after the page asks for it. */
function voices(s: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const now = s.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise(done => { const end = () => done(s.getVoices()); s.addEventListener('voiceschanged', end, { once: true }); setTimeout(end, 800); });
}
export function stopSpeaking() { run++; if ('speechSynthesis' in window) speechSynthesis.cancel(); }

/** Resolves to 'done' when finished or stopped, and 'novoice' when the device cannot speak this language. */
export async function speak(text: string, lang: string): Promise<'done' | 'novoice'> {
  stopSpeaking();
  if (!('speechSynthesis' in window)) return 'novoice';
  const my = run, s = speechSynthesis, all = await voices(s);
  if (my !== run) return 'done';
  const want = LOCALE[lang].toLowerCase(), voice = all.find(v => low(v) === want) ?? all.find(v => low(v).startsWith(lang));
  if (all.length && !voice) return 'novoice';
  dispatchEvent(new Event(PAUSE)); // two voices at once cannot be understood
  // Sentence by sentence: Chrome goes silent in the middle of long texts.
  const parts = text.match(/[^.!?。！？।؟]+[.!?。！？।؟]*\s*/g) ?? [text];
  for (const part of parts) {
    if (my !== run) break;
    const ok = await new Promise<boolean>(done => {
      const u = new SpeechSynthesisUtterance(part.trim());
      u.lang = voice?.lang ?? LOCALE[lang]; if (voice) u.voice = voice;
      u.onend = () => done(true); u.onerror = e => done(e.error === 'canceled' || e.error === 'interrupted');
      s.speak(u);
    });
    if (!ok) return 'novoice';
  }
  return 'done';
}
