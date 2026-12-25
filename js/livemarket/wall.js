// The heat wall: every name is a field, larger when more money is traded, red when it falls and green when it rises.
import { el, clamp } from '../kit.js';
import { pct, label } from './words.js';
const FULL = { 1: 0.004, 5: 0.008, 60: 0.02, 1440: 0.06 };   // a change this large gets the full colour; in a storm nine of ten names decide
// squarified treemap: rows of fields that are as square as possible
export function squares(items, W, H) {
  const sum = items.reduce((s, i) => s + i.size, 0) || 1, k = W * H / sum, out = []; let x = 0, y = 0, w = W, h = H, row = [], at = 0;
  const worst = (r, side) => { const s = r.reduce((a, i) => a + i.size * k, 0), big = Math.max(...r.map(i => i.size * k)), low = Math.min(...r.map(i => i.size * k)); return Math.max(side * side * big / (s * s), s * s / (side * side * low)); };
  const put = () => { const s = row.reduce((a, i) => a + i.size * k, 0); if (w >= h) { const d = s / h; let q = y; for (const i of row) { const e = i.size * k / d; out.push({ ...i, left: x, top: q, w: d, h: e }); q += e; } x += d; w -= d; } else { const d = s / w; let q = x; for (const i of row) { const e = i.size * k / d; out.push({ ...i, left: q, top: y, w: e, h: d }); q += e; } y += d; h -= d; } row = []; };
  while (at < items.length) { const side = Math.min(w, h), next = items[at]; if (!row.length || worst([...row, next], side) <= worst(row, side)) { row.push(next); at++; } else put(); } if (row.length) put(); return out;
}
export function wall(box, { list, change, over, onpick, chosen }) {
  const made = new Map(); let W = 0, H = 0, turn = 0;
  function place() { W = box.clientWidth; H = box.clientHeight; if (W < 50) return; const l = list().filter(x => x.price > 0).map(x => ({ x, size: Math.max(1, x.turn || 1) ** 0.42 })).sort((a, b) => b.size - a.size), keep = new Set();
    for (const f of squares(l, W, H)) { let n = made.get(f.x.id); if (!n) { n = el('button', { type: 'button', onclick: () => onpick(f.x) }, el('b', {}, f.x.tag), el('span', {})); made.set(f.x.id, n); box.append(n); } keep.add(f.x.id); Object.assign(n.style, { left: `${f.left}px`, top: `${f.top}px`, width: `${f.w}px`, height: `${f.h}px` }); n.dataset.s = f.w > 92 && f.h > 58 ? 'l' : f.w > 54 && f.h > 36 ? 'm' : f.w > 34 && f.h > 17 ? 's' : 'x'; }
    for (const [id, n] of made) if (!keep.has(id)) { n.remove(); made.delete(id); } }
  function draw() { if (box.hidden) return; if (turn++ % 15 === 0 || box.clientWidth !== W) place(); const m = over(), me = chosen(), sorted = list().map(x => Math.abs(change(x))).sort((a, b) => a - b), full = Math.max(FULL[m], sorted[Math.floor(sorted.length * 0.9)] || 0); for (const x of list()) { const n = made.get(x.id); if (!n) continue; const v = change(x), k = clamp(Math.abs(v) / full, 0, 1); n.style.setProperty('--k', `${(6 + 46 * k).toFixed(0)}%`); n.className = v < 0 ? 'fd' : v > 0 ? 'fu' : ''; n.toggleAttribute('data-me', x === me); n.lastChild.textContent = pct(v); n.setAttribute('aria-label', `${label(x)} ${pct(v)}`); } }
  new ResizeObserver(() => { turn = 0; draw(); }).observe(box); return { draw, again: () => { turn = 0; draw(); } };
}
