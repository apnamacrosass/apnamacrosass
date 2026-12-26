// Keeping circuits: on this device, as a file, as a link, on paper. Nothing is sent anywhere.
import { el, store, save } from '../kit.js';
import { PARTS, short } from './parts.js';
import { sheet, SKINS } from './draw.js';

const NOW = 'apnama-circuit', SHELF = 'apnama-circuit-files', MOST = 400000;
export const keep = doc => store.set(NOW, doc.save());
export const kept = () => store.get(NOW, null);
export const shelf = () => { const o = store.get(SHELF, {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
export const shelve = (name, doc) => { const all = shelf(); all[name] = { at: Date.now(), doc }; return store.set(SHELF, all); };
export const unshelve = name => { const all = shelf(); delete all[name]; store.set(SHELF, all); };

// ---- link: the circuit is packed into the address after the #, which browsers do not send to any server ----
const to64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const from64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
async function through(bytes, stream) { const out = [], read = new Blob([bytes]).stream().pipeThrough(stream).getReader(); let size = 0; for (;;) { const { done, value } = await read.read(); if (done) break; size += value.length; if (size > MOST) { read.cancel(); throw new Error('too big'); } out.push(value); } const all = new Uint8Array(size); let at = 0; for (const b of out) { all.set(b, at); at += b.length; } return all; }
export async function link(doc) { const bytes = new TextEncoder().encode(JSON.stringify(doc.save())); let code; try { code = `1${to64(await through(bytes, new CompressionStream('deflate-raw')))}`; } catch { code = `0${to64(bytes)}`; } return `${location.origin}${location.pathname}#c=${code}`; }
export async function unlink(text) { if (text.length > MOST || !/^[01][\w-]+$/.test(text)) return null; try { const raw = from64(text.slice(1)), bytes = text[0] === '1' ? await through(raw, new DecompressionStream('deflate-raw')) : raw; return JSON.parse(new TextDecoder().decode(bytes)); } catch { return null; } }

// ---- file ----
export const file = doc => save(`${(doc.name || 'circuit').replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-|-$/g, '') || 'circuit'}.json`, JSON.stringify(doc.save(), null, 1), 'application/json');
export async function read(f) { if (!f || f.size > MOST) return null; try { return JSON.parse(await f.text()); } catch { return null; } }

// ---- paper: black lines on white, a list of the parts and the program ----
export function paper(doc, box) {
  const [a, b, c, d] = doc.size() ?? [0, 0, 20, 12], w = 1040, h = Math.round(Math.min(1150, Math.max(300, (d - b + 5) / (c - a + 9) * w))), pic = el('canvas', { style: `width:100%;aspect-ratio:${w}/${h}`, role: 'img', 'aria-label': 'Circuit diagram' }); sheet(pic, doc, { skin: SKINS.paper, width: w, height: h, ratio: 1.6, board: false, most: 34 });
  const group = new Map(); for (const p of doc.parts.values()) { if (p.t === 'dot' || p.t === 'gnd') continue; const D = PARTS[p.t], v = D.vals.filter(x => !x.live && p.t !== 'osc').map(x => x.of ? x.of.find(o => o[0] === p.v[x.k])[1] : short(p.v[x.k], x.unit)).join(', '), k = `${D.name}|${v}`; group.set(k, [...(group.get(k) ?? []), p.id]); }
  box.replaceChildren(el('h2', {}, doc.name || 'Circuit'), pic, el('table', {}, el('thead', {}, el('tr', {}, ['Number', 'Part', 'Value', 'Name in the drawing'].map(t => el('th', {}, t)))), el('tbody', {}, [...group].map(([k, ids]) => { const [name, v] = k.split('|'); return el('tr', {}, [String(ids.length), name, v, ids.join(', ')].map(t => el('td', {}, t))); }))), doc.code.trim() && [...doc.parts.values()].some(p => p.t === 'uno') ? el('h3', {}, 'Program') : '', doc.code.trim() && [...doc.parts.values()].some(p => p.t === 'uno') ? el('pre', {}, doc.code) : '');
}
