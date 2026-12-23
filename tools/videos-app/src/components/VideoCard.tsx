'use client';
import Link from 'next/link';
import { memo } from 'react';
import { formatName, nameOf, taxonomy, thumb, topicIds, type Video } from '@/lib/data';
import { useI18n } from '@/lib/i18n';
import { watchHref, type Spec } from '@/lib/list';
import { useAdd } from './AddToPlaylist';
import { Icon } from './Icon';

export const VideoCard = memo(function VideoCard({ v, spec }: { v: Video; spec: Spec }) {
  const { t, lang } = useI18n(), add = useAdd();
  return (
    <li className="lazybox group relative">
      <Link href={watchHref(spec, { v: v.vid })} prefetch={false} className="block rounded-xl">
        <span className="relative block aspect-video overflow-hidden rounded-xl bg-panel2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(v.vid)} alt="" width={320} height={180} loading="lazy" decoding="async" className="size-full object-cover" />
          <span className="absolute bottom-2 start-2 rounded-md bg-black/80 px-2 py-0.5 text-xs font-semibold text-white">{formatName(taxonomy.formats[v.format], lang)}</span>
        </span>
        <span className="mt-2 line-clamp-2 pe-11 font-semibold leading-snug" dir="auto">{v.title}</span>
        <span className="mt-1 block truncate text-sm text-mute" dir="auto">{v.channel}</span>
        <span className="block truncate text-sm text-mute">{nameOf(topicIds[v.cats[0]], lang)}</span>
      </Link>
      <button className="absolute bottom-10 end-0 grid size-11 place-items-center rounded-lg text-mute hover:bg-panel2 hover:text-ink" aria-label={`${t('addTo')}: ${v.title}`} onClick={() => add({ vid: v.vid, title: v.title })}><Icon name="plus" /></button>
    </li>
  );
});
