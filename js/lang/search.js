// Finds sentences. Spelling is treated kindly: kaam and kam, gakkō and gakkou are the same here.
import { $, el } from '../kit.js';
import { lang, index, unit, first, title } from './data.js';
import { sentence, meaning } from './text.js';
import { changed } from './state.js';
import { listenButton } from './voice.js';
import { rowPiece } from '../film/data.js';
import { bare, plain, words, hira } from './kana.js';
const MOST = 40;
const base = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u093c]/g, '').replace(/[^\p{L}\p{M}\d' ]/gu, ' ').replace(/\s+/g, ' ').trim();
const fold = lang === 'en' ? s => base(s).replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/w/g, 'v').replace(/chh/g, 'ch').replace(/ph/g, 'f') : s => base(s).replace(/ou|oo/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ee/g, 'e');

export function makeSearch() {
  const input = $('#find'), out = $('#found'), info = $('#findinfo'); let all = null, timer = 0;
  const load = async () => all ??= (await Promise.all(index.units.map((_, u) => unit(u)))).flatMap((lessons, u) => lessons.flatMap((l, i) => l.s.map((row, r) => {
    const n = first(u) + i, t = title(n);
    return { n, row, r, hay: (lang === 'en' ? [fold(bare(row[0])), fold(row[1]), fold(row[2]), fold(t[0])] : [plain(row[0]), hira(words(row[0]).map(w => w.kana).join('')), fold(row[1]), fold(row[1]).replaceAll(' ', ''), fold(row[3]), fold(t[0])]).join('\n') };
  })));
  async function find() {
    const q = input.value.trim(); if (!q) { out.replaceChildren(); info.textContent = ''; return; }
    try { await load(); } catch { info.textContent = 'The sentences could not be loaded. Check your connection and try again.'; return; }
    if (q !== input.value.trim()) return;
    const parts = /[\u3040-\u30ff\u3400-\u9fff]/.test(q) ? [q.replace(/\s/g, ''), hira(q.replace(/\s/g, ''))] : null, terms = parts ? [] : fold(q).split(' ').filter(Boolean);
    const hits = all.filter(x => parts ? parts.some(p => x.hay.includes(p)) : terms.length && terms.every(t => x.hay.includes(t)));
    if (!parts) hits.sort((a, b) => b.hay.includes(terms.join(' ')) - a.hay.includes(terms.join(' ')));
    info.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'sentence' : 'sentences'} found${hits.length > MOST ? `. The first ${MOST} are shown.` : '.'}` : 'Nothing found. Try one short word.';
    out.replaceChildren(...hits.slice(0, MOST).map(({ n, row, r }) => el('li', null, el('div', null, el('p.lg-line1', null, sentence(row)), el('p.lg-mean', null, meaning(row)), el('a', { href: `#lesson-${n}` }, `Lesson ${n}: ${title(n)[0]}`)), listenButton(() => rowPiece(n, r), 'Listen'))));
  }
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(find, 140); }); input.addEventListener('focus', () => load().catch(() => {}), { once: true });
  for (const b of document.querySelectorAll('[data-find]')) b.addEventListener('click', () => { input.value = b.dataset.find; find(); });
  changed(v => 'view' in v && find());
}
