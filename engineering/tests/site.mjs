// What the tests share: the website on a local address, stand-ins for everything outside, and a browser.
// No test loads a real picture, video or font: outside addresses are answered here, or refused and reported.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const read = f => {
  try {
    return fs.readFileSync(path.join(ROOT, f), 'utf8');
  } catch {
    return null;
  }
};
export const load = f => JSON.parse(read(`engineering/data/${f}.json`));
export const SECTIONS = ['semiconductors', 'humanoids'];

const TYPES = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  webmanifest: 'application/manifest+json',
};
// other: Map file → text that is served instead of the file on the disk
export async function serve(other = new Map()) {
  const base = '/apnamacrosass/'; // the website lives in a folder on GitHub Pages too
  const s = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname),
      f = p.startsWith(base) ? p.slice(base.length) || 'index.html' : null,
      at = f && path.join(ROOT, f);
    const body =
      f === null
        ? null
        : (other.get(f) ?? (at.startsWith(ROOT) && fs.statSync(at, { throwIfNoEntry: false })?.isFile() ? fs.readFileSync(at) : null));
    r.writeHead(body === null ? 404 : 200, { 'Content-Type': `${TYPES[f?.split('.').pop()] ?? 'application/octet-stream'}; charset=utf-8` });
    r.end(body ?? 'not found');
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return {
    url: `http://127.0.0.1:${s.address().port}${base}`,
    close: () => {
      s.closeAllConnections();
      s.close();
    },
  };
}

export async function browser() {
  let play;
  for (const from of [import.meta.url, `${process.env.NODE_PATH ?? ''}/`, '/opt/node22/lib/node_modules/']) {
    try {
      play = createRequire(from)('playwright');
      break;
    } catch {
      /* look in the next folder */
    }
  }
  if (!play) throw Error('Playwright was not found. Please run:  export NODE_PATH=$(npm root -g)');
  return play.chromium.launch();
}

const sizes = new Map(
  SECTIONS.flatMap(s =>
    load(s).entries.flatMap(e =>
      e.photos.flatMap(p => [
        [p.src, [p.w, p.h]],
        [p.src.replace('/500px-', '/960px-'), [960, Math.round((960 * p.h) / p.w)]],
      ]),
    ),
  ),
);
const paint = ([w, h]) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#7a8"/></svg>`;
// A page with its log. o: w, h, js, bg (dark, white, blue), lost (pictures do not load), slow (milliseconds for the data), less (reduced motion), sharp (screen dots for one px)
export async function visit(b, url, o = {}) {
  const { w = 1366, h = 900, js = true, bg, lost = false, slow = 0, less = false, sharp = 1 } = o,
    log = { outside: [], unknown: [], errors: [], data: [] },
    touch = w < 700;
  const c = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: sharp,
    javaScriptEnabled: js,
    hasTouch: touch,
    isMobile: touch,
    serviceWorkers: 'block',
    reducedMotion: less ? 'reduce' : 'no-preference',
  });
  c.setDefaultTimeout(8000);
  if (js)
    await c.addInitScript(x => {
      if (x) localStorage['apnama-theme'] = x;
      window.shift = 0;
      new PerformanceObserver(l => {
        for (const e of l.getEntries()) window.shift += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    }, bg);
  await c.route(
    u => u.hostname !== '127.0.0.1',
    r => {
      const u = new URL(r.request().url()),
        host = u.hostname;
      log.outside.push(u.href);
      if (/^(upload|thumb)\.wikimedia\.org$|^i\.ytimg\.com$/.test(host))
        return lost
          ? r.abort()
          : r.fulfill({ contentType: 'image/svg+xml', body: paint(host === 'i.ytimg.com' ? [480, 360] : (sizes.get(u.href) ?? [500, 375])) });
      if (host === 'www.youtube-nocookie.com') return r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>player</title><p>player' });
      if (host === 'fonts.googleapis.com') return r.fulfill({ contentType: 'text/css', body: '' });
      if (host === 'fonts.gstatic.com') return r.fulfill({ status: 204, body: '' });
      log.unknown.push(u.href);
      return r.abort();
    },
  );
  await c.route(
    u => /\/engineering\/(data|search|semiconductors|humanoids)\/[^/]*\.json$/.test(u.pathname),
    async r => {
      log.data.push(r.request().url());
      if (log.cut) return r.abort();
      if (slow) await new Promise(x => setTimeout(x, slow));
      return r.continue().catch(() => {});
    },
  );
  const p = await c.newPage();
  p.log = log;
  p.on('pageerror', e => log.errors.push(`${e.message}`));
  p.on('console', m => {
    if (m.type() === 'error') log.errors.push(m.text());
  });
  if (url) await p.goto(url, { waitUntil: 'load' });
  return p;
}
