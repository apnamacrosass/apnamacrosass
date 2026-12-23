// Creative design and innovation studio.
// Content: js/data/studio.js and js/data/learn.js. Projects: localStorage via js/progress.js.
import { TOOLS, WEEKLY, PROBLEMS, FEATURED } from './data/studio.js';
import { SUBJECTS } from './data/learn.js';

const P = window.apnamaProgress;
const TO = 'apnamacrosass@gmail.com';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const subName = id => (SUBJECTS.find(s => s.id === id) || {}).name || 'General';
const STATUS = { live: ['live', 'Works now'], local: ['local', 'On this device'], planned: ['planned', 'Planned'] };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- Tools ----------
$('cTools').textContent = TOOLS.filter(t => t.status === 'live').length;
$('toolGrid').innerHTML = TOOLS.map(t => {
  const [cls, lab] = STATUS[t.status];
  return `<a class="tcard gcard lift" data-tilt href="${esc(t.href)}" style="--c:${t.c}"><span class="ico" aria-hidden="true">${t.icon}</span>
    <h3>${esc(t.title)}</h3><span class="status ${cls}">${lab}</span><p>${esc(t.text)}</p><span class="go">${t.status === 'planned' ? 'See status →' : 'Open →'}</span></a>`;
}).join('');

// ---------- Solar panel experiment (Three.js loaded only when the section is near) ----------
const sunA = $('sunA'), tiltA = $('tiltA'), ratedW = $('ratedW');
const rad = d => d * Math.PI / 180;
function solarCalc() {
  const sun = +sunA.value, tilt = +tiltA.value, W = Math.max(0, +ratedW.value || 0);
  // Sun and panel both face south: sun elevation e, panel normal elevation 90° − tilt.
  const theta = Math.abs(sun - (90 - tilt));
  const p = Math.max(0, Math.cos(rad(theta))) * W;
  $('sunV').textContent = sun + '°'; $('tiltV').textContent = tilt + '°';
  $('solarOut').textContent = `${p.toFixed(0)} W  (${(p / (W || 1) * 100).toFixed(0)}% of rating, θ = ${theta}°)`;
  $('solarTip').textContent = theta === 0 ? 'Perfect: the panel faces the sun directly.' : `Best tilt for this sun height is ${90 - sun}° from flat.`;
  scene?.update(sun, tilt, p / (W || 1));
}
[sunA, tiltA, ratedW].forEach(el => el.addEventListener('input', solarCalc));
let scene = null;

function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); }
async function initSolar() {
  const stage = $('solarStage');
  try { if (!window.THREE) await loadScript('js/vendor/three/three.min.js'); }
  catch { $('solarLoad').textContent = 'The 3D view could not load (offline?). The calculator still works.'; return; }
  const T = window.THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true }); } catch { $('solarLoad').textContent = '3D is not supported on this device. The calculator still works.'; return; }
  $('solarLoad').remove();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.append(renderer.domElement);
  const sc = new T.Scene(); sc.background = new T.Color('#061026');
  const cam = new T.PerspectiveCamera(45, 1, 0.1, 100); cam.position.set(8.5, 3.4, 5.5); cam.lookAt(0, 2.3, -1.2);
  sc.add(new T.HemisphereLight(0x9ecbff, 0x1a2333, 0.7));
  const sunLight = new T.DirectionalLight(0xffffff, 1.1); sc.add(sunLight);
  const lin = c => new T.Color(c).convertSRGBToLinear();
  const ground = new T.Mesh(new T.CircleGeometry(9, 48), new T.MeshStandardMaterial({ color: lin('#123b2a'), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; sc.add(ground);
  const post = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 1.2, 12), new T.MeshStandardMaterial({ color: lin('#9aa4b2'), metalness: 0.6, roughness: 0.4 }));
  post.position.y = 0.6; sc.add(post);
  const pivot = new T.Group(); pivot.position.y = 1.2; sc.add(pivot);
  const panel = new T.Mesh(new T.BoxGeometry(2.6, 0.08, 1.6), new T.MeshStandardMaterial({ color: lin('#1d3b8f'), metalness: 0.3, roughness: 0.35, emissive: lin('#22d3ee'), emissiveIntensity: 0 }));
  pivot.add(panel);
  const grid = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.6, 0.09, 1.6)), new T.LineBasicMaterial({ color: 0x9ecbff })); pivot.add(grid);
  const sunMesh = new T.Mesh(new T.SphereGeometry(0.45, 24, 16), new T.MeshBasicMaterial({ color: 0xffd34d })); sc.add(sunMesh);
  const rayMat = new T.LineBasicMaterial({ color: 0xffd34d });
  const rayGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]); const ray = new T.Line(rayGeo, rayMat); sc.add(ray);
  const nGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]); const normal = new T.Line(nGeo, new T.LineBasicMaterial({ color: 0x39e58c })); sc.add(normal);

  function size() { const w = stage.clientWidth, h = Math.max(320, Math.min(460, w * 0.7)); renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(stage); size();
  scene = {
    update(sun, tilt, frac) {
      // South is −z. Sun on an arc in the y–z plane; panel tilts about the x axis toward south.
      const r = 4.2, s = new T.Vector3(0, Math.sin(rad(sun)) * r, -Math.cos(rad(sun)) * r).add(new T.Vector3(0, 1.2, 0));
      sunMesh.position.copy(s); sunLight.position.copy(s);
      pivot.rotation.x = -rad(tilt);
      const n = new T.Vector3(0, 1, 0).applyAxisAngle(new T.Vector3(1, 0, 0), -rad(tilt)).multiplyScalar(1.6);
      nGeo.setFromPoints([new T.Vector3(0, 1.2, 0), n.clone().add(new T.Vector3(0, 1.2, 0))]);
      rayGeo.setFromPoints([s, new T.Vector3(0, 1.2, 0)]);
      panel.material.emissiveIntensity = 0.45 * frac;
      renderer.render(sc, cam);
    },
  };
  const ro = new ResizeObserver(() => solarCalc()); ro.observe(stage);
  solarCalc();
}
solarCalc();
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); initSolar(); } }, { rootMargin: '300px' }).observe($('solarStage'));

