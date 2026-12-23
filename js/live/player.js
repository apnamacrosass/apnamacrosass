// A YouTube video that the page can steer: play, pause, speed, sound. It talks to YouTube's own embedded
// player by messages, so no script from YouTube runs in this page. Nothing is ever drawn over the video.
const HOST = 'https://www.youtube-nocookie.com', RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
export function player(box, { onState = () => {}, onFail = () => {} } = {}) {
  let frame = null, ready = false, hello = 0, state = -1, wanted = {}, sent = {};
  const post = m => frame?.contentWindow?.postMessage(JSON.stringify(m), HOST), cmd = (func, ...args) => post({ event: 'command', func, args });
  const sync = () => {
    if (!ready) return;
    if (wanted.play !== undefined && wanted.play !== sent.play) { cmd(wanted.play ? 'playVideo' : 'pauseVideo'); sent.play = wanted.play; }
    if (wanted.rate !== undefined && wanted.rate !== sent.rate) { cmd('setPlaybackRate', wanted.rate); sent.rate = wanted.rate; }
    if (wanted.sound !== undefined && wanted.sound !== sent.sound) { if (wanted.sound) { cmd('unMute'); cmd('setVolume', wanted.sound); } else cmd('mute'); sent.sound = wanted.sound; }
  };
  const hear = e => {
    if (e.origin !== HOST || e.source !== frame?.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
    if (!ready) { ready = true; clearInterval(hello); sync(); }
    if (d.event === 'onError') onFail(Number(d.info));
    const s = d.event === 'onStateChange' ? d.info : d.info?.playerState; if (typeof s === 'number' && s !== state) { state = s; onState(s); }
  };
  addEventListener('message', hear);
  return {
    load(id, title, start = 0) {
      clearInterval(hello); ready = false; state = -1; sent = {}; frame?.remove();
      frame = document.createElement('iframe'); frame.title = title; frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true; frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = `${HOST}/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1&start=${start | 0}&origin=${encodeURIComponent(location.origin)}`;
      frame.onload = () => { let n = 0; const hi = () => { post({ event: 'listening', id: 1, channel: 'widget' }); if (++n > 40) clearInterval(hello); }; clearInterval(hello); hi(); hello = setInterval(hi, 250); };
      box.replaceChildren(frame);
    },
    play(on) { wanted.play = on; sync(); },
    rate(r) { wanted.rate = RATES.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a); sync(); },
    sound(v) { wanted.sound = v; sync(); },
    get answers() { return ready; }, get state() { return state; },
    stop() { clearInterval(hello); frame?.remove(); frame = null; ready = false; wanted = {}; sent = {}; },
  };
}
// A YouTube address or id, as people paste it.
export function videoId(t) { t = t.trim(); if (/^[\w-]{11}$/.test(t)) return t; try { const u = new URL(t), h = u.hostname.replace(/^(www|m|music)\./, ''); const id = h === 'youtu.be' ? u.pathname.slice(1) : /^youtube(-nocookie)?\.com$/.test(h) ? u.searchParams.get('v') ?? u.pathname.match(/^\/(?:embed|live|shorts)\/([\w-]{11})/)?.[1] : null; return /^[\w-]{11}$/.test(id ?? '') ? id : null; } catch { return null; } }
