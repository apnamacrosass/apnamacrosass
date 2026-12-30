// The night desk on the first page: the journal page itself in a frame, without its menu and footer. It is loaded when somebody comes near it.
const host = document.querySelector('#deskHere'), page = document.documentElement;

function build() {
  const frame = Object.assign(document.createElement('iframe'), { src: 'journal.html', title: 'Night desk: a journal on a typewriter', allow: 'fullscreen' });
  frame.addEventListener('load', () => {
    const inside = frame.contentDocument?.documentElement; if (!inside) return;
    const look = () => { inside.dataset.bg = page.dataset.bg ?? 'dark'; };   // black, white or light blue, like the page around it
    look(); new MutationObserver(look).observe(page, { attributes: true, attributeFilter: ['data-bg'] });
    inside.classList.add('jd-embed'); host.classList.add('ready');
  });
  host.append(frame);
}

if (host) new IntersectionObserver((seen, me) => { if (seen.some(x => x.isIntersecting)) { me.disconnect(); build(); } }, { rootMargin: '500px' }).observe(host);
