import { saveBlob } from '../dl.js';
// Developer tools. Everything runs locally in the browser; nothing is sent to a server.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CODES = '200 OK: it worked|201 Created: something new was made|202 Accepted: it will be done later|204 No Content: it worked, nothing to show|206 Partial Content: a part of a file|301 Moved Permanently: use the new address from now on|302 Found: use another address this time|304 Not Modified: your saved copy is still good|307 Temporary Redirect: like 302, same method|308 Permanent Redirect: like 301, same method|400 Bad Request: the request is not correct|401 Unauthorized: sign in first|403 Forbidden: you may not see this|404 Not Found: nothing at this address|405 Method Not Allowed: for example POST where only GET works|408 Request Timeout: the client was too slow|409 Conflict: it does not fit the present state|410 Gone: removed for good|413 Content Too Large: the upload is too big|415 Unsupported Media Type: wrong kind of file|422 Unprocessable Content: understood, but the values are wrong|429 Too Many Requests: slow down|500 Internal Server Error: a fault in the server code|501 Not Implemented: the server cannot do this|502 Bad Gateway: a server behind this one gave a bad answer|503 Service Unavailable: overloaded or being repaired|504 Gateway Timeout: a server behind this one was too slow';
const $ = id => document.getElementById(id);
const enc = new TextEncoder(), dec = new TextDecoder();
const b64e = s => { let b = ''; enc.encode(s).forEach(x => (b += String.fromCharCode(x))); return btoa(b); };
const b64d = s => { const t = s.trim().replace(/-/g, '+').replace(/_/g, '/'); const p = t + '='.repeat((4 - (t.length % 4)) % 4); return dec.decode(Uint8Array.from(atob(p), c => c.charCodeAt(0))); };

const io = (inLabel, ph, buttons, extra = '') => `<div class="split">
  <label class="f">${inLabel}<textarea id="dvIn" placeholder="${esc(ph)}" spellcheck="false"></textarea></label>
  <div style="display:grid;gap:5px;align-content:start"><span class="f">Result</span><pre id="dvOut" class="out" role="status"></pre></div></div>
  <div class="row" style="margin-top:10px">${buttons.map(([k, t, p]) => `<button type="button" ${p ? 'class="pri"' : ''} data-dv="${k}">${t}</button>`).join('')}<button type="button" data-dv="copy">Copy result</button></div>${extra}`;

