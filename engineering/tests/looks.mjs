// What must be right on every page and every screen: width, sizes, contrast, movement, links.
import assert from 'node:assert/strict';
import { PAGES, SECTIONS, visit, ready, slowFiles } from './setup.mjs';

const THEMES = ['dark', 'white', 'blue'];

/** The entry with the most text, because that is where a small screen breaks first. */
const longest = entries => entries.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a));
const withDetails = (data, name) => { const section = name.replace('.html', ''); return SECTIONS.includes(section) ? `${name}#e=${longest(data[section].entries).id}` : name; };

/** Addresses with a filter: the smallest topic or group, a word that only the long texts have (it is found last), and a word that nothing has. */
function filtered(data, name) {
  const section = name.replace('.html', ''), smallest = (all, items, key) => all.map(({ id }) => [id, items.filter(item => item[key].includes(id)).length]).filter(([, count]) => count).sort((a, b) => a[1] - b[1])[0][0];
  if (!SECTIONS.includes(section)) return [`${name}#g=${smallest(data.videos.groups, data.videos.videos, 'groups')}`, `${name}#q=qqqqqq`];
  const { topics, entries } = data[section], short = JSON.stringify([topics, entries.map(e => [e.name, e.maker, e.country, e.line])]).toLowerCase();
  const word = entries.flatMap(e => e.explain.join(' ').split(/[^a-z]+/)).find(text => text.length > 7 && !short.includes(text));
  return [`${name}#t=${smallest(topics, entries, 'topics')}`, `${name}#q=${word}`, `${name}#q=qqqqqq`];
}
async function show(t, address, options) {
  const page = await ready(await visit(t, address, options));
  if (address.includes('#e=')) await page.waitForSelector('[data-detail][data-id]');
  return page;
}

