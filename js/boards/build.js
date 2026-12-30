// Build: the bare board and a tray with its parts. Drag a part onto its outline, or tap the part and then its place.
import { $, el, again, colour, shuffle, still } from '../kit.js';
import { Heap, solid, rod, Faces } from './geo.js';
import { mirror } from './board3d.js';
import * as voice from './voice.js';
import { glow } from './marks.js';
import { listen } from './listen.js';
import { hush } from '../say.js';
const T = window.THREE, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh', clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const alike = (a, b) => a.id === b.id || (a.type === b.type && !!a.strip === !!b.strip && (a.rot ?? 0) === (b.rot ?? 0) && ['w', 'h', 'z'].every(k => Math.abs(a[k] - b[k]) < 0.3));
const forHand = t => !t.fixed && !t.under && t.type !== 'pads' && Math.max(t.w, t.h) >= 2.4 && t.w * t.h >= 4.5;       // smaller things are already on the board

export class Build {
  constructor(app) {
    this.app = app; this.name = 'build'; this.left = []; const box = this.box = $('#p-build'), button = (text, f, kind = '') => el(`button${kind}`, { type: 'button', onclick: f }, text);
    this.time = el('b', {}, '0:00'); this.count = el('b', {}, ''); this.miss = el('b', {}, '0'); this.best = el('span'); this.card = el('div.bl-card', { 'aria-live': 'polite' }); this.tray = el('div.bl-tray', { role: 'group', 'aria-label': 'Parts that are still in the tray' }); this.letters = el('div.bl-letters', { role: 'group', 'aria-label': 'Places on the board' });
    this.show = button('Show me the next one', () => this.help()); this.watch = button('Watch it being built', () => { this.auto = !this.auto; this.watch.textContent = this.auto ? 'Stop' : 'Watch it being built'; if (this.auto) this.help(); });
    box.append(el('div.bl-score', {}, el('span', {}, 'Time ', this.time), el('span', {}, 'Placed ', this.count), el('span', {}, 'Wrong ', this.miss), this.best), this.card, listen(() => this.words), this.tray, this.letters, el('div.bl-row2', {}, this.show, this.watch, button('Start again', () => this.start(true)))); this.dragging(); box.onkeydown = e => this.type(e); again(() => { this.mark?.material.color.set(colour('--warm')); if (this.board) this.print(); });
  }
  async enter(from) {
    const { app } = this, data = await app.load(app.id); if (this.board?.data.id !== data.id) { this.drop3d(); this.board = app.makeBoard(data.build === 'back' ? mirror(data) : data, { scale: app.wide() ? 24 : 20, keep: t => !t.fixed && !forHand(t) }); this.start(); } else { this.board.group.visible = true; }
    app.settle(0); this.app.stage.limits = { el: [0.2, 1.54], far: [70, 560], range: [-60, 60, -60, 60] }; this.home(from ? 800 : 0); app.stage.aim(0, 0, 0, 0.62); if (this.left.length && !this.pictured) this.pictures();
  }
  leave() { hush(); if (this.board) this.board.group.visible = false; this.auto = false; this.watch.textContent = 'Watch it being built'; this.release(); clearInterval(this.beat); this.beat = 0; }
  drop3d() { if (!this.board) return; this.app.stage.scene.remove(this.board.group); this.board.dispose(); for (const o of this.pieces ?? []) this.waste(o); }
  waste(o) { o.traverse(m => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); }
  home(ms = 700) { const { stage } = this.app, [w, h] = this.board.data.size, y = this.high, box = new T.Box3(new T.Vector3(-w / 2 - 5, y - 4, -h / 2 - 3), new T.Vector3(w / 2 + 3, y + 7, h / 2 + 4)); stage.go(stage.fit(box, 0, 1.06, 0.93), ms); }
  size() { if (this.board) this.home(0); }

