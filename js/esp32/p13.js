export default {
  n: 13, plate: [138, 112],
  code: `// Project 13: the plant gets water when its soil is dry
const int SOIL = 34;
const int PUMP = 26;
const int DRY = 2300;             // a bigger number means: dry soil
const int WATER_TIME = 1500;      // the pump runs so long (milliseconds)
const int PAUSE = 4000;           // time for the water to sink in

void setup() {
  Serial.begin(115200);
  pinMode(PUMP, OUTPUT);
  digitalWrite(PUMP, LOW);
}

void loop() {
  int value = analogRead(SOIL);
  Serial.print("Soil: ");
  Serial.println(value);

  if (value > DRY) {
    Serial.println("Dry. The pump runs.");
    digitalWrite(PUMP, HIGH);
    delay(WATER_TIME);
    digitalWrite(PUMP, LOW);
    delay(PAUSE);
  }
  delay(1000);
}
`,
  world: { wet: 62, full: 1, out: 0, flood: 0, fill: 0 },
  read: { 34: w => (w.out ? 2850 : 2800 - w.wet * 14) },
  start(w) { w.flood = 0; }, changed(w, id) { if (id === 'fill' && w.fill) { w.full = 1; w.flood = 0; } },
  tick(w, rig, dt) { const on = rig.out(26) > 0.5 && w.full > 0.02; if (on) { w.full = Math.max(0, w.full - 0.085 * dt); if (w.wet >= 99) w.flood = Math.min(1, w.flood + 0.22 * dt); } w.wet = Math.min(100, Math.max(0, w.wet + (on ? 15 : -0.9) * dt)); },
  controls: [{ id: 'wet', kind: 'range', label: 'Water in the soil', min: 0, max: 100, step: 1, unit: '%', ends: ['dry', 'wet'] }, { id: 'out', kind: 'switch', label: 'Sensor', states: ['in the soil', 'on the table'], act: ['Pull it out', 'Put it back'] }, { id: 'fill', kind: 'push', label: 'Fill the glass and wipe the table' }],
  state: (w, rig) => w.flood > 0.05 ? ['Too much water! The table gets wet', 'bad'] : rig.out(26) > 0.5 ? (w.full > 0.02 ? ['The pump gives water', 'good'] : ['The glass is empty', 'bad']) : w.wet < 30 ? ['The plant is thirsty', 'warn'] : ['The soil is wet enough', 'good'],
  parts: [['bare', 1, 'ESP32 board'], ['soil', 1, 'Capacitive soil sensor'], ['tank', 1, 'Small water pump (3 to 5 V) with hose'], ['mosfet', 1, 'MOSFET module with diode, for 3.3 V signals'], ['battery:3', 1, 'Holder with 3 AA batteries (4.5 V)'], ['jumper', 9, 'Jumper cables']],
  wiring: [['soil', '+', '3V3', 'red', '', 'Soil sensor, VCC'], ['soil', 'S', '34', 'green', 'analog', 'Soil sensor, AOUT'], ['soil', '-', 'GND', 'black', '', 'Soil sensor, GND'], ['mosfet', 'S', '26', 'yellow', 'out', 'Transistor, signal'], ['mosfet', '-', 'GND3', 'black', '', 'Transistor, GND'], ['mosfet', 'V+', 'battery.+', 'red', '', 'Transistor, supply', 'Battery, plus'], ['battery', '-', 'GND2', 'black', '', 'Battery, minus'], ['tank', '+', 'mosfet.M+', 'red', '', 'Pump, plus', 'Transistor, output plus'], ['tank', '-', 'mosfet.M-', 'black', '', 'Pump, minus', 'Transistor, output minus']],
  cards: { board: 'board', soil: { like: 'soil', knobs: ['DRY'] }, mosfet: 'mosfet', battery: { like: 'battery', fact: ['4.5 V', 'come from three AA batteries with 1.5 V each.'] }, tank: { name: 'Glass with a small pump', text: 'The pump must always lie under water. If it runs dry for long, it breaks.', knobs: ['WATER_TIME', 'PAUSE'] }, plant: { name: 'The plant', text: 'Its leaves hang when the soil is dry and stand up again after watering.' } },
  knobs: { DRY: { label: 'Water when the number is above', min: 1500, max: 2700, step: 50, unit: '' }, WATER_TIME: { label: 'The pump runs for', min: 250, max: 4000, step: 250, unit: 'ms' }, PAUSE: { label: 'Pause after watering', min: 0, max: 8000, step: 500, unit: 'ms' } },
  see: ['Press "Run the program". The board writes a number for the soil every second.', 'Pull "Water in the soil" to the left. The leaves hang and the number gets bigger.', 'Above 2300 the pump runs for 1.5 seconds. Then the program waits until the water has sunk in.', 'Without the pause the sensor would still feel dry soil and the pump would give too much.'],
  wrong: [['The number never changes', 'Push the sensor into the soil only up to the white line. The electronics at the top must stay dry.'], ['The pump runs when the board starts', 'A resistor of 10 kΩ between the signal of the transistor and GND keeps it off. Many modules have it already.'], ['The plant gets water all the time', 'Read the number once in dry soil and once in wet soil. Choose DRY in the middle.']],
  real: ['No library is needed.', 'Keep water away from the board and the batteries. The glass stands lower than the electronics.', 'Do not use the wall socket near water. Batteries are enough for a small pump.'],
  model: 'In the picture the soil dries within a minute. A real plant needs days.',
  tasks: [
    { text: 'Let the soil get dry and watch how the plant gets water.', hint: 'Pull the slider "Water in the soil" below 30 %.', done: rig => rig.touched.has('wet') && rig.rises(26) > 0 && !rig.out(26) && rig.world.wet > 25 },
    { text: 'Give less water: let the pump run for only half a second.', hint: 'Set WATER_TIME to 500, then make the soil dry.', done: rig => { const l = rig.log[26], off = l.at(-1), on = l.at(-2); return !!on && !off[1] && off[0] - on[0] > 380 && off[0] - on[0] < 620; } },
    { text: 'The sensor fell out of the pot: the pump may start three times at most.', hint: 'Count: int times = 0; Water only if (value > DRY && times < 3) and write times++ there. Pull the sensor out and wait.', done: rig => { const up = rig.log[26].filter(e => e[1] && e[0] > (rig.when.out ?? Infinity)); return !!rig.world.out && up.length > 0 && up.length < 4 && rig.time - up.at(-1)[0] > 13000; } },
  ],
  pose: { out: { 26: 1 } },
  scene(k) {
    const b = k.board([40, 30]); k.usb(); const p = k.plant('plant', [116, 48]), a = k.tank('tank', [110, 94]), s = k.soil('soil', [109, 41], { z: 15 }); k.mosfet('mosfet', [60, 82]); k.battery('battery', [18, 86], { n: 3 });
    k.rope([112, 95, 12], [0, 0, 1], [117, 57, 36], [0, 0.1, 1], 'sky', { w: 2.6, id: 'tank' }); const d = k.drops(p.g, [1, 9, 34], 9);
    return (w, rig, t, dt) => { b.on(true); const on = rig.out(26) > 0.5 && w.full > 0.02; k.ease('wet', w.wet, dt, 5, v => p.set(v)); a.set(w.full); p.flood(w.flood); d.set(on ? 1 : 0); k.ease('out', w.out, dt, 6, v => s.g.move({ at: [109 - v * 22, 41 - v * 27, 15 - v * 14], spin: v * 76 })); };
  },
};
