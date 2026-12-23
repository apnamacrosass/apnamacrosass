'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { areaOf, formatName, loadIndex, loadTags, nameOf, taxonomy } from '@/lib/data';
import { useLoad } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { applyFormat, readSpec, selectBase, toQuery, watchHref, type Spec } from '@/lib/list';
import { createPlaylist } from '@/lib/playlists';
import { Icon } from './Icon';
import { VideoCard } from './VideoCard';

const PAGE = 48;

/** Used by every topic page (fixed `topic`) and by "All videos" and search (topic chosen in a menu). */
export function VideoBrowser({ topic }: { topic?: string }) {
  const { t, lang, num } = useI18n(), router = useRouter(), params = useSearchParams();
  const url = readSpec(k => params.get(k));
  const key = JSON.stringify({ ...url, c: topic ?? url.c, p: undefined });
  const spec = useMemo<Spec>(() => JSON.parse(key), [key]);
  const index = useLoad(loadIndex), tags = useLoad(spec.q ? loadTags : null);
  const base = useMemo(() => (index.data ? selectBase(index.data, spec, tags.data, lang) : null), [index.data, tags.data, spec, lang]);
  const list = useMemo(() => base && applyFormat(base, spec), [base, spec]);
  const perFormat = useMemo(() => { const n = taxonomy.formats.map(() => 0); base?.forEach(v => n[v.format]++); return n; }, [base]);
  const [shown, setShown] = useState(PAGE), [note, setNote] = useState(''), more = useRef<HTMLButtonElement>(null);
  const view = useDeferredValue(list);

  useEffect(() => { setShown(PAGE); setNote(''); dispatchEvent(new Event('apnama-videos:url')); }, [key]);
  useEffect(() => {
    const el = more.current; if (!el) return;
    const io = new IntersectionObserver(e => e[0].isIntersecting && setShown(n => n + PAGE), { rootMargin: '900px' });
    io.observe(el); return () => io.disconnect();
  }, [view, shown]);

  const set = (change: Spec) => {
    const next = { ...spec, ...change }, c = next.c;
    if (topic && !next.q) router.replace(`/category/${topic}/${toQuery({ ...next, c: undefined })}`, { scroll: false });
    else router.replace(`/browse/${toQuery({ ...next, c })}`, { scroll: false });
  };
  const area = topic && areaOf.get(topic), subs = taxonomy.areas.find(a => a.id === topic)?.topics;
  const title = topic ? nameOf(topic, lang) : spec.q ? t('results', { q: spec.q }) : spec.c ? nameOf(spec.c, lang) : t('allVideos');
  const listName = [spec.q && `“${spec.q}”`, spec.c && nameOf(spec.c, lang), spec.f && formatName(spec.f, lang)].filter(Boolean).join(' · ') || t('allVideos');

  return (
    <div className="mx-auto max-w-[1500px]">
      {topic && <nav className="mb-2 flex flex-wrap items-center gap-1 text-sm text-mute" aria-label="Breadcrumb"><Link className="flex min-h-11 items-center underline-offset-4 hover:underline" href="/categories/">{t('categories')}</Link>{area && <><Icon name="chevron" size={16} flip /><Link className="flex min-h-11 items-center underline-offset-4 hover:underline" href={`/category/${area}/`}>{nameOf(area, lang)}</Link></>}</nav>}
      <h1 className="text-3xl font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-4xl">{title}</h1>
      <p className="mt-2 text-mute" role="status">{list ? t('videos', { n: list.length }) : index.error ? '' : t('loading')}</p>
      {!topic && <SearchBox value={spec.q ?? ''} onSearch={q => set({ q: q || undefined })} />}
      <div className="mt-5 flex flex-wrap gap-3">
        {list && list.length > 0 && <>
          <Link className="btn btn-main min-h-13 px-7 text-lg" href={watchHref(spec, { v: list[0].vid })}><Icon name="play" size={28} />{t('playAll')}</Link>
          <button className="btn min-h-13" onClick={() => { const r = 1 + Math.floor(Math.random() * 1e9); router.push(watchHref(spec, { v: list[Math.floor(Math.random() * list.length)].vid, r: String(r) })); }}><Icon name="shuffle" />{t('shufflePlay')}</button>
          <button className="btn min-h-13" onClick={() => setNote(createPlaylist(listName, list.map(v => v.vid)) ? t('saved') : t('storageError'))}><Icon name="plus" />{t('savePlaylist')}</button>
        </>}
      </div>
      <p role="status" className="mt-2 min-h-6 text-sm text-mute">{note}</p>
      {subs && <ul className="mb-5 flex flex-wrap gap-2" aria-label={t('topic')}>{subs.map(x => <li key={x.id}><Link className="chip h-auto whitespace-normal py-1" href={`/category/${x.id}/${toQuery({ f: spec.f })}`}>{nameOf(x.id, lang)} <span className="text-xs opacity-75">({num(x.count)})</span></Link></li>)}</ul>}

      <div className="mb-6 grid grid-cols-[minmax(0,1fr)] gap-3 border-y border-line py-4">
        <div className="flex flex-wrap gap-3">
          {!topic && <label className="grid min-w-0 max-w-full grid-cols-[minmax(0,1fr)] gap-1 text-sm font-semibold">{t('topic')}<select className="field font-normal" value={spec.c ?? ''} onChange={e => set({ c: e.target.value || undefined })}><option value="">{t('allTopics')}</option>{taxonomy.areas.map(a => <optgroup key={a.id} label={nameOf(a.id, lang)}><option value={a.id}>{nameOf(a.id, lang)} ({num(a.count)})</option>{a.topics.map(x => <option key={x.id} value={x.id}>{nameOf(x.id, lang)} ({num(x.count)})</option>)}</optgroup>)}</select></label>}
          <label className="grid gap-1 text-sm font-semibold">{t('sort')}<select className="field font-normal" value={spec.o ?? ''} onChange={e => set({ o: e.target.value === 'recent' ? 'recent' : undefined })}><option value="">{t('best')}</option><option value="recent">{t('recent')}</option></select></label>
          {(spec.f || spec.o || (!topic && (spec.q || spec.c))) && <button className="btn self-end" onClick={() => router.replace(topic ? `/category/${topic}/` : '/browse/', { scroll: false })}><Icon name="close" size={18} />{t('clear')}</button>}
        </div>
        <div role="group" aria-label={t('format')}><p className="mb-1 text-sm font-semibold">{t('format')}</p><div className="flex gap-2 overflow-x-auto pb-2 md:flex-wrap">
          <button className="chip" aria-pressed={!spec.f} onClick={() => set({ f: undefined })}>{t('allFormats')} {base && <span className="text-xs opacity-75">({num(base.length)})</span>}</button>
          {taxonomy.formats.map((f, i) => (perFormat[i] > 0 || spec.f === f) && <button key={f} className="chip" aria-pressed={spec.f === f} onClick={() => set({ f: spec.f === f ? undefined : f })}>{formatName(f, lang)} <span className="text-xs opacity-75">({num(perFormat[i])})</span></button>)}
        </div></div>
      </div>

      {index.error && <div role="alert" className="card p-6"><p>{t('loadError')}</p><button className="btn btn-main mt-3" onClick={index.retry}>{t('retry')}</button></div>}
      {view?.length === 0 && <p className="card p-6">{t('noResults')}</p>}
      {view && <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-x-5 gap-y-7">{view.slice(0, shown).map(v => <VideoCard key={v.vid} v={v} spec={spec} />)}</ul>}
      {view && shown < view.length && <div className="mt-8 text-center"><button ref={more} className="btn" onClick={() => setShown(n => n + PAGE)}>{t('loadMore')}</button></div>}
    </div>
  );
}
function SearchBox({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const { t } = useI18n(), [q, setQ] = useState(value);
  useEffect(() => setQ(value), [value]);
  return <form role="search" className="mt-4 flex max-w-xl gap-2 sm:hidden" onSubmit={e => { e.preventDefault(); onSearch(q.trim()); }}><input type="search" maxLength={100} className="field min-w-0 flex-1" value={q} onChange={e => setQ(e.target.value)} placeholder={t('searchHint')} aria-label={t('searchHint')} /><button className="btn btn-main btn-icon" aria-label={t('search')}><Icon name="search" /></button></form>;
}
