// Shopping page: opens a product search in the shops of a country, compares prices for the same amount, grocery list, price list.
// It shows no prices of its own: only the visitor's numbers. Everything typed stays in this browser (key ams-shop); searches are not kept.
import { SHOPS, KINDS, BASKET, link, domain } from './data/shops.js';
import { COUNTRIES, flag } from './data/countries.js';
import { country, setCountry } from './data/zones.js';
const $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const KEY = 'ams-shop'; let book = { list: [], prices: [] };
try { const b = JSON.parse(localStorage.getItem(KEY)); if (b) book = { list: Array.isArray(b.list) ? b.list.filter(x => x && x.t) : [], prices: Array.isArray(b.prices) ? b.prices.filter(x => x && x.item && x.per > 0) : [] }; } catch { /* first visit */ }
let kept = true; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); kept = true; } catch { kept = false; } return kept; };
const C = id => COUNTRIES.find(c => c.id === id); let land = C(country()) ? country() : 'IN', kind = '';
const money = (n, c) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c, maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n); } catch { return n.toFixed(2) + ' ' + c; } };
const curOf = id => C(id)?.cur?.[0] || 'USD';

/* ---------- shops ---------- */
$('shLand').replaceChildren(...COUNTRIES.map(c => el('option', { value: c.id, textContent: c.n }))); $('shLand').value = land;
function drawShops() {
  const q = $('shQ').value.trim(), c = C(land), all = SHOPS.filter(s => s.in(land)), l = all.filter(s => !kind || s.kinds.includes(kind)).sort((a, b) => a.world - b.world), have = KINDS.filter(k => !k[0] || all.some(s => s.kinds.includes(k[0])));
  $('shKinds').replaceChildren(...have.map(([k, n]) => { const b = el('button', { type: 'button', textContent: n, onclick: () => { kind = k; drawShops(); $('shKinds').querySelector('[aria-pressed=true]').focus(); } }); b.setAttribute('aria-pressed', String(k === kind)); return b; }));
  const own = l.filter(s => !s.world).length;
  $('shInfo').replaceChildren(flag(c, 30), ` ${c.n}: ${own ? `${own} local ${own === 1 ? 'shop' : 'shops'} and ${l.length - own} worldwide.` : 'no local shop in our list yet, so these worldwide ones are shown. Google Shopping also lists local shops in many countries.'} ${q ? 'Each button opens the shop with your search.' : 'Type a product above first.'}`);
  $('shList').replaceChildren(...l.map(s => {
    const d = domain(s), go = el('a', { className: 'btn pri', target: '_blank', rel: 'noopener noreferrer', textContent: q ? `Search ${s.name} ↗` : `Open ${s.name} ↗`, href: q ? link(s, q, land) : new URL(link(s, 'x', land)).origin });
    return el('article', { className: 'card shcard' }, el('h3', { textContent: s.name }), el('p', { className: 'wktag', textContent: d + ' · ' + s.kinds.map(k => KINDS.find(x => x[0] === k)?.[1].replace(/^\S+ /, '') || 'Everything').slice(0, 3).join(', ') }), go,
      q && !d.includes('google') ? el('a', { className: 'shalt', target: '_blank', rel: 'noopener noreferrer', href: 'https://www.google.com/search?q=' + encodeURIComponent(`${q} site:${d}`), textContent: 'Search by Google' }) : '');
  }));
}
$('shForm').onsubmit = e => { e.preventDefault(); drawShops(); $('shQ').value.trim() ? $('shList').querySelector('a')?.focus() : $('shQ').focus(); }; $('shQ').oninput = drawShops;
$('shLand').onchange = () => { land = $('shLand').value; setCountry(land); if (kind && !SHOPS.some(s => s.in(land) && s.kinds.includes(kind))) kind = ''; drawShops(); if (!rows.some(r => r.price.value)) startRows(); };

