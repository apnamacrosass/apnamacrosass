#!/usr/bin/env node
// Writes into three pages the words that their scripts show first: the first robot, the first city, the number of companies.
// So the words are there before a script runs: nothing moves, and search engines and visitors without JavaScript can read them.
//   node tools/first_view.mjs            write what has changed
//   node tools/first_view.mjs --check    only say whether everything is up to date
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = f => import(join(ROOT, 'js', f));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const { ROBOTS } = await load('robots/data.js'), { WHY } = await load('robots/why.js'), { CITIES, flag } = await load('live/cities.js'), { COMPANIES } = await load('jobs-data.js');
const r = ROBOTS[0], w = WHY[r.id], c = CITIES[0];
// page → id of an element → its text. The same words as in load() of js/robots/lab.js, choose() of js/live/listen.js and js/jobs.js
const FIRST = {
  'robots.html': { rbNum: `Robot ${r.num} of ${ROBOTS.length}`, rbName: r.n, rbMeta: `${r.maker} · ${r.country}`, rbUse: r.use, rbFact: r.fact, rbWhy: w[0], rbInstead: w[1], rbLimit: w[2] },
  'listen.html': { liWhere: `${flag(c.cc)} ${c.n}, ${c.land}` },
  'jobs.html': { jTotal: COMPANIES.length },
};

const old = [];
for (const [page, texts] of Object.entries(FIRST)) {
  const file = join(ROOT, page), before = readFileSync(file, 'utf8');
  let s = before;
  for (const [id, text] of Object.entries(texts)) {
    const at = new RegExp(`(<(\\w+)[^>]*\\sid="${id}"[^>]*>)[^<]*(</\\2>)`);
    if (!at.test(s)) { console.error(`${page}: no simple element with the id ${id}`); process.exit(1); }
    s = s.replace(at, (_, open, tag, close) => open + esc(text) + close);
  }
  if (s !== before) { old.push(page); if (!process.argv.includes('--check')) writeFileSync(file, s); }
}
if (process.argv.includes('--check') && old.length) { console.error(`out of date, run node tools/first_view.mjs: ${old.join(', ')}`); process.exit(1); }
console.log(old.length ? `written: ${old.join(', ')}` : 'up to date');
