'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatName, loadDetail, loadTranslation, nameOf, STANCES, taxonomy, topicIds, type Detail, type Index, type Mention, type Video } from '@/lib/data';
import { useLoad } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { speak, stopSpeaking } from '@/lib/speak';
import { LANG_NAMES } from '@/i18n/ui';
import { useAdd } from './AddToPlaylist';
import { Icon } from './Icon';
import { VideoCard } from './VideoCard';

export function VideoInfo({ v, index }: { v: Video; index: Index }) {
  const { t, lang } = useI18n(), add = useAdd();
  const d = useLoad(useCallback(() => loadDetail(v.row), [v.row])), [all, setAll] = useState(false);
  return (
    <article className="mt-4">
      <h1 className="text-2xl font-bold leading-tight" dir="auto">{v.title}</h1>
      <p className="mt-1 text-mute"><bdi>{v.channel}</bdi>{v.people > 0 && <> · {t('recommenders', { n: v.people })}</>}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn" onClick={() => add({ vid: v.vid, title: v.title })}><Icon name="plus" />{t('addTo')}</button>
        <a className="btn" href={`https://www.youtube.com/watch?v=${v.vid}`} target="_blank" rel="noopener">{t('watchOnYouTube')}</a>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">{v.cats.map(c => <li key={c}><Link className="chip h-auto whitespace-normal py-1" href={`/category/${topicIds[c]}/`}>{nameOf(topicIds[c], lang)}</Link></li>)}<li><Link className="chip" href={`/browse/?f=${taxonomy.formats[v.format]}`}>{formatName(taxonomy.formats[v.format], lang)}</Link></li></ul>
      {d.error && <div role="alert" className="card mt-4 p-4"><p>{t('loadError')}</p><button className="btn mt-2" onClick={d.retry}>{t('retry')}</button></div>}
      {!d.data && !d.error && <p className="mt-4 text-mute">{t('loading')}</p>}
      {d.data && <>
        <VoiceHelp />
        <Summary key={`${v.vid}-${lang}`} row={v.row} d={d.data} />
        <h2 className="mt-8 text-xl font-bold">{t('quotes')}</h2>
        <ul className="mt-3 grid gap-3">{(all ? d.data.m : d.data.m.slice(0, 4)).map(m => <Comment key={`${v.vid}-${m[0]}`} m={m} />)}</ul>
        {d.data.m.length > 4 && <button className="btn mt-3" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('showLess') : t('showAll', { n: d.data.m.length })}</button>}
        {d.data.r.length > 0 && <><h2 className="mt-8 text-xl font-bold">{t('related')}</h2><ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-5">{d.data.r.slice(0, 8).map(r => <VideoCard key={r} v={index.videos[r]} spec={{ c: topicIds[index.videos[r].cats[0]] }} />)}</ul></>}
      </>}
    </article>
  );
}
function Comment({ m: [id, author, month, story, stance, text] }: { m: Mention }) {
  const { t } = useI18n(), long = text.length > 320, [open, setOpen] = useState(false);
  return (
    <li className="card p-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mute"><span className="rounded-md bg-panel2 px-2 py-0.5 font-semibold text-ink">{t(STANCES[stance])}</span><bdi className="font-semibold">{author}</bdi><span dir="ltr">{month}</span></p>
      <p className="mt-2 whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]" dir="ltr" lang="en">{long && !open ? `${text.slice(0, 300).trimEnd()}…` : text}</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">{long && <button className="min-h-11 font-semibold text-link" aria-expanded={open} onClick={() => setOpen(!open)}>{t(open ? 'showLess' : 'readMore')}</button>}<a className="inline-flex min-h-11 items-center text-link underline underline-offset-4" href={`https://news.ycombinator.com/item?id=${id}`} target="_blank" rel="noopener nofollow" title={story}>{t('readOnHn')}</a></p>
    </li>
  );
}

/** Shows and reads the summary in the chosen language. The English original is one press away. */
function Summary({ row, d }: { row: number; d: Detail }) {
  const { t, lang } = useI18n();
  const tr = useLoad(useMemo(() => (lang === 'en' ? null : () => loadTranslation(lang, row)), [lang, row]));
  const [original, setOriginal] = useState(false), [voice, setVoice] = useState<'idle' | 'on' | 'none'>('idle');
  useEffect(() => stopSpeaking, []);
  const local = lang !== 'en' && !original && tr.data, l = local ? lang : 'en', dir = local ? undefined : 'ltr';
  const [s, w, q] = local || [d.s, d.w, d.q?.[0] ?? ''];
  const stop = () => { stopSpeaking(); setVoice('idle'); };
  const listen = async () => {
    if (voice === 'on') return stop();
    setVoice('on');
    setVoice((await speak(`${s} ${w}`, l)) === 'novoice' ? 'none' : 'idle');
  };
  if (lang !== 'en' && !tr.data && !tr.error) return <p className="mt-4 text-mute">{t('loading')}</p>;
  return (
    <>
      <div className="card mt-4 p-4 leading-relaxed">
        <h2 className="font-bold">{t('summary')}</h2><p dir={dir} lang={l}>{s}</p>
        <h2 className="mt-3 font-bold">{t('why')}</h2><p dir={dir} lang={l}>{w}</p>
        <p className="mt-3 flex flex-wrap items-center gap-3">
          <button className="btn btn-main" aria-pressed={voice === 'on'} onClick={listen}><Icon name={voice === 'on' ? 'close' : 'sound'} />{t(voice === 'on' ? 'stopVoice' : l === lang ? 'listen' : 'listenEn')}</button>
          {tr.data && <button className="btn" aria-pressed={original} onClick={() => { stop(); setOriginal(!original); }}><Icon name="globe" />{t(original ? 'translate' : 'original')}</button>}
          {lang !== 'en' && <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://translate.google.com/?sl=en&tl=${lang}&op=translate&text=${encodeURIComponent(`${d.s}\n\n${d.w}`)}`}>{t('translateGoogle')} ↗</a>}
        </p>
        <p role="status" className="mt-2 text-sm text-mute">{voice === 'none' ? t('noVoice') : local ? t('byMachine') : ''}</p>
      </div>
      {d.q && <blockquote className="mt-4 border-s-4 border-acc ps-4 text-lg"><p dir={dir} lang={l}>“{q || d.q[0]}”</p><a className="mt-1 inline-flex min-h-11 items-center text-sm text-link underline underline-offset-4" href={`https://news.ycombinator.com/item?id=${d.q[1]}`} target="_blank" rel="noopener nofollow">Hacker News, {d.q[2]}</a></blockquote>}
    </>
  );
}
/** YouTube, not this site, holds the dubbed voices, and gives no official way to choose one from here. */
function VoiceHelp() {
  const { t, lang } = useI18n();
  return <details className="card mt-4 px-4"><summary className="flex min-h-12 items-center gap-2 font-semibold"><Icon name="sound" />{t('voiceTitle', { l: LANG_NAMES[lang] })}</summary><p className="pb-4 leading-relaxed text-mute">{t('voiceHelp', { l: LANG_NAMES[lang] })}</p></details>;
}
