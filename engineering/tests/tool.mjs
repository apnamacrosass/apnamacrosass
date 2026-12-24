// The tool engineering/tools/build.mjs: is everything up to date, and do the pages follow new data? Also with texts that try to break them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, PAGES, SECTIONS, readData, serve, visit, ready, by } from './setup.mjs';

const build = (root, ...options) => spawnSync(process.execPath, [path.join(root, 'engineering/tools/build.mjs'), ...options], { encoding: 'utf8' });

const EVIL = '<img src=x onerror="window.broken=1"></option></noscript><script>window.broken=1</script> \'"&amp;';
const SCRIPT = 'javascript:window.broken=1';

/** The data with dangerous texts, links and ids, one entry less, and the others in the opposite order. */
function evilData(data) {
  const spoil = value => (typeof value === 'string' ? `${EVIL} ${value}` : Array.isArray(value) ? value.map(spoil) : value);
  for (const section of SECTIONS) {
    const { topics, entries } = data[section];
    for (const topic of topics) topic.name = spoil(topic.name);
    entries.reverse();
    if (entries.length > 1) entries.pop();
    for (const e of entries) {
      for (const key of ['name', 'maker', 'country', 'place', 'year', 'line', 'explain', 'how', 'parts', 'process', 'processNote', 'uses']) e[key] = spoil(e[key]);
      e.facts = e.facts.map(([label, value, number]) => [spoil(label), spoil(value), number]);
      e.photos = e.photos.map(photo => ({ ...photo, alt: spoil(photo.alt), by: spoil(photo.by), lic: spoil(photo.lic), licUrl: SCRIPT, page: SCRIPT }));
      if (e.photos.length) e.photos.unshift({ ...e.photos[0], src: 'https://example.com/photo.jpg' }); // not from Wikimedia: must not be used
      e.refs = e.refs.map(ref => ({ ...ref, title: spoil(ref.title), url: SCRIPT }));
      e.learn = e.learn.map(item => ({ title: spoil(item.title), url: SCRIPT }));
    }
    entries[0].id = '__proto__';
    if (entries[1]) entries[1].id = `words/../${EVIL}`;
  }
  data.videos.videos[0].tall = true;
  data.videos.groups = data.videos.groups.map(group => ({ ...group, name: spoil(group.name), line: spoil(group.line) }));
  data.videos.videos = data.videos.videos.map(video => ({ ...video, title: spoil(video.title), by: spoil(video.by), about: spoil(video.about), kind: spoil(video.kind) }));
  return data;
}

function copyOfThePages() {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'engineering-'));
  fs.cpSync(path.join(ROOT, 'engineering'), path.join(copy, 'engineering'), { recursive: true });
  for (const page of PAGES) fs.copyFileSync(path.join(ROOT, page), path.join(copy, page));
  return copy;
}

export const tests = {
  'the generated files and version numbers are up to date (build.mjs --check)': () => {
    const { status, stdout, stderr } = build(ROOT, '--check');
    assert.equal(status, 0, stdout + stderr);
  },

  'new data: the tool notices it, writes the files once, and texts are never read as HTML': async t => {
    const copy = copyOfThePages();
    let site;
    try {
      const before = readData(copy), gone = SECTIONS.filter(section => before[section].entries.length > 1).map(section => `engineering/generated/${section}.${before[section].entries[0].id}.json`);
      const data = evilData(before);
      for (const [name, content] of Object.entries(data)) fs.writeFileSync(path.join(copy, `engineering/data/${name}.json`), JSON.stringify(content));
      assert.equal(build(copy, '--check').status, 1, 'the check has to notice new data');
      const { status, stderr } = build(copy);
      assert.equal(status, 0, stderr);
      assert.match(build(copy).stdout, /Nothing to change/);
      assert.equal(build(copy, '--check').status, 0);
      for (const file of gone) assert.ok(!fs.existsSync(path.join(copy, file)), `${file} is not needed any more`);

      // without the page's security rules, so that only our own code protects the page
      for (const page of PAGES) { const file = path.join(copy, page); fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '')); }
      site = await serve(copy, ROOT);
      for (const name of PAGES) {
        const page = await ready(await visit({ ...t, url: site.url }, name));
        if (name !== 'engineering-videos.html') {
          const { entries } = data[name.replace('.html', '')];
          await page.click(`${by('entry', '__proto__')} h2 a`);
          for (const { id, name: title } of entries.slice(0, 5)) {
            await page.waitForSelector(`[data-detail]${by('id', id)}`);
            assert.equal(await page.textContent('[data-detail] h2'), title);
            await page.click('[data-next]');
          }
        } else {
          await page.click(by('video', data.videos.videos[0].id)); // the tall one
          await page.waitForTimeout(400);
          const { y, width, height } = await page.locator('iframe').boundingBox();
          assert.ok(height > width && y >= 0 && y + height <= 800, `a tall video is ${width} × ${height} at ${y}`);
        }
        const found = await page.evaluate(() => ({ broken: window.broken, images: document.querySelectorAll('img[src=x], [onerror]').length, links: [...document.querySelectorAll('a')].filter(a => a.protocol === 'javascript:').length, shown: document.querySelector('[data-list]').textContent.includes('<img src=x') }));
        assert.deepEqual(found, { broken: undefined, images: 0, links: 0, shown: true }, name);
        assert.deepEqual(page.errors, [], name);
      }
    } finally { site?.close(); fs.rmSync(copy, { recursive: true, force: true }); }
  },
};
