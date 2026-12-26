// Motors, lights and sensors: Servo, Stepper, Adafruit_NeoPixel, LedControl (MAX7219), DHT, Ticker, Wire, SPI.
import { read, wait, esp } from './define.js';
const make = (name, table) => read(table).get(name), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const turn = (m, o, v) => { o.deg = clamp(Math.round(v), 0, 180); if (o.pin < 0) { m.note('This servo has no pin yet. Write attach(pin); in setup().'); return; } m.hw.servo?.(o.pin, o.deg); };
const micro = (o, us) => (clamp(us, o.min, o.max) - o.min) / (o.max - o.min) * 180;
const Servo = {
  name: 'Servo', from: ['Servo.h', 'ESP32Servo.h'], make: make('Servo', { 'Servo()': () => ({ pin: -1, deg: 90, min: 544, max: 2400 }) }),
  does: read({
    'attach(int pin, int min=544, int max=2400):int': (m, o, p, a, b) => { m.output(p); Object.assign(o, { pin: p, min: a, max: b }); m.hw.servo?.(p, o.deg); return 1; }, 'detach()': (m, o) => { o.pin = -1; }, 'attached():bool': (m, o) => o.pin >= 0 ? 1 : 0,
    'write(int degrees)': (m, o, v) => turn(m, o, v >= 500 ? micro(o, v) : v), 'writeMicroseconds(int us)': (m, o, v) => turn(m, o, micro(o, v)), 'read():int': (m, o) => o.deg, 'readMicroseconds():int': (m, o) => Math.round(o.min + (o.max - o.min) * o.deg / 180), 'setPeriodHertz(int hz)': () => {},
  }),
};
const ESP32PWM = { name: 'ESP32PWM', from: ['ESP32Servo.h'], does: read({ 'allocateTimer(int number)': () => {} }) };

const FOUR = [[1, 0, 1, 0], [0, 1, 1, 0], [0, 1, 0, 1], [1, 0, 0, 1]], TWO = [[0, 1], [1, 1], [1, 0], [0, 0]];
const motor = (m, steps, ...pins) => { const o = { steps, pins, gap: 0, at: 0, left: null, dir: 1 }; m.at(m.now(), () => {}); o.ready = false; return o; };
const Stepper = {
  name: 'Stepper', from: ['Stepper.h'], make: make('Stepper', { 'Stepper(int steps, int pin1, int pin2)': motor, 'Stepper(int steps, int pin1, int pin2, int pin3, int pin4)': motor }),
  does: read({
    'setSpeed(long rpm)': (m, o, rpm) => { if (rpm <= 0) m.stop('setSpeed() needs a number of turns per minute greater than 0.'); o.gap = 6e7 / o.steps / rpm; },
    // one step, then sleep, until all steps are done
    'step(int steps)': wait((m, o, n) => {
      if (!o.ready) { o.pins.forEach(p => m.output(p)); o.ready = true; } if (!o.gap) m.stop('The stepper motor needs setSpeed(60); in setup() before step().');
      if (o.left === null) { o.left = Math.abs(n); o.dir = n < 0 ? -1 : 1; } if (!o.left) { o.left = null; return 0; }
      o.at = (o.at + o.dir + o.steps) % o.steps; const row = (o.pins.length === 4 ? FOUR : TWO)[o.at % 4]; o.pins.forEach((p, i) => m.digitalWrite(p, row[i])); o.left--; return m.until(m.now() + o.gap);
    }),
  }),
};

