export default {
  n: 16, plate: [144, 116],
  code: `// Project 16: an alarm that feels when somebody moves
const int SENSOR = 27;            // HIGH when something warm moves
const int BUTTON = 4;
const int LAMP = 18;
const int BUZZER = 22;
const int LEAVE_TIME = 5000;      // time to leave the room (milliseconds)

bool armed = false;
bool ringing = false;
bool wasPressed = false;
unsigned long armedAt = 0;

void setup() {
  Serial.begin(115200);
  pinMode(SENSOR, INPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LAMP, OUTPUT);
}

void loop() {
  bool pressed = digitalRead(BUTTON) == LOW;
  if (pressed && !wasPressed) {             // the button switches on and off
    armed = !armed;
    ringing = false;
    armedAt = millis();
    Serial.println(armed ? "Armed. Leave the room." : "Off");
  }
  wasPressed = pressed;

  bool leaving = armed && millis() - armedAt < LEAVE_TIME;
  if (armed && !leaving && !ringing && digitalRead(SENSOR) == HIGH) {
    ringing = true;
    Serial.println("Somebody is here!");
  }

  bool blink = millis() / 250 % 2;          // changes four times each second
  if (ringing) {
    tone(BUZZER, blink ? 2400 : 1700);
    digitalWrite(LAMP, blink);
  } else {
    noTone(BUZZER);
    digitalWrite(LAMP, leaving ? blink : armed);
  }
  delay(20);
}
`,
  world: { button: 0, thief: 0, way: 0, felt: 0 },
  read: { 27: w => (w.felt > 0 ? 1 : 0), 4: w => (w.button ? 0 : 1) },
  start(w) { w.way = w.thief; w.felt = 0; },
  changed(w, id, rig) { if (id === 'button' && w.button) rig.mem.press = rig.time; },
  tick(w, rig, dt) { const d = w.thief - w.way; if (d) { w.way = Math.abs(d) < dt / 2.6 ? w.thief : w.way + Math.sign(d) * dt / 2.6; w.felt = 3; } else w.felt = Math.max(0, w.felt - dt); },
  controls: [{ id: 'button', kind: 'push', label: 'Press the button' }, { id: 'thief', kind: 'switch', label: 'Burglar', states: ['outside', 'in the room'], act: ['Let him in', 'Send him away'] }],
  state: (w, rig) => rig.sounds() ? ['Alarm! Somebody is here', 'bad'] : rig.log[18].filter(e => e[1] && e[0] > rig.time - 1200).length > 1 ? ['Leave the room now', 'warn'] : rig.out(18) ? ['The alarm watches the room', 'good'] : ['The alarm is off', ''],
  parts: [['bare', 1, 'ESP32 board'], ['pir', 1, 'Motion sensor HC-SR501'], ['button', 1, 'Push button'], ['buzzer', 1, 'Passive buzzer'], ['led', 1, 'Red LED'], ['ohm', 1, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 9, 'Jumper cables']],
  wiring: [['sensor', '+', '5V', 'red', '', 'Motion sensor, VCC'], ['sensor', 'S', '27', 'green', 'in', 'Motion sensor, OUT'], ['sensor', '-', 'GND3', 'black', '', 'Motion sensor, GND'], ['button', '1', '4', 'yellow', 'pullup', 'Button, one leg'], ['button', '2', 'GND2', 'black', '', 'Button, other leg'], ['lamp', '+', '18', 'orange', 'out', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', 'GND', 'black', '', 'Short leg of the LED'], ['buzzer', '+', '22', 'purple', 'tone', 'Buzzer, plus'], ['buzzer', '-', 'lamp.-', 'black', '', 'Buzzer, other leg', 'GND, with the lamp']],
  cards: { board: 'board', sensor: 'pir', button: 'button', lamp: { like: 'led', knobs: ['LEAVE_TIME'] }, buzzer: 'buzzer', thief: { name: 'The burglar', text: 'The sensor feels him only while he moves. When he stands still, the sensor goes back to LOW after three seconds.' } },
  knobs: { LEAVE_TIME: { label: 'Time to leave the room', min: 1000, max: 15000, step: 500, unit: 'ms' } },
  see: ['Press "Run the program", then press the button. The lamp blinks for 5 seconds: leave the room.', 'When the lamp stays on, the alarm watches.', 'Let the burglar in. The sensor feels him and the siren starts.', 'Press the button again and it is quiet. The program always remembers in which state it is: off, leaving, watching or ringing.'],
  wrong: [['The alarm starts without a reason', 'After switching on, the sensor needs about a minute. Later sun, heaters and pets can also trigger it.'], ['The alarm comes too often', 'Turn the two small screws on the sensor: one is for the distance, one for the time.'], ['The sensor feels nothing', 'It needs 5 V, not 3.3 V. Its output gives 3.3 V, that is safe for the pin.']],
  real: ['No library is needed.', 'The HC-SR501 needs 5 V from the pin 5V. Its output gives only 3.3 V.', 'This alarm is for learning. It does not protect a home.'],
  tasks: [
    { text: 'Arm the alarm, wait until the lamp stays on, and catch the burglar.', hint: 'Press the button, wait 5 seconds, then let him in.', done: rig => rig.heard() && !!rig.world.thief },
    { text: 'Give yourself 10 seconds to leave the room.', hint: 'Set LEAVE_TIME to 10000, press the button and wait until the lamp stays on.', done: rig => { const l = rig.log[18].filter(e => e[0] >= (rig.mem.press ?? Infinity)); if (rig.heard() || l.length < 4 || !l.at(-1)[1]) return false; const long = l.at(-1)[0] - l[0][0]; return rig.time - l.at(-1)[0] > 700 && long > 9000 && long < 10800; } },
    { text: 'Let the siren stop by itself after 10 seconds.', hint: 'Remember the time: unsigned long rangAt = 0; Set it to millis() where ringing becomes true. Then: if (ringing && millis() - rangAt > 10000) { ringing = false; }', done: rig => { const b = rig.beeps, first = b.find(e => e[1]); if (!first || rig.sounds() || (rig.when.button ?? 0) > first[0]) return false; const end = b.at(-1); return !end[1] && end[0] - first[0] > 8500 && end[0] - first[0] < 11500; } },
  ],
  pose: { world: { thief: 1, way: 1 }, out: { 18: 1 } },
  scene(k) {
    const b = k.board([38, 30]); k.usb(); k.room(144, 116, { h: 30 }); k.pir('sensor', [50, 86]); const p = k.button('button', [60, 11], { turn: 180, c: 'blue' }), l = k.led('lamp', [84, 11], { turn: 180, c: 'red' }), z = k.buzzer('buzzer', [106, 11], { turn: 180 }), c = k.chest('chest', [92, 98]), m = k.person('thief', [134, 72], { c: 'black', thief: true, turn: 90 }); k.scene.spot('thief', m, [0, 0, 24]);
    return (w, rig, t, dt) => { b.on(true); p.press(w.button); l.set(rig.out(18)); z.set(rig.io.hz[22]); const v = w.way; m.move({ at: [134 - v * 26, 72 + v * 14, Math.abs(Math.sin(v * 22)) * 1.6], hide: v < 0.02, size: Math.min(1, 0.4 + v * 5) }); k.ease('chest', v > 0.98 ? 1 : 0, dt, 5, x => c.open(x)); };
  },
};
