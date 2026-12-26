// Displays: LiquidCrystal (also over I2C) and the OLED display Adafruit_SSD1306.
import { read } from './define.js';
import { glyph } from './font.js';

// ---- text display: 80 places of memory, of which the glass shows a window ----
const SPECIAL = { 0x5c: '¥', 0x7e: '→', 0x7f: '←', 0xa0: ' ', 0xdf: '°', 0xe0: 'α', 0xe1: 'ä', 0xe2: 'β', 0xe3: 'ε', 0xe4: 'µ', 0xe8: '√', 0xee: 'ñ', 0xef: 'ö', 0xf2: 'θ', 0xf4: 'Ω', 0xf5: 'ü', 0xf6: 'Σ', 0xf7: 'π', 0xfd: '÷', 0xff: '█' };
const sign = c => c < 16 ? '▪' : SPECIAL[c] ?? (c < 128 ? c < 32 ? ' ' : String.fromCharCode(c) : c > 0xa0 && c < 0xdf ? String.fromCharCode(0xff61 + c - 0xa1) : ' ');
const starts = o => [0, 64, o.cols, 64 + o.cols];
function show(m, o) {
  if (!o.on) return; const codes = []; for (let r = 0; r < o.rows; r++) { const base = starts(o)[r] & 64, from = starts(o)[r] & 63; codes.push(Array.from({ length: o.cols }, (_, c) => o.visible ? o.ram[base + (from + c + o.shift + 80) % 40] : 32)); }
  // second value for pages that want to draw the own characters 0 to 7: their dots and the raw codes
  m.hw.lcd?.(codes.map(r => r.map(sign).join('')), { codes, glyphs: o.own, cursor: o.cursor || o.blink ? [o.at & 63, o.at & 64 ? 1 : 0] : null, light: o.light });
}
const lcd = (cols, rows, more) => ({ cols, rows, ram: new Uint8Array(128).fill(32), at: 0, shift: 0, dir: 1, auto: false, on: false, visible: true, light: true, cursor: false, blink: false, own: Array.from({ length: 8 }, () => new Array(8).fill(0)), ...more });
function type(m, o, s) {
  if (!o.on) { m.note('The display is not started. Write lcd.begin(16, 2); or lcd.init(); in setup().'); return s.length; }
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); o.ram[o.at] = c; o.at = o.dir > 0 ? (o.at === 39 ? 64 : o.at === 103 ? 0 : o.at + 1) : (o.at === 64 ? 39 : o.at === 0 ? 103 : o.at - 1); if (o.auto) o.shift = (o.shift + o.dir + 40) % 40; if (c >= 0xc0 && i + 1 < s.length && s.charCodeAt(i + 1) >= 0x80 && s.charCodeAt(i + 1) < 0xc0) m.note('This display knows only simple letters. Write lcd.print((char)223); for the sign °.'); }
  show(m, o); return s.length;
}
const set = (o, more) => (m, x) => { Object.assign(x, more); show(m, x); };
const start = (m, o, c, r) => { if (c) Object.assign(o, { cols: c, rows: Math.min(4, r) }); o.on = true; o.ram.fill(32); o.at = 0; o.shift = 0; o.pins?.forEach(p => m.output(p)); show(m, o); m.sleep(50000); };
const screen = {
  'begin(int columns=0, int rows=2, int size=0)': start, 'init()': (m, o) => start(m, o), 'clear()': (m, o) => { o.ram.fill(32); o.at = 0; o.shift = 0; show(m, o); m.sleep(2000); }, 'home()': (m, o) => { o.at = 0; o.shift = 0; show(m, o); m.sleep(2000); },
  'setCursor(int column, int row)': (m, o, c, r) => { if (r >= o.rows) r = o.rows - 1; if (c < 0 || r < 0) m.stop('setCursor(column, row) counts from 0.'); o.at = Math.min(103, starts(o)[r] + c); }, 'createChar(int number, ptr dots)': (m, o, n, a) => { o.own[n & 7] = Array.from(m.U8.subarray(a, a + 8), x => x & 31); show(m, o); },
  'backlight()': set(0, { light: true }), 'noBacklight()': set(0, { light: false }), 'setBacklight(int on)': (m, o, v) => { o.light = !!v; show(m, o); }, 'display()': set(0, { visible: true }), 'noDisplay()': set(0, { visible: false }), 'cursor()': set(0, { cursor: true }), 'noCursor()': set(0, { cursor: false }), 'blink()': set(0, { blink: true }), 'noBlink()': set(0, { blink: false }),
  'scrollDisplayLeft()': (m, o) => { o.shift = (o.shift + 1) % 40; show(m, o); }, 'scrollDisplayRight()': (m, o) => { o.shift = (o.shift + 39) % 40; show(m, o); }, 'autoscroll()': (m, o) => { o.auto = true; }, 'noAutoscroll()': (m, o) => { o.auto = false; }, 'leftToRight()': (m, o) => { o.dir = 1; }, 'rightToLeft()': (m, o) => { o.dir = -1; },
};
const LiquidCrystal = { name: 'LiquidCrystal', from: ['LiquidCrystal.h'], out: { run: type, us: [300, 200] }, does: read(screen, { setCursor: [100, 60] }), make: read({ 'LiquidCrystal(int rs, int enable, int d4, int d5, int d6, int d7)': (m, ...pins) => lcd(16, 2, { pins }), 'LiquidCrystal(int rs, int rw, int enable, int d4, int d5, int d6, int d7)': (m, ...pins) => lcd(16, 2, { pins }) }).get('LiquidCrystal') };
const LiquidCrystal_I2C = { ...LiquidCrystal, name: 'LiquidCrystal_I2C', from: ['LiquidCrystal_I2C.h'], make: read({ 'LiquidCrystal_I2C(int address, int columns, int rows)': (m, a, c, r) => { (m.i2c ??= new Set()).add(a); return lcd(c, Math.min(4, r)); } }).get('LiquidCrystal_I2C') };

