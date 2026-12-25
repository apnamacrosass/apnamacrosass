// Shows the sentences: *…* marks what the lesson teaches, 漢字[かんじ] carries its reading, { } is English inside a Hindi explanation.
import { el } from '../kit.js';
import { lang } from './data.js';
import { state } from './state.js';
import { words, bare, plain } from './kana.js';

const mark = (...kids) => el('mark.lg-key', null, ...kids);
const spaced = nodes => nodes.flatMap((n, i) => i ? [' ', n] : [n]);
export function english(text) { const [a, b, c] = text.split('*'); return el('span', { lang: 'en' }, ...(b === undefined ? [text] : [a, mark(b), c])); }
const ruby = parts => parts.map(([base, read]) => read ? el('ruby', null, base, el('rt', null, read)) : base);
export function japanese(text, romaji, view = state.view) {
  const list = words(text), latin = romaji?.split(' ');
  if (view === 'romaji' && latin?.length === list.length) return el('span', { lang: 'ja-Latn' }, ...spaced(list.map((w, i) => w.key ? mark(latin[i]) : latin[i])));
  return el('span.lg-ja', { lang: 'ja' }, ...spaced(list.map(w => { const core = view === 'kanji' ? ruby(w.parts) : [w.kana]; return el('span.lg-w', null, w.pre, ...(w.key ? [mark(...core)] : core), w.post); })));
}

// One row of a lesson: what is learned, what it means, and the same for the voice
export const sentence = row => lang === 'en' ? english(row[0]) : japanese(row[0], row[1]);
export const hindi = (deva, roman) => el('span', { lang: state.view === 'roman' ? 'hi-Latn' : 'hi' }, state.view === 'roman' ? roman : deva);
export const meaning = row => lang === 'en' ? hindi(row[1], row[2]) : el('span', { lang: 'en' }, row[3]);
export const voice = row => lang === 'en' ? bare(row[0]) : row[4] ?? plain(row[0]);
export const meaningVoice = row => lang === 'en' ? row[1] : row[3];
export const secondTitle = t => lang === 'en' ? hindi(t[1], t[2]) : japanese(t[1], t[2]);

export function note(n) {
  if (lang === 'en') return el('p', { lang: state.view === 'roman' ? 'hi-Latn' : 'hi' }, ...n[state.view === 'roman' ? 1 : 0].split(/(\{[^}]*\})/).map(p => p[0] === '{' ? el('b.lg-en', { lang: 'en' }, p.slice(1, -1)) : p));
  return el('p', { lang: 'en' }, ...n.split(/([\u3040-\u30ff\u3400-\u9fff々ー]+(?:\[[^\]]*\][\u3040-\u30ff]*)*)/).map((p, i) => i % 2 ? el('b.lg-ja', { lang: 'ja' }, ...(p.includes('[') ? ruby(words(p)[0].parts) : [p])) : p));
}
