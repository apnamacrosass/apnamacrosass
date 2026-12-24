// What a visitor sees: five widths, three backgrounds, sizes for fingers, contrast, and nothing that moves while the page loads.
import { load, SECTIONS, visit } from './site.mjs';

// How much may move while a page loads (Google calls everything up to 0.1 good). Not 0, because about 2 of 100 texts break
// at another word when the real font takes the place of the stand-in, and then a card is one line longer or shorter.
const MOVES = 0.02;

// runs in the page: what sticks out, what is too small to tap, what is hard to read
const inspect = where => {
  const wide = document.documentElement.clientWidth,
    name = x =>
      `${x.tagName.toLowerCase()}.${x.className?.baseVal ?? x.className} "${(x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 30)}"`,
    box = x => x.getBoundingClientRect(),
    all = [...document.querySelectorAll(where)]
      .flatMap(r => [...r.querySelectorAll('*')])
      .filter(x => x.getClientRects().length && getComputedStyle(x).visibility === 'visible' && !x.closest('.sr'));
  const out = all.filter(x => !x.closest('.en-chips, .en-nav') && (box(x).right > wide + 1 || box(x).left < -1)).map(name);
  const small = all
    .filter(x => x.matches('a[href], button, input, select, summary'))
    .filter(x => box(x).height < 43.5 || box(x).width < 24)
    .map(x => `${name(x)} ${Math.round(box(x).width)}x${Math.round(box(x).height)}`);
  // colours as [r, g, b, alpha]; Chrome writes mixed colours as color(srgb …) with parts of 1
  const colours = s =>
    [...String(s).matchAll(/(rgba?|color)\(([^)]*)\)/g)].map(m => {
      const v = m[2].match(/[\d.]+(?:e-?\d+)?/g).map(Number),
        c = m[1] === 'color' ? [v[0] * 255, v[1] * 255, v[2] * 255] : v.slice(0, 3);
      return [...c, v[3] ?? 1];
    });
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])),
    light = c => {
      const [r, g, b] = c.map(v => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
  const ratio = (a, b) => {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  // every colour that can be behind an element: all stops of a gradient, and black and white behind something on a photo
  const behind = el => {
    if (!el) return [[255, 255, 255]];
    if (el.matches('.en-pic, .en-cover') && el.querySelector('img'))
      return [
        [0, 0, 0],
        [255, 255, 255],
      ];
    const s = getComputedStyle(el),
      own = [...colours(s.backgroundColor), ...(el === document.body || el === document.documentElement ? [] : colours(s.backgroundImage))].filter(
        c => c[3] > 0,
      );
    if (!own.length) return behind(el.parentElement);
    const solid = own.every(c => c[3] === 1) && own;
    return solid ? solid.map(c => c.slice(0, 3)) : own.flatMap(c => behind(el.parentElement).map(u => over(c, u)));
  };
  const pale = [];
  for (const x of all) {
    if (![...x.childNodes].some(k => k.nodeType === 3 && k.data.trim()) && !x.matches('input, select')) continue;
    const s = getComputedStyle(x),
      ink = colours(x.matches('input') ? getComputedStyle(x, '::placeholder').color : s.color)[0],
      big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    const r = Math.min(...behind(x).map(u => ratio(over(ink, u), u)));
    if (r < (big ? 3 : 4.5)) pale.push(`${name(x)} ${r.toFixed(2)}`);
  }
  return { out: out.slice(0, 5), small: small.slice(0, 5), pale: pale.slice(0, 5), n: all.length };
};

const wait = p => p.waitForFunction(() => !document.documentElement.classList.contains('en-wait'));
export default function (test) {
  const some = s => {
      const all = load(s).entries,
        score = e => JSON.stringify(e).length;
      return [...all].sort((a, b) => score(b) - score(a))[0].id;
    },
    none = SECTIONS.flatMap(s =>
      load(s)
        .entries.filter(e => !e.photos.length)
        .slice(0, 1)
        .map(e => [s, e.id]),
    )[0];
  const places = [
    ...SECTIONS.map(s => [`${s}.html`, 'main']),
    ['engineering-videos.html', 'main'],
    [`semiconductors.html#e=${some('semiconductors')}`, '.en-dialog'],
    none ? [`${none[0]}.html#e=${none[1]}`, '.en-dialog'] : [`humanoids.html#e=${some('humanoids')}`, '.en-dialog'],
    [`engineering/semiconductors/${some('semiconductors')}.html`, 'main, footer'],
  ];
  for (const [w, h] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1366, 900],
    [1920, 1080],
  ])
    test(`${w} px wide`, async (t, b, url) => {
      const p = await visit(b, null, { w, h });
      for (const [page, where] of places) {
        await p.goto(`${url}${page.replace(/(#|$)/, `?${w}$1`)}`, { waitUntil: 'load' });
        if (where === '.en-dialog') await p.waitForSelector('[data-detail]');
        const r = await p.evaluate(inspect, where);
        t(r.n > 20 && !r.out.length, `${page}: sticks out: ${r.out}`);
        t(!r.small.length, `${page}: too small to tap: ${r.small}`);
        await p.waitForTimeout(200); // time for something to come late
        await p.evaluate(async () => {
          const x = document.querySelector('.en-page') ?? document.scrollingElement;
          for (let y = 0; y < Math.min(x.scrollHeight, 9000); y += innerHeight) {
            x.scrollTop = y;
            await new Promise(k => setTimeout(k, 25));
          }
          x.scrollTop = 0;
        });
        const s = await p.evaluate(() => window.shift);
        t(s < MOVES, `${page}: things move while loading (${s.toFixed(3)})`);
        t(
          (await p.evaluate(() => {
            scrollTo(500, scrollY);
            return scrollX;
          })) === 0,
          `${page}: the page scrolls sideways`,
        );
      }
      // an address with a filter: the other cards must not flash up first (each with another ?…, so that it is a new page and not only a new filter)
      const d = load('semiconductors'),
        v = load('videos'),
        word = d.entries[0].explain
          .join(' ')
          .split(/[^a-zA-Z]+/)
          .sort((x, y) => y.length - x.length)[0];
      for (const page of [
        `semiconductors.html#t=${d.entries.at(-1).topics[0]}`,
        `semiconductors.html#q=${word}`,
        `engineering-videos.html#g=${v.groups.at(-1).id}`,
      ]) {
        await p.goto(`${url}${page.replace(/#(.)/, `?${w}$1#$1`)}`, { waitUntil: 'load' });
        await wait(p);
        await p.waitForTimeout(200);
        const s = await p.evaluate(() => window.shift);
        t(s < MOVES, `${page}: things move while loading (${s.toFixed(3)})`);
      }
      await t.calm(p);
    });
  for (const bg of ['dark', 'white', 'blue'])
    test(`contrast on ${bg}`, async (t, b, url) => {
      const p = await visit(b, null, { bg, w: 390, h: 844, less: true });
      for (const [page, where] of places) {
        await p.goto(`${url}${page.replace(/(#|$)/, '?c$1')}`, { waitUntil: 'load' });
        if (where === '.en-dialog') await p.waitForSelector('[data-detail]');
        t((await p.evaluate(() => document.documentElement.dataset.bg)) === bg, 'background');
        const r = await p.evaluate(inspect, where);
        t(!r.pale.length, `${page}: hard to read: ${r.pale}`);
      }
      await p.goto(`${url}semiconductors.html?d#t=${load('semiconductors').entries[0].topics[0]}`);
      const r = await p.evaluate(inspect, 'main');
      t(!r.pale.length, `chosen topic: ${r.pale}`);
    });
  test('focus and calm motion', async (t, b, url) => {
    const p = await visit(b, `${url}semiconductors.html`, { less: true }),
      ring = () =>
        p.evaluate(() => {
          const x = document.activeElement,
            s = getComputedStyle(x),
            a = getComputedStyle(x, '::after');
          return [s, a].some(k => k.outlineStyle !== 'none' && parseFloat(k.outlineWidth) >= 2 && !/, 0\)$|transparent/.test(k.outlineColor))
            ? ''
            : `${x.tagName}.${x.className}`;
        });
    await p.focus('[data-search]');
    for (let i = 0; i < 24; i++) {
      const r = await ring();
      t(!r, `no visible focus on ${r}`);
      await p.keyboard.press('Tab');
    }
    await p.focus('.en-open');
    await p.keyboard.press('Enter');
    await p.waitForSelector('[data-detail]');
    t(
      await p.$eval(
        '.en-dialog',
        x => ['none', ''].includes(getComputedStyle(x).animationName) || parseFloat(getComputedStyle(x).animationDuration) < 0.01,
      ),
      'no movement when the visitor does not want it',
    );
    for (let i = 0; i < 12; i++) {
      await p.keyboard.press('Tab');
      const r = await ring();
      t(!r, `no visible focus in the window on ${r}`);
    }
  });
}
