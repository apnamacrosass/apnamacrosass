const wail = rig => new Set(rig.beeps.filter(b => b[1] && b[0] > rig.time - 2500).map(b => b[1])).size;
export default {
  n: 8, plate: [128, 104],
  code: `// Project 8: a fire truck with two blue lamps and a siren
const int SWITCH = 4;
const int LAMP_LEFT = 14;
const int LAMP_RIGHT = 27;
const int BUZZER = 19;
const int LOW_TONE = 440;         // pitch in hertz
const int HIGH_TONE = 585;
const int LENGTH = 500;           // each tone in milliseconds

void setup() {
  pinMode(SWITCH, INPUT_PULLUP);
  pinMode(LAMP_LEFT, OUTPUT);
  pinMode(LAMP_RIGHT, OUTPUT);
}

void play(int pitch, int left, int right) {
  tone(BUZZER, pitch);
  digitalWrite(LAMP_LEFT, left);
  digitalWrite(LAMP_RIGHT, right);
  delay(LENGTH);
}

void quiet() {
  noTone(BUZZER);
  digitalWrite(LAMP_LEFT, LOW);
  digitalWrite(LAMP_RIGHT, LOW);
  delay(20);
}

void loop() {
  if (digitalRead(SWITCH) == LOW) {         // the switch is on
    play(LOW_TONE, HIGH, LOW);
    play(HIGH_TONE, LOW, HIGH);
  } else {
    quiet();
  }
}
`,
  world: { siren: 0 },
  read: { 4: w => (w.siren ? 0 : 1) },
  controls: [{ id: 'siren', kind: 'switch', label: 'Siren', states: ['off', 'on'], act: ['Switch it on', 'Switch it off'] }],
  state: (w, rig) => rig.io.hz[19] ? [`Siren: ${Math.round(rig.io.hz[19])} hertz`, 'bad'] : [w.siren ? 'The siren starts' : 'The truck waits', 'good'],
  parts: [['bare', 1, 'ESP32 board'], ['led', 2, 'Blue LED'], ['ohm', 2, 'Resistor 330 Ω (orange, orange, brown)'], ['buzzer', 1, 'Passive buzzer'], ['toggle', 1, 'Switch'], ['jumper', 7, 'Jumper cables']],
  wiring: [['truck', 'L', '14', 'yellow', 'out', 'Left blue lamp, through a 330 Ω resistor'], ['truck', 'R', '27', 'orange', 'out', 'Right blue lamp, through a 330 Ω resistor'], ['truck', '-', 'GND3', 'black', '', 'Short legs of both lamps'], ['siren', '1', '4', 'green', 'pullup', 'Switch, one leg'], ['siren', '2', 'GND2', 'black', '', 'Switch, other leg'], ['buzzer', '+', '19', 'red', 'tone', 'Buzzer, plus'], ['buzzer', '-', 'GND', 'black', '', 'Buzzer, other leg']],
  cards: { board: 'board', truck: { name: 'Fire truck with two blue lamps', text: 'Two LEDs that shine in turn, one with the low tone, one with the high tone.', knobs: ['LENGTH'] }, buzzer: { like: 'buzzer', knobs: ['LOW_TONE', 'HIGH_TONE'] }, siren: { name: 'Switch', text: 'It stays on until you move it back, not like a push button. On means: the pin is connected with GND.', fact: ['LOW', 'is what the program reads when the switch is on.'] } },
  knobs: { LENGTH: { label: 'Length of each tone', min: 100, max: 1000, step: 50, unit: 'ms' }, LOW_TONE: { label: 'Low tone', min: 200, max: 1000, step: 5, unit: 'Hz' }, HIGH_TONE: { label: 'High tone', min: 200, max: 1500, step: 5, unit: 'Hz' } },
  see: ['Press "Run the program" and switch the siren on. Press "Sound off" if you want to hear it.', 'The low and the high tone change every half second. With each tone the other lamp shines.', 'Switch it off. The truck finishes the two tones first, then it is quiet.', 'tone starts a sound and the program goes on at once. delay decides how long the tone lasts.'],
  wrong: [['The buzzer only clicks or always gives the same tone', 'It is an active buzzer with its own tone. You need a passive one.'], ['The siren is on when the switch is off', 'Many switches have three legs. Use the middle one and one outer leg, and try the other outer leg.'], ['The sound is very weak', 'A small buzzer sounds louder when it sits on wood or in a box with a hole.']],
  real: ['No library is needed. tone comes with the current ESP32 board package (version 3).', 'Real emergency vehicles use such tones. Keep your siren for playing at home.'],
  tasks: [
    { text: 'Let the siren sound, then switch it off again.', hint: 'Use the switch below the picture, or tap the switch in the picture.', done: rig => rig.beeps.filter(b => b[1]).length > 1 && !rig.world.siren && !rig.sounds() },
    { text: 'Make the siren twice as fast.', hint: 'Set LENGTH to 250 with the slider.', done: rig => { const l = rig.beeps.filter(b => b[1]).slice(-3); return !!rig.world.siren && l.length === 3 && l[2][0] - l[0][0] < 580 && l[2][0] - l[0][0] > 380; } },
    { text: 'Let the tone slide up slowly, like another kind of siren.', hint: 'Replace the two play lines with: for (int hz = 500; hz < 1200; hz = hz + 10) { tone(BUZZER, hz); delay(10); }', done: rig => wail(rig) > 20 },
  ],
  pose: { out: { 14: 1 }, world: { siren: 1 } },
  scene(k) {
    const b = k.board([34, 30]); k.usb(); const c = k.truck('truck', [70, 86]), z = k.buzzer('buzzer', [92, 12], { turn: 180 }), s = k.toggle('siren', [52, 11], { turn: 180 }); k.tree([14, 86], 0.9); k.tree([118, 60], 0.75, 'lime');
    return (w, rig, t, dt) => { b.on(true); k.ease('siren', w.siren, dt, 18, v => s.set(v > 0.5)); z.set(rig.io.hz[19]); c.lamps[0].set(rig.out(14) > 0.5); c.lamps[1].set(rig.out(27) > 0.5); };
  },
};
