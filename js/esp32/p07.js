import { mix } from './mix.js';
const lamps = rig => rig.io.leds[13] ?? [], lit = rig => lamps(rig).filter(c => Math.max(...c) > 4);
const kinds = rig => new Set(lit(rig).map(c => mix(...c.map(v => v / 255)))).size;
export default {
  n: 7, volt: '5 V', plate: [138, 116],
  code: `// Project 7: twelve lamps count the time for brushing teeth
#include <Adafruit_NeoPixel.h>

const int DATA = 13;
const int BUTTON = 4;
const int LAMPS = 12;
const int STEP_TIME = 1000;       // one lamp each second. For 2 minutes: 10000

Adafruit_NeoPixel ring(LAMPS, DATA, NEO_GRB + NEO_KHZ800);

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  ring.begin();
  ring.setBrightness(80);         // 255 would be full light
}

void waitForButton() {            // one green lamp says: ready
  ring.clear();
  ring.setPixelColor(0, ring.Color(0, 255, 0));
  ring.show();
  while (digitalRead(BUTTON) == HIGH) {
    delay(10);
  }
}

void countTime() {
  ring.clear();
  for (int i = 0; i < LAMPS; i++) {
    ring.setPixelColor(i, ring.Color(0, 120, 255));
    ring.show();
    delay(STEP_TIME);
  }
}

void party() {                    // the colours run round the ring
  for (int turn = 0; turn < 150; turn++) {
    ring.rainbow(turn * 800);
    ring.show();
    delay(20);
  }
}

void loop() {
  waitForButton();
  countTime();
  party();
}
`,
  world: { button: 0 },
  read: { 4: w => (w.button ? 0 : 1) },
  controls: [{ id: 'button', kind: 'push', label: 'Press the button' }],
  tick(w, rig) { const n = lit(rig).length, m = rig.mem; if (n !== m.n) { m.n = n; (m.steps ??= []).push([rig.time, n]); } },
  state: (w, rig) => { const n = lit(rig).length; return !n ? ['All lamps are off', ''] : kinds(rig) > 5 ? ['Time is over. Your teeth are clean', 'good'] : n === 1 && lamps(rig)[0][1] > 40 && !lamps(rig)[0][2] ? ['Ready. Press the button', 'good'] : [`${n} of 12 lamps are on`, 'warn']; },
  parts: [['bare', 1, 'ESP32 board'], ['ring', 1, 'Ring with 12 colour LEDs (WS2812B)'], ['shifter', 1, 'Level shifter 74AHCT125'], ['button', 1, 'Push button'], ['strip', 1, 'Power strip (breadboard)'], ['jumper', 10, 'Jumper cables']],
  wiring: [['strip', 'V', '5V', 'red', '', 'Power strip, plus row'], ['strip', 'G', 'GND3', 'black', '', 'Power strip, minus row'], ['shifter', 'IN', '13', 'green', 'data', 'Level shifter, input'], ['shifter', '5V', '+', 'red', '', 'Level shifter, supply'], ['shifter', '-', '-', 'black', '', 'Level shifter, GND'], ['ring', 'DIN', 'shifter.OUT', 'green', '', 'Ring, data input (DIN)', 'Level shifter, output'], ['ring', '5V', '+', 'red', '', 'Ring, 5 V'], ['ring', '-', '-', 'black', '', 'Ring, GND'], ['button', '1', '4', 'yellow', 'pullup', 'Button, one leg'], ['button', '2', 'GND2', 'black', '', 'Button, other leg']],
  cards: { board: 'board', ring: { name: 'Ring with 12 lamps', text: 'Every lamp has a tiny chip inside. It takes the first colour from the data cable and passes the rest on to the next lamp.', fact: ['60 mA', 'is what one lamp can take at full white. That is why the program keeps them dimmer.', 'pixels'], knobs: ['STEP_TIME'] }, shifter: 'shifter', strip: { like: 'strip', text: 'Shares 5 V and GND between the ring and the level shifter.' }, button: 'button' },
  knobs: { STEP_TIME: { label: 'Time for each lamp', min: 200, max: 3000, step: 100, unit: 'ms' } },
  see: ['Press "Run the program". One green lamp says: ready.', 'Press the button. Every second one more lamp goes on.', 'After 12 lamps the time is over and all colours run round the ring.', 'One cable is enough for all lamps, because every lamp passes the colours on.'],
  wrong: [['The first lamp flickers or shows wrong colours', 'The signal is too weak. Put the level shifter between pin 13 and the ring and keep the data cable short.'], ['Nothing shines', 'The data cable must go to DIN, not to DOUT. The arrows on the ring point away from the input.'], ['The board starts again and again', 'The lamps take too much current. Use a lower number in setBrightness or give the ring its own 5 V supply.']],
  real: ['In the Library Manager install "Adafruit NeoPixel".', 'On the 74AHCT125 pin 14 goes to 5 V, pins 1 and 7 go to GND, pin 2 is the input and pin 3 the output.', 'Set STEP_TIME to 10000. Then the ring counts two minutes.'],
  tasks: [
    { text: 'Press the button and wait until the colours run round the ring.', hint: 'With 1000 ms for each lamp it takes 12 seconds.', done: rig => kinds(rig) > 5 },
    { text: 'Let the ring count twice as fast.', hint: 'Set STEP_TIME to 500, then press the button.', done: rig => { const s = (rig.mem.steps ?? []).filter(e => e[1] > 2 && e[1] < 12).slice(-3); return s.length === 3 && s[2][1] - s[0][1] === 2 && Math.abs((s[2][0] - s[0][0]) / 2 - 500) < 70; } },
    { text: 'Let the lamps count in orange.', hint: 'In countTime change ring.Color(0, 120, 255). The three numbers are red, green and blue. Orange is 255, 100, 0.', done: rig => { const l = lit(rig); return l.length > 2 && l.length < 12 && l.every(([r, g, b]) => r > g && g > b); } },
  ],
  pose: { io: { leds: { 13: Array.from({ length: 12 }, (_, i) => [[80, 0, 0], [70, 30, 0], [55, 55, 0], [20, 80, 0], [0, 80, 20], [0, 60, 50], [0, 40, 80], [0, 10, 80], [30, 0, 80], [60, 0, 60], [80, 0, 40], [80, 0, 15]][i]) } } },
  scene(k) {
    const b = k.board([66, 30]); k.usb([-20, 40, 1.6]); const r = k.ring('ring', [36, 80]), t = k.button('button', [82, 11], { turn: 180, c: 'yellow' }); k.shifter('shifter', [84, 88]); k.strip('strip', [118, 88], { turn: 0, volt: '5V', n: 4 }); k.mug([14, 24], 'teal');
    return (w, rig) => { b.on(true); t.press(w.button); lamps(rig).forEach((c, i) => { const top = Math.max(...c); r.all[i]?.set(mix(...c.map(v => v / 255)), top > 2 ? Math.min(1, 0.35 + top / 120) : 0); }); if (!lamps(rig).length) r.all.forEach(l => l.set('#ffffff', 0)); };
  },
};
