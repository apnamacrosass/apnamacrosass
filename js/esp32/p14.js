const all = (px, x0, y0, x1, y1) => { if (!px) return false; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!px[y * 128 + x]) return false; return true; };
export default {
  n: 14, plate: [146, 112], extra: 'screen',
  code: `// Project 14: temperature and moisture on a small display
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

const int SENSOR = 27;
Adafruit_SSD1306 display(128, 64, &Wire, -1);
DHT dht(SENSOR, DHT22);

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);             // the pins for SDA and SCL
  dht.begin();
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("No display found");
  }
  display.setTextColor(SSD1306_WHITE);
}

void show(float t, float h) {
  display.clearDisplay();
  display.setTextSize(1);
  display.setCursor(6, 5);
  display.print("Temperature");
  display.setTextSize(2);
  display.setCursor(6, 16);
  display.print(t, 1);
  display.print(" C");
  display.setTextSize(1);
  display.setCursor(6, 38);
  display.print("Moisture ");
  display.print(h, 0);
  display.print(" %");
  display.drawRect(6, 50, 116, 9, SSD1306_WHITE);        // a bar from 0 to 100 %
  display.fillRect(8, 52, h * 1.12, 5, SSD1306_WHITE);
  display.display();                                     // now the picture appears
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (isnan(t) || isnan(h)) {
    Serial.println("No answer from the sensor");
  } else {
    show(t, h);
  }
  delay(2000);
}
`,
  world: { temp: 21, moist: 45 },
  dht: (w, rig) => { rig.mem.shown = [w.temp, w.moist]; return { t: w.temp, h: w.moist }; },
  controls: [{ id: 'temp', kind: 'range', label: 'Temperature', min: -10, max: 50, step: 0.5, unit: '°C', ends: ['frost', 'summer'], path: [[20, 88, 12], [20, 88, 44]] }, { id: 'moist', kind: 'range', label: 'Moisture of the air', min: 0, max: 100, step: 1, unit: '%', ends: ['dry', 'fog'] }],
  state: (w, rig) => !rig.io.pixels?.some(Boolean) ? ['The display is dark', ''] : [`The display shows ${rig.mem.shown[0].toFixed(1)} °C and ${Math.round(rig.mem.shown[1])} %`, 'good'],
  parts: [['bare', 1, 'ESP32 board'], ['dht', 1, 'Sensor module DHT22'], ['oled', 1, 'OLED display 0.96 inch, 128 × 64, SSD1306, I2C'], ['strip', 1, 'Power strip (breadboard)'], ['jumper', 9, 'Jumper cables']],
  wiring: [['strip', 'V', '3V3', 'red', '', 'Power strip, plus row'], ['strip', 'G', 'GND', 'black', '', 'Power strip, minus row'], ['dht', '+', '+', 'red', '', 'Sensor, plus'], ['dht', 'S', '27', 'green', 'dht', 'Sensor, data (OUT)'], ['dht', '-', 'GND3', 'black', '', 'Sensor, minus'], ['display', '+', '+', 'red', '', 'Display, VCC'], ['display', '-', '-', 'black', '', 'Display, GND'], ['display', 'SCL', '22', 'yellow', 'i2c', 'Display, SCL'], ['display', 'SDA', '21', 'blue', 'i2c', 'Display, SDA']],
  cards: { board: 'board', dht: 'dht', display: 'oled', temp: { name: 'Thermometer', text: 'Shows how warm the room in the picture is. Pull the red column up or down.' }, cloud: { name: 'Moisture of the air', text: 'Warm air can hold more water than cold air. The sensor gives the part of what is possible, in percent.', fact: ['±2 %', 'is how exact the DHT22 measures the moisture.', 'dht'] }, strip: 'strip' },
  see: ['Press "Run the program". The display shows the temperature, the moisture and a bar.', 'Pull the thermometer up or use the sliders. The display follows after two seconds at most.', 'First the program paints the picture in its memory. Only display.display() makes it visible.', 'clearDisplay wipes the old picture away. Without it the numbers would lie on top of each other.'],
  wrong: [['The display stays dark', 'Many displays have the address 0x3C, some 0x3D. Try the other one in display.begin.'], ['"No answer from the sensor"', 'Check the data cable. A bare DHT22 also needs a resistor of 10 kΩ between data and 3.3 V, on a module it is already there.'], ['The picture is shifted by two points', 'Your display has another chip, the SH1106. It needs another library.']],
  real: ['In the Library Manager install "Adafruit SSD1306", "Adafruit GFX Library" and "DHT sensor library". Say yes when it asks for more libraries.', 'Do not put the sensor above the board. The warm chip makes the number too high.'],
  tasks: [
    { text: 'Make it 30 degrees warm and wait until the display shows it.', hint: 'Pull the slider "Temperature" to the right.', done: rig => rig.mem.shown?.[0] >= 30 },
    { text: 'Draw a frame around the whole display.', hint: 'In show, before display.display(), write: display.drawRect(0, 0, 128, 64, SSD1306_WHITE);', done: rig => { const p = rig.io.pixels; return all(p, 0, 0, 127, 0) && all(p, 0, 63, 127, 63) && all(p, 0, 0, 0, 63) && all(p, 127, 0, 127, 63); } },
    { text: 'Write the temperature to the serial monitor too.', hint: 'In loop, below show(t, h); write: Serial.println(t);', done: rig => { const t = rig.mem.shown?.[0]; return t !== undefined && new RegExp(`(^|[^\\d.-])${t.toFixed(1).replace('.', '\\.')}`, 'm').test(rig.serial); } },
  ],
  pose: { world: { moist: 60 } },
  scene(k) {
    const b = k.board([30, 28]); k.usb(); const d = k.oled('display', [110, 78], { size: 1.5 }), m = k.thermo('temp', [20, 88]), c = k.cloud('cloud', [52, 98], { z: 34 }); k.dht('dht', [52, 78]); k.strip('strip', [122, 30], { turn: 90, n: 4 }); let old = 0;
    return (w, rig, t, dt) => { b.on(true); k.ease('temp', w.temp, dt, 8, v => m.set(v)); c.set(w.moist > 95 ? 1 : w.moist / 100 * 0.6); if (rig.io.pixels !== old) { old = rig.io.pixels; d.show(old); } };
  },
};
