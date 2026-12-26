// Ready circuits from easy to hard. Parts: type, place, r = quarter turns, values. Wires: from pin to pin, "J" are solder dots.
import { PARTS } from './parts.js';

export const LEVELS = ['First steps', 'Electronics', 'Arduino'];
export const EXAMPLES = [
  { id: 'led', level: 0, name: 'LED with resistor', about: 'The first circuit of all. The resistor keeps the current at about 15 mA, so the LED shines and lives.', more: 'Change the resistor to 100 Ω and start again: the LED burns out.',
    parts: 'bat 0 0; res 7 -5 ohm=470; led 14 0 r1', wires: 'BAT1.+ R1.a; R1.b LED1.a; LED1.b BAT1.-' },
  { id: 'bulb', level: 0, name: 'Switch and bulb', about: 'Tap the switch while it runs. The bulb is made for 6 V and gets about half an ampere.', more: 'Set the battery to 12 V. How long does the bulb live?',
    parts: 'bat 0 0 volt=6; sw 7 -5; lamp 14 0 r1', wires: 'BAT1.+ S1.a; S1.b LA1.a; LA1.b BAT1.-' },
  { id: 'divider', level: 0, name: 'Voltage divider', about: 'Two resistors share 9 V. The bigger one gets the bigger part: 6 V of 9 V.', more: 'Make both resistors equal. The meter shows half of the voltage.',
    parts: 'bat 0 0; res 8 -4 r1; res 8 4 r1 ohm=2000; vm 15 4 r1', wires: 'BAT1.+ R1.a; R1.b R2.a; R2.b BAT1.-; R2.a VM1.+; R2.b VM1.-' },
  { id: 'rc', level: 0, name: 'Fill and empty a capacitor', about: 'Close the switch: the voltage rises fast, then slower and slower. After one second it has 63 % of the way. Open the switch and hold the button to empty it.', more: 'Double the resistor and it takes twice as long.', 
    parts: 'bat 0 0; sw 6 -5; res 13 -5 ohm=10000; cap 19 2 r1 farad=0.0001 kind=polar; btn 27 -1 r1; res 27 7 r1 ohm=1000; osc 15 -17 time=0.5 v1=2 v2=2 zero=low; gnd 0 14; dot 0 11; dot 19 -5; dot 9 -5; dot 19 11',
    wires: 'BAT1.+ S1.a; S1.b J3.p; J3.p R1.a; R1.b J2.p; J2.p C1.a; J2.p B1.a; B1.b R2.a; R2.b J4.p; C1.b J4.p; J4.p J1.p; J1.p BAT1.-; J1.p GND1.g; J2.p OSC1.1 yellow; J3.p OSC1.2 blue' },

  { id: 'transistor', level: 1, name: 'Transistor as a switch', about: 'Hold the button: less than 1 mA into the base switches about 15 mA through the LED.', more: 'Give the first resistor 1 MΩ. Now the base gets too little and the LED stays dim.',
    parts: 'bat 0 -5; dot 7 -18; btn 7 -10 r1; res 11 1 ohm=10000; npn 18 1; led 19 -6 r1 colour=green; res 19 -13 r1 ohm=470', wires: 'BAT1.+ J1.p; J1.p B1.a; B1.b R1.a; R1.b Q1.b; J1.p R2.a; R2.b LED1.a; LED1.b Q1.c; Q1.e BAT1.-' },
  { id: 'night', level: 1, name: 'Night lamp', about: 'When it gets dark the light sensor has many ohms. The voltage at the base rises and the LED comes on.', more: 'Move the light slider of the sensor from day to night.',
    parts: 'bat 0 -5; dot 8 -18; res 8 -8 r1 ohm=47000; dot 8 1; ldr 8 7 r1; npn 18 1; led 19 -6 r1 colour=white; res 19 -13 r1 ohm=390', wires: 'BAT1.+ J1.p; J1.p R1.a; R1.b J2.p; J2.p LDR1.a; J2.p Q1.b; J1.p R2.a; R2.b LED1.a; LED1.b Q1.c; Q1.e LDR1.b; LDR1.b BAT1.-' },
  { id: 'motor', level: 1, name: 'Motor with a MOSFET', about: 'The gate needs almost no current, yet the motor gets all it wants. The diode catches the kick of the motor coil when you let go.', more: 'Brake the motor with its slider and watch the current grow.',
    parts: 'bat 0 -3 volt=6; dot 8 -14; btn 8 -7 r1; dot 8 2; res 8 8 r1 ohm=10000; mos 17 2; mot 18 -7 r1; dio 24 -7 r3', wires: 'BAT1.+ J1.p; J1.p B1.a; B1.b J2.p; J2.p R1.a; J2.p Q1.g; J1.p M1.a; M1.a D1.b; M1.b D1.a; M1.b Q1.d; Q1.s R1.b; R1.b BAT1.-' },
  { id: 'relay', level: 1, name: 'Relay', about: 'A small 5 V circuit pulls the contact. The bulb belongs to its own 12 V circuit: the two never touch.', more: 'Connect the bulb to the other contact and it shines while you do not press.',
    parts: 'bat 0 0 volt=5; btn 5 -7; dio 9 0 r3; rel 16 0; lamp 23 -8 volt=12 watt=10; bat 29 0 volt=12; dot 9 -7; dot 9 7', wires: 'BAT1.+ B1.a; B1.b J1.p; J1.p D1.b; J1.p K1.c1; D1.a J2.p; J2.p K1.c2; J2.p BAT1.-; K1.no LA1.a; LA1.b BAT2.+; BAT2.- K1.com' },
  { id: 'rectifier', level: 1, name: 'Rectifier', speed: 0.01, about: 'Four diodes turn a voltage that swings into one that always has the same direction. The capacitor fills the gaps.', more: 'Remove the capacitor and look at the humps on the oscilloscope.', 
    parts: 'gen 0 0 amp=12; dio 8 -6 r3; dio 14 -6 r3; dio 8 6 r3; dio 14 6 r3; dot 8 0; dot 14 1; dot 14 -11; dot 14 11; cap 20 0 r1 farad=0.0001 kind=polar; res 26 0 r1; osc 6 -22 time=0.005 v1=5 v2=5; gnd 14 14; dot 20 -11; dot 20 11',
    wires: 'G1.+ J1.p; J1.p D1.a; J1.p D3.b; G1.- J2.p; J2.p D2.a; J2.p D4.b; D1.b J3.p; D2.b J3.p; D3.a J4.p; D4.a J4.p; J3.p J5.p; J5.p C1.a; J5.p R1.a; C1.b J6.p; R1.b J6.p; J6.p J4.p; J4.p GND1.g; G1.+ OSC1.1 yellow; J3.p OSC1.2 blue' },
  { id: 'regulator', level: 1, name: '5 V from a 9 V battery', about: 'The regulator gives exactly 5 V, even when the battery gets weaker. That is how many boards get their 5 V.', more: 'Set the battery to 6 V: too little for the regulator, the output sinks.',
    parts: 'bat 0 0; reg 9 -5; dot 16 -5; vm 16 1 r1; res 22 -5 ohm=220; led 28 1 r1; dot 9 7; dot 16 7', wires: 'BAT1.+ U1.i; U1.o J1.p; J1.p VM1.+; J1.p R1.a; R1.b LED1.a; LED1.b J3.p; VM1.- J3.p; J3.p J2.p; U1.g J2.p; J2.p BAT1.-' },
  { id: 'zener', level: 1, name: 'Zener diode', about: 'Turn the voltage up and down: the Zener diode holds about 5.1 V. The resistor takes the rest.', more: 'Look at the current through the ammeter while you turn.',
    parts: 'src 0 0 volt=12; am 7 -6; res 14 -6 ohm=470; dot 19 -6; zen 19 0 r3; vm 26 0 r1', wires: 'V1.+ AM1.+; AM1.- R1.a; R1.b J1.p; J1.p Z1.b; J1.p VM1.+; Z1.a VM1.-; Z1.a V1.-' },
  { id: 'opamp', level: 1, name: 'Amplifier with an op-amp', speed: 0.01, about: 'A wave of 0.2 V comes out eleven times bigger. The two resistors alone decide how much: 1 + 10 kΩ / 1 kΩ.', more: 'Make the wave 1 V high. The output cannot go beyond its supply and the tops are cut off.', 
    parts: 'gen 0 7 amp=0.2 hz=200; opa 15 0; res 6 -2; res 15 -8 ohm=10000; gnd 1 -1; gnd 0 12; bat 26 -9; bat 26 7; dot 26 -1; gnd 29 0; osc 13 -20 time=0.002 v1=1 v2=1 level=0; dot 22 0; dot 5 2',
    wires: 'G1.+ J3.p; J3.p U1.p; G1.- GND2.g; R1.a GND1.g; R1.b U1.m; U1.m R2.a; R2.b J2.p; U1.o J2.p; BAT1.+ U1.v+ red; BAT1.- J1.p; J1.p BAT2.+; J1.p GND3.g; BAT2.- U1.v-; J3.p OSC1.1 yellow; J2.p OSC1.2 blue' },
  { id: 'timer', level: 1, name: 'Blinker with a 555', about: 'No program needed: the capacitor fills and empties, and the 555 switches at one third and at two thirds of the voltage. It blinks about 1.4 times per second.', more: 'A smaller capacitor blinks faster.',
    parts: 'bat 0 0; dot 7 -13; res 7 -8 r1 ohm=10000; dot 7 -2; res 7 3 r1 ohm=47000; dot 7 8; cap 7 13 r1 farad=0.00001 kind=polar; t555 17 1; res 27 1 ohm=470; led 32 7 r1; dot 16 -13; dot 17 16',
    wires: 'BAT1.+ J1.p; J1.p R1.a; R1.b J2.p; J2.p R2.a; J2.p U1.dis; R2.b J3.p; J3.p C1.a; J3.p U1.trg; U1.trg U1.thr; J1.p J4.p; J4.p U1.vcc; J4.p U1.rst; U1.out R3.a; R3.b LED1.a; LED1.b J5.p; U1.gnd J5.p; J5.p C1.b; C1.b BAT1.-' },

  { id: 'blink', level: 2, name: 'Blink', about: 'The first program for every Arduino: the LED on pin 13 goes on and off once in two seconds.', more: 'Change the numbers in delay() and press Start again.',
    parts: 'uno 0 0; res -2 -17 r3 ohm=220; led -9 -17 r1', wires: 'UNO1.13 R1.a; R1.b LED1.a; LED1.b UNO1.GND3 black',
    code: `// The LED on pin 13 is on for one second and off for one second.
const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(1000);
  digitalWrite(LED, LOW);
  delay(1000);
}
` },
  { id: 'traffic', level: 2, name: 'Traffic light', about: 'Three LEDs, three pins and a small function of its own that switches all three at once.', more: 'Let the yellow light blink three times before red.',
    parts: 'uno 0 0; res 1 -16 r3 ohm=220; res 9 -16 r3 ohm=220; res 17 -16 r3 ohm=220; led 1 -23 r3; led 9 -23 r3 colour=yellow; led 17 -23 r3 colour=green', wires: 'UNO1.10 R1.a red; UNO1.9 R2.a yellow; UNO1.8 R3.a green; R1.b LED1.a; R2.b LED2.a; R3.b LED3.a; LED1.b LED2.b black; LED2.b LED3.b black; LED1.b UNO1.GND3 black',
    code: `// One round of a traffic light: red, green, yellow.
const int RED = 10;
const int YELLOW = 9;
const int GREEN = 8;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
}

// Switches all three lights and waits
void show(int red, int yellow, int green, int ms) {
  digitalWrite(RED, red);
  digitalWrite(YELLOW, yellow);
  digitalWrite(GREEN, green);
  delay(ms);
}

void loop() {
  show(HIGH, LOW, LOW, 3000);
  show(LOW, LOW, HIGH, 3000);
  show(LOW, HIGH, LOW, 1000);
}
` },
  { id: 'button', level: 2, name: 'Button', about: 'The LED shines while you hold the button. INPUT_PULLUP keeps the pin high until the button joins it with ground.', more: 'Write HIGH in place of LOW: now it shines while you do not press.',
    parts: 'uno 0 0; res -2 -17 r3 ohm=220; led -9 -17 r1 colour=blue; btn 7 -15', wires: 'UNO1.13 R1.a; R1.b LED1.a; LED1.b UNO1.GND3 black; UNO1.2 B1.b blue; B1.a UNO1.GND3 black',
    code: `const int BUTTON = 2;
const int LED = 13;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);   // HIGH until the button is pressed
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(BUTTON) == LOW) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}
` },
  { id: 'dimmer', level: 2, name: 'Dimmer', about: 'Turn the knob: the program reads its voltage and makes the LED brighter or darker with quick on and off.', more: 'Add an oscilloscope to pin 9 and look at the pulses.',
    parts: 'uno 0 0; pot 6 17 r2; res 2 -17 r3 ohm=220; led -8 -17 r1 colour=yellow', wires: 'UNO1.9 R1.a; R1.b LED1.a; LED1.b UNO1.GND3 black; UNO1.5V POT1.b red; UNO1.GND2 POT1.a black; UNO1.A0 POT1.w green',
    code: `const int KNOB = A0;
const int LED = 9;                 // a pin that can dim (marked with ~)

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  int knob = analogRead(KNOB);             // 0 to 1023
  int light = map(knob, 0, 1023, 0, 255);  // 0 to 255
  analogWrite(LED, light);
  delay(10);
}
` },
  { id: 'rgb', level: 2, name: 'All colours with one LED', about: 'Red, green and blue in one LED. The program lets one colour go and the next one come.', more: 'Write your own colour: colour(255, 80, 0) is orange.',
    parts: 'uno 0 0; res 0 -17 r3 ohm=220; res 6 -17 r3 ohm=220; res 12 -17 r3 ohm=220; rgb 6 -28 r3', wires: 'UNO1.11 R1.a red; UNO1.10 R2.a green; UNO1.9 R3.a blue; R1.b RGB1.r red; R2.b RGB1.g green; R3.b RGB1.b blue; RGB1.c UNO1.GND3 black',
    code: `const int RED = 11;
const int GREEN = 10;
const int BLUE = 9;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(GREEN, OUTPUT);
  pinMode(BLUE, OUTPUT);
}

void colour(int r, int g, int b) {   // each from 0 to 255
  analogWrite(RED, r);
  analogWrite(GREEN, g);
  analogWrite(BLUE, b);
}

void loop() {
  for (int i = 0; i < 256; i++) { colour(255 - i, i, 0); delay(8); }
  for (int i = 0; i < 256; i++) { colour(0, 255 - i, i); delay(8); }
  for (int i = 0; i < 256; i++) { colour(i, 0, 255 - i); delay(8); }
}
` },
  { id: 'serial', level: 2, name: 'Thermometer in the serial monitor', open: 'code', about: 'The thermistor changes its ohms with the heat. The program calculates the temperature and writes it into the serial monitor.', more: 'Move the temperature slider of the sensor.',
    parts: 'uno 0 0; dot 6 15; res 0 15 ohm=10000; ntc 12 15', wires: 'UNO1.A0 J1.p green; R1.b J1.p; J1.p TH1.a; UNO1.5V R1.a red; TH1.b UNO1.GND2 black',
    code: `// The thermistor has 10 kOhm at 25 degrees and fewer when it is warmer.
void setup() {
  Serial.begin(9600);
}

void loop() {
  int x = analogRead(A0);                       // 0 to 1023
  float ohm = 10000.0 * x / (1024.0 - x);       // voltage divider
  float kelvin = 1.0 / (1.0 / 298.15 + log(ohm / 10000.0) / 3950.0);

  Serial.print("Temperature: ");
  Serial.print(kelvin - 273.15, 1);
  Serial.println(" C");
  delay(500);
}
` },
  { id: 'melody', level: 2, name: 'Melody', about: 'The program plays the notes of a scale, up and down again. Your sound must be on.', more: 'Write other numbers into the list: 440 is the note A.',
    parts: 'uno 0 0; buz 0 -17 r2 kind=tone', wires: 'UNO1.8 BZ1.+ yellow; BZ1.- UNO1.GND3 black',
    code: `// One octave, up and down. The numbers are waves per second.
const int BUZZER = 8;
const int NOTES[] = {262, 294, 330, 349, 392, 440, 494, 523};

void play(int note) {
  tone(BUZZER, NOTES[note], 250);
  delay(300);
}

void setup() {
}

void loop() {
  for (int i = 0; i < 8; i++) play(i);
  for (int i = 6; i > 0; i--) play(i);
  delay(1000);
}
` },
  { id: 'servo', level: 2, name: 'Servo with a knob', about: 'The arm of the servo follows the knob from 0 to 180 degrees.', more: 'Let it swing by itself with a for loop.',
    parts: 'uno 0 0; pot 6 17 r2; srv 9 -18', wires: 'UNO1.9 SRV1.s yellow; UNO1.GND3 SRV1.- black; UNO1.5V SRV1.+ red; UNO1.5V POT1.b red; UNO1.GND2 POT1.a black; UNO1.A0 POT1.w green',
    code: `#include <Servo.h>

Servo arm;

void setup() {
  arm.attach(9);
}

void loop() {
  int knob = analogRead(A0);
  int angle = map(knob, 0, 1023, 0, 180);
  arm.write(angle);
  delay(15);
}
` },
  { id: 'lcd', level: 2, name: 'Hello on the LCD', about: 'Two lines of text with only four wires. The second line counts the seconds.', more: 'Write your own name between the quotation marks.',
    parts: 'uno 0 0; lcd 2 -21', wires: 'UNO1.SDA LCD1.sda blue; UNO1.SCL LCD1.scl yellow; UNO1.GND3 LCD1.gnd black; UNO1.5V LCD1.vcc red',
    code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // address, columns, rows

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Hello, world!");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Seconds: ");
  lcd.print(millis() / 1000);
  delay(200);
}
` },
  { id: 'digit', level: 2, name: 'Counter with seven segments', about: 'Seven LEDs form the digits 0 to 9. A small table in the program knows which strokes belong to which digit.', more: 'Count down from 9 to 0.',
    parts: 'uno 0 0; res -14 -19 r3 ohm=330; res -9 -19 r3 ohm=330; res -4 -19 r3 ohm=330; res 1 -19 r3 ohm=330; res 6 -19 r3 ohm=330; res 11 -19 r3 ohm=330; res 16 -19 r3 ohm=330; seg 4 -34; gnd 4 -25',
    wires: 'UNO1.8 R1.a; UNO1.7 R2.a; UNO1.6 R3.a; UNO1.5 R4.a; UNO1.4 R5.a; UNO1.3 R6.a; UNO1.2 R7.a; R1.b DIS1.f; R2.b DIS1.g; R3.b DIS1.e; R4.b DIS1.d; R5.b DIS1.c; R6.b DIS1.b; R7.b DIS1.a; DIS1.c2 GND1.g black',
    code: `// The pins of the strokes a, b, c, d, e, f, g
