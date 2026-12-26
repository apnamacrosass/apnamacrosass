// "Check my circuit": looks for the usual mistakes. First the wiring is read, then a copy of the circuit really runs
// for a moment, once as it is and once with all switches closed and all buttons pressed.
import { Doc } from './doc.js';
import { Sim } from './sim.js';
import { PARTS, PORTS, nextResistor } from './parts.js';
import { showValue } from './solver.js';

const LAMPS = ['led', 'rgb', 'bar', 'seg'], COIL = ['rel', 'mot', 'ind'], SOURCE = ['bat', 'src', 'gen'];
const FREE = { t555: ['ctl', 'rst', 'dis'], osc: ['1', '2', 'g'], seg: PARTS.seg.pins.map(p => p[0]), bar: PARTS.bar.pins.map(p => p[0]), rgb: ['r', 'g', 'b'], rel: ['nc', 'no', 'com'], uno: PARTS.uno.pins.map(p => p[0]), dot: ['p'], pot: ['a', 'b'] };
const and = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;

function trial(doc, all) {
  const d = new Doc(); d.load(doc.save()); const waves = [...d.parts.values()].filter(p => p.t === 'gen').map(p => 1 / p.v.hz), said = []; d.speed = Math.min(1, Math.max(doc.speed, 3 * Math.max(0, ...waves) / 1.2));
  if (all) for (const p of d.parts.values()) if (p.t === 'sw') p.v.on = true; const s = new Sim(d, { say: m => said.push(m), stop: f => said.push({ kind: 'bad', ...f }) }), r = s.start(); if (!r.ok) return { s, said, code: r.error };
  if (all) for (const p of d.parts.values()) if (p.t === 'btn') s.press(p, true); const els = [...s.els.values()].map(e => ({ ...e, values: { ...e.values } })), end = performance.now() + 260; for (let i = 0; i < 75 && !s.failed && performance.now() < end; i++) s.frame(1 / 60, 25); return { s, said, els };
}

// Is there a way from a to b that goes through a source and hardly any resistance? without = elements that do not count
function bare(els, a, b, without) {
  const next = new Map(), add = (p, q, src) => { for (const [x, y] of [[p, q], [q, p]]) { if (!next.has(x)) next.set(x, []); next.get(x).push([y, src]); } };
  for (const e of els) { if (without(e)) continue; const n = e.n, v = e.values; if (e.type === 'V') { if ((v.ohm ?? 0) < 30) add(n[0], n[1], true); } else if (e.type === 'PIN') { if (v.mode === 'out') add(n[0], 0, true); } else if (['SW', 'L', 'LED', 'D'].includes(e.type)) add(n[0], n[1], false); else if (e.type === 'MOTOR') add(n[0], n[1], false); else if (e.type === 'R') { if (v.ohm < 30) add(n[0], n[1], false); } else if (['NPN', 'PNP', 'NMOS', 'PMOS'].includes(e.type)) add(n[0], n[2], false); }
  const seen = new Set([`${a}|0`]), list = [[a, false]]; while (list.length) { const [n, src] = list.pop(); if (n === b && src) return true; for (const [m, s] of next.get(n) ?? []) { const k = `${m}|${src || s ? 1 : 0}`; if (!seen.has(k)) { seen.add(k); list.push([m, src || s]); } } } return false;
}

