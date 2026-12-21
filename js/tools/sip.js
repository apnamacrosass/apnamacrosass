// SIP calculator. Payment at the start of each month, monthly compounding at (yearly rate ÷ 12),
// optional yearly step-up of the SIP and an optional one-time amount at the start.
export function simulate({ sip, rate, years, step = 0, lump = 0 }) {
  const i = rate / 100 / 12; let value = lump, invested = lump, m = sip; const rows = [];
  for (let y = 1; y <= years; y++) {
    for (let k = 0; k < 12; k++) { value = (value + m) * (1 + i); invested += m; }
    rows.push({ y, invested, value, sip: m });
    m = m * (1 + step / 100);
  }
  return { invested, value, gain: value - invested, rows };
}
// Monthly SIP needed to reach a goal (step-up and one-time amount included), by bisection.
export function needed(goal, o) {
  let lo = 0, hi = goal;
  for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2; (simulate({ ...o, sip: mid }).value >= goal ? (hi = mid) : (lo = mid)); }
  return hi;
}
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const short = n => n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(2)} L` : inr(n);

export function initSip() {
  const $ = id => document.getElementById(id); if (!$('sipAmt')) return;
  let mode = 'grow';
  const ids = ['sipAmt', 'sipRate', 'sipYears', 'sipStep', 'sipLump'];
  try { const s = JSON.parse(localStorage.getItem('apnama-sip') || 'null'); if (s) ids.forEach(k => s[k] != null && ($(k).value = s[k])); } catch { }
  function calc() {
    const v = k => Math.max(0, Number($(k).value) || 0);
    const years = Math.min(50, Math.max(1, Math.round(v('sipYears')))), rate = Math.min(30, v('sipRate')), step = Math.min(50, v('sipStep')), lump = v('sipLump');
    let sip = v('sipAmt'), extra = '';
    if (mode === 'goal') { const goal = sip; sip = needed(goal, { rate, years, step, lump }); extra = `<div><span>Monthly SIP needed</span><b>${inr(sip)}</b><span>to reach ${short(goal)}</span></div>`; }
    const r = simulate({ sip, rate, years, step, lump });
    $('sipOut').innerHTML = extra + `<div><span>You invest</span><b>${short(r.invested)}</b></div><div><span>Estimated gain</span><b style="color:var(--good)">${short(r.gain)}</b></div><div><span>Estimated value after ${years} years</span><b>${short(r.value)}</b></div>`;
    $('sipTbl').innerHTML = '<thead><tr><th>Year</th><th>Monthly SIP</th><th>Invested so far</th><th>Estimated value</th></tr></thead><tbody>' +
      r.rows.map(x => `<tr><td>${x.y}</td><td>${inr(x.sip)}</td><td>${inr(x.invested)}</td><td>${inr(x.value)}</td></tr>`).join('') + '</tbody>';
    chart(r.rows);
    try { localStorage.setItem('apnama-sip', JSON.stringify(Object.fromEntries(ids.map(k => [k, $(k).value])))); } catch { }
  }
  function chart(rows) {
    const c = $('sipChart'), dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight;
    c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--mute').trim() || '#888', line = css.getPropertyValue('--line').trim() || '#ccc';
    const max = Math.max(...rows.map(r => r.value)) || 1, L = 64, B = 26, T = 10, bw = (W - L - 10) / rows.length;
    g.font = '12px Inter, sans-serif'; g.fillStyle = ink; g.strokeStyle = line; g.textAlign = 'right';
    for (let k = 0; k <= 4; k++) { const y = T + (H - T - B) * (1 - k / 4); g.beginPath(); g.moveTo(L, y); g.lineTo(W - 10, y); g.stroke(); g.fillText(short(max * k / 4).replace('₹', ''), L - 6, y + 4); }
    g.textAlign = 'center';
    rows.forEach((r, i) => {
      const x = L + i * bw + bw * 0.15, w = bw * 0.7, hv = (H - T - B) * r.value / max, hi = (H - T - B) * r.invested / max;
      g.fillStyle = '#22c55e'; g.fillRect(x, H - B - hv, w, hv - hi); g.fillStyle = '#3b82f6'; g.fillRect(x, H - B - hi, w, hi);
      if (rows.length <= 20 || i % Math.ceil(rows.length / 15) === 0) { g.fillStyle = ink; g.fillText(r.y, x + w / 2, H - 8); }
    });
    g.textAlign = 'left'; g.fillStyle = '#3b82f6'; g.fillRect(L + 6, T + 2, 10, 10); g.fillStyle = ink; g.fillText('Invested', L + 20, T + 11);
    g.fillStyle = '#22c55e'; g.fillRect(L + 90, T + 2, 10, 10); g.fillStyle = ink; g.fillText('Estimated gain', L + 104, T + 11);
  }
  ids.forEach(k => $(k).addEventListener('input', calc));
  $('sipMode').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m;
    $('sipMode').querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-selected', x === b));
    $('sipAmtL').firstChild.textContent = mode === 'goal' ? 'Goal amount (₹)' : 'Monthly SIP (₹)';
    if (mode === 'goal' && +$('sipAmt').value < 100000) $('sipAmt').value = 1000000;
    if (mode === 'grow' && +$('sipAmt').value >= 100000) $('sipAmt').value = 5000;
    calc();
  });
  new ResizeObserver(() => calc()).observe($('sipChart'));
  document.addEventListener('click', e => { if (e.target.closest('[data-bgset]')) setTimeout(calc, 50); });
}
