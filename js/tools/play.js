// Code playground. JavaScript and TypeScript run in a Web Worker (so an endless loop can be stopped), HTML and Markdown in a
// sandboxed frame, Python in Pyodide (CPython compiled to WebAssembly), SQL in SQLite, Lua in Fengari and basic C++ in JSCPP.
import { saveBlob, downloadNote } from '../dl.js';
import { fileStore, fileBar } from './files.js';
import { $, fileName, fromAddress, copyToDrive } from './office.js';
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const LIB = new URL('../vendor/run/', import.meta.url).href;
const LIMIT = 10000;
const LANGS = { js: ['JavaScript', 'js'], ts: ['TypeScript', 'ts'], py: ['Python', 'py'], html: ['HTML + CSS', 'html'], sql: ['SQL', 'sql'], cpp: ['C++ basics', 'cpp'], lua: ['Lua', 'lua'], md: ['Markdown', 'md'] };
const ABOUT = {
  js: 'Runs in your browser. prompt() reads the next line of the Input box.', ts: 'The types are removed and the code runs as JavaScript. Type mistakes are not reported here.', py: 'Real Python (Pyodide). The first run downloads about 10 MB. input() reads the next line of the Input box. Libraries such as numpy and pandas are downloaded when you import them.',
  html: 'Shown in a closed frame next to the code.', sql: 'A real SQLite database, new and empty at each run. Create your tables first.', cpp: 'A teaching interpreter for the basics: variables, loops, functions, arrays, pointers, cin and cout, cmath, iomanip. It has no classes, no vector, no string and no templates. For full C++ use a compiler on your computer.', lua: 'Lua 5.3. Reading files and input is not possible here.', md: 'Shows how your Markdown looks.' };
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
    ['List comprehension', `squares = [n * n for n in range(1, 11)]\nevens = [n for n in squares if n % 2 == 0]\nprint(squares)\nprint("even squares:", evens)`],
    ['Ask for input', `name = input("Your name? ")\nage = int(input("Your age? "))\nprint(f"Hello {name}, in ten years you will be {age + 10}.")`, 'Asha\n21']
  ],
  html: [
    ['Hello page', `<!doctype html>\n<h1 style="font-family:sans-serif;color:#2563eb">Hello!</h1>\n<p>Edit me and press Run.</p>\n<button onclick="this.textContent='Clicked ✓'">Click me</button>`],
    ['CSS card', `<!doctype html>\n<style>\n  body { font-family: sans-serif; background: #0c1d47; display: grid; place-items: center; height: 90vh; }\n  .card { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 10px 30px #0006; }\n</style>\n<div class="card"><h2>GPU server</h2><p>8 GPUs · 10.2 kW</p></div>`]
  ],
  ts: [
    ['Types and interfaces', `interface Gpu { name: string; vram: number }\n\nconst list: Gpu[] = [{ name: "A", vram: 24 }, { name: "B", vram: 80 }];\nconst big = (min: number): Gpu[] => list.filter(g => g.vram >= min);\nconsole.log(big(48).map(g => g.name));`],
    ['Enum and class', `enum State { Idle, Running, Done }\n\nclass Job {\n  private state: State = State.Idle;\n  constructor(readonly name: string) {}\n  next(): string {\n    if (this.state < State.Done) this.state++;\n    return \`\${this.name}: \${State[this.state]}\`;\n  }\n}\nconst job = new Job("Backup");\nconsole.log(job.next());\nconsole.log(job.next());`],
    ['Generics', `function groupBy<T, K extends string>(list: T[], key: (x: T) => K): Record<K, T[]> {\n  const out = {} as Record<K, T[]>;\n  for (const x of list) (out[key(x)] ??= []).push(x);\n  return out;\n}\nconsole.log(groupBy([1, 2, 3, 4, 5], n => (n % 2 ? "odd" : "even")));`]
  ],
  sql: [
    ['Tables and joins', `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);\nCREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount REAL);\n\nINSERT INTO customers (name, city) VALUES ('Asha', 'Patna'), ('Ravi', 'Delhi'), ('Meera', 'Pune');\nINSERT INTO orders (customer_id, amount) VALUES (1, 1200), (1, 800), (2, 450);\n\nSELECT c.name, c.city, COUNT(o.id) AS orders, COALESCE(SUM(o.amount), 0) AS total\nFROM customers c LEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.id ORDER BY total DESC;`],
    ['Running total', `CREATE TABLE sales (day TEXT, amount INTEGER);\nINSERT INTO sales VALUES ('Mon', 120), ('Tue', 90), ('Wed', 200), ('Thu', 150);\n\nSELECT day, amount, SUM(amount) OVER (ORDER BY rowid) AS running_total,\n       RANK() OVER (ORDER BY amount DESC) AS place\nFROM sales ORDER BY rowid;`],
    ['Count with a recursive query', `WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 10)\nSELECT x, x * x AS square, x * x * x AS cube FROM n;`]
  ],
  cpp: [
    ['Hello and input', `#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;   // numbers come from the Input box\n    cout << "Sum: " << a + b << endl;\n    return 0;\n}`, '12 30'],
    ['Sort an array', `#include <iostream>\nusing namespace std;\n\nint main() {\n    int a[6] = {42, 7, 19, 3, 88, 21};\n    for (int i = 0; i < 6; i++)\n        for (int j = i + 1; j < 6; j++)\n            if (a[j] < a[i]) { int t = a[i]; a[i] = a[j]; a[j] = t; }\n    for (int i = 0; i < 6; i++) cout << a[i] << " ";\n    cout << endl;\n    return 0;\n}`],
    ['Functions and maths', `#include <iostream>\n#include <cmath>\n#include <iomanip>\nusing namespace std;\n\nint factorial(int n) { return n <= 1 ? 1 : n * factorial(n - 1); }\n\nint main() {\n    for (int i = 1; i <= 6; i++) cout << i << "! = " << factorial(i) << endl;\n    cout << fixed << setprecision(3) << "sqrt(2) = " << sqrt(2.0) << endl;\n    return 0;\n}`]
  ],
  lua: [
    ['Tables', `local parts = { cpu = 2, gpu = 8, ram = 24 }\nlocal names = {}\nfor name in pairs(parts) do names[#names + 1] = name end\ntable.sort(names)\nfor _, name in ipairs(names) do print(name, parts[name]) end`],
    ['Function and loop', `local function fib(n)\n  local a, b = 0, 1\n  for _ = 1, n do a, b = b, a + b end\n  return a\nend\nfor i = 1, 10 do io.write(fib(i), " ") end\nprint()\nprint(string.format("Pi is about %.4f", math.pi))`]
  ],
  md: [
    ['README', `# My project\n\nA short sentence about **what it does**.\n\n## Start\n\n1. Download the files\n2. Open \`index.html\`\n\n| Part | State |\n|---|---|\n| Design | done |\n| Tests | *running* |\n\n> Keep it simple.\n\n\`\`\`js\nconsole.log("hello");\n\`\`\``]
  ]
};

