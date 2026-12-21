// Shared file download helper.
// Why: a detached <a>.click() and revoking the blob URL after a few seconds both
// break downloads on some phones (slow save dialogs) and in Firefox. Here the link
// is attached to the page, kept alive for a minute, and a visible fallback link is
// returned so the person can tap it if the browser blocked the automatic download.
export const FRAMED = (() => { try { return window.top !== window.self; } catch { return true; } })();
export const LIVE_URL = 'https://shankarkolhua-ops.github.io/apnamacrosass/';

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 60000);
  return url;
}

// Fills a status element with a manual "tap here" link plus, inside a preview frame
// that may block downloads, a pointer to the live site where downloads always work.
export function downloadNote(el, url, name) {
  if (!el) return;
  el.textContent = '';
  const s = document.createElement('span');
  s.textContent = `Downloading ${name}. Not started? `;
  const a = document.createElement('a');
  a.href = url; a.download = name; a.textContent = 'Tap here to save it';
  el.append(s, a);
  if (FRAMED) {
    const p = document.createElement('span');
    p.textContent = '. In a preview window downloads can be blocked: open the live site ';
    const l = document.createElement('a');
    l.href = LIVE_URL + location.pathname.split('/').pop() + location.hash; l.target = '_blank'; l.rel = 'noopener'; l.textContent = 'in a new tab';
    el.append(p, l, '.');
  }
}
