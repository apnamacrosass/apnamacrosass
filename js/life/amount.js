// Numbers as people write them: "1,299.50", "1.299,50", "1 299,50", "1,29,900" and "1299,5". When two different marks stand in a
// number, the last one is the decimal mark. A single mark with three digits behind it is read as the visitor's country writes it.
export function amount(v, group = ',') {
  if (typeof v === 'number') return v; const s = String(v ?? '').replace(/[\s'\u2019]/g, ''); if (!/^-?\d[\d.,]*$/.test(s)) return v;
  const marks = s.match(/[.,]/g) ?? [], last = marks.at(-1), two = new Set(marks).size > 1, tail = last ? s.length - 1 - s.lastIndexOf(last) : 0;
  if (two && marks.filter(m => m === last).length > 1) return v; const decimal = last && (two || marks.length === 1 && (!(tail === 3 && last === group) || /^-?0[.,]/.test(s)));   // 0.750 is never seven hundred and fifty
  const n = Number(decimal ? s.slice(0, s.lastIndexOf(last)).replace(/[.,]/g, '') + '.' + s.slice(s.lastIndexOf(last) + 1) : s.replace(/[.,]/g, '')); return Number.isFinite(n) ? n : v;
}
