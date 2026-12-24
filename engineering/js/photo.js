// Photos from Wikimedia Commons with the credit that their licences ask for, and covers of videos.
import { h, outside } from './dom.js?v=d09b6d6799';

const image = (src, alt, width, height) => h('img', { alt, width, height, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', src });

/** A photo in the small size (500 px). With large, wide screens may take the 960 px file where they need it and it exists. */
export function photoImage(photo, large = false) {
  const img = image(photo.src, photo.alt, photo.w, photo.h);
  if (!large || !(photo.fullW > 960) || !photo.src.includes('/500px-')) return img;
  const srcset = `${photo.src} 500w, ${photo.src.replace('/500px-', '/960px-')} 960w`;
  return h('picture', {}, h('source', { media: '(min-width: 900px)', srcset, sizes: '500px' }), img);
}

/** The cover picture of a YouTube video. */
export const coverImage = (video, alt = '') => image(`https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/hqdefault.jpg`, alt, 480, 360);

/** Who made the photo, its licence, and its page on Wikimedia Commons. On the cards the name is the link to that page. */
export function photoCredit(photo, short = false) {
  const author = `Photo: ${photo.by}`, licence = outside(photo.licUrl, {}, photo.lic);
  if (short) return h('p', { class: 'en-credit' }, outside(photo.page, { title: 'Photo page on Wikimedia Commons' }, author), licence);
  return h('p', { class: 'en-credit' }, h('span', { class: 'en-author' }, author), licence, outside(photo.page, {}, 'Wikimedia Commons ↗'));
}

/** Loads the pictures that are visible at once first. All others wait until they come near. */
export function loadFirst(cards) {
  const pictures = cards.slice(0, Math.min(4, Math.ceil(innerWidth / 340))).map(card => card.querySelector('img')).filter(Boolean);
  pictures.forEach((img, i) => { if (i === 0) img.fetchPriority = 'high'; img.loading = 'eager'; });
}

/** A picture that cannot load leaves a calm grey box with a short note instead of a broken picture. */
export function watchPictures() {
  document.addEventListener('error', event => { if (event.target.matches?.('.en-pic img')) event.target.closest('.en-pic').classList.add('en-nopic'); }, true);
}
