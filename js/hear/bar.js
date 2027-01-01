// The player at the bottom edge: reads the introduction of the page (recorded), then the page itself, sentence by sentence.
// It marks what it reads, says which voice is speaking, and helps when somebody hears nothing: a page cannot know how loud a phone is.
import { book, learn, read, whole, soon, place, hush, hold, voice, siteVoice, touch } from '../say.js';
import { sentences } from './text.js';
import { RECORDED } from './recorded.js';

const T = {
  en: { name: 'Voice of this page', go: 'Go on', hold: 'Pause', next: 'Next', other: 'हिन्दी', none: 'No sound?', shut: 'Close the voice', loading: 'Getting the voice …', slow: 'Slow connection. The voice is on its way …', recording: 'Recorded computer voice', device: 'Voice of your device', site: 'Small voice of this website', paused: 'Paused', done: 'That was the whole page.',
    intro: 'That was the introduction. Press Next to hear the page.', blocked: 'Press “Go on”, then the voice may speak.', lost: 'No voice for this part here. Press Next.', hint: 'Hear nothing? Press the volume key up now.', help: 'You hear nothing?', tips: ['Press the volume key up while the voice speaks. The voice uses the volume for music, not the one for ringing. On silent or vibrate it is often at zero.', 'Are earphones, a speaker or a car connected by Bluetooth? Then the sound goes there.', 'In Chrome: three dots, Settings, Site settings, Sound. It must be allowed.', 'Did you open this page inside another app? Choose “Open in Chrome” in its menu.'],
    test: 'Play the sound test', three: 'Number three.', testing: 'Listen: one, two, three.', ways: ['sound file', 'sound mixer', 'voice of your device'], sent: 'sent', failed: 'did not work', heard: 'Which numbers did you hear? None: the music volume of the phone is at zero, or the sound goes to Bluetooth. Some: tell us which ones, with the line below.', look: 'This site has a newer version. Load it', own: 'Use the voice of this website, not the one of my device', ownWhy: 'For phones where the test can be heard, but not the page.', all: 'Speak on every page that I open', call: 'Tap to hear this page · सुनिए' },
  hi: { name: 'इस पेज की आवाज़', go: 'आगे बोलिए', hold: 'रोकिए', next: 'अगला', other: 'English', none: 'आवाज़ नहीं?', shut: 'आवाज़ बंद कीजिए', loading: 'आवाज़ आ रही है …', slow: 'इंटरनेट धीमा है। आवाज़ आ रही है …', recording: 'रिकॉर्ड की हुई कंप्यूटर आवाज़', device: 'आपके फ़ोन की आवाज़', site: 'इस वेबसाइट की छोटी आवाज़', paused: 'रुका हुआ', done: 'पूरा पेज हो गया।',
    intro: 'परिचय पूरा हुआ। पेज इंग्लिश में है, सुनने के लिए “अगला” दबाइए।', blocked: '“आगे बोलिए” दबाइए, तब आवाज़ आएगी।', lost: 'इस हिस्से की आवाज़ यहाँ नहीं है। “अगला” दबाइए।', hint: 'कुछ सुनाई नहीं दे रहा? अभी वॉल्यूम का + बटन दबाइए।', help: 'कुछ सुनाई नहीं दे रहा?', tips: ['जब आवाज़ बोल रही हो, तब वॉल्यूम का + बटन दबाइए। यह गाने वाला वॉल्यूम है, घंटी वाला नहीं। साइलेंट या वाइब्रेट पर यह अक्सर शून्य रहता है।', 'क्या ब्लूटूथ से ईयरफ़ोन, स्पीकर या गाड़ी जुड़ी है? तब आवाज़ वहाँ जाती है।', 'क्रोम में: तीन बिंदु, सेटिंग, साइट सेटिंग, साउंड। यह चालू होना चाहिए।', 'क्या यह पेज किसी दूसरे ऐप के अंदर खुला है? उसके मेन्यू में “क्रोम में खोलें” चुनिए।'],
    test: 'आवाज़ की जाँच कीजिए', three: 'नंबर तीन।', testing: 'सुनिए: एक, दो, तीन।', ways: ['साउंड फ़ाइल', 'साउंड मिक्सर', 'आपके फ़ोन की आवाज़'], sent: 'भेजी गई', failed: 'नहीं चली', heard: 'कौन से नंबर सुनाई दिए? एक भी नहीं: फ़ोन में गाने वाला वॉल्यूम शून्य पर है, या आवाज़ ब्लूटूथ पर जा रही है। कुछ नंबर: हमें बताइए कौन से, नीचे वाली लाइन के साथ।', look: 'इस साइट का नया वर्शन आ गया है। खोलिए', own: 'फ़ोन की नहीं, इस वेबसाइट की आवाज़ इस्तेमाल कीजिए', ownWhy: 'उन फ़ोन के लिए जहाँ जाँच सुनाई देती है, पर पेज नहीं।', all: 'जो भी पेज खोलूँ, उस पर बोलिए', call: 'यह पेज सुनने के लिए दबाइए' },
};
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(`apnama-voice-${k}`); if (v === null) localStorage.removeItem(`apnama-voice-${k}`); else localStorage.setItem(`apnama-voice-${k}`, v); } catch { /* no storage: only for this page */ } return null; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, by = s => bar.querySelector(`[data-h=${s}]`);
let where = '', page = 'index', lang = keep('lang') ?? (/^hi/i.test(navigator.language) ? 'hi' : 'en'), bar = null, from = null, style = null, words = null, coming = null;      // coming: the sentence to fetch while the first words are heard
let list = [], at = 0, run = 0, state = '', marked = null, moved = 0, beat = 0, short = false, spoke = -1e4, since = 0, telling = false;   // telling: the first words are heard, one sound file that the press has started

