// Sheets: an Excel-compatible spreadsheet that runs in the browser.
// Formulas are parsed by a small expression parser (never eval). Saves in this browser;
// imports CSV and .xlsx, exports CSV and .xlsx (opens in Excel, Google Sheets, LibreOffice).
import { makeZip, readZip, xmlEsc } from './zip.js';
import { saveBlob, downloadNote } from '../dl.js';

const COLS = 26, ROWS = 100, KEY = 'apnama-sheet';
const $ = id => document.getElementById(id);
const colName = c => String.fromCharCode(65 + c);
const ref = (r, c) => colName(c) + (r + 1);
const parseRef = s => { const m = /^\$?([A-Z])\$?(\d{1,3})$/.exec(s.toUpperCase()); return m ? [+m[2] - 1, m[1].charCodeAt(0) - 65] : null; };
const htmlEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Formula engine ----------
class FErr extends Error {}
const ERR = { div: '#DIV/0!', ref: '#REF!', name: '#NAME?', val: '#VALUE!', circ: '#CIRC!', parse: '#ERROR!' };

function tokenize(src) {
  const t = []; let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) { const m = /^\d*\.?\d+(?:[eE][+-]?\d+)?/.exec(src.slice(i)); if (!m) throw new FErr(ERR.parse); t.push({ k: 'num', v: +m[0] }); i += m[0].length; continue; }
    if (ch === '"') { let j = i + 1, s = ''; while (j < src.length && !(src[j] === '"' && src[j + 1] !== '"')) { if (src[j] === '"') j++; s += src[j++]; } if (j >= src.length) throw new FErr(ERR.parse); t.push({ k: 'str', v: s }); i = j + 1; continue; }
    const m = /^\$?[A-Za-z]\$?\d{1,3}(?::\$?[A-Za-z]\$?\d{1,3})?|^[A-Za-z_][A-Za-z0-9_.]*/.exec(src.slice(i));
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

function evaluate(src, get) {
  const t = tokenize(src); let i = 0;
  const peek = () => t[i], eat = v => { if (t[i] && t[i].v === v) { i++; return true; } return false; };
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
    if (x.k === 'ref') { const rc = parseRef(x.v); if (!rc || rc[0] >= ROWS) throw new FErr(ERR.ref); return get(rc[0], rc[1]); }
    if (x.k === 'range') {
      const [a, b] = x.v.split(':').map(parseRef); if (!a || !b) throw new FErr(ERR.ref);
      const out = []; for (let r = Math.min(a[0], b[0]); r <= Math.min(ROWS - 1, Math.max(a[0], b[0])); r++) for (let c = Math.min(a[1], b[1]); c <= Math.max(a[1], b[1]); c++) out.push(get(r, c));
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

// ---------- Model ----------
let cells = {}, bold = {}, name = 'My sheet';
function load() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { cells = d.cells || {}; bold = d.bold || {}; name = d.name || name; } } catch { /* fresh */ } }
let saveT; function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ cells, bold, name })); } catch { /* full */ } }, 300); }

function compute() {
  const val = {}, state = {};
  const get = (r, c) => {
    const k = ref(r, c); if (k in val) return val[k];
    if (state[k]) throw new FErr(ERR.circ);
    const raw = cells[k]; if (raw == null || raw === '') return '';
    if (raw[0] !== '=') { const n = Number(raw); return (val[k] = raw.trim() !== '' && Number.isFinite(n) ? n : raw); }
    state[k] = 1;
    try { val[k] = evaluate(raw.slice(1), get); } catch (e) { val[k] = { err: e instanceof FErr ? e.message : ERR.parse }; }
    state[k] = 0; if (val[k] && val[k].err) throw new FErr(val[k].err);
    return val[k];
  };
  for (const k of Object.keys(cells)) { const rc = parseRef(k); if (!rc) continue; try { get(rc[0], rc[1]); } catch (e) { if (!(k in val)) val[k] = { err: e.message }; } }
  return val;
}
const show = v => (v == null || v === '' ? '' : v.err ? v.err : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toPrecision(12))) : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));

