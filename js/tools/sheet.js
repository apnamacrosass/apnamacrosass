// Sheets: an Excel-compatible spreadsheet that runs in the browser.
// A file (workbook) holds several sheets; formulas can read other sheets (=Budget!B8).
// Formulas are parsed by a small expression parser (never eval). Files are saved in this browser;
// imports CSV and .xlsx (all sheets), exports CSV (current sheet) and .xlsx (all sheets).
import { makeZip, readZip, xmlEsc } from './zip.js';
import { saveBlob, downloadNote } from '../dl.js';
import { fileStore, fileBar } from './files.js';

const COLS = 26, ROWS = 100, MAXSHEETS = 20, KEY = 'apnama-books', OLDKEY = 'apnama-sheet';
const $ = id => document.getElementById(id);
const colName = c => String.fromCharCode(65 + c);
const ref = (r, c) => colName(c) + (r + 1);
const parseRef = s => { const m = /^\$?([A-Z])\$?(\d{1,3})$/.exec(String(s).toUpperCase()); return m && +m[2] >= 1 ? [+m[2] - 1, m[1].charCodeAt(0) - 65] : null; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Sheet names follow Excel's rules so exported files open cleanly.
const BADNAME = /[\\/?*[\]:]/;
const quoteSheet = n => (/^[A-Za-z_][A-Za-z0-9_.]*$/.test(n) && !/^[A-Za-z]{1,3}\d+$/.test(n) ? n : `'${n.replace(/'/g, "''")}'`);
const unquote = s => (s[0] === "'" ? s.slice(1, -1).replace(/''/g, "'") : s);

// ---------- Formula engine ----------
class FErr extends Error {}
const ERR = { div: '#DIV/0!', ref: '#REF!', name: '#NAME?', val: '#VALUE!', circ: '#CIRC!', parse: '#ERROR!' };
const SHEETREF = /^(?:'((?:[^']|'')+)'|([A-Za-z_][A-Za-z0-9_.]*))!(\$?[A-Za-z]\$?\d{1,3}(?::\$?[A-Za-z]\$?\d{1,3})?)/;

function tokenize(src) {
  const t = []; let i = 0;
  while (i < src.length) {
    const ch = src[i], rest = src.slice(i);
    if (/\s/.test(ch)) { i++; continue; }
    if (rest.toUpperCase().startsWith('#REF!')) { t.push({ k: 'err' }); i += 5; continue; }
    if (/[0-9.]/.test(ch)) { const m = /^\d*\.?\d+(?:[eE][+-]?\d+)?/.exec(rest); if (!m) throw new FErr(ERR.parse); t.push({ k: 'num', v: +m[0] }); i += m[0].length; continue; }
    if (ch === '"') { let j = i + 1, s = ''; while (j < src.length && !(src[j] === '"' && src[j + 1] !== '"')) { if (src[j] === '"') j++; s += src[j++]; } if (j >= src.length) throw new FErr(ERR.parse); t.push({ k: 'str', v: s }); i = j + 1; continue; }
    const sm = SHEETREF.exec(rest);
    if (sm) { const v = sm[3].toUpperCase().replace(/\$/g, ''); t.push({ k: v.includes(':') ? 'range' : 'ref', v, sh: sm[1] != null ? sm[1].replace(/''/g, "'") : sm[2] }); i += sm[0].length; continue; }
    const m = /^\$?[A-Za-z]\$?\d{1,3}(?::\$?[A-Za-z]\$?\d{1,3})?|^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest);
    if (m) { const w = m[0]; i += w.length; if (/^\$?[A-Za-z]\$?\d/.test(w)) t.push({ k: w.includes(':') ? 'range' : 'ref', v: w.toUpperCase().replace(/\$/g, '') }); else t.push({ k: 'id', v: w.toUpperCase() }); continue; }
    const two = src.slice(i, i + 2);
    if (['<=', '>=', '<>'].includes(two)) { t.push({ k: 'op', v: two }); i += 2; continue; }
    if ('+-*/^(),:<>=&%'.includes(ch)) { t.push({ k: 'op', v: ch }); i++; continue; }
    throw new FErr(ERR.parse);
  }
  return t;
}

