export default {
  n: 1, plate: [124, 80],
  code: `// Project 1: the board says hello and counts the presses on its own button
const int BOOT_BUTTON = 0;        // the small button next to the USB socket
int presses = 0;

void setup() {
  Serial.begin(115200);           // open the line to the computer
  pinMode(BOOT_BUTTON, INPUT_PULLUP);
  Serial.println("Hello! I am awake.");
}

void loop() {
  if (digitalRead(BOOT_BUTTON) == LOW) {        // LOW means pressed
    presses = presses + 1;
    Serial.print("Boot button, press number ");
    Serial.println(presses);
    while (digitalRead(BOOT_BUTTON) == LOW) {   // wait for the finger to go
      delay(10);
    }
  }
  delay(20);
}
`,
  world: { usb: 1, lid: 0, Boot: 0, EN: 0 },
  read: { 0: w => (w.Boot ? 0 : 1) },
  controls: [
    { id: 'Boot', kind: 'push', label: 'Press Boot' }, { id: 'EN', kind: 'push', label: 'Press EN (start again)' },
    { id: 'lid', kind: 'switch', label: 'Metal lid', states: ['closed', 'lifted'], act: ['Lift the lid', 'Close the lid'] }, { id: 'usb', kind: 'switch', label: 'USB cable', states: ['unplugged', 'plugged in'], act: ['Plug the cable in', 'Pull the cable out'] },
  ],
  // EN holds the chip still; without the cable there is no current
  changed(w, id, rig) { if (id === 'EN' || id === 'usb') rig.power(w.usb && !w.EN); },
  state: (w, rig) => !w.usb ? ['No current: the board is off', 'bad'] : w.EN ? ['EN is pressed: the chip stands still', 'warn'] : rig.running ? ['The board is awake and writes below', 'good'] : ['The board waits for its program', ''],
  parts: [['bare', 1, 'ESP32-DevKitC V4 board'], ['cable', 1, 'USB cable that also carries data']],
  wiring: [],
  noWires: 'This project needs no cables. The USB cable is enough: it brings the current and your program.',
  cards: {
    chip: { name: 'Chip under the metal lid', text: 'Under the lid sit the chip with two processor cores, its flash memory and a crystal that gives the beat. The lid keeps radio waves in.', fact: ['240 MHz', 'is the highest beat of the processor: 240 million steps each second.', 'sheet'] },
    antenna: { name: 'Antenna', text: 'The golden zigzag line sends and hears Wi-Fi and Bluetooth. Keep metal and cables away from it.', fact: ['2.4 GHz', 'is the radio band it uses.', 'sheet'] },
    socket: { name: 'USB socket', text: 'Here your computer sends the program and here the current comes in.', fact: ['5 V', 'come in here. A small part next to it makes 3.3 V from them.', 'devkit'] },
    bridge: { name: 'USB translator', text: 'The ESP32 itself has no USB. This chip translates between USB and the two pins TX and RX.', fact: ['115200', 'signs of the line each second: set the serial monitor to the same number.'] },
    boot: { name: 'Boot button', text: 'Hold it while the board starts and the board waits for a new program. While your program runs, it is a normal button on GPIO 0.', fact: ['GPIO 0', 'is the pin behind this button.', 'boot'] },
    en: { name: 'EN button', text: 'Starts the program again from the first line. The variables are empty again, the program itself stays.', fact: ['Reset', 'is what this button does.', 'devkit'] },
    pins: { name: 'The two rows of pins', text: 'Every pin has a number. Your program uses the same number. Six pins, 6 to 11, belong to the flash memory: leave them alone.', fact: ['3.3 V', 'is the most a pin may get.', 'sheet'] },
  },
  see: ['Press "Run the program". In the box below the picture the board writes: Hello! I am awake.', 'Press Boot. The board counts every press and writes the number.', 'Press EN. The board starts again: it says hello, and the counter begins at 1.', 'Lift the metal lid and tap the dots to meet each part.'],
  wrong: [['The serial monitor shows strange signs', 'Its speed must be 115200, the same number as in Serial.begin.'], ['Nothing appears after uploading', 'Press EN once. The board starts again and says hello.'], ['The computer does not find the board', 'Try another USB cable. Some cables only charge.']],
  real: ['No library is needed.', 'After uploading, open Tools, Serial Monitor and choose 115200 baud.'],
  tasks: [
    { text: 'Press Boot three times.', hint: 'Use the button "Press Boot" under the picture, or press the small button in the picture.', done: rig => rig.serial.includes('number 3') },
    { text: 'Let the board greet you with your own words.', hint: 'Open the tab Program. Change the words between the quotation marks after Serial.println, then press "Run my program".', done: rig => rig.running && rig.source.includes('Serial') && rig.serial.trim().length > 2 && !rig.serial.startsWith('Hello! I am awake.') && !rig.serial.startsWith('Boot') },
    { text: 'Press EN and watch the counter begin again.', hint: 'Press Boot first, then EN, then Boot again.', done: rig => (rig.serial.match(/press number 1(?!\d)/g) ?? []).length > 1 },
  ],
  scene(k) {
    const b = k.board([12, 16], { size: 1.85, base: false }), g = b.b, inside = g.group({ part: 'chip', at: [0, 0, 2.4] }); inside.box(34, 11, 0, 6.4, 6.4, 0.9, 'black', { r: 0.4 }).mark('top', p => { p.text('ESP32', 3.2, 3.6, 1.5, 'white'); p.dot(1, 1, 0.35, 'grey'); }); inside.box(42.4, 10, 0, 3.2, 5, 0.9, 'dark'); inside.box(31, 18.4, 0, 3, 2, 0.8, 'gold'); for (const [x, y] of [[36, 8], [39, 8], [42, 18], [44.6, 18]]) inside.box(x, y, 0, 1.3, 0.8, 0.5, 'wood', { w: 0.6 });
    const u = k.usb([-20, 41, 5.5]), s = k.scene; for (const [id, x, y, z] of [['chip', 38, 14, 5], ['antenna', 51.6, 14, 2.4], ['socket', 1, 14, 4.4], ['bridge', 12.3, 14, 2.6], ['boot', 3.6, 5.8, 4], ['en', 3.6, 22, 4], ['pins', 26, 1.2, 1.6]]) s.spot(id, g, [x, y, z]); let lift = 0;
    return (w, rig, t, dt) => { b.on(!!w.usb && !w.EN); b.press.EN(w.EN); b.press.Boot(w.Boot); lift += (w.lid - lift) * Math.min(1, dt * 7); b.lid.move({ at: [0, 0, 2.4 + lift * 13] }); s.spots.get('chip').p = [38, 14, 5 + lift * 13]; u.plug.move({ at: [w.usb ? 0 : -9, 0, 0] }); u.cable.move({ hide: !w.usb }); };
  },
};
