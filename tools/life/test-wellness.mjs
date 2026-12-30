// Checks the calculations of the page "Sleep and calm" and its exercise texts. node tools/life/test-wellness.mjs
import { readFileSync } from 'node:fs';
import { RHYTHMS, asleep, axis, before, beside, breath, breaths, centre, hand, heavy, level, moment, off, part, pattern, tape, words } from '../../js/life/wellness/calc.js';
let good = 0, bad = 0; const ok = (name, yes, more = '') => { yes ? good++ : bad++; if (!yes) console.log('WRONG', name, more); }, same = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`), near = (name, a, b, d = 1e-6) => ok(name, Math.abs(a - b) <= d, `${a} instead of ${b}`);

// the breath
same('seconds of a breath', ['long', 'even', 'box'].map(breath), [10, 10, 16]); same('breaths in the time', [breaths('long', 1), breaths('long', 5), breaths('box', 3), breaths('box', .1)], [6, 30, 11, 1]);
for (const id of Object.keys(RHYTHMS)) {
  let last = moment(id, 0); near(`${id}: starts empty`, last.air, 0); for (let s = 0; s <= breath(id) * 3; s += .05) { const m = moment(id, s), wrap = m.turn !== last.turn; ok(`${id}: air stays between 0 and 1`, m.air >= 0 && m.air <= 1); ok(`${id}: no jump at ${s.toFixed(2)}`, Math.abs(m.air - last.air) < .05, `${last.air} to ${m.air}`); ok(`${id}: ring runs forward`, wrap || m.at >= last.at); ok(`${id}: count fits`, m.count >= 1 && m.count <= RHYTHMS[id][m.part][1]); last = m; }
  const seen = []; for (let s = .5; s < breath(id); s++) { const m = moment(id, s); seen.push(`${m.kind}${m.count}`); same(`${id}: second ${s}`, m.second, Math.floor(s)); } same(`${id}: every second is counted once`, seen, RHYTHMS[id].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${k}${i + 1}`)));
}
near('full after breathing in', moment('long', 3.999).air, 1, .001); same('holding keeps the air', [moment('box', 6).air, moment('box', 14).air], [1, 0]); same('turns are counted', [moment('long', 9.9).turn, moment('long', 10).turn, moment('long', 35).turn], [0, 1, 3]);

// the nights
same('length of a night', [asleep({ bed: '23:00', up: '06:30' }), asleep({ bed: '01:15', up: '08:00' }), asleep({ bed: '08:00', up: '15:20' }), asleep({ bed: '22:00', up: '22:00' }), asleep({ bed: '22:00' }), asleep(undefined)], [450, 405, 440, null, null, null]);
same('distance on the clock', [off(30, 1410), off(1410, 30), off(600, 540), off(0, 720)], [60, -60, 60, -720]);
near('middle over midnight', off(centre([1410, 30]), 0), 0, 1e-6); near('middle of day times', centre([540, 600, 660]), 600, 1e-6); near('middle of one time', centre([1380]), 1380, 1e-6);
const p = pattern([{ bed: '23:00', up: '07:00' }, { bed: '00:00', up: '07:00' }, { bed: '23:30', up: '07:00' }, { bed: '23:30' }]); same('pattern counts whole nights only', p.n, 3); near('pattern: mean', p.mean, 450, 1e-6); near('pattern: to bed', p.bed, 1410, .01); near('pattern: give or take', p.bedOff, 20, .01); near('pattern: getting up is steady', p.upOff, 0, 1e-6); same('no nights, no pattern', pattern([]), null);
for (const [name, list] of [['usual', [{ bed: '23:00', up: '06:30' }, { bed: '00:30', up: '08:00' }]], ['by day', [{ bed: '08:00', up: '15:00' }, { bed: '09:30', up: '16:00' }]], ['mixed shifts', [{ bed: '22:00', up: '05:00' }, { bed: '07:00', up: '14:00' }]], ['none', []], ['very late', [{ bed: '03:50', up: '11:40' }]]]) {
  const a = axis(list); ok(`${name}: at least ten hours`, a.hi - a.lo >= 600); ok(`${name}: even hours`, a.lo % 120 === 0 && a.hi % 120 === 0); ok(`${name}: names stand on the line`, a.hours.every(h => h.at >= 0 && h.at <= 1 + 1e-9)); for (const s of list) { const x = a.at(s.bed), y = x + a.size(asleep(s)); ok(`${name}: ${s.bed} lies on the line`, x >= 0 && y <= 1 + 1e-9, `${x} to ${y}`); near(`${name}: bar ends at ${s.up}`, y, a.at(s.up), 1e-9); }
}
same('time before bed', [before('23:00', 30), before('00:15', 30), before('00:00', 60)], ['22:30', '23:45', '23:00']);
const all = { id: 'a' }, week = { id: 'b', days: [1, 2, 3, 4, 5] }, end = { id: 'c', days: [0, 6] };
same('new times for every evening', hand([all, week], [0, 1, 2, 3, 4, 5, 6]).drop.map(b => b.id), ['a', 'b']); same('new times for the weekend', hand([all], [5, 6]).keep.map(([b, d]) => [b.id, d]), [['a', [0, 1, 2, 3, 4]]]); same('only what is touched changes', hand([week, end], [6]), { keep: [[end, [0]]], drop: [] });

