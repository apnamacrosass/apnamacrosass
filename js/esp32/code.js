// A small editor: a see-through text field exactly above a coloured copy of the text, line numbers, a bar for the line
// that runs now, and the line of an error.
import { el } from '../kit.js';
import { highlight } from '../arduino/index.js';

export function editor(box, { change, run }) {
  const nums = el('div.es-nums', { 'aria-hidden': 'true' }), now = el('i.es-now', { 'aria-hidden': 'true', hidden: true }), bad = el('i.es-bad', { 'aria-hidden': 'true', hidden: true }), show = el('pre.es-show', { 'aria-hidden': 'true' });
  const area = el('textarea.es-area', { spellcheck: false, autocapitalize: 'off', autocomplete: 'off', wrap: 'off', 'aria-label': 'Program of this project. Escape, then Tab, leaves the field.' }); box.replaceChildren(nums, el('div.es-sheet', {}, now, bad, show, area)); let free = false, line = 0;
  const paint = () => { const lines = highlight(area.value); show.replaceChildren(...lines.flatMap((l, i) => [...(i ? ['\n'] : []), ...l.map(([kind, text]) => el(`span.c-${kind}`, {}, text))]), '\n'); if (nums.childElementCount !== lines.length) nums.replaceChildren(...lines.map((_, i) => el('span', {}, String(i + 1)))); };
  area.addEventListener('input', () => { paint(); bad.hidden = true; change(area.value); });
  area.addEventListener('keydown', e => {
    if (e.key === 'Escape') { free = true; return; } if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
    // Tab writes two spaces; after Escape it leaves the field, so that nobody is trapped
    if (e.key === 'Tab' && !free && !e.shiftKey) { e.preventDefault(); document.execCommand('insertText', false, '  '); } if (e.key !== 'Shift') free = false;
  });
  return {
    set(text) { area.value = text; paint(); bad.hidden = true; now.hidden = true; line = 0; }, get: () => area.value,
    // follow: keep the running line in sight, but only while nobody writes
    mark(n, follow) { if (n === line) return; line = n; now.hidden = !n; if (!n) return; now.style.top = `calc(${n - 1} * var(--row) + var(--gap))`; if (follow && document.activeElement !== area && box.offsetParent) { const row = box.scrollHeight / (nums.childElementCount + 1), y = (n - 1) * row; if (y < box.scrollTop + row || y > box.scrollTop + box.clientHeight - 3 * row) box.scrollTop = y - box.clientHeight / 2; } },
    error(n) { bad.hidden = !n; if (n) { bad.style.top = `calc(${n - 1} * var(--row) + var(--gap))`; box.scrollTop = Math.max(0, (n - 4) * box.scrollHeight / (nums.childElementCount + 1)); } },
  };
}
