// The voice of every page: the speaker button in the header. The player (js/hear/bar.js) arrives when the page has time, or at once when somebody presses.
(function () {
  'use strict';
  var base = document.currentScript.src, player = null, page = /\/engineering\//.test(location.pathname) ? 'entry' : (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
  function load() { if (!player) player = import(new URL('hear/bar.js', base).href).then(function (m) { m.about(page); return m; }, function (e) { player = null; throw e; }); return player; }
  function kept(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // Wide screens have no room left in the header of the inner pages: there the button stands above "Ask" and "Feedback".
  var first = document.querySelector('.hearbtn'), wide = first && first.closest('.ptop') && document.getElementById('pnav');
  if (wide) { var pill = first.cloneNode(true); pill.className = 'hearbtn hearfab'; document.body.append(pill); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.hearbtn'); if (!b) return;
    b.classList.add('waits'); load().then(function (m) { m.press(b); }).catch(function () { b.title = 'The voice could not be loaded. Check your connection and press again.'; }).finally(function () { b.classList.remove('waits'); });
  });
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* an older iPhone */ }      // iPhone: the games, the typewriter and all other sounds are heard with the silent switch on, like a video
  if (window.top !== window) return;                                       // the typewriter page inside the first page: the first page speaks
  var time = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); }, thrifty = navigator.connection && navigator.connection.saveData;
  function ready() { if (kept('apnama-voice-always') === '1') load().then(function (m) { m.greet(); }).catch(function () {}); else if (!thrifty) time(function () { load().then(function (m) { m.point(); }).catch(function () {}); }); }
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
