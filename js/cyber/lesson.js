// One lesson: walks through the steps, keeps the lamps above the table right, reads aloud if wanted, asks two questions.
import { $, el, tell, shuffle, still, clamp } from '../kit.js';
import { speak, hush, canSay } from '../say.js';
import { board } from './board.js';

export function player(root, { onStep, onDone }) {
  const by = id => root.querySelector(`#${id}`), table = board(by('table'), by('tags')), voice = by('voice'); let les = null, at = -1, playing = false, round = 0, loud = false;
  // Everything that is true after step k, worked out from the start, so that every step can be opened at once.
  function truth(k) {
    const here = new Set(les.actors.filter(a => !a.later).map(a => a.id)), fallen = new Set(), kept = [], lamps = Object.fromEntries(les.status.map(s => [s.id, '–']));
    les.steps.slice(0, k + 1).forEach(s => { for (const id of s.enter ?? []) { here.add(id); fallen.delete(id); } for (const id of s.fall ?? []) fallen.add(id); for (const [id, kind] of s.take ?? []) { const i = kept.findIndex(x => x[0] === id && x[1] === kind); if (i >= 0) kept.splice(i, 1); } kept.push(...s.put ?? []); Object.assign(lamps, s.set); });
    const danger = les.status.some(s => s.bad.includes(lamps[s.id])) ? 'bad' : Object.values(lamps).every(x => !x || x === '–') ? '' : 'good'; return { here, fallen, kept, lamps, danger };
  }
  function lamps(now) { for (const s of les.status) { const box = by(`lamp-${s.id}`), text = now[s.id] || '–', is = text === '–' ? '' : s.bad.includes(text) ? 'bad' : 'good'; if (box.dataset.is !== is || box.lastChild.textContent !== text) { box.dataset.is = is; box.lastChild.textContent = text; } } }
  async function go(k, moving = true) {
    k = clamp(k, 0, les.steps.length - 1); const mine = ++round, step = les.steps[k], was = truth(k - 1), now = truth(k), first = at !== k; at = k; table.stop(); hush();
    by('say').textContent = step.say; const paper = by('paper'); paper.replaceChildren(...(step.paper ?? []).map((t, i) => el(i ? 'span' : 'b', null, t))); paper.hidden = !step.paper; for (const b of by('dots').children) { const i = +b.dataset.k; b.setAttribute('aria-current', i === k ? 'step' : 'false'); b.classList.toggle('been', i < k); }
    by('back').disabled = k === 0; by('next').firstChild.textContent = k === les.steps.length - 1 ? 'Questions' : 'Next'; if (first) tell(`Step ${k + 1} of ${les.steps.length}. ${step.say}`); onStep?.(k);
    const talk = loud ? speak(step.say, { lang: 'en-IN', rate: 0.95 }) : null; table.show({ here: now.here, fallen: step.send ? was.fallen : now.fallen, kept: step.send && moving ? was.kept : now.kept, mark: step.mark, bubble: step.send && moving ? {} : step.bubble, danger: step.send && moving ? was.danger : now.danger }); lamps(step.send && moving ? was.lamps : now.lamps);
    if (step.send && moving) { let last = Promise.resolve(); for (const m of step.send) { if (m.with) last = Promise.all([last, table.send(m)]); else { await last; if (mine !== round) return false; last = table.send(m); } } await last; if (mine !== round) return false; table.show({ here: now.here, fallen: now.fallen, kept: now.kept, mark: step.mark, bubble: step.bubble, danger: now.danger }); lamps(now.lamps); }
    await talk; return mine === round;
  }
  async function play(on) {
    playing = on; by('play').setAttribute('aria-pressed', on); by('play').lastChild.textContent = on ? 'Stop' : 'Play'; if (!on) { hush(); return; }
    if (at >= les.steps.length - 1) at = -1; for (let k = loud || at < 0 ? Math.max(0, at) : at + 1; playing && k < les.steps.length; k++) { if (!await go(k)) return; const mine = round; await new Promise(r => { setTimeout(r, loud ? 500 : 1500 + les.steps[k].say.length * 34); }); if (mine !== round) return; } if (playing) play(false);
  }
  const step = d => { if (playing) play(false); if (d > 0 && at >= les.steps.length - 1) { by('ask').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); by('ask').querySelector('button')?.focus({ preventScroll: true }); } else go(at + d); };
  by('next').addEventListener('click', () => step(1)); by('back').addEventListener('click', () => step(-1)); by('play').addEventListener('click', () => play(!playing)); by('dots').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { if (playing) play(false); go(+b.dataset.k); } });
  voice.hidden = !canSay; voice.addEventListener('click', () => { loud = !loud; voice.setAttribute('aria-pressed', loud); if (loud) speak(les.steps[at].say, { lang: 'en-IN', rate: 0.95 }); else hush(); });
  root.addEventListener('keydown', e => { if (e.target.closest('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if (e.target === by('table')) table.turn(e.key === 'ArrowRight' ? -0.12 : 0.12); else step(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); } });

  function questions() {
    let right = 0, open = les.quiz.length; const box = by('ask'); box.replaceChildren(...les.quiz.map((q, n) => {
      const why = el('p.cy-why', { role: 'status' }), list = shuffle(q.a.map((t, i) => ({ t, ok: i === 0 }))).map(a => { const b = el('button', { type: 'button' }, a.t); b.ok = a.ok; return b; }), set = el('fieldset.cy-q', null, el('legend', null, q.q), el('div', null, list), why);
      set.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || set.dataset.done) return; set.dataset.done = b.ok ? 'right' : 'wrong'; for (const x of list) { x.disabled = true; x.dataset.is = x.ok ? 'right' : x === b ? 'wrong' : ''; } why.textContent = `${b.ok ? 'Right.' : 'Not quite.'} ${q.why}`; right += b.ok ? 1 : 0; if (!--open) onDone?.(les.id, right, les.quiz.length); }); set.dataset.n = n; return set; }));
  }
  return {
    open(lesson) {
      play(false); round++; les = lesson; at = -1; by('lamps').replaceChildren(...les.status.map(s => el(`div#lamp-${s.id}.lamp`, null, el('i', { 'aria-hidden': 'true' }), el('span', null, s.text), el('b', null, '–')))); by('dots').replaceChildren(...les.steps.map((_, i) => el('button', { type: 'button', 'data-k': i, 'aria-label': `Step ${i + 1}` }, i + 1)));
      const most = Math.max(0, ...les.steps.map(s => s.paper?.length ?? 0)); by('slot').style.setProperty('--lines', most); by('slot').style.setProperty('--room', most ? '30px' : '0px');
      by('table').setAttribute('aria-label', `A table with ${les.actors.map(a => a.name).join(', ')}. The text below tells what happens. Arrow keys turn it.`); table.set(les.actors, les.links); questions(); go(0);
    },
    redraw() { if (!les) return; table.set(les.actors, les.links); go(Math.max(0, at), false); }, stop() { play(false); round++; table.stop(); hush(); }, get step() { return at; }, flat: table.flat,
  };
}
