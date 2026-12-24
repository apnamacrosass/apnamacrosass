// Page code of semiconductors.html and humanoids.html: shows the list, filters it and opens the projects.
import { searchText } from './text.js?v=a6d3883f93';
import { readAddress, writeAddress, cleanAddress, pushed, goBack } from './address.js?v=a6d3883f93';
import { start, getJson } from './start.js?v=a6d3883f93';
import { loadFirst } from './photo.js?v=a6d3883f93';
import { projectCard } from './card.js?v=a6d3883f93';
import { createList } from './list.js?v=a6d3883f93';
import { createDetails } from './details.js?v=a6d3883f93';

const file = (name, version) => new URL(`../generated/${name}.json?v=${version}`, import.meta.url);

start((index, grid) => {
  const topics = new Map(index.topics.map(topic => [topic.id, topic]));
  const items = index.entries.map(entry => ({
    id: entry.id, entry, card: projectCard(entry), t: entry.topics, c: entry.country, k: [entry.kind],
    text: searchText([entry.name, entry.maker, entry.country, entry.topics.map(id => topics.get(id)?.name ?? ''), entry.line]),
  }));
  const byId = new Map(items.map(item => [item.id, item]));

  const projects = createList({
    items, noun: 'projects', complete: false, onChange: values => writeAddress(values),
    controls: { t: '[data-topic]', c: 'select[data-country]', k: 'select[data-kind]' },
  });

  /* ---------- one project ---------- */
  const files = new Map();
  let current = null, opener = null, request = 0, leaving = null;

  /** The file with everything about a project. It is loaded only once, when it is needed. */
  function load({ id, entry }) {
    if (!files.has(id)) {
      files.set(id, getJson(file(`${index.section}.${entry.file ?? id}`, entry.v)));
      files.get(id).catch(() => files.delete(id)); // so that it can be tried again
    }
    return files.get(id);
  }

  /** The projects that "Previous" and "Next" go through: the filtered list, or all if the open project is not in it. */
  const row = item => (projects.shown().includes(item) ? projects.shown() : items);
  const neighbour = (item, by) => { const all = row(item); return all[(all.indexOf(item) + by + all.length) % all.length]; };

  const details = createDetails({
    onClose: close, onRetry: () => show(current),
    onStep: by => { const item = neighbour(current, by); writeAddress({ ...projects.values(), e: item.id }); show(item); },
  });

  async function show(item) {
    current = item;
    const mine = ++request, all = row(item), before = neighbour(item, -1), after = neighbour(item, 1);
    const draw = content => details.show(item.entry, {
      content, topics: item.t.filter(id => topics.has(id)).map(id => topics.get(id)),
      position: all.indexOf(item) + 1, total: all.length, before: before.entry, after: after.entry,
    });
    const slow = setTimeout(draw, 250, 'loading'); // a slow connection: open the window with what the list knows already
    let content;
    try { content = await load(item); } catch { content = 'failed'; }
    clearTimeout(slow);
    if (mine !== request) return; // closed, or another project was opened in the meantime
    draw(content);
    for (const near of [after, before]) load(near).catch(() => { /* it is tried again when somebody opens it */ });
  }

  /** Closes the window. The focus goes to the card that was seen last, or to the first one if that is not on the screen. */
  function hide() {
    const card = current?.card, from = opener;
    request++;
    current = opener = null;
    if (!details.isOpen()) return;
    details.hide();
    const place = card.getBoundingClientRect(), visible = !card.hidden && place.bottom > 0 && place.top < innerHeight;
    (visible || !from ? card.querySelector('.en-open') : from).focus({ preventScroll: true });
  }

  function close() {
    const step = pushed();
    hide();
    if (step) leaving = goBack(); else writeAddress(projects.values());
  }

  grid.addEventListener('click', async event => {
    const link = event.target.closest('.en-open');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return; // these keys open a new tab or window
    event.preventDefault();
    await leaving;
    opener = link;
    const item = byId.get(link.closest('[data-entry]').dataset.entry);
    writeAddress({ ...projects.values(), e: item.id }, true);
    show(item);
  });

  /* ---------- the address ---------- */
  function follow() {
    const wanted = readAddress();
    if (!wanted) return;
    const open = details.isOpen(), old = JSON.stringify(projects.values()), item = byId.get(wanted.get('e'));
    projects.set(Object.fromEntries(['t', 'c', 'k', 'q'].map(key => [key, wanted.get(key) ?? ''])));
    cleanAddress({ ...projects.values(), e: item?.id });
    if (item && item !== current) show(item);
    if (item) return;
    hide();
    if (open && old !== JSON.stringify(projects.values())) projects.focus(); // a topic was chosen in the window
  }
  addEventListener('popstate', follow);
  addEventListener('hashchange', follow);
  follow();

  loadFirst(projects.shown().map(item => item.card));
  grid.replaceChildren(...items.map(item => item.card));

  // The words of explanations, parts and uses come after the list, because only the search needs them.
  getJson(file(`${index.section}-words`, index.words))
    .then(more => { for (const item of items) item.text += ' ' + (more[item.id] ?? ''); })
    .catch(error => console.warn('The search covers only names and short texts now.', error))
    .then(projects.finish);
});
