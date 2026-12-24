// 3D design library UI: thumbnails, filters, saved list, the 3D viewer and downloads.
import { CATS, PER_CAT, TOTAL, listAll, build, parseId, dispose } from './gen.js';
import { saveBlob, downloadNote, FRAMED, LIVE_URL } from '../dl.js';

const T = window.THREE;
const $ = id => document.getElementById(id);
const ALL = listAll();
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const PAGE = 48;
const SAVE_KEY = 'apnama-models-saved';
const pad = n => '#' + String(n).padStart(4, '0');

let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem(SAVE_KEY) || '[]')); } catch { /* private mode */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify([...saved])); } catch { /* ignore */ } };

// ---------- name index (built in the background so search covers all 1000) ----------
const names = new Map();
let indexed = 0;
function indexSome(deadline) {
  while (indexed < ALL.length && (deadline.timeRemaining() > 4 || deadline.didTimeout)) {
    const it = ALL[indexed++];
    if (!names.has(it.id)) { const r = build(it.id); names.set(it.id, r.name); dispose(r.obj); }
  }
  $('mIdx').textContent = indexed < ALL.length ? `Indexing names for search: ${indexed} / ${ALL.length}` : '';
  if (indexed < ALL.length) idle(indexSome); else if ($('mQ').value.trim()) render(true);
}
const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(() => fn({ timeRemaining: () => 8, didTimeout: true }), 30));

// ---------- thumbnails: one shared renderer draws each design once ----------
const thumbs = new Map();
let tr = null;
function thumbRenderer() {
  if (tr) return tr;
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(400, 300, false); renderer.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(); scene.background = new T.Color('#1a3a80');
  lights(scene);
  const cam = new T.PerspectiveCamera(32, 4 / 3, 0.01, 2000);
  tr = { renderer, scene, cam };
  return tr;
}
function lights(scene) {
  scene.add(new T.HemisphereLight(0xe0ecff, 0x2a3350, 1.0));
  const d1 = new T.DirectionalLight(0xffffff, 1.5); d1.position.set(6, 10, 8); scene.add(d1);
  const d2 = new T.DirectionalLight(0xbcd2ff, 0.55); d2.position.set(-8, 4, -6); scene.add(d2);
}
function frame(cam, obj, dir = [1, 0.62, 1.25], tight = 1) {
  const bx = new T.Box3().setFromObject(obj), c = bx.getCenter(new T.Vector3()), sph = bx.getBoundingSphere(new T.Sphere());
  const dist = sph.radius / Math.sin(T.MathUtils.degToRad(cam.fov) / 2) * 0.92 * tight;
  const v = new T.Vector3(...dir).normalize();
  cam.position.copy(c).addScaledVector(v, dist); cam.near = dist / 100; cam.far = dist * 10; cam.updateProjectionMatrix(); cam.lookAt(c);
  return { c, dist };
}
const queue = []; let pumping = false;
function requestThumb(id, img) {
  if (thumbs.has(id)) { img.src = thumbs.get(id); img.classList.remove('wait'); return; }
  queue.push([id, img]); if (!pumping) { pumping = true; requestAnimationFrame(pump); }
}
function pump() {
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < 24) {
    const [id, img] = queue.shift();
    if (!img.isConnected) continue;
    if (!thumbs.has(id)) {
      const { renderer, scene, cam } = thumbRenderer();
      const r = build(id); names.set(id, r.name);
      scene.add(r.obj); frame(cam, r.obj); renderer.render(scene, cam);
      thumbs.set(id, renderer.domElement.toDataURL('image/jpeg', 0.84));
      scene.remove(r.obj); dispose(r.obj);
      const cap = img.closest('.mcard')?.querySelector('.mname'); if (cap) cap.textContent = r.name;
    }
    img.src = thumbs.get(id); img.classList.remove('wait'); img.alt = `3D render of design ${id}: ${names.get(id)}`;
  }
  if (queue.length) requestAnimationFrame(pump); else pumping = false;
}
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); requestThumb(e.target.dataset.id, e.target); }
}, { rootMargin: '300px' }) : null;

