// Code playground. JavaScript runs in a Web Worker (so an endless loop can be stopped),
// HTML runs in a sandboxed iframe, and Python runs in Pyodide (CPython compiled to WebAssembly) in a worker.
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const LIMIT = 10000;
export const EXAMPLES = {
  js: [
    ['Hello', `const name = "ApNamaCroSasS";\nconsole.log(\`Hello from \${name}!\`);\nconsole.log("2 + 3 =", 2 + 3);`],
    ["Ohm's law table", `// Current through an LED resistor for different supplies (Vf = 2 V, R = 150 ohms)\nfor (const vs of [3.3, 5, 9, 12]) {\n  const mA = (vs - 2) / 150 * 1000;\n  console.log(\`\${vs} V -> \${mA.toFixed(1)} mA\`, mA > 20 ? "too much" : "ok");\n}`],
    ['Array tricks', `const gpus = [{ n: "A", vram: 24 }, { n: "B", vram: 80 }, { n: "C", vram: 48 }];\nconst big = gpus.filter(g => g.vram >= 48).map(g => g.n);\nconsole.log("GPUs with 48 GB or more:", big);\nconsole.log("Total VRAM:", gpus.reduce((s, g) => s + g.vram, 0), "GB");`],
    ['Async / await', `const wait = ms => new Promise(r => setTimeout(r, ms));\n(async () => {\n  for (let i = 3; i > 0; i--) { console.log(i); await wait(400); }\n  console.log("Launch!");\n})();`]
  ],
  py: [
    ['Hello', `name = "ApNamaCroSasS"\nprint(f"Hello from {name}!")\nprint("2 + 3 =", 2 + 3)`],
    ['SIP growth', `# Monthly SIP of 5,000 at 12% a year for 10 years\nsip, rate, years = 5000, 0.12, 10\nvalue = 0\nfor month in range(years * 12):\n    value = (value + sip) * (1 + rate / 12)\nprint(f"Invested: {sip * years * 12:,.0f}")\nprint(f"Value:    {value:,.0f}")`],
    ['Solar string check', `voc, vmp = 49.6, 41.7\nfor s in range(8, 22, 2):\n    cold = s * voc * (1 + 0.0027 * 20)\n    print(f"{s:2d} panels: {cold:6.0f} V", "OK" if cold <= 1000 else "TOO HIGH")`],
    ['List comprehension', `squares = [n * n for n in range(1, 11)]\nevens = [n for n in squares if n % 2 == 0]\nprint(squares)\nprint("even squares:", evens)`]
  ],
  html: [
    ['Hello page', `<!doctype html>\n<h1 style="font-family:sans-serif;color:#2563eb">Hello!</h1>\n<p>Edit me and press Run.</p>\n<button onclick="this.textContent='Clicked ✓'">Click me</button>`],
    ['CSS card', `<!doctype html>\n<style>\n  body { font-family: sans-serif; background: #0c1d47; display: grid; place-items: center; height: 90vh; }\n  .card { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 10px 30px #0006; }\n</style>\n<div class="card"><h2>GPU server</h2><p>8 GPUs · 10.2 kW</p></div>`]
  ]
};

const JS_WORKER = `
const send = (t, a) => postMessage({ t, s: a.map(x => { try { return typeof x === 'string' ? x : JSON.stringify(x, null, 1) ?? String(x); } catch { return String(x); } }).join(' ') });
console.log = (...a) => send('o', a); console.info = console.log; console.warn = (...a) => send('w', a); console.error = (...a) => send('e', a);
onmessage = async e => { try { await (0, eval)(e.data); } catch (err) { send('e', [String(err)]); } setTimeout(() => postMessage({ t: 'idle' }), 1200); };
self.addEventListener('unhandledrejection', ev => send('e', [String(ev.reason)]));`;
const PY_WORKER = `
importScripts('${PYODIDE}pyodide.js');
let py;
onmessage = async e => {
  try {
    if (!py) { postMessage({ t: 'i', s: 'Loading Python (first time only)…' }); py = await loadPyodide({ indexURL: '${PYODIDE}' }); py.setStdout({ batched: s => postMessage({ t: 'o', s }) }); py.setStderr({ batched: s => postMessage({ t: 'e', s }) }); postMessage({ t: 'i', s: 'Python ' + py.version + ' ready.' }); }
    await py.loadPackagesFromImports(e.data);
    const r = await py.runPythonAsync(e.data);
    if (r !== undefined && r !== null) postMessage({ t: 'o', s: String(r) });
  } catch (err) { postMessage({ t: 'e', s: String(err.message || err).trim() }); }
  postMessage({ t: 'done' });
};`;

