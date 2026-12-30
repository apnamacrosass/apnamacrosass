// The plan of a month: a proposal from the income and the kind of life, every amount can be changed, and afterwards how each amount stands.
import { $, el, tell } from '../../kit.js';
import * as store from '../store.js';
import { t } from '../words.js';
import { byId, country, currency, date, num, symbol } from '../local.js';
import { CATS } from '../types.js';
import { CAT } from '../names.js';
import { meter } from '../charts.js';
import { attempt, say } from '../frame.js';
import { cash, into, land, planOf, rated, read, typed, view } from './view.js';
import { GROUPS, SCENES, alike, dayOf, isSteady, monthBy, parity, propose, report, room, state, step } from './calc.js';

export const EXAMPLES = [18000, 25000, 32000, 50000]; // monthly incomes in India, in rupees; examples, no statistic
const HEAD = /* words */ { need: 'Usually needed', wish: 'Usually wished', later: 'For later' }, box = $('#plan'), nameOf = m => date(dayOf(m, 1), { month: 'long' }), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
let table = null, draft = null, shut = false; // draft: a plan that is only shown, nothing of it is saved
export const parityOf = id => table && parity(table, id, byId[id]?.cur?.[0]);
export async function loadParity() { try { const r = await fetch(new URL('../../../data/life/ppp.json', import.meta.url)); if (r.ok) table = await r.json(); } catch { /* the page works without it */ } return table; }
// What an amount from India buys here: by purchasing power, never by the exchange rate alone
function likeIndia(n) { const a = parityOf('IN'), b = parityOf(country()); if (!a || !b) return null; const x = into(alike(n, a, b), b.cur); return x ? Math.round(x / step(x)) * step(x) : null; }
const spaceOf = income => { const p = parityOf(country()), here = p && into(income, currency(), p.cur); return room(here || 0, p?.v); };

