// The sound of our recorded voices: one sound element for the whole page, and small pieces cut out of the long recordings.
//
// One element, because phones let a page speak only through an element that a finger has started.
// Small pieces, because a jump inside a long file fails on some phones: in Safari a file that has to begin in the middle says "playing" and stays silent.
// A piece is a sound of its own that starts at its beginning, and only the seconds that are heard are loaded.
// All recordings of this site have the same form (tools/say/make.py): mp3, 32 kbit/s, 24 kHz, one channel. So 96 bytes are always 24 milliseconds.
const FRAME = 96, TICK = 0.024, HEAD = 345, LATE = 0.046, BLOCK = 32768;                                        // HEAD: names and rights at the start of a file; LATE: an mp3 answers a little later
const kept = new Map(), long = new Map(), wait = ms => new Promise(ok => { setTimeout(ok, ms); });

// 32 KB of a file, about 8 seconds. Asked for once, then kept for the next sentence.
function block(src, n) {
  const id = `${src}#${n}`, have = kept.get(src) ?? kept.get(id); if (have) return have;
  const from = n * BLOCK, asked = fetch(src, { headers: { Range: `bytes=${from}-${from + BLOCK - 1}` } }).then(async r => {
    if (r.status === 416) return { from, bytes: new Uint8Array(0) }; if (!r.ok) throw new Error(`${r.status} ${src}`);
    const bytes = new Uint8Array(await r.arrayBuffer()); if (r.status === 206) { long.set(src, +(r.headers.get('content-range') ?? '').split('/')[1] || 0); return { from, bytes }; }
    const whole = { from: 0, bytes }; kept.set(src, Promise.resolve(whole)); return whole;                      // a server that only sends whole files
  });
  kept.set(id, asked); asked.catch(() => kept.delete(id)); if (kept.size > 48) kept.delete(kept.keys().next().value); return asked;
}
const begins = (b, i) => b[i] === 0xff && b[i + 1] === 0xf3 && (b[i + 2] & 0xfc) === 0x44;                     // the first bytes of every 24 milliseconds
// { src, from, to } in seconds → the piece as a Blob. It begins and ends in the pause around the words.
export async function clip({ src, from, to }) {
  const a = Math.max(HEAD, HEAD + (Math.floor((from + LATE - 0.03) / TICK) - 4) * FRAME), z = HEAD + (Math.ceil((to + LATE + 0.06) / TICK) + 1) * FRAME, first = Math.floor(a / BLOCK), last = Math.floor(z / BLOCK);
  const asked = []; for (let n = first; n <= last; n++) asked.push(block(src, n)); const got = await Promise.all(asked), out = new Uint8Array(z - a); let p = 0;
  for (const g of got) { const part = g.bytes.subarray(Math.max(0, a + p - g.from), Math.max(0, z - g.from)); out.set(part, p); p += part.length; }
  let s = 0; while (s < FRAME && !(begins(out, s) && begins(out, s + FRAME))) s++;
  if (s === FRAME) throw new Error(`not the usual sound file: ${src}`);
  if ((last + 1) * BLOCK < (long.get(src) ?? 0)) block(src, last + 1).catch(() => {});                          // what comes next is on its way before it is needed
  return new Blob([out.subarray(s, s + Math.floor((p - s) / FRAME) * FRAME)], { type: 'audio/mpeg' });
}
export function wav(samples, hz) {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2)), put = (i, s) => [...s].forEach((c, k) => v.setUint8(i + k, c.charCodeAt(0)));
  put(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true)); return new Blob([v], { type: 'audio/wav' });
}

const audio = window.apnamaSound ?? new Audio(); audio.preload = 'auto'; let now = null, touched = false;            // the speaker button of the page has made it already (js/hear.js)
// Called inside the press: a moment of silence, so that the element may speak later, when the sound has arrived.
export function touch() {
  if (touched || audio.begun) return; touched = true; const src = URL.createObjectURL(wav(new Float32Array(400), 8000)); audio.src = audio.of = src;
  audio.play().catch(e => { if (e.name !== 'AbortError') touched = false; }).finally(() => URL.revokeObjectURL(src));
}
export const quiet = () => { now?.end('stop'); audio.pause(); };
export const state = () => !now ? '' : audio.paused || audio.readyState < 3 ? 'waiting' : 'on';
export const pause = on => { if (!now) return false; now.held = on; if (on) audio.pause(); else audio.play().catch(() => now?.end('stop')); return true; };
// Plays a Blob from its beginning to its end: 'end', 'stop' (something else began, headphones pulled out), 'blocked' (the browser wants a press first) or 'lost' (it cannot play it, or it stands still).
export function play(sound, rate = 1) { now?.end('stop'); const src = URL.createObjectURL(sound); return run(src, { rate, over: () => URL.revokeObjectURL(src) }); }
// Plays a whole file as it comes over the line, and waits as long as something still comes. going: the press has started it already, so it is not started again. from: the second to begin at.
export function stream(src, { going = false, from = 0 } = {}) {
  now?.end('stop'); if (going && audio.of === src && audio.ended) return Promise.resolve('end');
  if (from) audio.addEventListener('loadedmetadata', () => { audio.currentTime = from; }, { once: true });      // not earlier: Safari would stay silent
  return run(src, { going, patience: 30000 });
}
export const place = () => audio.currentTime;
function run(src, { rate = 1, going = false, patience = 2600, over = () => {} }) {
  return new Promise(done => {
    const born = performance.now(); let timer = 0, place = -1, moved = born, looked = born;
    const me = now = { held: false, end(how) { if (now !== me) return; now = null; clearInterval(timer); audio.onended = audio.onprogress = null; if (how !== 'end') audio.pause(); over(); done(how); } };
    if (!going || audio.of !== src || audio.error) audio.src = audio.of = src; audio.onprogress = () => { moved = performance.now(); }; audio.defaultPlaybackRate = audio.playbackRate = rate; audio.onended = () => me.end('end');
    timer = setInterval(() => {
      const t = performance.now(); if (me.held || audio.currentTime !== place || t - looked > 1500) { place = audio.currentTime; moved = t; } looked = t; if (me.held) return;   // a phone that slept is not a sound that stands still
      if (audio.ended) me.end('end'); else if (audio.error) me.end('lost'); else if (audio.paused && t - born > 400) me.end('stop'); else if (t - moved > patience) me.end('lost');
    }, 120);
    audio.play().catch(e => { if (e.name !== 'AbortError') me.end(e.name === 'NotAllowedError' ? 'blocked' : 'lost'); });
  });
}
// The piece of a recording, at the latest after eight seconds: then another voice should speak, if there is one.
export const recording = (piece, ms = 8000) => Promise.race([clip(piece), wait(ms).then(() => { throw new Error('too slow'); })]);
