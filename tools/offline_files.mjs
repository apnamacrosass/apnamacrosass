// Writes js/ai/offline-files.json: the files that the "Save the website" button and the service worker (sw.js) keep for
// use without internet. It follows the links from page to script to script, so nothing is forgotten.
//   node tools/offline_files.mjs          write the list
//   node tools/offline_files.mjs --check  only say whether the list is up to date
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = 'js/ai/offline-files.json';
// saved on the first visit already, so that help is there without internet too
const FIRST = ['offline.html', 'assistant.html', 'safety.html'];
const LATER = 'js/ai/engineering-index.json'; // the assistant asks it only when the main list has no answer: it comes with the whole website
// needs the internet anyway, or is too big: AI program (saved with the AI), map, videos, sounds and the lists of the recorded voices, photos of the lessons
const NEVER = /^(?:js\/vendor\/(?:ai|maplibre)\/|data\/say\/(?!hello\/)|js\/hear\/intro\.js|assets\/(?:hub|people|tunes)\/|videos\/|server\/|db\/|tools\/|node_modules\/|sw\.js)|\.(?:mp4|webm|mp3|m4a|ogg|zip|md|py|sql)$/;
const EXT = /\.(?:html|js|mjs|css|json|svg|png|jpg|jpeg|webp|webmanifest|ico|wasm|dat|glb|woff2)$/;
const has = f => EXT.test(f) && !NEVER.test(f) && !f.startsWith('..') && fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).isFile();
function like(dir, pattern) { // '../data/sos/${l}.js' → every file it can mean
  const p = path.posix.normalize(path.posix.join(dir, pattern.replace(/\$\{[^}]*\}/g, '\u0001'))), d = path.posix.dirname(p); if (d.includes('\u0001') || !fs.existsSync(path.join(ROOT, d))) return [];
  const r = new RegExp('^' + path.posix.basename(p).split('\u0001').map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\w.-]+') + '$'); return fs.readdirSync(path.join(ROOT, d)).filter(f => r.test(f)).map(f => path.posix.join(d, f));
}
function follow(start, seen) {
  const todo = [...start];
  for (let f; (f = todo.shift()) !== undefined;) {
    if (seen.has(f) || !has(f)) continue; seen.add(f); if (!/\.(?:html|js|mjs|css|webmanifest)$/.test(f)) continue;
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8'), dir = path.posix.dirname(f), found = new Set();
    if (f.endsWith('.html')) for (const m of t.matchAll(/(?:src|href)="([^"#?:]+)(?:[?#][^"]*)?"/g)) found.add(m[1].replace(/\.html$/, '.json')); // not the other pages, but the data file beside a page if it has one (engineering/)
    if (f.endsWith('.css')) for (const m of t.matchAll(/url\(["']?([^"')#?:]+)/g)) found.add(path.posix.join(dir, m[1]));
    if (/js$/.test(f)) for (const m of t.matchAll(/(["'`])((?:\.{1,2}\/)?[\w$@{}./()[\]-]+\.(?:js|mjs|json|css|svg|png|jpg|webp|wasm))(?:\?[^"'`]*)?\1/g)) { if (m[1] === '`' && m[2].includes('${')) like(dir, m[2]).concat(like('.', m[2])).forEach(x => found.add(x)); else { found.add(path.posix.normalize(path.posix.join(dir, m[2]))); found.add(path.posix.normalize(m[2])); } }
    for (const x of found) if (!x.endsWith('.html')) todo.push(x);
  }
  return seen;
}
const first = follow([...FIRST, OUT], new Set()); first.delete(OUT); first.delete(LATER); const later = [...first].filter(f => /^(?:js\/voice|data\/say)\//.test(f)); for (const f of later) first.delete(f); // the small voice (1.4 MB) and the introductions of all pages: only with "Save the website", not on every first visit
const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')), all = follow([...pages, LATER, ...later], new Set(first)); all.delete(OUT);
const files = [...first, ...[...all].filter(f => !first.has(f)).sort()], size = l => l.reduce((a, f) => a + fs.statSync(path.join(ROOT, f)).size, 0);
// the size that visitors read before they press "Save the website" has to be true
const said = [Number(/SITE_MB = (\d+)/.exec(fs.readFileSync(path.join(ROOT, 'js/ai/offline.js'), 'utf8'))?.[1]), Number(/id="svTxt">About (\d+) MB/.exec(fs.readFileSync(path.join(ROOT, 'assistant.html'), 'utf8'))?.[1])], real = Math.round(size(files) / 1e6);
if (said.some(n => n !== real)) { console.log(`The website has about ${real} MB, but js/ai/offline.js says ${said[0]} and assistant.html says ${said[1]}: write ${real} in both.`); process.exit(1); }
const text = JSON.stringify({ first: first.size, files }, null, 0).replace(/","/g, '",\n"') + '\n', file = path.join(ROOT, OUT), old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
console.log(`${files.length} files, ${(size(files) / 1e6).toFixed(1)} MB; on the first visit ${first.size} files, ${(size([...first]) / 1e6).toFixed(2)} MB`);
if (process.argv.includes('--big')) console.log([...files].map(f => [fs.statSync(path.join(ROOT, f)).size, f]).sort((a, b) => b[0] - a[0]).slice(0, 25).map(x => `${(x[0] / 1e3).toFixed(0)} KB ${x[1]}`).join('\n'));
if (process.argv.includes('--check')) { if (old !== text) { console.log('The list is old: run node tools/offline_files.mjs'); process.exit(1); } console.log('up to date'); } else fs.writeFileSync(file, text);
