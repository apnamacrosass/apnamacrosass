// The voice of every page: the speaker button in the header.
// This file stands at the top of every page and is read before the button is drawn, so no press is ever lost.
// The first words are one small sound file that starts inside the press itself, before any other part of the player is there: a slow connection must not look like silence.
// The player (js/hear/bar.js) comes when the page has time, or with the press, and goes on from there.
(function () {
  'use strict';
  var base = document.currentScript.src, player = null, here = false, turn = 0, ahead = null, library = /\/videos\//.test(location.pathname), page = library ? 'videos' : /\/engineering\//.test(location.pathname) ? 'entry' : (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
  function at(path) { return new URL('../' + path, base).href; }
  function get(path, how) { return fetch(path, how).then(function (r) { if (!r.ok) throw new Error(r.status + ' ' + path); return r.blob(); }); }
  // On a weak line a file gets lost now and then, and a browser never asks again for a module that has failed once: the voice would be gone until the page is loaded anew.
  // So all parts are fetched first, each of them up to four times, and import() finds them in the cache. tools/check.py compares this list with the real imports.
  var PARTS = ['js/hear/bar.js', 'js/hear/text.js', 'js/hear/recorded.js', 'js/say.js', 'js/clip.js', 'js/spoken.js', 'css/hear.css'];
  function part(path, n) { return get(at(path)).catch(function (e) { if (n > 3) throw e; return new Promise(function (ok) { setTimeout(ok, n * 700); }).then(function () { return part(path, n + 1); }); }); }
  function load() {
    if (!player) player = Promise.all(PARTS.map(function (p) { return part(p, 1); })).then(function () { return import(at('js/hear/bar.js')); }).then(function (m) { m.about(page); here = true; return m; }).catch(function (e) { player = null; throw e; });
    return player;
  }
  function kept(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lang() { return kept('apnama-voice-lang') || (/^hi/i.test(navigator.language) ? 'hi' : 'en'); }

  // ---------- the press ----------
  var sound = window.apnamaSound = new Audio(); sound.preload = 'none';                                  // the one sound element of the page: js/clip.js goes on with it
  function words() { return at('audio/say/hello/' + page + '-' + lang() + '.mp3'); }
  function speak() {
    var u = sound.of = words(), mine = ahead && ahead.of === u; sound.begun = true; sound.src = mine ? ahead.src : u; start();                // of: the recording that the element holds
    // While a page is still loading, browsers let a sound wait behind pictures and programs. fetch() stands in front. Whichever is here first is heard.
    if (!mine) get(u, { priority: 'high', cache: 'no-store' }).then(function (b) { keep(u, b); if (sound.of === u && !sound.paused && !sound.played.length) { sound.src = ahead.src; start(); } }).catch(function () { /* then the element's own request */ });
  }
  function start() { var go = sound.play(); if (go) go.catch(function () { /* the player says what is wrong */ }); }
  function keep(u, b) { ahead = { of: u, src: URL.createObjectURL(b) }; }
  // The voice first, then the player: on a slow line they would take the bytes from each other. At the latest after two seconds the player is fetched, too.
  function heard() { return new Promise(function (ok) { sound.addEventListener('playing', ok, { once: true }); setTimeout(ok, 2000); }); }
  // The first words, 7 to 30 KB, lie in the memory of the phone before anybody presses. Then they come at once, however slow the line is.
  function prepare() { var u = words(); get(u, { priority: 'low' }).then(function (b) { keep(u, b); }).catch(function () { /* the press asks for them itself */ }); }
  // Two short notes, made here and not loaded. Who hears them knows at once that the sound of the phone is on and the voice is coming.
  function ring() {
    var hz = 11025, n = hz * 0.42 | 0, b = new ArrayBuffer(44 + n), v = new DataView(b), i, t, a, go;
    [0x46464952, 36 + n, 0x45564157, 0x20746d66, 16, 0x10001, hz, hz, 0x80001, 0x61746164, n].forEach(function (x, k) { v.setUint32(k * 4, x, true); });   // the head of a sound file: one channel, 8 bits
    for (i = 0; i < n; i++) { t = i / hz; v.setUint8(44 + i, 128 + 64 * Math.sin(6.2832 * t * (t < 0.11 ? 660 : 990)) * Math.exp(-12 * (t < 0.11 ? t : t - 0.11))); }
    a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.onended = function () { URL.revokeObjectURL(a.src); }; go = a.play(); if (go) go.catch(function () { /* no sound allowed: the player says so */ });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.hearbtn'), mine, open, going; if (!b) return;
    if (sound.begun && !sound.paused && !sound.error && !sound.played.length) { ring(); return; }          // pressed again because nothing was heard yet: the voice is still on its way, so this press does not switch it off
    mine = ++turn;
    if (!here && !sound.paused) { sound.pause(); b.classList.remove('on', 'waits'); return; }              // pressed again before the player is there: off
    open = document.querySelector('.hearbar:not([hidden])'); going = !open && !(here && scrollY > innerHeight * 0.8 && lang() !== 'hi');   // who has scrolled down wants to hear what is on the screen
    if (!open) ring(); if (going) { speak(); b.classList.add('on'); }
    b.classList.add('waits'); (going && !player ? heard() : Promise.resolve()).then(load).then(function (m) { if (mine === turn) m.press(b, going); }).catch(function () { if (sound.paused) b.classList.remove('on'); b.title = 'The voice could not be loaded. Check your connection and press again.'; }).finally(function () { b.classList.remove('waits'); });
  });
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* an older iPhone */ }      // iPhone: the games, the typewriter and all other sounds are heard with the silent switch on, like a video

  // ---------- when the page stands ----------
  var first;
  // Wide screens have no room left in the header of the inner pages: there the button stands above "Ask" and "Feedback".
  function stand() {
    first = document.querySelector('.hearbtn'); if (!first || !first.closest('.ptop') || !document.getElementById('pnav')) return;
    var pill = first.cloneNode(true); pill.className = 'hearbtn hearfab'; document.body.append(pill);
  }
  // The video library is an app of its own, without the header of the other pages: its button stands at the lower edge.
  function hang() {
    if (!library || first) return; var l = document.createElement('link'), b = document.createElement('button'); l.rel = 'stylesheet'; l.href = new URL('../css/hear.css', base).href; l.onload = function () { document.body.append(b); };
    b.type = 'button'; b.className = 'hearbtn hearfab'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Listen to this page'); b.title = 'Listen to this page';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path class="w" d="M16.5 9a4.5 4.5 0 0 1 0 6"/><path class="w" d="M19 6.5a8 8 0 0 1 0 11"/></svg><b>Listen</b>'; document.head.append(l);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', stand); else stand();
  if (window.top !== window) return;                                       // the typewriter page inside the first page: the first page speaks
  var time = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); }, thrifty = navigator.connection && navigator.connection.saveData, left = 0;
  function ready() {
    var mine = turn; hang(); if (turn) return;                                              // somebody was faster
    if (location.hash === '#sound-test') load().then(function (m) { m.check(); }).catch(function () {});
    else if (kept('apnama-voice-always') === '1') { speak(); load().then(function (m) { if (mine === turn) m.greet(); }).catch(function () {}); }
    else if (!thrifty) time(function () { prepare(); load().then(function (m) { m.point(); }).catch(function () {}); });
  }
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
  // A phone keeps a tab for days. When it comes back to the front, the page asks once whether the site has a newer version.
  document.addEventListener('visibilitychange', function () { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 600000) load().then(function (m) { m.look(); }).catch(function () {}); });
})();
