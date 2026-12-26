// The calculations of the sandbox without any page around them, so that they can be tested alone.
const S = globalThis.crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder();
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), chance = n => globalThis.crypto.getRandomValues(new Uint8Array(n));
export const to64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), from64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// ---- moving letters, and breaking it by the habits of the language ----
export const shift = (text, by) => text.replace(/[a-z]/gi, c => { const a = c <= 'Z' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - a + by) % 26 + 26) % 26 + a); });
export const USUAL = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2, 6.1, 7, 0.15, 0.77, 4, 2.4, 6.7, 7.5, 1.9, 0.1, 6, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2, 0.07]; // of 100 letters in English texts
export const count = text => { const n = Array(26).fill(0); for (const c of text.toUpperCase()) { const i = c.charCodeAt(0) - 65; if (i >= 0 && i < 26) n[i]++; } return n; };
const KNOWN = /\b(the|and|is|to|you|your|of|in|a|i|at|me|my|not|never|for|this|that|it|be|hello|hai|ka|ki|ke|ko|mein|nahi|aap|kya|se|kar)\b/gi;
export function crack(text) { const n = count(text), all = n.reduce((a, b) => a + b, 0) || 1; return Array.from({ length: 26 }, (_, k) => { const t = shift(text, -k); return { k, text: t, off: USUAL.reduce((s, u, i) => s + (n[(i + k) % 26] / all * 100 - u) ** 2 / u, 0) - 60 * (t.match(KNOWN)?.length ?? 0) }; }).sort((a, b) => a.off - b.off); }

// ---- fingerprints, locks, signatures: the browser's own cryptography ----
export const print256 = async text => new Uint8Array(await S.digest('SHA-256', enc.encode(text)));
const ROUNDS = 600000, keyFrom = async (word, salt) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, await S.importKey('raw', enc.encode(word), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export async function lock(text, word) { const salt = chance(16), iv = chance(12), body = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await keyFrom(word, salt), enc.encode(text))), all = new Uint8Array(28 + body.length); all.set(salt); all.set(iv, 16); all.set(body, 28); return to64(all); }
export async function open(locked, word) { const b = from64(locked.replace(/\s/g, '')); if (b.length < 44) throw new Error('short'); return dec.decode(await S.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, await keyFrom(word, b.slice(0, 16)), b.slice(28))); }
export const pair = () => S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']), HOW = { name: 'ECDSA', hash: 'SHA-256' };
export const sign = async (keys, text) => new Uint8Array(await S.sign(HOW, keys.privateKey, enc.encode(text))), fits = (keys, seal, text) => S.verify(HOW, keys.publicKey, seal, enc.encode(text));

// ---- a common secret with small numbers ----
export const power = (g, e, p) => { let r = 1, b = g % p; while (e > 0) { if (e & 1) r = r * b % p; b = b * b % p; e = Math.floor(e / 2); } return r; };
export function backwards(g, value, p) { let x = 1; for (let e = 1; e < p; e++) { x = x * g % p; if (x === value) return e; } return 0; } // the spy has to try one after the other

// ---- codes that live for 30 seconds (RFC 6238) ----
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const to32 = b => { let bits = '', out = ''; for (const x of b) bits += x.toString(2).padStart(8, '0'); for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)]; return out; };
export async function onetime(secret, seconds, digits = 6) { const key = await S.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), step = new Uint8Array(8); new DataView(step.buffer).setBigUint64(0, BigInt(Math.floor(seconds / 30))); const h = new Uint8Array(await S.sign('HMAC', key, step)), o = h[19] & 15, n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]; return String(n % 10 ** digits).padStart(digits, '0'); }

// ---- a picture locked block by block: the careless way and the right way ----
export async function blocks(pixels) {
  const key = await S.generateKey({ name: 'AES-CBC', length: 128 }, false, ['encrypt']), zero = new Uint8Array(16), one = new Map(), careless = new Uint8Array(pixels.length);
  for (let i = 0; i < pixels.length; i += 16) { const block = pixels.subarray(i, i + 16), name = block.join(); if (!one.has(name)) one.set(name, new Uint8Array(await S.encrypt({ name: 'AES-CBC', iv: zero }, key, block)).slice(0, 16)); careless.set(one.get(name), i); }
  return { careless, right: new Uint8Array(await S.encrypt({ name: 'AES-CBC', iv: chance(16) }, key, pixels)).slice(0, pixels.length), kinds: one.size };
}

