// The table of characters with their sounds, and a square to trace one with the finger.
import { el, sharp, again } from '../kit.js';
import { listen, listenButton } from './voice.js';
import { letterPiece } from '../film/data.js';
import { icon } from './icons.js';
const FONT = '"UD Digi Kyokasho NK-R", "YuKyokasho", "Klee One", "Hiragino Maru Gothic ProN", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", sans-serif';
const sound = ([char, s]) => s === '-' ? 'long' : s || 'short stop';

export function kanaPanel(lesson, n) {
  const list = lesson.k.flat(), piece = () => letterPiece(n, lesson, list[at][0]); let at = 0, ghost = true, strokes = [];
  const canvas = el('canvas.lg-trace', { role: 'img' }), name = el('p.lg-tracename'), cells = list.map((c, i) => el('button.lg-kana', { type: 'button', 'aria-label': `${c[0]}, ${sound(c)}`, onclick: () => pick(i, true) }, el('b', { lang: 'ja' }, c[0]), el('span', null, sound(c))));
  function pick(i, read) { at = (i + list.length) % list.length; strokes = []; cells.forEach((b, k) => b.setAttribute('aria-pressed', k === at)); const c = list[at]; canvas.setAttribute('aria-label', `Field to trace ${c[0]}`); name.replaceChildren(el('b', { lang: 'ja' }, c[0]), ` ${sound(c)}`); draw(); if (read && c[1] && c[1] !== '-') listen(piece(), cells[at]); }

  const colour = name => getComputedStyle(canvas).getPropertyValue(name).trim();
  function draw() {
    const [c, w, h] = sharp(canvas); if (!w) return; c.clearRect(0, 0, w, h);
    c.strokeStyle = colour('--lg-rule'); c.lineWidth = 1; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.setLineDash([]);
    if (ghost) { const text = list[at][0]; c.fillStyle = colour('--lg-ghost'); c.font = `${w * (text.length > 1 ? 0.5 : 0.82)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const m = c.measureText(text); c.fillText(text, w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
    c.strokeStyle = colour('--lg-ink'); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of strokes) for (let i = 1; i < s.length || i === 1; i++) { const a = s[i - 1], b = s[i] ?? a; c.lineWidth = b[2] * w; c.beginPath(); c.moveTo(a[0] * w, a[1] * h); c.lineTo(b[0] * w + 0.01, b[1] * h); c.stroke(); if (i >= s.length - 1) break; }
  }
  // Like a brush: slow lines are thick, fast ones thin
  const spot = (e, last) => { const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, far = last ? Math.hypot(x - last[0], y - last[1]) : 0; return [x, y, (last?.[2] ?? 0.045) * 0.7 + Math.max(0.022, 0.05 - far * 0.5) * 0.3]; };
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); strokes.push([spot(e)]); draw(); });
  canvas.addEventListener('pointermove', e => { if (!canvas.hasPointerCapture(e.pointerId)) return; const s = strokes.at(-1); for (const x of e.getCoalescedEvents?.() ?? [e]) s.push(spot(x, s.at(-1))); draw(); });
  new ResizeObserver(draw).observe(canvas); again(draw);

  const grey = el('button.lg-toggle', { type: 'button', 'aria-pressed': 'true', onclick: () => { ghost = !ghost; grey.setAttribute('aria-pressed', String(ghost)); draw(); } }, 'Grey character');
  const node = el('div.lg-kanabox', null, el(lesson.k.length > 6 ? 'div.lg-table.long' : 'div.lg-table', null, ...lesson.k.map((r, k) => { const from = lesson.k.slice(0, k).flat().length; return el('div', null, ...r.map((_, i) => cells[from + i])); })),
    el('div.lg-tracebox', null, name, canvas, el('div.lg-row', null, el('button', { type: 'button', 'aria-label': 'Previous character', onclick: () => pick(at - 1) }, icon('left')), listenButton(piece, 'Listen'), el('button', { type: 'button', 'aria-label': 'Next character', onclick: () => pick(at + 1) }, icon('right')), el('button', { type: 'button', onclick: () => { strokes = []; draw(); } }, 'Clear'), grey),
      el('p.dim', null, 'Trace the grey character with your finger. Nobody checks your lines here: compare them yourself.')));
  pick(0); return node;
}
