// The lessons: buttons that show a part on the machine, and the drawing "let go" that compares two ways to calculate.
import { $, $$, again } from '../kit.js';
import { plot } from './plots.js';
import { exact, rk4 } from './sim.js';
const SECONDS = 3, HIGH = 10, W = 2 * Math.PI * 1.3; // seconds, centimetres, 1.3 swings a second

export function lessons(show) {
  for (const b of $$('[data-show]')) b.addEventListener('click', () => show(b.dataset.show));
  const canvas = $('#suswing'), range = $('#suzeta'), out = $('#suzetaout'), say = $('#suzetasay');
  function draw() {
    const z = +range.value, line = Float32Array.from({ length: 601 }, (_, i) => exact(W, z, HIGH, i / 600 * SECONDS)), dots = [[0, HIGH]]; let y = [HIGH, 0], worst = 0; const h = 1 / 2000, f = (t, [x, v]) => [v, -W * W * x - 2 * z * W * v];
    for (let i = 1; i <= SECONDS / h; i++) { y = rk4(f, 0, y, h); worst = Math.max(worst, Math.abs(y[0] - exact(W, z, HIGH, i * h))); if (i % 300 === 0) dots.push([i * h, y[0]]); }
    plot(canvas, { time: SECONDS, unit: 'cm', least: [-10, 10], lines: [{ y: line, colour: '--su-body' }], dots: { at: dots, colour: '--su-wheel' } });
    out.textContent = z.toFixed(2); say.textContent = z === 0 ? 'No damping: it swings for ever.' : z < 0.2 ? 'It keeps bouncing for a long time.' : z < 0.6 ? 'It bounces a little, then it is calm.' : z < 1 ? 'It comes back almost without a bounce.' : z === 1 ? 'The fastest way back without any bounce.' : 'Too much: it creeps back slowly.'; $('#suzetadiff').textContent = worst < 1e-6 ? '0.000001' : worst.toPrecision(1);
  }
  range.addEventListener('input', draw); again(draw); new ResizeObserver(draw).observe(canvas.parentElement);
}
