// The curved parts of a circuit: current and slope for given voltages. Results go into the array w, because a
// number that a function returns can cost memory in the inner loop.
export const VT = 0.025865;                // k·T/q at 27 °C

// w + ln w = z. With it the current of a diode in series with its own resistance is known without trying.
function omega(z) {
  if (z < -40) return Math.exp(z);
  let w = z > 1 ? z - Math.log(z) : Math.exp(z < -2 ? z : (2 * z - 2) / 3);
  for (let k = 0; k < 2; k++) { const r = z - w - Math.log(w), s = w + 1, t = 2 * s * (s + r * 2 / 3); w *= 1 + r / s * (t - r) / (t - 2 * r); }
  return w;
}

// w[0] = current, w[1] = slope. Forward: is·(e^(u/nvt) − 1) with u = v − i·rs. Backward: breakdown at bv (5 mA).
export const LEAK = 2e-10;                 // every real diode lets a little through
export function diode(D, k, v, w) {
  const nvt = D.nvt[k], rs = D.rs[k], is = D.is[k], o = omega((v + is * rs) / nvt + D.ln[k]);
  let i = nvt / rs * o - is, g = o / (1 + o) / rs;
  if (D.bv[k] > 0) { const rz = D.rz[k], n2 = 2 * VT, q = omega((-v - D.bv[k] + 0.005 * rz) / n2 + Math.log(0.005 * rz / n2)); i -= n2 / rz * q; g += q / (1 + q) / rz; }
  w[0] = i + LEAK * v; w[1] = g + LEAK;
}

// Ebers and Moll: u = base to emitter, v = base to collector.
// w[0] collector current, w[1] base current, w[2] w[3] slopes of the collector current for u and v, w[4] w[5] of the base current
export function bipolar(T, k, u, v, w) {
  const is = T.is[k], ef = is * Math.exp(Math.min(u / VT, 90)), er = is * Math.exp(Math.min(v / VT, 90)), up = 1 / T.beta[k], down = 1 / T.back[k];
  w[0] = ef - er - (er - is) * down; w[1] = (ef - is) * up + (er - is) * down + 1e-12 * (u + v);
  w[2] = ef / VT; w[3] = -er / VT * (1 + down); w[4] = ef / VT * up + 1e-12; w[5] = er / VT * down + 1e-12;
}

// Square law. g = gate to source, d = drain to source. w[0] drain current, w[1] slope for g, w[2] slope for d
export function fieldEffect(F, k, g, d, w) {
  const back = d < 0, u = back ? -d : d, over = (back ? g - d : g) - F.vt[k], kk = F.k[k], up = 1 + F.lambda[k] * u; let i = 0, gm = 0, gd = 0;
  if (over > 0) { if (u < over) { i = kk * (over - u / 2) * u; gm = kk * u; gd = kk * (over - u); } else { i = kk / 2 * over * over; gm = kk * over; } gd = gd * up + i * F.lambda[k]; i *= up; gm *= up; }
  if (back) { w[0] = -i; w[1] = -gm; w[2] = gm + gd; } else { w[0] = i; w[1] = gm; w[2] = gd; }
}

// Output of an amplifier or regulator: e = wanted minus real voltage, r = its resistance, top = its largest current
export function driver(e, r, top, w) { const u = e / (r * top), s = 1 / Math.sqrt(1 + u * u); w[0] = e / r * s; w[1] = s * s * s / r; }

// Voltage a regulator wants to give for u = input minus ground: volt, or less when the input is too low. w[0], slope w[1]
export function wanted(volt, drop, u, w) {
  const a = u - drop - volt, s = Math.sqrt(a * a + 1e-4); w[0] = volt + (a - s) / 2; w[1] = (1 - a / s) / 2;
}

// Forward voltage of ordinary 5 mm LEDs at 1, 10 and 20 mA
const LEDS = {
  red: [1.66, 1.85, 1.95], orange: [1.75, 1.95, 2.05], yellow: [1.8, 2, 2.1], green: [1.88, 2.1, 2.2], 'pure green': [2.55, 2.88, 3.04],
  blue: [2.72, 3, 3.15], white: [2.7, 2.98, 3.13], violet: [2.95, 3.24, 3.4], infrared: [1.05, 1.19, 1.27],
};
const SAME = { amber: 'orange', purple: 'violet', uv: 'violet', pink: 'white', warm: 'white', 'warm white': 'white', ir: 'infrared', emerald: 'pure green' };
// → { is, nvt, rs } of the diode that goes through the three points. vf = another voltage at 10 mA, if the page knows it
export function led(colour, vf) {
  const name = String(colour ?? 'red').toLowerCase(), [a, b, c] = LEDS[name] ?? LEDS[SAME[name]] ?? LEDS.red;
  const nvt = (b - a - 0.9 * (c - b)) / (Math.log(10) - 0.9 * Math.LN2), rs = (c - b - nvt * Math.LN2) / 0.01;
  return { nvt, rs, is: 0.01 / Math.expm1(((vf > 0.5 && vf < 6 ? vf : b) - 0.01 * rs) / nvt) };
}