/* ---------- compare ---------- */
const UNITS = { kg: ['kg', 1, 'kg'], g: ['g', .001, 'kg'], l: ['litre', 1, 'litre'], ml: ['ml', .001, 'litre'], pc: ['pieces', 1, 'piece'], m: ['metre', 1, 'metre'], lb: ['lb', .45359237, 'kg'], oz: ['oz', .028349523, 'kg'] };
const CUR = [...new Set(COUNTRIES.map(c => c.cur?.[0]).filter(Boolean))].sort(); let rows = [];
// "1,234.50", "1.234,50", "12,5" and digits of other scripts (१२, ١٢) are all read as numbers
const num = s => { let t = String(s).replace(/\p{Nd}/gu, d => { let c = d.codePointAt(0), z = c; while (/\p{Nd}/u.test(String.fromCodePoint(z - 1)) && c - z < 9) z--; return c - z; }).replace(/٫/g, '.').replace(/[^\d.,]/g, ''); if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(/,(?=\d{1,2}$)/, '.'); return Number(t.replace(/,/g, '')) || 0; };
function addRow(v = {}) {
  const f = (label, node) => el('label', {}, el('span', { textContent: label }), node), n = (ph, val = '') => el('input', { inputMode: 'decimal', placeholder: ph, value: val, maxLength: 12 });
  const r = { shop: el('input', { maxLength: 40, placeholder: 'Shop name', value: v.shop || '' }), price: n('0', v.price), cur: el('select', {}, ...CUR.map(c => el('option', { value: c, textContent: c }))), size: n('1', v.size ?? '1'), unit: el('select', {}, ...Object.entries(UNITS).map(([k, u]) => el('option', { value: k, textContent: u[0] }))), ship: n('0', v.ship) };
  r.cur.value = v.cur || curOf(land); r.unit.value = v.unit || 'kg'; const x = el('button', { type: 'button', className: 'cmx', textContent: '✕', ariaLabel: 'Remove this shop' }); r.box = el('div', { className: 'cmrow' }, f('Shop', r.shop), f('Price', r.price), f('Currency', r.cur), f('Pack size', r.size), f('Unit', r.unit), f('Delivery', r.ship), x);
  x.onclick = () => { if (rows.length > 2) { rows = rows.filter(y => y !== r); r.box.remove(); } else { r.shop.value = r.price.value = r.ship.value = ''; } calc(); }; r.box.addEventListener('input', calc); rows.push(r); $('cmRows').append(r.box); return r;
}
function startRows() { rows = []; $('cmRows').replaceChildren(); addRow(); addRow(); calc(); }
const fx = () => window.apnamaCurrency;
function result() {
  const l = rows.map((r, i) => { const price = num(r.price.value), size = num(r.size.value), u = UNITS[r.unit.value]; return { name: r.shop.value.trim() || `Shop ${i + 1}`, total: price + num(r.ship.value), price, cur: r.cur.value, amount: size * u[1], base: u[2], ok: price > 0 && size > 0 }; }).filter(x => x.ok);
  if (!l.length) return { l }; const base = l[0].base, cur = l[0].cur; if (l.some(x => x.base !== base)) return { l, bad: 'Use the same kind of unit in every row: weight with weight, litres with litres, pieces with pieces.' };
  if (l.some(x => x.cur !== cur) && l.some(x => !fx()?.known(x.cur))) return { l, bad: 'The exchange rate for one of these currencies is not here right now. Go online, or use one currency.' };
  for (const x of l) { x.own = x.total / x.amount; x.per = x.cur === cur ? x.own : x.own / fx().rate(x.cur) * fx().rate(cur); }
  l.sort((a, b) => a.per - b.per); return { l, base, cur, mixed: l.some(x => x.cur !== cur) };
}
function calc() {
  const r = result(), out = $('cmOut'); $('cmFx').textContent = r.mixed ? fxNote() : ''; if (!r.l.length) return out.replaceChildren(el('p', { textContent: 'Write at least one price.' })); if (r.bad) return out.replaceChildren(el('p', { className: 'wkwarn', textContent: r.bad }));
  const best = r.l[0], top = r.l[r.l.length - 1].per;
  out.replaceChildren(...(r.l.length > 1 ? [el('p', { className: 'cmbest', textContent: top - best.per < best.per * .0005 ? 'All cost the same for the same amount.' : `✓ ${best.name} is the cheapest: ${Math.round((1 - best.per / top) * 100) || '<1'}% less than ${r.l[r.l.length - 1].name}.` })] : []),
    el('ol', { className: 'cmlist' }, ...r.l.map((x, i) => { const b = el('i'); b.style.width = Math.max(3, x.per / top * 100) + '%'; return el('li', { className: i ? '' : 'top' }, el('b', { textContent: x.name }), el('span', { textContent: `${x.cur === r.cur ? '' : '≈ '}${money(x.per, r.cur)} per ${r.base}` }), el('small', { textContent: `You pay ${money(x.total, x.cur)}` }), el('div', { ariaHidden: 'true' }, b)); })));
}
const fxNote = () => { const i = fx().info(); return i.live ? `Exchange rates: ${i.source}, ${new Date(i.date).toLocaleDateString()}. Your bank or card adds its own fee. Customs is not included.` : 'Live exchange rates are not here right now, so approximate old rates were used. Customs is not included.'; };
$('cmAdd').onclick = () => { if (rows.length < 12) addRow({ unit: rows.at(-1)?.unit.value, cur: rows.at(-1)?.cur.value }).shop.focus(); };
$('cmClear').onclick = () => { $('cmName').value = ''; startRows(); };
$('cmSave').onclick = () => {
  const r = result(), item = $('cmName').value.trim(), say = t => { $('cmOut').querySelector('.cmsaid')?.remove(); $('cmOut').prepend(el('p', { className: 'cmsaid', textContent: t })); }; if (!item) { say('Write the product name first.'); return $('cmName').focus(); } if (!r.l.length || r.bad) return say('Write the prices first.');
  const day = new Date().toLocaleDateString('en-CA'); for (const x of r.l) book.prices.push({ item, shop: x.name, total: x.total, cur: x.cur, per: x.own, base: x.base, day }); if (book.prices.length > 500) book.prices = book.prices.slice(-500); say(save() ? `Saved ${r.l.length} ${r.l.length === 1 ? 'price' : 'prices'} to your price list below.` : 'This browser did not let the page save. Download the list to keep it.'); drawPrices();
};

