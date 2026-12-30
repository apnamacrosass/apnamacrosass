// Settings and progress. They stay on this device.
import { store } from '../kit.js';
import { lang } from './data.js';
const KEY = `apnama-lang-${lang}`, NEW = { view: lang === 'en' ? 'roman' : 'kanji', read: true, hands: true, hide: false, speed: 1, auto: true, last: 1, quiz: {}, typed: {}, seen: {} };
export const state = { ...NEW, ...store.get(KEY, {}) };
const listeners = [];
export const changed = fn => listeners.push(fn);
export function set(values) { Object.assign(state, values); store.set(KEY, state); for (const fn of listeners) fn(values); }
export const PASS = 6;                                                                        // right answers of 8 that finish a lesson
export const done = n => (state.quiz[n] ?? 0) >= PASS;
export const doneCount = (from, to) => { let k = 0; for (let n = from; n < to; n++) k += done(n); return k; };
export const forget = () => set({ last: 1, quiz: {}, typed: {}, seen: {} });
