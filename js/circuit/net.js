// From the drawing to the circuit: which pins are joined, which simple elements the solver gets, and how much
// current each single wire carries (the solver only knows the parts, the wires share the current by Kirchhoff's law).
import { PARTS, pinOf } from './parts.js';

const GROUNDS = ['GND', 'GND2', 'GND3'], SAME = [['SDA', 'A4'], ['SCL', 'A5'], ['GND', 'GND2'], ['GND', 'GND3']];

export class Net {
  constructor(doc) {
    const up = new Map(), top = k => { while (up.has(k)) k = up.get(k); return k; }, join = (a, b) => { a = top(a); b = top(b); if (a !== b) up.set(a, b); }; this.edges = []; const EARTH = '⏚';
    const edge = (a, b, g, wire) => { join(a, b); this.edges.push({ a, b, g, wire }); }, places = new Map(); this.used = new Set();
    for (const p of doc.parts.values()) {
      for (const d of PARTS[p.t].pins) { const { x, y } = pinOf(p, d[0]), key = `${x},${y}`, k = `${p.id}.${d[0]}`, other = places.get(key); if (other) { edge(other, k, 1e5); this.used.add(other).add(k); } else places.set(key, k); }
      if (p.t === 'gnd') edge(`${p.id}.g`, EARTH, 1e5); if (p.t === 'uno') { for (const [a, b] of SAME) edge(`${p.id}.${a}`, `${p.id}.${b}`, 1e5); edge(`${p.id}.GND`, EARTH, 1e5); }
    }
    for (const w of doc.wires.values()) { const a = w.a.join('.'), b = w.b.join('.'); let len = 0; for (let i = 1; i < w.path.length; i++) len += Math.abs(w.path[i][0] - w.path[i - 1][0]) + Math.abs(w.path[i][1] - w.path[i - 1][1]); edge(a, b, 1 / (1 + len), w.id); this.used.add(a).add(b); }
    this.earth = top(EARTH); this.node = k => { const t = top(k); return t === this.earth ? 0 : t; }; this.grounded = [...doc.parts.values()].some(p => p.t === 'gnd' || p.t === 'uno'); this.EARTH = EARTH;
    // nets that something is really connected to: a pin of the Arduino counts as used when any of its twins has a wire
    this.live = new Set([...this.used].map(k => this.node(k)));
  }
  wired(p, pin) { const k = `${p.id}.${pin}`; return this.used.has(k) || (p.t === 'uno' && (GROUNDS.includes(pin) ? GROUNDS : SAME.find(s => s.includes(pin)) ?? []).some(n => this.used.has(`${p.id}.${n}`))); }

  // ends = [[pin or 0, number]]: prepares how the current of each wire follows from the currents of the pins
  prepare(ends) {
    const groups = new Map(), of = k => { const n = this.node(k); if (!groups.has(n)) groups.set(n, { at: new Map(), edges: [], ends: [] }); return groups.get(n); }, seat = (g, k) => { if (!g.at.has(k)) g.at.set(k, g.at.size); return g.at.get(k); };
    for (const e of this.edges) { const g = of(e.a); g.edges.push([seat(g, e.a), seat(g, e.b), e.g, e.wire]); }
    for (const [k, no] of ends) { const key = k === 0 ? this.EARTH : k; if (k === 0 && !this.grounded) continue; const g = of(key); if (g.edges.length) g.ends.push([seat(g, key), no]); }
    this.flow = [];
    for (const g of groups.values()) {
      const n = g.at.size, m = n - 1; if (m < 1 || !g.edges.some(e => e[3])) continue;
      // the smallest net problem: potentials of the corners when every end feeds its current in; corner 0 is the reference
      const a = Array.from({ length: m }, (_, i) => { const r = new Float64Array(2 * m); r[m + i] = 1; return r; });
      for (const [p, q, y] of g.edges) { if (p === q) continue; if (p) a[p - 1][p - 1] += y; if (q) a[q - 1][q - 1] += y; if (p && q) { a[p - 1][q - 1] -= y; a[q - 1][p - 1] -= y; } }
      for (let i = 0; i < m; i++) { let b = i; for (let j = i + 1; j < m; j++) if (Math.abs(a[j][i]) > Math.abs(a[b][i])) b = j; [a[i], a[b]] = [a[b], a[i]]; const d = a[i][i] || 1e-30; for (let k = 0; k < 2 * m; k++) a[i][k] /= d; for (let j = 0; j < m; j++) { if (j === i) continue; const f = a[j][i]; if (f) for (let k = i; k < 2 * m; k++) a[j][k] -= f * a[i][k]; } }
      const z = (p, q) => p && q ? a[p - 1][m + q - 1] : 0;
      for (const [p, q, y, wire] of g.edges) if (wire) this.flow.push([wire, g.ends.map(([k, no]) => [no, -y * (z(p, k) - z(q, k))]).filter(([, f]) => Math.abs(f) > 1e-9)]);
    }
  }
  // currents of the pins (into the part) → Map wire → current from its first to its second end
  wires(currents) { const out = new Map(); for (const [wire, list] of this.flow) { let s = 0; for (const [no, f] of list) s += f * currents[no]; out.set(wire, s); } return out; }
}
