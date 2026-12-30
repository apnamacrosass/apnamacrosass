// The picture on the page: canvas, camera, dots with names, and fingers that turn, tap and drag.
import { el, clamp, still } from '../kit.js';
import { Kit } from './things.js';
import { Painter, LOOKS } from './paint.js';
import { HOME, fit } from './view.js';
import { dot } from './shapes.js';

const theme = () => document.documentElement.dataset.bg ?? 'dark';
const rows = p => p.wiring.map(([part, leg, pin, colour]) => ({ part, leg, pin, colour }));
// Builds the scene of a project. Returns what the painter needs and update(world, rig, time, step).
export function build(p) { const k = new Kit({ size: p.plate, used: p.wiring.map(r => r[2]) }), update = p.scene(k); k.wires(rows(p)); return { k, scene: k.scene, update }; }
// A picture of the project for the course bar, with nothing running or with the pose that the project names
export function thumb(p, canvas, w, h) {
  const { scene, update } = build(p), pose = p.pose ?? {}, world = { ...structuredClone(p.world), ...pose.world }, none = Array(40).fill(0), ratio = Math.min(2, devicePixelRatio || 1);
  const rig = { world, out: pin => pose.out?.[pin] ?? 0, read: () => 0, since: () => null, beeps: [], mem: {}, time: 0, running: false, serial: '', io: { level: none, hz: none, pwm: none, deg: {}, leds: {}, pixels: null, mqtt: [], page: null, ...pose.io } };
  for (let i = 0; i < 3; i++) update(world, rig, 0.4, 1); scene.time = 0.4; canvas.width = w * ratio; canvas.height = h * ratio; const paint = new Painter(canvas), draw = () => { paint.dress(LOOKS[theme()]); scene.moved = true; paint.frame(scene, fit(scene, w, h, { ...HOME, pad: [3, 3, 3, 3] }), w, h, ratio); }; draw(); return draw;
}
// One part alone, for the parts box
const BANDS = { ohm: ['#f0812a', '#f0812a', '#7a4a2a'], ohm10: ['#7a4a2a', '#2a2440', '#f0812a'], ohm1: ['#7a4a2a', '#2a2440', '#d8283c'], ohm2: ['#d8283c', '#2a2440', '#d8283c'] };
export function icon(kind, canvas, w = 74, h = 58) {
  const k = new Kit(), ratio = Math.min(2, devicePixelRatio || 1); k.scene.plate = null;
  const DRAW = { bare: () => k.board([0, 0], { base: false }), cable: () => { k.board([0, 0], { base: false }); const u = k.usb(); k.scene.items = k.scene.items.filter(i => i.g === u.plug); k.scene.ropes = []; }, ...Object.fromEntries(Object.entries(BANDS).map(([name, bands]) => [name, () => k.ohm(k.group('x', [0, 0]), 0, 0, 0, [...bands, 'gold'])])), jumper: () => { ['red', 'yellow', 'green'].forEach((c, i) => { const g = k.group('x', [0, i * 6]); g.box(-12, -1.2, 0, 7, 2.6, 2.6, 'black'); g.box(16, -1.2, 0, 7, 2.6, 2.6, 'black'); k.rope([-5, i * 6, 1.4], [1, 0, 0.6], [16, i * 6, 1.4], [-1, 0, 0.6], c, { low: 1 }); }); } };
  const [name, n] = kind.split(':'); (DRAW[name] ?? (() => k[name]('x', [0, 0], n ? { n: +n } : {})))(); const paint = new Painter(canvas); canvas.width = w * ratio; canvas.height = h * ratio; const draw = () => { paint.dress(LOOKS[theme()]); k.scene.moved = true; k.scene.time = 0; paint.frame(k.scene, fit(k.scene, w, h, { ...HOME, pad: [6, 6, 6, 6] }), w, h, ratio); }; draw(); return draw;
}