// ---------- Wind calculator ----------
function wind() {
  const v = Math.max(0, +$('wV').value || 0), r = Math.max(0, +$('wR').value || 0), cp = Math.min(0.593, Math.max(0, +$('wCp').value || 0)), rho = +$('wRho').value || 1.225;
  const A = Math.PI * r * r, Pw = 0.5 * rho * A * v ** 3 * cp;
  const fmt = Pw >= 1e6 ? (Pw / 1e6).toFixed(2) + ' MW' : Pw >= 1e3 ? (Pw / 1e3).toFixed(1) + ' kW' : Pw.toFixed(0) + ' W';
  $('windOut').textContent = `${fmt} from a ${A.toFixed(0)} m² swept area (≈ ${(Pw * 24 / 1000).toFixed(0)} kWh a day at this steady wind)`;
}
['wV', 'wR', 'wCp', 'wRho'].forEach(id => $(id).addEventListener('input', wind)); wind();

// ---------- Projects ----------
const pSub = $('pSub');
pSub.add(new Option('General', 'general')); SUBJECTS.forEach(s => pSub.add(new Option(s.name, s.id)));
const msgP = t => { $('pMsg').textContent = t; };
function addProject({ name, subject = 'general', desc = '', milestones = [], challenge = null, problem = null }) {
  const list = P.projects();
  list.unshift({ id: uid(), name: name.slice(0, 80), subject, desc: desc.slice(0, 600), created: P.day(), challenge, problem,
    milestones: milestones.map(t => t.trim()).filter(Boolean).slice(0, 20).map(t => ({ t: t.slice(0, 120), done: false })) });
  P.saveProjects(list);
}
$('newProj').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('pName').value.trim(); if (!name) return;
  addProject({ name, subject: pSub.value, desc: $('pDesc').value.trim(), milestones: ($('pMs').value.trim() || 'Research\nDesign\nBuild a prototype\nTest and measure\nShare results').split('\n') });
  e.target.reset(); msgP(`Project "${name}" created below.`);
});
function renderProjects() {
  const list = P.projects();
  const ms = list.reduce((a, x) => a + x.milestones.filter(m => m.done).length, 0);
  $('cProj').textContent = list.length; $('cMs').textContent = ms;
  $('projList').innerHTML = list.length ? list.map(x => {
    const d = x.milestones.filter(m => m.done).length, n = x.milestones.length;
    return `<article class="proj gcard" data-id="${x.id}">
      <div class="row" style="justify-content:space-between"><h3 style="font-size:17px">${esc(x.name)}</h3>${n && d === n ? '<span class="status live">Complete</span>' : ''}</div>
      <p style="font-size:13px;color:var(--mute)">${esc(subName(x.subject))} · started ${esc(x.created)}${x.challenge ? ' · weekly challenge' : ''}${x.problem ? ' · open problem' : ''}</p>
      ${x.desc ? `<p style="font-size:14.5px">${esc(x.desc)}</p>` : ''}
      <div class="bar"><i style="width:${n ? d / n * 100 : 0}%"></i></div><span style="font-size:13px;color:var(--mute)">${d} of ${n} milestones</span>
      <ul class="ms">${x.milestones.map((m, i) => `<li class="${m.done ? 'done' : ''}"><label><input type="checkbox" data-m="${i}" ${m.done ? 'checked' : ''}><span>${esc(m.t)}</span></label></li>`).join('')}</ul>
      <form class="row" data-add><input placeholder="Add a milestone" maxlength="120" aria-label="New milestone for ${esc(x.name)}"><button type="submit">Add</button></form>
      <div class="row"><button type="button" data-act="rename">Rename</button><button type="button" data-act="del">Delete</button></div></article>`;
  }).join('') : '<p class="empty">No projects yet. Create one above, start the weekly challenge, or pick an open problem.</p>';
}
$('projList').addEventListener('change', e => {
  const cb = e.target.closest('[data-m]'); if (!cb) return;
  const id = cb.closest('[data-id]').dataset.id, list = P.projects(), x = list.find(p => p.id === id);
  x.milestones[+cb.dataset.m].done = cb.checked; P.saveProjects(list);
});
$('projList').addEventListener('submit', e => {
  const f = e.target.closest('[data-add]'); if (!f) return; e.preventDefault();
  const t = f.querySelector('input').value.trim(); if (!t) return;
  const id = f.closest('[data-id]').dataset.id, list = P.projects(); list.find(p => p.id === id).milestones.push({ t: t.slice(0, 120), done: false }); P.saveProjects(list);
});
$('projList').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('[data-id]').dataset.id, list = P.projects(), i = list.findIndex(p => p.id === id);
  if (b.dataset.act === 'del') { if (confirm(`Delete "${list[i].name}"? This cannot be undone.`)) { list.splice(i, 1); P.saveProjects(list); } }
  else { const n = prompt('New project name', list[i].name); if (n && n.trim()) { list[i].name = n.trim().slice(0, 80); P.saveProjects(list); } }
});
$('pExport').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ app: 'ApNamaCroSasS', version: 1, exported: new Date().toISOString(), projects: P.projects() }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `apnamacrosass-projects-${P.day()}.json`; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); msgP('Exported. The file is in your downloads.');
});
$('pImport').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (f.size > 2e6) throw new Error('too big');
    const data = JSON.parse(await f.text()), inc = Array.isArray(data) ? data : data.projects;
    if (!Array.isArray(inc)) throw new Error('no projects');
    const clean = inc.filter(x => x && typeof x.name === 'string').slice(0, 200).map(x => ({
      id: uid(), name: String(x.name).slice(0, 80), subject: typeof x.subject === 'string' ? x.subject.slice(0, 20) : 'general', desc: String(x.desc || '').slice(0, 600),
      created: /^\d{4}-\d\d-\d\d$/.test(x.created) ? x.created : P.day(), challenge: typeof x.challenge === 'string' ? x.challenge.slice(0, 40) : null, problem: typeof x.problem === 'string' ? x.problem.slice(0, 40) : null,
      milestones: (Array.isArray(x.milestones) ? x.milestones : []).slice(0, 20).map(m => ({ t: String(m?.t ?? m).slice(0, 120), done: !!m?.done })) }));
    P.saveProjects([...clean, ...P.projects()]); msgP(`Imported ${clean.length} project(s).`);
  } catch { msgP('That file is not a valid projects export.'); }
  e.target.value = '';
});