export const building = () => Boolean(draft); export const stop = () => { draft = null; };
export function build(old, ctx) {
  const own = old && !old.none && !old.lost; draft = { m: view.m, income: own ? old.income : 0, scene: own ? old.scene ?? '' : '', keep: own ? { ...old.limits } : {}, limits: own ? Object.fromEntries(CATS.map(c => [c, old.limits[c] ?? 0])) : null, warn: old?.warn ?? 80 };
  const home = country() === 'IN' && currency() === 'INR', before = report(monthBy(view.m, -1), ctx.list).by, rows = {}, d = draft;
  const income = el('input', { name: 'income', inputmode: 'decimal', autocomplete: 'off', value: typed(d.income), 'aria-describedby': 'buIn' }), hint = el('p.dim#buIn', null, home ? t('After tax, what really arrives.') : t('After tax, what really arrives, in your own currency.')), ribbon = el('div.bu-ribbon', { role: 'img' }), rest = el('p'), list = el('div'), spread = el('button', { type: 'button' }, t('Spread the rest')), heads = {};
  const examples = el('fieldset', null, el('legend', null, t('Or begin with an example from India, a month in rupees')), el('div.lf-chips', null, EXAMPLES.map(n => el('label', null, el('input', { type: 'radio', name: 'example', value: n, onchange: () => { const x = home ? n : likeIndia(n); if (!x) return; income.value = typed(x); told.textContent = home ? '' : t('{a} in India buys about as much as {b} here ({land}; World Bank, {year}). By the exchange rate alone it would be {c}.', { a: cash(n, 'INR'), b: cash(x), land: land(country()), year: parityOf(country()).year, c: cash(into(n, 'INR') ?? 0) }); from(true); } }), el('span', null, cash(n, 'INR')))))), told = el('p.dim', { role: 'status' });
  const scenes = el('fieldset', null, el('legend', null, t('What is closest to your life?')), el('div.lf-chips', null, Object.entries(SCENES).map(([id, s]) => el('label', null, el('input', { type: 'radio', name: 'scene', value: id, checked: id === d.scene, onchange: () => { d.scene = id; from(true); } }), el('span', null, t(s.name))))), el('p.dim.bu-tip', null, t('If your income changes from month to month, begin with the amount of a weak month.')));
  const warn = el('select', { name: 'warn' }, [50, 60, 70, 80, 90, 100].map(n => el('option', { value: n, selected: n === d.warn }, t('{n} percent', { n: num(n) }))));
  // a new proposal keeps what the visitor has set by hand
  function from(again) { let n; try { n = read(income.value, 'income'); } catch { n = 0; } d.income = n; if (!n || !d.scene) { if (!d.limits) list.hidden = foot.hidden = true; total(); return; } if (again || !d.limits) d.limits = propose(n, d.scene, spaceOf(n), d.keep); if (!rows.rent) draw(); list.hidden = foot.hidden = false; fill(); }
  function fill(but) { for (const [c, r] of Object.entries(rows)) { const v = d.limits[c]; if (r.num !== but) r.num.value = v ? typed(v) : num(0); const most = Math.max(r.top, v, step(d.income) * 5); r.slide.max = r.top = most; r.slide.step = Math.max(step(d.income) / 2, 0.5); if (r.slide !== but) r.slide.value = v; r.slide.style.setProperty('--v', `${v / most * 100}%`); r.slide.setAttribute('aria-valuetext', cash(v)); } total(); }
  function total() {
    if (!d.limits) return; const all = sum(d.limits), left = Math.round((d.income - all) * 100) / 100, g = k => sum(Object.fromEntries(GROUPS[k].map(c => [c, d.limits[c]])));
    rest.textContent = left === 0 ? t('Every part of {sum} has a task.', { sum: cash(d.income) }) : left > 0 ? t('{sum} have no task yet.', { sum: cash(left) }) : t('{sum} more than your income.', { sum: cash(-left) }); rest.className = left < 0 ? 'bu-bad' : ''; spread.hidden = left === 0 || !d.scene || CATS.every(c => c in d.keep);
    for (const k in HEAD) heads[k].textContent = cash(g(k)); ribbon.replaceChildren(...Object.keys(HEAD).map(k => el(`i.${k}`, { style: `flex:${g(k)} 1 0` })), left > 0 ? el('i.free', { style: `flex:${left} 1 0` }) : ''); ribbon.setAttribute('aria-label', [...Object.keys(HEAD).map(k => `${t(HEAD[k])}: ${cash(g(k))}`), left > 0 ? rest.textContent : ''].filter(Boolean).join(', '));
  }
  function draw() {
    const set = (c, v, by) => { d.limits[c] = d.keep[c] = Math.max(0, v); fill(by); };
    list.replaceChildren(ribbon, ...Object.keys(HEAD).map(k => el('section', null, el('h3.bu-head', null, el(`i.bu-sq.${k}`), t(HEAD[k]), heads[k] = el('small')), el('div.bu-rows', null, GROUPS[k].map(c => {
      const n = el('input', { inputmode: 'decimal', name: `limit-${c}`, autocomplete: 'off', 'aria-label': `${t(CAT[c])}, ${symbol()}`, oninput: () => { try { set(c, n.value.trim() ? read(n.value, '', 0) : 0, n); n.removeAttribute('aria-invalid'); } catch { n.setAttribute('aria-invalid', 'true'); } }, onchange: () => { if (n.getAttribute('aria-invalid')) { say(t('Please write an amount, for example 250.')); n.removeAttribute('aria-invalid'); } fill(); tell(rest.textContent); }, onfocus: () => n.select() }), s = el('input', { type: 'range', min: 0, 'aria-label': t(CAT[c]), oninput: () => set(c, +s.value, s), onchange: () => tell(rest.textContent) });
      rows[c] = { num: n, slide: s, top: Math.max(d.limits[c] * 2.5, d.income * 0.12) }; return el('div.bu-set', null, el('span', null, t(CAT[c]), before[c] ? el('small', null, t('{month}: {sum}', { month: nameOf(monthBy(d.m, -1)), sum: cash(before[c]) })) : c === 'rent' ? el('small', null, t('0 if you pay no rent')) : null), n, s);
    })))), el('div.lf-two', { style: 'margin-top:16px' }, el('label.f', null, el('span', null, t('Warn me when this much of an amount is used')), warn)));
  }
  spread.onclick = () => { d.limits = propose(d.income, d.scene, spaceOf(d.income), d.keep); fill(); tell(rest.textContent); };
  const save = async () => { const m = d.m, prior = store.get(`month:${m}`), limits = Object.fromEntries(Object.entries(d.limits).filter(([, v]) => v > 0)); if (!await attempt(() => store.put('month', { id: `month:${m}`, cur: currency(), income: d.income, limits, warn: +warn.value, scene: d.scene || undefined }))) return; draft = null; shut = false; say(t('This is now your plan for {month}.', { month: nameOf(m) }), () => prior ? store.put('month', prior) : store.del(`month:${m}`)); ctx.again(); $('#planpart').scrollIntoView({ block: 'start' }); };
  const foot = el('div.bu-foot', { hidden: true }, rest, el('div.lf-row', null, el('button.pri', { type: 'button', onclick: save }, t('Use this plan')), spread, own || ctx.used ? el('button.lf-quiet', { type: 'button', onclick: () => { draft = null; shut = !own; ctx.again(); } }, t('Do not use it')) : null));
  income.addEventListener('input', () => { for (const x of examples.querySelectorAll('input')) x.checked = false; told.textContent = ''; from(!Object.keys(d.keep).length); }); income.addEventListener('blur', () => { try { income.value = typed(read(income.value, 'income')); } catch { if (income.value.trim()) say(t('Please write an amount, for example 250.')); } });
  const possible = home || likeIndia(18000); list.hidden = true;
  box.replaceChildren(el('form.lf-form.bu-build', { onsubmit: e => { e.preventDefault(); if (d.limits) save(); } }, el('p.dim', null, t('Write what you have in a month and choose a kind of life. You get a proposal, and you can change every amount. Nothing is saved before you press “Use this plan”. This is a tool for planning, not financial advice.')), el('label.f.bu-in', null, el('span', null, t('My income in a month, in {cur}', { cur: symbol() })), income), hint, possible ? examples : el('p.dim', null, t('Money buys different things in every country, so there is no ready example for yours.')), told, scenes, list, foot));
  if (d.limits) { draw(); list.hidden = foot.hidden = false; fill(); }
}

