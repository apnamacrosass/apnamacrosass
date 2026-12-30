// All sounds are made here, no recordings: a noise burst for a key, two bells, a ratchet for the return. It begins with the first key, which is a press, so phones allow it. The switch is remembered.
const KEPT = 'apnama-typewriter-sound'; let ctx = null, out = null, noise = null, on = true; try { on = localStorage.getItem(KEPT) !== 'off'; } catch { /* no storage: with sound */ }
function ready() {
  if (!on) return false; const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
  if (!ctx) { ctx = new A(); out = ctx.createGain(); out.gain.value = 0.5; const c = ctx.createDynamicsCompressor(); out.connect(c).connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state === 'suspended') ctx.resume(); return true;
}
const env = (g, t, top, fall) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(top, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + fall); };
function hiss(t, freq, q, top, fall, type = 'bandpass') { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, top, fall); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.8, fall + 0.05); }
function tone(t, freq, top, fall, type = 'sine') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; env(g, t, top, fall); o.connect(g).connect(out); o.start(t); o.stop(t + fall + 0.05); }
const soft = () => 0.85 + Math.random() * 0.3;
export const sound = {
  get on() { return on; }, set(v) { on = v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* only until the page closes */ } if (v) { ready(); this.key(); } },
  key() { if (!ready()) return; const t = ctx.currentTime, k = soft(); hiss(t, 2300 * k, 1.1, 0.5, 0.05); hiss(t + 0.004, 5200 * k, 0.8, 0.22, 0.022); tone(t, 150 * k, 0.32, 0.055); hiss(t + 0.052, 1500 * k, 1.4, 0.1, 0.035); },
  space() { if (!ready()) return; const t = ctx.currentTime; hiss(t, 900 * soft(), 1, 0.3, 0.05); tone(t, 105, 0.36, 0.07); },
  line() { if (!ready()) return; const t = ctx.currentTime; for (let i = 0; i < 9; i++) hiss(t + i * 0.024, 3100 + i * 90, 3, 0.13, 0.016); hiss(t, 700, 0.6, 0.12, 0.24); tone(t + 0.235, 92, 0.42, 0.1); hiss(t + 0.235, 1700, 1, 0.3, 0.05); },
  bell() { if (!ready()) return; const t = ctx.currentTime; [[2093, 0.17, 1.1], [4186, 0.06, 0.7], [5588, 0.035, 0.4]].forEach(([f, v, d]) => tone(t, f, v, d)); },
  ring() { if (!ready()) return; const t0 = ctx.currentTime; for (const from of [0, 0.5]) for (let i = 0; i < 9; i++) { const t = t0 + from + i * 0.042; tone(t, i % 2 ? 1318 : 1108, 0.12, 0.13); tone(t, i % 2 ? 3300 : 2770, 0.04, 0.07); } },
  paper() { if (!ready()) return; const t = ctx.currentTime; hiss(t, 3600, 0.5, 0.12, 0.3); hiss(t + 0.12, 5200, 0.6, 0.09, 0.22); },
  stamp() { if (!ready()) return; const t = ctx.currentTime; tone(t, 78, 0.8, 0.16); hiss(t, 420, 0.8, 0.5, 0.08); },
  lamp() { if (!ready()) return; const t = ctx.currentTime; hiss(t, 2800, 2, 0.34, 0.014); hiss(t + 0.07, 2100, 2, 0.22, 0.014); },
};