// ---- OLED: one byte per dot, drawn into memory and shown by display() ----
const dot = (o, x, y, c) => { if (x < 0 || y < 0 || x >= o.w || y >= o.h) return; if (o.turn === 2) { x = o.w - 1 - x; y = o.h - 1 - y; } const i = y * o.w + x; o.px[i] = c === 2 ? o.px[i] ^ 1 : c ? 1 : 0; };
const box = (o, x, y, w, h, c) => { for (let j = Math.max(0, y); j < Math.min(o.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(o.w, x + w); i++) dot(o, i, j, c); };
function line(o, x0, y0, x1, y1, c) { const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0); if (steep) [x0, y0, x1, y1] = [y0, x0, y1, x1]; if (x0 > x1) [x0, x1, y0, y1] = [x1, x0, y1, y0]; const dx = x1 - x0, dy = Math.abs(y1 - y0), up = y0 < y1 ? 1 : -1; let e = dx >> 1; for (; x0 <= x1; x0++) { steep ? dot(o, y0, x0, c) : dot(o, x0, y0, c); e -= dy; if (e < 0) { y0 += up; e += dx; } } }
// the eight mirrored arcs of a circle; part chooses quarters: 1 upper left, 2 upper right, 4 lower right, 8 lower left
function arcs(r, f) { let e = 1 - r, x = 0, y = r; while (x <= y) { f(x, y); x++; if (e < 0) e += 2 * x + 1; else { y--; e += 2 * (x - y) + 1; } } }
const ring = (o, x, y, r, c, part = 15, w = 0, h = 0) => { const seen = new Set(), put = (a, b) => { const k = a * 4096 + b; if (!seen.has(k)) { seen.add(k); dot(o, a, b, c); } }; arcs(r, (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { if (part & 1) put(x - p, y - q); if (part & 2) put(x + w + p, y - q); if (part & 4) put(x + w + p, y + h + q); if (part & 8) put(x - p, y + h + q); } }); };
const disc = (o, x, y, r, c, w = 0, h = 0) => { const wide = new Array(r + 1).fill(0); arcs(r, (a, b) => { wide[b] = Math.max(wide[b], a); wide[a] = Math.max(wide[a], b); }); for (let j = -r; j <= r + h; j++) { const d = j < 0 ? -j : j > h ? j - h : 0, k = wide[Math.min(r, d)]; box(o, x - k, y + j, 2 * k + 1 + w, 1, c); } };
function fillTri(o, x0, y0, x1, y1, x2, y2, c) { const p = [[x0, y0], [x1, y1], [x2, y2]].sort((a, b) => a[1] - b[1]); for (let y = p[0][1]; y <= p[2][1]; y++) { const xs = []; for (const [a, b] of [[p[0], p[1]], [p[1], p[2]], [p[0], p[2]]]) if (y >= a[1] && y <= b[1]) { if (a[1] === b[1]) xs.push(a[0], b[0]); else xs.push(a[0] + Math.trunc((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))); } const a = Math.min(...xs), b = Math.max(...xs); box(o, a, y, b - a + 1, 1, c); } }
function letter(o, x, y, code, c, back, sx, sy = sx) { const rows = glyph(code); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const on = j < 7 && i < 5 && rows[j] >> (4 - i) & 1; if (on) box(o, x + i * sx, y + j * sy, sx, sy, c); else if (back !== c) box(o, x + i * sx, y + j * sy, sx, sy, back); } }
function word(m, o, s) { for (const ch of s) { const code = ch.charCodeAt(0); if (code === 10) { o.x = 0; o.y += 8 * o.sy; } else if (code !== 13 && code !== 0xc2) { if (o.wrap && o.x + 6 * o.sx > o.w) { o.x = 0; o.y += 8 * o.sy; } letter(o, o.x, o.y, code, o.ink, o.paper, o.sx, o.sy); o.x += 6 * o.sx; } } return s.length; }
const ready = (m, o) => { if (!o.on) m.stop('The OLED display is not started. Write display.begin(SSD1306_SWITCHCAPVCC, 0x3C); in setup().'); };
const oled = (m, w, h) => ({ w, h, px: new Uint8Array(w * h), x: 0, y: 0, sx: 1, sy: 1, ink: 1, paper: 1, wrap: true, on: false, turn: 0, back: false });
const draw = f => (m, o, ...a) => { f(o, ...a); };
const GFX = {
  name: 'Adafruit_SSD1306', from: ['Adafruit_SSD1306.h'], out: { run: word, us: [80, 5] },
  make: read({ 'Adafruit_SSD1306(int width, int height, TwoWire wire=0, int reset=-1, ulong clock=0, ulong clock2=0)': oled, 'Adafruit_SSD1306(int width, int height, int data, int clock, int dc, int reset, int cs)': oled, 'Adafruit_SSD1306(int reset)': m => oled(m, 128, 64) }).get('Adafruit_SSD1306'),
  does: read({
    'begin(int voltage=2, int address=60, bool reset=1, bool periph=1):bool': (m, o, v, a) => { (m.i2c ??= new Set()).add(a); o.on = true; m.sleep(20000); return 1; },
    'display()': (m, o) => { ready(m, o); m.hw.oled?.({ w: o.w, h: o.h, pixels: o.back ? o.px.map(x => x ^ 1) : o.px.slice() }); m.sleep(m.avr ? 25000 : 24000); }, 'clearDisplay()': (m, o) => { o.px.fill(0); }, 'fillScreen(int color)': (m, o, c) => box(o, 0, 0, o.w, o.h, c), 'invertDisplay(bool on)': (m, o, v) => { o.back = !!v; m.hw.oled?.({ w: o.w, h: o.h, pixels: v ? o.px.map(x => x ^ 1) : o.px.slice() }); }, 'dim(bool on)': () => {}, 'setRotation(int turn)': (m, o, r) => { o.turn = r & 2; }, 'cp437(bool on=1)': () => {},
    'width():int': (m, o) => o.w, 'height():int': (m, o) => o.h, 'setCursor(int x, int y)': (m, o, x, y) => { o.x = x; o.y = y; }, 'getCursorX():int': (m, o) => o.x, 'getCursorY():int': (m, o) => o.y, 'setTextSize(int size)': (m, o, s) => { o.sx = o.sy = Math.max(1, s); }, 'setTextSize(int x, int y)': (m, o, x, y) => { o.sx = Math.max(1, x); o.sy = Math.max(1, y); }, 'setTextColor(int color)': (m, o, c) => { o.ink = o.paper = c; }, 'setTextColor(int color, int back)': (m, o, c, b) => { o.ink = c; o.paper = b; }, 'setTextWrap(bool on)': (m, o, v) => { o.wrap = !!v; },
    'drawPixel(int x, int y, int color)': draw(dot), 'getPixel(int x, int y):bool': (m, o, x, y) => o.px[y * o.w + x] ?? 0, 'drawLine(int x0, int y0, int x1, int y1, int color)': draw(line), 'drawFastHLine(int x, int y, int width, int color)': draw((o, x, y, w, c) => box(o, x, y, w, 1, c)), 'drawFastVLine(int x, int y, int height, int color)': draw((o, x, y, h, c) => box(o, x, y, 1, h, c)),
    'drawRect(int x, int y, int width, int height, int color)': draw((o, x, y, w, h, c) => { box(o, x, y, w, 1, c); box(o, x, y + h - 1, w, 1, c); box(o, x, y + 1, 1, h - 2, c); box(o, x + w - 1, y + 1, 1, h - 2, c); }), 'fillRect(int x, int y, int width, int height, int color)': draw(box),
    'drawCircle(int x, int y, int radius, int color)': draw((o, x, y, r, c) => ring(o, x, y, r, c)), 'fillCircle(int x, int y, int radius, int color)': draw((o, x, y, r, c) => disc(o, x, y, r, c)),
    'drawRoundRect(int x, int y, int width, int height, int radius, int color)': draw((o, x, y, w, h, r, c) => { r = Math.min(r, w >> 1, h >> 1); box(o, x + r, y, w - 2 * r, 1, c); box(o, x + r, y + h - 1, w - 2 * r, 1, c); box(o, x, y + r, 1, h - 2 * r, c); box(o, x + w - 1, y + r, 1, h - 2 * r, c); if (r) ring(o, x + r, y + r, r, c, 15, w - 2 * r - 1, h - 2 * r - 1); }), 'fillRoundRect(int x, int y, int width, int height, int radius, int color)': draw((o, x, y, w, h, r, c) => { r = Math.min(r, (w - 1) >> 1, (h - 1) >> 1); disc(o, x + r, y + r, r, c, w - 2 * r - 1, h - 2 * r - 1); }),
    'drawTriangle(int x0, int y0, int x1, int y1, int x2, int y2, int color)': draw((o, a, b, c, d, e, f, k) => { line(o, a, b, c, d, k); line(o, c, d, e, f, k); line(o, e, f, a, b, k); }), 'fillTriangle(int x0, int y0, int x1, int y1, int x2, int y2, int color)': draw(fillTri),
    'drawBitmap(int x, int y, ptr dots, int width, int height, int color)': (m, o, x, y, a, w, h, c) => { const row = w + 7 >> 3; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m.U8[a + j * row + (i >> 3)] >> (7 - (i & 7)) & 1) dot(o, x + i, y + j, c); }, 'drawBitmap(int x, int y, ptr dots, int width, int height, int color, int back)': (m, o, x, y, a, w, h, c, b) => { const row = w + 7 >> 3; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(o, x + i, y + j, m.U8[a + j * row + (i >> 3)] >> (7 - (i & 7)) & 1 ? c : b); },
    'drawChar(int x, int y, uchar sign, int color, int back, int size)': draw((o, x, y, s, c, b, z) => letter(o, x, y, s, c, b, Math.max(1, z))),
    'getTextBounds(str text, int x, int y, ptr left, ptr top, ptr width, ptr height)': (m, o, s, x, y, a, b, w, h) => { let cx = x, cy = y, wide = 0; for (const c of s) { if (c === '\n') { cx = 0; cy += 8 * o.sy; } else { if (o.wrap && cx + 6 * o.sx > o.w) { cx = 0; cy += 8 * o.sy; } cx += 6 * o.sx; wide = Math.max(wide, cx - x); } } m.D.setInt16(a, x, true); m.D.setInt16(b, y, true); m.D.setUint16(w, wide, true); m.D.setUint16(h, s ? cy - y + 8 * o.sy : 0, true); },
  }, { fillRect: [300, 20], clearDisplay: [150, 5] }),
};
export const classes = { LiquidCrystal, LiquidCrystal_I2C, Adafruit_SSD1306: GFX };
export const objects = {};
export const constants = [['Adafruit_SSD1306.h', { SSD1306_WHITE: 1, SSD1306_BLACK: 0, SSD1306_INVERSE: 2, WHITE: 1, BLACK: 0, INVERSE: 2, SSD1306_SWITCHCAPVCC: 2, SSD1306_EXTERNALVCC: 1 }], ['LiquidCrystal.h', { LCD_5x8DOTS: 0 }]];
