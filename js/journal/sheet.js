// The sheet in the machine: a real text field with invisible letters, and under it the same text as ink on paper.
// So copying, spelling keyboards, screen readers and undo work as everywhere, and it still looks typed.
import { still } from '../kit.js';
const STRIKE = '\u0336';

export function surface({ box, roll, leaf, ink, text, shade, hammer }, { onChange, onKey, onSpace, onLine, onBell, onCaret }) {
  let old = [''], strike = false, line = 0, belled = -1, bright = false;
  // ---- ink: only paragraphs that have changed are drawn again
  const para = s => { const p = document.createElement('p'); if (!s) { p.append(document.createElement('br')); return p; } let n = 0; for (const [w] of s.matchAll(/\s+|\S+/g)) { if (/\s/.test(w[0])) { p.append(w); continue; } const i = document.createElement('i'); i.className = 'abcd'[(w.length * 7 + w.charCodeAt(0) + n++ * 3) % 4]; i.textContent = w; p.append(i); } return p; };
  function draw() {
    const now = text.value.split('\n'); let a = 0, b = 0; while (a < old.length && a < now.length && old[a] === now[a]) a++; while (b < old.length - a && b < now.length - a && old[old.length - 1 - b] === now[now.length - 1 - b]) b++;
    const gone = [...ink.children].slice(a, old.length - b), at = ink.children[old.length - b] ?? null, add = document.createDocumentFragment(); for (let i = a; i < now.length - b; i++) add.append(para(now[i])); gone.forEach(x => x.remove()); ink.insertBefore(add, at); old = now;
  }
  // ---- where the next letter will be, measured on the ink
  function caret() {
    let n = text.selectionEnd, i = 0; while (i < old.length - 1 && n > old[i].length) { n -= old[i].length + 1; i++; } const p = ink.children[i], r = document.createRange(); let node = null, off = n;
    for (const c of p.childNodes) { const t = c.nodeType === 3 ? c : c.firstChild; if (!t) continue; if (off <= t.length) { node = t; break; } off -= t.length; } let q; if (node) { r.setStart(node, off); r.collapse(true); q = r.getClientRects()[0]; if (!q && off) { r.setStart(node, off - 1); const all = r.getClientRects(), z = all[all.length - 1]; q = z && { left: z.right, top: z.top, height: z.height }; } } if (!q) { const z = p.getBoundingClientRect(); q = { left: z.left, top: z.top, height: parseFloat(getComputedStyle(p).lineHeight) }; }
    const o = box.getBoundingClientRect(), l = ink.getBoundingClientRect(); return { x: q.left - o.left, y: q.top - o.top, h: q.height, part: (q.left - l.left) / l.width, down: Math.round((q.top - l.top) / parseFloat(getComputedStyle(ink).lineHeight)), last: i === old.length - 1 && n === old[i].length };
  }
  const toEnd = () => { roll.scrollTop = roll.scrollHeight; };
  function follow(typed) { // the line that is being typed rests on the roller; elsewhere the page only scrolls when the caret would leave it
    let c = caret(); const room = roll.clientHeight; if (c.last) toEnd(); else if (typed || c.y < 50 || c.y > room - 12) { const top = roll.getBoundingClientRect().top - box.getBoundingClientRect().top; if (c.y - top < 56) roll.scrollTop += c.y - top - 90; else if (c.y + c.h - top > room - 8) roll.scrollTop += c.y + c.h - top - room + 40; } c = caret();
    box.style.setProperty('--cx', `${c.x.toFixed(1)}px`); box.style.setProperty('--cy', `${(c.y + c.h * 0.55).toFixed(1)}px`); box.style.setProperty('--ch', `${c.h.toFixed(1)}px`); onCaret(c.x, c.last); return c;
  }
  function strikeOver() { // like a typewriter without an eraser: the letter stays and gets a line through it
    let p = text.selectionStart; while (p > 0 && text.value[p - 1] === STRIKE) p -= 2; if (p <= 0) return; const ch = text.value[p - 1]; if (/\s/.test(ch)) { text.setSelectionRange(p - 1, p - 1); follow(true); return; } text.setSelectionRange(p - 1, p); put(ch + STRIKE); text.setSelectionRange(p - 1, p - 1); follow(true);
  }
  const put = s => { if (!document.execCommand('insertText', false, s)) { const p = text.selectionStart; text.setRangeText(s, p, text.selectionEnd, 'end'); text.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: s, bubbles: true })); } };
  text.addEventListener('beforeinput', e => {
    if (!strike || text.selectionStart !== text.selectionEnd) return; if (e.inputType === 'deleteContentBackward' && e.cancelable) { e.preventDefault(); strikeOver(); onKey('x'); return; }
    if (/^insert/.test(e.inputType)) { let p = text.selectionStart; const from = p; while (text.value[p + 1] === STRIKE || (text.value[p] === ' ' && text.value[p + 2] === STRIKE)) p += text.value[p + 1] === STRIKE ? 2 : 1; if (p !== from) text.setSelectionRange(p, p); } // go on behind the letters that are struck out
  });
  text.addEventListener('input', e => {
    draw(); const c = follow(true), kind = e.inputType || '', broke = kind === 'insertLineBreak' || kind === 'insertParagraph' || e.data === '\n', ch = (e.data || '').slice(-1);
    if (broke || (c.down > line && kind.startsWith('insert') && kind !== 'insertFromPaste')) { onLine(); if (!still && c.last) leaf.animate([{ transform: `translateY(${c.h}px)` }, { transform: 'none' }], { duration: 130, easing: 'ease-out' }); } else if (ch === ' ') onSpace(); else if (ch) { onKey(ch); if (!still) hammer.animate([{ opacity: 1, transform: 'translate(-50%, 9px)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.3 }, { opacity: 0, transform: 'translate(-50%, 12px)' }], { duration: 95 }); }
    if (c.part > 0.86 && belled !== c.down && kind.startsWith('insert') && !broke) { belled = c.down; onBell(); } if (c.part < 0.5) belled = -1; line = c.down; onChange();
  });
  document.addEventListener('selectionchange', () => { if (document.activeElement === text) line = follow(false).down; });
  roll.addEventListener('scroll', () => { const c = caret(); box.style.setProperty('--cx', `${c.x.toFixed(1)}px`); box.style.setProperty('--cy', `${(c.y + c.h * 0.55).toFixed(1)}px`); }, { passive: true });
  leaf.addEventListener('pointerdown', e => { if (e.target === leaf || e.target.classList.contains('typed')) { e.preventDefault(); text.focus({ preventScroll: true }); text.setSelectionRange(text.value.length, text.value.length); follow(false); } });
  return {
    set(value) { text.value = value; draw(); line = 0; belled = -1; }, get() { return text.value; }, put,
    start() { text.focus({ preventScroll: true }); text.setSelectionRange(text.value.length, text.value.length); line = follow(false).down; },
    follow, clear() { text.value = ''; draw(); }, get strike() { return strike; }, set strike(v) { strike = v; }, get bright() { return bright; }, set bright(v) { bright = v; shade.hidden = v; },
    words() { return (text.value.replace(/.\u0336/gsu, '').match(/\S+/g) ?? []).length; },
  };
}
