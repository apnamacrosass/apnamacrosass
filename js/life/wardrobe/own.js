// The visitor's own wardrobe: pieces, wearing and washing, outfits, what was spent
import { $, el } from '../../kit.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { currency, date as nice, money, num, symbol } from '../local.js';
import { OCCASION } from '../names.js';
import { attempt, say } from '../frame.js';
import { ask, field, input } from '../quick.js';
import { key } from '../plan.js';
import { FABRIC, GROUPS, KIND } from './kinds.js';
import { colours } from './draw.js';
import { idle, lastWorn, perWear, since, unwear, wear } from './warm.js';
import { isList } from './lists.js';
import { mini } from './figure.js';
import { shrink } from './photo.js';
import { rail } from './rail.js';
import { go, options, panel, picture, typed } from './window.js';

const LONG = 60, all = () => store.list('wear'), get = id => store.get(id), sets = () => store.list('outfit').filter(o => !isList(o)), f = { state: 'use', fits: '', sort: 'new' };
const STATES = { use: w('in use'), clean: w('clean'), dirty: w('in the wash'), idle: w('not worn for 60 days'), off: w('put away') }, SORTS = { new: w('newest first'), last: w('longest not worn first'), cost: w('highest cost per wearing first') };
const day = d => nice(d, { day: 'numeric', month: 'short', year: 'numeric' }), warmOf = (r, k) => r.warm === undefined ? 'usual' : r.warm < k.clo ? 'thin' : 'thick', shoe = r => KIND[r.kind]?.slot === 'shoes';
const state = r => r.off ? t('put away') : r.dirty ? t('in the wash') : r.worn?.length === 1 ? t('worn once') : r.worn?.length ? t('worn {n} times', { n: num(r.worn.length) }) : t('not worn yet'), stands = r => ['head', 'neck', 'hands', 'socks', 'shoes', 'extra', 'under'].includes(KIND[r.kind]?.slot);

export function mine() {
  const list = all(), box = $('#rail'), filter = $('#filter'); $('#mineDo').replaceChildren(el('button.pri', { type: 'button', onclick: () => edit() }, t('Write down a piece')), ...(list.length > 1 ? [el('button', { type: 'button', onclick: () => compose() }, t('Put an outfit together'))] : []));
  filter.hidden = list.length < 2; if (!filter.hidden && !filter.childElementCount) { const pick = (name, map, on) => el('label.wa-f', null, el('span', null, name), el('select', { onchange: e => { on(e.target.value); mine(); } }, options(Object.fromEntries(Object.entries(map).map(([k, v]) => [k, t(v)])), ''))); filter.append(pick(t('Show'), STATES, v => { f.state = v; }), pick(t('For'), { '': w('every occasion'), ...OCCASION }, v => { f.fits = v; }), pick(t('Order'), SORTS, v => { f.sort = v; })); }
  const today = key(), show = list.filter(r => ({ use: !r.off, clean: !r.off && !r.dirty, dirty: r.dirty && !r.off, idle: !r.off && idle(r, today) >= LONG, off: r.off })[f.state] && (!f.fits || (r.fits?.length ? r.fits : KIND[r.kind]?.fits ?? []).includes(f.fits)));
  show.sort(f.sort === 'cost' ? (a, b) => (perWear(b) ?? -1) - (perWear(a) ?? -1) : f.sort === 'last' ? (a, b) => idle(b, today) - idle(a, today) : (a, b) => b.made - a.made);
  box.replaceChildren(...(list.length ? show.length ? [show.filter(r => !stands(r)), show.filter(stands)].map((part, i) => part.length ? rail(part.map(r => ({ id: r.id, kind: KIND[r.kind] ? r.kind : 'tshirt', name: r.name, colour: r.colour, photo: r.photo, note: state(r), press: () => detail(r.id) })), Boolean(i)) : '') : [el('p.dim', null, t('No piece fits this choice.'))] : [])); facts(list, today); outfits();
}

