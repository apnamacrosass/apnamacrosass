// Turns the real streets in the loaded map tiles into a network that you can move along and plan routes in.
// Positions inside are metres east (x) and north (y) of an origin. Nothing is sent to a server.
const RAD = Math.PI / 180;
const NOT = { walk: /^(motorway|rail|transit|ferry|aerialway|raceway)/, ride: /^(motorway|rail|transit|ferry|aerialway|raceway)/, drive: /^(rail|transit|ferry|path|track|aerialway|pier|raceway|busway)/ };
const LIMIT = { motorway: 100, trunk: 80, primary: 50, secondary: 50, tertiary: 40, minor: 30, service: 15 };
export const PACE = { walk: 5, ride: 18, drive: 50 };
export const turn = (a, b) => ((b - a + 540) % 360) - 180;
export const away = (a, b) => Math.hypot((a[0] - b[0]) * Math.cos(a[1] * RAD) * 111320, (a[1] - b[1]) * 110574);

export class Roads {
  constructor(features, names, mode, origin) {
    this.o = origin; this.kx = Math.cos(origin[1] * RAD) * 111320; this.x = []; this.y = []; this.nb = []; this.grid = new Map(); this.names = new Map(); this.segs = 0; const ids = new Map(), ends = new Set();
    const node = c => { const [x, y] = this.xy(c), k = Math.round(x * 10) + ',' + Math.round(y * 10); let i = ids.get(k); if (i === undefined) { i = this.x.length; ids.set(k, i); this.x.push(x); this.y.push(y); this.nb.push([]); } return i; };
    const lines = f => f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
    for (const f of features) {
      const p = f.properties, cls = p.class ?? 'minor'; if (NOT[mode].test(cls) || p.access === 'no' || (mode === 'walk' && p.foot === 'no') || (mode === 'ride' && (p.bicycle === 'no' || p.subclass === 'steps'))) continue;
      const one = mode === 'walk' ? 0 : +p.oneway || 0;
      for (const l of lines(f)) { let a = node(l[0]); ends.add(a); for (let i = 1; i < l.length; i++) { const b = node(l[i]); if (b !== a) this.join(a, b, cls, one); a = b; } ends.add(a); }
    }
    // Lines are cut at the edge of a tile. Tie each loose end to the street that continues there.
    for (const e of ends) if (this.nb[e].length < 2) { const s = this.near(this.x[e], this.y[e], 4, (a, b) => a !== e && b !== e && !this.nb[e].some(n => n.i === a || n.i === b)); if (s) { this.join(e, s.a, s.c, 0, true); this.join(e, s.b, s.c, 0, true); } }
    for (const f of names) { if (NOT[mode].test(f.properties.class ?? '') || f.properties.class === 'ferry') continue; const n = f.properties['name:en'] || f.properties.name || f.properties.ref; if (n) for (const l of lines(f)) for (let i = 1; i < l.length; i++) this.cells(...this.xy(l[i - 1]), ...this.xy(l[i]), k => { let s = this.names.get(k); if (!s) this.names.set(k, s = []); s.push([...this.xy(l[i - 1]), ...this.xy(l[i]), n]); }); }
  }
  xy([lng, lat]) { return [(lng - this.o[0]) * this.kx, (lat - this.o[1]) * 110574]; }
  ll(x, y) { return [this.o[0] + x / this.kx, this.o[1] + y / 110574]; }
  cells(x1, y1, x2, y2, fn) { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 30) || 1; let last; for (let i = 0; i <= n; i++) { const k = Math.floor((x1 + (x2 - x1) * i / n) / 40) + ',' + Math.floor((y1 + (y2 - y1) * i / n) / 40); if (k !== last) fn(last = k); } }
  // one: 1 means only from a to b, -1 only from b to a
  join(a, b, c, one, tie) {
    if (this.nb[a].some(n => n.i === b)) return; const w = Math.hypot(this.x[a] - this.x[b], this.y[a] - this.y[b]); this.nb[a].push({ i: b, w, c, no: one === -1 }); this.nb[b].push({ i: a, w, c, no: one === 1 }); this.segs++;
    if (!tie) this.cells(this.x[a], this.y[a], this.x[b], this.y[b], k => { let s = this.grid.get(k); if (!s) this.grid.set(k, s = []); s.push([a, b, c]); });
  }
  static foot(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(px - x1 - dx * t, py - y1 - dy * t), t]; }
  *around(m, x, y, R) { const a = Math.floor((x - R) / 40), b = Math.floor((x + R) / 40), c = Math.floor((y - R) / 40), d = Math.floor((y + R) / 40); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) yield* m.get(i + ',' + j) ?? []; }
  near(x, y, R, ok) { let best = null; for (const [a, b, c] of this.around(this.grid, x, y, R)) { const [d, t] = Roads.foot(x, y, this.x[a], this.y[a], this.x[b], this.y[b]); if (d <= R && (!best || d < best.d) && (!ok || ok(a, b))) best = { a, b, c, d, t }; } return best; }
  head(a, b) { return (Math.atan2(this.x[b] - this.x[a], this.y[b] - this.y[a]) / RAD + 360) % 360; }
  // Puts a map position on the nearest street, facing about the same way as before.
  snap(ll, heading, R = 400) {
    const [x, y] = this.xy(ll); let s = null; for (const r of [15, 60, 150, R]) if ((s = this.near(x, y, r))) break; if (!s) return null;
    let near = s; if (heading !== null) { let q = 1e9; for (const [a, b, c] of this.around(this.grid, x, y, s.d + 6)) { const [d, t] = Roads.foot(x, y, this.x[a], this.y[a], this.x[b], this.y[b]); if (d > s.d + 6) continue; const h = Math.abs(turn(heading, this.head(a, b))), v = d + Math.min(h, 180 - h) / 12; if (v < q) { q = v; near = { a, b, c, d, t }; } } }
    let { a, b, c, t } = near; const na = this.nb[a].find(n => n.i === b); if (heading !== null ? Math.abs(turn(heading, this.head(a, b))) > 90 : na?.no) { [a, b] = [b, a]; t = 1 - t; }
    const w = Math.hypot(this.x[a] - this.x[b], this.y[a] - this.y[b]); return { a, b, c, w, d: t * w };
  }
  at(s) { const k = s.w ? Math.min(1, s.d / s.w) : 0; return this.ll(this.x[s.a] + (this.x[s.b] - this.x[s.a]) * k, this.y[s.a] + (this.y[s.b] - this.y[s.a]) * k); }
  limit(s, mode) { return mode === 'drive' ? LIMIT[s.c.replace('_construction', '')] ?? 30 : PACE[mode]; }
  // Moves along the street. pick(options, state) chooses the next street at a junction.
  move(s, dist, pick) {
    s.d += dist; for (let k = 0; s.d >= s.w && k < 60; k++) {
      const over = s.d - s.w, h = this.head(s.a, s.b), all = this.nb[s.b].filter(n => n.i !== s.a), go = all.filter(n => !n.no), list = (go.length ? go : all).map(n => ({ ...n, turn: turn(h, this.head(s.b, n.i)) }));
      const n = list.length ? pick(list, s) ?? list[0] : null; if (!n) { s.d = s.w; return false; }
      s.a = s.b; s.b = n.i; s.c = n.c; s.w = n.w; s.d = over;
    } return true;
  }
  name(ll) { const [x, y] = this.xy(ll); let n = '', b = 25; for (const [x1, y1, x2, y2, t] of this.around(this.names, x, y, 25)) { const [d] = Roads.foot(x, y, x1, y1, x2, y2); if (d < b) { b = d; n = t; } } return n; }
  // Shortest way over the loaded streets (Dijkstra). Ends at the loaded point that is closest to the target.
  route(from, ll) {
    const [tx, ty] = this.xy(ll), D = new Map([[from, 0]]), P = new Map(), H = [[0, from]], done = new Set(); let best = from, bd = Infinity;
    const push = v => { let i = H.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= v[0]) break; H[i] = H[p]; i = p; } H[i] = v; };
    const pop = () => { const r = H[0], v = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= v[0]) break; H[i] = H[c]; i = c; } H[i] = v; } return r; };
    while (H.length) { const [d, i] = pop(); if (done.has(i)) continue; done.add(i); const g = Math.hypot(this.x[i] - tx, this.y[i] - ty); if (g < bd) { bd = g; best = i; } if (g < 12) break; for (const n of this.nb[i]) { if (n.no || done.has(n.i)) continue; const e = d + n.w; if (e < (D.get(n.i) ?? Infinity)) { D.set(n.i, e); P.set(n.i, i); push([e, n.i]); } } }
    const path = [best]; while (P.has(path[0]) && path[0] !== from) path.unshift(P.get(path[0])); return { path, left: bd, length: D.get(best) };
  }
}