const int PINS[7] = {2, 3, 4, 5, 6, 8, 7};

// Which strokes shine: the last bit is a, the first bit is g
const byte DIGITS[10] = {
  B0111111, B0000110, B1011011, B1001111, B1100110,
  B1101101, B1111101, B0000111, B1111111, B1101111
};

void setup() {
  for (int i = 0; i < 7; i++) pinMode(PINS[i], OUTPUT);
}

void loop() {
  for (int n = 0; n < 10; n++) {
    for (int i = 0; i < 7; i++) {
      digitalWrite(PINS[i], bitRead(DIGITS[n], i));
    }
    delay(1000);
  }
}
` },
  { id: 'level', level: 2, name: 'Level meter with ten LEDs', about: 'The more you turn the knob, the more LEDs shine. Ten resistors, one for each LED.', more: 'Let only one LED shine, like a pointer.',
    parts: `uno 0 0; pot 6 17 r2; ${Array.from({ length: 10 }, (_, i) => `res ${-15 + i * 4} -20 r3 ohm=220`).join('; ')}; bar 4 -33 r2; gnd 13 -35`,
    wires: `${Array.from({ length: 10 }, (_, i) => `UNO1.${11 - i} R${i + 1}.a; R${i + 1}.b LB1.a${10 - i}`).join('; ')}; ${Array.from({ length: 9 }, (_, i) => `LB1.k${i + 1} LB1.k${i + 2} black`).join('; ')}; LB1.k1 GND1.g black; UNO1.5V POT1.b red; UNO1.GND2 POT1.a black; UNO1.A0 POT1.w green`,
    code: `// The LEDs hang on the pins 11 (left) to 2 (right).
