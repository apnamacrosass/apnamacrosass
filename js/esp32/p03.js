export default {
  n: 3,
  code: `// Project 3: one press switches the lamp on, the next press switches it off
const int BUTTON = 4;
const int LAMP = 18;

bool lampOn = false;
bool before = HIGH;                    // how the button was a moment ago

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);       // free = HIGH, pressed = LOW
  pinMode(LAMP, OUTPUT);
}

void loop() {
  bool now = digitalRead(BUTTON);
  if (before == HIGH && now == LOW) {  // only the moment of pressing counts
    lampOn = !lampOn;                  // on becomes off, off becomes on
    digitalWrite(LAMP, lampOn);
  }
  before = now;
  delay(20);                           // the contacts need a moment to settle
}
`,
  world: { button: 0 },
  read: { 4: w => (w.button ? 0 : 1) },
  controls: [{ id: 'button', kind: 'push', label: 'Press the button' }],
  state: (w, rig) => [`Button ${w.button ? 'pressed' : 'free'}, lamp ${rig.out(18) ? 'on' : 'off'}`, rig.out(18) ? 'good' : ''],
  parts: [['bare', 1, 'ESP32 board'], ['button', 1, 'Push button'], ['led', 1, 'White LED'], ['ohm', 1, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 4, 'Jumper cables']],
  wiring: [['button', '1', '4', 'blue', 'pullup', 'One leg of the button'], ['button', '2', 'GND2', 'black', '', 'Other leg of the button'], ['lamp', '+', '18', 'yellow', 'out', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', 'GND', 'black', '', 'Short leg of the LED']],
  cards: { board: 'board', button: 'button', lamp: { name: 'Desk lamp with an LED', text: 'A white LED in the shade of the lamp. The pin gives it a few thousandths of an ampere, so it glows softly.', fact: ['330 Ω', 'sit in front of the LED, as in project 2.'] } },
  see: ['Press "Run the program", then press the blue button in the picture.', 'The lamp goes on and stays on. The next press switches it off.', 'Hold the button for a long time: the lamp changes only once.', 'The program remembers with the variable lampOn what the lamp does.'],
  wrong: [['The lamp flickers or changes twice with one press', 'The metal contacts jump for some milliseconds. The delay of 20 ms in loop hides that.'], ['The lamp changes by itself', 'The pin hangs in the air. Write INPUT_PULLUP, not INPUT, and check the cable to GND.'], ['Nothing happens on a press', 'Many buttons have four legs that are joined in pairs inside. Use two legs that lie diagonally.']],
  real: ['No library is needed.', 'A stronger lamp needs a transistor. Project 13 shows how. Never connect a lamp for the wall socket to the board.'],
  tasks: [
    { text: 'Switch the lamp on and off again.', hint: 'Press the button two times.', done: rig => rig.rises(18) > 0 && rig.log[18].length > 1 && !rig.out(18) },
    { text: 'Change the program: the lamp shines only while you hold the button.', hint: 'In loop, this one line is enough: digitalWrite(LAMP, digitalRead(BUTTON) == LOW);', done: rig => { const l = rig.log[18], m = rig.mem; if (rig.world.button && rig.since('button') > 300) m.held = rig.out(18) > 0; if (!rig.world.button && rig.since('button') > 200 && m.held) { m.ok = (m.ok ?? 0) + (rig.out(18) ? -9 : 1); m.held = false; } return m.ok > 1 && l.length > 3; } },
  ],
  scene(k) { const b = k.board([42, 34]); k.usb(); const p = k.button('button', [66, 13], { turn: 180, c: 'blue' }), d = k.desk('lamp', [101, 74], { turn: 180, c: 'red' }); k.book([18, 76]); k.mug([74, 90]); return (w, rig) => { b.on(true); p.press(w.button); d.set(rig.out(18)); }; },
};
