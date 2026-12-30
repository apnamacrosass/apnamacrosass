// The text of the lesson that is in the player: the rule, the sentences with a listen button each, the typical mistake, the quiz.
import { $, el, tabs } from '../kit.js';
import { lang, lesson as load, title } from './data.js';
import { changed, done } from './state.js';
import { sentence, meaning, note, secondTitle, english, japanese } from './text.js';
import { listenButton, quiet } from './voice.js';
import { rowPiece, rightPiece } from '../film/data.js';
import { quizPanel } from './quiz.js';
import { kanaPanel } from './trace.js';
import { viewSwitch } from './switch.js';
import { icon } from './icons.js';

export function makeLesson(player) {
  const host = $('#lesson > .wrap'); let now = 0, data = null, panels = null, choose = null, shown = true, marks = () => {}, kana = null;

  function read() {
    const n = now, rows = data.s.map((row, i) => {
      const means = el('p.lg-mean', null, meaning(row)), peek = el('button.lg-plain', { type: 'button', onclick: () => { peek.hidden = true; means.hidden = false; } }, 'Show the meaning'); means.hidden = !shown; peek.hidden = shown;
      return el('li', null, el('div', null, el('p.lg-line1', null, sentence(row)), means, peek), el('div.lg-ears', null, listenButton(() => rowPiece(n, i), 'Listen'), listenButton(() => rowPiece(n, i, true), 'Slowly')));
    });
    const hide = el('button.lg-toggle', { type: 'button', 'aria-pressed': String(shown), onclick: () => { shown = !shown; fill(); $('.lg-rowhead .lg-toggle', panels.read).focus(); } }, 'Meanings'), watch = el('button', { type: 'button', onclick: () => player.sentence(0) }, icon('play'), 'Watch the sentences'), x = data.x;
    const side = (cls, symbol, label, v, ear) => el(`p.${cls}`, null, icon(symbol), el('span.sr', null, `${label}: `), lang === 'en' ? english(v) : japanese(...v), ear);
    return [el('div.lg-note', null, note(data.n)), kana,
      el('div.lg-rowhead', null, el('h3', null, data.k ? 'Read these words' : 'Eight sentences'), watch, hide, viewSwitch()), el('ol.lg-rows', null, ...rows),
      el('div.lg-side', null, x ? el('div.lg-slip', null, el('h3', null, 'The typical mistake'), side('lg-wrong', 'close', 'Wrong', x[0]), side('lg-right', 'check', 'Right', x[1], listenButton(() => rightPiece(n), 'Listen to the right sentence', { small: true }))) : null,
      el('div.lg-row', null, el('button.pri', { type: 'button', onclick: () => { choose('quiz'); $('.lg-tabs', host).scrollIntoView({ block: 'nearest' }); } }, 'Go to the quiz'), lang === 'en' ? el('a.btn', { href: '#typing' }, 'Type these sentences') : null))];
  }
  const fill = () => panels.read.replaceChildren(...read().filter(Boolean));
  changed(v => { if ('view' in v && now && panels) fill(); if ('quiz' in v) marks(); });

  function pick(name) {
    quiet(); for (const [k, p] of Object.entries(panels)) p.hidden = k !== name;
    if (name === 'quiz' && !panels.quiz.firstChild) { player.pause(); panels.quiz.append(quizPanel(now, data, good => [el(good ? 'button.pri' : 'button', { type: 'button', onclick: () => { player.open(now + 1, { play: true }); player.box.scrollIntoView({ block: 'center' }); } }, 'Next video'), good ? null : el('button.pri', { type: 'button', onclick: () => choose('read') }, 'Read the explanation')].filter(Boolean))); }
  }

  return {
    get number() { return now; },
    async open(n) {
      if (n === now) return; now = n; quiet(); let l; try { l = await load(n); } catch { return; } if (now !== n) return;       // the player says what went wrong
      data = l; kana = l.k ? kanaPanel(l, n) : null; const t = title(n), mark = el('span.lg-mark'); marks = () => { mark.replaceChildren(done(n) ? (lang === 'en' ? icon('check') : '済') : ''); mark.hidden = !done(n); }; marks();
      panels = Object.fromEntries(['read', 'quiz'].map(k => [k, el(`div.lg-panel.lg-p-${k}`, { role: 'tabpanel', 'aria-label': k })]));
      const bar = el('div.tabs.lg-tabs', { role: 'tablist', 'aria-label': 'Parts of the lesson' }, ...['Read', 'Quiz'].map((text, i) => el('button', { type: 'button', role: 'tab', 'data-tab': text.toLowerCase(), 'aria-selected': String(!i), tabindex: i ? -1 : 0 }, text)));
      host.replaceChildren(el('div.lg-title', null, el('h2', null, `${n}. ${t[0]}`), mark), el('p.lg-second', null, secondTitle(t)), bar, ...Object.values(panels));
      choose = tabs(bar, pick); fill(); pick('read');
    },
  };
}
