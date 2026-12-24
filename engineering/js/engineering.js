// Behaviour of the engineering pages. The finished cards are already in the page (engineering/tools/build.mjs writes them).
// This file adds search, filters, the details view, the video player, and addresses that can be shared:
//   #t=litho&q=euv    topic and search words (also g= group of videos, c= country, k= kind)
//   #e=euv-nxe        one project,   #v=Jv40Viz-KTc    one video
// The words of the long texts are loaded when somebody searches, and the file of a project when somebody opens it.
import { h, toDom, detail, plain, arr } from './view.js?v=4b2ef19206';

const $ = (q, el = document) => el.querySelector(q),
  $$ = (q, el = document) => [...el.querySelectorAll(q)],
  quiet = () => {
    /* works without it */
  };
const list = $('.en-list'),
  input = $('[data-search]'),
  count = $('[data-count]'),
  empty = $('[data-empty]'),
  line = $('p[data-line]'),
  root = document.documentElement;
const films = list.dataset.unit === 'videos',
  [TAB, ONE] = films ? ['g', 'v'] : ['t', 'e'];
const tabs = $$('.en-chips button').map(el => ({ el, id: el.dataset.topic ?? el.dataset.group, name: el.firstChild.data.trim() })),
  names = new Map(tabs.map(t => [t.id, t.name]));
const picks = { c: $('select[data-country]'), k: $('select[data-kind]') };
const state = { tab: '', q: '', c: '', k: '', one: '' }; // one: the open project, or the marked video

/* ---------- search and filters ---------- */
const cards = $$(':scope > li', list).map(el => {
  const { in: tab, land = '', type, entry } = el.dataset,
    own = tab.split('|');
  const seen = $$(films ? 'b, .en-vby, .en-about, .en-more a' : 'h2, .en-by, .en-line', el).map(x => x.textContent);
  return {
    el,
    id: entry ?? el.id.slice(2),
    tabs: own,
    lands: land.split('|'),
    type,
    text: plain([...seen, ...(films ? [] : own.map(t => names.get(t)))].join(' ')),
  };
});
const byId = new Map(cards.map(c => [c.id, c]));

function filter() {
  const words = plain(state.q).split(' ').filter(Boolean);
  let n = 0;
  for (const c of cards) {
    const fits =
      (!state.tab || c.tabs.includes(state.tab)) &&
      (!state.c || c.lands.includes(state.c)) &&
      (!state.k || c.type === state.k) &&
      words.every(w => c.text.includes(w));
    c.el.hidden = !fits;
    n += fits;
  }
  const busy = words.length > 0 && loading,
    less = words.length > 0 && failed; // the long texts are on their way: do not say "nothing" too early
  count.textContent = `${n} of ${cards.length} ${list.dataset.unit}${busy ? ', still searching …' : less ? ' (only names and short texts: the long texts could not be loaded)' : ''}`;
  empty.hidden = n > 0 || busy;
  $('.en-info [data-reset]').hidden = !(state.tab || state.c || state.k || words.length);
  for (const t of tabs) t.el.setAttribute('aria-pressed', String(t.id === state.tab));
  line.textContent = tabs.find(t => t.id === state.tab)?.el.title ?? '';
  line.hidden = !line.textContent;
  if (playing?.box.closest('[hidden]')) stop();
}
// on a phone the topics are one row that moves sideways: bring the chosen one into view
function reveal() {
  const t = tabs.find(x => x.id === state.tab).el,
    row = t.parentElement;
  row.scrollLeft = t.offsetLeft - row.offsetLeft - (row.clientWidth - t.offsetWidth) / 2;
}

/* ---------- address ---------- */
const read = () => new URLSearchParams(location.hash.slice(1));
let seen; // seen: the address we have acted on
function write(how, mark = null) {
  const p = [
    [TAB, state.tab],
    ['q', state.q.trim()],
    ['c', state.c],
    ['k', state.k],
    [ONE, state.one],
  ]
    .filter(x => x[1])
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  try {
    history[`${how}State`](mark, '', location.pathname + location.search + (p && `#${p}`));
  } catch {
    /* Safari allows 100 changes in 30 seconds; the next one comes through */
  }
  seen = location.hash;
}
function changed() {
  if (films) mark('');
  filter();
  write('replace');
}

