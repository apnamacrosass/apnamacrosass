// The stage: one care routine, step by step, in a large drawing, with a clock that runs along. The clock measures real time, so it is
// still right when the page was in the background.
import { $, $$, el, still } from '../../kit.js';
import { both, t, w } from '../words.js';
import { lang, num } from '../local.js';
import { PART } from '../names.js';
import { key, tasksOn } from '../plan.js';
import { attempt, say } from '../frame.js';
import { book, hasVoice, hush, read } from '../../say.js';
import * as store from '../store.js';
import { picture } from './draw.js';
import { change } from './change.js';
import { data, look, onList, person, sources } from './window.js';

export const GROUP = { mouth: w('Mouth'), limbs: w('Hands and feet'), body: w('Body and clothes'), skin: w('Skin and sun'), hair: w('Hair and shaving') };
let g = null, i = 0, gone = 0, since = null, over = false, art = null, beat = 0, ears = null, awake = null;
const guides = () => data.guides.filter(x => !x.no?.includes(store.me().age)), step = () => g.steps[i], secs = s => s.s ?? 0, timed = () => g.steps.every(secs);
const passed = () => gone + (since === null ? 0 : performance.now() - since), ms = s => secs(s) * 1000, clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

// ---------- sound, voice, screen ----------
function tone(...notes) {
  if (!$('#gSound').checked) return; try { ears ??= new AudioContext(); ears.resume(); let at = ears.currentTime + .02; for (const f of notes) { const o = ears.createOscillator(), v = ears.createGain(); o.frequency.value = f; v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(.16, at + .02); v.gain.exponentialRampToValueAtTime(.0001, at + .3); o.connect(v).connect(ears.destination); o.start(at); o.stop(at + .32); at += .17; } } catch { /* no sound on this device */ }
  try { if (notes.length) navigator.vibrate?.(70); } catch { /* not allowed here */ }
}
const aloud = () => { hush(); if (!$('#gVoice').checked || $('#gVoiceL').hidden || over) return; book(lang() === 'hi' ? 'grooming-hi' : 'grooming', lang()); read(`${both(step().t)}. ${both(step().x)}`, { lang: lang() }); };
async function screen(on) { try { if (on) awake ??= await navigator.wakeLock?.request('screen') ?? null; else { const a = awake; awake = null; await a?.release(); } } catch { awake = null; } }

