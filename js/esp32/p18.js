export default {
  n: 18, plate: [150, 112], extra: 'dashboard', wifi: true,
  code: `// Project 18: send the temperature to a dashboard
#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>

const char* NAME = "HomeWiFi";           // your Wi-Fi
const char* PASSWORD = "your-password";
const char* BROKER = "192.168.1.20";     // the computer that passes messages on
const int SENSOR = 27;
const int LAMP = 18;
const int EVERY = 3000;                  // one message every 3 seconds

WiFiClient wifi;
PubSubClient mqtt(wifi);
DHT dht(SENSOR, DHT22);
unsigned long lastSent = 0;

void onMessage(char* topic, byte* data, unsigned int length) {
  bool on = data[0] == '1';              // "1" means on, "0" means off
  digitalWrite(LAMP, on);
  Serial.println(on ? "Message: lamp on" : "Message: lamp off");
}

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
  dht.begin();
  WiFi.begin(NAME, PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(250);
    Serial.print(".");
  }
  Serial.println(" Wi-Fi is ready");
  mqtt.setServer(BROKER, 1883);
  mqtt.setCallback(onMessage);           // called when a message comes in
}

void loop() {
  if (!mqtt.connected() && mqtt.connect("weather-box")) {
    mqtt.subscribe("home/lamp");
  }
  mqtt.loop();

  if (millis() - lastSent > EVERY) {
    lastSent = millis();
    float t = dht.readTemperature();
    mqtt.publish("home/temperature", String(t, 1).c_str());
    Serial.print("Sent: ");
    Serial.println(t, 1);
  }
  delay(10);
}
`,
  world: { temp: 22, moist: 45 },
  dht: w => ({ t: w.temp, h: w.moist }),
  controls: [{ id: 'temp', kind: 'range', label: 'Temperature of the room', min: 0, max: 45, step: 0.5, unit: '°C', ends: ['cold', 'hot'] }],
  state: (w, rig) => !rig.io.wifi ? ['Not connected', ''] : !rig.io.sent ? ['In the Wi-Fi, no message yet', 'warn'] : [`${rig.io.sent} ${rig.io.sent === 1 ? 'message' : 'messages'} sent, lamp ${rig.out(18) ? 'on' : 'off'}`, 'good'],
  parts: [['bare', 1, 'ESP32 board'], ['dht', 1, 'Sensor module DHT22'], ['led', 1, 'Yellow LED'], ['ohm', 1, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 5, 'Jumper cables']],
  wiring: [['dht', '+', '3V3', 'red', '', 'Sensor, plus'], ['dht', 'S', '27', 'green', 'dht', 'Sensor, data (OUT)'], ['dht', '-', 'GND3', 'black', '', 'Sensor, minus'], ['lamp', '+', '18', 'yellow', 'out', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', 'GND', 'black', '', 'Short leg of the LED']],
  cards: { board: { like: 'board', text: 'It sends messages through your Wi-Fi and listens for messages that come in.', knobs: ['EVERY'] }, dht: 'dht', lamp: { like: 'led', text: 'The dashboard can switch it. The message comes the other way: from the dashboard to the board.' }, router: { name: 'Router and broker', text: 'The router makes the Wi-Fi. The broker is a program on a computer in your home. It passes each message on to everybody who has asked for its topic.', fact: ['1883', 'is the usual port number for MQTT.'] }, tablet: { name: 'Dashboard', text: 'It shows the last value of each topic and a line of the values before.' } },
  knobs: { EVERY: { label: 'Time between two messages', min: 500, max: 10000, step: 500, unit: 'ms' } },
  see: ['Press "Run the program". After a moment the board is in the Wi-Fi and sends the first temperature.', 'Change the temperature. The line on the dashboard follows with the next messages.', 'Press "Lamp on" on the dashboard. The message reaches the board and the LED shines.', 'Every message has a topic, like home/temperature. Whoever asks for a topic gets its messages. This way of sending is called MQTT.'],
  wrong: [['The board writes only dots', 'Name or password of the Wi-Fi is wrong, or your Wi-Fi uses only 5 GHz. The ESP32 needs 2.4 GHz.'], ['In the Wi-Fi, but no message arrives', 'The broker must run in the same network. Check its address and that its port 1883 is open.'], ['The messages stop after a while', 'mqtt.loop must run often. Long pauses with delay break the connection.']],
  real: ['In the Library Manager install "PubSubClient" and "DHT sensor library".', 'You also need a broker, for example the free program Mosquitto on a computer or a Raspberry Pi.', 'Never put your Wi-Fi password into a program that you show to others.'],
  model: 'Wi-Fi, broker and dashboard are a simulation on this page. No message leaves your browser.',
  tasks: [
    { text: 'Switch the lamp on from the dashboard.', hint: 'Wait until the first message is there, then press "Lamp on".', done: rig => rig.out(18) > 0.5 },
    { text: 'Send a message every second.', hint: 'Set EVERY to 1000 with the slider or in the program.', done: rig => { const m = rig.io.mqtt.slice(-3); return m.length === 3 && m[0].topic === m[2].topic && Math.abs((m[2].t - m[0].t) / 2 - 1000) < 130; } },
    { text: 'Send the moisture of the air too, with the topic home/moisture.', hint: 'Below the first publish write: mqtt.publish("home/moisture", String(dht.readHumidity(), 0).c_str());', done: rig => rig.io.mqtt.some(m => m.topic === 'home/moisture' && Math.abs(Number(m.text) - rig.world.moist) < 1) },
  ],
  pose: { io: { wifi: { mode: 'STA', ssid: 'HomeWiFi' }, sent: 6, mqtt: [21, 21.5, 23, 22.6, 24, 25.2].map((v, i) => ({ t: i * 3000, topic: 'home/temperature', text: String(v) })) } },
  scene(k) {
    const b = k.board([42, 30]); k.usb(); let list = []; const l = k.led('lamp', [78, 11], { turn: 180, c: 'yellow' }), r = k.router('router', [130, 92]); k.dht('dht', [98, 78]);
    k.tablet('tablet', [44, 94], { draw: (pen, w, h) => { const v = list.filter(m => m.topic === list.at(-1).topic).map(m => Number(m.text)).filter(Number.isFinite).slice(-14); pen.text(v.length ? String(v.at(-1)) : 'waiting', w / 2, h - 11, 9, '#14141c', { weight: 800 }); for (const y of [9, 17, 25]) pen.line([[7, y], [w - 7, y]], '#c9c4d6', 0.4); if (v.length < 2) return; const lo = Math.min(...v) - 0.6, hi = Math.max(...v) + 0.6; pen.line(v.map((x, i) => [7 + i * (w - 14) / 13, 8 + (x - lo) / (hi - lo) * 18]), 'red', 1.5); } });
    const air = k.noise(b.b, [46, 14, 6], 'blue', { from: -120, to: 60, r: 7 }); let seen = -1;
    return (w, rig) => { b.on(true); l.set(rig.out(18)); const on = !!rig.io.wifi; r.set(on); air.set(on ? 1 : 0); list = rig.io.mqtt; if (seen !== rig.io.sent) { seen = rig.io.sent; k.scene.moved = true; } };
  },
};
