// Japanese texts: words, readings, and which letters may be typed for each kana.
const KANJI = '[\\u3400-\\u9fff々〆ヶ]', PIECE = new RegExp(`(${KANJI}+)\\[([^\\]]+)\\]|([^\\[\\]]+?)(?=${KANJI}+\\[|$)`, 'g'), EDGE = '。、？！「」『』（）…・～?!.,()"';
export const bare = text => text.replaceAll('*', '');
export const plain = text => text.replace(/\[[^\]]*\]|[* ]/g, '');
export const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

// "*学校[がっこう] で*。" → words with the parts [kanji, reading] or [kana]; key: belongs to the marked part
export function words(text) {
  let on = false;
  return text.split(' ').filter(Boolean).map(raw => {
    const stars = raw.split('*').length - 1, key = on || stars > 0; if (stars % 2) on = !on;
    const t = bare(raw); let a = 0, b = t.length; while (a < b && EDGE.includes(t[a])) a++; while (b > a && EDGE.includes(t[b - 1])) b--;
    const parts = [...t.slice(a, b).matchAll(PIECE)].map(m => m[1] ? [m[1], m[2]] : [m[3]]);
    return { pre: t.slice(0, a), post: t.slice(b), key, parts, kana: parts.map(p => p[1] ?? p[0]).join('') };
  });
}

// What is typed as one beat: っ goes with the next letter, ゃ with the one before. Returns [from, to] for each beat.
export function beats(kana) {
  const h = hira(kana), out = []; let i = 0;
  while (i < h.length) { let j = i + 1; while (h[j - 1] === 'っ' && j < h.length) j++; while (j < h.length && 'ゃゅょぁぃぅぇぉ'.includes(h[j])) j++; out.push([i, j]); i = j; }
  return out;
}

const ALSO = { shi: 'si ci', chi: 'ti', tsu: 'tu', fu: 'hu', ji: 'zi', sha: 'sya', shu: 'syu', sho: 'syo', cha: 'tya cya', chu: 'tyu cyu', cho: 'tyo cyo', ja: 'zya jya', ju: 'zyu jyu', jo: 'zyo jyo', she: 'sye', je: 'zye jye', che: 'tye', wi: 'whi', we: 'whe' };
const BY_KANA = { ぢ: 'di', づ: 'du', を: 'wo', は: 'ha', へ: 'he', てぃ: 'thi', でぃ: 'dhi' };
// All spellings that count for one beat; the first is the one on the page
export function ways(romaji, kana) {
  if (romaji === 'nn') return ['nn', "n'"];
  const h = hira(kana);
  if (h.length > 1 && h[0] === 'っ') return ways(romaji.slice(1), kana.slice(1)).flatMap(w => w[0] === 'c' && w[1] === 'h' ? ['t' + w, 'c' + w] : [w[0] + w]);
  return [...new Set([romaji.toLowerCase(), ...(ALSO[romaji]?.split(' ') ?? []), ...(BY_KANA[h] ? [BY_KANA[h]] : [])])];
}