// Works on the text itself, so long numbers such as 9007199254740993 keep every digit.
function jsonText(v, min) {
  JSON.parse(v); const tk = v.match(/"(?:\\.|[^"\\])*"|[[\]{},:]|[^\s[\]{},:"]+/g) || []; if (min) return tk.join(''); let o = '', d = 0; const nl = () => '\n' + '  '.repeat(d);
  tk.forEach((t, i) => { const p = tk[i - 1]; if (t === '{' || t === '[') { d++; o += t; if (!/^[}\]]$/.test(tk[i + 1])) o += nl(); } else if (t === '}' || t === ']') { d--; if (!/^[{[]$/.test(p)) o += nl(); o += t; } else o += t === ',' ? ',' + nl() : t === ':' ? ': ' : t; }); return o;
}
export const TOOLS = {
  json: { t: 'JSON', html: () => io('JSON', '{"name":"AMS","ok":true}', [['fmt', 'Format', 1], ['min', 'Minify'], ['val', 'Validate']]),
    run(k, v) {
      try { if (k === 'val') { JSON.parse(v); return '✓ Valid JSON'; } return jsonText(v, k === 'min'); }
      catch (e) { return { err: '✗ ' + e.message }; }
    } },
  b64: { t: 'Base64', html: () => io('Text or Base64', 'Hello, नमस्ते', [['enc', 'Encode', 1], ['dec', 'Decode']]),
    run(k, v) { try { return k === 'enc' ? b64e(v) : b64d(v); } catch { return { err: '✗ That is not valid Base64.' }; } } },
  url: { t: 'URL encode', html: () => io('Text or URL', 'a b&c=ü', [['enc', 'Encode', 1], ['dec', 'Decode']]),
    run(k, v) { try { return k === 'enc' ? encodeURIComponent(v) : decodeURIComponent(v); } catch { return { err: '✗ Malformed URL encoding.' }; } } },
  jwt: { t: 'JWT decoder', html: () => io('JWT token', 'eyJhbGciOi…', [['dec', 'Decode', 1]], '<p class="note" style="margin-top:8px">Shows what is inside a token. It does not check the signature, so never trust a token just because it decodes.</p>'),
    run(k, v) {
      const p = v.trim().split('.'); if (p.length < 2) return { err: '✗ A JWT has three parts separated by dots.' };
      try {
        const h = JSON.parse(b64d(p[0])), b = JSON.parse(b64d(p[1]));
        const when = x => (typeof x === 'number' ? `  (${new Date(x * 1000).toLocaleString()})` : '');
        let s = 'Header\n' + JSON.stringify(h, null, 2) + '\n\nPayload\n' + JSON.stringify(b, null, 2);
        if (b.iat) s += `\n\nIssued: ${when(b.iat)}`; if (b.exp) s += `\nExpires:${when(b.exp)}  ${b.exp * 1000 < Date.now() ? '✗ expired' : '✓ not expired'}`;
        return s;
      } catch { return { err: '✗ Could not decode this token.' }; }
    } },
  hash: { t: 'Hash', html: () => io('Text', 'password123', [['SHA-256', 'SHA-256', 1], ['SHA-1', 'SHA-1'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512']], '<p class="note" style="margin-top:8px">Hashes are one-way fingerprints. To store passwords, a server should use a slow hash such as bcrypt, scrypt or Argon2, not plain SHA.</p>'),
    async run(k, v) { const d = await crypto.subtle.digest(k, enc.encode(v)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); } },
  uuid: { t: 'UUID', html: () => `<div class="row"><label class="f" style="width:140px">How many<input type="number" id="dvN" min="1" max="100" value="5"></label><button type="button" class="pri" data-dv="gen">Generate UUID v4</button><button type="button" data-dv="copy">Copy result</button></div><pre id="dvOut" class="out" style="margin-top:10px"></pre>`,
    run() { const n = Math.min(100, Math.max(1, +document.getElementById('dvN').value || 1)); return Array.from({ length: n }, () => crypto.randomUUID()).join('\n'); } },
  pass: { t: 'Password', html: () => `<div class="row"><label class="f" style="width:140px">Length<input type="number" id="dvLen" min="8" max="128" value="20"></label><label class="f" style="width:auto"><span><input type="checkbox" id="dvSym" checked> Symbols</span></label><button type="button" class="pri" data-dv="gen">Generate</button><button type="button" data-dv="copy">Copy result</button></div><pre id="dvOut" class="out" style="margin-top:10px;min-height:0"></pre><p class="note">Made with your browser's secure random generator (crypto.getRandomValues).</p>`,
    run() {
      const L = Math.min(128, Math.max(8, +document.getElementById('dvLen').value || 20));
      const set = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' + (document.getElementById('dvSym').checked ? '!@#$%^&*-_=+?' : '');
      const out = []; const r = new Uint32Array(1); const lim = Math.floor(2 ** 32 / set.length) * set.length;
      while (out.length < L) { crypto.getRandomValues(r); if (r[0] < lim) out.push(set[r[0] % set.length]); }
      return out.join('');
    } },
  regex: { t: 'Regex tester', html: () => `<div class="cvrow" style="grid-template-columns:1fr 120px"><label class="f">Pattern<input type="text" id="dvRe" value="\\b\\w+@\\w+\\.\\w+\\b" spellcheck="false"></label><label class="f">Flags<input type="text" id="dvFl" value="g" maxlength="6"></label></div>
    <label class="f" style="margin-top:8px">Test text<textarea id="dvIn" spellcheck="false">Write to apnamacrosass@gmail.com or team@example.org</textarea></label>
    <div class="row" style="margin-top:10px"><button type="button" class="pri" data-dv="test">Test</button></div><div id="dvHi" class="card" style="margin-top:10px;white-space:pre-wrap"></div><pre id="dvOut" class="out" style="margin-top:8px"></pre>`,
    run(k, v) {
      let re; try { const fl = document.getElementById('dvFl').value.replace(/[^gimsuy]/g, ''); re = new RegExp(document.getElementById('dvRe').value, fl.includes('g') ? fl : fl + 'g'); } catch (e) { document.getElementById('dvHi').textContent = ''; return { err: '✗ ' + e.message }; }
      const ms = [...v.matchAll(re)].slice(0, 500);
      let h = '', last = 0; for (const m of ms) { if (!m[0]) continue; h += esc(v.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; last = m.index + m[0].length; }
      document.getElementById('dvHi').innerHTML = h + esc(v.slice(last));
      return ms.length ? ms.map((m, i) => `${i + 1}. "${m[0]}" at ${m.index}${m.length > 1 ? '  groups: ' + JSON.stringify(m.slice(1)) : ''}`).join('\n') : 'No matches.';
    } },
  time: { t: 'Timestamp', html: () => io('Unix time (seconds or ms) or a date', String(Math.floor(Date.now() / 1000)), [['conv', 'Convert', 1], ['now', 'Now']]),
    run(k, v) {
      if (k === 'now') { const n = Date.now(); return `Seconds: ${Math.floor(n / 1000)}\nMilliseconds: ${n}\nISO: ${new Date(n).toISOString()}\nLocal: ${new Date(n).toLocaleString()}`; }
      const t = v.trim(); let d;
      if (/^-?\d+(\.\d+)?$/.test(t)) d = new Date(t.length > 11 ? +t : +t * 1000); else d = new Date(t);
      if (isNaN(d)) return { err: '✗ Could not read that time.' };
      return `ISO (UTC): ${d.toISOString()}\nLocal: ${d.toLocaleString()}\nSeconds: ${Math.floor(d / 1000)}\nMilliseconds: ${+d}`;
    } },
  color: { t: 'Colour', html: () => io('Colour (hex, rgb() or hsl())', '#22d3ee', [['conv', 'Convert', 1]]),
    run(k, v) {
      const ctx = document.createElement('canvas').getContext('2d'); ctx.fillStyle = '#010203'; ctx.fillStyle = v.trim();
      if (ctx.fillStyle === '#010203' && v.trim().toLowerCase() !== '#010203') return { err: '✗ Not a colour I can read.' };
      ctx.fillRect(0, 0, 1, 1); const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn;
      let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = Math.round(h * 60 + 360) % 360; }
      const lum = [R, G, B].map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)), Y = 0.2126 * lum[0] + 0.7152 * lum[1] + 0.0722 * lum[2];
      const cw = (1.05 / (Y + 0.05)), cb = ((Y + 0.05) / 0.05);
      return `HEX  #${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')}\nRGB  rgb(${r}, ${g}, ${b})\nHSL  hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)\n\nContrast with white text: ${cw.toFixed(2)}:1 ${cw >= 4.5 ? '✓ readable' : '✗ too low for body text'}\nContrast with black text: ${cb.toFixed(2)}:1 ${cb >= 4.5 ? '✓ readable' : '✗ too low for body text'}`;
    } },
  diff: { t: 'Compare texts', html: () => `<div class="split"><label class="f">Old text<textarea id="dvIn" spellcheck="false">one\ntwo\nthree</textarea></label><label class="f">New text<textarea id="dvB" spellcheck="false">one\n2\nthree\nfour</textarea></label></div><div class="row" style="margin-top:10px"><button type="button" class="pri" data-dv="go">Compare</button><button type="button" data-dv="copy">Copy result</button></div><pre id="dvOut" class="out" style="margin-top:10px"></pre>`,
    run(k, v) {
      const a = v.split('\n'), b = $('dvB').value.split('\n'); if (a.length * b.length > 4e6) return { err: '✗ These texts are too long to compare here (about 2000 lines each is the limit).' };
      const w = b.length + 1, L = new Uint16Array((a.length + 1) * w); for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i * w + j] = a[i] === b[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
      let i = 0, j = 0, add = 0, del = 0; const o = []; while (i < a.length || j < b.length) { if (i < a.length && j < b.length && a[i] === b[j]) { o.push('  ' + a[i++]); j++; } else if (j >= b.length || (i < a.length && L[(i + 1) * w + j] >= L[i * w + j + 1])) { o.push('- ' + a[i++]); del++; } else { o.push('+ ' + b[j++]); add++; } }
      return add + del ? `${add} added, ${del} removed\n\n${o.join('\n')}` : 'The texts are the same.';
    } },
  csv: { t: 'CSV ⇄ JSON', html: () => io('CSV or JSON', 'name,age\nAsha,21\nRavi,25', [['j', 'CSV to JSON', 1], ['c', 'JSON to CSV']]),
    run(k, v) {
      if (k === 'c') { try { let l = JSON.parse(v); if (!Array.isArray(l)) l = [l]; const h = [...new Set(l.flatMap(o => Object.keys(o ?? {})))], q = x => { const t = x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x); return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }; return [h, ...l.map(o => h.map(x => o?.[x]))].map(r => r.map(q).join(',')).join('\n'); } catch (e) { return { err: '✗ ' + e.message }; } }
      const sep = (v.split('\n')[0].match(/;/g) ?? []).length > (v.split('\n')[0].match(/,/g) ?? []).length ? ';' : v.split('\n')[0].includes('\t') ? '\t' : ',', rows = [[]]; let c = '', inq = false; for (let i = 0; i < v.length; i++) { const ch = v[i]; if (inq) { if (ch === '"' && v[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') inq = false; else c += ch; } else if (ch === '"') inq = true; else if (ch === sep) { rows.at(-1).push(c); c = ''; } else if (ch === '\n') { rows.at(-1).push(c.replace(/\r$/, '')); c = ''; rows.push([]); } else c += ch; } rows.at(-1).push(c); if (rows.at(-1).length === 1 && !rows.at(-1)[0]) rows.pop();
      if (rows.length < 2) return { err: '✗ The first line must hold the names, the next lines the values.' }; const h = rows[0].map(x => x.trim()); return JSON.stringify(rows.slice(1).map(r => Object.fromEntries(h.map((n, i) => [n || 'column' + (i + 1), r[i] === '' || r[i] == null ? null : /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(r[i]) ? +r[i] : r[i]]))), null, 2);
    } },
  sqlf: { t: 'SQL format', html: () => io('SQL', "select name, city from users where age > 18 and city = 'Patna' order by name", [['go', 'Format', 1]]),
    run(k, v) { const keep = [], t = v.replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, m => { keep.push(m.startsWith('--') ? m + '\n' : m); return `\u0001${keep.length - 1}\u0001`; }).replace(/\s+/g, ' ').trim().replace(/\b(select|from|where|and|or|not|null|is|in|as|on|join|left|right|inner|outer|full|cross|group|order|by|having|limit|offset|insert|into|values|update|set|delete|create|table|drop|alter|union|all|distinct|case|when|then|else|end|like|between|exists|asc|desc|with|primary|key|count|sum|avg|min|max)\b/gi, x => x.toUpperCase()).replace(/ ?\b(FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|VALUES|SET|UNION(?: ALL)?|(?:LEFT |RIGHT |FULL |INNER |CROSS )?(?:OUTER )?JOIN)\b/g, '\n$1').replace(/ (AND|OR) /g, '\n  $1 ').replace(/; ?/g, ';\n\n').trim(); return t.replace(/\u0001(\d+)\u0001/g, (m, i) => keep[i]); } },
  base: { t: 'Number bases', html: () => io('Number (255, 0xff, 0b1111, 0o17)', '255', [['go', 'Convert', 1]]),
    run(k, v) { const t = v.trim().replace(/_/g, '').toLowerCase(); let n; try { n = t[0] === '-' ? -BigInt(t.slice(1)) : BigInt(t); if (!t) throw 0; } catch { return { err: '✗ Type a whole number. Start with 0x for hexadecimal, 0b for binary, 0o for octal.' }; } const s = n < 0n ? '-' : '', a = n < 0n ? -n : n; return `Decimal      ${n}\nHexadecimal  ${s}0x${a.toString(16)}\nBinary       ${s}0b${a.toString(2).replace(/\B(?=(\d{4})+(?!\d))/g, '_')}\nOctal        ${s}0o${a.toString(8)}\nBits needed  ${a.toString(2).length}`; } },
  case: { t: 'Text case', html: () => io('Text', 'Green energy data center', [['up', 'UPPER', 1], ['low', 'lower'], ['title', 'Title Case'], ['camel', 'camelCase'], ['snake', 'snake_case'], ['kebab', 'kebab-case']]),
    run(k, v) { if (k === 'up') return v.toUpperCase(); if (k === 'low') return v.toLowerCase(); if (k === 'title') return v.toLowerCase().replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()); return v.split('\n').map(l => { const w = l.replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(x => x.toLowerCase()); return k === 'camel' ? w.map((x, i) => (i ? x[0].toUpperCase() + x.slice(1) : x)).join('') : w.join(k === 'snake' ? '_' : '-'); }).join('\n'); } },
  lines: { t: 'List tools', html: () => io('One item on each line', 'banana\napple\nbanana\ncherry', [['sort', 'Sort A to Z', 1], ['num', 'Sort numbers'], ['uniq', 'Remove doubles'], ['rev', 'Turn around'], ['count', 'Count each'], ['trim', 'Remove empty lines']]),
    run(k, v) { const l = v.split(/\r?\n/); if (k === 'sort') return [...l].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join('\n'); if (k === 'num') return [...l].sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0)).join('\n'); if (k === 'uniq') return [...new Set(l)].join('\n'); if (k === 'rev') return [...l].reverse().join('\n'); if (k === 'trim') return l.map(x => x.trim()).filter(Boolean).join('\n'); const m = new Map(); for (const x of l) if (x.trim()) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).map(([x, n]) => `${n}\t${x}`).join('\n'); } },
  ent: { t: 'HTML characters', html: () => io('Text or HTML', '<b>5 > 3 & 2 < 4</b>', [['enc', 'To entities', 1], ['dec', 'To text']]),
    run(k, v) { return k === 'enc' ? esc(v) : v.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, m => new DOMParser().parseFromString(m, 'text/html').documentElement.textContent); } },
  qr: { t: 'QR code', html: () => `<label class="f">Web address or text<textarea id="dvIn" spellcheck="false" style="min-height:64px">https://apnamacrosass.github.io/apnamacrosass/</textarea></label><div class="row" style="margin-top:10px"><button type="button" class="pri" data-dv="go">Make QR code</button><button type="button" data-dv="png" id="dvPng" disabled>⬇ Download PNG</button></div><div id="dvQr" style="margin-top:10px"></div><pre id="dvOut" class="out" style="margin-top:8px;min-height:0"></pre>`,
    async run(k, v) {
      if (k === 'png') { const c = $('dvQr').querySelector('canvas'); if (!c) return { err: 'Make the QR code first.' }; const b = await new Promise(r => c.toBlob(r)); saveBlob(b, 'qr-code.png'); return 'Downloading qr-code.png'; }
      const { default: qrcode } = await import('../vendor/run/qr.mjs'); qrcode.stringToBytes = s => [...enc.encode(s)]; let q; try { q = qrcode(0, 'M'); q.addData(v); q.make(); } catch { $('dvQr').innerHTML = ''; $('dvPng').disabled = true; return { err: '✗ This text is too long for a QR code (about 2300 characters at most).' }; }
      const n = q.getModuleCount(), s = Math.max(4, Math.floor(320 / (n + 8))), c = document.createElement('canvas'); c.width = c.height = (n + 8) * s; c.style.cssText = 'max-width:100%;border-radius:8px'; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) if (q.isDark(r, i)) x.fillRect((i + 4) * s, (r + 4) * s, s, s); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QR code'); $('dvQr').replaceChildren(c); $('dvPng').disabled = false; return 'Ready. Test it with your phone camera before you print it.';
    } },
  cron: { t: 'Cron times', html: () => io('Cron line: minute hour day month weekday', '30 9 * * 1-5', [['go', 'Next 10 runs', 1]]),
    run(k, v) {
      const f = v.trim().split(/\s+/); if (f.length !== 5) return { err: '✗ Five parts are needed: minute hour day month weekday.' }; const R = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]], MN = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), DN = 'sun mon tue wed thu fri sat'.split(' ');
      const sets = []; for (let i = 0; i < 5; i++) { const S = new Set(), [lo, hi] = R[i], val = x => { const n = i === 3 ? MN.indexOf(x) + 1 : i === 4 ? DN.indexOf(x) : -1; return n > (i === 3 ? 0 : -1) ? n : /^\d+$/.test(x) ? +x : NaN; }; for (const p of f[i].toLowerCase().split(',')) { const m = /^(\*|\w+)(?:-(\w+))?(?:\/(\d+))?$/.exec(p); if (!m) return { err: `✗ I cannot read “${p}”.` }; const st = +(m[3] ?? 1), a = m[1] === '*' ? lo : val(m[1]), b = m[1] === '*' ? hi : m[2] ? val(m[2]) : m[3] ? hi : a; if (!(a >= lo && b <= hi && a <= b && st > 0)) return { err: `✗ “${p}” is outside ${lo} to ${hi}.` }; for (let x = a; x <= b; x += st) S.add(i === 4 ? x % 7 : x); } sets.push(S); }
      const d = new Date(), o = []; d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1); const day = x => { const a = sets[2].has(x.getDate()), b = sets[4].has(x.getDay()); return f[2] !== '*' && f[4] !== '*' ? a || b : a && b; }; const end = Date.now() + 9 * 366 * 864e5; while (o.length < 10 && +d < end) { if (!sets[3].has(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0); continue; } if (!day(d)) { d.setDate(d.getDate() + 1); d.setHours(0, 0); continue; } if (!sets[1].has(d.getHours())) { d.setHours(d.getHours() + 1, 0); continue; } if (sets[0].has(d.getMinutes())) o.push(d.toLocaleString([], { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })); d.setMinutes(d.getMinutes() + 1); }
      return o.length ? 'Next runs in your local time:\n' + o.join('\n') : 'This line never runs.';
    } },
  img: { t: 'Picture to code', html: () => `<label class="btn" for="dvImg">Choose a picture</label><input type="file" id="dvImg" accept="image/*" hidden><p class="note">Turns a small picture into a data: address that you can put straight into HTML or CSS.</p><div class="row" style="margin-top:10px"><button type="button" class="pri" data-dv="go">Convert</button><button type="button" data-dv="copy">Copy result</button></div><pre id="dvOut" class="out" style="margin-top:10px;max-height:260px;overflow:auto;white-space:pre-wrap;word-break:break-all"></pre>`,
    async run() { const f = $('dvImg').files[0]; if (!f) return { err: 'Choose a picture first.' }; if (f.size > 2e6) return { err: '✗ Use a picture smaller than 2 MB.' }; return new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.onerror = () => r({ err: '✗ The picture could not be read.' }); x.readAsDataURL(f); }); } },
  http: { t: 'HTTP codes', html: () => io('Code or word', '404', [['go', 'Look up', 1], ['all', 'Show all']]),
    run(k, v) { const l = CODES.split('|').map(x => [x.slice(0, 3), x.slice(4)]), q = v.trim().toLowerCase(), r = k === 'all' ? l : l.filter(x => x[0].startsWith(q) || x[1].toLowerCase().includes(q)); return r.length ? r.map(x => x.join('  ')).join('\n') : { err: 'No code matches.' }; } },
  count: { t: 'Word count', html: () => io('Your text', 'Paste an essay, a résumé or a post…', [['count', 'Count', 1]]),
    run(k, v) {
      const words = (v.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
      return `Words: ${words}\nCharacters: ${[...v].length}\nCharacters without spaces: ${[...v.replace(/\s/g, '')].length}\nLines: ${v ? v.split('\n').length : 0}\nReading time: about ${Math.max(1, Math.round(words / 200))} min (200 words a minute)`;
    } }
};

