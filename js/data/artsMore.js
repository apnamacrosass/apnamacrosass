// More about each martial art: its name in its own script, colour, what it suits (keys of GOALS), contact level, what you need.
export const GOALS = [['', 'All 12', 'सभी 12'], ['defence', '🛡 Self-defence', '🛡 आत्मरक्षा'], ['fit', '💪 Get fit', '💪 फ़िटनेस'], ['small', '⚖️ Against a bigger person', '⚖️ बड़े व्यक्ति के सामने'], ['kids', '🧒 Good for children', '🧒 बच्चों के लिए'], ['home', '🏠 Start at home', '🏠 घर से शुरू'], ['india', '🇮🇳 Indian arts', '🇮🇳 भारतीय कलाएँ']];
export const CONTACT = { 1: ['Light contact', 'हल्का संपर्क'], 2: ['Medium contact', 'मध्यम संपर्क'], 3: ['Hard contact', 'ज़्यादा संपर्क'] };
export const MORE = {
  karate: ['空手', '#dc2626', 'kids home fit', 1, 'Loose clothes. A white suit (gi) later.', 'ढीले कपड़े। सफ़ेद सूट (गी) बाद में।'],
  judo: ['柔道', '#2563eb', 'small kids defence', 2, 'A strong suit (judogi) and a mat hall.', 'मज़बूत सूट (जूडोगी) और गद्दे वाला हॉल।'],
  boxing: ['BOX', '#b45309', 'fit home defence', 3, 'Hand wraps, gloves, a mouthguard.', 'हाथ की पट्टी, दस्ताने, माउथगार्ड।'],
  muaythai: ['มวยไทย', '#be123c', 'fit defence', 3, 'Shorts, gloves, shin guards.', 'शॉर्ट्स, दस्ताने, पिंडली गार्ड।'],
  taekwondo: ['태권도', '#0e7490', 'kids fit home', 2, 'Loose clothes, then guards for partner work.', 'ढीले कपड़े, फिर साथी के लिए गार्ड।'],
  bjj: ['BJJ', '#6d28d9', 'small defence', 2, 'A suit (gi) or sports clothes without zips.', 'सूट (गी) या बिना ज़िप के खेल के कपड़े।'],
  kravmaga: ['קרב מגע', '#475569', 'defence small', 2, 'Sports clothes and shoes. Gloves later.', 'खेल के कपड़े और जूते। दस्ताने बाद में।'],
  aikido: ['合気道', '#0f766e', 'small', 1, 'Loose clothes and a mat hall.', 'ढीले कपड़े और गद्दे वाला हॉल।'],
  kungfu: ['功夫', '#c2410c', 'fit home kids', 1, 'Loose clothes and flat shoes.', 'ढीले कपड़े और सपाट जूते।'],
  kalari: ['കളരി', '#15803d', 'india fit', 1, 'Light clothes, bare feet, an earth or mat floor.', 'हल्के कपड़े, नंगे पैर, मिट्टी या गद्दे की ज़मीन।'],
  silambam: ['சிலம்பம்', '#a16207', 'india home fit', 1, 'A light stick and open space.', 'हल्की लाठी और खुली जगह।'],
  kushti: ['कुश्ती', '#9a3412', 'india fit small', 3, 'A langot or a wrestling suit, mud or a mat.', 'लंगोट या कुश्ती सूट, मिट्टी या गद्दा।'],
};
export const EN = { bad: 'Common mistake: ', drill: 'Practise: ', learned: '✓ Learned', mark: 'Mark as learned', read: '🔊 Read aloud', coach: '▶ Practise one step at a time', five: 'Your first five lessons', plan: '4-week plan', planp: 'Three days a week, 15 minutes a day. Press a day when it is done.', good: 'A good first class: ', need: 'What you need: ', find: 'Find a class near you ↗', all: '← All martial arts', week: 'Week', day: 'Day', of: 'learned', step: 'Step', next: 'Next →', back: '← Back', close: 'Close', auto: 'Go on by itself: every 30 seconds', done: 'Done. Drink water.', open: 'Open →', w: ['Lessons 1 and 2, slowly', 'Lessons 1 to 3, ten on each side', 'Lessons 1 to 4, in rounds of 30 seconds', 'All five joined together, with a friend or a teacher'] };
