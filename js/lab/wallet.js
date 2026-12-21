// Buy tokens: account, balance and token packs paid through Razorpay Checkout.
// Real payment needs the site's own server (server/app.mjs) and window.APNAMA_CONFIG = { api: true }.
// Without it, the panel shows example packs and the email or Instagram route; it never pretends to charge.
const cfg = window.APNAMA_CONFIG || {};
const $ = s => document.querySelector(s);
const MAIL = 'supporthumindhub@gmail.com', IG = 'https://ig.me/m/apnamacrosass';
// Shown only on copies without the server. Keep in step with server/packs.json.
const EXAMPLE = { currency: 'INR', packs: [
  { id: 'starter', name: 'Starter', tokens: 500, amount: 49900 },
  { id: 'builder', name: 'Builder', tokens: 2000, amount: 189900 },
  { id: 'pro', name: 'Pro', tokens: 10000, amount: 899900 },
  { id: 'scale', name: 'Scale', tokens: 50000, amount: 4299900 }] };

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('en-IN');
const money = (paise, cur) => { try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(paise / 100); } catch { return cur + ' ' + num(paise / 100); } };
const msg = (t, bad) => { const m = $('#wMsg'); m.textContent = t; m.classList.toggle('bad', !!bad); };

let conf = null, me = null, busy = false;

async function api(method, path, body) {
  const r = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  return [r.status, data];
}

function packs(list, cur, live) {
  const worst = Math.max(...list.map(p => p.amount / p.tokens));
  $('#wPacks').innerHTML = list.map(p => {
    const per = p.amount / p.tokens, save = Math.round((1 - per / worst) * 100);
    const unit = money(Math.round(per * 100), cur).replace(/\.00$/, '');
    const btn = live
      ? `<button type="button" class="pri" data-buy="${esc(p.id)}"${me ? '' : ' disabled'}>Buy ${esc(money(p.amount, cur))}</button>`
      : `<a class="btn" href="mailto:${MAIL}?subject=${encodeURIComponent('Buy tokens: ' + p.name + ' pack')}&body=${encodeURIComponent(`I want to buy the ${p.name} pack (${num(p.tokens)} tokens).`)}">Ask to buy</a>`;
    return `<li><b>${esc(p.name)}</b><span class="wtok">${num(p.tokens)} tokens</span><span class="wcost">${esc(money(p.amount, cur))}<small class="wconv" data-amt="${p.amount / 100}" data-cur="${esc(cur)}"></small></span><span class="note">${esc(unit)} per 100 tokens${save > 0 ? ' · save ' + save + '%' : ''}</span>${btn}</li>`;
  }).join('');
}

