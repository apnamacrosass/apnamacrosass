// How engineering-videos.html behaves. All numbers and ids come from the data.
import assert from 'node:assert/strict';
import { SECTIONS, visit, ready, by, visibleCards, searchLikeThePage, searchWords } from './setup.mjs';

const PAGE = 'engineering-videos.html';
const LABELS = { maker: 'Official maker', university: 'University', research: 'Research institute', museum: 'Museum', agency: 'Space agency', press: 'Press', community: 'Community' };
const flat = text => text.replace(/\s+/g, ' ').trim();
const usedBy = (data, video) => SECTIONS.flatMap(section => data[section].entries.filter(entry => entry.videos.includes(video.id)).map(entry => ({ page: `${section}.html`, id: entry.id, name: entry.name })));

export const tests = {
  'videos: every video has cover, title, channel, kind and links to its entries': async t => {
    const page = await ready(await visit(t, PAGE)), { videos } = t.data.videos;
    assert.deepEqual(await visibleCards(page), videos.map(video => video.id));
    assert.equal(await page.textContent('[data-count]'), `${videos.length} of ${videos.length} videos`);
    const cards = await page.evaluate(() => [...document.querySelectorAll('[data-list] > li')].map(card => { const button = card.querySelector('button[data-video]'), img = button.querySelector('img'); return { text: button.innerText.replace(/\s+/g, ' '), about: card.innerText.replace(/\s+/g, ' '), cover: img.getAttribute('src'), size: `${img.getAttribute('width')}x${img.getAttribute('height')}`, links: [...card.querySelectorAll('a')].map(a => a.getAttribute('href')) }; }));
    videos.forEach((video, i) => {
      for (const part of [video.title, video.by, LABELS[video.kind]]) assert.ok(cards[i].text.includes(flat(part)), `${video.id}: “${part}” is missing`);
      assert.ok(cards[i].about.includes(flat(video.about)));
      assert.deepEqual([cards[i].cover, cards[i].size], [`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`, '480x360']);
      assert.deepEqual(cards[i].links, [...usedBy(t.data, video).map(entry => `${entry.page}#e=${entry.id}`), `https://www.youtube.com/watch?v=${video.id}`]);
    });
    assert.deepEqual(page.outside.filter(url => url.includes('youtube-nocookie')), []);
    assert.deepEqual(page.errors, []);
  },

  'videos: groups, kinds and search filter the list': async t => {
    const page = await ready(await visit(t, PAGE)), { groups, videos } = t.data.videos, ids = test => videos.filter(test).map(video => video.id);
    for (const { id, name, line } of groups) {
      const wanted = ids(video => video.groups.includes(id));
      assert.equal(flat(await page.innerText(by('group', id))), flat(`${name} ${wanted.length}`));
      await page.click(by('group', id));
      assert.deepEqual(await visibleCards(page), wanted, name);
      assert.equal(await page.getAttribute(by('group', id), 'aria-pressed'), 'true');
      assert.equal(flat(await page.innerText('[data-line]')), flat(line));
    }
    await page.click('[data-group=""]');
    for (const kind of new Set(videos.map(video => video.kind))) { await page.selectOption('select[data-kind]', kind); assert.deepEqual(await visibleCards(page), ids(video => video.kind === kind), kind); }
    await page.selectOption('select[data-kind]', '');

    const fields = video => [video.title, video.by, video.about, usedBy(t.data, video).map(entry => entry.name)];
    for (const query of searchWords(videos, fields, 24)) { await page.fill('[data-search]', query); assert.deepEqual(await visibleCards(page), searchLikeThePage(videos, fields, query), `search for “${query}”`); }
    await page.fill('[data-search]', 'qqxxzz');
    assert.ok(await page.isVisible('[data-empty]'));
    await page.click('[data-empty] button');
    assert.equal((await visibleCards(page)).length, videos.length);
  },

  'videos: the address sets the filter and finds one video': async t => {
    const { groups, videos } = t.data.videos, last = videos.at(-1), [group] = last.groups;
    const page = await ready(await visit(t, `${PAGE}#v=${last.id}`)), box = page.locator(`button${by('video', last.id)}`);
    await page.waitForFunction(id => document.activeElement.dataset.video === id, last.id);
    const { y, height } = await box.boundingBox();
    assert.ok(y >= 0 && y + height / 2 < 800, 'the video is on the screen');
    assert.equal(await page.locator('iframe').count(), 0);

    const word = last.title.split(/[^\p{L}]+/u).find(part => part.length > 3) ?? '', other = await ready(await visit(t, `${PAGE}#g=${group}&q=${encodeURIComponent(word)}`));
    const inGroup = new Set(videos.filter(video => video.groups.includes(group)).map(video => video.id));
    assert.deepEqual(await visibleCards(other), searchLikeThePage(videos, video => [video.title, video.by, video.about, usedBy(t.data, video).map(entry => entry.name)], word).filter(id => inGroup.has(id)));

    const outsideGroup = videos.find(video => !video.groups.includes(groups[0].id)); // a filter must not hide the video that somebody asks for
    const third = await ready(await visit(t, `${PAGE}#g=${groups[0].id}&v=${outsideGroup.id}`));
    assert.ok(await third.isVisible(`button${by('video', outsideGroup.id)}`));
    const wrong = await ready(await visit(t, `${PAGE}#v=nothing&g=nothing`));
    assert.equal((await visibleCards(wrong)).length, videos.length);
    assert.deepEqual([...page.errors, ...other.errors, ...third.errors, ...wrong.errors], []);
  },

  'videos: one plays at a time, with its title below, and it stops when the search hides it': async t => {
    const page = await ready(await visit(t, PAGE)), [first, second] = t.data.videos.videos;
    for (const video of [first, second]) {
      await page.click(`button${by('video', video.id)}`);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('iframe')].map(frame => frame.src)), [`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`]);
      assert.ok(flat(await page.innerText(`div${by('video', video.id)}`)).includes(flat(video.title)));
      assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('v'), video.id);
    }
    assert.ok(await page.isVisible(`button${by('video', first.id)}`), 'the first video shows its cover again');
    await page.fill('[data-search]', 'qqxxzz');
    assert.equal(await page.locator('iframe').count(), 0);
  },

  'videos: without JavaScript there is a plain list with links to YouTube': async t => {
    const page = await visit(t, PAGE, { javaScriptEnabled: false }), text = flat(await page.innerText('main'));
    for (const video of t.data.videos.videos) assert.ok(text.includes(flat(video.title)), video.title);
  },
};
