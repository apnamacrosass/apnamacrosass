// Collects every fixed sentence that the pages read aloud: node tools/say/collect.mjs OUT.json
// { part: [[key, language, sentence, voice?], …] } in reading order. js/say.js looks the sentences up by the same key.
import fs from 'node:fs';
import * as S from '../../js/spoken.js';
const at = p => new URL('../../' + p, import.meta.url), json = p => JSON.parse(fs.readFileSync(at(p), 'utf8')), load = p => import(at(p).href), out = {};
// A few data files touch the page or draw a small picture when they are loaded: this stands in for everything they ask for.
const nothing = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : nothing, apply: () => nothing, construct: () => nothing, set: () => true });
Object.assign(globalThis, { window: globalThis, document: nothing, THREE: nothing, localStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({ matches: false }) });
const seen = {}, piece = (part, lang, s, who) => { const k = S.key(s, lang), had = seen[part] ??= new Set(); if (had.has(k)) return; had.add(k); (out[part] ??= []).push([k, lang, s, ...(who ? [who] : [])]); };
const add = (part, lang, text, who) => { for (const s of S.split(text)) piece(part, lang, s, who); };

const [{ ROBOTS, PARTS, STAGES }, { WHY }, { LESSONS: course }, { MISSIONS }, { BODIES, gravity }, { LESSONS: physics }, { COUNTRIES }] = await Promise.all(['js/robots/data.js', 'js/robots/why.js', 'js/robots/course.js', 'js/robots/design-calc.js', 'js/space/data.js', 'js/space/physics.js', 'js/data/countries.js'].map(load));
for (const r of ROBOTS) add('robots', 'en', S.robot(r, WHY[r.id])); const { JOBS } = await load('js/robots/work.js'); for (const r of ROBOTS) add('robots', 'en', S.job(r, JOBS[r.id]));
for (const p of Object.values(PARTS)) add('robots', 'en', S.part(p)); STAGES.forEach((st, i) => { for (const d of new Set(Object.values(st.d))) add('robots', 'en', S.buildStep(i, st, d)); }); for (const l of course) add('robots', 'en', S.lesson(l)); for (const m of MISSIONS) add('robots', 'en', S.machine(m));
for (const b of BODIES) { add('space', 'en', S.planet(b, gravity(b) / 9.82)); add('space', 'hi', S.planetHindi(b)); } for (const l of physics) add('space', 'en', S.lesson(l));
for (const c of COUNTRIES) add('lands', 'en', S.land(c, c.left ? 'left' : 'right'));

