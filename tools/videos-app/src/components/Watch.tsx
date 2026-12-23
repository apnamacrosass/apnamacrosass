'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatName, loadIndex, loadTags, nameOf } from '@/lib/data';
import { useLoad } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { applyFormat, readSpec, selectBase, shuffled, toQuery, type Spec } from '@/lib/list';
import { usePlaylists } from '@/lib/playlists';
import { SITE } from '@/lib/site';
import { Icon } from './Icon';
import { Player } from './Player';
import { Queue } from './Queue';
import { VideoInfo } from './VideoInfo';

const SKIP_MS = 5000;

export function Watch() {
  const { t, lang } = useI18n(), params = useSearchParams(), playlists = usePlaylists();
  const key = JSON.stringify(readSpec(k => params.get(k))), spec = useMemo<Spec>(() => JSON.parse(key), [key]);
  const seed = Number(params.get('r')) || 0, v = params.get('v') ?? '';
  const index = useLoad(loadIndex), tags = useLoad(spec.q ? loadTags : null);
  const own = spec.p ? playlists.find(p => p.id === spec.p) : undefined;
  const ordered = useMemo(() => {
    if (!index.data || (spec.q && !tags.data && !tags.error)) return null;
    if (spec.p) return (own?.vids ?? []).flatMap(id => index.data!.byId.get(id) ?? []);
    return applyFormat(selectBase(index.data, spec, tags.data, lang), spec);
  }, [index.data, tags.data, tags.error, spec, own, lang]);
  const list = useMemo(() => ordered && (seed ? shuffled(ordered, seed) : ordered), [ordered, seed]);

  const found = list ? list.findIndex(x => x.vid === v) : -1;
  // A shared link may name a video that is not in the list: play it, then go on with the list.
  const video = found >= 0 ? list![found] : (v && index.data?.byId.get(v)) || list?.[0], at = found >= 0 ? found : video === list?.[0] ? 0 : -1;
  const [auto, setAuto] = useState(true), [status, setStatus] = useState<'' | 'error' | 'end'>('');
  useEffect(() => { try { setAuto(localStorage.getItem('apnama-videos-auto') !== '0'); } catch { /* on */ } }, []);
  useEffect(() => setStatus(''), [video?.vid]);

  const go = useCallback((i: number, push = false) => {
    const x = list?.[i]; if (!x) return;
    history[push ? 'pushState' : 'replaceState'](null, '', toQuery(spec, { r: seed ? String(seed) : undefined, v: x.vid }));
  }, [list, spec, seed]);
  const last = !list || at >= list.length - 1;
  const onEnd = useCallback(() => { if (!auto) return; if (last) setStatus('end'); else go(at + 1); }, [auto, last, go, at]);
  useEffect(() => { if (status !== 'error' || !auto || last) return; const id = setTimeout(() => go(at + 1), SKIP_MS); return () => clearTimeout(id); }, [status, auto, last, go, at]);
  useEffect(() => { if (video) document.title = `${video.title} | ${SITE}`; }, [video]);

  if (index.error) return <div role="alert" className="card mx-auto max-w-xl p-6"><p>{t('loadError')}</p><button className="btn btn-main mt-3" onClick={index.retry}>{t('retry')}</button></div>;
  if (!list) return <p className="text-mute" role="status">{t('loading')}</p>;
  if (!video) return <div className="card mx-auto max-w-xl p-6"><h1 className="text-xl font-bold">{t(own ? 'emptyList' : 'notFound')}</h1><Link className="btn btn-main mt-4" href={spec.p ? '/playlists/' : '/categories/'}>{t(spec.p ? 'myPlaylists' : 'categories')}</Link></div>;

  const name = own?.name ?? ([spec.q && `“${spec.q}”`, spec.c && nameOf(spec.c, lang), spec.f && formatName(spec.f, lang)].filter(Boolean).join(' · ') || t('allVideos'));
  const toggleShuffle = () => history.replaceState(null, '', toQuery(spec, { r: seed ? undefined : String(1 + Math.floor(Math.random() * 1e9)), v: video.vid }));
  const toggleAuto = () => setAuto(a => { try { localStorage.setItem('apnama-videos-auto', a ? '0' : '1'); } catch { /* this visit */ } return !a; });
  return (
    <div className="mx-auto grid max-w-[1700px] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,410px)]">
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <Player vid={video.vid} lang={lang} title={video.title} onEnd={onEnd} onError={() => setStatus('error')} />
        <p role="status" className={status ? 'mt-3 rounded-lg bg-panel2 p-3' : ''}>{status === 'error' ? <>{t('videoError')} {auto && !last && t('skipping')}</> : status === 'end' ? t('endOfList') : ''}</p>
      </div>
      <section aria-label={t('queue')} className="card flex h-[27rem] flex-col overflow-hidden lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[calc(100dvh-6rem)]">
        <div className="border-b border-line p-3">
          <h2 className="truncate text-lg font-bold" dir="auto">{name}</h2>
          <p className="text-sm text-mute">{at >= 0 ? t('position', { i: at + 1, n: list.length }) : t('videos', { n: list.length })}</p>
          <div className="mt-2 flex items-center gap-2">
            <button className="btn btn-icon" aria-label={t('previous')} title={t('previous')} disabled={at <= 0} onClick={() => go(at - 1)}><Icon name="prev" flip /></button>
            <button className="btn btn-main flex-1" disabled={last} onClick={() => go(at + 1)}>{t('next')}<Icon name="next" flip /></button>
            <button className="btn btn-icon aria-pressed:border-acc aria-pressed:text-acc" aria-label={t('shuffle')} title={t('shuffle')} aria-pressed={!!seed} onClick={toggleShuffle}><Icon name="shuffle" /></button>
          </div>
          <button role="switch" aria-checked={auto} onClick={toggleAuto} className="mt-1 flex min-h-11 w-full items-center justify-between gap-3 text-sm font-semibold"><span>{t('autoAdvance')}</span><span className="flex items-center gap-2"><span className="text-mute">{t(auto ? 'on' : 'off')}</span><span aria-hidden="true" className={`flex h-6 w-11 rounded-full p-0.5 ${auto ? 'justify-end bg-acc' : 'justify-start bg-line'}`}><span className="size-5 rounded-full bg-white shadow" /></span></span></button>
        </div>
        <Queue list={list} at={at} onPick={i => go(i, true)} />
      </section>
      <div className="min-w-0 lg:col-start-1 lg:row-start-2"><VideoInfo key={video.vid} v={video} index={index.data!} /></div>
    </div>
  );
}
