// The breathing circle. The outer ring is one breath, second by second, and lights up while the breath runs. Inside, the rings spread while
// you breathe in and come back while you breathe out. Without movement (system setting or tick box) only the words, the count and the seconds change.
import { $, $$, still, svg } from '../../kit.js';
import { say } from '../frame.js';
import { t, w } from '../words.js';
import { num } from '../local.js';
import { RHYTHMS, breath, breaths, moment } from './calc.js';
import { follow } from './tone.js';
import { awake, left } from './awake.js';

const WORD = { in: w('Breathe in'), full: w('Hold'), out: w('Breathe out'), empty: w('Hold') }, CORNER = { in: [434, 22, 'end'], full: [434, 412, 'end'], out: [6, 412, 'start'], empty: [6, 22, 'start'] };
const C = 220, R = 198, REST = .62, LEAD = 4, at = (r, turn) => [C + r * Math.sin(turn * 2 * Math.PI), C - r * Math.cos(turn * 2 * Math.PI)].map(x => x.toFixed(2));
const arc = (r, a, b) => `M${at(r, a)}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${at(r, b)}`;
let run = null, shape;
const chosen = () => $('input[name=rhythm]:checked').value, minutes = () => +$('input[name=minutes]:checked').value, calm = () => $('#calmly').checked;

function pose(air) { const d = 70 + 8 * air; shape.disc.setAttribute('r', d.toFixed(2)); shape.waves.forEach((c, i) => c.setAttribute('r', (d + 3 + (i + 1) / 6 * (177 - d) * (.06 + .94 * air)).toFixed(2))); }
function draw() {
  const id = chosen(), whole = breath(id), marks = [], names = []; let from = 0;
  for (const [kind, n] of RHYTHMS[id]) {
    const [x, y, anchor] = CORNER[kind]; names.push(svg('g', { class: 'we-name', 'text-anchor': anchor }, svg('text', { x, y }, t(WORD[kind])), svg('text', { x, y: y + 21 }, t('{n} seconds', { n: num(n) }))));
    for (let j = 0; j < n; j++) marks.push(svg('path', { d: arc(R, (from + j) / whole + (j ? .003 : .009), (from + j + 1) / whole - (j < n - 1 ? .003 : .009)), class: kind === 'full' || kind === 'empty' ? 'we-sec thin' : 'we-sec' })); from += n;
  }
  const waves = Array.from({ length: 6 }, (_, i) => svg('circle', { cx: C, cy: C, class: 'we-wave', 'stroke-width': 3.6 - i * .45, opacity: 1 - i * .11 })), disc = svg('circle', { cx: C, cy: C, class: 'we-disc' }), dot = svg('circle', { r: 9, class: 'we-dot', visibility: 'hidden' });
  shape = { marks, names, waves, disc, dot }; $('#ring').replaceChildren(...waves, disc, ...marks, ...names, dot); pose(1); for (const p of $$('[data-why]')) p.hidden = p.dataset.why !== id;
  const n = breaths(id, minutes()), m = minutes(); $('#left').textContent = m === 1 ? t('1 minute, {n} breaths', { n: num(n) }) : t('{m} minutes, {n} breaths', { m: num(m), n: num(n) });
}
const words = (word, count) => { $('#word b').textContent = word; $('#word span').textContent = count; };
function frame() {
  if (!run) return; run.next = requestAnimationFrame(frame); const sec = (performance.now() - run.t0) / 1000;
  if (sec < 0) { pose(calm() ? REST : Math.min(1, -sec / (LEAD - .5)) ** 1.6); return; }
  const m = moment(run.kind, sec); if (m.turn >= run.n) { stop(true); return; }
  if (calm()) { if (run.air !== REST) { pose(run.air = REST); shape.dot.setAttribute('visibility', 'hidden'); } } else { run.air = m.air; pose(m.air); const [x, y] = at(R, m.at); shape.dot.setAttribute('cx', x); shape.dot.setAttribute('cy', y); shape.dot.setAttribute('visibility', 'visible'); }
  if (m.second === run.second && m.turn === run.turn) return; const other = m.part !== run.part || run.turn === undefined; Object.assign(run, { second: m.second, turn: m.turn, part: m.part });
  shape.marks.forEach((p, j) => p.classList.toggle('on', j <= m.second)); words(t(WORD[m.kind]), num(m.count)); $('#left').textContent = t('{time} left', { time: left(Math.ceil(run.n * breath(run.kind) - sec)) });
  if (other) { shape.names.forEach((g, i) => g.classList.toggle('on', i === m.part)); $('#breathSay').textContent = t(WORD[m.kind]); }
}
function sound() {
  run.sound?.stop(); run.sound = null; if (!$('#tone').checked) return; const whole = breath(run.kind), now = (performance.now() - run.t0) / 1000, list = [];
  for (let k = Math.max(0, Math.floor(now / whole)); k < run.n; k++) { let a = k * whole - now; for (const [kind, n] of RHYTHMS[run.kind]) { list.push({ kind, a, b: a + n }); a += n; } }
  run.sound = follow(list); if (!run.sound) say(t('This browser cannot play the tone.'));
}
function begin() {
  const kind = chosen(); run = { kind, n: breaths(kind, minutes()), t0: performance.now() + LEAD * 1000, free: awake() }; $('#go').hidden = true; $('#word').hidden = false; $('#halt').hidden = false; $('#feel').hidden = true; $('#circle').classList.add('runs');
  words(t('Sit comfortably'), ''); $('#breathSay').textContent = t('Sit comfortably'); $('#left').textContent = t('It begins in a moment'); $('#halt').focus({ preventScroll: true }); sound(); frame();
}
function stop(done) {
  if (!run) return; cancelAnimationFrame(run.next); run.sound?.stop(); run.free(); const n = run.n, focus = document.activeElement === $('#halt') || document.activeElement === document.body; run = null;
  $('#go').hidden = false; $('#word').hidden = true; $('#halt').hidden = true; $('#circle').classList.remove('runs'); draw(); if (focus) $('#go').focus({ preventScroll: true });
  if (done) { const text = t('That was it: {n} breaths. Stay seated for a moment if you like.', { n: num(n) }); $('#left').textContent = text; $('#breathSay').textContent = text; $('#feel').hidden = false; } else $('#breathSay').textContent = '';
}
export function breathing(mood) {
  if (still) $('#calmly').checked = true; draw(); $('#go').onclick = begin; $('#halt').onclick = () => stop(false); $('#feel').onclick = () => mood(); $('#ring').onclick = () => { if (!run) begin(); };
  for (const i of $$('input[name=rhythm], input[name=minutes]')) i.addEventListener('change', () => { if (run) stop(false); else { $('#feel').hidden = true; draw(); } });
  $('#tone').addEventListener('change', () => { if (run) sound(); }); $('#calmly').addEventListener('change', () => { if (run) run.air = null; });
  addEventListener('pagehide', () => stop(false));
}
