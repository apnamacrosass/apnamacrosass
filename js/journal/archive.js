// The tray: every filed sheet as a line that can be opened, stamped again or thrown into the basket. Search looks into the text too.
import { el } from '../kit.js';
export const STAMPS = { secret: 'Secret', kept: 'Kept', answered: 'Answered' }, MOODS = ['', 'calm', 'happy', 'grateful', 'hopeful', 'tired', 'worried', 'sad', 'angry'];
export const day = (t, more) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', ...more });
export const first = s => (s.title || s.text.trim().split('\n')[0] || 'Empty sheet').replace(/\u0336/g, '').slice(0, 90);
const plain = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

export function archive(list, { search, pick, count }, { onOpen, onStamp, onThrow, onBack, onBurn }) {
  let sheets = [], where = 'filed';
  function draw() {
    const q = plain(search.value.trim()), stamp = pick.value, basket = stamp === 'basket', all = sheets.filter(s => s.state === (basket ? 'basket' : 'filed')), shown = all.filter(s => (basket || !stamp || s.stamp === stamp) && (!q || plain(`${s.title} ${s.text} ${s.mood} ${day(s.made)} ${s.no}`).includes(q))).sort((a, b) => b.no - a.no); where = basket ? 'basket' : 'filed';
    count.textContent = !all.length ? (basket ? 'The basket is empty.' : 'No sheet is filed yet. Write one, then press "File it".') : shown.length === all.length ? `${all.length} ${all.length === 1 ? 'sheet' : 'sheets'}` : `${shown.length} of ${all.length} sheets`;
    list.replaceChildren(...shown.map(s => el('li', { 'data-id': s.id }, el('button.ar-open', { type: 'button', onclick: () => (basket ? onBack(s) : onOpen(s)) }, el('b', null, first(s)), el('span', null, `Sheet ${s.no}, ${day(s.made)}${s.mood ? `, ${s.mood}` : ''}`), basket ? el('small', null, 'Press to put it back into the tray') : null),
      basket ? el('button.ar-side', { type: 'button', onclick: () => onBurn(s) }, 'Destroy') : [el('label.ar-stamp', null, el('span.vh', null, `Stamp of sheet ${s.no}`), el('select', { onchange: e => onStamp(s, e.target.value) }, el('option', { value: '' }, 'No stamp'), ...Object.entries(STAMPS).map(([k, n]) => el('option', { value: k, selected: s.stamp === k }, n)))), el('button.ar-side', { type: 'button', 'aria-label': `Throw away sheet ${s.no}`, onclick: () => onThrow(s) }, 'Throw away')])));
  }
  search.addEventListener('input', draw); pick.addEventListener('change', draw);
  return { set(all) { sheets = all; draw(); }, draw, get basket() { return where === 'basket'; } };
}
export const asText = s => `${[`Sheet ${s.no}`, new Date(s.made).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' }), s.title && `About: ${s.title}`, s.mood && `Mood: ${s.mood}`, s.stamp && `Stamp: ${STAMPS[s.stamp]}`].filter(Boolean).join('\n')}\n\n${s.text.trim()}\n`;
