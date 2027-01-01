// The templates of the engineering pages. They are used twice, so that both always look the same:
//   engineering/tools/build.mjs turns them into HTML text for the finished pages,
//   engineering.js turns them into elements for the details view.
// A template is a tree made with h(tag, attributes, ...children). Text from the data is only ever a child or an
// attribute value of that tree, never markup: a name like "<script>" is shown as these letters and does nothing.

export class El {
  constructor(tag, attrs, kids) {
    this.tag = tag;
    this.attrs = attrs ?? {};
    this.kids = kids;
  }
}
const none = x => x === null || x === undefined || x === false;
export const h = (tag, attrs, ...kids) =>
  new El(
    tag,
    attrs,
    kids.flat(Infinity).filter(k => !none(k) && k !== ''),
  );
export const attrsOf = el =>
  Object.entries(el.attrs)
    .filter(([, v]) => !none(v))
    .map(([k, v]) => [k, v === true ? '' : String(v)]);
export function toDom(x) {
  if (!(x instanceof El)) return document.createTextNode(String(x));
  const el = document.createElement(x.tag);
  for (const [k, v] of attrsOf(x)) el.setAttribute(k, v);
  el.append(...x.kids.map(toDom));
  return el;
}

/* ---------- words ---------- */
export const VIDEO = {
  maker: 'Official maker',
  university: 'University',
  research: 'Research institute',
  museum: 'Museum',
  agency: 'Space agency',
  press: 'Press',
  community: 'Community',
};
export const KIND = {
  technology: 'Technology',
  machine: 'Machine',
  factory: 'Factory',
  lab: 'Laboratory',
  chip: 'Chip',
  robot: 'Robot',
  component: 'Component',
  software: 'Software',
  event: 'Event',
};
const REF = {
  official: 'Official',
  agency: 'Public agency',
  paper: 'Paper',
  museum: 'Museum',
  encyclopedia: 'Encyclopedia',
  code: 'Code',
  press: 'Press',
};
export const word = (words, key) => (Object.hasOwn(words, key) ? words[key] : String(key ?? ''));
// for the search: small letters without accents, one kind of hyphen and quotation mark, one space between words and
// between a number and its unit, so that "300mm" finds the same as "300 mm"
const UNIT = /(\d)(?=(?:[nμcmk]?m|[mk]g|[kmg]?w|[km]?wh|mah|[kmg]?hz|[kmgt]i?b|lb|ft|v|°c)(?![\p{L}\d]))/gu;
const OTHER = { ø: 'o', ł: 'l', đ: 'd', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', '‘': "'", '’': "'", '“': '"', '”': '"' };
export const plain = s =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[øłđıßæœ‘’“”]/g, x => OTHER[x])
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(UNIT, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();

/* ---------- addresses: only what we expect ---------- */
export const arr = x => (Array.isArray(x) ? x : []);
const url = u => {
  try {
    return new URL(String(u));
  } catch {
    return null;
  }
};
const web = u => /^https?:$/.test(url(u)?.protocol);
const host = u => (url(u)?.hostname ?? '').replace(/^www\./, '');
export const PHOTO_HOSTS = ['upload.wikimedia.org', 'thumb.wikimedia.org'];
export const photoOk = p => {
  const u = url(p?.src);
  return u?.protocol === 'https:' && PHOTO_HOSTS.includes(u.hostname);
};
export const videoOk = v => /^[\w-]{11}$/.test(v?.id);
export const watch = id => `https://www.youtube.com/watch?v=${id}`;
// a link to another website; an address that is not a web address stays plain text
export const out = (to, text, attrs = {}) =>
  web(to) ? h('a', { href: to, target: '_blank', rel: 'noopener noreferrer', ...attrs }, text) : h('span', null, text);

/* ---------- photos ---------- */
const CALM = { decoding: 'async', referrerpolicy: 'no-referrer' }; // src comes last in a picture: some browsers follow only what is set before it
export const credit = p =>
  h(
    'span',
    { class: 'en-cred' },
    h('span', null, `Photo: ${p.by}`),
    h('span', { class: 'en-links' }, out(p.licUrl, p.lic), out(p.page, 'Wikimedia Commons')),
  );
// The 500 px file is enough for cards, and in the details view for screens with one pixel per point. Large, sharp screens take the 960 px
// file there. A phone keeps the 500 px file, which the card has loaded already, so the photo is there at once ("160px" makes the browser choose it).
const LEAD = '(max-width: 500px) 160px, 500px',
  MORE = '(max-width: 500px) 160px, 350px';
export function photo(p, { eager = false, first = false, sizes = '' } = {}) {
  const src = String(p.src).trim().replace(/\s/g, '%20'),
    big = sizes && p.fullW > 960 && src.includes('/500px-') ? src.replace('/500px-', '/960px-') : '';
  return h('img', {
    ...CALM,
    loading: !eager && 'lazy',
    fetchpriority: first && 'high',
    width: p.w,
    height: p.h,
    alt: p.alt ?? '',
    sizes: big ? sizes : null,
    srcset: big ? `${src} 500w, ${big} 960w` : null,
    src,
  });
}
const figure = (p, opt) =>
  h('figure', { class: 'en-fig' }, h('div', { class: 'en-shot' }, photo(p, opt)), h('figcaption', null, p.alt && h('span', null, p.alt), credit(p)));

/* ---------- videos ---------- */
export const cover = (v, { eager = false, alt = '' } = {}) =>
  h('img', { ...CALM, loading: !eager && 'lazy', width: 480, height: 360, alt, src: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` });
// for a project without a photo: the video of the maker, or else of another official channel, or else the first one
export const official = v => !['press', 'community'].includes(v.kind);
export const best = l => l.find(v => v.kind === 'maker') ?? l.find(official) ?? l[0];
// A cover with a play button. Nothing of the player is loaded before the click. Without JavaScript (live = false) it is a link to YouTube.
export function video(v, { live = true, eager = false, more = [] } = {}) {
  // more: links to the projects that use it
  const face = [
    h('span', { class: 'en-cover' }, cover(v, { eager }), h('i', { 'aria-hidden': 'true' })),
    h(
      'span',
      { class: 'en-vtext' },
      h('span', { class: 'en-vkind' }, word(VIDEO, v.kind)),
      live && h('span', { class: 'sr' }, 'Play: '),
      h('b', null, v.title),
      h('span', { class: 'en-vby' }, v.by),
    ),
  ];
  return [
    live
      ? h('button', { type: 'button', class: 'en-play', 'data-video': v.id, 'data-tall': !!v.tall }, face)
      : out(watch(v.id), face, { class: 'en-play' }),
    v.about && h('p', { class: 'en-about' }, v.about),
    h('p', { class: 'en-vlinks' }, out(watch(v.id), 'Open on YouTube', { class: 'en-x' })),
    more.length > 0 && h('p', { class: 'en-vlinks en-more' }, h('span', null, 'In our library:'), more),
  ];
}

/* ---------- one project with everything we know ---------- */
// topics: Map id → name, videos: Map id → video, list: address of the list page, one: true on the page of a single project
export function detail(e, { topics, videos, list = '', one = false }) {
  const [H, S] = one ? ['h1', 'h2'] : ['h2', 'h3'],
    text = x => arr(x).filter(t => !none(t) && t !== '');
  const photos = arr(e.photos).filter(photoOk),
    all = arr(e.videos)
      .map(id => videos.get(id))
      .filter(videoOk),
    refs = arr(e.refs),
    film = v => h('div', { class: 'en-vid' }, video(v, { live: !one }));
  // data-quiet: for the eye only, the voice of the page (js/hear/text.js) leaves it out
  const part = (title, ...kids) => h('section', null, h(S, null, title), kids),
    aside = (title, ...kids) => h('section', { 'data-quiet': true }, h(S, null, title), kids),
    rows = (kind, l) =>
      h(
        'dl',
        { class: `en-rows ${kind}` },
        l.map(([a, ...b]) => h('div', null, h('dt', null, a), h('dd', null, b))),
      );
  const steps = l =>
      h(
        'ol',
        { class: 'en-steps' },
        l.map(x => h('li', null, x)),
      ),
    links = (tag, l, small) =>
      h(
        tag,
        { class: 'en-refs' },
        l.map(r => h('li', null, out(r.url, [h('span', { class: 'en-x' }, r.title), h('small', null, small(r))]))),
      );
  const meta = [
    ['Maker', e.maker],
    ['Country', arr(e.country).join(', ')],
    ['Place', e.place],
    ['When', e.year],
  ].filter(x => x[1]);
  const source = n => refs[n - 1] && out(refs[n - 1].url, `Source ${n}`, { class: 'en-src', 'data-quiet': true, 'aria-label': `Source ${n}: ${refs[n - 1].title}` });
  const star = photos.length ? null : best(all),
    films = all.filter(v => v !== star),
    top = photos.length ? figure(photos[0], { eager: true, sizes: LEAD }) : star ? film(star) : h('p', { class: 'en-nopic' }, 'No picture');
  return h(
    'article',
    { class: 'en-detail' },
    h(
      'div',
      { class: 'en-lead' },
      h('div', { class: 'en-top', 'data-quiet': true }, top),
      h(
        'div',
        { class: 'en-intro' },
        h('p', { class: 'en-kind' }, word(KIND, e.kind)),
        h(H, { id: 'en-title', tabindex: !one && '-1' }, e.name),
        h('p', { class: 'en-say' }, e.line),
      ),
      rows('en-meta', meta),
      h(
        'div',
        { class: 'en-intro' },
        text(e.explain).map(p => h('p', null, p)),
        h(
          'p',
          { class: 'en-topics', 'data-quiet': true },
          arr(e.topics)
            .filter(t => topics.has(t))
            .map(t => h('a', { href: `${list}#t=${encodeURIComponent(t)}` }, topics.get(t))),
        ),
      ),
    ),
    h(
      'div',
      { class: 'en-two' },
      text(e.how).length > 0 && part('How it works', steps(text(e.how))),
      arr(e.parts).length > 0 && part('Components and materials', rows('en-parts', arr(e.parts))),
      text(e.process).length
        ? part('Manufacturing process', steps(text(e.process)))
        : e.processNote && part('Manufacturing process', h('p', { class: 'en-quiet' }, e.processNote)),
      h(
        'div',
        null,
        text(e.uses).length > 0 &&
          part(
            'Applications',
            h(
              'ul',
              { class: 'en-uses' },
              text(e.uses).map(x => h('li', null, x)),
            ),
          ),
        arr(e.facts).length > 0 &&
          part(
            'Facts and numbers',
            rows(
              'en-facts',
              arr(e.facts).map(([label, value, n]) => [label, h('span', null, value), source(n)]),
            ),
          ),
      ),
    ),
    photos.length > 1 &&
      aside(
        'More photos',
        h(
          'div',
          { class: 'en-figs' },
          photos.slice(1).map(p => figure(p, { sizes: MORE })),
        ),
      ),
    films.length > 0 &&
      aside(
        'Videos',
        !one && h('p', { class: 'en-quiet' }, 'The player loads after you press play. YouTube then sees your IP address.'),
        h('div', { class: 'en-films' }, films.map(film)),
      ),
    h(
      'div',
      { class: 'en-two' },
      refs.length > 0 &&
        aside(
          'References',
          links('ol', refs, r => [word(REF, r.kind), host(r.url)].filter(Boolean).join(' · ')),
        ),
      arr(e.learn).length > 0 &&
        aside(
          'Learning resources',
          links('ul', arr(e.learn), r => host(r.url)),
        ),
    ),
  );
}
