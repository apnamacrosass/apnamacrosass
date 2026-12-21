// Developer tools. Everything runs locally in the browser; nothing is sent to a server.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = new TextEncoder(), dec = new TextDecoder();
const b64e = s => { let b = ''; enc.encode(s).forEach(x => (b += String.fromCharCode(x))); return btoa(b); };
const b64d = s => { const t = s.trim().replace(/-/g, '+').replace(/_/g, '/'); const p = t + '='.repeat((4 - (t.length % 4)) % 4); return dec.decode(Uint8Array.from(atob(p), c => c.charCodeAt(0))); };

const io = (inLabel, ph, buttons, extra = '') => `<div class="split">
  <label class="f">${inLabel}<textarea id="dvIn" placeholder="${esc(ph)}" spellcheck="false"></textarea></label>
  <div style="display:grid;gap:5px;align-content:start"><span class="f">Result</span><pre id="dvOut" class="out" role="status"></pre></div></div>
  <div class="row" style="margin-top:10px">${buttons.map(([k, t, p]) => `<button type="button" ${p ? 'class="pri"' : ''} data-dv="${k}">${t}</button>`).join('')}<button type="button" data-dv="copy">Copy result</button></div>${extra}`;

export const TOOLS = {
  json: { t: 'JSON', html: () => io('JSON', '{"name":"AMS","ok":true}', [['fmt', 'Format', 1], ['min', 'Minify'], ['val', 'Validate']]),
    run(k, v) {
      try { const o = JSON.parse(v); return k === 'min' ? JSON.stringify(o) : k === 'val' ? '✓ Valid JSON' : JSON.stringify(o, null, 2); }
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
    <label class="f" style="margin-top:8px">Test text<textarea id="dvIn" spellcheck="false">Write to supporthumindhub@gmail.com or team@example.org</textarea></label>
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
  count: { t: 'Word count', html: () => io('Your text', 'Paste an essay, a résumé or a post…', [['count', 'Count', 1]]),
    run(k, v) {
      const words = (v.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
      return `Words: ${words}\nCharacters: ${[...v].length}\nCharacters without spaces: ${[...v.replace(/\s/g, '')].length}\nLines: ${v ? v.split('\n').length : 0}\nReading time: about ${Math.max(1, Math.round(words / 200))} min (200 words a minute)`;
    } }
};

export function initDev() {
  const tabs = document.getElementById('devTabs'), body = document.getElementById('devBody');
  if (!tabs) return;
  let cur = 'json';
  tabs.innerHTML = Object.entries(TOOLS).map(([k, t]) => `<button type="button" role="tab" data-tool="${k}" aria-selected="${k === cur}">${t.t}</button>`).join('');
  const show = k => { cur = k; tabs.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-selected', b.dataset.tool === k)); body.innerHTML = TOOLS[k].html(); };
  tabs.addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) show(b.dataset.tool); });
  body.addEventListener('click', async e => {
    const b = e.target.closest('[data-dv]'); if (!b) return;
    const out = document.getElementById('dvOut');
    if (b.dataset.dv === 'copy') { try { await navigator.clipboard.writeText(out.textContent); b.textContent = 'Copied ✓'; setTimeout(() => (b.textContent = 'Copy result'), 1200); } catch { b.textContent = 'Select and copy'; } return; }
    const inp = document.getElementById('dvIn');
    const r = await TOOLS[cur].run(b.dataset.dv, inp ? inp.value : '');
    out.className = 'out' + (r && r.err ? ' err' : ''); out.textContent = r && r.err ? r.err : r;
  });
  show(cur);
}