export const about = name => { page = name; };
const own = () => page === 'entry' ? `entry-${location.pathname.split('/').pop().replace(/\.html$/, '')}` : page;                  // every page of the engineering part has a recording of its own
const t = () => T[lang];

// ---------- the player ----------
const dress = () => style ??= document.querySelector('link[href*="css/hear.css"]') ? Promise.resolve() : new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/hear.css', import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });
const flip = e => e.classList.toggle('flip', !!document.querySelector('link[href*="css/lab.css"]'));                       // the first page turns all colours round for White
async function build() {
  await dress(); bar = document.createElement('section'); bar.className = 'hearbar'; bar.hidden = true; flip(bar);
  bar.innerHTML = `<div class="hb-help" data-h="help" hidden><h2 data-t="help"></h2><button type="button" class="hb-test" data-do="test" data-t="test"></button><ol class="hb-count">${[1, 2, 3].map(n => `<li><b>${n}</b><span></span><i></i></li>`).join('')}</ol><p class="hb-say" data-h="testing" role="status"></p><p class="hb-facts" data-h="facts"></p>
    <ol class="hb-tips">${'<li></li>'.repeat(4)}</ol><label><input type="checkbox" data-do="own"><span><b data-t="own"></b><small data-t="ownWhy"></small></span></label></div>
    <div class="hb-now"><span class="hb-line" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><p data-h="text"></p><button type="button" class="hb-x" data-do="shut"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p class="hb-who" data-h="who" role="status"></p>
    <div class="hb-keys"><button type="button" class="hb-main" data-do="hold"></button><button type="button" data-do="next" data-t="next"></button><button type="button" data-do="lang" data-t="other"></button><button type="button" data-do="help" data-t="none" aria-expanded="false"></button></div>
    <label class="hb-all"><input type="checkbox" data-do="all"><span data-t="all"></span></label>`;
  document.body.append(bar); bar.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do]?.(b); }); bar.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
  for (const n of ['wheel', 'touchmove']) addEventListener(n, e => { if (!bar.contains(e.target)) moved = performance.now(); }, { passive: true });
  write();
}
function write() {
  bar.lang = lang; bar.setAttribute('aria-label', t().name); bar.querySelectorAll('[data-t]').forEach(e => { e.textContent = t()[e.dataset.t]; }); bar.querySelectorAll('.hb-tips li').forEach((e, i) => { e.textContent = t().tips[i]; }); bar.querySelectorAll('.hb-count span').forEach((e, i) => { e.textContent = t().ways[i]; });
  bar.querySelector('.hb-x').setAttribute('aria-label', t().shut); bar.querySelector('[data-do=lang]').lang = lang === 'en' ? 'hi' : 'en'; bar.querySelector('[data-do=own]').checked = siteVoice(); bar.querySelector('[data-do=all]').checked = keep('always') === '1'; paint();
}
function paint() {
  if (!bar) return; let who = state === 'on' ? voice() || 'loading' : state; const now = performance.now(); if (state === 'on' && who !== 'loading') spoke = now; else if (who === 'loading' && now - spoke < 900) who = bar.dataset.who;   // the short pause between two sentences
  since = who === 'loading' ? since || now : 0; bar.dataset.state = state; bar.dataset.who = who; by('who').textContent = since && now - since > 4000 ? t().slow : state === 'on' && who !== 'loading' && +(keep('used') ?? 0) <= 4 ? `${t()[who]}. ${t().hint}` : t()[who] ?? '';
  bar.querySelector('[data-do=hold]').textContent = state === 'on' ? t().hold : t().go; document.querySelectorAll('.hearbtn').forEach(b => { b.classList.toggle('on', state === 'on'); b.setAttribute('aria-pressed', String(state === 'on')); });
}
const device = () => { const u = navigator.userAgent, app = /; wv\)|FBAN|FBAV|Instagram|Line\//.test(u) ? 'inside another app' : matchMedia('(display-mode: standalone)').matches ? 'installed' : 'browser'; return [/(?:SamsungBrowser|EdgA|OPR|CriOS|FxiOS|Firefox|Chrome|Version)\/\d+/.exec(u)?.[0], /Android [\d.]+|iPhone OS \d+|Windows NT|Mac OS X|Linux/.exec(u)?.[0], app].filter(Boolean).join(', '); };
const room = () => { document.body.style.paddingBottom = bar && !bar.hidden && getComputedStyle(document.body).overflowY !== 'hidden' ? `${bar.offsetHeight + 12}px` : ''; };
function mark(e) {
  if (marked === e) return; marked?.classList.remove('hear-now'); marked = e; if (!e) return; e.classList.add('hear-now');
  const r = e.getBoundingClientRect(), low = innerHeight - bar.offsetHeight - 16; if ((r.top < 76 || r.bottom > low) && performance.now() - moved > 5000) e.scrollIntoView({ block: r.height > low - 90 ? 'start' : 'center', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}

// ---------- what is read ----------
const hello = (name, file = 1) => new URL(`../../audio/say/hello/${name}-${lang}${file > 1 ? `-${file}` : ''}.mp3`, import.meta.url).href;
// The introduction of this page: { en: [[text, from, to, file], …], hi: […] }. File 1 holds the first words, file 2 the rest. A weak line gets three chances, and the next press three more.
async function say() {
  for (let n = 1; !words && n < 4; n++) {
    try { const r = await fetch(new URL(`../../data/say/hello/${page}.json`, import.meta.url)); words = r.status === 404 ? {} : r.ok ? await r.json() : null; } catch { /* once more */ } if (!words && n < 3) await new Promise(ok => { setTimeout(ok, n * 600); });
  }
  return words ?? {};
}
async function gather(greeting, going) {
  where = location.pathname; const intro = ((await say())[lang] ?? []).map(([text, from, to, file]) => { learn(text, lang, { src: hello(page, file), from, to }); return { text, lang, piece: -1, from: file === 1 ? from : undefined }; }); short = greeting;
  const body = greeting ? [] : sentences(); list = [...intro, ...body];
  // somebody who has scrolled down wants to hear what is on the screen now
  const here = !going && lang !== 'hi' && scrollY > innerHeight * 0.8 ? list.findIndex(s => s.el && s.el.getBoundingClientRect().bottom > 90 && s.el.getBoundingClientRect().top < innerHeight) : 0; at = Math.max(0, here);
}
// the video library changes its page without loading a new one
const gone = () => location.pathname !== where;
const show = s => { by('text').textContent = s.text; by('text').lang = s.lang; };
const clock = () => { clearInterval(beat); beat = setInterval(() => { if (gone()) return shut(); if (telling) { const now = at; while (list[at + 1]?.from <= place() + 0.1) at++; if (at !== now) show(list[at]); if (coming && place() > 0.05) { soon(coming.text, coming.lang); coming = null; } } paint(); }, 250); };
// told: the first words, when they are already on their way
async function play(told = null) {
  const mine = ++run; let empty = 0, end = 'done'; state = 'on'; clock(); paint();
  if (told) at = 0; else if (list[at]?.from !== undefined) told = whole(hello(page), false, at && list[at].from);
  if (told) {
    telling = true; if (list[at]) show(list[at]); coming = list.find(s => s.from === undefined);
    const how = await told; if (mine !== run) return; telling = false;
    if (how === 'end') while (list[at]?.from !== undefined) at++; else if (how !== 'lost') end = how === 'blocked' ? 'blocked' : 'paused';                 // lost: the other voices read it, sentence by sentence
  }
  while (end === 'done' && at < list.length) {
    const s = list[at]; if (s.el && !s.el.isConnected) { at++; continue; }
    if (lang === 'hi' && s.piece === 0 && list[at - 1]?.piece === -1 && !s.told) { s.told = true; end = 'intro'; break; }          // the page itself is in English: ask before the language changes
    show(s); mark(s.el ?? null); paint(); if (list[at + 1]) soon(list[at + 1].text, list[at + 1].lang); const how = await read(s.text, { lang: s.lang }); if (mine !== run) return;
    if (how === 'end') empty = 0; else if (how === 'lost') { if (s.lang === 'en' && ++empty > 2) { end = 'lost'; break; } } else { end = how === 'blocked' ? 'blocked' : 'paused'; break; } at++;
  }
  clearInterval(beat); state = end; if (end === 'done' && short) { state = 'intro'; short = false; list.push(...sentences().map(s => ({ ...s, told: true }))); } if (end !== 'paused') mark(null); paint();
}
const still = () => { run++; telling = false; hush(); clearInterval(beat); };
const pause = () => { if (telling) { hold(true); clearInterval(beat); } else still(); state = 'paused'; paint(); };
function shut() { still(); state = ''; mark(null); paint(); bar.hidden = true; room(); from?.focus({ preventScroll: true }); if (navigator.mediaSession) navigator.mediaSession.metadata = null; }
const DO = {
  async hold() { touch(); if (gone()) await gather(false); if (state === 'on') pause(); else if (telling) { hold(false); state = 'on'; clock(); paint(); } else { if (at >= list.length) at = 0; play(); } },
  async next() { touch(); if (gone()) { await gather(false); return play(); } const p = list[at]?.piece; if (state !== 'intro') while (at < list.length && list[at].piece === p) at++; if (at >= list.length) at = 0; still(); play(); },
  async lang() { touch(); const inside = list[at]?.piece ?? -1; lang = lang === 'en' ? 'hi' : 'en'; keep('lang', lang); still(); write(); await gather(short); if (lang === 'hi') at = 0; else if (inside > -1) at = Math.max(0, list.findIndex(s => s.piece === inside)); play(); room(); },   // in Hindi there is the introduction, so it begins there
  help(b) { const h = by('help'); h.hidden = !h.hidden; b.setAttribute('aria-expanded', String(!h.hidden)); room(); },
  // Three numbers on three ways. Which of them is heard tells where the sound gets lost: in the page, in the browser or in the phone. Nothing of this is sent to anybody.
  async test() {
    const mixer = new (window.AudioContext ?? window.webkitAudioContext)(), rows = [...bar.querySelectorAll('.hb-count li')], facts = []; touch(); still(); state = 'paused'; mark(null); paint(); mixer.resume(); const mine = run; bar.dataset.test = '1';
    const deaf = ms => new Promise(no => { setTimeout(no, ms, 'silent'); }); by('testing').textContent = t().testing; by('facts').textContent = ''; for (const r of rows) { r.className = ''; r.querySelector('i').textContent = ''; }
    const ways = [() => whole(hello('one')),
      async () => { const sound = mixer.createBufferSource(); sound.buffer = await mixer.decodeAudioData(await (await fetch(hello('two'))).arrayBuffer()); sound.connect(mixer.destination); return Promise.race([new Promise(ok => { sound.onended = () => ok('end'); sound.start(); }), deaf(6000)]); },
      () => Promise.race([new Promise(ok => { const u = new SpeechSynthesisUtterance(t().three), v = speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith(lang)); if (v) u.voice = v; u.lang = v?.lang ?? `${lang}-IN`; facts.push(v ? v.name.slice(0, 30) : `no ${lang} voice`); u.onend = () => ok('end'); u.onerror = e => ok(e.error); speechSynthesis.cancel(); speechSynthesis.speak(u); }), deaf(7000)])];
    for (const [i, way] of ways.entries()) {
      rows[i].className = 'now'; const born = performance.now(), how = await way().catch(e => e.name); if (mine !== run) break;
      rows[i].className = how === 'end' ? 'sent' : 'failed'; rows[i].querySelector('i').textContent = how === 'end' ? t().sent : t().failed; facts.push(`${i + 1}: ${how === 'end' ? 'ok' : how} ${((performance.now() - born) / 1000).toFixed(1)} s`);
    }
    delete bar.dataset.test; mixer.close(); if (mine !== run) return; by('testing').textContent = t().heard; by('facts').textContent = [...facts, device(), document.querySelector('script[src*="js/hear.js"]')?.src.split('v=')[1]?.slice(0, 8) ?? ''].join(' · '); room();
  },
  own(b) { siteVoice(b.checked); }, all(b) { keep('always', b.checked ? '1' : null); }, shut,
};
function phone() { // the player of the phone: title on the locked screen, keys of the earphones
  const m = navigator.mediaSession; if (!m || !window.MediaMetadata) return; m.metadata = new MediaMetadata({ title: document.title, artist: 'ApNamaCroSasS' });
  for (const [k, f] of [['play', () => state !== 'on' && DO.hold()], ['pause', () => state === 'on' && pause()], ['nexttrack', () => DO.next()]]) try { m.setActionHandler(k, f); } catch { /* not on this device */ }
}
async function open(greeting, going) {
  dispatchEvent(new Event('apnama-videos:pause')); const mine = ++run, down = !going && !greeting && lang !== 'hi' && scrollY > innerHeight * 0.8, told = down ? null : whole(hello(page), going); state = 'on';   // the introduction speaks while the rest is still on its way
  if (RECORDED.has(own())) book(`page-${own()}`, 'en', 'hi'); if (!bar) await build(); keep('used', String(+(keep('used') ?? 0) + 1)); bar.hidden = false; paint(); room(); if (!list.length) by('text').textContent = document.title;
  await gather(greeting, !down); if (mine !== run) return; phone(); play(told); room();
}

// ---------- what js/hear.js calls ----------
// going: the press has started the introduction already
export async function press(button, going) { touch(); from = button; document.querySelector('.hearcall')?.remove(); if (bar && !bar.hidden) shut(); else await open(false, going); }
export const greet = () => open(true, true);
// The link …#sound-test opens the help with the three numbers.
export async function check() { if (!bar) await build(); bar.hidden = false; state = 'paused'; paint(); by('text').textContent = t().help; by('help').hidden = false; bar.querySelector('[data-do=help]').setAttribute('aria-expanded', 'true'); room(); bar.querySelector('[data-do=test]').focus({ preventScroll: true }); }
// A tab that was away for a while: is there a newer version of the site? It is only offered, somebody may be in the middle of something.
export async function look() {
  const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-cache' }), online = Date.parse(r.headers.get('last-modified') ?? ''); if (!r.ok || !(online - Date.parse(document.lastModified) > 60000) || document.querySelector('.hearcall')) return;
  await dress(); const b = document.createElement('button'); b.type = 'button'; b.className = 'hearcall new'; b.textContent = t().look; flip(b); b.addEventListener('click', () => location.reload()); document.body.append(b); setTimeout(() => b.remove(), 30000);
}
// Once or twice a new visitor is told what the small speaker at the top is for.
export async function point() {
  const n = +(keep('told') ?? 0), b = [...document.querySelectorAll('.hearbtn')].find(x => x.offsetWidth), r = b?.getBoundingClientRect(); if (!b || r.width > 60 || n > 5 || keep('used') || r.top > 90) return; keep('told', String(n + 1)); await dress();
  const c = document.createElement('button'); c.type = 'button'; c.className = 'hearcall'; c.textContent = t().call; flip(c); c.style.left = `${Math.max(8, r.left - 6)}px`; c.style.top = `${r.bottom + 9}px`; c.addEventListener('click', () => b.click()); document.body.append(c); setTimeout(() => c.remove(), 20000);
}
