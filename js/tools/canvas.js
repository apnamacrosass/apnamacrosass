// Design canvas: a small editor for posts, thumbnails and posters. Items are drawn on a <canvas>
// at the real export size; the design (photos included, when they fit) is saved in localStorage.
const KEY = 'apnama-canvas';
const FONTS = ['Archivo', 'Inter', 'Georgia', 'Arial', 'Courier New', 'Impact'];
let uid = 1;
const TPL = {
  blank: (W, H) => ({ bg: ['#ffffff', '#ffffff', 'solid'], items: [] }),
  tech: (W, H) => ({ bg: ['#0b1f52', '#3b1f7a', 'lin'], items: [
    { type: 'rect', x: W * 0.06, y: H * 0.07, w: W * 0.3, h: H * 0.05, fill: '#22d3ee', radius: 999, op: 1 },
    { type: 'text', x: W * 0.06, y: H * 0.076, w: W * 0.3, h: H * 0.04, text: 'NEW LAUNCH', size: Math.round(H * 0.03), font: 'Archivo', weight: 800, color: '#0b1020', align: 'center', op: 1 },
    { type: 'text', x: W * 0.06, y: H * 0.2, w: W * 0.88, h: H * 0.3, text: '3D Green Energy\nData Center Lab', size: Math.round(H * 0.085), font: 'Archivo', weight: 800, color: '#ffffff', align: 'left', op: 1 },
    { type: 'text', x: W * 0.06, y: H * 0.5, w: W * 0.8, h: H * 0.15, text: 'Learn it in 3D, then build it for real.', size: Math.round(H * 0.04), font: 'Inter', weight: 600, color: '#bfe9ff', align: 'left', op: 1 },
    { type: 'ellipse', x: W * 0.62, y: H * 0.62, w: W * 0.5, h: W * 0.5, fill: '#fbbf24', op: 0.9 },
    { type: 'text', x: W * 0.06, y: H * 0.88, w: W * 0.6, h: H * 0.06, text: '@apnamacrosass', size: Math.round(H * 0.035), font: 'Inter', weight: 700, color: '#ffffff', align: 'left', op: 1 }] }),
  quote: (W, H) => ({ bg: ['#fde68a', '#f472b6', 'lin'], items: [
    { type: 'text', x: W * 0.08, y: H * 0.12, w: W * 0.84, h: H * 0.2, text: '“', size: Math.round(H * 0.25), font: 'Georgia', weight: 700, color: '#1f2937', align: 'left', op: 0.35 },
    { type: 'text', x: W * 0.1, y: H * 0.3, w: W * 0.8, h: H * 0.4, text: 'Every expert was once a beginner who kept going.', size: Math.round(H * 0.06), font: 'Georgia', weight: 700, color: '#111827', align: 'center', op: 1 },
    { type: 'text', x: W * 0.1, y: H * 0.78, w: W * 0.8, h: H * 0.06, text: '— ApNamaCroSasS', size: Math.round(H * 0.035), font: 'Inter', weight: 600, color: '#111827', align: 'center', op: 1 }] }),
  thumb: (W, H) => ({ bg: ['#111827', '#dc2626', 'rad'], items: [
    { type: 'rect', x: W * 0.04, y: H * 0.62, w: W * 0.6, h: H * 0.3, fill: '#facc15', radius: 24, op: 1 },
    { type: 'text', x: W * 0.06, y: H * 0.66, w: W * 0.56, h: H * 0.24, text: 'BUILD A GPU SERVER', size: Math.round(H * 0.1), font: 'Impact', weight: 400, color: '#111827', align: 'left', op: 1 },
    { type: 'text', x: W * 0.05, y: H * 0.08, w: W * 0.9, h: H * 0.2, text: 'IN 3D!', size: Math.round(H * 0.2), font: 'Impact', weight: 400, color: '#ffffff', align: 'left', op: 1 }] })
};

