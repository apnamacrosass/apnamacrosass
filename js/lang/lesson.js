// One lesson: learn, type, quiz. The address english.html#lesson-23 opens it.
import { $, el, tabs, still } from '../kit.js';
import { lang, lesson as load, title, count } from './data.js';
import { set, changed, done } from './state.js';
import { sentence, meaning, voice, note, secondTitle, english, japanese } from './text.js';
import { bare } from './kana.js';
import { listenButton, LEARN, quiet } from './voice.js';
import { quizPanel } from './quiz.js';
import { kanaPanel } from './trace.js';
import { viewSwitch } from './switch.js';
import { icon } from './icons.js';

export function makeLesson(stage, player) {
  const host = $('#lesson > .wrap'); let now = 0, data = null, panels = null, choose = null, shown = true;

  function learn() {
    const rows = data.s.map(row => {
      const means = el('p.lg-mean', null, meaning(row)), peek = el('button.lg-plain', { type: 'button', onclick: () => { peek.hidden = true; means.hidden = false; } }, 'Show the meaning'); means.hidden = !shown; peek.hidden = shown;
      return el('li', null, el('div', null, el('p.lg-line1', null, sentence(row)), means, peek), el('div.lg-ears', null, listenButton(() => voice(row), LEARN, 'Listen'), listenButton(() => voice(row), LEARN, 'Slowly', { rate: 0.6 })));
    });
    const hide = el('button.lg-toggle', { type: 'button', 'aria-pressed': String(shown), onclick: () => { shown = !shown; fill(); $('.lg-rowhead .lg-toggle', panels.learn).focus(); } }, 'Meanings'), all = el('button', { type: 'button', onclick: () => player.play(now) }, icon('play'), 'Play all'), x = data.x;
    const side = (cls, symbol, label, v) => el(`p.${cls}`, null, icon(symbol), el('span.sr', null, `${label}: `), lang === 'en' ? english(v) : japanese(...v), listenButton(() => bare(lang === 'en' ? v : v[0]).replace(/\[[^\]]*\]| (?=[^A-Za-z])/g, ''), LEARN, 'Listen to the right sentence', { small: true }));
    const wrong = x && side('lg-wrong', 'close', 'Wrong', x[0]); wrong?.querySelector('.lg-hear').remove();
    return [el('div.lg-note', null, note(data.n)), data.k ? kana : null,
      el('div.lg-rowhead', null, el('h3', null, data.k ? 'Read these words' : 'Eight sentences'), all, hide, viewSwitch()), el('ol.lg-rows', null, ...rows),
      el('div.lg-side', null, x ? el('div.lg-slip', null, el('h3', null, 'The typical mistake'), wrong, side('lg-right', 'check', 'Right', x[1])) : null,
      el('div.lg-row', null, el('button.pri', { type: 'button', onclick: () => choose('type') }, 'Now type it'), el('button', { type: 'button', onclick: () => choose('quiz') }, 'Go to the quiz')))];
  }
  let kana = null;
  const fill = () => { const open = panels.learn; open.replaceChildren(...learn().filter(Boolean)); };
  changed(v => { if ('view' in v && now && panels) fill(); });

  function pick(name) {
    quiet(); for (const [k, p] of Object.entries(panels)) p.hidden = k !== name;
    if (name === 'type') { panels.type.append(stage.node); stage.open(now, () => [el('button.pri', { type: 'button', onclick: () => choose('quiz') }, 'Go to the quiz')]).then(() => { stage.focus(); if (innerWidth < 760) stage.node.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); }); }
    if (name === 'quiz' && !panels.quiz.firstChild) panels.quiz.append(quizPanel(now, data, good => [now < count() ? el(good ? 'a.btn.pri' : 'a.btn', { href: `#lesson-${now + 1}` }, 'Next lesson') : el('a.btn.pri', { href: '#playlist' }, 'All lessons'), good ? null : el('button.pri', { type: 'button', onclick: () => choose('learn') }, 'Read the explanation')].filter(Boolean)));
  }

  return {
    get number() { return now; },
    close() { now = 0; quiet(); },
    async open(n) {
      if (n === now) return; now = n; quiet();
      let l; try { l = await load(n); } catch { host.replaceChildren(el('p.note', null, 'This lesson could not be loaded. Check your connection, then load the page again.'), el('p', null, el('a', { href: '#playlist' }, 'All lessons'))); now = 0; return; }
      if (now !== n) return;
      data = l; kana = l.k ? kanaPanel(l) : null; set({ last: n }); const t = title(n), step = (k, side) => k < 1 || k > count() ? null : el('a.btn', { href: `#lesson-${k}`, 'aria-label': `${side === 'left' ? 'Previous' : 'Next'} lesson: ${title(k)[0]}` }, side === 'left' ? icon('left') : null, side === 'left' ? 'Previous' : 'Next', side === 'right' ? icon('right') : null);
      panels = Object.fromEntries(['learn', 'type', 'quiz'].map(k => [k, el(`div.lg-panel.lg-p-${k}`, { role: 'tabpanel', 'aria-label': k })]));
      const bar = el('div.tabs.lg-tabs', { role: 'tablist', 'aria-label': 'Parts of the lesson' }, ...['Learn', 'Type', 'Quiz'].map((text, i) => el('button', { type: 'button', role: 'tab', 'data-tab': text.toLowerCase(), 'aria-selected': String(!i), tabindex: i ? -1 : 0 }, text)));
      const head = el('h2', { tabindex: -1 }, `${n}. ${t[0]}`), mark = el('span.lg-mark'), sync = () => { mark.replaceChildren(done(n) ? (lang === 'en' ? icon('check') : '済') : ''); mark.hidden = !done(n); }; sync(); marks = sync;
      host.replaceChildren(el('div.lg-lhead', null, el('a.lg-up', { href: '#playlist' }, icon('left'), 'All lessons'), el('div.lg-turn', null, step(n - 1, 'left'), step(n + 1, 'right'))), el('div.lg-title', null, head, mark), el('p.lg-second', null, secondTitle(t)), bar, ...Object.values(panels));
      choose = tabs(bar, pick); fill(); pick('learn'); head.focus({ preventScroll: true });
    },
  };
}
let marks = () => {}; changed(v => { if ('quiz' in v) marks(); });
