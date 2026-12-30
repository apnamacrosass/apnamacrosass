// How the parts look. Every model lies on y = 0 with its middle at 0; plugs open towards -x. Millimetres.
import { brick, cube, rod, disc, ball, lathe, rounded, pulled, Faces } from './geo.js';
const T = window.THREE, PI = Math.PI, along = PI / 2;                                     // along: turns a pulled outline so that it runs in x

export const words = (lines, size = 1, colour = '#c9cdd0', weight = 600) => c => { // text in the middle of a sign, size in mm
  c.scale(0.1, 0.1); c.fillStyle = colour; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${size * 10}px Inter, sans-serif`; lines.forEach((s, i) => c.fillText(s, 0, (i - (lines.length - 1) / 2) * size * 12.5));
};
const circle = (r, x, y) => { const p = new T.Path(); p.absarc(x, y, r, 0, PI * 2, true); return p; };
const window_ = (w, h, r, x, y) => rounded(w, h, r, x, y, new T.Path());
const each = (n, f) => { for (let i = 0; i < n; i++) f(i, i - (n - 1) / 2); };
const strips = (k, points, wide, look, y = 0, high = 0.05) => { for (let i = 1; i < points.length; i++) { const [a, b] = points[i - 1], [c, d] = points[i], l = Math.hypot(c - a, d - b); k.add(cube(l + wide, high, wide), look, (a + c) / 2, y, (b + d) / 2, 0, -Math.atan2(d - b, c - a)); } };

// legs that come out at the sides, bend down and stand on the board
const gull = (k, x, z, turn, wide, out, high = 0.7) => { const s = Math.sin(turn), c = Math.cos(turn); k.add(cube(out * 0.55, 0.14, wide), 'tin', x + c * out * 0.25, high, z - s * out * 0.25, 0, turn); k.add(cube(0.14, high + 0.1, wide), 'tin', x + c * out * 0.5, 0, z - s * out * 0.5, 0, turn); k.add(cube(out * 0.55, 0.13, wide), 'tin', x + c * out * 0.78, 0, z - s * out * 0.78, 0, turn); };

const CHIP = {
  dip(k, L, W, Z, x) {
    const n = x.n / 2, b = x.socket ? 4.4 : 0.7;
    if (x.socket) { for (const s of [-1, 1]) k.add(brick(L + 0.8, 4.2, 2.3, 0.15), 'strip', 0, 0, s * 3.85); for (const e of [-L / 2 + 0.6, 0, L / 2 - 0.6]) k.add(brick(2.2, 3.6, 6, 0.1), 'strip', e, 0, 0); }
    k.add(brick(L - 0.4, 3.3, W - 0.4, 0.4), 'chip', 0, b, 0); each(n, (i, o) => { for (const s of [-1, 1]) { k.add(cube(1.3, 0.25, 0.75), 'tin', o * 2.54, b + 1.5, s * (W / 2 + 0.12)); k.add(cube(1.1, 1.75, 0.25), 'tin', o * 2.54, b, s * 3.85); } });
    k.add(disc(0.9, 16), 'hole', L / 2 - 0.65, b + 3.31, 0); k.add(disc(0.5, 12), 'funnel', L / 2 - 1.6, b + 3.31, -W / 2 + 1.2);
    k.sign(L - 6, W - 1.6, -1, b + 3.32, 0, words(x.text, 1.35), PI);
  },
  qfp(k, L, W, Z, x) {
    const n = x.n / 4, p = x.pitch ?? 0.5; k.add(brick(L, Z - 0.15, W, 0.14, 0.3), 'chip', 0, 0.12, 0);
    each(n, (i, o) => { for (const [a, b, t] of [[L / 2, o * p, 0], [-L / 2, o * p, PI], [o * p, -W / 2, PI / 2], [o * p, W / 2, -PI / 2]]) gull(k, a, b, t, p * 0.5, 1, 0.5); });
    k.add(disc(0.45, 14), 'funnel', -L / 2 + 1, Z, W / 2 - 1); k.sign(L * 0.86, W * 0.86, 0, Z + 0.01, 0, words(x.text, x.size ?? 1), x.turn ?? 0);
  },
  qfn(k, L, W, Z, x) {
    k.add(brick(L, Z, W, 0.06, 0.12), 'chip'); const n = Math.min(14, Math.max(2, Math.floor((L - 0.6) / 0.5))), m = Math.min(14, Math.max(2, Math.floor((W - 0.6) / 0.5)));
    each(n, (i, o) => { for (const s of [-1, 1]) k.add(cube(0.24, 0.12, 0.3), 'tin', o * 0.5, 0, s * (W / 2 + 0.08)); }); each(m, (i, o) => { for (const s of [-1, 1]) k.add(cube(0.3, 0.12, 0.24), 'tin', s * (L / 2 + 0.08), 0, o * 0.5); });
    k.add(disc(Math.min(0.3, L * 0.08), 12), 'funnel', -L / 2 + L * 0.14, Z + 0.004, W / 2 - W * 0.14); if (x.text) k.sign(L * 0.9, W * 0.9, 0, Z + 0.01, 0, words(x.text, x.size ?? L * 0.16), x.turn ?? 0);
  },
  // a chip without visible legs: with a metal lid like a computer chip, or plain black like memory
  flat(k, L, W, Z, x) { if (x.lid) { k.add(brick(L, Z * 0.5, W, 0.1, 0.2), ['#1f4a33', 0, 0.5]); k.add(brick(L - 1.4, Z * 0.52, W - 1.4, 0.2, 0.9), 'steel', 0, Z * 0.48); } else k.add(brick(L, Z, W, 0.08, 0.2), 'chip'); k.add(disc(0.35, 12), x.lid ? 'dull' : 'funnel', -L / 2 + 1.6, Z + 0.006, W / 2 - 1.6); if (x.text) k.sign(L * 0.8, W * 0.7, 0, Z + 0.01, 0, words(x.text, x.size ?? 1.6, x.lid ? '#2c3136' : '#c9cdd0'), x.turn ?? 0); },
  soic(k, L, W, Z, x) { const n = (x.n ?? 8) / 2; k.add(brick(L, Z, W, 0.12), 'chip', 0, 0.1); each(n, (i, o) => { for (const s of [-1, 1]) gull(k, o * (x.pitch ?? 1.27), s * W / 2, -s * PI / 2, 0.4, 1, 0.6); }); k.add(disc(0.25, 10), 'funnel', -L / 2 + 0.6, Z + 0.11, W / 2 - 0.6); if (x.text) k.sign(L * 0.9, W * 0.8, 0, Z + 0.115, 0, words(x.text, x.size ?? 0.8), x.turn ?? 0); },
};

const MAKE = {
  chip: (k, L, W, Z, x) => CHIP[x.legs ?? 'qfn'](k, L, W, Z, x),
  'usb-b'(k, L, W, Z) {
    const s = rounded(W, Z, 0.45, 0, Z / 2), hole = new T.Path(), y = Z / 2 - 0.1; hole.moveTo(-4.25, y - 3.9); hole.lineTo(-4.25, y + 2.3); hole.lineTo(-2.7, y + 3.9); hole.lineTo(2.7, y + 3.9); hole.lineTo(4.25, y + 2.3); hole.lineTo(4.25, y - 3.9); hole.lineTo(-4.25, y - 3.9); s.holes.push(hole);
    k.add(pulled(s, L - 1, 0.14), 'steel', -0.5, 0, 0, 0, along); k.add(brick(1.1, Z - 0.5, W - 0.5, 0.2), 'steel', L / 2 - 0.6); k.add(cube(0.2, 8.4, 8.8), 'hole', 0.6, 1.1); for (const s of [-1, 1]) k.add(cube(7, 7.9, 0.1), 'black', -L / 2 + 4.4, 1.5, s * 4.2);
    k.add(brick(8.6, 3.5, 5.7, 0.35), 'white', -L / 2 + 5.2, y - 1.75); for (const s of [-1, 1]) for (const e of [-1, 1]) k.add(cube(6.6, 0.12, 0.95), 'gold', -L / 2 + 5, y + (e > 0 ? 1.74 : -1.86), s * 1.35);
    for (const s of [-1, 1]) { k.add(cube(5, 0.05, 0.35), 'dull', -1, Z + 0.005, s * 3.6); k.add(cube(0.35, 0.05, 7.5), 'dull', 1.6, Z + 0.005, 0); k.add(cube(2.2, 2.4, 0.14), 'dull', 3.4, 2.2, s * (W / 2 + 0.02)); }
  },
  jack(k, L, W, Z) {
    const y = Z * 0.56, f = rounded(W, Z, 0.5, 0, Z / 2); f.holes.push(circle(3.15, 0, y)); k.add(pulled(f, 3.4, 0.18, 16), 'black', -L / 2 + 1.7, 0, 0, 0, along);
    const d = new T.Shape(), r = W / 2 - 0.35; d.moveTo(-r, 0); d.lineTo(r, 0); d.lineTo(r, y); d.absarc(0, y, r, 0, PI); d.lineTo(-r, 0); k.add(pulled(d, L - 3.5, 0.25, 14), 'black', 1.75, 0, 0, 0, along);
    const tube = new T.CylinderGeometry(3.15, 3.15, 3.3, 24, 1, true); tube.scale(-1, 1, 1); k.add(tube, 'strip', -L / 2 + 1.7, y, 0, 0, 0, along); k.add(disc(3.2, 24), 'hole', -L / 2 + 3.36, y, 0, 0, 0, along); k.add(rod(1, 5.2, 14), 'steel', -L / 2 + 0.5, y, 0, 0, 0, -along); k.add(ball(1, 12, 8), 'steel', -L / 2 + 0.55, y, 0);
    for (const s of [-1, 1]) k.add(cube(1.6, 3.4, 0.2), 'tin', L / 2 - 2.2, 0, s * (r + 0.05));
  },
  crystal(k, L, W, Z, x) {
    if (x.stripes) { k.add(brick(L, Z, W, 0.1), [x.colour ?? '#d8cfae', 0, 0.45]); for (const e of [-1, 0, 1]) k.add(cube(0.5, Z + 0.04, W + 0.04), 'tin', e * (L / 2 - 0.35)); return; }
    if (L < 6) { k.add(brick(L, Z * 0.5, W, 0.04), 'ceramic'); k.add(brick(L - 0.35, Z * 0.55, W - 0.35, 0.12, 0.3), 'steel', 0, Z * 0.45); return; }
    k.add(pulled(rounded(L, W, W / 2), 0.5, 0.12, 12), 'steel', 0, 0.25, 0, -along); k.add(pulled(rounded(L - 0.9, W - 0.8, W / 2 - 0.4), Z, 0.4, 12), 'steel', 0, Z / 2 + 0.1, 0, -along); if (x.text) k.sign(L - 3.4, 1.8, 0, Z + 0.12, 0, words(x.text, 1.1, '#4a5056'));
  },
  regulator(k, L, W, Z, x) {
    if (x.pair) { for (const s of x.pair) { k.add(brick(2.9, 1, 1.5, 0.12), 'black', s, 0.1); k.add(cube(0.45, 0.14, 0.9), 'tin', s, 0, -1.1); for (const e of [-0.95, 0.95]) k.add(cube(0.45, 0.14, 0.9), 'tin', s + e, 0, 1.1); } return; }
    k.add(brick(L, Z - 0.1, W, 0.2), 'black', 0, 0.1); const small = W < 3.4;
    if (small) { for (const e of x.pins ?? [-0.95, 0, 0.95]) k.add(cube(0.8, 0.14, 0.42), 'tin', L / 2 + 0.3, 0, e); for (const e of x.back ?? [-0.95, 0.95]) k.add(cube(0.8, 0.14, 0.42), 'tin', -L / 2 - 0.3, 0, e); }
    else { k.add(brick(1.9, 0.32, 3.1, 0.06), 'tin', -L / 2 - 0.75); for (const e of [-2.3, 0, 2.3]) gull(k, L / 2 - 0.1, e, 0, 0.75, 1.7, 0.75); }
    if (x.text) k.sign(W * 0.9, L * 0.8, 0, Z + 0.01, 0, words(x.text, small ? 0.7 : 0.95), x.turn ?? PI / 2);
  },
  capacitor(k, L, W, Z, x) {
    if (Z < 3) { k.add(brick(L * (x.body ? 0.86 : 0.62), Z, W * 0.96, 0.08), x.body ?? 'ceramic'); if (x.body) k.add(cube(L * 0.12, 0.03, W * 0.94), ['#6b3f10', 0, 0.5], -L * 0.32, Z); for (const s of [-1, 1]) k.add(brick(L * 0.2, Z + 0.02, W, 0.08), 'tin', s * L * 0.4); return; }
    const r = L / 2 - 0.25; k.add(brick(L, 1, W, 0.1, 1), 'black'); for (const s of [-1, 1]) k.add(cube(1.2, 0.2, 1), 'tin', s * (L / 2 + 0.2)); k.add(lathe([[r - 0.2, 0.9], [r, 1.2], [r, Z - 0.4], [r - 0.35, Z], [0, Z]], 28), 'can');
    const cut = new T.Shape(); cut.absarc(0, 0, r - 0.38, 2.2, 4.08); const seg = new T.ShapeGeometry(cut, 16); seg.rotateX(-along); k.add(seg, 'black', 0, Z + 0.012); k.sign(3.4, 3.2, 0.75, Z + 0.014, 0, words(x.text ?? ['47', '16V'], 1.05, '#25282b'));
  },
  resistor(k, L, W, Z) { k.add(brick(L * 0.7, Z, W, 0.05), 'black'); for (const s of [-1, 1]) k.add(cube(L * 0.17, Z + 0.02, W), 'tin', s * L * 0.42); },
  diode(k, L, W, Z) { k.add(brick(L * 0.84, Z - 0.15, W, 0.2), 'black', 0, 0.15); k.add(cube(L * 0.1, 0.03, W * 0.94), 'grey', -L * 0.27, Z); for (const s of [-1, 1]) k.add(cube(L * 0.18, Z * 0.45, W * 0.55), 'tin', s * L * 0.44); },
  fuse(k, L, W, Z) { k.add(brick(L * 0.72, Z, W, 0.1), 'green'); for (const s of [-1, 1]) k.add(cube(L * 0.16, Z + 0.02, W), 'tin', s * L * 0.42); },
  coil(k, L, W, Z) { k.add(brick(L, Z, W, 0.15, 0.25), ['#3a3d42', 0.25, 0.5]); for (const s of [-1, 1]) k.add(cube(0.3, Z * 0.5, W * 0.8), 'tin', s * L / 2); },
  led(k, L, W, Z, x) { if (x.two) { x.two.forEach((c, i) => { const m = (i - 0.5) * x.gap; k.add(brick(1.4, Z * 0.45, 0.8, 0.05), 'white', m); k.add(brick(1, Z * 0.6, 0.66, 0.12), [c, 0, 0.18], m, Z * 0.42); }); return; } k.add(brick(L * 0.7, Z * 0.45, W, 0.05), 'white'); for (const s of [-1, 1]) k.add(cube(L * 0.18, Z * 0.42, W), 'gold', s * L * 0.42); k.add(brick(L * 0.56, Z * 0.6, W * 0.82, 0.14), [x.colour ?? '#f3e39a', 0, 0.18], 0, Z * 0.42); },
  button(k, L, W, Z, x) {
    const big = Math.min(L, W) > 5, base = Z * (big ? 0.72 : 0.62), r = Math.min(L, W) * (big ? 0.29 : 0.3); k.add(brick(L * 0.96, base, W * 0.96, 0.15, 0.3), x.base ?? 'black'); k.add(brick(L, 0.35, W, 0.1, 0.35), 'steel', 0, base - 0.05);
    k.add(rod(r + 0.35, 0.1, 22), 'dull', 0, base + 0.26); k.add(lathe([[r, 0], [r, Z - base - 0.35], [r - 0.18, Z - base - 0.15], [0, Z - base - 0.1]], 22), x.cap ?? 'black', 0, base + 0.2); if (big) for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(disc(0.42, 10), 'dull', a * L * 0.38, base + 0.31, b * W * 0.38);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(cube(0.7, 0.3, 0.8), 'tin', a * (L / 2 + 0.25), 0, b * W * (big ? 0.37 : 0.22));
  },
  module(k, L, W, Z, x) {
    const [pw, ph] = x.plate, [sw, sh] = x.lid; k.add(brick(pw, 0.8, ph, 0.04, 0.1), [x.colour ?? '#111215', 0, 0.42], x.shift ?? 0); k.add(brick(sw, Z - 0.8, sh, 0.28, 0.7), 'steel', x.lidx ?? 0, 0.8);
    if (x.pads) { const [n, from, step] = x.pads; for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.add(cube(0.85, 0.06, 0.9), 'gold', from + i * step, 0.78, s * (ph / 2 - 0.4)); } if (x.side) { const [n, at, step] = x.side; each(n, (i, o) => k.add(cube(0.9, 0.06, 0.85), 'gold', at, 0.78, o * step)); }
    if (x.text) k.sign(sh * 0.9, sw * 0.9, x.lidx ?? 0, Z + 0.012, 0, words(x.text, x.size ?? 1.6, '#4b5157'), x.turn ?? 0);
  },
  antenna(k, L, W, Z, x) { strips(k, x.path, x.wide ?? 0.5, 'gold', x.y ?? 0.8); },
  'usb-micro'(k, L, W, Z) {
    const big = Z > 3.4, s = big ? rounded(W, Z, 0.4, 0, Z / 2) : new T.Shape(); if (!big) { const w = W / 2; s.moveTo(-w + 1, 0); s.lineTo(w - 1, 0); s.lineTo(w, 0.9); s.lineTo(w, Z - 0.3); s.lineTo(w - 0.3, Z); s.lineTo(-w + 0.3, Z); s.lineTo(-w, Z - 0.3); s.lineTo(-w, 0.9); s.lineTo(-w + 1, 0); }
    s.holes.push(window_(W - 1, Z - 0.8, 0.3, 0, Z / 2)); k.add(pulled(s, L, 0.1), 'steel', 0, 0, 0, 0, along); k.add(cube(0.2, Z - 0.7, W - 0.9), 'hole', -L / 2 + 3, 0.35); k.add(cube(2.6, 0.55, W * 0.52), 'black', -L / 2 + 1.7, Z * 0.52); k.add(brick(0.5, Z - 0.3, W - 0.3, 0.1), 'steel', L / 2 - 0.3);
    for (const e of [-1, 1]) { k.add(cube(1.5, 0.05, 0.6), 'dull', -L * 0.1, Z + 0.005, e * W * 0.22); k.add(cube(1.6, 0.3, 0.9), 'tin', L * 0.15, 0, e * (W / 2 + 0.25)); }
  },
  'usb-c'(k, L, W, Z) { const s = rounded(W, Z, Z / 2, 0, Z / 2); s.holes.push(window_(W - 0.8, Z - 0.8, Z / 2 - 0.4, 0, Z / 2)); k.add(pulled(s, L, 0.1, 10), 'steel', 0, 0, 0, 0, along); k.add(cube(0.2, Z - 0.6, W - 1), 'hole', -L / 2 + 4, 0.3); k.add(cube(4, 0.65, W - 2.8), 'black', -L / 2 + 2.4, Z / 2 - 0.33); for (const e of [-1, 1]) k.add(cube(1.4, 0.4, 0.8), 'tin', 0.8, 0, e * W / 2); },
  'usb-a'(k, L, W, Z, x) {
    const s = rounded(W, Z, 0.3, 0, Z / 2); for (const y of [Z * 0.27, Z * 0.74]) s.holes.push(window_(W - 1.4, 5.5, 0.2, 0, y)); k.add(pulled(s, L, 0.15), 'steel', 0, 0, 0, 0, along); k.add(brick(0.5, Z - 0.4, W - 0.4, 0.1), 'steel', L / 2 - 0.3); k.add(cube(0.2, Z - 1, W - 1), 'hole', -L / 2 + 9);
    for (const y of [Z * 0.27, Z * 0.74]) { k.add(brick(9, 1.9, W - 2.6, 0.15), x.tongue ?? 'black', -L / 2 + 4.9, y + 0.5); each(4, (i, o) => k.add(cube(6, 0.06, 1), 'gold', -L / 2 + 4, y + 0.45, o * 2.4)); } k.add(brick(0.5, Z + 0.7, W + 1, 0.1), 'steel', -L / 2 + 0.2, -0.3 + 0.3); for (const e of [-1, 1]) k.add(cube(6, 0.06, 1.2), 'dull', -1, Z + 0.004, e * W * 0.25);
  },
  ethernet(k, L, W, Z) {
    const s = rounded(W, Z, 0.35, 0, Z / 2), h = new T.Path(), y = 2.1; h.moveTo(-5.9, y + 6.8); h.lineTo(-5.9, y); h.lineTo(5.9, y); h.lineTo(5.9, y + 6.8); h.lineTo(3, y + 6.8); h.lineTo(3, y + 8.9); h.lineTo(-3, y + 8.9); h.lineTo(-3, y + 6.8); h.lineTo(-5.9, y + 6.8); s.holes.push(h);
    k.add(pulled(s, L, 0.15), 'steel', 0, 0, 0, 0, along); k.add(cube(0.2, 9.5, 12.4), 'hole', -L / 2 + 8, 1.8); k.add(brick(0.5, Z - 0.4, W - 0.4, 0.1), 'steel', L / 2 - 0.3); each(8, (i, o) => k.add(cube(5, 0.1, 0.4), 'gold', -L / 2 + 4.4, 4.1, o * 1.02)); for (const [e, c] of [[-1, '#e9b43a'], [1, '#58c26a']]) k.add(brick(0.4, 1.9, 2.4, 0.1), [c, 0, 0.3], -L / 2 + 0.1, Z - 2.7, e * (W / 2 - 1.9));
  },
  hdmi(k, L, W, Z) { const s = new T.Shape(), w = W / 2; s.moveTo(-w + 0.9, 0); s.lineTo(w - 0.9, 0); s.lineTo(w, 1); s.lineTo(w, Z); s.lineTo(-w, Z); s.lineTo(-w, 1); s.lineTo(-w + 0.9, 0); s.holes.push(window_(W - 1, Z - 0.9, 0.3, 0, Z / 2)); k.add(pulled(s, L, 0.12), 'steel', 0, 0, 0, 0, along); k.add(cube(0.2, Z - 0.6, W - 0.8), 'hole', -L / 2 + 4, 0.3); k.add(cube(3.6, 0.5, W * 0.6), 'black', -L / 2 + 2.2, Z * 0.5); k.add(brick(0.4, Z - 0.3, W - 0.3, 0.1), 'steel', L / 2 - 0.3); for (const e of [-1, 1]) k.add(cube(1.6, 0.3, 0.9), 'tin', 0.6, 0, e * (W / 2 + 0.2)); },
  audio(k, L, W, Z) { const y = Z / 2, ring = rounded(5.9, 5.9, 2.9, 0, y); ring.holes.push(circle(1.8, 0, y)); k.add(pulled(ring, 2.6, 0.12, 16), 'black', -L / 2 + 1.3, 0, 0, 0, along); k.add(disc(1.85, 20), 'hole', -L / 2 + 2.55, y, 0, 0, 0, along); k.add(brick(L - 2.6, Z, W, 0.2, 0.3), 'black', 1.3); for (const e of [-1, 1]) for (const a of [0, 4]) k.add(cube(1, 0.3, 0.8), 'tin', a, 0, e * (W / 2 + 0.2)); },
  touch(k, L, W, Z) { const s = rounded(L, W, W / 2 - 0.01); s.holes.push(window_(L - 2.1, W - 2.1, W / 2 - 1.06, 0, 0)); k.add(pulled(s, Z, 0.02, 14), 'gold', 0, Z / 2, 0, -along); },
  speaker(k, L, W, Z) { k.add(brick(L, Z, W, 0.25, 0.6), ['#2a2c30', 0.3, 0.45]); for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(cube(1.5, 0.5, 1.5), 'tin', a * (L / 2 - 0.45), 0, b * (W / 2 - 0.45)); k.add(disc(0.8, 16), 'hole', L * 0.28, Z + 0.006, -W * 0.28); k.add(brick(L - 2.4, 0.06, W - 2.4, 0.03, 0.5), ['#3a3d42', 0.4, 0.5], 0, Z); },
  mic(k, L, W, Z) { k.add(brick(L, 0.2, W, 0.03), 'green'); k.add(brick(L - 0.4, Z - 0.2, W - 0.4, 0.15, 0.25), 'gold', 0, 0.2); },
  sd(k, L, W, Z) { k.add(brick(L, Z, W, 0.12, 0.3), 'steel'); k.add(cube(0.3, Z * 0.7, W - 1.6), 'hole', -L / 2 - 0.06, 0.15); for (const e of [-1, 1]) k.add(cube(L * 0.6, 0.04, 0.7), 'dull', 0, Z + 0.004, e * W * 0.24); },
  connector(k, L, W, Z, x) {
    if (x.flat) { k.add(brick(L * 0.62, Z * 0.7, W, 0.1), x.body ?? ['#d9d4c4', 0, 0.5], L * 0.1); k.add(brick(L * 0.36, Z, W + 0.8, 0.12), 'black', -L * 0.32); return; }
    const s = rounded(W, Z, 0.25, 0, Z / 2); s.holes.push(window_(W - 1.3, Z - 1.5, 0.2, 0, Z / 2 + 0.15)); k.add(pulled(s, L - 0.8, 0.12), x.body ?? 'black', -0.4, 0, 0, 0, along); k.add(brick(0.9, Z, W, 0.1), x.body ?? 'black', L / 2 - 0.45); each(x.n ?? 2, (i, o) => k.add(cube(L * 0.6, 0.5, 0.5), 'tin', -0.6, Z * 0.45, o * (x.pitch ?? 2)));
  },
  sensor(k, L, W, Z, x) { if (x.round) { k.add(rod(L / 2, Z, 28), x.colour ?? 'black'); k.add(disc(0.7, 14), 'hole', 0, Z + 0.006); return; } k.add(brick(L, Z, W, 0.06), 'chip'); k.add(disc(0.16, 8), 'funnel', -L / 2 + 0.4, Z + 0.006, W / 2 - 0.4); },
  matrix(k, L, W, Z) { each(5, (i, o) => each(5, (j, q) => { const x = o * L / 4.6, z = q * W / 4.6; k.add(brick(0.9, Z, 1.5, 0.08), 'white', x, 0, z); for (const s of [-1, 1]) k.add(cube(0.9, Z * 0.7, 0.25), 'tin', x, 0, z + s * 0.85); })); },
};
export function model(k, p, x = {}) { const turned = Math.round((p.rot ?? 0) / 90) % 2 !== 0 && (p.rot ?? 0) % 90 === 0, [L, W] = x.real ?? (turned ? [p.h, p.w] : [p.w, p.h]); (MAKE[x.as ?? p.type] ?? MAKE.sensor)(k, L, W, p.z, x); }

// ---- strips for wires: sockets (female), pins (male, up or down) and bare pads ------------------------------------
export const HIGH = { female: 8.5, base: 2.54, pin: 6 };
function cell(across, thick) { // the top of one socket: a square funnel with two springs inside
  const f = new Faces(), y = HIGH.female, a = 1.27, b = thick / 2, o = 0.62, i = 0.4, up = [0, 1, 0], P = (x, z, h = y) => (across ? [z, h, x] : [x, h, z]);
  f.quad(P(-a, -b), P(a, -b), P(o, -o), P(-o, -o), up); f.quad(P(-a, b), P(a, b), P(o, o), P(-o, o), up); f.quad(P(-a, -b), P(-a, b), P(-o, o), P(-o, -o), up); f.quad(P(a, -b), P(a, b), P(o, o), P(o, -o), up); const top = f.done(), g = new Faces(), t = 0.7;
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = P(-x * t, -z * t, t), c = (r, s, h) => P(x * r + z * s, z * r + x * s, h); g.quad(c(o, -o, y), c(o, o, y), c(i, i, y - 0.4), c(i, -i, y - 0.4), n); } const h = new Faces(); h.quad(P(-i, -i, y - 0.4), P(i, -i, y - 0.4), P(i, i, y - 0.4), P(-i, i, y - 0.4), up);
  return [top, g.done(), h.done()];
}
export function strip(k, row, { up = false, thick = 1.6 } = {}) {
  const { x, y, dx, dy, n } = row, across = !!dy;
  if (row.big) { // a long gold field with a round top and a hole for a clip
    const s = new T.Shape(), r = 2.45, low = -6.6; s.moveTo(r, low); s.lineTo(r, 0); s.absarc(0, 0, r, 0, PI); s.lineTo(-r, low); for (const [a, b] of [[-1.7, 0], [-1.45, 0.4], [-1, 0.8], [1, 0.8], [1.45, 0.4], [1.7, 0]]) s.lineTo(a, low + b); s.lineTo(r, low); s.holes.push(circle(2, 0, 0)); k.add(pulled(s, 0.09, 0.02, 20), 'gold', x, 0.045, y, -along); if (row.label) k.sign(4.7, 2, x, 0.1, y + 4, words([row.label], row.label.length > 2 ? 1.75 : 2, '#17181a', 700)); return;
  }
  if (row.pads) { for (let i = 0; i < n; i++) if (row.fine) k.add(brick(1.02, 0.09, row.long, 0.02, 0.05), 'gold', x + i * dx, 0, y); else k.add(brick(across ? 2.4 : 1.7, 0.09, across ? 1.7 : 2.4, 0.03, 0.8), 'gold', x + i * dx, 0, y + i * dy); return; }
  if (row.female) {
    const long = n * 2.54, wide = 2.5, [a, b, c] = cell(across, wide), body = new T.BoxGeometry(across ? wide : long, HIGH.female, across ? long : wide).toNonIndexed(), keep = []; // the box without its lid
    for (let i = 0; i < 36; i++) if (body.attributes.normal.getY(i) < 0.5) keep.push(i); const side = new T.BufferGeometry(); for (const key of ['position', 'normal']) { const s = body.attributes[key]; side.setAttribute(key, new T.BufferAttribute(new Float32Array(keep.flatMap(i => [s.getX(i), s.getY(i), s.getZ(i)])), 3)); }
    k.add(side, 'strip', x + dx * (n - 1) / 2, HIGH.female / 2, y + dy * (n - 1) / 2); for (let i = 0; i < n; i++) { const px = x + i * dx, py = y + i * dy; k.add(a, 'strip', px, 0, py); k.add(b, 'funnel', px, 0, py); k.add(c, 'hole', px, 0, py); for (const s of [-1, 1]) k.add(cube(across ? 0.5 : 0.1, 0.35, across ? 0.1 : 0.5), 'gold', px + (across ? 0 : s * 0.33), HIGH.female - 0.75, py + (across ? s * 0.33 : 0)); } return;
  }
  const down = row.down && !up, body = brick(2.5, HIGH.base, 2.5, 0.12, 0.5), pin = brick(0.64, HIGH.pin + HIGH.base + (down ? thick + 1.3 : 0), 0.64, 0.2, 0.05), joint = lathe([[0.95, 0], [0.62, 0.3], [0.4, 0.8], [0, 1.1]], 10);
  for (let i = 0; i < n; i++) { const px = x + i * dx, py = y + i * dy; if (down) { k.add(body, 'strip', px, -thick - HIGH.base, py); k.add(pin, 'gold', px, 1.3, py, Math.PI); k.add(joint, 'tin', px, 0.02, py); } else { k.add(body, 'strip', px, 0.02, py); k.add(pin, 'gold', px, 0.02, py); } }
}