void setup() {
  for (int pin = 2; pin <= 11; pin++) pinMode(pin, OUTPUT);
}

void loop() {
  int level = map(analogRead(A0), 0, 1020, 0, 10);
  for (int i = 0; i < 10; i++) {
    digitalWrite(11 - i, i < level ? HIGH : LOW);
  }
  delay(20);
}
` },
  { id: 'oled', level: 2, name: 'Bouncing ball on the OLED', about: 'A screen of 128 by 64 dots. The program draws a frame and a ball, again and again.', more: 'Change dx and dy to make the ball faster.',
    parts: 'uno 0 0; oled 6 23', wires: 'UNO1.A4 OLED1.sda blue; UNO1.A5 OLED1.scl yellow; UNO1.GND OLED1.gnd black; UNO1.5V OLED1.vcc red',
    code: `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 screen(128, 64, &Wire, -1);

int x = 20, y = 30;     // where the ball is
int dx = 3, dy = 2;     // how far it moves each time

void setup() {
  screen.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  screen.setTextSize(1);
  screen.setTextColor(SSD1306_WHITE);
}

void loop() {
  x = x + dx;
  y = y + dy;
  if (x < 8 || x > 119) dx = -dx;
  if (y < 18 || y > 56) dy = -dy;

  screen.clearDisplay();
  screen.setCursor(0, 0);
  screen.print("Bouncing ball");
  screen.drawRect(0, 11, 128, 53, SSD1306_WHITE);
  screen.fillCircle(x, y, 4, SSD1306_WHITE);
  screen.display();
}
` },
  { id: 'heart', level: 2, name: 'Heart on the LED matrix', about: 'Two pictures of 8 by 8 dots, one big and one small, and the heart beats.', more: 'Draw your own picture: 1 is a light, 0 is dark.',
    parts: 'uno 0 0; mat 4 -21', wires: 'UNO1.12 MAT1.din blue; UNO1.11 MAT1.clk yellow; UNO1.10 MAT1.cs green; UNO1.GND3 MAT1.gnd black; UNO1.5V MAT1.vcc red',
    code: `#include <LedControl.h>

