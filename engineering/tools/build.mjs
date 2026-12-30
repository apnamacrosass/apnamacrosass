#!/usr/bin/env node
// Builds the engineering pages from the library in engineering/data/*.json:
//   semiconductors.html, humanoids.html, engineering-videos.html      the lists with search and filters
//   engineering/semiconductors/ID.json, engineering/humanoids/ID.json  one small file for each project, for the details view
//   engineering/search/semiconductors.json, humanoids.json             the words of the long texts, for the search
//   engineering/semiconductors/ID.html, engineering/humanoids/ID.html  one plain page for each project: for search engines,
//                                                                      and for visitors whose browser runs no JavaScript
// and writes the ?v= version of our own styles, scripts and data into them.
//     node engineering/tools/build.mjs            write what has changed
//     node engineering/tools/build.mjs --check    only say whether everything is up to date
// tools/build.py runs it together with the other tools of the website: they write the menu, the footer and the security rules of the
// three lists, and what search engines read into all pages. This tool leaves these parts as they are, so it can run any number of times.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  El,
  h,
  attrsOf,
  arr,
  plain,
  word,
  KIND,
  VIDEO,
  PHOTO_HOSTS,
  photoOk,
  videoOk,
  photo,
  cover,
  credit,
  video,
  official,
  best,
  detail,
  out,
  watch,
} from '../js/view.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FIRST = 3; // so many pictures at the top load at once, the others when somebody scrolls to them

/* ---------- the words on the pages (n: number of entries in the data) ---------- */
const PAGES = {
  semiconductors: {
    file: 'semiconductors.html',
    tab: 'Semiconductors',
    unit: 'projects',
    h1: 'Semiconductor engineering',
    title: 'Semiconductor engineering: how chips are made',
    intro: n =>
      `How computer chips are made, shown with ${n} real projects: materials, machines, factories, laboratories and chips. Open one to see how it works, what it is made of and where its facts come from.`,
    about: n =>
      `How computer chips are made: ${n} real materials, machines, factories, laboratories and chips, with photos, videos, parts, steps and links to the sources.`,
  },
  humanoids: {
    file: 'humanoids.html',
    tab: 'Humanoids',
    unit: 'projects',
    h1: 'Humanoid robotics',
    title: 'Humanoid robotics: how real robots work',
    intro: n =>
      `How robots with legs, arms and hands are built, shown with ${n} real projects: robots, parts, programs and laboratories. Open one to see how it works, what it is made of and where its facts come from.`,
    about: n =>
      `How humanoid robots work: ${n} real robots, hands, parts and programs, with photos, videos, components, steps and links to the sources.`,
  },
  videos: {
    file: 'engineering-videos.html',
    tab: 'Videos',
    unit: 'videos',
    h1: 'Real engineering videos',
    title: 'Real engineering videos: chip factories, robots and laboratories',
    intro: n =>
      `${n} videos of real chip factories, robot laboratories and machines. Each one comes from its original channel: a company, a university, a research institute, a museum, the press or a community.`,
    about: n =>
      `${n} videos of real chip factories, humanoid robots, laboratories and machines, from the original channels of companies, universities, research institutes and museums.`,
  },
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = d => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d);
  return m && MONTHS[m[2] - 1] ? `${+m[3]} ${MONTHS[m[2] - 1]} ${m[1]}` : String(d ?? '');
};

/* ---------- tree → HTML: the only place where text becomes HTML, so everything is escaped here ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' },
  VOID = ['img', 'input', 'link', 'meta'];
const esc = s => String(s).replace(/[&<>"]/g, c => ESC[c]); // every attribute below stands in double quotes
export const html = x => {
  if (Array.isArray(x)) return x.map(html).join('\n');
  if (!(x instanceof El)) return esc(x);
  return `<${x.tag}${attrsOf(x)
    .map(([k, v]) => ` ${k}="${esc(v)}"`)
    .join('')}>${VOID.includes(x.tag) ? '' : `${x.kids.map(html).join('')}</${x.tag}>`}`;
};

/* ---------- parts of the pages ---------- */
const nav = now =>
  h(
    'nav',
    { class: 'en-nav', 'aria-label': 'Engineering pages' },
    h(
      'div',
      { class: 'wrap' },
      Object.entries(PAGES).map(([k, p]) => h('a', { href: p.file, 'aria-current': k === now && 'page' }, p.tab)),
    ),
  );
const choice = (label, attr, all, options) =>
  h(
    'label',
    null,
    label,
    h(
      'select',
      { [attr]: true, autocomplete: 'off' },
      h('option', { value: '' }, all),
      options.map(([v, t]) => h('option', { value: v }, t)),
    ),
  );
