// Work and breaks: a tape shows the whole plan of rounds, a small clock in a worker keeps the time, also while another page is in front.
// A notification comes only after the visitor ticked the box and the browser asked. Below: walks as tasks with a time.
import { $, $$, el, save } from '../../kit.js';
import { attempt, say } from '../frame.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { num, time } from '../local.js';
import { clock, key, mins } from '../plan.js';
import { toCalendar } from '../ics.js';
import { part, tape } from './calc.js';
import { bell, ready } from './tone.js';
import { left } from './awake.js';

const IDEAS = [w('Stand up and stretch.'), w('Look out of the window, far away.'), w('Drink a glass of water.'), w('Walk a few steps.'), w('Let your shoulders fall and breathe out slowly.'), w('Say hello to somebody.')];
let run = null, ticker, title; const name = p => p.kind === 'work' ? t('Work') : t('Break'), hour = ms => time(clock(new Date(ms).getHours() * 60 + new Date(ms).getMinutes()));
function choice() {
  const v = $('input[name=pace]:checked').value, own = v === 'own', n = f => Math.round(+$(f).value.replace(',', '.')); $('#ownPace').hidden = !own; const [work, rest] = own ? [n('#workM'), n('#restM')] : v.split('-').map(Number), rounds = +$('input[name=rounds]:checked').value;
  return { work, rest, rounds, fine: work >= 1 && work <= 180 && rest >= 1 && rest <= 60 };
}
// The tape: golden pieces are work, outlined ones are breaks; the marker is the present minute
function paint() {
  const c = choice(), list = run?.list ?? (c.fine ? tape(c.work, c.rest, c.rounds) : []), all = list.at(-1)?.b ?? 1, from = run ? run.t0 : Date.now(), now = run ? gone() / 6e4 : 0, i = run ? part(list, now) : -1, p = list[i], rest = list.filter(x => x.kind === 'rest');
  $('#tape').replaceChildren(...list.map((x, j) => el(`i.${x.kind}${run && (i < 0 || j < i) ? '.over' : ''}`, { style: `flex:${x.b - x.a}` })), ...(run ? [el('b', { style: `left:${(now / all * 100).toFixed(2)}%` })] : [])); $('#tape').setAttribute('aria-label', t('{n} rounds of work with breaks between them', { n: num(c.rounds) }));
  $('#tapeT').textContent = !list.length ? t('Please enter 1 to 180 minutes of work and 1 to 60 minutes of break.') : rest.length ? t('Breaks at {list}. Done at {end}.', { list: rest.map(x => hour(from + x.a * 6e4)).join(', '), end: hour(from + all * 6e4) }) : t('Done at {end}.', { end: hour(from + all * 6e4) });
  if (p) { $('#nowT').textContent = p.kind === 'work' ? t('Work, round {n} of {all}', { n: num(p.round), all: num(list.at(-1).round) }) : t('Break'); $('#clockT').textContent = left(Math.ceil(p.b * 60 - now * 60)); document.title = `${$('#clockT').textContent} ${name(p)}`; }
}
const gone = () => (run.halt ?? Date.now()) - run.t0;
async function ring(p) {
  if ($('#bell').checked) bell(p?.kind === 'work'); const text = !p ? t('All rounds are done.') : p.kind === 'work' ? t('Work, round {n}', { n: num(p.round) }) : t('Break: {n} minutes', { n: num(p.b - p.a) }); $('#idea').textContent = p?.kind === 'rest' ? t(IDEAS[(p.round + new Date().getMinutes()) % IDEAS.length]) : ''; $('#breakSay').textContent = `${text}. ${$('#idea').textContent}`;
  if (!$('#notify').checked || !('Notification' in window) || Notification.permission !== 'granted') return; const more = { body: $('#idea').textContent || undefined, tag: 'life-break', icon: 'assets/icon-192.png' };
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.showNotification(text, more); else new Notification(text, more); } catch { /* some phones allow this only for installed pages: the bell and the page still tell it */ }
}
const count = n => store.change(`day:${key()}`, d => { d.rests = Math.max(0, Math.min(99, (d.rests ?? 0) + n)); });
function tick() {
  if (!run || run.halt) return; const i = part(run.list, gone() / 6e4); if (i !== run.i) { const was = run.list[run.i]; run.i = i; if (was?.kind === 'rest') count(1).catch(() => {}); if (i < 0) { ring(); end(true); return; } ring(run.list[i]); } paint();
}
function begin() {
  const c = choice(); if (!c.fine) { paint(); $('#workM').focus(); return; } ready(); title ??= document.title; run = { list: tape(c.work, c.rest, c.rounds), t0: Date.now(), i: 0 }; state();
  try { ticker = new Worker(new URL('./clock.js', import.meta.url)); ticker.onmessage = tick; ticker.onerror = () => { ticker = null; run && (run.beat ??= setInterval(tick, 500)); }; } catch { run.beat = setInterval(tick, 500); } paint(); $('#holdT').focus({ preventScroll: true });
}
function end(done) { ticker?.terminate(); ticker = null; clearInterval(run?.beat); run = null; document.title = title; state(); $('#idea').textContent = done ? t('All rounds are done. Now a longer break is a good idea.') : ''; paint(); $('#startT').focus({ preventScroll: true }); }
function state() { $('#timerSet').hidden = Boolean(run); $('#timerRun').hidden = !run; $('#holdT').textContent = run?.halt ? t('Go on') : t('Pause'); }
function hold() { if (run.halt) { run.t0 += Date.now() - run.halt; run.halt = null; } else run.halt = Date.now(); state(); paint(); }
function skip() { const p = run.list[part(run.list, gone() / 6e4)]; if (!p) return; run.t0 -= p.b * 6e4 - gone(); if (p.kind === 'rest') run.i = part(run.list, gone() / 6e4); if (run.halt) { run.halt = null; state(); } if (p.kind === 'rest') { ring(run.list[run.i]); paint(); } else tick(); } // a skipped break is not counted
async function ask(e) {
  if (!e.target.checked) return; const no = text => { e.target.checked = false; $('#notifyT').textContent = text; }; $('#notifyT').textContent = ''; if (!('Notification' in window)) { no(t('This browser has no notifications for web pages. The bell still rings.')); return; }
  const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission; if (p !== 'granted') no(t('Your browser does not allow notifications for this page. You can change that in the settings of the browser.'));
}

