'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { thumb, type Video } from '@/lib/data';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';

const ROW = 76;
/** Draws only the rows in view, so a queue of 6,454 videos scrolls as fast as one of ten. */
export function Queue({ list, at, onPick }: { list: Video[]; at: number; onPick: (i: number) => void }) {
  const { t, num } = useI18n(), box = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0), [h, setH] = useState(600);
  useLayoutEffect(() => { const el = box.current!; const ro = new ResizeObserver(() => setH(el.clientHeight)); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => { const el = box.current!; el.scrollTop = Math.max(0, at * ROW - ROW); setTop(el.scrollTop); }, [at, list]);
  const from = Math.max(0, Math.floor(top / ROW) - 4), to = Math.min(list.length, Math.ceil((top + h) / ROW) + 4);
  return (
    <div ref={box} onScroll={e => setTop(e.currentTarget.scrollTop)} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <ol className="relative" style={{ height: list.length * ROW }}>
        {list.slice(from, to).map((v, k) => {
          const i = from + k, on = i === at;
          return (
            <li key={v.vid} aria-setsize={list.length} aria-posinset={i + 1} className="absolute inset-x-0" style={{ top: i * ROW, height: ROW }}>
              <button onClick={() => onPick(i)} aria-current={on ? 'true' : undefined} className="flex size-full items-center gap-3 border-s-4 border-transparent px-2 text-start hover:bg-panel2 aria-[current]:border-acc aria-[current]:bg-panel2">
                <span className="grid w-8 flex-none place-items-center text-xs text-mute">{on ? <span className="text-acc" title={t('nowPlaying')}><Icon name="play" size={20} /></span> : num(i + 1)}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(v.vid)} alt="" width={100} height={56} loading="lazy" decoding="async" className="h-14 w-25 flex-none rounded-md bg-panel2 object-cover" />
                <span className="min-w-0 flex-1"><span className={`line-clamp-2 text-sm leading-snug ${on ? 'font-bold' : 'font-medium'}`} dir="auto">{v.title}</span><span className="block truncate text-xs text-mute" dir="auto">{v.channel}</span></span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
