export default {
  n: 19, plate: [136, 112], extra: 'battery',
  code: `// Project 19: sleep most of the time and save the battery
const int LAMP = 18;
const int SLEEP_SECONDS = 5;      // for a real weather box: 600 (ten minutes)

RTC_DATA_ATTR int wakeUps = 0;    // stays in memory while the board sleeps

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);

  wakeUps++;
  Serial.print("Awake for the time number ");
  Serial.println(wakeUps);

  digitalWrite(LAMP, HIGH);       // here a real device measures and sends
  delay(2000);
  digitalWrite(LAMP, LOW);

  Serial.println("Good night.");
  esp_sleep_enable_timer_wakeup(SLEEP_SECONDS * 1000000ULL);   // microseconds
  esp_deep_sleep_start();
}

void loop() {
  // The program never comes here. After sleeping it begins again in setup.
}
`,
  world: { en: 0, dark: 0, days: 0 },
  read: {},
  changed(w, id, rig) { if (id === 'en') rig.power(!w.en); },
  tick(w, rig, dt) { const m = rig.mem, on = rig.asleep > 0; if (on && !m.on) m.from = rig.time; if (!on && m.on && !rig.off) m.nap = rig.time - m.from; m.on = on; w.dark += ((on ? 1 : 0) - w.dark) * Math.min(1, dt * 4); },
  start(w) { w.dark = 0; },
  controls: [{ id: 'en', kind: 'push', label: 'Press the EN button' }],
  state: (w, rig) => rig.off ? ['The board starts new', 'warn'] : rig.asleep ? [`The board sleeps, ${Math.ceil(rig.asleep / 1000)} seconds more`, 'good'] : rig.out(18) ? ['The board is awake and works', 'warn'] : ['The board is awake', ''],
  parts: [['bare', 1, 'ESP32 board'], ['battery', 1, 'Holder with 4 rechargeable AA batteries (4.8 V)'], ['led', 1, 'Green LED'], ['ohm', 1, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 4, 'Jumper cables']],
  wiring: [['battery', '+', '5V', 'red', '', 'Battery, plus'], ['battery', '-', 'GND3', 'black', '', 'Battery, minus'], ['lamp', '+', '18', 'yellow', 'out', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', 'GND', 'black', '', 'Short leg of the LED']],
  cards: { board: { name: 'ESP32 in deep sleep', text: 'Nearly the whole chip is off. Only a small clock runs and wakes it up. Then the program starts from the beginning.', fact: ['10 µA', 'is what the chip takes in deep sleep, that is 0.01 mA.', 'sheet'], knobs: ['SLEEP_SECONDS'] }, battery: { name: 'Battery pack', text: 'Four rechargeable cells give about 4.8 V to the pin 5V. Never connect the battery and the USB cable at the same time.', fact: ['4 × 1.2 V', 'make 4.8 V.'] }, lamp: { like: 'led', text: 'Shows that the board is awake. In a real device leave it out, because it takes current.' } },
  knobs: { SLEEP_SECONDS: { label: 'The board sleeps for', min: 2, max: 20, step: 1, unit: 's' } },
  see: ['Press "Run the program". The board wakes up, the lamp shines for two seconds, then it falls asleep.', 'After five seconds the clock wakes it. The number counts on, because it lies in a special part of the memory.', 'Press EN. Now everything is forgotten and the counter starts with 1.', 'Below you can work out how long a battery lasts. Try the current while asleep first.'],
  wrong: [['The battery is empty much too soon', 'On most boards the USB chip and the red lamp stay on in deep sleep. Boards made for batteries need much less.'], ['Uploading fails while the board sleeps', 'Hold the Boot button, press EN once and start the upload again.'], ['The counter always shows 1', 'The number needs RTC_DATA_ATTR in front of it. Normal numbers are lost in deep sleep.']],
  real: ['No library is needed.', 'Take the USB cable out before you connect the battery to the pins 5V and GND.'],
  model: 'The calculator leaves out that every battery also loses charge by itself.',
  tasks: [
    { text: 'Let the board count to 3, then press EN and see where it starts again.', hint: 'The third time comes after about 14 seconds.', done: rig => /number 3[^]*number 1\b/.test(rig.serial) },
    { text: 'Let the board sleep for 10 seconds.', hint: 'Set SLEEP_SECONDS to 10 and wait until it wakes up again.', done: rig => rig.mem.nap > 9500 && rig.mem.nap < 10500 },
    { text: 'Find settings with which the battery lasts for a whole year.', hint: 'First make the current while asleep small. Then stay awake for a shorter time or sleep longer.', done: rig => rig.world.days >= 365 },
  ],
  night: w => w.dark,
  pose: { world: { dark: 1 }, asleep: true },
  scene(k) {
    const b = k.board([46, 34]), z = k.snore([88, 46, 14]), m = k.moon([118, 92]); k.battery('battery', [24, 88]); const l = k.led('lamp', [88, 11], { turn: 180, c: 'green' }), c = k.bed([42.6, 27.6], 55.4, 40);
    return (w, rig, t, dt) => { b.on(!rig.off); l.set(rig.out(18)); const v = k.ease('bed', w.dark > 0.5 ? 1 : 0, dt, 4, x => { c.set(x); m.set(x); }); z.set(v > 0.8 ? 1 : 0); };
  },
};