function facts(list, today) {
  const year = today.slice(0, 4), spent = {}; for (const m of store.list('money')) if (m.kind === 'out' && ['clothes', 'shoes'].includes(m.cat) && m.date.startsWith(year)) spent[m.cur ?? currency()] = (spent[m.cur ?? currency()] ?? 0) + m.amount;
  const use = list.filter(r => !r.off), long = use.filter(r => idle(r, today) >= LONG).length, dirty = use.filter(r => r.dirty).length, sums = Object.entries(spent).map(([c, n]) => money(n, c)).join(' + '), fact = (n, text) => el('p', null, el('b', null, n), ' ', text);
  $('#facts').replaceChildren(...[use.length ? fact(num(use.length), t('pieces in use')) : null, dirty ? fact(num(dirty), t('in the wash')) : null, long ? fact(num(long), t('not worn for 60 days')) : null, sums ? fact(sums, t('spent on clothes and shoes in {year}', { year })) : null].filter(Boolean));
}

// One piece
function detail(id) {
  const r = get(id); if (!r) return; const k = KIND[r.kind], today = key(), worn = r.worn?.includes(today), per = perWear(r), line = (name, value) => value ? el('div', null, el('dt', null, name), el('dd', null, value)) : null, again = async (job, text, back) => { if (await attempt(job)) { box.close(); say(text, back); } };
  const box = panel(r.name, [el('div.wa-about', null, el('div.wa-large', null, picture(r, true)), el('div', null, el('dl', null, line(t('Kind'), k ? t(k.name) : r.kind), line(t('Now'), state(r)), line(t('Last worn'), lastWorn(r) ? day(lastWorn(r)) : ''), line(t('Each wearing costs'), per ? money(per, r.cur) : r.price ? t('{sum}, not worn yet', { sum: money(r.price, r.cur) }) : ''), line(t('Until the next wash'), r.wash && !r.dirty ? t('{n} of {m} wearings', { n: num(since(r)), m: num(r.wash) }) : ''), line(t('Bought'), r.bought ? day(r.bought) : ''), line(t('Fabric'), r.fabric ? t(FABRIC[r.fabric] ?? r.fabric) : ''), line(t('Good for'), (r.fits ?? []).map(o => t(OCCASION[o])).join(', ')), line(t('Note'), r.note)))),
    el('div.lf-row', null, r.off ? null : el('button.pri', { type: 'button', onclick: () => again(() => store.put('wear', worn ? unwear(get(id), today) : wear(get(id), today)), worn ? t('Taken back.') : wear(r, today).dirty && !r.dirty ? t('Worn today. It is time to wash it.') : t('Worn today.'), worn ? undefined : () => store.put('wear', r)) }, worn ? t('Not worn today after all') : t('Worn today')),
      r.off ? null : el('button', { type: 'button', onclick: () => again(() => store.change(id, x => { if (x.dirty) { delete x.dirty; x.clean = today; } else x.dirty = true; }), r.dirty ? t('Clean again.') : t('In the wash.'), () => store.put('wear', r)) }, r.dirty ? t('It is clean again') : t('Into the wash')),
      el('button', { type: 'button', onclick: () => { box.close(); edit(r); } }, t('Change')), el('button', { type: 'button', onclick: () => again(() => store.change(id, x => { if (x.off) delete x.off; else x.off = true; }), r.off ? t('In use again.') : t('Put away. It is not used for proposals.'), () => store.put('wear', r)) }, r.off ? t('Use it again') : t('Put away')),
      el('button.lf-danger', { type: 'button', onclick: async () => { let old; if (await attempt(async () => { old = await store.del(id); })) { box.close(); say(t('{name} deleted.', { name: r.name }), () => store.put('wear', old ?? r)); } } }, t('Delete')))], true);
}
const kindPick = now => el('select', { name: 'kind' }, GROUPS.map(g => el('optgroup', { label: t(g.name) }, g.kinds.map(id => el('option', { value: id, selected: id === now }, t(KIND[id].name))))));
export function edit(old = {}) {
  if (typeof old === 'string') old = { kind: old }; const first = KIND[old.kind] ? old.kind : 'tshirt', cur = old.cur ?? currency(), kind = kindPick(first), name = input('name', 'text', { maxlength: 60, required: true, value: old.name ?? t(KIND[first].name) }), colour = input('colour', 'color', { value: old.colour ?? colours(first)[0] }), wash = input('wash', 'number', { value: old.wash ?? KIND[first].wash }), show = el('div.wa-try'); let photo = old.photo, own = Boolean(old.id), tinted = Boolean(old.colour);
  const paint = () => show.replaceChildren(picture({ kind: kind.value, colour: colour.value, photo }, true) ?? '', ...(photo ? [el('button.lf-quiet', { type: 'button', onclick: () => { photo = undefined; paint(); } }, t('Without the photo'))] : []));
  kind.onchange = () => { const k = KIND[kind.value]; if (!own) name.value = t(k.name); if (!tinted) colour.value = colours(kind.value)[0]; if (!old.id) { wash.value = k.wash; fits(k.fits); } paint(); }; name.oninput = () => { own = true; }; colour.oninput = () => { tinted = true; paint(); };
  const chips = el('div.lf-chips'), fits = now => chips.replaceChildren(...Object.entries(OCCASION).map(([v, text]) => el('label', null, el('input', { type: 'checkbox', name: 'fits', value: v, checked: now.includes(v) }), el('span', null, t(text))))); fits(old.fits ?? KIND[first].fits);
  const file = el('input', { type: 'file', name: 'photo', accept: 'image/*', onchange: async () => { if (!file.files[0]) return; await attempt(async () => { const p = await shrink(file.files[0]); photo = p.url; if (!tinted) colour.value = p.tone; paint(); }, form); file.value = ''; } });
  const k = () => KIND[kind.value], box = ask(old.id ? t('Change this piece') : t('A piece of clothing'), [show, el('div.lf-two', null, field(t('Kind'), kind), field(t('Name'), name)), el('div.lf-two', null, field(t('Colour'), colour), field(t('Photo, if you like'), file, t('It is made smaller and never leaves this device.'))),
    el('fieldset', null, el('legend', null, t('Good for')), chips), el('div.lf-two', null, field(t('Price in {cur}', { cur: symbol(cur) }), input('price', 'number', { value: old.price ?? '' }), t('May stay empty')), field(t('Bought on'), input('bought', 'date', { value: old.bought ?? '', max: key() }), t('May stay empty'))),
    old.id && old.price ? null : el('label.lf-check', null, el('input', { type: 'checkbox', name: 'spend', value: 1 }), el('span', null, t('Write the price into my spending too'))),
    el('div.lf-two', null, field(t('Fabric'), el('select', { name: 'fabric' }, options({ '': t('not sure'), ...Object.fromEntries(Object.entries(FABRIC).map(([v, x]) => [v, t(x)])) }, old.fabric ?? ''))), field(t('How thick is it?'), el('select', { name: 'thick' }, options({ thin: t('thinner than usual'), usual: t('as usual'), thick: t('thicker than usual') }, warmOf(old, KIND[first])))), field(t('Wash after how many wearings?'), wash, t('Only a beginning, change it as you like'))), field(t('Note'), el('textarea', { name: 'note', rows: 2, maxlength: 300 }, old.note ?? ''))].filter(Boolean),
  async (d, form) => { const c = k().clo, clothes = { ...old, name: d.name, kind: d.kind, colour: d.colour, fabric: d.fabric, fits: new FormData(form).getAll('fits'), warm: d.thick === 'thin' ? Math.round(c * 80) / 100 : d.thick === 'thick' ? Math.round((k().up ?? c * 1.25) * 100) / 100 : undefined, price: typed(d.price), cur: d.price ? cur : undefined, bought: d.bought, wash: d.wash, note: d.note, photo };
    const r = await store.put('wear', clothes); if (d.spend && r.price > 0) await store.put('money', { date: r.bought ?? key(), amount: r.price, cur, cat: shoe(r) ? 'shoes' : 'clothes', kind: 'out', need: false, name: r.name }); say(old.id ? t('Changed.') : d.spend && r.price > 0 ? t('{name} is in your wardrobe, {sum} in your spending.', { name: r.name, sum: money(r.price, cur) }) : t('{name} is in your wardrobe.', { name: r.name })); }), form = box.querySelector('form'); box.classList.remove('small'); paint();
}

