// Makes text comparable for the search. The pages, the tool in engineering/tools and the tests use this same file.

const LETTERS = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', þ: 'th', ł: 'l', ı: 'i' };
const bare = word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, '');

/** Small letters, no accents, single spaces: "Nünchritz  FAB" becomes "nunchritz fab". */
export const plain = text => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[ßæœøđðþłı]/g, letter => LETTERS[letter]).replace(/\s+/g, ' ').trim();

/** The single words of a text without the signs around them: "(EUV), 13.5 nm" becomes ["euv", "13.5", "nm"]. */
export const words = text => plain(text).split(' ').map(bare).filter(Boolean);

/** Numbers with a short unit, written in one word: "a 300 mm wafer" gives ["300mm"], so both ways of typing it work. */
export const units = text => [...plain(text).matchAll(/(\d[\d.,]*) ([a-zμ°]{1,3})(?![\p{L}\p{N}])/gu)].map(m => m[1] + m[2]);

/** One text to search in, made of all the parts. */
export const searchText = parts => { const text = plain(parts.flat(Infinity).join(' ')); return [text, ...units(text)].join(' '); };

/** True when every word of the search is somewhere in the text. */
export const matches = (text, search) => search.every(word => text.includes(word));
