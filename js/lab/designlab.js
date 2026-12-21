// 3D Design Lab UI: Learn → Quick check → Design → Test results, for five experiments.
// Everything is calculated in the browser from the formulas in designlab-data.js.
// Progress (passed checks, finished experiments, attempts) is kept only in this browser's localStorage.
import { EXPERIMENTS } from './designlab-data.js';

const root = document.getElementById('designlab');
if (root) init();

function init() {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'apnama-dlab';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { saved = {}; }
  saved.quiz ||= {}; saved.done ||= {}; saved.log ||= {}; saved.params ||= {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode: progress is not kept */ } };

  const ui = {}; // per experiment: { step, params, result, hint, quizWrong:Set }
  for (const e of EXPERIMENTS) {
    const p = { ...e.defaults, ...(saved.params[e.id] || {}) };
    for (const k of Object.keys(p)) if (!(k in e.defaults)) delete p[k];
    ui[e.id] = { step: 'learn', params: p, result: null, hint: false, wrong: new Set() };
  }
  let cur = EXPERIMENTS[0];
  let room = null, roomFailed = false;

  const exps = $('dlExps'), steps = $('dlSteps'), body = $('dlBody'), status = $('dlStatus');
  const STEPS = [['learn', '1 · Learn'], ['check', '2 · Check'], ['design', '3 · Design'], ['result', '4 · Test result']];

  function renderExps() {
    exps.innerHTML = EXPERIMENTS.map(e => `<button type="button" role="tab" data-exp="${e.id}" aria-selected="${e === cur}" style="--ec:${e.col}">
      <span aria-hidden="true">${e.icon}</span> ${esc(e.short)}${saved.done[e.id] ? ' <b class="dlok" aria-label="passed">✓</b>' : ''}</button>`).join('');
    const n = EXPERIMENTS.filter(e => saved.done[e.id]).length;
    $('dlProg').textContent = `${n} of ${EXPERIMENTS.length} experiments passed`;
    $('dlProgBar').style.width = `${(n / EXPERIMENTS.length) * 100}%`;
  }
  function locked(step) {
    if (step === 'design') return !saved.quiz[cur.id];
    if (step === 'result') return !ui[cur.id].result;
    return false;
  }
  function renderSteps() {
    const u = ui[cur.id];
    steps.innerHTML = STEPS.map(([k, t]) => `<button type="button" data-step="${k}" ${u.step === k ? 'aria-current="step"' : ''} ${locked(k) ? 'disabled' : ''}>${t}${locked(k) && k === 'design' ? ' 🔒' : ''}</button>`).join('');
  }
  function setStatus() {
    const r = ui[cur.id].result;
    status.className = 'dlstatus' + (r ? (r.pass ? ' pass' : ' fail') : '');
    status.textContent = r ? (r.pass ? 'Powered on: your design works safely' : `Powered on: ${r.checks.filter(c => !c.ok).length} of ${r.checks.length} checks failed`) : 'Power off: design, then press Test';
  }
  function show3d() { if (room) room.show(cur, ui[cur.id].params, ui[cur.id].result); setStatus(); }

  function paramHtml(p, v) {
    if (p.type === 'select') return `<label class="dlp"><span>${esc(p.label)}</span><select data-p="${p.id}">${p.opts.map(([val, t]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    return `<label class="dlp"><span>${esc(p.label)}: <output data-o="${p.id}">${v}${p.unit}</output></span>
      <span class="dlrange"><button type="button" class="dlstep" data-inc="${p.id}" data-d="-1" aria-label="Decrease ${esc(p.label)}">−</button>
      <input type="range" data-p="${p.id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}">
      <button type="button" class="dlstep" data-inc="${p.id}" data-d="1" aria-label="Increase ${esc(p.label)}">+</button></span></label>`;
  }

  function renderBody() {
    const e = cur, u = ui[e.id];
    if (u.step === 'learn') {
      body.innerHTML = `<h3>1 · Learn: ${esc(e.name)}</h3><p>${esc(e.learn.intro)}</p>
        <ul class="dllist">${e.learn.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="dlsmall">Formulas you will use:</p><div class="dlform">${e.learn.formulas.map(t => `<code>${esc(t)}</code>`).join('')}</div>
        <div class="row"><button type="button" class="pri" data-go="check">I have read it: take the quick check →</button></div>`;
    } else if (u.step === 'check') {
      const q = e.quiz, passed = !!saved.quiz[e.id];
      body.innerHTML = `<h3>2 · Quick check</h3><p class="dlq">${esc(q.q)}</p>
        <div class="dlopts">${q.opts.map((t, i) => `<button type="button" data-opt="${i}" class="${passed && i === q.ok ? 'right' : u.wrong.has(i) ? 'wrong' : ''}" ${u.wrong.has(i) || passed ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>
        <div class="dlwhy" id="dlWhy" role="status">${passed ? `<p class="good">✓ ${esc(q.why[q.ok])}</p><button type="button" class="pri" data-go="design">Start designing →</button>` : ''}</div>`;
    } else if (u.step === 'design') {
      body.innerHTML = `<h3>3 · Design it yourself</h3><p>Choose every value. Nothing is worked out for you until you press <b>Test my design</b>; the equipment on the bench changes as you go.</p>
        <div class="dlparams">${e.params.map(p => paramHtml(p, u.params[p.id])).join('')}</div>
        <p class="dlsum" id="dlSum"><b>Your design:</b> ${esc(e.summary(u.params))}</p>
        <div class="row"><button type="button" class="pri" data-act="test">⚡ Test my design</button><button type="button" data-act="reset">Reset to start values</button><button type="button" data-go="learn">Read the notes again</button></div>`;
    } else {
      const r = u.result, bad = r.checks.filter(c => !c.ok).length, log = saved.log[e.id] || [];
      const next = EXPERIMENTS[(EXPERIMENTS.indexOf(e) + 1) % EXPERIMENTS.length];
      body.innerHTML = `<div class="dlverdict ${r.pass ? 'pass' : 'fail'}" role="status"><b>${r.pass ? '✓ PASS: it works safely' : '✗ FAIL: not safe or not working'}</b>
          <span>${r.checks.length - bad} of ${r.checks.length} checks passed · attempt ${log.length}</span></div>
        <p class="dlsum"><b>You tested:</b> ${esc(e.summary(u.params))}</p>
        <ul class="dlchecks">${r.checks.map(c => `<li class="${c.ok ? 'ok' : 'bad'}"><b>${c.ok ? '✓' : '✗'} ${esc(c.name)}</b><code>${esc(c.calc)}</code>${c.why ? `<span>${esc(c.why)}</span>` : ''}</li>`).join('')}</ul>
        ${r.pass ? `<p class="good">Well designed. Every check passes with the real formulas. Try a different design that also passes, or move on.</p>` :
          `<div class="dlhint">${u.hint ? `<b>Hint</b><p>${esc(r.hint)}</p>` : `<p>Read the red lines above: each one shows the number that broke the rule. Mistakes are how engineers learn. Change your design and test again.</p><button type="button" data-act="hint">Show a hint</button>`}</div>`}
        <div class="row"><button type="button" class="pri" data-go="design">${r.pass ? 'Change the design' : 'Change design and try again'}</button>
          ${r.pass ? `<button type="button" data-next="${next.id}">Next: ${esc(next.name)} →</button>` : ''}<button type="button" data-act="reset">Reset to start values</button></div>
        ${log.length ? `<h4 class="dlh4">Your attempts on this experiment</h4><ol class="dllog">${log.slice(-8).map(a => `<li class="${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? '✓' : '✗'}</b> ${esc(a.s)}</li>`).join('')}</ol><button type="button" class="dlclear" data-act="clearlog">Clear my attempts</button>` : ''}`;
    }
  }
  function render() { renderExps(); renderSteps(); renderBody(); }
  function go(step) { if (locked(step)) return; ui[cur.id].step = step; renderSteps(); renderBody(); }

  function changed(id, val) {
    const u = ui[cur.id];
    u.params[id] = val; u.result = null; u.hint = false;
    saved.params[cur.id] = u.params; save();
    const sum = $('dlSum'); if (sum) sum.innerHTML = `<b>Your design:</b> ${esc(cur.summary(u.params))}`;
    renderSteps(); show3d();
  }

  exps.addEventListener('click', ev => {
    const b = ev.target.closest('[data-exp]'); if (!b) return;
    cur = EXPERIMENTS.find(e => e.id === b.dataset.exp); render(); show3d();
  });
  steps.addEventListener('click', ev => { const b = ev.target.closest('[data-step]'); if (b && !b.disabled) go(b.dataset.step); });
  body.addEventListener('input', ev => {
    const el = ev.target.closest('[data-p]'); if (!el) return;
    const p = cur.params.find(x => x.id === el.dataset.p);
    const val = p.type === 'range' ? Number(el.value) : (typeof cur.defaults[p.id] === 'number' ? Number(el.value) : el.value);
    const o = body.querySelector(`[data-o="${p.id}"]`); if (o) o.textContent = val + (p.unit || '');
    changed(p.id, val);
  });
  body.addEventListener('click', ev => {
    const t = ev.target.closest('button'); if (!t) return;
    const u = ui[cur.id];
    if (t.dataset.go) return go(t.dataset.go);
    if (t.dataset.next) { cur = EXPERIMENTS.find(e => e.id === t.dataset.next); render(); show3d(); return; }
    if (t.dataset.inc) {
      const p = cur.params.find(x => x.id === t.dataset.inc), inp = body.querySelector(`input[data-p="${p.id}"]`);
      const v = Math.min(p.max, Math.max(p.min, Math.round((Number(inp.value) + Number(t.dataset.d) * p.step) * 100) / 100));
      inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (t.dataset.opt !== undefined) {
      const i = +t.dataset.opt, q = cur.quiz, why = $('dlWhy');
      if (i === q.ok) {
        saved.quiz[cur.id] = true; save(); renderSteps();
        body.querySelectorAll('[data-opt]').forEach(b => { b.disabled = true; if (+b.dataset.opt === q.ok) b.className = 'right'; });
        why.innerHTML = `<p class="good">✓ ${esc(q.why[i])}</p><button type="button" class="pri" data-go="design">Start designing →</button>`;
      } else {
        u.wrong.add(i); t.className = 'wrong'; t.disabled = true;
        why.innerHTML = `<p class="badtxt">✗ Not quite. ${esc(q.why[i])}</p><p class="dlsmall">Pick another answer, or <button type="button" class="linkbtn" data-go="learn">read the notes again</button>.</p>`;
      }
      return;
    }
    const act = t.dataset.act;
    if (act === 'test') {
      const r = cur.compute(u.params); u.result = r; u.hint = false;
      (saved.log[cur.id] ||= []).push({ ok: r.pass, s: cur.summary(u.params) });
      saved.log[cur.id] = saved.log[cur.id].slice(-20);
      if (r.pass) saved.done[cur.id] = true;
      save(); u.step = 'result'; render(); show3d();
      body.querySelector('.dlverdict')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } else if (act === 'reset') {
      u.params = { ...cur.defaults }; u.result = null; u.hint = false; delete saved.params[cur.id]; save();
      u.step = 'design'; render(); show3d();
    } else if (act === 'hint') { u.hint = true; renderBody(); }
    else if (act === 'clearlog') { delete saved.log[cur.id]; save(); renderBody(); }
  });

  $('dlHome').addEventListener('click', () => room && room.home());
  $('dlLbl').addEventListener('click', ev => { const on = ev.currentTarget.getAttribute('aria-pressed') !== 'true'; ev.currentTarget.setAttribute('aria-pressed', on); room && room.setLabels(on); });
  $('dlRestart').addEventListener('click', () => {
    if (!confirm('Clear all Design Lab progress saved in this browser?')) return;
    saved = { quiz: {}, done: {}, log: {}, params: {} }; save();
    for (const e of EXPERIMENTS) ui[e.id] = { step: 'learn', params: { ...e.defaults }, result: null, hint: false, wrong: new Set() };
    render(); show3d();
  });

  render(); setStatus();

  // Load the 3D room only when the section comes near the screen.
  const io = new IntersectionObserver(async es => {
    if (!es.some(x => x.isIntersecting) || room || roomFailed) return;
    io.disconnect();
    const load = $('dlLoad');
    try {
      if (!window.THREE || !window.THREE.OrbitControls) throw new Error('3D library not loaded');
      const { createLabRoom } = await import('./designlab3d.js');
      room = createLabRoom($('dlView'), { labels: $('dlLabels') });
      load.hidden = true; show3d();
    } catch (err) {
      roomFailed = true;
      load.textContent = 'The 3D room could not load on this device. The lessons, checks and calculations still work.';
      console.warn('Design lab 3D:', err);
    }
  }, { rootMargin: '300px' });
  io.observe($('dlView'));
}
