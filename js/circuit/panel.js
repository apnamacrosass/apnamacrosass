// What is chosen on the board: its values, what it measures now, its connections and the buttons to change it.
import { $, el } from '../kit.js';
import { PARTS, callPin, short, portOf } from './parts.js';
import { parseValue, showValue, resistorBands } from './solver.js';
import { COLOURS } from './doc.js';
import { wireColour } from './draw.js';

const RINGS = { black: '#1b1b1b', brown: '#7a4a21', red: '#d3392c', orange: '#ee8425', yellow: '#f2c81e', green: '#3c9a4b', blue: '#2f64c8', violet: '#8751c2', grey: '#8d9297', white: '#f4f4f4', gold: '#c9a13b', silver: '#b9bec3' };
const range = v => Math.log(v.max / v.min);

// ---- one value: a list, a slider or a number with its unit ----
export function field(app, p, v, id) {
  const label = kids => el('label.f', { for: id }, v.name, ...kids);
  if (v.of) return label([el(`select#${id}`, { onchange: e => app.value(p, v.k, v.of[e.target.selectedIndex][0]) }, v.of.map(([k, name]) => el('option', { selected: p.v[v.k] === k }, name)))]);
  if (v.live) {
    const out = el('output', { for: id }, short(p.v[v.k], v.unit)), from = x => v.log ? v.min * Math.exp(range(v) * x / 1000) : x, to = x => v.log ? Math.round(Math.log(x / v.min) / range(v) * 1000) : x;
    return label([el('span.slide', {}, el(`input#${id}`, { type: 'range', min: v.log ? '0' : String(v.min), max: v.log ? '1000' : String(v.max), step: v.log ? '1' : String(v.step ?? 1), value: String(to(p.v[v.k])), oninput: e => { p.v[v.k] = +from(+e.target.value).toPrecision(3); out.textContent = short(p.v[v.k], v.unit); app.slid(p); }, onchange: () => app.changed('value') }), out)]);
  }
  const bad = el('small.wrong', { hidden: true, id: `${id}-w`, role: 'alert' }), input = el(`input#${id}`, { type: 'text', inputmode: 'text', autocomplete: 'off', spellcheck: 'false', value: short(p.v[v.k], v.unit), 'aria-describedby': `${id}-w`, onfocus: e => e.target.select(), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, onchange: e => set(parseValue(e.target.value)) });
  const set = x => { const ok = Number.isFinite(x) && x >= v.min && x <= v.max; bad.hidden = ok; input.setAttribute('aria-invalid', !ok); if (!ok) { bad.textContent = `Write a number from ${short(v.min, v.unit)} to ${short(v.max, v.unit)}, for example ${short(v.at, v.unit)}.`; return; } input.value = short(x, v.unit); app.value(p, v.k, x); };
  return label([input, v.quick?.length ? el('span.quick', {}, v.quick.map(x => el('button', { type: 'button', onclick: () => set(x) }, short(x, v.unit)))) : null, bad]);
}

