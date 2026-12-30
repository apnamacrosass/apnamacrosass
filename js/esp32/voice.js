// Everything the page reads aloud, one English text for every project. Only text in here, so it can be read for the recording too.
export const SAY = {
  1: 'Meet the ESP32. This small board is a complete computer. Press Run, and it says hello in the box below the picture. Press the Boot button, and it counts. Press the EN button, and it starts again from the beginning. Lift the metal lid to see the chip, and tap the dots to meet every part.',
  2: 'Blink two lamps. Two red lamps at a railway crossing shine in turn. The program switches one lamp on and the other lamp off, waits half a second, and then does the opposite. Make the pause shorter, and the crossing blinks faster.',
  3: 'Button and lamp. Press the blue button, and the desk lamp goes on. Press it again, and the lamp goes off. The program compares the button with how it was a moment ago. So it notices only the moment of pressing, not the time you hold it.',
  4: 'Fridge door alarm. A small magnet sits in the door, and a reed switch sits on the frame. Open the door, and the red lamp shines. After five seconds the buzzer calls you. Close the door, and it is quiet.',
  5: 'Night lamp. A light sensor tells the board how bright it is. Make it dark, and the street lamp slowly gets brighter. In the morning it fades out again. You choose the number at which the evening begins.',
  6: 'Mood lamp. Inside the egg are three small lights: red, green and blue. The knob chooses the colour, and the program mixes two lights at a time. Make the room dark to see it better.',
  7: 'Tooth-brushing timer. One green lamp says that the ring is ready. Press the button, and one lamp after the other goes on. When all twelve shine, the time is over, and the colours run round the ring.',
  8: 'Siren. Switch the fire truck on, and two tones change again and again. With every tone, the other blue lamp shines. You can change the two tones and their length.',
  9: 'Small piano. The five keys are pieces of kitchen foil. The board feels when your finger touches one, and plays the tone that belongs to it. Can you play the beginning of the Ode to Joy?',
  10: 'Parking helper. A sensor on the wall sends a sound that nobody can hear, and waits for the echo. From this time, the board works out the distance. Green means come closer, yellow means slowly, and red means stop.',
  11: 'Barrier. Send a car, and a sensor sees it with light that nobody can see. A small motor lifts the barrier slowly, one degree after the other. When the car is gone, the barrier waits two seconds and closes again.',
  12: 'Drive a wheel. A pin is too weak for a motor, so a motor driver takes the current from a battery. Turn the knob to the right, and the wheel turns forward. Turn it to the left, and it turns backward. In the middle it rests.',
  13: 'Water a plant. A sensor in the soil tells the board how dry it is. When it is too dry, a small pump gives water for a short time. Then the program waits, because water needs time to sink in.',
  14: 'Weather display. A sensor measures the temperature and the moisture of the air. Every two seconds the program paints a new picture on the small screen. Pull the thermometer up, and watch the numbers follow.',
  15: 'Fan for hot days. Let the sun shine into the room. Above thirty degrees the fan starts, and it runs until the room has only twenty-seven degrees. This gap keeps the fan from starting and stopping all the time.',
  16: 'Burglar alarm. A sensor feels when somebody moves in the room. Press the button, and you have five seconds to leave. When the lamp stays on, the alarm is watching. Let the burglar in, and the siren starts. Press the button again, and it is quiet.',
  17: 'Lamp on your web page. The board opens a small Wi-Fi of its own and answers like a web site. Connect the phone, open the address, and press the link. The board runs the function that belongs to it, and the lamp shines.',
  18: 'Data on a dashboard. Every three seconds the board sends the temperature as a short message, and the dashboard draws a line from it. It works the other way too. Press lamp on, and a message travels back to the board.',
  19: 'Sleep and save battery. The board works for two seconds and then sleeps for five. Nearly the whole chip is switched off. One number lies in a special part of the memory, so it is not lost. Below you can work out how long a battery lasts.',
  20: 'Smart home. Now everything works together. A guest comes, the door opens, and in the evening the lamp shines too. When it is hot, the fan starts. Press the button when you leave, and the same motion sensor becomes a burglar alarm.',
};
// everything that is recorded for this page, in the order of the course
export const texts = () => Object.values(SAY);
