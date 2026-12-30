// The kit: a plate with holes, the ESP32 board in its base, plugs, and the cables. Every cable of a picture comes from the
// wiring table of its project, so the drawing and the table can not disagree.
import { Scene } from './scene.js';
import { rounded, aim, unit } from './shapes.js';

// The two rows of the ESP32-DevKitC V4, from the USB end to the antenna end
export const FAR = ['5V', 'CMD', 'SD3', 'SD2', '13', 'GND3', '12', '14', '27', '26', '25', '33', '32', '35', '34', '39', '36', 'EN', '3V3'];
export const NEAR = ['CLK', 'SD0', 'SD1', '15', '2', '0', '4', '16', '17', '5', '18', '19', 'GND2', '21', 'RX', 'TX', '22', '23', 'GND'];
const plain = name => name.replace(/^(GND)\d$/, '$1');
const step = i => 1.24 + i * 2.54;
const SIDES = { front: [0, -1, 0], back: [0, 1, 0], left: [-1, 0, 0], right: [1, 0, 0], up: [0, 0, 1] };

export class Kit {
  constructor({ size = [124, 104], used = [] } = {}) {
    const [w, d] = size; this.scene = new Scene(); this.ends = new Map(); this.used = new Set(used); this.size = size; this.free = {};
    const holes = []; for (let x = 6; x <= w - 5; x += 8) for (let y = 6; y <= d - 5; y += 8) holes.push([x, y]);
    this.scene.plate = { outline: rounded(w, d, 5, 5), thick: 3.4, holes };
  }
  group(id, [x, y, z = 0], o = {}) { return this.scene.group({ at: [x, y, z], part: id, ...o }); }
  end(name, g, p, dir) { this.ends.set(name, { g, p, d: SIDES[dir] ?? dir }); }
  fx(draw) { this.scene.fx.push(draw); }
  // a value that glides to its goal; set(value) is called while it moves
  ease(name, goal, dt, speed, set) { const m = this.eased ??= new Map(), was = m.get(name) ?? goal, now = Math.abs(goal - was) < 0.002 ? goal : was + (goal - was) * Math.min(1, dt * speed); m.set(name, now); set(now); return now; }
  // a white plug with named contacts. side: where the cables leave
  plug(id, g, x, y, z, legs, side = 'front', { c = 'bone', named = true } = {}) {
    const n = legs.length, L = n * 2.54 + 1.2, across = side === 'left' || side === 'right', sign = side === 'front' || side === 'left' ? -1 : 1;
    const it = across ? g.box(x - 2, y - L / 2, z, 4, L, 3.6, c) : g.box(x - L / 2, y - 2, z, L, 4, 3.6, c);
    if (named) it.mark('top', pen => legs.forEach((_, i) => { const s = 1.87 + i * 2.54; pen.rect(...(across ? [1.1, s - 0.7, 1.8, 1.4] : [s - 0.7, 1.1, 1.4, 1.8]), 'dark'); }));
    legs.forEach((leg, i) => { const s = (i - (n - 1) / 2) * 2.54; this.end(`${id}.${leg}`, g, across ? [x + sign * 2, y + s, z + 1.8] : [x + s, y + sign * 2, z + 1.8], side); }); return it;
  }
  // a small mounting block for one electronic part, with its plug at the front edge
  brick(id, at, { turn = 0, w = 16, d = 20, c = 'white', legs, side = 'front' } = {}) {
    const g = this.group(id, at, { turn }); g.box(-w / 2, -d / 2, 0, w, d, 3, c, { r: 1.6 }); if (legs) this.plug(id, g, 0, -d / 2 + 2.2, 3, legs, side); return g;
  }

