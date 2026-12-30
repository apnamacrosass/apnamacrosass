// The row with the new labs on the first page: two buttons move it, and each one rests at its end.
const rail = document.querySelector('.labrail'), go = [...document.querySelectorAll('.labgo button')];
if (rail && go.length === 2) {
  const ends = () => { go[0].disabled = rail.scrollLeft < 8; go[1].disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8; };
  go.forEach((b, i) => b.addEventListener('click', () => rail.scrollBy({ left: (i ? 1 : -1) * rail.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })));
  rail.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(rail); ends();
}
