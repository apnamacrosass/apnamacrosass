// The plate from above: foods lie in their part, as large as their weight says; around them the rim with one mark for every nutrient.
import { clamp, still, svg } from '../../kit.js';
import { t } from '../words.js';
import { num } from '../local.js';
import { PARTS, RIM } from './calc.js';
import { picture } from './draw.js';
import { NUT } from './names.js';

const TAU = Math.PI * 2, STEP = TAU / RIM.length, IN = 170, OUT = 207, WELL = 148, WORD = 223;
const at = (r, a) => [r * Math.sin(a), -r * Math.cos(a)], put = p => p.map(x => x.toFixed(1)).join(' ');
const ring = (r1, r2, a, b) => `M${put(at(r1, a))}L${put(at(r2, a))}A${r2} ${r2} 0 0 1 ${put(at(r2, b))}L${put(at(r1, b))}A${r1} ${r1} 0 0 0 ${put(at(r1, a))}Z`;
const SIDE = { green: [Math.PI, TAU], grain: [0, TAU / 4], strong: [TAU / 4, Math.PI] };

// Where the foods lie: pushed apart inside their part until they hardly touch; if there is no room, all of them get smaller
export function places(plate, by, most = 1.5) {
  const out = new Map(), small = plate.filter(p => PARTS[by[p.id].group] === 'small'), hole = small.length ? 20 + (small.length - 1) * 15 : 0; small.forEach((p, i) => out.set(p.id, { x: (i - (small.length - 1) / 2) * 33, y: 0, r: 25 }));
  // the same scale for all parts: the largest one at which everything still has room
  for (let size = most, turn = 0; turn < 30; turn++, size *= .93) {
    let worst = 0; for (const [part, [a, b]] of Object.entries(SIDE)) {
      const list = plate.filter(p => PARTS[by[p.id].group] === part), edge = [[Math.cos(a), Math.sin(a)], [-Math.cos(b), -Math.sin(b)]]; let off = 0;
      const s = list.map((p, i) => { const [x, y] = at(WELL * .55, a + (b - a) * (i + .5) / list.length); return { id: p.id, x, y, r: clamp(3.75 * size * Math.sqrt(p.g), 19 * Math.min(1, size), part === 'green' ? 70 : 58) }; });
      for (let k = 0; k < 110; k++) {
        off = 0; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const dx = s[j].x - s[i].x, dy = s[j].y - s[i].y, d = Math.hypot(dx, dy) || .1, over = (s[i].r + s[j].r) * .95 - d; if (over > 0) { off = Math.max(off, over); const m = over / 2 / d; s[i].x -= dx * m; s[i].y -= dy * m; s[j].x += dx * m; s[j].y += dy * m; } }
        for (const p of s) {
          for (const [nx, ny] of edge) { const d = p.x * nx + p.y * ny - p.r * .88; if (d < 0) { p.x -= nx * d; p.y -= ny * d; off = Math.max(off, -d * .6); } }
          const q = Math.hypot(p.x, p.y) || .1, far = WELL - p.r * .93, near = hole ? hole + p.r * .82 : 0; if (q > far) { p.x *= far / q; p.y *= far / q; off = Math.max(off, (q - far) * .6); } else if (q < near) { p.x *= near / q; p.y *= near / q; }
        }
      }
      worst = Math.max(worst, off); for (const p of s) out.set(p.id, p);
    }
    if (worst < 3) break;
  }
  return out;
}