// the timer
const four = tape(25, 5, 4); same('four rounds', four.map(x => x.kind[0]).join(''), 'wrwrwrw'); same('ends after the last work', four.at(-1).b, 115); ok('no gaps', four.every((x, i) => !i || x.a === four[i - 1].b)); same('one round has no break', tape(50, 10, 1).length, 1); same('which part', [part(four, 0), part(four, 24.99), part(four, 25), part(four, 29.99), part(four, 30), part(four, 115)], [0, 0, 1, 1, 2, -1]);

// the check-ins
const d = (levels, list = [], sleep) => ({ mood: levels.map((l, i) => ({ level: l, words: i ? [] : list })), sleep });
same('mean of a day', [level(d([1, 4])), level({}), level(undefined)], [2.5, null, null]);
ok('three very low days', heavy([d([1]), d([1, 2]), d([3]), d([1])])); ok('two are not several', !heavy([d([1]), d([1]), d([3]), d([2])])); ok('low is not very low', !heavy([d([2]), d([2]), d([2]), d([2])])); ok('a day that got lighter does not count', !heavy([d([1, 5]), d([1]), d([1])])); ok('no entries, no sentence', !heavy([undefined, {}, {}]));
same('words are counted once a day', words([{ mood: [{ level: 2, words: ['tired', 'sad'] }, { level: 2, words: ['tired'] }] }, d([3], ['tired', 'calm']), {}]), [['tired', 2], ['calm', 1], ['sad', 1]]);
const short = { bed: '01:00', up: '06:00' }, long = { bed: '22:30', up: '06:30' }, mix = [d([2], ['tired'], short), d([2], ['tired', 'sad'], short), d([3], ['calm'], short), d([3], ['calm'], long), d([4], ['happy'], long), d([4], ['calm', 'tired'], long)], b = beside(mix, 420); same('short nights beside longer ones', b && [b.word, b.a, b.of, b.b, b.from], ['tired', 2, 3, 1, 3]); same('too few nights say nothing', beside(mix.slice(1), 420), null); same('no difference says nothing', beside([...mix.slice(0, 3), ...mix.slice(0, 3).map(x => ({ ...x, sleep: long }))], 420), null);

// the exercise texts
const { exercises } = JSON.parse(readFileSync(new URL('../../data/life/wellness.json', import.meta.url), 'utf8')), ids = new Set(); same('the three exercises', exercises.map(e => e.id), ['senses', 'body', 'tension']);
for (const e of exercises) { for (const k of ['name', 'what', 'hint']) ok(`${e.id}: ${k} in both languages`, e[k].en && /[\u0900-\u097f]/.test(e[k].hi)); ok(`${e.id}: official source`, e.sources.length && e.sources.every(s => /^https:\/\/(www\.)?[\w.]*(nhs\.uk|nhsinform\.scot|va\.gov)\//.test(s.url) && s.name)); const sum = e.steps.reduce((s, x) => s + x.s, 0); ok(`${e.id}: between two and eight minutes`, sum >= 120 && sum <= 480, sum); for (const x of e.steps) { ok(`${x.id} is there once`, !ids.has(x.id)); ids.add(x.id); ok(`${x.id}: whole text in both languages`, /[.?!]$/.test(x.text.en) && /[।?!]$/.test(x.text.hi) && !/[\u0900-\u097f]/.test(x.text.en)); ok(`${x.id}: enough time to read`, x.s >= x.text.en.split(' ').length / 3 + 5, `${x.s} s`); } }
console.log(`${good} right, ${bad} wrong`); process.exit(bad ? 1 : 0);