const FN = {
  SUM: a => flat(a).filter(isNum).reduce((x, y) => x + y, 0),
  AVERAGE: a => { const n = flat(a).filter(isNum); if (!n.length) throw new FErr(ERR.div); return n.reduce((x, y) => x + y, 0) / n.length; },
  MIN: a => { const n = flat(a).filter(isNum); return n.length ? Math.min(...n) : 0; },
  MAX: a => { const n = flat(a).filter(isNum); return n.length ? Math.max(...n) : 0; },
  COUNT: a => flat(a).filter(isNum).length,
  COUNTA: a => flat(a).filter(v => v !== '' && v != null).length,
  ROUND: a => { const p = 10 ** num(a[1] ?? 0); return Math.round(num(a[0]) * p) / p; },
  ABS: a => Math.abs(num(a[0])), SQRT: a => { const v = num(a[0]); if (v < 0) throw new FErr(ERR.val); return Math.sqrt(v); },
  POWER: a => num(a[0]) ** num(a[1]), MOD: a => { const d = num(a[1]); if (!d) throw new FErr(ERR.div); return num(a[0]) - d * Math.floor(num(a[0]) / d); },
  INT: a => Math.floor(num(a[0])), PI: () => Math.PI,
  IF: a => (truthy(a[0]) ? a[1] : a[2] ?? false),
  AND: a => flat(a).every(truthy), OR: a => flat(a).some(truthy), NOT: a => !truthy(a[0]),
  CONCAT: a => flat(a).map(str).join(''), LEN: a => str(a[0]).length, UPPER: a => str(a[0]).toUpperCase(), LOWER: a => str(a[0]).toLowerCase(),
  TODAY: () => new Date().toISOString().slice(0, 10),
};
FN.AVG = FN.AVERAGE; FN.CONCATENATE = FN.CONCAT;
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const flat = a => a.flat(Infinity);
const num = v => { if (Array.isArray(v)) v = v[0]; if (v === '' || v == null) return 0; if (typeof v === 'boolean') return +v; const n = typeof v === 'number' ? v : Number(v); if (!Number.isFinite(n)) throw new FErr(ERR.val); return n; };
const str = v => (v == null ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));
const truthy = v => (typeof v === 'string' ? v !== '' && v.toUpperCase() !== 'FALSE' : !!v);

// get(row, col, sheetName|undefined) returns a cell value; sheetName undefined means this sheet.
function evaluate(src, get) {
  const t = tokenize(src); let i = 0;
  const peek = () => t[i], eat = v => { if (t[i] && t[i].k === 'op' && t[i].v === v) { i++; return true; } return false; };
  const need = v => { if (!eat(v)) throw new FErr(ERR.parse); };
  function cmp() {
    let a = concat();
    for (;;) { const o = peek(); if (o && o.k === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(o.v)) { i++; const b = concat();
      const x = typeof a === 'number' && typeof b === 'number' ? [a, b] : [str(a).toUpperCase(), str(b).toUpperCase()];
      a = { '=': x[0] === x[1], '<>': x[0] !== x[1], '<': x[0] < x[1], '>': x[0] > x[1], '<=': x[0] <= x[1], '>=': x[0] >= x[1] }[o.v]; } else return a; }
  }
  function concat() { let a = add(); while (eat('&')) a = str(a) + str(add()); return a; }
  function add() { let a = mul(); for (;;) { if (eat('+')) a = num(a) + num(mul()); else if (eat('-')) a = num(a) - num(mul()); else return a; } }
  function mul() { let a = pow(); for (;;) { if (eat('*')) a = num(a) * num(pow()); else if (eat('/')) { const b = num(pow()); if (b === 0) throw new FErr(ERR.div); a = num(a) / b; } else return a; } }
  function pow() { let a = unary(); while (eat('^')) a = num(a) ** num(unary()); return a; }
  function unary() { if (eat('-')) return -num(unary()); if (eat('+')) return num(unary()); let v = atom(); if (eat('%')) v = num(v) / 100; return v; }
  function atom() {
    const x = t[i++]; if (!x) throw new FErr(ERR.parse);
    if (x.k === 'num' || x.k === 'str') return x.v;
    if (x.k === 'err') throw new FErr(ERR.ref);
    if (x.k === 'ref') { const rc = parseRef(x.v); if (!rc || rc[0] >= ROWS) throw new FErr(ERR.ref); return get(rc[0], rc[1], x.sh); }
    if (x.k === 'range') {
      const [a, b] = x.v.split(':').map(parseRef); if (!a || !b) throw new FErr(ERR.ref);
      const out = []; for (let r = Math.min(a[0], b[0]); r <= Math.min(ROWS - 1, Math.max(a[0], b[0])); r++) for (let c = Math.min(a[1], b[1]); c <= Math.max(a[1], b[1]); c++) out.push(get(r, c, x.sh));
      return out;
    }
    if (x.k === 'id') {
      if (x.v === 'TRUE') return true; if (x.v === 'FALSE') return false;
      const f = FN[x.v]; if (!f) throw new FErr(ERR.name);
      need('('); const args = [];
      if (!eat(')')) { do args.push(cmp()); while (eat(',')); need(')'); }
      return f(args);
    }
    if (x.v === '(') { const v = cmp(); need(')'); return v; }
    throw new FErr(ERR.parse);
  }
  const v = cmp(); if (i < t.length) throw new FErr(ERR.parse);
  return Array.isArray(v) ? v[0] : v;
}

