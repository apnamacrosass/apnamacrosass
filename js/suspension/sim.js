// One wheel with its share of the truck: two masses, the spring and the dampers between them, the tyre as a second
// spring. SI units. x is the way of the wheel towards the body: 0 at rest height, positive when pressed in.
import { LIFT, link, UNIT } from './link.js';
import { path, ROADS } from './road.js';

export const G = 9.81, BODY = 350, WHEEL = 80;                // kg: body on one wheel; wheel, tyre and half the axle
export const TRAVEL = LIFT * UNIT;                            // metres for travel 1 of the 3D model
export const START = { spring: 65, press: 3600, back: 7600, load: 0, air: 2, speed: 25, road: 'bump' };
const STOP = 0.18;                                            // the bump stop touches here, the straps hold at −TRAVEL

// Length of the coil-over and its lever (how much shorter it gets for each metre of the wheel), from the real linkage
const N = 260, SPAN = 0.325, LEN = Float64Array.from({ length: N + 1 }, (_, i) => link((i / N * 2 - 1) * SPAN / TRAVEL).coil * UNIT);
function lever(x) { const p = Math.max(1, Math.min(N - 1.001, (x / SPAN + 1) / 2 * N)), i = Math.floor(p), t = p - i, d = 2 * SPAN / N; const a = (LEN[i - 1] - LEN[i + 1]) / (2 * d), b = (LEN[i] - LEN[Math.min(N, i + 2)]) / (2 * d); return [LEN[i] + (LEN[i + 1] - LEN[i]) * t, a + (b - a) * t]; }
export const LEVER = lever(0)[1];
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// All forces of the suspension at one moment, measured at the wheel; v: speed of pressing in
export function push(set, x, v) {
  const [len, i] = lever(x), k = set.spring * 1000, free = lever(0)[0] + BODY * G / (LEVER * k);     // the collar is turned until the empty truck stands level
  const spring = Math.max(0, k * (free - len)) * i, s = v * i, ends = 1 + 1.2 * ease((Math.abs(x) - 0.1) / 0.12); // the bypass tubes are closed near the ends
  const damper = s * i * (s > 0 ? set.press * (x > 0 ? ends : 1) : set.back * (x < 0 ? ends : 1)), over = Math.max(0, x - STOP), under = Math.min(0, x + TRAVEL);
  return { spring, damper, stop: 1.2e5 * over + 2e6 * over * over + 4e5 * under, touch: over > 0 };
}
export const tyreRate = air => (60 + 100 * air) * 1000;       // N/m: this model lets the tyre get stiffer in a straight line with its pressure
const TYREDAMP = 400;

// Numbers of the simple formulas, for the page
export function figures(set) {
  const mass = BODY + set.load, wheelRate = set.spring * 1000 * LEVER ** 2, c = (set.press + set.back) / 2 * LEVER ** 2, tyre = tyreRate(set.air);
  const zeta = c / (2 * Math.sqrt(wheelRate * mass)), f = Math.sqrt(wheelRate / mass) / (2 * Math.PI), hop = Math.sqrt((wheelRate + tyre) / WHEEL) / (2 * Math.PI);
  return { mass, wheelRate, c, zeta, f, hop, tyre, left: zeta < 1 ? Math.exp(-2 * Math.PI * zeta / Math.sqrt(1 - zeta * zeta)) : 0, sink: rest(set).x };
}
// Where the truck stands still
export function rest(set) {
  const mass = BODY + set.load, need = mass * G; let a = -TRAVEL, b = SPAN; for (let n = 0; n < 60; n++) { const m = (a + b) / 2, p = push(set, m, 0); if (p.spring + p.stop < need) a = m; else b = m; }
  const x = (a + b) / 2, wheel = -(mass + WHEEL) * G / tyreRate(set.air); return { x, wheel, body: wheel - x };
}

// Classic Runge–Kutta step of fourth order for y' = f(t, y)
export function rk4(f, t, y, h) {
  const add = (k, s) => y.map((v, i) => v + k[i] * s), a = f(t, y), b = f(t + h / 2, add(a, h / 2)), c = f(t + h / 2, add(b, h / 2)), d = f(t + h, add(c, h));
  return y.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
}
// Exact movement of a weight on a spring with damping, let go at height a: the ruler for rk4
export function exact(w, zeta, a, t) {
  if (zeta < 1) { const d = w * Math.sqrt(1 - zeta * zeta); return a * Math.exp(-zeta * w * t) * (Math.cos(d * t) + zeta * w / d * Math.sin(d * t)); }
  if (zeta === 1) return a * Math.exp(-w * t) * (1 + w * t);
  const q = Math.sqrt(zeta * zeta - 1), p = w * (-zeta + q), r = w * (-zeta - q); return a * (p * Math.exp(r * t) - r * Math.exp(p * t)) / (p - r);
}

// One drive over an obstacle, calculated at once: 2000 steps a second, 200 pictures a second are kept
export const RATE = 200;
export function drive(set, { road = ROADS[set.road], after = 2.6 } = {}) {
  const speed = set.speed / 3.6, begin = Math.max(1.2, speed * 0.7), way = path(road), kt = tyreRate(set.air), mass = BODY + set.load, zero = rest(set), h = 1 / 2000;
  const ground = t => { const [z, slope] = way(t * speed - begin); return [z, slope * speed]; };
  const forces = (t, [zb, vb, zw, vw]) => { const [z, vz] = ground(t), p = push(set, zw - zb, vw - vb), hold = p.spring + p.damper + p.stop, d = z - zw, tyre = d > 0 ? Math.max(0, kt * d + TYREDAMP * (vz - vw)) : 0; return { hold, tyre, touch: p.touch }; };
  const f = (t, y) => { const { hold, tyre } = forces(t, y); return [y[1], hold / mass - G, y[3], (tyre - hold) / WHEEL - G]; };
  const time = Math.min(12, (begin + road.length) / speed + after), count = Math.ceil(time * RATE), out = { time: count / RATE, begin, speed, set: { ...set }, zero, n: count + 1, road: new Float32Array(count + 1), body: new Float32Array(count + 1), wheel: new Float32Array(count + 1), travel: new Float32Array(count + 1), load: new Float32Array(count + 1), shake: new Float32Array(count + 1) };
  const normal = (mass + WHEEL) * G; let y = [zero.body, 0, zero.wheel, 0], hits = 0, was = false;
  for (let i = 0; i <= count; i++) {
    const t = i / RATE, q = forces(t, y); out.road[i] = ground(t)[0]; out.body[i] = y[0] - zero.body; out.wheel[i] = y[2] - zero.wheel; out.travel[i] = y[2] - y[0]; out.load[i] = q.tyre / normal; out.shake[i] = q.hold / mass - G; if (q.touch && !was) hits++; was = q.touch;
    for (let k = 0; k < 2000 / RATE; k++) y = rk4(f, t + k * h, y, h);
  }
  // what counts for people and for grip: from the first touch to the end
  const from = Math.max(0, Math.floor((begin - 0.51) / speed * RATE)); let sum = 0, air = 0, low = 9; for (let i = from; i <= count; i++) { sum += out.shake[i] ** 2; if (out.load[i] === 0) air++; low = Math.min(low, out.load[i]); }
  return Object.assign(out, { from, rms: Math.sqrt(sum / (count + 1 - from)), peak: out.shake.reduce((m, v) => Math.max(m, Math.abs(v)), 0), air: air / RATE, low, hits, most: out.travel.reduce((m, v) => Math.max(m, v), -1), least: out.travel.reduce((m, v) => Math.min(m, v), 1), high: out.body.reduce((m, v) => Math.max(m, v), 0) });
}
