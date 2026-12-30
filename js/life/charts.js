// Small charts of the life pages: columns with a good range behind them, a filled bar, a week of cells. All values can also be read as text.
import { el, clamp } from '../kit.js';

// columns(node, { items: [{ name, value, tip, low }], band: [from, to], most, line, label })
export function columns({ items, band, most, label, kind = '' }) {
  const top = most ?? Math.max(1, ...items.map(i => i.value ?? 0), band?.[1] ?? 0) * 1.08, at = v => `${clamp(v / top * 100, 0, 100)}%`;
  const tip = el('div.lf-tip', { hidden: true }), row = el('div.lf-cols', { role: 'list', 'aria-label': label }, items.map(i => {
    const bar = i.value ? el(`i${i.low ? '.low' : ''}`, { style: `height:${at(i.value)}` }) : null, col = el('div.lf-col', { role: 'listitem', tabindex: 0, 'aria-label': `${i.name}: ${i.tip}` }, el('span.lf-pole', null, bar), el('small', null, i.short ?? i.name));
    const show = () => { tip.textContent = `${i.name}: ${i.tip}`; tip.hidden = false; const a = col.getBoundingClientRect(), b = box.getBoundingClientRect(); tip.style.left = `${clamp(a.left - b.left + a.width / 2, 70, b.width - 70)}px`; }, hide = () => { tip.hidden = true; };
    col.addEventListener('pointerenter', show); col.addEventListener('focus', show); col.addEventListener('pointerleave', hide); col.addEventListener('blur', hide); return col;
  }));
  const box = el(`div.lf-chart${kind ? `.${kind}` : ''}`, null, band ? el('div.lf-band', { 'aria-hidden': 'true', style: `--a:${at(band[0])};--b:${at(band[1])}` }) : null, row, tip); return box;
}
// One filled bar with its text: meter(320, 500, '₹320 of ₹500')
export function meter(value, most, text, over) { const f = most > 0 ? value / most : 0; return el('div.lf-meter', { role: 'img', 'aria-label': text }, el(`i${over ?? f > 1 ? '.over' : ''}`, { style: `width:${clamp(f * 100, 0, 100)}%` })); }
// Rows of cells: cells([{ name, of: [0..1 | null] }], ['Mo', …])
export function cells(rows, heads, say) {
  return el('div.lf-weekbox', null, el('table.lf-cells', null, el('thead', null, el('tr', null, el('td'), heads.map(h => el('th', { scope: 'col' }, h)))), el('tbody', null, rows.map(r => el('tr', null, el('th', { scope: 'row' }, r.name), r.of.map((v, i) => el('td', null, el(`i${v === null ? '.none' : ''}`, { style: v === null ? null : `--f:${v}`, title: say(r, i, v) }, el('span.sr', null, say(r, i, v))))))))));
}
