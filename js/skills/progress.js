// What the visitor did, saved on this device only. For each skill: done { lesson: best quiz result }, steps { lesson: [ticked steps] },
// tasks { lesson: 1 }, can [interview questions that work], notes { question: own answer }, day of the last change.
import { store } from '../kit.js';
const KEY = 'apnama-skills', all = store.get(KEY, { last: null, skills: {} }), hear = [];
const empty = () => ({ done: {}, steps: {}, tasks: {}, can: [], notes: {} });
const save = id => { store.set(KEY, all); hear.forEach(f => f(id)); };
export const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export const of = id => all.skills[id] ?? empty();
export function change(id, how) { const s = all.skills[id] ??= empty(); how(s); s.day = today(); save(id); }
export const done = id => Object.keys(of(id).done).length;
export const started = () => Object.keys(all.skills);
export const next = (id, many = 10) => { for (let n = 1; n <= many; n++) if (of(id).done[n] === undefined) return n; return 1; };
export const last = () => all.last;
export function stay(id, n) { all.last = [id, n]; save(id); }
export function forget() { all.last = null; all.skills = {}; save(null); }
export const onChange = f => hear.push(f);
