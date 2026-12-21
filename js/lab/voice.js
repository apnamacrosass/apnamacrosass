// Narration with the Web Speech API, sentence-by-sentence subtitles, and dictation through the page platform.
export function createVoice({ subEl, statusEl, onEnd }) {
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let voices = [], queue = [], idx = 0, lastText = '', lastLang = 'en', rate = 1, state = 'idle', timer = null;
  const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
  if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }
  const pick = lang => voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang === 'hi' ? 'hi' : 'en-in'))
    || voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang === 'hi' ? 'hi' : 'en'));
  const setState = st => { state = st; statusEl && (statusEl.textContent = st === 'speaking' ? 'Speaking' : st === 'paused' ? 'Paused' : ''); };
  const split = t => (t.match(/[^.!?\u0964]+[.!?\u0964]?/g) || [t]).map(x => x.trim()).filter(Boolean);

  function next() {
    clearTimeout(timer);
    if (idx >= queue.length) { setState('idle'); onEnd && onEnd(); return; }
    const sentence = queue[idx];
    subEl.textContent = sentence;
    const voice = pick(lastLang);
    if (!synth || (lastLang === 'hi' && !voice)) {
      // No voice for this language on this device: show timed subtitles only.
      timer = setTimeout(() => { if (state === 'speaking') { idx++; next(); } }, Math.max(1800, sentence.length * 70 / rate));
      return;
    }
    const u = new SpeechSynthesisUtterance(sentence);
    u.voice = voice || null; u.lang = voice ? voice.lang : (lastLang === 'hi' ? 'hi-IN' : 'en-US'); u.rate = rate;
    u.onend = () => { if (state === 'speaking') { idx++; next(); } };
    u.onerror = () => { if (state === 'speaking') { idx++; next(); } };
    synth.speak(u);
  }
  return {
    get state() { return state; },
    get hasHindi() { return !!pick('hi'); },
    get supported() { return !!synth; },
    speak(text, lang = 'en') {
      this.stop(true);
      lastText = text; lastLang = lang; queue = split(text); idx = 0;
      setState('speaking'); next();
    },
    pause() {
      if (state !== 'speaking') return;
      setState('paused'); clearTimeout(timer);
      synth && synth.pause();
    },
    resume() {
      if (state !== 'paused') return;
      setState('speaking');
      if (synth && synth.paused) synth.resume(); else next();
    },
    stop(silent) {
      clearTimeout(timer); setState('idle');
      if (synth) synth.cancel();
      if (!silent) subEl.textContent = '';
    },
    replay() { if (lastText) this.speak(lastText, lastLang); },
    setRate(r) { rate = r; },
    setLang(l) { lastLang = l; }
  };
}

// Voice input: uses the platform dictation capability when the page is opened on claude.ai.
// The page frame blocks the browser microphone directly, so there is no other path.
export async function getDictation() {
  try { return window.claude && window.claude.use ? await window.claude.use('dictation') : null; } catch (e) { return null; }
}
