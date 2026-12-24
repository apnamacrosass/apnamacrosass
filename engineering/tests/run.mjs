#!/usr/bin/env node
// All tests of the engineering pages:   export NODE_PATH=$(npm root -g) && node engineering/tests/run.mjs [part of a name]
// It checks the library (engineering/data), the builder, and the three pages in a real browser. The exit code is 0 when everything is right.
import { checkData } from './data.mjs';
import { browser, load, serve } from './site.mjs';
import pages from './pages.mjs';
import look from './look.mjs';
import builder from './build.mjs';

const start = Date.now(),
  only = process.argv[2] ?? '',
  tests = [],
  add = (name, run) => {
    if (name.includes(only)) tests.push({ name, run });
  };
let wrong = 0,
  checks = 0;
const { bad, odd } = checkData({ semiconductors: load('semiconductors'), humanoids: load('humanoids'), videos: load('videos') });
console.log(
  `${bad.length ? 'WRONG' : 'ok   '}  data: ${['semiconductors', 'humanoids'].map(s => `${load(s).entries.length} ${s}`).join(', ')}, ${load('videos').videos.length} videos`,
);
bad.forEach(x => console.log(`         ${x}`));
wrong += bad.length;
if (odd.length)
  console.log(`         please look at (this is no error): ${odd.slice(0, 12).join('; ')}${odd.length > 12 ? `; and ${odd.length - 12} more` : ''}`);
builder(add);
pages(add);
look(add);

const b = await browser(),
  site = await serve(),
  queue = [...tests];
async function worker() {
  for (let x; (x = queue.shift());) {
    const fails = [],
      t0 = Date.now(),
      open = [];
    let n = 0;
    const t = (ok, what) => {
      n++;
      if (!ok) fails.push(what);
    };
    t.calm = async p =>
      t(
        !p.log.errors.length && !p.log.unknown.length,
        `errors in the console or unknown addresses: ${[...p.log.errors, ...p.log.unknown].slice(0, 3)}`,
      );
    const mine = {
      newContext: async o => {
        const c = await b.newContext(o);
        open.push(c);
        return c;
      },
    };
    try {
      await x.run(t, mine, site.url);
    } catch (e) {
      fails.push(`stopped: ${String(e.message).split('\n').slice(0, 3).join(' ')} ${String(e.stack).match(/tests\/\w+\.mjs:\d+/)?.[0] ?? ''}`);
    }
    await Promise.all(open.map(c => c.close().catch(() => {})));
    checks += n;
    wrong += fails.length;
    console.log(`${fails.length ? 'WRONG' : 'ok   '}  ${x.name} (${n} checks, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    fails.slice(0, 8).forEach(f => console.log(`         ${f}`));
    if (fails.length > 8) console.log(`         … and ${fails.length - 8} more`);
  }
}
await Promise.all([worker(), worker(), worker()]);
await b.close();
site.close();
console.log(
  `${wrong ? `${wrong} WRONG` : 'Everything is right'}: ${tests.length} tests, ${checks} checks, ${Math.round((Date.now() - start) / 1000)} seconds`,
);
process.exit(wrong ? 1 : 0);
