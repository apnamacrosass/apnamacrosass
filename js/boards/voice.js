// Every text that this page reads aloud, as plain text. The Listen button speaks exactly what these functions return, the
// cards show the same words, and texts() lists all of them for the recording. Nothing in here touches the page or three.js.
import { BOARDS, LAYERS, load } from './boards.js';
import { SETUP } from './setups.js';
import { PROJECTS } from './projects.js';

export const HOW = 'Tap a part or a pin. Turn the board with one finger, zoom with two.';
export const BUILD = 'Drag a part onto its outline on the board. You can also tap the part and then tap its place.', SMALL = 'The very small parts are already on the board.';
export const SEEK = 'Look for the outline of the same size and tap it. Or choose the letter below.';
export const PRESS_RUN = 'Run the program and see what happens.';

const COUNT = n => ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][n] ?? n;
// What a strip of pins is. Its rows look alike, so the first one tells the kind.
export const strip = rows => `${COUNT(rows.reduce((a, q) => a + q.n, 0))} ${rows[0].pads ? 'gold pads on the board. Clips or solder make the contact.' : rows[0].female ? 'small holes with springs inside. The end of a wire goes in and is held.' : rows[0].down ? 'metal pins that point down. They fit into a breadboard.' : 'metal pins that point up. Wires with a small socket go onto them.'}`;
// The name of a pin as it is written on the board
export const title = (d, name) => (d.show?.[name] ?? name).replace(/_/g, ' ');

export const board = d => `${d.name}. ${d.line} ${HOW}`;
export const layer = k => `${LAYERS[k][0]} pins. ${LAYERS[k][1]}`;
export const pin = (d, name) => `Pin ${title(d, name)}. ${d.pins[name]?.text ?? ''}`;
export const part = t => `${t.name}. ${t.rows ? strip(t.rows) : `${t.line} ${t.text}`}`;
export const build = d => `Build the ${d.name}. ${BUILD} ${SMALL}`;
export const seek = t => `${t.name}. ${SEEK}`;
export const step = (p, q, first) => `${first ? `${p.line} ` : ''}${q.text} ${q.why}`;
export const ready = (p, won, runs) => (won ? `It works. ${p.done}` : `All connections are right. ${runs ? p.done : PRESS_RUN}`);

export async function texts() {
  const all = new Set(Object.keys(LAYERS).map(layer));
  for (const id of BOARDS) {
    const d = await load(id), strips = new Map(); for (const q of d.headers) { const k = q.block ?? q.id; strips.has(k) ? strips.get(k).rows.push(q) : strips.set(k, { name: q.name, rows: [q] }); }
    all.add(board(d)); all.add(build(d)); for (const t of [...d.parts, ...strips.values()]) { all.add(part(t)); all.add(seek(t)); } for (const q of d.headers) for (const n of q.pins) all.add(pin(d, n));
  }
  for (const s of Object.values(SETUP)) for (const p of Object.values(PROJECTS)) p.steps(s).forEach((q, i) => all.add(step(p, q, i === 0)));
  for (const p of Object.values(PROJECTS)) for (const [won, runs] of [[true, true], [false, true], [false, false]]) all.add(ready(p, won, runs));
  return [...all];
}
