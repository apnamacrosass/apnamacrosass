// What a few projects show besides the picture: the display from near by, a phone, a dashboard and a battery calculator.
// All of it is a simulation on this page. Nothing leaves the browser.
import { el, svg } from '../kit.js';
import { fill } from './panels.js';

// A page that the visitor's own program has made is never put into this site as it is. It is read without running
// anything, and only a few harmless elements are built again.
const PLAIN = { P: 'p', LI: 'p', DIV: 'div', SPAN: 'span', B: 'b', STRONG: 'b', I: 'i', EM: 'i', SMALL: 'small', BR: 'br', LABEL: 'label', UL: 'div', OL: 'div', HR: 'hr' };
function rebuild(html, visit) {
  const colours = (from, to) => { if (from.style?.color) to.style.color = from.style.color; if (from.style?.backgroundColor) to.style.backgroundColor = from.style.backgroundColor; return to; };
  const kids = (node, form) => [...node.childNodes].map(n => make(n, form)).filter(Boolean);
  const make = (n, form) => {
    if (n.nodeType === 3) return n.data.trim() ? document.createTextNode(n.data) : null; if (n.nodeType !== 1) return null; const t = n.tagName, word = n.textContent.trim().slice(0, 60);
    if (/^H[1-6]$/.test(t)) return colours(n, el('h4', {}, ...kids(n, form))); if (t === 'A') return colours(n, el('button', { type: 'button', onclick: () => visit(n.getAttribute('href') ?? '/') }, word || 'Link'));
    if (t === 'FORM') { const f = { path: n.getAttribute('action') || '/', method: (n.getAttribute('method') ?? 'GET').toUpperCase(), fields: [] }; return el('div', {}, ...kids(n, f)); }
    if (t === 'BUTTON' || (t === 'INPUT' && /^(submit|button)$/i.test(n.type))) return colours(n, el('button', { type: 'button', onclick: () => { if (form) visit(form.path, { method: form.method, args: Object.fromEntries(form.fields.filter(([, i]) => i.type !== 'checkbox' || i.checked).map(([k, i]) => [k, i.value])) }); } }, word || n.value || 'Send'));
    if (t === 'INPUT') { const type = ['range', 'number', 'text', 'checkbox', 'color'].includes(n.type) ? n.type : 'text', i = el('input', { type, 'aria-label': n.name || 'Value' }); for (const k of ['min', 'max', 'step']) if (n.hasAttribute(k)) i.setAttribute(k, n.getAttribute(k)); if (n.hasAttribute('value')) i.value = n.getAttribute('value'); form?.fields.push([n.name || 'value', i]); return i; }
    return PLAIN[t] ? colours(n, el(PLAIN[t], {}, ...kids(n, form))) : ['TABLE', 'TBODY', 'TR', 'TD', 'TH', 'MAIN', 'SECTION', 'CENTER', 'BODY'].includes(t) ? el('div', {}, ...kids(n, form)) : null;
  };
  return kids(new DOMParser().parseFromString(String(html), 'text/html').body);
}

