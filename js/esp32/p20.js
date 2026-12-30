export default {
  n: 20, plate: [166, 138],
  code: `// Project 20: a small smart home. Four jobs, one board.
#include <ESP32Servo.h>
#include <DHT.h>

const int BUTTON = 4;
const int DOOR = 13;              // servo
const int MOTION = 14;            // HIGH when somebody moves
const int BUZZER = 22;
const int FAN = 26;
const int CLIMATE = 27;           // temperature
const int LAMP = 33;
const int LIGHT = 34;             // a small number means: dark

const int DARK = 1500;
const int STAY = 6000;            // door and lamp: so long after the last motion
const float HOT = 28.0;
const float COOL = 26.0;

Servo door;
DHT dht(CLIMATE, DHT22);
bool away = false;                // true: nobody is at home
bool guest = false;
bool ringing = false;
bool moved = false;
bool wasPressed = false;
unsigned long lastMotion = 0;
unsigned long lastLook = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(MOTION, INPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(FAN, OUTPUT);
  pinMode(LAMP, OUTPUT);
  door.attach(DOOR);
  door.write(0);
  dht.begin();
}

void askButton() {                // one press when you leave, one when you come back
  bool pressed = digitalRead(BUTTON) == LOW;
  if (pressed && !wasPressed) {
    away = !away;
    ringing = false;
    Serial.println(away ? "Nobody at home" : "Welcome home");
  }
  wasPressed = pressed;
}

void askMotion() {                // the same sensor greets a guest or calls the alarm
  bool moves = digitalRead(MOTION);
  if (moves && !moved) {
    if (away) {
      ringing = true;
      Serial.println("Alarm!");
    } else {
      guest = true;
      Serial.println("Hello, come in");
    }
  }
  moved = moves;
  if (moves) {
    lastMotion = millis();
  }
  if (millis() - lastMotion > STAY) {
    guest = false;
  }
}

void doorAndLamp() {
  bool dark = analogRead(LIGHT) < DARK;
  door.write(guest ? 90 : 0);
  digitalWrite(LAMP, guest && dark);
}

void climate() {                  // looks only every two seconds
  if (millis() - lastLook < 2000) {
    return;
  }
  lastLook = millis();
  float t = dht.readTemperature();
  if (t > HOT) {
    digitalWrite(FAN, HIGH);
  }
  if (t < COOL) {
    digitalWrite(FAN, LOW);
  }
}

void loop() {                     // every job gets a short turn, nobody waits
  askButton();
  askMotion();
  doorAndLamp();
  climate();
  digitalWrite(BUZZER, ringing && millis() / 200 % 2);
  delay(10);
}
`,
  world: { day: 80, temp: 23, guest: 0, way: 0, felt: 0, button: 0, speed: 0, angle: 0 },
  // the light sensor follows the same curve as in project 5
  read: { 34: w => { const lux = 0.3 * 10 ** (w.day / 25), ohm = 15000 * (lux / 10) ** -0.7; return 4095 * 10000 / (10000 + ohm); }, 14: w => (w.felt > 0 ? 1 : 0), 4: w => (w.button ? 0 : 1) },
  beeper: 22,
  dht: w => ({ t: w.temp, h: 50 }),
  start(w) { w.way = w.guest; w.felt = 0; },
  tick(w, rig, dt) {
    const d = w.guest - w.way; if (d) { w.way = Math.abs(d) < dt / 2.4 ? w.guest : w.way + Math.sign(d) * dt / 2.4; w.felt = 2.5; } else w.felt = Math.max(0, w.felt - dt);
    w.speed += ((rig.out(26) > 0.5 ? 1 : 0) - w.speed) * Math.min(1, dt * 3); w.angle = (w.angle + w.speed * 800 * dt) % 360;
  },
  controls: [{ id: 'day', kind: 'range', label: 'Daylight', min: 0, max: 100, step: 1, unit: '%', ends: ['night', 'noon'] }, { id: 'temp', kind: 'range', label: 'Temperature', min: 10, max: 40, step: 0.5, unit: '°C', ends: ['cool', 'hot'] }, { id: 'guest', kind: 'switch', label: 'Somebody', states: ['far away', 'at the door'], act: ['Let somebody come', 'Send him away'] }, { id: 'button', kind: 'push', label: 'Press the button (leave or come back)' }],
  state: (w, rig) => {
    if (rig.beeps.length && rig.time - rig.beeps.at(-1)[0] < 600) return ['Alarm! Somebody is at the empty house', 'bad']; const fan = rig.out(26) > 0.5 ? ', the fan blows' : '';
    if ((rig.io.deg[13] ?? 0) > 45) return [`Door open, lamp ${rig.out(33) > 0.5 ? 'on' : 'off'}${fan}`, 'good']; return /Nobody at home\s*$/.test(rig.serial) ? [`The empty house watches${fan}`, 'warn'] : [`Door closed${fan}`, ''];
  },
  parts: [['bare', 1, 'ESP32 board'], ['servo', 1, 'Small servo SG90 for the door'], ['pir', 1, 'Motion sensor HC-SR501'], ['ldr', 1, 'Light sensor (LDR) with a 10 kΩ resistor'], ['dht', 1, 'Sensor module DHT22'], ['fan', 1, 'Small fan with a 5 V motor'], ['mosfet', 1, 'MOSFET module with diode, for 3.3 V signals'], ['battery:3', 1, 'Holder with 3 AA batteries (4.5 V)'], ['led', 1, 'Yellow LED with a 330 Ω resistor'], ['buzzer', 1, 'Active buzzer (beeps by itself)'], ['button', 1, 'Push button'], ['strip', 1, 'Power strip (breadboard)'], ['jumper', 26, 'Jumper cables']],
  wiring: [['strip', 'V', '3V3', 'red', '', 'Power strip, plus row'], ['strip', 'G', 'GND', 'black', '', 'Power strip, minus row'], ['door', 'S', '13', 'orange', 'servo', 'Servo, orange cable (signal)'], ['door', '5V', '5V', 'red', '', 'Servo, red cable'], ['door', '-', 'GND3', 'black', '', 'Servo, brown cable'], ['sensor', '+', 'door.5V', 'red', '', 'Motion sensor, VCC', '5V, with the servo'], ['sensor', 'S', '14', 'green', 'in', 'Motion sensor, OUT'], ['sensor', '-', '-', 'black', '', 'Motion sensor, GND'], ['light', '+', '+', 'red', '', 'Light sensor, one leg'], ['light', 'S', '34', 'green', 'analog', 'Light sensor, other leg, with the 10 kΩ resistor'], ['light', '-', '-', 'black', '', 'Other end of the 10 kΩ resistor'], ['dht', '+', '+', 'red', '', 'DHT22, plus'], ['dht', 'S', '27', 'blue', 'dht', 'DHT22, data (OUT)'], ['dht', '-', '-', 'black', '', 'DHT22, minus'], ['lamp', '+', '33', 'yellow', 'out', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', '-', 'black', '', 'Short leg of the LED'], ['mosfet', 'S', '26', 'yellow', 'out', 'Transistor, signal'], ['mosfet', '-', 'battery.-', 'black', '', 'Transistor, GND', 'Battery, minus'], ['mosfet', 'V+', 'battery.+', 'red', '', 'Transistor, supply', 'Battery, plus'], ['battery', '-', '-', 'black', '', 'Battery, minus'], ['fan', '+', 'mosfet.M+', 'red', '', 'Fan, plus', 'Transistor, output plus'], ['fan', '-', 'mosfet.M-', 'black', '', 'Fan, minus', 'Transistor, output minus'], ['button', '1', '4', 'teal', 'pullup', 'Button, one leg'], ['button', '2', 'GND2', 'black', '', 'Button, other leg'], ['buzzer', '+', '22', 'purple', 'out', 'Buzzer, plus'], ['buzzer', '-', '-', 'black', '', 'Buzzer, minus']],
  cards: { board: { like: 'board', text: 'One small computer does four jobs. It gives each job a short turn, a hundred times each second.' }, door: { name: 'Door with a servo', text: 'The servo sits at the hinge. The program names an angle and the door turns there.', fact: ['0 to 180°', 'is the range of this small servo.', 'servo'], knobs: ['STAY'] }, sensor: 'pir', light: { like: 'ldr', knobs: ['DARK'] }, dht: { like: 'dht', knobs: ['HOT'] }, lamp: { like: 'led', name: 'Lamp at the door', text: 'It shines only when somebody comes and it is dark. Two sensors decide together.' }, fan: { name: 'Fan', text: 'It starts above 28 degrees and stops below 26. In between it stays as it is.', fact: ['2 degrees', 'lie between on and off in the original program. That keeps the fan calm.'] }, mosfet: 'mosfet', battery: { like: 'battery', fact: ['4.5 V', 'come from three AA batteries with 1.5 V each.'] }, button: { like: 'button', text: 'Press it when you leave the house and again when you come back.' }, buzzer: { name: 'Active buzzer', text: 'It beeps by itself as soon as it gets current. The program only switches it on and off.', fact: ['20 mA', 'is the most it may need from the pin. See its data sheet.'] }, strip: 'strip' },
  knobs: { DARK: { label: 'It is dark below', min: 300, max: 2700, step: 100, unit: '' }, STAY: { label: 'Door and lamp wait after the last motion', min: 1000, max: 15000, step: 500, unit: 'ms' }, HOT: { label: 'The fan starts above', min: 26.5, max: 38, step: 0.5, unit: '°C' } },
  see: ['Press "Run the program" and let somebody come. The door opens and closes again six seconds after the last motion.', 'Pull "Daylight" down and let him come once more. Now the lamp shines too.', 'Make it hot. The fan starts, and the door still works at the same time.', 'Press the button, as if you leave. The next motion rings the alarm and the door stays closed.', 'No job waits with a long delay. That is why four jobs fit into one program.'],
  wrong: [['The lamp flickers in the evening', 'Its own light falls on the light sensor. Put the sensor where the lamp does not shine.'], ['The board starts again when the door moves', 'Servo and motion sensor take current from the pin 5V. A strong USB supply helps, or give the servo its own 5 V and connect all GND.'], ['Everything reacts slowly', 'Look for a long delay in one of the functions. One waiting job stops all the others.'], ['You hear only a click', 'You have a passive buzzer. This program needs an active one, or use tone as in the burglar alarm.']],
  real: ['Build and test one job after the other: first the lamp, then the door, the fan and the alarm.', 'Install "ESP32Servo" and "DHT sensor library" in the Library Manager.', 'Choose a buzzer that needs less than 20 mA, see its data sheet.', 'Keep to batteries and USB. Lamps and fans for the wall socket are work for an electrician.'],
  model: 'The house in the picture is simplified. A real door needs a stronger motor and a way to open it by hand.',
  tasks: [
    { text: 'Welcome a guest in the dark: the door opens and the lamp shines.', hint: 'Pull "Daylight" below 30 % and let somebody come.', done: rig => rig.out(33) > 0.5 && rig.io.deg[13] > 60 },
    { text: 'Leave the house and let somebody come. What does the house do now?', hint: 'Press the button first. The serial monitor writes "Nobody at home".', done: rig => rig.heard() && rig.touched.has('guest') && /Nobody at home/.test(rig.serial) },
    { text: 'Let the lamp blink as long as the alarm rings.', hint: 'In loop, above delay(10), write: if (ringing) { digitalWrite(LAMP, millis() / 250 % 2); }', done: rig => { const from = rig.beeps[0]?.[0]; return from !== undefined && rig.log[33].filter(e => e[1] && e[0] >= from).length > 3 && rig.time - from > 1500; } },
  ],
  night: w => 1 - w.day / 100,
  pose: { world: { day: 20, guest: 1, way: 1 }, out: { 33: 1 }, io: { deg: { 13: 90 } } },
  scene(k) {
    const b = k.board([48, 30]); k.usb(); const h = k.house('door', [66, 92]), f = k.fan('fan', [22, 116], { turn: 90 }), l = k.lantern('lamp', [104, 80]), m = k.person('guest', [156, 82], { c: 'red', hat: 'yellow' });
    k.mosfet('mosfet', [42, 90]); k.battery('battery', [18, 78], { n: 3 }); k.pir('sensor', [136, 62]); k.dht('dht', [116, 56]); k.ldr('light', [150, 34], { turn: -90 }); k.strip('strip', [124, 28], { turn: 90, n: 7 }); const p = k.button('button', [66, 11], { turn: 180, c: 'blue' }), z = k.buzzer('buzzer', [100, 11], { turn: 180 }); k.tree([142, 118], 0.9);
    return (w, rig, t, dt) => { b.on(true); k.ease('door', (rig.io.deg[13] ?? 0) / 90, dt, 9, v => h.open(v)); h.day(w.day / 100); f.set(w.angle, w.speed); l.set(rig.out(33)); p.press(w.button); z.set(rig.io.hz[22]); const v = w.way; m.move({ at: [156 - v * 68, 82 - Math.sin(v * 3.14) * 3, Math.abs(Math.sin(v * 24)) * 1.4], hide: v < 0.02, size: Math.min(1, 0.4 + v * 6) }); };
  },
};
