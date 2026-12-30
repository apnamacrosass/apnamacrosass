// The month as a strip of days, drawn to scale: a column for what is still there on each evening, the bills hanging from their days, today,
// and a dashed line for the rest of the month. One control for finger, mouse and arrow keys; every day can also be read as text.
import { svg, clamp } from '../../kit.js';
import { country, lang } from '../local.js';

const FONT = "600 13px Inter, 'Inter stand-in', system-ui, sans-serif", pen = document.createElement('canvas').getContext('2d');
const wide = (text, font = FONT) => { pen.font = font; return pen.measureText(text).width; };
const nice = n => { const p = 10 ** Math.floor(Math.log10(n)); return [1, 2, 2.5, 5, 10].find(x => x * p >= n) * p; };

// read() gives { r: the row of days, sel, example }, pick(day) is told the chosen day, label(b) the words on a bill, tell(day) the day as text
export function strip(node, { read, pick, label, tell, cash, today }) {
  const draw = svg('svg', { 'aria-hidden': 'true' }); node.append(draw); node.tabIndex = 0; node.setAttribute('role', 'slider'); let cell = 10, count = 30, look = null, at = 1;
  function paint() {
    const { r, sel, example } = read(), W = Math.max(280, node.clientWidth), big = W > 700, short = new Intl.NumberFormat(`${lang()}-${country()}`, { notation: 'compact', maximumFractionDigits: 1 });
    const value = d => d.n <= r.now ? (r.known ? d.left : d.spent) : d.guess ?? null, shown = r.days.map(value).filter(v => v !== null), hi = Math.max(...shown, shown.length ? 0 : r.base, 1), lo = Math.min(0, ...shown), gap = nice((hi - lo) / 3.4), ticks = []; for (let v = Math.ceil(lo / gap) * gap; v <= hi + gap * 0.01; v += gap) ticks.push(v);
    const gutter = Math.max(...ticks.map(v => wide(short.format(v), FONT))) + 8, top = 24, H = big ? 214 : 164, inner = W - gutter, y = v => top + (hi - v) / (hi - lo) * (H - top), ruler = H + 9, x = d => (d - 0.5) * cell; cell = inner / r.n; count = r.n; at = clamp(look ?? sel, 1, r.n);
    const back = svg('g'), front = svg('g'), tops = []; // tops: where something is drawn, so that no number stands on it
    for (const v of ticks) back.append(svg('path', { d: `M0 ${y(v).toFixed(1)}H${inner.toFixed(1)}`, class: v === 0 ? 'bu-0' : 'bu-g' }), svg('text', { x: W, y: y(v) + 4, 'text-anchor': 'end' }, short.format(v)));
    // the columns
    const bw = Math.min(24, cell - Math.max(2, cell * 0.16)), rr = Math.min(4, bw / 2);
    for (const d of r.days) { if (d.n > r.now) break; const v = value(d); if (!v) continue; let a = y(Math.max(v, 0)), b = y(Math.min(v, 0)); const h = Math.max(b - a, 1.5); if (v < 0) b = a + h; else a = b - h; const q = Math.min(rr, h), l = x(d.n) - bw / 2, e = l + bw; tops.push([l, e, a]); front.append(svg('path', { class: `bu-c${v < 0 ? ' minus' : ''}${r.known ? '' : ' spent'}${d.n === at && at !== r.now ? ' sel' : ''}`, d: v >= 0 ? `M${l} ${b}V${a + q}Q${l} ${a} ${l + q} ${a}H${e - q}Q${e} ${a} ${e} ${a + q}V${b}Z` : `M${l} ${a}V${b - q}Q${l} ${b} ${l + q} ${b}H${e - q}Q${e} ${b} ${e} ${b - q}V${a}Z` })); }
    // the way to the end of the month
    const last = r.days.at(-1), eye = r.days[at - 1]; let end = null;
    if (last.guess !== undefined) { const from = r.now ? [x(r.now), y(value(r.days[r.now - 1]))] : [0, y(r.base)], line = r.days.slice(r.now).map(d => `L${x(d.n).toFixed(1)} ${y(d.guess).toFixed(1)}`).join(''); front.append(svg('path', { class: 'bu-pace', d: `M${from[0].toFixed(1)} ${from[1].toFixed(1)}${line}` }), svg('circle', { class: 'bu-end', cx: x(last.n), cy: y(last.guess), r: 5 })); end = last; for (const d of r.days.slice(r.now)) tops.push([x(d.n) - cell / 2, x(d.n) + cell / 2, y(d.guess) - 4]); }
    const words = (d, v) => { const text = `${d.n > r.now ? '≈ ' : ''}${cash(v)}`, w2 = wide(text, FONT.replace('600 13', '700 14')), left = clamp(x(d.n) - w2 / 2, 0, inner - w2); return { text, left, w2, up: Math.max(13, Math.min(H, ...tops.filter(q => q[0] < left + w2 + 2 && q[1] > left - 2).map(q => q[2])) - 8) }; }, write = q => front.append(svg('text', { class: 'bu-v', x: q.left, y: q.up }, q.text));
    const seen = value(eye), voice = seen === null ? null : words(eye, seen), other = end && at !== last.n ? words(last, last.guess) : null; if (voice) { write(voice); if (at > r.now) back.append(svg('path', { class: 'bu-look', d: `M${x(at).toFixed(1)} ${H}V${(voice.up + 5).toFixed(1)}` })); }
    if (other && (!voice || other.left > voice.left + voice.w2 + 8 || Math.abs(other.up - voice.up) > 18)) write(other);
    // the ruler with its days; the weeks have longer lines
    for (const d of r.days) front.append(svg('path', { class: new Date(`${d.k}T12:00Z`).getUTCDay() === 1 ? 'bu-week' : 'bu-tick', d: `M${(x(d.n) - cell / 2).toFixed(1)} ${H + 1}v${new Date(`${d.k}T12:00Z`).getUTCDay() === 1 ? 9 : 5}` }));
    const marks = big ? r.days.map(d => d.n) : [1, 5, 10, 15, 20, 25, r.n], nowDay = r.days.findIndex(d => d.k === today()) + 1 || (example ? r.now : 0), put = new Set(), number = (n, kind) => { if ([...put].some(q => Math.abs(x(q) - x(n)) < (big ? 20 : 21))) return; put.add(n); const cy = ruler + 13; if (kind === 'on') front.append(svg('rect', { class: 'bu-pill', x: x(n) - 11, y: cy - 10, width: 22, height: 20, rx: 6 })); if (n === at) front.append(svg('rect', { class: 'bu-pick', x: x(n) - 13, y: cy - 12, width: 26, height: 24, rx: 8 })); front.append(svg('text', { class: `bu-n ${kind}`, x: x(n), y: cy + 4.5, 'text-anchor': 'middle' }, String(n))); };
    if (at !== nowDay || !nowDay) number(at, 'sel'); if (nowDay) number(nowDay, 'on'); for (const n of marks) number(n, '');
    // the bills hang from their days, each where the fewest cords run behind a paper; with many bills the paid ones are only a small mark
    const all = r.days.flatMap(d => d.bills.map(b => ({ b, n: d.n }))), y0 = ruler + 38, row = 31, papers = [], tags = svg('g'), room = big ? 26 : 15, many = all.length > (big ? 12 : 6);
    for (const q of [...all].reverse()) { let text = label(q.b); const cut = text.name.length > room ? `${text.name.slice(0, room - 1).trim()}…` : text.name; text = many && q.b.paid ? '✓' : `${text.before}${cut} ${text.sum}`; const w2 = wide(text) + 26, cx = x(q.n); let best = null;
      [clamp(cx - 12, 0, W - w2), clamp(cx - w2 + 12, 0, W - w2)].forEach((l, i) => { for (let lane = 0; lane <= papers.length; lane++) { if (papers.some(p => p.lane === lane && l < p.l + p.w2 + 6 && l + w2 + 6 > p.l)) continue; const cost = lane + i * 0.4 + 2.5 * papers.filter(p => p.lane < lane && cx > p.l - 2 && cx < p.l + p.w2 + 2 || p.lane > lane && p.cx > l - 2 && p.cx < l + w2 + 2).length; if (!best || cost < best.cost) best = { l, lane, cost }; } }); papers.push({ ...best, w2, cx, text, b: q.b }); }
    for (const p of papers) { const t0 = y0 + p.lane * row; back.append(svg('path', { class: 'bu-cord', d: `M${p.cx.toFixed(1)} ${ruler + 27}V${t0}` })); tags.append(svg('g', { class: `bu-tag ${p.b.paid ? 'paid' : p.b.late ? 'late' : 'open'}` }, svg('rect', { class: 'bu-paper', x: p.l, y: t0, width: p.w2, height: 25, rx: 4 }), svg('circle', { class: 'bu-hole', cx: clamp(p.cx, p.l + 7, p.l + p.w2 - 7), cy: t0, r: 3.2 }), svg('text', { class: 'bu-w', x: p.l + 13, y: t0 + 17.5 }, p.text))); }
    const lanes = papers.length ? Math.max(...papers.map(p => p.lane)) + 1 : 0, tall = ruler + 32 + (lanes ? lanes * row + 6 : 0); draw.setAttribute('viewBox', `0 0 ${W} ${tall}`); draw.setAttribute('height', tall); draw.replaceChildren(back, front, tags);
    node.classList.toggle('bu-example', Boolean(example)); node.style.minHeight = `${tall}px`; for (const [k, v] of Object.entries({ valuemin: 1, valuemax: r.n, valuenow: at, valuetext: tell(eye) })) node.setAttribute(`aria-${k}`, v);
  }
  const under = e => clamp(Math.ceil((e.clientX - node.getBoundingClientRect().left) / cell), 1, count), show = d => { if (d !== look) { look = d; paint(); pick(d ?? read().sel, true); } }; let held = false, old = 1;
  node.addEventListener('pointerdown', e => { if (e.button) return; held = true; look = null; old = read().sel; pick(under(e)); paint(); try { node.setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ } });
  node.addEventListener('pointermove', e => { if (held) { const d = under(e); if (d !== at) { pick(d); paint(); } } else if (e.pointerType === 'mouse') show(under(e)); });
  node.addEventListener('pointerup', () => { held = false; }); node.addEventListener('pointercancel', () => { if (held) { held = false; pick(old); paint(); } /* the finger wanted to scroll */ }); node.addEventListener('pointerleave', () => { if (!held) show(null); });
  node.addEventListener('keydown', e => { const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, PageDown: at - 7, PageUp: at + 7, Home: 1, End: count }[e.key]; if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); look = null; pick(clamp(to, 1, count)); paint(); });
  let was = 0; new ResizeObserver(() => { if (Math.abs(node.clientWidth - was) > 1) { was = node.clientWidth; paint(); } }).observe(node); document.fonts?.ready.then(paint);
  return { paint };
}
