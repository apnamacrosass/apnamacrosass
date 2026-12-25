// Makes the eight questions of a lesson. Wrong answers are sentences with a clearly different meaning, or forms that do not fit.
import { words, bare } from './kana.js';

const SMALL = new Set("the a an is are am was were be do does did i you he she it we they me my your his her our their to in on at of and not i'm it's don't please".split(' '));
const sense = text => new Set(text.toLowerCase().replace(/[^a-z' ]/g, '').split(' ').filter(w => w && !SMALL.has(w)));
const alike = (a, b) => { const x = sense(a), y = sense(b); let same = 0; for (const w of x) same += y.has(w); return same / Math.max(1, Math.min(x.size, y.size)); };

export function makeQuiz(lang, lesson, hears, rnd = Math.random) {
  const mix = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const choice = (kind, row, right, wrong, more) => { const options = mix([right, ...wrong]); return { kind, row, options, right: options.indexOf(right), ...more }; };
  if (lesson.k) return kana(lesson, hears, mix, choice);

  const rows = lesson.s, en = r => lang === 'en' ? r[0] : r[3], all = mix(rows.keys()), used = new Set();
  // three other sentences, the ones that share the fewest words first
  const others = i => mix(all.filter(k => k !== i && en(rows[k]) !== en(rows[i]))).sort((a, b) => alike(en(rows[a]), en(rows[i])) - alike(en(rows[b]), en(rows[i]))).slice(0, 3);
  const take = (list, at, n) => mix(list).filter(x => !used.has(at(x)) && used.size < 8).slice(0, n).map(x => { used.add(at(x)); return x; });
  const gap = take(lesson.g ?? [], x => x[0], 2).map(([i, ...wrong]) => lang === 'en'
    ? choice('gap', i, rows[i][0].split('*')[1], wrong)
    : choice('gap', i, [rows[i][0].split('*')[1], keyRomaji(rows[i])], wrong));
  const order = take(lesson.o ?? [], x => lang === 'en' ? x : x[0], 2).map(x => lang === 'en' ? { kind: 'order', row: x, ...englishTiles(rows[x]) } : { kind: 'order', row: x[0], ...japaneseTiles(rows[x[0]], x[1]) });
  for (const o of order) o.shown = apart(o, mix);
  const rest = all.filter(i => !used.has(i)), kinds = hears ? ['hear', 'mean'] : ['say', 'mean'];
  const plain = rest.map((i, k) => choice(kinds[k % 2], i, i, others(i)));
  // one of each kind in turn, so that two alike never follow each other for long
  const piles = [plain.filter(q => q.kind === 'mean'), gap, plain.filter(q => q.kind !== 'mean'), order], out = [];
  while (piles.some(p => p.length)) for (const p of piles) if (p.length) out.push(p.shift());
  return out;
}

const keyRomaji = row => { const latin = row[1].split(' '); return words(row[0]).map((w, i) => w.key ? latin[i] : '').filter(Boolean).join(' ').replace(/[.,?]+$/, '').toLowerCase(); };
// Never shows the words in a right order. Comparing the tiles is not enough: "What do you do" has "do" twice.
const apart = (o, mix) => { let t = mix(o.tiles); for (let k = 0; k < 30 && o.fits(t); k++) t = mix(o.tiles); return o.fits(t) ? [...o.tiles].reverse() : t; };

// The full stop stays outside, and the first word loses its capital letter unless it is a name or "I"
export function englishTiles(row) {
  const list = bare(row[0]).split(' '), end = list.at(-1).match(/[.?!]$/)?.[0] ?? ''; list[list.length - 1] = list.at(-1).slice(0, end ? -1 : undefined);
  const name = new RegExp(`(^|[^A-Za-z])${list[0].replace(/[^\w']/g, '')}(?![A-Za-z])`).test(row[2]) && list[0].length > 1;
  if (!/^I\b/.test(list[0]) && !name) list[0] = list[0].toLowerCase();
  const tiles = list.map((text, id) => ({ id, text }));
  return { tiles, end, fits: made => made.map(t => t.text).join(' ') === list.join(' ') };
}

// In Japanese the parts with a particle may change places as long as the verb stays at the end. groups: [number of words, may move]
export function japaneseTiles(row, groups) {
  const list = words(row[0]), latin = row[1].split(' '), end = list.at(-1).post, tiles = list.map((w, id) => ({ id, word: w, latin: latin[id].replace(/[.?]$/, ''), text: w.pre + w.kana }));
  if (tiles[0].latin !== 'I') tiles[0].latin = /^[A-ZĀĪŪĒŌ]/.test(tiles[0].latin) && !row[1].slice(1).includes(tiles[0].latin) ? tiles[0].latin[0].toLowerCase() + tiles[0].latin.slice(1) : tiles[0].latin;
  const parts = []; let at = 0; for (const [size, free] of groups) { parts.push({ text: tiles.slice(at, at + size).map(t => t.text).join(' '), free }); at += size; }
  const right = new Set(), go = (left, made) => { if (!left.length) { let k = 0; right.add(parts.map(p => p.free ? made[k++].text : p.text).join(' ')); return; } left.forEach((p, i) => go([...left.slice(0, i), ...left.slice(i + 1)], [...made, p])); };
  go(parts.filter(p => p.free), []);
  return { tiles, end, count: right.size, fits: made => right.has(made.map(t => t.text).join(' ')) };
}

// Lessons with a table of characters ask for sounds and characters
function kana(lesson, hears, mix, choice) {
  const seen = new Set(), chars = mix(lesson.k.flat().filter(([, sound]) => sound && sound !== '-')).filter(([, s]) => !seen.has(s) && seen.add(s));
  const list = [...chars, ...chars], three = c => mix(chars.filter(x => x[1] !== c[1])).slice(0, 3), rows = mix(lesson.s.keys()), words3 = i => mix(rows.filter(k => k !== i && lesson.s[k][1] !== lesson.s[i][1])).slice(0, 3);
  const at = k => list[k % list.length], q = [];
  for (let k = 0; k < 2; k++) q.push(choice('sound', null, at(k * 3), three(at(k * 3)), { char: at(k * 3) }), choice(hears ? 'hearchar' : 'char', null, at(k * 3 + 1), three(at(k * 3 + 1)), { char: at(k * 3 + 1) }), choice('read', rows[k], rows[k], words3(rows[k])), choice('char', null, at(k * 3 + 2), three(at(k * 3 + 2)), { char: at(k * 3 + 2) }));
  return q;
}
