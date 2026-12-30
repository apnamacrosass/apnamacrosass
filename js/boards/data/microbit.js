// micro:bit V2, seen from the front, USB socket at the top. Positions from the open drawings of the maker.
import { rounded } from './shape.js';
const RINGS = [4.18, 14.5, 25.97, 37.54, 47.78], g = (use, text, as) => ({ use: ['gpio', ...use], text, as }), shared = c => `Works for column ${c} of the 25 lights. It is free only when your program switches the lights off.`;
const small = (x, pins, y = 38.4, long = 5) => ({ id: `s${Math.round(x)}`, name: 'Gold edge with 25 contacts', block: 'edge', pads: true, fine: true, both: true, long, x, y, dx: 1.27, dy: 0, n: pins.length, female: false, pins }), ring = (i, pin) => ({ id: `r${i}`, name: 'Gold edge with 25 contacts', block: 'edge', pads: true, big: true, both: true, label: ['0', '1', '2', '3V', 'GND'][i], x: RINGS[i], y: 34.3, dx: 1.27, dy: 0, n: 1, female: false, pins: [pin] });

export default {
  id: 'microbit', name: 'micro:bit V2', size: [52, 40.9], thick: 1.6, colour: '#17181a', ink: '#f1f2f3', pose: 0, build: 'back',
  outline: rounded(52, 40.9, 3, RINGS), holes: RINGS.map(x => [x, 34.3, 2]),
  line: 'Made for school: lights, buttons, sensors, a speaker and a radio are already on it.',
  facts: [['Main chip', 'nRF52833, 32 bit, 64 MHz'], ['Memory', '512 KB for the program, 128 KB RAM'], ['Radio', 'Bluetooth, and a simple radio between two boards'], ['On the board', '25 lights, 2 buttons, touch sensor, motion sensor, compass, microphone, speaker'], ['Pins work with', '3.3 V, never 5 V'], ['Big rings', '0, 1 and 2 for your parts, 3V and GND for power'], ['Power', 'Micro-USB or two AAA batteries'], ['Written in', 'Blocks (MakeCode) or MicroPython'], ['Size', '52 × 42 mm']],
  parts: [
    { id: 'matrix', name: '25 lights', type: 'matrix', x: 26.05, y: 21.3, w: 18.7, h: 18, z: 0.7, rot: 0, line: 'A tiny screen for pictures and numbers.', text: 'Five rows with five red lights. They can also measure how bright the room is.' },
    { id: 'a', name: 'Button A', type: 'button', x: 5.66, y: 20.5, w: 6, h: 6, z: 3.8, rot: 0, line: 'Your program decides what it does.', text: 'A program can ask for button A, button B or both together.' },
    { id: 'b', name: 'Button B', type: 'button', x: 46.8, y: 20.5, w: 6, h: 6, z: 3.8, rot: 0, line: 'Your program decides what it does.', text: 'A program can ask for button A, button B or both together.' },
    { id: 'touch', name: 'Touch sensor', type: 'touch', fixed: 'board', x: 26.1, y: 7.5, w: 8.8, h: 5, z: 0.1, rot: 0, line: 'Feels your finger.', text: 'The gold oval works like a third button, but nothing moves. Only version 2 of the board has it.' },
    { id: 'miclight', name: 'Microphone light', type: 'led', x: 35.3, y: 9.2, w: 1.6, h: 0.8, z: 0.6, rot: 0, line: 'Red while the microphone listens.', text: 'So you always know if the board hears you. The sound goes in through the small hole beside it.' },
    { id: 'mcu', name: 'Main chip', type: 'chip', under: true, x: 39.8, y: 17.2, w: 8.5, h: 8.5, z: 0.9, rot: 45, line: 'The brain of the board.', text: 'The nRF52833 runs your program. The Bluetooth radio is inside the same chip.' },
    { id: 'usb', name: 'USB socket', type: 'usb-micro', under: true, x: 26.03, y: 1.3, w: 7.5, h: 5, z: 2.7, rot: 90, line: 'Power and programs come in here.', text: 'A micro-USB cable brings power and carries your program from the computer.' },
    { id: 'reset', name: 'Reset and power button', type: 'button', under: true, x: 16.3, y: 3.8, w: 6.6, h: 6.6, z: 3.6, rot: 0, line: 'Starts the program again.', text: 'Press it for a moment and your program begins at the first line. Hold it until the red light fades, and the board goes to sleep.' },
    { id: 'battery', name: 'Battery socket', type: 'connector', under: true, x: 7.2, y: 4.1, w: 8.6, h: 7.7, z: 5.6, rot: 90, line: 'Power without a cable.', text: 'Two AAA batteries go here. The plug fits in only one way, so plus and minus cannot be mixed up.' },
    { id: 'speaker', name: 'Speaker', type: 'speaker', under: true, x: 26, y: 20.7, w: 12.6, h: 12.6, z: 2.8, rot: 45, line: 'Plays tones and sounds.', text: 'Music from your program comes out here. Version 1 of the board had no speaker.' },
    { id: 'usbchip', name: 'USB chip', type: 'chip', under: true, x: 10, y: 18.4, w: 6.6, h: 6.6, z: 0.9, rot: 45, line: 'Takes your program from the cable.', text: 'It makes the board look like a USB stick. Drop a program file on it, and the chip loads it into the main chip.' },
    { id: 'mic', name: 'Microphone', type: 'mic', under: true, x: 32.8, y: 10.6, w: 3.6, h: 3.6, z: 1, rot: 45, line: 'Hears how loud it is.', text: 'It sits on the back and listens through a small hole to the front. Good for a light that answers to clapping.' },
    { id: 'motion', name: 'Motion sensor and compass', type: 'sensor', under: true, x: 43.1, y: 29.1, w: 2, h: 2, z: 0.9, rot: 0, line: 'Feels tilting, shaking and north.', text: 'One tiny chip measures movement and the magnetic field of the earth.' },
    { id: 'antenna', name: 'Antenna', type: 'antenna', under: true, fixed: 'board', x: 45.6, y: 6.6, w: 11.4, h: 12, z: 0.1, rot: 0, line: 'Sends and receives radio waves.', text: 'A gold track that runs in a zigzag. Two boards can send each other messages, or a phone connects by Bluetooth.' },
    { id: 'ledon', name: 'Power light', type: 'led', under: true, x: 30.6, y: 2.8, w: 1, h: 2, z: 0.7, rot: 90, line: 'Red when the board has power.', text: 'If it stays dark, check the cable or the batteries first.' },
    { id: 'ledusb', name: 'USB light', type: 'led', under: true, x: 21.5, y: 2.8, w: 1, h: 2, z: 0.7, rot: 90, line: 'Blinks when data comes over the cable.', text: 'Do not pull out the cable while it blinks.' },
  ],
  headers: [small(0.95, ['P3'], 37.6, 3.4), ring(0, 'P0'), small(7.42, ['P4', 'P5', 'P6', 'P7']), ring(1, 'P1'), small(17.6, ['P8', 'P9', 'P10', 'P11', 'P12']), ring(2, 'P2'), small(29.17, ['P13', 'P14', 'P15', 'P16', '3V']), ring(3, '3V'), small(40.6, ['3V', 'P19', 'P20', 'GND']), ring(4, 'GND'), small(51.05, ['GND'], 37.6, 3.4)],
  pins: {
    P0: g(['analog', 'pwm', 'touch'], 'Big ring 0, made for crocodile clips. On or off, in or out. It also measures a voltage and feels a finger.'), P1: g(['analog', 'pwm', 'touch'], 'Big ring 1, made for crocodile clips. On or off, in or out. It also measures a voltage and feels a finger.'), P2: g(['analog', 'pwm', 'touch'], 'Big ring 2, made for crocodile clips. On or off, in or out. It also measures a voltage and feels a finger.'),
    P3: g(['analog', 'pwm'], shared(3)), P4: g(['analog', 'pwm'], shared(1)), P6: g(['pwm'], shared(4)), P7: g(['pwm'], shared(2)), P10: g(['analog', 'pwm'], shared(5)),
    P5: g(['pwm'], 'Connected to button A. When you press the button, the pin goes to 0 V.'), P11: g(['pwm'], 'Connected to button B. When you press the button, the pin goes to 0 V.'),
    P8: g(['pwm'], 'A free pin: on or off, in or out.'), P9: g(['pwm'], 'A free pin: on or off, in or out.'), P16: g(['pwm'], 'A free pin: on or off, in or out.'), P12: { use: ['nc'], text: 'Reserved for people who control the board with other switches (accessibility). Leave it free.' },
    P13: g(['pwm', 'spi'], 'A free pin. Also the clock (SCK) of SPI.', { spi: 'SCK' }), P14: g(['pwm', 'spi'], 'A free pin. Also MISO of SPI: data that comes in.', { spi: 'MISO' }), P15: g(['pwm', 'spi'], 'A free pin. Also MOSI of SPI: data that goes out.', { spi: 'MOSI' }),
    P19: g(['i2c'], 'SCL, the clock line of I2C. The motion sensor uses it too, so take it only for I2C.', { i2c: 'SCL' }), P20: g(['i2c'], 'SDA, the data line of I2C. The motion sensor uses it too, so take it only for I2C.', { i2c: 'SDA' }),
    '3V': { use: ['power'], text: 'Gives about 3 V for small parts, not for motors. Never connect 5 V here.' }, GND: { use: ['ground'], text: 'Ground, 0 V. Every circuit needs a way back to GND.' },
  },
  source: ['Micro:bit Educational Foundation: edge connector and drawings', 'https://tech.microbit.org/hardware/edge-connector/'],
};
