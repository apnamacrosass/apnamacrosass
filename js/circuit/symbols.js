// The symbols of the parts as white print on the board. One unit is one step of the grid, the middle of the part is 0, 0.
// Every function draws in the resting position; turning and mirroring happens before. t(text, x, y, size) writes upright text.
export const LIGHT = { red: '#ff4236', orange: '#ff8c1f', yellow: '#ffd426', green: '#35e06c', 'pure green': '#1fe27c', blue: '#4b86ff', white: '#f6f8ff' };
const TAU = Math.PI * 2;

export const line = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
export const shape = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
export const ring = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } else c.stroke(); };
export const plate = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } };
const arrow = (c, x1, y1, x2, y2, s = 0.55) => { const a = Math.atan2(y2 - y1, x2 - x1); line(c, x1, y1, x2, y2); shape(c, x2, y2, x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45), x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45)); c.fillStyle = c.strokeStyle; c.fill(); };
const zigzag = c => line(c, -3, 0, -1.8, 0, -1.5, -0.75, -0.9, 0.75, -0.3, -0.75, 0.3, 0.75, 0.9, -0.75, 1.5, 0.75, 1.8, 0, 3, 0);
const legs = (c, a, b = -a) => { line(c, -3, 0, a, 0); line(c, b, 0, 3, 0); };

// A soft light around a lamp: strength 0 to about 1.2
const lights = new Map();
// The light around a lamp: painted once for each colour, then only stamped
function light(colour) {
  let s = lights.get(colour); if (s) return s; s = document.createElement('canvas'); s.width = s.height = 128; const c = s.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64), hex = k => Math.round(255 * k).toString(16).padStart(2, '0');
  g.addColorStop(0, colour + hex(0.85)); g.addColorStop(0.3, colour + hex(0.42)); g.addColorStop(1, colour + '00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); if (lights.size > 80) lights.clear(); lights.set(colour, s); return s;
}
export function glow(c, x, y, r, colour, much, look) {
  if (!(much > 0.02) || look.skin.paper) return; c.save(); c.globalCompositeOperation = look.skin.light ? 'source-over' : 'lighter'; c.globalAlpha *= Math.min(1, much); c.drawImage(light(colour), x - r, y - r, 2 * r, 2 * r); c.restore();
}
const bulb = (c, x, y, r, colour, s, look) => {
  const { skin } = look, g = s?.glow ?? 0; glow(c, x, y, r * 3.1, colour, g, look); ring(c, x, y, r, s?.burnt ? '#2b2b2e' : skin.paper ? '#fff' : colour + '4d');
  if (g > 0.02 && !skin.paper) { c.globalAlpha = Math.min(1, g); ring(c, x, y, r, colour); c.globalAlpha = Math.min(1, g * 0.9); ring(c, x, y, r * 0.55, '#ffffff'); c.globalAlpha = 1; } c.strokeStyle = skin.silk; ring(c, x, y, r);
};
const cross = (c, r) => { c.save(); c.strokeStyle = '#ff6b5e'; c.lineWidth = 0.3; line(c, -r, -r, r, r); line(c, -r, r, r, -r); c.restore(); };

