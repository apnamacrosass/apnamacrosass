// Learning and knowledge center. Content: js/data/learn.js. Progress: js/progress.js (this browser only).
import { SUBJECTS, LEVELS } from './data/learn.js';

const P = window.apnamaProgress;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
const state = { sub: SUBJECTS[0].id, lvl: 0 };

const h = location.hash.match(/^#s=(\w+)(?:&l=(\d))?/);
if (h && byId[h[1]]) { state.sub = h[1]; state.lvl = Math.min(2, +(h[2] || 0)); }

const subjDone = s => [0, 1, 2].filter(l => P.passed(`${s.id}:${l}`)).length;

function renderSubjects() {
  $('subjGrid').innerHTML = SUBJECTS.map(s => {
    const n = subjDone(s);
    return `<button type="button" class="tcard gcard lift subj" data-tilt data-s="${s.id}" aria-pressed="${s.id === state.sub}" style="--c:${s.color}">
      <span class="ico" aria-hidden="true">${s.icon}</span><h3>${esc(s.name)}</h3><p>${esc(s.why)}</p>
      <span style="font-size:13px;color:var(--mute)">${n} of 3 levels passed</span><span class="bar" aria-hidden="true"><i style="width:${n / 3 * 100}%"></i></span></button>`;
  }).join('');
}
$('subjGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  state.sub = b.dataset.s; state.lvl = 0; history.replaceState(null, '', `#s=${state.sub}`);
  renderSubjects(); renderPath(); $('path').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

function renderPath() {
  const s = byId[state.sub], L = s.levels[state.lvl], qid = `${s.id}:${state.lvl}`;
  const best = P.get().quiz[qid];
  const tabs = LEVELS.map((n, i) => `<button type="button" role="tab" aria-selected="${i === state.lvl}" data-l="${i}">${n}${P.passed(`${s.id}:${i}`) ? ' <span class="ok" aria-label="passed">✓</span>' : ''}</button>`).join('');
  const quiz = L.quiz.map((q, qi) => `<fieldset data-q="${qi}"><legend>${qi + 1}. ${esc(q.q)}</legend>
    ${q.o.map((o, oi) => `<label><input type="radio" name="q${qi}" value="${oi}"> ${esc(o)}</label>`).join('')}<p class="why" hidden></p></fieldset>`).join('');
  const ch = s.challenge, chDone = !!P.get().challenges[s.id];
  $('pathBox').innerHTML = `
    <div class="row" style="justify-content:space-between"><h3 style="font-size:22px">${s.icon} ${esc(s.name)}</h3><a class="btn" href="#subjects">Change subject</a></div>
    <div class="lvltabs" role="tablist" aria-label="Level">${tabs}</div>
    <h4 style="margin:0 0 8px">Key ideas to understand</h4>
    <ul class="ideas">${L.ideas.map(([t, d]) => `<li><b>${esc(t)}</b>${esc(d)}</li>`).join('')}</ul>
    <h4 style="margin:18px 0 0">Quiz: ${LEVELS[state.lvl]} <span style="font-weight:500;color:var(--mute);font-size:14px">(pass with 2 of 3)${best ? ` · your best: ${best.score}/${best.total}` : ''}</span></h4>
    <form class="quiz" id="quizForm">${quiz}<div class="row"><button class="pri" type="submit">Check my answers</button><span class="result" id="qRes" aria-live="polite"></span></div></form>
    <div class="twocol" style="margin-top:18px">
      <div class="card"><h4 style="margin:0 0 6px">Practice challenge ${chDone ? '<span class="status live">Solved</span>' : ''}</h4><p>${esc(ch.q)}</p>
        <form class="row" id="chForm" style="margin-top:8px"><input id="chIn" ${ch.answer instanceof Array ? '' : 'inputmode="decimal"'} aria-label="Your answer" placeholder="Your answer${ch.unit ? ' (' + esc(ch.unit) + ')' : ''}"><button type="submit">Check</button></form>
        <p id="chRes" class="sr-live" aria-live="polite"></p><details><summary>Hint</summary><p>${esc(ch.hint)}</p></details></div>
      <div class="card"><h4 style="margin:0 0 6px">Project: ${esc(s.project.title)}</h4><ol style="margin:6px 0 10px;padding-left:20px">${s.project.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <div class="row"><a class="btn" href="${esc(s.project.tool[0])}">${esc(s.project.tool[1])}</a><a class="btn pri" href="create.html?subject=${s.id}&amp;title=${encodeURIComponent(s.project.title)}#projects">Start as a project</a></div></div>
    </div>
    <div class="twocol" style="margin-top:14px">
      <div><h4 style="margin:0 0 8px">Free courses and study materials</h4><ul class="rlist">${s.resources.map(([t, u, d]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a><small>${esc(d)}</small></li>`).join('')}</ul></div>
      <div><h4 style="margin:0 0 8px">Research papers</h4><ul class="rlist">${s.papers.map(([t, a, y, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a><small>${esc(a)}, ${y}</small></li>`).join('')}</ul>
      <p style="font-size:13px;color:var(--mute);margin-top:8px">Links go to the publisher, arXiv or DOI page. Some publishers ask for payment; arXiv versions are free.</p></div>
    </div>`;
  $('pathBox').querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => {
    state.lvl = +b.dataset.l; history.replaceState(null, '', `#s=${state.sub}&l=${state.lvl}`); renderPath();
  }));
  $('quizForm').addEventListener('submit', e => {
    e.preventDefault();
    let score = 0, answered = 0;
    L.quiz.forEach((q, qi) => {
      const fs = e.target.querySelector(`[data-q="${qi}"]`), pick = fs.querySelector('input:checked');
      fs.querySelectorAll('label').forEach((lab, oi) => { lab.classList.toggle('right', oi === q.a); lab.classList.toggle('wrong', !!pick && +pick.value === oi && oi !== q.a); });
      const why = fs.querySelector('.why'); why.hidden = false; why.textContent = (pick && +pick.value === q.a ? 'Correct. ' : 'Answer: ' + q.o[q.a] + '. ') + q.why;
      if (pick) answered++; if (pick && +pick.value === q.a) score++;
    });
    const r = $('qRes');
    if (!answered) { r.textContent = 'Pick an answer for each question first.'; r.className = 'result bad'; return; }
    P.quiz(qid, score, L.quiz.length);
    const pass = score / L.quiz.length >= 2 / 3;
    r.textContent = `${score} of ${L.quiz.length} right. ${pass ? (state.lvl < 2 ? 'Passed! Try the next level.' : 'Passed the Advanced level!') : 'Read the explanations and try again.'}`;
    r.className = 'result ' + (pass ? 'good' : 'bad');
  });
  $('chForm').addEventListener('submit', e => {
    e.preventDefault();
    const raw = $('chIn').value.trim(), res = $('chRes');
    let ok;
    if (ch.answer instanceof Array) ok = ch.answer.includes(raw.toLowerCase().replace(/[^a-z']/g, ''));
    else {
      const v = parseFloat(raw.replace(/,/g, ''));
      if (Number.isNaN(v)) { res.textContent = 'Enter a number.'; return; }
      ok = (ch.accept || [ch.answer]).some(a => Math.abs(v - a) <= (ch.tol || 0));
    }
    if (ok) { P.challenge(s.id); res.innerHTML = `<b style="color:#22c55e">Correct!</b> ${esc(ch.explain)}`; }
    else res.textContent = 'Not quite. Check the hint and try again.';
  });
}

// Daily challenge: one quiz question chosen from the whole pool by date, the same for everyone that day.
function renderDaily() {
  const pool = []; SUBJECTS.forEach(s => s.levels.forEach((L, li) => L.quiz.forEach(q => pool.push({ s, li, q }))));
  const today = P.day(); let hsh = 0; for (const c of today) hsh = (hsh * 31 + c.charCodeAt(0)) >>> 0;
  const { s, li, q } = pool[hsh % pool.length];
  const done = P.get().daily[today];
  $('dailyBox').innerHTML = `<p style="color:var(--mute);font-size:14px">${s.icon} ${esc(s.name)} · ${LEVELS[li]} · ${today}</p>
    <form class="quiz" id="dailyForm" style="margin-top:6px"><fieldset><legend>${esc(q.q)}</legend>
    ${q.o.map((o, oi) => `<label><input type="radio" name="d" value="${oi}" ${done ? 'disabled' : ''}> ${esc(o)}</label>`).join('')}<p class="why" ${done ? '' : 'hidden'}>${done ? `You answered today (${done === 'right' ? 'correct' : 'tried'}). ${esc(q.why)} Come back tomorrow.` : ''}</p></fieldset>
    ${done ? '' : '<div class="row"><button class="pri" type="submit">Answer</button></div>'}</form>`;
  if (done) return;
  $('dailyForm').addEventListener('submit', e => {
    e.preventDefault();
    const pick = e.target.querySelector('input:checked'); if (!pick) return;
    const right = +pick.value === q.a; P.dailyDone(right);
    e.target.querySelectorAll('label').forEach((lab, oi) => { lab.classList.toggle('right', oi === q.a); lab.classList.toggle('wrong', oi === +pick.value && !right); });
    e.target.querySelectorAll('input').forEach(i => { i.disabled = true; });
    const w = e.target.querySelector('.why'); w.hidden = false; w.textContent = `${right ? 'Correct!' : 'Answer: ' + q.o[q.a] + '.'} ${q.why} Streak: ${P.streak()} day(s).`;
    e.target.querySelector('button')?.remove();
  });
}

function renderProgress() {
  const p = P.get(), passed = Object.keys(p.quiz).filter(P.passed).length, total = SUBJECTS.length * 3;
  $('lPassed').textContent = passed; $('lStreak').textContent = P.streak();
  $('progBox').innerHTML = `<div class="card gcard"><div class="row" style="justify-content:space-between"><b>${passed} of ${total} levels passed</b><span style="color:var(--mute);font-size:14px">${Object.keys(p.challenges).length} challenges solved · ${P.streak()}-day streak</span></div>
    <div class="bar" style="margin-top:8px"><i style="width:${passed / total * 100}%"></i></div></div>`;
  $('badgeList').innerHTML = P.badges().map(b => `<li class="badge${b.earned ? ' on' : ''}"><span class="bi" aria-hidden="true">${b.icon}</span><div><b>${esc(b.name)}</b>${b.earned ? ' <span class="status live">Earned</span>' : ''}<small>${esc(b.how)} (${b.have}/${b.need})</small></div></li>`).join('');
}
$('resetProg').addEventListener('click', () => {
  if (!confirm('Delete your quiz scores, streak and solved challenges in this browser? Projects are kept.')) return;
  localStorage.removeItem('apnama-progress'); renderAll();
});

function renderAll() { renderSubjects(); renderPath(); renderDaily(); renderProgress(); }
P.onChange(() => { renderSubjects(); renderProgress(); });
renderAll();
