#!/usr/bin/env node
// Runs all tests of the engineering pages in about a minute:   node engineering/tests/run.mjs [part of a name]
// It needs Playwright with Chromium: export NODE_PATH=$(npm root -g). Nothing is loaded from other websites.
import { ROOT, serve, openBrowser, readData } from './setup.mjs';

const wanted = process.argv[2] ?? '', AT_ONCE = 3, all = [];
for (const name of ['data', 'tool', 'projects', 'videos', 'looks']) for (const [title, run] of Object.entries((await import(`./${name}.mjs`)).tests)) if (title.includes(wanted)) all.push({ title, run });

const site = await serve(ROOT), browser = await openBrowser(), start = Date.now(), waiting = [...all];
let failed = 0;
async function work() {
  for (let test; (test = waiting.shift());) {
    const opened = [], begin = Date.now();
    let problem = null;
    try { await test.run({ browser, url: site.url, opened, data: readData() }); } catch (error) { problem = error; failed++; }
    await Promise.all(opened.map(context => context.close().catch(() => {})));
    console.log(`${problem ? 'FAILED' : 'ok    '} ${test.title} (${((Date.now() - begin) / 1000).toFixed(1)} s)${problem ? `\n${String(problem.stack ?? problem).split('\n').slice(0, 14).map(line => '       ' + line).join('\n')}` : ''}`);
  }
}
await Promise.all(Array.from({ length: AT_ONCE }, work));
await browser.close();
site.close();
console.log(`\n${all.length - failed} of ${all.length} tests passed in ${Math.round((Date.now() - start) / 1000)} seconds.`);
process.exit(failed || !all.length ? 1 : 0);
