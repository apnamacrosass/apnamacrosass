// Raspberry Pi 4 Model B. Positions from the maker's mechanical drawing, pin strip at the top.
import { rounded } from './shape.js';
const g = (n, use = [], more = 'A free pin: on or off, in or out.', as) => ({ use: ['gpio', ...use], as, text: `GPIO ${n}. ${more}` }), poe = { use: ['nc'], text: 'Power that comes through the network cable. Only for the maker\'s PoE add-on board.' };
const hat = { use: ['nc'], text: 'Reserved. An add-on board (HAT) tells the Pi here who it is. Leave it free.' };

export default {
  id: 'pi4', name: 'Raspberry Pi 4 Model B', short: 'Raspberry Pi 4', size: [85, 56], thick: 1.4, colour: '#1c6b34', ink: '#f2f8f0',
  outline: rounded(85, 56, 3), holes: [[3.5, 3.5, 1.35], [61.5, 3.5, 1.35], [3.5, 52.5, 1.35], [61.5, 52.5, 1.35]],
  line: 'A whole computer on one board. With a screen and a keyboard it is a small desktop PC.',
  facts: [['Main chip', 'BCM2711, 64 bit, four cores'], ['Memory', '1 to 8 GB RAM, depending on the version'], ['Storage', 'microSD card'], ['Radio', 'Wi-Fi 2.4 and 5 GHz, Bluetooth 5.0'], ['Pins work with', '3.3 V, never 5 V'], ['GPIO pins', '26'], ['Analog inputs', 'none'], ['Plugs', '2 USB 3, 2 USB 2, network, 2 micro-HDMI, audio, camera, display'], ['Power', '5 V and 3 A by USB-C'], ['Written in', 'Python, C and many other languages'], ['Size', '85 × 56 mm']],
  parts: [
    { id: 'soc', name: 'Main chip', type: 'chip', x: 29.25, y: 23.5, w: 15, h: 15, z: 2.4, rot: 0, line: 'The brain of the computer.', text: 'The BCM2711 has four processor cores and draws the picture for the screens too. Its metal lid carries the heat away.' },
    { id: 'ram', name: 'Memory (RAM)', type: 'chip', x: 44.8, y: 23.5, w: 11.6, h: 15, z: 1, rot: 0, line: 'What the computer thinks about right now.', text: 'Open programs and files lie here. Without power it forgets everything. Big jobs need more of it, and it cannot be changed later.' },
    { id: 'wifi', name: 'Wi-Fi and Bluetooth', type: 'module', x: 12.03, y: 13.36, w: 10.75, h: 13, z: 1.6, rot: 0, line: 'The radio of the board.', text: 'A metal lid covers the radio parts and keeps their waves away from the rest.' },
    { id: 'lanchip', name: 'Network chip', type: 'chip', x: 58.5, y: 18, w: 6, h: 6, z: 0.9, rot: 0, line: 'Talks through the network cable.', text: 'It turns the data of the computer into the signals on the cable, up to one gigabit in a second.' },
    { id: 'usbchip', name: 'USB chip', type: 'chip', x: 59.5, y: 32, w: 8, h: 8, z: 0.9, rot: 0, line: 'Runs the four USB sockets.', text: 'It carries the data of mouse, keyboard and USB sticks between the sockets and the main chip.' },
    { id: 'power', name: 'Power chip', type: 'chip', x: 9.87, y: 43.7, w: 5, h: 5, z: 0.9, rot: 0, line: 'Makes all the small voltages.', text: 'The main chip, the memory and the pins need different voltages. This chip makes them from the 5 V of the USB-C socket.' },
    { id: 'coil', name: 'Coil', type: 'coil', x: 14.9, y: 39.8, w: 4, h: 4, z: 2, rot: 0, line: 'Helps the power chip.', text: 'It stores energy for a very short time in its magnetic field. That wastes much less than turning it into heat.' },
    { id: 'lan', name: 'Network socket', type: 'ethernet', x: 77.35, y: 10.25, w: 21.3, h: 15.7, z: 13.5, rot: 180, line: 'The cable to the router.', text: 'Faster and more reliable than Wi-Fi. Two small lights show if the cable works.' },
    { id: 'usb3', name: 'USB 3 sockets', type: 'usb-a', x: 79.2, y: 29, w: 17.5, h: 13.1, z: 16, rot: 180, line: 'The two fast ones, with blue inside.', text: 'Put a USB stick or a disk here. USB 3 moves data about ten times as fast as USB 2.' },
    { id: 'usb2', name: 'USB 2 sockets', type: 'usb-a', x: 79.2, y: 47, w: 17.5, h: 13.1, z: 16, rot: 180, line: 'Good for keyboard and mouse.', text: 'Two normal USB sockets. Slow devices go here, so the blue ones stay free.' },
    { id: 'usbc', name: 'Power socket (USB-C)', type: 'usb-c', x: 11.2, y: 53.5, w: 8.7, h: 7.4, z: 3.2, rot: 270, line: 'Power comes in here.', text: 'The Pi needs a supply with 5 V and 3 A. A weak phone charger makes it slow or makes it crash.' },
    { id: 'hdmi0', name: 'Screen socket 1', type: 'hdmi', x: 26, y: 53.4, w: 6.8, h: 7.8, z: 3, rot: 270, line: 'The first screen goes here.', text: 'Micro-HDMI, much smaller than the plug of a TV. You need a micro-HDMI cable or an adapter.' },
    { id: 'hdmi1', name: 'Screen socket 2', type: 'hdmi', x: 39.5, y: 53.4, w: 6.8, h: 7.8, z: 3, rot: 270, line: 'For a second screen.', text: 'The Pi 4 can show two pictures at once, each up to 4K.' },
    { id: 'audio', name: 'Audio socket', type: 'audio', x: 54, y: 50.95, w: 7, h: 15.1, z: 6, rot: 270, line: 'Headphones or a loudspeaker.', text: 'A round 3.5 mm socket. The old way for TV pictures, composite video, also comes out here.' },
    { id: 'camera', name: 'Camera socket', type: 'connector', x: 47, y: 44.5, w: 4, h: 22.3, z: 5.5, rot: 0, line: 'For the flat cable of a camera.', text: 'Pull up the black clip, push the cable in, press the clip down again.' },
    { id: 'display', name: 'Display socket', type: 'connector', x: 3.5, y: 28, w: 4, h: 22.3, z: 5.5, rot: 180, line: 'For the flat cable of a small screen.', text: 'It looks like the camera socket, but the signals are different. Do not mix them up.' },
    { id: 'lights', name: 'Two lights', type: 'led', x: 1.07, y: 46.2, w: 1.5, h: 5, z: 0.7, rot: 90, line: 'Red for power, green for work.', text: 'Red shines while the power is good. Green blinks when the Pi reads from the memory card or writes to it.' },
    { id: 'sd', name: 'Memory card slot', type: 'sd', under: true, x: 6.2, y: 28, w: 13, h: 12, z: 1.5, rot: 0, line: 'The disk of this computer.', text: 'The microSD card holds the operating system and all your files. Without a card the Pi does not start.' },
  ],
  headers: [
    { id: 'inner', name: 'Strip with 40 pins', block: 'gpio', inner: true, no: 1, step: 2, x: 8.37, y: 4.77, dx: 2.54, dy: 0, n: 20, female: false, pins: ['3V3', 'GPIO2', 'GPIO3', 'GPIO4', 'GND', 'GPIO17', 'GPIO27', 'GPIO22', '3V3', 'GPIO10', 'GPIO9', 'GPIO11', 'GND', 'ID_SD', 'GPIO5', 'GPIO6', 'GPIO13', 'GPIO19', 'GPIO26', 'GND'] },
    { id: 'outer', name: 'Strip with 40 pins', block: 'gpio', no: 2, step: 2, x: 8.37, y: 2.23, dx: 2.54, dy: 0, n: 20, female: false, pins: ['5V', '5V', 'GND', 'GPIO14', 'GPIO15', 'GPIO18', 'GND', 'GPIO23', 'GPIO24', 'GND', 'GPIO25', 'GPIO8', 'GPIO7', 'ID_SC', 'GND', 'GPIO12', 'GND', 'GPIO16', 'GPIO20', 'GPIO21'] },
    { id: 'poe-a', name: 'Four PoE pins', block: 'poe', quiet: true, x: 60.2, y: 8.4, dx: 2.54, dy: 0, n: 2, female: false, pins: ['TR0', 'TR1'] },
    { id: 'poe-b', name: 'Four PoE pins', block: 'poe', quiet: true, x: 60.2, y: 10.94, dx: 2.54, dy: 0, n: 2, female: false, pins: ['TR2', 'TR3'] },
  ],
  pins: {
    '3V3': { use: ['power'], text: 'Gives 3.3 V. This is the right plus for sensors that go to a GPIO pin.' }, '5V': { use: ['power'], text: 'Gives 5 V straight from the supply. Never connect it to a GPIO pin.' }, GND: { use: ['ground'], text: 'Ground, 0 V. Every circuit needs a way back to a GND pin. All GND pins are joined.' },
    GPIO2: g(2, ['i2c'], 'SDA, the data line of I2C.', { i2c: 'SDA' }), GPIO3: g(3, ['i2c'], 'SCL, the clock line of I2C.', { i2c: 'SCL' }), GPIO4: g(4, [], 'A free pin. Many temperature sensors with one data wire use it.'),
    GPIO14: g(14, ['uart'], 'TX of the serial port: data that goes out.', { uart: 'TX' }), GPIO15: g(15, ['uart'], 'RX of the serial port: data that comes in.', { uart: 'RX' }),
    GPIO17: g(17, ['spi'], 'A free pin. Also CE1 of the second SPI port.', { spi: 'SPI1 CE1' }), GPIO18: g(18, ['pwm', 'spi'], 'Real PWM (channel 0), good for a servo. Also CE0 of the second SPI port.', { spi: 'SPI1 CE0', pwm: 'PWM0' }), GPIO27: g(27), GPIO22: g(22), GPIO23: g(23), GPIO24: g(24), GPIO25: g(25), GPIO5: g(5), GPIO6: g(6), GPIO26: g(26),
    GPIO10: g(10, ['spi'], 'MOSI of SPI: data that goes out.', { spi: 'MOSI' }), GPIO9: g(9, ['spi'], 'MISO of SPI: data that comes in.', { spi: 'MISO' }), GPIO11: g(11, ['spi'], 'The clock of SPI (SCLK).', { spi: 'SCLK' }), GPIO8: g(8, ['spi'], 'CE0 of SPI: chooses the first partner.', { spi: 'CE0' }), GPIO7: g(7, ['spi'], 'CE1 of SPI: chooses the second partner.', { spi: 'CE1' }),
    GPIO12: g(12, ['pwm'], 'Real PWM (channel 0). It fades a light without work for the main chip.', { pwm: 'PWM0' }), GPIO13: g(13, ['pwm'], 'Real PWM (channel 1). It fades a light without work for the main chip.', { pwm: 'PWM1' }), GPIO19: g(19, ['pwm', 'spi'], 'Real PWM (channel 1). Also MISO of the second SPI port.', { pwm: 'PWM1', spi: 'SPI1 MISO' }),
    GPIO16: g(16, ['spi'], 'A free pin. Also CE2 of the second SPI port.', { spi: 'SPI1 CE2' }), GPIO20: g(20, ['spi'], 'A free pin. Also MOSI of the second SPI port.', { spi: 'SPI1 MOSI' }), GPIO21: g(21, ['spi'], 'A free pin. Also the clock of the second SPI port.', { spi: 'SPI1 SCLK' }),
    ID_SD: hat, ID_SC: hat, TR0: poe, TR1: poe, TR2: poe, TR3: poe,
  },
  source: ['Raspberry Pi: data sheet, drawings and GPIO table of the Raspberry Pi 4', 'https://www.raspberrypi.com/documentation/computers/raspberry-pi.html'],
};
