'use client';
import { useSyncExternalStore } from 'react';

export type Playlist = { id: string; name: string; vids: string[] };
const KEY = 'apnama-videos-playlists', NONE: Playlist[] = [];
let cache: Playlist[] | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): Playlist[] {
  try {
    const x: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(x)) return [];
    return x.flatMap(p => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.vids)
      ? [{ id: p.id, name: p.name, vids: [...new Set<string>(p.vids.filter((v: unknown) => typeof v === 'string' && /^[\w-]{11}$/.test(v)))] }] : []);
  } catch { return []; }
}
function read() {
  if (!cache) { try { cache = parse(localStorage.getItem(KEY)); } catch { cache = []; } }
  return cache;
}
/** Returns false when the browser refuses to store it, so the page never claims a save that did not happen. */
function write(next: Playlist[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { return false; }
  cache = next; listeners.forEach(l => l()); return true;
}
function subscribe(l: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { cache = null; l(); } };
  listeners.add(l); addEventListener('storage', other);
  return () => { listeners.delete(l); removeEventListener('storage', other); };
}
export const usePlaylists = () => useSyncExternalStore(subscribe, read, () => NONE);

const clean = (name: string) => name.trim().slice(0, 80);
const edit = (id: string, f: (p: Playlist) => Playlist) => write(read().map(p => (p.id === id ? f(p) : p)));
export function createPlaylist(name: string, vids: string[] = []): string | null {
  if (!clean(name)) return null;
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  return write([...read(), { id, name: clean(name), vids }]) ? id : null;
}
export const renamePlaylist = (id: string, name: string) => (clean(name) ? edit(id, p => ({ ...p, name: clean(name) })) : false);
export const deletePlaylist = (id: string) => write(read().filter(p => p.id !== id));
export const toggleVideo = (id: string, vid: string) => edit(id, p => ({ ...p, vids: p.vids.includes(vid) ? p.vids.filter(v => v !== vid) : [...p.vids, vid] }));
export const moveVideo = (id: string, vid: string, by: 1 | -1) => edit(id, p => {
  const vids = [...p.vids], i = vids.indexOf(vid), j = i + by;
  if (i < 0 || j < 0 || j >= vids.length) return p;
  [vids[i], vids[j]] = [vids[j], vids[i]]; return { ...p, vids };
});
