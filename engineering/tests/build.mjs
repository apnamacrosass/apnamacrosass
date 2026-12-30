// The builder: the pages fit the data, a second run changes nothing, and text from the data can never become part of the page's code.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../tools/build.mjs';
import { load, read, ROOT, SECTIONS, serve, visit } from './site.mjs';

const TOOL = 'engineering/tools/build.mjs',
  DATA = /<script type="application\/ld\+json">(.*?)<\/script>/gs, // what search engines read (tools/seo.py): data, not code
  scripts = html => (html.replace(DATA, '').match(/<script/g) ?? []).length,
  text = html =>
    html
      .replace(/<(style|script)[\s\S]*?<\/\1>/g, ' ')
      .replace(/<[^>]*>/g, '')
      .replace(/&(lt|gt|quot|amp);/g, (_, x) => ({ lt: '<', gt: '>', quot: '"', amp: '&' })[x])
      .replace(/\s+/g, ' ');
const start = (tool, args, cwd) =>
  new Promise(ok => {
    execFile(tool, args, { cwd }, (e, out, err) => ok({ status: e ? e.code || 1 : 0, out, err }));
  }); // the other tests go on meanwhile
export default function (test) {
  test('the pages belong to the data', async t => {
    for (const [f, s] of build(read)) t(read(f) === s, `${f} is old: run  python3 tools/build.py`);
  });

  test('the plain page of each project', async t => {
    for (const sec of SECTIONS)
      for (const e of load(sec).entries) {
        const s = read(`engineering/${sec}/${e.id}.html`);
        if (!s) {
          t(false, `${sec}/${e.id}.html is missing`);
          continue;
        }
        const has = text(s);
        const gone = [
          e.name,
          e.maker,
          e.line,
          ...e.country,
          ...e.explain,
          ...e.how,
          ...e.parts.flat(),
          ...(e.process ?? [e.processNote]),
          ...e.uses,
          ...e.facts.flatMap(f => [f[0], String(f[1])]),
          ...e.photos.map(p => p.by),
          ...e.refs.map(r => r.title),
          ...e.learn.map(r => r.title),
        ].filter(x => !has.includes(x.replace(/\s+/g, ' ').trim()));
        t(!gone.length, `${e.id}: missing ${JSON.stringify(gone).slice(0, 200)}`);
        t(scripts(s) === 2 && s.includes("default-src 'none'"), `${e.id}: strict rules, two scripts (colours and voice)`);
        const data = [...s.matchAll(DATA)].map(m => JSON.parse(m[1])['@graph'].map(x => x['@type']));
        t(data.length === 1 && ['TechArticle', 'BreadcrumbList'].every(x => data[0].includes(x)), `${e.id}: its data for search engines`);
        t(/<a class="brand"[^>]* aria-label="/.test(s), `${e.id}: the logo has a name on a phone too`);
        for (const [, a] of s.matchAll(/(?:href|src)="(\.\.?\/[^"#?]*)/g))
          t(fs.existsSync(path.join(ROOT, 'engineering', sec, a)), `${e.id}: ${a} does not exist`);
      }
    for (const f of [...SECTIONS.map(s => `${s}.html`), 'engineering-videos.html']) {
      const s = read(f);
      for (const [, a] of s.matchAll(/(?:href|src|data-src|data-films-src)="(?!https?:|#|mailto:|data:)([^"#?]+)/g))
        t(fs.existsSync(path.join(ROOT, a)), `${f}: ${a} does not exist`);
      t(!/<script(?![^>]*\ssrc=)/.test(s.replace(DATA, '')) && s.includes('Content-Security-Policy'), `${f}: rules, and no script inside the page`);
    }
  });

  test('the library without internet', async t => {
    // "Save the website" keeps every project (tools/offline_files.mjs)
    const kept = new Set(JSON.parse(read('js/ai/offline-files.json')).files);
    for (const sec of SECTIONS) {
      const gone = [`${sec}.html`, `engineering/search/${sec}.json`, ...load(sec).entries.map(e => `engineering/${sec}/${e.id}.json`)].filter(
        f => !kept.has(f),
      );
      t(!gone.length, `${sec}: not in js/ai/offline-files.json, run  node tools/offline_files.mjs: ${gone.slice(0, 5)}`);
    }
  });

  test('the frame of the website', async t => {
    const part = (s, tag) => s.match(new RegExp(`<${tag} class="p(top|foot)"[\\s\\S]*?</${tag}>`))?.[0] ?? '',
      bare = s => s.replace(/<[^>]+>/g, x => x.replace(/ (class|aria-current)="[^"]*"/g, '')),
      shop = read('shop.html'),
      own = /<(link|script)[^>]*(?:href|src)="((?:css|js)\/(?!shop|currency)[^"]*|manifest[^"]*|assets[^"]*)"/g;
    for (const f of [...SECTIONS.map(s => `${s}.html`), 'engineering-videos.html']) {
      const s = read(f),
        of = x => [...x.matchAll(own)].map(m => m[2]);
      t(part(s, 'footer') === part(shop, 'footer') && part(shop, 'footer').length > 500, `${f}: the footer of the other pages`);
      t(
        bare(part(s, 'header')) === bare(part(shop, 'header')) && part(shop, 'header').length > 500,
        `${f}: the header and the menu of the other pages`,
      );
      t(
        of(shop).every(x => of(s).includes(x)),
        `${f}: styles, scripts and icons of the website`,
      );
      t(
        s.includes('class="skip"') && (s.match(/<h1/g) ?? []).length === 1 && (s.match(/<title>/g) ?? []).length === 1 && /<html lang="en">/.test(s),
        `${f}: one title, one heading, language, link to the content`,
      );
    }
  });

  test('three tools, twice', async t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'engineering-')),
      put = (f, s) => {
        fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
        fs.writeFileSync(path.join(dir, f), s);
      };
    try {
      // a copy of what the tools write; the rest is only linked, because the menu leaves out links to files that are not there
      for (const f of fs.readdirSync(ROOT).filter(x => !x.startsWith('.')))
        if (/\.(html|xml|txt)$|^(css|js|tools|engineering)$/.test(f)) fs.cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
        else fs.symlinkSync(path.join(ROOT, f), path.join(dir, f));
      const all = () =>
        Object.fromEntries(
          ['.', 'engineering/css', 'engineering/js', 'engineering/search', ...SECTIONS.map(s => `engineering/${s}`)]
            .filter(x => fs.existsSync(path.join(dir, x)))
            .flatMap(x =>
              fs
                .readdirSync(path.join(dir, x))
                .filter(f => /\.(html|js|css|json)$/.test(f))
                .map(f => [path.join(x, f), fs.readFileSync(path.join(dir, x, f), 'utf8')]),
            ),
        );
      const tool = (...a) => start(process.execPath, [path.join(dir, TOOL), ...a], dir),
        run = async () => {
          for (const r of [
            await tool(),
            await start('python3', [path.join(dir, 'tools/nav.py')], dir),
            await start('python3', [path.join(dir, 'tools/seo.py')], dir),
            await start('python3', [path.join(dir, 'tools/security.py')], dir),
          ])
            t(r.status === 0, `a tool stopped: ${r.err}`);
        };
      const old = all();
      await run();
      const one = all(),
        diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(f => a[f] !== b[f]);
      t(!diff(old, one).length, `on finished pages the tools change nothing: ${diff(old, one)}`);
      for (const f of ['semiconductors.html', 'humanoids.html', 'engineering-videos.html']) fs.unlinkSync(path.join(dir, f));
      for (const s of SECTIONS) fs.rmSync(path.join(dir, 'engineering', s), { recursive: true });
      t((await tool('--check')).status === 1, '--check notices missing pages');
      await run();
      const two = all(),
        dateless = files => Object.fromEntries(Object.entries(files).map(([f, s]) => [f, s.replace(/,"datePublished":"[\d-]+","dateModified":"[\d-]+"/, '')]));
      // the days come from git, and there is none here
      t(!diff(dateless(one), dateless(two)).length, `from nothing to the same pages: ${diff(dateless(one), dateless(two))}`);
      t((await tool('--check')).status === 0, '--check is content, and the site’s tools do not disturb it');
      await run();
      t(!diff(two, all()).length, 'a second run changes nothing');
      const f = 'engineering/data/semiconductors.json',
        d = JSON.parse(fs.readFileSync(path.join(dir, f))),
        away = d.entries.shift();
      d.entries[0].name = 'A new name';
      put(f, JSON.stringify(d));
      t((await tool('--check')).status === 1, '--check notices new data');
      await run();
      const now = all();
      t(
        ['html', 'json'].every(x => one[`engineering/semiconductors/${away.id}.${x}`] && !now[`engineering/semiconductors/${away.id}.${x}`]) &&
          !now['semiconductors.html'].includes(`data-entry="${away.id}"`),
        'the page and the data of a removed project go away',
      );
      t(
        now['semiconductors.html'].includes('A new name') &&
          now['semiconductors.html'].includes(`${d.entries.length} of ${d.entries.length} projects`) &&
          (await tool('--check')).status === 0,
        'new data is on the page',
      );
      for (const x of [/search\/semiconductors\.json\?v=\w+/, /data-v="\w+"/])
        t(
          now['semiconductors.html'].match(x)[0] !== two['semiconductors.html'].match(x)[0],
          `new data has a new address, so nobody sees an old copy: ${x}`,
        );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('text that wants to be code', async (t, b) => {
    const evil = [
        `"><img src=x onerror="window.bad=1">`,
        `'><svg onload=window.bad=2>`,
        `</title></script><script>window.bad=3</script>`,
        `$& $1 $\` <!-- engineering: end --> </main> &lt;b&gt;`,
        `" onmouseover="window.bad=4" x="`,
      ],
      E = i => evil[i % evil.length],
      bad = 'javascript:window.bad=5';
    const file = Object.fromEntries([...SECTIONS, 'videos'].map(s => [s, load(s)])),
      base = file.semiconductors.entries.find(e => e.photos.length && e.videos.length) ?? file.semiconductors.entries[0],
      v = file.videos.videos[0];
    const odd = {
      ...base,
      id: `a"b<c>/../é ' &`,
      name: E(0),
      maker: E(1),
      country: [E(4), 'France'],
      place: E(2),
      year: E(3),
      line: E(2),
      explain: evil,
      how: evil,
      parts: [[E(0), E(1)]],
      process: null,
      processNote: E(2),
      uses: evil,
      facts: [
        [E(0), E(1), 1],
        [E(3), E(4), 99],
      ],
      videos: [v.id, 'nothere0000'],
      photos: [
        { ...base.photos[0], alt: E(0), by: E(1), lic: E(2), licUrl: bad, page: bad },
        { ...base.photos[0], src: 'https://example.com/a.jpg' },
        { ...base.photos[0], src: 'javascript:1' },
      ],
      refs: [
        { kind: '__proto__', title: E(0), url: bad },
        { kind: E(1), title: E(2), url: `https://example.com/"><script>window.bad=6</script>` },
      ],
      learn: [{ title: E(3), url: 'data:text/html,<script>window.bad=7</script>' }],
    };
    const poor = { id: 'poor', name: 'Only a name', kind: 'lab' };
    file.semiconductors.topics[0].name = E(0);
    file.semiconductors.entries = [odd, poor, ...file.semiconductors.entries.slice(0, 3)];
    Object.assign(v, { title: E(0), by: E(1), about: E(2), entries: [odd.id, 'no-such-project'] });
    file.videos.groups[0].line = E(0);
    file.videos.videos[1].id = '"><script>';
    file.videos.videos = file.videos.videos.slice(0, 5);
    const over = new Map(Object.entries(file).map(([s, d]) => [`engineering/data/${s}.json`, JSON.stringify(d)])),
      made = build(f => over.get(f) ?? read(f)),
      s = await serve(new Map([...over, ...made])),
      own = build(read);
    try {
      // the data files are only ever set as text by the browser, which is looked at below
      for (const [f, x] of made)
        if (!f.endsWith('.json')) {
          t(!/<[a-z][^>]*(\son\w+\s*=|window\.bad)/i.test(x.replace(/="[^"]*"/g, '=""')) && !/href="(javascript|data):/i.test(x), `${f}: escaped`);
          t(
            !f.endsWith('.html') || scripts(x) === scripts(own.get(f) ?? own.get('engineering/semiconductors/' + base.id + '.html')),
            `${f}: no script was added`,
          );
        }
      t(![...made.keys()].some(f => /\.\.|[<>"' ]/.test(f)), 'an odd id cannot leave its folder');
      const p = await visit(b, `${s.url}semiconductors.html#e=${encodeURIComponent(odd.id)}`);
      await p.waitForSelector('[data-detail]');
      const r = await p.evaluate(() => ({
        id: document.querySelector('[data-detail]').dataset.id,
        title: document.querySelector('#en-title').textContent,
        links: [...document.querySelectorAll('main a, dialog a')].map(a => a.protocol).filter(x => !/^https?:$/.test(x)),
        hosts: [...document.querySelectorAll('main img, dialog img')].map(i => new URL(i.src).hostname),
      }));
      t(r.id === odd.id && r.title === odd.name, 'the text is shown letter by letter');
      t(!r.links.length, `only web addresses become links: ${r.links}`);
      t(
        r.hosts.every(x => /wikimedia\.org$|ytimg\.com$/.test(x)),
        'pictures only from the two hosts',
      );
      await p.click('[data-next]');
      await p.waitForSelector('[data-detail][data-id="poor"]');
      await p.keyboard.press('Escape');
      await p.waitForFunction(() => !location.hash);
      await p.fill('[data-search]', 'window.bad');
      await p.waitForTimeout(150);
      t(await p.isVisible('[data-entry] >> nth=0'), 'and it can be searched');
      for (const f of ['engineering-videos.html', [...made.keys()].find(x => /semiconductors\/a_/.test(x))]) {
        await p.goto(s.url + f, { waitUntil: 'load' });
        await p.mouse.move(300, 300);
        t(!(await p.evaluate(() => window.bad)), `${f}: nothing ran`);
      }
      await p.goto(`${s.url}engineering-videos.html?2`);
      await p.click('[data-video]');
      await p.click('[data-group] >> nth=1');
      t(!(await p.evaluate(() => window.bad)), 'nothing ran');
      await t.calm(p);
    } finally {
      s.close();
    }
  });
}
