// Student Earning Offers page. All offer data lives in js/data/offersData.js.
import { OFFERS, OFFER_CATEGORIES, OFFER_REGIONS } from './data/offersData.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const fx = () => window.apnamaCurrency;

const cat = $('fCat'), reg = $('fReg'), q = $('fQ');
OFFER_CATEGORIES.forEach(c => cat.add(new Option(c, c)));
OFFER_REGIONS.forEach(r => reg.add(new Option(r, r)));
$('eCount').textContent = OFFERS.length;

// Read filters from the URL so a filtered view can be shared: earn.html?cat=Freelancing&region=India
const params = new URLSearchParams(location.search);
if (OFFER_CATEGORIES.includes(params.get('cat'))) cat.value = params.get('cat');
if (OFFER_REGIONS.includes(params.get('region'))) reg.value = params.get('region');

function money(usd) { const c = fx(); return c ? c.format(usd) : '$' + usd.toLocaleString('en-US'); }
function payText(o) {
  if (o.payoutMinUSD == null) return 'Amount not published';
  if (o.payoutMaxUSD == null || o.payoutMaxUSD === o.payoutMinUSD) return money(o.payoutMinUSD);
  return `${money(o.payoutMinUSD)} – ${money(o.payoutMaxUSD).replace(/^≈\s*/, '')}`;
}

function matches(o) {
  if (cat.value && o.category !== cat.value) return false;
  // 'Worldwide' offers match every region; each program still has its own rules.
  if (reg.value && !o.regions.includes(reg.value) && !o.regions.includes('Worldwide')) return false;
  const t = q.value.trim().toLowerCase();
  if (t && !`${o.title} ${o.provider} ${o.description} ${o.skills} ${o.category}`.toLowerCase().includes(t)) return false;
  return true;
}

function render() {
  const list = OFFERS.filter(matches);
  $('oCount').textContent = `Showing ${list.length} of ${OFFERS.length} programs`;
  $('oGrid').innerHTML = list.length ? list.map(o => {
    const href = safeUrl(o.affiliateUrl) || safeUrl(o.url);
    const src = safeUrl(o.sourceUrl);
    return `<article class="ocard gcard lift">
      <div class="tags"><span class="tag">${esc(o.category)}</span>${o.regions.map(r => `<span class="tag">${esc(r)}</span>`).join('')}</div>
      <h3>${esc(o.title)}</h3>
      <p style="color:var(--mute);font-size:14.5px">${esc(o.description)}</p>
      <p class="pay">${esc(payText(o))}<small>Estimated ${esc(o.payoutUnit)}</small></p>
      <p style="font-size:13.5px">${esc(o.payoutNote)}</p>
      <div class="meta"><span><b>Time:</b> ${esc(o.effort)}</span><span><b>Skills:</b> ${esc(o.skills)}</span><span><b>By:</b> ${esc(o.provider)}</span>
        <span>${src ? `<a href="${esc(src)}" target="_blank" rel="noopener noreferrer">Source for the amount</a> · ` : ''}checked ${esc(o.checked)}</span></div>
      ${href ? `<a class="btn pri" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Start earning <span aria-hidden="true">↗</span><span class="sr"> (opens ${esc(o.provider)} in a new tab)</span></a>` : ''}
    </article>`;
  }).join('') : '<p class="empty">No programs match these filters. Try "All regions" or a different category.</p>';
}

[cat, reg].forEach(el => el.addEventListener('change', () => {
  const p = new URLSearchParams();
  if (cat.value) p.set('cat', cat.value);
  if (reg.value) p.set('region', reg.value);
  history.replaceState(null, '', p.toString() ? '?' + p : location.pathname);
  render();
}));
q.addEventListener('input', render);
render();
// currency.js is deferred; re-render once it is ready and whenever the currency or rates change.
function hook() { if (fx()) { fx().onChange(render); render(); } else setTimeout(hook, 50); }
hook();
