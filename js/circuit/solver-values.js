// Values as people write them on paper and on parts: colour rings, "4.7k", "4.70 mA".
const COLOURS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
// The four rings of a resistor: two digits, number of zeros, tolerance 5%. 4700 → yellow, violet, red, gold
export function resistorBands(ohm) {
  if (!(ohm >= 0.005)) return ['black', 'black', 'black', 'gold'];
  let zeros = Math.max(-2, Math.floor(Math.log10(ohm) + 1e-9) - 1), two = Math.round(ohm / 10 ** zeros);
  if (two > 99) { two = 10; zeros++; }
  if (zeros > 9) { two = 99; zeros = 9; }
  return [COLOURS[Math.floor(two / 10)], COLOURS[two % 10], zeros === -2 ? 'silver' : zeros === -1 ? 'gold' : COLOURS[zeros], 'gold'];
}

const POWER = { p: -12, n: -9, u: -6, µ: -6, μ: -6, m: -3, k: 3, K: 3, M: 6, G: 9 }, UNIT = '(?:[Oo][Hh][Mm][Ss]?|[ΩΩRFHVAW]|[Hh][Zz])?';
const PLAIN = new RegExp(`^([+-]?(?:\\d+\\.?\\d*|\\.\\d+))(?:[eE]([+-]?\\d{1,3}))?([pnuµμmkKMG]?)${UNIT}$`), INSIDE = new RegExp(`^([+-]?\\d+)([pnuµμmkKMGR])(\\d+)${UNIT}$`);
// '4.7k' → 4700, '4k7' → 4700, '100 nF' → 1e-7, '20 mA' → 0.02, '1,5k' → 1500, '10,000' → 10000. Anything else → NaN
export function parseValue(text) {
  let s = String(text ?? '').replace(/\s+/g, '').replace(/meg/i, 'M');
  s = /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?/.test(s) ? s.replaceAll(',', '') : s.replace(',', '.');
  const a = s.match(INSIDE), b = a ? null : s.match(PLAIN);
  // One decimal text for the machine, so that 100n is exactly the number 1e-7
  return a ? Number(`${a[1]}.${a[3]}e${POWER[a[2]] ?? 0}`) : b ? Number(`${b[1]}e${Number(b[2] ?? 0) + (POWER[b[3]] ?? 0)}`) : NaN;
}

const NAMES = ['p', 'n', 'µ', 'm', '', 'k', 'M', 'G'];
// 0.0047, 'A' → '4.70 mA'. Three digits that count; volts, amperes and watts under a billionth are shown as 0.
export function showValue(x, unit = '') {
  const y = Math.abs(x); if (!Number.isFinite(x)) return unit ? `? ${unit}` : '?';
  if (y < 1e-12 || (y < 1e-9 && (unit === 'V' || unit === 'A' || unit === 'W'))) return `0 ${unit}`.trim();
  let k = Math.min(7, Math.max(0, Math.floor(Math.log10(y) / 3 + 1e-9) + 4)), z = y / 10 ** (3 * k - 12);
  if (Number(z.toPrecision(3)) >= 1000 && k < 7) { k++; z /= 1000; }
  return `${x < 0 ? '-' : ''}${z >= 999.5 ? Math.round(z) : z.toPrecision(3)} ${NAMES[k]}${unit}`.trim();
}