const rgb = c => [c >>> 16 & 255, c >>> 8 & 255, c & 255], colour = (r, g, b, w = 0) => ((w & 255) << 24 | (r & 255) << 16 | (g & 255) << 8 | b & 255) >>> 0;
const gamma = x => Math.round((x / 255) ** 2.6 * 255);
function hue(h, s, v) { h = Math.floor(((h & 65535) * 1530 + 32768) / 65536) % 1530; const p = h % 255; let c = h < 255 ? [255, p, 0] : h < 510 ? [255 - p, 255, 0] : h < 765 ? [0, 255, p] : h < 1020 ? [0, 255 - p, 255] : h < 1275 ? [p, 0, 255] : [255, 0, 255 - p]; c = c.map(x => (((x * (s + 1)) >> 8) + 255 - s) * (v + 1) >> 8 & 255); return colour(...c); }
const lamp = (m, o, i, c) => { if (i < o.n) o.c[i] = c; };
const Adafruit_NeoPixel = {
  name: 'Adafruit_NeoPixel', from: ['Adafruit_NeoPixel.h'], make: make('Adafruit_NeoPixel', { 'Adafruit_NeoPixel(uint count, int pin=6, uint type=82)': (m, n, pin, type) => ({ n, pin, type, c: new Array(n).fill(0), light: 255, on: false }), 'Adafruit_NeoPixel()': () => ({ n: 0, pin: 6, type: 82, c: [], light: 255, on: false }) }),
  does: read({
    'begin()': (m, o) => { m.output(o.pin); o.on = true; }, 'show()': (m, o) => { if (!o.on) m.note('The LED strip needs begin(); in setup().'); m.sleep(o.n * 30); m.hw.leds?.(o.pin, o.c.map(c => rgb(c).map(x => x * (o.light + 1) >> 8))); }, 'clear()': (m, o) => { o.c.fill(0); },
    'setPixelColor(uint place, ulong color)': lamp, 'setPixelColor(uint place, int red, int green, int blue)': (m, o, i, r, g, b) => lamp(m, o, i, colour(r, g, b)), 'setPixelColor(uint place, int red, int green, int blue, int white)': (m, o, i, r, g, b, w) => lamp(m, o, i, colour(r, g, b, w)), 'getPixelColor(uint place):ulong': (m, o, i) => o.c[i] ?? 0,
    'fill(ulong color=0, uint first=0, uint count=0)': (m, o, c, a, n) => { for (let i = a; i < (n ? Math.min(o.n, a + n) : o.n); i++) o.c[i] = c; }, 'setBrightness(int value)': (m, o, v) => { o.light = v & 255; }, 'getBrightness():int': (m, o) => o.light, 'numPixels():uint': (m, o) => o.n, 'setPin(int pin)': (m, o, p) => { o.pin = p; }, 'updateLength(uint count)': (m, o, n) => { o.n = n; o.c = new Array(n).fill(0); }, 'updateType(uint type)': () => {}, 'canShow():bool': () => 1,
    'Color(int red, int green, int blue):ulong': (m, o, r, g, b) => colour(r, g, b), 'Color(int red, int green, int blue, int white):ulong': (m, o, r, g, b, w) => colour(r, g, b, w), 'ColorHSV(ulong hue, int saturation=255, int value=255):ulong': (m, o, h, s, v) => hue(h, s & 255, v & 255), 'gamma8(int value):uchar': (m, o, v) => gamma(v & 255), 'gamma32(ulong color):ulong': (m, o, c) => colour(...rgb(c).map(gamma)),
    'rainbow(ulong first=0, int turns=1, int saturation=255, int brightness=255, bool gammify=1)': (m, o, h, turns, s, v, g) => { for (let i = 0; i < o.n; i++) { const c = hue(h + Math.floor(i * turns * 65536 / o.n), s, v); o.c[i] = g ? colour(...rgb(c).map(gamma)) : c; } },
  }, { show: [50, 20] }),
};

