// One card in the list of projects. The whole card opens the project: the link in the heading covers it (see .en-open in the styles).
import { h, outside } from './dom.js?v=890008df5a';
import { photoImage, photoCredit, coverImage } from './photo.js?v=890008df5a';
import { projectKind, videoKind } from './labels.js?v=890008df5a';

/** The upper part: a photo, or the cover of a video if there is no photo. */
function picture({ kind, photo, cover }) {
  const type = h('span', { class: 'en-tag' }, projectKind(kind));
  if (photo) return [h('div', { class: 'en-pic' }, photoImage(photo), type), photoCredit(photo, true)];
  if (!cover) return [h('div', { class: 'en-pic en-nopic' }, type)];
  return [
    h('div', { class: 'en-pic en-film' }, coverImage(cover, `Cover of the video “${cover.title}”`), type, h('span', { class: 'en-tag en-low' }, '▶ Video cover')),
    h('p', { class: 'en-credit' }, outside(`https://www.youtube.com/watch?v=${encodeURIComponent(cover.id)}`, { title: 'The video on YouTube' }, `Video: ${cover.by}`), h('span', {}, videoKind(cover.kind))),
  ];
}

export function projectCard(entry) {
  const [top, credit] = picture(entry);
  return h('li', { class: 'en-card', 'data-entry': entry.id }, top,
    h('div', { class: 'en-text' },
      h('h2', {}, h('a', { class: 'en-open', href: '#e=' + encodeURIComponent(entry.id), 'aria-haspopup': 'dialog' }, entry.name)),
      h('p', { class: 'en-by' }, [entry.maker, entry.country.join(', ')].filter(Boolean).join(' · ')),
      h('p', { class: 'en-line' }, entry.line)),
    credit);
}
