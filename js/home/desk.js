// The night desk at the top of the first page: the journal page itself in a frame, without its menu and footer.
// First there is only a picture of it. The desk itself comes when the page is ready, so it never holds up the first view.
// With data saving or a very slow connection it stays a picture, and a press on it opens the journal page.
const host = document.querySelector('#deskHere'), page = document.documentElement, net = navigator.connection;

function build() {
  const frame = Object.assign(document.createElement('iframe'), { src: 'journal.html', title: 'Night desk: a journal on a typewriter', allow: 'fullscreen' });
  frame.addEventListener('load', () => {
    const inside = frame.contentDocument?.documentElement; if (!inside) return;
    const look = () => { inside.dataset.bg = page.dataset.bg ?? 'dark'; };   // black, white or blue, like the page around it
    look(); new MutationObserver(look).observe(page, { attributes: true, attributeFilter: ['data-bg'] });
    inside.classList.add('jd-embed'); host.classList.add('ready');
  });
  host.append(frame);
}
const near = () => new IntersectionObserver((seen, me) => { if (seen.some(x => x.isIntersecting)) { me.disconnect(); (window.requestIdleCallback ?? setTimeout)(build); } }, { rootMargin: '300px' }).observe(host);

if (host && !net?.saveData && !/2g/.test(net?.effectiveType ?? '')) { if (document.readyState === 'complete') near(); else addEventListener('load', near, { once: true }); }
