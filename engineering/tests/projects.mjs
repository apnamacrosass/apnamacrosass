// How semiconductors.html and humanoids.html behave. All numbers and ids come from the data.
import assert from 'node:assert/strict';
import { SECTIONS, visit, ready, by, visibleCards, slowFiles, searchLikeThePage, searchWords } from './setup.mjs';

const flat = text => text.replace(/\s+/g, ' ').trim();
const contains = (text, parts, where) => { for (const part of parts) assert.ok(text.includes(flat(part)), `${where}: “${part}” is missing`); };
const open = (page, id) => page.waitForSelector(`[data-detail]${by('id', id)}`);
const closed = page => page.waitForSelector('[data-detail]', { state: 'detached' });
const hash = page => new URLSearchParams(new URL(page.url()).hash.slice(1));
const player = page => page.outside.filter(url => url.includes('youtube-nocookie'));
const most = (entries, key) => entries.reduce((a, b) => (b[key].length > a[key].length ? b : a));

const behaviour = {
  'the list shows every entry in the order of the file': async t => {
    const page = await ready(await visit(t, t.page)), n = t.entries.length;
    assert.deepEqual(await visibleCards(page), t.entries.map(e => e.id));
    assert.match(await page.textContent('[data-count]'), new RegExp(`^${n} of ${n} projects$`));
    const cards = await page.evaluate(() => [...document.querySelectorAll('[data-entry]')].map(card => ({ text: card.innerText.replace(/\s+/g, ' '), picture: card.querySelector('img').getAttribute('src'), links: [...card.querySelectorAll('a')].map(a => a.getAttribute('href')) })));
    t.entries.forEach((e, i) => {
      contains(cards[i].text, [e.name, e.maker, ...e.country, e.line], e.id);
      const [photo] = e.photos;
      if (photo) { contains(cards[i].text, [photo.by, photo.lic], e.id); assert.equal(cards[i].picture, photo.src); contains(cards[i].links.join(' '), [photo.page, photo.licUrl], e.id); }
      else { assert.equal(cards[i].picture, `https://i.ytimg.com/vi/${e.videos[0]}/hqdefault.jpg`); assert.match(cards[i].text, /Video cover/); }
    });
    assert.deepEqual(page.errors, []);
  },

  'topics, countries and kinds filter the list': async t => {
    const page = await ready(await visit(t, t.page));
    const expected = test => t.entries.filter(test).map(e => e.id);
    for (const { id, name } of t.library.topics) {
      const button = page.locator(by('topic', id)), wanted = expected(e => e.topics.includes(id));
      assert.equal(flat(await button.innerText()), flat(`${name} ${wanted.length}`));
      await button.click();
      assert.deepEqual(await visibleCards(page), wanted, name);
      assert.equal(await page.getAttribute(by('topic', id), 'aria-pressed'), 'true');
      assert.equal(await page.locator('[data-topic][aria-pressed=true]').count(), 1);
    }
    await page.click('[data-topic=""]');
    for (const [name, values, has] of [['country', t.entries.flatMap(e => e.country), (e, value) => e.country.includes(value)], ['kind', t.entries.map(e => e.kind), (e, value) => e.kind === value]]) {
      const choices = await page.evaluate(name => [...document.querySelector(`select[data-${name}]`).options].map(option => option.value), name);
      assert.deepEqual([choices[0], ...choices.slice(1).sort()], ['', ...[...new Set(values)].sort()], `choices for ${name}`);
      for (const value of choices.slice(1)) { await page.selectOption(`select[data-${name}]`, value); assert.deepEqual(await visibleCards(page), expected(e => has(e, value)), value); }
      await page.selectOption(`select[data-${name}]`, '');
    }
    const { topics: [topic], country: [country], maker } = t.entries.at(-1); // everything together
    await page.click(by('topic', topic)); await page.selectOption('select[data-country]', country); await page.fill('[data-search]', maker.split(' ')[0]);
    const both = new Set(expected(e => e.topics.includes(topic) && e.country.includes(country)));
    assert.deepEqual(await visibleCards(page), searchLikeThePage(t.entries, t.fields, maker.split(' ')[0]).filter(id => both.has(id)));
  },

  'the search finds words in all fields, with big letters, accents and several words': async t => {
    const page = await ready(await visit(t, t.page)), queries = searchWords(t.entries, t.fields);
    const found = await page.evaluate(queries => queries.map(query => {
      const input = document.querySelector('[data-search]');
      input.value = query; input.dispatchEvent(new Event('input', { bubbles: true }));
      return [...document.querySelectorAll('[data-entry]')].filter(card => !card.hidden).map(card => card.dataset.entry);
    }), queries);
    queries.forEach((query, i) => assert.deepEqual(found[i], searchLikeThePage(t.entries, t.fields, query), `search for “${query}”`));

    const measure = t.entries.map(e => [e.id, flat(t.fields(e).flat(Infinity).join(' ')).match(/\b(\d+) (nm|mm|cm|kg|km|V|W)\b/)]).find(([, match]) => match);
    if (measure) { await page.fill('[data-search]', measure[1][1] + measure[1][2]); assert.ok((await visibleCards(page)).includes(measure[0]), `“${measure[1][0]}” written in one word`); }

    await page.fill('[data-search]', 'qqxxzz');
    assert.ok(await page.isVisible('[data-empty]'));
    assert.match(await page.textContent('[data-count]'), /^0 of /);
    await page.click('[data-empty] button');
    assert.equal((await visibleCards(page)).length, t.entries.length);
    assert.equal(await page.inputValue('[data-search]'), '');
    assert.ok(!(await page.isVisible('[data-empty]')));
  },

  'the details show everything about every entry': async t => {
    const page = await ready(await visit(t, t.page)), titles = new Map(t.data.videos.videos.map(video => [video.id, video]));
    await page.click(`${by('entry', t.entries[0].id)} h2 a`);
    for (const e of t.entries) {
      await open(page, e.id);
      const { text, links, videos } = await page.evaluate(() => { const window = document.querySelector('[data-detail]'); return { text: window.innerText.replace(/\s+/g, ' '), links: [...window.querySelectorAll('a')].map(a => a.getAttribute('href')), videos: [...window.querySelectorAll('[data-video]')].map(v => v.dataset.video) }; });
      const clips = e.videos.map(id => titles.get(id));
      contains(text, [e.name, e.maker, ...e.country, e.place, e.year, e.line, ...e.explain, ...e.how, ...e.parts.flat(), ...(e.process ?? [e.processNote]), ...e.uses, ...e.facts.flatMap(([label, value]) => [label, value]),
        ...e.photos.flatMap(p => [p.alt, p.by, p.lic]), ...clips.flatMap(v => [v.title, v.by]), ...e.refs.map(r => r.title), ...e.learn.map(l => l.title)], e.id);
      for (const url of [...e.refs, ...e.learn].map(source => source.url).concat(e.photos.flatMap(p => [p.page, p.licUrl]))) assert.ok(links.includes(url), `${e.id}: no link to ${url}`);
      assert.equal(links.filter(url => e.refs.some(ref => ref.url === url)).length >= e.refs.length + e.facts.filter(([, , number]) => number > 0).length, true, `${e.id}: facts without a link to their source`);
      assert.deepEqual([...videos].sort(), [...e.videos].sort(), `${e.id}: videos`);
      await page.evaluate(() => document.querySelector('[data-next]').click());
    }
    await open(page, t.entries[0].id); // after the last comes the first
    assert.deepEqual(page.errors, []);
  },

  'mouse and keyboard open the details, the focus comes back, the page behind stays in its place': async t => {
    const page = await ready(await visit(t, t.page)), { id } = t.entries[t.entries.length >> 1], card = page.locator(by('entry', id));
    await card.scrollIntoViewIfNeeded();
    const place = () => page.evaluate(() => { const box = document.querySelector('[data-list]').getBoundingClientRect(); return [scrollY, box.left, box.top, box.width].map(Math.round); }); // the list, because a card under the mouse is lifted a little
    const focusIn = selector => page.evaluate(selector => document.activeElement.closest(selector) !== null, selector), before = await place();
    const stands = async when => { await page.mouse.move(8, 400); if (when === 'open') await page.mouse.wheel(0, 500); await page.waitForTimeout(150); assert.deepEqual(await place(), before, `the page behind moved, window: ${when}`); };
    const ways = [[() => card.click(), () => page.keyboard.press('Escape')], [async () => { await card.locator('a').first().focus(); await page.keyboard.press('Enter'); }, () => page.click('[data-close]')]];
    for (const [start, stop] of ways) {
      await start(); await open(page, id);
      assert.ok(await focusIn('[data-detail]'), 'the focus goes into the window');
      await stands('open'); // also with the mouse wheel beside the window
      for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); assert.ok(await focusIn('[data-detail], body:not(:has(:focus))'), 'the focus left the window'); }
      await stop(); await closed(page);
      assert.ok(await focusIn(by('entry', id)), 'the focus goes back to the card');
      await stands('closed');
      assert.equal(hash(page).get('e'), null);
    }
  },

  'the address opens entries and filters, Back closes, and wrong ids do not break the page': async t => {
    const { id, topics: [topic] } = t.entries.at(-1), page = await ready(await visit(t, `${t.page}#e=${id}`));
    await open(page, id);
    await page.keyboard.press('Escape'); await closed(page);
    assert.equal((await visibleCards(page)).length, t.entries.length);

    await page.click(`${by('entry', id)} h2 a`); await open(page, id);
    assert.equal(hash(page).get('e'), id);
    await page.goBack(); await closed(page);
    await page.goForward(); await open(page, id);
    await page.goBack(); await closed(page);

    const word = t.entries.at(-1).name.split(' ')[0], inTopic = new Set(t.entries.filter(e => e.topics.includes(topic)).map(e => e.id));
    await page.evaluate(address => { location.hash = address; }, `t=${topic}&q=${encodeURIComponent(word)}`);
    await page.waitForFunction(word => document.querySelector('[data-search]').value === word, word);
    assert.deepEqual(await visibleCards(page), searchLikeThePage(t.entries, t.fields, word).filter(id => inTopic.has(id)));
    assert.equal(await page.getAttribute(by('topic', topic), 'aria-pressed'), 'true');

    for (const wrong of ['e=no-such-entry', 't=no-such-topic', 'e=__proto__&t=constructor', 'c=Nowhere&k=nothing', '%', 'e=%E0%A4%A']) {
      const other = await ready(await visit(t, `${t.page}#${wrong}`));
      assert.equal((await visibleCards(other)).length, t.entries.length, `#${wrong}`);
      assert.equal(await other.locator('[data-detail]').count(), 0);
      assert.deepEqual(other.errors, [], `#${wrong}`);
    }
  },

  'previous and next go through the filtered list, a topic in the window filters the list': async t => {
    const count = topic => t.entries.filter(e => e.topics.includes(topic.id)).length, topic = t.library.topics.filter(topic => count(topic) < t.entries.length).sort((a, b) => count(b) - count(a))[0];
    const wanted = t.entries.filter(e => e.topics.includes(topic.id)).map(e => e.id), page = await ready(await visit(t, `${t.page}#t=${topic.id}`));
    await page.click(`${by('entry', wanted[0])} h2 a`); await open(page, wanted[0]);
    for (const id of [...wanted.slice(1), wanted[0]]) { await page.click('[data-next]'); await open(page, id); assert.equal(hash(page).get('e'), id); }
    await page.click('[data-previous]'); await open(page, wanted.at(-1));
    await page.goBack(); await closed(page); // one step back closes, however many entries were opened
    assert.equal(hash(page).get('t'), topic.id);

    const { id, topics: [first] } = t.entries[0];
    await page.goto(page.url().split('#')[0] + `#e=${id}`); await open(page, id);
    await page.click(`[data-detail] a[href="#t=${first}"]`); await closed(page);
    assert.deepEqual(await visibleCards(page), t.entries.filter(e => e.topics.includes(first)).map(e => e.id));
  },

  'quick clicks on a slow connection: one step in the history, and Close closes': async t => {
    const [first] = t.entries;
    for (const second of t.entries.slice(0, 2)) { // a double click, then two different cards
      const page = await ready(await visit(t, t.page));
      await slowFiles(page, 400);
      const steps = await page.evaluate(ids => { const before = history.length; for (const id of ids) document.querySelector(`[data-entry=${JSON.stringify(id)}] h2 a`).click(); return before; }, [first.id, second.id]);
      await open(page, second.id);
      assert.equal(await page.evaluate(() => history.length), steps + 1);
      await page.click('[data-close]'); await closed(page); await page.waitForTimeout(600);
      assert.equal(await page.locator('[data-detail]').count(), 0, 'the window came back');
      assert.equal(hash(page).get('e'), null);
    }
    const page = await ready(await visit(t, t.page)), topic = t.entries[0].topics[0]; // a card, and at once a topic
    await slowFiles(page, 400);
    await page.evaluate(async ([card, button]) => { document.querySelector(card).click(); await new Promise(done => setTimeout(done, 50)); document.querySelector(button).click(); }, [`${by('entry', first.id)} h2 a`, by('topic', topic)]);
    await open(page, first.id);
    assert.deepEqual([hash(page).get('e'), hash(page).get('t')], [first.id, topic], 'the address does not say what the page shows');
  },

  'a double click opens a project and touches nothing in the window': async t => {
    const page = await ready(await visit(t, t.page)), { id } = t.entries[0], card = page.locator(by('entry', id));
    await page.click(`${by('entry', id)} h2 a`); await open(page, id); // now the file is there, and the window opens with the first click
    await page.keyboard.press('Escape'); await closed(page);
    const { width, height } = await card.boundingBox();
    for (const [x, y] of [[0.03, 0.5], [0.5, 0.05], [0.5, 0.3], [0.5, 0.6], [0.97, 0.5]]) {
      await card.dblclick({ position: { x: width * x, y: height * y } });
      await page.waitForTimeout(150);
      assert.deepEqual([await page.locator(`[data-detail]${by('id', id)}`).count(), await page.locator('[data-detail] iframe').count(), page.context().pages().length], [1, 0, 1], `double click at ${x}, ${y}`);
      await page.keyboard.press('Escape'); await closed(page);
    }
  },

  'Back before the project is there: nothing opens afterwards': async t => {
    const page = await ready(await visit(t, t.page)), { id } = t.entries[0];
    await slowFiles(page, 600);
    await page.evaluate(selector => document.querySelector(selector).click(), `${by('entry', id)} h2 a`);
    await page.waitForFunction(() => location.hash.includes('e='));
    await page.goBack(); await page.waitForTimeout(1000);
    assert.equal(await page.locator('[data-detail]').count(), 0, 'the window opened after Back');
    assert.equal(hash(page).get('e'), null);
    await page.click(`${by('entry', id)} h2 a`); await open(page, id);
    assert.deepEqual(page.errors, []);
  },

  'a shared address: the focus is on the screen after closing, and the title names the project': async t => {
    const { id, name } = t.entries.at(-1), page = await ready(await visit(t, `${t.page}#e=${id}`)), focus = () => page.evaluate(() => { const { bottom, top } = document.activeElement.getBoundingClientRect(); return { card: document.activeElement.closest('[data-entry]')?.dataset.entry, seen: bottom > 0 && top < innerHeight }; });
    await open(page, id);
    assert.ok(flat(await page.title()).startsWith(flat(name)), await page.title());
    await page.keyboard.press('Escape'); await closed(page);
    assert.deepEqual(await focus(), { card: id, seen: true });
    const title = await page.title();
    assert.ok(!title.includes(name) && /\|/.test(title), title);

    const middle = t.entries.length >> 1, other = await ready(await visit(t, `${t.page}#e=${t.entries[middle].id}`)); // and after a few steps to the side
    await open(other, t.entries[middle].id);
    for (let i = 1; i <= 8; i++) { await other.click('[data-previous]'); await open(other, t.entries.at(middle - i).id); }
    await other.keyboard.press('Escape'); await closed(other);
    assert.equal(await other.evaluate(() => { const { bottom, top } = document.activeElement.getBoundingClientRect(); return document.activeElement.matches('.en-open') && bottom > 0 && top < innerHeight; }), true, 'the focus is outside the screen');
  },

  'photos load only the size they need and never move the page': async t => {
    const page = await ready(await visit(t, t.page)), known = new Map(t.entries.flatMap(e => e.photos).map(photo => [photo.src, photo]));
    const read = () => page.evaluate(() => [...document.querySelectorAll('main img, [data-detail] img')].map(img => ({ src: img.getAttribute('src'), alt: img.alt, w: +img.getAttribute('width'), h: +img.getAttribute('height'), lazy: img.loading, decoding: img.decoding, referrer: img.referrerPolicy, big: img.closest('picture')?.querySelector('source')?.srcset ?? '' })));
    const check = img => {
      const photo = known.get(img.src);
      assert.deepEqual([img.w, img.h, img.decoding, img.referrer], [photo?.w ?? 480, photo?.h ?? 360, 'async', 'no-referrer'], img.src);
      if (photo) assert.equal(flat(img.alt), flat(photo.alt));
      if (img.big) assert.ok(photo.fullW > 960 && img.big.includes(photo.src.replace('/500px-', '/960px-')), img.big);
    };
    const list = await read();
    list.forEach(check);
    assert.equal(list[0].lazy, 'eager'); assert.ok(list.slice(5).every(img => img.lazy === 'lazy'));
    const { id, photos } = most(t.entries, 'photos');
    await page.goto(page.url().split('#')[0] + `#e=${id}`); await open(page, id);
    (await read()).slice(list.length).forEach(check);
    assert.equal(await page.locator('[data-detail] figure').count(), photos.length);

    const small = await visit(t, `${t.page}#e=${id}`, { width: 390, height: 844, deviceScaleFactor: 3 });
    await open(small, id); await small.waitForLoadState('networkidle');
    assert.deepEqual(small.outside.filter(url => url.includes('/960px-')), [], 'a phone must not load the bigger file');
  },

  'pictures that cannot load leave a tidy page': async t => {
    const sizes = page => page.evaluate(() => [...document.querySelectorAll('[data-entry]')].slice(0, 4).map(card => Math.round(card.getBoundingClientRect().height)));
    const good = await ready(await visit(t, t.page)), bad = await ready(await visit(t, t.page, { pictures: 'fail' }));
    await bad.waitForSelector('.en-card .en-nopic');
    assert.deepEqual(await sizes(bad), await sizes(good));
    assert.equal(await bad.evaluate(() => getComputedStyle(document.querySelector('.en-nopic img')).opacity), '0');
  },

  'videos load the player only after a click, and only one plays': async t => {
    const { id, videos } = most(t.entries, 'videos');
    if (!videos.length) return;
    const page = await visit(t, `${t.page}#e=${id}`); await open(page, id); await page.waitForLoadState('networkidle');
    assert.deepEqual(player(page), []);
    for (const video of videos.slice(0, 2)) {
      await page.click(`[data-detail] button${by('video', video)}`);
      const frames = await page.evaluate(() => [...document.querySelectorAll('iframe')].map(f => ({ src: f.src, title: f.title, allow: f.allow, full: f.allowFullscreen, referrer: f.referrerPolicy })));
      const { title } = t.data.videos.videos.find(v => v.id === video);
      assert.deepEqual(frames, [{ src: `https://www.youtube-nocookie.com/embed/${video}?autoplay=1&rel=0`, title: `Video: ${title.trim()}`, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', full: true, referrer: 'strict-origin-when-cross-origin' }]);
    }
    await page.keyboard.press('Escape'); await closed(page);
    assert.equal(await page.locator('iframe').count(), 0);
    assert.deepEqual(page.errors, []);
  },

  'a slow or broken connection: the page says so and can try again': async t => {
    const { id, name } = t.entries[0], page = await ready(await visit(t, t.page)), file = `**/generated/${t.section}.${id}.json*`;
    let answer;
    await page.route(file, route => { answer = () => route.abort(); });
    await page.click(`${by('entry', id)} h2 a`);
    await page.waitForSelector('[data-detail][aria-busy=true]');
    assert.equal(flat(await page.innerText('[data-detail] h2')), flat(name)); // known from the list already
    answer();
    await page.waitForSelector('[data-detail] [role=alert]');
    await page.unroute(file);
    await page.click('[data-detail] [role=alert] button'); await open(page, id);

    const other = await visit(t, 'policy.html'), index = `**/generated/${t.section}.json*`;
    await other.route(index, route => route.abort());
    await other.goto(t.url + t.page); await other.waitForSelector('.en-failed');
    await other.unroute(index); await other.click('.en-failed button'); await ready(other);
    assert.equal((await visibleCards(other)).length, t.entries.length);
  },

  'without JavaScript there is a plain list of all entries': async t => {
    const page = await visit(t, t.page, { javaScriptEnabled: false }), text = flat(await page.innerText('main'));
    contains(text, t.entries.flatMap(e => [e.name, e.maker, e.line, e.refs[0].title]), 'plain list');
    assert.ok(!(await page.isVisible('[data-search]')));
  },
};

export const tests = Object.fromEntries(SECTIONS.flatMap(section => Object.entries(behaviour).map(([name, run]) => [`${section}: ${name}`, t => {
  const library = t.data[section], topics = new Map(library.topics.map(topic => [topic.id, topic.name]));
  return run({ ...t, section, library, page: `${section}.html`, entries: library.entries, fields: e => [e.name, e.maker, e.country, e.topics.map(id => topics.get(id)), e.line, e.explain, e.parts, e.uses] });
}])));