/* ---------- grocery list ---------- */
const has = t => book.list.some(x => x.t.toLowerCase() === t.toLowerCase());
function add(t) { t = t.trim().slice(0, 80); if (!t || has(t)) return; book.list.push({ t, n: 1, p: '', d: 0 }); save(); drawList(); }
function drawList(focus) {
  $('glList').replaceChildren(...book.list.map((x, i) => {
    const c = el('input', { type: 'checkbox', checked: !!x.d, ariaLabel: x.t + ' bought' }); c.onchange = () => { x.d = c.checked ? 1 : 0; save(); li.classList.toggle('got', c.checked); sum(); };
    const n = el('b', { textContent: x.n }), step = (d, s, a) => el('button', { type: 'button', textContent: s, ariaLabel: `${a} ${x.t}`, onclick: () => { x.n = Math.min(99, Math.max(1, x.n + d)); n.textContent = x.n; save(); sum(); } }), p = el('input', { inputMode: 'decimal', value: x.p, placeholder: 'Price', maxLength: 10, ariaLabel: 'Price of one ' + x.t }); p.oninput = () => { x.p = p.value; save(); sum(); };
    const go = el('button', { type: 'button', className: 'glgo', textContent: '🔎', ariaLabel: `Find ${x.t} in shops`, onclick: () => { $('shQ').value = x.t; drawShops(); $('shop').scrollIntoView(); } }), li = el('li', { className: x.d ? 'got' : '' }, el('label', {}, c, el('span', { textContent: x.t })), el('div', { className: 'glq' }, step(-1, '−', 'One less'), n, step(1, '+', 'One more')), p, go, el('button', { type: 'button', className: 'cmx', textContent: '✕', ariaLabel: 'Remove ' + x.t, onclick: () => { book.list.splice(i, 1); save(); drawList(); $('glNew').focus({ preventScroll: true }); } })); return li;
  })); if (!book.list.length) $('glList').append(el('li', { className: 'glno', textContent: 'Your list is empty. Tap items beside or below.' }));
  document.querySelectorAll('#glPick button').forEach(b => b.setAttribute('aria-pressed', String(has(b.textContent)))); sum();
}
const text = () => 'Shopping list\n' + book.list.map(x => `${x.d ? '✓' : '•'} ${x.t}${x.n > 1 ? ' × ' + x.n : ''}`).join('\n');
function sum() {
  const c = curOf(land), t = book.list.reduce((s, x) => s + num(x.p) * x.n, 0), left = book.list.filter(x => !x.d).length, none = book.list.filter(x => !num(x.p)).length;
  $('glSum').textContent = book.list.length ? `${left} left to buy.${t ? ` Total ${money(t, c)}${none ? `, ${none} without a price` : ''}.` : ''}${kept ? '' : ' This browser does not let the page save, so the list is lost when you close it.'}` : ''; Object.assign($('glWa'), { href: 'https://wa.me/?text=' + encodeURIComponent(text()), target: '_blank', rel: 'noopener noreferrer' });
  for (const i of ['glWa', 'glCopy', 'glPrint', 'glBought']) $(i).hidden = !book.list.length;
}
$('glPick').replaceChildren(...BASKET.map(([h, l]) => el('div', { className: 'glgrp' }, el('h3', { textContent: h }), el('div', {}, ...l.map(t => el('button', { type: 'button', textContent: t, onclick: () => { if (has(t)) { book.list = book.list.filter(x => x.t.toLowerCase() !== t.toLowerCase()); save(); drawList(); } else add(t); } }))))));
$('glForm').onsubmit = e => { e.preventDefault(); add($('glNew').value); $('glNew').value = ''; };
$('glBought').onclick = () => { book.list = book.list.filter(x => !x.d); save(); drawList(); };
$('glCopy').onclick = async () => { try { await navigator.clipboard.writeText(text()); $('glCopy').textContent = 'Copied'; } catch { $('glCopy').textContent = 'Copy blocked'; } setTimeout(() => $('glCopy').textContent = 'Copy', 1800); };
$('glPrint').onclick = () => print();

