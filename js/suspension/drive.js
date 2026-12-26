// Driving over something: the whole drive is calculated at once, then the machine plays it back along the curves.
import { $, $$, again, clamp, el, isDark, store, tell } from '../kit.js';
import { UNIT } from './link.js';
import { plot } from './plots.js';
import { RADIUS, ROADS } from './road.js';
import { roadway } from './roadway.js';
import { drive, figures, RATE, START, TRAVEL } from './sim.js';

const KEYS = ['spring', 'press', 'back', 'load', 'air', 'speed'], group = new Intl.NumberFormat('en-GB'), UNITS = { spring: v => `${v} N/mm`, press: v => `${group.format(v)} N·s/m`, back: v => `${group.format(v)} N·s/m`, load: v => `${v} kg more`, air: v => `${v.toFixed(1)} bar`, speed: v => `${v} km/h` };
const cm = m => (m * 100).toFixed(1).replace('-0.0', '0.0').replace('-', '−'), NEAR = [[-3.25, 2.7, 9.1], [0.05, 2.18, 0.6], 36], FAR = [[-3.6, 3.1, 10.8], [0.1, 2.45, 0.6], 36], view = road => (road === 'jump' ? FAR : NEAR);

export function driveTool(stage) {
  const { model, T, scene } = stage, set = { ...START, ...store.get('apnama-suspension', {}) }, road = roadway(T, scene), form = $('#sudrive'), slider = $('#sumoment'), go = $('#sugo'), slow = $('#suslow'); if (!ROADS[set.road]) set.road = START.road;
  let run = null, base = null, baseFor = '', due = 0, fromStart = false, now = 0, play = false, open = false, spin = 0, where = [null, null];

  const inputs = Object.fromEntries(KEYS.map(k => [k, $(`#su-${k}`)])), outs = Object.fromEntries(KEYS.map(k => [k, $(`#su-${k}-out`)]));
  for (const k of KEYS) { const v = +set[k]; set[k] = Number.isFinite(v) ? clamp(v, +inputs[k].min, +inputs[k].max) : START[k]; } // saved settings can be old or damaged
  const roads = Object.entries(ROADS).map(([id, r]) => el('button', { type: 'button', 'data-road': id, onclick: () => { if (view(id) !== view(set.road)) stage.look(view(id)); set.road = id; change(true); } }, r.name)); $('#suroads').append(...roads);
  for (const k of KEYS) inputs[k].addEventListener('input', () => { set[k] = +inputs[k].value; soon(k === 'speed'); });
  $('#sustart').addEventListener('click', () => { Object.assign(set, START, { road: set.road }); change(false); tell('Start setting'); });

  // a slider can move faster than a slow phone calculates: one new drive for each picture is enough
  const soon = rewind => { fromStart ||= rewind; due ||= requestAnimationFrame(() => { due = 0; change(fromStart); fromStart = false; }); };
  // rewind: another road or speed makes a new drive; another spring keeps the moment, so that the change can be seen
  function change(rewind) {
    for (const k of KEYS) { inputs[k].value = set[k]; outs[k].textContent = UNITS[k](+set[k]); } roads.forEach(b => b.setAttribute('aria-pressed', b.dataset.road === set.road)); $('#suroadline').textContent = `${ROADS[set.road].line}.`; store.set('apnama-suspension', set);
    run = drive(set); if (baseFor !== set.road + set.speed) { baseFor = set.road + set.speed; base = drive({ ...START, road: set.road, speed: set.speed }); road.shape(ROADS[set.road]); } if (rewind) now = 0; now = Math.min(now, run.time); slider.max = Math.round(run.time * 100); words(); place(); curves();
  }

  // ---- what it means, in words. Everything here is calculated from this drive or compared with the start setting.
  function words() {
    const k = figures(set), same = KEYS.every(q => q === 'speed' || +set[q] === START[q]), part = run.rms / base.rms - 1, p = Math.round(Math.abs(part) * 100);
    $('#suf').textContent = `${k.f.toFixed(2)} Hz`; $('#suz').textContent = k.zeta.toFixed(2); $('#sus').textContent = `${cm(k.sink)} cm`; $('#suh').textContent = `${k.hop.toFixed(1)} Hz`;
    $('#sufw').textContent = `One swing of the body takes ${(1 / k.f).toFixed(2)} seconds.`; $('#suzw').textContent = k.zeta >= 1 ? 'It creeps back without bouncing.' : k.left < 0.005 ? 'After one bounce nothing is left.' : `After one bounce ${Math.round(k.left * 100)} % of the movement is left.`;
    const how = p < 3 ? 'about as much as' : `${p} % ${part < 0 ? 'less' : 'more'} than`;
    const list = [['Comfort', same ? `The body is shaken with ${run.rms.toFixed(1)} m/s² on average, at worst ${run.peak.toFixed(1)}. Change a slider and compare.` : `The body is shaken ${how} with the start setting: ${run.rms.toFixed(1)} instead of ${base.rms.toFixed(1)} m/s² on average.`],
      ['Grip', run.air > 0.02 ? `The tyre was in the air for ${run.air.toFixed(2)} seconds. In that time nobody can brake or steer.` : `The tyre never left the ground. At its lightest moment it still pressed with ${Math.round(run.low * 100)} % of its normal load.`],
      ['Travel', `The wheel was pressed in ${cm(run.most)} cm of ${TRAVEL * 100} cm. ${run.hits ? `The bump stop was hit ${run.hits === 1 ? 'once' : run.hits === 2 ? 'twice' : `${run.hits} times`}: a hard blow.` : 'The bump stop was not needed.'}`]];
    $('#susay').replaceChildren(...list.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])); if ($('#sutable').open) table();
  }
  function table() { const rows = []; for (let t = 0; t <= run.time + 1e-6; t += 0.1) { const i = Math.min(run.n - 1, Math.round(t * RATE)); rows.push(el('tr', {}, el('td', {}, t.toFixed(1)), el('td', {}, cm(run.road[i])), el('td', {}, cm(run.body[i])), el('td', {}, cm(run.travel[i])), el('td', {}, String(Math.round(run.load[i] * 100))))); } $('#sutable tbody').replaceChildren(...rows); }
  $('#sutable').addEventListener('toggle', () => { if ($('#sutable').open) table(); });

  // ---- the machine at one moment
  const value = (list, t) => { const p = Math.min(list.length - 1, t * RATE), i = Math.floor(p), k = p - i; return list[i] + ((list[i + 1] ?? list[i]) - list[i]) * k; };
  function place() {
    if (!open || !run) return; const x = clamp(value(run.travel, now), -TRAVEL, TRAVEL), up = value(run.wheel, now) - x, way = now * run.speed; // the tyre keeps its place on the road, also at the end of the travel
    model.roll(spin + way / RADIUS); model.pose(x / TRAVEL, undefined, up / UNIT); road.move(way, run.begin); stage.follow(Math.max(0, up / UNIT - 0.25) * 0.92); slider.value = Math.round(now * 100); slider.setAttribute('aria-valuetext', `${now.toFixed(1)} seconds`);
    $('#sulive').textContent = `${Math.abs(x) < 5e-4 ? 'Wheel at rest' : `Wheel ${x > 0 ? 'pressed in' : 'hanging'} ${cm(Math.abs(x))} cm`}, tyre load ${Math.round(value(run.load, now) * 100)} %`; stage.draw();
  }
  const percent = list => Float32Array.from(list, v => v * 100), over = canvas => { const r = canvas.parentElement; return r.offsetParent !== null; };
  function curves() {
    if (!open || !run || !over($('#suheights'))) return; const same = KEYS.every(q => +set[q] === +(q === 'speed' ? set.speed : START[q])), old = same ? [] : [{ y: percent(base.body), colour: '--su-body', thin: true }, { y: percent(base.travel), colour: '--su-wheel', thin: true }]; $('#suold').hidden = same;
    const heights = { time: run.time, unit: 'cm', least: [-5, 10], now, area: { y: percent(run.road), colour: '--su-road' }, lines: [...old, { y: percent(run.body), colour: '--su-body' }, { y: percent(run.travel), colour: '--su-wheel' }] }; where[0] = plot($('#suheights'), heights); plot($('#sumini canvas'), { ...heights, bare: true });
    where[1] = plot($('#suload'), { time: run.time, unit: '%', least: [0, 200], now, lines: [...(same ? [] : [{ y: percent(base.load), colour: '--su-load', thin: true }]), { y: percent(run.load), colour: '--su-load' }], red: Array.from(run.load, v => v === 0) });
  }

  // ---- playing
  const button = () => { go.textContent = play ? 'Stop here' : now > 0 && now < run.time - 0.02 ? 'Drive on' : 'Drive over it'; go.setAttribute('aria-pressed', play); };
  const tick = step => { if (!play) return false; now += step * (slow.checked ? 0.2 : 1); if (now >= run.time) { now = run.time; spin += run.time * run.speed / RADIUS; play = false; button(); tell($('#susay').textContent); } place(); curves(); return true; };
  function start(on) { play = on; if (on && now >= run.time - 0.02) now = 0; button(); stage.draw(); }
  go.addEventListener('click', () => start(!play)); slider.addEventListener('input', () => { play = false; now = slider.value / 100; button(); place(); curves(); });
  $$('.su-plot canvas').forEach((canvas, i) => { const to = e => { if (e.type === 'pointerdown') canvas.setPointerCapture(e.pointerId); else if (!e.buttons && e.pointerType !== 'mouse') return; if (e.type === 'pointermove' && !e.buttons) return; const f = where[i]; if (!f) return; play = false; now = f(e.clientX - canvas.getBoundingClientRect().left); button(); place(); curves(); }; canvas.addEventListener('pointerdown', to); canvas.addEventListener('pointermove', to); });
  again(() => { road.colours(isDark()); curves(); stage.draw(); }); road.colours(isDark()); new ResizeObserver(curves).observe($('#sucharts'));
  form.addEventListener('submit', e => e.preventDefault());

  return { set, figures: () => figures(set), free: road.free,
    open(on) { open = on; road.group.visible = on; $('#sulive').hidden = !on; $('#sucharts').hidden = $('#sumini').hidden = !on; stage.lift(on && $('#sumini')); if (on) { stage.jobs.add(tick); if (!run) change(true); else { place(); curves(); } button(); stage.look(view(set.road)); } else { play = false; stage.jobs.delete(tick); if (run) { model.pose(0); button(); } stage.follow(0); } stage.draw(); } };
}
