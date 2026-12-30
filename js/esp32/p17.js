const words = (html, tag) => [...String(html).matchAll(new RegExp(`<${tag}[^>]*>([^<]{1,22})`, 'gi'))].map(m => m[1].trim());
export default {
  n: 17, plate: [136, 110], extra: 'phone', wifi: true,
  code: `// Project 17: a web page of your own that switches a lamp
#include <WiFi.h>
#include <WebServer.h>

const char* NAME = "MyLamp";             // the name of your Wi-Fi
const char* PASSWORD = "change-me-123";  // at least 8 characters
const int LAMP = 18;

WebServer server(80);
bool lampOn = false;

void showPage() {
  String page = "<meta name='viewport' content='width=device-width'>";
  page += "<h1>My lamp</h1>";
  if (lampOn) {
    page += "<p>The lamp is on.</p><a href='/off'>Switch it off</a>";
  } else {
    page += "<p>The lamp is off.</p><a href='/on'>Switch it on</a>";
  }
  server.send(200, "text/html", page);
}

void switchOn() {
  lampOn = true;
  digitalWrite(LAMP, HIGH);
  showPage();
}

void switchOff() {
  lampOn = false;
  digitalWrite(LAMP, LOW);
  showPage();
}

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
  WiFi.softAP(NAME, PASSWORD);           // the board makes its own Wi-Fi
  Serial.print("Open http://");
  Serial.println(WiFi.softAPIP());
  server.on("/", showPage);              // which address calls which function
  server.on("/on", switchOn);
  server.on("/off", switchOff);
  server.begin();
}

void loop() {
  server.handleClient();                 // answer when somebody asks
  delay(2);
}
`,
  world: { phone: 0 },
  controls: [{ id: 'phone', kind: 'switch', label: 'Phone', states: ['not connected', 'in the Wi-Fi of the board'], act: ['Connect it', 'Disconnect it'] }],
  tick(w, rig) { const m = rig.mem; if (rig.io.page !== m.page) { m.page = rig.io.page; (m.loads ??= []).push(rig.time); } },
  state: (w, rig) => !rig.io.wifi ? ['No Wi-Fi yet', ''] : !w.phone ? [`Wi-Fi "${rig.io.wifi.ssid}" is on`, 'good'] : rig.out(18) ? ['The phone has switched the lamp on', 'good'] : ['The phone is connected, the lamp is off', 'good'],
  parts: [['bare', 1, 'ESP32 board'], ['led', 1, 'White LED'], ['ohm', 1, 'Resistor 330 Ω (orange, orange, brown)'], ['jumper', 2, 'Jumper cables']],
  wiring: [['lamp', '+', '18', 'yellow', 'out', 'Long leg of the LED, through the 330 Ω resistor'], ['lamp', '-', 'GND', 'black', '', 'Short leg of the LED']],
  cards: { board: { name: 'ESP32 as a web server', text: 'The board makes a small Wi-Fi of its own and answers when a phone asks for a page. No internet is needed.', fact: ['192.168.4.1', 'is the address of the board in its own Wi-Fi.'] }, lamp: { like: 'led', name: 'Desk lamp with an LED' }, phone: { name: 'The phone', text: 'It asks the board for an address, for example /on. The board runs the function that belongs to it and sends a page back.', fact: ['8', 'characters is the least for the Wi-Fi password.'] } },
  see: ['Press "Run the program". The board opens the Wi-Fi "MyLamp" and writes its address.', 'Connect the phone below the picture and open the address.', 'Press "Switch it on". The phone asks for /on, the lamp shines and a new page comes back.', 'Phone, Wi-Fi and page are a simulation here. Your program and its page are real.'],
  wrong: [['The phone does not show the page', 'Type http:// and not https://. Many phones also ask if you want to stay in a Wi-Fi without internet: say yes.'], ['The Wi-Fi does not appear', 'The password needs at least 8 characters. With a shorter one softAP does not start.'], ['Everybody can switch my lamp', 'Everybody who knows the password. Choose your own and never use this page for something important.']],
  real: ['No library is needed. WiFi and WebServer come with the ESP32 board package.', 'Choose your own name and password before you upload.'],
  tasks: [
    { text: 'Switch the lamp on with the phone.', hint: 'Run the program, connect the phone, open the address, press the link.', done: rig => !!rig.world.phone && rig.out(18) > 0.5 },
    { text: 'Give your Wi-Fi another name.', hint: 'Change the text behind NAME and run the program again.', done: rig => rig.io.wifi?.mode === 'AP' && rig.io.wifi.ssid !== 'MyLamp' },
    { text: 'Add a link that lets the lamp blink three times.', hint: 'Write a function blink() with a for loop and showPage() at its end. In setup add server.on("/blink", blink); and in the page <a href=\'/blink\'>Blink</a>.', done: rig => { const up = rig.log[18].filter(e => e[1]).slice(-3); return !!rig.world.phone && up.length === 3 && up[2][0] - up[0][0] < 5000 && (rig.mem.loads ?? []).filter(t => t > up[0][0] + 1 && t < up[2][0]).length < 1; } },
  ],
  pose: { world: { phone: 1 }, out: { 18: 1 }, io: { wifi: { mode: 'AP', ssid: 'MyLamp' }, page: { html: '<h1>My lamp</h1><a>Switch it off</a>', path: '/on' } } },
  scene(k) {
    const b = k.board([42, 32]); k.usb(); let rig0 = null; const d = k.desk('lamp', [104, 78], { turn: 180, c: 'teal' }); k.book([20, 24]);
    k.phone('phone', [40, 90], { draw: pen => { const io = rig0?.io, on = rig0?.world.phone && io?.wifi; pen.text('9:41', 15, 48.6, 2.6, '#14141c'); if (!on) { pen.text('No Wi-Fi', 15, 30, 4, '#14141c', { weight: 800 }); return; } pen.text(words(io.page?.html ?? '', 'h1')[0] ?? io.wifi.ssid, 15, 39, 4.2, '#14141c', { weight: 800 }); pen.dot(15, 29, 4.4, rig0.out(18) > 0.5 ? 'lamp' : 'silver', 'ink', 0.7); words(io.page?.html ?? '', 'a').slice(0, 2).forEach((t, i) => { pen.round(3.6, 15 - i * 8, 22.8, 6.4, 1.4, i ? 'silver' : 'pink', 'ink', 0.6); pen.text(t, 15, 18.2 - i * 8, 2.7, '#14141c'); }); } });
    const air = k.noise(b.b, [46, 14, 6], 'pink', { from: -120, to: 60, r: 7 }); let seen = '';
    return (w, rig) => { rig0 = rig; b.on(true); d.set(rig.out(18)); air.set(rig.io.wifi ? 1 : 0); const now = `${w.phone}${rig.io.wifi?.ssid}${rig.out(18)}${rig.io.page?.html.length}`; if (now !== seen) { seen = now; k.scene.moved = true; } };
  },
};
