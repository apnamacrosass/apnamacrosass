// The switch for the writing: Hinglish or हिन्दी, kanji or kana or romaji. Every copy on the page shows the same choice.
import { el } from '../kit.js';
import { lang } from './data.js';
import { state, set, changed } from './state.js';
const VIEWS = lang === 'en' ? [['roman', 'Hinglish'], ['deva', 'हिन्दी', 'hi']] : [['kanji', '漢字', 'ja', '漢字, kanji with small kana'], ['kana', 'かな', 'ja', 'かな, only kana'], ['romaji', 'Romaji']];
export function viewSwitch(after = () => {}) {
  const all = VIEWS.map(([v, text, code, name]) => el('button', { type: 'button', lang: code, 'aria-label': name, title: name?.replace(/^.*?, ./, x => x.slice(-1).toUpperCase()), 'data-v': v, onclick: () => { set({ view: v }); after(); } }, text));
  const sync = () => all.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === state.view)); changed(sync); sync();
  return el('div.lg-switch', { role: 'group', 'aria-label': lang === 'en' ? 'Hindi in Roman letters or in Devanagari' : 'How Japanese is written' }, ...all);
}
