// What is enough for two weeks, for ten occasions. per: how often one piece is worn before it is washed; fix: a number that does not
// depend on washing. The numbers are a beginning that the visitor changes; they are not a rule from anywhere.
import { KIND, STYLE } from './kinds.js';
const r = (kind, per, more) => ({ kind, per: per || undefined, ...(typeof more === 'number' ? { fix: more } : more) });
const BASIS = [r('under', 1, { spare: 2 }), r('socks', 1, { spare: 2 })];
// days: days a week; core: what changes with the way of dressing
export const LISTS = {
  student: { days: 6, core: [r('shirt', 1), r('chinos', 3)], rows: [r('sweater', 0, 1), r('jacket', 0, 1), r('formalshoes', 0, 1), r('sneakers', 0, 1), r('raincoat', 0, 1), r('bag', 0, 1)] },
  college: { days: 5, core: [r('tshirt', 1), r('shirt', 2), r('jeans', 4)], rows: [r('hoodie', 4), r('jacket', 0, 1), r('sneakers', 0, 1), r('raincoat', 0, 1), r('bag', 0, 1)] },
  work: { days: 5, core: [r('shirt', 1), r('chinos', 3)], rows: [r('sweater', 5), r('blazer', 0, 1), r('formalshoes', 0, 2), r('belt', 0, 1), r('coat', 0, 1), r('umbrella', 0, 1)] },
  formal: { days: 5, core: [r('shirt', 1), r('formal', 4)], rows: [r('blazer', 0, 2), r('tie', 0, 2), r('formalshoes', 0, 2), r('belt', 0, 1), r('coat', 0, 1), r('umbrella', 0, 1)] },
  smart: { days: 5, core: [r('shirt', 2), r('polo', 1), r('chinos', 3)], rows: [r('cardigan', 5), r('blazer', 0, 1), r('formalshoes', 0, 1), r('sneakers', 0, 1), r('coat', 0, 1)] },
  casual: { days: 7, core: [r('tshirt', 1), r('flannel', 2), r('jeans', 4)], rows: [r('hoodie', 4), r('jacket', 0, 1), r('sneakers', 0, 1), r('sandals', 0, 1), r('raincoat', 0, 1)] },
  travel: { days: 7, core: [r('tshirt', 1), r('shirt', 2), r('chinos', 4)], rows: [r('fleece', 0, 1), r('raincoat', 0, 1), r('sneakers', 0, 1), r('sandals', 0, 1), r('sunhat', 0, 1), r('bag', 0, 1)] },
  sport: { days: 3, sport: true, core: [r('tshirt', 1), r('shorts', 1), r('track', 2)], rows: [r('fleece', 0, 1), r('sneakers', 0, 1), r('cap', 0, 1), r('raincoat', 0, 1)] },
  home: { days: 7, core: [r('tshirt', 2), r('track', 4)], rows: [r('pyjama', 4), r('cardigan', 0, 1), r('slippers', 0, 1)] },
  season: { days: 2, core: [r('shirt', 1), r('formal', 2)], rows: [r('thick', 0, 2), r('thermtop', 0, 2), r('thermlegs', 0, 2), r('woolsocks', 0, 3), r('parka', 0, 1), r('boots', 0, 1), r('beanie', 0, 1), r('gloves', 0, 1), r('scarf', 0, 1)] },
};
const CORE = { skirt: [r('shirt', 1), r('skirt', 3)], dress: [r('dress', 2), r('longdress', 2)], kurta: [r('kurta', 2), r('leggings', 1)], salwar: [r('salwar', 2)], sari: [r('sari', 2)], sarong: [r('shortshirt', 1), r('sarong', 2)], kimono: [r('kimono', 0, 1), r('yukata', 2)], hanbok: [r('hanbok', 0, 1)], aodai: [r('aodai', 2)], qipao: [r('qipao', 3)], thobe: [r('thobe', 1)], abaya: [r('abaya', 4), r('longdress', 2)], agbada: [r('buba', 2), r('agbada', 0, 1)], kilt: [r('shirt', 1), r('kilt', 0, 1)] };
export function rowsFor(occasion, style = 'trousers', head) {
  const l = LISTS[occasion], own = !l.sport && CORE[style]?.filter(x => KIND[x.kind].fits.includes(occasion)), core = own?.length ? own : l.core, extra = KIND[head] ? [r(head, 2)] : [], out = []; // who wears a hijab or a turban does not need another hat
  for (const x of [...core, ...l.rows, ...extra, ...BASIS]) if (!out.some(y => y.kind === x.kind) && !(extra.length && ['beanie', 'cap', 'sunhat'].includes(x.kind))) out.push(x); return out;
}
export { STYLE };
// A list is kept as an outfit record of its own: the parts are words such as "shirt 6/2" (enough/there) and "budget 5000".
export const pack = (rows, budget, days, wash) => [...rows.map(x => `${x.kind} ${x.want}/${x.have}`), `plan ${days} ${wash} ${budget || 0}`];
export function unpack(parts) { const out = { rows: {} }; for (const p of parts ?? []) { const a = p.match(/^([a-z]+) (\d+)\/(\d+)$/), b = p.match(/^plan (\d+) (\d+) ([\d.]+)$/); if (a) out.rows[a[1]] = { want: +a[2], have: +a[3] }; if (b) Object.assign(out, { days: +b[1], wash: +b[2], budget: +b[3] }); } return out; }
export const isList = o => Boolean(o.parts?.length) && o.parts.at(-1).startsWith('plan ');
