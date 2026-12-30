// How warm must clothes be? All numbers in clo; 1 clo = 0.155 m²K/W. Only calculation, no page: tools/life/test-wardrobe.mjs checks it.
// The body gives off heat. A quarter of it leaves through breath and sweat, the rest passes the clothes and the still air around them:
//   needed clo = (33 °C skin - air) / (0.155 x 0.75 x heat of the body) - insulation of the air layer
// The air layer and its loss by wind and walking is the formula of ISO 11079. The result lies within 0.3 clo of the full ISO 11079
// calculation for a person who walks between 10 and -10 °C.

// Heat of the body in W/m² and own speed in m/s: standing 1.2 met, a slow walk 2.0 met, a brisk walk 2.6 met (1 met = 58.2 W/m²)
export const MOVE = { wait: [70, 0.1], slow: [116, 1], brisk: [150, 1.2] };
export const air = (wind, walk = 0) => (0.092 * Math.exp(-0.15 * wind - 0.22 * walk) - 0.0045) / 0.155;
// Weather stations measure the wind 10 m above the ground. At the height of the body it is about two thirds of that (open ground).
export const atBody = wind => Math.min(18, Math.max(0.4, wind * Math.log(1.1 / 0.01) / Math.log(10 / 0.01)));
// feel: -1 for people who feel cold easily, 1 for those who feel warm easily. It counts as 3 °C, which is a rule of this page.
export function need(temp, wind = 1.5, move = 'slow', feel = 0) { const [heat, walk] = MOVE[move]; return Math.max(0, (33 - temp - 3 * feel) / (0.155 * 0.75 * heat) - air(atBody(wind), walk)); }
export const total = list => list.reduce((sum, g) => sum + (g.clo ?? 0), 0);
// Up to 0.35 clo too little is only "slightly cool": that is about the distance between the two limits of ISO 11079.
export const verdict = (have, want) => { const d = have - want; return d < -0.35 ? 'cold' : d < -0.15 ? 'cool' : d <= 0.45 ? 'good' : 'warm'; };

export const WET = 0.1; // mm in an hour that count as rain
export const rainy = s => (s.rain ?? 0) >= WET || (s.chance ?? 0) >= 55;
export const snowy = s => rainy(s) && s.t <= 1;

// Wind chill of the National Weather Service (2001), for 10 °C and colder and wind above 4.8 km/h. From -28 °C uncovered skin can freeze in 30 minutes.
export function chill(t, wind) { const v = wind * 3.6; return t > 10 || v <= 4.8 ? t : 13.12 + 0.6215 * t - 11.37 * v ** 0.16 + 0.3965 * t * v ** 0.16; }

