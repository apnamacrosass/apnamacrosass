// Sheets for the printer (all lessons of a skill in short, and the visitor's own learning record), the record on the page and the plain list.
import { $, el } from '../kit.js';
import * as P from './progress.js';

function toPrinter(name, node) {
  if (!window.print) return false; const box = $('#skprint'), title = document.title; box.replaceChildren(node); document.body.classList.add('sk-printing'); document.title = name;
  addEventListener('afterprint', () => { document.title = title; document.body.classList.remove('sk-printing'); box.replaceChildren(); }, { once: true }); requestAnimationFrame(() => window.print()); return true;
}
const art = id => { const a = $(`#${id} .sk-art`).cloneNode(true); a.classList.add('sk-ink'); return a; };

export function printSkill(skill, d) {
  toPrinter(`${skill.name}, all lessons in short`, el('div.pr', null,
    el('header', null, art(skill.id), el('div', null, el('h1', null, d.name), el('p', null, d.line), el('p', null, el('b', null, 'Before you may work: '), d.start))),
    el('div.pr-cols', null, d.lessons.map((l, i) => el('section', null, el('h2', null, `${i + 1}. ${l.title}`), el('p', null, l.goal), el('ol', null, l.steps.map(s => el('li', null, s))), l.safety ? el('p.pr-safe', null, el('b', null, 'Safety: '), l.safety) : null, el('p', null, el('b', null, 'Words: '), l.words.map(([w, hi]) => `${w} = ${hi}`).join('; ')), el('p', null, el('b', null, 'Task: '), l.try))),
      el('section', null, el('h2', null, 'Questions in the interview'), el('ol', null, d.interview.map(q => el('li', null, q.q))))),
    el('footer', null, 'First understanding only. This sheet does not replace training, a licence or the rules at your place of work. ApNamaCroSasS, skills.html#', skill.id)));
}

const numbers = (s, p) => { const many = s.lessons?.length ?? 10, done = Object.values(p.done); return { name: s.name, done: done.length, many, right: done.reduce((a, b) => a + b, 0), asked: done.length * 3, tasks: Object.keys(p.tasks).length, can: p.can.length, day: p.day ?? '' }; };
export function record(skills) {
  const box = $('#skrec'), mine = $('#skmine'), first = [...mine.childNodes]; let name = '';
  const rows = () => P.started().map(id => skills.find(s => s.id === id)).filter(Boolean).map(s => ({ id: s.id, ...numbers(s, P.of(s.id)) }));
  function printMine() {
    toPrinter('My learning record', el('div.pr.pr-rec', null, el('h1', null, 'My learning record'), name ? el('p.pr-who', null, name) : null, el('p', null, `Saved on this device up to ${P.today()}`),
      el('table', null, el('thead', null, el('tr', null, ['Skill', 'Lessons finished', 'Answers right', 'Small tasks done', 'Interview answers ready', 'Last day'].map(h => el('th', { scope: 'col' }, h)))), el('tbody', null, rows().map(r => el('tr', null, el('th', { scope: 'row' }, r.name), [`${r.done} of ${r.many}`, r.asked ? `${r.right} of ${r.asked}` : '0', String(r.tasks), `${r.can} of 8`, r.day].map(t => el('td', null, t)))))),
      el('p.pr-safe', null, 'This is not a certificate. It is my own list of what I learned on ApNamaCroSasS. Nobody has checked it, and it does not replace training, an exam or a licence.')));
  }
  function wipe(e) { const b = e.currentTarget, keep = el('button', { type: 'button', onclick: draw }, 'Keep it'); b.replaceWith(el('button.danger', { type: 'button', onclick: () => { P.forget(); $('#record').scrollIntoView({ block: 'nearest' }); } }, 'Yes, delete everything'), keep); keep.focus(); }
  function draw() {
    const list = rows(), done = list.reduce((a, r) => a + r.done, 0), total = skills.reduce((a, s) => a + (s.lessons?.length ?? 0), 0), last = P.last(), at = last && skills.find(s => s.id === last[0]);
    // beside the headline: where the visitor stopped
    if (at?.lessons) { const n = P.of(at.id).done[last[1]] === undefined ? last[1] : P.next(at.id, at.lessons.length); mine.replaceChildren(el('p', null, el('b', null, `${done} of ${total} lessons finished`)), el('div.sk-rule', { style: `--at:${done / total * 100}%`, 'aria-hidden': 'true' }), el('a.btn.pri', { href: `#${at.id}-${n}` }, `Continue: ${at.name}, lesson ${n}`)); } else mine.replaceChildren(...first);
    if (!list.length) { box.replaceChildren(el('p', null, 'Nothing is saved yet. A lesson counts as finished when you have answered its three questions.')); return; }
    const field = el('input', { type: 'text', maxlength: '60', autocomplete: 'name', value: name, oninput: () => { name = field.value.trim(); } });
    box.replaceChildren(el('ul.sk-recs', null, list.map(r => el('li', null, art(r.id), el('div', null, el('a', { href: `#${r.id}` }, r.name), el('p', null, [`${r.done} of ${r.many} lessons finished`, r.asked && `${r.right} of ${r.asked} answers right`, r.tasks && `${r.tasks} small ${r.tasks === 1 ? 'task' : 'tasks'} done`, r.can && `${r.can} of 8 interview answers ready`].filter(Boolean).join(', ')))))),
      el('div.sk-recform', null, el('label.f', null, 'Name on the sheet (you can leave it empty, it is not saved)', field), el('button.pri', { type: 'button', onclick: printMine }, 'Print my learning record'), el('button', { type: 'button', onclick: wipe }, 'Delete my progress')));
  }
  P.onChange(draw); draw();
}

export function plainList(skills) {
  const groups = [...new Set(skills.map(s => s.group))];
  $('#sklist').replaceChildren(...groups.map(g => el('div', null, el('h3', null, g), skills.filter(s => s.group === g).map(s => s.lessons ? el('details', null, el('summary', null, `${s.short}, ${s.lessons.length} lessons`), el('ol', null, s.lessons.map((t, i) => el('li', null, el('a', { href: `#${s.id}-${i + 1}` }, t))))) : el('p', null, el('a', { href: `#${s.id}` }, s.short), ', planned')))));
}
