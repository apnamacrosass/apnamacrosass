// The linkage as pure numbers, seen from the side: x to the rear, y up, in model units (1 unit = 0.5 m).
// Rigid parts keep their length because every joint is found by turning or by cutting two circles.
export const UNIT = 0.5;                       // metres per model unit
export const LIFT = 0.5;                       // the wheel rises this many units at travel 1 (250 mm)
export const TYRE = 1.02;                      // tyre radius
export const REST = {                          // joints at travel 0
  P: [-2.42, 1.20],                            // trailing arm on the frame
  W: [0.92, TYRE],                             // wheel centre
  A: [0.56, 1.36],                             // push rod on the arm
  R: [1.02, 2.94],                             // push rod on the rocker
  H: [-0.80, 3.40],                            // rocker on the frame
  C: [-1.66, 1.24], c: [-1.62, 3.56],          // coil-over: on the arm, on the rocker
  B: [-0.72, 1.22], b: [-1.13, 3.15],          // bypass shock: on the arm, on the rocker
  U: [-2.10, 1.80], u: [0.80, 1.70],           // upper link: on the frame, on the axle
  D: [-2.60, 1.22], d: [0.36, 1.06],           // drive shaft: gearbox side, axle side
};
const turn = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angle = v => Math.atan2(v[1], v[0]);
const around = (p, centre, a) => add(centre, turn(sub(p, centre), a));

// The point at distance r from a and s from b, on the same side of the line a–b as the old point
function meet(a, r, b, s, old) {
  const d = dist(a, b), x = (d * d + r * r - s * s) / (2 * d), h = Math.sqrt(Math.max(0, r * r - x * x)), e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  const one = [a[0] + e[0] * x - e[1] * h, a[1] + e[1] * x + e[0] * h], two = [a[0] + e[0] * x + e[1] * h, a[1] + e[1] * x - e[0] * h];
  return dist(one, old) < dist(two, old) ? one : two;
}

export function link(travel) {
  const J = REST, L = dist(J.P, J.W), a0 = angle(sub(J.W, J.P));
  const a = Math.asin((J.W[1] + travel * LIFT - J.P[1]) / L) - a0;       // turn of the trailing arm
  const W = around(J.W, J.P, a), A = around(J.A, J.P, a), C = around(J.C, J.P, a), B = around(J.B, J.P, a);
  const R = meet(J.H, dist(J.H, J.R), A, dist(J.A, J.R), around(J.R, J.H, a * 1.6));
  const r = angle(sub(R, J.H)) - angle(sub(J.R, J.H));                    // turn of the rocker
  const c = around(J.c, J.H, r), b = around(J.b, J.H, r);
  const u = meet(W, dist(J.W, J.u), J.U, dist(J.U, J.u), add(J.u, sub(W, J.W)));
  const x = angle(sub(u, W)) - angle(sub(J.u, J.W));                      // turn of the axle housing
  return { travel, arm: a, rocker: r, axle: x, P: J.P, H: J.H, U: J.U, D: J.D, W, A, C, B, R, c, b, u, d: around(add(J.d, sub(W, J.W)), W, x), coil: dist(C, c), bypass: dist(B, b), push: dist(A, R) };
}
// How much shorter a shock gets for each unit that the wheel rises
export function ratio(travel, what = 'coil') { const e = 1e-4; return (link(travel - e)[what] - link(travel + e)[what]) / (2 * e * LIFT); }