// ---------- what is seen ----------
function draw() {
  const name = over ? g.end ?? g.steps.at(-1).p : step().p; art = picture(name, { ...person(data.guides.indexOf(g)), label: over ? t('Done') : `${both(step().t)}. ${both(step().x)}` });
  $('#fig').replaceChildren(art.node); if (!over && art.move && !still && secs(step())) art.move(Math.min(1, passed() / ms(step())));
}
function face() {
  const run = since !== null, now = over ? null : step(), all = timed(), left = over ? 0 : all ? g.steps.slice(i).reduce((n, s) => n + ms(s), 0) - passed() : ms(now) - passed(), tail = Math.max(0, Math.ceil(left / 1000 - .001));
  $('#clock').textContent = over ? t('Done') : secs(now) ? clock(tail) : t('{n} of {m}', { n: num(i + 1), m: num(g.steps.length) }); $('#count').textContent = over ? '' : secs(now) ? t('Step {n} of {m}', { n: num(i + 1), m: num(g.steps.length) }) : t('Take the time you need');
  $$('#track i').forEach((bar, n) => { const b = bar.firstChild; b.style.transform = `scaleX(${over || n < i ? 1 : n > i ? 0 : secs(now) ? Math.min(1, passed() / ms(now)).toFixed(4) : .5})`; bar.classList.toggle('now', !over && n === i); });
  $('#fig').classList.toggle('run', run); if (run && !still) art.move?.(Math.min(1, passed() / ms(now)));
}
function words() {
  $('#stepT').textContent = over ? t('All steps are done') : both(step().t); $('#stepX').textContent = over ? both(g.name) : both(step().x);
  const main = $('#gMain'), back = $('#gBack'), next = $('#gNext'), open = over ? chosen() : null;
  main.textContent = over ? open ? t('Tick off for today') : t('Start again') : since !== null ? t('Pause') : secs(step()) ? passed() ? t('Go on') : t('Start') : i === g.steps.length - 1 ? t('Finish') : t('Next step');
  back.disabled = !over && i === 0 && !passed(); back.hidden = over && !open; back.textContent = over ? t('Start again') : t('Back'); next.hidden = over || !secs(step()); next.textContent = t('Skip');
  $$('#steps button').forEach((b, n) => { if (!over && n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
}
const paint = () => { draw(); words(); face(); };

// ---------- the clock ----------
function loop() { if (since === null) return; let p = passed(); while (since !== null && secs(step()) && p >= ms(step())) { p -= ms(step()); go(i + 1, p); } if (since !== null) face(); }
function frame() { if (since === null) return; loop(); requestAnimationFrame(frame); }
function run() { if (since !== null) return; since = performance.now(); tone(); screen(true); clearInterval(beat); beat = setInterval(loop, 250); requestAnimationFrame(frame); }
function halt() { gone = passed(); since = null; clearInterval(beat); screen(false); }
// To step n; rest is the time that already belongs to it. After the last step the guide is over.
function go(n, rest = 0) {
  const on = since !== null; if (n >= g.steps.length) { halt(); over = true; tone(660, 880, 1100); hush(); paint(); mine(); return; }
  over = false; i = Math.max(0, n); gone = rest; since = on ? performance.now() : null; if (on && !secs(step())) { gone = 0; halt(); } if (on) tone(740); paint(); if (on || $('#gVoice').checked) aloud();
}
function main() {
  if (over) { const open = chosen(); if (open) return tick(open); return go(0); }
  if (!secs(step())) return go(i + 1);
  if (since !== null) { halt(); hush(); } else { const fresh = !passed(); run(); if (fresh) aloud(); } words(); face();
}
const back = () => { if (over) return go(0); const rest = passed() > 3000 && secs(step()); go(rest ? i : i - 1); };

// ---------- the list of the day ----------
const own = () => store.list('task').filter(x => x.guide === g.id && !x.off), part = () => { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 17 ? 'day' : 'evening'; };
const open = () => tasksOn(own(), key(), store.day(key()).done ?? {}).filter(x => x.done < x.need), chosen = () => { const o = open(); return o.find(x => x.task.slot === part()) ?? o[0] ?? null; };
const tick = async x => { if (await attempt(() => store.change(`day:${key()}`, d => { (d.done ??= {})[x.task.id] = x.done + 1; }))) { say(t('“{name}” is ticked off for today.', { name: x.task.name }), () => attempt(() => store.change(`day:${key()}`, d => { (d.done ??= {})[x.task.id] = x.done; }))); words(); $('#gMain').focus(); } };
async function add() { let made = []; if (await attempt(async () => { made = await onList(g.list.map(([name, slot, times, every]) => ({ name: both(name), area: g.area, slot, times, every, from: key(), guide: g.id }))); })) say(t('It stands on your list. You can change time and days in the overview.'), () => attempt(async () => { for (const x of made) await store.del(x.id); })); }
async function drop() { const gone = own(); if (await attempt(async () => { for (const x of gone) await store.del(x.id); })) say(t('Taken off your list.'), () => attempt(async () => { for (const x of gone) await store.put('task', x); })); }
function mine() {
  const have = own(), often = n => n === 1 ? t('every day') : t('every {n} days', { n: num(n) });
  $('#gList').replaceChildren(...have.length ? [el('p', null, el('b', null, t('On your list:')), ' ', have.map(x => `${x.name} (${t(PART[x.slot ?? 'any'])}${(x.every ?? 1) > 1 ? `, ${often(x.every)}` : ''})`).join(', ')), el('button.lf-quiet', { type: 'button', onclick: drop }, t('Take it off'))] : [el('button', { type: 'button', onclick: add }, t('Put it on my list')), el('p.dim', null, g.list.map(([name, slot, times, every]) => `${both(name)}: ${t(PART[slot])}, ${times > 1 ? t('{n} times a day', { n: num(times) }) : often(every)}`).join('; '))]);
}

// ---------- everything about the guide ----------
function about() {
  const row = (title, ...kids) => el('div', null, el('h3', null, title), ...kids), all = g.steps.reduce((n, s) => n + secs(s), 0);
  $('#about').replaceChildren(...[el('div.gr-why', null, el('h2', null, both(g.name)), el('p', null, both(g.why)), g.own ? el('p.dim', null, t('The seconds of this guide are our suggestion, not a rule.')) : null, el('div.gr-list#gList')), el('div.gr-facts', null, row(t('How often'), el('p', null, both(g.often))), row(t('What you need'), el('p', null, both(g.need))), row(t('Better not'), el('ul', null, g.avoid.map(x => el('li', null, both(x))))), row(t('When to ask a professional'), el('p', null, both(g.help)), g.now ? el('p.gr-urgent', { role: 'note' }, both(g.now)) : null)), g.tip ? el('p.gr-tip', null, both(g.tip)) : null, g.id === 'period' ? change(['pad', 'tampon', 'cup']) : g.id === 'sun' ? change(['sun']) : null, sources(g.src)].filter(Boolean)); mine();
  $('#steps').replaceChildren(...g.steps.map((s, n) => el('li', null, el('button', { type: 'button', onclick: () => { const on = since !== null; if (on) halt(); go(n); $('#fig').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } }, el('span', null, both(s.t)), secs(s) ? el('small', null, t('{n} s', { n: num(s.s) })) : null))));
  $('#track').replaceChildren(...g.steps.map(s => el('i', { style: `flex:${timed() ? s.s : 1}` }, el('b')))); $('#total').textContent = all && timed() ? t('{n} steps, {time} minutes', { n: num(g.steps.length), time: clock(all) }) : t('{n} steps', { n: num(g.steps.length) });
}
export function choose(id, quiet) {
  const next = guides().find(x => x.id === id); if (!next) return false; halt(); hush(); g = next; i = 0; gone = 0; over = false;
  $('#pick').value = id; $$('#index button').forEach(b => { if (b.value === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); $('#gVoiceL').hidden = !hasVoice(lang()); about(); paint(); if (!quiet) history.replaceState(null, '', `#${id}`); return true;
}
function people() {
  const row = (name, title, n, cls) => el('fieldset', null, el('legend', null, title), el('div.gr-dots', null, el('label.gr-many', null, el('input', { type: 'radio', name, value: '', checked: look[name] === null }), el('span', null, t('Mixed'))), Array.from({ length: n }, (_, k) => el('label', null, el('input', { type: 'radio', name, value: k, checked: look[name] === k, 'aria-label': t('{name} {n} of {m}', { name: title, n: num(k + 1), m: num(n) }) }), el(`span.${cls}${k}`)))));
  $('#people').replaceChildren(row('tone', t('Skin tone'), 6, 'gr-t'), row('hair', t('Hair colour'), 6, 'gr-h'));
}
const keep = (flag, on) => attempt(() => store.change('me', m => { m.tips = [...(m.tips ?? []).filter(x => x !== flag), ...on ? [flag] : []]; }));
function fill() {
  const list = guides(), groups = Object.entries(GROUP).map(([k, name]) => [name, list.filter(x => x.group === k)]).filter(([, l]) => l.length);
  $('#index').replaceChildren(...groups.map(([name, l]) => el('div', null, el('p', null, t(name)), el('ul', null, l.map(x => el('li', null, el('button', { type: 'button', value: x.id, onclick: () => choose(x.id) }, both(x.name)))))))); $('#pick').replaceChildren(...groups.map(([name, l]) => el('optgroup', { label: t(name) }, l.map(x => el('option', { value: x.id }, both(x.name))))));
  return list;
}
export function stage(changed) {
  const list = fill(); $('#pick').onchange = e => choose(e.target.value); $('#gMain').onclick = main; $('#gBack').onclick = back; $('#gNext').onclick = () => go(i + 1);
  const tips = store.me().tips ?? []; $('#gSound').checked = !tips.includes('gr-still'); $('#gVoice').checked = tips.includes('gr-aloud'); $('#gSound').onchange = e => { keep('gr-still', !e.target.checked); if (e.target.checked) tone(740); }; $('#gVoice').onchange = e => { keep('gr-aloud', e.target.checked); aloud(); if (!e.target.checked) hush(); };
  people(); $('#people').onchange = e => { look[e.target.name] = e.target.value === '' ? null : +e.target.value; draw(); changed(); };
  const from = () => location.hash.slice(1); if (!choose(from(), true)) choose(list[0].id, true); addEventListener('hashchange', () => { if (g.id !== from() && choose(from(), true)) $('.gr-top').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && since !== null) { screen(true); loop(); } }); addEventListener('pagehide', () => { if (since !== null) halt(); });
  let age = store.me().age; store.on(['task', 'day'], () => { mine(); if (over) words(); }); store.on('me', () => { if (store.me().age === age) return; age = store.me().age; const now = fill(); choose(now.includes(g) ? g.id : now[0].id, true); });
}
