// The dressed figure with the weather around it. Clothes are laid over each other by their layer; the head keeps its form when the
// body is drawn slimmer or broader.
import { svg } from '../../kit.js';
import { FIGURE, KNOWN, LAYER, layer, worn } from './draw.js';

const HEAD = ['hijab', 'turban', 'beanie', 'sunhat', 'cap', 'sunglasses', 'scarf'], put = (d, cls) => svg('path', { d, class: cls });
const skin = keys => svg('g', { class: 'wa-skin' }, keys.map(k => svg('path', { d: FIGURE[k] })));
// Clothes that leave the lower leg free. Under all others socks are not seen, or only at the ankle.
const BARE = ['shorts', 'skirt', 'kilt', 'dress', 'longdress', 'qipao', 'sarong'];
export const BUILD = { slim: 0.92, medium: 1, broad: 1.16 };

// pieces: [{ kind, colour }]. Gives the figure alone, for a small picture or as a part of the scene.
export function dressed(pieces, { build = 'medium', tuck, open } = {}) {
  const k = BUILD[build] ?? 1, bare = pieces.some(p => BARE.includes(p.kind)) || !pieces.some(p => LAYER[p.kind] === 5 || !(p.kind in LAYER)), boots = pieces.some(p => p.kind === 'boots'), list = pieces.filter(p => KNOWN.includes(p.kind) && !(open && p.kind === 'umbrella') && (bare || !boots || !p.kind.endsWith('socks'))).map(p => p.kind === 'woolsocks' && !bare ? { ...p, kind: 'socks', colour: p.colour ?? '#8a7a63' } : p), hidden = list.some(p => ['hijab', 'turban', 'beanie'].includes(p.kind)) ? ['sunhat', 'cap'] : [], cut = list.some(p => p.kind === 'hanbok' && p.cut === 'men') ? 'men' : undefined;
  const all = list.filter(p => !hidden.includes(p.kind)).map(p => ({ head: HEAD.includes(p.kind), z: layer(p.kind, tuck), ...worn(p.kind, { colour: p.colour, cut }) })).sort((a, b) => a.z - b.z), body = all.filter(x => !x.head), top = all.filter(x => x.head);
  const wide = (...kids) => svg('g', k === 1 ? {} : { transform: `translate(150 0) scale(${k} 1) translate(-150 0)` }, kids.flat());
  return svg('g', {}, top.map(x => x.back), wide(body.map(x => x.back), skin(['trunk', 'hips', 'arms', 'hands', 'feet'])), skin(['neck', 'head']), wide(body.map(x => x.front)), top.map(x => x.front));
}
export function mini(pieces, label, more) { return svg('svg', { viewBox: '10 -6 280 572', class: 'wa-mini', ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) }, dressed(pieces, more)); }

// The weather: sun or moon, clouds, rain, snow, wind and fog as a few lines behind and before the figure
const CLOUD = 'M212,66 C196,66 188,54 196,42 C194,24 218,14 232,26 C242,8 274,10 280,32 C302,30 308,56 292,64 C288,68 280,66 276,66 Z';
export function weather({ code = 0, day = true, wind = 0, wet, snow }, brolly) {
  const behind = svg('g', {}), before = svg('g', {}), clear = code <= 2 && !wet, cloudy = (code >= 2 || wet) && !brolly, fog = code >= 45 && code <= 48;
  if (clear) behind.append(day ? svg('g', { class: 'wa-sun' }, svg('circle', { cx: 246, cy: 26, r: 27 }), Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return put(`M${(246 + Math.cos(a) * 36).toFixed(1)},${(26 + Math.sin(a) * 36).toFixed(1)} L${(246 + Math.cos(a) * 46).toFixed(1)},${(26 + Math.sin(a) * 46).toFixed(1)}`); })) : svg('g', { class: 'wa-moon' }, put('M250,-4 C228,2 218,30 234,48 C246,62 268,60 278,46 C258,48 244,26 250,-4 Z')));
  if (cloudy) behind.append(svg('g', { class: 'wa-cloud' }, code === 2 ? null : put(CLOUD, 'far'), put(CLOUD)));
  if (fog) before.append(svg('g', { class: 'wa-fog' }, [130, 214, 300, 392, 470].map((y, i) => put(`M${i % 2 ? 6 : -12},${y} C70,${y - 10} 120,${y + 10} 190,${y} S290,${y - 6} ${i % 2 ? 322 : 306},${y}`))));
  if (wet) before.append(svg('g', { class: snow ? 'wa-snow' : 'wa-rain' }, Array.from({ length: snow ? 30 : 34 }, (_, i) => [((i + 1) * 0.7549 % 1) * 340 - 14, ((i + 1) * 0.5698 % 1) * 520 + 30]).filter(([x, y]) => !brolly || x < 66 || x > 322 || y > 452).map(([a, b], i) => { const x = Math.round(a), y = Math.round(b), late = `animation-delay:-${((i * 37) % 100) / 100 * (snow ? 6 : 1)}s`; return snow ? svg('circle', { cx: x, cy: y, r: 2.6 + i % 3 * 0.6, style: late }) : svg('path', { d: `M${x},${y} l${-3 - Math.min(9, wind)},22`, style: late }); })));
  if (wind >= 5) behind.append(svg('g', { class: 'wa-wind' }, [[-8, 118], [-20, 232], [-20, 384], ...(wind >= 9 ? [[-16, 176], [-22, 306], [-10, 446]] : [])].map(([x, y], i) => svg('path', { d: `M${x},${y} c18,-9 32,8 50,0 s16,-22 4,-22 s-8,13 2,15`, style: `animation-delay:-${i * 0.7}s` }))));
  return { behind, before };
}
const BROLLY = [['wa-u', 'M238,328 L206,-52'], ['wa-a', 'M78,42 C74,-30 126,-68 196,-74 C262,-72 312,-34 324,28 C310,16 294,18 286,30 C272,16 250,18 243,34 C226,18 200,20 192,38 C176,22 152,26 144,42 C130,28 104,28 96,48 C92,42 84,40 78,42 Z'], ['wa-l', 'M196,-74 C168,-46 146,-8 144,42 M196,-74 C190,-40 188,0 192,38 M196,-74 C222,-46 240,-8 243,34 M196,-74 C250,-52 278,-18 286,30 M196,-74 C140,-56 106,-16 96,48 M196,-74 L195,-84'], ['wa-u', 'M238,328 C239,344 252,346 255,334']];
export function scene(pieces, sky, more = {}) {
  const brolly = sky.wet && !sky.snow && pieces.find(p => p.kind === 'umbrella'), w = weather(sky, Boolean(brolly));
  return svg('svg', { viewBox: brolly ? '-22 -92 352 662' : '-14 -36 328 606', class: 'wa-scene', role: 'img', 'aria-label': more.label ?? '' }, w.behind, brolly ? svg('g', { style: `--c:${brolly.colour ?? '#3a6fb0'}` }, BROLLY.map(([c, d]) => put(d, c))) : null, dressed(pieces, { ...more, open: Boolean(brolly) }), w.before);
}
