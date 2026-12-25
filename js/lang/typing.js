// The typing itself, without any drawing: which letter is wanted, and what counts as right.
import { words, bare, beats, ways } from './kana.js';

// English: one cell for each letter and space. Digits and punctuation fill themselves in.
export function englishCells(text) {
  const cells = [], list = bare(text).split(' ');
  list.forEach((w, word) => {
    for (const ch of w) cells.push(/[a-z'éè]/i.test(ch) ? { show: ch, ways: [ch.toLowerCase().normalize('NFD')[0]], word } : { show: ch, auto: true, word });
    if (word < list.length - 1) cells.push({ show: ' ', ways: [' '], auto: !/[a-z]/i.test(w), word });
  });
  return cells;
}

// Japanese: one cell for each beat; from and to say which kana of the word it fills
export function japaneseCells(text, keys) {
  const typed = keys.split(' ');
  return words(text).filter(w => w.kana).flatMap((w, word) => { const r = typed[word].split('.'); return beats(w.kana).map(([from, to], i) => ({ show: w.kana.slice(from, to), from, to, word, auto: !/^[a-z'-]+$/i.test(r[i]), ways: ways(r[i], w.kana.slice(from, to)) })); });
}

export function machine(cells) {
  const spaces = cells.some(c => c.ways?.[0] === ' ');
  let at = 0, part = '', free = '', lone = false;             // free: what filled itself in just now; typing it as well is no mistake
  const skip = () => { while (cells[at]?.auto) { free += cells[at].show; cells[at++].full = true; } };
  skip();
  return {
    cells,
    get at() { return at; }, get part() { return part; }, get done() { return at >= cells.length; },
    next() { const w = cells[at]?.ways.find(x => x.startsWith(part)); return w ? w[part.length] : ''; },
    press(key) {
      const cell = cells[at], k = key === '’' || key === '`' ? "'" : key.toLowerCase();
      if (!cell) return 'free';
      const fits = cell.ways.filter(w => w.startsWith(part + k));
      if (fits.length) {
        part += k;
        if (fits.includes(part)) { cell.typed = part; cell.full = true; lone = part === 'n' && !spaces; free = cell.show === ' ' ? ' ' : ''; part = ''; at++; skip(); }
        return 'right';
      }
      if (lone && (k === 'n' || k === "'")) { lone = false; return 'free'; }   // ん may be typed n or nn
      return free.includes(k) || (k === ' ' && !spaces) ? 'free' : 'wrong';
    },
  };
}
