// Docs: a Word-compatible document editor. Saves in this browser; opens .docx, .txt and .html;
// exports .docx (Word, Google Docs, LibreOffice), .html, .txt, or PDF through Print.
// Everything loaded or pasted goes through a whitelist sanitizer, so no script or styling from a
// file can run in the page.
import { makeZip, readZip, xmlEsc } from './zip.js';
import { saveBlob, downloadNote } from '../dl.js';
import { fileStore, fileBar } from './files.js';

const KEY = 'apnama-docs', OLDKEY = 'apnama-doc';
const STARTER = '<h1>Untitled document</h1><p>Start writing here. Select text and use the toolbar for bold, headings and lists.</p>';
const $ = id => document.getElementById(id);
const ALLOWED = new Set(['P', 'H1', 'H2', 'H3', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'BR', 'DIV', 'BLOCKQUOTE']);

// Keep only safe tags, no attributes at all.
function sanitize(html) {
  const src = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
  const out = document.createElement('div');
  (function walk(from, to) {
    for (const n of from.childNodes) {
      if (n.nodeType === 3) to.append(n.textContent);
      else if (n.nodeType === 1) {
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|NOSCRIPT|SVG|MATH|HEAD|TITLE|META|LINK)$/.test(n.tagName)) continue;
        if (ALLOWED.has(n.tagName)) { const el = document.createElement(n.tagName === 'DIV' ? 'p' : n.tagName.toLowerCase()); walk(n, el); to.append(el); }
        else walk(n, to);
      }
    }
  })(src, out);
  return out.innerHTML;
}

