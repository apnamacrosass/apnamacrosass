#!/usr/bin/env node
// Makes everything on the engineering pages that comes from the data, and writes the version numbers behind "?v=".
//   node engineering/tools/build.mjs          write everything
//   node engineering/tools/build.mjs --check  only say whether everything is up to date (exit code 1 if not)
// Run it after every change in engineering/data, engineering/js or engineering/engineering.css. It is safe to run it many times.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECTIONS, hash, html, makeFiles, projectParts, videoParts } from './library.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = 'engineering/generated';
const exists = file => fs.existsSync(path.join(ROOT, file)), read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const database = Object.fromEntries([...SECTIONS, 'videos'].map(name => [name, JSON.parse(read(`engineering/data/${name}.json`))]));
const wanted = new Map(); // file → the text that it must have

/* ---------- small files from the database ---------- */
const files = makeFiles(database);
for (const [name, text] of Object.entries(files)) wanted.set(`${OUT}/${name}`, text);

/* ---------- one version for all styles and scripts: it changes when one of them changes ---------- */
const scripts = fs.readdirSync(path.join(ROOT, 'engineering/js')).filter(name => name.endsWith('.js')).sort().map(name => `engineering/js/${name}`);
const withoutVersion = file => read(file).replace(/(from '\.\/[\w-]+\.js)\?v=\w*'/g, "$1'");
const version = hash(['engineering/engineering.css', ...scripts].map(withoutVersion).join('\n'));
for (const file of scripts) wanted.set(file, withoutVersion(file).replace(/(from '\.\/[\w-]+\.js)'/g, `$1?v=${version}'`));

/** A script with everything that it imports, so that the browser can load all of them at the same time. */
function withImports(file, found = new Set()) {
  if (found.has(file)) return found;
  found.add(file);
  for (const [, name] of read(file).matchAll(/from '\.\/([\w-]+\.js)/g)) withImports(`engineering/js/${name}`, found);
  return found;
}

/* ---------- the three pages: the text between two marks is replaced, everything else stays ---------- */
function fill(file, text, name, content) {
  const start = `<!-- engineering ${name}: start -->`, end = `<!-- engineering ${name}: end -->`, from = text.indexOf(start), to = text.indexOf(end);
  if (from < 0 || to < from) throw new Error(`${file}: the marks "${start}" and "${end}" are missing`);
  return `${text.slice(0, from + start.length)}\n${content}\n${text.slice(to)}`;
}
function page(file, script, index, { picture, plain, ...parts }, noun) {
  const early = [ // things that the first view needs: the browser can ask for all of them at once
    picture && `<link rel="preconnect" href="${new URL(picture).origin}">`,
    `<link rel="preload" as="fetch" crossorigin="anonymous" id="en-index" href="${OUT}/${index}?v=${hash(files[index])}">`,
    picture && `<link rel="preload" as="image" fetchpriority="high" referrerpolicy="no-referrer" href="${html(picture)}">`,
    ...[...withImports(script)].map(name => `<link rel="modulepreload" href="${name}?v=${version}">`),
  ].filter(Boolean).join('\n');
  const noscript = `<noscript><p class="note info">Search, pictures and details need JavaScript. This is the plain list of all ${plain.length} ${noun}.</p>\n<ul class="en-plain">\n${plain.join('\n')}\n</ul></noscript>`;
  let text = read(file);
  for (const [name, content] of Object.entries({ early, ...parts, noscript })) text = fill(file, text, name, content);
  wanted.set(file, text.replace(/("engineering\/(?:engineering\.css|js\/[\w-]+\.js))(?:\?v=\w*)?"/g, `$1?v=${version}"`));
}
for (const section of SECTIONS) page(`${section}.html`, 'engineering/js/library.js', `${section}.json`, projectParts(database[section]), 'projects');
page('engineering-videos.html', 'engineering/js/videos.js', 'videos.json', videoParts(database.videos), 'videos');

/* ---------- compare, then write ---------- */
const changed = [...wanted].filter(([file, text]) => !exists(file) || read(file) !== text).map(([file]) => file);
const old = exists(OUT) ? fs.readdirSync(path.join(ROOT, OUT)).map(name => `${OUT}/${name}`).filter(file => !wanted.has(file)) : [];

console.log(`${SECTIONS.map(section => `${database[section].entries.length} ${section}`).join(', ')}, ${database.videos.videos.length} videos, version ${version}`);
if (process.argv.includes('--check')) {
  for (const file of changed) console.log('old:', file);
  for (const file of old) console.log('not needed any more:', file);
  if (changed.length + old.length) { console.log('Run: node engineering/tools/build.mjs'); process.exit(1); }
  console.log('Everything is up to date.');
} else {
  fs.mkdirSync(path.join(ROOT, OUT), { recursive: true });
  for (const file of changed) fs.writeFileSync(path.join(ROOT, file), wanted.get(file));
  for (const file of old) fs.unlinkSync(path.join(ROOT, file));
  console.log(changed.length + old.length ? `${changed.length} files written, ${old.length} old files removed` : 'Nothing to change.');
}