// Finds clothes for the weather. bag: the pieces that may be used, each { id, kind, slot, clo, up, fits, … }; cores: lists of pieces that
// can be worn as the lowest visible layer (shirt with trousers, or a sari). wish: { fits, cover, move, feel, inside }.
const fine = (g, wish) => !wish.fits || !g.fits?.length || g.fits.includes(wish.fits);
const thick = g => g.up ? { ...g, clo: g.up, thick: true } : g;
export function choose(bag, cores, sky, wish) {
  const want = need(sky.t, wish.inside ? 0 : sky.wind, wish.move, wish.feel), wet = !wish.inside && rainy(sky), windy = !wish.inside && sky.wind >= 8, hot = want < 0.35, of = slot => bag.filter(g => g.slot === slot && fine(g, wish));
  const long = c => !wish.cover || c.every(g => !g.bare), list = cores.filter(c => c.every(g => fine(g, wish)) && long(c)), base = (list.length ? list : cores.filter(long).length ? cores.filter(long) : cores).slice(0, 80); if (!base.length) return null;
  const under = of('under').slice(0, 1), hose = of('socks'), warmHose = hose.filter(g => g.warm), shoes = pickShoes(of('shoes'), sky, wish, want, wet), extra = pickExtra(of, sky, wish, want, wet, hot);
  const socks = shoes?.open ? [] : (want > 1.7 && warmHose.length ? warmHose : hose.filter(g => !g.warm).concat(hose)).slice(0, 1);
  const therm = [[]]; if (want > 1.5) { const up = of('thermtop').slice(0, 1), low = of('thermlegs').slice(0, 1); if (up.length) therm.push(up); if (low.length) therm.push(low); if (up.length && low.length) therm.push([...up, ...low]); }
  const mid = of('mid'), mids = [[], ...mid.map(g => [g])]; if (want > 1.9) for (const a of mid.filter(g => !g.dressy)) for (const b of mid) if (a !== b && (a.thin || b.over)) mids.push([a, b]);
  const outers = [[], ...(wish.inside ? [] : of('outer').map(g => [g]))]; let best = null;
  for (const [i, c] of base.entries()) for (const heavy of c.some(g => g.up) && want > 0.8 ? [false, true] : [false]) {
    const core = heavy ? c.map(thick) : c, whole = core.some(g => g.whole), fixed = [...(whole ? [] : under), ...socks, ...(shoes ? [shoes] : []), ...extra], ground = total(core) + total(fixed), legs = core.some(g => g.short), old = core.reduce((n, g) => n + (g.tired ?? 0), 0);
    for (const t of therm) { if (t.length && core.some(g => g.base)) continue; for (const m of mids) { if (m.some(g => core.some(x => x.no?.includes(g.kind)))) continue; for (const o of outers) {
      if (o.length && (core.some(x => x.no?.includes(o[0].kind)) || m.some(x => x.kind === o[0].kind))) continue;
      const have = ground + total(t) + total(m) + total(o), d = have - want; let cost = d < 0 ? -d * 1.6 : d;
      cost += 0.02 * (m.length + o.length) + 0.05 * t.length + i * 0.004 + old + [...m, ...o].reduce((n, g) => n + (g.tired ?? 0), 0);
      if (wet) cost += o[0]?.dry ? 0 : hot ? 0.05 : extra.some(g => g.kind === 'umbrella') ? 0.16 : 0.6; if (windy && sky.t < 18) cost += o[0]?.tight ? 0 : 0.35;
      if (o.length && !wet && !(windy && sky.t < 18) && want < 0.75) cost += 0.25; if (legs && sky.t < 18 && !wish.inside) cost += (18 - sky.t) * 0.05;
      // habits: no raincoat on a dry day, no winter jacket in autumn, no short sleeves under a coat, rather one warm layer than two
      if (o.length) { if (o[0].kind === 'raincoat' && !wet) cost += windy ? 0.05 : 0.3; const from = { parka: 9, down: 9, coat: 14 }[o[0].kind]; if (sky.t > from) cost += 0.04 * (sky.t - from); }
      if (m.length > 1) cost += 0.08; if (sky.t < 14 && !wish.inside && core.some(g => g.slot === 'top' && g.bare)) cost += 0.08;
      if (wish.fits === 'formal') cost += m.some(g => g.dressy) || core.some(g => g.festive) ? 0 : 0.3; else if (wish.fits === 'smart') cost -= m.some(g => g.dressy) ? 0.04 : 0;
      if (!best || cost < best.cost - 1e-9) best = { cost, list: [...fixed.filter(g => g.slot === 'under'), ...t, ...core, ...m, ...o, ...fixed.filter(g => g.slot !== 'under')], have, want };
    } } }
  }
  return { ...best, say: verdict(best.have, best.want) };
}
function pickShoes(all, sky, wish, want, wet) {
  const by = k => all.find(g => g.kind === k), dressy = ['formal', 'smart', 'work'].includes(wish.fits); if (wish.inside) return by('slippers') ?? all[0];
  if ((snowy(sky) || sky.t < 2 || (wet && want > 0.9)) && !(wish.fits === 'formal' && sky.t >= 2)) return by('boots') ?? by('formalshoes') ?? all[0];
  if (wish.fits === 'sport') return by('sneakers') ?? all[0]; if (dressy) return by('formalshoes') ?? all[0]; if (!wet && sky.t >= 26) return by('sandals') ?? by('sneakers') ?? all[0]; return by('sneakers') ?? by('formalshoes') ?? all[0];
}
function pickExtra(of, sky, wish, want, wet, hot) {
  const out = [], head = of('head'), add = (slot, kind) => { const g = of(slot).find(x => x.kind === kind); if (g && !out.includes(g)) out.push(g); return g; }, own = head.find(g => g.kind === wish.head); if (own) out.push(own); if (wish.inside) return out;
  if (!own) { if (sky.t < 4) add('head', 'beanie'); else if ((sky.uv ?? 0) >= 3 && !wet) add('head', wish.fits === 'sport' || wish.fits === 'student' ? 'cap' : 'sunhat') ?? add('head', 'cap'); }
  if (sky.t < 7 || (want > 1.6 && sky.wind >= 6)) add('neck', 'scarf'); if (sky.t < 4 || (sky.t < 8 && sky.wind >= 6)) add('hands', 'gloves'); if ((sky.uv ?? 0) >= 3 && !wet) add('extra', 'sunglasses');
  if (wet && sky.wind < 11 && wish.fits !== 'sport' && !snowy(sky)) add('extra', 'umbrella'); if (['student', 'college', 'travel'].includes(wish.fits)) add('extra', 'bag'); return out;
}

// The own wardrobe
const DAY = 864e5, ago = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const perWear = r => r.price > 0 && r.worn?.length ? r.price / r.worn.length : null;
export const lastWorn = r => r.worn?.length ? r.worn.reduce((a, b) => a > b ? a : b) : null;
export const idle = (r, today) => { const from = lastWorn(r) ?? r.bought ?? (r.made ? new Date(r.made).toISOString().slice(0, 10) : today); return Math.max(0, ago(from, today)); };
// How often it was worn since the last washing. "clean" is the day of washing; without it the wearings are counted in rounds of "wash".
export const since = r => r.clean ? (r.worn ?? []).filter(d => d > r.clean).length : r.wash ? (r.worn?.length ?? 0) % r.wash : r.worn?.length ?? 0;
export function wear(r, day) { const worn = r.worn ?? []; if (worn.includes(day)) return r; const next = { ...r, worn: [...worn, day].sort() }; if (r.wash && (r.clean ? since(next) >= r.wash : next.worn.length % r.wash === 0)) next.dirty = true; return next; }
export const unwear = (r, day) => ({ ...r, worn: (r.worn ?? []).filter(d => d !== day) });

// How many pieces are enough: days with this occasion between two washings, divided by the wearings of one piece, and one more to spare.
export const enough = (row, days, wash) => row.fix ?? Math.max(1, Math.ceil(Math.max(1, days * wash / 7) / row.per - 1e-9) + (row.spare ?? 1));