// Show each pack's price converted to the currency picked in this panel. Payment stays in the pack's own currency.
function convert() {
  const C = window.apnamaCurrency; if (!C) return;
  document.querySelectorAll('#wPacks .wconv').forEach(el => {
    const from = el.dataset.cur, amt = +el.dataset.amt;
    el.textContent = C.get() === from ? '' : ' ≈ ' + C.formatPlain(amt / C.rate(from) * C.rate());
  });
  const n = document.getElementById('wFx'); if (!n) return;
  const i = C.info();
  n.textContent = C.get() === 'INR' ? 'Prices are in Indian rupees, the currency you pay in.'
    : `You pay in Indian rupees. The ${C.get()} amounts are estimates using ${i.live ? `${i.source} rates updated ${new Date(i.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'approximate fallback rates (live rates unavailable right now)'}.`;
}
window.apnamaCurrency?.onChange(convert);

function render() {
  const live = !!(conf && conf.payments);
  $('#wOff').hidden = live;
  $('#wAuth').hidden = !live || !!me;
  $('#wIn').hidden = !me;
  $('#wBal').hidden = !me;
  if (me) {
    $('#wBal').textContent = num(me.balance) + ' tokens';
    $('#wWho').textContent = 'Logged in as ' + me.email;
    $('#wHistBox').hidden = !me.history.length;
    $('#wHist').innerHTML = me.history.map(h => `<li><span>${esc(h.reason)}</span><b class="${h.delta < 0 ? 'neg' : 'pos'}">${h.delta > 0 ? '+' : ''}${num(h.delta)}</b><span class="note">${esc(String(h.created_at).slice(0, 16))} UTC</span></li>`).join('');
  } else { $('#wHistBox').hidden = true; }
  const p = conf || EXAMPLE;
  packs(p.packs, p.currency, live);
  convert();
  $('#wNote').textContent = live
    ? 'You pay in Indian rupees; other currencies are estimates for reading only. Prices include taxes. Payment is handled by Razorpay (UPI, cards, net banking); this site never sees your card or bank details. Tokens are prepaid credit for ApNamaCroSasS servers.'
    : 'Example prices in Indian rupees; other currencies are estimates for reading only. The team confirms the final price before you pay.';
  window.apnamaBalance = me ? me.balance : null;
  document.dispatchEvent(new CustomEvent('apnama-balance', { detail: me ? me.balance : null }));
}

async function refresh() {
  const [s, d] = await api('GET', '/api/me');
  me = s === 200 && d.loggedIn ? d : null;
  render();
  return me;
}

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((ok, fail) => {
    const sc = document.createElement('script');
    sc.src = 'https://checkout.razorpay.com/v1/checkout.js';
    sc.onload = ok; sc.onerror = () => fail(new Error('Could not load the payment window. Check your connection and try again.'));
    document.head.appendChild(sc);
  });
}

async function waitForCredit(before) {
  for (let i = 0; i < 6; i++) {
    await new Promise(r => setTimeout(r, 5000));
    const m = await refresh();
    if (m && m.balance > before) { msg('Payment confirmed. Your tokens have been added.'); return; }
  }
  msg('Your payment is being confirmed by the bank. Tokens are added automatically within 10 minutes; refresh this page later. If they do not appear, email ' + MAIL + '.');
}

async function buy(packId, btn) {
  if (busy) return; busy = true; btn.disabled = true; msg('Opening the payment window…');
  try {
    const [s, o] = await api('POST', '/api/orders', { packId });
    if (s !== 200) throw new Error(o.error || 'Could not start the payment.');
    await loadCheckout();
    const before = me.balance;
    await new Promise(done => {
      const rz = new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency,
        name: o.business, description: o.description, prefill: { email: o.email },
        theme: { color: '#2563eb' },
        handler: async r => {
          msg('Checking your payment…');
          const [vs, v] = await api('POST', '/api/orders/verify', r);
          if (vs !== 200) msg((v.error || 'Payment could not be verified.') + ' If money left your account, it is refunded automatically by Razorpay or email ' + MAIL + '.', true);
          else if (v.status === 'paid') { await refresh(); msg('Payment confirmed. Your tokens have been added.'); }
          else { msg('Payment received. Waiting for the bank to confirm…'); waitForCredit(before); }
          done();
        },
        modal: { ondismiss: () => { msg('Payment cancelled. You have not been charged.'); done(); } }
      });
      rz.on('payment.failed', e => msg('Payment failed: ' + (e.error && e.error.description || 'please try again') + '. You have not been charged.', true));
      rz.open();
    });
  } catch (e) { msg(e.message, true); }
  finally { busy = false; btn.disabled = !me; }
}

$('#wPacks').addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (b) buy(b.dataset.buy, b); });

$('#wAuth').addEventListener('submit', async e => {
  e.preventDefault();
  const mode = (e.submitter && e.submitter.dataset.w) || 'login';
  const email = $('#wEmail').value.trim(), password = $('#wPass').value;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return msg('Enter a valid email address.', true);
  if (password.length < 8) return msg('Use a password of at least 8 characters.', true);
  msg(mode === 'signup' ? 'Creating your account…' : 'Logging in…');
  const [s, d] = await api('POST', '/api/' + mode, { email, password });
  if (s !== 200) return msg(d.error || 'That did not work. Try again.', true);
  $('#wPass').value = '';
  await refresh();
  msg(mode === 'signup' ? 'Account created. Choose a token pack to buy.' : 'Logged in.');
});
$('#wPass').addEventListener('focus', () => { $('#wPass').autocomplete = 'current-password'; });
$('#wAuth').addEventListener('click', e => { if (e.target.dataset && e.target.dataset.w === 'signup') $('#wPass').autocomplete = 'new-password'; });

$('#wOut').addEventListener('click', async () => { await api('POST', '/api/logout', {}); me = null; render(); msg('Logged out.'); });

(async () => {
  if (!cfg.api) { render(); return; }
  try {
    const [s, d] = await api('GET', '/api/config');
    if (s !== 200) throw new Error();
    conf = d;
    if (!d.payments) { conf = null; render(); msg('Online payment is not turned on yet on this server.'); return; }
    await refresh();
  } catch { conf = null; render(); msg('Could not reach the payment server. Use email or Instagram for now.', true); }
})();
