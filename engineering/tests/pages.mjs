// The behaviour of the three pages, in a real browser. What is expected is always worked out from the data files.
import { load, read, SECTIONS, visit } from './site.mjs';
import { plain } from '../js/view.js';

const squeeze = s => s.replace(/\s+/g, ' ').trim(),
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const enc = encodeURIComponent,
  videos = load('videos'),
  film = new Map(videos.videos.map(v => [v.id, v])),
  data = Object.fromEntries(SECTIONS.map(s => [s, load(s)]));
const shown = p => p.$$eval('[data-entry]', l => l.filter(x => x.getClientRects().length).map(x => x.dataset.entry)),
  seen = p => p.$$eval('.en-list > li', l => l.filter(x => x.getClientRects().length).map(x => x.id.slice(2)));
const count = async p => +(await p.textContent('[data-count]')).match(/\d+/)[0],
  hash = p => p.evaluate(() => location.hash),
  top = p => p.evaluate(() => scrollY);
const settled = p => p.waitForFunction(() => !/searching/.test(document.querySelector('[data-count]').textContent)),
  opened = (p, id) => p.waitForSelector(`[data-detail][data-id="${id}"]`),
  closed = p => p.waitForFunction(() => !document.querySelector('[data-detail]'));
const active = p => p.evaluate(() => document.activeElement?.closest('[data-entry]')?.dataset.entry ?? document.activeElement?.tagName);

