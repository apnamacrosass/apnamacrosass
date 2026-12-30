// The sound is the clock of the film: what is on the stage is always worked out from its position.
// One sound element serves all films, because phones let a film start by itself only on an element that was started by a finger before.
export function makeClock({ time, change }) {
  const a = new Audio(); let now = 0, state = 'rest', frame = 0, goal = 0; a.preload = 'none';
  const set = s => { if (s === state) return; state = s; change(s); };
  const loop = () => { frame = 0; if (state !== 'play') return; now = a.currentTime; time(now); frame = requestAnimationFrame(loop); };
  // The place to begin is chosen only when the file is known. Safari stays silent for ever when it is told earlier.
  a.addEventListener('loadedmetadata', () => { if (goal > 0.05) a.currentTime = goal; });
  a.addEventListener('playing', () => { if (Math.abs(a.currentTime - goal) > 0.6 && goal > 0.6 && a.currentTime < 0.3) a.currentTime = goal; goal = 0; set('play'); frame ||= requestAnimationFrame(loop); });
  a.addEventListener('waiting', () => state === 'play' && set('wait'));
  a.addEventListener('pause', () => { if (!a.ended && state !== 'fail') set('rest'); });
  a.addEventListener('timeupdate', () => { if (state === 'play' && document.hidden) time(now = a.currentTime); });   // no frames are drawn in a hidden tab
  a.addEventListener('ended', () => set('end'));
  a.addEventListener('error', () => { if (a.getAttribute('src')) set('fail'); });
  return {
    get now() { return now; }, get state() { return state; },
    load(src, at = 0) { a.pause(); a.src = src; now = goal = at; state = 'rest'; change(state); time(now); },
    async play(speed) {
      if (state === 'fail') { goal = now; a.load(); }
      if (state === 'end') { now = 0; a.currentTime = 0; }
      set('wait'); a.playbackRate = a.defaultPlaybackRate = speed;
      try { await a.play(); } catch (e) { if (e.name === 'NotAllowedError') set('rest'); else if (e.name !== 'AbortError') set('fail'); }
    },
    pause() { a.pause(); if (state === 'wait') set('rest'); },
    seek(t) { now = t; if (a.readyState) a.currentTime = t; else goal = t; if (state === 'end') set('rest'); time(t); },
    speed(x) { a.playbackRate = a.defaultPlaybackRate = x; },
  };
}
