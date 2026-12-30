// The languages of the life system. In the code every text stands in English: t('Save'), t('{n} of {m} done', { n, m }). Another
// language is a file with the English text as key (data/life/words/hi.json). A text without a translation stays English, and
// tools/life/words.mjs lists what is missing.
export const LANGS = { en: 'English', hi: 'हिन्दी' };
let dict = {}, now = 'en';
export const w = text => text; // marks a text that is translated later, for example in a table: { name: w(…) }
export const t = (text, data) => (dict[text] ?? text).replace(/\{(\w+)\}/g, (all, k) => data?.[k] ?? all);
// Long texts of a data file carry their languages with them: { en: 'Rinse …', hi: '…' }
export const both = x => typeof x === 'string' ? x : x?.[now] ?? x?.en ?? '';
export async function language(code) {
  dict = {}; now = 'en'; if (code === 'en' || !LANGS[code]) return 'en';
  try { const r = await fetch(new URL(`../../data/life/words/${code}.json`, import.meta.url)); if (!r.ok) throw new Error(r.status); dict = await r.json(); now = code; return code; } catch { return 'en'; }
}
// Texts that stand in the page itself: <h2 data-t>Your day</h2>. An element with other elements inside keeps them.
export function translate(root) {
  for (const n of root.querySelectorAll('[data-t]')) { n.dataset.t ||= n.textContent.trim(); n.textContent = t(n.dataset.t); }
  for (const n of root.querySelectorAll('[data-ta]')) { n.dataset.ta ||= n.getAttribute('aria-label') ?? n.placeholder; const s = t(n.dataset.ta); if (n.hasAttribute('aria-label')) n.setAttribute('aria-label', s); else n.placeholder = s; }
}