const chips = (label, attr, all, total, list) =>
  h(
    'div',
    { class: 'en-chips', role: 'group', 'aria-label': label },
    [{ id: '', name: all, n: total }, ...list].map(t =>
      h('button', { type: 'button', [attr]: t.id, title: t.line, 'aria-pressed': String(t.id === '') }, `${t.name} `, h('span', null, t.n)),
    ),
  );
const kinds = (words, items) => {
  const has = new Set(items.map(x => x.kind));
  return [...Object.keys(words).filter(k => has.delete(k)), ...has].map(k => [k, word(words, k)]);
};
const note = updated =>
  h(
    'p',
    { class: 'note info en-note' },
    h('b', null, 'Where this comes from. '),
    'Photos come from Wikimedia Commons, each with its author and licence. Videos come from the original channels on YouTube: the player loads only after you press play, and YouTube then sees your IP address. ',
    'Your browser gets the photos from Wikimedia and the covers of the videos from YouTube’s picture server, so these two see it too. ',
    'The descriptions are our own words, and the facts link to their sources. ',
    updated && `Last update: ${day(updated)}. `,
    'Did you find a mistake? ',
    h('a', { href: 'feedback.html' }, 'Tell us'),
    '.',
  );

function list(key, n, { hint, selects, tabs, attrs, items, updated, noscript }) {
  const p = PAGES[key];
  return [
    nav(key),
    h(
      'section',
      { class: 'psec', 'aria-labelledby': 'en-h' },
      h(
        'div',
        { class: 'wrap' },
        [
          h('div', { class: 'head' }, h('h1', { id: 'en-h' }, p.h1), h('p', null, p.intro(n))),
          h('noscript', null, h('p', { class: 'note info en-note' }, noscript)),
          h(
            'div',
            { class: 'en-tools', role: 'search', 'aria-label': `Search the ${p.unit}` },
            h(
              'label',
              { class: 'en-q' },
              'Search',
              h('input', {
                type: 'search',
                'data-search': true,
                placeholder: hint,
                maxlength: 100,
                autocomplete: 'off',
                spellcheck: 'false',
                enterkeyhint: 'search',
              }),
            ),
            selects,
          ),
          tabs,
          h('p', { class: 'en-gline', 'data-line': true, hidden: true }),
          h(
            'div',
            { class: 'en-info' },
            h('p', { 'data-count': true, role: 'status' }, `${n} of ${n} ${p.unit}`),
            h('button', { type: 'button', 'data-reset': true, hidden: true }, 'Clear'),
          ),
          h(
            'ul',
            { class: 'en-list', role: 'list', 'data-unit': p.unit, ...attrs },
            '\n',
            items.flatMap(x => [x, '\n']),
          ),
          h(
            'div',
            { class: 'empty en-empty', 'data-empty': true, hidden: true },
            h('p', null, `No ${p.unit} fit your search. Try fewer or other words, or look in all topics.`),
            h('button', { type: 'button', 'data-reset': true }, 'Clear search and filters'),
          ),
          note(updated),
        ].flatMap(x => [x, '\n']),
      ),
    ),
  ];
}

// An id is made of letters, digits and "-". Should one ever hold something else, it still cannot leave its folder.
const file = id => String(id).replace(/[^\w-]+/g, '_');

function card(e, i, sec, films) {
  const p = arr(e.photos).find(photoOk),
    v = p ? null : best(films),
    tall = p && p.h > p.w * 1.1;
  return h(
    'li',
    {
      class: 'en-card',
      id: `e=${e.id}`,
      'data-entry': e.id,
      'data-in': arr(e.topics).join('|'),
      'data-land': arr(e.country).join('|'),
      'data-type': e.kind,
    },
    h(
      'div',
      { class: `en-pic${tall ? ' en-tall' : ''}${v ? ' en-film' : ''}` },
      p ? photo(p, { eager: i < FIRST, first: i === 0 }) : v && cover(v, { eager: i < FIRST, alt: `Cover of the video: ${v.title}` }),
      v && h('span', { class: 'en-strip' }, official(v) ? 'Cover of the official video' : 'Cover of a video'),
      h('span', { class: 'en-kind' }, word(KIND, e.kind)),
    ),
    h('h2', null, h('a', { class: 'en-open', href: `engineering/${sec}/${file(e.id)}.html` }, e.name)),
    h('p', { class: 'en-by' }, [e.maker, arr(e.country).join(', ')].filter(Boolean).join(' · ')),
    h('p', { class: 'en-line' }, e.line),
    p
      ? credit(p)
      : v &&
          h(
            'span',
            { class: 'en-cred' },
            h('span', null, `Video: ${v.by} (${word(VIDEO, v.kind)})`),
            h('span', { class: 'en-links' }, out(watch(v.id), 'YouTube')),
          ),
  );
}

