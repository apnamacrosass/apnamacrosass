// Turns the raw HackerTube files into small files the browser can load fast:
//   src/generated/taxonomy.json  areas, topics and exact counts (bundled, for the sidebar and directory)
//   src/generated/names.json     topic and format names in 6 languages (bundled)
//   public/data/index.json       one short row per video, best first (loaded once)
//   public/data/search.json      tags per video (loaded on the first search)
//   public/data/t/LANG/N.json  the same texts in 5 languages, machine translated (see data/i18n), 128 files each
//   public/data/d/N.json         summary, why, HN comments and related videos, split into 512 small files
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const SHARDS = 512, TSHARDS = 128;
const lines = f => readFileSync(`data/${f}`, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const fail = m => { throw new Error(`build-data: ${m}`); };

const tax = JSON.parse(readFileSync('data/taxonomy.json', 'utf8'));
const videos = lines('videos.jsonl');
const rowOf = new Map(videos.map((v, i) => [v.vid, i]));
if (rowOf.size !== videos.length) fail('duplicate video ids');
const badId = videos.find(v => !/^[\w-]{11}$/.test(v.vid));
if (badId) fail(`bad video id ${badId.vid}`);

const cats = tax.areas.flatMap(a => a.categories.map(c => ({ id: c.id, area: a.id })));
const catNo = new Map(cats.map((c, i) => [c.id, i]));
const formats = [...new Set(videos.map(v => v.content_type))];
formats.sort((a, b) => (a === 'other') - (b === 'other') || videos.filter(v => v.content_type === b).length - videos.filter(v => v.content_type === a).length);

const index = videos.map(v => {
  if (!v.categories.length) fail(`${v.vid} has no category`);
  const c = v.categories.map(x => catNo.get(x.id) ?? fail(`unknown category ${x.id}`));
  return [v.vid, v.title, v.channel, formats.indexOf(v.content_type), c, v.hn.recommenders, v.hn.last_year];
});

// A video counts once per topic, and once per area even when two of its topics share that area.
const count = {};
for (const r of index) for (const id of new Set(r[4].flatMap(c => [cats[c].id, cats[c].area]))) count[id] = (count[id] || 0) + 1;
const taxonomy = { total: videos.length, formats, areas: tax.areas.map(a => ({ id: a.id, count: count[a.id] || 0, topics: a.categories.map(c => ({ id: c.id, count: count[c.id] || 0 })) })) };

const names = {};
for (const a of tax.areas) { names[a.id] = [a.name]; for (const c of a.categories) names[c.id] = [c.name]; }
const EN_FORMAT = { talk: 'Talks', lecture: 'Lectures', course: 'Courses', tutorial: 'Tutorials', explainer: 'Explainers', documentary: 'Documentaries', interview: 'Interviews', podcast: 'Podcasts', demo: 'Demos', news: 'News', commentary: 'Commentary', comedy: 'Comedy', music: 'Music', other: 'Other' };
for (const f of formats) names[`f:${f}`] = [EN_FORMAT[f] ?? fail(`no English name for format ${f}`)];
for (const l of readFileSync('src/i18n/names.txt', 'utf8').split('\n')) {
  if (!l || l[0] === '#') continue;
  const [id, ...t] = l.split('|');
  if (!names[id]) fail(`names.txt has an unknown id ${id}`);
  names[id].push(...t);
}
for (const [id, t] of Object.entries(names)) if (t.length !== 6 || t.some(x => !x)) fail(`${id} is not translated into all 6 languages`);

const STANCE = ['strong_rec', 'rec', 'reference', 'joke', 'critical'];
const mentions = videos.map(() => []);
for (const m of lines('mentions.jsonl')) (mentions[rowOf.get(m.vid)] ?? fail(`mention of unknown video ${m.vid}`)).push([m.hn_comment_id, m.author, m.month, m.story_title, STANCE.indexOf(m.stance), m.text]);
const related = new Map(lines('related.jsonl').map(r => [r.vid, r.related.map(x => rowOf.get(x.vid)).filter(x => x !== undefined).slice(0, 12)]));

rmSync('public/data', { recursive: true, force: true });
mkdirSync('public/data/d', { recursive: true });
mkdirSync('src/generated', { recursive: true });
const hash = createHash('sha256');
const put = (f, o) => { const s = JSON.stringify(o); hash.update(s); writeFileSync(f, s); return s.length; };

const size = put('public/data/index.json', index);
put('public/data/search.json', videos.map(v => [v.primary_topic, ...v.tags].join(' ').toLowerCase()));
const shards = Array.from({ length: SHARDS }, () => ({}));
videos.forEach((v, i) => {
  mentions[i].sort((a, b) => a[4] - b[4] || (a[2] < b[2] ? 1 : -1));
  shards[i % SHARDS][i] = { s: v.summary, w: v.why_hn, q: v.quote ? [v.quote.text, v.quote.hn_comment_id, v.quote.year] : null, m: mentions[i], r: related.get(v.vid) || [] };
});
shards.forEach((s, i) => put(`public/data/d/${i}.json`, s));
for (const lang of ['hi', 'ja', 'ar', 'fr', 'es']) {
  const rows = lines(`i18n/${lang}.jsonl`);
  if (rows.length !== videos.length) fail(`${lang} has ${rows.length} translations`);
  const parts = Array.from({ length: TSHARDS }, () => ({}));
  rows.forEach(([vid, s, w, q], i) => {
    if (vid !== videos[i].vid || !s || !w) fail(`${lang} translation ${i} does not match`);
    parts[i % TSHARDS][i] = [s, w, q];
  });
  mkdirSync(`public/data/t/${lang}`, { recursive: true });
  parts.forEach((p, i) => put(`public/data/t/${lang}/${i}.json`, p));
}
put('src/generated/taxonomy.json', taxonomy);
put('src/generated/names.json', names);
writeFileSync('src/generated/version.json', JSON.stringify({ v: hash.digest('hex').slice(0, 10), shards: SHARDS, tshards: TSHARDS }));
console.log(`${videos.length} videos, ${cats.length} topics, ${tax.areas.length} areas, ${formats.length} formats, index ${(size / 1024).toFixed(0)} KB`);