// How every amount stands
function line(c, p, used, calm) {
  const limit = p.limits[c] ?? 0, later = GROUPS.later.includes(c), now = state(used, limit, p.warn), s = calm && now !== 'over' && now !== 'none' ? 'paid' : now, name = t(CAT[c]), text = limit ? t('{a} of {b}', { a: cash(used), b: cash(limit) }) : cash(used);
  const words = later ? used >= limit && limit ? [t('set aside'), 'good'] : limit ? [t('{sum} still to set aside', { sum: cash(limit - used) })] : [t('not in the plan')] : { none: [t('not in the plan')], paid: [limit - used >= 0.5 ? t('paid, {sum} left', { sum: cash(limit - used) }) : t('paid')], fine: [used ? t('{sum} left', { sum: cash(limit - used) }) : t('nothing spent yet')], near: [t('{n} percent used, {sum} left', { n: num(used / limit * 100), sum: cash(limit - used) }), 'warn'], full: [t('used up'), 'warn'], over: [t('{sum} over', { sum: cash(used - limit) }), 'bad'] }[s];
  const m = meter(used, limit || used || 1, `${name}: ${text}, ${words[0]}`, !later && s === 'over'); if (!later && (s === 'near' || s === 'full')) m.firstChild.className = 'near'; if (words[1] === 'good') m.firstChild.className = 'good';
  return el('div.bu-lim', null, el('p', null, el('b', null, name), el(`span${words[1] ? `.bu-${words[1]}` : ''}`, null, words[0])), el('div', null, m, el('small', null, text)));
}
export function paintPlan(ctx) {
  const { p, list } = ctx, month = nameOf(view.m); $('#planT').textContent = t('Your plan for {month}', { month: date(dayOf(view.m, 1), { month: 'long', year: 'numeric' }) }); if (draft && draft.m !== view.m) draft = null; if (draft) return;
  if (p.lost) { box.replaceChildren(el('p.dim', null, rated().done ? t('This plan is in {cur}, and there is no exchange rate for it. Choose {cur} in the settings to see it.', { cur: p.lost }) : t('The exchange rate is being fetched.'))); return; }
  if (p.none) {
    const old = [1, 2, 3].map(i => monthBy(view.m, -i)).find(m => !planOf(m).none && !planOf(m).lost); if (!old && !shut) { build(p, ctx); return; }
    box.replaceChildren(el('p', null, t('There is no plan for {month} yet.', { month })), el('div.lf-row', null, old ? el('button.pri', { type: 'button', onclick: async () => { const { id, stamp, made, ...x } = store.get(`month:${old}`), m = view.m; if (await attempt(() => store.put('month', { ...x, id: `month:${m}` }))) say(t('This is now your plan for {month}.', { month: nameOf(m) }), () => store.del(`month:${m}`)); } }, t('Use the plan of {month} again', { month: nameOf(old) })) : null, el('button', { type: 'button', onclick: () => build(p, ctx) }, t('Make a new plan')))); return;
  }
  const by = report(view.m, list).by, all = sum(p.limits), mine = c => list.filter(x => x.kind !== 'in' && x.cat === c && x.date.startsWith(view.m)), calm = c => mine(c).length > 0 && mine(c).every(isSteady), bad = CATS.filter(c => !GROUPS.later.includes(c) && (calm(c) ? ['over'] : ['near', 'full', 'over']).includes(state(by[c] ?? 0, p.limits[c] ?? 0, p.warn))), free = p.income - all;
  box.replaceChildren(el('p', null, t('{plan} planned, income {income}.', { plan: cash(all), income: cash(p.income) }), ' ', free > 0.5 ? t('{sum} have no task yet.', { sum: cash(free) }) : free < -0.5 ? t('{sum} more than your income.', { sum: cash(-free) }) : ''), bad.length ? el('div.lf-note', null, el('p', null, t('Look at these amounts: {names}.', { names: bad.map(c => t(CAT[c])).join(', ') }))) : '',
    ...Object.keys(HEAD).map(k => { const cs = GROUPS[k].filter(c => p.limits[c] || by[c]); return cs.length ? el('section', null, el('h3.bu-head', null, el(`i.bu-sq.${k}`), t(HEAD[k])), el('div.bu-lims', null, cs.map(c => line(c, p, by[c] ?? 0, calm(c))))) : ''; }),
    el('div.lf-row', null, el('button', { type: 'button', onclick: () => { build(p, ctx); $('#planpart').scrollIntoView({ block: 'start' }); } }, t('Change the plan')), el('button.lf-quiet.lf-danger', { type: 'button', onclick: async () => { const id = `month:${view.m}`; await attempt(async () => { const gone = await store.del(id); shut = true; say(t('Deleted.'), () => store.put('month', gone)); }); } }, t('Delete this plan'))));
}
