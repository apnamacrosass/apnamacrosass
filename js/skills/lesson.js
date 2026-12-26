// One lesson on its sheet: text, drawing, steps to tick, safety, trade words, quiz and the task for today.
// sheet() also returns the lines for the player: every line has its words and the piece of the page that lights up.
import { el, shuffle, tell } from '../kit.js';
import { say, canSay } from '../say.js';
import { drawing } from './drawing.js';
import { icon } from './icons.js';
import * as P from './progress.js';

// A new sentence starts after . ! or ? when a capital letter or a number follows: "0.5 mm" and "e.g. a lamp" stay whole.
export const sentences = text => text.match(/\S.*?(?:[.!?]["')\]]*(?=\s+["'([]?[A-Z0-9])|$)/gs) ?? [text];
// a paragraph that is program code, not a sentence
const CODE = /^(?:const |let |var |function |if \(|for \(|while \(|console\.|document\.|fetch\(|SELECT |INSERT |UPDATE |CREATE |git |npm |sudo |docker |ssh |curl |import |from |def |print\(|<\/?[a-z!])/;
export const isCode = t => CODE.test(t) && !/[.!?]\s+[A-Z][a-z]+ /.test(t);

export function sheet(skill, n, { open, plan }) {
  const l = skill.lessons[n - 1], id = skill.id, many = skill.lessons.length, lines = [];
  const talk = (text, before = '') => sentences(text).map((s, i) => { const node = el('span.sn', null, `${s} `); lines.push({ text: i ? s : before + s, node }); return node; });
  const para = text => { if (!isCode(text)) return el('p', null, talk(text)); const node = el('pre', null, el('code', null, text)); lines.push({ text: 'Now look at the code on the page.', node }); return node; };
  const tick = (on, change, ...text) => el('label', null, el('input', { type: 'checkbox', checked: on, onchange: e => change(e.target.checked) }), el('span', null, ...text.flat()));

  const head = el('header', null, el('p.dim', null, `Lesson ${n} of ${many}, about ${l.minutes} minutes`), el('h3#sklt', { tabindex: '-1' }, talk(l.title, `Lesson ${n}. `)), el('p.sk-goal', null, talk(l.goal)));
  const pic = drawing(l.drawing), text = el('div.sk-text', null, l.text.map(para));
  const steps = el('div', null, el('h4', null, 'Do it in this order'), el('ol.sk-steps', null, l.steps.map((s, i) => el('li', null, tick((P.of(id).steps[n] ?? []).includes(i), on => P.change(id, p => { const a = (p.steps[n] ?? []).filter(x => x !== i); p.steps[n] = on ? [...a, i] : a; }), talk(s, `Step ${i + 1}. `))))));
  const safe = l.safety ? el('aside.sk-safe', { 'aria-label': 'Safety' }, el('h4', null, icon('warn'), 'Safety'), el('p', null, talk(l.safety, 'Safety. '))) : null;
  const words = el('div', null, el('h4', null, 'Words of the trade'), el('dl.sk-words', null, l.words.map(([w, hi]) => el('div', null, el('dt', null, w), el('dd', null, el('span', { lang: 'hi-Latn' }, hi), canSay ? el('button.sk-ear', { type: 'button', 'aria-label': `Hear: ${w}`, onclick: () => say(w) }, icon('ear')) : null)))));
  const task = el('div.sk-task', null, el('h4', null, 'Your small task for today'), tick(!!P.of(id).tasks[n], on => P.change(id, p => { if (on) p.tasks[n] = 1; else delete p.tasks[n]; }), talk(l.try, 'Your small task for today. ')));
  const on = n < many ? el('a.btn.pri', { href: `#${id}-${n + 1}` }, `Next lesson: ${skill.lessons[n].title}`) : el('a.btn.pri', { href: `#${id}-interview` }, 'Practise the interview');
  const node = el('article.sk-sheet', { 'aria-labelledby': 'sklt' }, head,
    el('div.sk-read' + (pic ? '' : '.wide'), null, text, pic ? el('figure', null, pic, el('figcaption', null, l.drawing.alt)) : null),
    el('div.sk-two', null, steps, el('div.sk-side', null, safe, words)),
    quiz(id, n, l.quiz), task, el('div.sk-end', null, on, el('button', { type: 'button', onclick: plan }, 'Back to the playlist')));
  open?.(node); return { node, lines };
}

// Three questions. The answers change their places every time, the explanation comes at once. All answered means: lesson finished.
function quiz(id, n, list) {
  const out = el('div.sk-score'), box = el('div.sk-quiz'), best = P.of(id).done[n]; let right = 0, open = list.length;
  const ask = (q, k) => {
    const why = el('p.why', { hidden: true }); let given = false;
    const buttons = shuffle(q.a.map((text, i) => ({ text, ok: !i }))).map(a => el('button', { type: 'button', 'data-ok': a.ok ? 1 : 0, onclick: e => {
      if (given) return; given = true; right += a.ok ? 1 : 0; open--;
      for (const b of buttons) { const good = b.dataset.ok === '1', mine = b === e.currentTarget; b.setAttribute('aria-disabled', 'true'); if (good || mine) { b.classList.add(good ? 'yes' : 'no'); b.append(icon(good ? 'tick' : 'cross'), el('span.sr', null, good ? ' right answer' : ' your answer, not right')); } }
      why.hidden = false; why.textContent = `${a.ok ? 'Right.' : 'Not right.'} ${q.why}`; tell(why.textContent); if (!open) finish();
    } }, el('span', null, a.text)));
    return el('fieldset', null, el('legend', null, `${k + 1}. ${q.q}`), buttons, why);
  };
  function finish() {
    P.change(id, p => { p.done[n] = Math.max(p.done[n] ?? 0, right); });
    out.replaceChildren(el('p', { role: 'status' }, `${right} of ${list.length} right. This lesson is finished and saved on this device.`), el('button', { type: 'button', onclick: e => { const fresh = quiz(id, n, list); e.currentTarget.closest('.sk-check').replaceWith(fresh); fresh.querySelector('button').focus(); } }, 'Answer the questions again'));
  }
  box.append(...list.map(ask)); if (best !== undefined) out.append(el('p.dim', null, `Finished before, best result ${best} of ${list.length}.`));
  return el('div.sk-check', null, el('h4', null, 'Check yourself'), box, out);
}
