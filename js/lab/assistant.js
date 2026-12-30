// Learning assistant. 1) Built-in guide: searches the knowledge base and equipment library (always works, offline).
// 2) Claude: when the page runs on claude.ai, the platform "sample" capability answers with Claude.
//    No API key is ever in the page. 3) Self-hosted: set window.APNAMA_CONFIG = { aiEndpoint: '/api/ask' }
//    to call your own backend (see server/ai-proxy.mjs), which keeps the key in an environment variable.
import { KB, EQUIP, byId } from './data.js';
import { equipmentFacts } from '../spoken.js';

const STOP = new Set('a an the is are was how what why does do in of to for and or on with by it its can i my me we you your from into at as be this that which'.split(' '));
const words = t => t.toLowerCase().replace(/[^a-z0-9\u0900-\u097f ]+/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w));

export function localAnswer(q) {
  const qw = words(q);
  if (!qw.length) return null;
  const score = text => { const w = words(text); let s = 0; for (const x of qw) for (const y of w) { if (x === y) s += 2; else if (x.length > 3 && (y.startsWith(x.slice(0, 4)) || x.startsWith(y.slice(0, 4)))) s += 1; } return s; };
  const arts = KB.map(a => ({ a, s: score(a.t + ' ' + a.k) * 2 + score(a.a) * 0.3 })).sort((x, y) => y.s - x.s);
  const eqs = EQUIP.map(e => ({ e, s: score(e.n) * 3 + score(e.p) })).sort((x, y) => y.s - x.s);
  const top = arts[0], topEq = eqs[0];
  if (topEq.s >= 6 && topEq.s > top.s) {
    const e = topEq.e;
    return { title: e.n, text: equipmentFacts(e), rel: [e.id, ...e.r.slice(0, 3)] };
  }
  if (top.s < 2) return null;
  return { title: top.a.t, text: top.a.a, rel: top.a.rel };
}

let samplePromise = null;
export function getClaude() {
  if (!samplePromise) samplePromise = (async () => { try { return window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { return null; } })();
  return samplePromise;
}

const CONTEXT = 'You are the learning assistant of ApNamaCroSasS, an interactive 3D lab showing a renewable-powered AI data center. '
  + 'The model contains: ' + EQUIP.map(e => e.n).join(', ') + '. '
  + 'Answer for a curious learner in plain language, 120 to 220 words, accurate and specific, no markdown headings, short paragraphs. '
  + 'Where useful, name the components from the list so the learner can click them in the 3D model. Figures you give are typical, not for a specific real site.';

export async function claudeAnswer(q, lang, onText, signal) {
  const cfg = window.APNAMA_CONFIG || {};
  const prompt = `${CONTEXT}\n${lang === 'hi' ? 'Answer in simple Hindi (Devanagari script).' : 'Answer in English.'}\n\nQuestion: ${q}`;
  if (cfg.aiEndpoint) {
    const r = await fetch(cfg.aiEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, lang }), signal });
    if (!r.ok) throw new Error('The AI service answered ' + r.status);
    const j = await r.json(); onText(j.text || ''); return j.text || '';
  }
  const sample = await getClaude();
  if (!sample) throw Object.assign(new Error('Claude is not available in this view.'), { code: 'unavailable' });
  const res = await sample(prompt, { onText: ({ text }) => onText(text), signal, cache: false });
  return res.text;
}

export const related = ids => ids.map(id => byId[id]).filter(Boolean);