// Rewrites every cell reference in a formula (outside "strings").
// fn({ sh, r1, c1, r2, c2 }) returns the new reference, or null for one that no longer exists (#REF!).
const REF_RE = /(?<![A-Za-z0-9_.$'#])(?:('(?:[^']|'')+'|[A-Za-z_][A-Za-z0-9_.]*)!)?(\$?)([A-Za-z])(\$?)(\d{1,3})(?::(\$?)([A-Za-z])(\$?)(\d{1,3}))?(?![A-Za-z0-9_(!])/g;
function rewriteRefs(src, fn) {
  return src.split(/("(?:[^"]|"")*")/).map((part, n) => (n % 2 ? part : part.replace(REF_RE, (m, sh, d1, c1, d2, r1, d3, c2, d4, r2) => {
    const t = { sh: sh ? unquote(sh) : undefined, c1: c1.toUpperCase().charCodeAt(0) - 65, r1: +r1 - 1 };
    if (c2) { t.c2 = c2.toUpperCase().charCodeAt(0) - 65; t.r2 = +r2 - 1; }
    const o = fn(t); if (!o) return '#REF!';
    const pre = o.sh ? quoteSheet(o.sh) + '!' : '';
    return pre + d1 + colName(o.c1) + d2 + (o.r1 + 1) + (c2 ? ':' + d3 + colName(o.c2) + d4 + (o.r2 + 1) : '');
  }))).join('');
}

// ---------- Workbook model ----------
const blankSheet = name => ({ name, cells: {}, bold: {} });
const blankBook = (name = 'Untitled sheet') => ({ name, sheets: [blankSheet('Sheet1')], active: 0 });
let book = blankBook();
const S = () => book.sheets[book.active];
const sheetIndex = name => book.sheets.findIndex(s => s.name.toUpperCase() === String(name).toUpperCase());

// Values of every sheet: vals[sheetIndex][A1] = number | string | boolean | {err}
function compute() {
  const val = book.sheets.map(() => ({})), state = book.sheets.map(() => ({}));
  const cell = (si, r, c) => {
    const k = ref(r, c), V = val[si]; if (k in V) { if (V[k] && V[k].err) throw new FErr(V[k].err); return V[k]; }
    if (state[si][k]) throw new FErr(ERR.circ);
    const raw = book.sheets[si].cells[k]; if (raw == null || raw === '') return '';
    if (raw[0] !== '=') { const n = Number(raw); return (V[k] = raw.trim() !== '' && Number.isFinite(n) ? n : raw); }
    state[si][k] = 1;
    try { V[k] = evaluate(raw.slice(1), (r2, c2, sh) => { const j = sh == null ? si : sheetIndex(sh); if (j < 0) throw new FErr(ERR.ref); return cell(j, r2, c2); }); }
    catch (e) { V[k] = { err: e instanceof FErr ? e.message : ERR.parse }; }
    state[si][k] = 0; if (V[k] && V[k].err) throw new FErr(V[k].err);
    return V[k];
  };
  book.sheets.forEach((s, si) => { for (const k of Object.keys(s.cells)) { const rc = parseRef(k); if (!rc) continue; try { cell(si, rc[0], rc[1]); } catch (e) { if (!(k in val[si])) val[si][k] = { err: e.message }; } } });
  return val;
}
const show = v => (v == null || v === '' ? '' : v.err ? v.err : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toPrecision(12))) : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));

