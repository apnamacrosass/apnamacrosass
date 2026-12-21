// Background theme: Dark (default), White or Light grey. Saved in this browser only.
// Load this as a normal (non-module) script in <head> so the page never flashes the wrong colours.
(function () {
  var KEY = 'apnama-theme', T = ['dark', 'white', 'gray'];
  var NAMES = { dark: 'Dark', white: 'White', gray: 'Light grey' };
  function get() { try { var t = localStorage.getItem(KEY); return T.indexOf(t) > -1 ? t : 'dark'; } catch (e) { return 'dark'; } }
  function apply(t) { document.documentElement.setAttribute('data-bg', t); }
  function set(t) {
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode: not saved */ }
    apply(t);
    document.querySelectorAll('[data-bgset]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-bgset') === t); });
  }
  apply(get());
  function mount() {
    document.querySelectorAll('.themesw').forEach(function (host) {
      if (host.childElementCount) return;
      host.setAttribute('role', 'group'); host.setAttribute('aria-label', 'Background colour');
      T.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'tsw tsw-' + t; b.setAttribute('data-bgset', t);
        b.setAttribute('aria-pressed', get() === t); b.title = NAMES[t] + ' background';
        b.innerHTML = '<span class="tdot" aria-hidden="true"></span><span class="tname">' + NAMES[t] + '</span>';
        b.addEventListener('click', function () { set(t); });
        host.appendChild(b);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.apnamaTheme = { get: get, set: set };
})();
