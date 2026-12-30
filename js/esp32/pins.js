// What each pin of the classic ESP32 may do, from the GPIO, touch and ADC pages of Espressif. Used to check every wiring table.
const ADC1 = [32, 33, 34, 35, 36, 39], ADC2 = [0, 2, 4, 12, 13, 14, 15, 25, 26, 27], TOUCH = [0, 2, 4, 12, 13, 14, 15, 27, 32, 33];
export const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39];
const START = {
  0: 'GPIO 0 chooses at the start between your program and the download mode. If a part pulls it low, the program does not start.',
  2: 'GPIO 2 is read at the start and must be low or free when you upload a program.',
  5: 'GPIO 5 is read at the start. It works, but it can move for a moment while the board starts.',
  12: 'GPIO 12 is read at the start and sets the voltage of the flash memory. If a part pulls it high, the board may not start.',
  15: 'GPIO 15 is read at the start. It works, but it can move for a moment while the board starts.',
};
export const USES = { out: 'on and off', pwm: 'dimming (PWM)', tone: 'sound', servo: 'servo signal', data: 'data for colour LEDs', in: 'reading on or off', pullup: 'button with the inner pull-up', analog: 'measuring a voltage', touch: 'touch', i2c: 'display (I2C)', dht: 'sensor data', echo: 'measuring time' };
const PUSHES = ['out', 'pwm', 'tone', 'servo', 'data', 'i2c', 'dht', 'pullup'];

// → { ok, text }: ok is 'yes', 'care' or 'no'
export function check(pin, use, { wifi = false } = {}) {
  const p = Number(pin); if (!ALL.includes(p)) return { ok: 'no', text: `IO${pin} does not exist on this chip.` };
  if (p >= 6 && p <= 11) return { ok: 'no', text: `IO${p} is connected to the flash memory where your program lives. Never use it.` };
  if (p >= 34 && PUSHES.includes(use)) return { ok: 'no', text: use === 'pullup' ? `IO${p} has no pull-up resistor inside. Use another pin, or add a resistor of your own.` : `IO${p} can only read. It can not switch or send anything.` };
  if (use === 'analog' && !ADC1.includes(p) && !ADC2.includes(p)) return { ok: 'no', text: `IO${p} can not measure a voltage. Use 32 to 39.` };
  if (use === 'analog' && ADC2.includes(p) && wifi) return { ok: 'no', text: `IO${p} can not measure while Wi-Fi is on. Use 32 to 39.` };
  if (use === 'touch' && !TOUCH.includes(p)) return { ok: 'no', text: `IO${p} does not feel touch. Use 4, 13, 14, 27, 32 or 33.` };
  if (START[p]) return { ok: 'care', text: START[p] };
  if (p === 1 || p === 3) return { ok: 'care', text: `IO${p} belongs to the USB connection. Used for something else, uploading and the serial monitor suffer.` };
  if (p === 16 || p === 17) return { ok: 'care', text: `IO${p} is free on this board. On boards with a WROVER module the memory uses it.` };
  if (use === 'analog' && ADC2.includes(p)) return { ok: 'care', text: `IO${p} can measure, but not together with Wi-Fi.` };
  if (p >= 34) return { ok: 'yes', text: `IO${p} is a pin that can only read. That is all this part needs.` };
  if (use === 'touch') return { ok: 'yes', text: `IO${p} is one of the ten pins that feel touch.` };
  return { ok: 'yes', text: `IO${p} is free for this.` };
}
export const others = (use, o) => ALL.filter(p => check(p, use, o).ok === 'yes');