// Insert (del=false) or delete (del=true) row/column k of sheet si, moving cells and fixing formulas
// in every sheet that point at it. axis 0 = rows, 1 = columns.
function shiftSheet(si, axis, k, del) {
  const sh = book.sheets[si], max = axis ? COLS : ROWS;
  const mv = x => (del ? (x === k ? null : x > k ? x - 1 : x) : x >= k ? x + 1 : x);
  for (const part of ['cells', 'bold']) {
    const out = {};
    for (const [a, v] of Object.entries(sh[part])) { const rc = parseRef(a); if (!rc) continue; const n = mv(rc[axis]); if (n == null || n >= max) continue; rc[axis] = n; out[ref(...rc)] = v; }
    sh[part] = out;
  }
  const one = x => { const n = mv(x); return n == null || n >= max ? null : n; };
  const span = (a, b) => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    if (del) { if (lo === k && hi === k) return null; return [lo > k ? lo - 1 : lo, hi >= k ? hi - 1 : hi]; }
    return [lo >= k ? lo + 1 : lo, Math.min(max - 1, hi >= k ? hi + 1 : hi)];
  };
  book.sheets.forEach((s, j) => {
    for (const [a, v] of Object.entries(s.cells)) {
      if (v[0] !== '=') continue;
      s.cells[a] = '=' + rewriteRefs(v.slice(1), t => {
        if ((t.sh == null ? j : sheetIndex(t.sh)) !== si) return t;
        const R = axis ? 'c' : 'r';
        if (t[R + '2'] == null) { const n = one(t[R + '1']); if (n == null) return null; t[R + '1'] = n; return t; }
        const sp = span(t[R + '1'], t[R + '2']); if (!sp) return null; [t[R + '1'], t[R + '2']] = sp; return t;
      });
    }
  });
}

// ---------- .xlsx ----------
function toXlsx(vals) {
  const sheetXml = (s, V) => {
    let mr = -1, mc = -1; for (const k of Object.keys(s.cells)) { const rc = parseRef(k); if (rc && s.cells[k] !== '') { mr = Math.max(mr, rc[0]); mc = Math.max(mc, rc[1]); } }
    let rows = '';
    for (let r = 0; r <= mr; r++) {
      let cx = '';
      for (let c = 0; c <= mc; c++) {
        const k = ref(r, c), raw = s.cells[k]; if (raw == null || raw === '') continue;
        const v = V[k], st = s.bold[k] ? ' s="1"' : '';
        const f = raw[0] === '=' ? `<f>${xmlEsc(raw.slice(1))}</f>` : '';
        if (typeof v === 'number') cx += `<c r="${k}"${st}>${f}<v>${v}</v></c>`;
        else if (typeof v === 'boolean') cx += `<c r="${k}"${st} t="b">${f}<v>${v ? 1 : 0}</v></c>`;
        else if (v && v.err) cx += `<c r="${k}"${st} t="e">${f}<v>${xmlEsc(v.err === ERR.circ || v.err === ERR.parse ? '#VALUE!' : v.err)}</v></c>`;
        else if (f) cx += `<c r="${k}"${st} t="str">${f}<v>${xmlEsc(show(v))}</v></c>`;
        else cx += `<c r="${k}"${st} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(show(v))}</t></is></c>`;
      }
      if (cx) rows += `<row r="${r + 1}">${cx}</row>`;
    }
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`;
  };
  const n = book.sheets.length, H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return makeZip([
    { name: '[Content_Types].xml', data: `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${book.sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
    { name: '_rels/.rels', data: `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><bookViews><workbookView activeTab="${book.active}"/></bookViews><sheets>${book.sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${book.sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `${H}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    ...book.sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s, vals[i]) })),
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

