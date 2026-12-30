// NodeMCU development kit V1.0 with the radio module ESP-12E. Positions from the maker's open drawing, USB socket at the left.
import { rounded } from './shape.js';
const d = (n, use, more, as) => ({ use: ['gpio', ...use], as, text: `GPIO ${n}. ${more}` }), memory = { use: ['nc'], text: 'The memory chip inside the radio module uses this line. Leave it free.' };

export default {
  id: 'nodemcu', name: 'NodeMCU ESP8266', size: [48.3, 25.1], thick: 1.6, colour: '#1b1c20', ink: '#eceef0',
  outline: rounded(48.3, 25.1, 2.4), holes: [[2.1, 2.1, 1.6], [46.2, 2.1, 1.6], [2.1, 23, 1.6], [46.2, 23, 1.6]],
  line: 'The low-cost way to bring a project to Wi-Fi.',
  facts: [['Main chip', 'ESP8266EX, 32 bit, 80 or 160 MHz'], ['Memory', '4 MB for programs and files'], ['Radio', 'Wi-Fi, 2.4 GHz'], ['Pins work with', '3.3 V, never 5 V'], ['Free pins', 'D0 to D8. RX and TX are needed for new programs'], ['Analog inputs', '1, from 0 to 3.3 V'], ['Power', '5 V by micro-USB or at the pin Vin'], ['Written in', 'Arduino code (C++), MicroPython or Lua'], ['Size', 'about 48 × 25 mm']],
  parts: [
    { id: 'module', name: 'Radio module ESP-12E', type: 'module', x: 35.94, y: 12.54, w: 23.7, h: 16, z: 3, rot: 0, line: 'Main chip, memory and radio in one.', text: 'Under the metal lid sit the ESP8266 and 4 MB of memory. The lid keeps the radio waves away from the other parts.' },
    { id: 'antenna', name: 'Antenna', type: 'antenna', fixed: 'module', x: 44.4, y: 12.54, w: 5.6, h: 14.6, z: 0.9, rot: 0, line: 'Sends and receives Wi-Fi.', text: 'Only a copper track in the shape of a snake. Keep metal and wires away from it, then the signal is best.' },
    { id: 'usb', name: 'USB socket', type: 'usb-micro', x: 1.9, y: 12.56, w: 5.7, h: 7.5, z: 2.7, rot: 0, line: 'Power and programs come in here.', text: 'A micro-USB cable brings 5 V and carries your program from the computer.' },
    { id: 'flash', name: 'Button FLASH', type: 'button', x: 3.1, y: 18.7, w: 4.6, h: 2.9, z: 1.9, rot: 0, line: 'Connected to pin D3.', text: 'Hold it while the board starts, and the chip waits for a new program. The Arduino software does this by itself.' },
    { id: 'reset', name: 'Button RST', type: 'button', x: 3.1, y: 6.4, w: 4.6, h: 2.9, z: 1.9, rot: 0, line: 'Starts the program again.', text: 'Press it and your program begins at the first line. The program itself stays in the memory.' },
    { id: 'usbchip', name: 'USB chip', type: 'chip', x: 9.4, y: 13.85, w: 5, h: 5, z: 0.9, rot: 0, line: 'Translates between USB and the main chip.', text: 'The CP2102 turns USB into simple serial signals. Other makers put a CH340 on their boards.' },
    { id: 'reg3', name: '3.3 V regulator', type: 'regulator', x: 19.5, y: 14.06, w: 6.6, h: 3.6, z: 1.7, rot: 270, line: 'Makes steady 3.3 V.', text: 'It turns the 5 V of the USB cable into 3.3 V for the radio module and for the pins 3V3.' },
    { id: 'cap', name: 'Capacitor', type: 'capacitor', x: 19.57, y: 5.38, w: 3.8, h: 2.8, z: 1.9, rot: 0, line: 'A tiny store for charge.', text: 'It holds 100 µF. When the radio sends, it needs a lot of current for a moment, and this store helps out.' },
    { id: 'auto1', name: 'Transistor', type: 'regulator', x: 17.94, y: 19.9, w: 2.9, h: 1.5, z: 1, rot: 90, line: 'Presses the button for you.', text: 'Two of these small switches pull the lines for FLASH and RST, so the computer can load a new program by itself.' },
    { id: 'auto2', name: 'Transistor', type: 'regulator', x: 10.5, y: 19.9, w: 2.9, h: 1.5, z: 1, rot: 90, line: 'Presses the button for you.', text: 'Two of these small switches pull the lines for FLASH and RST, so the computer can load a new program by itself.' },
    { id: 'led', name: 'Light D0', type: 'led', x: 11.72, y: 8.55, w: 1.6, h: 0.8, z: 0.6, rot: 0, line: 'Your program can switch it.', text: 'It is connected to pin D0. It lights up when the pin is LOW, not when it is HIGH.' },
    { id: 'diode', name: 'Diode', type: 'diode', x: 9.35, y: 5.09, w: 3, h: 1.6, z: 1, rot: 0, line: 'A one-way street for current.', text: 'Current from the USB cable can come in, but it cannot flow back into the computer.' },
  ],
  headers: [
    { id: 'top', name: 'Pin strip with A0', x: 6, y: 1.12, dx: 2.54, dy: 0, n: 15, female: false, down: true, pins: ['VIN', 'GND', 'RST', 'EN', '3V3', 'GND', 'CLK', 'SD0', 'CMD', 'SD1', 'SD2', 'SD3', 'RSV', 'RSV', 'A0'] },
    { id: 'bottom', name: 'Pin strip with D0 to D8', x: 6, y: 23.98, dx: 2.54, dy: 0, n: 15, female: false, down: true, pins: ['3V3', 'GND', 'TX', 'RX', 'D8', 'D7', 'D6', 'D5', 'GND', '3V3', 'D4', 'D3', 'D2', 'D1', 'D0'] },
  ],
  show: { VIN: 'Vin' },
  pins: {
    D0: d(16, [], 'On or off, in or out, but no PWM. Connected to RST it can wake the board from deep sleep.'), D1: d(5, ['pwm', 'i2c'], 'Also SCL, the usual clock line of I2C.', { i2c: 'SCL' }), D2: d(4, ['pwm', 'i2c'], 'Also SDA, the usual data line of I2C.', { i2c: 'SDA' }),
    D3: d(0, ['pwm'], 'The button FLASH is connected to it. It must be high while the board starts.'), D4: d(2, ['pwm', 'uart'], 'The blue light on the radio module is connected to it. It must be high while the board starts.', { uart: 'TX1' }),
    D5: d(14, ['pwm', 'spi'], 'A free pin. Also the clock (SCK) of SPI.', { spi: 'SCK' }), D6: d(12, ['pwm', 'spi'], 'A free pin. Also MISO of SPI: data that comes in.', { spi: 'MISO' }), D7: d(13, ['pwm', 'spi'], 'A free pin. Also MOSI of SPI: data that goes out.', { spi: 'MOSI' }), D8: d(15, ['pwm', 'spi'], 'Also CS of SPI: chooses the partner. It must be low while the board starts.', { spi: 'CS' }),
    RX: d(3, ['uart'], 'RX of the serial port. New programs come in here, so keep it free.', { uart: 'RX0' }), TX: d(1, ['uart'], 'TX of the serial port. It sends to the computer, so keep it free.', { uart: 'TX0' }),
    A0: { use: ['analog'], text: 'The only analog input. Measures 0 to 3.3 V and gives a number from 0 to 1023.' },
    VIN: { use: ['power'], text: 'Power input for 5 V. With a USB cable you can also take almost 5 V here, for example for a servo.' }, '3V3': { use: ['power'], text: 'Gives 3.3 V. This is the right plus for sensors.' }, GND: { use: ['ground'], text: 'Ground, 0 V. Every circuit needs a way back to a GND pin. All GND pins are joined.' },
    EN: { use: ['control'], text: 'Connect it to GND and the chip goes off.' }, RST: { use: ['control'], text: 'Connect it to GND for a moment and the program starts again, like the button.' },
    CLK: memory, SD0: memory, CMD: memory, SD1: memory, SD2: memory, SD3: memory, RSV: { use: ['nc'], text: 'Reserved by the maker. Leave it free.' },
  },
  source: ['NodeMCU: open drawings and pin map of the development kit V1.0', 'https://github.com/nodemcu/nodemcu-devkit-v1.0'],
};
