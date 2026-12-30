// The careful friend at the bench: names every place in plain words, and says stop before something would break.
import { HOLES, KINDS, holeOf } from './net.js';
import { partOf } from './projects.js';
const plain = n => n.replace(/#\d+$/, '').replace(/_/g, ' ');
const RAIL = { 'T+': 'plus row at the top', 'T-': 'minus row at the top', 'B+': 'plus row at the bottom', 'B-': 'minus row at the bottom' };

// 'D9', 'hole a12', 'orange wire of the servo'. short: for the small label in the picture
export function titleOf(w, id, short) { const h = holeOf(id); if (h) return h.rail ? (short ? h.rail.replace('-', '−') : RAIL[h.rail]) : short ? id : `hole ${id}`; const [key, leg] = id.split('.'), p = leg && w.net.parts.get(key); if (p) { const n = KINDS[p.kind].free.find(f => f[0] === leg)[1]; return short ? n : `${n} of the ${partOf(key).name.toLowerCase()}`; } return plain(id); }
// what else hangs on this place
export function about(w, id) {
  const { net } = w, h = holeOf(id), root = net.net(id), legs = [...net.parts].flatMap(([k, p]) => (p.at ? Object.entries(p.legs).filter(([, q]) => net.net(q) === root).map(([l]) => `${KINDS[p.kind].leg?.[l] ? `${KINDS[p.kind].leg[l]} of the ` : ''}${partOf(k).name}`) : [])), pins = [...new Set([...net.pins].filter(([i, n]) => i !== id && net.root(net.pinNode(n)) === root && n !== net.pins.get(id)).map(([, n]) => plain(n)))].slice(0, 3), all = [...new Set([...legs, ...pins])];
  return all.length ? `Connected to ${all.join(', ')}` : h ? (h.rail ? 'All 25 holes of this row are joined.' : 'These five holes are joined.') : '';
}
// what a visitor typed: a pin name, a hole, a long row, or a contact like "servo red"
export function pointFrom(w, text) {
  const t = text.trim().toLowerCase().replace(/^(pin|hole)\s+/, '').replace('−', '-'), used = w.net.used(), free = list => list.find(i => !used.has(i)) ?? null; if (!t) return null; if (/^[a-j]\d{1,2}$/.test(t) && holeOf(t)) return free([t]); const rail = /^([tb])\s*([+-])$/.exec(t); if (rail) return free(HOLES.filter(h => h.rail === rail[1].toUpperCase() + rail[2]).map(h => h.id));
  const pins = [...w.net.pins].filter(([, n]) => plain(n).toLowerCase() === t || n.toLowerCase() === t || (/^\d+$/.test(t) && n.toLowerCase() === w.s.number(+t)?.toLowerCase())).map(([i]) => i); if (pins.length) return free(pins); for (const [k, p] of w.net.parts) if (!p.at) for (const [n, name] of KINDS[p.kind].free) { const words = `${partOf(k).name} ${name}`.toLowerCase(); if (t.split(/\s+/).every(x => words.includes(x))) return free([`${k}.${n}`]); } return null;
}

// The first thing that would do harm, in one sentence. Nothing: all is well.
export function danger(w) {
  const { net, s } = w, G = net.root(':GND'), plus = Object.entries(s.supply).map(([n, v]) => [plain(n), v, net.root(net.pinNode(n))]); for (const [n, , r] of plus) if (r === G) return `Stop, short circuit: ${n} and GND are joined. On a real board this can damage the board and the USB port.`; for (const [a, v, r] of plus) for (const [b, u, q] of plus) if (r === q && v > u + 0.5) return `Stop: ${a} and ${b} are joined. They have different voltages, and this can destroy the board.`;
  const pins = [...new Set(net.pins.values())].filter(n => w.board.data.pins[n]?.use.some(u => u === 'gpio' || u === 'analog') && !(n in s.supply)); if (s.volt < 4) { for (const n of pins) { const r = net.root(net.pinNode(n)), high = plus.find(([, v, q]) => v > 4 && q === r); if (high) return `Stop: ${high[0]} has 5 V, but ${plain(n)} can only take 3.3 V. The pin would be destroyed.`; const son = net.find('son.echo'); if (son.length && son[0] === r) return `Stop: Echo gives 5 V, but ${plain(n)} can only take 3.3 V. The two resistors have to be in between.`; } }
  for (const n of w.outputs) { const r = net.root(net.pinNode(n)); if (r === G || plus.some(q => q[2] === r)) return `Stop: the program switches ${plain(n)} on and off. Connected directly to ${r === G ? 'GND' : 'plus'} it would be a short circuit.`; }
  for (const p of net.parts.values()) { const at = l => net.net(p.legs[l]), high = r => plus.some(q => q[2] === r); if (p.kind === 'diode' && high(at('a')) && at('k') === G) return 'Stop: the diode is the wrong way round. It would lead the current straight from plus to GND.'; if (p.kind === 'motor') for (const l of ['1', '2']) { const n = pins.find(q => net.root(net.pinNode(q)) === at(l)); if (n) return `Stop: the motor needs far more current than ${plain(n)} can give. Only the transistor may switch it.`; } if (p.kind === 'servo' && at('vcc') === G) return 'Stop: the red wire of the servo is plus. It must not go to GND.'; if (p.kind === 'servo' && high(at('gnd'))) return 'Stop: the brown wire of the servo is ground. It must not go to plus.'; if (p.kind === 'sonar' && (high(at('gnd')) || at('vcc') === G)) return 'Stop: plus and GND of the sensor are swapped. That would destroy it.'; if (p.kind === 'led' && ((high(at('a')) && at('k') === G) || (high(at('k')) && at('a') === G))) return `Stop: the LED sits directly between plus and GND. Without a resistor it breaks at once.`; }
  return null;
}