async function fromXlsx(file) {
  const z = await readZip(file), P = new DOMParser();
  const xml = async p => P.parseFromString(await z.get(p)(), 'application/xml');
  const strings = z.has('xl/sharedStrings.xml') ? [...(await xml('xl/sharedStrings.xml')).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  // Sheet names and order come from workbook.xml; fall back to the worksheet files in name order.
  let list = [];
  if (z.has('xl/workbook.xml') && z.has('xl/_rels/workbook.xml.rels')) {
    const rels = {}; for (const r of (await xml('xl/_rels/workbook.xml.rels')).getElementsByTagName('Relationship')) rels[r.getAttribute('Id')] = r.getAttribute('Target');
    for (const s of (await xml('xl/workbook.xml')).getElementsByTagName('sheet')) {
      const id = s.getAttribute('r:id') || [...s.attributes].find(a => a.localName === 'id')?.value; let tgt = rels[id]; if (!tgt) continue;
      tgt = tgt.startsWith('/') ? tgt.slice(1) : 'xl/' + tgt.replace(/^\.\//, '');
      if (z.has(tgt)) list.push([s.getAttribute('name') || `Sheet${list.length + 1}`, tgt]);
    }
  }
  if (!list.length) list = [...z.keys()].filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/))).map((p, i) => [`Sheet${i + 1}`, p]);
  if (!list.length) throw new Error('No worksheet found in this file.');
  const sheets = [], seen = new Set();
  for (const [nm, path] of list.slice(0, MAXSHEETS)) {
    let name = nm.replace(BADNAME, '').slice(0, 31) || `Sheet${sheets.length + 1}`;
    while (seen.has(name.toUpperCase())) name = (name.slice(0, 28) + ' ' + (sheets.length + 1));
    seen.add(name.toUpperCase());
    const sh = blankSheet(name);
    for (const c of (await xml(path)).getElementsByTagName('c')) {
      const k = c.getAttribute('r'), rc = k && parseRef(k); if (!rc || rc[0] >= ROWS) continue;
      const f2 = c.getElementsByTagName('f')[0], v = c.getElementsByTagName('v')[0], t = c.getAttribute('t');
      let raw;
      if (f2 && f2.textContent) raw = '=' + f2.textContent;
      else if (t === 's') raw = strings[+(v?.textContent)] ?? '';
      else if (t === 'inlineStr') raw = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
      else if (t === 'b') raw = v?.textContent === '1' ? 'TRUE' : 'FALSE';
      else raw = v?.textContent ?? '';
      if (raw !== '') sh.cells[ref(...rc)] = raw.slice(0, 2000);
    }
    sheets.push(sh);
  }
  return { sheets, skipped: Math.max(0, list.length - MAXSHEETS) };
}

function fromCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const first = text.split('\n')[0], sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const cells = {}; let r = 0, c = 0, cur = '', q = false;
  const put = () => { if (cur !== '' && r < ROWS && c < COLS) cells[ref(r, c)] = cur.slice(0, 2000); cur = ''; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { put(); c++; } else if (ch === '\n') { put(); r++; c = 0; } else if (ch !== '\r') cur += ch;
  }
  put(); return cells;
}

function exampleBook() {
  const cells = { A1: 'Monthly budget', A2: 'Item', B2: 'Planned', C2: 'Actual', D2: 'Difference', A3: 'Rent', B3: '8000', C3: '8000', A4: 'Food', B4: '4000', C4: '4650', A5: 'Travel', B5: '1500', C5: '1200', A6: 'Courses', B6: '1000', C6: '499', A7: 'Savings', B7: '3000', C7: '3000', A8: 'Total', B8: '=SUM(B3:B7)', C8: '=SUM(C3:C7)', D8: '=SUM(D3:D7)', A10: 'Status', B10: '=IF(C8<=B8,"Within budget","Over budget")' };
  for (let r = 3; r <= 7; r++) cells['D' + r] = `=B${r}-C${r}`;
  return {
    name: 'Example budget', active: 0, sheets: [
      { name: 'Budget', cells, bold: { A1: 1, A2: 1, B2: 1, C2: 1, D2: 1, A8: 1, B8: 1, C8: 1, D8: 1 } },
      { name: 'Summary', cells: { A1: 'Summary (reads the Budget sheet)', A2: 'Planned total', B2: '=Budget!B8', A3: 'Spent', B3: '=Budget!C8', A4: 'Left over', B4: '=B2-B3', A5: 'Left over %', B5: '=ROUND(B4/B2*100,1)' }, bold: { A1: 1 } },
    ],
  };
}

