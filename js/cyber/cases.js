// Real cases as files in a drawer: what happened, the small hole, what would have stopped it, one decision.
import { el, shuffle } from '../kit.js';
export default function cases(root, list) {
  const tabsBox = el('div.cf-tabs', { role: 'tablist', 'aria-label': 'Cases by year' }), file = el('section.cf-file', { role: 'tabpanel', id: 'cf-file', tabIndex: -1 }); let now = -1; root.replaceChildren(tabsBox, file);
  const tabs = list.map((c, i) => el('button', { type: 'button', role: 'tab', 'aria-controls': 'cf-file', onclick: () => show(i, true) }, el('b', null, c.year), el('span', null, c.title))); tabsBox.append(...tabs);
  tabsBox.addEventListener('keydown', e => { const to = { ArrowDown: now + 1, ArrowRight: now + 1, ArrowUp: now - 1, ArrowLeft: now - 1, Home: 0, End: list.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); show((to + list.length) % list.length); tabs[now].focus(); });
  function show(i, jump) {
    now = i; const c = list[i]; tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; }); const why = el('p.cy-why', { role: 'status' }), answers = shuffle(c.q.a.map((t, k) => ({ t, ok: k === 0 }))), set = el('fieldset.cy-q', null, el('legend', null, c.q.q), el('div', null, answers.map(a => { a.b = el('button', { type: 'button', onclick: () => { for (const x of answers) { x.b.disabled = true; x.b.dataset.is = x.ok ? 'right' : x === a ? 'wrong' : ''; } why.textContent = `${a.ok ? 'Right.' : 'Not quite.'} ${c.q.why}`; } }, a.t); return a.b; })), why);
    file.setAttribute('aria-label', c.title); file.replaceChildren(el('header', null, el('p', null, `${c.when}, ${c.place}`), el('h3', null, c.title), el('p.cf-line', null, c.line)), el('div.cf-cols', null, el('section', null, el('h4', null, 'What happened'), el('ol.cf-story', null, c.story.map(([t, x]) => el('li', null, el('b', null, t), el('span', null, x))))), el('div', null, el('section.cf-hole', null, el('h4', null, 'The small hole'), el('p', null, c.hole)), el('section', null, el('h4', null, 'What would have stopped it'), el('ul', null, c.stop.map(t => el('li', null, t)))), el('section', null, el('h4', null, 'For you'), el('p', null, c.you)))), el('section.cf-q', null, el('h4', null, 'Your decision'), set), el('p.cf-src', null, 'Sources: ', c.sources.flatMap(([n, h], k) => [k ? ', ' : '', el('a', { href: h, target: '_blank', rel: 'noopener' }, n)])));
    if (jump && matchMedia('(max-width: 999px)').matches) file.scrollIntoView({ block: 'start' });
  }
  show(0);
}
