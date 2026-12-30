// The pages of the booklet beside the picture: what happens, wiring, program, tasks, real board.
import { el, svg } from '../kit.js';
import { check, others, USES, ALL } from './pins.js';
import { CARDS, SOURCES } from './cards.js';
import { icon } from './stage.js';
// how far a slider is filled with colour, 0 to 1. The style sheet draws it.
export const fill = i => i.style.setProperty('--f', (i.value - i.min) / (i.max - i.min));

export const cardOf = (p, id) => { const c = p.cards[id]; return typeof c === 'string' ? { ...CARDS[c] } : { ...(c.like ? CARDS[c.like] : {}), ...c }; };
const SIGN = { yes: 'M4 10.5l4 4 8-9', care: 'M10 4v7.5M10 15.2v.6', no: 'M5 5l10 10M15 5L5 15' };
export const sign = kind => svg('svg', { viewBox: '0 0 20 20', width: 20, height: 20, class: `es-sign ${kind}`, 'aria-hidden': 'true' }, svg('path', { d: SIGN[kind], fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
const INK = { red: '#e8394f', black: '#2a2440', yellow: '#ffcb3d', orange: '#f2812f', green: '#1fa268', blue: '#2f6de0', white: '#fcfdfb', pink: '#f78fb3', purple: '#8659dd', teal: '#17a8a2', grey: '#8f98ab' };
const cable = c => svg('svg', { viewBox: '0 0 34 14', width: 34, height: 14, class: 'es-cable', 'aria-hidden': 'true' }, svg('path', { d: 'M4 9C12 1 20 14 30 5', class: 'case' }), svg('path', { d: 'M4 9C12 1 20 14 30 5', stroke: INK[c] ?? c, 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round' }));
const onBoard = (pin, volt = '3.3 V') => /^\d+$/.test(pin) ? `IO${pin}` : pin === '+' ? `Power strip, ${volt} row` : pin === '-' ? 'Power strip, GND row' : pin === '3V3' ? '3V3' : pin.replace(/^GND\d$/, 'GND');

export function see(p) { return [el('h3', {}, 'What you should see'), el('ol.es-steps', {}, p.see.map(t => el('li', {}, t))), ...(p.model ? [el('p.es-model', {}, p.model)] : [])]; }

export function wiring(p, pick) {
  const parts = el('ul.es-bag', { 'aria-label': 'Parts you need' }), redraw = [];
  for (const [kind, n, name] of p.parts) { const c = el('canvas', { width: 74, height: 58, 'aria-hidden': 'true' }); redraw.push(icon(kind, c)); parts.append(el('li', {}, c, el('b', {}, `${n}×`), ' ', name)); }
  const out = [el('h3', {}, 'Parts you need'), parts, el('h3', {}, 'Cable by cable')]; if (!p.wiring.length) return { nodes: [...out, el('p', {}, p.noWires)], redraw };
  const wifi = !!p.wifi, list = el('ul.es-wires');
  for (const [part, , pin, colour, use, what, to] of p.wiring) { const c = /^\d+$/.test(pin) ? check(pin, use, { wifi }) : null; list.append(el('li', {}, cable(colour), el('div', {}, part in p.cards ? el('button.es-link', { type: 'button', onclick: () => pick(part) }, what) : el('span', {}, what), el('b', {}, to ?? onBoard(pin, p.volt)), c && el('small', {}, sign(c.ok), c.text)))); }
  const rows = p.wiring.filter(r => /^\d+$/.test(r[2])), which = el('select', { 'aria-label': 'Connection' }, rows.map((r, i) => el('option', { value: i }, r[5]))), pin = el('select', { 'aria-label': 'Other pin' }, ALL.map(n => el('option', { value: n }, `IO${n}`))), answer = el('p.es-answer', { 'aria-live': 'polite' });
  const test = () => { const r = rows[which.value], c = check(pin.value, r[4], { wifi }), good = others(r[4], { wifi }).filter(n => !rows.some(x => +x[2] === n)); answer.replaceChildren(sign(c.ok), el('span', {}, `${c.text} ${c.ok === 'yes' ? 'Change the number in the program too.' : `Good for ${USES[r[4]]}: ${good.map(n => `IO${n}`).join(', ')}.`}`)); };
  pin.value = '13'; which.addEventListener('change', test); pin.addEventListener('change', test); test();
  return { nodes: [...out, list, el('p.es-rule', {}, 'Pull out the USB cable before you change a cable. GND belongs to every part.'), el('h3', {}, 'May I use another pin?'), el('div.es-other', {}, which, pin), answer], redraw };
}

export function tasks(p, done) { return p.tasks.map((t, i) => { const hint = el('p.es-hint', { hidden: true }, t.hint), b = el('button.es-small', { type: 'button', 'aria-expanded': 'false', onclick: () => { hint.hidden = !hint.hidden; b.setAttribute('aria-expanded', String(!hint.hidden)); b.textContent = hint.hidden ? 'Show a hint' : 'Hide the hint'; } }, 'Show a hint'); return el(`li${done[i] ? '.done' : ''}`, {}, el('span.es-box', {}, sign('yes')), el('div', {}, el('p', {}, t.text, el('span.sr', {}, done[i] ? ' Done.' : ' Not done yet.')), b, hint)); }); }

export function real(p, copy) {
  const link = (id, text) => el('a', { href: SOURCES[id][1], rel: 'noopener', target: '_blank' }, text);
  return [el('h3', {}, 'Put it on your own board'), el('ol.es-steps', {},
    el('li', {}, 'Install the Arduino IDE. In Preferences, add the address for ESP32 boards from ', link('install', 'this page of Espressif'), '. Then install esp32 in the Boards Manager.'),
    el('li', {}, 'Choose Tools, Board, ESP32 Dev Module, and the port of your board.'), ...p.real.map(t => el('li', {}, t)),
    el('li', {}, copy, ' and paste it into an empty sketch.'), el('li', {}, 'Press Upload. If the line "Connecting" stays, hold the Boot button until the upload begins.')),
  el('h3', {}, 'What often goes wrong'), el('dl.es-wrong', {}, p.wrong.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)]))];
}

// The card of one part, with sliders for the numbers in the program
export function card(p, id, { source, knob, close }) {
  const c = cardOf(p, id), pins = p.wiring.filter(r => r[0] === id && /^\d+$/.test(r[2])).map(r => `IO${r[2]}`);
  return [el('div.es-cardtop', {}, el('h3', {}, c.name), el('button.es-x', { type: 'button', 'aria-label': 'Close this card', onclick: close }, svg('svg', { viewBox: '0 0 20 20', width: 18, height: 18, 'aria-hidden': 'true' }, svg('path', { d: 'M4 4l12 12M16 4L4 16', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round' })))),
    el('p', {}, c.text), c.fact && el('p.es-fact', {}, el('b', {}, c.fact[0]), ' ', c.fact[1], c.fact[2] && [' ', el('a', { href: SOURCES[c.fact[2]][1], rel: 'noopener', target: '_blank' }, 'Source')]), pins.length ? el('p.es-pins', {}, `On the board: ${pins.join(', ')}`) : null, ...(c.knobs ?? []).map(name => knob(name, source))];
}