/* ---------- the page of a single project ---------- */
const MARK = '<!-- Written by engineering/tools/build.mjs. Do not change this file: change engineering/data and run the tool. -->';
// The voice of the page (js/hear) loads its lists and sounds from this site; its small voice is WebAssembly, which is all that 'wasm-unsafe-eval' allows
const RULES = `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; media-src 'self' data: blob:; style-src 'self'; font-src 'self'; img-src 'self' data: ${PHOTO_HOSTS.map(x => `https://${x}`).join(' ')} https://i.ytimg.com; base-uri 'none'; form-action 'none'; upgrade-insecure-requests`;
// The voice of the page: the same button as in tools/nav.py
const LISTEN = h(
  'button',
  { type: 'button', class: 'hearbtn', 'aria-pressed': 'false', 'aria-label': 'Listen to this page', title: 'Listen to this page' },
  h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: 'M4 9.5v5h4l5 4v-13l-5 4z' }), h('path', { class: 'w', d: 'M16.5 9a4.5 4.5 0 0 1 0 6' }), h('path', { class: 'w', d: 'M19 6.5a8 8 0 0 1 0 11' })),
  h('b', null, 'Listen'),
);
const STYLES = css => ['../../css/fonts.css', '../../css/pages.css', `../css/engineering.css?v=${css}`];
// What tools/seo.py has written into the head of a page: author, copyright, address, link preview and data for search engines
const seo = page => /<!-- seo: start[\s\S]*?<!-- seo: end -->\n/.exec(page ?? '')?.[0] ?? '';
function single(e, sec, ctx, css, before, after) {
  const p = PAGES[sec],
    step = (x, label) => x && h('a', { class: 'btn', href: `${file(x.id)}.html`, rel: label === 'Next' ? 'next' : 'prev' }, `${label}: ${x.name}`);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
${MARK}
${html([
  h('meta', { 'http-equiv': 'Content-Security-Policy', content: RULES }),
  h('meta', { name: 'referrer', content: 'strict-origin-when-cross-origin' }),
  h('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
  h('title', null, `${e.name} | ApNamaCroSasS`),
  h('meta', { name: 'description', content: e.line }),
  h('meta', { name: 'theme-color', content: '#0c1d47' }),
  h('link', { rel: 'icon', type: 'image/svg+xml', href: '../../assets/ams-logo.svg' }),
  // Chrome does not look ahead in a page with its rules in a <meta> tag, so the styles are named before the first script (see tools/security.py)
  ...STYLES(css).map(href => h('link', { rel: 'preload', as: 'style', href })),
  h('script', { src: '../../js/theme.js' }),
  h('script', { src: '../../js/hear.js', defer: true }),
  ...STYLES(css).map(href => h('link', { rel: 'stylesheet', href })),
])}
${ctx.seo}</head>
<body>
${html([
  h('a', { class: 'skip', href: '#main' }, 'Skip to content'),
  h(
    'header',
    { class: 'ptop' },
    h(
      'div',
      { class: 'wrap' },
      h(
        'a',
        { class: 'brand', href: '../../index.html', 'aria-label': 'ApNamaCroSasS, home page' },
        h('img', { src: '../../assets/ams-logo.svg', alt: '', width: 38, height: 38 }),
        h('span', { class: 'bname' }, 'ApNamaCroSasS'),
      ),
      LISTEN,
      h('nav', { class: 'en-back', 'aria-label': 'Main' }, h('a', { href: `../../${p.file}` }, `All ${ctx.total} projects`)),
      h('div', { class: 'pact' }, h('div', { class: 'themesw' })),
    ),
  ),
  h(
    'main',
    { id: 'main', class: 'wrap en-single' },
    '\n',
    detail(e, { ...ctx, one: true, list: `../../${p.file}` }),
    '\n',
    h('nav', { class: 'en-other', 'aria-label': 'Other projects' }, step(before, 'Previous'), step(after, 'Next')),
  ),
  h(
    'footer',
    { class: 'pfoot' },
    h(
      'div',
      { class: 'wrap' },
      h(
        'p',
        null,
        'Photos: Wikimedia Commons, with author and licence. Videos: the original channels on YouTube. The descriptions are our own words, and the facts link to their sources.',
      ),
      h('p', null, h('a', { href: `../../${p.file}` }, p.h1), ' · ', h('a', { href: '../../policy.html' }, 'Privacy policy and terms')),
      h('p', { class: 'fcopy' }, `© ${ctx.site.year} ${ctx.site.owner}. All Rights Reserved. `, h('a', { href: '../../policy.html#copyright' }, 'Photos and videos by other people belong to them.')),
    ),
  ),
])}
</body>
</html>
`;
}

// The words of the long texts that are not on the card already. The search looks for words inside of these, so a word that is a part of
// another one can be left out: this makes the file much smaller and finds the same.
function rest(e, topics) {
  const card = plain([e.name, e.maker, arr(e.country).join(', '), e.line, ...arr(e.topics).map(t => topics.get(t))].join(' ')),
    all = [...new Set(plain([arr(e.explain), arr(e.parts), arr(e.uses)].flat(2).join(' ')).split(' '))].filter(w => !card.includes(w));
  return all.filter(w => !all.some(x => x !== w && x.includes(w))).join(' ');
}

/* ---------- the three lists: our own parts in the frame of shop.html ---------- */
const START = '<!-- engineering: start -->',
  END = '<!-- engineering: end -->';
function frame(shop) {
  // for a page that does not exist yet
  let s = shop;
  const swap = (from, to) => {
    const x = s.replace(from, () => to);
    if (x === s) throw Error(`shop.html looks different now: ${from} was not found. Please adapt frame() in engineering/tools/build.mjs.`);
    s = x;
  };
  swap(/<link rel="stylesheet" href="css\/shop\.css[^>]*>/, `${START}\n${END}`);
  swap(/<script src="js\/currency\.js[^>]*><\/script>\n/, '');
  swap(/<script type="module" src="js\/shop\.js[^>]*><\/script>\n/, '');
  return s;
}
function fill(name, s, { title, about, head, main }) {
  const swap = (from, to) => {
    if (!from.test(s)) throw Error(`${name} has lost a part (${from}). Delete the file and run this tool again.`);
    s = s.replace(from, () => to);
  };
  swap(
    /<title>[^<]*<\/title>\n<meta name="description" content="[^"]*">/,
    `${html(h('title', null, `${title} | ApNamaCroSasS`))}\n${html(h('meta', { name: 'description', content: about }))}`,
  );
  swap(new RegExp(`${START}[\\s\\S]*?${END}`), `${START}\n${head}\n${END}`);
  swap(/<main id="main">[\s\S]*<\/main>/, `<main id="main">\n${main}\n</main>`);
  return s;
}

// read(file) gives the text of a file, or null. The answer is a Map: file → text it should have.
export function build(read) {
  const made = new Map(),
    hash = s => createHash('sha256').update(s).digest('hex').slice(0, 10),
    J = f => JSON.parse(read(`engineering/data/${f}.json`));
  const ver = f => `${f}?v=${hash(made.get(f) ?? read(f))}`;
  // engineering.js names the version of view.js that belongs to it
  made.set(
    'engineering/js/engineering.js',
    read('engineering/js/engineering.js').replace(/(from '\.\/view\.js)(?:\?v=\w*)?'/, (_, a) => `${a}?v=${hash(read('engineering/js/view.js'))}'`),
  );
  const css = ver('engineering/css/engineering.css'),
    head = html([
      h('script', { src: ver('engineering/js/first.js') }),
      h('link', { rel: 'stylesheet', href: css }),
      h('link', { rel: 'modulepreload', href: ver('engineering/js/view.js') }),
      h('script', { type: 'module', src: ver('engineering/js/engineering.js') }),
      h('noscript', null, h('style', null, '.en-tools, .en-chips { display: none }')),
    ]);
  const site = JSON.parse(read('tools/site.json')),
    film = J('videos'),
    videos = new Map(
      arr(film.videos)
        .filter(videoOk)
        .map(v => [v.id, v]),
    ),
    where = new Map(),
    count = (l, id, f) => l.filter(x => arr(x[f]).includes(id)).length;
  const page = (key, n, main) => {
    const p = PAGES[key];
    made.set(p.file, fill(p.file, read(p.file) ?? frame(read('shop.html')), { title: p.title, about: p.about(n), head, main: html(main) }));
  };

  for (const sec of ['semiconductors', 'humanoids']) {
    const d = J(sec),
      all = arr(d.entries),
      n = all.length,
      topics = new Map(arr(d.topics).map(t => [t.id, t.name])),
      lands = [...new Set(all.flatMap(e => arr(e.country)))].sort((a, b) => (a < b ? -1 : 1));
    all.forEach((e, i) => {
      const f = `engineering/${sec}/${file(e.id)}`;
      if (made.has(`${f}.html`)) throw Error(`Two projects of ${sec}.json would share the page ${f}.html`);
      where.set(e.id, { href: `${PAGES[sec].file}#e=${encodeURIComponent(e.id)}`, name: e.name });
      made.set(`${f}.html`, single(e, sec, { topics, videos, total: n, site, seo: seo(read(`${f}.html`)) }, css.split('=')[1], all[i - 1], all[i + 1]));
      made.set(
        `${f}.json`,
        `${JSON.stringify({
          ...e,
          films: arr(e.videos)
            .map(id => videos.get(id))
            .filter(Boolean)
            .map(({ id, title, by, kind, about, tall }) => ({ id, title, by, kind, about, tall })),
        })}\n`,
      );
    });
    const search = `engineering/search/${sec}.json`;
    made.set(search, `${JSON.stringify(Object.fromEntries(all.map(e => [e.id, rest(e, topics)])), null, 0)}\n`);
    page(
      sec,
      n,
      list(sec, n, {
        updated: d.updated,
        hint: 'Name, company, part or use',
        noscript: 'Search and filters need JavaScript. Without it, every project opens as its own page.',
        selects: [
          choice(
            'Country',
            'data-country',
            'All countries',
            lands.map(c => [c, c]),
          ),
          choice('Kind', 'data-kind', 'All kinds', kinds(KIND, all)),
        ],
        tabs: chips(
          'Topics',
          'data-topic',
          'All topics',
          n,
          arr(d.topics).map(t => ({ ...t, line: null, n: count(all, t.id, 'topics') })),
        ),
        attrs: { 'data-src': ver(search), 'data-v': hash(all.map(e => made.get(`engineering/${sec}/${file(e.id)}.json`)).join('')) },
        items: all.map((e, i) =>
          card(
            e,
            i,
            sec,
            arr(e.videos)
              .map(id => videos.get(id))
              .filter(Boolean),
          ),
        ),
      }),
    );
  }

  const all = [...videos.values()],
    n = all.length;
  page(
    'videos',
    n,
    list('videos', n, {
      updated: film.updated,
      hint: 'Title, channel or subject',
      noscript: 'Search, filters and the player need JavaScript. Without it, the link below each video opens it on YouTube.',
      selects: [choice('Channel', 'data-kind', 'All channels', kinds(VIDEO, all))],
      tabs: [
        chips(
          'Groups',
          'data-group',
          'All videos',
          n,
          arr(film.groups).map(g => ({ ...g, n: count(all, g.id, 'groups') })),
        ),
      ],
      items: all.map((v, i) =>
        h(
          'li',
          { class: 'en-vid', id: `v=${v.id}`, 'data-in': arr(v.groups).join('|'), 'data-type': v.kind },
          video(v, {
            eager: i < FIRST,
            more: arr(v.entries)
              .filter(id => where.has(id))
              .map(id => h('a', { href: where.get(id).href }, where.get(id).name)),
          }),
        ),
      ),
    }),
  );
  return made;
}