export function initDev() {
  const mount = $('devApp'); if (!mount) return;
  mount.innerHTML = '<div class="tabs" id="devTabs" role="tablist" aria-label="Developer tool"></div><div id="devBody" class="card"></div>';
  const tabs = $('devTabs'), body = $('devBody');
  let cur = 'json';
  tabs.innerHTML = Object.entries(TOOLS).map(([k, t]) => `<button type="button" role="tab" data-tool="${k}" aria-selected="${k === cur}">${t.t}</button>`).join('');
  const kept = {}, show = k => { if ($('dvIn') && cur) kept[cur] = $('dvIn').value; cur = k; tabs.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-selected', b.dataset.tool === k)); body.innerHTML = TOOLS[k].html(); if ($('dvIn') && kept[k]) $('dvIn').value = kept[k]; };
  tabs.addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) show(b.dataset.tool); });
  body.addEventListener('click', async e => {
    const b = e.target.closest('[data-dv]'); if (!b) return;
    const out = document.getElementById('dvOut');
    if (b.dataset.dv === 'copy') { try { await navigator.clipboard.writeText(out.textContent); b.textContent = 'Copied ✓'; setTimeout(() => (b.textContent = 'Copy result'), 1200); } catch { b.textContent = 'Select and copy'; } return; }
    const inp = document.getElementById('dvIn');
    const r = await TOOLS[cur].run(b.dataset.dv, inp ? inp.value : ''); if (!out.isConnected) return;
    out.className = 'out' + (r && r.err ? ' err' : ''); out.textContent = r && r.err ? r.err : r;
  });
  show(cur);
}