export function initCanvas() {
  const cv = document.getElementById('cv'); if (!cv) return;
  const g = cv.getContext('2d'), $ = id => document.getElementById(id), props = $('cvProps');
  const imgs = new Map(); // src -> HTMLImageElement
  let doc, sel = null, drag = null, hist = [];

  const loadImg = src => { if (imgs.has(src)) return imgs.get(src); const im = new Image(); im.onload = draw; im.src = src; imgs.set(src, im); return im; };
  function fresh(size, tpl) { const [W, H] = size.split('x').map(Number); const t = (TPL[tpl] || TPL.tech)(W, H); return { size, bg: t.bg, items: t.items.map(i => ({ id: uid++, ...i })) }; }
  try { doc = JSON.parse(localStorage.getItem(KEY)); } catch { doc = null; }
  if (!doc || !doc.size) doc = fresh('1080x1080', 'tech');
  doc.items.forEach(i => { i.id = uid++; });
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch { try { localStorage.setItem(KEY, JSON.stringify({ ...doc, items: doc.items.filter(i => i.type !== 'image') })); } catch { } } };
  const snap = () => { hist.push(JSON.stringify(doc)); if (hist.length > 40) hist.shift(); };

  function size() { const [W, H] = doc.size.split('x').map(Number); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return [W, H]; }
  function wrap(text, maxW) {
    const out = [];
    for (const para of String(text).split('\n')) {
      let lineS = ''; for (const w of para.split(' ')) { const t = lineS ? lineS + ' ' + w : w; if (g.measureText(t).width > maxW && lineS) { out.push(lineS); lineS = w; } else lineS = t; }
      out.push(lineS);
    }
    return out;
  }
  function rr(x, y, w, h, r) { r = Math.min(r || 0, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function draw(forExport) {
    const [W, H] = size();
    const [c1, c2, mode] = doc.bg;
    if (mode === 'lin') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; }
    else if (mode === 'rad') { const gr = g.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, Math.max(W, H) * 0.75); gr.addColorStop(0, c2); gr.addColorStop(1, c1); g.fillStyle = gr; }
    else g.fillStyle = c1;
    g.fillRect(0, 0, W, H);
    for (const it of doc.items) {
      g.save(); g.globalAlpha = it.op ?? 1;
      if (it.type === 'rect') { g.fillStyle = it.fill; rr(it.x, it.y, it.w, it.h, it.radius); g.fill(); }
      else if (it.type === 'ellipse') { g.fillStyle = it.fill; g.beginPath(); g.ellipse(it.x + it.w / 2, it.y + it.h / 2, Math.abs(it.w / 2), Math.abs(it.h / 2), 0, 0, Math.PI * 2); g.fill(); }
      else if (it.type === 'image') { const im = loadImg(it.src); if (im.complete && im.naturalWidth) { rr(it.x, it.y, it.w, it.h, it.radius); g.clip(); g.drawImage(im, it.x, it.y, it.w, it.h); } }
      else if (it.type === 'text') {
        g.font = `${it.weight || 700} ${it.size}px ${it.font}, sans-serif`; g.fillStyle = it.color; g.textBaseline = 'top'; g.textAlign = it.align || 'left';
        const lines = wrap(it.text, it.w), lh = it.size * 1.15; it.h = Math.max(lh, lines.length * lh);
        const x = it.align === 'center' ? it.x + it.w / 2 : it.align === 'right' ? it.x + it.w : it.x;
        if (it.shadow) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = it.size * 0.15; g.shadowOffsetY = it.size * 0.05; }
        lines.forEach((l, i) => g.fillText(l, x, it.y + i * lh));
      }
      g.restore();
    }
    if (!forExport && sel) {
      const s = W / cv.clientWidth || 1; g.save(); g.strokeStyle = '#06b6d4'; g.lineWidth = 2 * s; g.setLineDash([8 * s, 6 * s]); g.strokeRect(sel.x, sel.y, sel.w, sel.h); g.setLineDash([]);
      g.fillStyle = '#06b6d4'; const hs = 16 * s; g.fillRect(sel.x + sel.w - hs / 2, sel.y + sel.h - hs / 2, hs, hs); g.restore();
    }
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const hit = (x, y) => [...doc.items].reverse().find(i => x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h);
  cv.addEventListener('pointerdown', e => {
    const [x, y] = pt(e), s = cv.width / cv.clientWidth, hs = 22 * s;
    if (sel && Math.abs(x - (sel.x + sel.w)) < hs && Math.abs(y - (sel.y + sel.h)) < hs) drag = { mode: 'size', x, y, w: sel.w, h: sel.h, size: sel.size };
    else { sel = hit(x, y) || null; drag = sel ? { mode: 'move', x, y, ox: sel.x, oy: sel.y } : null; }
    if (drag) { snap(); cv.setPointerCapture(e.pointerId); }
    renderProps(); draw();
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = pt(e);
    if (!drag) { const s = cv.width / cv.clientWidth; cv.style.cursor = sel && Math.abs(x - (sel.x + sel.w)) < 22 * s && Math.abs(y - (sel.y + sel.h)) < 22 * s ? 'nwse-resize' : hit(x, y) ? 'move' : 'default'; return; }
    if (drag.mode === 'move') { sel.x = drag.ox + x - drag.x; sel.y = drag.oy + y - drag.y; }
    else {
      const nw = Math.max(30, drag.w + x - drag.x);
      if (sel.type === 'text') { sel.w = nw; }
      else if (sel.type === 'image' && !e.shiftKey) { sel.w = nw; sel.h = nw * drag.h / drag.w; }
      else { sel.w = nw; sel.h = Math.max(30, drag.h + y - drag.y); }
    }
    draw();
  });
  const end = () => { if (drag) { drag = null; persist(); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('dblclick', () => { if (sel && sel.type === 'text') document.getElementById('cpText')?.focus(); });

  function renderProps() {
    if (!sel) { props.innerHTML = '<b>Selected item</b><p class="note">Click an item on the canvas to edit it. Drag to move it; drag the blue corner square to resize.</p>'; return; }
    const t = sel.type, f = (lbl, html) => `<label class="f">${lbl}${html}</label>`;
    let h = `<b>Selected: ${t === 'rect' ? 'box' : t === 'ellipse' ? 'circle' : t}</b>`;
    if (t === 'text') h += f('Text', `<textarea id="cpText" data-k="text" style="min-height:70px;font-family:inherit">${sel.text.replace(/</g, '&lt;')}</textarea>`) +
      `<div class="cvrow">${f('Size', `<input type="number" data-k="size" min="8" max="600" value="${sel.size}">`)}${f('Colour', `<input type="color" data-k="color" value="${sel.color}">`)}</div>` +
      `<div class="cvrow">${f('Font', `<select data-k="font">${FONTS.map(x => `<option ${x === sel.font ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}${f('Weight', `<select data-k="weight">${[400, 600, 700, 800].map(w => `<option ${w == sel.weight ? 'selected' : ''}>${w}</option>`).join('')}</select>`)}</div>` +
      `<div class="cvrow">${f('Align', `<select data-k="align">${['left', 'center', 'right'].map(a => `<option ${a === sel.align ? 'selected' : ''}>${a}</option>`).join('')}</select>`)}${f('Shadow', `<select data-k="shadow"><option value="">Off</option><option value="1" ${sel.shadow ? 'selected' : ''}>On</option></select>`)}</div>`;
    if (t === 'rect' || t === 'ellipse') h += `<div class="cvrow">${f('Colour', `<input type="color" data-k="fill" value="${sel.fill}">`)}${t === 'rect' ? f('Corner round', `<input type="number" data-k="radius" min="0" max="999" value="${sel.radius || 0}">`) : ''}</div>`;
    if (t === 'image') h += f('Corner round', `<input type="number" data-k="radius" min="0" max="999" value="${sel.radius || 0}">`);
    h += f(`Opacity`, `<input type="range" data-k="op" min="0.1" max="1" step="0.05" value="${sel.op ?? 1}">`);
    h += `<div class="row"><button type="button" data-o="up">↑ Front</button><button type="button" data-o="down">↓ Back</button><button type="button" data-o="dup">⧉ Copy</button><button type="button" data-o="del">🗑 Delete</button></div>`;
    props.innerHTML = h;
  }
  props.addEventListener('focusin', e => { if (e.target.dataset.k) snap(); });
  props.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k || !sel) return;
    let v = e.target.value; if (['size', 'radius', 'op', 'weight'].includes(k)) v = Number(v); if (k === 'shadow') v = !!v;
    sel[k] = v; draw(); persist();
  });
  props.addEventListener('click', e => {
    const o = e.target.closest('[data-o]')?.dataset.o; if (!o || !sel) return; snap();
    const i = doc.items.indexOf(sel);
    if (o === 'del') { doc.items.splice(i, 1); sel = null; }
    if (o === 'dup') { const c = { ...sel, id: uid++, x: sel.x + 30, y: sel.y + 30 }; doc.items.push(c); sel = c; }
    if (o === 'up' && i < doc.items.length - 1) { doc.items.splice(i, 1); doc.items.splice(i + 1, 0, sel); }
    if (o === 'down' && i > 0) { doc.items.splice(i, 1); doc.items.splice(i - 1, 0, sel); }
    renderProps(); draw(); persist();
  });
  document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => {
    const [W, H] = size(); snap(); const k = b.dataset.add, m = Math.min(W, H);
    const it = k === 'text' ? { type: 'text', x: W * 0.1, y: H * 0.4, w: W * 0.8, h: m * 0.1, text: 'Your text', size: Math.round(m * 0.08), font: 'Archivo', weight: 800, color: '#ffffff', align: 'center', shadow: true, op: 1 }
      : { type: k, x: W / 2 - m * 0.2, y: H / 2 - m * 0.2, w: m * 0.4, h: m * 0.4, fill: k === 'rect' ? '#22d3ee' : '#f472b6', radius: k === 'rect' ? 24 : 0, op: 1 };
    it.id = uid++; doc.items.push(it); sel = it; renderProps(); draw(); persist();
  }));
  $('cvImg').addEventListener('change', e => {
    const file = e.target.files[0]; if (!file) return;
    const im = new Image(), url = URL.createObjectURL(file);
    im.onload = () => {
      // Shrink large photos so the design can still be saved in the browser.
      const [W, H] = size(), k = Math.min(1, 1600 / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const src = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(url);
      const w = Math.min(W * 0.7, H * 0.7 * c.width / c.height); snap();
      const it = { id: uid++, type: 'image', src, x: (W - w) / 2, y: (H - w * c.height / c.width) / 2, w, h: w * c.height / c.width, radius: 0, op: 1 };
      doc.items.push(it); sel = it; renderProps(); draw(); persist();
    };
    im.src = url; e.target.value = '';
  });
  const bg1 = $('cvBg1'), bg2 = $('cvBg2'), bgm = $('cvBgMode');
  const syncBg = () => { bg1.value = doc.bg[0]; bg2.value = doc.bg[1]; bgm.value = doc.bg[2]; $('cvSize').value = doc.size; };
  for (const el of [bg1, bg2, bgm]) { el.addEventListener('focus', snap); el.addEventListener('input', () => { doc.bg = [bg1.value, bg2.value, bgm.value]; draw(); persist(); }); }
  $('cvSize').addEventListener('change', e => {
    snap(); const [W0, H0] = size(), [W, H] = e.target.value.split('x').map(Number), sx = W / W0, sy = H / H0, s = Math.min(sx, sy);
    doc.items.forEach(i => { i.x *= sx; i.y *= sy; i.w *= s; i.h *= s; if (i.size) i.size = Math.round(i.size * s); });
    doc.size = e.target.value; sel = null; renderProps(); draw(); persist();
  });
  $('cvTpl').addEventListener('change', e => { if (!e.target.value) return; snap(); doc = fresh(doc.size, e.target.value); sel = null; e.target.value = ''; syncBg(); renderProps(); draw(); persist(); });
  $('cvUndo').addEventListener('click', () => { const p = hist.pop(); if (!p) return; doc = JSON.parse(p); sel = null; syncBg(); renderProps(); draw(); persist(); });
  $('cvPng').addEventListener('click', () => {
    draw(true);
    cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `apnamacrosass-design-${doc.size}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); draw(); }, 'image/png');
  });
  document.addEventListener('keydown', e => {
    if (!sel || document.activeElement !== document.body && document.activeElement !== cv) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { snap(); doc.items.splice(doc.items.indexOf(sel), 1); sel = null; renderProps(); draw(); persist(); e.preventDefault(); }
  });
  cv.tabIndex = 0;
  syncBg(); renderProps();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => draw());
  draw();
}
