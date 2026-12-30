// Exercises to read along: five senses, body scan, letting go of tension. The texts come from data/life/wellness.json. Without the timer all
// steps can be read at one's own pace; with it one step after the other stands there in large letters, and a voice reads it if wished.
import { $, $$, el } from '../../kit.js';
import { both, t } from '../words.js';
import { lang, num } from '../local.js';
import { say } from '../frame.js';
import { book, hasVoice, hold, hush, read } from '../../say.js';
import { awake, left } from './awake.js';

let list = [], one, run = null; const box = () => $('#guide'), total = e => e.steps.reduce((s, x) => s + x.s, 0), tongue = () => lang() === 'hi' ? 'hi' : 'en';
// The voice: the step after it waits until the sentence is over, at most fifteen seconds. During a pause it stays silent.
function still() { if (run) run.due = false; if (run?.talk) { run.talk = null; hush(); } }
async function tell(text) {
  still(); if (!$('#aloud').checked) return; if (run?.rest) { run.due = true; return; }
  const mine = run, now = {}; if (mine) mine.talk = now; const how = await read(text, { lang: tongue(), rate: .92 }); if (mine?.talk === now) mine.talk = null;
  if (how === 'lost') { $('#aloud').checked = false; say(t('No voice for this language was found here.')); }
}
function overview() {
  $('#guide').style.minHeight = ''; box().replaceChildren(el('p', null, both(one.what)), el('p.dim', null, both(one.hint)), el('ol.we-steps', null, one.steps.map(s => el('li', null, both(s.text)))),
    el('div.lf-row', null, el('button.pri', { type: 'button', onclick: begin }, t('Start with a timer')), el('span.dim', null, t('about {n} minutes', { n: num(Math.round(total(one) / 60)) }))),
    el('p.we-from', null, t('Written after'), ' ', one.sources.flatMap((s, i) => [i ? ', ' : null, el('a', { href: s.url, rel: 'noopener' }, s.name)])));
}
function begin() {
  const high = Math.min(box().offsetHeight, 440), text = el('p.we-now', { role: 'status', tabindex: -1 }), time = el('span.we-time'), bar = el('i'), steps = el('div.we-pips', { 'aria-hidden': 'true' }, one.steps.map(() => el('i'))), hold = el('button', { type: 'button', onclick: pause }, t('Pause'));
  run = { i: -1, text, time, bar, steps, hold, free: awake() }; box().style.minHeight = `${high}px`;
  box().replaceChildren(steps, text, el('div.we-rest', { 'aria-hidden': 'true' }, bar), el('div.lf-row', null, el('button', { type: 'button', onclick: () => go(run.i - 1) }, t('Back')), hold, el('button', { type: 'button', onclick: () => go(run.i + 1) }, t('Next')), el('button.lf-quiet', { type: 'button', onclick: end }, t('Stop')), time)); go(0); run.beat = setInterval(tick, 250); text.focus({ preventScroll: true }); box().scrollIntoView({ block: 'nearest' });
}
function go(i) { if (i >= one.steps.length) { over(); return; } run.i = Math.max(0, i); run.end = performance.now() + one.steps[run.i].s * 1000; if (run.rest) run.rest = one.steps[run.i].s * 1000; run.text.textContent = both(one.steps[run.i].text); [...run.steps.children].forEach((p, j) => p.classList.toggle('on', j <= run.i)); tell(both(one.steps[run.i].text)); tick(); }
function pause() { if (run.rest) { run.end = performance.now() + run.rest; run.rest = 0; run.hold.textContent = t('Pause'); if (run.talk) hold(false); else if (run.due) tell(both(one.steps[run.i].text)); } else { run.rest = Math.max(1, run.end - performance.now()); run.hold.textContent = t('Go on'); if (run.talk) hold(true); } }
function tick() { const ms = run.rest || run.end - performance.now(); if (ms <= 0 && !(run.talk && ms > -15000)) { go(run.i + 1); return; } run.time.textContent = left(Math.max(0, Math.ceil(ms / 1000))); run.bar.style.width = `${Math.max(0, ms / one.steps[run.i].s / 10).toFixed(1)}%`; }
function clear() { still(); clearInterval(run?.beat); run?.free(); run = null; }
function end() { clear(); overview(); $('#guide .pri').focus({ preventScroll: true }); }
function over() { clear(); box().replaceChildren(el('p.we-now', { role: 'status', tabindex: -1 }, t('That was the exercise. Take the time you need.')), el('div.lf-row', null, el('button', { type: 'button', onclick: begin }, t('Once more')), el('button.lf-quiet', { type: 'button', onclick: overview }, t('Read all steps')))); $('.we-now', box()).focus({ preventScroll: true }); tell(t('That was the exercise. Take the time you need.')); }
export async function guide() {
  try { const r = await fetch('data/life/wellness.json'); if (!r.ok) throw new Error(r.status); list = (await r.json()).exercises; } catch { box().replaceChildren(el('p.dim', null, t('The exercises could not be loaded. Please try again with a connection.'))); return; }
  $('#which').replaceChildren(...list.map((e, i) => el('label', null, el('input', { type: 'radio', name: 'exercise', value: e.id, checked: !i, onchange: () => { if (run) clear(); one = e; overview(); } }), el('span', null, both(e.name))))); one = list[0]; overview();
  $('#aloudBox').hidden = !hasVoice(tongue()); $('#aloud').addEventListener('change', () => { if (!$('#aloud').checked) { still(); return; } book(tongue() === 'hi' ? 'wellness-hi' : 'wellness', tongue()); if (run) tell(both(one.steps[run.i].text)); });
}
export const reading = () => Boolean(run);
