// The clothes the page knows: name, place in the outfit, insulation in clo with its source, occasions, weather, cloth, care.
import { w } from '../words.js';
import { idle } from './warm.js';

// Where the insulation values come from. A value without a source carries the garment it was estimated from.
export const SOURCE = {
  A: { name: 'ASHRAE 55', url: 'https://pythermalcomfort.readthedocs.io/en/stable/documentation/clothing.html', year: 2023 },
  B: { name: 'ISO 9920', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5718774/', year: 2017 },
  C: { name: 'Engineering ToolBox', url: 'https://www.engineeringtoolbox.com/clo-clothing-thermal-insulation-d_732.html', year: 2004 },
  D: { name: 'Indraganti et al.', url: 'https://escholarship.org/uc/item/0080t60q', year: 2015 },
  E: { name: 'Korean study', url: 'https://koreascience.kr/article/JAKO199711920236626.page', year: 1997 },
  F: { name: 'Lund University', url: 'https://lup.lub.lu.se/search/publication/890aa53a-a556-4264-8ac7-af3ec2ac256e', year: 2014 },
};
const OCC = { S: 'student', C: 'college', W: 'work', F: 'formal', M: 'smart', A: 'casual', T: 'travel', P: 'sport', H: 'home', E: 'season' }, DAY = { h: 'hot', m: 'mild', c: 'cold', r: 'rain' }, ALL = 'SCWFMATPHE';
export const DAYS = { hot: w('hot days'), mild: w('mild days'), cold: w('cold days'), rain: w('rain') };
export const KIND = {};
// place: under, thermtop, thermlegs, top, legs, set (top and legs in one), robe (over clothes), mid, outer, head, neck, hands, socks, shoes, extra
const add = (id, name, slot, clo, from, fits, days, fabrics, care, last, wash, q, more) => {
  const [thin, up] = [clo].flat(), known = SOURCE[from]; KIND[id] = { id, name, slot, clo: thin, up, from: known ? from : null, basis: known ? null : from, fits: [...fits].map(x => OCC[x]), days: [...days].map(x => DAY[x]), fabrics: fabrics ? fabrics.split(' ') : [], care, last, wash, q, ...more };
};
add('under', w('Underwear'), 'under', 0.04, 'A', ALL, 'hmc', 'cotton blend viscose', 'skin', 'elastic', 1, 'underwear');
add('thermtop', w('Thermal top'), 'thermtop', 0.2, 'A', ALL, 'c', 'polyester wool cotton', 'skin', 'seams', 1, 'thermal top long sleeve', { base: 1 });
add('thermlegs', w('Thermal leggings'), 'thermlegs', 0.15, 'A', ALL, 'c', 'polyester wool cotton', 'skin', 'seams', 1, 'thermal leggings');
add('tshirt', w('T-shirt'), 'top', 0.08, 'A', 'SCATPHE', 'hmc', 'cotton blend polyester', 'skin', 'seams', 1, 't-shirt', { bare: 1 });
add('tank', w('Tank top'), 'top', 0.06, w('a little less than a T-shirt'), 'APHT', 'h', 'cotton polyester', 'skin', 'seams', 1, 'tank top', { bare: 1 });
add('polo', w('Polo shirt'), 'top', 0.17, 'A', 'SCWMATP', 'hm', 'cotton blend', 'skin', 'button', 1, 'polo shirt', { bare: 1 });
add('shortshirt', w('Shirt with short sleeves'), 'top', 0.19, 'A', 'SCWMATE', 'hm', 'cotton linen viscose', 'shirt', 'button', 1, 'short sleeve shirt', { bare: 1 });
add('shirt', w('Shirt or blouse'), 'top', 0.25, 'A', 'SCWFMATE', 'hmc', 'cotton linen silk blend', 'shirt', 'button', 1, 'long sleeve shirt');
add('flannel', w('Flannel shirt'), 'top', 0.34, 'A', 'CATHE', 'mc', 'cotton wool', 'shirt', 'button', 2, 'flannel shirt');
add('kurta', w('Kurta'), 'top', 0.33, w('as a thin shirt dress with long sleeves'), 'SCWMATHE', 'hm', 'cotton silk viscose', 'robe', 'seams', 2, 'kurta', { festive: 1 });
add('sweater', w('Thin sweater'), 'mid', 0.25, 'A', 'SCWMATHE', 'mc', 'wool cotton blend', 'knit', 'wool', 5, 'sweater', { thin: 1 });
add('thick', w('Thick sweater'), 'mid', 0.36, 'A', 'SCWATHE', 'c', 'wool blend', 'knit', 'wool', 6, 'thick wool sweater', { over: 1 });
add('cardigan', w('Cardigan'), 'mid', 0.25, w('as a thin sweater'), 'SCWMATHE', 'mc', 'wool cotton blend', 'knit', 'wool', 5, 'cardigan', { over: 1 });
add('vest', w('Waistcoat'), 'mid', [0.1, 0.17], 'A', 'WFME', 'mc', 'wool polyester blend', 'formal', 'button', 12, 'waistcoat', { thin: 1 });
add('hoodie', w('Hoodie'), 'mid', 0.34, 'A', 'SCATPH', 'mc', 'cotton blend', 'skin', 'zip', 3, 'hoodie', { over: 1 });
add('fleece', w('Fleece jacket'), 'mid', 0.36, w('as a thick sweater'), 'SCATPH', 'c', 'polyester', 'sport', 'zip', 5, 'fleece jacket', { over: 1 });
add('blazer', w('Suit jacket or blazer'), 'mid', [0.36, 0.44], 'A', 'WFME', 'mc', 'wool polyester linen', 'formal', 'lining', 20, 'blazer', { over: 1, dressy: 1 });
add('shawl', w('Shawl or stole'), 'mid', 0.2, w('between a waistcoat and a thin sweater'), 'SCWFMATHE', 'mc', 'wool silk cotton', 'knit', 'wool', 8, 'shawl', { over: 1 });
add('jacket', w('Light jacket'), 'outer', 0.4, 'B', 'SCWMATE', 'mc', 'cotton denim nylon', 'outer', 'zip', 15, 'light jacket', { tight: 1 });
add('raincoat', w('Raincoat'), 'outer', 0.36, w('as a thin suit jacket'), ALL, 'mr', 'nylon polyester', 'rain', 'zip', 20, 'raincoat', { tight: 1, dry: 1 });
add('coat', w('Coat'), 'outer', 0.6, 'C', 'SCWFMATE', 'c', 'wool blend', 'formal', 'lining', 40, 'wool coat', { tight: 1 });
add('down', w('Quilted jacket'), 'outer', 0.55, 'C', 'SCWATE', 'c', 'nylon polyester', 'down', 'zip', 40, 'quilted jacket', { tight: 1 });
add('parka', w('Winter parka'), 'outer', 0.7, 'C', 'SCWATPE', 'cr', 'nylon polyester cotton', 'rain', 'zip', 40, 'winter parka', { tight: 1, dry: 1 });
add('poncho', w('Poncho'), 'outer', 0.36, w('as a thick sweater'), 'ATE', 'mc', 'wool cotton', 'knit', 'wool', 10, 'poncho');
add('jeans', w('Jeans'), 'legs', 0.24, 'A', 'SCWATH', 'mc', 'denim', 'denim', 'knee', 4, 'jeans');
add('chinos', w('Cotton trousers'), 'legs', [0.15, 0.24], 'A', 'SCWMATHE', 'hmc', 'cotton linen blend', 'trousers', 'hem', 3, 'cotton trousers');
add('formal', w('Suit trousers'), 'legs', [0.15, 0.24], 'A', 'SWFME', 'hmc', 'wool polyester blend', 'formal', 'hem', 4, 'suit trousers');
add('shorts', w('Shorts'), 'legs', 0.08, 'A', 'CATPH', 'h', 'cotton linen polyester', 'trousers', 'hem', 2, 'shorts', { bare: 1, short: 1 });
add('track', w('Tracksuit trousers'), 'legs', 0.28, 'A', 'ATPH', 'mc', 'cotton polyester blend', 'sport', 'knee', 2, 'tracksuit trousers');
add('leggings', w('Leggings'), 'legs', 0.1, 'B', 'CATPH', 'hmc', 'cotton nylon blend', 'sport', 'elastic', 1, 'leggings');
add('skirt', w('Skirt'), 'legs', [0.14, 0.23], 'A', 'SCWFMATE', 'hm', 'cotton linen wool blend', 'trousers', 'hem', 3, 'skirt', { bare: 1, short: 1 });
add('longskirt', w('Long skirt'), 'legs', 0.23, w('as a skirt of thick cloth'), 'SCWFMATHE', 'hmc', 'cotton viscose wool', 'trousers', 'hem', 3, 'long skirt');
add('sarong', w('Sarong or lungi'), 'legs', [0.14, 0.23], w('as a thin or thick skirt'), 'AHTE', 'h', 'cotton viscose silk', 'robe', 'hem', 2, 'sarong');
add('kilt', w('Kilt'), 'legs', 0.23, w('as a skirt of thick cloth'), 'FMAE', 'mc', 'wool', 'formal', 'wool', 15, 'kilt', { bare: 1, short: 1 });
add('dungarees', w('Dungarees'), 'legs', 0.3, 'A', 'ATHW', 'mc', 'denim cotton', 'denim', 'knee', 4, 'dungarees');
add('dress', w('Dress with short sleeves'), 'set', 0.29, 'A', 'CWMATHE', 'hm', 'cotton viscose linen', 'trousers', 'hem', 2, 'dress', { bare: 1, short: 1 });
add('longdress', w('Dress with long sleeves'), 'set', [0.33, 0.47], 'A', 'CWFMATHE', 'hmc', 'cotton viscose wool', 'trousers', 'hem', 2, 'long sleeve dress', { festive: 1 });
add('pyjama', w('Pyjamas'), 'set', 0.57, 'A', 'H', 'mc', 'cotton', 'skin', 'elastic', 4, 'pyjamas');
add('salwar', w('Salwar kameez'), 'set', 0.56, w('thin shirt dress, thin trousers and a scarf'), 'SCWFMATHE', 'hmc', 'cotton viscose silk', 'robe', 'seams', 2, 'salwar kameez', { festive: 1 });
add('sari', w('Sari with blouse'), 'set', [0.62, 0.96], 'D', 'SCWFMATHE', 'hmc', 'cotton silk viscose', 'silk', 'fold', 2, 'sari', { whole: 1, festive: 1 });
add('kimono', w('Kimono'), 'set', 0.69, w('as a long wrapped robe'), 'FMAE', 'mc', 'silk wool cotton', 'silk', 'fold', 10, 'kimono', { festive: 1 });
add('yukata', w('Yukata'), 'set', 0.46, w('as a long gown'), 'AHTE', 'h', 'cotton', 'robe', 'fold', 2, 'yukata');
add('hanbok', w('Hanbok'), 'set', [0.63, 1.3], 'E', 'FMAE', 'hmc', 'silk cotton linen', 'silk', 'fold', 5, 'hanbok', { whole: 1, festive: 1 });
add('thobe', w('Thobe'), 'set', 0.46, w('as a long gown'), 'SCWFMATHE', 'hm', 'cotton polyester blend', 'robe', 'button', 1, 'thobe', { festive: 1 });
add('abaya', w('Abaya'), 'robe', 0.33, w('as a thin long dress'), 'SCWFMATHE', 'hmc', 'polyester viscose silk', 'robe', 'hem', 5, 'abaya', { festive: 1 });
add('agbada', w('Agbada'), 'set', 1.4, 'F', 'FME', 'm', 'cotton silk', 'robe', 'seams', 4, 'agbada', { whole: 1, festive: 1 });
add('buba', w('Buba with trousers'), 'set', [0.61, 0.84], 'F', 'CWFMATHE', 'hm', 'cotton', 'robe', 'seams', 2, 'buba and sokoto', { whole: 1, festive: 1 });
add('aodai', w('Áo dài'), 'set', 0.48, w('thin long dress and thin trousers'), 'SCWFMAE', 'hm', 'silk viscose polyester', 'silk', 'seams', 2, 'ao dai', { festive: 1 });
add('qipao', w('Qipao'), 'set', 0.29, w('as a dress with short sleeves'), 'WFMAE', 'hm', 'silk cotton viscose', 'silk', 'seams', 3, 'qipao', { bare: 1, short: 1, festive: 1 });
add('hijab', w('Hijab'), 'head', 0.03, w('as a warm cap'), ALL, 'hmc', 'viscose cotton polyester', 'silk', 'hem', 2, 'hijab');
add('turban', w('Turban'), 'head', 0.03, w('as a warm cap'), ALL, 'hmc', 'cotton', 'robe', 'fold', 2, 'turban cloth');
add('beanie', w('Knitted hat'), 'head', 0.03, 'B', 'SCWMATPE', 'c', 'wool blend', 'knit', 'wool', 10, 'knitted hat');
add('sunhat', w('Sun hat'), 'head', 0.01, 'B', 'CWMATHE', 'h', 'straw cotton', 'small', 'fold', 20, 'sun hat');
add('cap', w('Cap'), 'head', 0.01, 'B', 'SCATPE', 'h', 'cotton polyester', 'small', 'seams', 10, 'cap');
add('scarf', w('Scarf'), 'neck', 0.05, w('as thin gloves'), ALL, 'c', 'wool cotton', 'knit', 'wool', 12, 'warm scarf');
add('gloves', w('Gloves'), 'hands', [0.05, 0.08], 'B', ALL, 'c', 'wool leather polyester', 'small', 'wool', 12, 'warm gloves');
add('tie', w('Tie'), 'extra', 0, 'A', 'SWFE', 'hmc', 'silk polyester', 'silk', 'fold', 40, 'tie');
add('belt', w('Belt'), 'extra', 0, 'A', ALL, 'hmc', 'leather', 'leather', 'sole', 90, 'belt');
add('sunglasses', w('Sunglasses'), 'extra', 0, 'A', ALL, 'h', '', 'small', 'lens', 90, 'sunglasses uv');
add('bag', w('Backpack or bag'), 'extra', 0, 'A', ALL, 'hmcr', 'nylon cotton leather', 'small', 'zip', 60, 'backpack');
add('umbrella', w('Umbrella'), 'extra', 0, 'A', ALL, 'r', 'nylon polyester', 'small', 'lens', 90, 'umbrella');
add('socks', w('Socks'), 'socks', 0.03, 'A', ALL, 'hmc', 'cotton blend', 'skin', 'heel', 1, 'socks');
add('woolsocks', w('Thick wool socks'), 'socks', [0.05, 0.1], 'B', ALL, 'c', 'wool blend', 'knit', 'heel', 2, 'thick wool socks', { warm: 1 });
add('sneakers', w('Trainers'), 'shoes', 0.02, 'A', 'SCWMATPE', 'hm', 'cotton leather nylon', 'shoes', 'sole', 60, 'trainers shoes');
add('formalshoes', w('Closed leather shoes'), 'shoes', 0.02, 'A', 'SCWFMATE', 'hmc', 'leather', 'leather', 'sole', 60, 'formal shoes');
add('sandals', w('Sandals'), 'shoes', 0.02, 'A', 'CWMATHE', 'h', 'leather rubber', 'shoes', 'sole', 60, 'sandals', { open: 1 });
add('boots', w('Boots'), 'shoes', 0.1, 'A', 'SCWMATHE', 'cr', 'leather rubber', 'leather', 'sole', 60, 'warm boots');
add('slippers', w('Slippers'), 'shoes', 0.03, 'A', 'H', 'mc', 'wool cotton rubber', 'shoes', 'sole', 60, 'slippers');

export const GROUPS = [
  { id: 'tops', name: w('Tops'), kinds: ['tshirt', 'tank', 'polo', 'shortshirt', 'shirt', 'flannel'] },
  { id: 'warm', name: w('Warm layers'), kinds: ['sweater', 'thick', 'cardigan', 'vest', 'hoodie', 'fleece', 'blazer', 'shawl'] },
  { id: 'outer', name: w('Jackets and coats'), kinds: ['jacket', 'raincoat', 'coat', 'down', 'parka', 'poncho'] },
  { id: 'legs', name: w('Trousers and skirts'), kinds: ['jeans', 'chinos', 'formal', 'shorts', 'track', 'leggings', 'dungarees', 'skirt', 'longskirt', 'kilt', 'sarong'] },
  { id: 'whole', name: w('Dresses and robes'), kinds: ['dress', 'longdress', 'salwar', 'kurta', 'sari', 'kimono', 'yukata', 'hanbok', 'aodai', 'qipao', 'thobe', 'abaya', 'agbada', 'buba', 'pyjama'] },
  { id: 'head', name: w('Head, neck and hands'), kinds: ['hijab', 'turban', 'beanie', 'sunhat', 'cap', 'scarf', 'gloves', 'tie', 'sunglasses'] },
  { id: 'feet', name: w('Feet'), kinds: ['sneakers', 'formalshoes', 'sandals', 'boots', 'slippers', 'socks', 'woolsocks'] },
  { id: 'under', name: w('Underneath and with you'), kinds: ['under', 'thermtop', 'thermlegs', 'belt', 'bag', 'umbrella'] },
];
export const FABRIC = { cotton: w('Cotton'), linen: w('Linen'), wool: w('Wool'), silk: w('Silk'), denim: w('Denim'), polyester: w('Polyester'), nylon: w('Nylon'), viscose: w('Viscose'), blend: w('Blend'), leather: w('Leather'), rubber: w('Rubber'), straw: w('Straw') };

// How the visitor likes to dress. tops with legs, or complete sets; mid and outer: which warm layers fit over it.
const TOPS = ['tshirt', 'shirt', 'polo', 'shortshirt', 'flannel', 'tank'], SHOW = ['cardigan', 'shawl', 'sweater', 'thick', 'fleece'], LONG = ['coat', 'raincoat', 'parka', 'jacket', 'down'];
const mix = (tops, legs) => legs.flatMap(l => tops.map(t => [t, l]));
export const STYLE = {
  trousers: { name: w('Trousers'), cores: mix(TOPS, ['jeans', 'chinos', 'formal', 'shorts', 'track', 'leggings']) },
  skirt: { name: w('Skirt'), cores: mix(TOPS, ['skirt', 'longskirt']) },
  dress: { name: w('Dress'), cores: [['dress'], ['longdress']], mid: [...SHOW, 'blazer'] },
  kurta: { name: w('Kurta'), cores: mix(['kurta'], ['leggings', 'chinos', 'jeans', 'formal']), mid: ['vest', ...SHOW] },
  salwar: { name: w('Salwar kameez'), cores: [['salwar']], mid: SHOW },
  sari: { name: w('Sari'), cores: [['sari']], mid: ['cardigan', 'shawl', 'thick'], outer: ['coat', 'raincoat', 'parka'] },
  sarong: { name: w('Sarong or lungi'), cores: mix(['tshirt', 'shortshirt', 'shirt'], ['sarong']) },
  kimono: { name: w('Kimono or yukata'), cores: [['yukata'], ['kimono']], mid: ['shawl'], outer: ['coat', 'raincoat'] },
  hanbok: { name: w('Hanbok'), cores: [['hanbok']], mid: ['shawl'], outer: ['coat', 'raincoat'] },
  aodai: { name: w('Áo dài'), cores: [['aodai']], mid: ['cardigan', 'shawl', 'blazer'], outer: ['coat', 'raincoat', 'jacket'] },
  qipao: { name: w('Qipao'), cores: [['qipao']], mid: ['cardigan', 'shawl', 'blazer'], outer: ['coat', 'raincoat'] },
  thobe: { name: w('Thobe'), cores: [['thobe']], mid: ['sweater', 'blazer', 'shawl', 'vest'], outer: ['coat', 'raincoat', 'parka'] },
  abaya: { name: w('Abaya'), cores: [['tshirt', 'chinos', 'abaya'], ['longdress', 'abaya'], ['shirt', 'jeans', 'abaya']], mid: ['cardigan', 'shawl', 'sweater'], outer: ['coat', 'raincoat', 'parka'], covers: true },
  agbada: { name: w('Agbada or buba'), cores: [['buba'], ['agbada']], mid: ['shawl'], outer: ['raincoat', 'coat'] },
  kilt: { name: w('Kilt'), cores: mix(['shirt', 'flannel'], ['kilt']), mid: ['sweater', 'thick', 'vest', 'blazer', 'cardigan'] },
};
const SPORT = { bare: mix(['tshirt', 'tank'], ['shorts', 'leggings', 'track']), cover: mix(['thermtop'], ['track', 'leggings']) };
const piece = id => ({ ...KIND[id], id, kind: id });
const covered = c => c.includes('abaya'); // a long robe covers what is worn under it
export function coresOf({ style = 'trousers', fits, cover } = {}) {
  if (fits === 'sport') return SPORT[cover ? 'cover' : 'bare'].map(c => c.map(piece));
  const own = STYLE[style].cores.concat(fits === 'home' && style === 'trousers' ? [['pyjama']] : []);
  return own.map(c => c.map(id => covered(c) ? { ...piece(id), bare: 0, short: 0 } : piece(id)));
}
export function bagOf({ style = 'trousers', fits, head } = {}) {
  const s = fits === 'sport' ? {} : STYLE[style], keep = (slot, list) => id => KIND[id].slot !== slot || !list || list.includes(id), m = keep('mid', s.mid ?? Object.keys(KIND).filter(k => k !== 'shawl')), o = keep('outer', s.outer ?? LONG);
  return Object.keys(KIND).filter(id => m(id) && o(id) && (!['hijab', 'turban'].includes(id) || id === head)).map(piece);
}
// The same for the visitor's own clothes: only what is clean and in use. Underwear, socks and shoes that were not written down are
// taken from the general table, because everybody has them.
export function mineOf(records, { style, head } = {}, today) {
  const use = records.filter(r => !r.off && !r.dirty && KIND[r.kind]).map(r => { const k = KIND[r.kind]; return { ...k, id: r.id, kind: r.kind, label: r.name, colour: r.colour, mine: true, clo: r.warm ?? k.clo, up: r.warm === undefined ? k.up : undefined, fits: r.fits?.length ? r.fits : k.fits, tired: r.worn?.length ? Math.max(0, 0.3 - 0.1 * idle(r, today)) : 0 }; });
  const of = slot => use.filter(g => g.slot === slot), robes = style === 'abaya' ? of('robe') : [], sets = of('set').sort((a, b) => a.tired - b.tired), like = STYLE[style]?.cores.flat() ?? [], tops = [...of('top'), ...of('thermtop')].sort((a, b) => a.tired - b.tired), legs = of('legs').sort((a, b) => a.tired - b.tired);
  let cores = [...sets.map(g => [g]), ...tops.slice(0, 14).flatMap(a => legs.slice(0, 10).map(b => [a, b]))]; if (robes.length) cores = cores.map(c => [...c.map(g => ({ ...g, bare: 0, short: 0 })), robes[0]]);
  cores.sort((a, b) => b.filter(g => like.includes(g.kind)).length / b.length - a.filter(g => like.includes(g.kind)).length / a.length);
  const more = ['under', 'socks', 'shoes'].filter(slot => !of(slot).length).flatMap(slot => Object.keys(KIND).filter(id => KIND[id].slot === slot).map(piece));
  return { bag: [...use.filter(g => !['hijab', 'turban'].includes(g.kind) || g.kind === head), ...more], cores };
}
export { piece };