export default function (test) {
  test('how the search compares words', async t => {
    for (const [a, b] of [
      ['Zürich ASML’s SiO₂', "zurich asml's sio2"],
      ['Łukasiewicz  Tromsø\n', 'lukasiewicz tromso'],
      ['X‑ray – 5 µm', 'x-ray - 5 μm'],
      ['ＣＰＵ ÉTÉ İ', 'cpu ete i'],
      [null, ''],
      ['産総研', '産総研'],
      ['300mm wafers', '300 mm wafers'],
      ['5µm, 1.25kWh', '5 μm, 1.25 kwh'],
      ['a 4K chip 2N3055', 'a 4k chip 2n3055'],
    ])
      t(plain(a) === b, `"${a}" is compared as "${plain(a)}"`);
  });

  for (const sec of SECTIONS) {
    const d = data[sec],
      all = d.entries,
      ids = all.map(e => e.id),
      names = new Map(d.topics.map(t => [t.id, t.name])),
      page = `${sec}.html`,
      n = all.length;
    const words = e =>
        plain(
          [e.name, e.maker, ...e.country, ...e.topics.map(t => names.get(t)), e.line, ...e.explain, ...e.parts.flat(), ...e.uses]
            .join(' ')
            .replace(/\s+/g, ' '),
        ),
      text = new Map(all.map(e => [e.id, words(e)]));
    const find = q =>
      ids.filter(id =>
        plain(q)
          .split(/\s+/)
          .filter(Boolean)
          .every(w => text.get(id).includes(w)),
      );

    test(`${sec}: cards, numbers and filters`, async (t, b, url) => {
      const p = await visit(b, url + page);
      t(same(await shown(p), ids), 'one card for each project, in the order of the file');
      t((await count(p)) === n, `the count says ${n}`);
      t((await p.textContent('.head')).includes(`${n} `), 'the introduction names the real number');
      const cards = await p.$$eval('[data-entry]', l =>
        l.map(x => {
          const i = x.querySelector('img'),
            a = [...x.querySelectorAll('a[target]')].map(y => y.href);
          return {
            id: x.dataset.entry,
            text: x.innerText,
            src: i.getAttribute('src'),
            alt: i.alt,
            w: i.width && i.getAttribute('width'),
            h: i.getAttribute('height'),
            lazy: i.loading,
            calm: `${i.decoding} ${i.referrerPolicy}`,
            a,
            rel: [...x.querySelectorAll('a[target]')].every(y => y.target === '_blank' && /noopener noreferrer/.test(y.rel)),
          };
        }),
      );
      cards.forEach((c, i) => {
        const e = all[i],
          ph = e.photos[0],
          v = e.videos.map(x => film.get(x));
        for (const x of [e.name, e.maker, e.line, ...e.country]) t(squeeze(c.text).includes(squeeze(x)), `${e.id}: the card shows "${x}"`);
        t(c.alt && c.w && c.h && c.calm === 'async no-referrer', `${e.id}: the picture has alt, size, decoding and referrerpolicy`);
        t((c.lazy === 'lazy') === i > 2, `${e.id}: only the first pictures load at once`);
        t(c.rel, `${e.id}: links open safely`);
        if (ph)
          t(
            c.src === ph.src &&
              c.text.includes(ph.by) &&
              c.text.includes(ph.lic) &&
              c.a.includes(new URL(ph.licUrl).href) &&
              c.a.includes(new URL(ph.page).href),
            `${e.id}: photo with author, licence and Commons page`,
          );
        else
          t(
            v.some(x => c.src === `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg` && c.text.includes(x.by)) && /cover of .*video/i.test(c.text),
            `${e.id}: cover of a video, and it says so`,
          );
      });
      const chips = await p.$$eval('[data-topic]', l =>
          l.map(x => [x.dataset.topic, +x.textContent.match(/(\d+)\s*$/)[1], x.getAttribute('aria-pressed')]),
        ),
        of = id => ids.filter((_, i) => all[i].topics.includes(id));
      t(same(chips, [['', n, 'true'], ...d.topics.map(x => [x.id, of(x.id).length, 'false'])]), 'one button for each topic with its number');
      for (const x of d.topics) {
        await p.click(`[data-topic="${x.id}"]`);
        const l = of(x.id);
        t(
          same(await shown(p), l) &&
            (await count(p)) === l.length &&
            (await hash(p)) === `#t=${x.id}` &&
            (await p.getAttribute(`[data-topic="${x.id}"]`, 'aria-pressed')) === 'true',
          `topic ${x.id}`,
        );
        t((await p.isVisible('[data-empty]')) === !l.length, `topic ${x.id}: message only when empty`);
      }
      await p.click('[data-topic=""]');
      t((await count(p)) === n && (await hash(p)) === '', 'all topics');
      const lands = [...new Set(all.flatMap(e => e.country))],
        kinds = [...new Set(all.map(e => e.kind))],
        options = s => p.$$eval(`select[data-${s}] option`, l => l.map(o => o.value));
      t(
        same((await options('country')).sort(), ['', ...lands].sort()) &&
          same((await options('kind')).sort(), ['', ...kinds].sort()) &&
          (await options('country'))[0] === '' &&
          (await options('kind'))[0] === '',
        'the lists of countries and kinds',
      );
      for (const c of lands) {
        await p.selectOption('[data-country]', c);
        t(
          same(
            await shown(p),
            ids.filter((_, i) => all[i].country.includes(c)),
          ),
          `country ${c}`,
        );
      }
      for (const k of kinds) {
        await p.selectOption('[data-country]', '');
        await p.selectOption('[data-kind]', k);
        const l = ids.filter((_, i) => all[i].kind === k);
        t(same(await shown(p), l), `kind ${k}`);
        const c = all.find(e => e.kind === k && e.country.length)?.country[0];
        if (c) {
          await p.selectOption('[data-country]', c);
          t(
            same(
              await shown(p),
              l.filter(id => all[ids.indexOf(id)].country.includes(c)),
            ),
            `kind ${k} in ${c}`,
          );
        }
      }
      await p.click('.en-info [data-reset]');
      t((await count(p)) === n && !(await p.isVisible('.en-info [data-reset]')), 'Clear shows everything');
      t(!p.log.data.length, 'the long texts are not loaded before somebody needs them');
      t(!p.log.outside.some(u => /nocookie/.test(u)), 'nothing from YouTube’s player');
      await t.calm(p);
    });

    test(`${sec}: search`, async (t, b, url) => {
      const p = await visit(b, url + page),
        ask = async q => {
          await p.fill('[data-search]', q);
          await settled(p);
          return shown(p);
        },
        long = s => s.split(/[^\p{L}\p{N}-]+/u).filter(w => w.length > 5);
      const from = {
        name: e => e.name,
        maker: e => e.maker,
        country: e => e.country.join(' '),
        topic: e => names.get(e.topics[0]),
        line: e => e.line,
        explanation: e => e.explain.join(' '),
        part: e => e.parts.map(x => x[0]).join(' '),
        'use of a part': e => e.parts.map(x => x[1]).join(' '),
        use: e => e.uses.join(' '),
      };
      Object.entries(from).forEach(([what, f], i) => {
        from[what] = [0, 1, 2]
          .map(k => {
            const e = all[(i * 5 + k * 7) % n],
              l = long(f(e));
            return l[(i + k) % l.length];
          })
          .filter(Boolean);
      });
      for (const [what, l] of Object.entries(from))
        for (const w of l) {
          const want = find(w),
            got = await ask(w);
          t(want.length > 0 && same(got, want), `${what}: "${w}" finds ${want.length}, page shows ${got.length}`);
        }
      const two = [long(all[0].name)[0] ?? all[0].name, long(all[0].explain.join(' ')).at(-1) ?? all[0].maker].join('   ');
      t(same(await ask(two), find(two)) && find(two).includes(ids[0]), `several words: "${two}"`);
      const w = from.explanation[0] ?? from.name[0];
      t(same(await ask(w.toUpperCase()), find(w)), 'capital letters do not matter');
      t(same(await ask(w.replace(/[aeiou]/, '$&\u0301')), find(w)), 'accents do not matter');
      await p.goto(`${url}${page}?again`, { waitUntil: 'load' });
      await p.focus('[data-search]');
      await p.keyboard.type(w, { delay: 5 });
      await settled(p);
      t(same(await shown(p), find(w)) && (await hash(p)) === `#q=${enc(w)}`, 'typing letter by letter, and the address follows');
      t((await ask('qqqzzz')).length === 0 && (await p.isVisible('[data-empty]')) && (await count(p)) === 0, 'nothing found: a message');
      await p.click('[data-empty] button');
      t(
        (await count(p)) === n && !(await p.isVisible('[data-empty]')) && (await p.inputValue('[data-search]')) === '' && (await hash(p)) === '',
        'its button clears the search',
      );
      for (const unit of ['mm', 'nm', 'kg', 'cm', 'MHz']) {
        const x = all
          .map(e => new RegExp(`\\d+(?= ${unit}\\b)`).exec([e.line, ...e.explain, ...e.parts.flat(), ...e.uses].join(' '))?.[0])
          .find(Boolean);
        if (x) {
          const got = await ask(`${x}${unit}`);
          t(got.length > 0 && same(got, await ask(`${x} ${unit}`)), `"${x}${unit}" finds the same as "${x} ${unit}"`);
        }
      }
      t(
        (await p.getAttribute('[data-search]', 'type')) === 'search' && (await p.$eval('[data-search]', x => x.labels.length === 1)),
        'the search field has a label',
      );
      await t.calm(p);
    });

    test(`${sec}: every project with all its fields`, async (t, b, url) => {
      const p = await visit(b, url + page);
      for (const [i, e] of all.entries()) {
        await p.evaluate(x => {
          location.hash = `#e=${x}`;
        }, enc(e.id));
        await opened(p, e.id);
        const r = await p.evaluate(() => {
          const x = document.querySelector('[data-detail]'),
            q = (s, f) => [...x.querySelectorAll(s)].map(f);
          return {
            text: x.innerText + q('.en-kind', y => y.textContent),
            a: q('a[href]', y => y.getAttribute('href')),
            safe: q('a[target]', y => /noopener noreferrer/.test(y.rel)).every(Boolean),
            pos: x.querySelector('.en-pos').textContent,
            films: q('[data-video]', y => y.dataset.video),
            img: q('.en-shot img', y => [
              y.getAttribute('src'),
              y.alt,
              y.getAttribute('width'),
              y.getAttribute('height'),
              y.srcset,
              `${y.decoding} ${y.referrerPolicy}`,
            ]),
            sources: q('.en-src', y => y.getAttribute('href')),
            inside: x.contains(document.activeElement),
            over: x.querySelector('.en-page').scrollWidth - x.querySelector('.en-page').clientWidth,
          };
        });
        const has = squeeze(r.text),
          all1 = [
            e.name,
            e.maker,
            e.line,
            e.place,
            e.year,
            ...e.country,
            ...e.explain,
            ...e.how,
            ...e.parts.flat(),
            ...(e.process ?? [e.processNote]),
            ...e.uses,
            ...e.facts.flatMap(f => [f[0], String(f[1])]),
            ...e.photos.flatMap(x => [x.by, x.lic]),
            ...e.videos.flatMap(v => [film.get(v).title, film.get(v).by]),
            ...e.refs.map(x => x.title),
            ...e.learn.map(x => x.title),
            ...e.topics.map(x => names.get(x)),
          ].filter(Boolean);
        const gone = all1.filter(x => !has.includes(squeeze(x)));
        t(!gone.length, `${e.id}: missing ${JSON.stringify(gone).slice(0, 200)}`);
        const links = [
          ...e.photos.flatMap(x => [x.licUrl, x.page]),
          ...e.refs.map(x => x.url),
          ...e.learn.map(x => x.url),
          ...e.videos.map(v => `https://www.youtube.com/watch?v=${v}`),
        ].filter(u => !r.a.includes(u));
        t(!links.length && r.safe, `${e.id}: links ${links}`);
        t(
          same(
            r.sources,
            e.facts.filter(f => f[2] > 0).map(f => e.refs[f[2] - 1].url),
          ),
          `${e.id}: each fact leads to its own reference`,
        );
        t(same([...r.films].sort(), [...e.videos].sort()), `${e.id}: videos`);
        t(r.inside, `${e.id}: the focus is in the window`);
        t(r.over <= 0, `${e.id}: no sideways scrolling`);
        t(
          r.img.length === e.photos.length &&
            e.photos.every(
              (x, k) =>
                r.img[k][0] === x.src &&
                r.img[k][1] === x.alt &&
                +r.img[k][2] === x.w &&
                +r.img[k][3] === x.h &&
                r.img[k][5] === 'async no-referrer' &&
                r.img[k][4].includes('/960px-') === (x.fullW > 960 && x.src.includes('/500px-')),
            ),
          `${e.id}: photos, and a larger file only where one exists`,
        );
        t(r.pos.startsWith(`${i + 1} of ${n}`), `${e.id}: position`);
      }
      await t.calm(p);
    });

    test(`${sec}: open, close, back, next`, async (t, b, url) => {
      const p = await visit(b, url + page),
        last = ids.at(-1),
        link = id => `[data-entry="${id}"] .en-open`,
        bar = s => `[data-detail] ${s}`;
      await p.evaluate(() => scrollTo(0, 1e6));
      await p.waitForTimeout(60);
      await p.$eval(link(last), x => x.scrollIntoView({ block: 'center' }));
      const at = await top(p),
        long = await p.evaluate(() => history.length),
        title = await p.title(),
        wide = await p.$eval('main', x => x.clientWidth);
      const ways = {
        'the button': () => p.click(bar('[data-close]')),
        Escape: () => p.keyboard.press('Escape'),
        Back: () => p.goBack(),
        'a click beside it': () => p.mouse.click(4, 450),
      };
      for (const [how, close] of Object.entries(ways)) {
        await p.click(`[data-entry="${last}"] img`, { force: true });
        await opened(p, last);
        t((await hash(p)) === `#e=${enc(last)}`, 'the address names the project');
        t(await p.$eval('[data-detail]', x => x.matches(':modal') && x.contains(document.activeElement)), 'the focus goes into the window');
        t((await p.$eval('main', x => x.clientWidth)) === wide, 'the page keeps its width');
        await close();
        await closed(p);
        await p.waitForFunction(() => !location.hash);
        t((await active(p)) === last, `${how}: the focus comes back to the card`);
        t(Math.abs((await top(p)) - at) < 2, `${how}: the page does not jump`);
        t((await p.title()) === title, `${how}: title`);
        t(same(await shown(p), ids), `${how}: list`);
      }
      t((await p.evaluate(() => history.length)) <= long + 1, 'opening and closing does not fill the history');
      await p.evaluate(() => scrollTo(0, 0));
      const edge = await p.locator('.en-card').first().boundingBox();
      await p.mouse.dblclick(edge.x + 12, edge.y + 60);
      await opened(p, ids[0]);
      await p.waitForTimeout(150);
      t(await p.$('[data-detail]'), 'a double click at the edge of the list opens a project and does not close it again');
      await p.keyboard.press('Escape');
      await closed(p);
      await p.waitForFunction(() => !location.hash);
      if (n > 1) {
        await p.evaluate(l => {
          const o = x => document.querySelector(`[data-entry="${x}"] .en-open`).click();
          o(l[0]);
          document.querySelector('[data-close]').click();
          o(l[1]);
        }, ids);
        await opened(p, ids[1]);
        await p.keyboard.press('Escape');
        await closed(p);
        await p.waitForFunction(() => !location.hash);
        await p.waitForTimeout(100);
        t(!(await p.$('[data-detail]')) && (await hash(p)) === '', 'closed and another opened in the same moment');
      }
      const first = d.topics.find(x => all.some(e => e.topics.includes(x.id))).id;
      await p.click(link(ids[0]));
      await opened(p, ids[0]);
      await p.evaluate(x => {
        document.querySelector('[data-close]').click();
        document.querySelector(`[data-topic="${x}"]`).click();
      }, first);
      await p.waitForTimeout(150);
      t(
        (await hash(p)) === `#t=${first}` &&
          same(
            await shown(p),
            ids.filter((_, i) => all[i].topics.includes(first)),
          ),
        'a filter chosen in the moment of closing stays in the address',
      );
      await p.click('[data-topic=""]');
      await p.focus(link(ids[0]));
      await p.keyboard.press('Enter');
      await opened(p, ids[0]);
      t(!p.log.data.some(u => /\/(data|search)\//.test(u)), 'opening a project loads small files only, not the library');
      await p.keyboard.press('Tab');
      for (let i = 0; i < 60; i++) {
        await p.keyboard.press('Tab');
        if (!(await p.$eval('[data-detail]', x => x.contains(document.activeElement)))) {
          t(false, 'Tab leaves the window');
          break;
        }
      }
      await p.keyboard.press('Escape');
      await closed(p);
      t((await active(p)) === ids[0], 'keyboard: Enter opens, Escape goes back to the card');
      // previous and next go through the list as it is filtered now
      const tab = d.topics.find(x => all.filter(e => e.topics.includes(x.id)).length > 1)?.id ?? '',
        row = tab ? ids.filter((_, i) => all[i].topics.includes(tab)) : ids;
      await p.waitForFunction(() => !location.hash);
      if (tab) await p.click(`[data-topic="${tab}"]`);
      await p.click(link(row[0]));
      await opened(p, row[0]);
      for (const id of [...row.slice(1), row[0]]) {
        await p.click(bar('[data-next]'));
        await opened(p, id);
      }
      t(true, 'next');
      await p.click(bar('[data-prev]'));
      await opened(p, row.at(-1));
      t((await hash(p)).endsWith(`e=${enc(row.at(-1))}`), 'the address follows');
      t(await p.$eval('[data-detail]', x => x.contains(document.activeElement)), 'the focus stays in the window');
      await p.goBack();
      await closed(p);
      t(same(await shown(p), row), 'Back closes, and the filter is still there');
      if (tab) {
        await p.click(link(row[0]));
        await opened(p, row[0]);
        const other = all[ids.indexOf(row[0])].topics.find(x => x !== tab) ?? tab;
        await p.click(bar(`.en-topics a[href="#t=${other}"]`));
        await closed(p);
        t(
          same(
            await shown(p),
            ids.filter((_, i) => all[i].topics.includes(other)),
          ),
          'a topic in the window shows its projects',
        );
        if (other !== tab) {
          await p.goBack();
          await opened(p, row[0]);
          t(true, 'and Back opens the project again');
        }
      }
      await t.calm(p);
    });

    test(`${sec}: addresses`, async (t, b, url) => {
      const e = all[Math.min(2, n - 1)],
        tab = e.topics[0],
        w =
          plain(e.name)
            .split(' ')
            .find(x => x.length > 3) ?? plain(e.name),
        of = x => ids.filter((_, i) => all[i].topics.includes(x));
      let k = 0;
      const go = async x => {
        const p = await visit(b, `${url}${page}?${k++}#${x}`);
        await settled(p);
        return p;
      };
      let p = await go(`t=${tab}`);
      t(same(await shown(p), of(tab)) && (await p.getAttribute(`[data-topic="${tab}"]`, 'aria-pressed')) === 'true', '#t=');
      await p.context().close();
      p = await go(`t=${tab}&q=${enc(w)}`);
      t(
        same(
          await shown(p),
          of(tab).filter(x => find(w).includes(x)),
        ) && (await p.inputValue('[data-search]')) === w,
        `#t= and #q= together: ${tab}, ${w}`,
      );
      await p.context().close();
      p = await go(`t=${tab}&e=${enc(e.id)}`);
      await opened(p, e.id);
      await p.keyboard.press('Escape');
      await closed(p);
      t((await hash(p)) === `#t=${tab}` && same(await shown(p), of(tab)), '#t= and #e= together, and only the filter stays');
      t((await active(p)) === e.id, 'the focus goes to the card');
      await p.context().close();
      p = await go('e=there-is-no-such-thing');
      t(same(await shown(p), ids) && !(await p.$('[data-detail]')) && (await p.isVisible('.en-miss')), 'a wrong id: the list and a note');
      await p.evaluate(() => {
        location.hash = '#e=wrong-again';
      });
      await p.waitForTimeout(80);
      t((await p.isVisible('.en-miss')) && (await count(p)) === n, 'the note stays');
      await p.click(`[data-entry="${ids[0]}"] .en-open`);
      await opened(p, ids[0]);
      await p.context().close();
      for (const x of ['t=nothing', 'q=%E0%A4%A', 'e=%', 'main', 'e=', '&&=&', 't=__proto__&e=constructor', `q=${'x'.repeat(500)}`]) {
        p = await go(x);
        t((await shown(p)).length === n || x.startsWith('q='), `#${x.slice(0, 40)} does not break the page`);
        await t.calm(p);
        await p.context().close();
      }
    });
  }

  test('data that comes late or not at all', async (t, b, url) => {
    const e = data.semiconductors.entries.find(x => x.videos.length) ?? data.semiconductors.entries[0],
      link = `[data-entry="${e.id}"] .en-open`;
    let p = await visit(b, `${url}semiconductors.html`, { slow: 400 });
    await p.click(link);
    await p.waitForSelector('.en-dialog[open]');
    t(
      !(await p.$('[data-detail]')) && (await p.textContent('.en-dialog')).includes(e.line),
      'name, line and picture are there before the long texts',
    );
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !location.hash);
    await p.waitForTimeout(500);
    t(!(await p.$('.en-dialog[open]')) && !(await p.$('[data-detail]')), 'closed while loading: it stays closed');
    await p.context().close();
    p = await visit(b, `${url}semiconductors.html`, { slow: 400 });
    await p.fill('[data-search]', 'qqqzzz');
    t(
      /searching/.test(await p.textContent('[data-count]')) && !(await p.isVisible('[data-empty]')),
      'it does not say "nothing" while the texts are on their way',
    );
    await settled(p);
    t(await p.isVisible('[data-empty]'), 'and says it afterwards');
    await p.context().close();
    p = await visit(b, `${url}semiconductors.html`);
    p.log.cut = true;
    await p.click(link);
    await p.waitForSelector('[data-again]');
    t(await p.isVisible('.en-dialog a.btn'), 'the file does not come: a message, a second try and a link');
    await p.context().setOffline(true);
    await p.click('[data-again]');
    await p.waitForFunction(() => document.querySelector('[data-again]') && !document.querySelector('.en-dialog a.btn'));
    t(true, 'without a connection there is no link that cannot work');
    await p.context().setOffline(false);
    p.log.cut = false;
    await p.click('[data-again]');
    await opened(p, e.id);
    t(true, 'the second try works');
    t(
      p.log.errors.every(x => /ERR_(FAILED|INTERNET_DISCONNECTED)/.test(x)),
      `only the refused files are reported: ${p.log.errors}`,
    );
    await p.context().close();
    p = await visit(b, `${url}semiconductors.html`, { lost: true });
    await p.waitForFunction(() => document.querySelectorAll('.en-pic.en-lost').length > 2);
    const box = await p.$eval('.en-pic', x => [x.clientWidth, x.clientHeight]);
    t(Math.abs(box[0] / box[1] - 1.5) < 0.02, 'a picture that does not load keeps its place');
    await p.click(link);
    await opened(p, e.id);
    t(await p.isVisible('.en-lost'), 'also in the window');
    await p.context().close();
  });

  test('videos: list, search and groups', async (t, b, url) => {
    const p = await visit(b, `${url}engineering-videos.html`),
      all = videos.videos,
      ids = all.map(v => v.id),
      n = all.length,
      who = new Map(SECTIONS.flatMap(s => data[s].entries.map(e => [e.id, [s, e]])));
    t(same(await seen(p), ids) && (await count(p)) === n, 'all videos in the order of the file');
    const cards = await p.$$eval('.en-list > li', l =>
      l.map(x => {
        const y = x.querySelector('[data-video]'),
          i = y.querySelector('img');
        return {
          id: y.dataset.video,
          tag: y.tagName,
          text: y.textContent,
          all: x.textContent,
          src: i.getAttribute('src'),
          size: `${i.getAttribute('width')}x${i.getAttribute('height')}`,
          lazy: i.loading,
          a: [...x.querySelectorAll('a')].map(z => z.getAttribute('href')),
        };
      }),
    );
    const label = {
      maker: 'Official maker',
      university: 'University',
      research: 'Research institute',
      museum: 'Museum',
      agency: 'Space agency',
      press: 'Press',
      community: 'Community',
    };
    cards.forEach((c, i) => {
      const v = all[i];
      t(
        c.id === v.id &&
          c.tag === 'BUTTON' &&
          c.src === `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` &&
          c.size === '480x360' &&
          (c.lazy === 'lazy') === i > 2,
        `${v.id}: button with cover`,
      );
      t([v.title, v.by, label[v.kind]].every(x => squeeze(c.text).includes(squeeze(x))) && c.all.includes(v.about), `${v.id}: title, channel, kind`);
      t(
        same(c.a, [
          `https://www.youtube.com/watch?v=${v.id}`,
          ...v.entries.filter(id => who.has(id)).map(id => `${who.get(id)[0]}.html#e=${enc(id)}`),
        ]),
        `${v.id}: links ${c.a}`,
      );
    });
    for (const g of videos.groups) {
      await p.click(`[data-group="${g.id}"]`);
      const l = all.filter(v => v.groups.includes(g.id)).map(v => v.id);
      t(
        same(await seen(p), l) &&
          (await count(p)) === l.length &&
          (await hash(p)) === `#g=${g.id}` &&
          (await p.textContent(`[data-group="${g.id}"]`)).trim().endsWith(String(l.length)) &&
          (await p.textContent('p[data-line]')) === g.line,
        `group ${g.id}`,
      );
    }
    await p.click('[data-group=""]');
    for (const k of new Set(all.map(v => v.kind))) {
      await p.selectOption('[data-kind]', k);
      t(
        same(
          await seen(p),
          all.filter(v => v.kind === k).map(v => v.id),
        ),
        `kind ${k}`,
      );
    }
    await p.selectOption('[data-kind]', '');
    const words = v => plain([v.title, v.by, v.about, ...v.entries.map(id => who.get(id)?.[1].name)].join(' '));
    for (const i of [0, 1, 2, 3, 4]) {
      const v = all[(i * 37) % n],
        w = (i % 2 ? v.by : v.title).split(/[^\p{L}\p{N}]+/u).sort((x, y) => y.length - x.length)[0];
      await p.fill('[data-search]', w);
      t(
        same(
          await seen(p),
          all.filter(x => words(x).includes(plain(w))).map(x => x.id),
        ),
        `search "${w}"`,
      );
    }
    await p.fill('[data-search]', 'qqqzzz');
    t((await p.isVisible('[data-empty]')) && (await count(p)) === 0, 'nothing found: a message');
    await p.click('[data-empty] button');
    t((await count(p)) === n, 'its button clears the search');
    t(!p.log.data.length && !p.log.outside.some(u => /nocookie/.test(u)), 'neither data nor player loaded so far');
    await t.calm(p);
  });

  test('videos: one player, only after the click', async (t, b, url) => {
    const p = await visit(b, `${url}engineering-videos.html`),
      [one, two] = videos.videos,
      frames = () =>
        p.$$eval('iframe', l =>
          l.map(x => [x.getAttribute('src'), x.title, x.allow, x.hasAttribute('allowfullscreen'), x.getAttribute('referrerpolicy')]),
        ),
      play = v => p.click(`[data-video="${v.id}"]`);
    const want = v => [
      [
        `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`,
        v.title,
        'autoplay; encrypted-media; picture-in-picture; fullscreen',
        true,
        'strict-origin-when-cross-origin',
      ],
    ];
    t(!(await frames()).length, 'no player before the click');
    await play(one);
    t(same(await frames(), want(one)), 'the player with its attributes');
    t((await hash(p)) === `#v=${one.id}`, 'the address names the video');
    await play(two);
    t(same(await frames(), want(two)) && (await p.isVisible(`[data-video="${one.id}"]`)), 'only one plays, the other is a cover again');
    t(p.log.outside.filter(u => /nocookie/.test(u)).length === 2, 'one request for each click');
    await p.fill('[data-search]', two.title);
    t((await frames()).length === 1, 'it goes on while its card is there');
    await p.fill('[data-search]', 'qqqzzz');
    t(!(await frames()).length, 'and stops when the filter takes the card away');
    await t.calm(p);
    await p.context().close();
    const v = videos.videos[Math.floor(videos.videos.length / 2)],
      q = await visit(b, `${url}engineering-videos.html#v=${v.id}`);
    t(
      (await q.$eval(`[data-video="${v.id}"]`, x => {
        const r = x.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && !!x.closest('.en-mark');
      })) && !(await q.$$('iframe')).length,
      '#v= shows the video and does not play it',
    );
    await q.waitForTimeout(150);
    t((await q.evaluate(() => document.activeElement.dataset.video)) === v.id, '#v= gives the focus to the video, so that Enter plays it');
    await q.context().close();
    const g = videos.groups[0],
      w = plain(videos.videos.find(x => x.groups.includes(g.id)).title)
        .split(/[^a-z0-9]+/)
        .sort((x, y) => y.length - x.length)[0],
      r = await visit(b, `${url}engineering-videos.html#g=${g.id}&q=${enc(w)}`),
      l = await seen(r);
    t(l.length > 0 && l.every(id => film.get(id).groups.includes(g.id)) && (await r.inputValue('[data-search]')) === w, '#g= and #q= together');
    await r.context().close();
    const x = await visit(b, `${url}engineering-videos.html#v=xxxxxxxxxxx`);
    t((await count(x)) === videos.videos.length && (await x.isVisible('.en-miss')), 'a wrong video id');
    await x.context().close();
    const [s, e] = SECTIONS.flatMap(k => data[k].entries.map(y => [k, y])).find(y => y[1].videos.length > 1) ?? [],
      z = await visit(b, `${url}${s}.html#e=${enc(e.id)}`);
    await opened(z, e.id);
    t(!z.log.outside.some(u => /nocookie/.test(u)), 'the window of a project loads no player');
    for (const id of e.videos.slice(0, 2)) await z.click(`[data-detail] [data-video="${id}"]`);
    t((await z.$$eval('iframe', y => y.length)) === 1, 'one player there too');
    await z.click('[data-close]');
    await closed(z);
    t(!(await z.$$('iframe')).length, 'closing stops it');
    await z.click(`[data-entry="${e.id}"] .en-open`);
    await opened(z, e.id);
    await z.click(`[data-detail] [data-video="${e.videos[0]}"]`);
    await z.waitForSelector('iframe');
    await z.waitForTimeout(150);
    t(await z.evaluate(() => document.activeElement.matches('.en-on')), 'the focus is beside the player, not in it');
    await z.keyboard.press('Escape');
    await closed(z);
    t(!(await z.$$('iframe')).length, 'Escape closes the window while a video plays');
    await z.click(`[data-entry="${e.id}"] .en-open`);
    await opened(z, e.id);
    await z.click(`[data-detail] [data-video="${e.videos[0]}"]`);
    await z.$eval('iframe', x => x.focus());
    await z.click('.en-on .en-vtext');
    await z.keyboard.press('Escape');
    await closed(z);
    t(!(await z.$$('iframe')).length, 'after using the player, a click beside it gives Escape back to the window');
    await t.calm(z);
  });

  test('no bigger photo than needed', async (t, b, url) => {
    const [s, e] =
      SECTIONS.flatMap(k => data[k].entries.map(y => [k, y])).find(y => y[1].photos[0]?.fullW > 960 && y[1].photos[0].src.includes('/500px-')) ?? [];
    if (!e) return;
    for (const [w, sharp, size] of [
      [1366, 1, 500],
      [1366, 2, 960],
      [390, 3, 500],
    ]) {
      const p = await visit(b, `${url}${s}.html#e=${enc(e.id)}`, { w, sharp });
      await opened(p, e.id);
      await p.waitForFunction(() => document.querySelector('.en-shot img').complete);
      t(
        (await p.$eval('.en-shot img', x => x.currentSrc)).includes(`/${size}px-`),
        `screen of ${w} px with ${sharp} dots for one px: the photo of ${size} px`,
      );
      await p.context().close();
    }
  });

  test('on paper', async (t, b, url) => {
    for (const sec of SECTIONS)
      for (const bg of ['dark', 'blue']) {
        const e = data[sec].entries.find(x => x.explain.length > 1 && x.refs.length > 2) ?? data[sec].entries[0],
          p = await visit(b, `${url}${sec}.html`, { bg });
        await p.emulateMedia({ media: 'print' });
        const look = () =>
          p.evaluate(() => {
            const see = x => !!x && x.checkVisibility() && x.getClientRects().length > 0,
              light = c =>
                c
                  .match(/[\d.]+/g)
                  .slice(0, 3)
                  .reduce((n, x) => n + +x, 0) / 3;
            const d = document.querySelector('.en-dialog'),
              g = d?.querySelector('.en-page');
            return {
              list: [...document.querySelectorAll('.en-card')].filter(see).length,
              tools: ['.ptop', '.en-tools', '.en-chips', '.en-bar', '.en-nav'].filter(q => see(document.querySelector(q))),
              dark: light(getComputedStyle(document.querySelector('.en-line')).color) < 90 && (!d || light(getComputedStyle(d).color) < 90),
              whole:
                !g ||
                (g.scrollHeight <= g.clientHeight + 1 &&
                  d.scrollHeight <= d.clientHeight + 1 &&
                  getComputedStyle(d).position === 'absolute' &&
                  getComputedStyle(document.documentElement).overflow === 'visible'),
            };
          });
        let r = await look();
        t(
          r.list === data[sec].entries.length && !r.tools.length && r.dark,
          `${sec}, ${bg}: the whole list in dark letters, without buttons: ${JSON.stringify(r)}`,
        );
        await p.evaluate(x => {
          location.hash = `#e=${x}`;
        }, enc(e.id));
        await opened(p, e.id);
        r = await look();
        t(!r.list && !r.tools.length && r.dark && r.whole, `${sec}, ${bg}: with a project open only this one, and all of it: ${JSON.stringify(r)}`);
        await p.emulateMedia({ media: 'screen' });
        await p.keyboard.press('Escape');
        await closed(p);
        t((await shown(p)).length === data[sec].entries.length, `${sec}, ${bg}: afterwards the list is there again`);
        await t.calm(p);
        await p.context().close();
      }
  });

  test('without JavaScript', async (t, b, url) => {
    for (const sec of SECTIONS) {
      const p = await visit(b, `${url}${sec}.html`, { js: false, w: 390, h: 844 }),
        all = data[sec].entries;
      t(
        (await p.locator('[data-entry]').count()) === all.length && (await p.locator('[data-entry]').last().isVisible()),
        `${sec}: all cards are there`,
      );
      t(!(await p.isVisible('.en-tools')) && (await p.isVisible('noscript .en-note, .en-note')), 'no dead search field, but a note');
      await p.click('.en-open >> nth=0');
      await p.waitForURL(/engineering\//);
      t(
        (await p.textContent('h1')) === all[0].name && (await p.locator('.en-shot img, .en-cover img').first().isVisible()),
        'a card leads to its page',
      );
      await t.calm(p);
      await p.context().close();
    }
    const p = await visit(b, `${url}engineering-videos.html`, { js: false });
    t((await p.locator('.en-vid').count()) === videos.videos.length, 'videos: all there, with links');
    t(read('engineering-videos.html').includes('<noscript>'), 'and a note');
  });
}
