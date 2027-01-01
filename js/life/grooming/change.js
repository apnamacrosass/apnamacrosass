// When it is time again: a pad, a tampon, a cup, sunscreen. Hours are added, nothing else; it is only written into the plan on a press.
import { el } from '../../kit.js';
import { t, w } from '../words.js';
import { time } from '../local.js';
import { clock, key, mins, plus } from '../plan.js';
import { field, input, pick } from '../quick.js';
import { attempt, say } from '../frame.js';
import * as store from '../store.js';

// from, to and at the latest, in minutes (CDC 2024, FDA, New Jersey Department of Health, AAD; the links stand with the guide)
export const WAIT = { pad: [240, 360, 480], tampon: [240, 480, 480], cup: [480, 720, 720], sun: [120, 120, 120] };
const WHAT = { pad: w('Pad'), tampon: w('Tampon'), cup: w('Cup') };
const at = m => m >= 1440 ? t('{time} tomorrow', { time: time(clock(m)) }) : time(clock(m));
export function when(kind, from) { const [a, b, c] = WAIT[kind].map(n => mins(from) + n); return kind === 'sun' ? t('Again at {a}, and earlier after swimming or sweating.', { a: at(a) }) : b === c ? t('Change it between {a} and {b}, not later.', { a: at(a), b: at(b) }) : t('Change it between {a} and {b}, at the latest at {c}.', { a: at(a), b: at(b), c: at(c) }); }
export function change(kinds) {
  const kind = kinds.length > 1 ? pick('kind', WHAT, 'pad') : null, from = input('from', 'time', { value: new Date().toTimeString().slice(0, 5), required: true }), out = el('output.gr-when'), what = () => kind?.value ?? kinds[0], show = () => { out.textContent = from.value ? when(what(), from.value) : ''; plan.disabled = !from.value; };
  const plan = el('button', { type: 'submit' }, t('Put it into my plan'));
  const form = el('form.gr-change', { oninput: show, onsubmit: async e => { e.preventDefault(); const m = mins(from.value) + WAIT[what()][0]; let made; if (await attempt(async () => { made = await store.put('block', { name: what() === 'sun' ? t('Sunscreen again') : t('Time to change'), kind: 'care', date: plus(key(), Math.floor(m / 1440)), from: clock(m), to: clock(m + 10), ring: 0 }); })) say(t('It stands in your plan at {time}.', { time: time(clock(m)) }), () => attempt(() => store.del(made.id))); } },
    el('h3', null, kinds[0] === 'sun' ? t('When do I need it again?') : t('When do I change it?')), kind ? field(t('I use'), kind) : null, field(kinds[0] === 'sun' ? t('Put on at') : t('Fresh since'), from), out, plan);
  show(); return form;
}
