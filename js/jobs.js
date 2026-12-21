// Job portal: a searchable careers directory of real companies. We do not host job openings:
// every link goes to the company's own website or to a live job search, so what you see there is current.
import { COMPANIES, FIELDS, COUNTRIES } from './jobs-data.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COL = { ai: '#a78bfa', sw: '#4da3ff', semi: '#22d3ee', elec: '#f472b6', auto: '#fb923c', des: '#e879f9', cloud: '#38bdf8', its: '#60a5fa', ev: '#4ade80', energy: '#fbbf24', aero: '#94a3b8', sec: '#f87171', fin: '#34d399', tel: '#c084fc' };
export const SKILLS = {
  ai: 'Python, maths for ML (linear algebra, probability), PyTorch, data handling, evaluating models, prompt and tool design for LLMs.',
  sw: 'One main language (JavaScript/TypeScript, Java, Go or Python), data structures, SQL, Git, testing, system design basics.',
  semi: 'Digital electronics, Verilog/SystemVerilog, computer architecture, physical design or verification, semiconductor physics.',
  elec: 'Circuit design, PCB layout, embedded C, microcontrollers, power electronics, test equipment.',
  auto: 'PLC programming, sensors and drives, robotics (ROS), control systems, industrial networks, safety standards.',
  des: '3D modelling (Blender, CAD), UI/UX design, Figma, rendering, a strong portfolio.',
  cloud: 'Linux, networking (TCP/IP, BGP), Kubernetes, one public cloud, data center power and cooling basics.',
  its: 'Programming plus communication, an industry domain (banking, retail, telecom), cloud certifications.',
  ev: 'Battery systems, motor control, automotive embedded software (AUTOSAR), vehicle dynamics.',
  energy: 'Power systems, solar and wind design, grid codes, energy storage, project engineering.',
  aero: 'Mechanics, aerodynamics, control systems, embedded and safety-critical software, materials.',
  sec: 'Networking, Linux, web security (OWASP), cryptography basics, incident response.',
  fin: 'Backend engineering, payments and UPI flows, security and compliance, data analysis.',
  tel: '4G/5G architecture, RF basics, optical networks, network automation.'
};
const KEY = 'apnama-jobs-saved';
let saved; try { saved = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { saved = new Set(); }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify([...saved])); } catch { } };
const ini = n => n.replace(/\(.*?\)/g, '').split(/[\s&.-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const slug = n => n.toLowerCase().replace(/\(.*?\)/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function card(c) {
  const li = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c.n.replace(/\(.*?\)/g, '').trim())}`;
  return `<li class="co" style="--cc:${COL[c.f]}">
    <span class="coi" aria-hidden="true">${esc(ini(c.n))}</span>
    <div class="cob"><h3>${esc(c.n)}</h3><p class="com">${esc(FIELDS[c.f])} · ${esc(COUNTRIES[c.c])}</p>
      <p class="col"><a href="https://${c.d}" target="_blank" rel="noopener">Official site ↗</a>
      <a href="${li}" target="_blank" rel="noopener">Openings on LinkedIn ↗</a>${c.c === 'IN' ? `<a href="https://www.naukri.com/${slug(c.n)}-jobs" target="_blank" rel="noopener">Naukri ↗</a>` : ''}</p></div>
    <button type="button" class="cosave" data-save="${esc(c.d)}" aria-pressed="${saved.has(c.d)}" aria-label="Save ${esc(c.n)} to my list">${saved.has(c.d) ? '★' : '☆'}</button></li>`;
}

const fField = $('jField'), fCountry = $('jCountry'), q = $('jQ'), list = $('jList'), count = $('jCount'), more = $('jMore');
fField.innerHTML = '<option value="">All fields</option>' + Object.entries(FIELDS).map(([k, v]) => `<option value="${k}">${esc(v)} (${COMPANIES.filter(c => c.f === k).length})</option>`).join('');
const used = [...new Set(COMPANIES.map(c => c.c))].sort((a, b) => COUNTRIES[a].localeCompare(COUNTRIES[b]));
fCountry.innerHTML = '<option value="">All countries</option>' + used.map(k => `<option value="${k}">${esc(COUNTRIES[k])} (${COMPANIES.filter(c => c.c === k).length})</option>`).join('');
$('jTotal').textContent = COMPANIES.length;
let shown = 60, onlySaved = false;

function filtered() {
  const t = q.value.trim().toLowerCase(), f = fField.value, c = fCountry.value;
  return COMPANIES.filter(x => (!f || x.f === f) && (!c || x.c === c) && (!onlySaved || saved.has(x.d)) &&
    (!t || x.n.toLowerCase().includes(t) || x.d.includes(t) || FIELDS[x.f].toLowerCase().includes(t)));
}
function render() {
  const r = filtered();
  list.innerHTML = r.slice(0, shown).map(card).join('') || '<li class="empty">No company matches. Clear a filter or try another word.</li>';
  count.textContent = `${r.length} ${r.length === 1 ? 'company' : 'companies'}${onlySaved ? ' in your saved list' : ''}`;
  more.hidden = r.length <= shown;
  const f = fField.value; $('jSkills').innerHTML = f ? `<b>Skills employers in ${esc(FIELDS[f])} usually ask for:</b> ${esc(SKILLS[f])}` : '';
  $('jSkills').hidden = !f;
}
for (const el of [fField, fCountry]) el.addEventListener('change', () => { shown = 60; render(); });
q.addEventListener('input', () => { shown = 60; render(); });
more.addEventListener('click', () => { shown += 60; render(); });
$('jSavedOnly').addEventListener('click', e => { onlySaved = !onlySaved; e.currentTarget.setAttribute('aria-pressed', onlySaved); shown = 60; render(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const d = b.dataset.save; saved.has(d) ? saved.delete(d) : saved.add(d); persist();
  document.querySelectorAll(`[data-save="${CSS.escape(d)}"]`).forEach(x => { x.setAttribute('aria-pressed', saved.has(d)); x.textContent = saved.has(d) ? '★' : '☆'; });
  $('jSavedN').textContent = saved.size;
  if (onlySaved) render();
});
$('jSavedN').textContent = saved.size;

// Today's 12: a different set every day, chosen from the date (same for everyone on that day).
const day = Math.floor(Date.now() / 864e5);
const pick = []; let s = day * 2654435761 % 4294967296;
while (pick.length < 12) { s = (s * 1664525 + 1013904223) % 4294967296; const c = COMPANIES[s % COMPANIES.length]; if (!pick.includes(c)) pick.push(c); }
$('jToday').innerHTML = pick.map(card).join('');
$('jDate').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
render();
