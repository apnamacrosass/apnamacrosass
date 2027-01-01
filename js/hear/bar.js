// The player at the bottom edge: reads the introduction of the page (recorded), then the page itself, sentence by sentence.
// It marks what it reads, says which voice is speaking, and helps when somebody hears nothing: a page cannot know how loud a phone is.
import { book, read, hush, voice, siteVoice, touch } from '../say.js';
import { split } from '../spoken.js';
import { sentences } from './text.js';
import { RECORDED } from './recorded.js';

const T = {
  en: { name: 'Voice of this page', go: 'Go on', hold: 'Pause', next: 'Next', other: 'हिन्दी', none: 'No sound?', shut: 'Close the voice', loading: 'Getting the voice …', recording: 'Recorded computer voice', device: 'Voice of your device', site: 'Small voice of this website', paused: 'Paused', done: 'That was the whole page.',
    intro: 'That was the introduction. Press Next to hear the page.', blocked: 'Press “Go on”, then the voice may speak.', lost: 'No voice for this part here. Press Next.', hint: 'Hear nothing? Press the volume key up now.', help: 'You hear nothing?', tips: ['Press the volume key up while the voice speaks. The voice uses the volume for music, not the one for ringing. On silent or vibrate it is often at zero.', 'Are earphones, a speaker or a car connected by Bluetooth? Then the sound goes there.', 'In Chrome: three dots, Settings, Site settings, Sound. It must be allowed.', 'Did you open this page inside another app? Choose “Open in Chrome” in its menu.'],
    test: 'Play the test sound', testing: 'The site is sending sound now. If you hear nothing, the volume of the phone is at zero.', own: 'Use the voice of this website, not the one of my device', ownWhy: 'For phones where the test can be heard, but not the page.', all: 'Speak on every page that I open', call: 'Tap to hear this page' },
  hi: { name: 'इस पेज की आवाज़', go: 'आगे बोलिए', hold: 'रोकिए', next: 'अगला', other: 'English', none: 'आवाज़ नहीं?', shut: 'आवाज़ बंद कीजिए', loading: 'आवाज़ आ रही है …', recording: 'रिकॉर्ड की हुई कंप्यूटर आवाज़', device: 'आपके फ़ोन की आवाज़', site: 'इस वेबसाइट की छोटी आवाज़', paused: 'रुका हुआ', done: 'पूरा पेज हो गया।',
    intro: 'परिचय पूरा हुआ। पेज इंग्लिश में है, सुनने के लिए “अगला” दबाइए।', blocked: '“आगे बोलिए” दबाइए, तब आवाज़ आएगी।', lost: 'इस हिस्से की आवाज़ यहाँ नहीं है। “अगला” दबाइए।', hint: 'कुछ सुनाई नहीं दे रहा? अभी वॉल्यूम का + बटन दबाइए।', help: 'कुछ सुनाई नहीं दे रहा?', tips: ['जब आवाज़ बोल रही हो, तब वॉल्यूम का + बटन दबाइए। यह गाने वाला वॉल्यूम है, घंटी वाला नहीं। साइलेंट या वाइब्रेट पर यह अक्सर शून्य रहता है।', 'क्या ब्लूटूथ से ईयरफ़ोन, स्पीकर या गाड़ी जुड़ी है? तब आवाज़ वहाँ जाती है।', 'क्रोम में: तीन बिंदु, सेटिंग, साइट सेटिंग, साउंड। यह चालू होना चाहिए।', 'क्या यह पेज किसी दूसरे ऐप के अंदर खुला है? उसके मेन्यू में “क्रोम में खोलें” चुनिए।'],
    test: 'जाँच की आवाज़ बजाइए', testing: 'साइट अभी आवाज़ भेज रही है। अगर कुछ सुनाई नहीं देता, तो फ़ोन का वॉल्यूम शून्य पर है।', own: 'फ़ोन की नहीं, इस वेबसाइट की आवाज़ इस्तेमाल कीजिए', ownWhy: 'उन फ़ोन के लिए जहाँ जाँच सुनाई देती है, पर पेज नहीं।', all: 'जो भी पेज खोलूँ, उस पर बोलिए', call: 'यह पेज सुनने के लिए दबाइए' },
};
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(`apnama-voice-${k}`); if (v === null) localStorage.removeItem(`apnama-voice-${k}`); else localStorage.setItem(`apnama-voice-${k}`, v); } catch { /* no storage: only for this page */ } return null; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, by = s => bar.querySelector(`[data-h=${s}]`);
let where = '', page = 'index', lang = keep('lang') ?? (/^hi/i.test(navigator.language) ? 'hi' : 'en'), bar = null, from = null, style = null, words = null;
let list = [], at = 0, run = 0, state = '', marked = null, moved = 0, beat = 0, short = false, spoke = 0;

