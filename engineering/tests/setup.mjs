// What all tests need: the data, a small web server, and a browser that never talks to other websites.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SECTIONS = ['semiconductors', 'humanoids'];
export const PAGES = [...SECTIONS.map(name => `${name}.html`), 'engineering-videos.html'];
export const readData = (root = ROOT) => Object.fromEntries([...SECTIONS, 'videos'].map(name => [name, JSON.parse(fs.readFileSync(path.join(root, `engineering/data/${name}.json`), 'utf8'))]));

const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json' };

/** Serves the website from a sub-folder, like GitHub Pages does. A file is looked up in the folders one after the other. */
export async function serve(...folders) {
  const base = '/apnamacrosass/';
  const server = http.createServer((request, answer) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    const file = name.startsWith(base) && folders.map(folder => path.join(folder, name.slice(base.length) || 'index.html')).find(f => folders.some(folder => f.startsWith(folder)) && fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) { answer.writeHead(404); answer.end(); return; }
    answer.writeHead(200, { 'Content-Type': `${TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream'}; charset=utf-8` });
    fs.createReadStream(file).pipe(answer);
  });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  return { url: `http://127.0.0.1:${server.address().port}${base}`, close: () => server.close() };
}

export function openBrowser() {
  const require = createRequire(import.meta.url);
  try { return require('playwright').chromium.launch(); } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    return require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')).chromium.launch();
  }
}

const PICTURE = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="375"><rect width="500" height="375" fill="#789"/></svg>';

/**
 * Opens an address in a window of its own. page.outside: addresses of other websites that the page asked for. page.errors: its error messages.
 * pictures: 'load' or 'fail'. Every other option goes to Playwright.
 */
export async function visit({ browser, url, opened }, address, { width = 1280, height = 800, theme = 'dark', pictures = 'load', ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block', ...options });
  opened.push(context);
  await context.addInitScript(name => localStorage.setItem('apnama-theme', name), theme);
  const page = Object.assign(await context.newPage(), { outside: [], errors: [] });
  page.setDefaultTimeout(8000);
  await context.route(address => !address.href.startsWith(new URL(url).origin) && address.protocol.startsWith('http'), route => {
    const { hostname, href } = new URL(route.request().url());
    page.outside.push(href);
    if (/^(upload|thumb)\.wikimedia\.org$|^i\.ytimg\.com$/.test(hostname)) return pictures === 'fail' ? route.abort() : route.fulfill({ contentType: 'image/svg+xml', body: PICTURE });
    if (hostname === 'www.youtube-nocookie.com') return route.fulfill({ contentType: 'text/html', body: '<title>Player</title>' });
    if (hostname === 'fonts.googleapis.com') return route.fulfill({ contentType: 'text/css', body: '' });
    page.errors.push(`asked for something from ${hostname}`);
    return route.abort();
  });
  page.on('pageerror', error => page.errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error') page.errors.push(message.text()); });
  await page.goto(url + address);
  return page;
}

/** Waits until the list and all words for the search are there. */
export async function ready(page) {
  await page.waitForFunction(() => document.querySelector('.en-ready:not(.en-first)') && document.querySelector('[data-count]').textContent);
  await page.waitForLoadState('networkidle');
  return page;
}

/** From now on every file of the list and of the projects takes a while, like on a slow connection. */
export const slowFiles = (page, ms) => page.route('**/generated/**', async route => { await new Promise(done => setTimeout(done, ms)); await route.continue().catch(() => { /* the page was closed */ }); });

/** The ids of the cards that can be seen now, in their order on the page. */
export const visibleCards = page => page.evaluate(() => [...document.querySelectorAll('[data-list] > li')].filter(card => card.offsetParent).map(card => card.dataset.entry ?? card.querySelector('[data-video]').dataset.video));

/** A selector for one card, button or video by its id. */
export const by = (name, id) => `[data-${name}=${JSON.stringify(id)}]`;

/* ---------- a second, simple version of the search, only from the contract: the page must find the same ---------- */
const simple = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function searchLikeThePage(items, fields, query) {
  const wanted = simple(query).split(/\s+/).filter(Boolean);
  return items.filter(item => { const text = simple(fields(item).flat(Infinity).join(' ')); return wanted.every(word => text.includes(word)); }).map(item => item.id);
}

/** Words to search for: single words of all fields, two words of one entry, big letters, letters with and without accents. */
export function searchWords(items, fields, number = 40) {
  const pick = (list, i) => list[(i * 7919) % list.length], result = new Set();
  for (let i = 0; i < number; i++) {
    const item = pick(items, i), all = fields(item), words = [all[i % all.length], all[(i + 3) % all.length]].map(field => pick([field].flat(Infinity).join(' ').split(/[^\p{L}]+/u).filter(word => word.length > 2), i)).filter(Boolean);
    if (words.length) result.add([words[0], words.join(' '), words[0].toUpperCase(), simple(words.at(-1))][i % 4]);
  }
  const accent = items.flatMap(item => fields(item).flat(Infinity)).join(' ').split(/[^\p{L}]+/u).filter(word => /[à-ž]/i.test(word) && /^[a-z]+$/.test(simple(word))).slice(0, 4);
  for (const word of accent) { result.add(word); result.add(simple(word)); }
  return [...result];
}
