export default {
  n: 2,
  code: `// Project 2: two red lamps at a railway crossing blink in turn
const int LEFT_LAMP = 18;
const int RIGHT_LAMP = 19;
const int PAUSE = 500;            // milliseconds: 1000 are one second

void setup() {
  pinMode(LEFT_LAMP, OUTPUT);     // these pins give current
  pinMode(RIGHT_LAMP, OUTPUT);
}

void loop() {
  digitalWrite(LEFT_LAMP, HIGH);  // left on, right off
  digitalWrite(RIGHT_LAMP, LOW);
  delay(PAUSE);
  digitalWrite(LEFT_LAMP, LOW);   // left off, right on
  digitalWrite(RIGHT_LAMP, HIGH);
  delay(PAUSE);
}
`,
  world: { train: 0, x: 104, goal: 104 },
  controls: [{ id: 'train', kind: 'push', label: 'Send the train' }],
  start(w) { w.x ??= 104; w.goal ??= 104; }, changed(w, id) { if (id === 'train' && w.train) w.goal = w.goal > 60 ? 20 : 104; },
  tick(w, rig, dt) { const d = w.goal - w.x; w.x += Math.sign(d) * Math.min(Math.abs(d), dt * 30); },
  state: (w, rig) => rig.out(18) ? ['Left lamp is on', 'bad'] : rig.out(19) ? ['Right lamp is on', 'bad'] : ['Both lamps are off', ''],
  parts: [['bare', 1, 'ESP32 board'], ['led', 2, 'Red LED'], ['ohm', 2, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 5, 'Jumper cables']],
  wiring: [['pair', 'A', '18', 'yellow', 'out', 'Left lamp: first resistor'], ['pair', 'B', '19', 'orange', 'out', 'Right lamp: second resistor'], ['signal', 'L', 'pair.a', 'yellow', '', 'Long leg of the left LED', 'First resistor, other end'], ['signal', 'R', 'pair.b', 'orange', '', 'Long leg of the right LED', 'Second resistor, other end'], ['signal', '-', 'GND2', 'black', '', 'Short legs of both LEDs']],
  cards: { board: 'board', pair: { name: 'Two resistors', text: 'Each lamp has its own resistor. It keeps the current small, for the LED and for the pin.', fact: ['4 mA', 'flow through a red LED with 330 Ω: (3.3 V minus about 2 V) divided by 330 Ω.'] }, signal: { name: 'Crossing signal', text: 'Two red LEDs. One pin for each lamp, so the program can switch them alone.', knobs: ['PAUSE'] }, train: { name: 'Small train', text: 'Only a toy for the eye. This program does not know when a train comes. Project 4 shows how a sensor tells the board what happens.' } },
  knobs: { PAUSE: { label: 'Pause between the lamps', min: 100, max: 1500, step: 50, unit: 'ms' } },
  see: ['Press "Run the program". The left lamp shines, then the right lamp, again and again.', 'Each lamp stays on for half a second. The number 500 in the program says so.', 'Move the slider "Pause between the lamps" and the crossing blinks faster or slower.', 'Choose "Line by line" to see which line switches which lamp.'],
  wrong: [['One lamp stays dark', 'Turn the LED round: the long leg belongs to the resistor, the short leg to GND.'], ['Both lamps stay dark', 'Check that setup sets each pin to OUTPUT, and that the short legs are connected with GND.'], ['The lamps blink at the same moment', 'In the second half of loop, one line must say LOW and the other HIGH.']],
  real: ['No library is needed.', 'The resistors may sit on either side of the LED. The current is the same.'],
  tasks: [
    { text: 'Make the crossing blink twice as fast.', hint: 'PAUSE is 500. Half of it is 250. Use the slider or change the number in the program.', done: rig => { const p = rig.period(18); return p !== null && p > 380 && p < 560; } },
    { text: 'Let both lamps blink at the same time.', hint: 'In the first half write HIGH in both lines, in the second half write LOW in both lines.', done: rig => { const a = rig.log[18], b = rig.log[19]; return a.length > 5 && b.length > 5 && Math.abs(a.at(-1)[0] - b.at(-1)[0]) < 5 && a.at(-1)[1] === b.at(-1)[1] && Math.abs(a.at(-2)[0] - b.at(-2)[0]) < 5; } },
  ],
  scene(k) {
    k.railway(88, 124); const e = k.engine(88), b = k.board([44, 30]); k.usb(); const s = k.crossing('signal', [22, 64], { turn: 0 }); k.pair('pair', [22, 24], { turn: 90 }); k.tree([104, 66]); k.tree([114, 58], 0.7, 'lime'); k.scene.spot('train', e, [4, -6, 20]); let puff = 0;
    k.fx((paint, scene) => { if (e.hidden || !puff) return; for (let i = 0; i < 3; i++) { const f = (scene.time * 0.9 + i / 3) % 1, q = paint.at(...e.world([9 - f * 16, 0, 25 + f * 16])); paint.c.globalAlpha = 1 - f; paint.c.beginPath(); paint.c.arc(q[0], q[1], paint.k * (1.6 + f * 3), 0, 7); paint.c.fillStyle = paint.tint('silver', 1); paint.c.fill(); paint.c.globalAlpha = 1; } scene.busy = true; });
    return (w, rig) => { b.on(true); s.lamps[0].set(rig.out(18) > 0.5); s.lamps[1].set(rig.out(19) > 0.5); puff = w.x !== w.goal; e.move({ at: [w.x, 88, 1.6] }); };
  },
};
