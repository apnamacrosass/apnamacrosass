// The part of the address after "#" says what the page shows, so every view can be shared and the Back button works:
//   e = open project, v = video, t = topic, g = group, c = country, k = kind, q = search     example: #t=litho&q=euv

/** What the address asks for. Nothing if the address belongs to something else, like #main of the link "Skip to content". */
export function readAddress() {
  const text = location.hash.slice(1);
  return text && !/^[a-z]=/.test(text) ? null : new URLSearchParams(text);
}

/** Writes the address. With push the browser gets a new step for its Back button, otherwise the current step changes. */
export function writeAddress(values, push = false) {
  const text = String(new URLSearchParams(Object.entries(values).filter(([, value]) => value)));
  const url = location.pathname + location.search + (text && '#' + text);
  if (push) history.pushState({ opened: true }, '', url);
  else try { history.replaceState(history.state, '', url); } catch { /* Safari allows 100 changes in 10 seconds; the next one repairs it */ }
}

/** Takes things out of the address that do not exist, for example a topic with a wrong name. values: what the page shows now. */
export function cleanAddress(values) {
  if ([...readAddress()].some(([key, value]) => (values[key] ?? '') !== value)) writeAddress(values);
}

/** True when the current step was made by writeAddress(…, true), so that going back closes it. */
export const pushed = () => history.state?.opened === true;

/** One step back. Waits until the browser is there, because a new step in between would get lost. */
export const goBack = () => new Promise(done => {
  const end = () => { clearTimeout(limit); removeEventListener('popstate', end); done(); }, limit = setTimeout(end, 1000);
  addEventListener('popstate', end);
  history.back();
});
