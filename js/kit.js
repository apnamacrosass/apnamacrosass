// Small helpers shared by the lab pages: building elements, saving settings on this device,
// animation that rests when nobody looks, tabs that work with the keyboard. No dependencies.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// el('button.pri#go', { onclick, 'aria-label': 'Go' }, 'text', otherElement). Text is always text, never HTML.
export function el(what, props, ...kids) {
  const [, tag, rest] = what.match(/^([a-z0-9]*)(.*)$/i), node = document.createElement(tag || 'div');
  for (const [, mark, name] of rest.matchAll(/([.#])([^.#]+)/g)) if (mark === '.') node.classList.add(name); else node.id = name;
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'style') node.style.cssText = v;
    else if (k in node && !k.includes('-') && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return node;
}
const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag, props = {}, ...kids) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) node.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) node.setAttribute(k, v);
  node.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return node;
}

// Settings and progress on this device only. A private window that blocks storage still works, it just forgets.
export const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } },
  del(key) { try { localStorage.removeItem(key); } catch { /* nothing was saved */ } },
};

// Calls draw(seconds, step) on every frame, but only while the node is on the screen and the tab is open.
export function whileSeen(node, draw) {
  let seen = false, frame = 0, last = 0;
  const tick = now => { frame = requestAnimationFrame(tick); const step = Math.min(0.1, (now - last) / 1000); last = now; draw(now / 1000, step); };
  const set = () => { const on = seen && !document.hidden; if (on && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); } if (!on && frame) { cancelAnimationFrame(frame); frame = 0; } };
  const watch = new IntersectionObserver(list => { seen = list.at(-1).isIntersecting; set(); }); watch.observe(node);
  document.addEventListener('visibilitychange', set);
  return () => { watch.disconnect(); document.removeEventListener('visibilitychange', set); cancelAnimationFrame(frame); frame = 0; };
}

// A row of buttons with role=tab: click, arrow keys, Home and End. pick(name) shows the right panel.
export function tabs(list, pick) {
  const all = $$('[role=tab]', list);
  const choose = (tab, focus) => { for (const t of all) { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; } if (focus) tab.focus(); pick(tab.dataset.tab, tab); };
  list.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) choose(t); });
  list.addEventListener('keydown', e => { const i = all.indexOf(e.target), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (i < 0 || to === undefined) return; e.preventDefault(); choose(all[(to + all.length) % all.length], true); });
  return name => { const t = all.find(x => x.dataset.tab === name); if (t) choose(t); };
}

// The colours of the chosen background, for canvas drawings; again(fn) runs after the visitor changes it.
export const colour = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const isDark = () => (document.documentElement.dataset.bg ?? 'dark') === 'dark';
export const again = fn => new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-bg'] });

// A canvas that is as sharp as the screen. Returns [context, width, height] in CSS pixels.
export function sharp(canvas, most = 2.5) {
  const r = Math.min(most, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
  const c = canvas.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); return [c, w, h];
}

export function save(name, data, type = 'text/plain;charset=utf-8') {
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Reads a message to screen readers without moving the focus.
let live;
export function tell(text) { live ??= document.body.appendChild(el('div.kit-live', { role: 'status', 'aria-live': 'polite' })); live.textContent = ''; setTimeout(() => { live.textContent = text; }, 40); }

export const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
