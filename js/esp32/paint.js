// Paints a scene like a printed building instruction: flat colours in a few tones, a strong line around every body,
// a thin one inside, and hatching instead of grey for shadows. The ground is always pure black, white or blue.
// The light always comes from the upper left, wherever the visitor turns the scene.
import { dot, aim, unit, hull, circle, place } from './shapes.js';

const COLOURS = {
  board: '#312a48', black: '#2a2440', dark: '#4b4368', silver: '#d5dce5', steel: '#a9b3c2', gold: '#ecb93b', white: '#fcfdfb', bone: '#eef1ee', grey: '#8f98ab', red: '#e8394f', yellow: '#ffcb3d', blue: '#2f6de0', green: '#1fa268',
  sky: '#93d3f7', pink: '#f78fb3', teal: '#17a8a2', purple: '#8659dd', wood: '#c9905c', soil: '#7a4f38', skin: '#a66d48', leaf: '#3aad5c', lime: '#a7d64b', water: '#59b7ef', brick: '#d9705f', night: '#241a4d', lamp: '#ffe27a', module: '#3d3658', base: '#4d57d8', baseInk: '#cfd3ff', road: '#7d8197', orange: '#f2812f',
  redOff: '#a93a4d', yellowOff: '#c7a24a', greenOff: '#2f7f60', blueOff: '#4460a6', whiteOff: '#d9dee8', lampOff: '#efe9cf',
};
// ink: the line around bodies and on the ground. inner: lines on coloured bodies. rim: the edge of the plate.
export const LOOKS = {
  dark: { paper: '#000000', plate: '#000000', wall: '#000000', ink: '#ffffff', rim: '#ff5c98', hole: '#5a5470', hatch: 0.42, castInk: '#8a83a6' },
  white: { paper: '#ffffff', plate: '#ffffff', wall: '#ffffff', ink: '#1c1233', rim: '#d81b60', hole: '#c3bcd6', hatch: 0.5, castInk: '#9b92b8' },
  blue: { paper: '#082c91', plate: '#082c91', wall: '#133aa0', ink: '#ffffff', rim: '#ff8fb8', hole: '#6f92e6', hatch: 0.5, castInk: '#8fb0ff' },
};
const LIGHT = unit([-0.45, 0.75, 0.48]);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));

