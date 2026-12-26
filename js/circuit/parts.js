// The catalogue: names, pins and values of all parts, and of which simple elements the solver builds each of them.
// Only data and arithmetic: no drawing and no page code, so that it also runs in tests without a browser.
import { showValue } from './solver.js';

export const GROUPS = ['Power', 'Basic parts', 'Switches', 'Diodes and lights', 'Transistors and chips', 'Motion and sound', 'Sensors', 'Arduino and displays', 'Meters'];

// Kinds of values: a number with a unit, a choice from a list, a slider that can be moved while the circuit runs
const num = (k, name, unit, at, min, max, ...quick) => ({ k, name, unit, at, min, max, quick });
const pick = (k, name, at, ...of) => ({ k, name, at, of });
const live = (k, name, unit, at, min, max, more) => ({ k, name, unit, at, min, max, live: true, ...more });

// Pins: [name, x, y, way out (0 right, 1 down, 2 left, 3 up), plain name] in grid steps from the middle of the part
const two = (a, b, m = 'a', n = 'b') => [[m, -3, 0, 2, a], [n, 3, 0, 0, b]], upright = [['+', 0, -3, 3, 'plus'], ['-', 0, 3, 1, 'minus']];
const row = (names, x, y, way, step = 1) => names.map((n, i) => way % 2 ? [n[0], x + i * step, y, way, n[1]] : [n[0], x, y + i * step, way, n[1]]);
const SLIM = [-2, -1, 2, 1], TALL = [-1, -2, 1, 2];

const LED_COLOURS = [['red', 'Red'], ['orange', 'Orange'], ['yellow', 'Yellow'], ['green', 'Green'], ['blue', 'Blue'], ['white', 'White']];
const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2, 10];
export const nextResistor = ohm => { const p = 10 ** Math.floor(Math.log10(Math.max(ohm, 1)) + 1e-9); return Math.round(p * E12.find(e => e * p >= ohm * 0.999) * 100) / 100; };

// ---- What parts do from step to step. q gives voltages and currents of the part, q.s is its memory ----------------
// Something warms up: x = 1 is the most it bears for ever. Returns true when it has become too hot.
const warm = (s, x, h, seconds) => { s.heat = (s.heat ?? 0) + (x - (s.heat ?? 0)) * (1 - Math.exp(-h / seconds)); return s.heat > 1; };
const fade = (s, k, to, real, seconds = 0.04) => { s[k] = (s[k] ?? 0) + (to - (s[k] ?? 0)) * (1 - Math.exp(-real / seconds)); };

// All kinds of LEDs: keys = the elements inside. An ordinary small LED bears 20 mA for ever and 50 mA only for a moment.
const shining = keys => ({
  tick(p, q, h) {
    for (const key of keys) {
      const s = q.s[key] ??= { low: 0, high: 0 }, i = q.i(key), u = q.u(key); s.low = Math.min(s.low, u); s.high = Math.max(s.high, i); if (s.burnt || !warm(s, (i / 0.05) ** 2, h, 0.25)) continue;
      s.burnt = true; s.glow = 0; const r = nextResistor(Math.max(1, q.supply() - 2) / 0.015);
      q.say('bad', `${q.name}${keys.length > 1 ? ` (${key})` : ''} burnt out: ${showValue(i, 'A')} went through it. A small LED bears about 20 mA. Put a resistor of ${showValue(r, 'Ω')} in its way, then press Start again.`); q.rebuild();
    }
  },
  see(p, q, real) { for (const key of keys) { const s = q.s[key]; if (s) fade(s, 'glow', s.burnt || q.I(key) < 2e-5 ? 0 : Math.min(1.15, (q.I(key) / 0.02) ** 0.45), real); } },
});
const lamps = (p, a, q, key, plus, minus, colour) => { if (q?.s[key]?.burnt) a('R', [plus, minus], { ohm: 1e9 }, key); else a('LED', [plus, minus], { colour }, key); };
const BAR = Array.from({ length: 10 }, (_, i) => String(i + 1)), SEGMENTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];

// A battery that is joined plus to minus gives a huge current. Filling a capacitor does so only for a moment.
const source = (most, text) => ({ tick(p, q, h) { if (warm(q.s, Math.abs(q.i('v')) / most, h, 0.02)) q.fail(text ?? `Short circuit: ${q.name} gives ${showValue(Math.abs(q.i('v')), 'A')}. The current runs from plus to minus and almost nothing limits it. Put a resistor or a bulb in between.`); } });

const need = (q, plus, minus, volt) => q.V(plus) - q.V(minus) >= volt;