const matrix = (m, o, a) => { if (a < 0 || a >= o.n) return m.stop(`This display chain has ${o.n} device${o.n === 1 ? '' : 's'}: the first number is ${o.n === 1 ? '0' : `0 to ${o.n - 1}`}.`); if (o.off[a]) m.note('The MAX7219 sleeps after the start. Write shutdown(0, false); in setup().'); m.hw.matrix?.(a, o.off[a] ? new Array(8).fill(0) : [...o.rows[a]]); };
const LedControl = {
  name: 'LedControl', from: ['LedControl.h'], make: make('LedControl', { 'LedControl(int dataPin, int clockPin, int csPin, int devices=1)': (m, d, c, s, n) => ({ n: clamp(n, 1, 8), pins: [d, c, s], rows: Array.from({ length: 8 }, () => new Array(8).fill(0)), off: new Array(8).fill(true) }) }),
  does: read({
    'shutdown(int device, bool off)': (m, o, a, v) => { o.off[a] = !!v; if (!v) matrix(m, o, a); else m.hw.matrix?.(a, new Array(8).fill(0)); }, 'setIntensity(int device, int value)': () => {}, 'setScanLimit(int device, int value)': () => {}, 'getDeviceCount():int': (m, o) => o.n, 'clearDisplay(int device)': (m, o, a) => { o.rows[a]?.fill(0); if (!o.off[a]) matrix(m, o, a); },
    'setLed(int device, int row, int column, bool on)': (m, o, a, r, c, v) => { if (r < 0 || r > 7 || c < 0 || c > 7) return; const bit = 128 >> c; if (o.rows[a]) o.rows[a][r] = v ? o.rows[a][r] | bit : o.rows[a][r] & ~bit; matrix(m, o, a); }, 'setRow(int device, int row, uchar value)': (m, o, a, r, v) => { if (r < 0 || r > 7) return; if (o.rows[a]) o.rows[a][r] = v; matrix(m, o, a); },
    'setColumn(int device, int column, uchar value)': (m, o, a, c, v) => { if (c < 0 || c > 7) return; for (let r = 0; r < 8; r++) if (o.rows[a]) o.rows[a][r] = v >> (7 - r) & 1 ? o.rows[a][r] | 128 >> c : o.rows[a][r] & ~(128 >> c); matrix(m, o, a); },
  }, { setLed: [30, 5], setRow: [30, 5], setColumn: [240, 40] }),
};

// The sensor gives a new value every two seconds; DHT11 only whole numbers, DHT22 one decimal
function climate(m, o) { if (o.last !== null && m.now() - o.last < 2e6) return o; o.last = m.now(); m.sleep(5000); const v = m.hw.dht?.(o.pin), fine = o.type === 11 ? 1 : 10; if (!v) m.note(`No DHT sensor answers on pin ${o.pin}.`); o.t = v ? Math.fround(Math.round(v.t * fine) / fine) : NaN; o.h = v ? Math.fround(Math.round(v.h * fine) / fine) : NaN; return o; }
const heat = (t, h) => { let i = 0.5 * (t + 61 + (t - 68) * 1.2 + h * 0.094); if (i > 79) { i = -42.379 + 2.04901523 * t + 10.14333127 * h - 0.22475541 * t * h - 0.00683783 * t * t - 0.05481717 * h * h + 0.00122874 * t * t * h + 0.00085282 * t * h * h - 0.00000199 * t * t * h * h; if (h < 13 && t >= 80 && t <= 112) i -= (13 - h) * 0.25 * Math.sqrt((17 - Math.abs(t - 95)) * 0.05882); else if (h > 85 && t >= 80 && t <= 87) i += (h - 85) * 0.1 * ((87 - t) * 0.2); } return i; };
const fahrenheit = c => c * 1.8 + 32;
const DHT = {
  name: 'DHT', from: ['DHT.h'], make: make('DHT', { 'DHT(int pin, int type, int count=6)': (m, pin, type) => ({ pin, type, last: null, t: NaN, h: NaN }) }),
  does: read({
    'begin(int us=55)': () => {}, 'read(bool force=0):bool': (m, o) => Number.isNaN(climate(m, o).t) ? 0 : 1, 'readTemperature(bool fahrenheit=0, bool force=0):float': (m, o, f) => { const t = climate(m, o).t; return Math.fround(f ? fahrenheit(t) : t); }, 'readHumidity(bool force=0):float': (m, o) => climate(m, o).h,
    'computeHeatIndex(float temperature, float humidity, bool isFahrenheit=1):float': (m, o, t, h, f) => { const v = heat(f ? t : fahrenheit(t), h); return Math.fround(f ? v : (v - 32) / 1.8); }, 'convertCtoF(float c):float': (m, o, c) => Math.fround(fahrenheit(c)), 'convertFtoC(float f):float': (m, o, f) => Math.fround((f - 32) / 1.8),
  }),
};

