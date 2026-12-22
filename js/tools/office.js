// Shared by the Office pages: open a template or a file from My drive through the address (#t=… or #d=…), and small helpers.
export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fileName = (s, d) => (String(s).normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || d);

// kind: 'sheet' | 'doc' | 'mail'. onTemplate(t) gets the built template, onFile(file) a stored file.
export async function fromAddress(kind, onTemplate, onFile, say) {
  const m = /^#(t|d)=([\w.-]{1,80})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search); // so a reload does not open it twice
  try {
    if (m[1] === 't') { const { build } = await import('./templates.js'), t = build(m[2]); if (!t || t.kind !== kind) throw new Error('that template was not found.'); onTemplate(t); }
    else if (onFile) { const { driveGet } = await import('./drive.js'), f = await driveGet(m[2]); if (!f) throw new Error('that file is no longer in My drive.'); await onFile(new File([f.blob], f.name, { type: f.type })); }
  } catch (e) { say('Could not open it: ' + e.message); }
}
export async function copyToDrive(blob, name, say) { try { const { driveAdd } = await import('./drive.js'); await driveAdd(blob, name); say(`Saved a copy of “${name}” in My drive, on this device.`); } catch (e) { say('Could not save to My drive: ' + (e?.message || 'this browser blocked file storage.')); } }
// The [brackets] in a template, once each.
export const blanks = text => [...new Set(text.match(/\[[^\][\n]{1,60}\]/g) ?? [])];
