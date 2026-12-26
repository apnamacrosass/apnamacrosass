// The program of the Arduino: an editor with line numbers and colours, the mark at a faulty line, and the serial monitor.
import { $, el } from '../kit.js';
import { highlight, compile } from '../arduino/index.js';
import { EXAMPLES } from './examples.js';

export function editor(app, box) {
  const area = $('#code', box), paint = $('.hl', box), numbers = $('.gut', box), wrong = $('#cerr', box), out = $('#serial', box), list = $('#sketch', box), need = $('#noboard', box); let lines = [], fault = 0, text = '', late = 0;
  list.append(...EXAMPLES.filter(e => e.code).map(e => el('option', { value: e.id }, e.name)));

  // ---- the coloured copy under the letters that are typed: only lines that changed are made anew ----
  function colour() {
    const now = highlight(area.value); while (paint.childElementCount > now.length) paint.lastChild.remove(); while (paint.childElementCount < now.length) paint.append(el('div'));
    now.forEach((line, i) => { const key = JSON.stringify(line); if (lines[i] === key && paint.children[i].firstChild) return; lines[i] = key; paint.children[i].replaceChildren(...line.map(([kind, t]) => kind === 'other' ? t : el(`span.t-${kind}`, {}, t)), line.length ? '' : '\u200b'); }); lines.length = now.length;
    if (numbers.childElementCount !== now.length) numbers.replaceChildren(...now.map((_, i) => el('div', {}, String(i + 1)))); mark(); slide();
  }
  const slide = () => { paint.style.transform = `translate(${-area.scrollLeft}px, ${-area.scrollTop}px)`; numbers.style.transform = `translateY(${-area.scrollTop}px)`; };
  const mark = () => { for (const root of [paint, numbers]) [...root.children].forEach((d, i) => d.classList.toggle('err', i + 1 === fault)); };
  function error(e) { fault = e?.line ?? 0; wrong.hidden = !e; wrong.replaceChildren(); if (e) { wrong.append(el('b', {}, `Line ${e.line}: `), e.text); area.setAttribute('aria-invalid', 'true'); const h = parseFloat(getComputedStyle(area).lineHeight), y = (e.line - 1) * h; if (y < area.scrollTop || y > area.scrollTop + area.clientHeight - 2 * h) area.scrollTop = Math.max(0, y - area.clientHeight / 2); } else area.removeAttribute('aria-invalid'); mark(); slide(); }

  area.addEventListener('input', () => { app.doc.code = area.value; if (fault) error(null); colour(); app.typed(); }); area.addEventListener('scroll', slide);
  let leave = false; area.addEventListener('keydown', e => {
    if (e.key === 'Escape') { leave = true; return; } if (e.key === 'Tab' && !leave && !e.ctrlKey && !e.altKey) { e.preventDefault(); const a = area.selectionStart; if (e.shiftKey) { const from = area.value.lastIndexOf('\n', a - 1) + 1, cut = /^ {0,2}/.exec(area.value.slice(from))[0].length; if (cut) { area.setSelectionRange(from, from + cut); type(''); area.setSelectionRange(Math.max(from, a - cut), Math.max(from, a - cut)); } } else type('  '); return; } leave = false;
    if (e.key === 'Enter' && !e.ctrlKey && !e.isComposing) { const before = area.value.slice(0, area.selectionStart), row = before.slice(before.lastIndexOf('\n') + 1), space = /^\s*/.exec(row)[0]; e.preventDefault(); type(`\n${space}${/\{\s*(\/\/.*)?$/.test(row) ? '  ' : ''}`); } else if (e.key === '}') { const a = area.selectionStart, from = area.value.lastIndexOf('\n', a - 1) + 1, row = area.value.slice(from, a); if (/^ {2,}$/.test(row)) { e.preventDefault(); area.setSelectionRange(a - 2, a); type('}'); } }
  });
  // written like typing, so that Ctrl+Z of the browser takes it back
  function type(s) { area.focus(); if (!document.execCommand('insertText', false, s) && (s || area.selectionStart !== area.selectionEnd)) { area.setRangeText(s, area.selectionStart, area.selectionEnd, 'end'); area.dispatchEvent(new Event('input')); } }

  $('#ccheck', box).addEventListener('click', () => { const r = compile(area.value, { board: 'uno' }); if (!area.value.trim()) { error({ line: 1, text: 'There is no program yet. Choose one from the list or write your own.' }); return; } if (r.ok) { error(null); wrong.hidden = false; wrong.replaceChildren(el('b.fine', {}, 'No mistakes found. '), r.warnings.length ? r.warnings.map(w => `Line ${w.line}: ${w.text}`).join(' ') : 'Press Start and it runs on the board.'); } else error(r.error); });
  list.addEventListener('change', () => { const e = EXAMPLES.find(x => x.id === list.value); list.value = ''; if (!e) return; area.focus(); area.setSelectionRange(0, area.value.length); type(e.code); area.setSelectionRange(0, 0); area.scrollTop = 0; colour(); });

  // ---- serial monitor: text only, the newest 500 lines, at most ten times a second ----
  const write = () => { late = 0; const down = out.scrollHeight - out.scrollTop - out.clientHeight < 40; out.textContent = text; if (down) out.scrollTop = out.scrollHeight; };
  function serial(s) { text += s; if (text.length > 24000) { text = text.slice(-18000); text = text.slice(text.indexOf('\n') + 1); } late ||= setTimeout(write, 100); }
  $('#sclear', box).addEventListener('click', () => { text = ''; write(); });
  $('#send', box).addEventListener('submit', e => { e.preventDefault(); const i = $('#stext', box); if (!app.sim?.m) { app.say('Press Start first. Then the program can read what you send.'); return; } app.sim.m.type(`${i.value}\n`); i.value = ''; });

  return { error, serial, clear() { text = ''; write(); }, set() { if (area.value !== app.doc.code) { area.value = app.doc.code; area.scrollTop = area.scrollLeft = 0; } fault = 0; error(null); colour(); }, board() { need.hidden = [...app.doc.parts.values()].some(p => p.t === 'uno'); } };
}
