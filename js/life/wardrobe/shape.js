// Shared shapes for clothes. The figure stands in a field of 300 × 590 with its middle at x = 150; every garment is drawn in the same
// field, so that it fits the figure and can also be shown alone. Only calculation, no page. Points are always written as "x,y".
const r = n => Math.round(n * 10) / 10, at = (x, y) => `${r(x)},${r(y)}`;
export const mirror = d => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => at(300 - x, +y));
export const pair = d => `${d} ${mirror(d)}`;
// A closed outline from its left half: from the middle above to the middle below
export function sym(d) {
  let now, back = []; for (const [, c, p] of d.matchAll(/([MLCQ])([^MLCQ]*)/g)) { const q = p.trim().split(/\s+/); if (c !== 'M') back.unshift(`${c}${[now, ...q.slice(0, -1)].reverse().map(mirror).join(' ')}`); now = q.at(-1); }
  return `${d} L${mirror(now)} ${back.join(' ')} Z`;
}
// A soft line through points [x, y]; begin: 'M' for a new line, 'L' to go on
export function flow(p, begin = 'M', soft = 0.17) {
  let d = `${begin}${at(...p[0])}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c; d += ` C${at(b[0] + (c[0] - a[0]) * soft, b[1] + (c[1] - a[1]) * soft)} ${at(c[0] - (e[0] - b[0]) * soft, c[1] - (e[1] - b[1]) * soft)} ${at(...c)}`; } return d;
}
const mix = (a, b, f) => a + (b - a) * f, walk = (t, y) => { for (let i = 1; i < t.length; i++) if (y <= t[i][0]) return t[i - 1].map((v, k) => mix(v, t[i][k], (y - t[i - 1][0]) / (t[i][0] - t[i - 1][0]))); return t.at(-1); };

// The body: half width of the trunk by height, the middle line and half width of the arm by length (0 shoulder, 1 wrist), the edges of the leg by height
const TRUNK = [[112, 50], [152, 41], [212, 38], [268, 47], [304, 48]], ARM = [[0, 105, 126, 16], [0.25, 95, 170, 12.5], [0.5, 85, 214, 10.5], [0.78, 75, 262, 9], [1, 68, 300, 7.5]], LEG = [[206, 38, 0], [268, 47, 0], [304, 47, 1], [360, 44, 3], [414, 39, 6], [450, 39, 6], [528, 29, 10]];
export const trunk = y => walk(TRUNK, y)[1];

// The trunk of a garment. neck: half width and depth of the opening; ease: how loose; hem: height of the lower edge, wide: half width there
export function body({ neck = 15, deep = 110, ease = 4, hem = 272, wide, waist = ease, shoulder = 51, dip = 4, sharp } = {}) {
  const top = `M150,${deep} C${150 - neck * 0.6},${deep} ${150 - neck},${mix(99, deep, 0.45)} ${150 - neck},99 L${150 - shoulder},111`, side = [[150 - shoulder, 111], [150 - trunk(152) - ease * 0.8, 152]];
  for (const y of [212, 268, 340, 420]) if (y < hem - 14) side.push([150 - (y > 268 && wide ? mix(trunk(268) + ease, wide, (y - 268) / (hem - 268)) : trunk(Math.min(y, 268)) + (y === 212 ? waist : ease)), y]);
  side.push([150 - (wide ?? trunk(Math.min(hem, 268)) + ease), hem]);
  return sym(`${top} ${flow(side, 'L', sharp ?? 0.15).replace(/^L[\d.,]+ /, '')} Q${r(150 - (wide ?? 48) * 0.5)},${hem + dip} 150,${hem + dip}`);
}
// The left sleeve: long 0 to 1, loose above and at the end
export function sleeve({ long = 1, loose = 3, end = loose, shoulder = 51, pit = 152 } = {}) {
  const out = [[150 - shoulder - 0.5, 111]], back = [], dir = f => { const a = walk(ARM, Math.max(0, f - 0.05)), b = walk(ARM, Math.min(1, f + 0.05)), l = Math.hypot(b[1] - a[1], b[2] - a[2]); return [(b[2] - a[2]) / l, -(b[1] - a[1]) / l]; };
  for (const f of [0.2, 0.42, 0.62, 0.82, 1].filter(f => f < long - 0.08).concat(long)) { const [, x, y, w] = walk(ARM, f), [nx, ny] = dir(f), e = w + mix(loose, end, f / long); out.push([x - nx * e, y - ny * e]); back.unshift([x + nx * e, y + ny * e]); }
  back.push([150 - trunk(pit) - 1, pit]); return `${flow(out)} ${flow(back, 'L')} L${at(150 - shoulder + 3, 112)} Z`;
}
// The line across a sleeve, for cuffs and hems
export function cuff(f, loose = 3, up = 0) { const [, x, y, w] = walk(ARM, f), a = walk(ARM, Math.max(0, f - 0.05)), b = walk(ARM, Math.min(1, f + 0.05)), l = Math.hypot(b[1] - a[1], b[2] - a[2]), nx = (b[2] - a[2]) / l, ny = -(b[1] - a[1]) / l, e = w + loose, dx = -ny * 0 + up * (a[1] - b[1]) / l, dy = up * (a[2] - b[2]) / l; return `M${at(x - nx * e + dx, y - ny * e + dy)} L${at(x + nx * e + dx, y + ny * e + dy)}`; }
// Trousers: one outline for both legs
export function legs({ hem = 526, ease = 3, end = ease, top = 206, knee = mix(ease, end, 0.5) } = {}) {
  const e = y => y < 414 ? mix(ease, knee, Math.max(0, (y - 268) / 146)) : mix(knee, end, (y - 414) / 114), ys = [212, 268, 340, 414, 470, 526].filter(y => y < hem - 10).concat(hem), left = y => 150 - walk(LEG, y)[1] - e(y), right = y => Math.min(149, 150 - walk(LEG, y)[2] + e(y) * 0.55);
  const out = [[150 - trunk(212) - 1.5, top], ...ys.map(y => [left(y), y])], inn = ys.filter(y => y > 304).reverse().map(y => [right(y), y]); return sym(`M150,${top} L${at(...out[0])} ${flow(out, 'L').replace(/^L[\d.,]+ /, '')} L${at(right(hem), hem + 1)} ${flow([[right(hem), hem], ...inn.slice(1), [150, 306]], 'L')}`);
}
export const legAt = y => { const [, a, b] = walk(LEG, y); return [150 - a, 150 - b]; };
// A skirt from the waist
export function skirt({ hem = 414, wide = 62, top = 206, hip = 5, dip = 5, soft = 0.15 } = {}) {
  const side = [[150 - trunk(212) - 1.5, top], [150 - trunk(268) - hip, 268]]; if (hem > 330) side.push([150 - mix(trunk(268) + hip, wide, 0.5), (268 + hem) / 2]); side.push([150 - wide, hem]);
  return sym(`M150,${top} L${at(...side[0])} ${flow(side, 'L', soft).replace(/^L[\d.,]+ /, '')} Q${r(150 - wide * 0.5)},${hem + dip} 150,${hem + dip}`);
}
// The corners of a drawing, for showing it alone
export function box(paths, more = 6) { let a = 1e3, b = 1e3, c = 0, d = 0; for (const p of paths) for (const [, x, y] of p.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) { a = Math.min(a, +x); b = Math.min(b, +y); c = Math.max(c, +x); d = Math.max(d, +y); } return [a - more, b - more, c - a + 2 * more, d - b + 2 * more].map(r); }
