// Loads the lesson texts: a small list of all lessons first, the sentences of a unit when they are needed.
export const lang = document.body.dataset.lang;   // 'en' or 'ja'
export let index;
const units = {};
const get = async name => { const r = await fetch(`data/lang/${name}.json`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json(); };

export const start = async () => (index = await get(lang));
export const count = () => index.count;
export function place(n) { let u = 0, i = n - 1; while (i >= index.units[u].l.length) i -= index.units[u++].l.length; return { u, i }; }
export const first = u => index.units.slice(0, u).reduce((sum, x) => sum + x.l.length, 1);   // number of the first lesson of a unit
export const title = n => { const { u, i } = place(n); return index.units[u].l[i]; };         // [English, Hindi or Japanese, in Roman letters]
export const unit = u => units[u] ??= index.units[u].s ? Promise.resolve(index.units[u].s) : get(`${lang}-${u + 1}`).catch(e => { delete units[u]; throw e; });
export const lesson = async n => { const { u, i } = place(n); return (await unit(u))[i]; };
