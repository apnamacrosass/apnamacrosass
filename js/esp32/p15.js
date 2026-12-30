export default {
  n: 15, plate: [142, 114],
  code: `// Project 15: the fan starts when it is hot
#include <DHT.h>

const int SENSOR = 27;
const int FAN = 26;
const float ON_ABOVE = 30.0;      // degrees
const float OFF_BELOW = 27.0;

DHT dht(SENSOR, DHT22);
bool running = false;

void setup() {
  Serial.begin(115200);
  pinMode(FAN, OUTPUT);
  dht.begin();
}

void loop() {
  float t = dht.readTemperature();
  Serial.print(t, 1);
  Serial.println(" degrees");

  if (t > ON_ABOVE) {
    running = true;
  }
  if (t < OFF_BELOW) {
    running = false;
  }
  digitalWrite(FAN, running);     // between the two numbers nothing changes
  delay(2000);
}
`,
  world: { temp: 26, sun: 0, speed: 0, angle: 0 },
  dht: w => ({ t: w.temp, h: 50 }),
  start(w) { Object.assign(w, { temp: 26, speed: 0 }); },
  tick(w, rig, dt) {
    const on = rig.out(26) > 0.5 ? 1 : 0, m = rig.mem, goal = w.sun ? 37 : 22; if (on && !m.on) m.begin = w.temp; m.on = on; w.speed += (on - w.speed) * Math.min(1, dt * 3); w.angle = (w.angle + w.speed * 800 * dt) % 360;
    w.temp = Math.min(45, Math.max(0, w.temp + (Math.max(-0.4, Math.min(0.4, goal - w.temp)) - 0.95 * w.speed) * dt));
  },
  controls: [{ id: 'sun', kind: 'switch', label: 'Sun', states: ['behind clouds', 'in the window'], act: ['Let the sun shine', 'Send clouds'] }, { id: 'temp', kind: 'range', label: 'Temperature of the room', min: 0, max: 45, step: 0.5, unit: '°C', path: [[24, 90, 12], [24, 90, 44]] }],
  state: (w, rig) => rig.out(26) > 0.5 ? [`${w.temp.toFixed(1)} °C, the fan blows`, 'warn'] : [`${w.temp.toFixed(1)} °C, the fan rests`, 'good'],
  parts: [['bare', 1, 'ESP32 board'], ['dht', 1, 'Sensor module DHT22'], ['fan', 1, 'Small fan with a 5 V motor'], ['mosfet', 1, 'MOSFET module with diode, for 3.3 V signals'], ['battery:3', 1, 'Holder with 3 AA batteries (4.5 V)'], ['jumper', 9, 'Jumper cables']],
  wiring: [['dht', '+', '3V3', 'red', '', 'Sensor, plus'], ['dht', 'S', '27', 'green', 'dht', 'Sensor, data (OUT)'], ['dht', '-', 'GND', 'black', '', 'Sensor, minus'], ['mosfet', 'S', '26', 'yellow', 'out', 'Transistor, signal'], ['mosfet', '-', 'GND3', 'black', '', 'Transistor, GND'], ['mosfet', 'V+', 'battery.+', 'red', '', 'Transistor, supply', 'Battery, plus'], ['battery', '-', 'GND2', 'black', '', 'Battery, minus'], ['fan', '+', 'mosfet.M+', 'red', '', 'Fan, plus', 'Transistor, output plus'], ['fan', '-', 'mosfet.M-', 'black', '', 'Fan, minus', 'Transistor, output minus']],
  cards: { board: 'board', dht: 'dht', mosfet: 'mosfet', battery: { like: 'battery', fact: ['4.5 V', 'come from three AA batteries with 1.5 V each.'] }, fan: { name: 'Fan', text: 'It blows the warm air out of the room. Two numbers decide: one for on, one for off.', fact: ['3 degrees', 'lie between on and off. That keeps the fan calm.'], knobs: ['ON_ABOVE', 'OFF_BELOW'] }, sun: { name: 'Window', text: 'Tap it and the sun shines into the room. Then it slowly gets warmer.' }, temp: { name: 'Thermometer', text: 'Shows how warm the room in the picture is. You can pull the red column.' } },
  knobs: { ON_ABOVE: { label: 'The fan starts above', min: 20, max: 40, step: 0.5, unit: '°C' }, OFF_BELOW: { label: 'The fan stops below', min: 15, max: 40, step: 0.5, unit: '°C' } },
  see: ['Press "Run the program" and let the sun shine. The room gets warmer.', 'Above 30 degrees the fan starts and the temperature falls.', 'It keeps running down to 27 degrees. Only then does it stop.', 'This gap between on and off has a name: hysteresis. Many fridges and heaters use it.'],
  wrong: [['The fan does not start', 'Test it alone: write digitalWrite(FAN, HIGH); in setup. Then check the battery and the transistor.'], ['The board writes "nan degrees"', 'The sensor gives no answer. Check its data cable and its 3.3 V.'], ['The fan starts and stops all the time', 'The two numbers are too close together. Leave two or three degrees between them.']],
  real: ['In the Library Manager install "DHT sensor library". Say yes when it asks for more libraries.', 'Use only a small fan for batteries. Never open or connect a fan for the wall socket.'],
  model: 'The room in the picture gets warm and cool much faster than a real one.',
  tasks: [
    { text: 'Let the sun shine until the fan starts, and wait until it stops again.', hint: 'With the sun it takes about 10 seconds to get hot.', done: rig => rig.log[26].length > 1 && rig.out(26) < 0.5 },
    { text: 'Let the fan start already at 25 degrees.', hint: 'Set ON_ABOVE to 25 and OFF_BELOW to 22.', done: rig => rig.mem.begin > 24.9 && rig.mem.begin < 26.4 },
    { text: 'Set both numbers to 28 and let the sun shine. What goes wrong?', hint: 'Wait half a minute and count how often the fan starts.', done: rig => rig.log[26].filter(e => e[1] && e[0] > rig.time - 30000).length > 3 },
  ],
  pose: { world: { sun: 1, temp: 32, angle: 20 }, out: { 26: 1 } },
  scene(k) {
    const b = k.board([42, 30]); k.usb(); const f = k.fan('fan', [126, 88]), m = k.thermo('temp', [24, 90]), s = k.window('sun', [64, 108]); k.mosfet('mosfet', [56, 78]); k.battery('battery', [22, 66], { n: 3, side: 'back' }); k.dht('dht', [84, 80]);
    return (w, rig, t, dt) => { b.on(true); f.set(w.angle, w.speed); k.ease('temp', w.temp, dt, 8, v => m.set(v)); s.set(w.sun); };
  },
};
