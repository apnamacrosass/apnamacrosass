// Puts all library parts together for one board and knows which #include belongs to what.
import { fail } from '../lex.js';
import { nearest } from '../hints.js';
import { functions, constants, macros } from './core.js';
import { text, serial } from './text.js';
import * as store from './store.js';
import * as parts from './parts.js';
import * as screens from './screens.js';
import * as net from './net.js';

// headers that need nothing more here, headers for one board only, and what to use instead of the others
const QUIET = ['Arduino.h', 'math.h', 'cmath', 'stdlib.h', 'stdio.h', 'string.h', 'stdint.h', 'stdbool.h', 'limits.h', 'ctype.h', 'avr/pgmspace.h', 'pgmspace.h', 'Adafruit_GFX.h', 'Adafruit_Sensor.h', 'pitches.h', 'avr/interrupt.h', 'WiFiClient.h', 'esp32-hal-ledc.h'];
const INSTEAD = { __proto__: null, 'ESP8266WiFi.h': 'This library is for the ESP8266. On the ESP32 write #include <WiFi.h>', 'ESP8266WebServer.h': 'This library is for the ESP8266. On the ESP32 write #include <WebServer.h>', 'ESPAsyncWebServer.h': 'This library is not part of the simulator. Use #include <WebServer.h>', 'AsyncTCP.h': 'This library is not part of the simulator. Use #include <WebServer.h>', 'SPIFFS.h': 'Files are not part of the simulator. Keep the page in a const char array.', 'Adafruit_SH110X.h': 'This display is not part of the simulator. Use #include <Adafruit_SSD1306.h>', 'U8g2lib.h': 'This library is not part of the simulator. Use #include <Adafruit_SSD1306.h>', 'FastLED.h': 'This library is not part of the simulator. Use #include <Adafruit_NeoPixel.h>', 'vector': 'std::vector is not part of the simulator. Use an array.', 'string': 'std::string is not part of the simulator. Use String.' };
const groups = [store, parts, screens, net], made = new Map();

export function library(board) {
  if (made.has(board)) return made.get(board);
  const classes = new Map(), objects = new Map(), all = constants(board); let at = 16;
  const types = { ...serial }; for (const g of groups) Object.assign(types, g.classes);
  for (const [key, c] of Object.entries(types)) { const cls = { does: new Map(), ...c, key }; cls.type = { k: 'obj', c: 'O', cls, name: c.name === 'Serial' ? 'Serial' : key, size: 4 }; classes.set(key, cls); }
  const put = (name, cls, from, only) => { objects.set(name, { cls, at, from, only }); at += 4; };
  put('Serial', 'HardwareSerial'); if (board === 'esp32') { put('Serial1', 'HardwareSerial'); put('Serial2', 'HardwareSerial'); }
  for (const g of groups) { for (const [name, [cls, from, only]] of Object.entries(g.objects)) if (!only || only === board || from) put(name, cls, from, only); for (const [from, list] of g.constants ?? []) for (const [n, v] of Object.entries(list)) all.set(n, { t: 'int', v, from }); }
  for (const g of parts.constants) if (g[0] === 'Adafruit_NeoPixel.h') for (const n of Object.keys(g[1])) all.get(n).t = 'uint';
  const from = new Map(); for (const c of classes.values()) for (const h of c.from ?? []) if (!from.has(h) || c.from[0] === h) from.set(h, c);
  const known = [...from.keys(), ...QUIET];
  const lib = {
    functions, classes, objects, constants: all, text, macros: ['constrain', 'min', 'max', 'abs', 'round', 'sq', 'bitRead', 'bitWrite', 'bitSet', 'bitClear', 'lowByte', 'highByte', 'radians', 'degrees'],
    header: c => c.name === 'Servo' && board === 'esp32' ? 'ESP32Servo.h' : c.from[0],
    include(name, tok, headers) {
      if (INSTEAD[name]) fail(tok, INSTEAD[name]); const c = from.get(name);
      if (!c && !QUIET.includes(name)) { const best = nearest(name, known) ?? nearest(`${name}.h`, known) ?? known.find(k => k.toLowerCase() === `${name}.h`.toLowerCase()); fail(tok, `The library ${name} is not part of this simulator.${best ? ` Did you mean ${best}?` : ` It knows ${['Servo.h', 'LiquidCrystal.h', 'Adafruit_SSD1306.h', 'Adafruit_NeoPixel.h', 'DHT.h', 'EEPROM.h'].join(', ')}${board === 'esp32' ? ', WiFi.h, WebServer.h, PubSubClient.h, Preferences.h' : ''} and some more.`}`); }
      if (name === 'ESP32Servo.h' && board !== 'esp32') fail(tok, 'This library is for the ESP32. On the Arduino Uno write #include <Servo.h>');
      if (c?.board === 'esp32' && board !== 'esp32') fail(tok, `${/WiFi|Web|PubSub/.test(name) ? 'The Arduino Uno has no WiFi.' : `${name} exists only on the ESP32.`} Choose the ESP32 board for this program.`);
      headers.add(name); if (name === 'WebServer.h' || name === 'PubSubClient.h' || name === 'WiFiClient.h') headers.add('WiFi.h');
    },
    text0: macros(board), top: at,
  };
  made.set(board, lib); return lib;
}
