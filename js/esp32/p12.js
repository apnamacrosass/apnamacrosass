export default {
  n: 12, plate: [142, 112],
  code: `// Project 12: the knob drives a wheel forward and backward
const int KNOB = 34;
const int FORWARD = 25;           // to IN1 of the motor driver
const int BACKWARD = 26;          // to IN2 of the motor driver
const int REST = 300;             // around the middle the wheel stands still

void setup() {
  pinMode(FORWARD, OUTPUT);
  pinMode(BACKWARD, OUTPUT);
}

void drive(int speed) {           // from -255 to 255
  if (speed > 0) {
    analogWrite(FORWARD, speed);
    analogWrite(BACKWARD, 0);
  } else {
    analogWrite(FORWARD, 0);
    analogWrite(BACKWARD, -speed);
  }
}

void loop() {
  int value = analogRead(KNOB) - 2048;      // the middle is 0 now
  if (abs(value) < REST) {
    drive(0);
  } else {
    drive(map(value, -2048, 2047, -255, 255));
  }
  delay(20);
}
`,
  world: { knob: 50, speed: 0, angle: 0 },
  read: { 34: w => w.knob * 40.95 },
  // a simple motor: below one fifth of the power it does not start, and it needs a moment to get fast
  tick(w, rig, dt) {
    const want = rig.out(25) - rig.out(26), both = rig.out(25) > 0.1 && rig.out(26) > 0.1, goal = Math.abs(want) < 0.2 || both ? 0 : want, m = rig.mem; w.speed += (goal - w.speed) * Math.min(1, dt * 5); w.angle = (w.angle + w.speed * 620 * dt) % 360;
    const far = Math.abs(w.knob - 50) / 50; if (far < 0.9) m.lag = 0; else if (Math.abs(want) < 0.8) m.lag = (m.lag ?? 0) + dt; else if (m.lag > 0.4) m.gentle = true;
  },
  controls: [{ id: 'knob', kind: 'range', label: 'Knob', min: 0, max: 100, step: 1, unit: '%', ends: ['backward', 'forward'] }],
  state: w => Math.abs(w.speed) < 0.05 ? ['The wheel stands still', ''] : [`${w.speed > 0 ? 'Forward' : 'Backward'} with ${Math.round(Math.abs(w.speed) * 100)} % power`, 'good'],
  parts: [['bare', 1, 'ESP32 board'], ['driver', 1, 'Motor driver DRV8833'], ['wheel', 1, 'Small gear motor (3 to 6 V) with wheel'], ['battery', 1, 'Holder with 4 AA batteries (6 V)'], ['knob', 1, 'Turning knob 10 kΩ (potentiometer)'], ['jumper', 11, 'Jumper cables']],
  wiring: [['driver', 'IN1', '25', 'yellow', 'pwm', 'Motor driver, IN1'], ['driver', 'IN2', '26', 'orange', 'pwm', 'Motor driver, IN2'], ['driver', 'SLP', 'knob.+', 'red', '', 'Motor driver, sleep pin (nSLEEP or EEP)', '3.3 V, with the knob'], ['driver', '-', 'GND3', 'black', '', 'Motor driver, GND'], ['driver', 'VM', 'battery.+', 'red', '', 'Motor driver, VM', 'Battery, plus'], ['battery', '-', 'GND2', 'black', '', 'Battery, minus'], ['wheel', 'A', 'driver.A', 'teal', '', 'Motor, one cable', 'Motor driver, OUT1'], ['wheel', 'B', 'driver.B', 'grey', '', 'Motor, other cable', 'Motor driver, OUT2'], ['knob', '+', '3V3', 'red', '', 'Knob, one outer leg'], ['knob', 'S', '34', 'green', 'analog', 'Knob, middle leg'], ['knob', '-', 'GND', 'black', '', 'Knob, other outer leg']],
  cards: { board: 'board', knob: { like: 'knob', knobs: ['REST'] }, driver: 'driver', battery: { like: 'battery', fact: ['6 V', 'come from four AA batteries with 1.5 V each.'] }, wheel: { name: 'Motor with wheel', text: 'Turn the current round and the motor turns the other way. Short pushes of current make it slow, long ones make it fast.', fact: ['3 to 6 V', 'is the usual range of these small motors.'] } },
  knobs: { REST: { label: 'Rest around the middle', min: 100, max: 1000, step: 50, unit: '' } },
  see: ['Press "Run the program". The knob stands in the middle and the wheel rests.', 'Turn the knob to the right. The wheel turns forward, faster and faster.', 'Turn it to the left. The wheel stops and then turns backward.', 'Only one of the two pins is active at a time. That decides the direction.'],
  wrong: [['The motor does not move at all', 'The sleep pin of the driver must get 3.3 V. On some boards it is called EEP, on some a small bridge must be closed.'], ['The motor hums but does not turn', 'The power is too small to start. Turn the knob further.'], ['The board starts again when the motor starts', 'The motor needs its own battery. Connect only GND of the battery with the board.']],
  real: ['No library is needed. analogWrite comes with the current ESP32 board package (version 3).', 'Never connect a motor straight to a pin. It can destroy the board.'],
  model: 'The motor in the picture is simplified. A real one gets slower when it has to push something heavy.',
  tasks: [
    { text: 'Drive forward with full power, then backward with full power.', hint: 'Turn the knob to both ends and wait a moment each time.', done: rig => { if (rig.world.speed > 0.93) rig.mem.fore = 1; if (rig.mem.fore && rig.world.speed < -0.93) rig.mem.back = 1; return !!rig.mem.back; } },
    { text: 'Turn the direction round: the knob to the right shall drive backward.', hint: 'Swap the numbers of FORWARD and BACKWARD, or write drive with a minus.', done: rig => rig.world.knob > 80 && rig.world.speed < -0.5 },
    { text: 'Let the wheel start gently, even when you turn the knob fast.', hint: 'Keep the speed in a number of its own and change it by only 5 in every round: if (speed < goal) speed = speed + 5;', done: rig => !!rig.mem.gentle },
  ],
  pose: { world: { knob: 82, angle: 40 }, out: { 25: 0.6 } },
  scene(k) {
    const b = k.board([42, 30]); k.usb(); const n = k.knob('knob', [118, 34], { turn: -90 }), m = k.wheel('wheel', [116, 88]); k.driver('driver', [66, 82]); k.battery('battery', [22, 86]);
    return (w, rig) => { b.on(true); n.set(w.knob / 100); m.set(w.angle); };
  },
};