export const EXTRA = {
  // the small display, three times as large
  screen(rig) {
    const c = el('canvas.es-oled', { width: 128, height: 64, role: 'img', 'aria-label': 'The display of the project, enlarged. Its values stand above the picture.' }), k = c.getContext('2d'), dots = k.createImageData(128, 64); let old = 0;
    return { nodes: [el('h3', {}, 'The display from near by'), c], live() { if (old === rig.io.pixels) return; old = rig.io.pixels; for (let i = 0; i < 8192; i++) dots.data.set(old?.[i] ? [150, 236, 255, 255] : [10, 6, 24, 255], i * 4); k.putImageData(dots, 0, 0); } };
  },

  // a phone that opens the web page of the board
  phone(rig, { set }) {
    const bar = el('p', {}), page = el('div', { 'aria-live': 'polite' }), box = el('div.es-phone', { role: 'group', 'aria-label': 'Simulated phone' }, bar, page); let old = null, asked = 0;
    const visit = (path, more) => { if (/^[a-z]+:|^\/\//i.test(path)) { page.append(el('p', {}, 'Other addresses can not be reached from here.')); return; } rig.m?.visit(path.startsWith('/') ? path : `/${path}`, more); asked = rig.time; };
    const show = key => {
      const { wifi, page: got } = rig.io; bar.textContent = key === 'page' ? `http://192.168.4.1${got.path}` : 'Phone';
      page.replaceChildren(...(key === 'off' ? [el('h4', {}, 'No Wi-Fi'), el('p', {}, 'The program must run. Then the board opens its own Wi-Fi.')]
        : key === 'join' ? [el('h4', {}, 'Wi-Fi found'), el('p', {}, `Name: ${wifi.ssid}`), el('button', { type: 'button', onclick: () => set('phone', 1) }, 'Connect')]
        : key === 'wait' ? [el('h4', {}, 'Connected'), el('p', {}, 'Now open the address that the board writes.'), el('button', { type: 'button', onclick: () => visit('/') }, 'Open http://192.168.4.1')] : rebuild(got.html, visit)));
    };
    return { nodes: [el('h3', {}, 'The phone (simulated on this page)'), box], live() {
      const { wifi, page: got } = rig.io, on = rig.running && wifi && wifi.mode === 'AP', key = !on ? 'off' : !rig.world.phone ? 'join' : got && (rig.mem.opened || asked) ? 'page' : 'wait', now = `${key}${key === 'page' ? got.n ??= Math.random() : wifi?.ssid}`; if (!on) asked = 0; if (key === 'page') rig.mem.opened = 1; if (now !== old) { old = now; show(key); }
    } };
  },

  // the dashboard: every topic with its last value and a line of the values before
  dashboard(rig) {
    const list = el('div', {}), send = text => rig.m?.message('home/lamp', text), row = el('div.es-coderow', {}, el('button', { type: 'button', onclick: () => send('1') }, 'Lamp on'), el('button', { type: 'button', onclick: () => send('0') }, 'Lamp off')); let old = -1;
    const box = el('div.es-board', { role: 'group', 'aria-label': 'Simulated dashboard' }, list, el('p.dim', {}, 'These two buttons send a message with the topic home/lamp:'), row);
    return { nodes: [el('h3', {}, 'The dashboard (simulated on this page)'), box], live() {
      if (old === rig.io.sent) return; old = rig.io.sent; const topics = new Map(); for (const m of rig.io.mqtt) { if (!topics.has(m.topic)) topics.set(m.topic, []); topics.get(m.topic).push(m); }
      list.replaceChildren(...(topics.size ? [...topics].slice(0, 3).map(([topic, all]) => {
        const v = all.slice(-24).map(m => Number(m.text)), last = all.at(-1).text, title = el('h4', {}, topic, el('b', {}, last.slice(0, 16))); if (v.length < 2 || v.some(Number.isNaN)) return title;
        const low = Math.min(...v), high = Math.max(...v), mid = (low + high) / 2, half = Math.max(1, (high - low) / 2) * 1.2, at = (x, i) => [44 + i * 250 / 23, 46 - (x - mid) / half * 38].map(q => q.toFixed(1)).join(), label = (y, x) => svg('text', { x: 38, y, 'text-anchor': 'end', 'font-size': 12, fill: 'currentColor' }, x.toFixed(1));
        return [title, svg('svg', { viewBox: '0 0 300 92', preserveAspectRatio: 'none', role: 'img', 'aria-label': `${topic}: the last ${v.length} values lie between ${low} and ${high}` }, svg('path', { d: 'M44 8H296M44 46H296M44 84H296', stroke: 'var(--es-line)', 'vector-effect': 'non-scaling-stroke' }), svg('polyline', { points: v.map(at).join(' '), fill: 'none', stroke: 'var(--es-acc)', 'stroke-width': 3, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }), label(12, mid + half), label(88, mid - half))];
      }).flat() : [el('p.dim', {}, 'No message yet. Run the program and wait a few seconds.')]));
    } };
  },

  // how long a battery lasts: the average of awake and asleep
  battery(rig, { set }) {
    const v = { full: 2000, awake: 5, mA: 80, sleep: 10, rest: 5 }, sum = el('b', {}), more = el('span', {}), bars = [el('i', {}), el('i', {})], out = el('div.es-sum', { 'aria-live': 'polite' }, sum, more, el('div.es-bars', { 'aria-hidden': 'true' }, el('div', {}, 'Awake', bars[0]), el('div', {}, 'Asleep', bars[1])));
    const count = () => { const a = v.awake * v.mA, b = v.sleep * 60 * v.rest, mean = (a + b) / (v.awake + v.sleep * 60), days = v.full / mean / 24, always = v.full / v.mA / 24; set('days', days); sum.textContent = days >= 730 ? `About ${(days / 365).toFixed(1)} years` : days >= 2 ? `About ${Math.round(days)} days` : `About ${Math.round(days * 24)} hours`; more.textContent = `On average ${mean < 1 ? mean.toFixed(3) : mean.toFixed(1)} mA. Without sleeping it would be ${always >= 2 ? `${always.toFixed(1)} days` : `${Math.round(always * 24)} hours`}.`; bars[0].style.setProperty('--w', `${100 * a / (a + b)}%`); bars[1].style.setProperty('--w', `${100 * b / (a + b)}%`); };
    const REST = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20], line = (key, label, unit, min, max, step, steps) => { const o = el('output', {}, `${v[key]} ${unit}`), i = el('input', { type: 'range', min, max, step, value: steps ? steps.indexOf(v[key]) : v[key], 'aria-label': label }); fill(i); i.addEventListener('input', () => { fill(i); v[key] = steps ? steps[+i.value] : +i.value; o.textContent = `${v[key]} ${unit}`; i.setAttribute('aria-valuetext', o.textContent); count(); }); return el('label.es-slide', {}, el('span', {}, label), o, i); };
    count(); return { nodes: [el('h3', {}, 'How long does the battery last?'), el('div.es-calc', {}, line('full', 'Battery', 'mAh', 500, 3500, 100), line('awake', 'Awake each time', 's', 1, 30, 1), line('mA', 'Current while awake', 'mA', 30, 250, 5), line('sleep', 'Asleep each time', 'min', 1, 120, 1), line('rest', 'Current while asleep', 'mA', 0, REST.length - 1, 1, REST)), out, el('p.dim', {}, 'The bars show where the charge goes. The chip alone needs only 0.01 mA in deep sleep. On a board with USB, the other parts take much more: measure your own.')] };
  },
};
