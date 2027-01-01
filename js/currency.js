// Global currency support (display only). Converts and formats amounts for reading;
// it never charges, pays or processes money. Loaded as a classic script on every page:
//   window.apnamaCurrency.format(usd)        -> "≈ ₹8,350" style text in the chosen currency
//   window.apnamaCurrency.formatPlain(n)      -> format a number already in the chosen currency (no conversion)
//   window.apnamaCurrency.onChange(fn)        -> re-render when the person picks another currency
// Any <span class="cursel"></span> on a page becomes a currency picker.
(function () {
  const KEY = 'apnama-currency', CACHE = 'apnama-fx';
  const CURRENCIES = [
    ['USD', 'US dollar'], ['INR', 'Indian rupee'], ['EUR', 'Euro'], ['GBP', 'British pound'], ['JPY', 'Japanese yen'],
    ['CAD', 'Canadian dollar'], ['AUD', 'Australian dollar'], ['AED', 'UAE dirham'], ['CHF', 'Swiss franc'], ['CNY', 'Chinese yuan'],
    ['SGD', 'Singapore dollar'], ['SAR', 'Saudi riyal'], ['ZAR', 'South African rand'], ['BRL', 'Brazilian real'],
    ['KRW', 'South Korean won'], ['MXN', 'Mexican peso'], ['NZD', 'New Zealand dollar'], ['HKD', 'Hong Kong dollar'],
  ];
  // Fallback: approximate USD rates typed in by hand (mid-2025 levels). They are NOT live and can be out of date.
  // AED and SAR are pegged to the US dollar, so those two stay accurate.
  const FALLBACK = { USD: 1, INR: 86, EUR: 0.87, GBP: 0.75, JPY: 147, CAD: 1.37, AUD: 1.53, AED: 3.6725, CHF: 0.81, CNY: 7.18, SGD: 1.29, SAR: 3.75, ZAR: 17.9, BRL: 5.5, KRW: 1380, MXN: 18.8, NZD: 1.68, HKD: 7.85 };
  const SOURCES = [
    { name: 'ExchangeRate-API (open access)', url: 'https://open.er-api.com/v6/latest/USD', parse: j => j && j.result === 'success' ? { rates: j.rates, date: j.time_last_update_utc } : null },
    { name: 'Frankfurter (European Central Bank rates)', url: 'https://api.frankfurter.app/latest?from=USD', parse: j => j && j.rates ? { rates: Object.assign({ USD: 1 }, j.rates), date: j.date } : null },
  ];

  let fx = { rates: FALLBACK, live: false, source: 'Fallback: approximate hand-entered rates, not live', date: null };
  const subs = new Set();
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

  function guess() {
    const l = (navigator.language || 'en-US').toUpperCase();
    if (/-IN$/.test(l)) return 'INR';
    const map = { GB: 'GBP', JP: 'JPY', CA: 'CAD', AU: 'AUD', AE: 'AED', CH: 'CHF', CN: 'CNY', SG: 'SGD', SA: 'SAR', ZA: 'ZAR', BR: 'BRL', KR: 'KRW', MX: 'MXN', NZ: 'NZD', HK: 'HKD', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', IE: 'EUR', PT: 'EUR', FI: 'EUR', AT: 'EUR', BE: 'EUR' };
    const r = l.split('-')[1]; return map[r] || 'USD';
  }
  let code = store.get(KEY) || guess();
  if (!CURRENCIES.some(c => c[0] === code)) code = 'USD';

  const rate = c => (fx.rates[c] ?? FALLBACK[c] ?? 1);
  const nf = (c, n) => {
    const big = Math.abs(n) >= 100 || c === 'JPY' || c === 'KRW';
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: c, maximumFractionDigits: big ? 0 : 2, minimumFractionDigits: 0 }).format(n);
  };
  const api = {
    list: CURRENCIES,
    get: () => code,
    set(c) { if (!CURRENCIES.some(x => x[0] === c) || c === code) return; code = c; store.set(KEY, c); sync(); subs.forEach(f => { try { f(code); } catch (e) { console.error(e); } }); },
    convert: usd => usd * rate(code),
    rate: c => rate(c || code),
    known: c => c in fx.rates || c in FALLBACK,
    // Converted value in the chosen currency. USD stays exact; anything else is marked "≈".
    format(usd, opts = {}) { const v = usd * rate(code); return (code === 'USD' || opts.noApprox ? '' : '≈ ') + nf(code, v); },
    formatPlain: n => nf(code, n),
    formatIn: (c, n) => nf(c, n),
    symbol(c = code) { const p = new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).formatToParts(0).find(x => x.type === 'currency'); return p ? p.value : c; },
    info: () => ({ live: fx.live, source: fx.source, date: fx.date }),
    onChange(fn) { subs.add(fn); return () => subs.delete(fn); },
    note() {
      const i = fx;
      if (code === 'USD') return 'Amounts in US dollars.';
      return i.live ? `Converted from USD at ${i.source} rates updated ${new Date(i.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}. For reading only.`
        : 'Converted from USD with approximate fallback rates (live rates unavailable right now). For reading only.';
    },
  };
  window.apnamaCurrency = api;

  async function load() {
    try {
      const c = JSON.parse(store.get(CACHE) || 'null');
      if (c && Date.now() - c.at < 12 * 3600e3) { fx = c.fx; sync(); subs.forEach(f => f(code)); return; }
    } catch { /* ignore */ }
    for (const s of SOURCES) {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
        const r = await fetch(s.url, { signal: ctl.signal }); clearTimeout(t);
        if (!r.ok) continue;
        const p = s.parse(await r.json());
        if (!p || !p.rates || !p.rates.INR) continue;
        if (p.rates.SYP > 1000) p.rates.SYP /= 100; // Syria took two zeros off its money in 2026; some services still count old pounds
        fx = { rates: Object.assign({}, FALLBACK, p.rates), live: true, source: s.name, date: p.date };
        store.set(CACHE, JSON.stringify({ at: Date.now(), fx }));
        sync(); subs.forEach(f => f(code)); return;
      } catch { /* try next source */ }
    }
    sync();
  }

  function sync() {
    document.querySelectorAll('.cursel select').forEach(s => { s.value = code; });
    document.querySelectorAll('[data-fxnote]').forEach(el => { el.textContent = api.note(); });
    document.querySelectorAll('[data-usd]').forEach(el => { el.textContent = api.format(+el.dataset.usd); });
  }
  function mount() {
    document.querySelectorAll('.cursel').forEach(box => {
      if (box.querySelector('select')) return;
      const id = 'cur' + Math.random().toString(36).slice(2, 7);
      const lab = document.createElement('label'); lab.htmlFor = id; lab.className = 'cursr'; lab.textContent = 'Currency';
      const s = document.createElement('select'); s.id = id; s.title = 'Currency for displayed prices';
      const short = box.dataset.short !== undefined;
      for (const [c, n] of CURRENCIES) { const o = document.createElement('option'); o.value = c; o.textContent = short ? `${c} ${api.symbol(c) !== c ? api.symbol(c) : ''}`.trim() : `${c} · ${n}`; o.title = n; s.append(o); }
      s.value = code; s.addEventListener('change', () => api.set(s.value));
      box.append(lab, s);
    });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { mount(); load(); }); else { mount(); load(); }
})();