// The pencil for flat pictures on a side of a body. u runs to the right, v runs up, in the units of the scene.
class Pen {
  constructor(p, set, tone, ink) { Object.assign(this, { p, c: p.c, set, tone, ink }); }
  go(fill, line, w = 0.6) { const { c, p } = this; if (fill) { c.fillStyle = p.tint(fill, this.tone); c.fill(); } if (line) { p.reset(); c.strokeStyle = line === 'ink' ? this.ink : p.tint(line, this.tone); c.lineWidth = Math.max(0.7, p.line * w); c.stroke(); this.set(); } }
  rect(u, v, w, h, fill, line, lw) { this.c.beginPath(); this.c.rect(u, v, w, h); this.go(fill, line, lw); }
  round(u, v, w, h, r, fill, line, lw) { this.c.beginPath(); this.c.roundRect(u, v, w, h, r); this.go(fill, line, lw); }
  dot(u, v, r, fill, line, lw) { this.c.beginPath(); this.c.arc(u, v, r, 0, 7); this.go(fill, line, lw); }
  poly(list, fill, line, lw) { this.c.beginPath(); list.forEach(([u, v], i) => i ? this.c.lineTo(u, v) : this.c.moveTo(u, v)); this.c.closePath(); this.go(fill, line, lw); }
  line(list, colour = 'ink', w = 0.6) { this.c.beginPath(); list.forEach(([u, v], i) => i ? this.c.lineTo(u, v) : this.c.moveTo(u, v)); this.go(null, colour, w); }
  // many small holes or pads in one stroke of the brush
  dots(list, r, fill) { const { c } = this; c.beginPath(); for (const [u, v] of list) { c.moveTo(u + r, v); c.arc(u, v, r, 0, 7); } this.go(fill); }
  squares(list, s, fill) { const { c } = this; c.beginPath(); for (const [u, v] of list) c.rect(u - s / 2, v - s / 2, s, s); this.go(fill); }
  picture(image, u, v, w, h) { const { c } = this; c.save(); c.translate(u, v + h); c.scale(w / image.width, -h / image.height); c.imageSmoothingEnabled = false; c.drawImage(image, 0, 0); c.restore(); }
  text(t, u, v, size, fill = 'ink', { align = 'center', turn = 0, weight = 700 } = {}) { const { c, p } = this; c.save(); c.translate(u, v); if (turn) c.rotate(turn * Math.PI / 180); c.scale(size / 20, -size / 20); c.font = `${weight} 20px Archivo, "Archivo stand-in", sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = fill === 'ink' ? this.ink : p.tint(fill, this.tone); c.fillText(t, 0, 0); c.restore(); }
}

export class Painter {
  constructor(canvas) { this.canvas = canvas; this.c = canvas.getContext('2d'); this.mixes = new Map(); this.inner = '#1c1233'; this.dress(LOOKS.white); }
  dress(look) { if (look === this.look) return; this.look = look; this.ink = look.ink; this.mixes.clear(); }
  // walls are never shaded: a large grey or tinted face would look like a coloured ground
  tint(name, tone = 1) { if (name === 'wall') tone = 1; if (this.mixes.size > 3000) this.mixes.clear(); const key = `${name}|${tone}`; let s = this.mixes.get(key); if (s) return s; const h = this.look[name] ?? COLOURS[name] ?? name; if (h[0] !== '#') return h; const a = rgb(h), d = rgb(this.inner); s = `rgb(${(tone < 0 ? mix(a, [255, 255, 255], 0.52) : tone === 0 ? mix(a, [255, 255, 255], 0.2) : mix(a, d, [0, 0, 0.13, 0.27, 0.4][tone])).join()})`; this.mixes.set(key, s); return s; }
  tone(n) { const { r, u, v } = this.view, d = dot(n, r) * LIGHT[0] + dot(n, u) * LIGHT[1] + dot(n, v) * LIGHT[2]; return d > 0.72 ? 0 : d > 0.16 ? 1 : d > -0.2 ? 2 : d > -0.55 ? 3 : 4; }
  reset() { this.c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0); }
  at(x, y, z) { const { r, u, scale } = this.view; return [this.view.x + (x * r[0] + y * r[1] + z * r[2]) * scale, this.view.y - (x * u[0] + y * u[1] + z * u[2]) * scale]; }

  frame(scene, view, w, h, ratio) {
    this.view = view; this.ratio = ratio; this.k = view.scale; this.line = Math.min(2.6, Math.max(1.15, view.scale * 0.52)); const { c } = this; scene.layout(view);
    this.reset(); c.fillStyle = this.look.paper; c.fillRect(0, 0, w, h); c.lineJoin = 'round'; c.lineCap = 'round'; if (scene.plate) this.plate(scene);
    let run = null; const flush = () => { if (run) this.wire(scene, run); run = null; };
    for (const it of scene.order) {
      if (it.off) continue;
      if (it.kind === 'wire') { if (run && run.rope === it.rope && (it.i === run.to || it.i + 1 === run.from)) { run.from = Math.min(run.from, it.i); run.to = Math.max(run.to, it.i + 1); } else { flush(); run = { rope: it.rope, from: it.i, to: it.i + 1 }; } continue; }
      flush(); if (it.kind === 'solid') this.solid(it); else this.blob(it);
      for (const m of it.marks) this.mark(it.g, m);
    }
    flush(); if (scene.night > 0.01) this.dusk(scene, w, h); for (const f of scene.fx) f(this, scene);
  }
  path(q) { const { c } = this; c.beginPath(); for (let i = 0; i < q.length; i++) i ? c.lineTo(q[i][0], q[i][1]) : c.moveTo(q[i][0], q[i][1]); c.closePath(); }

  // ---- the ground: a plate with holes, flat pictures and shadows on it ----
  plate(scene) {
    const { c } = this, p = scene.plate; p.low ??= p.outline.map(([x, y]) => [x, y, -p.thick]); const top = p.outline.map(([x, y]) => this.at(x, y, 0)), low = p.low.map(q => this.at(...q));
    this.path(hull([...top, ...low])); c.strokeStyle = this.ink; c.lineWidth = this.line * 2.4; c.stroke(); c.fillStyle = this.look.rim; c.fill(); this.path(top); c.fillStyle = this.look.plate; c.fill(); c.lineWidth = this.line * 0.8; c.stroke();
    c.save(); this.path(top); c.clip(); const flat = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] }, plane = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] };
    if (p.holes) this.mark(flat, { ...plane, draw: pen => pen.dots(p.holes, 0.75, 'hole') }, true); for (const draw of scene.floor) this.mark(flat, { ...plane, draw }, true);
    // shadows are hatched, as in print: the ground keeps its pure colour
    c.beginPath(); for (const it of scene.items) if (!it.off) this.cast(it); c.clip(); const xs = top.map(q => q[0]), ys = top.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), gap = Math.max(3.4, this.k * 1.05), rise = y1 - y0;
    c.beginPath(); for (let x = x0 - rise; x < x1; x += gap) { c.moveTo(x, y1); c.lineTo(x + rise, y0); } c.strokeStyle = this.look.castInk; c.lineWidth = Math.max(0.7, this.line * this.look.hatch); c.stroke(); c.restore();
  }
  cast(it) {
    if (it.shadow === false || (it.kind === 'wire' && it.i)) return; const { r, v } = this.view, l = Math.hypot(v[0], v[1]) || 1, lx = r[0] * 0.62 + v[0] / l * 0.1, ly = r[1] * 0.62 + v[1] / l * 0.1, drop = p => this.at(p[0] + lx * Math.max(0, p[2]), p[1] + ly * Math.max(0, p[2]), 0), { c } = this;
    if (it.kind === 'wire') return;
    const pts = it.kind === 'solid' ? it.p.map(drop) : it.p.flatMap(b => b.ring ? b.ring.map(drop) : circle(b.r, 14).map(([a, e]) => drop([b.c[0] + a, b.c[1] + e, b.c[2]]))), q = hull(pts); q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  }

  // ---- bodies ----
  solid(it) {
    const { c } = this, { q, front, s } = it, glass = it.alpha < 1, around = () => { c.beginPath(); for (const [a, b, f, g] of s.e) if (s.both || front[f] !== (g < 0 ? 0 : front[g])) { c.moveTo(q[a][0], q[a][1]); c.lineTo(q[b][0], q[b][1]); } c.strokeStyle = this.ink; };
    if (it.w && !glass) { around(); c.lineWidth = this.line * 2 * it.w; c.stroke(); } c.globalAlpha = it.alpha;
    const faces = []; s.f.forEach((f, i) => { if (front[i]) faces.push([f, it.n[i]]); });
    const style = ([f, n]) => { if (s.both && dot(n, this.view.v) < 0) n = n.map(x => -x); return this.tint(typeof it.c === 'string' ? it.c : it.c[f.k] ?? it.c.side, it.glow > 0.3 ? -1 : this.tone(n)); };
    const trace = f => { f.i.forEach((k, j) => j ? c.lineTo(q[k][0], q[k][1]) : c.moveTo(q[k][0], q[k][1])); c.closePath(); };
    if (s.concave) {
      const m = it.g.m, near = f => dot(place(m, f.m), this.view.v); faces.sort((a, b) => near(a[0]) - near(b[0]));
      for (const face of faces) { const [f] = face, k = s.f.indexOf(f); c.beginPath(); trace(f); c.fillStyle = style(face); c.fill(); c.beginPath(); for (const [a, b, g, h, crease] of s.e) if ((g === k || h === k) && (crease || front[g] !== front[h])) { c.moveTo(q[a][0], q[a][1]); c.lineTo(q[b][0], q[b][1]); } c.strokeStyle = this.inner; c.lineWidth = this.line * 0.62 * it.line; c.stroke(); }
    } else {
      const same = new Map(); for (const face of faces) { const k = style(face); if (!same.has(k)) same.set(k, []); same.get(k).push(face[0]); }
      for (const [k, list] of same) { c.beginPath(); for (const f of list) trace(f); c.fillStyle = k; c.fill(); if (!glass && list.length > 1) { c.strokeStyle = k; c.lineWidth = 0.7; c.stroke(); } }
      if (it.line) { c.beginPath(); for (const [a, b, f, g, crease] of s.e) if (crease && g >= 0 && front[f] && front[g]) { c.moveTo(q[a][0], q[a][1]); c.lineTo(q[b][0], q[b][1]); } c.strokeStyle = this.inner; c.lineWidth = this.line * 0.62 * it.line; c.stroke(); }
    }
    c.globalAlpha = 1; if (it.w && glass) { around(); c.lineWidth = this.line * it.w; c.stroke(); }
  }
  blob(it) {
    const { c } = this, r = Math.min(it.x1 - it.x0, it.y1 - it.y0) / 2, glass = it.alpha < 1; this.path(it.q);
    if (it.w) { c.strokeStyle = this.ink; c.lineWidth = this.line * (glass ? 1 : 2) * it.w; if (!glass) c.stroke(); } c.globalAlpha = it.alpha; c.fillStyle = this.tint(it.c, it.glow > 0.05 ? 1 : 3); c.fill();
    c.save(); c.clip(); const again = (dx, dy, tone) => { c.save(); c.translate(dx, dy); this.path(it.q); c.fillStyle = this.tint(it.c, tone); c.fill(); c.restore(); };
    if (it.glow > 0.05) { again(0, 0, 0); c.globalAlpha = it.glow; const x = (it.x0 + it.x1) / 2, y = (it.y0 + it.y1) / 2; c.translate(x, y); c.scale(0.62, 0.66); c.translate(-x, -y); this.path(it.q); c.fillStyle = '#fff'; c.fill(); } else again(-r * 0.3, -r * 0.22, 1);
    c.restore(); c.globalAlpha = 1;
    if (it.shine && it.glow <= 0.05) { c.beginPath(); c.ellipse(it.x0 + (it.x1 - it.x0) * 0.33, it.y0 + (it.y1 - it.y0) * 0.27, r * 0.17, r * 0.1, -0.7, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); }
    if (it.w && glass) { this.path(it.q); c.stroke(); }
  }
  wire(scene, { rope, from, to }) {
    const { c } = this, q = rope.q, quiet = scene.focus && scene.focus !== rope.id, w = Math.max(2, rope.w * this.k) * (scene.focus && !quiet ? 1.35 : 1), line = (style, width, cap) => { c.beginPath(); for (let i = from; i <= to; i++) i > from ? c.lineTo(q[i][0], q[i][1]) : c.moveTo(q[i][0], q[i][1]); c.lineCap = cap; c.strokeStyle = style; c.lineWidth = width; c.stroke(); c.lineCap = 'round'; };
    if (quiet) c.globalAlpha = 0.28; line(this.ink, w + this.line * 1.7, 'butt'); line(this.tint(rope.c, 1), w, 'round'); c.globalAlpha = 1;
  }
  mark(g, m, ground = false) {
    const n = aim(g.m, m.n); if (dot(n, this.view.v) < 1e-4) return; const l = Math.hypot(...n), { c, ratio } = this, o = place(g.m, m.o), u = place(g.m, m.o.map((x, i) => x + m.u[i])), v = place(g.m, m.o.map((x, i) => x + m.v[i])), O = this.at(...o), U = this.at(...u), V = this.at(...v);
    const set = () => c.setTransform(ratio * (U[0] - O[0]), ratio * (U[1] - O[1]), ratio * (V[0] - O[0]), ratio * (V[1] - O[1]), ratio * O[0], ratio * O[1]); set(); m.draw(new Pen(this, set, ground ? 1 : this.tone(n.map(x => x / l)), ground ? this.ink : this.inner)); this.reset();
  }

  // ---- night: a dark sheet over the picture, cut open where lamps shine ----
  dusk(scene, w, h) {
    const s = this.sheet ??= document.createElement('canvas'), k = Math.min(1, this.ratio) / 1.5, W = Math.ceil(w * k), H = Math.ceil(h * k); if (s.width !== W || s.height !== H) { s.width = W; s.height = H; }
    const d = s.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, W, H); d.fillStyle = this.look.paper; d.globalAlpha = scene.night; d.fillRect(0, 0, W, H); d.setTransform(k, 0, 0, k, 0, 0); d.globalCompositeOperation = 'destination-out';
    for (const l of scene.lamps) if (l.on > 0.02) { const [x, y, z] = l.g ? l.g.world(l.p) : l.p; for (const [size, a] of [[1, 0.5], [0.72, 0.62]]) { d.globalAlpha = a * Math.min(1, l.on * 1.15); d.beginPath(); circle(l.r * size, 40, x, y).forEach(([a2, b2], i) => { const q = this.at(a2, b2, 0); i ? d.lineTo(...q) : d.moveTo(...q); }); d.fill(); const q = this.at(x, y, z); d.beginPath(); d.arc(q[0], q[1], l.r * size * 0.55 * this.k, 0, 7); d.fill(); } }
    this.c.drawImage(s, 0, 0, w, h);
  }

  // ---- signs above the picture ----
  // light as a print shows it: a tinted disc and short rays
  glow([x, y], colour, strength, r) {
    if (strength < 0.03) return; const { c } = this, R = r * this.k, tint = this.tint(colour, 0); c.fillStyle = tint; for (const [s, a] of [[2.5, 0.16], [1.7, 0.24]]) { c.globalAlpha = a * strength; c.beginPath(); c.arc(x, y, R * s, 0, 7); c.fill(); }
    c.globalAlpha = Math.min(1, strength * 1.2); c.strokeStyle = this.tint(colour, 1); c.lineWidth = Math.max(1.5, this.line * 1.1); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + 0.3, s = Math.sin(a), k = Math.cos(a), e = i % 2 ? 0.28 : 0.52; c.moveTo(x + k * R * 1.45, y + s * R * 1.45); c.lineTo(x + k * R * (1.45 + e * strength + 0.12), y + s * R * (1.45 + e * strength + 0.12)); } c.stroke(); c.globalAlpha = 1;
  }
  // sound or radio: arcs that run outwards
  waves([x, y], colour, t, { from = -60, to = 60, r = 6, n = 3, gap = 5 } = {}) { const { c } = this; c.strokeStyle = this.tint(colour, 1); c.lineWidth = this.line * 1.25; for (let i = 0; i < n; i++) { const p = (i + t % 1) / n; c.globalAlpha = Math.sin(p * Math.PI); c.beginPath(); c.arc(x, y, (r + p * n * gap) * this.k, from * Math.PI / 180, to * Math.PI / 180); c.stroke(); } c.globalAlpha = 1; }
}