// DOM -> WordprocessingML paragraphs
function toDocx(root) {
  const paras = [];
  const runs = (node, fmt = {}) => {
    let x = '';
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { if (n.textContent) x += `<w:r>${fmt.b || fmt.i || fmt.u ? `<w:rPr>${fmt.b ? '<w:b/>' : ''}${fmt.i ? '<w:i/>' : ''}${fmt.u ? '<w:u w:val="single"/>' : ''}</w:rPr>` : ''}<w:t xml:space="preserve">${xmlEsc(n.textContent)}</w:t></w:r>`; }
      else if (n.nodeType === 1) {
        if (n.tagName === 'BR') x += '<w:r><w:br/></w:r>';
        else x += runs(n, { b: fmt.b || /^(B|STRONG)$/.test(n.tagName), i: fmt.i || /^(I|EM)$/.test(n.tagName), u: fmt.u || n.tagName === 'U' });
      }
    }
    return x;
  };
  const para = (node, pPr = '') => paras.push(`<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runs(node)}</w:p>`);
  for (const n of root.childNodes) {
    if (n.nodeType === 3) { if (n.textContent.trim()) paras.push(`<w:p><w:r><w:t xml:space="preserve">${xmlEsc(n.textContent)}</w:t></w:r></w:p>`); continue; }
    if (n.nodeType !== 1) continue;
    const t = n.tagName;
    if (/^H[1-3]$/.test(t)) para(n, `<w:pStyle w:val="Heading${t[1]}"/>`);
    else if (t === 'UL' || t === 'OL') [...n.children].forEach(li => para(li, `<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${t === 'UL' ? 1 : 2}"/></w:numPr>`));
    else if (t === 'BLOCKQUOTE') para(n, '<w:pStyle w:val="Quote"/>');
    else para(n);
  }
  return paras.join('') || '<w:p/>';
}
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${[[1, 40], [2, 32], [3, 28]].map(([n, sz]) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:color w:val="1F3A8A"/><w:sz w:val="${sz}"/></w:rPr></w:style>`).join('')}<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720"/></w:pPr><w:rPr><w:i/></w:rPr></w:style></w:styles>`;
const NUMBERING = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`;

// WordprocessingML -> safe HTML
async function fromDocx(file) {
  const z = await readZip(file); if (!z.has('word/document.xml')) throw new Error('This is not a Word document.');
  const doc = new DOMParser().parseFromString(await z.get('word/document.xml')(), 'application/xml');
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let html = '', list = null;
  for (const p of doc.getElementsByTagNameNS(W, 'p')) {
    const style = p.getElementsByTagNameNS(W, 'pStyle')[0]?.getAttributeNS(W, 'val') || p.getElementsByTagNameNS(W, 'pStyle')[0]?.getAttribute('w:val') || '';
    const isList = p.getElementsByTagNameNS(W, 'numPr').length > 0;
    let inner = '';
    for (const r of p.getElementsByTagNameNS(W, 'r')) {
      const pr = r.getElementsByTagNameNS(W, 'rPr')[0];
      let t = ''; for (const n of r.childNodes) { if (n.localName === 't') t += esc(n.textContent); else if (n.localName === 'br') t += '<br>'; else if (n.localName === 'tab') t += ' '; }
      if (!t) continue;
      const on = tag => pr && pr.getElementsByTagNameNS(W, tag)[0] && !/^(0|false)$/.test(pr.getElementsByTagNameNS(W, tag)[0].getAttributeNS(W, 'val') || '');
      if (on('u')) t = `<u>${t}</u>`; if (on('i')) t = `<i>${t}</i>`; if (on('b')) t = `<b>${t}</b>`;
      inner += t;
    }
    if (isList) { if (!list) { list = 'ul'; html += '<ul>'; } html += `<li>${inner}</li>`; continue; }
    if (list) { html += `</${list}>`; list = null; }
    const h = /^(Heading|heading)\s?([1-3])$/.exec(style) || /^Title$/.exec(style) && [0, 0, '1'];
    html += h ? `<h${h[2]}>${inner}</h${h[2]}>` : `<p>${inner || '<br>'}</p>`;
    if (html.length > 3e6) throw new Error('Document is too long.');
  }
  if (list) html += `</${list}>`;
  return html;
}

export function initDoc() {
  const ed = $('docEd'); if (!ed) return;
  const msg = $('docMsg');
  const st = fileStore(KEY, () => {
    try { const d = JSON.parse(localStorage.getItem(OLDKEY) || 'null'); if (d && d.html) return { name: d.name || 'My document', html: d.html }; } catch { /* none */ }
    return null;
  });
  const bar = fileBar('doc', st, {
    what: 'document',
    blank: () => ({ name: `Document ${st.files.length + 1}`, html: STARTER }),
    sync: () => { const f = st.current(); if (f) { f.html = ed.innerHTML; f.name = $('docName').value.slice(0, 60) || 'Untitled document'; } },
    load: f => { ed.innerHTML = sanitize(f.html || '') || STARTER; $('docName').value = f.name || 'Untitled document'; count(); },
  });
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* old browser */ }
  const save = () => { bar.changed(); count(); };
  function count() { const text = ed.innerText.trim(); $('docCount').textContent = `${text ? text.split(/\s+/).length : 0} words · ${text.length} characters · about ${Math.max(1, Math.round((text ? text.split(/\s+/).length : 0) / 200))} min read`; }
  ed.addEventListener('input', save); $('docName').addEventListener('input', () => { bar.changed(); const f = st.current(); if (f) f.name = $('docName').value.slice(0, 60); bar.rename(); });
  ed.addEventListener('paste', e => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html'), text = e.clipboardData.getData('text/plain');
    document.execCommand('insertHTML', false, html ? sanitize(html) : text.split(/\n{2,}/).map(p => `<p>${p.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\n/g, '<br>')}</p>`).join(''));
  });
  document.querySelectorAll('[data-dcmd]').forEach(b => b.addEventListener('click', () => {
    const [cmd, arg] = b.dataset.dcmd.split(':'); ed.focus();
    document.execCommand(cmd, false, arg ? `<${arg}>` : null); save();
  }));
  ed.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); $('docSave').click(); } });
  const fname = ext => ($('docName').value.replace(/[^\w\- ]+/g, '').trim() || 'document') + ext;
  const clean = () => { const d = document.createElement('div'); d.innerHTML = sanitize(ed.innerHTML); return d; };

  $('docDocx').addEventListener('click', () => {
    const body = toDocx(clean());
    const blob = makeZip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>' },
      { name: 'word/document.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>` },
      { name: 'word/styles.xml', data: STYLES },
      { name: 'word/numbering.xml', data: NUMBERING },
    ], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    downloadNote(msg, saveBlob(blob, fname('.docx')), fname('.docx'));
  });
  $('docHtml').addEventListener('click', () => {
    const blob = new Blob([`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${xmlEsc($('docName').value)}</title><style>body{font:17px/1.6 Georgia,serif;max-width:760px;margin:40px auto;padding:0 18px;color:#111}</style></head><body>${clean().innerHTML}</body></html>`], { type: 'text/html' });
    downloadNote(msg, saveBlob(blob, fname('.html')), fname('.html'));
  });
  $('docTxt').addEventListener('click', () => { const blob = new Blob([ed.innerText], { type: 'text/plain' }); downloadNote(msg, saveBlob(blob, fname('.txt')), fname('.txt')); });
  $('docPrint').addEventListener('click', () => {
    const w = window.open('', '_blank'); if (!w) { msg.textContent = 'Allow pop-ups for this site to print, or export as .docx.'; return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${xmlEsc($('docName').value)}</title><style>body{font:16px/1.6 Georgia,serif;margin:30px;color:#000}</style></head><body>${clean().innerHTML}</body></html>`);
    w.document.close(); w.focus(); w.print();
  });
  $('docImport').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      let html;
      if (/\.docx$/i.test(f.name)) html = await fromDocx(f);
      else { if (f.size > 5e6) throw new Error('File is larger than 5 MB.'); const text = await f.text(); html = /\.html?$/i.test(f.name) ? text : text.split(/\r?\n\r?\n/).map(p => `<p>${p.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\r?\n/g, '<br>')}</p>`).join(''); }
      bar.add({ name: f.name.replace(/\.\w+$/, '').slice(0, 60), html: sanitize(html) });
      msg.textContent = `Opened ${f.name} as a new document; your other documents are unchanged. Text, headings, bold, italic, underline and lists are kept; images, tables and page layout are not.`;
    } catch (err) { msg.textContent = 'Could not open that file: ' + err.message; }
  });
  bar.start();
}

export const _test = { sanitize, toDocx };
