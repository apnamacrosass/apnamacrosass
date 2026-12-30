const Y = 104, ARM = 88, STOP = 64;
export default {
  n: 11, plate: [142, 122],
  code: `// Project 11: the barrier opens when a car comes
#include <ESP32Servo.h>

const int SENSOR = 27;            // LOW while a car stands in front of it
const int SERVO = 13;
const int CLOSED = 0;             // degrees
const int OPEN = 85;
const int WAIT = 2000;            // so long it stays open after the car

Servo barrier;
int angle = CLOSED;
unsigned long lastCar = 0;

void setup() {
  Serial.begin(115200);
  pinMode(SENSOR, INPUT);
  barrier.attach(SERVO);
  barrier.write(angle);
}

void moveTo(int goal) {           // slowly, degree by degree
  while (angle != goal) {
    if (goal > angle) {
      angle++;
    } else {
      angle--;
    }
    barrier.write(angle);
    delay(12);
  }
}

void loop() {
  if (digitalRead(SENSOR) == LOW) {
    if (angle == CLOSED) {
      Serial.println("A car. Open the barrier.");
      moveTo(OPEN);
    }
    lastCar = millis();
  }
  if (angle == OPEN && millis() - lastCar > WAIT) {
    Serial.println("The way is free. Close it.");
    moveTo(CLOSED);
  }
  delay(20);
}
`,
  world: { car: 0, drive: 0, x: 14, passed: 0 },
  read: { 27: w => (w.drive && w.x > 30 && w.x < 74 ? 0 : 1) },
  start(w) { Object.assign(w, { drive: 0, x: 14, passed: 0 }); },
  changed(w, id) { if (id === 'car' && w.car && !w.drive) { w.drive = 1; w.x = 14; } },
  tick(w, rig, dt) {
    const deg = rig.io.deg[13] ?? 0, m = rig.mem, seen = !!w.drive && w.x > 30 && w.x < 74; if (m.seen && !seen) { m.left = rig.time; m.held = null; } m.seen = seen; if (m.left && !m.held && deg < (m.deg ?? 0) - 0.5) m.held = rig.time - m.left; m.deg = deg;
    if (!w.drive) return; const next = w.x + 32 * dt; w.x = deg < 60 && w.x <= STOP && next > STOP ? STOP : next; m.hit = deg < 40 && w.x - 20 < ARM + 2 && w.x + 20 > ARM + 3; if (w.x > 124) { w.drive = 0; w.passed++; }
  },
  controls: [{ id: 'car', kind: 'push', label: 'Send a car' }],
  state: (w, rig) => rig.mem.hit ? ['The barrier hits the car!', 'bad'] : (rig.io.deg[13] ?? 0) > 60 ? ['Barrier open', 'good'] : w.drive && w.x >= STOP ? ['The car waits', 'warn'] : ['Barrier closed', ''],
  parts: [['bare', 1, 'ESP32 board'], ['servo', 1, 'Small servo SG90 with an arm'], ['beam', 1, 'Infrared sensor for near things'], ['jumper', 6, 'Jumper cables']],
  wiring: [['barrier', 'S', '13', 'orange', 'servo', 'Servo, orange cable (signal)'], ['barrier', '5V', '5V', 'red', '', 'Servo, red cable'], ['barrier', '-', 'GND3', 'black', '', 'Servo, brown cable'], ['sensor', '+', '3V3', 'red', '', 'Sensor, VCC'], ['sensor', 'S', '27', 'green', 'in', 'Sensor, OUT'], ['sensor', '-', 'GND', 'black', '', 'Sensor, GND']],
  cards: { board: 'board', barrier: { name: 'Servo with the barrier', text: 'A motor with gears that turns to the angle you name and holds it there. Fifty times each second the board sends the angle again.', fact: ['0 to 180°', 'is the range of this small servo.', 'servo'], knobs: ['OPEN', 'WAIT'] }, sensor: { name: 'Infrared sensor', text: 'Sends light that nobody sees. When the light comes back from a car, the pin gets LOW.', fact: ['LOW', 'means: something is near.'] }, car: { name: 'The car', text: 'It stops in front of the closed barrier and drives on when the arm is up.' } },
  knobs: { WAIT: { label: 'Stays open after the car', min: 500, max: 6000, step: 250, unit: 'ms' }, OPEN: { label: 'Angle when open', min: 60, max: 120, step: 5, unit: '°' } },
  see: ['Press "Run the program", then "Send a car".', 'The sensor sees the car and the barrier goes up, one degree after the other.', 'The car drives through. Two seconds later the barrier closes.', 'Without the small pause in moveTo the arm would jump. The pause makes it move gently.'],
  wrong: [['The servo trembles or the board starts again', 'The servo takes too much current from the USB cable. Give it its own 5 V supply and connect both GND.'], ['The barrier opens without a car', 'Turn the small screw on the sensor until it feels only near things. Sunlight can disturb it too.'], ['The arm turns the wrong way', 'Change the numbers of OPEN and CLOSED, or turn the servo round.']],
  real: ['In the Library Manager install "ESP32Servo".', 'Put the arm on the servo after the first start. Then the servo already stands at 0 degrees.'],
  tasks: [
    { text: 'Send a car through the barrier and wait until it is closed again.', hint: 'Press "Send a car" once. The rest happens by itself.', done: rig => rig.world.passed > 0 && (rig.io.deg[13] ?? 90) < 5 },
    { text: 'Let the barrier stay open for 4 seconds.', hint: 'Set WAIT to 4000, then send a car.', done: rig => rig.mem.held > 3700 && rig.mem.held < 4400 },
    { text: 'Count the cars and write the number to the serial monitor.', hint: 'Above setup write: int cars = 0; Below the line that writes "A car" add: cars++; Serial.println(cars); Then send two cars.', done: rig => rig.world.passed > 1 && /(^|\D)2(\D|$)/.test(rig.serial) },
  ],
  pose: { world: { drive: 1, x: 60 }, io: { deg: { 13: 60 } } },
  scene(k) {
    const b = k.board([36, 30]); k.usb(); k.road(Y, 142); const a = k.barrier('barrier', [78, 80], { turn: 90, long: 36 }), c = k.car('car', [14, Y], { c: 'blue' }); k.beam('sensor', [52, 78]); k.tree([18, 80], 0.8); k.tree([128, 78], 1, 'lime');
    return (w, rig, t, dt) => { b.on(true); k.ease('arm', rig.io.deg[13] ?? 0, dt, 22, v => a.set(v)); const size = Math.min(1, Math.max(0.01, w.x < 22 ? (w.x - 13.9) / 8 : (124 - w.x) / 8)); c.move({ at: [w.x, Y, 0], hide: !w.drive, size }); };
  },
};
