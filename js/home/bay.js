// The studio at the top of the home page: puts a short film of our own 3D model over its first picture, and the row with the new labs.
// The film is only decoration. It waits until the page is ready, stops when it is out of view, and never loads by itself
// with "less motion", with data saving or on a slow connection. The button then offers it.
const bay = document.getElementById('bay'), view = bay?.querySelector('.bayview'), button = document.getElementById('bayStop');
const net = navigator.connection, calm = matchMedia('(prefers-reduced-motion: reduce)').matches || net?.saveData === true || /2g|3g/.test(net?.effectiveType ?? '');
let film = null, wanted = !calm, inView = true;

const say = () => { button.textContent = wanted ? 'Pause' : 'Play'; button.setAttribute('aria-label', wanted ? 'Pause the film of the machine' : 'Play the film of the machine'); };
function run() {
  if (!film || !wanted || !inView) { film?.pause(); return; }
  film.play().catch(e => { if (e.name === 'NotAllowedError') { wanted = false; say(); } }); // a phone that saves battery may say no: then the button starts it
}
function load() {
  const kind = matchMedia('(max-width: 620px)').matches ? '-phone' : '';
  film = document.createElement('video'); film.muted = film.loop = film.playsInline = true; film.tabIndex = -1; film.setAttribute('aria-hidden', 'true');
  for (const [end, codec] of [['av1', 'av01.0.08M.10'], ['h264', 'avc1.640028']]) { const s = document.createElement('source'); s.src = `assets/home/ride${kind}-${end}.mp4`; s.type = `video/mp4; codecs="${codec}"`; film.append(s); }
  film.addEventListener('playing', () => film.classList.add('on'), { once: true });
  view.querySelector('picture').after(film);
}
if (view && button) {
  say(); button.hidden = false;
  button.addEventListener('click', () => { wanted = !wanted; if (wanted && !film) load(); say(); run(); });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }, { threshold: 0.15 }).observe(view);
  const start = () => (window.requestIdleCallback ?? setTimeout)(() => { if (wanted) { load(); run(); } });
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
}

const rail = document.querySelector('.labrail'), go = [...document.querySelectorAll('.labgo button')];
if (rail && go.length === 2) {
  const ends = () => { go[0].disabled = rail.scrollLeft < 8; go[1].disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8; };
  go.forEach((b, i) => b.addEventListener('click', () => rail.scrollBy({ left: (i ? 1 : -1) * rail.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })));
  rail.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(rail); ends();
}