// ---------- UI ----------
export function initSheet() {
  const grid = $('shGrid'); if (!grid) return;
  load();
  const fx = $('shFx'), cellLab = $('shCell'), msg = $('shMsg');
  let sel = [0, 0], values = {};
  $('shName').value = name;
  grid.innerHTML = `<thead><tr><th class="corner"></th>${Array.from({ length: COLS }, (_, c) => `<th scope="col">${colName(c)}</th>`).join('')}</tr></thead><tbody>${
    Array.from({ length: ROWS }, (_, r) => `<tr><th scope="row">${r + 1}</th>${Array.from({ length: COLS }, (_, c) => `<td data-k="${ref(r, c)}" tabindex="-1"></td>`).join('')}</tr>`).join('')}</tbody>`;
  const td = k => grid.querySelector(`td[data-k="${k}"]`);
  function paint() {
    values = compute();
    grid.querySelectorAll('td[data-k]').forEach(el => {
      const k = el.dataset.k, v = values[k]; el.textContent = show(v);
      el.classList.toggle('n', typeof v === 'number'); el.classList.toggle('e', !!(v && v.err)); el.classList.toggle('b', !!bold[k]);
    });
    const nums = []; // status bar: sum and average of the selected column's numbers
    for (let r = 0; r < ROWS; r++) { const v = values[ref(r, sel[1])]; if (typeof v === 'number') nums.push(v); }
    $('shStat').textContent = nums.length ? `Column ${colName(sel[1])}: count ${nums.length} · sum ${show(nums.reduce((a, b) => a + b, 0))} · average ${show(nums.reduce((a, b) => a + b, 0) / nums.length)}` : `Column ${colName(sel[1])}: no numbers`;
  }
  function select(r, c, focus = true) {
    sel = [Math.max(0, Math.min(ROWS - 1, r)), Math.max(0, Math.min(COLS - 1, c))];
    grid.querySelector('td.sel')?.classList.remove('sel');
    const k = ref(...sel), el = td(k); el.classList.add('sel'); if (focus) el.focus({ preventScroll: false });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    cellLab.textContent = k; fx.value = cells[k] ?? ''; $('shBold').setAttribute('aria-pressed', !!bold[k]);
    paint();
  }
  function commit(v) { const k = ref(...sel); if (v === '') delete cells[k]; else cells[k] = v.slice(0, 2000); save(); paint(); }
  grid.addEventListener('click', e => { const el = e.target.closest('td[data-k]'); if (el) { const rc = parseRef(el.dataset.k); select(rc[0], rc[1]); } });
  grid.addEventListener('dblclick', () => fx.focus());
  grid.addEventListener('keydown', e => {
    const [r, c] = sel, mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0], Tab: [0, e.shiftKey ? -1 : 1] }[e.key];
    if (mv) { e.preventDefault(); select(r + mv[0], c + mv[1]); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); commit(''); fx.value = ''; return; }
    if (e.key === 'F2') { e.preventDefault(); fx.focus(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); $('shBold').click(); return; }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); fx.value = e.key; fx.focus(); }
  });
  fx.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); commit(fx.value); select(sel[0] + (e.key === 'Enter' ? 1 : 0), sel[1] + (e.key === 'Tab' ? 1 : 0)); }
    else if (e.key === 'Escape') { fx.value = cells[ref(...sel)] ?? ''; select(...sel); }
  });
  fx.addEventListener('change', () => commit(fx.value));
  $('shName').addEventListener('input', e => { name = e.target.value.slice(0, 60) || 'My sheet'; save(); });
  $('shBold').addEventListener('click', () => { const k = ref(...sel); if (bold[k]) delete bold[k]; else bold[k] = 1; save(); select(...sel); });
  $('shNew').addEventListener('click', () => { if (!confirm('Clear the whole sheet? Export it first if you want to keep it.')) return; cells = {}; bold = {}; save(); select(0, 0); });
  $('shSample').addEventListener('click', () => {
    if (Object.keys(cells).length && !confirm('Replace your sheet with the example budget?')) return;
    cells = { A1: 'Monthly budget', A2: 'Item', B2: 'Planned', C2: 'Actual', D2: 'Difference', A3: 'Rent', B3: '8000', C3: '8000', A4: 'Food', B4: '4000', C4: '4650', A5: 'Travel', B5: '1500', C5: '1200', A6: 'Courses', B6: '1000', C6: '499', A7: 'Savings', B7: '3000', C7: '3000', A8: 'Total', B8: '=SUM(B3:B7)', C8: '=SUM(C3:C7)', D8: '=SUM(D3:D7)', A10: 'Status', B10: '=IF(C8<=B8,"Within budget","Over budget")' };
    for (let r = 3; r <= 7; r++) cells['D' + r] = `=B${r}-C${r}`;
    bold = { A1: 1, A2: 1, B2: 1, C2: 1, D2: 1, A8: 1, B8: 1, C8: 1, D8: 1 }; save(); select(7, 1);
  });
  const used = () => { let mr = -1, mc = -1; for (const k of Object.keys(cells)) { const rc = parseRef(k); if (rc && cells[k] !== '') { mr = Math.max(mr, rc[0]); mc = Math.max(mc, rc[1]); } } return [mr, mc]; };
  const fname = ext => (name.replace(/[^\w\- ]+/g, '').trim() || 'sheet') + ext;

  $('shCsv').addEventListener('click', () => {
    const [mr, mc] = used(); const rows = [];
    for (let r = 0; r <= mr; r++) { const row = []; for (let c = 0; c <= mc; c++) { const s = show(values[ref(r, c)]); row.push(/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s); } rows.push(row.join(',')); }
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv' }); downloadNote(msg, saveBlob(blob, fname('.csv')), fname('.csv'));
  });
  $('shXlsx').addEventListener('click', () => {
    const [mr, mc] = used(); let rowsXml = '';
    for (let r = 0; r <= mr; r++) {
      let cx = '';
      for (let c = 0; c <= mc; c++) {
        const k = ref(r, c), raw = cells[k]; if (raw == null || raw === '') continue;
        const v = values[k], s = bold[k] ? ' s="1"' : '';
        const f = raw[0] === '=' ? `<f>${xmlEsc(raw.slice(1))}</f>` : '';
        if (typeof v === 'number') cx += `<c r="${k}"${s}>${f}<v>${v}</v></c>`;
        else if (typeof v === 'boolean') cx += `<c r="${k}"${s} t="b">${f}<v>${v ? 1 : 0}</v></c>`;
        else if (f) cx += `<c r="${k}"${s} t="str">${f}<v>${xmlEsc(show(v))}</v></c>`;
        else cx += `<c r="${k}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(show(v))}</t></is></c>`;
      }
      if (cx) rowsXml += `<row r="${r + 1}">${cx}</row>`;
    }
    const sheetName = xmlEsc((name.replace(/[\\/?*[\]:]/g, '') || 'Sheet1').slice(0, 31));
    const blob = makeZip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>` },
    ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    downloadNote(msg, saveBlob(blob, fname('.xlsx')), fname('.xlsx'));
  });

  $('shImport').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const next = {}, nb = {};
      if (/\.xlsx$/i.test(f.name)) {
        const z = await readZip(f), P = new DOMParser();
        const strings = z.has('xl/sharedStrings.xml') ? [...P.parseFromString(await z.get('xl/sharedStrings.xml')(), 'application/xml').getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
        const sheetPath = [...z.keys()].filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
        if (!sheetPath) throw new Error('No worksheet found in this file.');
        const doc = P.parseFromString(await z.get(sheetPath)(), 'application/xml');
        for (const c of doc.getElementsByTagName('c')) {
          const k = c.getAttribute('r'), rc = k && parseRef(k); if (!rc || rc[0] >= ROWS) continue;
          const f2 = c.getElementsByTagName('f')[0], v = c.getElementsByTagName('v')[0], t = c.getAttribute('t');
          let raw;
          if (f2 && f2.textContent) raw = '=' + f2.textContent;
          else if (t === 's') raw = strings[+(v?.textContent)] ?? '';
          else if (t === 'inlineStr') raw = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
          else if (t === 'b') raw = v?.textContent === '1' ? 'TRUE' : 'FALSE';
          else raw = v?.textContent ?? '';
          if (raw !== '') next[k] = raw.slice(0, 2000);
        }
      } else {
        if (f.size > 5e6) throw new Error('CSV is larger than 5 MB.');
        const text = (await f.text()).replace(/^\uFEFF/, ''); const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
        let r = 0, c = 0, cur = '', q = false;
        const put = () => { if (cur !== '' && r < ROWS && c < COLS) next[ref(r, c)] = cur.slice(0, 2000); cur = ''; };
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
          else if (ch === '"') q = true; else if (ch === sep) { put(); c++; } else if (ch === '\n') { put(); r++; c = 0; } else if (ch !== '\r') cur += ch;
        }
        put();
      }
      if (Object.keys(cells).length && !confirm(`Replace your current sheet with "${f.name}"?`)) return;
      cells = next; bold = nb; name = f.name.replace(/\.\w+$/, '').slice(0, 60); $('shName').value = name; save(); select(0, 0);
      msg.textContent = `Opened ${f.name}: ${Object.keys(next).length} cells. Only the first ${COLS} columns and ${ROWS} rows of the first sheet are loaded; formatting other than values and formulas is not kept.`;
    } catch (err) { msg.textContent = 'Could not open that file: ' + err.message; }
  });
  select(0, 0, false);
}

export const _test = { evaluate, tokenize };