LedControl dots(12, 11, 10, 1);   // data, clock, select, one display

const byte BIG[8] = {
  B01100110,
  B11111111,
  B11111111,
  B11111111,
  B01111110,
  B00111100,
  B00011000,
  B00000000
};

const byte SMALL[8] = {
  B00000000,
  B00100100,
  B01111110,
  B01111110,
  B00111100,
  B00011000,
  B00000000,
  B00000000
};

void setup() {
  dots.shutdown(0, false);   // wake up
  dots.setIntensity(0, 8);
  dots.clearDisplay(0);
}

void show(const byte picture[]) {
  for (int row = 0; row < 8; row++) dots.setRow(0, row, picture[row]);
}

void loop() {
  show(BIG);
  delay(500);
  show(SMALL);
  delay(300);
}
` },
];

// Writes an example in the form in which circuits are saved
export function saved(e) {
  const count = {}, parts = e.parts.split(';').map(s => s.trim().split(/\s+/)).map(([t, x, y, ...rest]) => {
    const ref = PARTS[t].ref, v = {}; count[ref] = (count[ref] ?? 0) + 1; let r = 0, m = 0;
    for (const s of rest) if (/^r\d$/.test(s)) r = +s[1]; else if (s === 'm') m = 1; else { const [k, z] = s.split('='); v[k] = z !== '' && Number.isFinite(+z) ? +z : z; }
    return [ref + count[ref], t, +x, +y, r, m, v];
  });
  return { circuit: 1, name: e.name, parts, wires: e.wires.split(';').map(s => { const [a, b, c] = s.trim().split(/\s+/); return [a.replace('.', ' '), b.replace('.', ' '), c ?? 'copper', [], []]; }), code: e.code ?? '', speed: e.speed ?? 1 };
}
