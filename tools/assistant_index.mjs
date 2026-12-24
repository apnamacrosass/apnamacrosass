#!/usr/bin/env node
// Builds js/ai/site-index.json and js/ai/engineering-index.json, the lists the offline assistant searches. Everything in them is copied
// from this site's own pages and data files, so an answer never says more than the site does.
//     node tools/assistant_index.mjs          (run it after you change a page or a data file)
//     node tools/assistant_index.mjs --check  (only tells you whether the list is out of date)
// One entry: [title, text, link, extra search words, kind, heading on the page if it is not the title]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'js/ai/site-index.json'), LIB = join(ROOT, 'js/ai/engineering-index.json');
const read = f => readFileSync(join(ROOT, f), 'utf8'), load = f => import(join(ROOT, 'js', f));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', apos: "'" };
const plain = s => s.replace(/<(script|style|svg|select|datalist)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m))
  .replace(/\s+/g, ' ').replace(/ ([.,;:!?)])(?=\s|$)/g, '$1').trim();
const noIcon = s => s.replace(/^[^\p{L}\p{N}]+/u, '').trim();
const cut = (s, n = 420) => { if (s.length <= n) return s; const t = s.slice(0, n), e = Math.max(t.lastIndexOf('. '), t.lastIndexOf('? '), t.lastIndexOf('! ')); return e > n * .4 ? t.slice(0, e + 1) : t.slice(0, t.lastIndexOf(' ')) + ' …'; };
// headings that say nothing without the page around them: a better name, or '' to leave them out
const NAMES = {
  'earn.html|All 50': 'About the part-time work ideas', 'earn.html|Be careful with "too good" offers,': 'Offers that sound too good to be true', 'earn.html|Sign up only on the official site': 'Sign up for an offer only on its official site',
  'index.html|Configure your server': '', 'index.html|Your progress': '', 'index.html|Step-by-step instructions': '', 'index.html|Email': '', 'index.html|LinkedIn': '', 'about.html|Contact': 'Contact ApNamaCroSasS',
  'about.html|A global space for curious minds': 'What is ApNamaCroSasS', 'sheets.html|Keys': 'Sheets: keys', 'sheets.html|Formulas': 'Sheets: formulas', 'sheets.html|Limits': 'Sheets: limits', 'policy.html|Last Zone India': 'Last Zone India: what it stores', 'policy.html|Engineering': 'Are the engineering numbers real?', 'policy.html|Money': 'SIP calculator: estimates only', 'policy.html|News': 'Who writes the news?', 'policy.html|Children': 'Children and this website',
  'policy.html|Photos': 'Whose are the photos?', 'policy.html|Videos': 'Whose are the videos?', 'policy.html|Maps': 'Whose are the maps?', 'policy.html|Earth, Moon and cloud maps': 'Whose are the maps of the planets?', 'policy.html|Fonts': 'Whose are the fonts?', 'policy.html|Names and logos': '',
  'install.html|Android': 'Install the app on Android', 'install.html|iPhone, iPad': 'Install the app on iPhone or iPad', 'install.html|Mac': 'Install the app on a Mac', 'install.html|Windows': 'Install the app on Windows', 'install.html|Good to know': 'Good to know about the app', 'install.html|What it asks for': 'What the app asks for', 'install.html|What it cannot do': 'What the app cannot do',
};
const list = [], seen = new Set();
function add(title, text, link, words = '', kind = 'page', mark = '') {
  title = noIcon(title).replace(/ (?:Works now|SIMULATED|Stopped|On this device|Planned)$/, ''); mark ||= title; title = NAMES[link.split('#')[0] + '|' + title] ?? title; text = cut(text.trim()); const key = title + '|' + link; if (!title || !text || seen.has(key)) return; seen.add(key);
  list.push([title, text, link, words, kind, ...(mark === title ? [] : [mark])]);
}

/* ---------- every feature, from the "Explore everything" page ---------- */
const explore = read('explore.html');
for (const m of explore.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
  const t = /<(h3|b|strong)\b[^>]*>([\s\S]*?)<\/\1>([\s\S]*)/.exec(m[2]), p = t && /<(p|span|small)\b[^>]*>([\s\S]*?)<\/\1>/.exec(t[3]);
  if (t && p && !/^https?:|^mailto:/.test(m[1])) add(plain(t[2]), plain(p[2]), m[1], 'open page feature');
}

