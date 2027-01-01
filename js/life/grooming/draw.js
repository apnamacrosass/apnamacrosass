// Every picture of the page has a short name, for example "hands:palms" or "brush:3". Some pictures move with the clock.
import { svg } from '../../kit.js';
import { HANDS } from './hands.js';
import { brushing, clean, gap, tongue } from './mouth.js';
import { FACE, BODY, PIT, FOOT, NAIL, SKIN, ROOTS, face } from './people.js';
import { THINGS } from './things.js';

export const ORDER = [0, 1, 2, 3].flatMap(q => ['out', 'in', 'top'].map(side => [q, side]));
const SETS = { hands: HANDS, face: FACE, body: BODY, pit: PIT, foot: FOOT, nail: NAIL, skin: SKIN, root: ROOTS, thing: THINGS, gap: { in: () => gap('in'), left: () => gap('left'), right: () => gap('right') }, tongue: { out: () => tongue(0), pull: () => tongue(0) }, mouth: { clean } };
export const NAMES = [...Object.entries(SETS).flatMap(([set, list]) => Object.keys(list).map(k => `${set}:${k}`)), ...ORDER.map((_, i) => `brush:${i}`)];
export function picture(name, { tone = 2, hair = 0, label = '' } = {}) {
  const [set, one] = name.split(':'), made = set === 'brush' ? brushing(+one, ORDER) : SETS[set][one](), kids = (made.kids ?? made).flat(9).filter(Boolean);
  return { node: svg('svg', { viewBox: '0 0 460 320', class: `gr-pic gr-t${tone} gr-h${hair}`, role: 'img', 'aria-label': label }, kids), move: made.move ?? null };
}
export const portrait = (look, { tone = 2, hair = 0, label } = {}) => svg('svg', { viewBox: '92 -12 276 332', class: `gr-pic gr-t${tone} gr-h${hair}`, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) }, face({ look }).flat(9).filter(Boolean));
