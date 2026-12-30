// A small course screen: lesson list, formula, live calculator, check question, voice and saved progress.
// Lessons: { t title, x text, fx formula, in: [[key, label, unit, start, min, max, step]], out(values) → [result, tip], q, a, tol, why, pre: [[button, values]] }
import { say, canSay } from './say.js';
import { lesson } from './spoken.js';
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k); return e; };
// opts: { lessons, key, foot(lesson, isLast) → extra buttons, plot(values) → points for lessons with pid }
export function initCourse({ lessons: LESSONS, key: KEY, foot, plot }) {
  const nav = document.getElementById('cList'), box = document.getElementById('cBox'), prog = document.getElementById('cProg'); if (!nav) return; let cur = 0, done = new Set(); try { done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* private mode */ }
  const bar = () => { prog.textContent = `${done.size} of ${LESSONS.length} lessons passed`; document.getElementById('cBar').style.width = done.size / LESSONS.length * 100 + '%'; nav.querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-current', i === cur ? 'step' : 'false'); b.classList.toggle('did', done.has(i)); }); };
  LESSONS.forEach((l, i) => nav.append(el('li', {}, el('button', { type: 'button', onclick: () => open(i) }, el('b', { textContent: i + 1 }), el('span', { textContent: l.t })))));
  function open(i) {
    cur = i; const l = LESSONS[i]; box.textContent = ''; const vals = Object.fromEntries(l.in.map(x => [x[0], x[3]])), res = el('p', { className: 'cres', 'aria-live': 'polite' }), tip = el('p', { className: 'rbfor' }), cv = l.pid ? el('canvas', { width: 640, height: 220, className: 'cpid', role: 'img', 'aria-label': 'Joint position over 4 seconds' }) : null;
    const calc = () => { const [a, b] = l.out(vals); res.textContent = a; tip.textContent = b; if (cv) draw(cv, plot(vals)); };
    const sets = {}, pre = (l.pre || []).map(([n, v]) => el('button', { type: 'button', textContent: n, onclick: () => Object.entries(v).forEach(([k, x]) => sets[k](x)) }));
    const inp = l.in.map(([k, n, u, s, lo, hi, st]) => { const num = el('input', { type: 'number', value: s, min: lo, max: hi, step: 'any' }), r = el('input', { type: 'range', min: lo, max: hi, step: st, value: s, 'aria-label': n + ' slider' }); const set = (v, from) => { v = Number(v); if (!Number.isFinite(v)) return; v = Math.min(hi, Math.max(lo, v)); vals[k] = v; if (from !== num) num.value = v; if (from !== r) r.value = v; calc(); }; sets[k] = set; num.oninput = () => num.value !== '' && set(num.value, num); r.oninput = () => set(r.value, r); return el('div', { className: 'cin' }, el('label', { className: 'f' }, `${n}${u ? ` (${u})` : ''}`, num), r); });
    const ans = el('input', { type: 'number', step: 'any', 'aria-label': 'Your answer' }), msg = el('p', { className: 'rbans', 'aria-live': 'polite' });
    const chk = e => { e.preventDefault(); if (ans.value === '') { msg.textContent = 'Type a number first.'; return; } const ok = Math.abs(Number(ans.value) - l.a) <= l.tol; if (ok) { done.add(i); try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { /* ignore */ } bar(); } msg.textContent = ok ? `✅ Correct. ${l.why}` : 'Not yet. Use the formula above, or try the numbers in the calculator.'; };
    const v = el('button', { type: 'button', textContent: '🔊 Listen', 'aria-pressed': 'false' }); v.onclick = () => say(lesson(l), v); v.hidden = !canSay;
    box.append(el('div', { className: 'row', style: 'justify-content:space-between' }, el('h3', { textContent: `${i + 1}. ${l.t}` }), v), el('p', { textContent: l.x }), el('pre', { className: 'cfx', textContent: l.fx }), ...(pre.length ? [el('div', { className: 'row cpre' }, ...pre)] : []), el('div', { className: 'cins' }, ...inp), ...(cv ? [cv] : []), el('div', { className: 'note info' }, res, tip),
      el('form', { className: 'cq', onsubmit: chk }, el('p', {}, el('b', { textContent: 'Check yourself: ' }), l.q), el('div', { className: 'row' }, ans, el('button', { className: 'pri', textContent: 'Check answer' })), msg),
      el('div', { className: 'row' }, ...foot(l), ...(i < LESSONS.length - 1 ? [el('button', { type: 'button', textContent: 'Next lesson →', onclick: () => open(i + 1) })] : [])));
    calc(); bar();
  }
  open(Math.max(0, LESSONS.findIndex((_, i) => !done.has(i))));
}
function draw(c, pts) { const x = c.getContext('2d'), w = c.width, h = c.height, Y = v => h - 24 - v * (h - 60) / 1.6; x.fillStyle = '#0a1740'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fbbf24'; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, Y(1)); x.lineTo(w, Y(1)); x.stroke(); x.setLineDash([]); x.fillStyle = '#fde68a'; x.font = '14px Arial'; x.fillText('Target', 8, Y(1) - 6); x.fillStyle = '#cfe0ff'; x.fillText('0 s', 6, h - 6); x.fillText('4 s', w - 30, h - 6); x.strokeStyle = '#22d3ee'; x.lineWidth = 3; x.beginPath(); pts.forEach((p, i) => x.lineTo(i / (pts.length - 1) * w, Math.max(2, Math.min(h, Y(p))))); x.stroke(); }
