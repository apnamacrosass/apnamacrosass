// The engineering library (semiconductors.html, humanoids.html) has a search list of its own. It is asked only when the
// rest of the website has no good answer, so it never changes an answer that worked before. Loaded on first use.
import { makeHelper } from './find.js';
let ready = null;
const load = () => (ready ??= fetch(new URL('engineering-index.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(list => makeHelper(list, undefined, false)).catch(e => { ready = null; throw e; }));

export async function orLibrary(a, q, loadSos) {
  if (a.care || (a.kind !== 'maybe' && a.kind !== 'none')) return a;
  try {
    const lib = await load(); lib.reset(); const b = await lib.ask(q, loadSos), top = lib.find(q)[0]; if (!top || b.care) return a;
    const sure = b.kind === 'page' && b.sure && top.tc > 0, close = a.kind === 'none' && (b.kind === 'maybe' || b.kind === 'page') && top.cover > .99;
    return sure || close ? b : a;
  } catch { return a; } // no internet: the first answer still stands
}
