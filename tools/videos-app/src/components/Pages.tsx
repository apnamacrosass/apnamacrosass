'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { loadIndex, nameOf, taxonomy, topicIds } from '@/lib/data';
import { useLoad } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { watchHref } from '@/lib/list';
import { createPlaylist, deletePlaylist, moveVideo, renamePlaylist, toggleVideo, usePlaylists, type Playlist } from '@/lib/playlists';
import { thumb } from '@/lib/data';
import { Icon } from './Icon';
import { VideoCard } from './VideoCard';

export function Home() {
  const { t, lang } = useI18n(), index = useLoad(loadIndex);
  return (
    <div className="mx-auto max-w-[1500px]">
      <section className="py-6 sm:py-12">
        <p className="font-semibold text-link">{t('tagline')}</p>
        <h1 className="mt-3 max-w-4xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">{t('heroTitle')}</h1>
        <p className="mt-4 max-w-2xl text-lg text-mute">{t('heroText', { n: taxonomy.total, t: topicIds.length })}</p>
        <div className="mt-6 flex flex-wrap gap-3"><Link className="btn btn-main min-h-13 px-7 text-lg" href="/watch/"><Icon name="play" size={28} />{t('playAll')}</Link><Link className="btn min-h-13" href="/categories/">{t('categories')}</Link></div>
      </section>
      <h2 className="mb-4 text-2xl font-bold">{t('browseAreas')}</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,270px),1fr))] gap-3">{taxonomy.areas.map(a => (
        <li key={a.id} className="card flex items-center gap-2 p-2 ps-4 hover:border-mute"><Link className="flex min-h-14 flex-1 flex-col justify-center py-1" href={`/category/${a.id}/`}><b className="leading-snug">{nameOf(a.id, lang)}</b><span className="text-sm text-mute">{t('videos', { n: a.count })}</span></Link><Link className="btn btn-main btn-icon rounded-full" prefetch={false} href={watchHref({ c: a.id })} aria-label={`${t('playAll')}: ${nameOf(a.id, lang)}`}><Icon name="play" /></Link></li>))}</ul>
      <div className="mb-4 mt-10 flex items-center justify-between gap-3"><h2 className="text-2xl font-bold">{t('topVideos')}</h2><Link className="btn" href="/browse/">{t('viewAll')}</Link></div>
      {index.error && <div role="alert" className="card p-6"><p>{t('loadError')}</p><button className="btn btn-main mt-3" onClick={index.retry}>{t('retry')}</button></div>}
      <ul className="grid min-h-72 grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-x-5 gap-y-7">{index.data?.videos.slice(0, 12).map(v => <VideoCard key={v.vid} v={v} spec={{}} />)}</ul>
    </div>
  );
}

export function Directory() {
  const { t, lang, num } = useI18n();
  return (
    <div className="mx-auto max-w-[1500px]">
      <h1 className="text-4xl font-extrabold tracking-tight">{t('categories')}</h1>
      <p className="mt-2 text-mute">{t('topics', { n: topicIds.length })} · {t('videos', { n: taxonomy.total })}</p>
      <div className="mt-6 gap-5 md:columns-2 xl:columns-3">{taxonomy.areas.map(a => (
        <section key={a.id} className="card mb-5 break-inside-avoid p-4" aria-labelledby={`a-${a.id}`}>
          <div className="flex items-center gap-3"><h2 id={`a-${a.id}`} className="flex-1 text-lg font-bold leading-snug"><Link className="flex min-h-11 items-center underline-offset-4 hover:underline" href={`/category/${a.id}/`}><span>{nameOf(a.id, lang)} <span className="font-normal text-mute">({num(a.count)})</span></span></Link></h2><Link className="btn btn-main btn-icon rounded-full" prefetch={false} href={watchHref({ c: a.id })} aria-label={`${t('playAll')}: ${nameOf(a.id, lang)}`}><Icon name="play" /></Link></div>
          <ul className="mt-2 border-t border-line pt-2">{a.topics.map(x => <li key={x.id} className="flex items-center"><Link prefetch={false} className="flex min-h-11 flex-1 items-center rounded-lg px-2 py-1 leading-snug hover:bg-panel2" href={`/category/${x.id}/`}><span>{nameOf(x.id, lang)} <span className="text-mute">({num(x.count)})</span></span></Link><Link prefetch={false} className="grid size-11 flex-none place-items-center rounded-lg text-mute hover:bg-panel2 hover:text-ink" href={watchHref({ c: x.id })} aria-label={`${t('playAll')}: ${nameOf(x.id, lang)}`}><Icon name="play" /></Link></li>)}</ul>
        </section>))}</div>
    </div>
  );
}