// The worker itself stops sending after 2001 lines, so a loop that prints cannot flood the page.
const PRE = `let sent = 0; self.addEventListener('message', () => { sent = 0; }); const post = (t, s) => { if (t !== 'i' && ++sent > 2002) return; s = String(s); postMessage({ t, s: s.length > 100000 ? s.slice(0, 100000) + '…' : s }); }; let buf = ''; const write = s => { buf += s; const i = buf.lastIndexOf('\\n'); if (i >= 0) { post('o', buf.slice(0, i)); buf = buf.slice(i + 1); } }; const flush = () => { if (buf) post('o', buf); buf = ''; }; let input = []; const readLine = () => (input.length ? input.shift() : null);`;
const WORKERS = {
  js: () => `${PRE}
const send = (t, a) => post(t, a.map(x => { if (typeof x === 'string') return x; if (x instanceof Error) return String(x); try { return JSON.stringify(x, (k, v) => (v instanceof Map ? Object.fromEntries(v) : v instanceof Set ? [...v] : typeof v === 'bigint' ? v + 'n' : v), 1) ?? String(x); } catch { return String(x); } }).join(' '));
console.log = (...a) => send('o', a); console.info = console.debug = console.log; console.warn = (...a) => send('w', a); console.error = (...a) => send('e', a); console.table = x => send('o', [x]); self.alert = (...a) => send('o', a); self.prompt = q => { const v = readLine(); send('o', [(q ?? '') + ' ' + (v ?? '')]); return v; };
// The run ends when the code is done and no timer is waiting.
const rST = self.setTimeout.bind(self), rCT = self.clearTimeout.bind(self), rSI = self.setInterval.bind(self), rCI = self.clearInterval.bind(self), wait = new Set(); let over = false, q;
const rest = () => { rCT(q); if (over && !wait.size) q = rST(() => { if (!wait.size) postMessage({ t: 'idle' }); }, 1200); };
self.setTimeout = (f, ms, ...a) => { const id = rST(() => { wait.delete(id); try { typeof f === 'function' ? f(...a) : (0, eval)(f); } finally { rest(); } }, ms); wait.add(id); return id; }; self.clearTimeout = id => { wait.delete(id); rCT(id); rest(); };
self.setInterval = (f, ms, ...a) => { const id = rSI(f, ms, ...a); wait.add(id); return id; }; self.clearInterval = id => { wait.delete(id); rCI(id); rest(); };
const where = err => { const m = /(?:<anonymous>|> eval):(\\d+)/.exec(err && err.stack || ''); return m ? ' (line ' + m[1] + ')' : ''; };
onmessage = async e => { input = e.data.input; let code = e.data.code; try { if (e.data.ts) { importScripts('${LIB}ts.js'); code = self.tsToJs(code); } await (0, eval)(code); } catch (err) { send('e', [String(err) + (e.data.ts ? '' : where(err))]); } over = true; rest(); };
self.addEventListener('unhandledrejection', ev => send('e', [String(ev.reason)]));`,
  py: () => `${PRE}
importScripts('${PYODIDE}pyodide.js'); let py;
onmessage = async e => {
  input = e.data.input;
  try {
    if (!py) { post('i', 'Loading Python (first time only)…'); py = await loadPyodide({ indexURL: '${PYODIDE}' }); py.setStdout({ batched: s => post('o', s) }); py.setStderr({ batched: s => post('e', s) }); py.setStdin({ stdin: () => { const l = readLine(); return l == null ? null : l + '\\n'; } }); postMessage({ t: 'ready', s: 'Python ' + py.runPython('import sys; sys.version.split()[0]') + ' ready.' }); }
    await py.loadPackagesFromImports(e.data.code);
    const r = await py.runPythonAsync(e.data.code, { globals: py.toPy({ __name__: '__main__' }) });
    if (r !== undefined && r !== null) post('o', r);
  } catch (err) { const m = String(err.message || err).trim(); post('e', /EOFError/.test(m) ? m + '\\nThe program asked for more input than the Input box has.' : m); }
  postMessage({ t: 'done' });
};`,
  sql: () => `${PRE}
importScripts('${LIB}sql.js');
onmessage = async e => {
  try {
    const SQL = await initSqlJs({ locateFile: () => '${LIB}sql.wasm' }), db = new SQL.Database(); let n = 0;
    for (const st of db.iterateStatements(e.data.code)) { const cols = st.getColumnNames(), rows = []; let more = false; while (st.step()) { if (rows.length >= 500) { more = true; break; } rows.push(st.get()); } n++; if (!cols.length) continue; const T = [cols, ...rows.map(r => r.map(v => (v === null ? 'NULL' : v instanceof Uint8Array ? '(data)' : String(v))))], w = cols.map((c, i) => Math.min(60, Math.max(...T.map(r => r[i].length)))), num = cols.map((c, i) => rows.length && rows.every(r => r[i] === null || typeof r[i] === 'number')), row = r => '| ' + r.map((v, i) => (num[i] ? v.padStart(w[i]) : v.padEnd(w[i]))).join(' | ') + ' |'; post('o', [row(cols), '|' + w.map(x => '-'.repeat(x + 2)).join('|') + '|', ...T.slice(1).map(row), '(' + rows.length + (more ? '+ rows, only the first 500 are shown)' : rows.length === 1 ? ' row)' : ' rows)'), ''].join('\\n')); }
    post('i', n + (n === 1 ? ' statement' : ' statements') + ' done.');
  } catch (err) { post('e', err.message || err); }
  postMessage({ t: 'done' });
};`,
  cpp: () => `${PRE}
var window = self; importScripts('${LIB}cpp.js');
onmessage = e => { try { const r = self.JSCPP.run(e.data.code, e.data.input.join('\\n'), { stdio: { write } }); flush(); post('i', 'Finished with exit code ' + r + '.'); } catch (err) { flush(); const m = String(err.message || err); post('e', m + (/cannot find library/.test(m) ? '. This small interpreter has iostream, iomanip, cmath, cstdio, cstdlib, cstring, cctype and ctime only.' : '')); } postMessage({ t: 'done' }); };`,
  lua: () => `${PRE}
importScripts('${LIB}lua.js');
onmessage = e => {
  const { lua, lauxlib, lualib, to_luastring, to_jsstring } = self.fengari, L = lauxlib.luaL_newstate(); lualib.luaL_openlibs(L); const text = i => to_jsstring(lauxlib.luaL_tolstring(L, i), undefined, undefined, true);
  const say = (sep, end) => () => { const n = lua.lua_gettop(L), o = []; for (let i = 1; i <= n; i++) { o.push(text(i)); lua.lua_pop(L, 1); } write(o.join(sep) + end); return 0; };
  lua.lua_pushcfunction(L, say('\\t', '\\n')); lua.lua_setglobal(L, to_luastring('print')); lua.lua_getglobal(L, to_luastring('io')); if (!lua.lua_istable(L, -1)) { lua.lua_pop(L, 1); lua.lua_newtable(L); } lua.lua_pushcfunction(L, say('', '')); lua.lua_setfield(L, -2, to_luastring('write')); lua.lua_setglobal(L, to_luastring('io'));
  try { const src = to_luastring(e.data.code); if (lauxlib.luaL_loadbuffer(L, src, src.length, to_luastring('=main')) || lua.lua_pcall(L, 0, 0, 0)) { flush(); post('e', text(-1)); } } catch (err) { post('e', err.message || err); }
  flush(); postMessage({ t: 'done' });
};`,
};
const HTML = `<div class="card office">
 <div class="ofiles" role="group" aria-label="Your code files"><label class="ofl">My programs <select id="plFile"></select></label><button type="button" id="plNew">＋ New program</button><button type="button" class="pri" id="plSave" title="Save (Ctrl+S)">💾 Save</button><button type="button" id="plDup">Duplicate</button><button type="button" class="danger" id="plDel">🗑 Delete program</button><span class="ostamp" id="plStamp" aria-live="polite"></span></div>
 <div class="row"><div class="tabs" id="plLang" role="tablist" aria-label="Language" style="margin:0"></div></div>
 <div class="row"><input id="plName" class="oname" aria-label="Program name" maxlength="60"><label class="ofl">Example <select id="plEx"></select></label><label class="btn" for="plOpen">Open a code file</label><input type="file" id="plOpen" accept=".js,.mjs,.ts,.py,.html,.htm,.sql,.cpp,.cc,.c,.lua,.md,.txt" hidden><button type="button" id="plGet">⬇ Download</button><button type="button" id="plDrive">🗂️ Copy to My drive</button></div>
 <p class="note" id="plAbout"></p>
 <div class="split">
  <div style="display:grid;gap:8px;align-content:start"><label class="f" for="plCode">Your code</label><div class="edwrap"><pre class="gut" id="plGut" aria-hidden="true">1</pre><textarea id="plCode" class="ed" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-describedby="plHelp"></textarea></div>
   <label class="f" id="plInL">Input for the program, one answer on each line<textarea id="plIn" rows="2" spellcheck="false" style="min-height:52px"></textarea></label>
   <div class="row"><button type="button" class="pri" id="plRun">▶ Run</button><button type="button" id="plStop" disabled>■ Stop</button><button type="button" id="plClear">Clear output</button><button type="button" id="plCopy">Copy output</button></div>
   <p class="note" id="plHelp">Ctrl+Enter (⌘+Enter on Mac) runs the code. Tab moves lines right, Shift+Tab left, Ctrl+/ makes a comment. Press Esc, then Tab, to leave the editor. A run is stopped after 10 seconds.</p></div>
  <div style="display:grid;gap:8px;align-content:start"><span class="f">Output</span><div class="console" id="plOut" role="log" aria-live="polite"></div><iframe id="plHtml" class="htmlprev" title="Preview" sandbox="allow-scripts" hidden></iframe></div>
 </div><p class="sr-live" id="plMsg" aria-live="polite"></p></div>`;