// ---------- UI ----------
export function initSheet() {
  const grid = $('shGrid'); if (!grid) return;
  const fx = $('shFx'), cellLab = $('shCell'), msg = $('shMsg'), tabs = $('shTabs');
  let sel = [0, 0], vals = [{}];
  const st = fileStore(KEY, () => {
    try { const d = JSON.parse(localStorage.getItem(OLDKEY) || 'null'); if (d && d.cells && Object.keys(d.cells).length) return { name: d.name || 'My sheet', sheets: [{ name: 'Sheet1', cells: d.cells, bold: d.bold || {} }], active: 0 }; } catch { /* none */ }
    return null;
  });
  const bar = fileBar('sh', st, {
    what: 'file',
    blank: () => blankBook(`Sheet file ${st.files.length + 1}`),
    sync: () => {}, // edits go straight into the current file object
    load: f => { book = f; if (!book.sheets?.length) book.sheets = [blankSheet('Sheet1')]; book.active = Math.min(book.active || 0, book.sheets.length - 1); $('shName').value = book.name || ''; renderTabs(); select(0, 0, false); },
  });

  grid.innerHTML = `<thead><tr><th class="corner"></th>${Array.from({ length: COLS }, (_, c) => `<th scope="col">${colName(c)}</th>`).join('')}</tr></thead><tbody>${
    Array.from({ length: ROWS }, (_, r) => `<tr><th scope="row">${r + 1}</th>${Array.from({ length: COLS }, (_, c) => `<td data-k="${ref(r, c)}" tabindex="-1"></td>`).join('')}</tr>`).join('')}</tbody>`;
  const td = k => grid.querySelector(`td[data-k="${k}"]`);
  const changed = () => bar.changed();

  function paint() {
    vals = compute(); const V = vals[book.active], s = S();
    grid.querySelectorAll('td[data-k]').forEach(el => {
      const k = el.dataset.k, v = V[k]; el.textContent = show(v);
      el.classList.toggle('n', typeof v === 'number'); el.classList.toggle('e', !!(v && v.err)); el.classList.toggle('b', !!s.bold[k]);
    });
    const nums = []; // status bar: sum and average of the selected column's numbers
    for (let r = 0; r < ROWS; r++) { const v = V[ref(r, sel[1])]; if (typeof v === 'number') nums.push(v); }
    $('shStat').textContent = `${s.name} · ` + (nums.length ? `Column ${colName(sel[1])}: count ${nums.length} · sum ${show(nums.reduce((a, b) => a + b, 0))} · average ${show(nums.reduce((a, b) => a + b, 0) / nums.length)}` : `Column ${colName(sel[1])}: no numbers`);
  }
  function select(r, c, focus = true) {
    sel = [Math.max(0, Math.min(ROWS - 1, r)), Math.max(0, Math.min(COLS - 1, c))];
    grid.querySelector('td.sel')?.classList.remove('sel');
    const k = ref(...sel), el = td(k); el.classList.add('sel'); if (focus) el.focus({ preventScroll: false });
    if (focus) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    cellLab.textContent = k; fx.value = S().cells[k] ?? ''; $('shBold').setAttribute('aria-pressed', !!S().bold[k]);
    paint();
  }
  // editK: the cell whose text is being typed in the formula bar, so a late "change" event
  // (fired when focus leaves the bar after Enter) can never write into the next cell.
  let editK = null;
  function commit(v, k = ref(...sel)) { editK = null; if (v === '') { delete S().cells[k]; delete S().bold[k]; } else S().cells[k] = v.slice(0, 2000); changed(); paint(); }

  // Sheet tabs
  function renderTabs() {
    tabs.innerHTML = book.sheets.map((s, i) => `<button type="button" role="tab" data-i="${i}" aria-selected="${i === book.active}" title="Double-click to rename">${esc(s.name)}</button>`).join('');
    $('shDelSheet').disabled = book.sheets.length < 2;
    $('shAddSheet').disabled = book.sheets.length >= MAXSHEETS;
  }
  function goSheet(i) { book.active = i; renderTabs(); select(0, 0, false); changed(); }
  function askName(cur) {
    const n = prompt('Sheet name (up to 31 characters, not \\ / ? * [ ] :)', cur); if (n == null) return null;
    const v = n.trim().slice(0, 31);
    if (!v) { msg.textContent = 'A sheet needs a name.'; return null; }
    if (BADNAME.test(v) || v.startsWith("'") || v.endsWith("'")) { msg.textContent = 'Sheet names cannot use \\ / ? * [ ] : or start or end with an apostrophe.'; return null; }
    if (book.sheets.some(s => s.name.toUpperCase() === v.toUpperCase() && s.name !== cur)) { msg.textContent = `There is already a sheet called “${v}”.`; return null; }
    return v;
  }
  function renameSheet(i) {
    const old = book.sheets[i].name, v = askName(old); if (!v || v === old) return;
    for (const s of book.sheets) for (const [a, f] of Object.entries(s.cells)) if (f[0] === '=') s.cells[a] = '=' + rewriteRefs(f.slice(1), t => { if (t.sh && t.sh.toUpperCase() === old.toUpperCase()) t.sh = v; return t; });
    book.sheets[i].name = v; renderTabs(); paint(); changed(); msg.textContent = `Renamed to “${v}”. Formulas that pointed at “${old}” were updated.`;
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) goSheet(+b.dataset.i); });
  tabs.addEventListener('dblclick', e => { const b = e.target.closest('[data-i]'); if (b) renameSheet(+b.dataset.i); });
  tabs.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); goSheet((book.active + d + book.sheets.length) % book.sheets.length); tabs.querySelector('[aria-selected=true]').focus(); } });
  $('shAddSheet').addEventListener('click', () => {
    if (book.sheets.length >= MAXSHEETS) return;
    let n = book.sheets.length + 1; while (sheetIndex('Sheet' + n) >= 0) n++;
    book.sheets.push(blankSheet('Sheet' + n)); goSheet(book.sheets.length - 1); msg.textContent = `Added “Sheet${n}”. Read it from another sheet with =Sheet${n}!A1.`;
  });
  $('shRenSheet').addEventListener('click', () => renameSheet(book.active));
  $('shDelSheet').addEventListener('click', () => {
    if (book.sheets.length < 2) return;
    const s = S(); if (Object.keys(s.cells).length && !confirm(`Delete the sheet “${s.name}” and everything on it? Formulas on other sheets that use it will show #REF!.`)) return;
    book.sheets.splice(book.active, 1); goSheet(Math.max(0, book.active - 1)); msg.textContent = `Deleted the sheet “${s.name}”.`;
  });

  // Rows and columns
  const lastUsed = axis => Object.keys(S().cells).some(k => { const rc = parseRef(k); return rc && rc[axis] === (axis ? COLS : ROWS) - 1; });
  function rowcol(axis, del) {
    const k = sel[axis], label = axis ? `column ${colName(k)}` : `row ${k + 1}`;
    if (!del && lastUsed(axis) && !confirm(`The last ${axis ? 'column (Z)' : 'row (100)'} has data, and inserting will push it off the sheet. Continue?`)) return;
    if (del && Object.keys(S().cells).some(a => parseRef(a)?.[axis] === k) && !confirm(`Delete ${label} and its contents?`)) return;
    shiftSheet(book.active, axis, k, del); changed(); select(...sel);
    msg.textContent = del ? `Deleted ${label}. Formulas that used it show #REF!.` : `Inserted a new ${axis ? 'column' : 'row'} at ${label}.`;
  }
  $('shInsRow').addEventListener('click', () => rowcol(0, false));
  $('shDelRow').addEventListener('click', () => rowcol(0, true));
  $('shInsCol').addEventListener('click', () => rowcol(1, false));
  $('shDelCol').addEventListener('click', () => rowcol(1, true));
  $('shClear').addEventListener('click', () => { commit(''); fx.value = ''; select(...sel); });

  grid.addEventListener('click', e => { const el = e.target.closest('td[data-k]'); if (el) { const rc = parseRef(el.dataset.k); select(rc[0], rc[1]); } });
  grid.addEventListener('dblclick', () => fx.focus());
  grid.addEventListener('keydown', e => {
    const [r, c] = sel, mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0], Tab: [0, e.shiftKey ? -1 : 1] }[e.key];
    if (mv) { e.preventDefault(); select(r + mv[0], c + mv[1]); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); commit(''); fx.value = ''; return; }
    if (e.key === 'F2') { e.preventDefault(); fx.focus(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); $('shBold').click(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); $('shSave').click(); return; }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); editK = ref(...sel); fx.value = e.key; fx.focus(); }
  });
  fx.addEventListener('input', () => { editK = ref(...sel); });
  fx.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); commit(fx.value); select(sel[0] + (e.key === 'Enter' ? 1 : 0), sel[1] + (e.key === 'Tab' ? 1 : 0)); }
    else if (e.key === 'Escape') { editK = null; fx.value = S().cells[ref(...sel)] ?? ''; select(...sel); }
  });
  fx.addEventListener('change', () => { if (editK && editK === ref(...sel)) commit(fx.value, editK); });
  $('shName').addEventListener('input', e => { book.name = e.target.value.slice(0, 60) || 'Untitled sheet'; bar.rename(); changed(); });
  $('shBold').addEventListener('click', () => { const k = ref(...sel), b = S().bold; if (b[k]) delete b[k]; else b[k] = 1; changed(); select(...sel); });
  $('shSample').addEventListener('click', () => { bar.add(exampleBook()); select(7, 1, false); msg.textContent = 'Opened the example as a new file with two sheets, Budget and Summary. The Summary sheet reads numbers from Budget.'; });

  const fname = ext => (book.name.replace(/[^\w\- ]+/g, '').trim() || 'sheet') + ext;
  $('shCsv').addEventListener('click', () => {
    const s = S(), V = vals[book.active]; let mr = -1, mc = -1;
    for (const k of Object.keys(s.cells)) { const rc = parseRef(k); if (rc) { mr = Math.max(mr, rc[0]); mc = Math.max(mc, rc[1]); } }
    const rows = [];
    for (let r = 0; r <= mr; r++) { const row = []; for (let c = 0; c <= mc; c++) { const t = show(V[ref(r, c)]); row.push(/[",\n\r;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t); } rows.push(row.join(',')); }
    const name = (book.name.replace(/[^\w\- ]+/g, '').trim() || 'sheet') + (book.sheets.length > 1 ? ' - ' + s.name.replace(/[^\w\- ]+/g, '') : '') + '.csv';
    downloadNote(msg, saveBlob(new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv' }), name), name + (book.sheets.length > 1 ? ' (CSV holds only this sheet; use .xlsx for all sheets)' : ''));
  });
  $('shXlsx').addEventListener('click', () => { const blob = toXlsx(compute()); downloadNote(msg, saveBlob(blob, fname('.xlsx')), fname('.xlsx')); });

  $('shImport').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      let sheets, skipped = 0;
      if (/\.xlsx$/i.test(f.name)) ({ sheets, skipped } = await fromXlsx(f));
      else { if (f.size > 5e6) throw new Error('CSV is larger than 5 MB.'); sheets = [{ name: 'Sheet1', cells: fromCsv(await f.text()), bold: {} }]; }
      bar.add({ name: f.name.replace(/\.\w+$/, '').slice(0, 60), sheets, active: 0 });
      const n = sheets.reduce((a, s) => a + Object.keys(s.cells).length, 0);
      msg.textContent = `Opened ${f.name} as a new file: ${sheets.length} sheet${sheets.length > 1 ? 's' : ''}, ${n} cells.${skipped ? ` ${skipped} more sheets were left out (limit ${MAXSHEETS}).` : ''} Up to ${COLS} columns and ${ROWS} rows per sheet are loaded; formatting other than values and formulas is not kept.`;
    } catch (err) { msg.textContent = 'Could not open that file: ' + err.message; }
  });
  bar.start();
}

export const _test = { evaluate, tokenize, rewriteRefs };
