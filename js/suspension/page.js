// suspension.html: starts the stage, switches between the four tools and cleans up when the visitor leaves.
import { $, still, tabs } from '../kit.js';
import { cutTool, measureTool, partsTool } from './bench.js';
import { driveTool } from './drive.js';
import { lessons } from './lessons.js';
import { openStage } from './stage.js';

const lab = $('#machine'), top = () => lab.getBoundingClientRect().top; let mode = 'parts', tools = null, stage = null;

function enter(name, before) {
  mode = name; for (const p of ['parts', 'measure', 'cut', 'drive']) $(`#sp-${p}`).hidden = p !== name; lab.dataset.mode = name; if (!tools || before === name) return;
  if (before === 'parts') { tools.parts.choose(null, false); tools.parts.together(); } else tools[before].open(false);
  if (name === 'parts') stage.look('left'); else tools[name].open(true);
  $('#suhint').hidden = name !== 'measure'; if (name === 'measure') $('#suhint').textContent = 'Tap two points on the machine.';
}
const pick = tabs($('.su-tabs'), name => enter(name, mode));
// On a phone the tool lies below the first screen: bring the machine to the top, its controls follow
$('.su-tabs').addEventListener('click', () => { if (innerWidth < 1000 && top() > 72) lab.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); });
lessons(id => { pick('parts'); tools?.parts.choose(id); lab.scrollIntoView({ block: 'start' }); });

function start() {
  stage = openStage($('#sucan'), hit => { if (mode === 'measure') { if (hit) tools.measure.add(hit.point); } else tools.parts.choose(hit?.id ?? null); });
  if (!stage) { $('#suwait').textContent = 'This browser cannot show 3D. The lessons below work without it.'; lab.classList.add('su-flat'); return; }
  tools = { parts: partsTool(stage), measure: measureTool(stage), cut: cutTool(stage), drive: driveTool(stage) }; if (mode !== 'parts') enter(mode, 'parts');
  const ready = () => { stage.after.delete(ready); $('#suwait').hidden = true; }; stage.after.add(ready);
  const views = { left: () => stage.turnBy(-0.35, 0), right: () => stage.turnBy(0.35, 0), up: () => stage.turnBy(0, -0.22), down: () => stage.turnBy(0, 0.22), near: () => stage.zoomBy(0.8), far: () => stage.zoomBy(1.25), whole: () => stage.look('left') };
  $('.su-view').addEventListener('click', e => views[e.target.closest('button')?.dataset.view]?.());
  addEventListener('pagehide', () => { tools.measure.free(); tools.drive.free(); stage.free(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}
{ const want = location.hash.slice(1); if (['measure', 'cut', 'drive'].includes(want)) pick(want); }
// The page is painted first: building the machine takes a moment on a slow phone
requestAnimationFrame(() => setTimeout(start));
