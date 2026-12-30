// A whole board as a 3D body. Its origin is the middle of the board, the upper side lies at y = 0, x and z run like x and y in the data.
import { Heap, disc, solid, printed, V } from './geo.js';
import { model, strip, HIGH } from './parts3d.js';
import { sheet } from './print.js';
import { EXTRA, TINY } from './extras.js';
const T = window.THREE;

// The strips of one board as things that can be named, chosen and placed: rows with the same block belong together
export function blocks(data) {
  const all = new Map(); for (const q of data.headers) { const id = q.block ?? q.id, b = all.get(id) ?? { id, name: q.name, rows: [], female: q.female, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; b.rows.push(q); for (const i of [0, q.n - 1]) { const x = q.x + q.dx * i, y = q.y + q.dy * i; b.x0 = Math.min(b.x0, x - 1.27); b.y0 = Math.min(b.y0, y - 1.27); b.x1 = Math.max(b.x1, x + 1.27); b.y1 = Math.max(b.y1, y + 1.27); } all.set(id, b); }
  return [...all.values()].map(b => ({ ...b, strip: true, type: b.rows[0].pads ? 'pads' : b.female ? 'sockets' : 'pins', x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0, z: b.rows[0].pads ? 0.1 : b.female ? HIGH.female : b.rows[0].down ? 1.2 : HIGH.base + HIGH.pin }));
}

// The same board turned over like a page: what was under it lies on top. Turned back it is the front again.
const PLUG = /usb|jack|ethernet|hdmi|audio|sd|connector/;
export function mirror(d) { const [w] = d.size, m = x => w - x; return { ...d, look: d.look ? null : 'under', front: d.front ? null : d, outline: d.outline.map(([x, y]) => [m(x), y]), holes: d.holes.map(([x, y, r]) => [m(x), y, r]), parts: d.parts.map(p => ({ ...p, x: m(p.x), under: !p.under, rot: PLUG.test(p.type) ? (540 - (p.rot ?? 0)) % 360 : p.rot })), headers: d.front ? d.front.headers : d.headers.filter(q => q.both).map(q => ({ ...q, x: m(q.x), dx: -q.dx, label: '' })) }; }
const extraOf = d => { const e = EXTRA[d.id]; return d.look ? { lift: e.lift, edge: e.edge, parts: e.parts, rings: e.rings, ...e.under } : e; };

// The bare plate with its print and the holes. signs: the prints that lie on the chips.
function plate(data, extra, signs, scale, wanted) {
  const page = sheet(data, extra, signs, scale), [w, h] = data.size, s = new T.Shape(data.outline.map(([x, y]) => new T.Vector2(x, -y))); for (const [x, y, r] of data.holes) { const p = new T.Path(); p.absarc(x, -y, r, 0, Math.PI * 2, true); s.holes.push(p); }
  for (const cut of data.cuts ?? []) s.holes.push(new T.Path(cut.map(([x, y]) => new T.Vector2(x, -y)).reverse()));
  const g = new T.ExtrudeGeometry(s, { depth: data.thick, bevelEnabled: false, curveSegments: 14 }); const P = g.attributes.position, N = g.attributes.normal, pos = [], nor = [], uv = [], part = [];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = -P.getY(i), z = P.getZ(i), n = N.getZ(i); if (!wanted(n)) continue; pos.push(x - w / 2, z - data.thick, y - h / 2); nor.push(N.getX(i), n, -N.getY(i)); uv.push(...(n > 0.5 ? page.uv(x, y) : page.patch(n < -0.5 ? 1 : 0))); part.push(0); }
  const body = (...lists) => { const g = new T.BufferGeometry(); for (const [i, [name, size]] of [['position', 3], ['normal', 3], ['uv', 2], ['part', 1]].entries()) g.setAttribute(name, new T.BufferAttribute(new Float32Array(lists[i]), size)); return g; };
  const map = new T.CanvasTexture(page.canvas); map.encoding = T.sRGBEncoding; map.anisotropy = 8; const mesh = new T.Mesh(body(pos, nor, uv, part), printed(map, { color: '#a8a8a8', roughness: 0.6 })); mesh.userData.shine = 0.4; mesh.castShadow = mesh.receiveShadow = true;
  // the prints on the chips: a second mesh, because only the letters are seen and the chip shines through
  const p = V(), at = [], to = [], on = [], of = []; signs.forEach((q, i) => { const [u0, v0, u1, v1] = page.spot(i), up = V(0, 1, 0).transformDirection(q.m); for (const [a, b] of [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]]) { p.set((a - 0.5) * q.w, 0, (0.5 - b) * q.h).applyMatrix4(q.m); at.push(p.x - w / 2, p.y, p.z - h / 2); to.push(up.x, up.y, up.z); on.push(a ? u1 : u0, b ? v1 : v0); of.push(q.id); } });
  const letters = new T.Mesh(body(at, to, on, of), printed(map, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.6 })); return { mesh, letters, page, map };
}

