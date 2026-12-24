// Search, buttons and menus above a list of cards. They are in the page already: engineering/tools/build.mjs writes them from the data.
import { words, matches } from './text.js?v=79b266de82';

const find = selector => document.querySelector(selector);

/** Marks the chosen button and brings it into view, because on a phone the row of buttons is wider than the screen. */
function press(buttons, value) {
  for (const button of buttons) {
    const chosen = button.value === value;
    if (chosen === (button.getAttribute('aria-pressed') === 'true')) continue;
    button.setAttribute('aria-pressed', String(chosen));
    const row = button.parentElement;
    if (chosen) row.scrollLeft = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
  }
}

/**
 * items     [{ card, text, t: ['litho'], k: ['machine'] }]: the one-letter names are the same as in the address (address.js)
 * controls  { t: '[data-topic]', k: 'select[data-kind]' }: the buttons or the menu for each letter
 * noun      'projects' or 'videos'
 * complete  false while a part of the texts is still on its way. Until then nobody is told that nothing fits.
 * onChange  called with the new values after the visitor changed something
 */
export function createList({ items, controls, noun, complete = true, onChange }) {
  const search = find('[data-search]'), count = find('[data-count]'), empty = find('[data-empty]'), clear = find('[data-clear]');
  const values = { ...Object.fromEntries(Object.keys(controls).map(key => [key, ''])), q: '' };
  let shown = items;

  const fields = Object.entries(controls).map(([key, selector]) => {
    const elements = [...document.querySelectorAll(selector)], [first] = elements;
    if (first.tagName === 'SELECT') {
      first.addEventListener('change', () => change({ [key]: first.value }));
      return { key, choices: [...first.options].map(option => option.value), show: value => { first.value = value; } };
    }
    for (const button of elements) button.addEventListener('click', () => change({ [key]: button.value }));
    return { key, choices: elements.map(button => button.value), show: value => press(elements, value) };
  });

  function draw() {
    const wanted = words(values.q);
    shown = items.filter(item => fields.every(({ key }) => !values[key] || item[key].includes(values[key])) && matches(item.text, wanted));
    const visible = new Set(shown);
    for (const item of items) if (item.card.hidden === visible.has(item)) item.card.hidden = !visible.has(item);
    for (const { key, show } of fields) show(values[key]);
    const none = shown.length === 0, waiting = !complete && values.q && !shown.some(({ card }) => card.isConnected);
    count.textContent = waiting ? 'Searching…' : `${shown.length} of ${items.length} ${noun}`;
    empty.hidden = !none || !complete;
    clear.hidden = !Object.values(values).some(Boolean);
  }

  /** Shows what the values say. A value that does not exist, for example a wrong topic in the address, counts as "all". */
  function set(next) {
    for (const { key, choices } of fields) if (key in next) values[key] = choices.includes(next[key]) ? next[key] : '';
    if ('q' in next) values.q = next.q;
    if (search.value !== values.q) search.value = values.q;
    draw();
  }
  function change(next) { set(next); onChange({ ...values }); }

  const clearAll = event => {
    change(Object.fromEntries(Object.keys(values).map(key => [key, ''])));
    if (event.detail === 0) search.focus(); // pressed with the keyboard: the button is gone now, so go on in the search field
  };
  search.addEventListener('input', () => change({ q: search.value }));
  search.form.addEventListener('submit', event => { event.preventDefault(); search.blur(); }); // closes the keyboard of a phone
  clear.addEventListener('click', clearAll);
  empty.querySelector('button').addEventListener('click', clearAll);

  return {
    set, values: () => ({ ...values }), shown: () => shown,
    /** All texts are there now. */
    finish() { complete = true; draw(); },
    /** Brings the search and the chosen button into view, for example after a topic was chosen somewhere else. */
    focus() { search.form.scrollIntoView(); find('.en-chips [aria-pressed=true]').focus({ preventScroll: true }); },
  };
}
