// The keyboard on the screen with two drawn hands. The next key lights up and the right finger reaches for it.
import { el, svg, still, clamp } from '../kit.js';
import { rows, SHIFT, SPACE, WIDTH, fingerOf, NAMES, cap, spot } from './fingers.js';
import { finger, soft, KNUCKLES, THICK, BEND, THUMB, PALM } from './hand.js';

export function makeBoard(last, onKey) {
  const node = el('div.lg-board'), keys = new Map(); let g = null, hands = [], wanted = '', before = 1, frame = 0, then = 0;

  // places on the drawing: x in key widths, y in rows
  const X = x => g.left + x * g.kw, Y = y => y * g.kh;
  const at = (key, hand) => { const [x, y] = spot(key, last); return [hand ? X(2 * WIDTH_MID - x) : X(x), Y(y + 0.14)]; };
  const WIDTH_MID = 5.25;                                      // the mirror between the two hands: halfway from A to the last key of its row

  function draw() {
    const W = node.clientWidth; if (!W || W === g?.W) return;
    const phone = W < 600, kw = Math.min(74, W / WIDTH), kh = phone ? 46 : Math.min(58, kw * 0.88), H = kh * 4 + (phone ? 26 : 56);
    g = { W, H, kw, kh, phone, left: (W - kw * WIDTH) / 2, u: Math.min(kw, kh * 0.95) }; keys.clear(); node.style.height = `${H}px`;
    const caps = svg('g'), labels = svg('g', { class: 'lg-labels' }), gap = phone ? 1.5 : 2.5;
    rows(last).forEach((row, r) => [...row].forEach((key, i) => {
      const wide = key === ' ', x = X(wide ? SPACE[0] : SHIFT[r] + i), w = (wide ? SPACE[1] - SPACE[0] : 1) * kw, f = fingerOf(key);
      const face = svg('g', { class: 'lg-k', style: `--f:var(--f${f})`, role: 'button', 'aria-label': wide ? 'Space bar' : `${cap(key)}, ${NAMES[f].toLowerCase()}`, 'data-key': key },
        svg('rect', { class: 'lg-face', x: x + gap, y: Y(r) + gap, width: w - gap * 2, height: kh - gap * 2 }), svg('rect', { class: 'lg-foot', x: x + gap, y: Y(r + 1) - gap - 5, width: w - gap * 2, height: 5 }),
        (key === 'f' || key === 'j') && svg('path', { class: 'lg-bump', d: `M${x + w / 2 - 5} ${Y(r + 1) - gap - 9}h10` }));
      const text = svg('text', { x: x + w / 2, y: Y(r + 0.5), 'font-size': wide ? 12.5 : clamp(kw * 0.36, 15, 21) }, wide ? 'space' : cap(key));
      caps.append(face); labels.append(text); keys.set(key, { face, text });
    }));
    hands = [0, 1].map(hand => {
      const tips = [0, 1, 2, 3].map(i => at(hand ? rows(last)[1][9 - i] : 'asdf'[i], hand)); tips.push([X(THUMB[0]), Y(THUMB[1])]);
      const parts = { edge: svg('path', { class: 'lg-edge' }), skin: svg('path', { class: 'lg-skin' }), lines: svg('path', { class: 'lg-lines' }), nails: tips.map((_, i) => svg('path', { class: 'lg-nail', style: `--f:var(--f${i === 4 ? 0 : hand ? 8 - i : i + 1})` })) };
      return { home: tips, tips: tips.map(p => ({ p: [...p], v: [0, 0], to: p })), move: { p: [0, 0], v: [0, 0], to: [0, 0] }, parts, node: svg('g', { class: 'lg-hand', transform: hand > 0 && `translate(${X(WIDTH_MID) * 2} 0) scale(-1 1)` }, parts.edge, parts.skin, parts.lines, ...parts.nails) };
    });
    const fade = svg('linearGradient', { id: 'lg-fade', x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, class: 'lg-fade0' }), svg('stop', { offset: 1, class: 'lg-fade1' }));
    node.replaceChildren(svg('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Keyboard. Type on your own keyboard or tap the keys here.' },
      svg('defs', {}, fade), caps, svg('g', { class: 'lg-hands' }, ...hands.map(h => h.node), svg('rect', { x: 0, y: kh * 4 - 6, width: W, height: H - kh * 4 + 6, fill: 'url(#lg-fade)' })), labels));
    hands.forEach(shape); if (wanted) { for (const x of Object.values(keys.get(wanted) ?? {})) x.classList.add('now'); aim(wanted, true); }
  }

  function shape(h) {
    const [mx, my] = h.move.p, f = h.tips.map((t, i) => finger([X(KNUCKLES[i][0]) + mx, Y(KNUCKLES[i][1]) + my], t.p, THICK[i][0] * g.u, THICK[i][1] * g.u, BEND[i]));
    const d = soft(PALM.map(([x, y]) => [X(x) + mx, Y(y) + my])) + f.map(x => x.shape).join('');
    h.parts.edge.setAttribute('d', d); h.parts.skin.setAttribute('d', d); h.parts.lines.setAttribute('d', f.map(x => x.lines).join(''));
    f.forEach((x, i) => { h.parts.nails[i].setAttribute('d', x.nail); h.parts.nails[i].setAttribute('transform', x.place); });
  }

  // Every tip is on a soft spring. The drawing runs only while something moves.
  function step(now) {
    const dt = Math.min(0.03, (now - then) / 1000); then = now; let moving = false;
    for (const h of hands) {
      let busy = false;
      for (const s of [...h.tips, h.move]) for (const k of [0, 1]) { s.v[k] += ((s.to[k] - s.p[k]) * 620 - s.v[k] * 44) * dt; s.p[k] += s.v[k] * dt; if (Math.abs(s.to[k] - s.p[k]) > 0.3 || Math.abs(s.v[k]) > 6) busy = true; }
      if (busy) { shape(h); moving = true; }
    }
    frame = moving ? requestAnimationFrame(step) : 0;
  }
  const run = () => { if (!frame) { then = performance.now(); frame = requestAnimationFrame(step); } };

  function aim(key, jump) {
    const f = fingerOf(key), hand = f ? +(f > 4) : +(before <= 4), i = f ? (hand ? 8 - f : f - 1) : 4;   // the space bar belongs to the thumb of the other hand
    if (f) before = f;
    hands.forEach((h, k) => {
      h.tips.forEach((t, j) => { t.to = h.home[j]; }); h.move.to = [0, 0];
      if (k !== hand || !key) return;
      const to = f ? at(key, hand) : [X(THUMB[0] + 0.2), Y(THUMB[1] - 0.14)], d = [to[0] - h.home[i][0], to[1] - h.home[i][1]];
      h.tips[i].to = to; if (f) { h.move.to = [d[0] * 0.3, d[1] * 0.4]; h.tips.forEach((t, j) => { if (j !== i) t.to = [h.home[j][0] + d[0] * 0.12, h.home[j][1] + d[1] * 0.12]; }); }
    });
    if (still || jump) hands.forEach(h => { for (const s of [...h.tips, h.move]) { s.p = [...s.to]; s.v = [0, 0]; } shape(h); }); else run();
  }

  function press(e) {
    const box = node.getBoundingClientRect(), y = (e.clientY - box.top) / g.kh, x = (e.clientX - box.left - g.left) / g.kw;
    if (y > 4.15) return;
    e.preventDefault(); const r = clamp(Math.floor(y), 0, 3), row = rows(last)[r];
    onKey(r === 3 ? ' ' : row[clamp(Math.floor(x - SHIFT[r]), 0, row.length - 1)]);
  }
  node.addEventListener('pointerdown', e => { if (e.button === 0) press(e); });
  node.addEventListener('click', e => { const k = e.target.closest?.('[data-key]'); if (k && e.detail === 0) onKey(k.dataset.key); });   // screen readers click without a pointer
  new ResizeObserver(draw).observe(node);

  return {
    node,
    // Lights the key that comes next. Without a key the hands rest.
    show(key) { wanted = key; for (const [k, v] of keys) for (const x of [v.face, v.text]) x.classList.toggle('now', k === key); if (g) aim(key || ''); },
    hit(key, right) { const k = keys.get(key); if (!k) return; const name = right ? 'hit' : 'miss'; k.face.classList.add(name); setTimeout(() => k.face.classList.remove(name), right ? 110 : 260); },
  };
}