const P = {
  // ---- Power ----
  bat: { swap: true, name: 'Battery', ref: 'BAT', group: 0, find: 'cell volt power dc 9v 1.5v', pins: upright, box: TALL, vals: [num('volt', 'Voltage', 'V', 9, 0.1, 100, 1.5, 3, 5, 9, 12), num('inner', 'Resistance inside', 'Ω', 0.1, 0.01, 1000)], main: 'volt',
    line: 'Pushes the current. It leaves at plus, runs through the circuit and comes back at minus.', hi: 'Current ko dhakka deti hai. Current plus se nikalkar minus par wapas aata hai.',
    net: (p, a) => a('V', ['+', '-'], { volt: p.v.volt, ohm: p.v.inner }, 'v'), ...source(20) },
  src: { name: 'Voltage source', ref: 'V', group: 0, find: 'lab supply power dc adjustable', pins: upright, box: [-2, -2, 2, 2], vals: [live('volt', 'Voltage', 'V', 5, 0, 30, { step: 0.1 })], main: 'volt',
    line: 'A power supply with a knob: you choose the voltage, also while it runs.', hi: 'Aisi supply jiska voltage aap ghuma kar badal sakte ho, chalte hue bhi.',
    net: (p, a) => a('V', ['+', '-'], { volt: p.v.volt, ohm: 0.02 }, 'v'), ...source(20) },
  gen: { name: 'Wave generator', ref: 'G', group: 0, find: 'ac sine square triangle signal function frequency', pins: [['+', 0, -3, 3, 'signal'], ['-', 0, 3, 1, 'ground side']], box: [-2, -2, 2, 2],
    vals: [pick('wave', 'Shape', 'sine', ['sine', 'Sine'], ['square', 'Square'], ['triangle', 'Triangle']), num('amp', 'Height (peak)', 'V', 5, 0.001, 400), num('hz', 'Waves per second', 'Hz', 50, 0.01, 1e6, 1, 50, 440, 1000), num('offset', 'Shift up or down', 'V', 0, -100, 100), live('duty', 'Part of the time high (square only)', '%', 50, 1, 99)], main: 'hz',
    line: 'Makes a voltage that swings up and down again and again, like the mains, only weaker.', hi: 'Voltage ko baar-baar upar-neeche karta hai, jaise ghar ki AC, par kam voltage par.',
    net: (p, a) => a('V', ['+', '-'], { wave: p.v.wave, amp: p.v.amp, hz: p.v.hz, offset: p.v.offset, duty: p.v.duty / 100, ohm: 1 }, 'v'), ...source(20) },
  gnd: { name: 'Ground', ref: 'GND', group: 0, find: '0v earth minus zero reference', pins: [['g', 0, 0, 3, '0 V']], box: [-1, 1, 1, 1], vals: [], plain: true,
    line: 'The point that counts as 0 volts. All ground signs are joined, as if by a wire.', hi: 'Yeh 0 volt wala point hai. Saare ground sign aapas mein jude hote hain.', net: () => {} },

  // ---- Basic parts ----
  res: { name: 'Resistor', ref: 'R', group: 1, find: 'resistance ohm limit', pins: two('left', 'right'), box: SLIM, vals: [num('ohm', 'Resistance', 'Ω', 1000, 0.01, 1e9, 220, 470, 1000, 10000, 100000), pick('watt', 'Bears', 0.25, [0.25, '0.25 W, the usual size'], [2, '2 W'], [10, '10 W'])], main: 'ohm',
    line: 'Holds the current back. More ohms, less current.', hi: 'Current ko rokta hai. Jitna zyada ohm, utna kam current.', net: (p, a) => a('R', ['a', 'b'], { ohm: p.v.ohm }, 'r'),
    tick(p, q, h) { const w = q.i('r') ** 2 * p.v.ohm; if (warm(q.s, w / (p.v.watt * 1.2), h, 0.5) && !q.s.told) { q.s.told = true; q.say('warn', `${q.name} gets too hot: ${showValue(w, 'W')} of heat, but it bears only ${p.v.watt} W. Use more ohms or a bigger resistor.`); } } },
  pot: { name: 'Potentiometer', ref: 'POT', group: 1, find: 'knob variable resistor volume dimmer', pins: [...two('one end', 'other end'), ['w', 0, 3, 1, 'slider in the middle']], box: SLIM, vals: [num('ohm', 'Resistance', 'Ω', 10000, 10, 1e8), live('pos', 'Knob', '%', 50, 0, 100)], main: 'ohm', mirror: true,
    line: 'A resistor with a knob. The middle pin taps the voltage somewhere between the two ends.', hi: 'Ghumane wala resistor. Beech ka pin dono siron ke beech ka voltage deta hai.',
    net: (p, a) => { const r = p.v.ohm, k = p.v.pos / 100; a('R', ['a', 'w'], { ohm: Math.max(1, r * k) }, 'l'); a('R', ['w', 'b'], { ohm: Math.max(1, r * (1 - k)) }, 'r'); } },
  cap: { name: 'Capacitor', ref: 'C', group: 1, find: 'condenser farad charge store electrolytic', pins: two('plus', 'minus'), box: SLIM, vals: [num('farad', 'Capacity', 'F', 1e-5, 1e-12, 10, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3), pick('kind', 'Kind', 'any', ['any', 'Can stand both ways'], ['polar', 'With plus and minus']), num('v0', 'Voltage at the start', 'V', 0, -100, 100)], main: 'farad',
    line: 'Stores charge like a very small battery. It fills up and empties through resistors.', hi: 'Chhoti battery ki tarah charge jama karta hai, phir khaali ho jaata hai.', net: (p, a) => a('C', ['a', 'b'], { farad: p.v.farad, v0: p.v.v0, ohm: p.v.farad >= 1e-6 ? 0.05 : 0 }, 'c'),
    tick(p, q, h) { if (p.v.kind === 'polar' && !q.s.told && warm(q.s, -q.u('c'), h, 0.2)) { q.s.told = true; q.say('bad', `${q.name} is the wrong way round: its minus side has the higher voltage. A real one gets hot and can burst. Press “Swap the two ends”.`); } } },
  ind: { name: 'Coil', ref: 'L', group: 1, find: 'inductor henry choke magnet', pins: two('left', 'right'), box: SLIM, vals: [num('henry', 'Inductance', 'H', 0.01, 1e-9, 1000), num('ohm', 'Resistance of the wire', 'Ω', 1, 0.001, 1e6)], main: 'henry',
    line: 'Current through a coil cannot start or stop at once. It pushes back when the current changes.', hi: 'Coil mein current ek dam shuru ya band nahi ho sakta.', net: (p, a) => { a('L', ['a', 'b'], { henry: p.v.henry, ohm: p.v.ohm }, 'l'); a('R', ['a', 'b'], { ohm: 1e5 }, 'air'); } },

  // ---- Switches ----
  sw: { name: 'Switch', ref: 'S', group: 2, find: 'on off toggle', pins: two('left', 'right'), box: SLIM, vals: [pick('on', 'Position', false, [false, 'Open: no current'], [true, 'Closed: current can flow'])], press: 'toggle', plain: true,
    line: 'Closes or opens the way for the current. Tap it to move it.', hi: 'Current ka raasta kholta ya band karta hai. Tap karke badlo.', net: (p, a) => a('SW', ['a', 'b'], { closed: !!p.v.on }, 's') },
  btn: { name: 'Push button', ref: 'B', group: 2, find: 'press key tact switch', pins: two('left', 'right'), box: SLIM, vals: [], press: 'hold', plain: true,
    line: 'Lets the current through only while you hold it down.', hi: 'Current sirf tab tak jaata hai jab tak aap daba kar rakho.', net: (p, a, q) => a('SW', ['a', 'b'], { closed: !!q?.s.down }, 's') },
  rel: { name: 'Relay', ref: 'K', group: 2, find: 'coil contact switch electromagnet', pins: [['c1', -2, -4, 3, 'coil'], ['c2', -2, 4, 1, 'coil'], ['com', 2, 4, 1, 'common contact'], ['nc', 1, -4, 3, 'closed at rest'], ['no', 3, -4, 3, 'closed when pulled']], box: [-3, -3, 4, 3], vals: [pick('volt', 'Coil for', 5, [5, '5 V'], [6, '6 V'], [9, '9 V'], [12, '12 V'], [24, '24 V'])], main: 'volt', unit: 'V', mirror: true,
    line: 'A small current through the coil pulls a contact. So a weak circuit can switch a strong one.', hi: 'Coil mein thoda current, aur contact khich jaata hai. Kamzor circuit se bada load chalao.',
    net: (p, a, q) => { a('L', ['c1', 'c2'], { henry: 0.08, ohm: p.v.volt ** 2 / 0.36 }, 'l'); a('R', ['c1', 'c2'], { ohm: 4700 }, 'air'); a('SW', ['com', 'nc'], { closed: !q?.s.on }, 'nc'); a('SW', ['com', 'no'], { closed: !!q?.s.on }, 'no'); },
    tick(p, q) { const part = Math.abs(q.i('l')) * p.v.volt / 0.36, on = q.s.on ? part > 0.25 : part > 0.7; if (on !== !!q.s.on) { q.s.on = on; q.set('nc', { closed: !on }); q.set('no', { closed: on }); } } },

  // ---- Diodes and lights ----
  dio: { name: 'Diode', ref: 'D', group: 3, find: 'rectifier one way schottky 1n4007', pins: two('anode', 'cathode'), box: SLIM, vals: [pick('kind', 'Kind', 'si', ['si', 'Silicon, needs about 0.7 V'], ['sk', 'Schottky, needs about 0.3 V'])], swap: true, plain: true,
    line: 'Lets the current through in one direction only, the way the arrow points.', hi: 'Current ko sirf ek taraf jaane deta hai, teer ki disha mein.', net: (p, a) => a('D', ['a', 'b'], p.v.kind === 'sk' ? { is: 3e-6, nf: 1.05, rs: 0.05 } : {}, 'd') },
  zen: { name: 'Zener diode', ref: 'Z', group: 3, find: 'voltage reference breakdown', pins: two('anode', 'cathode'), box: SLIM, vals: [num('bv', 'Zener voltage', 'V', 5.1, 2, 100)], main: 'bv', swap: true,
    line: 'Holds a fixed voltage when it is connected the other way round, with a resistor in front.', hi: 'Ulta lagane par ek fixed voltage par tika rehta hai. Aage resistor zaroori hai.', net: (p, a) => a('D', ['a', 'b'], { bv: p.v.bv }, 'd') },
  led: { name: 'LED', ref: 'LED', group: 3, find: 'light diode lamp red green blue batti', pins: two('plus, long leg', 'minus, short leg'), box: SLIM, vals: [pick('colour', 'Colour', 'red', ...LED_COLOURS)], swap: true, plain: true,
    line: 'A light that needs little current, about 10 to 20 mA. Always with a resistor, plus on the long leg.', hi: 'Kam current wali light, 10 se 20 mA. Hamesha resistor ke saath, lambi taang plus par.', net: (p, a, q) => lamps(p, a, q, 'd', 'a', 'b', p.v.colour), ...shining(['d']) },
  rgb: { name: 'RGB LED', ref: 'RGB', group: 3, find: 'colour light red green blue three', pins: [['r', -4, -2, 2, 'red'], ['g', -4, 0, 2, 'green'], ['b', -4, 2, 2, 'blue'], ['c', 4, 0, 0, 'common']], box: [-3, -3, 3, 3], vals: [pick('kind', 'Common pin', 'cc', ['cc', 'is minus (common cathode)'], ['ca', 'is plus (common anode)'])], mirror: true, plain: true,
    line: 'Three LEDs in one: mix red, green and blue. Each colour needs its own resistor.', hi: 'Ek mein teen LED: laal, hara, neela milao. Har rang ko apna resistor chahiye.',
    net: (p, a, q) => { for (const [k, colour] of [['r', 'red'], ['g', 'pure green'], ['b', 'blue']]) if (p.v.kind === 'ca') lamps(p, a, q, k, 'c', k, colour); else lamps(p, a, q, k, k, 'c', colour); }, ...shining(['r', 'g', 'b']) },
  bar: { rigid: true, name: 'LED bar', ref: 'LB', group: 3, find: 'ten leds level meter graph', pins: [...row(BAR.map(n => [`a${n}`, `plus ${n}`]), -5, -3, 3), ...row(BAR.map(n => [`k${n}`, `minus ${n}`]), -5, 3, 1)], box: [-6, -2, 5, 2], vals: [pick('colour', 'Colour', 'green', ...LED_COLOURS)], plain: true,
    line: 'Ten LEDs in a row, for example to show a level. Plus pins above, minus pins below.', hi: 'Das LED ek line mein, level dikhane ke liye. Upar plus, neeche minus.', net: (p, a, q) => { for (const n of BAR) lamps(p, a, q, n, `a${n}`, `k${n}`, p.v.colour); }, ...shining(BAR) },
  seg: { rigid: true, name: 'Seven-segment display', ref: 'DIS', group: 3, find: 'digit number display 7', pins: [...row([['g', 'g'], ['f', 'f'], ['c1', 'common'], ['a', 'a'], ['b', 'b']], -2, -6, 3), ...row([['e', 'e'], ['d', 'd'], ['c2', 'common'], ['c', 'c'], ['dp', 'point']], -2, 6, 1)], box: [-4, -5, 4, 5], vals: [pick('kind', 'Common pin', 'cc', ['cc', 'is minus (common cathode)'], ['ca', 'is plus (common anode)']), pick('colour', 'Colour', 'red', ...LED_COLOURS)], plain: true,
    line: 'Seven small lights that form a digit. The pins a to g belong to the seven strokes.', hi: 'Saat lights milkar ek number banati hain. Pin a se g ek-ek line ke liye.',
    net: (p, a, q) => { a('R', ['c1', 'c2'], { ohm: 0.01 }, 'com'); for (const n of SEGMENTS) if (p.v.kind === 'ca') lamps(p, a, q, n, 'c1', n, p.v.colour); else lamps(p, a, q, n, n, 'c1', p.v.colour); }, ...shining(SEGMENTS) },
  lamp: { name: 'Bulb', ref: 'LA', group: 3, find: 'lamp light filament bulb batti', pins: two('left', 'right'), box: [-2, -2, 2, 2], vals: [num('volt', 'Made for', 'V', 6, 0.5, 400), num('watt', 'Power', 'W', 3, 0.01, 1000)], main: 'volt',
    line: 'Glows when enough current heats its wire. Too much voltage burns it out.', hi: 'Current se taar garam hokar chamakta hai. Zyada voltage se fuse ho jaata hai.', net: (p, a, q) => a('R', ['a', 'b'], { ohm: q?.s.burnt ? 1e9 : p.v.volt ** 2 / p.v.watt }, 'r'),
    tick(p, q, h) { const u = Math.abs(q.u('r')); if (!q.s.burnt && warm(q.s, (u / p.v.volt) ** 2 / 2.2, h, 0.3)) { q.s.burnt = true; q.say('bad', `${q.name} burnt out: it is made for ${showValue(p.v.volt, 'V')} and got ${showValue(u, 'V')}. Use a lower voltage or a bulb for a higher one, then press Start again.`); q.rebuild(); } },
    see(p, q, real) { fade(q.s, 'glow', q.s.burnt ? 0 : Math.min(1.25, Math.abs(q.U('r')) / p.v.volt) ** 2.2, real, 0.09); } },

  // ---- Transistors and chips ----
  npn: { name: 'NPN transistor', ref: 'Q', group: 4, find: 'bjt bipolar amplifier switch bc547 2n2222', pins: [['b', -3, 0, 2, 'base'], ['c', 1, -3, 3, 'collector'], ['e', 1, 3, 1, 'emitter']], box: [-2, -2, 2, 2], vals: [num('beta', 'Current gain', '', 200, 1, 2000), num('amax', 'Bears', 'A', 0.6, 0.01, 100)], mirror: true, plain: true,
    line: 'A small current into the base lets a big current run from collector to emitter.', hi: 'Base mein thoda current do, to collector se emitter tak bada current chalta hai.', net: (p, a) => a('NPN', ['c', 'b', 'e'], { beta: p.v.beta }, 'q'), tick: overload },
  pnp: { name: 'PNP transistor', ref: 'Q', group: 4, find: 'bjt bipolar high side bc557', pins: [['b', -3, 0, 2, 'base'], ['e', 1, -3, 3, 'emitter'], ['c', 1, 3, 1, 'collector']], box: [-2, -2, 2, 2], vals: [num('beta', 'Current gain', '', 200, 1, 2000), num('amax', 'Bears', 'A', 0.6, 0.01, 100)], mirror: true, plain: true,
    line: 'Like the NPN, but it switches on when its base is pulled down towards 0 V.', hi: 'NPN jaisa, par base ko 0 V ki taraf kheenchne par on hota hai.', net: (p, a) => a('PNP', ['c', 'b', 'e'], { beta: p.v.beta }, 'q'), tick: overload },
  mos: { name: 'MOSFET', ref: 'Q', group: 4, find: 'nmos fet n-channel gate power switch', pins: [['g', -3, 0, 2, 'gate'], ['d', 1, -3, 3, 'drain'], ['s', 1, 3, 1, 'source']], box: [-2, -2, 2, 2], vals: [num('vt', 'Opens from', 'V', 2, 0.3, 10), num('amax', 'Bears', 'A', 5, 0.01, 200)], mirror: true, plain: true,
    line: 'A switch without moving parts. Voltage at the gate opens the way from drain to source.', hi: 'Bina hilne wala switch. Gate par voltage do to drain se source tak raasta khulta hai.', net: (p, a) => a('NMOS', ['d', 'g', 's'], { vt: p.v.vt, k: 2 }, 'q'), tick: overload },
  opa: { name: 'Op-amp', ref: 'U', group: 4, find: 'operational amplifier comparator lm358', pins: [['m', -4, -2, 2, 'minus input'], ['p', -4, 2, 2, 'plus input'], ['o', 4, 0, 0, 'output'], ['v+', 0, -4, 3, 'supply plus'], ['v-', 0, 4, 1, 'supply minus']], box: [-3, -3, 3, 3], vals: [], mirror: true, plain: true,
    line: 'Makes the difference between its two inputs very big. With two resistors it becomes an exact amplifier.', hi: 'Do input ke farak ko bahut bada karta hai. Do resistor ke saath sahi amplifier banta hai.',
    net: (p, a, q) => { a('OPAMP', ['p', 'm', 'o'], { hi: q?.s.hi ?? 0, lo: q?.s.lo ?? 0 }, 'x'); a('R', ['v+', 'v-'], { ohm: 12000 }, 'own'); if (q?.wired('v+')) a('I', ['v+', 0], { ampere: 0 }, 'from'); if (q?.wired('v-')) a('I', [0, 'v-'], { ampere: 0 }, 'to'); },
    tick(p, q) { let hi = q.v('v+'), lo = q.v('v-'); if (hi - lo < 1.5) hi = lo; if (Math.abs(hi - (q.s.hi ?? 0)) + Math.abs(lo - (q.s.lo ?? 0)) > 0.01) { q.s.hi = hi; q.s.lo = lo; q.set('x', { hi, lo }); } },
    // what the output gives comes out of the supply pins; the solver takes it from ground, so that is moved over here
    see(p, q) { const i = q.I('x', 2); if (q.wired('v+')) q.set('from', { ampere: Math.max(0, -i) }); if (q.wired('v-')) q.set('to', { ampere: Math.max(0, i) }); } },
  reg: { name: 'Voltage regulator', ref: 'U', group: 4, find: '7805 5v stabilise ldo', pins: [['i', -4, 0, 2, 'input'], ['g', 0, 3, 1, 'ground'], ['o', 4, 0, 0, 'output']], box: [-3, -2, 3, 2], vals: [pick('volt', 'Output', 5, [3.3, '3.3 V'], [5, '5 V'], [9, '9 V'], [12, '12 V'])], main: 'volt', unit: 'V',
    line: 'Makes a steady voltage out of a higher one. The input needs about 2 V more.', hi: 'Zyada voltage se pakka 5 V banata hai. Input ko lagbhag 2 V zyada chahiye.', net: (p, a) => a('REG', ['i', 'g', 'o'], { volt: p.v.volt }, 'x') },
  t555: { name: '555 timer', ref: 'U', group: 4, find: 'ne555 oscillator blinker clock pulse', pins: [['vcc', -1, -5, 3, 'plus supply, pin 8'], ['rst', 1, -5, 3, 'reset, pin 4'], ['dis', -5, -2, 2, 'discharge, pin 7'], ['thr', -5, 0, 2, 'threshold, pin 6'], ['trg', -5, 2, 2, 'trigger, pin 2'], ['out', 5, 0, 0, 'output, pin 3'], ['ctl', 5, 2, 0, 'control, pin 5'], ['gnd', 0, 5, 1, 'ground, pin 1']], box: [-4, -4, 4, 4], vals: [], plain: true,
    line: 'Watches the voltage of a capacitor and switches its output: high below one third, low above two thirds.', hi: 'Capacitor ka voltage dekhta hai: ek tihai se neeche output on, do tihai se upar off.',
    net(p, a, q) { const on = !!q?.s.on; a('R', ['vcc', 'ctl'], { ohm: 5000 }, '1'); a('R', ['ctl', '~m'], { ohm: 5000 }, '2'); a('R', ['~m', 'gnd'], { ohm: 5000 }, '3'); a('R', ['vcc', 'gnd'], { ohm: 3000 }, 'own'); a('R', ['vcc', 'out'], { ohm: on ? 25 : 1e12 }, 'up'); a('R', ['out', 'gnd'], { ohm: on ? 1e12 : 12 }, 'low'); a('R', ['dis', 'gnd'], { ohm: on ? 1e12 : 12 }, 'dis'); for (const n of ['thr', 'trg', 'rst']) a('R', [n, 'gnd'], { ohm: 1e9 }, n); },
    tick(p, q, h) {
      const s = q.s, g = q.v('gnd'), hi = q.v('ctl') - g, lo = hi / 2, thr = q.v('thr') - g, trg = q.v('trg') - g, was = !!s.on; let on = was;
      if (hi < 1.2 || (q.wired('rst') && q.v('rst') - g < 0.7)) on = false; else if (trg < lo) on = true; else if (thr > hi) on = false;
      if (on !== was) { s.on = on; const open = 1e12; q.set('up', { ohm: on ? 25 : open }); q.set('low', { ohm: on ? open : 12 }); q.set('dis', { ohm: on ? open : 12 }); s.grow = 1e-6; }
      // the next step ends about where the capacitor reaches the next threshold, so that the beat is exact at any speed
      const up = (thr - (s.thr ?? thr)) / h, down = ((s.trg ?? trg) - trg) / h, wait = on ? (up > 0 ? (hi - thr) / up : Infinity) : down > 0 ? (trg - lo) / down : Infinity;
      s.thr = thr; s.trg = trg; s.grow = Math.min(1, (s.grow ?? 1e-6) * 4); s.next = Math.min(s.grow, Math.max(1e-7, wait * 1.02));
    } },

  // ---- Motion and sound ----
  mot: { name: 'Motor', ref: 'M', group: 5, find: 'dc fan turn pankha', pins: two('plus', 'minus'), box: [-2, -2, 2, 2], vals: [num('volt', 'Made for', 'V', 6, 1, 48), live('load', 'How hard it is braked', '%', 0, 0, 100)], main: 'volt', swap: true,
    line: 'Turns when current flows. Swap plus and minus and it turns the other way.', hi: 'Current se ghoomta hai. Plus-minus badlo to ulta ghoomega.', net: (p, a) => { const ke = p.v.volt / 650; a('MOTOR', ['a', 'b'], { ohm: p.v.volt / 0.8, henry: 0.002, ke, load: p.v.load / 100 * ke * 0.8 }, 'm'); },
    see(p, q, real) { const w = q.sim.c.speed(`${p.id}:m`), most = 9 * Math.PI; q.s.rpm = w * 30 / Math.PI; q.s.angle = ((q.s.angle ?? 0) + Math.max(-most, Math.min(most, w / 650 * most * 0.8)) * real) % (2 * Math.PI); } },
  buz: { name: 'Buzzer', ref: 'BZ', group: 5, find: 'sound beep speaker piezo tone awaaz', pins: two('plus', 'minus', '+', '-'), box: [-2, -2, 2, 2], vals: [pick('kind', 'Kind', 'self', ['self', 'Beeps by itself'], ['tone', 'Needs a tone, as from tone()'])], swap: true, plain: true,
    line: 'Makes a sound. One kind beeps as soon as it has voltage, the other repeats the tone you send.', hi: 'Awaaz karta hai. Ek kism voltage milte hi bajti hai, doosri ko tone bhejni padti hai.', net: (p, a) => a('R', ['+', '-'], { ohm: p.v.kind === 'self' ? 200 : 1000 }, 'r'),
    // the pitch is counted from the voltage itself: every time it rises through its middle
    tick(p, q, h) {
      const s = q.s, u = q.u('r'), k = 1 - Math.exp(-h / 0.02), was = s.u ?? u; s.u = u; s.mid = (s.mid ?? u) + (u - (s.mid ?? u)) * k; s.swing = (s.swing ?? 0) + (Math.abs(u - s.mid) - (s.swing ?? 0)) * k; const edge = s.mid + s.swing * 0.4, up = u > edge ? true : u < s.mid - s.swing * 0.4 ? false : s.up;
      if (up && !s.up) { const jump = u - was, t = q.sim.time - h * (jump > s.swing * 1.4 ? 1 : Math.max(0, Math.min(1, (u - edge) / (jump || 1)))), gap = t - (s.last ?? -9); s.last = t; s.gap = Math.abs(gap - (s.gap ?? 0)) < gap * 0.2 ? s.gap * 0.8 + gap * 0.2 : gap; } s.up = up;
    },
    see(p, q) { const s = q.s, u = q.U('r'), late = q.sim.time - (s.last ?? -9) > Math.max(0.012, 2.5 * (s.gap ?? 0)); s.sound = p.v.kind === 'self' ? (u > 1.8 ? { hz: 2300, loud: Math.min(1, u / 5) } : null) : !late && s.swing > 0.2 && s.gap > 5e-5 && s.gap < 0.05 ? { hz: 1 / s.gap, loud: Math.min(1, s.swing / 2) } : null; } },
  srv: { name: 'Servo', ref: 'SRV', group: 5, find: 'angle motor arm robot sg90', pins: row([['s', 'signal'], ['+', '5 V'], ['-', 'ground']], -6, -2, 2, 2), box: [-5, -4, 5, 4], vals: [], plain: true,
    line: 'A motor that goes to the angle you tell it, from 0 to 180 degrees. Driven by an Arduino.', hi: 'Jo angle bolo, wahan jaakar rukta hai, 0 se 180 degree. Arduino se chalta hai.', net: (p, a) => { a('R', ['s', '-'], { ohm: 1e5 }, 'sig'); a('R', ['+', '-'], { ohm: 500 }, 'own'); },
    see(p, q, real) { const s = q.s, pin = q.uno?.pinAt(q.node('s')), want = pin === undefined ? undefined : q.uno.servo.get(pin); s.power = need(q, '+', '-', 4); s.deg ??= 90; if (want !== undefined && s.power) s.deg += Math.max(-500 * real, Math.min(500 * real, want - s.deg)); } },

  // ---- Sensors ----
  ldr: { name: 'Light sensor', ref: 'LDR', group: 6, find: 'photoresistor dark bright lux roshni', pins: two('left', 'right'), box: SLIM, vals: [live('lux', 'Light', 'lux', 300, 0.1, 10000, { log: true })],
    line: 'A resistor that depends on light: many ohms in the dark, few in the sun.', hi: 'Roshni se badalne wala resistor: andhere mein zyada ohm, dhoop mein kam.', net: (p, a) => a('R', ['a', 'b'], { ohm: ldr(p.v.lux) }, 'r') },
  ntc: { name: 'Thermistor', ref: 'TH', group: 6, find: 'temperature sensor ntc heat garmi', pins: two('left', 'right'), box: SLIM, vals: [live('temp', 'Temperature', '°C', 25, -20, 120), num('ohm', 'Resistance at 25 °C', 'Ω', 10000, 10, 1e7)],
    line: 'A resistor that depends on heat: the warmer, the fewer ohms.', hi: 'Garmi se badalne wala resistor: jitna garam, utne kam ohm.', net: (p, a) => a('R', ['a', 'b'], { ohm: ntc(p.v.temp, p.v.ohm) }, 'r') },

  // ---- Arduino and displays ----
  uno: { rigid: true, name: 'Arduino Uno', ref: 'UNO', group: 7, find: 'microcontroller board computer code program', box: [-14.4, -9, 13, 9], vals: [], plain: true, one: true,
    pins: [...row([['SCL', 'SCL, same as A5'], ['SDA', 'SDA, same as A4'], ['AREF', 'AREF'], ['GND3', 'ground'], ['13', 'pin 13'], ['12', 'pin 12'], ['11', 'pin 11, can dim'], ['10', 'pin 10, can dim'], ['9', 'pin 9, can dim'], ['8', 'pin 8']], -6, -10, 3),
      ...row([['7', 'pin 7'], ['6', 'pin 6, can dim'], ['5', 'pin 5, can dim'], ['4', 'pin 4'], ['3', 'pin 3, can dim'], ['2', 'pin 2'], ['1', 'pin 1, TX'], ['0', 'pin 0, RX']], 5, -10, 3),
      ...row([['RST', 'reset'], ['3V3', '3.3 V'], ['5V', '5 V'], ['GND', 'ground'], ['GND2', 'ground'], ['VIN', 'VIN']], -1, 10, 1), ...row(['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map(n => [n, `${n}, measures voltage`]), 6, 10, 1)],
    line: 'A small computer. Your program switches its pins on and off and measures voltages.', hi: 'Chhota computer. Aapka program pins ko on-off karta hai aur voltage naapta hai.',
    net(p, a, q) {
      const w = n => !q || q.wired(n);
      if (w('5V')) a('V', ['5V', 0], { volt: 5, ohm: 0.05 }, '5V'); if (w('3V3')) a('V', ['3V3', 0], { volt: 3.3, ohm: 0.2 }, '3V3'); if (w('RST')) a('PIN', ['RST'], { mode: 'pullup', volt: 5 }, 'RST'); if (w('VIN')) a('R', ['VIN', 0], { ohm: 1e5 }, 'VIN'); if (w('AREF')) a('R', ['AREF', 0], { ohm: 32000 }, 'AREF');
      for (const [n, wire] of PORTS) if (w(n)) a('PIN', [n], q?.uno?.drive(wire) ?? { mode: 'in' }, n);
    },
    tick(p, q, h) {
      const s = q.s; for (const [n, most, text] of [['5V', 1, 'The USB plug gives only 0.5 A.'], ['3V3', 0.3, 'This pin gives only 0.05 A.']]) if (q.has(n)) { const t = s[n] ??= {}; if (warm(t, Math.abs(q.i(n)) / most, h, 0.02)) q.fail(`Too much current from the ${n === '5V' ? '5 V' : '3.3 V'} pin of the Arduino: ${showValue(Math.abs(q.i(n)), 'A')}. ${text} Look for a wire that joins it with ground.`); }
      for (const [n] of PORTS) if (q.has(n)) { const i = Math.abs(q.i(n)), t = s[n] ??= {}; if (!t.told && warm(t, i / 0.041, h, 0.05)) { t.told = true; q.say('warn', `Pin ${n} of the Arduino carries ${showValue(i, 'A')}. A real pin breaks above 40 mA. Use a bigger resistor, or a transistor for motors and bulbs.`); } }
    },
    see(p, q) { q.s.l = q.uno?.light(13) ?? 0; } },
  lcd: { rigid: true, name: 'LCD 16×2', ref: 'LCD', group: 7, find: 'text display liquidcrystal i2c screen', pins: row([['gnd', 'ground'], ['vcc', '5 V'], ['sda', 'SDA, to A4'], ['scl', 'SCL, to A5']], -14, -3, 2, 2), box: [-13, -6, 13, 6], vals: [], plain: true,
    line: 'Shows two lines of 16 letters. Only four wires, because it speaks I2C (address 0x27).', hi: 'Do line mein 16-16 akshar dikhata hai. Sirf chaar taar, I2C se (address 0x27).', net: supply(250, 4.4), see(p, q) { const a = q.sim.plug.lcd, ok = need(q, 'vcc', 'gnd', 4) && q.uno?.i2c(q) && (a === undefined ? !q.sim.plug.parallel : a === 0x27); q.s.on = need(q, 'vcc', 'gnd', 4); q.s.show = ok ? q.uno.lcd : null; } },
  oled: { rigid: true, name: 'OLED 128×64', ref: 'OLED', group: 7, find: 'graphic display ssd1306 screen i2c', pins: row([['gnd', 'ground'], ['vcc', '5 V or 3.3 V'], ['scl', 'SCL, to A5'], ['sda', 'SDA, to A4']], -3, -7, 3, 2), box: [-6, -6, 6, 6], vals: [], plain: true,
    line: 'A small screen of 128 by 64 glowing dots for drawings and text (I2C, address 0x3C).', hi: '128 x 64 chamakte dots ka chhota screen, drawing aur text ke liye (address 0x3C).', net: supply(250, 3), see(p, q) { q.s.show = need(q, 'vcc', 'gnd', 3) && q.uno?.i2c(q) ? q.uno.oled : null; } },
  mat: { rigid: true, name: 'LED matrix 8×8', ref: 'MAT', group: 7, find: 'max7219 dots display ledcontrol heart', pins: row([['vcc', '5 V'], ['gnd', 'ground'], ['din', 'data'], ['cs', 'select'], ['clk', 'clock']], -8, -4, 2, 2), box: [-7, -7, 7, 7], vals: [], plain: true,
    line: '64 LEDs in a square with a driver chip. Three wires from the Arduino are enough.', hi: '64 LED ek chaukor mein, driver chip ke saath. Arduino se teen taar kaafi hain.', net: (p, a) => { a('R', ['vcc', 'gnd'], { ohm: 100 }, 'own'); for (const n of ['din', 'cs', 'clk']) a('R', [n, 'gnd'], { ohm: 1e5 }, n); },
    see(p, q) { q.s.show = need(q, 'vcc', 'gnd', 4) && q.uno?.matrixAt(q) ? q.uno.matrix[0] : null; } },

  // ---- Meters ----
  vm: { name: 'Voltmeter', ref: 'VM', group: 8, find: 'measure volt multimeter', pins: two('plus', 'minus', '+', '-'), box: [-2, -2, 2, 2], vals: [pick('kind', 'Measures', 'dc', ['dc', 'Steady voltage (DC)'], ['ac', 'Swinging voltage (AC, RMS)'])], plain: true,
    line: 'Shows the voltage between two points. Connect it beside a part, not in the way of the current.', hi: 'Do point ke beech ka voltage dikhata hai. Part ke saath parallel lagao.', net: (p, a) => a('R', ['+', '-'], { ohm: 1e7 }, 'r'), tick: average, see: reading },
  am: { name: 'Ammeter', ref: 'AM', group: 8, find: 'measure current ampere multimeter', pins: two('in', 'out', '+', '-'), box: [-2, -2, 2, 2], vals: [pick('kind', 'Measures', 'dc', ['dc', 'Steady current (DC)'], ['ac', 'Swinging current (AC, RMS)'])], plain: true,
    line: 'Shows the current that runs through it. Put it into the wire, never straight across a battery.', hi: 'Jo current iske andar se jaata hai woh dikhata hai. Series mein lagao, battery par seedha nahi.', net: (p, a) => a('R', ['+', '-'], { ohm: 0.01 }, 'r'), tick: average, see: reading },
  osc: { rigid: true, name: 'Oscilloscope', ref: 'OSC', group: 8, find: 'scope wave signal channel measure', pins: [['1', -4, 5, 1, 'channel 1'], ['2', 0, 5, 1, 'channel 2'], ['g', 4, 5, 1, 'ground clip']], box: [-7, -4, 7, 4], vals: [pick('time', 'Time per square', 0.005, [1e-6, '1 µs'], [1e-5, '10 µs'], [5e-5, '50 µs'], [1e-4, '0.1 ms'], [2e-4, '0.2 ms'], [5e-4, '0.5 ms'], [0.001, '1 ms'], [0.002, '2 ms'], [0.005, '5 ms'], [0.01, '10 ms'], [0.02, '20 ms'], [0.05, '50 ms'], [0.1, '0.1 s'], [0.2, '0.2 s'], [0.5, '0.5 s'], [1, '1 s']),
      ...[1, 2].map(n => pick(`v${n}`, `Channel ${n}, volts per square`, 2, [0.01, '10 mV'], [0.02, '20 mV'], [0.05, '50 mV'], [0.1, '0.1 V'], [0.2, '0.2 V'], [0.5, '0.5 V'], [1, '1 V'], [2, '2 V'], [5, '5 V'], [10, '10 V'], [50, '50 V'], [100, '100 V'])), pick('trig', 'Start the picture (trigger)', 1, [1, 'when channel 1 passes the level'], [2, 'when channel 2 passes the level'], [0, 'at any time']), pick('edge', 'Direction', 'up', ['up', 'Rising'], ['down', 'Falling']), num('level', 'Trigger level', 'V', 1, -400, 400), pick('zero', 'The line of 0 V', 'mid', ['mid', 'In the middle'], ['low', 'Near the bottom'])], plain: true,
    line: 'Draws voltage over time. Two channels, so you can compare two points of the circuit.', hi: 'Samay ke saath voltage ki line banata hai. Do channel se do point compare karo.', net: (p, a, q) => { const g = q?.wired('g') ? 'g' : 0; a('R', ['1', g], { ohm: 1e6 }, '1'); a('R', ['2', g], { ohm: 1e6 }, '2'); }, tick(p, q) { q.sim.on.scope?.add(p.id, q.sim.time, q.u('1'), q.u('2')); } },
  prb: { name: 'Logic probe', ref: 'LP', group: 8, find: 'high low digital test', pins: [['t', 0, 0, 1, 'tip']], box: [-1, -6, 1, -1], vals: [], plain: true,
    line: 'Touch a point: red means high, green means low, no light means open. For 5 V circuits.', hi: 'Kisi point ko chhuo: laal matlab high, hara matlab low, koi light nahi matlab khula.', net: (p, a) => a('V', ['t', 0], { volt: 2, ohm: 1e6 }, 'v'), see(p, q) { const v = q.V('t'); q.s.level = v >= 3 ? 'high' : v <= 1 ? 'low' : 'open'; } },

  // the solder dot where wires meet
  dot: { name: 'Solder dot', ref: 'J', group: -1, pins: [['p', 0, 0, -1, 'joint']], box: null, vals: [], plain: true, net: () => {} },
};

// Numbers of the Arduino pins as the program knows them
export const PORTS = [...Array.from({ length: 14 }, (_, i) => [String(i), i]), ...Array.from({ length: 6 }, (_, i) => [`A${i}`, 14 + i])];
export const portOf = name => name === 'SDA' ? 18 : name === 'SCL' ? 19 : PORTS.find(([n]) => n === name)?.[1];

// Light sensor: 15 kΩ at 10 lux, falling with the 0.7th power of the light. Thermistor: beta formula with 3950 K.
export const ldr = lux => Math.min(2e6, Math.max(50, 15000 * (lux / 10) ** -0.7));
export const ntc = (celsius, r25 = 10000) => r25 * Math.exp(3950 * (1 / (celsius + 273.15) - 1 / 298.15));

function supply(ohm, pull) { return (p, a) => { a('R', ['vcc', 'gnd'], { ohm }, 'own'); for (const n of ['sda', 'scl']) a('R', [n, 'vcc'], { ohm: pull * 1000 }, n); }; }
function overload(p, q, h) {
  const i = Math.abs(q.i('q')), b = p.t === 'mos' ? 0 : Math.abs(q.i('q', 1)), s = q.s;
  if (!s.told && warm(s, i / (p.v.amax * 1.05), h, 0.1)) { s.told = true; q.say('warn', `${q.name} carries ${showValue(i, 'A')}, but it bears only ${showValue(p.v.amax, 'A')}. A real one gets too hot. Use a stronger type or less current.`); }
  if (!s.based && warm(s.base ??= {}, b / 0.05, h, 0.05)) { s.based = true; q.say('warn', `Too much current into the base of ${q.name}: ${showValue(b, 'A')}. Put a resistor of about 1 kΩ in front of the base.`); }
}
// Meters show the mean of a short time, as real ones do. For swinging voltages the time holds whole waves.
function average(p, q, h) { const s = q.s, x = p.t === 'vm' ? q.u('r') : q.i('r'); s.sum = (s.sum ?? 0) + x * h; s.sq = (s.sq ?? 0) + x * x * h; s.span = (s.span ?? 0) + h; if (s.span >= q.sim.window(p.v.kind) - 1e-9) { const mean = s.sum / s.span; s.value = p.v.kind === 'ac' ? Math.sqrt(Math.max(0, s.sq / s.span - mean * mean)) : mean; s.sum = s.sq = s.span = 0; } }
function reading(p, q) { const s = q.s; if (s.value === undefined && s.span > 0) s.first = p.v.kind === 'ac' ? 0 : s.sum / s.span; s.text = showValue(s.value ?? s.first ?? 0, p.t === 'vm' ? 'V' : 'A'); }

for (const [id, d] of Object.entries(P)) { d.id = id; d.at = new Map(d.pins.map(x => [x[0], x])); d.now = d.vals.find(v => v.live); }
export const PARTS = P;
export const LIST = Object.keys(P).filter(t => P[t].group >= 0);
export const fresh = t => Object.fromEntries(P[t].vals.map(v => [v.k, v.at]));

// ---- Position on the board: r = quarter turns clockwise, m = mirrored ----
export function turned(p, x, y) { if (p.m) x = -x; for (let k = 0; k < p.r; k++) [x, y] = [-y, x]; return [p.x + x, p.y + y]; }
export function pinOf(p, name) { const d = P[p.t].at.get(name); if (!d) return null; const [x, y] = turned(p, d[1], d[2]); let way = d[3]; if (way >= 0) { if (p.m && way % 2 === 0) way = 2 - way; way = (way + p.r) % 4; } return { x, y, way }; }
// The name of a pin as the part stands now: turned upright, left and right are top and bottom
export const callPin = (p, d) => (d[4] === 'left' || d[4] === 'right' ? ['right', 'bottom', 'left', 'top'][pinOf(p, d[0]).way] : d[4]);
export function boxOf(p) { const b = P[p.t].box ?? [0, 0, 0, 0], [x1, y1] = turned(p, b[0], b[1]), [x2, y2] = turned(p, b[2], b[3]); return [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)]; }

// What is printed beside the part: the value that matters most
export function printed(p) {
  const d = P[p.t]; if (d.now && d.now.k !== d.main && d.id !== 'pot') return ''; if (!d.main) return '';
  const v = d.vals.find(x => x.k === d.main), text = short(p.v[d.main], v.unit ?? d.unit ?? '');
  return text;
}
export function short(x, unit) { return ['%', '°C', 'lux', ''].includes(unit) ? `${+(+x).toPrecision(3)} ${unit}`.trim() : showValue(x, unit).replace(/(\d)\.0+(?=\s|$)/, '$1').replace(/(\.\d*?)0+(?=\s|$)/, '$1').trim(); }
