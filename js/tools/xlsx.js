// Excel files (.xlsx) and CSV: reading and writing, with formatting, column widths, frozen rows and dates.
import { makeZip, readZip, xmlEsc } from './zip.js';
import { COLS, ROWS, colName, ref, parseRef, show, literal, autoFormat, compile, moved } from './formula.js';

export const MAXSHEETS = 20;
export const BADNAME = /[\\/?*[\]:]/g;
export const blankSheet = name => ({ name, cells: {}, fmt: {}, w: {}, freeze: 0, charts: [] });
// Files saved by the older version kept only bold; bring them to today's shape.
export function upgrade(s, i = 0) {
  s.name ||= `Sheet${i + 1}`; s.cells ||= {}; s.fmt ||= {}; s.w ||= {}; s.freeze ||= 0; s.charts ||= [];
  if (s.bold) { for (const k in s.bold) s.fmt[k] = { ...s.fmt[k], b: 1 }; delete s.bold; }
  return s;
}
export function used(s) { let r = -1, c = -1; for (const part of [s.cells, s.fmt]) for (const k in part) { const p = parseRef(k); if (p && part[k] !== '') { r = Math.max(r, p[0]); c = Math.max(c, p[1]); } } return [r, c]; }

const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006';
const NEWER = /("(?:[^"]|"")*")|\b(XLOOKUP|IFS|SWITCH|CONCAT|TEXTJOIN|XOR|DAYS)\(/gi; // Excel stores these names with a prefix
const outF = f => f.replace(NEWER, (m, s, n) => (s ? s : `_xlfn.${n.toUpperCase()}(`)).replace(/\bAVG\(/gi, 'AVERAGE(');
const parses = f => { try { compile(f); return true; } catch { return false; } };
const argb = h => 'FF' + h.slice(1).toUpperCase();

export function toXlsx(sheets, vals, active = 0) {
  const fonts = ['<font><sz val="11"/><name val="Calibri"/></font>'], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], fmts = [], xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'], seen = new Map();
  const add = (l, x) => { const i = l.indexOf(x); return i < 0 ? l.push(x) - 1 : i; };
  const style = (f, auto) => {
    const n = f?.n || auto || ''; if (!f && !n) return 0; const key = JSON.stringify([f, n]); if (seen.has(key)) return seen.get(key); f ||= {};
    const font = add(fonts, `<font>${f.b ? '<b/>' : ''}${f.i ? '<i/>' : ''}${f.s ? '<strike/>' : ''}${f.u ? '<u/>' : ''}<sz val="${f.z || 11}"/>${f.c ? `<color rgb="${argb(f.c)}"/>` : ''}<name val="Calibri"/></font>`);
    const fill = f.g ? add(fills, `<fill><patternFill patternType="solid"><fgColor rgb="${argb(f.g)}"/><bgColor indexed="64"/></patternFill></fill>`) : 0, num = n && n !== 'General' ? 164 + add(fmts, n) : 0;
    const x = `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${f.o ? 1 : 0}" xfId="0"${num ? ' applyNumberFormat="1"' : ''} applyFont="1"${fill ? ' applyFill="1"' : ''}${f.o ? ' applyBorder="1"' : ''}${f.a ? ` applyAlignment="1"><alignment horizontal="${{ l: 'left', c: 'center', r: 'right' }[f.a]}"/></xf>` : '/>'}`;
    const id = add(xfs, x); seen.set(key, id); return id;
  };
  const sheetXml = (s, V, i) => {
    const [mr, mc] = used(s); let rows = '';
    for (let r = 0; r <= mr; r++) {
      let cx = '';
      for (let c = 0; c <= mc; c++) {
        const k = ref(r, c), raw = s.cells[k], st = style(s.fmt[k], autoFormat(raw)), at = `r="${k}"${st ? ` s="${st}"` : ''}`;
        if (raw == null || raw === '') { if (st) cx += `<c ${at}/>`; continue; }
        let v = V[k], f = raw[0] === '=' ? raw.slice(1) : ''; if (f && !parses(f)) { f = ''; v = raw; }
        const fx = f ? `<f>${xmlEsc(outF(f))}</f>` : '';
        if (typeof v === 'number') cx += `<c ${at}>${fx}<v>${v}</v></c>`;
        else if (typeof v === 'boolean') cx += `<c ${at} t="b">${fx}<v>${v ? 1 : 0}</v></c>`;
        else if (v?.err) cx += `<c ${at} t="e">${fx}<v>${/CIRC|ERROR/.test(v.err) ? '#VALUE!' : xmlEsc(v.err)}</v></c>`;
        else if (fx) cx += `<c ${at} t="str">${fx}<v>${xmlEsc(show(v))}</v></c>`;
        else cx += `<c ${at} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(show(v))}</t></is></c>`;
      }
      if (cx) rows += `<row r="${r + 1}">${cx}</row>`;
    }
    const cols = Object.keys(s.w).map(Number).filter(c => c < COLS).sort((a, b) => a - b).map(c => `<col min="${c + 1}" max="${c + 1}" width="${(s.w[c] / 7.4).toFixed(2)}" customWidth="1"/>`).join('');
    const pane = s.freeze ? `<pane ySplit="${s.freeze}" topLeftCell="A${s.freeze + 1}" activePane="bottomLeft" state="frozen"/>` : '';
    return `${H}<worksheet xmlns="${M}"><sheetViews><sheetView${i === active ? ' tabSelected="1"' : ''} workbookViewId="0">${pane}</sheetView></sheetViews>${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${rows}</sheetData></worksheet>`;
  };
  const body = sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s, vals[i], i) })), side = n => `<${n} style="thin"><color rgb="FF9CA3AF"/></${n}>`, CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return makeZip([
    { name: '[Content_Types].xml', data: `${H}<Types xmlns="${PK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${CT}.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/></Types>` },
    { name: '_rels/.rels', data: `${H}<Relationships xmlns="${PK}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `${H}<workbook xmlns="${M}" xmlns:r="${R}"><bookViews><workbookView activeTab="${active}"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `${H}<Relationships xmlns="${PK}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `${H}<styleSheet xmlns="${M}">${fmts.length ? `<numFmts count="${fmts.length}">${fmts.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xmlEsc(f)}"/>`).join('')}</numFmts>` : ''}<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${['left', 'right', 'top', 'bottom'].map(side).join('')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    ...body,
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

const BUILTIN = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 14: 'dd-mm-yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm', 21: 'h:mm:ss', 22: 'dd-mm-yyyy h:mm', 37: '#,##0;(#,##0)', 38: '#,##0;(#,##0)', 39: '#,##0.00;(#,##0.00)', 40: '#,##0.00;(#,##0.00)', 49: '@' };
const THEME = ['#ffffff', '#000000', '#e7e6e6', '#44546a', '#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];
const tint = (h, t) => (t ? '#' + [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16); return Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t).toString(16).padStart(2, '0'); }).join('') : h);
const kids = (n, name) => [...(n?.children ?? [])].filter(x => x.localName === name), kid = (n, name) => kids(n, name)[0], all = (d, n) => [...d.getElementsByTagNameNS('*', n)];
const on = n => n && !/^(0|false|none)$/.test(n.getAttribute('val') ?? '');
const colour = n => { if (!n) return ''; const rgb = n.getAttribute('rgb'); if (/^[0-9a-f]{8}$/i.test(rgb ?? '')) return '#' + rgb.slice(2).toLowerCase(); const t = THEME[+(n.getAttribute('theme') ?? -1)]; return t ? tint(t, +(n.getAttribute('tint') ?? 0)) : ''; };

export async function fromXlsx(file) {
  const z = await readZip(file), P = new DOMParser(), xml = async p => P.parseFromString(await z.get(p)(), 'application/xml');
  const text = n => all(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const strings = z.has('xl/sharedStrings.xml') ? all(await xml('xl/sharedStrings.xml'), 'si').map(text) : [];
  let styles = [];
  if (z.has('xl/styles.xml')) {
    const d = (await xml('xl/styles.xml')).documentElement, codes = { ...BUILTIN }; for (const n of kids(kid(d, 'numFmts'), 'numFmt')) codes[n.getAttribute('numFmtId')] = n.getAttribute('formatCode');
    const fonts = kids(kid(d, 'fonts'), 'font').map(f => { const o = {}; if (on(kid(f, 'b'))) o.b = 1; if (on(kid(f, 'i'))) o.i = 1; if (on(kid(f, 'u'))) o.u = 1; if (on(kid(f, 'strike'))) o.s = 1; const c = colour(kid(f, 'color')); if (c && c !== '#000000') o.c = c; const z = +kid(f, 'sz')?.getAttribute('val'); if (z && z !== 11) o.z = Math.min(36, Math.max(8, Math.round(z))); return o; });
    const fills = kids(kid(d, 'fills'), 'fill').map(f => { const p = kid(f, 'patternFill'); return p?.getAttribute('patternType') === 'solid' ? colour(kid(p, 'fgColor')) : ''; }), borders = kids(kid(d, 'borders'), 'border').map(b => ['left', 'right', 'top', 'bottom'].filter(s => kid(b, s)?.getAttribute('style')).length > 1);
    styles = kids(kid(d, 'cellXfs'), 'xf').map(x => { const o = { ...fonts[+x.getAttribute('fontId')] }, g = fills[+x.getAttribute('fillId')], n = codes[x.getAttribute('numFmtId')], a = kid(x, 'alignment')?.getAttribute('horizontal')?.[0]; if (g) o.g = g; if (borders[+x.getAttribute('borderId')]) o.o = 1; if (n && n !== 'General') o.n = n.slice(0, 80); if (/[lcr]/.test(a ?? '')) o.a = a; return Object.keys(o).length ? o : null; });
  }
  // Sheet names and order come from workbook.xml; fall back to the worksheet files in name order.
  let list = [];
  if (z.has('xl/workbook.xml') && z.has('xl/_rels/workbook.xml.rels')) {
    const rels = {}; for (const r of all(await xml('xl/_rels/workbook.xml.rels'), 'Relationship')) rels[r.getAttribute('Id')] = r.getAttribute('Target');
    for (const s of all(await xml('xl/workbook.xml'), 'sheet')) { let t = rels[[...s.attributes].find(a => a.localName === 'id')?.value]; if (!t) continue; t = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''); if (z.has(t) && /worksheets/.test(t)) list.push([s.getAttribute('name') || `Sheet${list.length + 1}`, t]); }
  }
  if (!list.length) list = [...z.keys()].filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/)).map((p, i) => [`Sheet${i + 1}`, p]);
  if (!list.length) throw new Error('No worksheet found in this file.');
  const sheets = [], seen = new Set(); let cut = 0;
  for (const [nm, path] of list.slice(0, MAXSHEETS)) {
    let name = nm.replace(BADNAME, '').slice(0, 31) || `Sheet${sheets.length + 1}`; while (seen.has(name.toUpperCase())) name = `${name.slice(0, 27)} ${sheets.length + 1}`; seen.add(name.toUpperCase());
    const s = blankSheet(name), d = await xml(path), shared = {};
    for (const c of all(d, 'col')) { const w = +c.getAttribute('width'), a = +c.getAttribute('min') - 1, b = +c.getAttribute('max') - 1; if (w && c.getAttribute('customWidth') !== '0') for (let i = a; i <= Math.min(b, COLS - 1); i++) s.w[i] = Math.round(Math.min(500, Math.max(30, w * 7.4))); }
    const pane = all(d, 'pane')[0]; if (/frozen/.test(pane?.getAttribute('state') ?? '')) s.freeze = Math.min(10, +pane.getAttribute('ySplit') || 0);
    for (const c of all(d, 'c')) {
      const p = parseRef(c.getAttribute('r') ?? ''); if (!p) { cut++; continue; }
      const k = ref(...p), st = styles[+c.getAttribute('s')]; if (st) s.fmt[k] = { ...st };
      const f = kid(c, 'f'), v = kid(c, 'v')?.textContent ?? '', t = c.getAttribute('t'); let raw = '';
      if (f && (f.textContent || shared[f.getAttribute('si')])) { const si = f.getAttribute('si'); if (f.textContent) { raw = '=' + f.textContent.replace(/_xlfn\.(_xlws\.)?/g, ''); if (f.getAttribute('t') === 'shared') shared[si] = [raw, p]; } else raw = moved(shared[si][0], p[0] - shared[si][1][0], p[1] - shared[si][1][1]); }
      else if (t === 's' || t === 'inlineStr' || t === 'str') { raw = t === 's' ? strings[+v] ?? '' : t === 'str' ? v : text(c); if (raw && (raw[0] === '=' || raw[0] === "'" || typeof literal(raw) !== 'string')) raw = "'" + raw; }
      else if (t === 'b') raw = v === '1' ? 'TRUE' : 'FALSE'; else raw = v;
      if (raw !== '') s.cells[k] = raw.slice(0, 4000);
    }
    sheets.push(s);
  }
  return { sheets, skipped: Math.max(0, list.length - MAXSHEETS), cut };
}

export function fromCsv(text) {
  text = text.replace(/^\uFEFF/, ''); const first = text.split('\n')[0], sep = ['\t', ';', ','].map(x => [first.split(x).length, x]).sort((a, b) => b[0] - a[0])[0][1];
  const cells = {}; let r = 0, c = 0, cur = '', q = false, cut = 0; const put = () => { if (cur !== '') { if (r < ROWS && c < COLS) cells[ref(r, c)] = (cur[0] === '=' ? "'" : '') + cur.slice(0, 4000); else cut++; } cur = ''; };
  for (let i = 0; i < text.length; i++) { const ch = text[i]; if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"' && cur === '') q = true; else if (ch === sep) { put(); c++; } else if (ch === '\n') { put(); r++; c = 0; } else if (ch !== '\r') cur += ch; }
  put(); return { cells, cut };
}
export function toCsv(s, V, text) { const [mr, mc] = used(s), rows = []; for (let r = 0; r <= mr; r++) { const row = []; for (let c = 0; c <= mc; c++) { const t = text(ref(r, c), V); row.push(/[",\n\r;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t); } rows.push(row.join(',')); } return '\uFEFF' + rows.join('\r\n'); }
export { colName };