export function initPlay() {
  const $ = id => document.getElementById(id);
  const code = $('plCode'); if (!code) return;
  const out = $('plOut'), run = $('plRun'), stop = $('plStop'), ex = $('plEx'), langs = $('plLang'), frame = $('plHtml');
  const KEY = 'apnama-play';
  let st; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { st = {}; }
  let lang = st.lang || 'js', worker = null, pyWorker = null, timer = null;
  const NAMES = { js: 'JavaScript', py: 'Python', html: 'HTML + CSS' };
  langs.innerHTML = Object.entries(NAMES).map(([k, n]) => `<button type="button" role="tab" data-lang="${k}" aria-selected="${k === lang}">${n}</button>`).join('');
  const line = (t, s) => { const d = document.createElement('div'); if (t !== 'o') d.className = t === 'e' || t === 'w' ? 'e' : 'i'; d.textContent = s; out.appendChild(d); out.scrollTop = out.scrollHeight; };
  const save = () => { st.lang = lang; st[lang] = code.value; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
  function setLang(l) {
    lang = l; langs.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-selected', b.dataset.lang === l));
    ex.innerHTML = EXAMPLES[l].map(([n], i) => `<option value="${i}">${n}</option>`).join('');
    code.value = st[l] ?? EXAMPLES[l][0][1];
    frame.hidden = l !== 'html'; out.hidden = l === 'html';
  }
  function finish(msg) { clearTimeout(timer); timer = null; run.disabled = false; stop.disabled = true; if (msg) line('i', msg); }
  function kill(which) {
    if (which === 'js' && worker) { worker.terminate(); worker = null; }
    if (which === 'py' && pyWorker) { pyWorker.terminate(); pyWorker = null; }
  }
  function runJs() {
    kill('js');
    worker = new Worker(URL.createObjectURL(new Blob([JS_WORKER], { type: 'text/javascript' })));
    worker.onmessage = e => { if (e.data.t === 'idle') finish(); else line(e.data.t, e.data.s); };
    worker.onerror = e => { line('e', e.message); finish(); };
    worker.postMessage(code.value);
    timer = setTimeout(() => { kill('js'); finish(`■ Stopped after ${LIMIT / 1000} s. Check for an endless loop.`); }, LIMIT);
  }
  function runPy() {
    if (!pyWorker) {
      pyWorker = new Worker(URL.createObjectURL(new Blob([PY_WORKER], { type: 'text/javascript' })));
      pyWorker.onerror = e => { line('e', 'Python could not load: ' + (e.message || 'network error') + '. Check your internet connection.'); kill('py'); finish(); };
    }
    pyWorker.onmessage = e => { if (e.data.t === 'done') finish(); else { line(e.data.t, e.data.s); if (e.data.t === 'i' && /^Python .* ready/.test(e.data.s)) { clearTimeout(timer); timer = setTimeout(pyTimeout, LIMIT); } } };
    pyWorker.postMessage(code.value);
    timer = setTimeout(pyTimeout, 60000); // allows the first download; reset to 10 s once Python is ready
  }
  function pyTimeout() { kill('py'); finish(`■ Stopped. Python is restarted for the next run.`); }
  function go() {
    save();
    if (lang === 'html') { frame.srcdoc = code.value; return; }
    run.disabled = true; stop.disabled = false;
    line('i', `▶ Running ${NAMES[lang]}…`);
    lang === 'js' ? runJs() : runPy();
  }
  run.addEventListener('click', go);
  stop.addEventListener('click', () => { kill(lang); finish('■ Stopped.'); });
  $('plClear').addEventListener('click', () => { out.textContent = ''; });
  langs.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b && !timer) { save(); setLang(b.dataset.lang); } });
  ex.addEventListener('change', () => { code.value = EXAMPLES[lang][+ex.value][1]; save(); });
  code.addEventListener('input', () => { st[lang] = code.value; clearTimeout(code._t); code._t = setTimeout(save, 400); });
  code.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const s = code.selectionStart; code.setRangeText('  ', s, code.selectionEnd, 'end'); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!run.disabled) go(); }
  });
  setLang(lang);
}
