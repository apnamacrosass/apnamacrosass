// The things to drive over. Heights in metres along the road; s = 0 is where the obstacle begins.
export const RADIUS = 0.51; // tyre, the same as in the 3D model
const wave = (s, length, high) => high / 2 * (1 - Math.cos(2 * Math.PI * s / length));
export const ROADS = {
  bump: { name: 'Speed bump', line: '10 cm high, 1.2 m long', length: 1.2, high: 0.1, at: s => wave(s, 1.2, 0.1) },
  washboard: { name: 'Washboard', line: '14 waves, 5 cm high, 70 cm apart', length: 9.8, high: 0.05, at: s => wave(s, 0.7, 0.05) },
  jump: { name: 'Jump', line: 'A ramp of 3.2 m, 55 cm high, then nothing', length: 3.2, high: 0.55, at: s => 0.55 * (s / 3.2) ** 1.6 },
  brick: { name: 'Brick', line: '7 cm high, 24 cm long, sharp edges', length: 0.24, high: 0.07, at: () => 0.07 },
};
export const height = (road, s) => (s < 0 || s > road.length ? 0 : road.at(s));

// A round tyre does not fall into every gap and climbs an edge before its middle arrives. path() gives the height of the
// tyre's lowest point when it rolls over the obstacle: the highest place that its circle touches. Steps of 5 mm.
const STEP = 0.005, made = new Map();
export function path(road) {
  if (made.has(road)) return made.get(road);
  const before = RADIUS + STEP, n = Math.ceil((road.length + 2 * before) / STEP) + 1, reach = Math.floor(RADIUS / STEP), sag = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.sqrt(Math.max(0, RADIUS ** 2 - ((i - reach) * STEP) ** 2)) - RADIUS), h = new Float64Array(n);
  for (let i = 0; i < n; i++) { let top = 0; for (let j = -reach; j <= reach; j++) top = Math.max(top, height(road, (i + j) * STEP - before) + sag[j + reach]); h[i] = top; }
  // height and slope at the distance s from the beginning of the obstacle
  const at = s => { const p = (s + before) / STEP; if (p <= 0 || p >= n - 1) return [0, 0]; const i = Math.floor(p), t = p - i; return [h[i] + (h[i + 1] - h[i]) * t, (h[i + 1] - h[i]) / STEP]; };
  made.set(road, at); return at;
}
