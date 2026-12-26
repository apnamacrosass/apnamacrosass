// The machine at rest: taking it apart, the list of parts, measuring, cutting it open.
import { $, $$, clamp, el, tell } from '../kit.js';
const MM = 500, whole = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }), ease = t => t * t * (3 - 2 * t);

export function partsTool(stage) {
  const { model } = stage, list = $('#suparts'), cap = $('#sucap'), range = $('#suapart'), out = $('#suapartout'), all = $('#suall'), half = $('#suapartgo'), rows = new Map(); let chosen = null, apart = 0, drawn = 0;
  // the outer parts leave first, the frame last
  const spread = k => { model.parts.forEach((p, i) => { const from = i / model.parts.length * 0.4; p.group.position.lerpVectors(p.home, p.away, ease(clamp((k - from) / 0.6, 0, 1))); }); model.baked(1 - 0.65 * k); stage.zoomBy((1 + 0.66 * k) / (1 + 0.66 * drawn), 0.05); drawn = k; stage.draw(); };
  const setApart = v => { apart = v; range.value = Math.round(v * 100); out.textContent = v < 0.005 ? 'together' : v > 0.995 ? 'fully apart' : `${Math.round(v * 100)} %`; half.textContent = v > 0.5 ? 'Put it together' : 'Take it all apart'; spread(v); };
  range.addEventListener('input', () => { stop(); setApart(range.value / 100); });
  let run = null; const stop = () => { stage.jobs.delete(run); run = null; }, glideTo = goal => { stop(); const from = apart; let t = 0; run = step => { t = Math.min(1, t + step / 1.6); setApart(from + (goal - from) * ease(t)); if (t === 1) stop(); return true; }; stage.jobs.add(run); };
  half.addEventListener('click', () => glideTo(apart > 0.5 ? 0 : 1));

  const shown = p => p.group.visible, count = () => { const n = model.parts.filter(p => !shown(p)).length; all.disabled = !n; all.textContent = n ? `Show all again (${n} hidden)` : 'Nothing is hidden'; };
  function show(p, on) { p.group.visible = on; const [, eye] = rows.get(p.id); eye.textContent = on ? 'Hide' : 'Show'; eye.setAttribute('aria-label', `${on ? 'Hide' : 'Show'}: ${p.name}`); rows.get(p.id)[2].classList.toggle('su-gone', !on); if (chosen === p) $('#sucaphide').textContent = on ? 'Hide this part' : 'Show it again'; count(); stage.draw(); }
  function choose(id, speak = true) {
    chosen = model.parts.find(p => p.id === id) ?? null; model.mark(chosen?.id ?? null); for (const [key, [name]] of rows) name.setAttribute('aria-pressed', key === id); cap.hidden = !chosen; $('#suhint').hidden = true;
    if (chosen) { $('b', cap).textContent = chosen.name; $('span', cap).textContent = chosen.line; $('#sucaphide').textContent = shown(chosen) ? 'Hide this part' : 'Show it again'; if (speak) tell(`${chosen.name}. ${chosen.line}`); } stage.lift(chosen && cap);
  }
  for (const p of model.parts) {
    const name = el('button.su-name', { type: 'button', 'aria-pressed': 'false', onclick: () => choose(chosen === p ? null : p.id) }, p.name), eye = el('button.su-eye', { type: 'button', 'aria-label': `Hide: ${p.name}`, onclick: () => show(p, !shown(p)) }, 'Hide'), row = el('li', {}, name, eye); rows.set(p.id, [name, eye, row]); list.append(row);
  }
  list.addEventListener('keydown', e => { const names = $$('.su-name', list), i = names.indexOf(e.target), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: names.length - 1 }[e.key]; if (i < 0 || to === undefined) return; e.preventDefault(); names[(to + names.length) % names.length].focus(); });
  all.addEventListener('click', () => { model.parts.forEach(p => show(p, true)); }); $('#sucaphide').addEventListener('click', () => { if (chosen) show(chosen, !shown(chosen)); }); $('#sucapalone').addEventListener('click', () => { if (chosen) model.parts.forEach(p => show(p, p === chosen)); });
  count(); return { choose, together: () => { if (apart) { stop(); setApart(0); } }, get chosen() { return chosen?.id ?? null; } };
}

