// Videos: first only a button with the cover. The YouTube player loads after a click, and only one video plays at a time.
import { h, outside } from './dom.js?v=e263a9a224';
import { coverImage } from './photo.js?v=e263a9a224';
import { videoKind } from './labels.js?v=e263a9a224';

let playing = null; // { button, player }

/** Stops the video and shows its cover again. With onlyHidden: only if the search has just hidden it. */
export function stopVideo({ onlyHidden = false } = {}) {
  if (!playing || (onlyHidden && !playing.player.closest('[hidden]'))) return;
  playing.player.replaceWith(playing.button);
  playing = null;
}

function play(button, video) {
  stopVideo();
  const frame = h('iframe', {
    src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`, title: `Video: ${video.title}`,
    allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin',
  });
  const text = button.querySelector('.en-about').cloneNode(true);
  const player = h('div', { class: 'en-watch', 'data-video': video.id, tabindex: '-1' }, h('div', { class: video.tall ? 'en-pic en-wide en-tall' : 'en-pic en-wide' }, frame), text);
  button.replaceWith(player);
  playing = { button, player };
  player.focus({ preventScroll: true }); // not the frame itself: there the Escape key would not reach this page
  if (video.tall) frame.scrollIntoView({ block: 'nearest' }); // it is higher than its cover was
}

/** One video: a button with cover, title, channel and kind, then the description and the links below it. */
export function videoCard(video, { tag = 'article', links = [], onPlay } = {}) {
  const button = h('button', { type: 'button', class: 'en-watch', 'data-video': video.id, click: () => { play(button, video); onPlay?.(); } },
    h('span', { class: 'en-pic en-wide' }, coverImage(video), h('span', { class: 'en-play' }, h('span', { class: 'sr' }, 'Play video: '))),
    h('span', { class: 'en-about' }, h('span', { class: 'en-kind' }, videoKind(video.kind)), h('b', {}, video.title), h('span', { class: 'en-by' }, video.by)));
  return h(tag, { class: 'en-video' }, button,
    video.about && h('p', { class: 'en-line' }, video.about),
    h('p', { class: 'en-links' }, links, outside(`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`, {}, 'Open on YouTube ↗')));
}