export function MyPlaylists() {
  const { t } = useI18n(), lists = usePlaylists(), [name, setName] = useState(''), [bad, setBad] = useState(false);
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-4xl font-extrabold tracking-tight">{t('myPlaylists')}</h1>
      <p className="mt-2 text-mute">{t('savedHere')}</p>
      <form className="mt-5 flex max-w-lg gap-2" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; const id = createPlaylist(name); setBad(!id); if (id) setName(''); }}><input className="field min-w-0 flex-1" maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder={t('playlistName')} aria-label={t('playlistName')} /><button className="btn btn-main">{t('create')}</button></form>
      {bad && <p role="alert" className="mt-3 text-bad">{t('storageError')}</p>}
      {!lists.length && <p className="card mt-6 p-6">{t('noPlaylists')}</p>}
      <ul className="mt-6 grid gap-4">{lists.map(p => <PlaylistCard key={p.id} p={p} onSave={ok => setBad(!ok)} />)}</ul>
    </div>
  );
}
const STEP = 30;
function PlaylistCard({ p, onSave }: { p: Playlist; onSave: (ok: boolean) => void }) {
  const { t, num } = useI18n(), index = useLoad(loadIndex), [open, setOpen] = useState(false), [name, setName] = useState<string | null>(null), [shown, setShown] = useState(STEP);
  const ask = useRef<HTMLDialogElement>(null);
  return (
    <li className="card p-4">
      {name === null
        ? <div className="flex flex-wrap items-center gap-2"><button className="min-h-11 min-w-0 flex-1 basis-52 text-start" aria-expanded={open} onClick={() => setOpen(!open)}><b className="block text-lg [overflow-wrap:anywhere]" dir="auto">{p.name}</b><span className="text-sm text-mute">{t('videos', { n: p.vids.length })}</span></button>
          {p.vids.length > 0 && <Link className="btn btn-main" prefetch={false} href={watchHref({ p: p.id }, { v: p.vids[0] })}><Icon name="play" />{t('playAll')}</Link>}
          <button className="btn" onClick={() => setName(p.name)}>{t('rename')}</button><button className="btn text-bad" onClick={() => ask.current?.showModal()}>{t('deletePlaylist')}</button></div>
        : <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; onSave(renamePlaylist(p.id, name)); setName(null); }}><input autoFocus className="field min-w-0 flex-1" maxLength={80} value={name} onChange={e => setName(e.target.value)} aria-label={t('playlistName')} /><button className="btn btn-main">{t('save')}</button><button type="button" className="btn" onClick={() => setName(null)}>{t('cancel')}</button></form>}
      {open && <ol className="mt-3 border-t border-line pt-2">{p.vids.slice(0, shown).map((vid, i) => { const v = index.data?.byId.get(vid); return (
        <li key={vid} className="flex items-center gap-2 py-1.5"><span className="w-7 flex-none text-center text-xs text-mute">{num(i + 1)}</span>
          <Link prefetch={false} href={watchHref({ p: p.id }, { v: vid })} className="flex min-w-0 flex-1 items-center gap-3"><img src={thumb(vid)} alt="" width={80} height={45} loading="lazy" className="hidden h-11 w-20 flex-none rounded bg-panel2 object-cover sm:block" /><span className="line-clamp-2 text-sm font-medium" dir="auto">{v?.title ?? vid}</span></Link>
          <button className="grid size-11 flex-none place-items-center text-mute hover:text-ink" disabled={i === 0} aria-label={`${t('moveUp')}: ${v?.title ?? vid}`} onClick={() => onSave(moveVideo(p.id, vid, -1))}><Icon name="up" /></button><button className="grid size-11 flex-none place-items-center text-mute hover:text-ink" disabled={i === p.vids.length - 1} aria-label={`${t('moveDown')}: ${v?.title ?? vid}`} onClick={() => onSave(moveVideo(p.id, vid, 1))}><Icon name="down" /></button><button className="grid size-11 flex-none place-items-center text-mute hover:text-ink" aria-label={`${t('remove')}: ${v?.title ?? vid}`} onClick={() => onSave(toggleVideo(p.id, vid))}><Icon name="close" /></button></li>); })}
        {shown < p.vids.length && <li><button className="btn mt-2" onClick={() => setShown(n => n + STEP)}>{t('loadMore')}</button></li>}</ol>}
      <dialog ref={ask} className="card w-[min(26rem,92vw)] p-5 text-ink backdrop:bg-black/60"><p className="[overflow-wrap:anywhere]">{t('confirmDelete', { name: p.name })}</p><div className="mt-4 flex flex-wrap justify-end gap-2"><button className="btn" onClick={() => ask.current?.close()}>{t('cancel')}</button><button className="btn text-bad" onClick={() => { ask.current?.close(); onSave(deletePlaylist(p.id)); }}>{t('deletePlaylist')}</button></div></dialog>
    </li>
  );
}
export function Missing() {
  const { t } = useI18n();
  return <div className="card mx-auto max-w-xl p-6"><h1 className="text-2xl font-bold">{t('pageNotFound')}</h1><Link className="btn btn-main mt-4" href="/">{t('home')}</Link></div>;
}