export function panel(app, box, strip) {
  let shown = '', live = []; const put = (text, run) => { const node = el('b', {}, text); live.push(() => { const t = app.sim ? run() : text; if (node.textContent !== t) node.textContent = t; }); return node; };
  const act = (name, run, more = {}) => el('button', { type: 'button', onclick: run, ...more }, name);
  const volt = (id, pin) => app.sim.known(id, pin) ? showValue(app.sim.volt(id, pin), 'V') : 'open';

  // ---- nothing chosen: the circuit itself ----
  function circuit() {
    const { doc } = app, e = app.example, n = [...doc.parts.values()].filter(p => p.t !== 'dot').length;
    return [el('h2', {}, e ? e.name : n ? 'Your circuit' : 'An empty board'), e ? el('p', {}, e.about) : null, e ? el('p.try', {}, el('b', {}, 'Try this: '), e.more) : null, el('label.f', { for: 'cname' }, 'Name', el('input#cname', { type: 'text', maxlength: '60', value: doc.name, placeholder: 'Give it a name', autocomplete: 'off', onchange: x => { doc.name = x.target.value.trim(); app.changed('name'); } })),
      el('p.dim', {}, `${n} ${n === 1 ? 'part' : 'parts'}, ${doc.wires.size} ${doc.wires.size === 1 ? 'wire' : 'wires'}. Tap a part to see its values and what it measures.`)];
  }
  function several() { const n = app.picked.size; return [el('h2', {}, `${n} parts chosen`), buttons(false)]; }
  const buttons = (p, small) => { const d = p && PARTS[p.t]; return el('div.acts', {}, act('Turn', app.turn, { title: 'R' }), p && (d.rigid || p.t === 'dot') ? null : act('Mirror', app.mirror, { title: 'M' }), !small && d?.swap ? act('Swap the two ends', () => app.swap(p.id)) : null, d?.one ? null : act('Copy', app.double, { title: 'Ctrl D' }), act('Delete', app.erase, { title: 'Delete' })); };

  function wire(w) {
    const a = app.view.nameOf(w.a), b = app.view.nameOf(w.b);
    return [el('h2', {}, 'Wire'), el('p', {}, `From ${a} to ${b}.`), el('dl.now', {}, el('dt', {}, 'Voltage'), el('dd', {}, put('–', () => volt(...w.a))), el('dt', {}, 'Current'), el('dd', {}, put('–', () => showValue(Math.abs(app.sim.flow.get(w.id) ?? 0), 'A')))), el('fieldset.inks', {}, el('legend', {}, 'Colour'), COLOURS.map(([k, name]) => el('button', { type: 'button', 'aria-pressed': String(w.c === k), 'aria-label': name, title: name, style: `--ink-now:${wireColour(k)}`, onclick: () => { w.c = app.ink = k; app.changed('colour'); show(true); } }))),
      el('div.acts', {}, w.via.length ? act('Lay it anew', () => { w.via = []; app.relay(w.id); }) : null, act('Delete', app.erase)), el('p.dim', {}, 'Pull a wire to lead it another way. New wires get the colour that you chose last.')];
  }

  function rings(p) { const b = resistorBands(p.v.ohm); return b ? el('p.rings', {}, el('span.body', { 'aria-hidden': 'true' }, b.map(c => el('i', { style: `background:${RINGS[c]}` }))), `Rings: ${b.join(', ')}`) : null; }
  function part(p) {
    const d = PARTS[p.t], [first, second] = d.pins, two = d.pins.length === 2;
    const now = el('dl.now', {}, two ? [el('dt', {}, 'Voltage'), el('dd', {}, put('–', () => showValue(app.sim.volt(p.id, first[0]) - app.sim.volt(p.id, second[0]), 'V'))), el('dt', {}, 'Current'), el('dd', {}, put('–', () => showValue(Math.abs(app.sim.into(p.id, first[0])), 'A')))] : null, ['gnd', 'dot', 'osc', 'prb', 'uno'].includes(p.t) ? null : [el('dt', {}, 'Power'), el('dd', {}, put('–', () => showValue(Math.abs(app.sim.watt(p.id)), 'W')))], p.t === 'mot' ? [el('dt', {}, 'Speed'), el('dd', {}, put('–', () => `${Math.round(app.sim.see(p.id).rpm ?? 0)} turns per minute`))] : null);
    const pins = d.pins.map(q => pinRow(p, q));
    return [el('h2', {}, d.box ? `${p.id} ` : '', el('span', {}, d.name)), el('p', {}, d.line ?? 'Here wires are joined.'), d.hi ? el('p.hi', { lang: 'hi-Latn' }, d.hi) : null, d.vals.length ? el('div.vals', {}, d.vals.map((v, i) => field(app, p, v, `v${i}`)), p.t === 'res' ? rings(p) : null) : null, p.t === 'uno' ? act('Open the program', () => app.open('code'), { class: 'wide' }) : null, p.t === 'osc' ? act('Open the big picture', () => app.open('scope'), { class: 'wide' }) : null, now.childNodes.length ? now : null, buttons(p), el('details.pins', { open: d.pins.length < 9 && app.wide() }, el('summary', {}, 'Pins and connections'), el('ul', {}, pins))];
  }
  // Every pin can be wired without the mouse: choose the other end from a list
  function pinRow(p, def) {
    const { doc, view } = app, pin = def[0], name = callPin(p, def), list = [...doc.wires.values()].filter(w => (w.a[0] === p.id && w.a[1] === pin) || (w.b[0] === p.id && w.b[1] === pin)), port = p.t === 'uno' ? portOf(pin) : undefined, label = p.t === 'uno' ? (port === undefined || /^S/.test(pin) ? pin.replace(/\d$/, '') + (name !== pin ? `, ${name}` : '') : name) : `${/^[a-z]$|^c\d$/.test(pin) && p.t !== 'seg' && p.t !== 'rgb' ? '' : `${pin.toUpperCase()}: `}${name}`;
    const pick = el('select', { 'aria-label': `Connect ${name} of ${p.id} to`, onfocus: fill, onpointerdown: fill, onchange: e => { const to = e.target.value.split(' '); if (to.length === 2) { if (doc.connect([p.id, pin], to, { c: app.ink })) app.changed('wires'); else app.say('These two are already joined.'); show(true); } } }, el('option', { value: '' }, 'Connect to …'));
    function fill() { if (pick.length > 1) return; for (const q of doc.parts.values()) if (q !== p || PARTS[p.t].pins.length > 4) pick.append(el('optgroup', { label: q.t === 'dot' ? `${q.id}, solder dot` : view.about(q) }, PARTS[q.t].pins.filter(d => q !== p || d[0] !== pin).map(d => el('option', { value: `${q.id} ${d[0]}` }, q.t === 'uno' ? d[0] : callPin(q, d))))); }
    return el('li', {}, el('span', {}, label), p.t === 'dot' || p.t === 'gnd' ? null : put('', () => volt(p.id, pin)), list.map(w => { const other = view.nameOf(w.a[0] === p.id && w.a[1] === pin ? w.b : w.a); return el('span.joined', {}, `joined with ${other}`, el('button', { type: 'button', 'aria-label': `Remove the wire from ${name} to ${other}`, onclick: () => { doc.remove(new Set(), new Set([w.id])); app.changed('wires'); show(true); } }, 'Remove')); }), pick);
  }

  function show(force) {
    const key = app.wire ? `w${app.wire}` : app.picked.size ? [...app.picked].join() : ''; if (!force && key === shown && key) return; const kept = document.activeElement?.id && box.contains(document.activeElement) ? document.activeElement.id : null; shown = key; live = [];
    const w = app.doc.wires.get(app.wire), one = app.picked.size === 1 ? app.doc.parts.get([...app.picked][0]) : null; box.replaceChildren(...(w ? wire(w) : app.picked.size > 1 ? several() : one ? part(one) : circuit()).flat().filter(Boolean)); if (kept) $(`#${kept}`, box)?.focus({ preventScroll: true });
    // the small bar over the board on a phone
    strip.hidden = !(w || app.picked.size); if (!strip.hidden) { const v = one && PARTS[one.t].now; strip.replaceChildren(el('div.what', {}, el('b', {}, w ? 'Wire' : one ? `${PARTS[one.t].box ? one.id : ''} ${PARTS[one.t].name}` : `${app.picked.size} parts`), act('Values', () => app.open('part'), { class: 'more' }), act('×', () => app.pick([]), { 'aria-label': 'Close', class: 'x' })), v && !app.wide() ? field(app, one, v, 'sv') : '', w ? el('div.acts', {}, act('Delete', app.erase)) : buttons(one, true)); }
    tick();
  }
  const tick = () => { for (const f of live) f(); };
  return { show, tick };
}