// Prefill from links: ?subject=&title= (from Learn) or ?problem= (from Community)
const qs = new URLSearchParams(location.search);
if (qs.get('title')) { $('pName').value = qs.get('title').slice(0, 80); if ([...pSub.options].some(o => o.value === qs.get('subject'))) pSub.value = qs.get('subject'); }
const prob = PROBLEMS.find(p => p.id === qs.get('problem'));
if (prob) { $('pName').value = prob.title; $('pDesc').value = prob.text; if ([...pSub.options].some(o => o.value === prob.subject)) pSub.value = prob.subject; msgP('Filled in from the open problem board. Add milestones and press Create.'); }

// ---------- Ideas ----------
function ideaText() {
  return { title: $('iTitle').value.trim(), body: `Who it is for: ${$('iWho').value.trim()}\n\nProblem:\n${$('iProb').value.trim()}\n\nSolution:\n${$('iSol').value.trim()}\n\nHow to test it:\n${$('iTest').value.trim()}\n` };
}
function updMail() { const t = ideaText(); $('iMail').href = `mailto:${TO}?subject=${encodeURIComponent('[ApNamaCroSasS idea] ' + (t.title || 'New idea'))}&body=${encodeURIComponent(t.body)}`; }
$('ideaForm').addEventListener('input', updMail); updMail();
$('ideaForm').addEventListener('submit', e => {
  e.preventDefault(); const t = ideaText(); if (!t.title) return;
  addProject({ name: t.title, desc: [$('iProb').value.trim(), $('iSol').value.trim()].filter(Boolean).join(' → '), milestones: ['Research who has this problem', 'Sketch the solution', 'Build a prototype', $('iTest').value.trim() || 'Test it', 'Share results'] });
  e.target.reset(); updMail(); $('projects').scrollIntoView(); msgP(`Idea "${t.title}" is now a project.`);
});

