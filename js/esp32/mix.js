// Red, green and blue light together: the colour for the picture and its name. Values from 0 to 1.
export const mix = (r, g, b) => { const m = Math.max(r, g, b, 1e-6); return `#${[r, g, b].map(v => Math.round(255 * (0.12 + 0.88 * (v / m) ** 0.72)).toString(16).padStart(2, '0')).join('')}`; };
export function hue(r, g, b) { const m = Math.max(r, g, b), n = Math.min(r, g, b), d = m - n; if (d < 0.02) return null; return (m === r ? ((g - b) / d + 6) % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
const NAMES = [[12, 'red'], [40, 'orange'], [70, 'yellow'], [160, 'green'], [200, 'light blue'], [250, 'blue'], [290, 'violet'], [345, 'pink'], [361, 'red']];
export const colourName = (r, g, b) => { const h = hue(r, g, b); return h === null ? (r > 0.02 ? 'white' : 'off') : NAMES.find(([to]) => h < to)[1]; };
