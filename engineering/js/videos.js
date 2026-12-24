// Page code of engineering-videos.html: all videos with search, groups and kinds.
import { h } from './dom.js?v=1f1cab5d0b';
import { searchText } from './text.js?v=1f1cab5d0b';
import { readAddress, writeAddress, cleanAddress } from './address.js?v=1f1cab5d0b';
import { start } from './start.js?v=1f1cab5d0b';
import { loadFirst } from './photo.js?v=1f1cab5d0b';
import { videoCard, stopVideo } from './player.js?v=1f1cab5d0b';
import { createList } from './list.js?v=1f1cab5d0b';

start((index, grid) => {
  const project = ({ page, id, name }) => h('a', { href: `${page}#e=${encodeURIComponent(id)}` }, name);
  const items = index.videos.map(video => ({
    id: video.id, g: video.groups, k: [video.kind],
    card: videoCard(video, { tag: 'li', links: video.projects.map(project), onPlay: () => writeAddress({ ...videos.values(), v: video.id }) }),
    text: searchText([video.title, video.by, video.about, video.projects.map(({ name }) => name)]),
  }));
  const byId = new Map(items.map(item => [item.id, item]));

  const line = document.querySelector('[data-line]');
  const showLine = () => { line.textContent = index.groups.find(({ id }) => id === videos.values().g)?.line ?? ''; };
  const videos = createList({
    items, noun: 'videos', controls: { g: '[data-group]', k: 'select[data-kind]' },
    onChange: values => { stopVideo({ onlyHidden: true }); showLine(); writeAddress(values); },
  });

  /** Shows what the address asks for. Gives the video if it asks for one. */
  function follow() {
    const wanted = readAddress();
    if (!wanted) return null;
    const item = byId.get(wanted.get('v'));
    videos.set({ g: wanted.get('g') ?? '', k: wanted.get('k') ?? '', q: wanted.get('q') ?? '' });
    if (item?.card.hidden) videos.set({ g: '', k: '', q: '' }); // the filter would hide the video that somebody asked for
    cleanAddress({ ...videos.values(), v: item?.id });
    stopVideo({ onlyHidden: true });
    showLine();
    return item;
  }
  function visit(item) {
    if (!item) return;
    item.card.scrollIntoView({ block: 'center' });
    item.card.querySelector('[data-video]').focus({ preventScroll: true });
  }
  addEventListener('hashchange', () => visit(follow()));

  const item = follow();
  loadFirst(item ? [item.card] : videos.shown().map(({ card }) => card));
  grid.replaceChildren(...items.map(({ card }) => card));
  return () => visit(item);
});
