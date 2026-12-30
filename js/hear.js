// The voice of every page: the speaker button in the header. The player (js/hear/bar.js) arrives when the page has time, or at once when somebody presses.
(function () {
  'use strict';
  var base = document.currentScript.src, player = null, library = /\/videos\//.test(location.pathname), page = library ? 'videos' : /\/engineering\//.test(location.pathname) ? 'entry' : (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
  function load() { if (!player) player = import(new URL('hear/bar.js', base).href).then(function (m) { m.about(page); return m; }, function (e) { player = null; throw e; }); return player; }
  function kept(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // Wide screens have no room left in the header of the inner pages: there the button stands above "Ask" and "Feedback".
  var first = document.querySelector('.hearbtn'), wide = first && first.closest('.ptop') && document.getElementById('pnav');
  if (wide) { var pill = first.cloneNode(true); pill.className = 'hearbtn hearfab'; document.body.append(pill); }

  // The video library is an app of its own, without the header of the other pages: its button stands at the lower edge.
  function hang() {
    if (!library || first) return; var l = document.createElement('link'), b = document.createElement('button'); l.rel = 'stylesheet'; l.href = new URL('../css/hear.css', base).href; l.onload = function () { document.body.append(b); };
    b.type = 'button'; b.className = 'hearbtn hearfab'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Listen to this page'); b.title = 'Listen to this page';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path class="w" d="M16.5 9a4.5 4.5 0 0 1 0 6"/><path class="w" d="M19 6.5a8 8 0 0 1 0 11"/></svg><b>Listen</b>'; document.head.append(l);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.hearbtn'); if (!b) return;
    b.classList.add('waits'); load().then(function (m) { m.press(b); }).catch(function () { b.title = 'The voice could not be loaded. Check your connection and press again.'; }).finally(function () { b.classList.remove('waits'); });
  });
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* an older iPhone */ }      // iPhone: the games, the typewriter and all other sounds are heard with the silent switch on, like a video
  if (window.top !== window) return;                                       // the typewriter page inside the first page: the first page speaks
  var time = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); }, thrifty = navigator.connection && navigator.connection.saveData;
  function ready() { hang(); if (kept('apnama-voice-always') === '1') load().then(function (m) { m.greet(); }).catch(function () {}); else if (!thrifty) time(function () { load().then(function (m) { m.point(); }).catch(function () {}); }); }
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
