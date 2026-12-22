// A different sound for every planet, made live in the browser. There is no sound in empty space: this is data turned into sound.
// Pitch: the time of one orbit, raised by whole octaves until we can hear it. (Sun: its real 5-minute vibration, raised the same way.)
// Wind noise: louder and brighter where the winds are faster. Pulse: faster where the day is shorter.
let ctx = null, out = null, nodes = [];
export function pitch(b) { let f = 1 / (b.id === 'sun' ? 300 : b.year * 86400); while (f < 90) f *= 2; return f; }
export function stopSound() { if (!out) return; const g = out, old = nodes; out = null; nodes = []; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => { old.forEach(n => { try { n.stop(); } catch { /* already stopped */ } }); g.disconnect(); }, 900); }
export function playSound(b) {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx ||= new A(); ctx.resume(); stopSound();
  const t = ctx.currentTime, f = pitch(b); out = ctx.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.32, t + 1.2); const lim = ctx.createDynamicsCompressor(); out.connect(lim); lim.connect(ctx.destination);
  const big = b.R > 20000, wave = b.id === 'sun' ? 'sawtooth' : big ? 'triangle' : 'sine', osc = (type, hz, vol, det = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz; o.detune.value = det; g.gain.value = vol; o.connect(g); g.connect(out); o.start(); nodes.push(o); return g; };
  const base = big ? f / 2 : f; osc(wave, base, 0.3); osc(wave, base, 0.22, 7); osc('sine', base * 1.5, big ? 0.16 : 0.08); osc('sine', base * (b.R < 7000 ? 4 : 2), 0.06, -5); if (b.ring) { osc('sine', base * 6, 0.05); osc('sine', base * 6.02, 0.05); }
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const nz = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain(); nz.buffer = buf; nz.loop = true; bp.type = 'bandpass'; bp.frequency.value = 180 + b.w * 1100; bp.Q.value = 0.8; ng.gain.value = b.w * 0.45; nz.connect(bp); bp.connect(ng); ng.connect(out); nz.start(); nodes.push(nz);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07 + b.w * 0.25; lg.gain.value = b.w * 420; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); nodes.push(lfo);
  const p = ctx.createOscillator(), pg = ctx.createGain(); p.frequency.value = Math.min(2.4, Math.max(0.12, 14 / Math.abs(b.day))); pg.gain.value = 0.09; p.connect(pg); pg.connect(out.gain); p.start(); nodes.push(p); return true;
}