for (const f of fs.readdirSync(at('data/skills/')).filter(f => f !== 'index.json').sort()) {
  const s = json(`data/skills/${f}`), p = `skill-${s.id}`;
  s.lessons.forEach((l, i) => { add(p, 'en', `Lesson ${i + 1}. ${l.title}`); add(p, 'en', l.goal); for (const t of l.text) add(p, 'en', S.isCode(t) ? S.LOOK : t); l.steps.forEach((t, k) => add(p, 'en', `Step ${k + 1}. ${t}`)); if (l.safety) add(p, 'en', `Safety. ${l.safety}`); add(p, 'en', `Your small task for today. ${l.try}`); for (const [w] of l.words) add(p, 'en', w); });
  for (const q of s.interview) { add(p, 'en', q.q, 'him'); add(p, 'en', q.example); }
}
for (const c of json('data/security/index.json')) for (const l of json(`data/security/${c.id}.json`).lessons) for (const s of l.steps) add('security', 'en', s.say);
for (const f of fs.readdirSync(at('data/abroad/')).filter(f => f.endsWith('.json') && f !== 'index.json')) for (const q of json(`data/abroad/${f}`).questions) { add('abroad', 'en', q.q, 'him'); add('abroad', 'en', q.example); }
// the safety page in English and Hindi, with the emergency number of India
const [{ LESSONS: safe, ARTS }, hindi, { EN }] = await Promise.all(['js/data/safety.js', 'js/data/safety.hi.js', 'js/data/artsMore.js'].map(load));
for (const lang of ['en', 'hi', 'es', 'fr']) {
  const T = (await load(`js/data/sos/${lang}.js`)).default, u = lang === 'hi' ? hindi.UI : EN, p = lang === 'en' || lang === 'hi' ? 'safety' : `safety-${lang}`, any = x => x.replace(/(?<!\d)112(?!\d)/g, S.ANY[lang]);
  for (const s of T.s) { add(p, lang, S.list(...s)); add(p, lang, S.list(...s.map(any))); for (const x of s.slice(1)) { add(p, lang, x); add(p, lang, any(x)); } } add(p, lang, S.list(...T.kit, ...T.law)); if (p !== 'safety') continue;
  for (const l of safe) { const [t, , steps, bad, drill] = lang === 'hi' ? hindi.L[l[0]] : l.slice(1); add(p, lang, S.list(t.replace(/^\d+\. /, ''), ...steps, u.bad + bad, u.drill + drill)); for (const x of steps) add(p, lang, x); }
  for (const a of ARTS) { const [name, , , steps] = lang === 'hi' ? hindi.A[a[0]] : a.slice(1); add(p, lang, S.list(name, ...steps)); for (const x of steps) add(p, lang, x); } add(p, lang, u.done);
}
// the 3D lab on the first page
const [lab, { STOPS }, { PLANETS }, { CATALOG }] = await Promise.all(['data', 'compute3d', 'solar', 'catalog'].map(f => load(`js/lab/${f}.js`)));
for (const x of [...lab.WALK, ...lab.BUILD]) { if (x.t) add('lab', 'en', x.t); if (x.hi) add('lab', 'hi', x.hi); } for (const e of lab.EQUIP) { add('lab', 'en', S.equipment(e)); add('lab', 'hi', e.hi); } for (const p of lab.PARTS) add('lab', 'en', p.step); for (const l of lab.LINKS) add('lab', 'en', `${l[3]}.`);
for (const c of lab.VIDEO.chapters) add('lab', 'en', c.s); for (const s of STOPS) { add('lab', 'en', S.powerStop(s, 'en')); add('lab', 'hi', S.powerStop(s, 'hi')); } for (const b of PLANETS) add('lab', 'en', S.labPlanet(b)); for (const a of lab.KB) add('lab', 'en', S.answer({ title: a.t, text: a.a })); for (const e of lab.EQUIP) add('lab', 'en', S.answer({ title: e.n, text: S.equipmentFacts(e) }));
for (const c of CATALOG) for (let i = 0; i < 5; i++) add('chips', 'en', S.chip(c, i));
// the live market: names, moves and numbers, put together by js/livemarket/words.js
const [{ ALL }, { SAY, aloud }] = await Promise.all(['book', 'words'].map(f => load(`js/livemarket/${f}.js`)));
for (const lang of ['en', 'hi']) { const p = `market-${lang}`, w = SAY[lang]; piece(p, lang, S.MARKET[lang]); for (const x of ALL) piece(p, lang, aloud(x)); for (const [k, x] of Object.entries(w)) if (k !== 'point') piece(p, lang, x); for (let i = 0; i < 100; i++) piece(p, lang, String(i)); for (let i = 1; i < 10; i++) piece(p, lang, `${w.point} ${i}`); }
// what every page says about itself (js/hear), and the numbers of the sound test: [page, language, sentences], one file each
const { INTRO, TEST } = await load('js/hear/intro.js'); out.hello = [...Object.entries(INTRO), ['one', TEST[0]], ['two', TEST[1]]].flatMap(([page, texts]) => ['en', 'hi'].map((l, i) => [page, l, S.split(texts[i])]));
for (const s of Object.values(S.CALLS)) add('games', 'en', s);
for (const s of await (await load('js/boards/voice.js')).texts()) add('boards', 'en', s);
for (const s of await (await load('js/esp32/voice.js')).texts()) add('esp32', 'en', s);
for (const g of json('data/life/grooming.json').guides) for (const l of ['en', 'hi']) for (const s of g.steps) add(l === 'en' ? 'grooming' : `grooming-${l}`, l, `${s.t[l]}. ${s.x[l]}`);
for (const x of json('data/life/wellness.json').exercises) for (const l of ['en', 'hi']) for (const s of [x.hint, ...x.steps.map(y => y.text ?? y)]) if (s?.[l]) add(l === 'en' ? 'wellness' : `wellness-${l}`, l, s[l]);
add('small', 'hi', S.AMBULANCE.hi); add('small', 'en', S.AMBULANCE.en);

fs.writeFileSync(process.argv[2], JSON.stringify(out));
let all = 0; for (const [p, l] of Object.entries(out)) { const n = l.reduce((s, x) => s + String(x[2]).length, 0); all += n; console.log(p.padEnd(18), String(l.length).padStart(5), 'sentences', String(n).padStart(7), 'letters', (n / 15.5 / 60).toFixed(1).padStart(6), 'min'); } console.log('all', all, (all / 15.5 / 3600).toFixed(2), 'hours');
