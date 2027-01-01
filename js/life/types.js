// The data model of the life system. Everything that is saved or imported goes through check(): fields that are not described
// here are dropped, and a wrong value is refused with a sentence that the page can show and translate.
import { amount } from './amount.js';
export const VERSION = 1;
export class Wrong extends Error { constructor(field, why, data) { super(why); Object.assign(this, { field, why, data }); } }
const fail = (at, why, data) => { throw new Wrong(at, why, data); };
const none = v => v === undefined || v === null || v === '';

const text = (most, need) => (v, at) => {
  const s = none(v) ? '' : String(v).normalize('NFC').replace(/[^\P{Cc}\n]/gu, ' ').trim();
  if (!s) return need ? fail(at, 'Please write something here.') : undefined;
  return [...s].length > most ? fail(at, 'Please use at most {n} letters.', { n: most }) : s;
};
// "1,299" is one thousand in one country and one and a bit in another: the frame of the page tells which mark the country uses
let group = () => ','; export const reads = f => { group = f; };
const number = (low, high, need) => (v, at) => {
  if (none(v)) return need ? fail(at, 'Please write a number.') : undefined;
  const n = typeof v === 'number' ? v : Number(amount(v, group()));
  return Number.isFinite(n) && n >= low && n <= high ? n : fail(at, 'Please write a number from {a} to {b}.', { a: low, b: high });
};
const whole = (low, high, need) => (v, at) => { const n = number(low, high, need)(v, at); return n === undefined || Number.isInteger(n) ? n : fail(at, 'Please write a whole number.'); };
const like = (form, why, need) => (v, at) => none(v) ? (need ? fail(at, why) : undefined) : typeof v === 'string' && form.test(v) ? v : fail(at, why);
const one = (...list) => (v, at) => none(v) ? undefined : list.includes(v) ? v : fail(at, 'Please choose one of the given answers.');
const yes = v => none(v) ? undefined : Boolean(v);
const real = v => new Date(`${v}T12:00:00Z`).toISOString().startsWith(v);
const date = need => (v, at) => { const d = like(/^(19|20|21)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Please choose a day.', need)(v, at); return d === undefined || real(d) ? d : fail(at, 'This day does not exist.'); };
const time = need => like(/^([01]\d|2[0-3]):[0-5]\d$/, 'Please choose a time.', need);
const many = (of, most) => (v, at) => none(v) ? undefined : !Array.isArray(v) ? fail(at, 'This entry is damaged.') : v.length > most ? fail(at, 'This list is too long.') : v.map((x, i) => of(x, `${at}.${i}`)).filter(x => x !== undefined);
const thing = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const table = (of, most) => (v, at) => {
  if (none(v)) return undefined; if (!thing(v) || Object.keys(v).length > most) fail(at, 'This entry is damaged.');
  return Object.fromEntries(Object.entries(v).filter(([k]) => /^[a-z][\w:.-]{0,59}$/i.test(k)).map(([k, x]) => [k, of(x, `${at}.${k}`)]).filter(([, x]) => x !== undefined));
};
const shape = fields => (v, at) => {
  if (!thing(v)) fail(at, 'This entry is damaged.'); const out = {};
  for (const [k, of] of Object.entries(fields)) { const x = of(v[k], at ? `${at}.${k}` : k); if (x !== undefined) out[k] = x; }
  return out;
};

// The words that the modules share. The names that people see stand in the pages.
export const KINDS = ['sleep', 'work', 'school', 'study', 'care', 'food', 'move', 'people', 'way', 'rest'];
export const AREAS = ['care', 'skin', 'hair', 'groom', 'clothes', 'food', 'rest', 'mind', 'move', 'home', 'learn', 'money', 'own'];
export const CATS = ['rent', 'power', 'food', 'transport', 'hygiene', 'skin', 'clothes', 'shoes', 'learning', 'net', 'health', 'sport', 'fun', 'emergency', 'savings', 'other'];
export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack', 'before', 'after'];
export const OCCASIONS = ['student', 'college', 'work', 'formal', 'smart', 'casual', 'travel', 'sport', 'home', 'season'];
const cur = like(/^[A-Z]{3}$/, 'Please choose a currency.'), land = like(/^[A-Z]{2}$/, 'Please choose a country.'), money = need => number(0, 1e12, need);
const portion = shape({ id: text(40, true), g: number(0, 5000, true) });

const TYPES = {
  // the visitor's own settings; body, born and now are asked only where reference values need them
  me: { country: land, cur, lang: like(/^[a-z]{2,3}$/, 'Please choose a language.'), units: one('metric', 'imperial'), age: one('child', 'teen', 'adult', 'older'), people: whole(1, 30), born: whole(1900, 2100), body: one('female', 'male'), now: one('pregnant', 'breastfeeding'), guide: one('icmr', 'nasem', 'efsa', 'who'),
    height: number(40, 250), weight: number(2, 400), active: one('low', 'some', 'much', 'very'), diet: one('all', 'egg', 'veg', 'vegan'), avoid: many(text(30), 30), wearing: one('women', 'men', 'any'), dress: many(text(24), 12), skin: text(20), hair: text(20),
    place: v => none(v) ? undefined : shape({ name: text(80, true), lat: number(-90, 90, true), lon: number(-180, 180, true) })(v, 'place'), profile: text(24), week: one(0, 1, 6), ring: yes, parts: many(text(24), 20), tips: many(text(40), 200) },
  // one day: what was done, slept, felt, eaten and moved
  day: { done: table(whole(0, 99), 400), sleep: v => none(v) ? undefined : shape({ bed: time(), up: time(), rest: whole(1, 5), note: text(300) })(v, 'sleep'), mood: many(shape({ at: time(true), level: whole(1, 5, true), words: many(text(24), 8), note: text(600) }), 24),
    eat: many(shape({ at: time(), slot: one(...SLOTS), name: text(80), food: many(portion, 30) }), 24), move: many(shape({ at: time(), kind: text(20, true), min: whole(1, 1440, true), km: number(0, 1000) }), 24), good: many(text(300), 5), look: text(4000), water: whole(0, 20000), screen: whole(0, 1440), rests: whole(0, 99) },
  // a piece of the timetable; it may end after midnight. days: 0 is Sunday. way: minutes of travel before and after
  block: { name: text(60, true), kind: one(...KINDS), from: time(true), to: time(true), days: many(whole(0, 6), 7), date: date(), start: date(), end: date(), every: whole(1, 8), skip: many(date(), 400), prio: whole(1, 3), flex: yes, way: whole(0, 240), ring: whole(0, 1440), place: text(80), note: text(400) },
  // something that comes back: every n days or on chosen weekdays, several times a day if needed
  task: { name: text(60, true), area: one(...AREAS), slot: one('morning', 'day', 'evening', 'any'), every: whole(1, 366), days: many(whole(0, 6), 7), times: whole(1, 20), at: time(), ring: yes, from: date(), off: yes, guide: text(40) },
  money: { date: date(true), amount: money(true), cur, cat: one(...CATS), kind: one('out', 'in'), need: yes, fixed: yes, name: text(80), bill: text(60), shop: text(60) },
  bill: { name: text(60, true), amount: money(true), cur, cat: one(...CATS), kind: one('out', 'in'), need: yes, day: whole(1, 31), from: date(), until: date(), ring: yes },
  month: { cur, income: money(), limits: table(money(), 30), warn: whole(1, 100), scene: text(24) },
  goal: { name: text(80, true), kind: one('save', 'time', 'count', 'habit'), area: one(...AREAS), want: number(0, 1e12), have: number(0, 1e12), unit: text(16), cur, due: date(), done: date(), log: many(shape({ date: date(true), add: number(-1e12, 1e12, true) }), 1000) },
  wear: { name: text(60, true), kind: text(24, true), colour: like(/^#[0-9a-f]{6}$/i, 'Please choose a colour.'), fabric: text(24), fits: many(one(...OCCASIONS), 10), warm: number(0, 3), price: money(), cur, bought: date(), worn: many(date(), 3000), wash: whole(1, 90), dirty: yes, clean: date(), off: yes, note: text(300),
    photo: v => none(v) ? undefined : typeof v === 'string' && v.length < 160000 && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v) ? v : fail('photo', 'This picture is too large or has a wrong format.') },
  outfit: { name: text(60, true), parts: many(text(60), 14), fits: one(...OCCASIONS), last: date() },
  meal: { name: text(80, true), slot: one(...SLOTS), food: many(portion, 40), serves: whole(1, 40), note: text(1000) },
  price: { amount: money(true), cur, per: one('kg', 'l', 'piece', 'dozen'), date: date(true), shop: text(60) },
};
const ID = { me: /^me$/, day: /^day:\d{4}-\d\d-\d\d$/, month: /^month:\d{4}-\d\d$/, price: /^price:[A-Z]{2}:[a-z][\w-]{0,40}$/ };
export const fresh = type => `${type}:${crypto.randomUUID()}`;
export function check(type, data, id = data?.id) {
  if (!Object.hasOwn(TYPES, type) || typeof id !== 'string' || !(ID[type] ?? new RegExp(`^${type}:[\\w-]{1,40}$`)).test(id)) fail('id', 'This entry is damaged.');
  return shape(TYPES[type])(data, '');
}
