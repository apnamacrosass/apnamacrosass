// How the Arduino core writes numbers: the same steps, so that the last digit is the same too.
export function decimal(v, digits, single) {
  if (Number.isNaN(v)) return 'nan'; if (!Number.isFinite(v)) return 'inf'; if (Math.abs(v) > 4294967040) return 'ovf';
  const f = single ? Math.fround : x => x; let s = ''; if (v < 0) { s = '-'; v = -v; }
  let half = 0.5; for (let i = 0; i < digits; i++) half = f(half / 10); v = f(v + half);
  const whole = Math.floor(v); let rest = f(v - whole); s += whole; if (digits > 0) s += '.';
  while (digits-- > 0) { rest = f(rest * 10); const d = Math.trunc(rest); s += d; rest = f(rest - d); } return s;
}
// String(value, digits) and dtostrf(): rounded to the last place; the Uno knows only 8 valid digits
export const fixed = (v, digits, avr) => (avr && v ? Number(v.toPrecision(8)) : v).toFixed(Math.min(60, Math.max(0, digits)));
// base 2 to 36; negative numbers in other bases than 10 show their 32 bits
export function integer(v, base) {
  if (base === 10 || base === undefined || base < 2 || base > 36) return String(v); if (v < 0) v = typeof v === 'bigint' ? BigInt.asUintN(64, v) : v >>> 0; return v.toString(base).toUpperCase();
}
const cut = (v, bits) => typeof v === 'bigint' ? BigInt.asUintN(bits, v) : bits === 64 ? BigInt.asUintN(64, BigInt(Math.trunc(v))) : bits === 32 ? v >>> 0 : v & ((1 << bits) - 1);
// C rounds an exact half to the even digit (2.5 → 2), JavaScript always up
function round(v, p, write) {
  const more = Math.min(100, p + 40), [long, e] = v[write](more).split('e'), at = long.length - more + p, head = long.slice(0, at);
  return /^50*$/.test(long.slice(at)) && '02468'.includes(head.replace('.', '').at(-1)) ? head.replace(/\.$/, '') + (e ? `e${e}` : '') : v[write](p);
}
const exponent = (v, p) => round(v, p, 'toExponential').replace(/e([+-])(\d)$/, 'e$10$2');
// printf: read(address) gives the text behind a char pointer
export function format(text, args, read, avr) {
  let i = 0;
  return text.replace(/%([-+ #0]*)(\*|\d+)?(?:\.(\*|\d+)?)?(hh|h|ll|l|z)?([diuoxXcsfFeEgGp%])/g, (all, flags, width, digits, size, kind) => {
    if (kind === '%') return '%'; const dot = /\.\D/.test(all) || digits !== undefined; let w = width === '*' ? Number(args[i++] ?? 0) : Number(width ?? 0), p = digits === '*' ? Number(args[i++] ?? 0) : digits === undefined ? (dot ? 0 : -1) : Number(digits); if (w < 0) { flags += '-'; w = -w; }
    let v = args[i++] ?? 0, s, sign = ''; const more = flags.includes('#'), bits = size === 'll' ? 64 : size === 'l' ? 32 : size === 'h' ? 16 : size === 'hh' ? 8 : avr ? 16 : 32;
    if (kind === 'c') s = String.fromCharCode(Number(v) & 255); else if (kind === 's') { s = v ? read(Number(v)) : '(null)'; if (p >= 0) s = s.slice(0, p); }
    else if ('di'.includes(kind)) { v = typeof v === 'bigint' ? BigInt.asIntN(bits, v) : bits === 64 ? BigInt(Math.trunc(v)) : bits === 32 ? v | 0 : v << (32 - bits) >> (32 - bits); if (v < 0) { sign = '-'; v = -v; } s = String(v); }
    else if ('uoxXp'.includes(kind)) { v = cut(v, kind === 'p' ? 32 : bits); s = v.toString(kind === 'o' ? 8 : kind === 'u' ? 10 : 16); if (kind === 'X') s = s.toUpperCase(); if ((more && 'xX'.includes(kind) && v) || kind === 'p') sign = kind === 'X' ? '0X' : '0x'; }
    else { if (avr) return '?'.padStart(w); v = Number(v); if (v < 0 || Object.is(v, -0)) { sign = '-'; v = -v; } if (p < 0) p = 6; const low = kind.toLowerCase(); s = !Number.isFinite(v) ? Number.isNaN(v) ? 'nan' : 'inf' : low === 'f' ? round(v, Math.min(100, p), 'toFixed') : low === 'e' ? exponent(v, p) : general(v, p || 1, more); if (more && Number.isFinite(v) && !s.includes('.')) s = s.replace(/(?=e|$)/, '.'); if (kind !== low) s = s.toUpperCase(); }
    if (!sign && 'difFeEgG'.includes(kind)) sign = flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '';
    if ('diuoxX'.includes(kind) && p >= 0) s = p || s !== '0' ? s.padStart(p, '0') : ''; if (more && kind === 'o' && s[0] !== '0') s = `0${s}`; const room = w - sign.length;
    return flags.includes('-') ? (sign + s).padEnd(w) : flags.includes('0') && kind !== 's' && kind !== 'c' && !('diuoxX'.includes(kind) && p >= 0) ? sign + s.padStart(room, '0') : (sign + s).padStart(w);
  });
}
function general(v, p, all) { if (!v) return all ? (0).toFixed(p - 1) : '0'; const x = Number(v.toExponential(p - 1).split('e')[1]); const s = x < -4 || x >= p ? exponent(v, p - 1) : round(v, p - 1 - x, 'toFixed'); return !all && s.includes('.') ? s.replace(/\.?0+(e|$)/, '$1') : s; }
