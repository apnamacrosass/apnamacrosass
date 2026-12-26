// The rules of the finder. No score: every answer is a list of plain reasons, taken from the rules in the country files.
import { TONGUES, LEVELS, MONTHS, langMonths, atWork, job as jobOf, skillOf, PLACES } from './data.js';
const IT = ['software', 'data', 'security', 'cloud'], DEGREE = [...IT, 'robotics', 'chips', 'solar', 'wind', 'accounts', 'nurse'];
const WORDS = [[/nurs|health/i, ['nurse', 'care']], [/\bcare (work|home|help)|carer|domestic/i, ['care']], [/electric/i, ['electrician']], [/plumb|pipe/i, ['plumber']], [/weld|metal|factor|manufactur/i, ['welder']], [/construct|build/i, ['construction']], [/driver|truck|transport/i, ['driver']], [/cook|chef|restaurant/i, ['cook']], [/hotel|hospitality|touris/i, ['hotel']],
  [/software|\bIT\b|\bICT\b|comput|\btech\b|technology|digital/, IT], [/engineer/i, ['robotics', 'chips', 'solar', 'wind']], [/semicond|chip/i, ['chips']], [/farm|agricult|season/i, ['farming']], [/warehouse|logistic/i, ['warehouse']], [/account|financ/i, ['accounts']]];
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5 }, ielts = x => x >= 7 ? 5 : x >= 5.5 ? 4 : x >= 4 ? 3 : 2;

