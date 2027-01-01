// Prices: what a kilogram, a litre or a dozen costs, where the number comes from, and the own price, which always wins.
import { el } from '../../kit.js';
import { say } from '../frame.js';
import { byId, country, date, money, num } from '../local.js';
import { key } from '../plan.js';
import { ask, field, input } from '../quick.js';
import * as store from '../store.js';
import { t, w } from '../words.js';
import { S, about, priceOf } from './state.js';

// the names of the price items as they stand in foodcost.json
export const ITEMS = /* words */ ['Rice', 'Wheat flour', 'Millet', 'Sorghum', 'Bread', 'Maize flour', 'Maize', 'Oats', 'Pasta', 'Bulgur', 'Buckwheat', 'Teff', 'Potatoes', 'Sweet potatoes', 'Cassava', 'Yam', 'Plantains', 'Lentils', 'Pigeon peas', 'Mung beans', 'Black gram', 'Chickpeas', 'Dried beans', 'Cowpeas', 'Soybeans', 'Groundnuts', 'Cashew nuts', 'Sesame', 'Green leaves', 'Cabbage', 'Cauliflower', 'Carrots', 'Tomatoes', 'Onions', 'Garlic', 'Ginger', 'Cucumbers', 'Aubergines', 'Okra', 'Pumpkin', 'Beetroots', 'Lettuce', 'Avocados', 'Bananas', 'Apples', 'Oranges', 'Mangoes', 'Papayas', 'Watermelons', 'Lemons', 'Dates', 'Milk', 'Yogurt', 'Cheese', 'Eggs', 'Sardines in a tin', 'Tuna in a tin', 'Fish', 'Chicken', 'Goat or mutton', 'Beef', 'Pork', 'Cooking oil', 'Mustard oil', 'Peanut oil', 'Olive oil', 'Palm oil', 'Ghee', 'Butter', 'Sugar', 'Salt'];
export const PER = { kg: w('1 kg'), l: w('1 litre'), dozen: w('12 pieces') };
export const itemOf = id => S.cost?.items.find(i => i.id === id), itemName = id => t(itemOf(id)?.name ?? id);
export const month = m => date(`${m}-15`, { month: 'long', year: 'numeric' });
export function origin(p) {
  if (p.how === 'own') return t('your own price, {date}', { date: date(p.date ?? key(), { day: 'numeric', month: 'short', year: 'numeric' }) });
  if (p.how === 'measured') return p.n > 1 ? t('measured on {n} markets, {month}', { n: num(p.n), month: month(p.date) }) : t('measured, {month}, average of the country', { month: month(p.date) });
  return p.low === null ? t('very rough estimate, known from only {n} countries', { n: num(p.n) }) : t('estimate, mostly {a} to {b}', { a: about(p.low, p.cur), b: about(p.high, p.cur) });
}
// id is a price item, or a food that has none; cc the country whose money and price it is
export function ownPrice(id, title, cc = country()) {
  const item = itemOf(id), at = `price:${cc}:${id}`, old = store.get(at), now = item && priceOf(id, id, cc), cur = old?.cur ?? now?.cur ?? byId[cc].cur[0];
  const box = ask(t('My price for {name}', { name: title }), [el('p.dim', null, now && now.how !== 'own' ? `${now.how === 'estimate' ? about(now.v, now.cur) : money(now.v, now.cur)}, ${origin(now)}` : t('It is used everywhere on this page instead of the general number.')), field(t('Price for {unit} in {cur}', { unit: t(PER[item?.per ?? 'kg']), cur }), input('amount', 'number', { required: true, autocomplete: 'off', value: old?.amount ?? '' })),
    ...(old ? [el('button.lf-quiet', { type: 'button', onclick: async () => { box.close(); await store.del(at); say(t('Your price is deleted.'), () => store.put('price', old)); } }, t('Delete my price'))] : [])], async d => { await store.put('price', { id: at, amount: d.amount, cur, per: item?.per ?? 'kg', date: key() }); say(t('Saved. Your price counts from now on.'), () => old ? store.put('price', old) : store.del(at)); });
}