// ---------- Weekly challenge (ISO week) ----------
function isoWeek(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return [t.getUTCFullYear(), Math.ceil(((t - y0) / 864e5 + 1) / 7)]; }
function renderWeekly() {
  const [y, w] = isoWeek(), c = WEEKLY[(y * 53 + w) % WEEKLY.length], key = `${c.id}-${y}w${w}`;
  const started = P.projects().some(p => p.challenge === key);
  $('weeklyBox').innerHTML = `<p style="color:var(--mute);font-size:14px">Week ${w}, ${y} · ${esc(subName(c.subject))}</p><h3 style="font-size:21px;margin:4px 0 6px">${esc(c.title)}</h3><p>${esc(c.text)}</p>
    <ol style="padding-left:20px">${c.milestones.map(m => `<li>${esc(m)}</li>`).join('')}</ol>
    ${started ? '<p><span class="status live">Started</span> It is in your project dashboard.</p>' : '<button class="pri" type="button" id="wStart">Start this challenge</button>'}`;
  $('wStart')?.addEventListener('click', () => { addProject({ name: `${c.title} (week ${w})`, subject: c.subject, desc: c.text, milestones: c.milestones, challenge: key }); msgP('Weekly challenge added to your projects.'); });
}

// ---------- Problems and featured ----------
$('probGrid').innerHTML = PROBLEMS.map(p => `<article class="tcard gcard lift" data-tilt><span class="ico" aria-hidden="true">${p.icon}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
  <button type="button" data-prob="${p.id}">Start a project</button></article>`).join('');
$('probGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-prob]'); if (!b) return; const p = PROBLEMS.find(x => x.id === b.dataset.prob);
  addProject({ name: p.title, subject: p.subject, desc: p.text, milestones: ['Understand the problem and who has it', 'Measure it', 'Design a solution', 'Build and test', 'Share what you learned'], problem: p.id });
  b.textContent = 'Added to your projects ✓'; b.disabled = true;
});
$('featGrid').innerHTML = FEATURED.map(f => `<article class="tcard gcard"><span class="ico" aria-hidden="true">${f.icon}</span><h3>${esc(f.title)}</h3>
  <span class="tag" style="justify-self:start">${esc(f.subject)} · team example</span><p>${esc(f.text)}</p><p style="font-size:13.5px"><b>Key lesson:</b> ${esc(f.learned)}</p></article>`).join('');

// ---------- Portfolio ----------
function portfolioHTML() {
  const list = P.projects(), badges = P.badges().filter(b => b.earned);
  return `<h3 style="font-size:22px">My ApNamaCroSasS portfolio</h3><p style="color:var(--mute)">Updated ${P.day()}</p>
  <h4>Badges earned (${badges.length})</h4><p>${badges.length ? badges.map(b => `${b.icon} ${esc(b.name)}`).join(' · ') : 'None yet. Pass quizzes in Learn and complete project milestones to earn badges.'}</p>
  <h4>Projects (${list.length})</h4>${list.length ? list.map(x => { const d = x.milestones.filter(m => m.done).length; return `<div style="margin:10px 0;padding:10px;border:1px solid var(--line);border-radius:10px"><b>${esc(x.name)}</b> <small>(${esc(subName(x.subject))}, ${d}/${x.milestones.length} milestones)</small>${x.desc ? `<p>${esc(x.desc)}</p>` : ''}<p style="font-size:13.5px">${x.milestones.map(m => (m.done ? '✅ ' : '⬜ ') + esc(m.t)).join('<br>')}</p></div>`; }).join('') : '<p>No projects yet.</p>'}`;
}
function renderPortfolio() { $('pfBox').innerHTML = portfolioHTML(); }
$('pfPrint').addEventListener('click', () => { document.body.classList.add('printpf'); window.print(); setTimeout(() => document.body.classList.remove('printpf'), 500); });
$('pfDl').addEventListener('click', () => {
  const doc = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>My portfolio</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:800px;margin:30px auto;padding:0 16px;color:#111}small{color:#555}</style></head><body>${portfolioHTML().replace(/var\(--line\)/g, '#ccc').replace(/var\(--mute\)/g, '#555')}<p><small>Made with ApNamaCroSasS</small></p></body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([doc], { type: 'text/html' })); a.download = 'my-portfolio.html'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
});

function renderAll() { renderProjects(); renderWeekly(); renderPortfolio(); }
P.onChange(renderAll); renderAll();