function card(it) {
  const li = document.createElement('li'); li.className = 'mcard';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'open'; b.dataset.id = it.id;
  const img = document.createElement('img'); img.className = 'mthumb wait'; img.width = 400; img.height = 300; img.alt = ''; img.dataset.id = it.id; img.decoding = 'async';
  const cap = document.createElement('span'); cap.className = 'mcap';
  const num = document.createElement('span'); num.className = 'mnum'; num.textContent = `${pad(it.num)} · ${CAT[it.cat].icon} ${CAT[it.cat].one}`;
  const nm = document.createElement('span'); nm.className = 'mname'; nm.textContent = names.get(it.id) || CAT[it.cat].one + ' design ' + it.n;
  cap.append(num, nm); b.append(img, cap);
  const st = document.createElement('button'); st.type = 'button'; st.className = 'mstar'; st.dataset.star = it.id;
  setStar(st, saved.has(it.id));
  li.append(b, st);
  if (io) io.observe(img); else requestThumb(it.id, img);
  return li;
}
function setStar(btn, on) { btn.setAttribute('aria-pressed', on); btn.textContent = on ? '★' : '☆'; btn.setAttribute('aria-label', (on ? 'Remove from saved: ' : 'Save design ') + btn.dataset.star); }

// ---------- filters ----------
let cat = 'all', shown = PAGE, savedOnly = false;
function filtered() {
  const q = $('mQ').value.trim().toLowerCase();
  const numQ = /^#?0*(\d{1,4})$/.exec(q);
  return ALL.filter(it => {
    if (cat !== 'all' && it.cat !== cat) return false;
    if (savedOnly && !saved.has(it.id)) return false;
    if (!q) return true;
    if (numQ) return it.num === +numQ[1] || String(it.num).includes(numQ[1]);
    const hay = `${it.id} ${CAT[it.cat].name} ${CAT[it.cat].one} ${names.get(it.id) || ''}`.toLowerCase();
    return q.split(/\s+/).every(w => hay.includes(w) || (w.length > 3 && w.endsWith('s') && hay.includes(w.slice(0, -1))));
  });
}
function render(reset) {
  if (reset) shown = PAGE;
  const list = filtered(), ul = $('mList');
  ul.textContent = '';
  if (!list.length) {
    const li = document.createElement('li'); li.className = 'empty'; li.style.gridColumn = '1 / -1';
    li.textContent = savedOnly ? 'No saved designs yet. Press ☆ on any design to save it here.' : 'No design matches. Try another word or category.';
    ul.append(li);
  }
  const frag = document.createDocumentFragment();
  for (const it of list.slice(0, shown)) frag.append(card(it));
  ul.append(frag);
  $('mCount').textContent = `${Math.min(shown, list.length)} of ${list.length} designs shown`;
  $('mMore').hidden = shown >= list.length;
  current = list;
}
let current = ALL;
function buildCats() {
  const box = $('mCats');
  const mk = (id, label, n) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.cat = id; b.setAttribute('aria-pressed', id === cat); b.append(label); const s = document.createElement('b'); s.textContent = n; b.append(s); return b; };
  box.append(mk('all', '🧊 All', TOTAL), ...CATS.map(c => mk(c.id, `${c.icon} ${c.name}`, PER_CAT)));
  box.addEventListener('click', e => {
    const b = e.target.closest('button[data-cat]'); if (!b) return;
    cat = b.dataset.cat; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(true);
  });
}

// ---------- today's 8 ----------
function today() {
  const d = new Date(), seed = d.getFullYear() * 1000 + Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const cats = [...CATS]; let s = seed;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = cats.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cats[i], cats[j]] = [cats[j], cats[i]]; }
  const ul = $('mToday');
  for (const c of cats.slice(0, 8)) {
    const n = 1 + Math.floor(rnd() * PER_CAT);
    ul.append(card(ALL.find(it => it.cat === c.id && it.n === n)));
  }
}

