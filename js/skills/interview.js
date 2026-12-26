// Practice for the interview: a question by text or by voice, a clock, time to think or to write, then what a good answer contains.
import { el, store, tell } from '../kit.js';
import { speak, hush, say, canSay, hasVoice } from '../say.js';
import { icon } from './icons.js';
import * as P from './progress.js';
const KEY = 'apnama-skills-talk';

export function interview(id, list) {
  const set = { ask: 'text', how: 'think', time: '60', ...store.get(KEY, {}) }, root = el('div.sk-talk'); let clock = 0, turn = 0;
  const stop = () => { turn++; clearInterval(clock); hush(); }, can = i => P.of(id).can.includes(i), all = list.map((_, i) => i);
  const show = (...kids) => { root.replaceChildren(...kids.flat().filter(Boolean)); const h = root.querySelector('h3'); h.tabIndex = -1; h.focus({ preventScroll: true }); const top = root.getBoundingClientRect().top; if (top < 60 || top > innerHeight * 0.6) root.scrollIntoView({ block: 'start' }); };
  const choice = (name, title, options) => el('fieldset.sk-pick', null, el('legend', null, title), el('div.choice', null, options.map(([v, text]) => el('label', null, el('input', { type: 'radio', name: `sk-${name}`, value: v, checked: set[name] === v, onchange: () => { set[name] = v; store.set(KEY, set); } }), text))));

  function start(quiet) {
    stop(); const open = all.filter(i => !can(i)), voice = canSay && hasVoice('en'); if (!voice) set.ask = 'text';
    const parts = [el('div.sk-begin', null, el('div', null, el('h3', null, `${list.length} questions that employers ask`), el('p', null, 'Say your answer aloud, write it, or only think. Nobody hears you, and nothing leaves this device.'),
      el('div.sk-set', null, choice('ask', 'The question comes', [['text', 'as text'], ...(voice ? [['voice', 'by voice']] : [])]), choice('how', 'I want to', [['think', 'speak or think'], ['write', 'write']]), choice('time', 'Time for one answer', [['60', '1 minute'], ['120', '2 minutes'], ['0', 'no limit']])),
      el('div.sk-row', null, el('button.pri', { type: 'button', onclick: () => ask(open.length ? open : all, 0) }, open.length === list.length ? 'Start the practice round' : open.length ? `Practise the ${open.length} open questions` : 'Practise all again'), open.length && open.length < list.length ? el('button', { type: 'button', onclick: () => ask(all, 0) }, `Practise all ${list.length}`) : null)),
      el('ol.sk-qs', null, list.map((q, i) => el('li', null, el('button', { type: 'button', class: can(i) ? 'can' : null, onclick: () => ask([i], 0) }, el('span', null, q.q), can(i) ? [icon('tick'), el('span.sr', null, ' I can say this')] : null)))))];
    if (quiet) root.replaceChildren(...parts); else show(parts);
  }

  function ask(queue, k) {
    stop(); const my = turn, i = queue[k], q = list[i], limit = Number(set.time), face = el('b', null, limit ? String(limit) : '0'), ring = el('div.sk-clock', { style: '--p:100', role: 'timer', 'aria-label': 'Seconds' }, face); let from = 0, used = 0;
    const text = el('p.sk-ask', { hidden: set.ask === 'voice' }, q.q), own = set.how === 'write' ? el('textarea', { rows: 6, 'aria-label': 'My answer', placeholder: 'Write your answer here' }) : null; if (own) own.value = P.of(id).notes[i] ?? '';
    const run = () => { if (my !== turn) return; from = performance.now(); clock = setInterval(() => { used = Math.floor((performance.now() - from) / 1000); const left = limit - used; face.textContent = limit ? String(Math.max(0, left)) : String(used); ring.style.setProperty('--p', limit ? Math.max(0, 100 - (performance.now() - from) / limit / 10) : 100); if (limit && left === 0 && !ring.classList.contains('over')) { ring.classList.add('over'); tell('The time is over. Finish your sentence.'); } }, 200); };
    const hear = async () => { clearInterval(clock); const ok = await speak(q.q, { rate: 0.92 }); if (my !== turn) return; if (!ok && !used) text.hidden = false; run(); };
    show(el('h3', null, `Question ${k + 1} of ${queue.length}`), el('div.sk-stage', null, ring, el('div', null, text, set.ask === 'voice' ? el('div.sk-row', null, el('button', { type: 'button', onclick: hear }, icon('ear'), 'Hear it again'), el('button', { type: 'button', onclick: e => { text.hidden = false; e.currentTarget.remove(); } }, 'Show it as text')) : null)), own,
      el('div.sk-row', null, el('button.pri', { type: 'button', onclick: () => { const mine = own?.value.trim(); if (own) P.change(id, p => { if (mine) p.notes[i] = mine; else delete p.notes[i]; }); stop(); answer(queue, k, used, mine); } }, 'Show a good answer'), el('button', { type: 'button', onclick: () => start() }, 'Stop the round')));
    if (set.ask === 'voice') hear(); else run();
  }

  function answer(queue, k, used, mine) {
    const i = queue[k], q = list[i], on = yes => { P.change(id, p => { p.can = p.can.filter(x => x !== i); if (yes) p.can.push(i); }); if (k + 1 < queue.length) ask(queue, k + 1); else end(queue); };
    show(el('h3', null, q.q), el('div.sk-answer', null, el('div', null, el('h4', null, 'A good answer contains'), el('p', null, q.good)), el('div', null, el('h4', null, 'Example'), el('blockquote', null, q.example), canSay ? el('button', { type: 'button', onclick: e => say(q.example, e.currentTarget) }, 'Hear the example') : null), mine ? el('div', null, el('h4', null, 'You wrote'), el('p.sk-own', null, mine)) : null),
      el('p.dim', null, `You took ${used} seconds. Use your own words and only what is true about you.`), el('div.sk-row', null, el('button.pri', { type: 'button', onclick: () => on(true) }, icon('tick'), 'I can say this'), el('button', { type: 'button', onclick: () => on(false) }, 'Practise again later')));
  }

  function end(queue) {
    stop(); const good = all.filter(can).length, open = queue.filter(i => !can(i));
    show(el('h3', null, 'End of the round'), el('p.sk-ask', null, `You can answer ${good} of ${list.length} questions.`), el('div.sk-row', null, open.length ? el('button.pri', { type: 'button', onclick: () => ask(open, 0) }, `Practise ${open.length === 1 ? 'the open question' : `the ${open.length} open questions`} now`) : null, el('button', { type: 'button', onclick: () => start() }, 'Back to all questions')));
  }
  start(true); return { node: root, stop: () => { if (root.querySelector('.sk-clock')) start(true); else stop(); } };
}
