// Shows a drawing from a lesson file. It is read as a picture file and built again piece by piece: only plain shapes, plain
// measurements and the eight classes of the format get through, so a file can never bring in a script, a link or its own colours.
import { svg } from '../kit.js';
const SHAPES = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan']);
const MEASURES = new Set(['d', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'points', 'transform', 'font-size', 'text-anchor', 'dx', 'dy']);
const CLASSES = new Set(['l', 'l2', 'f', 'a', 'w', 'd', 't', 'tb']);
function copy(from) {
  const props = {}, words = from.localName === 'text' || from.localName === 'tspan';
  for (const { name, value } of from.attributes) if (MEASURES.has(name)) props[name] = value;
  props.class = (from.getAttribute('class') ?? '').split(/\s+/).filter(c => CLASSES.has(c)).join(' ') || null;
  return svg(from.localName, props, ...kids(from, words));
}
const kids = (from, words) => [...from.childNodes].flatMap(k => k.nodeType === 1 && SHAPES.has(k.localName) ? [copy(k)] : words && k.nodeType === 3 ? [k.data] : []);
export function drawing(d) {
  if (!d?.svg) return null;
  const root = new DOMParser().parseFromString(d.svg, 'image/svg+xml').documentElement, box = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  if (root.localName !== 'svg' || box.length !== 4 || box.some(Number.isNaN)) return null;
  return svg('svg', { viewBox: box.join(' '), class: 'sk-draw', role: 'img', 'aria-label': d.alt }, ...kids(root, false));
}
