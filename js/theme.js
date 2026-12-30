// Background theme: Black (default), White or Blue. Saved in this browser only.
// Load this as a normal (non-module) script in <head> so the page never flashes the wrong colours.
(function () {
  var KEY = 'apnama-theme', T = ['dark', 'white', 'blue'];
  var NAMES = { dark: 'Black', white: 'White', blue: 'Blue' };
  function get() { try { var t = localStorage.getItem(KEY); return T.indexOf(t) > -1 ? t : 'dark'; } catch (e) { return 'dark'; } }
  var BAR = { dark: '#000000', white: '#ffffff', blue: '#05247e' };   // the bar of the phone's browser goes with the page
  function apply(t) {
    document.documentElement.setAttribute('data-bg', t);
    var m = document.querySelector('meta[name=theme-color]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    m.content = BAR[t];
  }
  function set(t) {
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode: not saved */ }
    apply(t);
    document.querySelectorAll('[data-bgset]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-bgset') === t); });
  }
  apply(get());
  function mount() {
    apply(get());   // once more: the tag for the bar may stand below this script
    document.querySelectorAll('.themesw').forEach(function (host) {
      if (host.childElementCount) return;
      host.setAttribute('role', 'group'); host.setAttribute('aria-label', 'Background colour');
      T.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'tsw tsw-' + t; b.setAttribute('data-bgset', t);
        b.setAttribute('aria-pressed', get() === t); b.title = NAMES[t] + ' background';
        b.innerHTML = '<span class="tdot noinv" aria-hidden="true"></span><span class="tname">' + NAMES[t] + '</span>';
        b.addEventListener('click', function () { set(t); });
        host.appendChild(b);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.apnamaTheme = { get: get, set: set };
})();