export const SYMBOLS = {
  bat(c, p, look, t) { line(c, 0, -3, 0, -0.95); line(c, 0, 0.95, 0, 3); line(c, -1.3, -0.95, 1.3, -0.95); line(c, -1.3, 0.35, 1.3, 0.35); c.save(); c.lineWidth = 0.34; line(c, -0.62, -0.35, 0.62, -0.35); line(c, -0.62, 0.95, 0.62, 0.95); c.restore(); t('+', -1.25, -1.75, 1.1); },
  src(c, p, look, t) { line(c, 0, -3, 0, -1.8); line(c, 0, 1.8, 0, 3); ring(c, 0, 0, 1.8); t('+', 0, -0.85, 1.25); t('−', 0, 0.85, 1.25); },
  gen(c, p) {
    line(c, 0, -3, 0, -1.8); line(c, 0, 1.8, 0, 3); ring(c, 0, 0, 1.8); c.save(); c.rotate(-p.r * Math.PI / 2);
    if (p.v.wave === 'square') line(c, -1.05, 0.6, -1.05, -0.6, 0, -0.6, 0, 0.6, 1.05, 0.6, 1.05, -0.6); else if (p.v.wave === 'triangle') line(c, -1.1, 0, -0.55, -0.7, 0.55, 0.7, 1.1, 0); else { c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(-1.1 + i * 0.11, -0.7 * Math.sin(i / 20 * TAU)); c.stroke(); } c.restore();
  },
  gnd(c) { line(c, 0, 0, 0, 0.75); line(c, -1.05, 0.75, 1.05, 0.75); line(c, -0.66, 1.15, 0.66, 1.15); line(c, -0.26, 1.55, 0.26, 1.55); },
  res(c) { zigzag(c); },
  pot(c, p) { zigzag(c); const x = -1.5 + 3 * p.v.pos / 100; line(c, 0, 3, 0, 2.1, x, 2.1); arrow(c, x, 2.1, x, 0.75, 0.62); },
  ldr(c) { zigzag(c); arrow(c, -1.9, -2.3, -1, -1.25, 0.5); arrow(c, -0.8, -2.3, 0.1, -1.25, 0.5); },
  ntc(c) { zigzag(c); line(c, -1.7, 1.45, -1.05, 1.45, 1.35, -1.35); },
  cap(c, p, look, t) { legs(c, -0.36); c.save(); c.lineWidth = 0.24; line(c, -0.36, -1.15, -0.36, 1.15); if (p.v.kind === 'polar') { c.beginPath(); c.arc(2.2, 0, 1.9, Math.PI * 0.8, Math.PI * 1.2); c.stroke(); } else line(c, 0.36, -1.15, 0.36, 1.15); c.restore(); if (p.v.kind === 'polar') t('+', -1.15, -0.85, 0.95); },
  ind(c) { line(c, -3, 0, -2, 0); line(c, 2, 0, 3, 0); c.beginPath(); for (let i = 0; i < 4; i++) c.arc(-1.5 + i, 0, 0.5, Math.PI, 0); c.stroke(); },
  sw(c, p, look) { legs(c, -1.45); ring(c, -1.25, 0, 0.2); ring(c, 1.25, 0, 0.2); c.save(); c.lineWidth = 0.28; c.strokeStyle = look.on ? look.skin.live : c.strokeStyle; if (p.v.on) line(c, -1.25, -0.14, 1.4, -0.14); else line(c, -1.25, -0.1, 1.05, -1.3); c.restore(); },
  btn(c, p, look) { const down = look.s?.down, y = down ? -0.24 : -0.85; legs(c, -1.45); ring(c, -1.25, 0, 0.2); ring(c, 1.25, 0, 0.2); c.save(); c.strokeStyle = look.on ? look.skin.live : c.strokeStyle; c.lineWidth = 0.26; line(c, -1.45, y, 1.45, y); line(c, 0, y, 0, y - 0.7); plate(c, -0.8, y - 1.25, 1.6, 0.62, 0.2, c.strokeStyle); c.restore(); },
  rel(c, p, look) {
    const on = look.s?.on; c.save(); c.globalAlpha *= 0.65; plate(c, -3.2, -3, 7.2, 6, 0.3); c.stroke(); c.restore(); line(c, -2, -4, -2, -1); line(c, -2, 1, -2, 4); plate(c, -2.75, -1, 1.5, 2, 0.1); c.stroke(); line(c, -2.75, 1, -1.25, -1);
    line(c, 1, -4, 1, -1.6); line(c, 3, -4, 3, -1.6); line(c, 2, 4, 2, 1.6); ring(c, 1, -1.4, 0.18); ring(c, 3, -1.4, 0.18); ring(c, 2, 1.4, 0.18); c.save(); c.lineWidth = 0.28; if (look.on) c.strokeStyle = look.skin.live; line(c, 2, 1.25, on ? 2.85 : 1.15, -1.3); c.setLineDash([0.3, 0.25]); c.lineWidth = 0.12; line(c, -1.25, 0, on ? 2.4 : 1.6, 0); c.restore();
  },
  dio(c, p) { legs(c, -0.85, 0.85); shape(c, -0.85, -0.95, -0.85, 0.95, 0.8, 0); c.fillStyle = c.strokeStyle; c.fill(); c.lineWidth = 0.24; if (p.v.kind === 'sk') line(c, 1.25, -0.6, 1.25, -0.95, 0.85, -0.95, 0.85, 0.95, 0.45, 0.95, 0.45, 0.6); else line(c, 0.85, -0.95, 0.85, 0.95); },
  zen(c) { legs(c, -0.85, 0.85); shape(c, -0.85, -0.95, -0.85, 0.95, 0.8, 0); c.fillStyle = c.strokeStyle; c.fill(); c.lineWidth = 0.24; line(c, 1.3, -1.1, 0.85, -0.8, 0.85, 0.8, 0.4, 1.1); },
  led(c, p, look) {
    const s = look.s?.d; legs(c, -1.5); bulb(c, 0, 0, 1.5, LIGHT[p.v.colour], s, look); const dark = (s?.glow ?? 0) > 0.35 && !look.skin.paper; c.save(); if (dark) c.strokeStyle = '#1b1206'; line(c, -1.5, 0, -0.6, 0); line(c, 0.6, 0, 1.5, 0); shape(c, -0.6, -0.72, -0.6, 0.72, 0.6, 0); c.fillStyle = c.strokeStyle; c.fill(); c.lineWidth = 0.2; line(c, 0.62, -0.75, 0.62, 0.75); c.restore();
    if (s?.burnt) cross(c, 1); c.lineWidth = 0.13; arrow(c, 0.55, -1.75, 1.15, -2.6, 0.45); arrow(c, 1.35, -1.35, 1.95, -2.2, 0.45);
  },
  rgb(c, p, look, t) {
    const s = look.s ?? {}, g = ['r', 'g', 'b'].map(k => s[k]?.glow ?? 0), top = Math.max(...g), mix = top > 0.02 ? '#' + g.map(x => Math.round(255 * Math.min(1, (x / Math.max(top, 0.5)) ** 1.6)).toString(16).padStart(2, '0')).join('') : '#dfe7ee';
    line(c, -4, -2, -2.3, -2, -1.95, -1.65); line(c, -4, 0, -2.6, 0); line(c, -4, 2, -2.3, 2, -1.95, 1.65); line(c, 2.6, 0, 4, 0); bulb(c, 0, 0, 2.55, mix, { glow: top, burnt: false }, look); c.lineWidth = 0.12; [['r', -1.15, '#ff4236'], ['g', 0, '#1fe27c'], ['b', 1.15, '#4b86ff']].forEach(([k, y, col]) => { ring(c, -1.1, y, 0.38, s[k]?.burnt ? '#222' : col); c.strokeStyle = 'rgba(0,0,0,.55)'; ring(c, -1.1, y, 0.38); });
    c.strokeStyle = look.skin.silk; t('R', -3.4, -2.55, 0.72); t('G', -3.4, -0.55, 0.72); t('B', -3.4, 1.45, 0.72); t(p.v.kind === 'ca' ? '+' : '−', 3.4, -0.6, 0.95);
  },
  lamp(c, p, look) { const s = look.s, g = s?.glow ?? 0; legs(c, -1.75); glow(c, 0, 0, 6, '#ffcf7a', g, look); ring(c, 0, 0, 1.75, look.skin.paper ? '#fff' : s?.burnt ? '#2b2b2e' : '#fff4d833'); if (g > 0.02 && !look.skin.paper) { c.globalAlpha = Math.min(1, g); ring(c, 0, 0, 1.75, '#ffd98f'); c.globalAlpha = 1; } c.strokeStyle = look.skin.silk; ring(c, 0, 0, 1.75); c.save(); if (g > 0.45 && !look.skin.paper) c.strokeStyle = '#7a4300'; const d = 1.24; line(c, -d, -d, d, d); line(c, -d, d, d, -d); c.restore(); if (s?.burnt) cross(c, 0.8); },
  npn(c) { ring(c, 0, 0, 2); line(c, -3, 0, -0.75, 0); line(c, 1, -3, 1, -1.5, -0.75, -0.45); line(c, 1, 3, 1, 1.5); arrow(c, -0.75, 0.45, 1, 1.5, 0.62); c.lineWidth = 0.32; line(c, -0.75, -1.15, -0.75, 1.15); },
  pnp(c) { ring(c, 0, 0, 2); line(c, -3, 0, -0.75, 0); line(c, 1, -3, 1, -1.5); arrow(c, 1, -1.5, -0.62, -0.53, 0.62); line(c, 1, 3, 1, 1.5, -0.75, 0.45); c.lineWidth = 0.32; line(c, -0.75, -1.15, -0.75, 1.15); },
  mos(c) { ring(c, 0, 0, 2); line(c, -3, 0, -1.05, 0); line(c, -1.05, -0.95, -1.05, 0.95); line(c, 1, -3, 1, -0.95, -0.55, -0.95); line(c, 1, 3, 1, 0.95, -0.55, 0.95); line(c, 1, 0.95, 1, 0); arrow(c, 1, 0, -0.5, 0, 0.6); c.lineWidth = 0.28; line(c, -0.55, -1.25, -0.55, -0.65); line(c, -0.55, -0.3, -0.55, 0.3); line(c, -0.55, 0.65, -0.55, 1.25); },
  opa(c, p, look, t) { line(c, -4, -2, -3, -2); line(c, -4, 2, -3, 2); line(c, 3.2, 0, 4, 0); line(c, 0, -4, 0, -1.6); line(c, 0, 1.6, 0, 4); shape(c, -3, -3.2, -3, 3.2, 3.2, 0); c.fillStyle = look.skin.body; c.fill(); c.stroke(); t('−', -2.2, -1.9, 1.2); t('+', -2.2, 1.95, 1.2); },
  reg(c, p, look, t) { line(c, -4, 0, -3, 0); line(c, 3, 0, 4, 0); line(c, 0, 2, 0, 3); plate(c, -3, -2, 6, 4, 0.3, look.skin.chip); c.stroke(); t(`${p.v.volt} V`, 0, -0.75, 1.15, '#fff'); t('in', -2.2, 0.75, 0.75, '#cfd6da'); t('out', 2, 0.75, 0.75, '#cfd6da'); },
  mot(c, p, look, t) {
    legs(c, -1.9); ring(c, 0, 0, 1.9, look.skin.body); ring(c, 0, 0, 1.9); c.save(); c.rotate(look.s?.angle ?? 0.5); c.fillStyle = look.skin.paper ? '#ccc' : '#d8dee3'; for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.9, -0.35, 1.5, -1.15, 0.35, -1.6); c.bezierCurveTo(-0.35, -1.5, -0.25, -0.6, 0, 0); c.fill(); } c.restore(); ring(c, 0, 0, 0.34, look.skin.paper ? '#555' : '#59636b'); t('+', -2.5, -0.65, 0.85);
  },
  buz(c, p, look, t) { legs(c, -1.9); ring(c, 0, 0, 1.9, look.skin.chip); ring(c, 0, 0, 1.9); ring(c, 0, 0, 0.42, look.skin.paper ? '#fff' : '#000'); t('+', -2.5, -0.65, 0.85); if (look.s?.sound) { c.save(); c.strokeStyle = look.skin.live; c.lineWidth = 0.16; for (const r of [2.5, 3.1]) for (const a of [-Math.PI / 2, Math.PI / 2]) { c.beginPath(); c.arc(0, 0, r, a - 0.5, a + 0.5); c.stroke(); } c.restore(); } },
  vm: meter('V'), am: meter('A'),
  prb(c, p, look) { const l = look.s?.level; shape(c, 0, 0, -0.3, -1.1, 0.3, -1.1); c.fillStyle = look.skin.paper ? '#fff' : '#cfd6da'; c.fill(); c.stroke(); plate(c, -0.75, -6, 1.5, 4.9, 0.4, look.skin.chip); c.stroke(); for (const [k, y, col] of [['high', -5.1, LIGHT.red], ['low', -4, LIGHT.green]]) { glow(c, 0, y, 1.7, col, look.on && l === k ? 1 : 0, look); ring(c, 0, y, 0.4, look.on && l === k ? col : col + '3d'); } },
  dot(c, p, look) { ring(c, 0, 0, 0.34, look.skin.tin); },
};
function meter(letter) { return (c, p, look, t) => { legs(c, -1.75); ring(c, 0, 0, 1.75, look.skin.body); ring(c, 0, 0, 1.75); t(letter, 0, 0.02, 1.7); t('+', -2.4, -0.65, 0.85); }; }
