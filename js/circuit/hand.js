// Mouse, finger and keyboard on the board: put parts down, move them, draw wires, press buttons, pan and zoom.
import { PARTS, pinOf, boxOf, fresh } from './parts.js';
import { Ground, sketch, route, corners } from './route.js';
import { clamp } from '../kit.js';

export function hands(canvas, app) {
  const { view } = app, points = new Map(); let act = null, pinch = null;
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, near = touch => (touch ? 24 : 13) / view.k;
  const doc = () => app.doc, round = ([x, y]) => [Math.round(x), Math.round(y)];

  // ---- wires that are being drawn ----
  function begin(pin, held) { app.stopTool(); app.pick([]); app.draft = { from: pin, via: [], held, ground: new Ground(doc(), new Set(), [[-60, -60], [60, 60]].map(([x, y]) => [x + pinOf(doc().parts.get(pin[0]), pin[1]).x, y + pinOf(doc().parts.get(pin[0]), pin[1]).y])) }; if (!held) app.say(`Wire from ${view.nameOf(pin)}. ${app.touch ? 'Tap' : 'Click'} the second pin.`, 'Cancel'); }
  function lead(g, touch) {
    const d = app.draft, r = Math.max(near(touch), 0.8), pin = view.pinAt(g[0], g[1], r, d.from), wire = !pin && view.wireAt(g[0], g[1], r * 0.8), to = pin ? [pin.x, pin.y, pinOf(doc().parts.get(pin.pin[0]), pin.pin[1]).way] : wire ? [wire.x, wire.y, -1] : [...round(g), -1];
    d.end = pin ?? wire ?? null; app.aim = d.end ? { x: d.end.x, y: d.end.y, text: pin ? view.nameOf(pin.pin) : 'join this wire' } : null; const key = to.join(); if (key !== d.key) { d.key = key; const a = pinOf(doc().parts.get(d.from[0]), d.from[1]); d.path = (a.x === to[0] && a.y === to[1]) ? [] : sketch(doc(), d.from, d.via, to, d.ground); } view.draw();
  }
  function finish() {
    const d = app.draft, e = d.end; if (!e) return false; let to = e.pin; if (!to) { const w = doc().wires.get(e.wire); if (!w) return false; to = doc().split(e.wire, e.x, e.y); }
    const w = doc().connect(d.from, to, { c: app.ink, via: d.via, path: d.path }); if (!w) { doc().clean(); app.say('These two are already joined.'); } else app.tell(`Joined ${view.nameOf(d.from)} with ${view.nameOf(to)}`); app.draft = null; app.aim = null; app.hush(); app.changed('wires'); return true;
  }
  const corner = g => { const [x, y] = round(g), d = app.draft; if (d.via.length < 30) d.via.push([x, y]); d.key = ''; lead(g, app.touch); };

  // ---- putting a new part down ----
  function drop(g) { const t = app.tool; if (!t) return; app.hush(); if (PARTS[t.t].one && [...doc().parts.values()].some(p => p.t === t.t)) { app.stopTool(); app.say('There is already an Arduino on the board. One is enough for one program.'); return; } const [x, y] = round(g), p = doc().add(t.t, clamp(x, -380, 380), clamp(y, -380, 380), { r: t.r, m: t.m, v: t.v }); app.stopTool(); doc().settle(new Set([p.id])); app.pick([p.id]); app.changed('parts'); app.tell(`${view.about(p)} placed`); }
  app.place = (t, v) => { app.stopDraft(); app.tool = { t, v: { ...fresh(t), ...v }, r: 0, m: 0, at: null }; app.pick([]); app.say(`${app.touch ? 'Tap' : 'Click'} the board where the ${PARTS[t].name} should go.`, 'Cancel'); view.draw(); };
  app.hover = (x, y) => { const r = canvas.getBoundingClientRect(), inside = x > r.left && x < r.right && y > r.top && y < r.bottom; if (app.tool) { app.tool.at = inside ? round(view.grid(x - r.left, y - r.top)) : null; view.draw(); } return inside; };
  app.release = (x, y) => { if (app.hover(x, y)) { const r = canvas.getBoundingClientRect(); drop(view.grid(x - r.left, y - r.top)); } else { app.stopTool(); app.hush(); } };

  // ---- pointer ----
  canvas.addEventListener('pointerdown', e => {
    if (e.button > 0 && e.pointerType === 'mouse' && e.button !== 1) return; app.touch = e.pointerType === 'touch'; const p = at(e), g = view.grid(...p); points.set(e.pointerId, p); canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); app.cross = null;
    if (points.size === 2) { letGo(true); const [a, b] = [...points.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; app.aim = null; return; } if (points.size > 2) return;
    const r = near(app.touch), sim = app.sim, part = view.partAt(...g, app.touch ? 0.35 : 0), pin = view.pinAt(...g, r), body = part && !(pin && pin.d < 0.75) && inside(part, g); act = { p, g, last: g, moved: false, kind: 'pan' };
    if (e.button === 1) return; if (app.tool) { act.kind = 'place'; app.tool.at = round(g); view.draw(); return; } if (app.draft) { act.kind = 'wire'; lead(g, app.touch); return; }
    if (sim && part && PARTS[part.t].press === 'hold' && body) { act.kind = 'press'; act.part = part; sim.press(part, true); return; }
    if (sim && part && PARTS[part.t].press === 'toggle' && body) { act.kind = 'toggle'; act.part = part; return; }
    if (pin && !body && !e.shiftKey) { act.kind = 'pin'; act.pin = pin; app.aim = { x: pin.x, y: pin.y, text: view.nameOf(pin.pin) }; view.draw(); return; }
    if (part) { act.kind = 'part'; act.part = part; act.was = app.picked.has(part.id); if (e.shiftKey) { const s = new Set(app.picked); s.has(part.id) ? s.delete(part.id) : s.add(part.id); app.pick([...s]); act.kind = 'none'; } else if (!act.was) { if (app.touch) { app.picked = new Set([part.id]); app.wire = null; view.draw(); } else app.pick([part.id]); } return; }
    const wire = view.wireAt(...g, r * 0.8); if (wire && !e.shiftKey) { act.kind = 'wirepull'; act.wire = wire; return; } if (e.shiftKey) { act.kind = 'box'; act.g0 = g; }
  });
  const inside = (p, [x, y]) => { const [a, b, c, d] = boxOf(p); return x > a - 0.6 && x < c + 0.6 && y > b - 0.8 && y < d + 0.8; };
  canvas.addEventListener('pointermove', e => {
    const p = at(e), g = view.grid(...p); if (points.has(e.pointerId)) points.set(e.pointerId, p);
    if (pinch && points.size === 2) { const [a, b] = [...points.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; view.pan(m[0] - pinch.m[0], m[1] - pinch.m[1]); view.zoom(d / pinch.d, ...m); pinch = { d, m }; return; }
    if (!act) { if (e.pointerType !== 'mouse') return; if (app.tool) { app.tool.at = round(g); view.draw(); } else if (app.draft) lead(g, false); else hover(g); return; }
    if (!act.moved && Math.hypot(p[0] - act.p[0], p[1] - act.p[1]) < (app.touch ? 8 : 4)) return; const first = !act.moved; act.moved = true;
    if (act.kind === 'pin') { begin(act.pin.pin, true); act.kind = 'wire'; act.held = true; }
    if (act.kind === 'wire' && (act.held || app.draft?.held)) { act.held = true; lead(g, app.touch); return; }
    if (act.kind === 'place') { app.tool.at = round(g); view.draw(); return; }
    if (act.kind === 'part') { const [x, y] = round([g[0] - act.g[0], g[1] - act.g[1]]), [ox, oy] = act.done ?? [0, 0]; if (x !== ox || y !== oy) { doc().move(app.picked, x - ox, y - oy); act.done = [x, y]; app.shifted(); } return; }
    if (act.kind === 'wirepull') { const w = doc().wires.get(act.wire.wire); if (!w) return; if (first) { app.pickWire(w.id); act.via = place(w, act.wire); act.ground = new Ground(doc(), new Set([w.id]), [[g[0] - 60, g[1] - 60].map(Math.round), [g[0] + 60, g[1] + 60].map(Math.round)]); } const [x, y] = round(g), v = w.via[act.via]; if (v[0] !== x || v[1] !== y) { w.via[act.via] = [x, y]; w.path = route(doc(), w, act.ground); app.shifted(); } return; }
    if (act.kind === 'box') { app.box = [act.g0[0], act.g0[1], g[0], g[1]]; view.draw(); return; }
    if (['pan', 'wire'].includes(act.kind)) { view.pan(p[0] - (act.prev ?? act.p)[0], p[1] - (act.prev ?? act.p)[1]); act.prev = p; }
  });
  // A wire that is pulled gets a fixed point there; a fixed point nearby is taken instead of a new one
  function place(w, hit) {
    const i = w.via.findIndex(v => Math.abs(v[0] - hit.x) + Math.abs(v[1] - hit.y) <= 1); if (i >= 0) return i; let n = 0, way; const along = ([x, y]) => { let s = 0; for (let k = 1; k < w.path.length; k++) { const [ax, ay] = w.path[k - 1], [bx, by] = w.path[k]; if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by)) return s + Math.abs(x - ax) + Math.abs(y - ay); s += Math.abs(bx - ax) + Math.abs(by - ay); } return s; };
    way = along([hit.x, hit.y]); while (n < w.via.length && along(w.via[n]) < way) n++; w.via.splice(n, 0, [hit.x, hit.y]); return n;
  }
  function letGo(cancel) {
    const a = act; act = null; if (!a) return; if (a.kind === 'press') app.sim?.press(a.part, false);
    if (a.kind === 'part' && a.done) { doc().settle(app.picked); app.changed('parts'); } if (a.kind === 'wirepull' && a.moved) { const w = doc().wires.get(a.wire.wire); if (w) { w.path = corners(w.path); w.via = w.via.filter(([x, y]) => !(w.path[0][0] === x && w.path[0][1] === y) && !(w.path.at(-1)[0] === x && w.path.at(-1)[1] === y)); } app.changed('wires'); }
    if (a.kind === 'box') { const [x1, y1, x2, y2] = app.box ?? [0, 0, 0, 0], l = Math.min(x1, x2), r = Math.max(x1, x2), t = Math.min(y1, y2), b = Math.max(y1, y2); app.box = null; app.pick([...doc().parts.values()].filter(p => p.x >= l && p.x <= r && p.y >= t && p.y <= b).map(p => p.id)); }
    if (cancel && a.kind === 'wire') app.stopDraft();
  }
  const up = e => {
    const p = at(e), g = view.grid(...p), a = act; points.delete(e.pointerId); if (pinch) { if (points.size < 2) { pinch = null; act = null; const rest = [...points.values()][0]; if (rest) act = { p: rest, g: view.grid(...rest), prev: rest, moved: true, kind: 'pan' }; } return; } if (!a) return; if (e.type === 'pointercancel') { letGo(true); return; } if (!a.moved || a.kind === 'part' || a.kind === 'wirepull' || a.kind === 'press' || a.kind === 'box') letGo(false); else act = null;
    if (a.kind === 'place') { drop(g); return; }
    if (a.kind === 'wire') { if (a.held) { lead(g, app.touch); if (!finish()) { app.draft.held = false; const s = pinOf(doc().parts.get(app.draft.from[0]), app.draft.from[1]); if (Math.hypot(g[0] - s.x, g[1] - s.y) > 1.5) corner(g); app.say(`${app.touch ? 'Tap' : 'Click'} a pin or a wire to finish. A free place makes a corner.`, 'Cancel'); } } else if (!a.moved) { lead(g, app.touch); if (!finish()) { const s = pinOf(doc().parts.get(app.draft.from[0]), app.draft.from[1]); if (Math.hypot(g[0] - s.x, g[1] - s.y) < 1) { app.stopDraft(); app.hush(); } else corner(g); } } return; }
    if (a.moved) return; if (a.kind === 'pin') { begin(a.pin.pin, false); lead(g, app.touch); return; } if (a.kind === 'toggle') { app.flip(a.part); return; } if (a.kind === 'wirepull') { app.pickWire(a.wire.wire); return; } if (a.kind === 'part') { app.pick([...app.picked]); app.tapped(a.part, a.was); return; } if (a.kind === 'pan') { app.pick([]); app.aim = null; view.draw(); }
  };
  // Otherwise the browser presses, a moment later, whatever has appeared under the finger
  canvas.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!act && !app.draft && app.aim) { app.aim = null; view.draw(); } });
  function hover(g) { const r = near(false), part = view.partAt(...g), pin = view.pinAt(...g, r), take = pin && !(part && inside(part, g) && pin.d >= 0.75) ? pin : null, was = app.aim; app.aim = take ? { x: take.x, y: take.y, text: view.nameOf(take.pin) } : null; canvas.style.cursor = take ? 'crosshair' : part ? (app.sim && PARTS[part.t].press ? 'pointer' : 'move') : view.wireAt(...g, r * 0.8) ? 'pointer' : 'grab'; if (was?.x !== app.aim?.x || was?.y !== app.aim?.y) view.draw(); }

  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && document.activeElement !== canvas) return; e.preventDefault(); const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 200 : 1; view.zoom(Math.exp(-clamp(e.deltaY * unit, -240, 240) * (e.ctrlKey ? 0.008 : 0.0022)), ...at(e)); }, { passive: false });

  // ---- keyboard: arrows move the chosen parts, or a small cross that can do everything the mouse can ----
  canvas.addEventListener('keydown', e => {
    const k = e.key, ctrl = e.ctrlKey || e.metaKey, low = k.length === 1 ? k.toLowerCase() : k, done = () => { e.preventDefault(); e.stopPropagation(); }, step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (ctrl) { const f = { z: () => e.shiftKey ? app.redo() : app.undo(), y: app.redo, c: app.copy, v: app.paste, d: app.double, a: () => app.pick([...doc().parts.values()].filter(p => p.t !== 'dot').map(p => p.id)) }[low]; if (f) { done(); f(); } return; }
    if (step) {
      done(); const n = e.shiftKey ? 5 : 1, dx = step[0] * n, dy = step[1] * n;
      if (app.picked.size && !app.draft && !app.tool) { doc().move(app.picked, dx, dy); app.nudged(); const p = doc().parts.get([...app.picked][0]); view.reach(p.x, p.y); return; }
      app.cross ??= round(view.grid(view.w / 2, view.h / 2)); app.cross = [app.cross[0] + dx, app.cross[1] + dy]; view.reach(...app.cross); const g = app.cross; if (app.tool) app.tool.at = [...g]; if (app.draft) lead(g, false); else { const pin = view.pinAt(...g, 0.8), part = !pin && view.partAt(...g), wire = !pin && !part && view.wireAt(...g, 0.6); app.aim = pin ? { x: pin.x, y: pin.y, text: view.nameOf(pin.pin) } : null; app.tell(pin ? view.nameOf(pin.pin) : part ? view.about(part) : wire ? 'wire' : `${g[0]}, ${g[1]}`); } view.draw(); return;
    }
    if (k === 'Enter') {
      done(); const one = app.picked.size === 1 && doc().parts.get([...app.picked][0]); if (one && app.sim && PARTS[one.t].press) { if (PARTS[one.t].press === 'toggle') app.flip(one); else if (!e.repeat) { app.sim.press(one, true); const off = () => { app.sim?.press(one, false); canvas.removeEventListener('keyup', off); canvas.removeEventListener('blur', off); }; canvas.addEventListener('keyup', off); canvas.addEventListener('blur', off); } return; }
      const g = app.cross ??= round(view.grid(view.w / 2, view.h / 2)); if (app.tool) { drop(g); return; } if (app.draft) { lead(g, false); if (!finish()) corner(g); return; } const pin = view.pinAt(...g, 0.8), part = view.partAt(...g), wire = view.wireAt(...g, 0.6); if (pin) { begin(pin.pin, false); lead(g, false); } else if (part) app.pick([part.id]); else if (wire) app.pickWire(wire.wire); return;
    }
    const f = { Escape: () => { app.cross = null; if (app.tool || app.draft) { app.stopTool(); app.stopDraft(); app.hush(); } else app.pick([]); }, Delete: app.erase, Backspace: app.erase, r: app.turn, m: app.mirror, '+': () => view.zoom(1.25), '=': () => view.zoom(1.25), '-': () => view.zoom(0.8), 0: () => view.fit(), ' ': () => { if (!e.repeat) app.toggle(); } }[low]; if (f) { done(); f(); }
  });
}
