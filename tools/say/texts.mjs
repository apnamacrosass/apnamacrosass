// Collects what the voice of the page (js/hear) reads on every page: node tools/say/texts.mjs http://127.0.0.1:PORT/ OUT.json [page …]
// Needs Playwright (only for this tool). Every page is opened twice, on two different days and in two widths: what is not the same in both
// (dates, prices, random picks) is left out. The voice of the device or the small voice speaks those sentences.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import * as S from '../../js/spoken.js';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright'), [,, base, out, ...only] = process.argv, root = new URL('../../', import.meta.url);
const pages = only.length ? only : [...fs.readdirSync(root).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5)), ...['semiconductors', 'humanoids'].flatMap(d => fs.readdirSync(new URL(`engineering/${d}/`, root)).filter(f => f.endsWith('.html')).map(f => `engineering/${d}/${f.slice(0, -5)}`))];
const browser = await chromium.launch(), all = {}; let next = 0;
// down to the end and back: many parts of a page are only made when they come near
const through = async p => { for (let i = 1; i <= 12; i++) { await p.evaluate(k => scrollTo(0, document.documentElement.scrollHeight * k), i / 12); await p.waitForTimeout(150); } let old = -1; for (let i = 0; i < 12; i++) { const now = await p.evaluate(() => document.body.innerText.length); if (now === old) break; old = now; await p.waitForTimeout(600); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); };
async function read(page, day, width) {
  const c = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block', timezoneId: 'Asia/Kolkata' }), p = await c.newPage(); await p.clock.setFixedTime(new Date(day)); await p.route(u => u.origin !== new URL(base).origin, r => r.abort());
  await p.goto(`${base}${page}.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500); await through(p); const list = await p.evaluate(async from => (await import(`${from}js/hear/text.js`)).sentences().filter(s => s.lang !== 'ja').map(s => `${s.lang}|${s.text}`), base); await c.close(); return list;
}
await Promise.all([0, 1, 2].map(async () => { while (next < pages.length) { const page = pages[next++]; try { const a = await read(page, '2026-12-30T06:00:00Z', 1366), b = new Set(await read(page, '2027-03-11T15:00:00Z', 390)), seen = new Set(); all[page] = a.filter(t => b.has(t) && !seen.has(t) && seen.add(t)); } catch (e) { console.log(page, e.message.split('\n')[0]); } } }));
await browser.close(); fs.writeFileSync(out, JSON.stringify(Object.fromEntries(Object.keys(all).sort().map(k => [k, all[k].map(t => [S.key(t.slice(3), t.slice(0, 2)), t.slice(0, 2), t.slice(3)])]))));
let n = 0, l = 0; for (const [k, v] of Object.entries(all)) { const x = v.join('').length; n += v.length; l += x; if (!k.startsWith('eng') || only.length) console.log(k.padEnd(20), String(v.length).padStart(4), 'sentences', String(x).padStart(6), 'letters'); } console.log('all', n, 'sentences', l, 'letters', (l / 15.5 / 60).toFixed(0), 'min');