// draws into box; choose(kind, id) is called when somebody touches a food or a mark
export function plate(box, db, choose) {
  const marks = {}, foods = new Map(), shown = Object.fromEntries(RIM.map(n => [n, 0])), lying = svg('g'), rim = svg('g', { class: 'nu-rim', role: 'group', 'aria-label': t('What the plate contains') });
  RIM.forEach((n, i) => {
    const a = (i - .5) * STEP + .025, b = (i + .5) * STEP - .025, deg = i * 360 / RIM.length, down = deg > 90 && deg < 270, fill = svg('path', { class: 'nu-fill' }), third = svg('path', { class: 'nu-third', d: `M${put(at(IN + (OUT - IN) / 3, a))}A${IN + (OUT - IN) / 3} ${IN + (OUT - IN) / 3} 0 0 1 ${put(at(IN + (OUT - IN) / 3, b))}` });
    const g = svg('g', { class: 'nu-mark', role: 'button', tabindex: i ? -1 : 0, onclick: () => choose('nut', n) }, svg('path', { class: 'nu-hit', d: ring(IN - 6, 239, a, b) }), svg('path', { class: 'nu-track', d: ring(IN, OUT, a, b) }), fill, third, svg('text', { class: 'nu-word', transform: `rotate(${down ? deg - 180 : deg}) translate(0 ${down ? WORD : -WORD})` }, t(NUT[n][3] ?? NUT[n][0])));
    marks[n] = { g, fill, a, b }; rim.append(g);
  });
  rim.addEventListener('keydown', e => { const i = RIM.findIndex(n => marks[n].g === e.target), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: RIM.length - 1 }[e.key]; if (['Enter', ' '].includes(e.key)) { e.preventDefault(); choose('nut', RIM[i]); } else if (to !== undefined) { e.preventDefault(); const n = RIM[(to + RIM.length) % RIM.length]; for (const m of RIM) marks[m].g.setAttribute('tabindex', m === n ? 0 : -1); marks[n].g.focus(); } });
  const line = (...p) => svg('path', { class: 'nu-line', d: p.map(([r, a], i) => `${i % 2 ? 'L' : 'M'}${put(at(r, a))}`).join('') }), parts = {}, name = (part, text, deg, down) => parts[part] = svg('text', { class: 'nu-part', transform: `rotate(${deg}) translate(0 ${down ? 138 : -138})` }, text);
  box.replaceChildren(svg('svg', { viewBox: '-240 -240 480 480', role: 'group', 'aria-label': t('A plate, seen from above') }, svg('circle', { class: 'nu-dish', r: 162 }), svg('circle', { class: 'nu-well', r: WELL + 3 }), line([24, 0], [WELL, 0], [24, Math.PI], [WELL, Math.PI], [24, TAU / 4], [WELL, TAU / 4]), name('green', t('Vegetables and fruit'), -90), name('grain', t('Grains and roots'), 45), name('strong', t('Pulses, nuts, egg, fish'), -45, true), rim, lying));
  let run = 0; const paint = (n, v) => { shown[n] = v; const { fill, a, b } = marks[n]; fill.setAttribute('d', v > .004 ? ring(IN, IN + (OUT - IN) * Math.min(1, v), a, b) : ''); };
  function fill(share) {
    const from = { ...shown }, born = performance.now(), mine = ++run; const step = now => { if (mine !== run) return; const k = still ? 1 : Math.min(1, (now - born) / 450), e = 1 - (1 - k) ** 3; for (const n of RIM) paint(n, from[n] + ((share[n] ?? 0) - from[n]) * e); if (k < 1) requestAnimationFrame(step); }; step(still ? born + 500 : born);
    for (const n of RIM) { const m = marks[n].g; m.classList.toggle('over', share[n] >= 1 / 3); m.setAttribute('aria-label', share[n] === undefined ? `${t(NUT[n][0])}: ${t('no reference value')}` : t('{name}: {n} percent of a day', { name: t(NUT[n][0]), n: num(share[n] * 100) })); }
  }
  return {
    show(list, share, chosen, title) {
      const where = places(list, db.by); for (const k in parts) parts[k].style.display = list.some(p => PARTS[db.by[p.id].group] === k) ? 'none' : ''; for (const [id, node] of foods) if (!where.has(id)) { node.remove(); foods.delete(id); }
      for (const p of list) {
        const { x, y, r } = where.get(p.id); let node = foods.get(p.id); const go = () => { node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(r / 50).toFixed(3)})`; };
        if (!node) { const pick = () => choose('food', p.id); let hit; node = svg('g', { class: 'nu-food', role: 'button', tabindex: 0, onclick: pick, onkeydown: e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); pick(); } } }, hit = svg('circle', { class: 'nu-touch' }), svg('circle', { class: 'nu-ring', r: 53 }), svg('image', { href: picture(p.id, db.by[p.id].group), x: -52, y: -52, width: 104, height: 104 })); node.hit = hit; foods.set(p.id, node); node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(.05)`; lying.append(node); if (still) go(); else requestAnimationFrame(() => requestAnimationFrame(go)); } else go();
        node.hit.setAttribute('r', Math.max(52, 27.5 * 50 / r)); node.classList.toggle('on', chosen?.kind === 'food' && chosen.id === p.id); node.setAttribute('aria-label', title(p));
      }
      for (const n of RIM) { const on = chosen?.kind === 'nut' && chosen.id === n; marks[n].g.classList.toggle('on', on); marks[n].g.setAttribute('aria-pressed', on); } fill(share);
    }
  };
}
