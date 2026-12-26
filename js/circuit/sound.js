// The buzzers. The sound begins only after a press on Start and ends at once with Stop.
export class Sound {
  constructor() { this.on = true; this.voices = new Map(); }
  wake() { if (!this.on) return; try { this.air ??= new AudioContext(); if (this.air.state === 'suspended') this.air.resume(); } catch { this.on = false; } }
  // list = [[name, { hz, loud } or null]]
  play(list) {
    if (!this.air) return; const now = this.air.currentTime, seen = new Set();
    for (const [id, s] of list) {
      if (!s || !this.on) continue; seen.add(id); let v = this.voices.get(id); const hz = Math.min(12000, Math.max(20, s.hz));
      if (!v) { const wave = this.air.createOscillator(), soft = this.air.createBiquadFilter(), loud = this.air.createGain(); wave.type = 'square'; soft.type = 'lowpass'; soft.frequency.value = 3200; loud.gain.value = 0; wave.connect(soft).connect(loud).connect(this.air.destination); wave.frequency.value = hz; wave.start(); this.voices.set(id, v = { wave, loud, hz: 0 }); }
      if (Math.abs(v.hz - hz) > hz * 0.002) { v.hz = hz; v.wave.frequency.setTargetAtTime(hz, now, 0.004); } v.loud.gain.setTargetAtTime(0.07 * s.loud, now, 0.006);
    }
    for (const [id, v] of this.voices) if (!seen.has(id)) { v.loud.gain.setTargetAtTime(0, now, 0.008); v.wave.stop(now + 0.08); this.voices.delete(id); }
  }
  quiet() { this.play([]); }
}
