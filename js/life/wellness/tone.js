// The two quiet sounds of the page, made in the browser and only after a click: a tone that rises and falls with the breath, and a soft bell for the timer.
let ctx;
function audio() { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx ??= new A(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
const LOW = 174.6, HIGH = 261.6, HUSH = 0.0001;
// How each part of a breath sounds: pitch and loudness at its beginning and at its end
const PART = { in: [LOW, HIGH, .012, .05], full: [HIGH, HIGH, .05, .026], out: [HIGH, LOW, .05, .008], empty: [LOW, LOW, HUSH, HUSH] };
// list: [{ kind, a, b }] in seconds from now; what already lies behind may be negative. Returns { stop } or null without sound in this browser.
export function follow(list) {
  const c = audio(); if (!c) return null; const now = c.currentTime + .03, out = c.createGain(), loud = c.createGain(), pair = [1, .5].map((x, i) => { const o = c.createOscillator(), g = c.createGain(); g.gain.value = i ? .55 : 1; o.connect(g).connect(loud); return { o, x }; });
  out.gain.setValueAtTime(HUSH, now); out.gain.linearRampToValueAtTime(1, now + .25); loud.gain.setValueAtTime(HUSH, now); loud.connect(out).connect(c.destination);
  for (const { kind, a, b } of list) {
    const from = Math.max(now, now + a), to = now + b; if (to <= now) continue; const [f0, f1, g0, g1] = PART[kind], x = (from - now - a) / (b - a), mix = (p, q) => p + (q - p) * x;
    for (const p of pair) { p.o.frequency.setValueAtTime(mix(f0, f1) * p.x, from); p.o.frequency.linearRampToValueAtTime(f1 * p.x, to); }
    loud.gain.setValueAtTime(mix(g0, g1), from); loud.gain.linearRampToValueAtTime(g1, to);
  }
  const end = now + (list.at(-1)?.b ?? 0); for (const p of pair) { p.o.start(now); p.o.stop(end + .6); } out.gain.setValueAtTime(1, end); out.gain.linearRampToValueAtTime(HUSH, end + .5);
  return { stop() { const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(HUSH, out.gain.value), t); out.gain.linearRampToValueAtTime(HUSH, t + .2); for (const p of pair) { try { p.o.stop(t + .25); } catch { /* it has already ended */ } } } };
}
// Two soft strokes: upwards when work begins, downwards when the break begins
export function bell(up) {
  const c = audio(); if (!c) return; const at = c.currentTime + .03;
  (up ? [392, 523.3] : [523.3, 392]).forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = at + i * .42; o.frequency.value = f; g.gain.setValueAtTime(HUSH, t); g.gain.exponentialRampToValueAtTime(.09, t + .02); g.gain.exponentialRampToValueAtTime(HUSH, t + 1.5); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.6); });
}
export const ready = () => { audio(); }; // called at the click on "Start", so that the bell may sound later