export const about = name => { page = name; };
const own = () => page === 'entry' ? `entry-${location.pathname.split('/').pop().replace(/\.html$/, '')}` : page;                  // every page of the engineering part has a recording of its own
const t = () => T[lang];

// ---------- the player ----------
const dress = () => style ??= document.querySelector('link[href*="css/hear.css"]') ? Promise.resolve() : new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/hear.css', import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });
const flip = e => e.classList.toggle('flip', !!document.querySelector('link[href*="css/lab.css"]'));                       // the first page turns all colours round for White
async function build() {
  await dress(); bar = document.createElement('section'); bar.className = 'hearbar'; bar.hidden = true; flip(bar);
  bar.innerHTML = `<div class="hb-help" data-h="help" hidden><h2 data-t="help"></h2><ol>${'<li></li>'.repeat(4)}</ol><button type="button" class="hb-test" data-do="test" data-t="test"></button><p class="hb-say" data-h="testing" role="status"></p>
    <label><input type="checkbox" data-do="own"><span><b data-t="own"></b><small data-t="ownWhy"></small></span></label><label><input type="checkbox" data-do="all"><span><b data-t="all"></b></span></label></div>
    <div class="hb-now"><span class="hb-line" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><p data-h="text"></p><button type="button" class="hb-x" data-do="shut"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p class="hb-who" data-h="who" role="status"></p>
    <div class="hb-keys"><button type="button" class="hb-main" data-do="hold"></button><button type="button" data-do="next" data-t="next"></button><button type="button" data-do="lang" data-t="other"></button><button type="button" data-do="help" data-t="none" aria-expanded="false"></button></div>`;
  document.body.append(bar); bar.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do]?.(b); }); bar.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
  for (const n of ['wheel', 'touchmove']) addEventListener(n, e => { if (!bar.contains(e.target)) moved = performance.now(); }, { passive: true });
  write();
}
function write() {
  bar.lang = lang; bar.setAttribute('aria-label', t().name); bar.querySelectorAll('[data-t]').forEach(e => { e.textContent = t()[e.dataset.t]; }); bar.querySelectorAll('.hb-help li').forEach((e, i) => { e.textContent = t().tips[i]; });
  bar.querySelector('.hb-x').setAttribute('aria-label', t().shut); bar.querySelector('[data-do=lang]').lang = lang === 'en' ? 'hi' : 'en'; bar.querySelector('[data-do=own]').checked = siteVoice(); bar.querySelector('[data-do=all]').checked = keep('always') === '1'; paint();
}
function paint() {
  if (!bar) return; let who = state === 'on' ? voice() || 'loading' : state; const now = performance.now(); if (state === 'on' && who !== 'loading') spoke = now; else if (who === 'loading' && now - spoke < 900) who = bar.dataset.who;   // the short pause between two sentences
  bar.dataset.state = state; bar.dataset.who = who; by('who').textContent = state === 'on' && who !== 'loading' && +(keep('used') ?? 0) <= 4 ? `${t()[who]}. ${t().hint}` : t()[who] ?? '';
  bar.querySelector('[data-do=hold]').textContent = state === 'on' ? t().hold : t().go; document.querySelectorAll('.hearbtn').forEach(b => { b.classList.toggle('on', state === 'on'); b.setAttribute('aria-pressed', String(state === 'on')); });
}
const room = () => { document.body.style.paddingBottom = bar && !bar.hidden && getComputedStyle(document.body).overflowY !== 'hidden' ? `${bar.offsetHeight + 12}px` : ''; };
function mark(e) {
  if (marked === e) return; marked?.classList.remove('hear-now'); marked = e; if (!e) return; e.classList.add('hear-now');
  const r = e.getBoundingClientRect(), low = innerHeight - bar.offsetHeight - 16; if ((r.top < 76 || r.bottom > low) && performance.now() - moved > 5000) e.scrollIntoView({ block: r.height > low - 90 ? 'start' : 'center', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}

// ---------- what is read ----------
async function gather(greeting) {
  where = location.pathname;
  words ??= import('./intro.js'); const { INTRO } = await words, own = INTRO[page] ?? [], intro = split(own[lang === 'hi' ? 1 : 0] ?? '').map(text => ({ text, lang, piece: -1 })); short = greeting;
  const body = greeting ? [] : sentences(); list = [...intro, ...body];
  // somebody who has scrolled down wants to hear what is on the screen now
  const here = lang !== 'hi' && scrollY > innerHeight * 0.8 ? list.findIndex(s => s.el && s.el.getBoundingClientRect().bottom > 90 && s.el.getBoundingClientRect().top < innerHeight) : 0; at = Math.max(0, here);
}
// the video library changes its page without loading a new one
const gone = () => location.pathname !== where;
async function play() {
  const mine = ++run; let empty = 0; state = 'on'; clearInterval(beat); beat = setInterval(() => { if (gone()) shut(); else paint(); }, 250); paint(); let end = 'done';
  while (at < list.length) {
    const s = list[at]; if (s.el && !s.el.isConnected) { at++; continue; }
    if (lang === 'hi' && s.piece === 0 && list[at - 1]?.piece === -1 && !s.told) { s.told = true; end = 'intro'; break; }          // the page itself is in English: ask before the language changes
    by('text').textContent = s.text; by('text').lang = s.lang; mark(s.el ?? null); paint(); const how = await read(s.text, { lang: s.lang }); if (mine !== run) return;
    if (how === 'end') empty = 0; else if (how === 'lost') { if (s.lang === 'en' && ++empty > 2) { end = 'lost'; break; } } else { end = how === 'blocked' ? 'blocked' : 'paused'; break; } at++;
  }
  clearInterval(beat); state = end; if (end === 'done' && short) { state = 'intro'; short = false; list.push(...sentences().map(s => ({ ...s, told: true }))); } if (end !== 'paused') mark(null); paint();
}
const pause = () => { run++; hush(); clearInterval(beat); state = 'paused'; paint(); };
function shut() { run++; hush(); clearInterval(beat); state = ''; mark(null); paint(); bar.hidden = true; room(); from?.focus({ preventScroll: true }); if (navigator.mediaSession) navigator.mediaSession.metadata = null; }
const DO = {
  async hold() { touch(); if (gone()) await gather(false); if (state === 'on') pause(); else { if (at >= list.length) at = 0; play(); } },
  async next() { touch(); if (gone()) { await gather(false); return play(); } const p = list[at]?.piece; if (state !== 'intro') while (at < list.length && list[at].piece === p) at++; if (at >= list.length) at = 0; hush(); play(); },
  async lang() { touch(); const inside = list[at]?.piece ?? -1; lang = lang === 'en' ? 'hi' : 'en'; keep('lang', lang); run++; hush(); write(); await gather(short); if (lang === 'hi') at = 0; else if (inside > -1) at = Math.max(0, list.findIndex(s => s.piece === inside)); play(); room(); },   // in Hindi there is the introduction, so it begins there
  help(b) { const h = by('help'); h.hidden = !h.hidden; b.setAttribute('aria-expanded', String(!h.hidden)); room(); },
  async test() { touch(); run++; hush(); clearInterval(beat); state = 'paused'; mark(null); by('testing').textContent = t().testing; bar.dataset.test = '1'; const { TEST } = await (words ??= import('./intro.js')); for (const s of split(TEST[lang === 'hi' ? 1 : 0])) if (await read(s, { lang }) !== 'end') break; delete bar.dataset.test; paint(); },
  own(b) { siteVoice(b.checked); }, all(b) { keep('always', b.checked ? '1' : null); }, shut,
};
function phone() { // the player of the phone: title on the locked screen, keys of the earphones
  const m = navigator.mediaSession; if (!m || !window.MediaMetadata) return; m.metadata = new MediaMetadata({ title: document.title, artist: 'ApNamaCroSasS' });
  for (const [k, f] of [['play', () => state !== 'on' && DO.hold()], ['pause', () => state === 'on' && pause()], ['nexttrack', () => DO.next()]]) try { m.setActionHandler(k, f); } catch { /* not on this device */ }
}
async function open(greeting) { dispatchEvent(new Event('apnama-videos:pause')); book('intro', 'en', 'hi'); if (RECORDED.has(own())) book(`page-${own()}`, 'en', 'hi'); if (!bar) await build(); keep('used', String(+(keep('used') ?? 0) + 1)); bar.hidden = false; await gather(greeting); phone(); play(); room(); }

// ---------- what js/hear.js calls ----------
export async function press(button) { touch(); from = button; document.querySelector('.hearcall')?.remove(); if (bar && !bar.hidden) shut(); else await open(false); }
export const greet = () => open(true);
// Once or twice a new visitor is told what the small speaker at the top is for.
export async function point() {
  const n = +(keep('told') ?? 0), b = [...document.querySelectorAll('.hearbtn')].find(x => x.offsetWidth), r = b?.getBoundingClientRect(); if (!b || r.width > 60 || n > 2 || keep('used') || r.top > 90) return; keep('told', String(n + 1)); await dress();
  const c = document.createElement('button'); c.type = 'button'; c.className = 'hearcall'; c.textContent = t().call; flip(c); c.style.left = `${Math.max(8, r.left - 6)}px`; c.style.top = `${r.bottom + 9}px`; c.addEventListener('click', () => press(b)); document.body.append(c); setTimeout(() => c.remove(), 9000);
}
