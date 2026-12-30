import { mix, colourName } from './mix.js';
const now = rig => [25, 26, 27].map(p => rig.out(p));
export default {
  n: 6,
  code: `// Project 6: the knob chooses the colour of the lamp
const int KNOB = 34;
const int RED_PIN = 25;
const int GREEN_PIN = 26;
const int BLUE_PIN = 27;
const int BRIGHT = 255;           // 255 = full light, 0 = dark

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(BLUE_PIN, OUTPUT);
}

void light(int red, int green, int blue) {
  analogWrite(RED_PIN, red);
  analogWrite(GREEN_PIN, green);
  analogWrite(BLUE_PIN, blue);
}

// All colours lie on a circle: 0 is red, 120 is green, 240 is blue
void showColour(int angle) {
  int up = map(angle % 120, 0, 120, 0, BRIGHT);
  int down = BRIGHT - up;
  if (angle < 120) {
    light(down, up, 0);           // from red to green
  } else if (angle < 240) {
    light(0, down, up);           // from green to blue
  } else {
    light(up, 0, down);           // from blue back to red
  }
}

void loop() {
  int value = analogRead(KNOB);   // 0 to 4095
  showColour(map(value, 0, 4095, 0, 359));
  delay(20);
}
`,
  world: { knob: 8, dark: 0 },
  read: { 34: w => w.knob * 40.95 },
  controls: [{ id: 'knob', kind: 'range', label: 'Knob', min: 0, max: 100, step: 1, unit: '%', ends: ['left', 'right'] }, { id: 'dark', kind: 'switch', label: 'Room', states: ['light', 'dark'], act: ['Make it dark', 'Make it light'] }],
  state: (w, rig) => { const c = now(rig), sum = c[0] + c[1] + c[2]; return sum < 0.02 ? ['Lamp off', ''] : [`The lamp shines ${colourName(...c)}`, 'good']; },
  parts: [['bare', 1, 'ESP32 board'], ['rgb', 1, 'RGB LED with shared minus (common cathode)'], ['ohm', 3, 'Resistor 330 Ω (orange, orange, brown)'], ['knob', 1, 'Turning knob 10 kΩ (potentiometer)'], ['jumper', 7, 'Jumper cables']],
  wiring: [['knob', '+', '3V3', 'red', '', 'Knob, one outer leg'], ['knob', 'S', '34', 'green', 'analog', 'Knob, middle leg'], ['knob', '-', 'GND', 'black', '', 'Knob, other outer leg'], ['lamp', 'R', '25', 'red', 'pwm', 'Red leg of the LED, through a resistor'], ['lamp', 'G', '26', 'green', 'pwm', 'Green leg, through a resistor'], ['lamp', 'B', '27', 'blue', 'pwm', 'Blue leg, through a resistor'], ['lamp', '-', 'GND3', 'black', '', 'Longest leg of the LED']],
  cards: { board: 'board', knob: 'knob', lamp: { like: 'rgb', knobs: ['BRIGHT'] } },
  knobs: { BRIGHT: { label: 'Brightness of the lamp', min: 15, max: 255, step: 10, unit: '' } },
  see: ['Press "Run the program". The lamp shines orange.', 'Turn the knob in the picture or with the slider. The colour runs from red over green and blue back to red.', 'Make the room dark. Then you see the light best.', 'The program mixes only two colours at a time: while one gets weaker, the next gets stronger.'],
  wrong: [['The colours are the wrong way round', 'Your LED has a shared plus (common anode). Connect the longest leg to 3.3 V and write 255 - red, 255 - green and 255 - blue.'], ['One colour is missing', 'Test each colour alone, for example light(255, 0, 0). Then check its leg and its resistor.'], ['The knob works backwards', 'Swap the cables on its two outer legs.']],
  real: ['No library is needed. analogWrite comes with the current ESP32 board package (version 3).', 'Put a paper egg or a frosted glass over the LED. Then the three colours mix well.'],
  tasks: [
    { text: 'Make the lamp blue.', hint: 'Blue lies at 240 of 360 degrees. That is two thirds of the way to the right.', done: rig => { const [r, g, b] = now(rig); return b > 0.6 * (r + g + b) && b > 0.1 && b > 3 * r && b > 3 * g; } },
    { text: 'Let the lamp shine with half of its light.', hint: 'Full light is 255. Set BRIGHT to about 125 with the slider or in the program.', done: rig => { const c = now(rig), sum = c[0] + c[1] + c[2]; return sum > 0.4 && sum < 0.6; } },
    { text: 'Let the lamp change its colour by itself.', hint: 'Use the clock instead of the knob. In loop write: showColour(millis() / 20 % 360);', done: rig => (rig.since('knob') ?? rig.time) > 3500 && rig.time > 3500 && [25, 26, 27].filter(p => rig.log[p].filter(e => e[0] > rig.time - 3000).length > 8).length >= 2 },
  ],
  night: w => w.dark,
  pose: { world: { knob: 70 }, out: { 25: 0.25, 27: 0.75 } },
  scene(k) { const b = k.board([32, 30]); k.usb(); const e = k.egg('lamp', [54, 84]), n = k.knob('knob', [104, 82]); k.book([17, 82]); return (w, rig) => { const c = now(rig); b.on(true); n.set(w.knob / 100); e.set(mix(...c), Math.min(1, c[0] + c[1] + c[2])); }; },
};