// what the address asks for: at the start, after Back and Forward, and after a click on a link like #t=litho
function route() {
  seen = location.hash;
  if (seen.length > 1 && !seen.includes('=')) return; // "Skip to content" and similar links are not ours
  const p = read(),
    known = (el, v) => (el && [...el.options].some(o => o.value === v) ? v : ''),
    one = p.get(ONE) ?? '',
    tab = p.get(TAB) ?? '',
    inside = dlg?.open && tab !== state.tab;
  Object.assign(state, { tab: names.has(tab) ? tab : '', q: p.get('q') ?? '', c: known(picks.c, p.get('c')), k: known(picks.k, p.get('k')) });
  input.value = state.q;
  for (const k in picks) if (picks[k]) picks[k].value = state[k];
  if (state.q) more();
  filter();
  reveal();
  $('.en-miss')?.remove();
  if (byId.has(one)) {
    if (films) mark(one);
    else if (state.one !== one || !dlg?.open) {
      near(byId.get(one).el);
      open(one);
    }
    return;
  }
  if (films) mark('');
  else if (dlg?.open) shut();
  if (inside) {
    $('.en-tools').scrollIntoView();
    tabs.find(t => t.id === state.tab).el.focus({ preventScroll: true });
  }
  if (one) {
    // a wrong or old address: say so and show the list
    $('.en-tools').before(
      toDom(
        h(
          'p',
          { class: 'note en-miss', role: 'status' },
          `The address you opened belongs to nothing on this page. Here are all the ${list.dataset.unit} we have.`,
        ),
      ),
    );
    state.one = '';
    write('replace');
  }
}

const near = el => {
  const r = el.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) el.scrollIntoView({ block: 'center' });
};

/* ---------- the long texts ---------- */
let loading = false,
  failed = false;
const once = job => {
  let run;
  return () =>
    (run ??= job().catch(e => {
      run = undefined;
      throw e;
    }));
}; // after a failure the next call tries again
const get = async u => {
  const r = await fetch(u);
  if (!r.ok) throw Error(`${u}: ${r.status}`);
  return r.json();
};
// the words of the long texts, for the search. Until they are here, or without a connection, the search looks at the cards
let full = films;
const texts = once(async () => {
  for (const [id, words] of Object.entries(await get(list.dataset.src))) {
    const c = byId.get(id);
    if (c) c.text += ` ${words}`;
  }
  full = true;
});
const more = () => {
  if (full || loading) return;
  loading = true;
  texts()
    .then(
      () => {
        failed = false;
      },
      () => {
        failed = true;
      },
    )
    .finally(() => {
      loading = false;
      filter();
    });
};
// everything about one project: a small file beside its plain page
const library = new Map(),
  asked = new Map(); // id → project, id → request on its way
function load(id) {
  if (library.has(id)) return Promise.resolve(library.get(id));
  if (!asked.has(id))
    asked.set(
      id,
      get($('.en-open', byId.get(id).el).getAttribute('href').replace(/html$/, `json?v=${list.dataset.v}`))
        .then(e => {
          library.set(id, e);
          return e;
        })
        .finally(() => asked.delete(id)),
    );
  return asked.get(id);
}

/* ---------- details view ---------- */
let dlg,
  page,
  opener,
  up = false,
  leaving = false,
  wanted = '',
  late;
const title = document.title; // up: the window is open and must be tidied after closing
const button = (name, attr, sign, side) =>
  h(
    'button',
    { type: 'button', [attr]: true },
    side && h('span', { class: 'en-sign', 'aria-hidden': 'true' }, sign),
    h('span', { class: 'en-word' }, name),
    !side && h('span', { class: 'en-sign', 'aria-hidden': 'true' }, sign),
  );
function make() {
  dlg = toDom(
    h(
      'dialog',
      { class: 'en-dialog', 'aria-labelledby': 'en-title' },
      h(
        'div',
        { class: 'en-bar' },
        button('Previous', 'data-prev', '←', true),
        button('Next', 'data-next', '→'),
        h('p', { class: 'en-pos', role: 'status' }),
        button('Close', 'data-close', '✕'),
      ),
      h('div', { class: 'en-page' }),
    ),
  );
  page = $('.en-page', dlg);
  document.body.append(dlg);
  let down;
  dlg.addEventListener('pointerdown', e => {
    down = e.target;
  });
  dlg.addEventListener('click', e => {
    if (e.target.closest('[data-close]') || (e.target === dlg && down === dlg && e.detail < 2)) shut(); // the button, or a click beside the window, but not the second one of a double click on a card
    const b = e.target.closest('[data-prev], [data-next]');
    if (b) {
      state.one = b.dataset.to;
      write('replace', history.state);
      open(state.one, true);
    }
    if (e.target.closest('[data-again]')) open(state.one);
  });
  dlg.addEventListener('keydown', e => {
    // Tab stays in the window
    if (e.key !== 'Tab') return;
    const all = $$('a[href], button, iframe', dlg).filter(x => x.getClientRects().length),
      end = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === end) {
      e.preventDefault();
      (e.shiftKey ? all.at(-1) : all[0]).focus();
    }
  });
  dlg.addEventListener('close', () => {
    if (!dlg.open) tidy();
  }); // Escape. The event comes a little late: another project may be open by then
}
function shut() {
  dlg.close();
  tidy();
}
function tidy() {
  if (!up) return;
  up = false;
  stop();
  page.replaceChildren();
  dlg.removeAttribute('data-detail');
  dlg.removeAttribute('data-id');
  root.classList.remove('en-lock', 'en-gutter');
  document.title = title;
  state.one = '';
  if (read().has(ONE)) {
    // not with Back: take the project out of the address, and the step we added out of the history
    const ours = history.state?.en;
    write('replace');
    if (ours) {
      leaving = true;
      history.back();
      late = setTimeout(left, 600);
    }
  }
  const at = document.activeElement;
  if (!at || at === document.body || dlg.contains(at)) $('.en-open', opener.el).focus({ preventScroll: true }); // most browsers have done this already
}
// The step back takes a moment. A project that is opened in this moment waits for it.
function left() {
  clearTimeout(late);
  if (!leaving) return;
  leaving = false;
  if (wanted) {
    const id = wanted;
    wanted = '';
    visit(id);
  }
}
function visit(id) {
  if (leaving) {
    wanted = id;
    return;
  }
  state.one = id;
  write('push', { en: 1 });
  open(id);
}