  // ---- a new game ----
  start(fresh) {
    const b = this.board, { stage, room } = this.app, { data } = b, [w, h] = data.size; if (fresh) for (const o of this.pieces) { b.group.remove(o); this.waste(o); } this.release(); this.pieces = []; this.high = room.TOP + b.lift + data.thick; b.group.position.y = this.high; b.group.rotation.set(0, 0, 0); stage.scene.add(b.group); this.lit && b.group.remove(this.lit); this.lit = null;
    const feet = new Heap(); for (const x of [-1, 1]) for (const z of [-1, 1]) feet.add(rod(2, b.lift, 6), 'brass', x * (w / 2 - 6), -data.thick - b.lift, z * (h / 2 - 5.5)); this.add(new T.Mesh(feet.geometry(), solid()), 0, 0, 0, true);
    this.left = shuffle(b.things.filter(forHand)); this.total = this.left.length; this.place = new Map(this.left.map(t => [t.id, t])); this.letter = new Map(b.things.filter(forHand).sort((p, q) => Math.round((p.y - q.y) / 12) || p.x - q.x).map((t, i) => [t.id, ABC[i]])); this.done = new Set(); this.wrong = this.seconds = this.helped = 0; this.fails = new Map(); this.beat && clearInterval(this.beat); this.beat = 0; this.part = null; this.over = false; this.auto = false; this.watch.textContent = 'Watch it being built'; this.watch.disabled = this.show.disabled = false;
    this.app.stage.work.length = 0; this.pictured = false; this.tiles(); this.print(); this.score(); stage.dim(stage.power); this.words = voice.build(data); this.card.replaceChildren(el('h3', {}, `Build the ${data.name}`), el('p', {}, voice.BUILD), el('p.dim', {}, voice.SMALL)); if (this.app.name === 'build') this.pictures(); stage.touch(true);
  }
  add(o, x, y, z) { o.position.set(x, y, z); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); this.board.group.add(o); this.pieces.push(o); return o; }
  print() { const open = this.open(); this.board.paint({ places: open.length ? open.map(p => [this.letter.get(p.id), p]) : null, shadows: this.done }); this.signs(open.filter(p => p.strip)); }
  // the letters of the pin strips lie on small plates, because their outlines are full of gold rings
  signs(list) {
    if (this.plate) { this.board.group.remove(this.plate); this.waste(this.plate); this.plate = null; } if (!list.length) return; const [w, h] = this.board.data.size, S = 80, c = el('canvas', { width: S * list.length, height: S }), x = c.getContext('2d'), at = [], to = []; x.font = `800 ${S * 0.7}px Archivo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    list.forEach((p, i) => { x.fillStyle = colour('--bl-plate'); x.beginPath(); x.arc(S * (i + 0.5), S / 2, S * 0.48, 0, 7); x.fill(); x.fillStyle = colour('--bl-platetext'); x.fillText(this.letter.get(p.id), S * (i + 0.5), S * 0.54); for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { at.push(p.x - w / 2 + (a - 0.5) * 4.6, 0.3, p.y - h / 2 + (b - 0.5) * 4.6); to.push((i + a) / list.length, 1 - b); } });
    const g = new T.BufferGeometry(), map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding; g.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(to), 2)); this.plate = new T.Mesh(g, new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false })); this.plate.renderOrder = 5; this.board.group.add(this.plate);
  }
  tiles() {
    this.tray.replaceChildren(...this.left.map(t => { const c = el('canvas', { width: 168, height: 108, 'aria-hidden': 'true' }), b = el('button', { type: 'button', 'data-id': t.id, 'aria-pressed': 'false', onclick: () => { if (this.moved) { this.moved = false; return; } this.choose(this.part === t ? null : t); } }, c, el('span', {}, t.name)); return b; }));
  }
  tile(t) { return this.tray.querySelector(`[data-id="${CSS.escape(t.id)}"]`); }
  // the pictures in the tray come one per frame, so that nothing jerks
  pictures() { this.pictured = true; const { stage } = this.app; for (const t of this.left) stage.work.push(() => { const c = this.tile(t)?.querySelector('canvas'); if (!c) return; const p = this.whole(t); stage.snap(p, c, { az: -0.5, el: 0.7 }); this.waste(p); }); stage.touch(); }
  // a part together with the things that hang on it, for example the antenna of a radio module
  whole(t) { const b = this.board, g = b.piece(t); for (const f of b.things) if (f.fixed === t.id) { const p = b.piece(f); p.position.set(f.x - t.x, 0, f.y - t.y); g.add(p); } return g; }
  score() { this.time.textContent = clockText(this.seconds); this.count.textContent = `${this.total - this.left.length} of ${this.total}`; this.miss.textContent = this.wrong; const best = this.app.memory.best?.[this.board.data.id]; this.best.textContent = best ? `Best ${clockText(best)}` : ''; }
  run() { if (this.beat || this.over) return; let last = performance.now(); this.beat = setInterval(() => { const now = performance.now(); if (!document.hidden) this.seconds += Math.min(1, (now - last) / 1000); last = now; this.time.textContent = clockText(this.seconds); }, 500); }

  // ---- choose a part, find its place ----
  choose(t) {
    this.part = t; for (const b of this.tray.children) b.setAttribute('aria-pressed', b.dataset.id === t?.id); this.letters.replaceChildren(); this.show.textContent = t ? 'Show me this one' : 'Show me the next one'; if (!t) return; this.run(); const goal = this.place.get(t.id); this.words = voice.seek(goal); this.card.replaceChildren(el('h3', {}, goal.name), el('p', {}, voice.SEEK), el('p.dim', {}, `The outline is ${Math.round(t.w)} by ${Math.round(t.h)} mm.`));
    const [w, h] = this.board.data.size, where = p => `${p.y < h / 3 ? 'top' : p.y > h * 2 / 3 ? 'bottom' : 'middle'} ${p.x < w / 3 ? 'left' : p.x > w * 2 / 3 ? 'right' : 'centre'}, ${Math.round(p.w)} by ${Math.round(p.h)} millimetres`; this.letters.append(...[...this.letter].filter(([id]) => !this.done.has(id)).map(([id, l]) => { const p = this.board.things.find(x => x.id === id); return el('button', { type: 'button', 'aria-label': `Place ${l}: ${where(p)}`, onclick: () => this.try(t, p) }, l); })); if (this.keys) this.letters.firstChild?.focus();
  }
  // somebody works with the keyboard: the focus then goes along from the tray to the letters and back
  get keys() { const a = document.activeElement; return this.box.contains(a) && a.matches(':focus-visible'); }
  // with a part in the hand, the key of a letter puts it there
  type(e) { const b = this.part && !e.ctrlKey && !e.metaKey && !e.altKey && [...this.letters.children].find(x => x.textContent.toLowerCase() === e.key.toLowerCase()); if (b) { e.preventDefault(); b.click(); } }
  open() { return this.left.map(t => this.place.get(t.id)); }
  // the free place at a point of the board, x and y in the millimetres of the data
  at(x, y, t) {
    let best = null, near = 1e9; for (const p of this.open()) { const dx = Math.max(0, Math.abs(x - p.x) - p.w / 2), dy = Math.max(0, Math.abs(y - p.y) - p.h / 2), d = Math.hypot(dx, dy) + Math.hypot(x - p.x, y - p.y) * 0.12 + p.w * p.h * 0.0012, good = t && alike(t, p) && Math.hypot(x - p.x, y - p.y) < 5 + Math.min(t.w, t.h) * 0.4; if (good) return p; if (d < near) { near = d; best = p; } } return near < 5 ? best : null;
  }
  spot(x, y, high = 0) { const p = this.app.stage.ground(x, y, this.high + high), [w, h] = this.board.data.size; return p && [p.x + w / 2, p.z + h / 2, p]; }
  try(t, p, from) {
    this.run(); if (alike(t, p)) { this.set(t, p, from); return true; } this.wrong++; const n = (this.fails.get(t.id) ?? 0) + 1; this.fails.set(t.id, n); this.score(); const goal = this.place.get(t.id); this.app.say(n > 1 ? `Not there. Look at place ${this.letter.get(goal.id)}.` : `Place ${this.letter.get(p.id)} has another shape. Compare the size of the outline.`, 'bad'); if (n > 1) this.point(goal); this.shake(t, p, from); return false;
  }
  // what a part is good for
  tell(t) { this.words = voice.part(t); this.card.replaceChildren(el('h3', {}, t.name), t.strip ? el('p', {}, voice.strip(t.rows)) : el('p', {}, el('b', {}, t.line), ' ', t.text)); }
  // snaps in
  set(t, p, from) {
    const { stage } = this.app, keys = this.keys, [w, h] = this.board.data.size, own = this.place.get(t.id); if (own !== p) { const other = this.left.find(x => this.place.get(x.id) === p); this.place.set(other.id, own); this.place.set(t.id, p); const s = this.tile(other)?.querySelector('span'); if (s) s.textContent = own.name; }
    const x = p.x - w / 2, z = p.y - h / 2, o = this.add(from ?? this.whole(t), x, 0, z), a = from ? from.userData.at : [x + 34, 46, z + 26], at = [a[0], a[1], a[2]]; this.left = this.left.filter(q => q !== t); this.done.add(p.id); this.tile(t)?.remove(); this.part = null; this.letters.replaceChildren(); this.show.textContent = 'Show me the next one'; this.point(null); stage.dim(stage.power);
    stage.tween(from ? 260 : 620, k => { const down = k < 0.75 ? k / 0.75 : 1 - Math.sin((k - 0.75) / 0.25 * Math.PI) * 0.04; o.position.set(at[0] + (x - at[0]) * Math.min(1, k * 1.25), at[1] * (1 - down), at[2] + (z - at[2]) * Math.min(1, k * 1.25)); stage.shade = true; }, () => { o.position.set(x, 0, z); this.print(); stage.touch(true); if (this.auto) setTimeout(() => this.auto && this.help(), still ? 0 : 120); });
    this.tell(p); this.score(); if (!this.left.length) this.finish(); if (keys) this.tray.querySelector('button')?.focus();
  }
  shake(t, p, from) { const { stage } = this.app, b = this.board, [w, h] = b.data.size, o = from ?? this.whole(t), x = p.x - w / 2, z = p.y - h / 2; b.group.add(o); stage.dim(stage.power); this.held = null; stage.tween(420, k => { o.position.set(x + Math.sin(k * Math.PI * 6) * 2.6 * (1 - k), 9, z); }, () => { b.group.remove(o); this.waste(o); stage.touch(true); }); }
  help() { const t = this.part ?? this.left[0]; if (!t) return; this.helped++; this.run(); this.set(t, this.place.get(t.id)); }
  finish() {
    this.over = true; clearInterval(this.beat); this.beat = 0; this.auto = false; this.watch.textContent = 'Watch it being built'; this.watch.disabled = this.show.disabled = true; const { app } = this, { data } = this.board, id = data.id, sec = this.seconds = Math.max(1, Math.floor(this.seconds)), lamp = data.parts.find(p => p.type === 'led' && !p.under && /power/i.test(p.name)); if (lamp) this.shine(lamp);
    if (!this.helped) { const best = app.memory.best ??= {}, first = !best[id]; if (first || sec < best[id]) { best[id] = sec; app.keep(); } window.apnamaProgress?.challenge(`board-build-${id}`); app.say(`Finished in ${clockText(sec)} with ${this.wrong} wrong ${this.wrong === 1 ? 'try' : 'tries'}.`, 'good'); } else app.say('The board is complete. Now try it without help.', 'good'); this.score();
    this.tray.replaceChildren(el('div.bl-end', {}, el('button.pri', { type: 'button', onclick: () => app.go('explore') }, 'Learn its pins'), el('button', { type: 'button', onclick: () => app.go('wire') }, 'Connect it')));
  }
  shine(p) { const [w, h] = this.board.data.size, s = new T.Sprite(new T.SpriteMaterial({ map: glow(), color: '#7dff9b', blending: this.app.stage.dark ? T.AdditiveBlending : T.NormalBlending, depthWrite: false, toneMapped: false, transparent: true })); s.position.set(p.x - w / 2, p.z + 0.6, p.y - h / 2); this.lit = s; this.board.group.add(s); this.app.stage.tween(900, k => { s.scale.setScalar(0.1 + 9 * k); }); }

  // ---- the outline that shines: hint, or the place under the part in the hand ----
  point(p, soft) {
    if (this.pointed === p) return; this.pointed = p; this.mark ??= new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: colour('--warm'), transparent: true, toneMapped: false, depthTest: false, side: T.DoubleSide })); this.mark.renderOrder = 7; this.mark.visible = !!p; this.soft = soft; this.app.stage.touch(); if (!p) return;
    const [w, h] = this.board.data.size, f = new Faces(), X = p.w / 2 + 0.7, Z = p.h / 2 + 0.7, t = 0.7, up = [0, 1, 0], bar = (x0, z0, x1, z1) => f.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], up); bar(-X, -Z, X, -Z + t); bar(-X, Z - t, X, Z); bar(-X, -Z + t, -X + t, Z - t); bar(X - t, -Z + t, X, Z - t); this.mark.geometry.dispose(); this.mark.geometry = f.done(); this.mark.position.set(p.x - w / 2, 0.15, p.y - h / 2); this.board.group.add(this.mark);
  }
  frame(t) { if (!this.mark?.visible) return false; this.mark.material.opacity = this.soft || still ? 1 : 0.55 + 0.45 * Math.sin(t * 7); return !this.soft && !still; }

  // ---- finger and mouse: from the tray to the board ----
  dragging() {
    let t = null, x0 = 0, y0 = 0, finger = false; const move = e => {
      if (!t) return; const far = Math.hypot(e.clientX - x0, e.clientY - y0); if (!this.held && far > (finger ? 10 : 5) && (!finger || Math.abs(e.clientY - y0) > Math.abs(e.clientX - x0))) { this.moved = true; if (this.part !== t) this.choose(t); this.hold(t, e.target.closest('button') ?? this.tile(t)); } if (this.held) { e.preventDefault(); this.carry(e.clientX, e.clientY - (finger ? 58 : 0)); }
    };
    this.tray.addEventListener('pointerdown', e => { const b = e.target.closest('button[data-id]'); if (!b || e.button > 0) return; t = this.left.find(q => q.id === b.dataset.id); [x0, y0, finger] = [e.clientX, e.clientY, e.pointerType !== 'mouse']; this.moved = false; b.setPointerCapture(e.pointerId); }); this.tray.addEventListener('pointermove', move);
    const up = e => { if (this.held && e.type === 'pointerup') this.let(); else this.release(); t = null; setTimeout(() => { this.moved = false; }, 0); }; this.tray.addEventListener('pointerup', up); this.tray.addEventListener('pointercancel', up); this.tray.addEventListener('dragstart', e => e.preventDefault());
  }
  hold(t, tile) { const o = this.whole(t), { stage } = this.app; o.visible = false; this.board.group.add(o); stage.dim(stage.power); const c = tile.querySelector('canvas'), copy = el('canvas.bl-ghost', { width: c.width, height: c.height, 'aria-hidden': 'true' }); copy.getContext('2d').drawImage(c, 0, 0); document.body.append(copy); this.held = { t, o, copy }; }
  carry(cx, cy) {
    const { stage } = this.app, r = stage.canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, h = this.held, inside = x > 0 && y > 0 && y < r.height && x < r.width - stage.free.right; h.copy.style.transform = `translate(${cx - 70}px, ${cy - 45}px)`; h.copy.hidden = inside; h.o.visible = inside; h.spot = null; if (!inside) { this.point(null); stage.touch(true); return; }
    const p = this.spot(x, y, 6); if (!p) return; const on = this.at(p[0], p[1], h.t); h.o.position.set(p[2].x, 6, p[2].z); h.o.userData.at = [p[2].x, 6, p[2].z]; h.spot = on; h.near = p; this.point(on, true); stage.touch(true);
  }
  let() { const { t, o, copy, spot } = this.held; copy.remove(); this.point(null); if (spot) { this.held = null; this.try(t, spot, o); } else this.release(); }
  release() { if (!this.held) return; const { o, copy } = this.held; copy.remove(); this.board.group.remove(o); this.waste(o); this.held = null; this.point(null); this.app.stage.touch(true); }

  tap(x, y) {
    const p = this.spot(x, y), { app } = this; if (!p) return; if (this.part) { const on = this.at(p[0], p[1], this.part); if (on) this.try(this.part, on); else app.say('Tap one of the outlines on the board.'); return; }
    const hit = this.board.things.filter(t => this.done.has(t.id) && Math.abs(p[0] - t.x) < t.w / 2 + 1 && Math.abs(p[1] - t.y) < t.h / 2 + 1).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (hit) this.tell(hit); else if (this.left.length) app.say('Choose a part from the tray first.');
  }
}