export function initPlay() {
  const mount = $('playApp'); if (!mount) return; mount.innerHTML = HTML;
  const code = $('plCode'), out = $('plOut'), run = $('plRun'), stop = $('plStop'), ex = $('plEx'), langs = $('plLang'), frame = $('plHtml'), gut = $('plGut'), msg = $('plMsg');
  let lang = 'js', worker = null, wlang = '', timer = 0, lines = 0, esc1 = false;
  const st = fileStore('apnama-code', () => { try { const o = JSON.parse(localStorage.getItem('apnama-play') || 'null'); if (o?.lang && o[o.lang]) return { name: 'My program', lang: o.lang, code: o[o.lang] }; } catch { /* none */ } return null; });
  // Programs of the older playground in the other languages are kept as files of their own.
  try { const o = JSON.parse(localStorage.getItem('apnama-play') || 'null'); if (o && !o.moved) { const cur = st.current(); for (const l of ['js', 'py', 'html']) if (l !== o.lang && o[l] && o[l] !== EXAMPLES[l][0][1]) st.add({ name: `My ${LANGS[l][0]} program`, lang: l, code: o[l] }); if (cur) st.open(cur.id); o.moved = 1; localStorage.setItem('apnama-play', JSON.stringify(o)); st.write(); } } catch { /* storage is blocked */ }
  langs.innerHTML = Object.entries(LANGS).map(([k, [n]]) => `<button type="button" role="tab" data-lang="${k}">${n}</button>`).join('');
  const line = (t, s) => { if (lines === 2000 && t !== 'i') { lines++; const d = document.createElement('div'); d.className = 'i'; d.textContent = 'More output is not shown.'; out.append(d); } if (lines > 2000 && t !== 'i') return; if (t !== 'i') lines++; const d = document.createElement('div'); if (t !== 'o') d.className = t === 'e' || t === 'w' ? 'e' : 'i'; d.textContent = s.length > 100000 ? s.slice(0, 100000) + '…' : s; out.appendChild(d); out.scrollTop = out.scrollHeight; };
  const gutter = () => { const n = code.value.split('\n').length; if (gut.dataset.n !== String(n)) { gut.dataset.n = n; gut.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); } gut.scrollTop = code.scrollTop; };
  const frameLang = l => l === 'html' || l === 'md';
  function setLang(l) { lang = LANGS[l] ? l : 'js'; langs.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-selected', b.dataset.lang === lang)); ex.innerHTML = '<option value="">Choose…</option>' + EXAMPLES[lang].map(([n], i) => `<option value="${i}">${n}</option>`).join(''); $('plAbout').textContent = ABOUT[lang]; frame.hidden = !frameLang(lang); out.hidden = frameLang(lang); out.classList.toggle('wide', lang === 'sql'); $('plInL').hidden = !/^(js|ts|py|cpp)$/.test(lang); }
  const bar = fileBar('pl', st, { what: 'program', blank: () => ({ name: `Program ${st.files.length + 1}`, lang, code: EXAMPLES[lang][0][1], input: EXAMPLES[lang][0][2] ?? '' }), sync: () => { const f = st.current(); if (f) Object.assign(f, { lang, code: code.value, input: $('plIn').value, name: $('plName').value.slice(0, 60) || 'Untitled' }); }, load: f => { halt(); setLang(f.lang); code.value = f.code ?? ''; $('plIn').value = f.input ?? ''; $('plName').value = f.name; frame.srcdoc = ''; gutter(); } });
  const kill = () => { worker?.terminate(); worker = null; wlang = ''; };
  function finish(t) { clearTimeout(timer); timer = 0; run.disabled = false; stop.disabled = true; if (t) line('i', t); }
  function halt() { if (timer) { kill(); finish(); } }
  const late = () => { kill(); finish(`■ Stopped after ${LIMIT / 1000} seconds. Look for an endless loop or a timer that never ends.`); };
  async function go() {
    if (timer) return; bar.changed();
    if (lang === 'html') { frame.srcdoc = code.value; return; }
    if (lang === 'md') { try { if (!self.marked) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB + 'md.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'"><style>body{font:16px/1.6 system-ui,sans-serif;margin:18px;color:#111}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:5px 9px}pre,code{background:#f1f5f9;border-radius:5px;padding:2px 5px}pre{padding:12px;overflow:auto}blockquote{border-left:4px solid #93c5fd;margin:0;padding-left:14px;color:#475569}img{max-width:100%}</style>${self.marked.parse(code.value)}`; } catch { msg.textContent = 'The Markdown reader could not be loaded. Check your internet connection.'; } return; }
    const w = lang === 'ts' ? 'js' : lang; run.disabled = true; stop.disabled = false; lines = 0; line('i', `▶ ${LANGS[lang][0]}`);
    if (!worker || wlang !== w || w !== 'py') { kill(); const u = URL.createObjectURL(new Blob([WORKERS[w]()], { type: 'text/javascript' })); worker = new Worker(u); wlang = w; }
    worker.onmessage = e => { const { t, s } = e.data; if (t === 'done' || t === 'idle') { finish(); if (w !== 'py') kill(); } else if (t === 'ready') { line('i', s); clearTimeout(timer); timer = setTimeout(late, LIMIT + 20000); } else line(t, s); };
    worker.onerror = e => { e.preventDefault?.(); line('e', w === 'js' ? e.message : `${LANGS[lang][0]} could not be loaded: ${e.message || 'network error'}. Check your internet connection.`); kill(); finish(); };
    timer = setTimeout(late, w === 'py' ? 90000 : LIMIT + (w === 'js' ? 0 : 5000)); worker.postMessage({ code: code.value, ts: lang === 'ts', input: $('plIn').value === '' ? [] : $('plIn').value.replace(/\n$/, '').split('\n') });
  }
  run.addEventListener('click', go); stop.addEventListener('click', () => { kill(); finish('■ Stopped.'); }); $('plClear').addEventListener('click', () => { out.textContent = ''; lines = 0; }); $('plCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText([...out.children].map(d => d.textContent).join('\n')); msg.textContent = 'Output copied.'; } catch { msg.textContent = 'This browser blocked copying. Select the output and copy it.'; } });
  // Choosing another language shows your newest program in it, or starts a new one: nothing is overwritten.
  langs.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b || b.dataset.lang === lang) return; const l = b.dataset.lang, f = st.files.find(x => x.lang === l); bar.changed(); if (f) { const sel = $('plFile'); sel.value = f.id; sel.dispatchEvent(new Event('change')); } else bar.add({ name: `My ${LANGS[l][0]} program`, lang: l, code: EXAMPLES[l][0][1], input: EXAMPLES[l][0][2] ?? '' }); });
  ex.addEventListener('change', () => { if (ex.value === '') return; const [n, c, i] = EXAMPLES[lang][+ex.value]; bar.add({ name: n, lang, code: c, input: i ?? '' }); msg.textContent = `Opened the example “${n}” as a new program.`; });
  code.addEventListener('input', () => { gutter(); bar.changed(); }); code.addEventListener('scroll', () => { gut.scrollTop = code.scrollTop; }); $('plIn').addEventListener('input', () => bar.changed()); $('plName').addEventListener('input', () => { const f = st.current(); if (f) f.name = $('plName').value.slice(0, 60); bar.changed(); bar.rename(); });
  const put = t => { if (!document.execCommand('insertText', false, t)) code.setRangeText(t, code.selectionStart, code.selectionEnd, 'end'); gutter(); bar.changed(); };
  // Changes whole lines and keeps the browser's own undo working.
  function eachLine(fn) { const v = code.value, a = v.lastIndexOf('\n', code.selectionStart - 1) + 1; let b = v.indexOf('\n', Math.max(a, code.selectionEnd - (code.selectionEnd > code.selectionStart ? 1 : 0))); if (b < 0) b = v.length; const t = fn(v.slice(a, b).split('\n')).join('\n'); code.setSelectionRange(a, b); put(t); code.setSelectionRange(a, a + t.length); }
  code.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey; if (e.key === 'Escape') { esc1 = true; return; }
    if (e.key === 'Tab' && !esc1) { e.preventDefault(); if (e.shiftKey) eachLine(l => l.map(x => x.replace(/^( {1,2}|\t)/, ''))); else if (code.value.slice(code.selectionStart, code.selectionEnd).includes('\n')) eachLine(l => l.map(x => (x ? '  ' + x : x))); else put('  '); }
    else if (e.key === 'Enter' && mod) { e.preventDefault(); go(); } else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); $('plSave').click(); }
    else if (mod && e.key === '/') { const m = { py: '# ', sql: '-- ', lua: '-- ', js: '// ', ts: '// ', cpp: '// ' }[lang]; if (!m) return; e.preventDefault(); eachLine(l => { const on = l.filter(x => x.trim()).every(x => x.trimStart().startsWith(m.trim())); return l.map(x => (!x.trim() ? x : on ? x.replace(m.trim(), '').replace(/^(\s*) /, '$1') : x.replace(/^(\s*)/, '$1' + m))); }); }
    else if (e.key === 'Enter' && !e.isComposing) { const v = code.value, a = v.lastIndexOf('\n', code.selectionStart - 1) + 1, cur = v.slice(a, code.selectionStart), ind = /^\s*/.exec(cur)[0], more = lang === 'py' ? /:\s*(#.*)?$/.test(cur) : /[{([]\s*$/.test(cur); if (ind || more) { e.preventDefault(); put('\n' + ind + (more ? (lang === 'py' || lang === 'cpp' ? '    ' : '  ') : '')); } }
    if (e.key !== 'Escape') esc1 = false;
  });
  const fname = () => fileName($('plName').value, 'program').replace(/\.\w{1,4}$/, '') + '.' + LANGS[lang][1], blob = () => new Blob([code.value], { type: 'text/plain' });
  $('plGet').addEventListener('click', () => downloadNote(msg, saveBlob(blob(), fname()), fname())); $('plDrive').addEventListener('click', () => copyToDrive(blob(), fname(), t => { msg.textContent = t; }));
  async function openFile(f) { if (f.size > 1e6) { msg.textContent = 'That file is larger than 1 MB.'; return; } const x = f.name.split('.').pop().toLowerCase(), l = { mjs: 'js', htm: 'html', cc: 'cpp', c: 'cpp', h: 'cpp' }[x] ?? (LANGS[x] ? x : lang); bar.add({ name: f.name.replace(/\.\w+$/, '').slice(0, 60), lang: l, code: await f.text(), input: '' }); msg.textContent = `Opened ${f.name}.`; }
  $('plOpen').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f); });
  bar.start(); if (document.body.dataset.tool === 'code') fromAddress('code', () => {}, openFile, t => { msg.textContent = t; });
}