// ---- how many guesses does a password hold? An estimate, on purpose a careful one ----
const COMMON = '123456 password 123456789 12345 12345678 qwerty 1234567 111111 1234567890 123123 abc123 1234 password1 iloveyou 1q2w3e4r 000000 qwerty123 zaq12wsx dragon sunshine princess letmein 654321 monkey 27653 1qaz2wsx 123321 qwertyuiop superman asdfghjkl welcome admin login master hello freedom whatever football cricket india bharat krishna ganesh jesus shivam sairam omsairam jaimatadi sachin dhoni kohli rahul priya pooja anjali neha amit rohit deepak suresh ramesh rajesh mahesh sanjay vijay ajay ravi anil sunil kumar sharma singh patel gupta khan mumbai delhi pune kolkata chennai bangalore pakistan nepal love baby angel lovely computer google facebook instagram whatsapp samsung apple mobile internet secret test guest root changeme default summer winter spring monday january money lucky happy family mother father maa papa tiger lion killer hunter shadow batman starwars pokemon naruto'.split(' ');
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'abcdefghijklmnopqrstuvwxyz', '1qaz2wsx3edc', 'qazwsxedc'], PLAIN = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const wordlike = w => w.length < 13 && !/[^aeiouy]{4}/.test(w) && w.replace(/[^aeiouy]/g, '').length / w.length > 0.22; // random letters rarely look like this
export function guesses(word) {
  const low = word.toLowerCase(), plain = low.replace(/[013457@$!]/g, c => PLAIN[c]), why = []; let log = 0, i = 0, rest = '', parts = 0, gap = ''; const say = t => { if (!why.includes(t)) why.push(t); };
  const add = (n, size, text) => { log += Math.log10(n); i += size; parts++; say(text); };
  while (i < word.length) {
    const hit = COMMON.filter(c => low.startsWith(c, i) || plain.startsWith(c, i)).sort((a, b) => b.length - a.length)[0], year = /^(19[3-9]\d|20[0-4]\d)/.exec(low.slice(i)), same = /^(.)\1{2,}/.exec(low.slice(i)); let run = 0;
    for (const r of ROWS) for (const s of [r, [...r].reverse().join('')]) for (let n = low.length - i; n >= 3; n--) if (n > run && s.includes(low.slice(i, i + n))) run = n;
    if (hit && hit.length >= 3 && hit.length >= run) add(COMMON.indexOf(hit) * 2 + 10, hit.length, `"${word.slice(i, i + hit.length)}" stands on every list of common words and names${low.startsWith(hit, i) ? '' : ', also with signs instead of letters'}`);
    else if (year) add(110, 4, `"${year[0]}" looks like a year`); else if (same) add(12 * same[0].length, same[0].length, `"${same[0]}" repeats one sign`); else if (run >= 3) add(30 * run, run, `"${word.slice(i, i + run)}" lies side by side on the keyboard or in the alphabet`);
    else if (/^[a-z]{4,}/.test(low.slice(i)) && !/[a-z]/.test(low[i - 1] ?? '') && wordlike(/^[a-z]+/.exec(low.slice(i))[0])) { const w = /^[a-z]+/.exec(low.slice(i))[0]; add(1e5, w.length, `"${word.slice(i, i + w.length)}" can be a word or a name`); }
    else if (parts && /[\s._-]/.test(word[i]) && (!gap || gap === word[i])) { if (!gap) log += 1; gap = word[i]; i++; } else { rest += word[i]; i++; }
  }
  if (rest) { const set = (/\d/.test(rest) ? 10 : 0) + (/[a-z]/.test(rest) ? 26 : 0) + (/[A-Z]/.test(rest) ? 26 : 0) + (/[^\da-zA-Z]/.test(rest) ? 33 : 0); log += rest.length * Math.log10(set); parts++; }
  if (/[A-Z]/.test(word) && parts > (rest ? 1 : 0)) log += 0.5; if (parts > 1) log += 0.3 * (parts - 1); if (word && word.length < 8) say(`only ${word.length} signs long`); return { log, why };
}
export function howLong(log, perSecond) { const s = 10 ** Math.min(300, log - Math.log10(perSecond)) / 2, list = [[1, 'less than a second'], [60, 'seconds'], [3600, 'minutes', 60], [86400, 'hours', 3600], [86400 * 60, 'days', 86400], [31557600 * 2, 'months', 2629800], [31557600 * 1e3, 'years', 31557600], [31557600 * 1e6, 'thousand years', 31557600e3], [31557600 * 1e9, 'million years', 31557600e6]]; for (const [to, name, size] of list) if (s < to) { if (name.startsWith('less')) return name; const n = Math.max(1, Math.round(s / (size ?? 1))); return n === 1 ? { seconds: 'a second', minutes: 'a minute', hours: 'an hour', days: 'a day', months: 'a month', years: 'a year', 'thousand years': 'a thousand years', 'million years': 'a million years' }[name] : `${n} ${name}`; } return 'longer than the universe is old'; }
export const pick = n => { const top = Math.floor(0x100000000 / n) * n, one = new Uint32Array(1); do globalThis.crypto.getRandomValues(one); while (one[0] >= top); return one[0] % n; };