// Outfits: own pieces that go together
const parts = o => (o.parts ?? []).map(get).filter(Boolean), kinds = list => list.filter(r => KIND[r.kind]).map(r => ({ kind: r.kind, colour: r.colour }));
export async function wearAll(ids) {
  const today = key(), old = ids.map(get).filter(Boolean), done = []; if (await attempt(async () => { for (const r of old) done.push(await store.put('wear', wear(r, today))); })) { const wash = done.filter((r, i) => r.dirty && !old[i].dirty); say(wash.length ? t('Worn today. Time to wash: {list}.', { list: wash.map(r => r.name).join(', ') }) : t('Worn today.'), async () => { for (const r of old) await store.put('wear', r); }); }
}
function outfits() {
  const list = sets(), box = $('#outfits'); if (!list.length) { box.replaceChildren(); return; }
  box.replaceChildren(el('h3', null, t('My outfits')), el('ul.wa-sets', null, list.map(o => { const have = parts(o), gone = (o.parts?.length ?? 0) - have.length, dirty = have.filter(r => r.dirty || r.off).length; return el('li', { 'data-id': o.id }, el('button.wa-set', { type: 'button', onclick: () => go.useOutfit(have.map(r => r.id)), 'aria-label': t('Show {name} on the figure', { name: o.name }) }, mini(kinds(have), null, { tuck: ['formal', 'smart', 'work', 'student'].includes(o.fits) })), el('div', null, el('b', null, o.name), el('p.dim', null, [o.fits ? t(OCCASION[o.fits]) : '', o.last ? t('last on {day}', { day: nice(o.last, { day: 'numeric', month: 'short' }) }) : ''].filter(Boolean).join(', ')), gone > 0 ? el('p.dim', null, t('{n} pieces are no longer in your wardrobe.', { n: num(gone) })) : dirty ? el('p.dim', null, t('{n} pieces are in the wash or put away.', { n: num(dirty) })) : null,
    el('div.lf-row', null, el('button', { type: 'button', onclick: async () => { await wearAll(have.map(r => r.id)); await attempt(() => store.change(o.id, x => { x.last = key(); })); } }, t('Wear it today')), el('button.lf-quiet', { type: 'button', onclick: () => compose(o) }, t('Change'))))); })));
}
export function compose(old = {}) {
  const list = all().filter(r => !r.off || old.parts?.includes(r.id)), on = new Set((old.parts ?? []).filter(get)), show = el('div.wa-try.tall'), order = GROUPS.flatMap(g => g.kinds); list.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  const paint = () => show.replaceChildren(mini(kinds(list.filter(r => on.has(r.id))), t('The outfit on the figure'))), fits = el('select', { name: 'fits' }, options(Object.fromEntries(Object.entries(OCCASION).map(([v, x]) => [v, t(x)])), old.fits ?? 'casual'));
  const box = ask(old.id ? t('Change this outfit') : t('An outfit'), [el('div.wa-compose', null, show, el('div.lf-form', null, field(t('Name'), input('name', 'text', { maxlength: 60, required: true, value: old.name ?? '', placeholder: t('for example: Monday at work') })), field(t('For'), fits), el('fieldset', null, el('legend', null, t('Pieces')), el('input', { type: 'hidden', name: 'some' }), el('div.wa-pieces', null, list.map(r => el('label.lf-check', null, el('input', { type: 'checkbox', name: 'parts', value: r.id, checked: on.has(r.id), onchange: e => { if (e.target.checked) on.add(r.id); else on.delete(r.id); box.querySelector('.lf-bad')?.remove(); paint(); } }), el('span.wa-dotc', { style: `background:${r.colour ?? 'transparent'}` }), el('span', null, r.name))))))),
    old.id ? el('button.lf-danger', { type: 'button', onclick: async () => { let was; if (await attempt(async () => { was = await store.del(old.id); })) { box.close(); say(t('{name} deleted.', { name: old.name }), () => store.put('outfit', was ?? old)); } } }, t('Delete this outfit')) : null].filter(Boolean),
  async d => { if (on.size < 2) { const why = w('Please choose at least two pieces.'); throw Object.assign(new Error(why), { why, field: 'some' }); } if (on.size > 14) { const why = w('Please choose at most 14 pieces.'); throw Object.assign(new Error(why), { why, field: 'some' }); } await store.put('outfit', { ...old, name: d.name, fits: d.fits, parts: list.filter(r => on.has(r.id)).map(r => r.id) }); say(t('Outfit kept.')); }); box.classList.remove('small'); paint();
}