export function examine(doc) {
  const out = [], say = (kind, text, ...parts) => { if (!out.some(o => o.text === text)) out.push({ kind, text, parts: parts.filter(Boolean) }); }, all = [...doc.parts.values()].filter(p => p.t !== 'dot'), of = (...t) => all.filter(p => t.includes(p.t)), uno = of('uno')[0];
  if (!all.length) { say('tip', 'The board is empty. Start with a battery, a resistor and an LED, or open an example.'); return out; }
  const sources = of(...SOURCE); if (!sources.length && !uno) say('bad', 'Nothing pushes the current: there is no battery, no voltage source and no Arduino on the board.');
  if (doc.code.trim() && !uno) say('tip', 'There is a program but no Arduino that could run it.'); if (uno && !doc.code.trim()) say('warn', 'The Arduino has no program yet. Open Code and choose one, or write your own.', uno.id);

  const one = trial(doc, false), code = one.code; if (code) { say('bad', `The program has a mistake in line ${code.line}: ${code.text}`, uno.id); one.s.doc.code = ''; }
  const clean = code ? Object.assign(new Doc(), {}) : null; if (clean) { const o = doc.save(); delete o.code; clean.load(o); } const a = clean ? trial(clean, false) : one, b = trial(clean ?? doc, true), { s } = a, { net } = s, { els } = b, wired = (p, pin) => net.wired(p, pin), node = (p, pin) => net.node(`${p.id}.${pin}`);

  // ---- ends that hang in the air, wires that bridge a part ----
  for (const p of all) {
    const open = PARTS[p.t].pins.filter(d => !wired(p, d[0])), free = FREE[p.t] ?? []; if (open.length === PARTS[p.t].pins.length) { say('warn', `${p.id} (${PARTS[p.t].name}) is not connected at all.`, p.id); continue; }
    const need = open.filter(d => !free.includes(d[0])).map(d => d[4]); if (need.length) say('bad', `${p.id}: ${need.length > 1 ? 'the pins' : 'the pin'} “${and(need)}” ${need.length > 1 ? 'are' : 'is'} open. ${PARTS[p.t].pins.length === 2 ? 'A current needs a way in and a way out.' : 'Connect it.'}`, p.id);
    if (p.t === 'pot' && !wired(p, 'a') && !wired(p, 'b')) say('bad', `${p.id}: only the slider in the middle is connected. Connect one of the ends too.`, p.id); if (p.t === 'osc' && !wired(p, '1') && !wired(p, '2')) say('warn', `${p.id}: no channel is joined with the circuit.`, p.id); if (p.t === 'rel' && !wired(p, 'com')) say('warn', `${p.id}: the common contact is open, so the relay switches nothing.`, p.id);
    if (PARTS[p.t].pins.length === 2 && !need.length && node(p, PARTS[p.t].pins[0][0]) === node(p, PARTS[p.t].pins[1][0])) SOURCE.includes(p.t) ? say('bad', `Short circuit: plus and minus of ${p.id} are joined by a wire. Take that wire away.`, p.id) : say('warn', `${p.id} does nothing: a wire joins its two ends, and the current takes the wire.`, p.id);
  }

  // ---- ground ----
  const up = new Map(), top = k => { while (up.has(k)) k = up.get(k); return k; }; for (const e of els) for (let k = 1; k < e.n.length; k++) { const x = top(e.n[0]), y = top(e.n[k]); if (x !== y) up.set(x, y); }
  const relays = of('rel').map(p => top(node(p, 'com'))); for (const p of sources) { if (!wired(p, '+') || !wired(p, '-')) continue; const t = top(node(p, '-')); if (net.grounded && t !== top(0) && !relays.includes(t)) els.some(e => e.type === 'PIN' && top(e.n[0]) === t) ? say('bad', `${p.id} and the Arduino have no common ground. Join the minus of ${p.id} with a GND pin, otherwise no current flows between them.`, p.id, uno.id) : say('tip', `${p.id} has a circuit of its own, without ground. That is fine if you want two separate circuits.`, p.id); }
  if (sources.length && !net.grounded) say('tip', `There is no ground sign. That is fine here: the minus of ${sources[0].id} counts as 0 V.`, sources[0].id);

  // ---- LEDs and transistors without a resistor, LEDs the wrong way round ----
  const low = new Set(); for (const e of els) if (e.type === 'LED') { const [id, key] = e.id.split(':'); if (e.n[0] !== e.n[1] && !low.has(id) && bare(els, e.n[0], e.n[1], x => x === e)) { low.add(id); const u = Math.max(...sources.filter(p => p.t !== 'gen').map(p => p.v.volt), uno ? 5 : 0, 3), r = nextResistor(Math.max(1, u - (['blue', 'white'].includes(e.values.colour) ? 3 : 2)) / 0.015); say('bad', `${id}${key !== 'd' ? ` (${key})` : ''} has no resistor. An LED does not limit its current by itself and burns out. Put about ${showValue(r, 'Ω').replace(/\.0+ /, ' ')} in its way.`, id); } }
  for (const p of of(...LAMPS)) { const x = a.s.see(p.id), y = b.s.see(p.id), keys = Object.keys(y).filter(k => y[k]?.low !== undefined), back = keys.filter(k => Math.min(x[k]?.low ?? 0, y[k].low) < -0.6 && Math.max(x[k]?.high ?? 0, y[k].high) < 2e-5); if (back.length) say('bad', `${p.id}${p.t === 'led' ? '' : ` (${and(back)})`} is the wrong way round. The current goes in at plus and out at minus. ${p.t === 'led' ? 'Choose it and press “Swap the two ends”.' : 'Look at the setting “Common pin” and at your wires.'}`, p.id); }
  for (const p of of('npn', 'pnp')) if (wired(p, 'b') && wired(p, 'e') && bare(els, node(p, 'b'), node(p, 'e'), x => x.id.startsWith(`${p.id}:`))) say('bad', `${p.id} has no resistor before its base. Put about 1 kΩ there, otherwise the base gets far too much current.`, p.id);
  for (const p of of(...COIL)) { const pins = p.t === 'rel' ? ['c1', 'c2'] : ['a', 'b'], n = pins.map(k => node(p, k)), driven = els.some(e => ['NPN', 'PNP', 'NMOS'].includes(e.type) && [e.n[0], e.n[2]].some(k => k !== 0 && n.includes(k))); if (driven && !els.some(e => e.type === 'D' && n.includes(e.n[0]) && n.includes(e.n[1]))) say('tip', `${p.id} has a coil. A real coil gives a high voltage when it is switched off. A diode beside it, stripe to plus, protects the transistor.`, p.id); }

  // ---- what happened when it ran ----
  const known = new Set(); for (const [run, more] of [[a, ''], [b, 'With all switches closed and buttons pressed: ']]) for (const m of run.said) { if (m.kind === 'note' || (m.part && low.has(m.part))) { if (m.kind === 'note') say('tip', m.text, m.part); continue; } const k = `${m.part}${m.text.replace(/[\d.]+ ?[a-zµ]*/gi, '')}`; if (known.has(k) || out.some(o => o.kind === 'bad' && o.parts.includes(m.part) && /short/i.test(o.text) && /short/i.test(m.text))) continue; known.add(k); say(m.kind, more + m.text, m.part); }

  // ---- the Arduino and what belongs to it ----
  if (uno && !code && doc.code.trim()) {
    const u = b.s.uno, v = a.s.uno, used = new Set([...u.used, ...v.used]), name = p => PORTS.find(q => q[1] === p)[0], plug = b.s.plug, mods = of('lcd', 'oled', 'mat', 'srv');
    for (const p of used) if (!wired(uno, name(p)) && p !== 13 && p > 1 && !(plug.matrix ?? []).includes(p)) say('warn', `The program uses pin ${name(p)}, but nothing is connected to it.`, uno.id);
    for (const p of v.loose) say('warn', `Pin ${name(p)} hangs in the air while the button or switch is open and then reads anything. Write INPUT_PULLUP in pinMode(), or join the pin with ground through 10 kΩ.`, uno.id);
    for (const [n, p] of PORTS) { const k = node(uno, n); if (wired(uno, n) && !used.has(p) && k !== 0 && !mods.some(m => PARTS[m.t].pins.some(d => node(m, d[0]) === k)) && !of('osc', 'vm', 'prb').some(m => PARTS[m.t].pins.some(d => node(m, d[0]) === k))) say('warn', `Pin ${n} is wired, but the program does not use it.`, uno.id); }
    for (const p of mods) {
      const q = b.s.hands.get(p.id), [plus, minus, volt] = p.t === 'srv' ? ['+', '-', 4] : ['vcc', 'gnd', p.t === 'oled' ? 3 : 4]; if (!wired(p, plus) || !wired(p, minus)) continue; if (q.V(plus) - q.V(minus) < volt) { say('bad', `${p.id} gets no 5 V. Join its plus pin with 5V and its ground pin with GND.`, p.id); continue; }
      if ((p.t === 'lcd' || p.t === 'oled') && !u.i2c(q)) say('bad', `${p.id}: join SDA with A4 and SCL with A5 of the Arduino.`, p.id); else if (p.t === 'lcd' && plug.parallel) say('bad', `${p.id} speaks I2C. Use the library LiquidCrystal_I2C with the address 0x27.`, p.id); else if (p.t === 'lcd' && plug.lcd !== undefined && plug.lcd !== 0x27) say('bad', `${p.id} has the address 0x27, the program calls another one.`, p.id); else if (p.t === 'lcd' && !u.lcd) say('warn', `The program writes nothing to ${p.id}. Look at the example “Hello on the LCD”.`, p.id); else if (p.t === 'oled' && !u.oled) say('warn', `The program shows nothing on ${p.id}. Do not forget display() after drawing.`, p.id);
      if (p.t === 'mat') { if (!u.matrixAt(q)) say('bad', plug.matrix ? `${p.id}: the program expects DIN on pin ${plug.matrix[0]}, CLK on pin ${plug.matrix[1]} and CS on pin ${plug.matrix[2]}.` : `${p.id}: join DIN, CLK and CS with three pins of the Arduino.`, p.id); else if (!u.matrix[0]) say('warn', `The program shows nothing on ${p.id}. Look at the example “Heart on the LED matrix”.`, p.id); }
      if (p.t === 'srv') { const pin = u.pinAt(q.node('s')); if (pin === undefined) say('bad', `${p.id}: join its signal pin with a pin of the Arduino.`, p.id); else if (!u.servo.has(pin)) say('warn', `The program does not move a servo on pin ${name(pin)}. Write attach(${name(pin)}).`, p.id); }
    }
  }
  const order = { bad: 0, warn: 1, tip: 2 }; out.sort((p, q) => order[p.kind] - order[q.kind]); if (!out.some(o => o.kind !== 'tip')) out.unshift({ kind: 'good', text: 'No mistakes found. The circuit was tried out for a moment and nothing got too hot.', parts: [] }); return out;
}
