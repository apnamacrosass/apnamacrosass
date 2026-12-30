export default {
  n: 5,
  code: `// Project 5: the lamp switches itself on when it gets dark
const int LIGHT_SENSOR = 34;      // voltage between the sensor and a resistor
const int LAMP = 18;
const int DARK = 1200;            // below this number the lamp goes on

int brightness = 0;               // 0 = off, 255 = full light

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
}

void loop() {
  int light = analogRead(LIGHT_SENSOR);     // 0 = dark, 4095 = very bright
  Serial.println(light);

  if (light < DARK && brightness < 255) {
    brightness = brightness + 5;            // a little brighter
  }
  if (light >= DARK && brightness > 0) {
    brightness = brightness - 5;            // a little darker
  }
  analogWrite(LAMP, brightness);
  delay(30);
}
`,
  world: { day: 80 },
  // brightness on a rising scale, from 0.3 lux in the night to 3000 lux in the day; the sensor follows the curve of a GL5528
  read: { 34: w => { const lux = 0.3 * 10 ** (w.day / 25), ohm = 15000 * (lux / 10) ** -0.7; return 4095 * 10000 / (10000 + ohm); } },
  controls: [{ id: 'day', kind: 'range', label: 'Daylight', min: 0, max: 100, step: 1, unit: '%', ends: ['night', 'noon'] }],
  state: (w, rig) => { const v = Math.round(rig.read(34)), on = rig.out(18); return [`Sensor reads ${v}, lamp ${on > 0.98 ? 'on' : on > 0.02 ? 'is changing' : 'off'}`, on > 0.02 ? 'good' : '']; },
  parts: [['bare', 1, 'ESP32 board'], ['ldr', 1, 'Light resistor GL5528'], ['ohm10', 1, 'Resistor 10 kΩ (brown, black, orange)'], ['led', 1, 'White LED'], ['ohm', 1, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 5, 'Jumper cables']],
  wiring: [['ldr', '+', '3V3', 'red', '', 'Light resistor, first leg'], ['ldr', 'S', '34', 'green', 'analog', 'Between the light resistor and the 10 kΩ resistor'], ['ldr', '-', 'GND3', 'black', '', 'Other end of the 10 kΩ resistor'], ['lamp', '+', '18', 'yellow', 'pwm', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', 'GND', 'black', '', 'Short leg of the LED']],
  cards: { board: 'board', ldr: 'ldr', lamp: { name: 'Street lamp with an LED', text: 'analogWrite switches the pin on and off very fast. Long on and short off looks bright, short on and long off looks dim.', fact: ['0 to 255', 'is the brightness in the program. 127 is about half.', 'ledc'], knobs: ['DARK'] } },
  knobs: { DARK: { label: 'The lamp goes on below', min: 200, max: 3500, step: 50, unit: '' } },
  see: ['Press "Run the program". It is day: the lamp stays off and the board writes a big number.', 'Pull the slider "Daylight" to the left. The number falls.', 'Below 1200 the lamp gets brighter step by step until it is fully on.', 'Make it light again and the lamp fades out.'],
  wrong: [['The lamp flickers in the evening', 'Its own light falls on the sensor. Put the sensor where the lamp does not reach it.'], ['The number is always 0 or always 4095', 'The 10 kΩ resistor is missing or in the wrong row. Without it there is no voltage to measure.'], ['The number goes the wrong way', 'Light resistor and 10 kΩ resistor are swapped. Swap them, or turn the comparison round.']],
  real: ['No library is needed.', 'Your sensor gives other numbers than this picture. Read them in the serial monitor in the evening and write your own number for DARK.'],
  tasks: [
    { text: 'Make it so dark that the lamp shines fully.', hint: 'Move the slider "Daylight" far to the left and wait about two seconds.', done: rig => rig.out(18) > 0.97 },
    { text: 'Let the lamp go on earlier, already at 60 % daylight.', hint: 'Look at the number that the sensor gives at 60 %. DARK must be a little higher.', done: rig => rig.world.day >= 58 && rig.world.day <= 62 && rig.out(18) > 0.9 },
  ],
  night: w => 1 - w.day / 100,
  scene(k) { const b = k.board([44, 34]); k.usb(); const l = k.lantern('lamp', [100, 66]); k.ldr('ldr', [64, 92]); k.bench([24, 88], 0); k.tree([8, 66], 0.8); k.tree([112, 92], 1.1, 'lime'); return (w, rig) => { b.on(true); l.set(rig.out(18)); }; },
};