// ---- walks: tasks with a time
const walks = () => store.list('task').filter(x => x.id.startsWith('task:we-walk-')).sort((a, b) => a.at.localeCompare(b.at)), WEEK = [1, 2, 3, 4, 5];
export function paintBreaks() {
  const n = store.day(key()).rests ?? 0; $('#rests').textContent = n ? n === 1 ? t('1 break today') : t('{n} breaks today', { n: num(n) }) : t('No break noted today'); const list = walks(); if (!run) paint();
  $('#walks').replaceChildren(...(list.length ? [el('ul.lf-list', null, list.map(x => el('li', null, el('span.we-when', null, el('b', null, time(x.at)), el('small', null, `${x.name}, ${x.days?.length ? t('Monday to Friday') : t('every day')}`)), el('button', { type: 'button', 'aria-label': `${t('Remove')}: ${time(x.at)}`, onclick: () => attempt(async () => { const old = await store.del(x.id); say(t('Removed from your list.'), () => store.put('task', old)); }) }, t('Remove'))))), el('button', { type: 'button', onclick: alarm }, t('Save the walks as calendar entries that ring'))] : []));
}
function alarm() { save('walks.ics', toCalendar(walks().map((x, i) => ({ id: `block:walk${i}`, name: x.name, from: x.at, to: clock(mins(x.at) + (+x.name.match(/\d+/)?.[0] || 10)), days: x.days, ring: 0 })), key()), 'text/calendar;charset=utf-8'); say(t('Open the file "walks.ics" on your phone. The calendar adds the entries and rings.')); }
export function breaks() {
  $('#walkAt').replaceChildren(...['10:30', '12:30', '15:30', '17:30'].map(a => el('label', null, el('input', { type: 'checkbox', name: 'at', value: a }), el('span', null, time(a)))));
  for (const i of $$('input[name=pace], input[name=rounds]')) i.addEventListener('change', paint); for (const i of ['#workM', '#restM']) $(i).addEventListener('input', paint);
  $('#startT').onclick = begin; $('#holdT').onclick = hold; $('#skipT').onclick = skip; $('#stopT').onclick = () => end(false); $('#notify').onchange = ask; setInterval(() => { if (!run && !document.hidden) paint(); }, 30000);
  $('#tookOne').onclick = () => attempt(async () => { await count(1); say(t('Noted.'), () => count(-1)); });
  $('#walkForm').addEventListener('submit', e => { e.preventDefault(); const form = e.currentTarget; attempt(async () => {
    const f = new FormData(form), at = [...f.getAll('at'), f.get('ownAt')].filter(Boolean); if (!at.length) throw Object.assign(new Error(), { why: 'Please choose at least one time.', field: 'ownAt' }); const long = +f.get('long'), days = f.get('when') === 'work' ? WEEK : undefined;
    for (const a of new Set(at)) await store.put('task', { id: `task:we-walk-${a.replace(':', '')}`, name: t('Walk for {n} minutes', { n: num(long) }), area: 'move', slot: a < '11:00' ? 'morning' : a < '17:00' ? 'day' : 'evening', at: a, days, from: key() }); form.reset(); say(at.length === 1 ? t('The walk stands on your list.') : t('The walks stand on your list.'));
  }, form); });
}
