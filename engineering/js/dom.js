// Small helpers for the page. Text from the data always goes in as text, never as HTML.

/** Makes an element: h('a', { class: 'btn', href, click: open }, 'Open'). Empty attributes and children are left out. */
export function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    if (typeof value === 'function') element.addEventListener(name, value);
    else element.setAttribute(name, value === true ? '' : value);
  }
  element.append(...children.flat().filter(Boolean));
  return element;
}

/** The address if it is a normal web address, otherwise nothing. So "javascript:…" in the data can never become a link. */
export function webAddress(url) {
  try { return /^https?:$/.test(new URL(url).protocol) ? url : ''; } catch { return ''; }
}

/** A link to another website, in a new tab. Without a normal web address it is only text. */
export function outside(url, attributes, ...children) {
  if (!webAddress(url)) return h('span', attributes, ...children);
  return h('a', { ...attributes, href: url, target: '_blank', rel: 'noopener noreferrer' }, ...children);
}