/* ---------- price list ---------- */
function drawPrices() {
  const by = Map.groupBy ? Map.groupBy(book.prices, p => p.item.toLowerCase() + '|' + p.base) : book.prices.reduce((m, p) => { const k = p.item.toLowerCase() + '|' + p.base; m.set(k, [...(m.get(k) || []), p]); return m; }, new Map()); $('prCsv').disabled = !book.prices.length;
  const val = p => fx()?.known(p.cur) ? p.per / fx().rate(p.cur) : p.per;
  $('prBox').replaceChildren(...(by.size ? [...by.values()].map(l => { l.sort((a, b) => l.every(x => x.cur === l[0].cur) ? a.per - b.per : val(a) - val(b)); return el('section', { className: 'prit' }, el('h3', { textContent: l[0].item }), el('div', { className: 'prwrap' }, el('table', {}, el('thead', {}, el('tr', {}, ...['Shop', `Per ${l[0].base}`, 'Paid', 'Date', ''].map(t => el('th', { textContent: t })))), el('tbody', {}, ...l.map((p, i) => el('tr', { className: i ? '' : 'top' }, el('td', { textContent: (i ? '' : '✓ ') + p.shop }), el('td', { textContent: money(p.per, p.cur) }), el('td', { textContent: money(p.total, p.cur) }), el('td', { textContent: p.day }), el('td', {}, el('button', { type: 'button', className: 'cmx', textContent: '✕', ariaLabel: `Delete ${p.item}, ${p.shop}`, onclick: () => { book.prices = book.prices.filter(x => x !== p); save(); drawPrices(); } })))))))); }) : [el('p', { textContent: 'Nothing saved yet. Compare a product above, then press "Save to my price list".' })]));
}
$('prCsv').onclick = () => { const q = v => { let s = String(v); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }, csv = '\ufeff' + [['Product', 'Shop', 'Paid', 'Currency', 'Price per unit', 'Unit', 'Date'], ...book.prices.map(p => [p.item, p.shop, p.total, p.cur, p.per.toFixed(4), p.base, p.day])].map(r => r.map(q).join(',')).join('\r\n'), a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'my-price-list.csv' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

drawShops(); startRows(); drawList(); drawPrices(); fx()?.onChange(() => { calc(); drawPrices(); });
if (location.hash.length > 1) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