// keep: which parts are on the board, nothing means all. up: long pin rows point up, so wires can be pushed on.
// under: also build what is on the other side. side: this is that other side.
export function makeBoard(data, { scale = 14, keep = null, up = false, under = true, side = false } = {}) {
  const extra = extraOf(data), [w, h] = data.size, strips = blocks(data), things = [...data.parts.map(p => ({ ...p })), ...strips], ids = new Map(things.map((t, i) => [t.id, i + 1])), here = t => t.strip && t.type === 'pads' || t.fixed === 'board' || !keep || keep(t);
  const rear = side || !under || !data.parts.some(p => p.under) ? null : makeBoard(mirror(data), { scale: scale * 0.75, side: true });
  const heap = new Heap(), move = V(-w / 2, 0, -h / 2), signs = [];
  // copper that is always there: rings around the holes, the fields of the tiny parts, the screws' rings
  heap.id = 0; const ring = disc(0.98, 18, 0.5), hole = disc(0.52, 12); for (const q of data.headers) if (!q.pads) for (let i = 0; i < q.n; i++) { const x = q.x + i * q.dx, y = q.y + i * q.dy; heap.add(ring, 'gold', x, 0.014, y); if (keep) heap.add(hole, 'hole', x, 0.016, y); if (!q.down) heap.add(disc(0.8, 10), 'tin', x, -data.thick - 0.03, y, Math.PI); }
  if (extra.rings) for (const [x, y, r] of data.holes) heap.add(disc(r + extra.rings, 28, r), 'gold', x, 0.014, y);
  for (const [kind, x, y, turn] of extra.tiny ?? []) { const [type, L, W, z] = TINY[kind]; heap.place(x, 0, y, turn); model(heap, { type, w: L, h: W, z, rot: 0 }); } heap.place(); extra.more?.(heap);
  const dress = (k, t) => { k.id = ids.get(t.id); if (t.strip) { k.place(); for (const q of t.rows) strip(k, q, { up, thick: data.thick }); } else { k.place(t.x, 0, t.y, t.rot ?? 0); model(k, t, extra.parts?.[t.id]); } k.place(); };
  for (const t of things) if (!t.under && here(t)) dress(heap, t); signs.push(...heap.flat);
  const { mesh: print, letters, page, map } = plate(data, extra, signs, scale, side ? n => n > 0.5 : rear ? n => n > -0.5 : () => true), body = new T.Mesh(heap.geometry(), solid()); body.geometry.translate(move.x, 0, move.z); body.castShadow = body.receiveShadow = true;
  const group = new T.Group(); group.add(print, body, letters); if (rear) { rear.group.rotation.z = Math.PI; rear.group.position.y = -data.thick; group.add(rear.group); } const state = { marks: true, shadows: keep ? new Set(things.filter(here).map(t => t.id)) : true }; const paint = more => { Object.assign(state, more); page.paint(state); map.needsUpdate = true; if (more && 'marks' in more) rear?.paint({ marks: more.marks }); }; paint();
  const high = t => (t.strip && t.rows[0].down && up ? HIGH.base + HIGH.pin : t.z);
  const pins = data.headers.flatMap((q, k) => q.pins.map((name, i) => ({ name, row: q, key: `${q.id}.${i}`, i, x: q.x + i * q.dx, y: q.y + i * q.dy, at: V(q.x + i * q.dx - w / 2, q.pads ? 0.1 : q.female ? HIGH.female : q.down && !up ? 1.25 : HIGH.base + HIGH.pin, q.y + i * q.dy - h / 2) })));
  return {
    data, group, print, body, things, ids, pins, paint, lift: up ? 3 : extra.lift, up,
    // one part stays bright, the rest goes dark; 'none' darkens everything, so that only the marks shine
    only(id) { const none = id === null || id === undefined, below = !!things.find(t => t.id === id)?.under, n = none ? -1 : below ? 999 : ids.get(id) ?? 999; for (const m of [print, body, letters]) m.material.only(n); rear?.only(none ? null : below ? id : 'none'); },
    // the room that a part fills; below: seen from the other side
    box(t, below = t.under) { const deep = t.strip ? (t.rows[0].down && !up ? HIGH.base + HIGH.pin : 1) : t.z; return new T.Box3(V(t.x - t.w / 2 - w / 2, below ? -data.thick - deep : 0, t.y - t.h / 2 - h / 2), V(t.x + t.w / 2 - w / 2, below ? -data.thick : high(t), t.y + t.h / 2 - h / 2)); },
    // one part alone, for the tray and for the hand: its middle is at 0. Two meshes at most.
    piece(t) { const k = new Heap(); dress(k, t); const g = new T.Group(), m = new T.Mesh(k.geometry(), solid()); m.geometry.translate(-t.x, 0, -t.y); m.castShadow = m.receiveShadow = true; g.add(m); for (const s of k.flat) { const c = document.createElement('canvas'); c.width = Math.round(s.w * 20); c.height = Math.round(s.h * 20); const x = c.getContext('2d'); x.setTransform(20, 0, 0, 20, c.width / 2, c.height / 2); s.draw(x); const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; const q = new T.Mesh(new T.PlaneGeometry(s.w, s.h).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5 })); q.applyMatrix4(new T.Matrix4().makeTranslation(-t.x, 0.01, -t.y).multiply(s.m)); g.add(q); } return g; },
    dispose() { for (const m of [print, body, letters]) { m.geometry.dispose(); m.material.dispose(); } map.dispose(); rear?.dispose(); },
  };
}