// ---------- viewer ----------
let V = null, curId = null, curRes = null, origColors = [];
function viewer() {
  if (V) return V;
  const stage = $('mvStage');
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputEncoding = T.sRGBEncoding;
  stage.prepend(renderer.domElement);
  const scene = new T.Scene(); scene.background = new T.Color('#16336f');
  lights(scene);
  const grid = new T.GridHelper(1, 24, 0x6d8fe0, 0x3a5aa8); grid.material.transparent = true; grid.material.opacity = 0.45; scene.add(grid);
  const cam = new T.PerspectiveCamera(40, 1, 0.01, 4000);
  const controls = new T.OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 1.2;
  controls.addEventListener('start', () => { controls.autoRotate = false; $('mvRot').checked = false; });
  const holder = new T.Group(); scene.add(holder);
  const clock = new T.Clock();
  let raf = 0;
  const size = () => { const w = stage.clientWidth, h = Math.max(stage.clientHeight, 300); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(stage);
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if ($('mvAnim').checked && curRes) curRes.obj.traverse(o => { if (o.userData.spin) o.rotation[o.userData.spin] += dt * (o.userData.spin === 'x' ? 1.6 : 6); });
    controls.update(); renderer.render(scene, cam);
  };
  V = { renderer, scene, cam, controls, holder, grid, start() { if (!raf) { clock.getDelta(); loop(); } }, stop() { cancelAnimationFrame(raf); raf = 0; }, size };
  return V;
}
function open(id, push = true) {
  const p = parseId(id); if (!p) return;
  const v = viewer();
  if (curRes) { v.holder.remove(curRes.obj); dispose(curRes.obj); }
  curId = id; curRes = build(id); names.set(id, curRes.name);
  v.holder.add(curRes.obj);
  const { c, dist } = frame(v.cam, curRes.obj, [1, 0.55, 1.3], 1.05);
  v.controls.target.copy(c); v.controls.minDistance = dist * 0.15; v.controls.maxDistance = dist * 4;
  v.grid.scale.setScalar(dist * 1.6); v.grid.position.set(c.x, 0, c.z);
  v.controls.autoRotate = $('mvRot').checked;
  // primary colour
  origColors = []; let first = null;
  curRes.obj.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) if (m.userData.primary && !origColors.some(x => x[0] === m)) { origColors.push([m, m.color.clone()]); first = first || m; } });
  $('mvColor').disabled = !first; $('mvColorReset').disabled = !first;
  if (first) $('mvColor').value = '#' + first.color.clone().convertLinearToSRGB().getHexString();
  setWire($('mvWire').checked);
  const it = ALL.find(x => x.id === id);
  $('mvNum').textContent = `Design ${pad(it.num)} · ${id}`;
  $('mvTitle').textContent = curRes.name;
  $('mvCat').textContent = `${CAT[it.cat].icon} ${CAT[it.cat].name} · original ApNamaCroSasS concept`;
  const dl = $('mvSpecs'); dl.textContent = '';
  for (const [k, val] of curRes.specs) { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = String(val); dl.append(dt, dd); }
  setStar($('mvStar'), saved.has(id)); $('mvStar').textContent = saved.has(id) ? '★ Saved' : '☆ Save';
  $('mvMsg').textContent = '';
  if (FRAMED) { Object.assign($('mvLive'), { hidden: false, href: `${LIVE_URL}models.html#m=${id}`, target: '_blank', rel: 'noopener' }); }
  const dlg = $('mv');
  if (!dlg.open) { dlg.showModal(); }
  v.size(); v.start();
  if (push) history.replaceState(null, '', '#m=' + id);
}
function close() { const d = $('mv'); if (d.open) d.close(); }
function setWire(on) { curRes?.obj.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach(m => { m.wireframe = on; }); }); }
function step(dir) {
  const list = current.length ? current : ALL;
  let i = list.findIndex(x => x.id === curId);
  if (i < 0) i = ALL.findIndex(x => x.id === curId);
  const src = list.some(x => x.id === curId) ? list : ALL;
  open(src[(i + dir + src.length) % src.length].id);
}

// ---------- export ----------
// Exporters are served from this site (MIT-licensed copies of three.js r128), so downloads never depend on a CDN.
const EXP = 'js/vendor/three/';
const loaded = {};
function need(name) {
  if (T[name]) return Promise.resolve();
  return loaded[name] ||= new Promise((ok, bad) => { const s = document.createElement('script'); s.src = EXP + name + '.js'; s.onload = ok; s.onerror = () => { delete loaded[name]; bad(new Error('Could not load the ' + name + ' (check your internet connection).')); }; document.head.append(s); });
}
async function download(fmt) {
  if (!curRes) return;
  const msg = $('mvMsg'); const base = `apnamacrosass-${curId}`;
  try {
    msg.textContent = 'Preparing the file…';
    const obj = curRes.obj; obj.updateMatrixWorld(true);
    let blob, name;
    if (fmt === 'png') {
      const v = viewer(); v.renderer.render(v.scene, v.cam);
      blob = await new Promise(r => v.renderer.domElement.toBlob(r, 'image/png')); name = base + '.png';
    } else if (fmt === 'glb') {
      await need('GLTFExporter');
      const wire = $('mvWire').checked; if (wire) setWire(false);
      const ab = await new Promise((ok, bad) => { try { new T.GLTFExporter().parse(obj, ok, { binary: true, onlyVisible: true }); } catch (e) { bad(e); } });
      if (wire) setWire(true);
      blob = new Blob([ab], { type: 'application/octet-stream' }); name = base + '.glb';
    } else if (fmt === 'stl') {
      await need('STLExporter');
      const dv = new T.STLExporter().parse(obj, { binary: true });
      blob = new Blob([dv], { type: 'application/octet-stream' }); name = base + '.stl';
    } else {
      await need('OBJExporter');
      blob = new Blob([new T.OBJExporter().parse(obj)], { type: 'application/octet-stream' }); name = base + '.obj';
    }
    const url = saveBlob(blob, name);
    downloadNote(msg, url, `${name} (${(blob.size / 1024).toFixed(0)} KB)`, `${LIVE_URL}models.html#m=${curId}&dl=${fmt}`);
  } catch (e) {
    msg.textContent = 'Download failed: ' + (e.message || e);
  }
}