export class Stage {
  // on: { pick(part), act(control), hold(control, 0|1), slide(control, value) }
  constructor(box, on) {
    this.box = box; this.on = on; this.canvas = box.querySelector('canvas'); this.layer = box.querySelector('.es-dots'); this.paint = new Painter(this.canvas); this.now = { yaw: HOME.yaw, pitch: HOME.pitch, zoom: 1, mix: 0 }; this.goal = { yaw: HOME.yaw, zoom: 1, mix: 0 }; this.pad = [14, 14, 14, 14]; this.dots = [];
    new ResizeObserver(() => this.size()).observe(box); this.size(); this.hands();
  }
  size() { const r = this.box.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); this.w = Math.max(200, Math.round(r.width)); this.h = Math.max(200, Math.round(r.height)); this.ratio = k; this.canvas.width = this.w * k; this.canvas.height = this.h * k; this.dirty = true; }
  show(p, rig, names) {
    this.p = p; this.rig = rig; Object.assign(this, build(p)); this.part = null; this.last = ''; Object.assign(this.goal, { yaw: HOME.yaw, zoom: 1, mix: 0 }); Object.assign(this.now, { yaw: HOME.yaw, zoom: 1, mix: 0 }); this.to = null;
    this.layer.replaceChildren(...(this.dots = Object.keys(p.cards).filter(id => this.scene.spots.has(id)).map((id, i) => el('button.es-dot', { type: 'button', 'data-part': id, 'aria-label': `${i + 1} ${names[id]}`, onclick: () => this.on.pick(id) }, el('b', {}, String(i + 1)), ' ', el('span', {}, names[id]))))); this.sizes = null; this.dirty = true;
  }
  focus(id, pad) { this.part = id; this.scene.focus = id && this.p.wiring.some(r => r[0] === id) ? id : null; this.pad = pad ?? [14, 14, 14, 14]; if (id) { const s = this.scene.spots.get(id); this.to = s.g.world(s.p); Object.assign(this.goal, { zoom: 1.75, mix: 1 }); } else Object.assign(this.goal, { zoom: 1, mix: 0 }); for (const d of this.dots) d.classList.toggle('on', d.dataset.part === id); this.dirty = true; }
  turn(by) { this.goal.yaw += by; } zoom(by) { this.goal.zoom = clamp(this.goal.zoom * by, 0.8, 3.4); } whole() { Object.assign(this.goal, { yaw: Math.round((this.goal.yaw - HOME.yaw) / 360) * 360 + HOME.yaw, zoom: 1, mix: 0 }); }

  // called on every frame that somebody can see
  frame(t, dt) {
    const { scene, now, goal, p, rig } = this; if (!scene) return; scene.time = still ? 0.35 : t; this.update(rig.world, rig, scene.time, still ? 1 : dt);
    let moving = false; for (const k of ['yaw', 'zoom', 'mix']) { const d = goal[k] - now[k]; if (!d) continue; moving = true; now[k] = still || Math.abs(d) < (k === 'yaw' ? 0.06 : 0.002) ? goal[k] : now[k] + d * Math.min(1, dt * 7); }
    const n = p.night?.(rig.world) ?? 0; scene.night = n > 0.5 ? 0.2 + (n - 0.5) * 1.1 : 0; const look = n > 0.5 ? LOOKS.dark : LOOKS[theme()]; let changed = this.dirty || moving || scene.moved || scene.lit || scene.busy || this.look !== look || this.dusk !== scene.night;
    for (const i of scene.items) if (i.was !== i.c || i.wasGlow !== i.glow || i.wasAlpha !== i.alpha) { changed = true; i.was = i.c; i.wasGlow = i.glow; i.wasAlpha = i.alpha; }
    if (!changed) return; this.dirty = false; this.look = look; this.dusk = scene.night; scene.busy = scene.lit = false; this.box.classList.toggle('night', n > 0.5);
    this.view = fit(scene, this.w, this.h, { yaw: now.yaw, pitch: now.pitch, zoom: now.zoom, to: this.to, mix: now.mix, pad: this.pad }); this.paint.dress(look); this.paint.frame(scene, this.view, this.w, this.h, this.ratio); this.place();
  }
  // Dots sit on their part and move apart when they would touch. A name appears only where there is room for it.
  place() {
    const { view, scene, w, h } = this, at = this.dots.map(d => { const s = scene.spots.get(d.dataset.part), q = s.g.world(s.p); return { d, x: view.x + dot(q, view.r) * view.scale, y: view.y - dot(q, view.u) * view.scale, off: s.g.hidden }; });
    for (let round = 0; round < 6; round++) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const a = at[i], b = at[j], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, need = 31 - l; if (need > 0) { a.x -= dx / l * need / 2; a.y -= dy / l * need / 2; b.x += dx / l * need / 2; b.y += (dy || 1) / l * need / 2; } }
    const key = at.map(a => `${a.x | 0},${a.y | 0}`).join(); if (key === this.last) return; this.last = key; this.sizes ??= this.dots.map(d => d.lastChild.offsetWidth); const taken = at.map(a => [a.x - 15, a.y - 15, a.x + 15, a.y + 15]), free = r => r[0] > 4 && r[2] < w - 4 && !taken.some(t => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]);
    at.forEach((a, i) => { const out = a.off || a.x < 6 || a.x > w - 6 || a.y < 6 || a.y > h - 6, n = this.sizes[i] + 4, right = [a.x + 16, a.y - 13, a.x + 16 + n, a.y + 13], left = [a.x - 16 - n, a.y - 13, a.x - 16, a.y + 13], up = [a.x - n / 2, a.y - 41, a.x + n / 2, a.y - 16], down = [a.x - n / 2, a.y + 16, a.x + n / 2, a.y + 41], side = Object.entries({ r: right, l: left, u: up, d: down }).find(([, r]) => free(r)); if (side && !out) taken.push(side[1]); a.d.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`; a.d.dataset.side = side?.[0] ?? ''; a.d.hidden = out; });
  }

  hands() {
    const c = this.canvas; let act = null; const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, control = id => this.p.controls.find(k => k.id === id);
    c.addEventListener('pointerdown', e => {
      if (!this.scene || e.button) return; const [x, y] = at(e), g = this.scene.hit(x, y, 2); act = { x, y, g, yaw: this.goal.yaw, kind: 'tap' }; const k = g?.drag ? control(g.drag) : g?.act ? control(g.act) : null;
      if (k?.kind === 'range') act = { ...act, kind: 'slide', k, from: this.rig.world[k.id] }; else if (k?.kind === 'push') { act.kind = 'hold'; act.k = k; this.on.hold(k.id, 1); } try { c.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
    });
    c.addEventListener('pointermove', e => {
      const [x, y] = at(e); if (!act) { if (e.pointerType === 'mouse' && this.scene) c.style.cursor = this.scene.hit(x, y) ? 'pointer' : 'grab'; return; } const dx = x - act.x, dy = y - act.y;
      if (act.kind === 'slide') { const { k } = act, v = this.view; let part = dx / 190; if (k.path) { const [a, b] = k.path, d = [b[0] - a[0], b[1] - a[1], (b[2] ?? 0) - (a[2] ?? 0)], sx = dot(d, v.r) * v.scale, sy = -dot(d, v.u) * v.scale; part = (dx * sx + dy * sy) / (sx * sx + sy * sy); } act.moved = act.moved || Math.abs(dx) + Math.abs(dy) > 4; this.on.slide(k.id, clamp(act.from + part * (k.max - k.min), k.min, k.max)); }
      else if (act.kind === 'tap' && Math.abs(dx) > 7) act.kind = 'turn'; if (act.kind === 'turn') { this.goal.yaw = act.yaw - dx * 0.45; this.now.yaw = this.goal.yaw; this.dirty = true; }
    });
    const end = (e, ok) => { const a = act; act = null; if (!a) return; if (a.kind === 'hold') this.on.hold(a.k.id, 0); else if (ok && (a.kind === 'tap' || (a.kind === 'slide' && !a.moved))) { if (a.g?.act && control(a.g.act)) this.on.act(a.g.act); else this.on.pick(a.g?.part && a.g.part in this.p.cards ? a.g.part : null); } };
    c.addEventListener('pointerup', e => end(e, true)); c.addEventListener('pointercancel', e => end(e, false));
  }
}