async function open(id, stay = false) {
  const card = byId.get(id);
  if (!dlg) make();
  state.one = id;
  if (!dlg.open) {
    opener = card;
    up = true;
    root.classList.toggle('en-gutter', innerWidth > root.clientWidth);
    root.classList.add('en-lock');
    dlg.showModal();
  } // the gutter: the page keeps its width without its scrollbar
  const row = cards.filter(c => !c.el.hidden),
    seq = row.includes(card) ? row : cards,
    i = seq.indexOf(card),
    n = seq.length;
  for (const [b, to] of [
    ['prev', seq[(i + n - 1) % n]],
    ['next', seq[(i + 1) % n]],
  ]) {
    const el = $(`[data-${b}]`, dlg),
      name = $('h2', to.el).textContent;
    el.dataset.to = to.id;
    el.hidden = n < 2;
    el.setAttribute('aria-label', `${b === 'prev' ? 'Previous' : 'Next'}: ${name}`);
    el.title = name;
  }
  $('.en-pos', dlg).replaceChildren(`${i + 1} of ${n}`, toDom(h('span', { class: 'sr' }, `: ${$('h2', card.el).textContent}`)));
  if (!library.has(id)) {
    draft(card, h('p', { class: 'en-quiet' }, 'Loading the details …'));
    focus(stay);
    stay = true;
  }
  try {
    await load(id);
  } catch {
    if (state.one !== id || !dlg.open) return;
    draft(
      card,
      h('p', { class: 'en-quiet', role: 'alert' }, 'The details could not be loaded. Please check your connection.'),
      h(
        'p',
        { class: 'row' },
        h('button', { type: 'button', 'data-again': true }, 'Try again'),
        navigator.onLine && h('a', { class: 'btn', href: $('.en-open', card.el).getAttribute('href') }, 'Open the plain page'),
      ),
    );
    focus(stay);
    return;
  }
  if (state.one !== id || !dlg.open) return; // closed or moved on while loading
  const e = library.get(id);
  stop();
  page.replaceChildren(toDom(detail(e, { topics: names, videos: new Map(arr(e.films).map(v => [v.id, v])) })));
  page.scrollTop = 0;
  dlg.dataset.id = id;
  dlg.dataset.detail = '';
  document.title = `${e.name} | ApNamaCroSasS`;
  focus(stay);
  for (const b of ['prev', 'next']) load($(`[data-${b}]`, dlg).dataset.to).catch(quiet); // so that the next step is quick
}
const focus = stay => {
  if (!stay || !dlg.contains(document.activeElement)) $('#en-title', dlg).focus({ preventScroll: true });
};
// what the card knows already, while the texts are on their way
function draft(card, ...rest) {
  dlg.removeAttribute('data-detail');
  dlg.removeAttribute('data-id');
  const pic = $('.en-pic img', card.el)?.cloneNode(),
    film = $('.en-film', card.el);
  page.replaceChildren(
    toDom(
      h(
        'article',
        { class: 'en-detail' },
        h(
          'div',
          { class: 'en-lead' },
          h('div', { class: 'en-top' }, h('div', { class: film ? 'en-cover' : 'en-shot' })),
          h(
            'div',
            { class: 'en-intro' },
            h('p', { class: 'en-kind' }, $('.en-kind', card.el).textContent),
            h('h2', { id: 'en-title', tabindex: '-1' }, $('h2', card.el).textContent),
            h('p', { class: 'en-say' }, $('.en-line', card.el).textContent),
            rest,
          ),
        ),
      ),
    ),
  );
  if (pic) {
    pic.removeAttribute('loading');
    $('.en-top > div', page).append(pic);
  }
  page.scrollTop = 0;
}

