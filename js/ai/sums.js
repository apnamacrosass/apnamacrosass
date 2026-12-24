// Sums, the date and the time: worked out by the device itself, because small AI models get them wrong.
import { plain } from './words.js';

// + - * / ^ % ( ) with the usual order. No eval: only numbers and these signs are read.
export function solve(src) {
  const t = src.match(/\d+(?:\.\d+)?|\.\d+|[-+*/^%()]/g) ?? []; let i = 0;
  if (t.join('') !== src.replace(/\s+/g, '')) return NaN;
  const atom = () => {
    if (t[i] === '-') { i++; return -power(); } if (t[i] === '+') { i++; return power(); }
    if (t[i] === '(') { i++; const v = sum(); if (t[i++] !== ')') return NaN; return after(v); }
    return i < t.length && /[\d.]/.test(t[i]) ? after(+t[i++]) : NaN;
  };
  const after = v => { while (t[i] === '%' && !/[\d.(]/.test(t[i + 1] ?? '')) { i++; v /= 100; } return v; };
  const power = () => { const v = atom(); if (t[i] !== '^') return v; i++; return v ** power(); };
  const times = () => { let v = power(); while ('*/%'.includes(t[i] ?? ' ')) { const o = t[i++], w = power(); v = o === '*' ? v * w : o === '/' ? v / w : v % w; } return v; };
  const sum = () => { let v = times(); while ('+-'.includes(t[i] ?? ' ')) v = t[i++] === '+' ? v + times() : v - times(); return v; };
  const v = sum(); return i === t.length ? v : NaN;
}
const show = n => (Math.abs(n) >= 1e15 || (n && Math.abs(n) < 1e-6) ? n.toExponential(6) : n.toLocaleString('en-US', { maximumFractionDigits: 6 }));
const DIGITS = s => s.replace(/[\u0966-\u096f]/g, d => d.charCodeAt(0) - 0x966);

export function sumOf(q) {
  let s = DIGITS(plain(q)).replace(/(\d),(?=\d{2,3}(?:\D|$))/g, '$1').replace(/₹|\$|rs\.?(?=\s*\d)|rupees?|rupaye|रुपये/g, ' ').replace(/\?|=+\s*$/g, ' ').replace(/√/g, ' square root of ')
    .replace(/^\s*(?:what is|whats|how much is|calculate|solve|find|kitna hai|कितना है)\b/, ' ').replace(/(?:kitna (?:hota|hoga|hua|hai|h)(?: hai)?|kitne hote hain?|kya hai|kya hoga|equals|barabar|कितना (?:होता है|होगा|है)|क्या है)\s*$/, ' ');
  const n = '(\\d+(?:\\.\\d+)?)', pc = '(?:%|percent|per cent|pratishat|प्रतिशत|फीसदी|taka)';
  let m = new RegExp(`^\\s*${n}\\s*${pc}\\s*(?:of|on|off?|ka|का)\\s*${n}\\s*$`).exec(s); if (m) return { q: `${m[1]}% of ${show(+m[2])}`, a: show(m[1] * m[2] / 100) };
  m = new RegExp(`^\\s*${n}\\s*(?:ka|का|me|mein|में|par|पर)\\s*${n}\\s*${pc}\\s*$`).exec(s); if (m) return { q: `${m[2]}% of ${show(+m[1])}`, a: show(m[1] * m[2] / 100) };
  m = new RegExp(`^\\s*(?:the )?square root (?:of )?${n}\\s*$`).exec(s) ?? new RegExp(`^\\s*${n}\\s*(?:ka|का)\\s*(?:square root|vargmool|वर्गमूल)\\s*$`).exec(s); if (m) return { q: `√${m[1]}`, a: show(Math.sqrt(m[1])) };
  s = s.replace(/\b(?:multiplied by|times|into|guna)\b|गुणा|[×·]/g, '*').replace(/\b(?:divided by|divide|bhag|by)\b|भाग|÷/g, '/').replace(/\b(?:plus|and|jod|aur)\b|जोड|और/g, '+').replace(/\b(?:minus|less|ghata|ghatao)\b|घटा|[−–]/g, '-').replace(/(\d)\s*x\s*(?=[\d(])/g, '$1*').replace(/\*\*/g, '^').trim();
  if (!/^[-+*/^%().\d\s]+$/.test(s) || !/\d\s*[-+*/^%]\s*[-(.\d]/.test(s) || /^\d{1,4}\s*[-/]\s*\d{1,2}\s*[-/]\s*\d{1,4}$/.test(s) || /^\+?\d[\d -]{8,}$/.test(s)) return null;
  const v = solve(s.replace(/\s+/g, '')); return Number.isFinite(v) ? { q: s.replace(/\s+/g, '').replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/([\d)%])([-+])/g, '$1 $2 '), a: show(v) } : null;
}
// "What time is it?", "aaj kya tarikh hai", "आज कौन सा दिन है"
export function clockOf(q, now = new Date()) {
  const t = plain(q); if (t.split(/\s+/).length > 9) return null;
  const time = /what(?:s| is)? (?:the )?time(?: is it)?(?: now)?\??$|time (?:kya|kitna) |kitne baje|time batao|समय क्या|कितने बजे|टाइम क्या/.test(t), day = /(?:what|which) (?:day|date) is|todays? date|date today|what day|aaj (?:kya|kaun ?s[ai]|ki|ka) (?:tarikh|tareekh|date|din|day)|aaj konsa din|aaj (?:tarikh|tareekh|taarikh|din)|(?:tarikh|tareekh|taarikh) (?:kya|batao)|आज (?:कौन|क्या|की).{0,8}(?:तारीख|दिन|डेट)/.test(t);
  return time || day ? { time, day, now } : null;
}
