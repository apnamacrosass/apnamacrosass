// Earn page: 50 kinds of part-time work, three for today, an hourly pay planner and a shift clock.
// Everything a visitor types stays in this browser (key ams-work).
import { WORK, PLACES } from './data/work.js';
const $ = i => document.getElementById(i), KEY = 'ams-work', el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const PAID = { hour: 'Paid by the hour', day: 'Paid at the end of the day', task: 'Paid per task', month: 'Paid monthly' }, ago = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) + d.getFullYear() * 366;
let book = { rate: '', cur: '₹', log: [], on: 0, saved: [] }; try { const b = JSON.parse(localStorage.getItem(KEY)); if (b && Array.isArray(b.log)) book = { ...book, ...b, saved: Array.isArray(b.saved) ? b.saved : [] }; } catch { /* first visit or private window */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); return true; } catch { return false; } };
const money = n => book.cur + n.toLocaleString('en-IN', { maximumFractionDigits: 0 }), num = i => Math.max(0, Number($(i).value) || 0);
let place = '', paid = '', q = '', onlySaved = false;

const ask = w => `Hello,\n\nMy name is [name] and I study at [college or school]. I would like to work with you as: ${w[0].toLowerCase()}.\nI am free on [days] from [time] to [time], and I can start on [date].\n${w[3]}: [one true example].\n\nCould I come by for ten minutes, or do a short trial?\n\nThank you,\n[name], [phone]`;
function card(w) {
  const i = WORK.indexOf(w), s = el('button', { type: 'button', className: 'wksave', textContent: book.saved.includes(i) ? '★' : '☆', ariaLabel: 'Save ' + w[0] }); s.setAttribute('aria-pressed', String(book.saved.includes(i)));
  s.onclick = () => { book.saved = book.saved.includes(i) ? book.saved.filter(x => x !== i) : [...book.saved, i]; save(); draw(); today(); };
  const copy = el('button', { type: 'button', textContent: 'Copy message', onclick: async () => { try { await navigator.clipboard.writeText(ask(w)); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy blocked'; } setTimeout(() => copy.textContent = 'Copy message', 1800); } });
  return el('article', { className: 'card wkcard' }, el('header', {}, el('span', { textContent: PLACES[w[1]][0], ariaHidden: 'true' }), el('h3', { textContent: w[0] }), s), el('p', { className: 'wktag', textContent: `${PLACES[w[1]][1]} · ${PAID[w[2]]} · age ${w[6]}+` }), el('p', {}, el('b', { textContent: 'You need: ' }), w[3]), el('p', {}, el('b', { textContent: 'First step: ' }), w[4]),
    el('div', { className: 'row' }, el('a', { className: 'btn pri', href: 'https://www.google.com/search?q=' + encodeURIComponent(w[5] + ' jobs near me'), target: '_blank', rel: 'noopener noreferrer', textContent: 'Find openings ↗' }), copy));
}
function draw() {
  const l = WORK.filter((w, i) => (!place || w[1] === place) && (!paid || w[2] === paid) && (!onlySaved || book.saved.includes(i)) && (!q || w.join(' ').toLowerCase().includes(q)));
  $('wkCount').textContent = `${l.length} of ${WORK.length}`; $('wkList').replaceChildren(...l.map(card)); if (!l.length) $('wkList').append(el('p', { textContent: onlySaved ? 'Nothing saved yet. Press ☆ on a card.' : 'Nothing found. Try another word.' }));
  $('wkSaved').setAttribute('aria-pressed', String(onlySaved));
}
function today() { const d = ago(new Date()); $('wkToday').replaceChildren(...[0, 17, 34].map(k => card(WORK[(d * 7 + k) % WORK.length]))); $('wkDate').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
const chips = (id, o, get, set) => { const at = $(id); at.replaceChildren(...[['', 'All'], ...o].map(([k, n]) => { const b = el('button', { type: 'button', textContent: n, onclick: () => { set(k); [...at.children].forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); } }); b.setAttribute('aria-pressed', String(k === get())); return b; })); };

function plan() {
  const r = num('wkRate'), h = Math.min(16, num('wkHours')), d = Math.min(7, num('wkDays')), t = num('wkTravel'), day = r * h - t, week = day * d; book.rate = $('wkRate').value; book.cur = $('wkCur').value; save();
  $('wkOut').replaceChildren(...(r && h ? [['Each day, after travel', money(day)], ['Each week', money(week)], ['Four weeks', money(week * 4)], ['Real pay per hour', money(day / h)]].map(([a, b]) => el('div', { className: 'stat' }, el('b', { textContent: b }), el('span', { textContent: a }))) : [el('p', { textContent: 'Type the hourly pay you were offered. The page works out the rest.' })]));
  $('wkWarn').textContent = r && h && day <= 0 ? 'Travel costs more than the pay. Ask for more, or look closer to home.' : h * d > 20 ? 'More than 20 hours a week is a lot next to studies.' : ''; shifts();
}
const hm = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
function shifts() {
  const tot = book.log.reduce((s, x) => s + x.pay, 0), all = book.log.reduce((s, x) => s + x.b - x.a, 0); $('wkStart').hidden = !!book.on; $('wkEnd').hidden = !book.on; $('wkNow').textContent = book.on ? `Working since ${new Date(book.on).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${hm(Date.now() - book.on)} · ${money((Date.now() - book.on) / 36e5 * (Number(book.rate) || 0))}` : 'Not working now.';
  $('wkTotal').textContent = book.log.length ? `${book.log.length} ${book.log.length === 1 ? 'shift' : 'shifts'}, ${hm(all)}, ${money(tot)}` : 'No shifts yet.'; $('wkCsv').hidden = !book.log.length;
  $('wkLog').replaceChildren(...book.log.slice(-10).reverse().map(x => el('li', {}, el('span', { textContent: `${new Date(x.a).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · ${hm(x.b - x.a)} · ${money(x.pay)}` }), el('button', { type: 'button', textContent: '✕', ariaLabel: 'Delete this shift', onclick: () => { book.log = book.log.filter(y => y !== x); save(); shifts(); } }))));
}
$('wkStart').onclick = () => { if (!Number(book.rate)) { $('wkWarn').textContent = 'Type your hourly pay first.'; $('wkRate').focus(); return; } book.on = Date.now(); if (!save()) $('wkWarn').textContent = 'This browser does not save data in private windows. Keep this page open.'; shifts(); };
$('wkEnd').onclick = () => { const b = Date.now(); book.log.push({ a: book.on, b, pay: Math.round((b - book.on) / 36e5 * (Number(book.rate) || 0) * 100) / 100 }); book.on = 0; save(); shifts(); };
$('wkCsv').onclick = () => { const iso = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' '), a = el('a', { href: URL.createObjectURL(new Blob(['\ufeffStart,End,Hours,Pay\r\n' + book.log.map(x => [iso(x.a), iso(x.b), ((x.b - x.a) / 36e5).toFixed(2), x.pay].join(',')).join('\r\n')], { type: 'text/csv' })), download: 'my-shifts.csv' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
$('wkRate').value = book.rate; $('wkCur').value = book.cur; for (const i of ['wkRate', 'wkHours', 'wkDays', 'wkTravel', 'wkCur']) $(i).addEventListener('input', plan);
$('wkQ').oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); }; $('wkSaved').onclick = () => { onlySaved = !onlySaved; draw(); };
chips('wkPlace', Object.entries(PLACES).map(([k, [i, n]]) => [k, `${i} ${n}`]), () => place, k => place = k); chips('wkPaid', Object.entries(PAID), () => paid, k => paid = k);
today(); draw(); plan(); setInterval(() => { if (book.on) shifts(); }, 20000); let was = new Date().getDate(); setInterval(() => { if (new Date().getDate() !== was) { was = new Date().getDate(); today(); } }, 60000);
