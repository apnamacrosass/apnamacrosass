// Where the keys lie, measured in key widths, and which finger presses which key.
export const rows = last => ['qwertyuiop', `asdfghjkl${last}`, 'zxcvbnm', ' '];
export const SHIFT = [0, 0.25, 0.75, 0], SPACE = [2.75, 7.75], WIDTH = 10.25;
const BY = ['', 'qaz', 'wsx', 'edc', 'rfvtgb', 'yhnujm', 'ik', 'ol', "p'-"];
export const fingerOf = key => Math.max(0, BY.findIndex(keys => keys.includes(key)));   // 1 to 8 from left to right, 0 the thumbs
export const NAMES = ['Thumb', 'Left little finger', 'Left ring finger', 'Left middle finger', 'Left index finger', 'Right index finger', 'Right middle finger', 'Right ring finger', 'Right little finger'];
export const cap = key => key === ' ' ? 'space bar' : key === '-' ? 'ー' : key.toUpperCase();
// The middle of a key in key widths and rows
export function spot(key, last) {
  if (key === ' ') return [(SPACE[0] + SPACE[1]) / 2, 3.5];
  const all = rows(last), r = all.findIndex(x => x.includes(key));
  return r < 0 ? null : [SHIFT[r] + all[r].indexOf(key) + 0.5, r + 0.5];
}
