// The board lab: one stage, four modes. This file puts the modes, the board and the address of the page together.
import { $, el, tabs, store, tell, still } from '../kit.js';
import { BOARDS, load } from './boards.js';
import { Choose } from './choose.js';
import { Explore } from './explore.js';

const KEY = 'apnama-boards', memory = store.get(KEY, {}), keep = () => store.set(KEY, memory);
const canvas = $('#blcanvas'), main = $('.bl-main'), hint = $('#blhint'), tag = $('#bltag'), tools = $('#bltools'), pick = $('#blpick');

async function start() {
  const [{ Stage }, room, { makeBoard }] = await Promise.all([import('./stage.js'), import('./room.js'), import('./board3d.js')]);
  const stage = new Stage(canvas), ring = room.ring(stage); stage.scene.add(room.ground(stage), ring.all); stage.camera.far = 3000;
  const app = {
    stage, room, ring, memory, keep, id: BOARDS.includes(memory.board) ? memory.board : 'uno', board: null, names: new Map(),
    wide: () => innerWidth > 960,
    say(text, kind = '') { hint.textContent = text ?? ''; hint.className = `bl-hint ${kind}`; hint.hidden = !text; if (text) tell(text); clearTimeout(app.late); if (text) app.late = setTimeout(() => { hint.hidden = true; }, 6500); },
    // the label that hangs on a thing: where = point in the world
    tag(where, name, text) { app.spot = where; tag.hidden = !where; if (where) { tag.replaceChildren(el('b', {}, name), text ? el('span', {}, text) : ''); stage.touch(); } },
    // the chosen board, fine and alone in the middle of the front disc
    async focus() { const data = await load(app.id); if (app.board?.data.id === data.id) return app.board; app.board?.dispose(); if (app.board) stage.scene.remove(app.board.group); const b = app.board = makeBoard(data, { scale: app.wide() ? 24 : 20 }); b.group.position.y = room.TOP + b.lift + data.thick; b.group.visible = false; stage.scene.add(b.group); stage.dim(stage.power); return b; },
    async choose(id, mode = app.name) { if (!BOARDS.includes(id)) return; app.id = memory.board = id; keep(); pick.value = id; await go(mode, true); },
    go: name => open(name), makeBoard, load,
    // turns the ring so that the disc of the chosen board is in front, and hides the coarse copy that stands on it.
    // The other discs go away as soon as the camera has arrived.
    settle(angle) { const c = modes.choose, i = BOARDS.indexOf(app.id); c.at = c.goal = i; c.write(); ring.all.visible = true; ring.group.rotation.y = -i * 2 * Math.PI / BOARDS.length; c.shown.forEach((b, k) => { b.group.visible = k !== i; }); const alone = () => { if (app.name !== 'choose') { ring.only(BOARDS.indexOf(app.id)); stage.touch(true); } }; if (still || !ring.full) alone(); else setTimeout(alone, 800); ring.spots[i].userData.shadow.rotation.y = angle; ring.spots[i].userData.shadow.visible = true; },
  };
  const fromAddress = () => { const [name, id] = location.hash.slice(1).split('/'); if (BOARDS.includes(id)) app.id = id; return ['choose', 'explore', 'build', 'wire'].includes(name) ? name : null; };
  const first = fromAddress() ?? 'choose', modes = { choose: new Choose(app), explore: new Explore(app) };
  const lazy = { build: () => import('./build.js').then(m => new m.Build(app)), wire: () => import('./wire.js').then(m => new m.Wire(app)) };

  stage.after = () => { if (!app.spot || tag.hidden) return; const [x, y, z] = stage.project(app.spot), w = tag.offsetWidth, f = stage.free; tag.style.visibility = z > 1 ? 'hidden' : 'visible'; tag.style.transform = `translate(${Math.round(Math.min(stage.w - f.right - w - 8, Math.max(8, x - w / 2)))}px, ${Math.round(Math.max(8, y - tag.offsetHeight - 16))}px)`; };
  const room_ = () => { const side = $('#blside').getBoundingClientRect(), box = canvas.getBoundingClientRect(), over = app.name !== 'choose' && app.wide() && side.left > box.left + 200 && side.top < box.bottom - 60; const low = app.name === 'choose' && app.wide(); stage.free = { left: 0, top: low ? 34 : 0, bottom: low ? side.height - 40 : app.name === 'choose' ? 0 : 50, right: over ? Math.max(0, box.right - side.left) : 0 }; }; stage.onsize = () => { room_(); app.mode?.size?.(); };

  let turn = 0; async function go(name, again) {
    if (app.name === name && !again) return; const no = ++turn, old = app.mode; main.dataset.mode = name; for (const n of ['choose', 'explore', 'build', 'wire']) $(`#p-${n}`).hidden = n !== name; $('#blboard').hidden = name === 'choose'; tools.hidden = name === 'choose'; $('#blflip').hidden = name !== 'explore'; for (const b of ['prev', 'next']) $(`#bl${b}`).hidden = name !== 'choose';
    canvas.style.touchAction = name === 'choose' ? 'pan-y' : 'none'; app.name = name; app.tag(null); hint.hidden = true; old?.leave?.(name); app.mode = null; stage.mode = null; const mode = modes[name] ??= await lazy[name](); if (no !== turn) return; stage.size(); room_(); app.mode = stage.mode = mode; await mode.enter(old === mode ? name : old?.name); room_(); stage.touch(true);
  }
  const open = tabs($('.bl-modes'), name => { if (app.name && app.name !== name) { history.replaceState(null, '', `#${name}`); if (!app.wide() && name !== 'choose') main.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); } go(name); });

  for (const id of BOARDS) load(id).then(d => { app.names.set(id, d.name); if (app.names.size === BOARDS.length || app.names.size > 2) pick.replaceChildren(...BOARDS.filter(b => app.names.has(b)).map(b => el('option', { value: b }, app.names.get(b)))); pick.value = app.id; }).catch(() => {});
  canvas.addEventListener('pointerdown', () => { hint.hidden = true; });                                  // whoever touches the stage has read the message
  pick.addEventListener('change', () => app.choose(pick.value)); $('#blprev').addEventListener('click', () => modes.choose.step(-1)); $('#blnext').addEventListener('click', () => modes.choose.step(1));
  tools.addEventListener('click', e => { const what = e.target.closest('button')?.dataset.do; if (what === 'in') stage.zoom(0.78); if (what === 'out') stage.zoom(1.28); if (what === 'left') stage.turn(-0.4); if (what === 'right') stage.turn(0.4); if (what === 'flip') app.mode?.flip?.(); if (what === 'home') app.mode?.home?.(); });
  $('#lab').addEventListener('keydown', e => { if (e.defaultPrevented || e.target.closest('input, select, textarea, [role=tab]')) return; if (app.name === 'choose' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); modes.choose.step(e.key === 'ArrowLeft' ? -1 : 1); } });
  addEventListener('hashchange', () => { const n = fromAddress(); if (n) { pick.value = app.id; app.name = n === app.name ? null : app.name; open(n); $('#lab').scrollIntoView({ block: 'start' }); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (!b) return; const [name, id, kind] = b.dataset.open.split('/'); if (id) { app.id = memory.board = id; pick.value = id; } modes.explore.wish = kind; app.name = null; open(name); $('#lab').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); });
  if (first !== 'choose') ring.only(BOARDS.indexOf(app.id));
  open(first);
}

const works = (() => { try { return !!(window.THREE && document.createElement('canvas').getContext('webgl')); } catch { return false; } })();
if (works) start(); else { $('#blnone').hidden = false; canvas.hidden = true; main.dataset.mode = 'none'; }