  // ---- the board ----
  board(at, { size = 1, turn = 0, base = true, id = 'board', names = !base } = {}) {
    const g = this.group(id, at, { size, turn }), used = this.used, z = base ? 4.6 : 0;
    if (base) {
      g.box(-3, -4.8, 0, 54.4, 37.5, 4.6, 'base', { r: 1.6 }).mark('top', pen => {
        for (const [row, v, turned] of [[NEAR, 2.5, 90], [FAR, 35, 90]]) row.forEach((name, i) => { const u = 3 + step(i), on = used.has(name); if (on) pen.round(u - 1.18, v - 2.15, 2.36, 4.3, 0.5, 'white', 'ink', 0.45); pen.text(plain(name), u, v, on ? 1.75 : 1.35, on ? '#1c1233' : 'baseInk', { turn: turned }); });
      });
      NEAR.forEach((name, i) => this.end(`board.${name}`, g, [step(i), -4.8, 2.3], 'front')); FAR.forEach((name, i) => this.end(`board.${name}`, g, [step(i), 32.7, 2.3], 'back'));
    }
    const b = g.group({ at: [0, 0, z] });
    b.box(0, 0, 0, 48.2, 27.9, 1.6, 'board', { r: 1 }).mark('top', pen => {
      const row = v => Array.from({ length: 19 }, (_, i) => [step(i), v]); for (const v of [1.25, 26.65]) { pen.squares(row(v), 1.7, 'gold'); pen.dots(row(v), 0.45, 'board'); }
      if (names) { NEAR.forEach((n, i) => pen.text(plain(n), step(i), 3.55, 1.1, 'white', { turn: 90 })); FAR.forEach((n, i) => pen.text(plain(n), step(i), 24.3, 1.1, 'white', { turn: 90 })); }
      else { pen.line([[8, 5], [8, 9], [24, 9], [24, 5]], 'dark', 0.8); pen.line([[9, 23], [9, 19], [26, 19]], 'dark', 0.8); }
    });
    b.box(28.7, 5, 1.6, 25.7, 18, 0.8, 'module').mark('top', pen => { const p = [[24.6, 1.2], [20.6, 1.2]]; for (let i = 0; i < 6; i++) p.push([i % 2 ? 24.6 : 20.6, 3.4 + i * 2.1], [i % 2 ? 20.6 : 24.6, 3.4 + i * 2.1]); pen.line([[24.6, 1.2], ...Array.from({ length: 7 }, (_, i) => [[i % 2 ? 24.6 : 20.8, 1.2 + i * 2.5], [i % 2 ? 24.6 : 20.8, 3.7 + i * 2.5]]).flat().slice(0, 13)], 'gold', 1); });
    const lid = b.group({ at: [0, 0, 2.4] }); lid.box(29.4, 6, 0, 18.4, 16, 2.4, 'silver', { r: 0.7 }).mark('top', pen => { pen.text('ESP32', 9.2, 10.6, 3.3, '#3b3454', { weight: 800 }); pen.text('WROOM-32E', 9.2, 6.6, 1.9, '#3b3454'); pen.dot(1.9, 1.9, 0.5, 'steel'); });
    b.box(-1, 10.1, 1.6, 6, 7.6, 2.7, 'steel', { r: 0.5 }).mark('far', pen => pen.round(1.1, 0.6, 5.4, 1.5, 0.5, 'black'));
    b.box(9.8, 11.4, 1.6, 5, 5, 0.9, 'black').mark('top', pen => pen.dot(0.9, 0.9, 0.35, 'grey')); b.box(17.4, 12, 1.6, 3.6, 5.6, 1.5, 'black'); b.box(21, 13.4, 1.6, 1.4, 2.8, 0.6, 'steel', { line: 0 });
    b.box(20.2, 21.6, 1.6, 2, 1.2, 1, 'wood'); b.box(20.2, 19, 1.6, 2, 1.2, 1, 'wood'); b.box(14.4, 5.4, 1.6, 1.4, 2.4, 0.9, 'black'); b.box(17, 5.4, 1.6, 1.4, 2.4, 0.9, 'black');
    const light = b.box(12.4, 21.2, 1.6, 1.8, 1.1, 0.7, 'redOff'), press = {};
    for (const [name, y] of [['EN', 20.3], ['Boot', 4.1]]) { const s = b.group(names ? { part: name === 'EN' ? 'en' : 'boot', act: name } : {}); s.box(1.5, y, 1.6, 4.2, 3.4, 1.6, 'silver'); const cap = s.group(); cap.cyl(3.6, y + 1.7, 3.2, 1.05, 0.9, 'black', { n: 14 }); press[name] = on => cap.move({ at: [0, 0, on ? -0.7 : 0] }); }
    this.scene.spot(id, b, names ? [39, 14, 5] : [39, 14, 5]); this.kitBoard = { g, b, lid, press, on: yes => { light.c = yes ? 'red' : 'redOff'; light.glow = yes ? 1 : 0; } }; return this.kitBoard;
  }
  // the USB cable that brings the current and the program
  usb(to = null, { c = 'white' } = {}) {
    const { b } = this.kitBoard, g = b.group({ part: 'usb' }); g.box(-13.6, 9.3, 1, 12.6, 9.2, 4.2, c, { r: 1.2 }); g.cyl(-17, 13.9, 3.1, 1.5, 3.4, c, { axis: 'x' });
    const start = g.world([-17, 13.9, 3.1]), size = g.size * b.up.size, end = to ?? [-24, start[1] - 14, 1.6], cable = this.rope(start, aim(g.m, [-1, 0, 0]), end, [1, 0, 0], c, { w: 2.6 * Math.min(size, 1.5), id: 'usb' }).g; return { plug: g, cable };
  }

  // ---- cables ----
  rope(A, da, B, db, c, { w = 1.35, id = null, low = 0.9, soft = 0.4 } = {}) {
    da = unit(da); db = unit(db); const far = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), L = Math.min(30, 4 + far * soft), P = A.map((x, i) => x + da[i] * L), Q = B.map((x, i) => x + db[i] * L), n = 16;
    const p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t, q = [0, 1, 2].map(k => s * s * s * A[k] + 3 * s * s * t * P[k] + 3 * s * t * t * Q[k] + t * t * t * B[k]), down = Math.min(1, 6 * t * s * 1.1); if (!da[2] && !db[2]) q[2] = q[2] * (1 - down) + low * down; else q[2] = Math.max(low, q[2]); return q; });
    return this.scene.group({ part: id }).wire(p, c, { w, id });
  }
  // rows of the wiring table: { part, leg, pin, colour }. A '+' or '-' as pin means: the next free hole of the power strip.
  wires(rows) {
    for (const r of rows) {
      const name = r.pin === '+' || r.pin === '-' ? `strip.${r.pin}${this.free[r.pin] = (this.free[r.pin] ?? 0) + 1}` : r.pin.includes('.') ? r.pin : `board.${r.pin}`, a = this.ends.get(name), b = this.ends.get(`${r.part}.${r.leg}`);
      if (!a || !b) throw new Error(`no end for ${!a ? name : `${r.part}.${r.leg}`}`);
      this.rope(a.g.world(a.p), aim(a.g.m, a.d), b.g.world(b.p), aim(b.g.m, b.d), r.colour, { id: r.part, w: r.thick ? 2 : 1.35 });
    }
  }
}