// ---- reading a link: who really owns this address? ----
const THREE = new Set('co.in org.in net.in gov.in nic.in ac.in edu.in res.in firm.in gen.in ind.in mil.in bank.in fin.in co.uk org.uk gov.uk ac.uk com.au net.au org.au gov.au co.jp ne.jp or.jp go.jp ac.jp co.nz co.za com.br com.sg com.my com.pk gov.pk com.bd gov.bd com.np gov.np com.lk gov.lk com.cn com.hk com.tw co.kr go.kr co.id go.id com.ph com.vn com.tr com.mx com.ar com.sa com.eg co.ke co.tz com.ng co.th go.th com.ae gov.ae'.split(' '));
const SHORT = new Set('bit.ly tinyurl.com t.co goo.gl is.gd cutt.ly rb.gy shorturl.at ow.ly t.ly tiny.cc rebrand.ly buff.ly'.split(' ')), HURRY = /(login|log-in|signin|verify|verif|kyc|secure|update|unlock|block|suspend|refund|reward|gift|prize|winner|lucky|offer|bonus|claim|support|helpdesk|customer|care)/, NAMES = 'google facebook whatsapp instagram youtube amazon flipkart myntra meesho paytm phonepe bhim npci sbi onlinesbi hdfcbank hdfc icicibank icici axisbank kotak irctc uidai aadhaar incometax epfo microsoft outlook office apple icloud netflix paypal telegram linkedin airtel jio'.split(' ');
const like = t => t.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/[1|]/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
export function readLink(raw) {
  const text = raw.trim(), out = []; const add = (is, t) => out.push([is, t]); if (!text) return null;
  if (/^upi:/i.test(text)) { const q = new URLSearchParams(text.split('?')[1] ?? ''); return { kind: 'pay', owner: q.get('pa') ?? '', parts: [['upi:', 'order'], [q.get('pa') ?? '?', 'owner']], notes: [['bad', `This is an order to pay${q.get('am') ? ` ₹${q.get('am')}` : ''} to "${q.get('pn') ?? q.get('pa') ?? 'somebody'}". Your PIN sends money away. Nobody ever receives money by scanning or by typing a PIN.`]] }; }
  if (/^(javascript|data|file|intent|tel|sms):/i.test(text)) return { kind: 'odd', owner: '', parts: [[text.split(':')[0] + ':', 'order'], [text.slice(text.indexOf(':') + 1, 60), 'way']], notes: [['bad', /^(tel|sms)/i.test(text) ? 'This does not open a page. It starts a call or a message to the number behind it.' : 'This does not open a page. It starts something on your device. Do not open it.']] };
  let url; try { url = new URL(/^[a-z][\w+.-]*:\/\//i.test(text) ? text : `https://${text}`); } catch { return { kind: 'none', owner: '', parts: [[text, 'way']], notes: [['warn', 'This is not a complete address. Copy the whole link: press it long on a phone, or use the right mouse button.']] }; }
  const host = url.hostname, number = /^[\d.]+$/.test(host) || host.startsWith('['), bits = host.split('.'), size = number ? bits.length : THREE.has(bits.slice(-2).join('.')) ? 3 : 2, owner = bits.slice(-size).join('.'), before = bits.slice(0, -size).join('.'), label = bits.at(-size) ?? '', shown = text.replace(/^[a-z]+:\/\//i, '');
  const parts = [[`${url.protocol}//`, 'order']]; if (url.username) parts.push([`${shown.split('@')[0]}@`, 'trick']); if (before) parts.push([`${before}.`, 'before']); parts.push([owner, 'owner']); if (url.port) parts.push([`:${url.port}`, 'way']); const way = url.pathname + url.search + url.hash; if (way !== '/') parts.push([way.length > 70 ? `${way.slice(0, 70)}...` : way, 'way']);
  if (url.protocol === 'http:') add(/^http:/i.test(text) ? 'bad' : 'warn', 'http without s: everybody on the way can read and change this page.'); if (url.username) add('bad', `Everything before the @ is only decoration. The page opens at ${owner}.`); if (number) add('bad', 'A number instead of a name. Shops, banks and offices have names.');
  if (bits.some(b => b.startsWith('xn--'))) add('bad', `This name contains signs from another alphabet that can look like normal letters. Its real spelling is ${host}.`); const names = NAMES.filter(n => host.replace(/-/g, '').includes(n) || like(host).includes(n)), name = names.sort((a, b) => b.length - a.length)[0];
  if (name && label !== name) { if (like(label) === name) add('bad', `"${label}" only looks like "${name}". Compare every letter.`); else if (like(label).includes(name)) add('warn', `The owner's name is "${label}", not "${name}". Anybody can register such a name. Look up the right address in the app or on your card.`); else if (before && like(before).includes(name)) add('bad', `"${name}" stands only in the front part, and that part means nothing. The owner is ${owner}.`); }
  if (/\.(com|org|net|gov|bank|co|in|example)$/.test(before) && !out.some(([, t]) => t.includes('front part'))) add('bad', `"${before}" looks like an address of its own, but it stands only in the front part. That part means nothing. The owner is ${owner}.`);
  if (SHORT.has(owner)) add('warn', 'A short link hides where it really goes. Ask the sender for the full address.'); if (HURRY.test(host)) add('warn', `Words like "${HURRY.exec(host)[0]}" in the name are often there to make you hurry.`); if (/\.(apk|exe|scr|msi|bat|cmd|js|vbs|zip|rar|iso|dmg)$/i.test(url.pathname)) add('bad', `It loads a file ending with ${/\.\w+$/.exec(url.pathname)[0]}. Such a file can take over a device.`);
  if (bits.length - size >= 3) add('warn', 'So many dots are unusual. Only the last part before the first slash counts.'); if ((label.match(/-/g) ?? []).length >= 2) add('warn', 'Several hyphens in the name are common in fake addresses.'); if (url.port) add('warn', `It uses the unusual door ${url.port}.`); if (text.length > 120) add('warn', 'Very long links hide things at the end or in the middle.');
  if (/\.(gov|nic)\.in$/.test(host)) add('good', 'Addresses ending with .gov.in or .nic.in are only given to government offices in India.'); if (/\.bank\.in$/.test(host)) add('good', 'Addresses ending with .bank.in are only given to banks in India.'); if (!out.some(([is]) => is !== 'good')) add('good', `Nothing strange in the address itself. It belongs to ${owner}. Is that the name you expected? If you are not sure, look it up yourself.`);
  return { kind: 'web', owner, parts, notes: out };
}