/* ---------- videos: one player at a time, and none before the click ---------- */
let playing = null;
function stop() {
  if (!playing) return;
  playing.box.remove();
  playing.button.hidden = false;
  playing = null;
}
function play(button) {
  stop();
  const id = button.dataset.video,
    name = $('b', button).textContent,
    words = $('.en-vtext', button).cloneNode(true);
  $('.sr', words)?.remove();
  const box = toDom(
    h(
      'div',
      { class: `en-play en-on${button.dataset.tall === undefined ? '' : ' en-high'}`, tabindex: '-1' },
      h(
        'div',
        { class: 'en-cover' },
        h('iframe', {
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`,
          title: name,
          allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
          allowfullscreen: true,
          referrerpolicy: 'strict-origin-when-cross-origin',
        }),
      ),
    ),
  );
  box.append(words);
  button.after(box);
  button.hidden = true;
  playing = { box, button };
  box.focus({ preventScroll: true }); // not the player itself: keys pressed there never reach this page, and Escape could not close the window
  if (films) {
    state.one = id;
    write('replace');
  } // so the address can be shared
}
// #v=ID on the page of the videos: show this one, even if a filter would hide it. It plays only after a click.
function mark(id) {
  $('.en-mark')?.classList.remove('en-mark');
  state.one = id;
  if (!id) return;
  const c = byId.get(id);
  if (c.el.hidden) {
    Object.assign(state, { tab: '', q: '', c: '', k: '' });
    input.value = '';
    picks.k.value = '';
    filter();
    write('replace');
  }
  c.el.classList.add('en-mark');
  const show = () => {
    if (state.one !== id || playing) return;
    c.el.scrollIntoView({ block: 'center' });
    $('[data-video]', c.el)?.focus({ preventScroll: true });
  };
  show();
  if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(show), { once: true }); // at the start the browser also goes to #v=ID, and takes the focus away
}

/* ---------- pictures that do not load leave a calm grey field ---------- */
const lost = img => img.closest('.en-pic, .en-shot, .en-cover')?.classList.add('en-lost');
document.addEventListener(
  'error',
  e => {
    if (e.target instanceof HTMLImageElement) lost(e.target);
  },
  true,
);
$$('img', list).forEach(i => {
  if (i.complete && !i.naturalWidth) lost(i);
});

/* ---------- start ---------- */
input.addEventListener('focus', more);
input.addEventListener('input', () => {
  state.q = input.value;
  more();
  changed();
});
input.addEventListener('keydown', e => {
  if (e.key === 'Enter' && matchMedia('(pointer: coarse)').matches) input.blur();
}); // the keyboard of a phone hides the result
for (const k in picks)
  picks[k]?.addEventListener('change', () => {
    state[k] = picks[k].value;
    changed();
  });
tabs.forEach(t =>
  t.el.addEventListener('click', () => {
    state.tab = state.tab === t.id ? '' : t.id;
    changed();
  }),
);
document.addEventListener('click', e => {
  if (e.target.closest('[data-reset]')) {
    Object.assign(state, { tab: '', q: '', c: '', k: '' });
    input.value = '';
    for (const k in picks) if (picks[k]) picks[k].value = '';
    changed();
    reveal();
    tabs[0].el.focus({ preventScroll: true });
  }
  const b = e.target.closest('[data-video]');
  if (b) play(b);
});
if (!films) {
  const pick = e => {
    const c = e.target.closest('.en-card');
    if (c && !e.target.closest('.en-cred a')) {
      e.preventDefault();
      visit(c.dataset.entry);
    }
  };
  // a click with Ctrl, Shift or the middle button opens the plain page in a new tab, as with any link
  list.addEventListener('click', e => {
    if (!(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) pick(e);
  });
  cards.forEach(c => {
    c.el.tabIndex = -1;
  });
  list.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('.en-card')) pick(e);
  });
}
// after our own step back the page is right already, and the address follows it
addEventListener('popstate', () => {
  if (leaving) {
    write('replace');
    left();
  } else route();
});
addEventListener('hashchange', () => {
  if (location.hash !== seen) route();
});
// For a quick first paint the cards further down are not drawn at once (see the styles). They get their real size when the browser says that
// it has painted, or before that if the address leads to one of them. So nothing jumps while somebody scrolls.
const whole = () => list.classList.add('en-all');
if (read().has(ONE)) whole();
else
  new PerformanceObserver((_, o) => {
    o.disconnect();
    whole();
  }).observe({ type: 'paint', buffered: true });
route();
// first.js has hidden the list if the address asks for a part of it. The cards take their places first and are shown one frame later.
(state.q && !films ? texts().catch(quiet) : Promise.resolve()).then(() =>
  requestAnimationFrame(() => setTimeout(() => root.classList.remove('en-wait'))),
);
