// What only the picture needs: prints on the chips, tiny parts, names as they stand on the board. The tiny parts and
// the thin copper lines are drawn freely, everything else follows the maker's drawings.
import { disc } from './geo.js';
const list = s => s.trim().split(/\s+/).map(p => { const [, kind, x, y, turn] = /^([a-z]+)([\d.-]+),([\d.-]+)(?:,([\d.-]+))?$/.exec(p); return [kind, +x, +y, +(turn ?? 0)]; });
// kind of a tiny part → model, length, width, height
export const TINY = { r: ['resistor', 1.6, 0.8, 0.45], c: ['capacitor', 1.6, 0.8, 0.7], q: ['resistor', 1, 0.5, 0.35], k: ['capacitor', 1, 0.5, 0.5], n: ['resistor', 3.2, 1.6, 0.6], b: ['capacitor', 3.2, 1.6, 1.4], d: ['diode', 2.6, 1.5, 1.1], t: ['regulator', 2.9, 1.5, 1], o: ['chip', 3, 3, 0.9] };

export const EXTRA = {
  uno: {
    lift: 2.4, edge: '#9fae8e',
    parts: { mcu: { legs: 'dip', n: 28, socket: true, text: ['ATmega328P-PU'] }, usbchip: { legs: 'qfn', text: ['16U2'], size: 1.1 }, crystal: { text: ['16.000'] }, reso: { stripes: true }, reg5: { text: ['1117', '5.0'] }, reg3: { pins: [-0.95, 0, 0.95], back: [-0.95, 0.95] }, reset: { cap: ['#d8dadc', 0, 0.4], base: 'black' }, ledon: { colour: '#7be08a', lit: '#46ff6a' }, ledl: { colour: '#f3d06a', lit: '#ffb43a' }, ledtx: { colour: '#f3d06a', lit: '#ffb43a' }, ledrx: { colour: '#f3d06a', lit: '#ffb43a' } },
    tiny: list('n27.94,29.46,90 n27.94,13.97,90 n12.83,16.51,90 n58.42,19.56,90 c18.42,35.6,90 c12.06,23.5,90 c25.52,37.97,90 c27.94,8.7 c27.94,23.49 c45.72,31.4 c27.94,21.84 c12.7,11.44 c15.4,23.4 c44.32,42.81 c22.23,23.74 r12.4,20.9 r41.28,30.9 d59.44,25.4,90 d13.08,7.11,90 k7.67,8.26 k39.07,45.21 q12.7,13.97 q12.7,19.1 t8.9,26.82,90 o19.05,33.02'),
    marks: [['UNO', 46.5, 20.4, 7.2, 0, 'center', 800], ['R3', 57.6, 22.4, 2, 0, 'left'], ['DIGITAL  (PWM ~)', 47.6, 8.9, 1.5, 0, 'center'], ['POWER', 37.4, 45.6, 1.4, 0, 'center'], ['ANALOG IN', 57.2, 45.6, 1.4, 0, 'center'], ['ON', 60.4, 16.8, 1.3, 0, 'left'], ['L', 26, 11.2, 1.3, 0, 'right'], ['TX', 26, 16.8, 1.3, 0, 'right'], ['RX', 26, 19.1, 1.3, 0, 'right'], ['ICSP', 64.9, 30.3, 1.1, 0, 'center'], ['RESET', 6.2, 8.4, 1.2, 0, 'center'], ['ICSP2', 18.3, 11.4, 1, 0, 'center']],
    names: { D13: '13', D12: '12', D11: '~11', D10: '~10', D9: '~9', D8: '8', D7: '7', D6: '~6', D5: '~5', D4: '4', D3: '~3', D2: '2', D1: 'TX  1', D0: 'RX  0', NC: '', '3V3': '3.3V' }, rows: { 'digital-high': [1, 1.35], 'digital-low': [1, 1.35], power: [-1, 1.25], analog: [-1, 1.35] },
    fans: [['digital-low', 'mcu', 0.9], ['analog', 'mcu', 1], ['digital-high', 'mcu', 0.9]],
  },
  esp32: {
    lift: 11.6, edge: '#8d8a6a',
    parts: { module: { plate: [25.4, 18], shift: 3, lid: [18, 16.2], lidx: 0.4, pads: [14, -8.6, 1.27], side: [10, -9.3, 1.27], text: ['ESP32-WROOM-32E'], size: 1.5, turn: -Math.PI / 2 }, antenna: { path: [[-2.6, -7.6], [2.3, -7.6], [2.3, -5.4], [-1.4, -5.4], [-1.4, -3.4], [2.3, -3.4], [2.3, -1.2], [-1.4, -1.2], [-1.4, 0.8], [2.3, 0.8], [2.3, 3], [-1.4, 3], [-1.4, 5], [2.3, 5], [2.3, 7.4], [-2.6, 7.4]], wide: 0.5 }, usbchip: { legs: 'qfn', text: ['CP2102N'], size: 0.85 }, reg3: { text: ['1117', '3.3'], turn: 0 }, en: { cap: ['#c9ccce', 0, 0.4], base: 'white' }, boot: { cap: ['#c9ccce', 0, 0.4], base: 'white' }, ledon: { colour: '#f3b2a4', lit: '#ff4a32' }, auto: { pair: [-3.8, 3.8] } },
    tiny: list('r11.1,6.1 r11.2,8.4 r13.4,8.4 r15.6,8.4 q10.2,8.6,90 r17.6,5.6 r17.6,8.2 q8.6,12.4 q8.6,13.4 q8.6,14.6 q8.6,15.6 k11.3,17.8 k13.3,17.8 k15.4,17.8 q6.9,8.6,90 q6.9,19.2,90 r23.6,17.4,90'),
    marks: [['EN', 7.4, 5.9, 1.2, -90, 'center'], ['Boot', 7.4, 22.1, 1.2, -90, 'center'], ['5V', 13.2, 4.6, 0.8, 0, 'center']],
    names: { SD0: 'D0', SD1: 'D1', SD2: 'D2', SD3: 'D3', IO0: '0', IO2: '2', IO4: '4', IO5: '5', IO12: '12', IO13: '13', IO14: '14', IO15: '15', IO16: '16', IO17: '17', IO18: '18', IO19: '19', IO21: '21', IO22: '22', IO23: '23', IO25: '25', IO26: '26', IO27: '27', IO32: '32', IO33: '33', IO34: '34', IO35: '35' }, rows: { left: [1, 1.15, true], right: [-1, 1.15, true] },
    fans: [['left', 'module', 1], ['right', 'module', 1]],
  },
  pico: {
    lift: 11.6, edge: '#7f9a72',
    parts: { mcu: { legs: 'qfn', text: ['RP2040'], size: 1.15 }, flash: { legs: 'soic', pitch: 0.5 }, power: { legs: 'qfn' }, boot: { cap: 'white', base: 'white' }, led: { colour: '#c9efc6', lit: '#5dff62' } },
    tiny: list('b8,7.6,90 b13.2,7.8,90 r12.6,4.6 r6.6,8.4 q16,6.5 q17.6,6.5 r18.9,9.8,90 q21,7.4 q21,8.6 q21,12.6 q21,13.6 k23.2,5.6,90 k24.8,5.6,90 k26.6,5.6,90 k28.2,5.6,90 k23.2,15.4,90 k25.2,15.4,90 k27.2,15.4,90 k30.4,8.6 k30.4,9.8 k30.4,12 q32.4,10.2 q15,11 q15,12.2 r36.8,9.4,90'),
    marks: [['Raspberry Pi Pico', 38.4, 18.05, 1.35, 180, 'center', 500], ['LED', 6.6, 16.3, 1, -90, 'center'], ['USB', 6.2, 10.5, 1.1, -90, 'center'], ['BOOTSEL', 12.1, 17.3, 1, 0, 'center'], ['DEBUG', 46.6, 10.5, 1, -90, 'center'], ['1', 1.4, 16.9, 0.9, 0, 'center'], ['39', 3.9, 3.7, 0.9, 0, 'center']],
    names: {}, rows: {}, fans: [['top', 'mcu', 0.4], ['bottom', 'mcu', 0.4]],
  },
  nano: {
    lift: 11.6, edge: '#9fae8e',
    parts: { mcu: { legs: 'qfn', real: [5, 5], text: ['328P'], size: 1.1 }, reset: { cap: ['#d8dadc', 0, 0.4], base: 'black' }, reso: { stripes: true, real: [3.2, 1.3] }, ledon: { colour: '#7be08a', lit: '#46ff6a' }, ledl: { colour: '#f3d06a', lit: '#ffb43a' }, ledtx: { colour: '#7be08a', lit: '#46ff6a' }, ledrx: { colour: '#f3a08f', lit: '#ff4a32' }, usbchip: { legs: 'soic', n: 28, pitch: 0.65, real: [9.9, 5.5], text: ['FT232RL'], size: 1.2 }, reg5: { text: ['1117', '5.0'] }, cap1: { body: ['#c8842c', 0, 0.45] } },
    tiny: [], marks: [['NANO', 33.7, 8.9, 2.3, 0, 'center', 800], ['TX', 27.6, 4.32, 1.05, 0, 'right'], ['RX', 27.6, 7.37, 1.05, 0, 'right'], ['ON', 27.6, 10.41, 1.05, 0, 'right'], ['L', 27.6, 13.46, 1.05, 0, 'right'], ['RESET', 22.1, 8.85, 0.9, -90, 'center']],
    names: { RESET: 'RST', D0: 'RX0', D1: 'TX1', AREF: 'REF' }, rows: { top: [1, 1.05, true], bottom: [-1, 1.05, true] }, fans: [['top', 'mcu', 0.7], ['bottom', 'mcu', 0.7]],
    under: { tiny: list('k36.14,14.4,90 k23.32,11.67,90 k26.37,11.73,90 k11.89,4.2,90 k38.6,8.76 k13.54,8.5,90 k14.6,13.9,90 n19.56,11.99,90 n19.56,5.59,90 r41.11,13.28 b40.4,10.6,90'), marks: [['Arduino Nano', 29.4, 14.4, 1.3, 0, 'center']] },
  },
  mega: {
    lift: 2.4, edge: '#9fae8e',
    parts: { mcu: { legs: 'qfp', n: 100, real: [14, 14], text: ['ATmega', '2560'], size: 1.7 }, usbchip: { legs: 'qfn', text: ['16U2'], size: 1.1 }, crystal: { text: ['16.000'] }, reso: { stripes: true }, reg5: { text: ['1117', '5.0'] }, reg3: { pins: [-0.95, 0, 0.95], back: [-0.95, 0.95] }, reset: { cap: ['#d8dadc', 0, 0.4], base: 'black' }, ledon: { colour: '#7be08a', lit: '#46ff6a' }, ledl: { colour: '#f3d06a', lit: '#ffb43a' }, ledtx: { colour: '#f3d06a', lit: '#ffb43a' }, ledrx: { colour: '#f3d06a', lit: '#ffb43a' } },
    tiny: list('c27.97,8.87 c40.07,22.91 c14.38,35.67 c38.63,46.21 c33.56,38.72,90 c12.09,22.35 c27.97,31.73 c12.09,24 c27.97,35.03 t9.17,27.44,90 c21.62,36.19 c24.79,23.98 c15.34,16.12 r12.04,11.82 q12.09,19.04 q12.09,13.65 r40.6,38.72,90 n27.97,22.21,90 n18.44,36.82,90 n80.67,16.5,90 n27.97,13.96,90 n12.09,16.24,90 r18.44,23.99 c15.27,24.1 c21.62,24.1 o18.44,31.99 d35.59,38.72,90 d13.11,7.1,90 c41.71,15.55,90 c43.67,16.46'),
    marks: [['MEGA', 78, 26.4, 6.2, 0, 'center', 800], ['2560', 78, 32.4, 3.2, 0, 'center', 700], ['DIGITAL  (PWM ~)', 47.6, 8.9, 1.5, 0, 'center'], ['SERIAL PORTS', 77.4, 8.9, 1.4, 0, 'center'], ['DIGITAL', 88.6, 24, 1.5, -90, 'center'], ['POWER', 37.4, 45.2, 1.4, 0, 'center'], ['ANALOG IN', 71.8, 45.2, 1.4, 0, 'center'], ['ON', 78, 16.5, 1.3, 0, 'left'], ['L', 26, 11.16, 1.3, 0, 'right'], ['TX', 26, 16.75, 1.3, 0, 'right'], ['RX', 26, 19.04, 1.3, 0, 'right'], ['ICSP', 64.9, 30.3, 1.1, 0, 'center'], ['RESET', 6.2, 8.8, 1.2, 0, 'center'], ['ICSP2', 18.3, 11.4, 1, 0, 'center']],
    names: { ...Object.fromEntries(Array.from({ length: 54 }, (_, i) => [`D${i}`, `${(i > 1 && i < 14) || (i > 43 && i < 47) ? '~' : ''}${i}`])), D0: 'RX0  0', D1: 'TX0  1', D14: 'TX3 14', D15: 'RX3 15', D16: 'TX2 16', D17: 'RX2 17', D18: 'TX1 18', D19: 'RX1 19', D20: 'SDA 20', D21: 'SCL 21', NC: '', '3V3': '3.3V' }, rows: { 'digital-high': [1, 1.35], 'digital-low': [1, 1.35], serial: [1, 1.25], power: [-1, 1.25], 'analog-low': [-1, 1.35], 'analog-high': [-1, 1.35], 'double-a': [-1, 1.2] },
    fans: [['digital-high', 'mcu', 0.9], ['digital-low', 'mcu', 0.9], ['serial', 'mcu', 0.9], ['analog-low', 'mcu', 0.9], ['analog-high', 'mcu', 0.9], ['double-a', 'mcu', 0.9]],
  },
  nodemcu: {
    lift: 11.6, edge: '#8d8a6a',
    parts: { module: { plate: [23.7, 16], lid: [15, 11.8], lidx: -2.9, pads: [8, -10.3, 2], side: [6, -11.4, 2], text: ['ESP-12E', 'ESP8266'], size: 1.7 }, antenna: { path: [[-2.6, -6.4], [2.3, -6.4], [2.3, -4.8], [-1.2, -4.8], [-1.2, -3.2], [2.3, -3.2], [2.3, -1.6], [-1.2, -1.6], [-1.2, 0], [2.3, 0], [2.3, 1.6], [-1.2, 1.6], [-1.2, 3.2], [2.3, 3.2], [2.3, 6.2]], wide: 0.6 }, usbchip: { legs: 'qfn', text: ['CP2102'], size: 0.85 }, reg3: { text: ['1117', '3.3'], turn: 0 }, cap: { body: ['#c8842c', 0, 0.45] }, led: { colour: '#dfe6ff', lit: '#4a7dff' } },
    tiny: list('r14.6,7.6,90 r15.9,7.6,90 r14.6,10.4,90 r15.9,10.4,90 q13.4,10.4,90 r13.8,17.4 r13.8,18.9 r13.8,20.4 k6.8,9.4,90 k6.8,17.4,90 r14.4,5 k15.4,13.2,90 k22.6,8.4,90 r21.4,19.8 r20.6,8.4 q8.2,17.6 q9.8,17.6'),
    marks: [['FLASH', 7.3, 19.4, 0.9, -90, 'center'], ['RST', 7.3, 6.2, 0.9, -90, 'center']], names: { VIN: 'Vin' }, rows: { top: [1, 1, true], bottom: [-1, 1, true] }, fans: [['top', 'module', 1], ['bottom', 'module', 1]],
  },
  pi4: {
    lift: 3.4, edge: '#b9a873', rings: 1.6,
    parts: { soc: { legs: 'flat', lid: true, text: ['BCM2711'], size: 1.7 }, ram: { legs: 'flat', text: ['RAM'], size: 1.7 }, wifi: { plate: [10.75, 13], lid: [10.4, 12.6], text: ['Wi-Fi'], size: 1.9, turn: 0 }, lanchip: { legs: 'qfn', text: ['LAN'], size: 1.1 }, usbchip: { legs: 'qfn', text: ['USB'], size: 1.4 }, power: { legs: 'qfn' }, usb3: { tongue: ['#2f6fd0', 0, 0.4] }, camera: { flat: true }, display: { flat: true }, lights: { two: ['#8be59a', '#ff8a7a'], gap: 3.5 } },
    tiny: list('r18.6,7.4 r18.6,8.4 q21.9,14.5 q21.9,15.2 r39.1,12.9 q38.8,14 q43.9,15.3 q45.6,15.3 n48.4,14.8 n51.9,25.5,90 k56.7,22.9,90 n57.9,23.3,90 q59.1,23.5,90 n60.5,23.3,90 n62.6,23,90 q62.9,20 r63,21 q53.7,29.9 q53.7,30.5 q53.7,31.1 q53.7,31.7 q53.7,32.3 q53.7,32.9 q65.3,31 q65.3,31.7 q65.3,34.7 q65.3,35.4 q65.3,36.4 r67.4,36.5 n67.4,38 n67.4,40 b65.8,42.6,90 n68.2,42.6,90 o53.4,36.3 o61.5,38.7 n5.4,40.7,90 n3.2,40.7,90 n8.3,39.8 r4.8,43.1 r4.8,44.4 r15,43.1 r15,44.4 n3.2,46.8,90 b5.4,46.6,90 b14.2,46.6,90 r16,46.7,90 n11.6,38.8,90 n18.1,40,90 n20,40,90 q7.7,47.9 q9.1,47.9 q10.8,47.9 q12.3,47.9 r28.4,33.3,90 q30.2,34.3,90 t31.6,52.9,90 r32.2,48.4 t59.5,43,90 t63.1,44.2 t67.4,46.5 t67.9,50.2,90 r59.6,45.9 r59.6,48 q62.3,45.8 q62.3,47.9 q65.2,46.9,90 t55.6,39.7 d20,46.6,90 d67.7,22.6,90 d8.1,37.6'),
    marks: [['Raspberry Pi 4 Model B', 30.4, 37.6, 1.7, 0, 'center', 500], ['1', 6.2, 4.8, 1.3, 0, 'center'], ['40', 58.9, 5.7, 1, 0, 'center'], ['GPIO', 32.5, 7.6, 1.2, 0, 'center'], ['DISPLAY', 6.6, 28, 1.1, -90, 'center'], ['CAMERA', 43.8, 42.6, 1.1, -90, 'center'], ['HDMI0', 26, 48.6, 1, 0, 'center'], ['HDMI1', 39.5, 48.6, 1, 0, 'center'], ['PoE', 61.4, 13.3, 1, 0, 'center']],
    names: {}, rows: {}, fans: [['inner', 'soc', 0.8]],
    under: {
      marks: [['Memory card', 71, 36, 1.5, 0, 'center'], ['Raspberry Pi 4 Model B', 34, 46.5, 1.7, 0, 'center', 500]],
      tiny: [...Array.from({ length: 30 }, (_, i) => ['q', 50 + (i % 6) * 2.3, 18.6 + Math.floor(i / 6) * 2.4, 90]), ...Array.from({ length: 12 }, (_, i) => ['q', 37 + (i % 3) * 3, 18.4 + Math.floor(i / 3) * 3.2, 0]), ...list('r25.6,30.6 r25.6,33.4 q29.2,29.6 q29.2,34.2 r75,42.2,90 r72.4,42.2,90 q69.6,45,90 q77.4,45.4,90 r60.8,41.6 q63.4,38.4,90 r40.4,38.2 q43.2,38.2')],
      more: h => { for (const y of [29, 47]) for (let i = 0; i < 8; i++) h.add(disc(0.62, 10), 'tin', 13.4 - (i % 2) * 2.4, 0.02, y + (Math.floor(i / 2) - 1.5) * 2.2); for (let i = 0; i < 8; i++) h.add(disc(0.55, 10), 'tin', 14.6 + (i % 2) * 2.2, 0.02, 6.6 + i * 1.1); for (const [x, y] of [[4.2, 3], [4.2, 17.6], [9, 22], [9, 36], [9, 40], [9, 54]]) h.add(disc(1.3, 14), 'tin', x, 0.02, y); },
    },
  },
  microbit: {
    lift: 7.4, edge: '#8f8a5e',
    parts: { a: { cap: 'black' }, b: { cap: 'black' }, miclight: { colour: '#f0b0a8', lit: '#ff3a2a' }, mcu: { legs: 'qfn', real: [6, 6], text: ['nRF52833'], size: 0.95 }, usbchip: { legs: 'qfn', real: [4.7, 4.7] }, speaker: { real: [9, 9] }, mic: { real: [3.4, 2.5] }, battery: { body: ['#ece7d3', 0, 0.5], n: 2, pitch: 2 }, reset: { cap: 'black' }, antenna: { path: [[-2.8, 5.6], [-5.2, 3.3], [-2.3, 0.5], [-0.7, 2.1], [1.2, 0.1], [-0.3, -1.5], [1.8, -3.6], [3.5, -1.9], [5.4, -3.8], [3.6, -5.7]], wide: 0.75, y: 0.02 }, ledon: { colour: '#ffb0a4', lit: '#ff3a2a' }, ledusb: { colour: '#f7dc8a', lit: '#ffb43a' } },
    fields: [['#16b45f', [[-1, -1], [12, -1], [12, 0], [-1, 12.2]]], ['#16b45f', [[12.4, -1], [19, -1], [12.4, 5.7]]], ['#16b45f', [[18.9, -1], [22.6, -1], [18.9, 2.8]]], ['#16b45f', [[2.3, 27.6], [5.7, 24.4], [5.7, 27.6]]], ['#16b45f', [[46.6, 13.4], [49.9, 13.4], [46.6, 16.55]]]],
    tiny: [], marks: [['A', 4.75, 26.75, 1.6, 0, 'center', 800, '#0c1f14'], ['B', 47.5, 14.4, 1.6, 0, 'center', 800, '#0c1f14']], lines: [[[33.4, 9.2], [34.1, 9.2]]], names: {}, rows: {}, fans: [],
    under: {
      tiny: list('q29.6,14.4 q31.2,14.4 q21.9,14.2,90 q36,13.6 r38.4,13 q47.2,14 q48.2,22 q47,24 r37.6,23.8 q14.6,25.4,90 q17.8,13.4 q19.2,13.4 r5.4,14.4 q4.6,22.6,90 q6,25 q12.6,30.4 q5.2,30.2'),
      marks: [['USB', 21.7, 6.4, 1.15], ['RADIO ANTENNA', 21.7, 7.65, 1.15], ['MICROPHONE', 21.7, 8.9, 1.15], ['RESET', 21.7, 10.15, 1.15], ['BATTERY', 21.7, 11.4, 1.15], ['SPEAKER', 16.5, 28.2, 1.15], ['PROCESSOR', 16.5, 29.45, 1.15], ['MOTION SENSOR', 16.5, 30.7, 1.15], ['3V', 50.3, 2.6, 1.2, 90, 'center'], ['micro:bit V2', 39.6, 28.6, 2.7, 0, 'center', 700]],
      lines: [[[23.4, 4.6], [23.4, 5.5]], [[12.4, 6.4], [18.2, 6.4], [19.4, 7.6], [21.3, 7.6]], [[21, 9.6], [21.3, 9.2]], [[35.8, 7.6], [35.8, 8.4], [34, 10.2], [26.6, 10.2]], [[40.1, 7.9], [37.4, 7.9], [34, 11.4], [28, 11.4]], [[23.5, 26.4], [23.5, 27.2], [23, 27.8]], [[9.4, 21.6], [9.4, 25.9], [12.9, 29.4], [16.2, 29.4]], [[10.2, 29.6], [11.3, 30.7], [16.2, 30.7]]],
    },
  },
};
