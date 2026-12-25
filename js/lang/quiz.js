// The quiz on the page: eight questions, an answer with the reason after each one, and the result.
import { el, tell } from '../kit.js';
import { lang } from './data.js';
import { state, set, changed, PASS } from './state.js';
import { makeQuiz } from './quizmaker.js';
import { sentence, meaning, voice, japanese } from './text.js';
import { listen, listenButton, can, LEARN, NAME, quiet } from './voice.js';
import { icon } from './icons.js';

const TITLE = { mean: 'What does this sentence mean?', say: `How do you say this in ${NAME[lang]}?`, hear: 'Listen. Which sentence do you hear?', gap: 'What belongs in the gap?', order: 'Put the words in the right order.', sound: 'Which sound is this?', char: 'Which character makes this sound?', hearchar: 'Listen. Which character do you hear?', read: 'How do you read this word?' };
let renew = () => {}; changed(v => 'view' in v && renew());

export function quizPanel(n, lesson, after) {
  const node = el('div.lg-quiz'); let list, at, score, missed;
  const row = q => lesson.s[q.row], glyph = c => el('span.lg-glyph', { lang: 'ja' }, c[0]);
  function begin() { list = makeQuiz(lang, lesson, can(LEARN)); at = 0; score = 0; missed = []; show(); }

  // what is asked, what the buttons say, and the right answer in words
  function parts(q) {
    const r = row(q), s = i => sentence(lesson.s[i]), m = i => meaning(lesson.s[i]);
    const hear = (text, name = 'Listen') => listenButton(() => text, LEARN, name);
    const gapped = () => { const [a, , c] = r[0].split('*'), hole = el('span.lg-gap', { 'aria-label': 'gap' }); if (lang === 'en') return el('span', { lang: 'en' }, a, hole, c); const k = r[1].split(' '); let x = 0; const side = t => { const count = t.split(' ').filter(Boolean).length, l = k.slice(x, x + count).join(' '); x += count; return t.trim() ? japanese(t.trim(), l) : null; }; const first = side(a); x = k.length - c.split(' ').filter(w => /[^。、？！]/.test(w)).length; return el('span', null, first, ' ', hole, ' ', /[^。、？！ ]/.test(c) ? side(c) : c); };
    return {
      mean: () => ({ ask: [el('p.lg-big', null, sentence(r)), hear(voice(r))], options: q.options.map(m), answer: meaning(r) }),
      say: () => ({ ask: [el('p.lg-big', null, meaning(r))], options: q.options.map(s), answer: sentence(r) }),
      hear: () => ({ ask: [hear(voice(r), 'Play the sentence'), el('button.lg-plain', { type: 'button', onclick: () => { q.kind = 'say'; show(); } }, 'I cannot hear it. Show the meaning.')], options: q.options.map(s), answer: sentence(r) }),
      gap: () => ({ ask: [el('p.lg-big', null, gapped()), el('p.dim', null, meaning(r))], options: q.options.map(o => lang === 'en' ? el('span', { lang: 'en' }, o) : japanese(...o)), answer: sentence(r) }),
      sound: () => ({ ask: [glyph(q.char)], options: q.options.map(c => c[1]), answer: el('span', null, glyph(q.char), ` is ${q.char[1]}`) }),
      char: () => ({ ask: [el('p.lg-big', null, q.char[1])], options: q.options.map(glyph), answer: el('span', null, glyph(q.char), ` is ${q.char[1]}`) }),
      hearchar: () => ({ ask: [hear(q.char[0], 'Play the sound'), el('button.lg-plain', { type: 'button', onclick: () => { q.kind = 'char'; show(); } }, 'I cannot hear it. Show the letters.')], options: q.options.map(glyph), answer: el('span', null, glyph(q.char), ` is ${q.char[1]}`) }),
      read: () => ({ ask: [el('p.lg-big', null, japanese(r[0], null, 'kana'))], options: q.options.map(i => lesson.s[i][1].toLowerCase()), answer: el('span', null, `${r[1].toLowerCase()}: ${r[3]}`) }),
    }[q.kind]();
  }

  function show() {
    quiet(); const q = list[at], say = el('div.lg-tell', { role: 'status' }); let over = false; renew = () => { if (!over && node.isConnected) show(); };
    const settle = (right, answer) => {
      over = true; if (right) score++; else if (q.char) missed.push([answer.cloneNode(true)]); else if (!missed.some(x => x.row === q.row)) missed.push(Object.assign([sentence(row(q)), el('span.lg-mean', null, meaning(row(q)))], { row: q.row }));
      const go = el('button.pri', { type: 'button', onclick: () => { at++; at < list.length ? show() : result(); } }, at < list.length - 1 ? 'Next question' : 'See the result');
      say.classList.add(right ? 'good' : 'bad'); say.replaceChildren(el('p', null, icon(right ? 'check' : 'close'), right ? 'Right.' : 'Not right. The answer is: ', right ? null : answer), go); go.focus({ preventScroll: true });
    };
    const body = q.kind === 'order' ? order(q, settle) : options(q, settle);
    node.replaceChildren(el('div.lg-qhead', null, el('p', null, `Question ${at + 1} of ${list.length}`), el('div.lg-steps', { 'aria-hidden': 'true' }, ...list.map((_, k) => el(k < at ? 'i.done' : k === at ? 'i.now' : 'i')))), el('h3', { tabindex: -1 }, TITLE[q.kind]), ...body, say);
    if (at) node.querySelector('h3').focus({ preventScroll: true });
    if (at && q.kind.startsWith('hear')) listen(q.kind === 'hear' ? voice(row(q)) : q.char[0], LEARN, node.querySelector('.lg-hear'));
  }

  function options(q, settle) {
    const p = parts(q), all = p.options.map((o, i) => el('button.lg-opt', { type: 'button', onclick: () => { all.forEach((b, k) => { b.disabled = true; if (k === q.right) b.classList.add('good'); }); if (i !== q.right) all[i].classList.add('bad'); settle(i === q.right, p.answer); } }, o));
    return [el('div.lg-asked', null, ...p.ask), el('div.lg-opts', q.kind === 'sound' || q.kind.endsWith('char') ? { class: 'lg-opts short' } : null, ...all)];
  }

  function order(q, settle) {
    const made = [], line = el('div.lg-line', { 'aria-label': 'Your sentence' }), bank = el('div.lg-bank', { 'aria-label': 'Words' }), check = el('button.pri', { type: 'button', disabled: true, onclick: () => { [...line.children].forEach(b => { b.disabled = true; }); check.hidden = true; settle(q.fits(made), sentence(row(q))); } }, 'Check');
    const face = t => lang === 'en' ? el('span', { lang: 'en' }, t.text) : state.view === 'romaji' ? el('span', { lang: 'ja-Latn' }, t.latin) : el('span.lg-ja', { lang: 'ja' }, t.word.pre, ...(state.view === 'kana' ? [t.word.kana] : t.word.parts.map(([b, r]) => r ? el('ruby', null, b, el('rt', null, r)) : b)), t.word === q.tiles.at(-1).word ? '' : t.word.post);
    const draw = () => {
      line.replaceChildren(...made.map(t => el('button.lg-tile', { type: 'button', onclick: () => { made.splice(made.indexOf(t), 1); draw(); } }, face(t))), ...(made.length === q.tiles.length && q.end ? [el('span', null, q.end)] : []));
      bank.replaceChildren(...q.shown.map(t => el('button.lg-tile', { type: 'button', disabled: made.includes(t), onclick: () => { made.push(t); draw(); (bank.querySelector('button:not(:disabled)') ?? check).focus({ preventScroll: true }); } }, face(t)))); check.disabled = made.length < q.tiles.length;
    };
    draw(); return [el('div.lg-asked', null, el('p.lg-big', null, meaning(row(q)))), line, bank, el('div.lg-row', null, check)];
  }

  function result() {
    renew = () => {}; quiet(); const good = score >= PASS, best = Math.max(score, state.quiz[n] ?? 0);
    set({ quiz: { ...state.quiz, [n]: best } }); window.apnamaProgress?.quiz(`${lang === 'en' ? 'english' : 'japanese'}:lesson-${n}`, score, list.length);
    node.replaceChildren(el('h3', { tabindex: -1 }, `${score} of ${list.length} right`), el('p', null, good ? 'This lesson is done.' : `With ${PASS} right answers the lesson counts as done. Read the explanation once more, then try again.`),
      missed.length ? el('div.lg-missed', null, el('h4', null, 'Look at these again'), el('ul', null, ...missed.map(x => el('li', null, ...x)))) : null,
      el('div.lg-row', null, ...after(good), el('button', { type: 'button', onclick: begin }, 'Do the quiz again')));
    node.querySelector('h3').focus({ preventScroll: true }); tell(`${score} of ${list.length} right.`);
  }
  begin(); return node;
}
