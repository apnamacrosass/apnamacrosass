// The parts of YouTube's official IFrame Player API that the player uses.
export type YTPlayer = { loadVideoById(id: string): void; pauseVideo(): void; destroy(): void };
type YTApi = { Player: new (el: HTMLIFrameElement, o: { events: { onReady?: () => void; onStateChange?: (e: { data: number }) => void; onError?: (e: { data: number }) => void } }) => YTPlayer };
declare global { interface Window { YT?: YTApi; onYouTubeIframeAPIReady?: () => void } }

let api: Promise<YTApi> | null = null;
export function loadYouTube(): Promise<YTApi> {
  return (api ??= new Promise<YTApi>((done, fail) => {
    if (window.YT?.Player) return done(window.YT);
    window.onYouTubeIframeAPIReady = () => done(window.YT!);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { api = null; s.remove(); fail(new Error('YouTube API did not load')); };
    document.head.append(s);
  }));
}
export function embedUrl(vid: string, lang: string) {
  const p = new URLSearchParams({ autoplay: '1', rel: '0', cc_lang_pref: lang, hl: lang, enablejsapi: '1', playsinline: '1', origin: location.origin });
  if (lang !== 'en') p.set('cc_load_policy', '1'); // the language preference only shows when captions are on
  return `https://www.youtube.com/embed/${vid}?${p}`;
}
