// Choose: eight boards on turning discs. The ring turns by swipe, arrows or keys, the board in front stands in the light.
import { $, el, still, clamp } from '../kit.js';
import { BOARDS, load } from './boards.js';
const PI = Math.PI, N = BOARDS.length, near = (a, b) => { let d = (a - b) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return d; };

export class Choose {
  constructor(app) {
    this.app = app; this.name = 'choose'; this.at = this.goal = BOARDS.indexOf(app.id); this.spin = 0.5; this.shown = []; const box = $('#p-choose');
    this.title = el('h2', {}, '\u00a0'); this.line = el('p', {}, '\u00a0'); this.row = el('div.bl-names', { role: 'group', 'aria-label': 'All boards' }); this.keys = BOARDS.map((id, i) => el('button', { type: 'button', onclick: () => this.to(i) }, '…')); this.row.append(...this.keys); BOARDS.forEach((id, i) => load(id).then(d => { this.keys[i].textContent = d.short ?? d.name; }).catch(() => {}));
    box.append(el('div.bl-name', { 'aria-live': 'polite' }, this.title, this.line), el('div.bl-acts', {}, el('button.pri', { type: 'button', onclick: () => app.go('explore') }, 'Explore this board'), el('button', { type: 'button', onclick: () => app.go('build') }, 'Build it from parts'), el('button', { type: 'button', onclick: () => app.go('wire') }, 'Connect it')), this.row); this.fill();
  }
  // the front board first, then its neighbours; one per picture, so that the page never stands still
  async fill() {
    const order = [0, 1, -1, 2, -2, 3, -3, 4].map(d => ((this.goal + d) % N + N) % N); for (const i of order) { let d; try { d = await load(BOARDS[i]); } catch { continue; } if (i === this.goal) this.write(); await new Promise(r => setTimeout(r, still ? 0 : 30));
      const { app } = this, b = app.makeBoard(d, { scale: 11, under: false }), s = app.ring.spots[i], [w, h] = d.size; b.group.position.y = app.room.TOP + b.lift + d.thick; b.group.rotation.y = this.spin + i * 0.9; b.print.receiveShadow = false; b.group.visible = app.name === 'choose' || BOARDS[i] !== app.id; s.add(b.group); const dark = s.userData.shadow; dark.scale.set((w + 9) * 128 / 78, 1, (h + 9) * 128 / 78); dark.visible = true; this.shown[i] = b; app.stage.dim(app.stage.power); app.stage.touch(true); }
  }
  write() { const id = BOARDS[(Math.round(this.goal) % N + N) % N]; if (this.app.name === 'choose') { this.app.id = this.app.memory.board = id; this.app.keep(); } this.keys.forEach((k, i) => k.setAttribute('aria-pressed', BOARDS[i] === id)); load(id).then(d => { if (BOARDS[(Math.round(this.goal) % N + N) % N] !== id) return; this.title.textContent = d.name; this.line.textContent = d.line; if (this.app.name === 'choose') $('#blcanvas').setAttribute('aria-label', `${d.name} on a turning disc, seven other boards behind it. Use the arrow buttons to see the next one.`); }).catch(() => { this.title.textContent = id; }); }
  step(d) { this.goal = Math.round(this.goal) + d; this.write(); this.app.stage.touch(); }
  to(i) { this.goal = Math.round(this.goal) + near(i, Math.round(this.goal)); this.write(); this.app.stage.touch(); }

  enter(from) {
    const { app } = this, { stage } = app; app.ring.all.visible = true; app.ring.only(null); for (const b of this.shown) if (b) b.group.visible = true; if (app.board) app.board.group.visible = false; const i = BOARDS.indexOf(app.id); this.goal = this.at + near(i, this.at); if (!from) this.at = this.goal; this.write(); stage.limits.el = [0.2, 1.2]; this.size(from ? 800 : 0); stage.aim(0, 0, 0);
  }
  size(ms = 0) { const { stage, room } = this.app, T = window.THREE, wide = stage.w / stage.h > 1.3, r = room.DISC, box = new T.Box3(new T.Vector3(-r, 0, -r), new T.Vector3(r, wide ? 30 : 24, r)); stage.go(stage.fit(box, 0, wide ? 0.44 : 0.6, wide ? 0.98 : 0.97), ms); }

  swipe(dx) { this.at -= dx / Math.max(150, this.app.stage.w * 0.36); this.speed = dx; this.free = true; this.app.stage.touch(); }
  swiped() { this.free = false; const go = clamp(-this.speed / 9, -1, 1), next = Math.round(this.at + (Math.abs(this.speed) > 2 ? go * 0.7 : 0)); this.goal = next; this.write(); }
  tap(x, y) { const { stage, room } = this.app, p = stage.ground(x, y, room.TOP + 6); if (!p) return; const a = Math.atan2(p.x, p.z + room.RING), far = Math.hypot(p.x, p.z + room.RING); if (Math.abs(far - room.RING) > room.DISC + 6) return; const d = Math.round(a / (2 * PI / N)); if (d === 0) this.app.go('explore'); else this.step(d); }
  frame(t, step) {
    if (!this.free) { const d = this.goal - this.at; if (Math.abs(d) > 1e-4) this.at += still ? d : d * (1 - Math.exp(-step * 6.5)); else this.at = this.goal; } const { ring } = this.app; ring.group.rotation.y = -this.at * 2 * PI / N; if (!still) this.spin += step * 0.26;
    ring.spots.forEach((s, i) => { const b = this.shown[i], front = Math.abs(near(i, this.at)) < 0.6; s.userData.shadow.visible = !!b; if (!b) return; b.group.rotation.y = this.spin + i * 0.9; s.userData.shadow.rotation.y = b.group.rotation.y; for (const m of [b.print, b.body]) m.castShadow = front; }); this.app.stage.shade = true; return !still || Math.abs(this.goal - this.at) > 1e-4;
  }
}
