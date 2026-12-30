// Arduino Mega 2560 R3. Positions in mm from the maker's open CAD file, USB socket at the left.
const plain = ': on or off, in or out.', gnd = { use: ['ground'], text: 'Ground, 0 V. Every circuit needs a way back to a GND pin. All GND pins are joined.' };
const d = (n, use = [], more = plain, as) => ({ use: ['gpio', ...use], as, text: `Digital pin ${n}${use.includes('pwm') ? ' with PWM' : ''}${more}` });
const many = (from, to, make) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => make(from + i)));
const uart = (n, way, port) => d(n, ['uart'], ` and ${way} of the serial port ${port}.`, { uart: `${way}${port}` });
const row = (from, step, n) => Array.from({ length: n }, (_, i) => `D${from + i * step}`);

export default {
  id: 'mega', name: 'Arduino Mega 2560 R3', short: 'Arduino Mega', size: [101.6, 53.34], thick: 1.6, colour: '#00566b', ink: '#eef7f7',
  outline: [[1, 0], [97.54, 0], [99.06, 1.52], [99.06, 12.95], [101.6, 15.49], [101.6, 48.26], [99.06, 50.8], [99.06, 52.34], [98.06, 53.34], [1, 53.34], [0, 52.34], [0, 1]],
  holes: [[15.27, 2.53, 1.6], [90.2, 2.53, 1.6], [66.07, 17.77, 1.6], [66.07, 45.71, 1.6], [14, 50.79, 1.6], [96.55, 50.79, 1.6]],
  line: 'The big one: 54 digital pins, 16 analog inputs and room for long programs.',
  facts: [['Main chip', 'ATmega2560, 8 bit, 16 MHz'], ['Memory', '256 KB for the program, 8 KB RAM'], ['Pins work with', '5 V'], ['Digital pins', '54, fifteen of them with PWM'], ['Analog inputs', '16'], ['Serial ports', '4'], ['Current from one pin', '20 mA'], ['Power', 'USB, or 7 to 12 V at the round socket'], ['Written in', 'Arduino code (C++)'], ['Size', '101.5 × 53.3 mm, 37 g']],
  parts: [
    { id: 'usb', name: 'USB socket', type: 'usb-b', x: 1.56, y: 15.23, w: 15.8, h: 12, z: 10.9, rot: 0, line: 'Power and programs come in here.', text: 'The square USB-B socket. The cable brings 5 V to the board and carries your program from the computer.' },
    { id: 'jack', name: 'Power socket', type: 'jack', x: 4.97, y: 45.53, w: 13.6, h: 9, z: 10.8, rot: 0, line: 'Power without a computer.', text: 'A battery or a plug-in supply with 7 to 12 V goes here. Plus is the inner pin.' },
    { id: 'mcu', name: 'Main chip', type: 'chip', x: 50.83, y: 24.98, w: 16, h: 16, z: 1.2, rot: 0, line: 'The brain of the board.', text: 'The ATmega2560 works as fast as the chip of the Uno, but it has 100 legs and eight times as much room for the program.' },
    { id: 'usbchip', name: 'USB chip', type: 'chip', x: 19.96, y: 18.53, w: 5, h: 5, z: 0.9, rot: 0, line: 'Translates between USB and the main chip.', text: 'A second small chip, the ATmega16U2. The main chip does not speak USB, so this one turns USB into simple serial signals.' },
    { id: 'crystal', name: 'Crystal', type: 'crystal', x: 18.44, y: 27.29, w: 11, h: 4.6, z: 3.5, rot: 0, line: 'The clock of the USB chip.', text: 'A thin slice of quartz in a metal can. It swings 16 million times in a second and gives the beat.' },
    { id: 'reso', name: 'Resonator', type: 'crystal', x: 38.38, y: 38.72, w: 1.6, h: 3.2, z: 1, rot: 90, line: 'The clock of the main chip.', text: 'A small ceramic part that swings 16 million times in a second. The main chip counts time with it.' },
    { id: 'reg5', name: '5 V regulator', type: 'regulator', x: 8.66, y: 35.55, w: 3.6, h: 6.6, z: 1.7, rot: 0, line: 'Makes steady 5 V.', text: 'It turns the 7 to 12 V of the round socket into 5 V. The rest becomes heat, so it can get warm.' },
    { id: 'reg3', name: '3.3 V regulator', type: 'regulator', x: 27.97, y: 28.16, w: 2.9, h: 1.6, z: 1.1, rot: 90, line: 'Makes 3.3 V for small parts.', text: 'It feeds the pin 3V3. Up to 50 mA may be taken there, enough for a sensor but not for a motor.' },
    { id: 'cap1', name: 'Capacitor', type: 'capacitor', x: 18.44, y: 44.18, w: 6.5, h: 6.5, z: 5.6, rot: 0, line: 'A tiny store for charge.', text: 'It holds 47 µF and fills short gaps in the power, so the voltage stays calm.' },
    { id: 'cap2', name: 'Capacitor', type: 'capacitor', x: 25.55, y: 44.18, w: 6.5, h: 6.5, z: 5.6, rot: 0, line: 'A tiny store for charge.', text: 'The same part again, 47 µF. One stands in front of the regulator, the other behind it.' },
    { id: 'diode', name: 'Diode', type: 'diode', x: 21.62, y: 50.53, w: 4.6, h: 3.8, z: 2.3, rot: 0, line: 'A one-way street for current.', text: 'If somebody connects plus and minus the wrong way round at the power socket, the diode blocks the current.' },
    { id: 'fuse', name: 'Fuse', type: 'fuse', x: 4.47, y: 26.66, w: 3.2, h: 3, z: 0.9, rot: 0, line: 'Protects the USB port of the computer.', text: 'When more than about 500 mA flows, the fuse gets hot and slows the current. After it cools down it works again.' },
    { id: 'reset', name: 'Reset button', type: 'button', x: 6.2, y: 4.56, w: 6, h: 6, z: 3.6, rot: 0, line: 'Starts the program again.', text: 'Press it and your program begins at the first line. The program itself stays in the memory.' },
    { id: 'ledon', name: 'Power light', type: 'led', x: 76.21, y: 16.5, w: 2, h: 1.25, z: 0.8, rot: 0, line: 'Green when the board has power.', text: 'If this small green light stays dark, check the cable first.' },
    { id: 'ledl', name: 'Light L', type: 'led', x: 27.95, y: 11.16, w: 2, h: 1.25, z: 0.8, rot: 0, line: 'The light on pin 13.', text: 'It is wired to pin 13. The first program of most people makes it blink.' },
    { id: 'ledtx', name: 'Light TX', type: 'led', x: 27.95, y: 16.75, w: 2, h: 1.25, z: 0.8, rot: 0, line: 'Blinks when the board sends.', text: 'TX means transmit. It blinks when data goes from the board to the computer.' },
    { id: 'ledrx', name: 'Light RX', type: 'led', x: 27.95, y: 19.04, w: 2, h: 1.25, z: 0.8, rot: 0, line: 'Blinks when the board receives.', text: 'RX means receive. It blinks when data comes from the computer, for example a new program.' },
  ],
  headers: [
    { id: 'digital-high', name: 'Socket strip for pins 8 to 13', x: 18.82, y: 2.53, dx: 2.54, dy: 0, n: 10, female: true, pins: ['SCL', 'SDA', 'AREF', 'GND', ...row(13, -1, 6)] },
    { id: 'digital-low', name: 'Socket strip for pins 0 to 7', x: 45.75, y: 2.53, dx: 2.54, dy: 0, n: 8, female: true, pins: row(7, -1, 8) },
    { id: 'serial', name: 'Socket strip for pins 14 to 21', x: 68.61, y: 2.53, dx: 2.54, dy: 0, n: 8, female: true, pins: row(14, 1, 8) },
    { id: 'power', name: 'Socket strip for power', x: 27.97, y: 50.79, dx: 2.54, dy: 0, n: 8, female: true, pins: ['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND', 'GND', 'VIN'] },
    { id: 'analog-low', name: 'Socket strip for A0 to A7', x: 50.83, y: 50.79, dx: 2.54, dy: 0, n: 8, female: true, pins: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'] },
    { id: 'analog-high', name: 'Socket strip for A8 to A15', x: 73.69, y: 50.79, dx: 2.54, dy: 0, n: 8, female: true, pins: ['A8', 'A9', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15'] },
    { id: 'double-a', name: 'Double strip for pins 22 to 53', block: 'double', inner: true, x: 94.01, y: 2.53, dx: 0, dy: 2.54, n: 18, female: true, pins: ['5V', ...row(22, 2, 16), 'GND'] },
    { id: 'double-b', name: 'Double strip for pins 22 to 53', block: 'double', x: 96.55, y: 2.53, dx: 0, dy: 2.54, n: 18, female: true, pins: ['5V', ...row(23, 2, 16), 'GND'] },
    { id: 'icsp-a', name: 'Six ICSP pins', block: 'icsp', quiet: true, x: 63.65, y: 22.85, dx: 0, dy: 2.54, n: 3, female: false, pins: ['MISO', 'SCK', 'RESET'] },
    { id: 'icsp-b', name: 'Six ICSP pins', block: 'icsp', quiet: true, x: 66.19, y: 22.85, dx: 0, dy: 2.54, n: 3, female: false, pins: ['5V', 'MOSI', 'GND'] },
    { id: 'usb-a', name: 'Six pins of the USB chip', block: 'usbpins', quiet: true, x: 15.77, y: 5.83, dx: 2.54, dy: 0, n: 3, female: false, pins: ['RESET2', 'SCK2', 'MISO2'] },
    { id: 'usb-b', name: 'Six pins of the USB chip', block: 'usbpins', quiet: true, x: 15.77, y: 8.37, dx: 2.54, dy: 0, n: 3, female: false, pins: ['GND', 'MOSI2', '5V'] },
  ],
  pins: {
    ...many(22, 49, n => [`D${n}`, n >= 44 && n <= 46 ? d(n, ['pwm'], '.') : d(n)]), ...many(0, 15, n => [`A${n}`, { use: ['analog', 'gpio'], text: `Analog input ${n}. ${n < 4 ? 'Measures 0 to 5 V and gives a number from 0 to 1023.' : 'It also works as a normal digital pin.'}` }]),
    D0: d(0, ['uart'], ' and RX of the first serial port. New programs come in here, so keep it free.', { uart: 'RX0' }), D1: d(1, ['uart'], ' and TX of the first serial port. It sends to the computer, so keep it free.', { uart: 'TX0' }),
    D2: d(2, ['pwm'], '. It can interrupt the program when its level changes, good for a button.'), D3: d(3, ['pwm'], '. It can also interrupt the program when its level changes.'), ...many(4, 12, n => [`D${n}`, d(n, ['pwm'], n === 9 ? '. Good for a light that fades, a motor or a servo.' : '.')]), D13: d(13, ['pwm'], '. The light L is connected to it.'),
    D14: uart(14, 'TX', 3), D15: uart(15, 'RX', 3), D16: uart(16, 'TX', 2), D17: uart(17, 'RX', 2), D18: uart(18, 'TX', 1), D19: uart(19, 'RX', 1), D20: d(20, ['i2c'], '. Also SDA, the data line of I2C.', { i2c: 'SDA' }), D21: d(21, ['i2c'], '. Also SCL, the clock line of I2C.', { i2c: 'SCL' }),
    D50: d(50, ['spi'], '. Also MISO of SPI: data that comes in.', { spi: 'MISO' }), D51: d(51, ['spi'], '. Also MOSI of SPI: data that goes out.', { spi: 'MOSI' }), D52: d(52, ['spi'], '. Also the clock of SPI (SCK).', { spi: 'SCK' }), D53: d(53, ['spi'], '. Also SS of SPI: chooses the partner.', { spi: 'SS' }),
    SCL: { use: ['i2c'], as: { i2c: 'SCL' }, text: 'Clock line of I2C. Inside the board it is connected to pin 21.' }, SDA: { use: ['i2c'], as: { i2c: 'SDA' }, text: 'Data line of I2C. Inside the board it is connected to pin 20.' },
    AREF: { use: ['control'], text: 'Sets the top voltage that the analog pins can measure. Leave it empty until you need it.' }, GND: gnd, NC: { use: ['nc'], text: 'Not connected. The maker keeps it for later.' },
    IOREF: { use: ['power'], text: 'Tells add-on boards which voltage the pins use. On the Mega it is 5 V.' }, RESET: { use: ['control'], text: 'Connect it to GND for a moment and the program starts again, like the button.' },
    '3V3': { use: ['power'], text: 'Gives 3.3 V, at most 50 mA. For small sensors that must not get 5 V.' }, '5V': { use: ['power'], text: 'Gives 5 V for sensors, servos and breadboards.' }, VIN: { use: ['power'], text: 'The voltage from the round socket before the regulator. 7 to 12 V may also come in here.' },
    MISO: { use: ['spi'], as: { spi: 'MISO' }, text: 'SPI data into the chip. The same line as pin 50.' }, MOSI: { use: ['spi'], as: { spi: 'MOSI' }, text: 'SPI data out of the chip. The same line as pin 51.' }, SCK: { use: ['spi'], as: { spi: 'SCK' }, text: 'SPI clock. The same line as pin 52.' },
    RESET2: { use: ['control'], text: 'Reset of the small USB chip. You do not need it for projects.' }, SCK2: { use: ['spi'], text: 'SPI clock of the small USB chip. Only for loading its firmware.' }, MISO2: { use: ['spi'], text: 'SPI data of the small USB chip. Only for loading its firmware.' }, MOSI2: { use: ['spi'], text: 'SPI data of the small USB chip. Only for loading its firmware.' },
  },
  source: ['Arduino: data sheet, pinout and CAD files of the Mega 2560', 'https://docs.arduino.cc/hardware/mega-2560/'],
};