/* ---------- command line ---------- */
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const at = f => path.join(ROOT, f),
    read = f => (fs.existsSync(at(f)) ? fs.readFileSync(at(f), 'utf8') : null),
    made = build(read);
  const changed = [...made].filter(([f, text]) => read(f) !== text).map(([f]) => f);
  // pages and files of projects that are no longer in the data
  const gone = ['semiconductors', 'humanoids']
    .map(s => `engineering/${s}`)
    .filter(d => fs.existsSync(at(d)))
    .flatMap(d => fs.readdirSync(at(d)).map(f => `${d}/${f}`))
    .filter(f => !made.has(f) && (f.endsWith('.json') || (f.endsWith('.html') && read(f).includes(MARK))));
  if (process.argv.includes('--check')) {
    if (changed.length + gone.length) {
      console.log(
        `The engineering pages are OLD (${[...changed, ...gone].slice(0, 6).join(', ')}${changed.length + gone.length > 6 ? ' …' : ''}): run  node engineering/tools/build.mjs`,
      );
      process.exit(1);
    }
    console.log(`The engineering pages are up to date (${made.size} files).`);
  } else {
    for (const f of changed) {
      fs.mkdirSync(path.dirname(at(f)), { recursive: true });
      fs.writeFileSync(at(f), made.get(f));
    }
    gone.forEach(f => fs.unlinkSync(at(f)));
    console.log(
      `${made.size} files: ${changed.length} written, ${gone.length} removed.${changed.some(f => !f.includes('/')) ? ' Now run  python3 tools/build.py' : ''}`,
    );
  }
}
