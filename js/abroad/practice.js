// Practice for one question at a time: hear or read it, think, then compare with what a good answer contains.
import { el, store, still } from '../kit.js';
import { canSay, hush, say, book } from '../say.js';
book('abroad');
const KEY = 'apnama-abroad-answers', WHO = { officer: 'A visa officer asks', employer: 'An employer asks' };

export function practice(c) {
  const all = store.get(KEY, {}), mine = all[c.id] ??= {}, root = el('div.ask'); let n = 0, clock = 0;
  const keep = () => { all[c.id] = mine; store.set(KEY, all); };
  const rest = () => { clearInterval(clock); clock = 0; if (canSay) hush(); };
  function draw(focus) {
    rest(); const q = c.questions[n], me = mine[n] ??= { note: '', ready: false };
    const good = el('div.ask-good', { hidden: true }, el('h5', null, 'A good answer contains'), el('p', null, q.good), el('h5', null, 'An example'), el('p.ask-ex', null, q.example), canSay ? el('button', { type: 'button', onclick: e => say(q.example, e.currentTarget, 'en') }, 'Hear the example') : null);
    const bar = el('i'), time = el('p.ask-time', { role: 'timer', hidden: true }, el('span.ask-bar', null, bar), el('span', null, '')), head = el('p.ask-q', { tabIndex: -1 }, q.q);
    const think = el('button', { type: 'button', onclick() { if (clock) { rest(); time.hidden = true; think.textContent = 'Give me 30 seconds'; return; } let left = 30; const tick = () => { bar.style.width = `${left / 30 * 100}%`; time.lastChild.textContent = left > 0 ? `${left} seconds. Say your answer aloud.` : 'Time is over. Look at the good answer now.'; if (left-- <= 0) { rest(); think.textContent = 'Give me 30 seconds'; } }; time.hidden = false; think.textContent = 'Stop the clock'; tick(); clock = setInterval(() => { if (!root.isConnected) return rest(); tick(); }, 1000); } }, 'Give me 30 seconds');
    const see = el('button.pri', { type: 'button', 'aria-expanded': 'false', onclick() { good.hidden = !good.hidden; see.setAttribute('aria-expanded', !good.hidden); see.textContent = good.hidden ? 'Show a good answer' : 'Hide the good answer'; if (!good.hidden) good.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } }, 'Show a good answer');
    const dots = el('div.ask-dots', { role: 'group', 'aria-label': 'All questions' }, ...c.questions.map((x, i) => el('button', { type: 'button', 'aria-label': `Question ${i + 1}${mine[i]?.ready ? ', ready' : ''}`, 'aria-current': i === n ? 'true' : null, class: mine[i]?.ready ? 'ready' : null, onclick: () => { n = i; draw(true); } }, String(i + 1))));
    root.replaceChildren(dots, el('p.dim', null, `${WHO[q.by] ?? 'You may be asked'}, question ${n + 1} of ${c.questions.length}. Think first, then say your answer aloud.`), head,
      el('div.row', null, canSay ? el('button', { type: 'button', onclick: e => say(q.q, e.currentTarget, 'en') }, 'Hear the question') : null, think, see), time, good,
      el('label.f', null, 'Your own notes for this question', el('textarea', { oninput(e) { me.note = e.target.value; keep(); } }, me.note)),
      el('div.row', null, el('label.tick', null, el('input', { type: 'checkbox', checked: me.ready, onchange(e) { me.ready = e.target.checked; keep(); draw(false); } }), 'I can answer this question'), el('button', { type: 'button', onclick() { n = (n + 1) % c.questions.length; draw(true); } }, 'Next question')),
      el('p.dim', null, 'Your notes stay on this device. Learn the points, not the sentences: officers notice a text that you learned by heart.'));
    if (focus) head.focus({ preventScroll: true });
  }
  draw(false); return root;
}
