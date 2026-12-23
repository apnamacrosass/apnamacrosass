'use client';
import { useEffect, useRef } from 'react';
import { PAUSE } from '@/lib/speak';
import { embedUrl, loadYouTube, type YTPlayer } from '@/lib/youtube';

/**
 * One iframe for the whole playlist. The next video is loaded into the same player, because phones
 * block autoplay in a newly created one. If YouTube's API is blocked, videos still play, one by one.
 */
export function Player({ vid, lang, title, onEnd, onError }: { vid: string; lang: string; title: string; onEnd: () => void; onError: () => void }) {
  const box = useRef<HTMLDivElement>(null), player = useRef<YTPlayer | null>(null), frame = useRef<HTMLIFrameElement | null>(null);
  const playing = useRef(''), wanted = useRef(vid), cb = useRef({ onEnd, onError });
  cb.current = { onEnd, onError }; wanted.current = vid;

  useEffect(() => {
    let live = true;
    const f = document.createElement('iframe');
    f.src = embedUrl(wanted.current, lang); playing.current = wanted.current;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin'; f.className = 'absolute inset-0 size-full border-0';
    box.current!.replaceChildren(f); frame.current = f;
    loadYouTube().then(YT => {
      if (!live) return;
      const p = new YT.Player(f, { events: {
        onReady: () => { if (!live) return; player.current = p; if (playing.current !== wanted.current) { playing.current = wanted.current; p.loadVideoById(wanted.current); } },
        onStateChange: e => { if (live && e.data === 0) cb.current.onEnd(); },
        onError: () => { if (live) cb.current.onError(); },
      } });
    }, () => { /* the plain embed keeps working, without auto-advance */ });
    return () => { live = false; player.current = null; f.remove(); };
  }, [lang]);
  useEffect(() => {
    if (playing.current === vid) return;
    if (player.current) { playing.current = vid; player.current.loadVideoById(vid); }
    else if (frame.current && !window.YT?.Player) { playing.current = vid; frame.current.src = embedUrl(vid, lang); }
  }, [vid, lang]);
  useEffect(() => { const on = () => player.current?.pauseVideo(); addEventListener(PAUSE, on); return () => removeEventListener(PAUSE, on); }, []);
  useEffect(() => { if (frame.current) frame.current.title = title; }, [title, lang]);
  return <div ref={box} className="relative aspect-video w-full overflow-hidden rounded-xl bg-black" />;
}
