// Electronic parts, each on a small mounting block with its plug. Every method draws one part and gives back what can change on it.
import { Kit } from './kit.js';

const BROWN = '#7a4a2a', ORANGE = '#f0812a', BLACK = '#2a2440', RED = '#d8283c';
const parts = {
  // light from a point: rays above the picture, and a hole in the dark at night
  light(g, p, c, { r = 5, reach = 30 } = {}) { const lamp = { g, p, r: reach, on: 0 }, { scene } = this, me = { level: 0, c, set(level, colour = me.c) { if (level !== me.level || colour !== me.c) scene.lit = true; me.level = level; me.c = colour; lamp.on = level; } }; this.scene.lamps.push(lamp); this.fx(paint => { if (!g.hidden) paint.glow(paint.at(...g.world(p)), me.c, me.level, r); }); return me; },
  // water that drips from a hose, h: height above the soil
  drops(g, [x, y, z], h) { const me = { on: 0, set(on) { me.on = on; } }; this.fx((paint, scene) => { if (!me.on) return; scene.busy = true; const k = paint.c; k.fillStyle = paint.tint('water', 1); for (let i = 0; i < 3; i++) { const q = paint.at(...g.world([x, y, z - ((scene.time * 1.7 + i / 3) % 1) * h])); k.beginPath(); k.arc(q[0], q[1], paint.k * 1.2, 0, 7); k.fill(); } }); return me; },
  noise(g, p, c = 'pink', o = {}) { const me = { hz: 0, set(hz) { me.hz = hz; } }; this.fx((paint, scene) => { if (!me.hz || g.hidden) return; scene.busy = true; paint.waves(paint.at(...g.world(p)), c, scene.time * 2.2, { from: -80, to: 10, ...o }); }); return me; },
  bulb(g, x, y, z, c, { r = 3.6, h = 5.4, reach = 26 } = {}) {
    const foot = g.cyl(x, y, z, r + 0.7, 1.2, c + 'Off'), top = g.blob([[x, y, z + 1.2, r, 'z'], [x, y, z + h, r]], c + 'Off'), light = this.light(g, [x, y, z + h], c, { r: r * 1.35, reach });
    return { set(level) { const on = level > 0.04; foot.c = top.c = on ? c : c + 'Off'; top.glow = on ? 0.25 + level * 0.65 : 0; light.set(level); } };
  },
  ohm(g, x, y, z, bands = [ORANGE, ORANGE, BROWN, 'gold'], legs = 5.4) {
    const wire = g.cyl(x - legs, y, z + 1.4, 0.4, legs * 2, 'steel', { axis: 'x', n: 8, w: 0.7 }), body = g.cyl(x - 3.2, y, z + 1.4, 1.35, 6.4, '#ecd9ae', { axis: 'x', n: 14, after: wire });
    bands.forEach((c, i) => g.cyl(x - 2.5 + i * 1.35, y, z + 1.4, 1.4, 0.7, c, { axis: 'x', n: 14, w: 0, line: 0, after: body }));
  },
  // two resistors on one block: cables in at the front (A, B), out at the back (a, b)
  pair(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, w: 18, d: 22, legs: ['A', 'B'] }); this.plug(id, g, 0, 8.8, 3, ['a', 'b'], 'back'); this.ohm(g, 0, -2.4, 3); this.ohm(g, 0, 2.4, 3); this.scene.spot(id, g, [0, 0, 6]); return { g }; },
  led(id, at, { turn = 0, c = 'red', side } = {}) { const g = this.brick(id, at, { turn, legs: ['+', '-'], side }); this.ohm(g, 0, -2.6, 3); const b = this.bulb(g, 0, 4.4, 3, c); this.scene.spot(id, g, [0, 4.4, 9]); return { g, ...b }; },
  // three lamps side by side, each with its own resistor
  trio(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, w: 32, legs: ['-', 'R', 'Y', 'G'] }), lamps = [['red', -10], ['yellow', 0], ['green', 10]].map(([c, x]) => { this.ohm(g, x, -2.2, 3, undefined, 4); return this.bulb(g, x, 5, 3, c, { r: 3.3, reach: 20 }); }); this.scene.spot(id, g, [0, 5, 9]); return { g, lamps }; },
  toggle(id, at, { turn = 0, act = id } = {}) { const g = this.brick(id, at, { turn, legs: ['1', '2'] }), s = g.group({ act }); s.box(-6, 0, 3, 12, 8, 4.4, 'dark', { r: 1 }); const lever = s.group({ at: [0, 4, 7] }); lever.cyl(0, 0, 0, 1.6, 8, 'red', { r2: 2.2 }); this.scene.spot(id, g, [0, 4, 14]); return { g, set(on) { lever.move({ spin: on ? 28 : -28 }); } }; },
  button(id, at, { turn = 0, c = 'red', legs = ['1', '2'], act = id } = {}) {
    const g = this.brick(id, at, { turn, legs }), s = g.group({ act }); s.box(-6, -3, 3, 12, 12, 3.6, 'dark', { r: 1 }); const cap = s.group(); cap.cyl(0, 3, 6.6, 4.6, 3.8, c); this.scene.spot(id, g, [0, 3, 10]);
    return { g, press(on) { cap.move({ at: [0, 0, on ? -2.2 : 0] }); } };
  },
  buzzer(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, legs: ['+', '-'] }); g.cyl(0, 2.6, 3, 6.4, 7.4, 'black').mark([[0, 2.6, 10.4], [1, 0, 0], [0, 1, 0]], pen => { pen.dot(0, 0, 1.5, 'dark', 'ink', 0.5); pen.text('+', -4, 0, 3, 'white'); }); this.scene.spot(id, g, [0, 2.6, 10]); return { g, ...this.noise(g, [0, 2.6, 11]) }; },
  ldr(id, at, { turn = 0 } = {}) {
    const g = this.brick(id, at, { turn, legs: ['+', 'S', '-'] }); this.ohm(g, 0, -2.6, 3, [BROWN, BLACK, ORANGE, 'gold']); for (const x of [-1.6, 1.6]) g.cyl(x, 4, 3, 0.4, 4, 'steel', { n: 8 });
    g.cyl(0, 4, 7, 4.4, 1.8, 'orange').mark([[0, 4, 8.8], [1, 0, 0], [0, 1, 0]], pen => { pen.dot(0, 0, 3.6, '#f6c08a'); pen.line([[-2.4, -1.8], [2.2, -1.8], [2.2, -0.6], [-2.2, -0.6], [-2.2, 0.6], [2.2, 0.6], [2.2, 1.8], [-2.4, 1.8]], '#a33b22', 1); }); this.scene.spot(id, g, [0, 4, 9]); return { g };
  },
  knob(id, at, { turn = 0, c = 'yellow', drag = id } = {}) {
    const g = this.brick(id, at, { turn, w: 20, d: 24, legs: ['+', 'S', '-'] }), s = g.group({ drag }); s.box(-8, -5, 3, 16, 15, 5, 'dark', { r: 1.5 }); s.cyl(0, 2.5, 8, 7.4, 0.5, 'bone');
    const k = s.group({ at: [0, 2.5, 8.5] }); k.cyl(0, 0, 0, 6.4, 7, c, { r2: 5.6 }).mark([[0, 0, 7], [1, 0, 0], [0, 1, 0]], pen => { pen.dot(0, 0, 4.2, null, 'ink', 0.5); pen.rect(-0.7, 0.6, 1.4, 4.6, 'black'); }); this.scene.spot(id, g, [0, 2.5, 14]);
    return { g, set(v) { k.move({ turn: 140 - 280 * v }); } };
  },
  rgb(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, w: 20, legs: ['R', 'G', 'B', '-'] }); for (const y of [-3.6]) this.ohm(g, 0, y, 3); const ball = g.blob([[0, 4, 4.2, 3.9, 'z'], [0, 4, 9, 3.9]], 'whiteOff'); g.cyl(0, 4, 3, 4.6, 1.2, 'whiteOff'); const l = this.light(g, [0, 4, 9], '#ffffff', { r: 5, reach: 30 }); this.scene.spot(id, g, [0, 4, 10]); return { g, set(colour, level) { ball.c = level > 0.03 ? colour : 'whiteOff'; ball.glow = level > 0.03 ? 0.2 + level * 0.4 : 0; l.set(level, colour); } }; },
  dht(id, at, { turn = 0, side } = {}) {
    const g = this.brick(id, at, { turn, w: 18, legs: ['+', 'S', '-'], side }); g.box(-7.6, 0.6, 3, 15.2, 7.4, 19, 'bone', { r: 1 }).mark('left', pen => { for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) pen.rect(2.1 + i * 2.9, 3 + j * 2.5, 2.1, 1.5, 'dark'); }).mark('right', pen => { for (let j = 0; j < 6; j++) pen.rect(1.6, 3 + j * 2.5, 4.2, 1.5, 'dark'); }); this.scene.spot(id, g, [0, 4, 22]); return { g };
  },
  // the display really shows the 128 by 64 points that the program draws
  oled(id, at, { turn = 0, size = 1 } = {}) {
    const g = this.brick(id, at, { turn, w: 26, d: 18, legs: ['+', '-', 'SCL', 'SDA'] }), s = g.group({ at: [0, 1.4, 3], spin: -16, axis: [1, 0, 0], size }); let sheet = null, lit = false; s.box(-19, 0, 0, 38, 1.8, 29, 'blue', { r: 0 }); const glass = s.box(-17.6, -1.4, 5, 35.2, 1.4, 20, 'black');
    glass.mark('left', pen => { pen.rect(0.6, 0.6, 34, 18.8, '#120b26'); if (sheet && lit) pen.picture(sheet, 1.4, 1.6, 32.4, 16.2); }); this.scene.spot(id, g, [9, -9, 4]);
    return { g, screen: () => sheet, show(pixels) { if (!sheet) { sheet = document.createElement('canvas'); sheet.width = 128; sheet.height = 64; } const c = sheet.getContext('2d'), d = c.createImageData(128, 64); lit = false; for (let i = 0; i < 8192; i++) if (pixels?.[i]) { lit = true; d.data.set([150, 236, 255, 255], i * 4); } c.putImageData(d, 0, 0); g.scene.moved = true; } };
  },
  pir(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, w: 26, d: 28, legs: ['+', 'S', '-'] }); g.box(-12, -5, 3, 24, 18, 1.6, 'green', { r: 0.6 }); g.box(-9, -5, 4.6, 18, 18, 2, 'bone', { r: 1 }); g.blob([[0, 4, 6.6, 8.6, 'z'], [0, 4, 8, 8.4]], 'white'); this.scene.spot(id, g, [0, 4, 15]); return { g }; },
  driver(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, w: 24, d: 26, c: 'bone', legs: ['IN1', 'IN2', 'SLP', 'VM', '-'] }); this.plug(id, g, 0, 10.8, 3, ['A', 'B'], 'back'); g.box(-7.5, -5, 3, 15, 13, 1.4, 'purple', { r: 0.6 }); g.box(-3.4, -1.8, 4.4, 6.8, 6, 1.2, 'black').mark('top', pen => pen.dot(1.1, 1.1, 0.5, 'grey')); this.scene.spot(id, g, [0, 1, 6]); return { g }; },
  // a transistor that switches a stronger current than a pin may give, with the diode that protects it from the motor
  mosfet(id, at, { turn = 0 } = {}) {
    const g = this.brick(id, at, { turn, w: 20, d: 26, legs: ['S', '-', 'V+'] }); this.plug(id, g, 0, 10.8, 3, ['M+', 'M-'], 'back'); const tab = g.box(-4.6, 4.2, 5, 9.2, 1.2, 15, 'silver'); g.box(-4.6, 0.6, 5, 9.2, 3.6, 8.6, 'black'); for (const x of [-2.6, 0, 2.6]) g.box(x - 0.5, 2.6, 3, 1, 0.7, 2, 'steel', { w: 0.7 }); tab.mark('left', pen => pen.dot(4.6, 12, 1.5, 'white', 'ink', 0.5));
    const d = g.cyl(-4.4, -3.4, 4.6, 1.3, 6, 'black', { axis: 'x', n: 14 }); g.cyl(0, -3.4, 4.6, 1.35, 0.8, 'silver', { axis: 'x', n: 14, w: 0, line: 0, after: d }); this.scene.spot(id, g, [0, 4, 19]); return { g };
  },
  shifter(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, w: 18, d: 24, legs: ['IN', '5V', '-'] }); this.plug(id, g, 0, 9.8, 3, ['OUT'], 'back'); g.box(-3.4, -5, 3.8, 6.8, 12, 3, 'black').mark('top', pen => { pen.dot(3.4, 11, 0.9, 'dark'); }); for (let i = 0; i < 5; i++) for (const x of [-4.6, 3.4]) g.box(x, -4.2 + i * 2.4, 3, 1.2, 0.9, 2, 'steel', { w: 0.7 }); this.scene.spot(id, g, [0, 1, 7]); return { g }; },
  battery(id, at, { turn = 0, n = 4, side = 'front' } = {}) {
    const w = n * 8.4 + 3, g = this.group(id, at, { turn }); g.box(-w / 2, -17, 0, w, 34, 3, 'dark', { r: 1.5 }); for (let i = 0; i < n; i++) { const x = -w / 2 + 5.7 + i * 8.4, up = i % 2 ? 1 : 0; g.cyl(x, -13, 7, 4, 26, 'black', { axis: 'y', n: 20 }); const band = g.cyl(x, up ? 4.6 : -13, 7, 4.05, 8.4, 'gold', { axis: 'y', n: 20 }); g.cyl(x, up ? 13 : -14.6, 7, 1.5, 1.6, 'silver', { axis: 'y', n: 10 }); band.after = null; }
    this.plug(id, g, 0, side === 'front' ? -17 : 17, 0, ['+', '-'], side, { c: 'red' }); this.scene.spot(id, g, [0, 0, 11]); return { g };
  },
  sonar(id, at, { turn = 0, z = 0 } = {}) { const g = this.group(id, [...at, z], { turn }); g.box(-23, 0, 0, 46, 1.8, 20, 'blue', { r: 0 }); for (const x of [-13, 13]) g.cyl(x, -11, 10, 8, 11, 'silver', { axis: 'y', n: 30 }).mark([[x, -11, 10], [1, 0, 0], [0, 0, 1]], pen => { pen.dot(0, 0, 6.4, 'dark', 'ink', 0.5); pen.dot(0, 0, 2.2, 'grey'); }); g.box(-3.5, -3, 14, 7, 3, 3, 'steel', { r: 1 }); this.plug(id, g, -25, -5, 0, ['+', 'T', 'E', '-'], 'left'); this.scene.spot(id, g, [13, -11, 18]); return { g, ...this.noise(g, [-13, -12, 10], 'blue', { from: 100, to: 200, r: 9, gap: 9 }) }; },
  servo(id, at, { turn = 0, z = 0 } = {}) { const g = this.group(id, [...at, z], { turn }); g.box(-11.5, -6, 0, 23, 12, 22, 'blue', { r: 0.8 }); g.box(-16, -6, 15.4, 32, 12, 2.4, 'blue'); g.cyl(-5.4, 0, 22, 5.6, 3.6, 'blue'); const horn = g.group({ at: [-5.4, 0, 25.6] }); horn.cyl(0, 0, 0, 2.6, 2.4, 'white'); this.scene.spot(id, g, [-5.4, 0, 27]); return { g, horn }; },
  // twelve lamps in a circle, each with its own colour
  ring(id, at, { turn = 0, z = 3, r = 22 } = {}) {
    const g = this.group(id, at, { turn }); g.cyl(0, 0, 0, r + 6, z, 'black', { n: 48 }); g.cyl(0, 0, z, r - 7, 1.2, 'dark', { n: 40 }).mark([[0, 0, z + 1.2], [1, 0, 0], [0, 1, 0]], pen => { for (let i = 0; i < 12; i++) { const a = Math.PI / 2 - i * Math.PI / 6; pen.text(String(i), Math.cos(a) * (r - 10.6), Math.sin(a) * (r - 10.6), 3.6, 'white'); } });
    const all = Array.from({ length: 12 }, (_, i) => { const a = 90 - i * 30, p = [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r, z], s = g.group({ at: p, turn: a }), me = { c: null }; s.box(-3.6, -3.6, 0, 7.2, 7.2, 2, 'white', { r: 0.6 }).mark('top', pen => { pen.dot(3.6, 3.6, 2.8, me.c ?? 'bone', 'ink', 0.5); }); const l = this.light(s, [0, 0, 2.4], '#ffffff', { r: 3.4, reach: 15 }); return { set(c, level) { me.c = level > 0.02 ? c : null; l.set(level, c); } }; });
    this.plug(id, g, r + 5, 0, 0, ['-', '5V', 'DIN'], 'right'); this.scene.spot(id, g, [0, 0, z + 2]); return { g, all };
  },
  strip(id, at, { turn = 0, n = 7, volt = '3V3' } = {}) {
    const w = n * 3.6 + 7, g = this.group(id, at, { turn }); g.box(-w / 2, -7, 0, w, 14, 5, 'white', { r: 1 }).mark('top', pen => { pen.line([[2, 12.4], [w - 2, 12.4]], 'red', 1.1); pen.line([[2, 1.6], [w - 2, 1.6]], 'blue', 1.1); for (let i = 0; i <= n; i++) for (const v of [9.4, 4.6]) pen.rect(3.4 + i * 3.6 - 0.8, v - 0.8, 1.6, 1.6, 'dark'); });
    for (let i = 0; i <= n; i++) { const x = -w / 2 + 3.4 + i * 3.6; this.end(`strip.${i ? `+${i}` : 'V'}`, g, [x, 2.4, 5], i ? [0, 0.5, 1] : [-0.3, 0.3, 1]); this.end(`strip.${i ? `-${i}` : 'G'}`, g, [x, -2.4, 5], i ? [0, -0.5, 1] : [-0.3, -0.3, 1]); } this.scene.spot(id, g, [w / 2 - 4, 0, 5]); return { g, volt };
  },
  reed(id, at, { turn = 0, z = 0 } = {}) { const g = this.group(id, [...at, z], { turn }); g.box(-9, -3, 0, 18, 6, 5, 'white', { r: 1 }).mark('top', pen => { pen.round(3, 1.6, 12, 2.8, 1.2, 'sky', 'ink', 0.5); pen.line([[5, 3], [8.6, 3]], 'ink', 0.9); pen.line([[8.2, 3.7], [13, 3]], 'ink', 0.9); }); this.scene.spot(id, g, [0, 0, 5]); return { g }; },
  // two resistors that turn 5 V into 3.3 V for a pin
  divider(id, at, { turn = 0 } = {}) { const g = this.brick(id, at, { turn, w: 18, legs: ['OUT', '-'] }); this.plug(id, g, 0, 7.8, 3, ['5V'], 'back'); this.ohm(g, 0, -2.6, 3, [RED, BLACK, RED, 'gold']); this.ohm(g, 0, 2.2, 3, [BROWN, BLACK, RED, 'gold']); this.scene.spot(id, g, [0, 0, 6]); return { g }; },
  beam(id, at, { turn = 0, c = 'dark' } = {}) { const g = this.brick(id, at, { turn, w: 14, d: 18, legs: ['+', 'S', '-'] }); g.box(-4.5, 0, 3, 9, 7, 12, c, { r: 1 }).mark('back', pen => { pen.dot(2.6, 8.4, 1.6, 'redOff', 'ink', 0.5); pen.dot(6.4, 8.4, 1.6, 'night', 'ink', 0.5); }); this.scene.spot(id, g, [0, 3, 15]); return { g }; },
  motor(id, at, { turn = 0, z = 0 } = {}) { const g = this.group(id, [...at, z], { turn }); g.cyl(-14, 0, 9, 9, 26, 'silver', { axis: 'x', n: 30 }); g.cyl(-18, 0, 9, 7.6, 4, 'white', { axis: 'x', n: 30 }); g.cyl(12, 0, 9, 3.4, 3, 'steel', { axis: 'x' }); this.scene.spot(id, g, [-4, 0, 18]); return { g }; },
};
Object.assign(Kit.prototype, parts);
export { Kit };
