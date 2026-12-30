// The page about clothes. The parts stand in js/life/wardrobe/: stage (weather and figure), rail (all clothes), own (the visitor's
// wardrobe), needs (the ten lists). Nothing is sent except the question for the weather of a place that the visitor chose.
import { $, el } from '../kit.js';
import { start } from './frame.js';
import * as store from './store.js';
import { both, t } from './words.js';
import { num } from './local.js';
import { OCCASION } from './names.js';
import { FABRIC, KIND, SOURCE } from './wardrobe/kinds.js';
import { alone } from './wardrobe/draw.js';
import { about, rails } from './wardrobe/rail.js';
import { compose, edit, mine, wearAll } from './wardrobe/own.js';
import { needs } from './wardrobe/needs.js';
import { stage, useOutfit } from './wardrobe/stage.js';
import { go, link } from './wardrobe/window.js';

const loading = fetch('data/life/wardrobe.json').then(r => r.json()); loading.catch(() => {});
await start();
Object.assign(go, { about, add: kind => edit(kind ? { kind } : {}), wear: wearAll, compose, useOutfit, way: () => needs() });
stage(); mine(); needs();
let text; try { text = await loading; } catch { text = { care: {}, last: {}, about: {}, fabrics: [], codes: [], symbols: [] }; }
rails(text);

$('#codeList').replaceChildren(...text.codes.map(c => el('li', null, el('div.wa-three', { 'aria-hidden': 'true' }, c.show.map(k => alone(k, { hang: 'rail' }))), el('div', null, el('h3', null, c.name ? both(c.name) : t(OCCASION[c.id])), el('p', null, both(c.say))))));
const most = 14; $('#fabrics').replaceChildren(...text.fabrics.map(f => { const [a, b] = f.water ?? [], n = a === undefined ? null : a === b ? num(a, 1) : `${num(a, 1)}–${num(b, 1)}`; return el('li', null, el('h3', null, t(FABRIC[f.id])), el('div.wa-water', null, n ? [el('i', { style: `width:${(b / most * 100).toFixed(1)}%`, 'aria-hidden': 'true' }), el('span', null, t('{n} % water', { n }))] : el('span', null, t('depends on the fibres'))), el('p', null, both(f.feel)), el('p.dim', null, both(f.wash))); }));
$('#signs').replaceChildren(...text.symbols.flatMap(s => [el('dt', null, both(s.name)), el('dd', null, both(s.say))]));
$('#sources').replaceChildren(t('Sources of the warmth values:'), ' ', ...Object.values(SOURCE).flatMap((s, i) => [i ? ', ' : '', link(s.url, `${s.name}, ${s.year}`)]), '. ', t('Air layer and comparison:'), ' ', link('https://pythermalcomfort.readthedocs.io/en/stable/', 'ISO 11079'), '. ', t('Wind near the ground:'), ' ', link('https://link.springer.com/article/10.1007/s00484-024-02835-x', 'International Journal of Biometeorology, 2025'), '.');

store.on(['wear', 'outfit', 'money'], () => { mine(); }); store.on(['wear', 'price', 'me'], () => { if (!$('#two').contains(document.activeElement)) needs(); }); store.on('me', () => mine());
if (location.hash === '#new') edit(); else if (KIND[location.hash.slice(6)] && location.hash.startsWith('#kind-')) about(location.hash.slice(6));
