// Bigger parts that lie on the board as real things: Arduino, displays, chips, servo, oscilloscope.
import { ring, plate, shape, line, glow, LIGHT } from './symbols.js';
import { glyph } from '../arduino/lib/font.js';
import { PARTS } from './parts.js';

const SMALL = '600 0.78px Inter, sans-serif', word = (c, s, x, y, font, colour, align = 'center') => { c.font = font; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
const stubs = (c, p, look, to) => { c.save(); c.strokeStyle = look.skin.paper ? '#111' : '#b9c0c4'; for (const [, x, y, way] of PARTS[p.t].pins) if (way % 2) line(c, x, y, x, Math.sign(y) * to); else line(c, x, y, Math.sign(x) * to, y); c.restore(); };
const upright = (c, s, x, y, colour, size = 0.78, up = true) => { c.save(); c.translate(x, y); c.rotate(-Math.PI / 2); word(c, s, 0, 0, `600 ${size}px Inter, sans-serif`, colour, up ? 'left' : 'right'); c.restore(); };
const SEG = { a: [-1, -2, 1, -2], b: [1, -2, 1, 0], c: [1, 0, 1, 2], d: [-1, 2, 1, 2], e: [-1, 0, -1, 2], f: [-1, -2, -1, 0], g: [-1, 0, 1, 0] };

export const MODULES = {
  uno(c, p, look) {
    const { skin, s, on } = look, paper = skin.paper, ink = paper ? '#111' : '#f3fbff', board = paper ? '#fff' : skin.uno;
    shape(c, -13, -8.4, -12.4, -9, 12.2, -9, 13, -8.2, 13, 5.6, 12.2, 6.6, 12.2, 8.2, 11.4, 9, -12.4, 9, -13, 8.4); c.fillStyle = board; c.fill(); c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.35)'; c.lineWidth = 0.1; c.stroke();
    c.lineWidth = 0.1; plate(c, -14.3, -6.2, 4.7, 4.2, 0.15, paper ? '#ddd' : '#c3c9cd'); c.stroke(); plate(c, -14.3, -6.2, 4.7, 0.5, 0.1, 'rgba(0,0,0,.18)'); plate(c, -13.8, 4, 5, 3.6, 0.35, paper ? '#eee' : '#15171a'); c.stroke();
    // headers
    for (const [x, y, w] of [[-6.5, -9, 10], [4.5, -9, 8], [-1.5, 8, 6], [5.5, 8, 6]]) plate(c, x, y, w, 1, 0.1, paper ? '#ccc' : '#101214');
    for (const [n, x, y] of PARTS.uno.pins) { const top = y < 0; c.fillStyle = paper ? '#fff' : '#000'; c.fillRect(x - 0.2, top ? -8.7 : 8.3, 0.4, 0.4); const name = n.replace('GND2', 'GND').replace('GND3', 'GND').replace('3V3', '3.3V').replace('RST', 'RESET'); upright(c, [3, 5, 6, 9, 10, 11].includes(+n) && /^\d+$/.test(n) ? `~${n}` : name, x, top ? -7.75 : 7.75, ink, 0.82, !top); }
    word(c, 'digital pins', 4, -4.55, '500 0.72px Inter, sans-serif', ink); word(c, 'power', 1.6, 4.55, '500 0.72px Inter, sans-serif', ink); word(c, 'analog in', 8.5, 4.55, '500 0.72px Inter, sans-serif', ink);
    // the chip, its clock and the reset button
    plate(c, 0.6, 0.6, 11, 2.7, 0.15, paper ? '#e6e6e6' : '#15171a'); for (let i = 0; i < 14; i++) { c.fillStyle = paper ? '#777' : '#aeb6bb'; c.fillRect(1.05 + i * 0.76, 0.2, 0.32, 0.4); c.fillRect(1.05 + i * 0.76, 3.3, 0.32, 0.4); } ring(c, 0.6, 1.95, 0.42, board); word(c, 'ATmega328P', 6.4, 1.95, '500 0.85px Inter, sans-serif', paper ? '#222' : '#aab3b8');
    plate(c, -4.9, 0.7, 1.4, 3.2, 0.6, paper ? '#ddd' : '#c3c9cd'); plate(c, -9.4, -8.6, 1.9, 1.9, 0.2, paper ? '#ddd' : '#c3c9cd'); ring(c, -8.45, -7.65, 0.55, paper ? '#888' : '#b8402f');
    word(c, 'Arduino Uno', 4.4, -2.6, '700 1.5px Archivo, sans-serif', ink);
    // little lights: power, pin 13, serial port
    const light = (x, y, name, colour, much) => { glow(c, x, y, 2.1, colour, much, look); plate(c, x - 0.36, y - 0.22, 0.72, 0.44, 0.08, much > 0.05 && !paper ? colour : paper ? '#fff' : '#e9ebe4'); word(c, name, x + 0.75, y, '600 0.68px Inter, sans-serif', ink, 'left'); };
    light(-8, -3.6, 'L', '#ffb02e', on ? s?.l ?? 0 : 0); light(-8, -2.4, 'TX', '#ffb02e', on && look.talk ? 1 : 0); light(-8, -1.2, 'ON', '#4be36e', on ? 1 : 0);
  },
  lcd(c, p, look) {
    const { skin, s, on } = look, paper = skin.paper, show = s?.show, lit = on && s?.on && (show?.light ?? true); stubs(c, p, look, 13); plate(c, -13, -6, 26, 12, 0.4, paper ? '#fff' : '#0b3a2c'); c.lineWidth = 0.1; c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.35)'; c.stroke();
    for (const [n, , y] of PARTS.lcd.pins) word(c, n.toUpperCase(), -12.7, y, '600 0.72px Inter, sans-serif', paper ? '#111' : '#f3fbff', 'left');
    plate(c, -10.6, -4.6, 22.6, 9.2, 0.3, paper ? '#eee' : '#14181b'); plate(c, -9.6, -3.1, 20.6, 6.2, 0.15, paper ? '#fff' : lit ? '#a9cf3f' : '#5a6b32'); const u = 20.6 / 16 / 6, x0 = -9.6 + u * 0.7, y0 = -2.75;
    c.fillStyle = paper ? '#ddd' : lit ? '#9cc237' : '#526330'; for (let r = 0; r < 2; r++) for (let k = 0; k < 16; k++) c.fillRect(x0 + k * u * 6, y0 + r * 3, u * 5, u * 8 * 1.5);
    if (show) { c.fillStyle = paper ? '#000' : '#17240a'; for (let r = 0; r < Math.min(2, show.codes.length); r++) for (let k = 0; k < 16; k++) { const code = show.codes[r][k]; if (code === 32) continue; const rows = code < 16 ? show.glyphs[code & 7] : code === 255 ? [31, 31, 31, 31, 31, 31, 31, 31] : glyph(code === 0xdf ? 176 : code); rows.forEach((bits, j) => { for (let i = 0; i < 5; i++) if (bits & 16 >> i) c.fillRect(x0 + (k * 6 + i) * u, y0 + r * 3 + j * u * 1.5, u * 0.94, u * 1.42); }); } if (show.cursor && show.cursor[1] < 2 && show.cursor[0] < 16) c.fillRect(x0 + show.cursor[0] * 6 * u, y0 + show.cursor[1] * 3 + 7 * u * 1.5, u * 5, u * 1.2); }
  },
  oled(c, p, look) {
    const { skin, s } = look, paper = skin.paper, show = s?.show; stubs(c, p, look, 6); plate(c, -6, -6, 12, 12, 0.6, paper ? '#fff' : '#16324a'); c.lineWidth = 0.1; c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.35)'; c.stroke(); for (const [n, x] of PARTS.oled.pins) word(c, n.toUpperCase(), x, -5.35, '600 0.62px Inter, sans-serif', paper ? '#111' : '#f3fbff');
    plate(c, -5.7, -4.6, 11.4, 8.4, 0.2, paper ? '#eee' : '#0a0c0e'); c.fillStyle = paper ? '#fff' : '#000'; c.fillRect(-5.4, -4, 10.8, 5.4);
    if (show?.pixels && !paper) { const pic = picture(show); c.imageSmoothingEnabled = false; c.drawImage(pic, -5.4, -4, 10.8, 5.4); c.imageSmoothingEnabled = true; }
  },
  mat(c, p, look) {
    const { skin, s } = look, paper = skin.paper, rows = s?.show; stubs(c, p, look, 7); plate(c, -7, -7, 14, 14, 0.3, paper ? '#fff' : '#121417'); c.lineWidth = 0.1; c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.35)'; c.stroke(); for (const [n, , y] of PARTS.mat.pins) word(c, n.toUpperCase(), -6.75, y, '600 0.62px Inter, sans-serif', paper ? '#111' : '#f3fbff', 'left');
    for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const x = -3.9 + k * 1.42, y = -4.97 + r * 1.42, on = rows && rows[r] & 128 >> k; if (on) { glow(c, x, y, 1.5, '#ff3b30', 0.7, look); ring(c, x, y, 0.56, '#ff5a4d'); ring(c, x, y, 0.26, '#ffd9d4'); } else ring(c, x, y, 0.56, paper ? '#ddd' : '#3a2322'); }
  },
  seg(c, p, look) {
    const { skin, s = {} } = look, paper = skin.paper, col = LIGHT[p.v.colour]; stubs(c, p, look, 5); plate(c, -4, -5, 8, 10, 0.35, paper ? '#fff' : '#15171a'); c.lineWidth = 0.1; c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.4)'; c.stroke();
    for (const [n, x, y] of PARTS.seg.pins) word(c, n === 'c1' || n === 'c2' ? (p.v.kind === 'ca' ? '+' : '−') : n, x, y > 0 ? 4.45 : -4.45, SMALL, paper ? '#111' : '#cdd5d9');
    c.save(); c.transform(1, 0, -0.1, 1, -0.2, 0); c.scale(1.5, 1.55); c.lineCap = 'butt'; for (const [k, [a, b, x, y]] of Object.entries(SEG)) { const g = s?.[k]?.glow ?? 0, h = b === y; c.beginPath(); const q = 0.17, e = 0.1; if (h) { c.moveTo(a + e, b); c.lineTo(a + e + q, b - q); c.lineTo(x - e - q, b - q); c.lineTo(x - e, b); c.lineTo(x - e - q, b + q); c.lineTo(a + e + q, b + q); } else { c.moveTo(a, b + e); c.lineTo(a + q, b + e + q); c.lineTo(a + q, y - e - q); c.lineTo(a, y - e); c.lineTo(a - q, y - e - q); c.lineTo(a - q, b + e + q); } c.closePath(); c.fillStyle = paper ? '#ddd' : s?.[k]?.burnt ? '#2b2b2e' : '#34292a'; c.fill(); if (g > 0.03 && !paper) { c.globalAlpha = Math.min(1, g); c.shadowColor = col; c.shadowBlur = 0; c.fillStyle = col; c.fill(); c.globalAlpha = 1; glow(c, (a + x) / 2, (b + y) / 2, 1.1, col, g * 0.35, look); } } c.restore(); { const g = s?.dp?.glow ?? 0; ring(c, 2.6, 3.2, 0.32, g > 0.03 && !paper ? col : paper ? '#ddd' : '#34292a'); }
  },
  bar(c, p, look) { const { skin, s = {} } = look, paper = skin.paper, col = LIGHT[p.v.colour]; stubs(c, p, look, 2); plate(c, -6, -2, 11, 4, 0.25, paper ? '#fff' : '#15171a'); c.lineWidth = 0.1; c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.4)'; c.stroke(); for (let i = 1; i <= 10; i++) { const g = s?.[i]?.glow ?? 0, x = -6 + i; glow(c, x, 0, 2, col, g * 0.8, look); plate(c, x - 0.34, -1.35, 0.68, 2.7, 0.1, paper ? '#ddd' : '#34302a'); if (g > 0.03 && !paper) { c.globalAlpha = Math.min(1, g); plate(c, x - 0.34, -1.35, 0.68, 2.7, 0.1, col); c.globalAlpha = 1; } } },
  t555(c, p, look, t) {
    const { skin, on, s } = look; stubs(c, p, look, 4); plate(c, -4, -4, 8, 8, 0.3, skin.chip); c.lineWidth = 0.1; c.stroke(); for (const [n, x, y] of [['VCC', -1, -3.3], ['RST', 1, -3.3], ['DIS', -2.9, -2], ['THR', -2.9, 0], ['TRG', -2.9, 2], ['OUT', 2.8, 0], ['CTL', 2.8, 2], ['GND', 0, 3.3]]) t(n, x, y, 0.68, skin.paper ? '#111' : '#cfd6da'); t('555', 0.1, -1.4, 1.35, skin.paper ? '#111' : '#fff');
    if (on) { glow(c, 2.8, -1.2, 1.4, '#ffb02e', s?.on ? 1 : 0, look); ring(c, 2.8, -1.2, 0.3, s?.on ? '#ffb02e' : '#4a4032'); }
  },
  srv(c, p, look, t) {
    const { skin, s } = look, paper = skin.paper, deg = s?.deg ?? 90; for (const [n, x, y] of PARTS.srv.pins) { c.strokeStyle = paper ? '#111' : n === 's' ? '#f0a53a' : n === '+' ? '#e5533d' : '#6b4a35'; c.lineWidth = 0.28; line(c, x, y, -5.4, y, -5, 1 + y * 0.35); }
    c.lineWidth = 0.1; c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.4)'; plate(c, -5, -0.6, 10, 4.2, 0.35, paper ? '#fff' : '#2456a6'); c.stroke(); ring(c, 1.4, 1.2, 1.5, paper ? '#eee' : '#1b4486'); c.save(); c.translate(1.4, 1.2); c.rotate(-deg * Math.PI / 180); plate(c, -0.9, -0.5, 4.9, 1, 0.5, paper ? '#fff' : '#f2f4f6'); c.stroke(); for (const x of [1.6, 2.5, 3.4]) ring(c, x, 0, 0.16, '#8a949b'); c.restore(); ring(c, 1.4, 1.2, 0.36, '#8a949b'); if (look.on) t(`${Math.round(deg)}°`, -2.6, 1.6, 1.15, paper ? '#111' : '#fff');
  },
  osc(c, p, look) {
    const { skin, trace, on } = look, paper = skin.paper; stubs(c, p, look, 4); plate(c, -7, -4, 14, 8, 0.45, paper ? '#fff' : '#23282d'); c.lineWidth = 0.1; c.strokeStyle = paper ? '#111' : 'rgba(255,255,255,.4)'; c.stroke(); plate(c, -6.5, -3.55, 13, 6.4, 0.2, paper ? '#fff' : '#06110d');
    c.strokeStyle = paper ? '#ccc' : 'rgba(140,220,180,.22)'; c.lineWidth = 0.05; c.beginPath(); for (let i = 1; i < 10; i++) { c.moveTo(-6.5 + i * 1.3, -3.55); c.lineTo(-6.5 + i * 1.3, 2.85); } for (let i = 1; i < 8; i++) { c.moveTo(-6.5, -3.55 + i * 0.8); c.lineTo(6.5, -3.55 + i * 0.8); } c.stroke();
    word(c, '1', -4, 3.45, SMALL, paper ? '#111' : '#ffd84d'); word(c, '2', 0, 3.45, SMALL, paper ? '#111' : '#6db8ff'); word(c, 'GND', 4, 3.45, '600 0.7px Inter, sans-serif', paper ? '#111' : '#e8eef0'); if (on && trace) { c.save(); c.beginPath(); c.rect(-6.5, -3.55, 13, 6.4); c.clip(); trace(c, p.id, -6.5, -3.55, 13, 6.4); c.restore(); }
  },
};

// The 128 × 64 dots of the OLED as a small picture; made anew only when the program shows something new
const done = new WeakMap();
function picture(show) { let pic = done.get(show); if (!pic) { pic = document.createElement('canvas'); pic.width = show.w; pic.height = show.h; const g = pic.getContext('2d'), data = g.createImageData(show.w, show.h), all = new Uint32Array(data.data.buffer); for (let i = 0; i < all.length; i++) all[i] = show.pixels[i] ? 0xffffe9d6 : 0xff000000; g.putImageData(data, 0, 0); done.set(show, pic); } return pic; }