const tick = (m, o, us, f, again) => { m.cancel(o.t); const go = () => { m.visit(f, []); o.t = again ? m.at(m.now() + us, go) : null; }; o.t = m.at(m.now() + us, go); };
const Ticker = { name: 'Ticker', from: ['Ticker.h'], board: 'esp32', make: make('Ticker', { 'Ticker()': () => ({ t: null }) }), does: read({ 'attach(float seconds, fn function)': (m, o, s, f) => tick(m, o, Math.max(1000, s * 1e6), f, true), 'attach_ms(ulong ms, fn function)': (m, o, s, f) => tick(m, o, Math.max(1, s) * 1000, f, true), 'once(float seconds, fn function)': (m, o, s, f) => tick(m, o, s * 1e6, f, false), 'once_ms(ulong ms, fn function)': (m, o, s, f) => tick(m, o, s * 1000, f, false), 'detach()': (m, o) => { m.cancel(o.t); o.t = null; }, 'active():bool': (m, o) => o.t ? 1 : 0 }) };

// I2C: an address answers when the sketch has a display with this address
const TwoWire = { name: 'Wire', from: ['Wire.h', 'LiquidCrystal_I2C.h', 'Adafruit_SSD1306.h', 'Adafruit_GFX.h'], out: { run: (m, o, s) => s.length }, does: read({ 'begin(int sda=0, int scl=0):bool': () => 1, 'end()': () => {}, 'setClock(ulong hz)': () => {}, 'beginTransmission(int address)': (m, o, a) => { o.to = a; }, 'endTransmission(bool stop=1):uchar': (m, o) => m.i2c?.has(o.to) ? 0 : 2, 'requestFrom(int address, int count):uchar': () => 0, 'available():int': () => 0, 'read():int': () => -1 }) };
const SPIClass = { name: 'SPI', from: ['SPI.h'], does: read({ 'begin()': () => {}, 'end()': () => {}, 'transfer(uchar value):uchar': () => 0, 'setClockDivider(int value)': () => {}, 'setDataMode(int value)': () => {}, 'setBitOrder(int value)': () => {} }) };
const EspClass = { name: 'ESP', does: read({ 'getFreeHeap():ulong': () => 280000, 'getChipModel():text': m => m.keep('ESP32-D0WD-V3'), 'getChipCores():int': () => 2, 'getCpuFreqMHz():ulong': () => 240, 'getFlashChipSize():ulong': () => 4194304, 'restart()': esp(m => m.stop('ESP.restart(): the board starts again. Press Run to go on.')) }) };

export const classes = { Servo, ESP32PWM, Stepper, Adafruit_NeoPixel, LedControl, DHT, Ticker, TwoWire, SPIClass, EspClass };
export const objects = { Wire: ['TwoWire', TwoWire.from], SPI: ['SPIClass', ['SPI.h']], ESP: ['EspClass', null, 'esp32'] };
export const constants = [['Adafruit_NeoPixel.h', { NEO_RGB: 6, NEO_GRB: 82, NEO_RGBW: 24, NEO_GRBW: 210, NEO_BRG: 88, NEO_KHZ800: 0, NEO_KHZ400: 256 }], ['DHT.h', { DHT11: 11, DHT12: 12, DHT21: 21, DHT22: 22, AM2301: 21 }]];