export function measureTool(stage) {
  const { T, scene, model } = stage, group = new T.Group(), ball = new T.SphereGeometry(1, 16, 12), ink = new T.MeshBasicMaterial({ color: '#ff5a1f', depthTest: false, transparent: true, toneMapped: false }), dots = [0, 1].map(() => { const m = new T.Mesh(ball, ink); m.renderOrder = 9; m.visible = false; group.add(m); return m; }), rod = new T.CylinderGeometry(1, 1, 1, 8), line = new T.Mesh(rod, ink), up = new T.Vector3(0, 1, 0);
  ink.color.convertSRGBToLinear(); line.renderOrder = 9; line.visible = false; group.add(line); group.visible = false; scene.add(group); const label = $('#sudim'), out = $('#sumeasure'), from = $('#sufrom'), to = $('#suto'); let pts = [];
  for (const s of [from, to]) { s.append(el('option', { value: '' }, 'a point you tap'), ...model.parts.filter(p => p.id !== 'other').map(p => el('option', { value: p.id }, `middle of: ${p.name}`))); s.addEventListener('change', () => { const pick = [from, to].map(q => model.parts.find(p => p.id === q.value)); if (pick[0] && pick[1]) { pts = pick.map(p => p.centre.clone().add(p.group.position)); show(); } }); }
  function show() {
    dots.forEach((d, i) => { d.visible = !!pts[i]; if (pts[i]) d.position.copy(pts[i]); }); line.visible = pts.length === 2; label.hidden = pts.length < 2 || !group.visible;
    if (pts.length === 1) out.textContent = 'First point set. Now tap the second one.'; if (!pts.length) out.textContent = 'Tap two points on the machine.';
    if (pts.length === 2) { const d = pts[1].clone().sub(pts[0]), mm = d.length() * MM, text = `${whole.format(mm)} mm`; line.position.copy(pts[0]).add(pts[1]).multiplyScalar(0.5); line.quaternion.setFromUnitVectors(up, d.clone().normalize()); line.scale.y = d.length(); label.textContent = text; out.textContent = `${text} (${(mm / 25.4).toFixed(1)} inches). Along the truck ${whole.format(Math.abs(d.x) * MM)} mm, up or down ${whole.format(Math.abs(d.y) * MM)} mm, across ${whole.format(Math.abs(d.z) * MM)} mm.`; }
    stage.draw();
  }
  stage.after.add(() => { if (!group.visible) return; for (const d of dots) d.scale.setScalar(stage.camera.position.distanceTo(d.position) * 0.0075); line.scale.x = line.scale.z = stage.camera.position.distanceTo(line.position) * 0.0021; if (pts.length === 2) { const [x, y, ok] = stage.onPage(pts[0].clone().add(pts[1]).multiplyScalar(0.5)); label.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; label.hidden = !ok; } });
  $('#suclear').addEventListener('click', () => { pts = []; from.value = to.value = ''; show(); });
  return { add(p) { if (pts.length === 2) pts = []; from.value = to.value = ''; pts.push(p); show(); }, open(on) { group.visible = on; show(); }, free() { ball.dispose(); ink.dispose(); rod.dispose(); } };
}

// Three ways to cut: from the side, from the front, from above. [normal, where nothing is cut, where most is cut, a good start]
const CUTS = { side: [[0, 0, -1], 2.65, -0.4, 1.5], front: [[1, 0, 0], 3.15, -2.2, 1.63], top: [[0, -1, 0], 4.45, 0.4, 2.05] };
export function cutTool(stage) {
  const { T, model } = stage, plane = new T.Plane(new T.Vector3(0, 0, -1), 1.5), range = $('#sucut'), out = $('#sucutout'), ways = $$('#sucutways button'); let way = 'side';
  const at = () => { const [, a, b] = CUTS[way]; return a + (b - a) * range.value / 1000; }, set = () => { plane.normal.set(...CUTS[way][0]); plane.constant = at(); out.textContent = `${whole.format((CUTS[way][1] - at()) * MM / 10)} cm deep`; stage.draw(); };
  const start = name => { way = name; const [, a, b, s] = CUTS[name]; range.value = Math.round((s - a) / (b - a) * 1000); ways.forEach(w => w.setAttribute('aria-pressed', w.dataset.way === name)); set(); };
  range.addEventListener('input', set); ways.forEach(w => w.addEventListener('click', () => { start(w.dataset.way); stage.look(VIEW[w.dataset.way]); })); start('side');
  return { open(on) { model.cut(on ? plane : null); stage.draw(); if (on) stage.look(VIEW[way]); } };
}
const VIEW = { side: [[-3.2, 3.0, 8.4], [-0.5, 2.15, 1.2], 36], front: [[-8.6, 3.2, 4.4], [-0.6, 2.1, 0.7], 36], top: [[-4.2, 8.2, 5.4], [-0.3, 1.6, 0.5], 36] };