// ---------- wire up ----------
function init() {
  if (!T || !T.OrbitControls) { $('mList').innerHTML = '<li class="empty" style="grid-column:1/-1">The 3D engine could not load. Check your internet connection and reload the page.</li>'; return; }
  buildCats(); today(); render(true);
  idle(indexSome);
  $('mQ').addEventListener('input', () => render(true));
  $('mMore').addEventListener('click', () => { shown += PAGE; render(); });
  $('mSaved').addEventListener('click', e => { savedOnly = !savedOnly; e.currentTarget.setAttribute('aria-pressed', savedOnly); render(true); });
  $('mTop').addEventListener('click', () => { $('mQ').value = ''; savedOnly = false; $('mSaved').setAttribute('aria-pressed', false); cat = 'all'; $('mCats').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === 'all')); render(true); });
  $('mRandom').addEventListener('click', () => open(ALL[Math.floor(Math.random() * ALL.length)].id));
  document.addEventListener('click', e => {
    const st = e.target.closest('[data-star]');
    if (st) { const id = st.dataset.star; saved.has(id) ? saved.delete(id) : saved.add(id); persist(); document.querySelectorAll(`[data-star="${id}"]`).forEach(b => setStar(b, saved.has(id))); if (savedOnly) render(); return; }
    const op = e.target.closest('button.open[data-id]'); if (op) open(op.dataset.id);
  });
  $('mvClose').addEventListener('click', close);
  $('mv').addEventListener('close', () => { V?.stop(); history.replaceState(null, '', location.pathname + location.search); });
  $('mv').addEventListener('click', e => { if (e.target === $('mv')) close(); });
  $('mvRot').addEventListener('change', e => { if (V) V.controls.autoRotate = e.target.checked; });
  $('mvWire').addEventListener('change', e => setWire(e.target.checked));
  $('mvColor').addEventListener('input', e => { for (const [m] of origColors) m.color.set(e.target.value).convertSRGBToLinear(); });
  $('mvColorReset').addEventListener('click', () => { for (const [m, c] of origColors) m.color.copy(c); if (origColors[0]) $('mvColor').value = '#' + origColors[0][1].clone().convertLinearToSRGB().getHexString(); });
  document.querySelectorAll('.mvdl button').forEach(b => b.addEventListener('click', () => download(b.dataset.fmt)));
  $('mvStar').addEventListener('click', () => { if (!curId) return; saved.has(curId) ? saved.delete(curId) : saved.add(curId); persist(); const on = saved.has(curId); $('mvStar').textContent = on ? '★ Saved' : '☆ Save'; $('mvStar').setAttribute('aria-pressed', on); document.querySelectorAll(`[data-star="${curId}"]`).forEach(b => setStar(b, on)); });
  $('mvLink').addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#m=' + curId;
    try { await navigator.clipboard.writeText(url); $('mvMsg').textContent = 'Link copied: ' + url; } catch { $('mvMsg').textContent = 'Copy this link: ' + url; }
  });
  $('mvPrev').addEventListener('click', () => step(-1));
  $('mvNext').addEventListener('click', () => step(1));
  $('mv').addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  const fromHash = () => {
    const m = /#m=([a-z]+-\d{3})(?:&dl=(glb|stl|obj|png))?/.exec(location.hash);
    if (!m || !parseId(m[1])) return;
    open(m[1], false);
    if (m[2]) { history.replaceState(null, '', '#m=' + m[1]); setTimeout(() => download(m[2]), 600); }
  };
  addEventListener('hashchange', fromHash); fromHash();
}
init();
