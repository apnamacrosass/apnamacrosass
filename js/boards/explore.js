// Explore: turn the board, switch on kinds of pins, tap a part or a pin, find a pin by its name. Everything is also there as text.
import { $, el, again, still } from '../kit.js';
import { LAYERS, KIND } from './boards.js';
import { Marks } from './marks.js';
import * as voice from './voice.js';
import { listen } from './listen.js';
import { hush } from '../say.js';
const T = window.THREE, HOVER = 26;                                                    // height of a board that lies upside down
const press = (on, props, ...kids) => el('button', { type: 'button', 'aria-pressed': String(on), ...props }, ...kids);

export class Explore {
  constructor(app) {
    this.app = app; this.name = 'explore'; this.on = []; this.print = true; this.names = true; const box = $('#p-explore');
    this.switches = Object.fromEntries(Object.entries(LAYERS).map(([k, [name]]) => [k, press(false, { onclick: () => this.toggle(k), style: `--k: var(--l-${k})` }, el('i', { 'aria-hidden': 'true' }), name, el('span'))]));
    this.show = { print: press(true, { onclick: () => { this.print = !this.print; this.board?.paint({ marks: this.print }); this.state(); } }, 'Print'), names: press(true, { onclick: () => { this.names = !this.names; this.state(); } }, 'Pin names') };
    this.find = el('input', { type: 'search', id: 'blfind', autocomplete: 'off', placeholder: 'D9, SDA, ground …', oninput: () => this.search(), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); this.found?.[0] !== undefined && this.pin(this.found[0]); } } }); this.hits = el('div.bl-hits', { role: 'group', 'aria-label': 'Pins that fit' });
    this.card = el('div.bl-card', { 'aria-live': 'polite' }); this.parts = el('div.bl-list'); this.pinlist = el('div.bl-list'); this.facts = el('dl.bl-facts'); this.source = el('p.dim');
    box.append(this.card, listen(() => this.words), el('div.bl-group', {}, el('h3', {}, 'Light up'), el('div.bl-layers', { role: 'group', 'aria-label': 'Light up kinds of pins' }, ...Object.values(this.switches)), el('div.bl-layers', { role: 'group', 'aria-label': 'Show on the board' }, this.show.print, this.show.names)),
      el('div.bl-group', {}, el('label', { for: 'blfind' }, 'Find a pin'), this.find, this.hits), this.fold('Facts', this.facts, this.source), this.fold('All parts', this.parts), this.fold('All pins', this.pinlist)); again(() => { if (this.marks) this.state(); });
  }
  fold(name, ...kids) { return el('details.bl-fold', {}, el('summary', {}, name), ...kids); }

  async enter(from) {
    const b = this.board = await this.app.focus(); this.marks?.dispose(); this.marks = new Marks(b); this.found = null; this.find.value = ''; this.hits.replaceChildren();
    if (this.wish) { this.on = [this.wish]; } b.paint({ marks: this.print }); this.write(b.data); this.state(true); this.pose(from); if (this.wish) this.about(this.wish); else this.nothing(true); this.wish = null;
  }
  // the other boards rest, the chosen one turns so that its USB plug points away: pin names can then be read from left to right
  pose(from) { const { app, board } = this, { stage } = app, a = board.data.pose ?? -Math.PI / 2; app.settle(a); board.group.visible = true; board.group.position.y = this.base; board.group.rotation.set(0, from === 'choose' ? a + 0.6 : a, 0); this.over = false; $('#blflip').textContent = 'Other side'; stage.limits = { el: [0.12, 1.54], far: [70, 620], range: [-60, 60, -60, 60] }; if (from === 'choose' && !still) stage.tween(800, t => { board.group.rotation.y = a + 0.6 * (1 - t); stage.shade = true; }); this.view(from ? 800 : 0); stage.aim(0, 0, 0, 0.62); }
  get base() { return this.app.room.TOP + this.board.lift + this.board.data.thick; }
  leave() { hush(); if (!this.board) return; this.stay?.(); this.board.only(null); this.board.group.visible = false; this.marks.dispose(); this.marks = null; this.picked = null; }
  home() { if (this.over) this.flip(); else this.view(700); }
  view(ms) { const { stage } = this.app, { data } = this.board, [w, h] = data.size, side = this.names ? this.marks.reach : 4, y = this.over ? HOVER : this.base, tall = under => Math.max(3, ...data.parts.map(p => (!!p.under === under ? p.z : 0))), high = Math.max(9, tall(this.over)), low = this.over ? tall(false) : 3, X = data.pose === 0 ? w / 2 + 4 : h / 2 + side, foot = this.names && !this.small && data.headers.some(q => q.dy && !q.quiet && !q.inner) ? side : 4, box = new T.Box3(new T.Vector3(-X, y - low, data.pose === 0 ? -h / 2 - 3 : -w / 2 - 5), new T.Vector3(X, y + high, data.pose === 0 ? h / 2 + side : w / 2 + foot)); stage.go(stage.fit(box, 0, this.small ? 1.32 : 1.12, 0.96), ms); }
  size() { if (this.marks) { this.state(); this.view(0); } }
  // turns the board over like a page, so that the USB plug stays where it is. then: what to do when it lies still
  flip(then) {
    const { stage } = this.app, g = this.board.group, axis = this.board.data.pose === 0 ? 'z' : 'x', from = g.rotation[axis], y = g.position.y, to = this.over ? 0 : Math.PI, goal = this.over ? this.base : HOVER; this.over = !this.over; this.app.tag(null); this.stay?.(); g.rotation.order = 'YXZ';
    this.stay = stage.tween(900, t => { g.rotation[axis] = from + (to - from) * t; g.position.y = y + (goal - y) * t + Math.sin(t * Math.PI) * 26; stage.shade = true; }, () => { g.updateMatrixWorld(); then?.(); }); this.marks.plates.visible = this.names && !this.over; $('#blflip').textContent = this.over ? 'Upper side' : 'Other side'; this.view(900);
  }

  // ---- switches ----
  toggle(k) { if (!this.marks) return; this.on = this.on.includes(k) ? this.on.filter(x => x !== k) : [...this.on, k]; this.found = null; this.find.value = ''; this.hits.replaceChildren(); if (this.over) this.flip(); this.state(true); if (this.on.includes(k)) this.about(k); else if (!this.on.length) this.nothing(); }
  state(grow) {
    if (!this.marks) return;                                                                            // the board is still being loaded
    const { stage } = this.app, { data } = this.board, count = k => this.marks.pins.filter(p => data.pins[p.name]?.use.includes(k)).length; for (const [k, b] of Object.entries(this.switches)) { const n = count(k); b.setAttribute('aria-pressed', this.on.includes(k)); b.lastChild.textContent = n; b.disabled = !n; } this.show.print.setAttribute('aria-pressed', this.print); this.show.names.setAttribute('aria-pressed', this.names);
    const only = this.found ? new Set(this.found) : null, show = this.on.length || only; this.small = stage.w < 600; this.turned = Math.cos(stage.view.az) < 0; this.marks.label({ names: this.names && !this.over, kinds: this.on, flip: this.turned, size: this.small ? 2.2 : data.size[0] > 75 ? 1.45 : 1, brief: this.small }); this.stop?.(); if (grow && show && !still) this.stop = stage.tween(420, t => this.marks.light(this.on, t, only)); else this.marks.light(this.on, 1, only); if (!this.picked) this.board.only(show ? 'none' : null); stage.touch();
  }
  frame() { if (this.marks && this.names && this.turned !== Math.cos(this.app.stage.view.az) < 0) this.state(); return false; }

  // ---- choosing ----
  tap(x, y, finger) {
    const { stage } = this.app, b = this.board; let best = finger ? 24 : 15, hit = -1; if (!this.over) this.marks.pins.forEach((p, i) => { const [a, c] = stage.project(b.group.localToWorld(p.at.clone())), d = Math.hypot(a - x, c - y); if (d < best) { best = d; hit = i; } }); const part = this.under(x, y); if (hit >= 0 && (!part || part.strip || best < 9)) this.pin(hit); else if (part) this.part(part); else this.nothing(true);
  }
  under(x, y) { const { stage } = this.app, b = this.board, ray = stage.ray(x, y), back = new T.Matrix4().copy(b.group.matrixWorld).invert(); ray.applyMatrix4(back); let best = null, near = 1e9; const p = new T.Vector3(); for (const t of b.things) { if (!t.strip && !!t.under !== this.over) continue; const box = b.box(t, this.over); if (t.w < 5 || t.h < 5) box.expandByScalar(0.7); if (ray.intersectBox(box, p)) { const d = p.distanceTo(ray.origin); if (d < near) { near = d; best = t; } } } return best; }
  hover(x, y) { const c = this.app.stage.canvas; if (x === null || x === undefined) { c.style.cursor = ''; return; } c.style.cursor = this.under(x, y) ? 'pointer' : 'grab'; }
  pin(i) {
    const p = this.marks.pins[i], d = this.board.data.pins[p.name] ?? { use: [], text: '' }, title = this.title(p.name), no = p.row.no && p.row.no + p.i * p.row.step; this.picked = p.key; this.marks.mark(i); this.board.only(this.on.length || this.found ? 'none' : null); this.hang(p.key, p.at, title, d.use.map(u => KIND[u]).join(', '), false);
    this.words = voice.pin(this.board.data, p.name); this.card.replaceChildren(el('h3', {}, `Pin ${title}`), el('p.bl-uses', {}, ...d.use.map(u => el('span', { style: `--k: var(--l-${u})` }, d.as?.[u] ? `${KIND[u]} ${d.as[u]}` : KIND[u]))), el('p', {}, d.text)); if (no) this.card.append(el('p.dim', {}, `Place ${no} of ${this.marks.pins.filter(q => q.row.no).length} on the pin strips. Some guides call it “pin ${no}”.`)); this.press();
  }
  part(t) {
    const b = this.board, side = t.strip ? this.over : !!t.under, box = b.box(t, side), top = box.getCenter(new T.Vector3()); top.y = side ? box.min.y : box.max.y; this.picked = t.id; this.marks.mark(null); b.only(t.id); this.hang(t.id, top, t.name, t.strip ? '' : t.line, side);
    this.words = voice.part(t); this.card.replaceChildren(el('h3', {}, t.name), t.strip ? el('p', {}, voice.strip(t.rows)) : el('p', {}, el('b', {}, t.line), ' ', t.text)); if (t.strip) this.card.append(el('p.dim', {}, `Pins: ${t.rows.flatMap(q => q.pins).map(n => this.title(n)).join(', ')}`)); this.press(); this.app.stage.touch();
  }
  // the label on a thing. Lies the thing on the other side, the board turns over first.
  hang(key, at, name, text, side) { const put = () => { if (this.picked === key) this.app.tag(this.board.group.localToWorld(at.clone()), name, text); }; if (side !== this.over) this.flip(put); else put(); }
  about(k) { const names = [...new Set(this.marks.pins.filter(p => this.board.data.pins[p.name]?.use.includes(k)).map(p => this.title(p.name)))]; this.clear(); this.words = voice.layer(k); this.card.replaceChildren(el('h3', {}, `${LAYERS[k][0]} pins`), el('p', {}, LAYERS[k][1]), el('p.dim', {}, names.length ? names.join(', ') : 'This board has none.')); }
  nothing(quiet) { this.clear(); const d = this.board.data; if (quiet && this.on.length) { this.about(this.on.at(-1)); return; } this.words = voice.board(d); this.card.replaceChildren(el('h3', {}, d.name), el('p', {}, d.line), el('p.dim', {}, voice.HOW)); }
  clear() { this.picked = null; this.marks.mark(null); this.app.tag(null); this.board.only(this.on.length || this.found ? 'none' : null); this.press(); }
  press() { for (const b of this.parts.children) b.setAttribute('aria-pressed', b.dataset.id === this.picked); for (const b of this.pinlist.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.key === this.picked); }
  title(n) { return voice.title(this.board.data, n); }

  // ---- text ----
  write(d) {
    this.facts.replaceChildren(...d.facts.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))); this.source.replaceChildren('Source: ', el('a', { href: d.source[1], rel: 'noopener', target: '_blank' }, d.source[0]));
    this.parts.replaceChildren(...this.board.things.map(t => el('button', { type: 'button', 'data-id': t.id, 'aria-pressed': 'false', onclick: () => this.part(t) }, el('b', {}, t.name), el('span', {}, t.strip ? `${t.rows.reduce((a, q) => a + q.n, 0)} ${t.type}` : `${t.under ? 'On the other side. ' : ''}${t.line}`))));
    let i = 0; this.pinlist.replaceChildren(...d.headers.map(q => el('div.bl-row', {}, el('h4', {}, q.name), ...q.pins.map(n => { const k = i++; return el('button', { type: 'button', 'data-key': this.marks.pins[k].key, 'aria-pressed': 'false', onclick: () => this.pin(k) }, this.title(n)); }))));
  }
  search() {
    if (!this.marks) return;
    const s = this.find.value.trim().toLowerCase().replace(/^(pin|gpio)\s*/, ''), { data } = this.board; if (!s) { this.found = null; this.hits.replaceChildren(); this.state(); return; }
    const word = (p) => { const d = data.pins[p.name] ?? { use: [], text: '' }, names = [p.name, this.title(p.name), ...Object.values(d.as ?? {})].map(x => x.toLowerCase()); return names.includes(s) || names.includes(`d${s}`) || names.includes(`io${s}`) || names.includes(`gp${s}`) || names.includes(`gpio${s}`) || names.includes(`p${s}`) ? 3 : names.some(n => n.startsWith(s)) ? 2 : d.use.some(u => KIND[u].toLowerCase().startsWith(s)) ? 1 : names.some(n => n.includes(s)) || (s.length > 3 && d.text.toLowerCase().includes(s)) ? 0.5 : 0; }, all = this.marks.pins.map((p, i) => [word(p), i]).filter(([n]) => n), top = Math.max(0, ...all.map(a => a[0])); this.found = all.filter(a => a[0] >= Math.min(top, 1) && (top < 3 || a[0] === 3)).map(a => a[1]);
    this.hits.replaceChildren(...(this.found.length ? this.found.slice(0, 24).map(i => el('button', { type: 'button', onclick: () => this.pin(i) }, this.title(this.marks.pins[i].name))) : [el('p.dim', {}, 'No pin has this name. Try a number, SDA, TX or ground.')])); this.clear(); if (this.over) this.flip(); this.state(true);
  }
}
