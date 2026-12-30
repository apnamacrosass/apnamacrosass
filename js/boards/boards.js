// The eight boards in the order of the ring. Their data is loaded when it is needed.
export const BOARDS = ['uno', 'esp32', 'pico', 'nodemcu', 'nano', 'mega', 'microbit', 'pi4'];
const done = new Map();
export const load = id => done.get(id) ?? done.set(id, import(`./data/${id}.js`).then(m => m.default)).get(id);

// Kinds of pins: name on the switch, what the kind is good for
export const LAYERS = {
  power: ['Power', 'These pins give power or take it in. Look at the voltage before you connect anything.'],
  ground: ['Ground', 'The way back for the current. Every circuit needs one of these pins.'],
  gpio: ['GPIO', 'Free pins. Your program makes them high or low, or asks if they are high or low.'],
  analog: ['Analog', 'These pins measure a voltage and give your program a number.'],
  pwm: ['PWM', 'These pins switch on and off very fast. So a light can fade and a motor can run slowly.'],
  i2c: ['I2C', 'Two wires, SDA and SCL, for many sensors and small displays at once.'],
  spi: ['SPI', 'Three shared wires and one more for each partner. Fast, for memory cards and colour displays.'],
  uart: ['UART', 'Two wires, one to send (TX) and one to receive (RX). Two devices talk to each other.'],
  touch: ['Touch', 'These pins feel a finger on a wire or a piece of foil.'],
};
export const KIND = { ...Object.fromEntries(Object.entries(LAYERS).map(([k, v]) => [k, v[0]])), control: 'Control', nc: 'Not for you' };
