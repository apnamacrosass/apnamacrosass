// The course: number, name and one sentence of every project. The project itself is loaded when somebody opens it.
export const COURSE = [
  [1, 'Meet the ESP32', 'Take the board apart with your eyes, press its two buttons and read what it writes.'],
  [2, 'Blink two lamps', 'A railway crossing with two red lamps that blink in turn.'],
  [3, 'Button and lamp', 'One press switches a desk lamp on, the next press switches it off.'],
  [4, 'Fridge door alarm', 'The fridge beeps when its door stays open too long.'],
  [5, 'Night lamp', 'A street lamp that notices the evening and switches itself on.'],
  [6, 'Mood lamp', 'Turn the knob and the egg-shaped lamp changes its colour.'],
  [7, 'Tooth-brushing timer', 'A ring of twelve lamps shows how long you still have to brush.'],
  [8, 'Siren', 'A fire truck with two blue lamps and a siren that you can switch.'],
  [9, 'Small piano', 'Five keys made of kitchen foil that feel your finger.'],
  [10, 'Parking helper', 'Three lamps and a buzzer tell the driver how close the wall is.'],
  [11, 'Barrier', 'A car comes, the barrier opens slowly and closes again behind it.'],
  [12, 'Drive a wheel', 'One knob for speed and direction: forward, stop and backward.'],
  [13, 'Water a plant', 'A sensor feels the dry soil and a small pump gives water.'],
  [14, 'Weather display', 'Temperature and moisture of the air on a small screen.'],
  [15, 'Fan for hot days', 'The fan starts when it is hot and stays calm in between.'],
  [16, 'Burglar alarm', 'The alarm gives you time to leave the room. Then it feels every motion.'],
  [17, 'Lamp on your web page', 'The board opens its own Wi-Fi and a phone switches the lamp.'],
  [18, 'Data on a dashboard', 'The board sends the temperature as messages and listens for answers.'],
  [19, 'Sleep and save battery', 'The board sleeps most of the time, so its battery lasts much longer.'],
  [20, 'Smart home', 'Door, lamp, fan and alarm work together, and no job waits for another.'],
];
export const load = n => import(`./p${String(n).padStart(2, '0')}.js`).then(m => m.default);
