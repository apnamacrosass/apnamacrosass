'use client';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { createPlaylist, toggleVideo, usePlaylists } from '@/lib/playlists';
import { Icon } from './Icon';

type Pick = { vid: string; title: string };
const Add = createContext<(v: Pick) => void>(() => {});
export const useAdd = () => useContext(Add);

export function AddProvider({ children }: { children: ReactNode }) {
  const [pick, setPick] = useState<Pick | null>(null);
  return <Add.Provider value={setPick}>{children}{pick && <AddDialog pick={pick} close={() => setPick(null)} />}</Add.Provider>;
}
function AddDialog({ pick, close }: { pick: Pick; close: () => void }) {
  const { t } = useI18n(), lists = usePlaylists(), ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(''), [bad, setBad] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={close} onClick={e => e.target === ref.current && ref.current?.close()} aria-labelledby="add-h" className="card w-[min(26rem,92vw)] text-ink backdrop:bg-black/60">
      <div className="p-5">
        <div className="flex items-start gap-3"><h2 id="add-h" className="flex-1 text-xl font-bold">{t('addTo')}</h2><button className="btn btn-icon" aria-label={t('close')} onClick={() => ref.current?.close()}><Icon name="close" /></button></div>
        <p className="mt-1 line-clamp-2 text-sm text-mute" dir="auto">{pick.title}</p>
        <ul className="mt-4 grid max-h-64 gap-2 overflow-y-auto">{lists.map(p => { const on = p.vids.includes(pick.vid); return <li key={p.id}><button className="btn w-full justify-start" aria-pressed={on} onClick={() => setBad(!toggleVideo(p.id, pick.vid))}><Icon name={on ? 'check' : 'plus'} /><span className="min-w-0 flex-1 truncate text-start" dir="auto">{p.name}</span>{on && <span className="text-sm text-mute">{t('added')}</span>}</button></li>; })}</ul>
        <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; const id = createPlaylist(name, [pick.vid]); setBad(!id); if (id) setName(''); }}>
          <input className="field min-w-0 flex-1" maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder={t('newPlaylist')} aria-label={t('playlistName')} />
          <button className="btn btn-main">{t('create')}</button>
        </form>
        {bad && <p role="alert" className="mt-3 text-sm text-bad">{t('storageError')}</p>}
      </div>
    </dialog>
  );
}
