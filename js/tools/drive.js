// My drive: files and notes stored in this browser's IndexedDB. Nothing is uploaded to a server.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX = 50 * 1024 * 1024;
const VIS = { private: '🔒 Only me', link: '🔗 Anyone with the link (planned)', public: '🌍 Everyone (planned)' };
const size = n => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const icon = t => /^image\//.test(t) ? '🖼️' : /^video\//.test(t) ? '🎬' : /^audio\//.test(t) ? '🎵' : /pdf/.test(t) ? '📕' : /^text\//.test(t) ? '📝' : /zip|compressed/.test(t) ? '🗜️' : '📄';

function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('apnama-drive', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('files', mode); const s = t.objectStore('files'); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); }
const all = () => tx('readonly', s => s.getAll());
const put = f => tx('readwrite', s => s.put(f));
const del = id => tx('readwrite', s => s.delete(id));

export function initDrive() {
  const $ = id => document.getElementById(id); const list = $('drList'); if (!list) return;
  if (!window.indexedDB) { list.innerHTML = '<li class="empty">This browser does not allow saving files (private mode?).</li>'; return; }
  let files = [], urls = [];
  async function refresh() {
    try { files = (await all()).sort((a, b) => b.created - a.created); } catch { list.innerHTML = '<li class="empty">This browser blocked file storage. Private or incognito windows often do.</li>'; return; }
    render(); usage();
  }
  async function usage() {
    const used = files.reduce((s, f) => s + f.size, 0);
    let t = `${files.length} item${files.length === 1 ? '' : 's'} · ${size(used)}`;
    try { const e = await navigator.storage.estimate(); if (e.quota) t += ` · your browser allows this site about ${size(e.quota)}`; } catch { }
    $('drUse').textContent = t;
  }
  function render() {
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    const q = $('drQ').value.trim().toLowerCase();
    const r = files.filter(f => !q || f.name.toLowerCase().includes(q));
    list.innerHTML = r.map(f => {
      let th = icon(f.type);
      if (/^image\//.test(f.type) && f.size < 15 * 1048576) { const u = URL.createObjectURL(f.blob); urls.push(u); th = `<img src="${u}" alt="">`; }
      return `<li data-id="${f.id}"><span class="fi" aria-hidden="true">${th}</span>
        <div><b>${esc(f.name)}</b><div class="fm">${size(f.size)} · ${new Date(f.created).toLocaleDateString()}</div></div>
        <div class="fa"><select data-vis aria-label="Who can see ${esc(f.name)}">${Object.entries(VIS).map(([k, v]) => `<option value="${k}" ${f.vis === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button type="button" data-act="open">Open</button><button type="button" data-act="get">⬇</button><button type="button" data-act="ren" aria-label="Rename">✎</button><button type="button" data-act="del" aria-label="Delete">🗑</button></div></li>`;
    }).join('') || `<li class="empty">${q ? 'Nothing matches your search.' : 'No files yet. Upload a file or save a note.'}</li>`;
  }
  async function add(fileList) {
    const skipped = [];
    for (const f of fileList) {
      if (f.size > MAX) { skipped.push(f.name); continue; }
      try { await put({ id: crypto.randomUUID(), name: f.name, type: f.type || 'application/octet-stream', size: f.size, blob: f, created: Date.now(), vis: 'private' }); }
      catch { skipped.push(f.name); }
    }
    $('drUse').textContent = skipped.length ? `Not saved (over 50 MB or storage full): ${skipped.join(', ')}` : '';
    await refresh();
  }
  $('drFile').addEventListener('change', e => { add([...e.target.files]); e.target.value = ''; });
  const drop = $('drDrop');
  ['dragenter', 'dragover'].forEach(k => drop.addEventListener(k, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(k => drop.addEventListener(k, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => add([...e.dataTransfer.files]));
  $('drSave').addEventListener('click', async () => {
    const t = $('drNote').value; if (!t.trim()) { $('drNote').focus(); return; }
    const name = ($('drNoteT').value.trim() || 'Note ' + new Date().toLocaleString()).replace(/[\\/:*?"<>|]/g, '-') + '.txt';
    const blob = new Blob([t], { type: 'text/plain' });
    await put({ id: crypto.randomUUID(), name, type: 'text/plain', size: blob.size, blob, created: Date.now(), vis: 'private' });
    $('drNote').value = ''; $('drNoteT').value = ''; refresh();
  });
  $('drQ').addEventListener('input', render);
  list.addEventListener('change', async e => {
    if (!e.target.matches('[data-vis]')) return;
    const f = files.find(x => x.id === e.target.closest('li').dataset.id); f.vis = e.target.value; await put(f);
  });
  list.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const f = files.find(x => x.id === b.closest('li').dataset.id), prev = $('drPrev');
    if (b.dataset.act === 'get') { const a = document.createElement('a'); a.href = URL.createObjectURL(f.blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    if (b.dataset.act === 'del' && confirm(`Delete "${f.name}" from this browser?`)) { await del(f.id); prev.hidden = true; refresh(); }
    if (b.dataset.act === 'ren') { const n = prompt('New name', f.name); if (n && n.trim()) { f.name = n.trim().slice(0, 120); await put(f); render(); } }
    if (b.dataset.act === 'open') {
      prev.hidden = false;
      const head = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>${esc(f.name)}</b><button type="button" id="drClose">Close</button></div>`;
      if (/^image\//.test(f.type)) { const u = URL.createObjectURL(f.blob); urls.push(u); prev.innerHTML = head + `<img src="${u}" alt="${esc(f.name)}">`; }
      else if (/^(text\/|application\/json)/.test(f.type) || /\.(txt|md|csv|json|js|py|html|css)$/i.test(f.name)) { prev.innerHTML = head + `<pre>${esc((await f.blob.text()).slice(0, 200000))}</pre>`; }
      else if (/^(video|audio)\//.test(f.type)) { const u = URL.createObjectURL(f.blob); urls.push(u); prev.innerHTML = head + `<${f.type.split('/')[0]} src="${u}" controls style="width:100%"></${f.type.split('/')[0]}>`; }
      else prev.innerHTML = head + '<p class="note">No preview for this type. Use ⬇ to download it.</p>';
      prev.querySelector('#drClose').onclick = () => { prev.hidden = true; };
      prev.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
  refresh();
}