/* ---------- pages: each headed block with its own text ---------- */
const PAGES = {
  'about.html': 'about', 'community.html': 'community ideas', 'create.html': 'design projects studio', 'drive.html': 'world explorer city map walk', 'earn.html': 'part time work money', 'feed.html': 'humindhub photo video story song post',
  'feedback.html': 'support help problem bug', 'files.html': 'my drive notes', 'install.html': 'app phone android iphone download', 'jobs.html': 'job career company', 'learn.html': 'study subjects quiz', 'listen.html': 'radio drive', 'models.html': '3d designs download glb stl obj',
  'policy.html': 'privacy data rules', 'robots.html': 'robot', 'safety.html': 'safety', 'sheets.html': 'excel spreadsheet formula', 'shop.html': 'shopping price compare', 'space.html': 'planet space', 'templates.html': 'invoice resume letter', 'battle.html': 'game', 'ambulance.html': 'game',
};
for (const [f, words] of Object.entries(PAGES)) {
  const main = /<main\b[\s\S]*?<\/main>/.exec(read(f))[0], at = i => { const ids = [...main.slice(0, i).matchAll(/<(?:section|article|h[23]|div)\b[^>]*\bid="([\w-]+)"/g)]; return ids.length ? ids.at(-1)[1] : ''; };
  const secs = new Set([...main.matchAll(/<(?:section|article|h[23])\b[^>]*\bid="([\w-]+)"/g)].map(m => m[1]));
  for (const m of main.matchAll(/<h([123])\b[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[123]\b|<\/main>)/g)) {
    if (/^<h\d[^>]*\bid="rbName"/.test(m[0])) continue; // the robot that is shown first: all robots come from their data file below
    const id = at(m.index + m[0].indexOf('>')), link = secs.has(id) && !/-h$|H$/.test(id) ? `${f}#${id}` : f, title = plain(m[2]);
    const items = [...m[3].matchAll(/<li\b[^>]*>\s*<(?:b|strong)\b[^>]*>([\s\S]*?)<\/(?:b|strong)>([\s\S]*?)<\/li>/g)];
    items.forEach(i => { const t = plain(i[1]).replace(/[.:]$/, ''), x = plain(i[2]).replace(/^[:.]\s*/, ''); if (x.length > 40) add(t, x, link, `${words} ${title.toLowerCase()}`); });
    const rest = [...m[3].replace(/<(?:button|label|output|canvas)\b[\s\S]*?<\/(?:button|label|output|canvas)>/g, ' ').matchAll(/<(p|li|summary|td)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(x => plain(x[2])).filter(x => x.length > 24);
    if (rest.length && !(items.length > 2 && rest.length <= items.length)) add(title, rest.join(' '), link, words);
  }
}

/* ---------- the learning pages inside index.html ---------- */
const home = read('index.html'), HOME = { overview: 'data center energy', why: 'why use website kyon', lab: '3d campus explore', designlab: 'design circuit led solar', video: 'video tour', build: 'how it is built', renewables: 'solar wind battery', datacenter: 'server rack', gpus: 'vram memory model size which gpu', cloud: 'rent gpu tokens price', assembly: 'build server steps', connections: 'wiring power network', cooling: 'liquid cooling heat', simulation: 'energy simulation', library: 'equipment parts', quiz: 'daily quiz', chips: 'chip wafer transistor made', cpu: 'processor core instruction', ai: 'llm language model training', quantum: 'qubit', os: 'operating system windows linux android', internet: 'packet router dns', security: 'encryption key private message', gps: 'satellite location', cutting: 'laser plasma waterjet', compare: 'process', picker: 'process', contact: 'support email' };
for (const [id, words] of Object.entries(HOME)) {
  const a = home.search(new RegExp(`<section[^>]*\\bid="${id}"`)); if (a < 0) throw Error('index.html has no part called ' + id);
  const s = home.slice(a, home.indexOf('</section>', a)).replace(/<(?:button|label|output)\b[\s\S]*?<\/(?:button|label|output)>/g, ' ');
  for (const m of s.matchAll(/<h([234])\b[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[234]\b|$)/g)) {
    const ps = [...m[3].matchAll(/<(p|li|summary|dd)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(x => plain(x[2])).filter(x => x.length > 24);
    if (ps.length) add(plain(m[2]), ps.join(' '), `index.html#${id}`, words);
  }
}
for (const m of home.matchAll(/<li class="org"[^>]*>[\s\S]*?<span class="otype">([\s\S]*?)<\/span><h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p>/g)) add(plain(m[2]), `${plain(m[3])} (${plain(m[1])})`, 'index.html#orgs', 'university research official college', 'org');
const gloss = /const GLOSS = \[([\s\S]*?)\n\];/.exec(read('js/home.js'))[1];
for (const m of gloss.matchAll(/\['((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'\]/g)) add(m[1].replace(/\\'/g, "'"), m[2].replace(/\\'/g, "'"), 'index.html#glossary', 'meaning', 'word');

/* ---------- data files ---------- */
const { KB, EQUIP } = await load('lab/data.js');
const KBAT = { 'Solar energy to electricity': 'renewables', 'How GPUs connect inside a server': 'assembly', 'How renewable energy powers AI computing': 'renewables', 'How cooling works in a GPU data center': 'cooling', 'Building and connecting the full model': 'connections', 'What PUE means': 'cooling', 'Why batteries and UPS both exist': 'renewables', 'Transformers and switchgear': 'connections', 'How the AI network fabric works': 'connections' };
KB.forEach(k => add(k.t, k.a, `index.html#${KBAT[k.t] ?? 'datacenter'}`, k.k, 'learn'));
EQUIP.forEach(e => add(e.n, `${e.p} ${e.w}`, 'index.html#library', 'data center equipment part', 'part'));

const { SUBJECTS, LEVELS } = await load('data/learn.js');
SUBJECTS.forEach(s => { add(`${s.name} course`, `${s.why} Three levels: ${LEVELS.join(', ')}. First ideas: ${s.levels[0].ideas.map(i => i[0]).join(', ')}.`, `learn.html#s=${s.id}`, 'learn study subject course', 'learn', s.name); s.levels.forEach((l, i) => l.ideas.forEach(([t, x]) => add(t, x, `learn.html#s=${s.id}&l=${i}`, s.name.toLowerCase(), 'learn'))); });

const { ROBOTS, CATS } = await load('robots/data.js'), { WHY } = await load('robots/why.js');
ROBOTS.forEach(r => add(r.n, `${r.maker}, ${r.country}. Used for: ${r.use[0].toLowerCase() + r.use.slice(1).replace(/\.?$/, '.')} ${r.fact} ${(WHY[r.id] ?? []).join(' ')}`, `robots.html#r=${r.id}`, `robot ${CATS.find(c => c.id === r.cat)?.n ?? ''}`.toLowerCase(), 'robot'));
(await load('robots/course.js')).LESSONS.forEach(l => add(l.t, l.x + (l.fx ? ` Formula: ${l.fx}.` : ''), 'robots.html#course', 'robotics course lesson', 'learn'));

const { BODIES } = await load('space/data.js'), day = h => (h >= 48 ? `${+(h / 24).toFixed(1)} Earth days` : `${Math.floor(h)} h ${Math.round(h % 1 * 60)} min`), { gravity } = await load('space/data.js');
BODIES.forEach(b => add(b.n, `${b.x} One turn takes ${day(Math.abs(b.day))}.${b.year ? ` One trip around the Sun takes ${b.year >= 1000 ? `${+(b.year / 365.25).toFixed(1)} Earth years` : `${b.year} days`}.` : ''}${b.moons !== undefined && b.id !== 'sun' && b.id !== 'moon' ? ` Known moons: ${b.moons}.` : ''} Temperature: ${b.t}. Size: ${(b.R * 2).toLocaleString('en-US', { maximumFractionDigits: 0 })} km across. Gravity: ${gravity(b).toFixed(1)} m/s².${b.id === 'sun' ? ' Distance from Earth: about 149.6 million km.' : b.id === 'moon' ? ' Distance from Earth: about 384,400 km.' : ` Distance from the Sun: about ${(b.au * 149.6).toLocaleString('en-US', { maximumFractionDigits: 0 })} million km.`}`, `space.html#p=${b.id}`, `planet space ${b.hi} graha far size gravity hot cold day year moon`, 'planet'));

const S = await load('data/safety.js');
S.LESSONS.forEach(l => add(l[1].replace(/^\d+\.\s*/, 'Self-defence: '), `${l[2]}. ${l[3].join(' ')}`, 'safety.html#learn', 'self defence women protect', 'safety', l[1].replace(/^\d+\.\s*/, '')));
S.ARTS.forEach(a => add(a[1], `${a[1]} comes from ${a[2]}. Good for: ${a[3][0].toLowerCase() + a[3].slice(1)}. First step: ${a[4][0]} ${a[5]}`, `safety.html#art-${a[0]}`, 'martial art sport self defence', 'safety'));

const { WORK, PLACES } = await load('data/work.js');
WORK.forEach(w => add(w[0], `Kind of place: ${PLACES[w[1]][1].toLowerCase()}. Good to have: ${w[3][0].toLowerCase() + w[3].slice(1)}. First step: ${w[4]}${w[6] ? ` From about ${w[6]} years of age.` : ''} This is an idea, not a job offer.`, 'earn.html#work', 'part time work earn student job', 'work'));
(await load('data/offersData.js')).OFFERS.forEach(o => add(o.title, `${o.description} See the official page for who can join and what it pays.`, 'earn.html#offers', `earn student offer ${o.category.toLowerCase()} ${o.provider.toLowerCase()}`, 'work'));

const { CATALOG, BRANDS } = await load('lab/catalog.js');
CATALOG.forEach(g => add(`${BRANDS[g.brand].n} ${g.n}`, `${g.arch}, ${g.year}.${g.vram ? ` ${g.vram} GB ${g.mem} memory${g.bw ? `, ${g.bw}` : ''}.` : ''}${g.tdp ? ` Power: ${g.tdp} W.` : ''} ${g.use}`, 'index.html#cloud', `${g.kind} ${g.kind === 'gpu' ? 'graphics card' : 'processor'}`, 'chip', g.n));

const { COUNTRIES } = await load('data/countries.js');
const inHindi = new Intl.DisplayNames(['hi'], { type: 'region' }), ALSO = { US: 'usa america', GB: 'uk britain england scotland', AE: 'uae dubai', KR: 'korea', KP: 'korea', RU: 'roos', CN: 'cheen', NL: 'holland', CZ: 'czech republic' };
COUNTRIES.forEach(c => add(c.n, `Capital: ${c.cap || 'none'}. Region: ${c.sub || c.reg}. Area: ${Number(c.area).toLocaleString('en-US')} km².${c.cur ? ` Money: ${c.cur[1]} (${c.cur[0]}).` : ''}${c.lang ? ` Languages: ${c.lang}.` : ''} People drive on the ${c.left ? 'left' : 'right'}.`, `space.html#c=${c.id}`, `country capital currency language ${c.cap ?? ''} ${c.nat ?? ''} ${inHindi.of(c.id)} ${ALSO[c.id] ?? ''}`, 'country'));

/* ---------- the engineering library: a list of its own, asked after this one (js/ai/library.js) ---------- */
const low = s => s.toLowerCase().match(/[\p{L}\p{N}-]{4,}/gu) ?? [], library = [];
// names in capitals (TPU, VHDL, CO2) are often too short for that, but people search for them. Titles count without their publisher.
const titles = l => l.map(x => (x.title ?? x.alt ?? '').replace(/^[^:]{2,40}: /, ''));
const capitals = e => (JSON.stringify([e.line, e.explain, e.how, e.parts, e.process, e.uses, e.facts, ...[e.photos, e.refs, e.learn, e.videos].map(titles)]).match(/\b[A-Z][A-Z\d]{2,6}\b/g) ?? []).filter(w => w !== 'PDF').map(w => w.toLowerCase());
for (const [p, words] of [['semiconductors', 'semiconductor chip engineering project'], ['humanoids', 'humanoid robot engineering project']]) {
  const { entries, topics } = JSON.parse(read(`engineering/data/${p}.json`)), topic = Object.fromEntries(topics.map(t => [t.id, t.name.toLowerCase()]));
  for (const e of entries) {
    const has = new Set(low(`${e.name} ${e.line} ${e.explain[0]}`)), more = new Set([...low([...e.parts.map(x => x[0]), ...e.explain.slice(1)].join(' ')), ...capitals(e)].filter(w => !has.has(w)));
    library.push([e.name, cut(`${e.maker}, ${[].concat(e.country).join(' and ')}. ${e.line} ${e.explain[0]}`), `${p}.html#e=${e.id}`, [words, ...e.topics.map(t => topic[t]), ...more].join(' '), 'project']);
  }
}
const films = JSON.parse(read('engineering/data/videos.json'));
for (const g of films.groups) library.push([g.name, `${g.line} ${films.videos.filter(v => v.groups.includes(g.id)).length} videos from the companies, universities and museums themselves.`, 'engineering-videos.html', 'real engineering video film factory laboratory', 'project']);

/* ---------- check every link, then write ---------- */
const html = {}, ids = f => (html[f] ??= read(f));
for (const [t, , link] of [...list, ...library]) {
  const [f, h] = link.split('#'); if (f.endsWith('/') ? !existsSync(join(ROOT, f, 'index.html')) : !existsSync(join(ROOT, f))) throw Error(`${t}: no page ${f}`);
  if (h && !f.endsWith('/') && !/^(s|r|p|c|m|e)=|^art-|^s-/.test(h) && !ids(f).includes(`id="${h}"`) && f !== 'tools.html') throw Error(`${t}: ${f} has no part #${h}`);
}
const lines = l => `[\n${l.map(e => JSON.stringify(e)).join(',\n')}\n]\n`, text = lines(list), text2 = lines(library), same = (f, t) => existsSync(f) && readFileSync(f, 'utf8') === t;
if (process.argv.includes('--check')) { const ok = same(OUT, text) && same(LIB, text2); console.log(ok ? 'The search list is up to date.' : 'The search list is OLD: run  node tools/assistant_index.mjs'); process.exit(ok ? 0 : 1); }
writeFileSync(OUT, text); writeFileSync(LIB, text2);
const n = {}; list.forEach(e => n[e[4]] = (n[e[4]] ?? 0) + 1); console.log(list.length, 'entries,', Math.round(text.length / 1024), 'KB', JSON.stringify(n), `+ ${library.length} of the engineering library, ${Math.round(text2.length / 1024)} KB`);
