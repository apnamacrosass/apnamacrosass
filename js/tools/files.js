// Several saved files per tool (Sheets, Docs), kept in this browser's localStorage.
// Nothing is uploaded: "Save" writes to this browser only, and the status line says so.
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const time = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const $ = id => document.getElementById(id);

// key: localStorage key. legacy(): returns one file from the older single-file storage, or null.
export function fileStore(key, legacy) {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(key) || 'null'); } catch { d = null; }
  if (!d || !Array.isArray(d.files)) {
    d = { cur: null, files: [] };
    const old = legacy && legacy();
    if (old) { old.id = uid(); old.at = Date.now(); d.files.push(old); d.cur = old.id; }
  }
  return {
    get files() { return d.files; },
    current() { return d.files.find(f => f.id === d.cur) || null; },
    open(id) { if (d.files.some(f => f.id === id)) d.cur = id; },
    add(f) { f.id = uid(); f.at = Date.now(); d.files.unshift(f); d.cur = f.id; return f; },
    remove(id) { d.files = d.files.filter(f => f.id !== id); if (d.cur === id) d.cur = d.files[0]?.id ?? null; },
    // Returns true when the browser accepted the write.
    write() { const f = this.current(); if (f) f.at = Date.now(); try { localStorage.setItem(key, JSON.stringify(d)); return true; } catch { return false; } },
  };
}

// Wires the file bar: a file picker plus New, Save, Duplicate and Delete.
// p = prefix of the element ids (e.g. "sh" -> shFile, shNew, shSave, shDup, shDel, shStamp).
// hooks.blank() makes an empty file; hooks.sync() copies the editor into the current file;
// hooks.load(file) shows a file in the editor; hooks.what is the word used in messages.
export function fileBar(p, st, hooks) {
  const sel = $(p + 'File'), stamp = $(p + 'Stamp'), what = hooks.what;
  function render() {
    sel.innerHTML = '';
    for (const f of st.files) {
      const o = document.createElement('option');
      o.value = f.id; o.textContent = `${f.name || 'Untitled'} · ${time(f.at)}`;
      o.selected = f.id === st.current()?.id; sel.append(o);
    }
  }
  function note(text, bad) { stamp.textContent = text; stamp.classList.toggle('bad', !!bad); }
  function save(manual) {
    hooks.sync();
    const ok = st.write();
    if (!ok) note('Not saved: this browser’s storage is full. Download your work, then delete old files.', true);
    else note(`${manual ? 'Saved' : 'Saved automatically'} in this browser · ${time(Date.now())}`);
    render(); return ok;
  }
  function show() { if (!st.current()) st.add(hooks.blank()); hooks.load(st.current()); render(); }
  sel.addEventListener('change', () => { const id = sel.value; save(false); st.open(id); show(); note(`Opened “${st.current().name}”.`); });
  $(p + 'New').addEventListener('click', () => { save(false); st.add(hooks.blank()); show(); save(false); note(`New ${what} created. Your other files are still in the list.`); });
  $(p + 'Save').addEventListener('click', () => save(true));
  $(p + 'Dup').addEventListener('click', () => {
    save(false); const c = structuredClone(st.current()); c.name = `${c.name || 'Untitled'} (copy)`.slice(0, 60);
    st.add(c); show(); save(false); note(`Made a copy: “${c.name}”.`);
  });
  $(p + 'Del').addEventListener('click', () => {
    const f = st.current(); if (!f) return;
    if (!confirm(`Delete “${f.name || 'Untitled'}” from this browser? This cannot be undone. Download it first if you want to keep a copy.`)) return;
    st.remove(f.id); show(); st.write(); render(); note(`Deleted “${f.name || 'Untitled'}”.`);
  });
  // Called by the tool after each edit, and when a file is added from outside (import, example).
  let t = 0; const now = () => { if (t) { clearTimeout(t); t = 0; save(false); } }; addEventListener('pagehide', now); document.addEventListener('visibilitychange', () => { if (document.hidden) now(); });
  return {
    changed() { clearTimeout(t); t = setTimeout(() => { t = 0; save(false); }, 500); },
    add(file) { save(false); st.add(file); show(); save(false); },
    rename() { render(); },
    start() { show(); if (st.current()) note(`${st.files.length} ${what}${st.files.length === 1 ? '' : 's'} saved in this browser.`); },
  };
}
