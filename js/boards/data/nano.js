// Arduino Nano (version 3). Positions in mm from the maker's open CAD file, USB socket at the left.
const d = (n, use, more, as) => ({ use: ['gpio', ...use], as, text: `Digital pin ${n}${use.includes('pwm') ? ' with PWM' : ''}${more}` }), plain = ': on or off, in or out.';
const a = (n, more, use = ['analog', 'gpio'], as) => ({ use, as, text: `Analog input ${n}. ${more}` });

export default {
  id: 'nano', name: 'Arduino Nano', size: [43.18, 17.78], thick: 1.6, colour: '#00566b', ink: '#eef7f7',
  outline: [[0, 0], [43.18, 0], [43.18, 17.78], [0, 17.78]],
  holes: [[1.27, 1.27, 0.83], [41.91, 1.27, 0.83], [1.27, 16.51, 0.83], [41.91, 16.51, 0.83]],
  line: 'A small Uno: the same main chip, and it fits on a breadboard.',
  facts: [['Main chip', 'ATmega328P, 8 bit, 16 MHz'], ['Memory', '32 KB for the program, 2 KB RAM'], ['Pins work with', '5 V'], ['Digital pins', '14, six of them with PWM'], ['Analog inputs', '8'], ['Current from one pin', '20 mA'], ['Power', 'Mini-USB, or 7 to 12 V at the pin VIN'], ['Written in', 'Arduino code (C++)'], ['Size', '45 × 18 mm, 7 g']],
  parts: [
    { id: 'usb', name: 'USB socket', type: 'usb-micro', x: 3.4, y: 8.9, w: 9.2, h: 7.7, z: 3.9, rot: 0, line: 'Power and programs come in here.', text: 'A mini-USB socket, a little bigger than micro-USB. The cable brings 5 V and carries your program from the computer.' },
    { id: 'mcu', name: 'Main chip', type: 'chip', x: 15.49, y: 8.94, w: 7, h: 7, z: 0.9, rot: 45, line: 'The brain of the board.', text: 'The ATmega328P is the same chip as on the Uno, in a much smaller case. So almost every Uno program runs here without a change.' },
    { id: 'reset', name: 'Reset button', type: 'button', x: 24.51, y: 8.85, w: 2.6, h: 4, z: 1.8, rot: 0, line: 'Starts the program again.', text: 'Press it and your program begins at the first line. The program itself stays in the memory.' },
    { id: 'reso', name: 'Resonator', type: 'crystal', x: 20.85, y: 4.57, w: 3.2, h: 3.2, z: 0.9, rot: 45, line: 'The clock of the main chip.', text: 'A small ceramic part that swings 16 million times in a second. The main chip counts time with it.' },
    { id: 'ledtx', name: 'Light TX', type: 'led', x: 28.94, y: 4.32, w: 1.9, h: 1.15, z: 0.8, rot: 0, line: 'Blinks when the board sends.', text: 'TX means transmit. It blinks when data goes from the board to the computer.' },
    { id: 'ledrx', name: 'Light RX', type: 'led', x: 28.94, y: 7.37, w: 1.9, h: 1.15, z: 0.8, rot: 0, line: 'Blinks when the board receives.', text: 'RX means receive. It blinks when data comes from the computer, for example a new program.' },
    { id: 'ledon', name: 'Power light', type: 'led', x: 28.97, y: 10.41, w: 1.9, h: 1.15, z: 0.8, rot: 0, line: 'Green when the board has power.', text: 'If this small green light stays dark, check the cable first.' },
    { id: 'ledl', name: 'Light L', type: 'led', x: 28.97, y: 13.46, w: 1.9, h: 1.15, z: 0.8, rot: 0, line: 'The light on pin 13.', text: 'It is wired to pin 13. The first program of most people makes it blink.' },
    { id: 'usbchip', name: 'USB chip', type: 'chip', under: true, x: 10.41, y: 8.85, w: 9.9, h: 7.6, z: 1.9, rot: 0, line: 'Translates between USB and the main chip.', text: 'The FT232RL turns USB into simple serial signals. Many low-cost copies of the board use a CH340 chip instead, and some computers need a driver for it.' },
    { id: 'reg5', name: '5 V regulator', type: 'regulator', under: true, x: 33.15, y: 11.3, w: 3.6, h: 6.6, z: 1.7, rot: 0, line: 'Makes steady 5 V.', text: 'It turns the 7 to 12 V at the pin VIN into 5 V. The rest becomes heat.' },
    { id: 'diode', name: 'Diode', type: 'diode', under: true, x: 28.58, y: 5.46, w: 2.2, h: 4, z: 1.1, rot: 90, line: 'A one-way street for current.', text: 'Current from the USB cable can come in, but it cannot flow back into the computer.' },
    { id: 'cap1', name: 'Capacitor', type: 'capacitor', under: true, x: 32.73, y: 6.63, w: 4, h: 1.9, z: 1.6, rot: 0, line: 'A tiny store for charge.', text: 'It holds 4.7 µF and fills short gaps in the power, so the voltage stays calm.' },
  ],
  headers: [
    { id: 'top', name: 'Pin strip with D2 to D12', x: 3.81, y: 1.27, dx: 2.54, dy: 0, n: 15, female: false, down: true, pins: ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RESET', 'D0', 'D1'] },
    { id: 'bottom', name: 'Pin strip with A0 to A7', x: 3.81, y: 16.51, dx: 2.54, dy: 0, n: 15, female: false, down: true, pins: ['D13', '3V3', 'AREF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RESET', 'GND', 'VIN'] },
    { id: 'icsp-a', name: 'Six ICSP pins', block: 'icsp', quiet: true, x: 39.27, y: 6.35, dx: 0, dy: 2.54, n: 3, female: false, pins: ['GND', 'MOSI', '5V'] },
    { id: 'icsp-b', name: 'Six ICSP pins', block: 'icsp', quiet: true, x: 41.81, y: 6.35, dx: 0, dy: 2.54, n: 3, female: false, pins: ['RESET', 'SCK', 'MISO'] },
  ],
  pins: {
    D13: d(13, ['spi'], '. Also the clock of SPI (SCK). The light L is connected to it.', { spi: 'SCK' }), D12: d(12, ['spi'], '. Also MISO of SPI: data that comes in.', { spi: 'MISO' }), D11: d(11, ['pwm', 'spi'], '. Also MOSI of SPI: data that goes out.', { spi: 'MOSI' }), D10: d(10, ['pwm', 'spi'], '. Also SS of SPI: chooses the partner.', { spi: 'SS' }),
    D9: d(9, ['pwm'], '. Good for a light that fades, a motor or a servo.'), D8: d(8, [], plain), D7: d(7, [], plain), D6: d(6, ['pwm'], '.'), D5: d(5, ['pwm'], '.'), D4: d(4, [], plain),
    D3: d(3, ['pwm'], '. It can also interrupt the program when its level changes.'), D2: d(2, [], '. It can interrupt the program when its level changes, good for a button.'),
    D1: d(1, ['uart'], ' and TX of the serial port. It sends to the computer, so keep it free.', { uart: 'TX' }), D0: d(0, ['uart'], ' and RX of the serial port. New programs come in here, so keep it free.', { uart: 'RX' }),
    A0: a(0, 'Measures 0 to 5 V and gives a number from 0 to 1023.'), A1: a(1, 'Measures 0 to 5 V and gives a number from 0 to 1023.'), A2: a(2, 'It also works as a normal digital pin.'), A3: a(3, 'It also works as a normal digital pin.'),
    A4: a(4, 'Also SDA, the data line of I2C.', ['analog', 'gpio', 'i2c'], { i2c: 'SDA' }), A5: a(5, 'Also SCL, the clock line of I2C.', ['analog', 'gpio', 'i2c'], { i2c: 'SCL' }), A6: a(6, 'It can only measure. It does not work as a digital pin.', ['analog']), A7: a(7, 'It can only measure. It does not work as a digital pin.', ['analog']),
    GND: { use: ['ground'], text: 'Ground, 0 V. Every circuit needs a way back to a GND pin. All GND pins are joined.' },
    '5V': { use: ['power'], text: 'Gives 5 V for sensors, servos and breadboards.' },
    '3V3': { use: ['power'], text: 'Gives 3.3 V, at most 50 mA. It comes from the USB chip.' },
    VIN: { use: ['power'], text: 'Power input for 7 to 12 V, for example from a 9 V battery.' },
    AREF: { use: ['control'], text: 'Sets the top voltage that the analog pins can measure. Leave it empty until you need it.' },
    RESET: { use: ['control'], text: 'Connect it to GND for a moment and the program starts again, like the button.' },
    MISO: { use: ['spi'], as: { spi: 'MISO' }, text: 'SPI data into the chip. The same line as pin 12.' }, MOSI: { use: ['spi'], as: { spi: 'MOSI' }, text: 'SPI data out of the chip. The same line as pin 11.' }, SCK: { use: ['spi'], as: { spi: 'SCK' }, text: 'SPI clock. The same line as pin 13.' },
  },
  source: ['Arduino: data sheet, pinout and CAD files of the Nano', 'https://docs.arduino.cc/hardware/nano/'],
};
