const PINS = [32, 33, 27, 14, 13], NAMES = ['C', 'D', 'E', 'F', 'G'], TONES = [262, 294, 330, 349, 392];
const played = rig => rig.beeps.filter(b => b[1]).map(b => b[1]), JOY = [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2];
// Two equal tones in a row count only when the key was let go between them: the rig writes a pause then
const melody = (rig, up = 1) => played(rig).map(hz => TONES.findIndex(t => Math.abs(t * up - hz) < 4));
export default {
  n: 9,
  code: `// Project 9: a piano with five keys made of kitchen foil
const int KEYS = 5;
const int PINS[KEYS] = {32, 33, 27, 14, 13};
const int TONES[KEYS] = {262, 294, 330, 349, 392};   // C D E F G
const int BUZZER = 25;
const int TOUCHED = 40;           // a smaller number means: a finger is there

void setup() {
  Serial.begin(115200);
}

void loop() {
  int key = -1;                   // -1 means: no key
  for (int i = 0; i < KEYS; i++) {
    if (touchRead(PINS[i]) < TOUCHED) {
      key = i;
    }
  }

  if (key >= 0) {
    tone(BUZZER, TONES[key]);
  } else {
    noTone(BUZZER);
  }
  delay(10);
}
`,
  world: { key0: 0, key1: 0, key2: 0, key3: 0, key4: 0 },
  read: Object.fromEntries(PINS.map((p, i) => [p, w => (w[`key${i}`] ? 14 : 75)])),
  controls: NAMES.map((c, i) => ({ id: `key${i}`, kind: 'push', label: c, row: 'Keys of the piano', key: String(i + 1) })),
  state: (w, rig) => { const hz = rig.io.hz[25], i = TONES.findIndex(t => Math.abs(t - hz) < 4); return !hz ? ['Touch a key', ''] : [`${i < 0 ? 'Tone' : `Tone ${NAMES[i]}`}: ${Math.round(hz)} hertz`, 'good']; },
  parts: [['bare', 1, 'ESP32 board'], ['buzzer', 1, 'Passive buzzer'], ['jumper', 7, 'Jumper cables']],
  wiring: [...PINS.map((p, i) => ['piano', NAMES[i], String(p), ['red', 'orange', 'yellow', 'green', 'blue'][i], 'touch', `Foil for the tone ${NAMES[i]}`]), ['buzzer', '+', '25', 'purple', 'tone', 'Buzzer, plus'], ['buzzer', '-', 'GND3', 'black', '', 'Buzzer, other leg']],
  cards: { board: 'board', piano: { name: 'Keys made of foil', text: 'Your body stores a little electric charge. The pin feels that when a finger comes near the foil. No current flows through you.', fact: ['10 pins', 'of this chip feel touch. This piano uses five of them.', 'touch'], knobs: ['TOUCHED'] }, buzzer: 'buzzer' },
  knobs: { TOUCHED: { label: 'A finger is there below', min: 5, max: 70, step: 5, unit: '' } },
  see: ['Press "Run the program" and switch the sound on. Then hold a key: in the picture, below it, or with the numbers 1 to 5.', 'touchRead gives 75 for a free key here and 14 while a finger is on it.', 'Below 40 the program counts the key as touched and plays its tone.', 'With two fingers only the higher key sounds, because the buzzer knows one tone at a time.'],
  wrong: [['A tone sounds all the time', 'Write the numbers of touchRead to the serial monitor, once with and once without a finger. Choose TOUCHED in the middle.'], ['A key does nothing', 'The foil must touch the bare metal of the cable. Fix it with tape and press it flat.'], ['It works only on the computer', 'With a battery the numbers can be different. Read them again and change TOUCHED.']],
  real: ['No library is needed.', 'Cut five pieces of kitchen foil, glue them on cardboard with a gap between them and tape a cable to each.', 'On boards with an S2 or S3 chip the number rises with a touch. Then turn the comparison round.'],
  tasks: [
    { text: 'Play all five tones from C up to G.', hint: 'Press the keys from left to right.', done: rig => melody(rig).join('').replace(/(.)\1+/g, '$1').includes('01234') },
    { text: 'Play the beginning of "Ode to Joy": E E F G G F E D C C D E.', hint: 'Let the key go between two equal tones.', done: rig => melody(rig).join('').endsWith(JOY.join('')) },
    { text: 'Let the piano play one octave higher.', hint: 'Twice the hertz is one octave higher. Write: tone(BUZZER, TONES[key] * 2);', done: rig => played(rig).slice(-3).length > 0 && melody(rig, 2).some(i => i >= 0) },
  ],
  pose: { world: { key2: 1 } },
  scene(k) {
    const b = k.board([84, 90], { turn: 180 }); k.usb([148, 68, 1.6]); const f = k.piano('piano', [16, 6], NAMES), z = k.buzzer('buzzer', [106, 34], { turn: 180 });
    return (w, rig) => { b.on(true); z.set(rig.io.hz[25]); f.keys.forEach((x, i) => x.set(w[`key${i}`], w[`key${i}`] ? rig.io.hz[25] : 0)); };
  },
};
