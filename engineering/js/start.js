// Loads the list of a page and starts it. Without internet a short message with "Try again" stands in its place.
import { h } from './dom.js?v=1f1cab5d0b';
import { watchPictures } from './photo.js?v=1f1cab5d0b';
import { readAddress, writeAddress } from './address.js?v=1f1cab5d0b';

export async function getJson(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${answer.status} ${url}`);
  return answer.json();
}

/** Somebody typed before this code was loaded: the words go into the address, and the page follows the address. */
function keepTyped() {
  const typed = document.querySelector('[data-search]').value, address = readAddress();
  if (typed && address && !address.has('q')) writeAddress({ ...Object.fromEntries(address), q: typed });
}

/**
 * show(index, place) draws the page. It can give a function back that is called when all cards have their size.
 * The address of the index is in the page head, where the browser can load it early.
 */
export function start(show) {
  const place = document.querySelector('[data-list]');
  async function load() {
    let index;
    try { index = await getJson(document.getElementById('en-index').href); } catch (error) {
      console.warn(error);
      const again = h('button', { type: 'button', click: () => { again.disabled = true; load(); } }, 'Try again');
      place.replaceChildren(h('li', { class: 'empty en-failed', role: 'alert' }, h('p', {}, 'The list could not be loaded. Please check your internet connection.'), again));
      return;
    }
    keepTyped();
    place.classList.add('en-first'); // the first picture of the page needs only the cards on the screen (see the styles)
    const finish = show(index, place);
    place.classList.add('en-ready');
    requestAnimationFrame(() => setTimeout(() => { place.classList.remove('en-first'); finish?.(); }));
  }
  watchPictures();
  load();
}