/** Runs in the page: all texts whose colour is too close to what is behind them. Pictures count as white and as black. */
function weakTexts() {
  const read = color => { const [r, g, b, a = 1] = color.match(/[\d.]+/g).map(Number); return [r, g, b, a]; };
  const over = (top, under) => top.slice(0, 3).map((value, i) => value * top[3] + under[i] * (1 - top[3]));
  const light = color => { const [r, g, b] = color.map(value => { const v = value / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const known = new Map();
  function behind(element) { // every colour that can be behind an element
    if (!element) return [[255, 255, 255]];
    if (known.has(element)) return known.get(element);
    const style = getComputedStyle(element), under = element.matches('.en-pic') && element.querySelector('img, iframe') ? [[255, 255, 255], [0, 0, 0]] : behind(element.closest('dialog') === element ? null : element.parentElement);
    const flat = under.map(color => over(read(style.backgroundColor), color)), shades = style.backgroundImage.match(/rgba?\([^)]+\)/g) ?? ['rgba(0, 0, 0, 0)'];
    const all = flat.flatMap(color => shades.map(shade => over(read(shade), color))).map(color => color.map(Math.round)), result = [...new Map(all.map(color => [String(color), color])).values()];
    known.set(element, result);
    return result;
  }
  const weak = [];
  const check = (color, element, name) => { const worst = Math.min(...behind(element).map(under => contrast(over(read(color), under), under))); if (worst < 4.5) weak.push(`${name}: ${worst.toFixed(2)}`); };
  for (const element of document.querySelectorAll('main *, [data-detail] *')) {
    if (element.closest('noscript, .sr') || !element.checkVisibility({ opacityProperty: true })) continue;
    if ([...element.childNodes].some(node => node.nodeType === 3 && node.data.trim())) check(getComputedStyle(element).color, element, `${element.className || element.tagName} “${element.textContent.trim().slice(0, 30)}”`);
    if (element.placeholder) check(getComputedStyle(element, '::placeholder').color, element, 'placeholder');
  }
  return weak;
}

export const tests = {
  'nothing is wider than the screen, from 320 to 1920 px': async t => {
    for (const address of new Set(PAGES.flatMap(name => [name, withDetails(t.data, name)]))) for (const page = await show(t, address), widths = [320, 360, 390, 768, 1366, 1920]; widths.length;) {
      const width = widths.shift();
      await page.setViewportSize({ width, height: 800 });
      const wide = await page.evaluate(() => {
        const box = document.querySelector('[data-detail]') ?? document.documentElement, scrolls = element => element.closest('.en-chips'), edge = box.getBoundingClientRect().right;
        return { page: document.documentElement.scrollWidth > innerWidth, box: box.scrollWidth > box.clientWidth, parts: [...box.querySelectorAll('main *, .en-page *, .en-bar *')].filter(e => !scrolls(e) && !e.closest('.sr, .en-word, .en-pic') && e.getBoundingClientRect().right > edge + 1).map(e => e.className || e.tagName) };
      });
      assert.deepEqual(wide, { page: false, box: false, parts: [] }, `${address} at ${width} px`);
    }
  },

  'every button and link of the new pages is at least 44 px high': async t => {
    for (const name of PAGES) for (const width of [390, 1366]) {
      const page = await show(t, withDetails(t.data, name), { width, height: 800 });
      const small = await page.evaluate(() => [...document.querySelectorAll('main :is(a, button, input, select), [data-detail] :is(a, button)')].filter(e => e.checkVisibility() && e.getBoundingClientRect().height < 43.9).map(e => `${e.textContent.slice(0, 30)} ${e.getBoundingClientRect().height}`));
      assert.deepEqual(small, [], `${name} at ${width} px`);
    }
  },

  'all texts have a contrast of at least 4.5 on the three backgrounds': async t => {
    for (const theme of THEMES) for (const name of PAGES) {
      const page = await show(t, withDetails(t.data, name), { theme });
      assert.equal(await page.evaluate(() => document.documentElement.dataset.bg), theme);
      assert.deepEqual(await page.evaluate(weakTexts), [], `${name}, ${theme}`);
    }
  },

  ...Object.fromEntries(PAGES.map(file => [`nothing moves while ${file} loads`, async t => {
    for (const name of [file, ...filtered(t.data, file)]) for (const width of [390, 1366]) {
      const page = await visit(t, 'policy.html', { width, height: 844 });
      await slowFiles(page, 150);
      await page.addInitScript(() => {
        window.moved = [];
        const ours = ({ node }) => !node?.parentElement?.closest('header'); // the site's own menu moves a little on every page, also on the old ones
        new PerformanceObserver(list => { for (const shift of list.getEntries()) window.moved.push(...shift.sources.filter(ours).map(({ node }) => `${shift.value.toFixed(3)} ${node?.className || node?.nodeName}`)); }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(t.url + name); await ready(page);
      assert.deepEqual(await page.evaluate(() => window.moved), [], `${name} at ${width} px`);
      const heights = await page.evaluate(() => { const h = document.querySelector('h1'); return [-0.05, -0.02, 0].map(space => { h.style.letterSpacing = `${space}em`; return h.offsetHeight; }); });
      assert.equal(new Set(heights).size, 1, `${name} at ${width} px: the heading needs another number of lines in a narrower or wider font`);
    }
  }])),

  'links to other websites open in a new tab without giving anything away': async t => {
    for (const name of PAGES) {
      const page = await show(t, withDetails(t.data, name));
      const wrong = await page.evaluate(() => [...document.querySelectorAll('main a, [data-detail] a')].filter(a => a.origin !== location.origin && !(a.target === '_blank' && a.relList.contains('noopener') && a.relList.contains('noreferrer'))).map(a => a.href));
      assert.deepEqual(wrong, [], name);
      assert.deepEqual(page.errors, [], name);
    }
  },

  'the keyboard focus is visible, and nothing moves for people who do not want it': async t => {
    for (const name of PAGES) {
      const page = await show(t, name, { reducedMotion: 'reduce' }), first = await page.locator('[data-list] > li :is(a, button)').first();
      await page.focus('[data-search]'); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
      assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'none', `${name}: search`);
      await first.focus();
      assert.ok(await page.evaluate(() => [null, '::after'].some(part => { const style = getComputedStyle(document.activeElement, part); return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2; })), `${name}: first card`);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('main *')].filter(e => getComputedStyle(e).transitionDuration.split(', ').some(time => time !== '0s')).length), 0, `${name}: movement`);
    }
  },

  'the pages tell where photos and videos come from': async t => {
    for (const name of PAGES) {
      const page = await show(t, name), note = await page.innerText('.en-note');
      for (const word of ['Wikimedia Commons', 'YouTube', 'IP address', 'press play', 'own words', 'sources']) assert.ok(note.includes(word), `${name}: “${word}” is missing in the note`);
      assert.equal(await page.locator('h1').count(), 1);
    }
  },
};
