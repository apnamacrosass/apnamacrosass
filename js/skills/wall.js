// The workshop wall. Its drawings stand in skills.html already (tools/skills_index.mjs); here come the search, the groups and the
// countries: a tool that does not fit leaves the wall and only its painted line stays. The line fills up with every finished lesson.
import { $, $$, el, tell } from '../kit.js';
import * as P from './progress.js';

export function wall({ skills }) {
  const spots = new Map($$('.sk-spot').map(li => [li.id, li])), find = $('#skq'), land = $('#skland'), hits = $('#skhits'), cap = $('#skcap'), groups = $$('#skgroups button'), first = cap.textContent; let group = '', out = null;
  const plain = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9+#]+/g, ' ').trim(), words = new Map(skills.map(s => [s.id, plain([s.name, s.short, s.group, s.line, s.also, ...s.countries, ...(s.lessons ?? s.plan ?? [])].join(' '))]));
  const lands = new Map(); for (const s of skills) for (const c of s.countries) lands.set(c, (lands.get(c) ?? 0) + 1);
  land.append(...[...lands].sort().map(([c, n]) => el('option', { value: c }, `${c} (${n})`)));

  function sift() {
    const want = plain(find.value).split(' ').filter(Boolean), fits = s => (!group || s.group === group) && (!land.value || s.countries.includes(land.value)) && want.every(w => words.get(s.id).includes(w)), some = want.length || group || land.value; let n = 0;
    for (const s of skills) { const yes = fits(s), li = spots.get(s.id), a = li.firstElementChild; n += yes; li.classList.toggle('off', !yes); if (yes) { a.removeAttribute('tabindex'); a.removeAttribute('aria-hidden'); } else { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); } }
    for (const b of $$('.sk-board')) b.classList.toggle('off', !b.querySelector('.sk-spot:not(.off)'));
    // lessons whose title has all the words, at most six
    const found = want.length && want[0].length > 1 ? skills.flatMap(s => (s.lessons ?? []).map((t, i) => [s, t, i + 1])).filter(([, t]) => want.every(w => plain(t).includes(w))).slice(0, 6) : [];
    hits.replaceChildren(...found.map(([s, t, i]) => el('a', { href: `#${s.id}-${i}` }, el('b', null, t), el('span', null, `${s.name}, lesson ${i}`)))); hits.hidden = !found.length;
    cap.replaceChildren(!some ? first : n ? `${n} of ${skills.length} tools fit. ` : 'No tool fits. Try another word, for example metal, office or Japan. ', some ? el('button', { type: 'button', onclick: () => { find.value = ''; land.value = ''; group = ''; press(); sift(); find.focus(); } }, 'Show all tools') : ''); if (some) tell(n ? `${n} tools fit` : 'No tool fits');
  }
  const press = () => groups.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.group === group)));
  groups.forEach(b => b.addEventListener('click', () => { group = b.dataset.group; press(); sift(); })); find.addEventListener('input', sift); land.addEventListener('change', sift);
  find.addEventListener('keydown', e => { if (e.key === 'Escape') { find.value = ''; sift(); } if (e.key === 'Enter') { const only = skills.filter(s => !spots.get(s.id).classList.contains('off')); if (only.length === 1) spots.get(only[0].id).firstElementChild.click(); else hits.querySelector('a')?.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.sk-find') || e.target.closest('.sk-hits a')) hits.hidden = true; }); find.addEventListener('focus', () => { hits.hidden = !hits.childElementCount; });
  // the sentence above the wall says what the tool under the mouse or the focus is for
  const tellLine = e => { const li = e.target.closest?.('.sk-spot:not(.off)'), s = li && skills.find(x => x.id === li.id); if (s) cap.textContent = s.line; };
  for (const on of ['pointerover', 'focusin']) $('#skwall').addEventListener(on, tellLine); $('#skwall').addEventListener('pointerleave', () => { if (!find.value && !group && !land.value) cap.textContent = first; });

  function marks() { for (const s of skills) { const li = spots.get(s.id), n = P.done(s.id), many = s.lessons?.length; li.style.setProperty('--done', many ? n / many * 100 : 0); li.querySelector('small').textContent = s.id === out ? 'on the bench' : !many ? 'planned' : n ? `${n} of ${many} done` : `${many} lessons`; } }
  function lift(id) { if (out) spots.get(out).classList.remove('out'); out = id; if (id) spots.get(id).classList.add('out'); for (const [k, li] of spots) if (k === id) li.firstElementChild.setAttribute('aria-current', 'true'); else li.firstElementChild.removeAttribute('aria-current'); marks(); }
  P.onChange(marks); marks(); return { lift, marks };
}