// A file may name its rules in "fit". If it does not, they are read from its own sentences.
export function fitOf(way) {
  if (way.fit) return way.fit;
  const text = [way.name, way.who, ...way.needs].join('. '), who = `${way.name}. ${way.who}`, needs = way.needs.join('. '), jobs = new Set(WORDS.filter(([re]) => re.test(who)).flatMap(w => w[1])), degree = /degree|bachelor|graduate|university|diploma/i.test(needs);
  const lang = [...text.matchAll(/(English|German|Japanese|Italian|French|Arabic)[^.]{0,40}?\b(A1|A2|B1|B2|C1)\b/g)].map(m => [Object.keys(TONGUES).find(k => TONGUES[k] === m[1]), m[2]]), test = text.match(/IELTS[^.\d]{0,20}(\d(?:\.\d)?)/), years = needs.match(/\b(\d+|one|two|three|four|five) years?[^.]{0,30}(experience|work)/i), age = text.match(/\bage[sd]?\D{0,14}(\d\d) (?:to|and) (\d\d)\b/i) ?? text.match(/\b(\d\d) (?:to|and) (\d\d) years/);
  if (!lang.length && test) lang.push(['en', LEVELS[ielts(+test[1])]]);
  return { jobs: jobs.size ? [...jobs] : degree ? DEGREE : '*', school: /degree|bachelor|graduate|university/i.test(needs) ? 3 : /diploma|certificate of training|qualification/i.test(needs) ? 2 : 0, soft: degree && /experience/i.test(needs), years: years ? Math.min(3, COUNT[years[1].toLowerCase()] ?? +years[1]) : 0,
    lang, offer: /job offer|employer|sponsor|contract|petition/i.test(text), luck: /lottery|ballot|quota|click day|random/i.test(text), age: age && +age[1] >= 16 && +age[2] < 60 ? [+age[1], +age[2]] : undefined };
}
const MARKS = ['ok', 'miss', 'plan', 'check', 'todo'];
const covers = (f, id) => (f.jobs === '*' || f.jobs.includes(id)) && !f.not?.includes(id);
const span = n => n === 1 ? '1 year' : `${n} years`;
export const until = (ym, now) => { const [y, m] = ym.split('-').map(Number); return Math.max(0, (y - now.getFullYear()) * 12 + m - 1 - now.getMonth()); };
const when = ym => new Date(`${ym}-15T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

// mark: ok = you have it, miss = still missing, plan = not in the rule but wise, todo = everybody has to do it, check = ask the office or the employer
function judge(way, p, now, id) {
  const f = fitOf(way), j = jobOf(p.job), out = [], add = (mark, text) => out.push({ mark, text }), degree = p.school >= 3, trained = p.school >= 2, need = { talk: 0, train: 0 }, tongue = [];
  if (f.learn) { if (trained || p.years >= 2) add('check', `This way is for people who learn ${j.work} from the start. You already know it, so look at the other ways first.`); else add('ok', 'You learn the job there, so you need no training now.'); }
  if (f.school === 1) { if (p.school >= 1) add('ok', 'Your school paper can be enough.'); else add('check', 'Ask if your class 10 paper is accepted. Many places want class 12.'); }
  if (f.school === 2) { if (!trained && f.soft && p.years >= 2) add('check', 'Ask if your work can count in place of a finished training.'); else if (trained) add('ok', p.school === 3 && !DEGREE.includes(p.job) ? 'You have a degree. It must fit the job, or you need a training in the trade.' : 'You have a finished training.'); else { need.train += j.train; add('miss', p.years ? `You need a finished training in ${j.work}. Your work alone is not enough in this rule.` : `You need a finished training in ${j.work}.`); } }
  if (!f.school && !f.learn && !f.test && !trained && !p.years) { need.train += j.train; add('plan', `The rule names no training, but you must show that you can do ${j.work}. Learn it first.`); }
  if (f.school === 3) {
    const alt = f.alt && (!f.altJobs || f.altJobs.includes(p.job));
    if (degree) add('ok', 'You have a degree. It must fit the job.');
    else if (alt && f.alt <= 3 && p.years >= f.alt) add('ok', `Your ${span(p.years)} of work can count in place of a degree.`);
    else if ((alt && p.years >= 3) || (f.soft && (trained || p.years >= 2))) add('check', 'Long work experience can count in place of a degree. Ask how many years are needed.');
    else { const byWork = alt && f.alt <= 3 ? (f.alt - p.years) * 12 : Infinity; need.train += Math.min(36, byWork); add('miss', byWork < 36 || (alt && f.alt <= 3) ? `You need a degree, or ${span(f.alt)} of work in ${j.work}.` : 'You need a degree that fits the job.'); }
  }
  if (f.years) { if (p.years >= f.years) add('ok', `You have the ${span(f.years)} of work that the rule asks for.`); else { need.train += (f.years - p.years) * 12; add('miss', `You need ${span(f.years)} of work in this job. You have ${p.years ? span(p.years) : 'none yet'}.`); } }
  const talk = (l, lv) => { const to = LEVELS.indexOf(lv), have = p[l] ?? 0; return { l, to, have, name: `${TONGUES[l]} ${lv}`, months: have >= to ? 0 : langMonths(have, to) }; };
  const asked = (f.lang ?? []).filter(x => !x[2] || x[2] === p.job), top = asked.filter(x => !asked.some(y => y[0] === x[0] && y[1] > x[1]));
  for (const [l, lv] of top) { const t = talk(l, lv); tongue.push(t); if (t.months) { need.talk += t.months; add('miss', `You need ${t.name}. You have ${t.have ? LEVELS[t.have] : 'none yet'}.`); } else add('ok', `Your ${TONGUES[l]} is enough for this rule (${lv}).`); }
  if (f.any) { const all = f.any.map(([l, lv]) => talk(l, lv)), best = all.reduce((a, b) => b.months < a.months ? b : a); tongue.push(best); if (best.months) { need.talk += best.months; add('miss', `You need ${all.map(t => t.name).join(' or ')}.`); } else add('ok', `Your ${best.name} is enough for this rule.`); }
  if (!tongue.length && f.offer) {
    // For office and engineering jobs good English can be enough, also in Japan and Germany.
    const local = atWork(id), free = DEGREE.includes(p.job) && p.job !== 'nurse' && local[0] !== 'en' ? [['en', 'B2'], local] : [local], best = free.map(([l, lv]) => talk(l, lv)).reduce((a, b) => b.months < a.months ? b : a); tongue.push(best);
    if (best.months) { need.talk += best.months; add('plan', `The rule names no language level, but you must talk at work. Plan with ${best.name}.`); } else add('ok', `The rule names no language level. Your ${TONGUES[best.l]} helps at work.`);
  }
  if (f.test) { if (!f.learn && !trained && !p.years) { need.train += j.train; add('miss', `You must pass a skills test. Learn ${j.work} first.`); } else add('todo', 'You must pass a skills test.'); }
  if (f.offer) add('todo', f.learn ? 'You need a contract before the visa.' : 'You need a job offer before the visa.');
  if (f.money) add('todo', f.money);
  if (f.luck) add('todo', 'You can do everything right and still not be chosen: there is a ballot, a quota or an invitation.');
  if (f.age) add('todo', f.age[1] > 40 ? `You must be under ${f.age[1] + 1} years old.` : `Only for people from ${f.age[0]} to ${f.age[1]} years.`);
  const wait = f.from ? until(f.from, now) : 0; if (wait) add('todo', `Starts in ${when(f.from)}.`);
  if (f.until) add('todo', `Open until ${when(f.until)}.`);
  if (f.check) add('check', f.check);
  if (!way.fit) add('check', 'Read on the official page who can use this way.');
  if (f.note) add('todo', f.note);
  const prep = Math.max(need.talk, need.train), miss = out.some(r => r.mark === 'miss' || r.mark === 'plan'), ask = out.some(r => r.mark === 'check');
  return { way, fit: f, reasons: out.sort((a, b) => MARKS.indexOf(a.mark) - MARKS.indexOf(b.mark)), tongue, train: need.train, talk: need.talk, prep, total: Math.max(prep + (f.test ? MONTHS.test : 0) + (f.offer || f.money || f.luck ? MONTHS.offer : 0), wait) + MONTHS.visa, state: miss ? 'learn' : ask ? 'check' : 'now' };
}

// person: { job, school 0-3, years 0-3, en, de, ja 0-5, soon in months }. Returns one entry for each country, the best way first.
const ORDER = { now: 0, check: 1, learn: 2, later: 3, none: 4, closed: 5 };
export function find(p, countries, now = new Date()) {
  const trained = p.school >= 2 || p.years >= 2, degree = p.school >= 3;
  // Nobody should study three years for a ballot, or for a job that needs no degree.
  const wide = f => f.school === 3 && !degree && (f.luck || !DEGREE.includes(p.job));
  return countries.map(c => {
    const skill = skillOf(c, p.job), shut = c.closed?.find(x => x.jobs.includes(p.job)), name = c.name ?? PLACES[c.id][1];
    // Training from the start is the last choice for somebody who has the trade; a ballot comes after a way that you can plan.
    const cost = w => w.total + (w.fit.learn ? trained ? 60 : -8 : 0) + (w.fit.luck ? 9 : 0) + (w.fit.money ? 10 : 0) - (w.fit.school === 3 && degree ? 1 : 0) + (w.fit.check ? 9 : 0) + (w.state === 'check' ? 3 : 0);
    const ways = c.ways.filter(w => covers(fitOf(w), p.job) && !wide(fitOf(w))).map(w => judge(w, p, now, c.id)).sort((a, b) => cost(a) - cost(b)), best = ways[0];
    const state = !best ? shut && !shut.check ? 'closed' : 'none' : best.total > p.soon ? 'later' : best.state;
    return { id: c.id, name, country: c, skill, shut, ways, best, state };
  }).sort((a, b) => ORDER[a.state] - ORDER[b.state] || (b.skill?.need ?? 0) - (a.skill?.need ?? 0) || (a.best?.total ?? 99) - (b.best?.total ?? 99) || a.name.localeCompare(b.name));
}
