// The window with everything about one project. It exists only while it is open.
import { h, outside, webAddress } from './dom.js?v=79b266de82';
import { photoImage, photoCredit } from './photo.js?v=79b266de82';
import { videoCard, stopVideo } from './player.js?v=79b266de82';
import { projectKind, sourceKind } from './labels.js?v=79b266de82';

const website = url => new URL(url).hostname.replace(/^www\./, '');
const list = (tag, attributes, items) => h(tag, attributes, items.map(item => h('li', {}, item)));
const section = (title, content, extra = '') => h('section', { class: 'en-part' + extra }, h('h3', {}, title), content);

const figure = photo => h('figure', { class: 'en-photo' },
  h('div', { class: 'en-pic en-whole', style: `--w:${Number(photo.w) || 4};--h:${Number(photo.h) || 3}` }, photoImage(photo, true)),
  h('figcaption', {}, h('p', { 'aria-hidden': 'true' }, photo.alt), photoCredit(photo)));

function facts(project) {
  return h('ul', { class: 'en-facts' }, project.facts.map(([label, value, number]) => {
    const source = project.refs[number - 1];
    return h('li', {}, h('span', {}, label), h('b', {}, value), source && webAddress(source.url)
      && outside(source.url, { 'aria-label': `Source: ${source.title}` }, `Source: ${website(source.url)} ↗`));
  }));
}

const sources = items => h('ul', { class: 'en-sources' }, items.map(({ kind, title, url }) =>
  h('li', {}, outside(url, {}, h('b', {}, title, '\u00a0↗'), h('span', {}, [kind && sourceKind(kind), webAddress(url) && website(url)].filter(Boolean).join(' · '))))));

function about(entry, topics) {
  const rows = [['Maker', entry.maker], ['Country', entry.country.join(', ')], ['Where', entry.place], ['When', entry.year]].filter(([, value]) => value);
  return h('div', { class: 'en-meta' },
    h('dl', {}, rows.map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, value)))),
    h('div', { class: 'en-topics' }, topics.map(({ id, name }) => h('a', { href: '#t=' + encodeURIComponent(id) }, name))));
}

/** The parts below the first screen of the window. Empty lists in the data leave no empty heading. */
function parts(project, videos) {
  const photos = project.photos.slice(1), gallery = photos.length && section('More photos', h('div', { class: 'en-gallery' }, photos.map(figure)), photos.length > 1 ? ' en-full' : '');
  const pairs = [ // two beside each other on a wide screen
    photos.length === 1 && gallery,
    project.how.length && section('How it works', list('ol', { class: 'en-steps' }, project.how)),
    project.parts.length && section('Components and materials', h('table', { class: 'plain' }, h('tbody', {}, project.parts.map(([part, use]) => h('tr', {}, h('th', { scope: 'row' }, part), h('td', {}, use)))))),
    (project.process.length || project.processNote) && section('How it is made', project.process.length ? list('ol', { class: 'en-steps' }, project.process) : h('p', { class: 'note info' }, project.processNote)),
    project.uses.length && section('Where it is used', list('ul', { class: 'en-uses' }, project.uses)),
  ].filter(Boolean);
  return [
    photos.length > 1 && gallery,
    ...pairs,
    project.facts.length && section('Facts', facts(project), pairs.length % 2 ? '' : ' en-full'), // fills the free place if there is one
    videos.length && section('Videos', h('div', { class: 'en-videos' }, videos.map(video => videoCard(video))), ' en-full'),
    project.refs.length && section('References', sources(project.refs)),
    project.learn.length && section('Learning resources', sources(project.learn)),
  ];
}

/** content: the full project, 'loading' or 'failed'. Then only the things that the list already knows are shown. */
function page(entry, topics, content, retry) {
  const project = typeof content === 'object' ? content : null, videos = project?.clips ?? [];
  const photo = project?.photos[0] ?? entry.photo, first = photo ? null : videos[0];
  const media = photo ? figure(photo) : first ? videoCard(first, { tag: 'div' }) : h('div', { class: 'en-pic en-nopic' });
  return h('article', { class: 'en-page' },
    h('div', { class: 'en-media' }, media),
    h('header', { class: 'en-head' },
      h('p', { class: 'en-kind' }, projectKind(entry.kind)), h('h2', { id: 'en-title' }, entry.name), h('p', { class: 'en-lead' }, entry.line),
      project?.explain.map(text => h('p', {}, text)),
      content === 'loading' && h('p', { class: 'en-wait' }, 'Loading the details…'),
      content === 'failed' && h('div', { class: 'warnbox', role: 'alert' }, h('p', {}, 'The details could not be loaded. Please check your internet connection.'), h('button', { type: 'button', click: retry }, 'Try again'))),
    about(project ?? entry, topics),
    project && h('div', { class: 'en-parts' }, parts(project, first ? videos.slice(1) : videos)));
}

/** onStep(-1 or 1): previous or next project. onClose: button, Escape key or a click beside the window. */
export function createDetails({ onStep, onClose, onRetry }) {
  let dialog = null, body, place, previous, next;

  function open() {
    const word = text => h('span', { class: 'en-word' }, text), arrow = text => h('span', { 'aria-hidden': 'true' }, text);
    previous = h('button', { type: 'button', 'data-previous': true, click: () => onStep(-1) }, arrow('←'), word('Previous'));
    next = h('button', { type: 'button', 'data-next': true, click: () => onStep(1) }, word('Next'), arrow('→'));
    place = h('p', { class: 'en-place', role: 'status' });
    const close = h('button', { type: 'button', 'data-close': true, click: onClose }, 'Close', arrow('✕'));
    body = h('div', {});
    dialog = h('dialog', { class: 'en-window', 'data-detail': true, 'aria-labelledby': 'en-title' }, h('div', { class: 'en-bar' }, previous, next, place, close), body);

    // the second click of a double click on a card belongs to the card, not to what lies under the mouse now
    const opened = performance.now();
    dialog.addEventListener('click', event => { if (event.detail > 1 && event.timeStamp - opened < 500) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);

    // a click beside the window closes it, but not when somebody marks text and lets go outside
    const beside = event => { const r = dialog.getBoundingClientRect(); return event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom); };
    let pressed = false;
    dialog.addEventListener('pointerdown', event => { pressed = beside(event); });
    dialog.addEventListener('click', event => { if (pressed && beside(event)) onClose(); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); onClose(); });

    document.body.append(dialog);
    // the page behind must not move: neither up and down, nor sideways when its scroll bar goes away
    const page = document.documentElement;
    page.classList.toggle('en-gutter', innerWidth > page.clientWidth);
    page.classList.add('en-locked');
    dialog.showModal();
    close.focus();
  }

  function show(entry, { topics, content, position, total, before, after }) {
    stopVideo();
    if (!dialog) open();
    const complete = typeof content === 'object';
    if (complete) dialog.dataset.id = entry.id; else delete dialog.dataset.id;
    dialog.setAttribute('aria-busy', String(content === 'loading'));
    previous.hidden = next.hidden = total < 2;
    previous.setAttribute('aria-label', `Previous: ${before.name}`);
    next.setAttribute('aria-label', `Next: ${after.name}`);
    place.replaceChildren(`${position} of ${total}`, h('span', { class: 'sr' }, `: ${entry.name}`));
    body.replaceChildren(page(entry, topics, content, onRetry));
    dialog.scrollTop = 0;
  }

  function hide() {
    if (!dialog) return;
    stopVideo();
    dialog.close(); dialog.remove(); dialog = null;
    document.documentElement.classList.remove('en-locked', 'en-gutter');
  }

  return { show, hide, isOpen: () => dialog !== null };
}
