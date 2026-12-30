export default {
  n: 4,
  code: `// Project 4: the fridge calls you when its door stays open
const int DOOR = 27;              // reed switch: the magnet in the door closes it
const int LAMP = 18;
const int BUZZER = 25;
const int PATIENCE = 5000;        // so long the door may stay open (milliseconds)

unsigned long openedAt = 0;
bool wasOpen = false;

void setup() {
  Serial.begin(115200);
  pinMode(DOOR, INPUT_PULLUP);
  pinMode(LAMP, OUTPUT);
  Serial.println("I watch the fridge.");
}

void loop() {
  bool open = digitalRead(DOOR) == HIGH;    // no magnet near: HIGH
  if (open && !wasOpen) {
    openedAt = millis();                    // look at the clock
    Serial.println("Door open");
  }
  if (!open && wasOpen) {
    Serial.println("Door closed");
  }
  wasOpen = open;
  digitalWrite(LAMP, open);

  if (open && millis() - openedAt > PATIENCE) {
    tone(BUZZER, 2000, 150);                // a short beep
    delay(300);
  }
  delay(20);
}
`,
  world: { open: 0 },
  read: { 27: w => (w.open ? 1 : 0) },
  controls: [{ id: 'open', kind: 'switch', label: 'Fridge door', states: ['closed', 'open'], act: ['Open the door', 'Close the door'] }],
  state: (w, rig) => !w.open ? ['Door closed, all is well', 'good'] : [`Door open for ${Math.floor((rig.since('open') ?? 0) / 1000)} seconds`, rig.beeps.length && rig.time - rig.beeps.at(-1)[0] < 600 ? 'bad' : 'warn'],
  parts: [['bare', 1, 'ESP32 board'], ['reed', 1, 'Reed switch with magnet'], ['buzzer', 1, 'Passive buzzer'], ['led', 1, 'Red LED'], ['ohm', 1, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 6, 'Jumper cables']],
  wiring: [['fridge', '1', '27', 'green', 'pullup', 'Reed switch, one leg'], ['fridge', '2', 'GND3', 'black', '', 'Reed switch, other leg'], ['lamp', '+', '18', 'yellow', 'out', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', 'GND2', 'black', '', 'Short leg of the LED'], ['buzzer', '+', '25', 'orange', 'tone', 'Buzzer, plus'], ['buzzer', '-', 'GND', 'black', '', 'Buzzer, other leg']],
  cards: { board: 'board', reed: 'reed', fridge: { name: 'Fridge door', text: 'A small magnet sits in the door, the reed switch on the frame. Closed door: the magnet is near and the switch is closed.', knobs: ['PATIENCE'] }, lamp: 'led', buzzer: 'buzzer' },
  knobs: { PATIENCE: { label: 'So long the door may stay open', min: 1000, max: 15000, step: 500, unit: 'ms' } },
  see: ['Press "Run the program", then open the fridge door in the picture.', 'The red lamp shines at once and the board writes: Door open.', 'After 5 seconds the buzzer begins to beep. It stops when you close the door.', 'The program looks at the clock with millis. It does not wait, so it always notices the door.'],
  wrong: [['The alarm beeps with the door closed', 'The magnet is too far from the switch. Move them closer, a few millimetres are best.'], ['No sound', 'An active buzzer only knows one tone. This program needs a passive buzzer.'], ['The door is noticed only sometimes', 'Turn the reed switch: its long side should lie along the magnet.']],
  real: ['No library is needed. tone comes with the current ESP32 board package (version 3).', 'Put the board outside of the fridge. Inside, water collects on cold parts.'],
  tasks: [
    { text: 'Open the door, hear the alarm, and close the door again.', hint: 'Wait until 5 seconds have passed before you close it.', done: rig => rig.heard() && !rig.world.open && rig.serial.includes('Door closed') },
    { text: 'Let the fridge call already after 2 seconds.', hint: 'Set PATIENCE to 2000 with the slider or in the program. Then open the door.', done: rig => { const first = rig.beeps.find(b => b[1] > 0 && 'open' in rig.when && b[0] > rig.when.open); return !!rig.world.open && !!first && first[0] - rig.when.open > 1600 && first[0] - rig.when.open < 2600; } },
    { text: 'Give the alarm a higher tone.', hint: 'The second number in tone is the pitch in hertz. 2000 is the tone now. Try 3000.', done: rig => rig.beeps.some(b => b[1] > 2400) },
  ],
  scene(k) { const b = k.board([46, 32]); k.usb(); const f = k.fridge('fridge', [4, 72]), l = k.led('lamp', [54, 11], { turn: 180, c: 'red' }), z = k.buzzer('buzzer', [98, 86], { turn: 0 }); return (w, rig, t, dt) => { b.on(true); k.ease('door', w.open, dt, 7, v => f.open(v)); l.set(rig.out(18)); z.set(rig.io.hz[25]); }; },
};
