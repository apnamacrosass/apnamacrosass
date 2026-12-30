const X = gap => 42 + gap * 0.6;
export default {
  n: 10, plate: [140, 126],
  code: `// Project 10: how far is the car from the wall?
const int TRIG = 26;              // starts a measurement
const int ECHO = 33;              // through two resistors: the sensor answers with 5 V
const int GREEN_LAMP = 21;
const int YELLOW_LAMP = 22;
const int RED_LAMP = 23;
const int BUZZER = 18;
const int SLOW_DOWN = 60;         // centimetres
const int STOP_HERE = 25;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(GREEN_LAMP, OUTPUT);
  pinMode(YELLOW_LAMP, OUTPUT);
  pinMode(RED_LAMP, OUTPUT);
}

long measure() {
  digitalWrite(TRIG, HIGH);                    // a short push
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long echo = pulseIn(ECHO, HIGH, 30000);      // microseconds until the echo
  return echo / 58;                            // 58 for each centimetre
}

void lamps(int green, int yellow, int red) {
  digitalWrite(GREEN_LAMP, green);
  digitalWrite(YELLOW_LAMP, yellow);
  digitalWrite(RED_LAMP, red);
}

void loop() {
  long distance = measure();
  Serial.print(distance);
  Serial.println(" cm");

  if (distance > SLOW_DOWN) {
    lamps(HIGH, LOW, LOW);
    noTone(BUZZER);
    delay(100);
  } else if (distance > STOP_HERE) {
    lamps(LOW, HIGH, LOW);
    tone(BUZZER, 1500, 60);                    // the closer, the faster
    delay(distance * 8);
  } else {
    lamps(LOW, LOW, HIGH);
    tone(BUZZER, 2000);
    delay(100);
  }
}
`,
  world: { gap: 110 },
  echo: w => w.gap * 58,
  controls: [{ id: 'gap', kind: 'range', label: 'Distance to the wall', min: 3, max: 120, step: 1, unit: 'cm', ends: ['wall', 'far away'], path: [[X(3), 104, 8], [X(120), 104, 8]] }],
  state: (w, rig) => rig.out(23) ? [`${Math.round(w.gap)} cm: stop!`, 'bad'] : rig.out(22) ? [`${Math.round(w.gap)} cm: slowly`, 'warn'] : [`${Math.round(w.gap)} cm: come closer`, rig.out(21) ? 'good' : ''],
  parts: [['bare', 1, 'ESP32 board'], ['sonar', 1, 'Distance sensor HC-SR04'], ['ohm1', 1, 'Resistor 1 kΩ (brown, black, red)'], ['ohm2', 1, 'Resistor 2 kΩ (red, black, red)'], ['trio', 1, 'LED green, yellow and red'], ['ohm', 3, 'Resistor 330 Ω (orange, orange, brown)'], ['buzzer', 1, 'Passive buzzer'], ['jumper', 13, 'Jumper cables']],
  wiring: [['sonar', '+', '5V', 'red', '', 'Sensor, VCC'], ['sonar', 'T', '26', 'yellow', 'out', 'Sensor, TRIG'], ['sonar', 'E', 'divider.5V', 'orange', '', 'Sensor, ECHO', '1 kΩ resistor, free end'], ['sonar', '-', 'GND3', 'black', '', 'Sensor, GND'], ['divider', 'OUT', '33', 'green', 'echo', 'Between the 1 kΩ and the 2 kΩ resistor'], ['divider', '-', 'GND', 'black', '', '2 kΩ resistor, free end'], ['lamps', 'G', '21', 'green', 'out', 'Green LED, through 330 Ω'], ['lamps', 'Y', '22', 'yellow', 'out', 'Yellow LED, through 330 Ω'], ['lamps', 'R', '23', 'red', 'out', 'Red LED, through 330 Ω'], ['lamps', '-', 'divider.-', 'black', '', 'Short legs of the three LEDs', 'GND'], ['buzzer', '+', '18', 'purple', 'tone', 'Buzzer, plus'], ['buzzer', '-', 'GND2', 'black', '', 'Buzzer, other leg']],
  cards: { board: 'board', sonar: 'sonar', car: { name: 'The car', text: 'Drag it to the wall and back. The sensor measures the distance about ten times each second.' }, divider: 'divider', lamps: { name: 'Three lamps', text: 'Green: come closer. Yellow: slowly. Red: stop.', fact: ['330 Ω', 'in front of each LED. Without it too much current flows.'], knobs: ['SLOW_DOWN', 'STOP_HERE'] }, buzzer: 'buzzer' },
  knobs: { SLOW_DOWN: { label: 'Yellow begins at', min: 30, max: 110, step: 5, unit: 'cm' }, STOP_HERE: { label: 'Red begins at', min: 5, max: 60, step: 5, unit: 'cm' } },
  see: ['Press "Run the program". The green lamp shines and the board writes the distance.', 'Drag the car to the wall. From 60 cm on the yellow lamp shines and the buzzer beeps.', 'The closer the car, the faster the beeps. From 25 cm on there is one long tone and the red lamp.', 'The program measures the time of the echo. Sound needs 58 microseconds for one centimetre there and back.'],
  wrong: [['The distance is always 0', 'No echo comes back. Check TRIG and ECHO, and that the sensor really gets 5 V.'], ['The numbers jump', 'Cloth and slanted walls swallow the sound. Measure a few times and take the middle value.'], ['The board stops working', 'Never connect ECHO straight to a pin. The sensor sends 5 V, the pin takes only 3.3 V.']],
  real: ['No library is needed.', 'Put the 1 kΩ resistor between ECHO and pin 33, and the 2 kΩ resistor between pin 33 and GND.', 'This is a toy. Do not use it to protect a real car or a person.'],
  tasks: [
    { text: 'Drive the car to the wall until the red lamp shines, then back until it is green again.', hint: 'Drag the car in the picture or use the slider.', done: rig => rig.rises(23) > 0 && rig.out(21) > 0.5 && rig.touched.has('gap') },
    { text: 'Your car needs more room: the red lamp shall begin at 40 cm.', hint: 'Set STOP_HERE to 40, then stop the car at about 35 cm.', done: rig => rig.world.gap > 30 && rig.world.gap <= 40 && rig.out(23) > 0.5 },
    { text: 'Let the red lamp blink while the car is too close.', hint: 'In the last part write: lamps(LOW, LOW, millis() / 200 % 2);', done: rig => rig.world.gap <= 60 && rig.log[23].filter(e => e[1] && e[0] > rig.time - 2500).length > 3 && (rig.since('gap') ?? 9999) > 2500 },
  ],
  pose: { world: { gap: 46 }, out: { 22: 1 } },
  scene(k) {
    const b = k.board([38, 34]); k.usb(); k.wall('wall', [0, 78], 48, 34); const s = k.sonar('sonar', [8, 104], { turn: 90, z: 3 }), c = k.car('car', [X(110), 104], { turn: 180, drag: 'gap' }), l = k.trio('lamps', [96, 13], { turn: 180 }), z = k.buzzer('buzzer', [62, 12], { turn: 180 }); k.divider('divider', [108, 66], { turn: 0 });
    return (w, rig, t, dt) => { b.on(true); k.ease('gap', w.gap, dt, 14, v => c.move({ at: [X(v), 104, 0] })); [23, 22, 21].forEach((p, i) => l.lamps[i].set(rig.out(p))); z.set(rig.io.hz[18]); s.set(rig.running ? 1 : 0); };
  },
};
