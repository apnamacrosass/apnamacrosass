// What the small AI is told, and what it may say. It is small, so it makes up numbers and addresses. Its words are checked
// sentence by sentence, and a sentence that fails is never shown.
import { split, isStop, one } from './words.js';

const SMALL = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20, thirty: 30, fifty: 50, hundred: 100, thousand: 1000, million: 1e6, billion: 1e9 };
const num = s => s.replace(/,/g, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/^0+(?=\d)/, '');
const numbers = s => new Set([...(s.match(/\d+(?:[.,]\d+)*/g) ?? []).map(num), ...(s.toLowerCase().match(/[a-z]+/g) ?? []).filter(w => SMALL[w] > 1).map(w => String(SMALL[w]))]);
const ADDRESS = /https?:|www\.|[\w.+-]+@[\w-]+\.\w+|\b[\w-]+\.(?:com|org|net|in|io|gov|edu|co|app|dev)\b/i;
const FOREIGN = /[\u0400-\u04ff\u0600-\u06ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const PROMISE = /guarantee|[$₹€£]\s?\d|\b(?:rupees|dollars|lakhs?|crores?)\b/i;
const MEDICINE = /\b\d+ ?mg\b|\b(?:dose|dosage|tablets?|medicine|prescri\w+)\b/i;
const ACTION = /\b(?:I|we)(?:'ll| will|'ve| have| can| am going to|'m going to) (?:now )?(?:sent|send|saved?|book(?:ed)?|order(?:ed)?|call(?:ed)?|email(?:ed)?|contact(?:ed)?|install(?:ed)?|delete[d]?|open(?:ed)?|report(?:ed)?|create[d]? (?:your|an) account)\b/i;

export const TELL = {
  notes: 'You are the assistant of a learning website. Answer the question in simple English, in 1 to 3 short sentences, using only the notes. Do not add numbers, links or facts that are not in the notes. If the notes do not answer the question, say: "I do not know that."',
  free: 'You are a small, friendly assistant on a learning website. Answer in simple English, in at most 5 short sentences. If you are not sure, say so. Do not give medical, legal or money advice.',
};
// job: { q, notes: [text], past: [[question, answer]] }
export function messages(job) {
  const own = job.notes.length > 0, m = [{ role: 'system', content: own ? TELL.notes : TELL.free }];
  if (!own) for (const [q, a] of job.past ?? []) m.push({ role: 'user', content: q }, { role: 'assistant', content: a });
  m.push({ role: 'user', content: own ? `Notes:\n${job.notes.map((n, i) => `[${i + 1}] ${n}`).join('\n')}\n\nQuestion: ${job.q}` : job.q });
  return m;
}
// how much of a sentence is made of words that the notes or the question have too, 0 to 1
const stems = s => split(s).filter(w => w.length > 2 && !/\d/.test(w) && !isStop(w)).map(one);
export function share(s, base) { const l = [...new Set(stems(s))]; return l.length ? l.filter(w => base.has(w)).length / l.length : 1; }
// "the highest", "the only", "or higher", "never": the small AI likes to add these. In an answer from our pages they must stand there too
const CLAIM = /\b(?:most|least|only|first|last|best|worst|never|always|(?:high|low|bigg|small|larg|fast|slow|hott|cold|heavi|light|strong|weak|cheap|great|few)er|(?!(?:w|t|r|n|qu|gu|ch|for|requ|inter|harv|sugg|inv|cont|prot|arr|dig|mod|hon|manif)est\b)[a-z]{2,}est)\b/gi;
const LIST = /^\s*(?:\d{1,2}[.)]|[-*•])\s|:\s*$|\bnotes?\b/; // steps with a hole in them are worse than none; the reader sees no notes
const PHONE = /\d[\d ()-]{6,}\d|\b(?:call|dial|phone)\b[^.]{0,20}\d/i;
// may this sentence be shown? own: the answer must come from the notes, so every number must be there too
export function allowed(s, { known, text, own, base, asked, notes }) {
  if (!/[a-z\u0900-\u097f]/i.test(s) || FOREIGN.test(s)) return false;
  for (const r of [ADDRESS, PROMISE, MEDICINE, PHONE]) { const m = s.match(r); if (m && !text.includes(m[0].toLowerCase())) return false; }
  if (ACTION.test(s)) return false;
  if (own && (share(s, base) < NEAR || LIST.test(s) || (s.match(CLAIM) ?? []).some(w => !text.includes(w.toLowerCase()) && !base.has(one(w.toLowerCase()))))) return false;
  // the words that are not in the question must not all be the AI's own: "The Moon is made of rock and metal"
  if (own && !/\d/.test(s)) { const fresh = stems(s).filter(w => !asked.has(w)); if (fresh.length && !fresh.some(w => notes.has(w))) return false; }
  for (const n of numbers(s.replace(/^\s*(?:\d{1,2}[.)]|\[\d\])\s*/, ''))) if (!known.has(n) && (own || n.length > 6)) return false;
  return true;
}
const NEAR = .34; // a sentence with less from our pages than this is the AI's own idea
const END = /(?<!(?:^|\s)\d{1,2})[.!?][)"'”’\]]*\s+|\n+/; // "1. " starts a point of a list, it does not end a sentence
// feed it the words as they come; it hands back the sentences that may be shown
export function makeGuard(job) {
  const text = [...job.notes, job.q].join('\n').toLowerCase(), rule = { known: numbers(text), text, own: job.notes.length > 0, base: new Set(stems(text)), asked: new Set(stems(job.q)), notes: new Set(stems(job.notes.join('\n'))) }, seen = new Set(), max = rule.own ? 3 : 8;
  let buf = '', kept = 0, dropped = 0, again = 0;
  const judge = s => {
    const key = s.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim(); if (!key) return '';
    if (seen.has(key)) { again++; return ''; } seen.add(key);
    if (kept >= max || !allowed(s, rule)) { dropped++; return ''; } kept++;
    return s.replace(/\*\*|__|^#+ |`/gm, '').replace(/\[\d\]/g, '').replace(/^(?:answer|a):\s*/i, '');
  };
  return {
    push(t) { buf += t; let out = ''; for (let m; (m = END.exec(buf)); buf = buf.slice(m.index + m[0].length)) out += judge(buf.slice(0, m.index + m[0].length)); return out; },
    // whole: the AI finished by itself; otherwise the last piece is half a sentence and is left out
    end(whole) { const s = buf; buf = ''; return whole || /[.!?][)"'”’\]]*\s*$/.test(s) || (!kept && s.trim().split(/\s+/).length > 5) ? judge(s) : ''; },
    get full() { return kept >= max || again > 1 || dropped > 5; }, get kept() { return kept; }, get dropped() { return dropped; },
  };
}
