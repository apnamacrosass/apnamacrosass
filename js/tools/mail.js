// Mail: an email composer with templates, contacts and drafts kept in this browser.
// This site has no mail server: it cannot read an inbox or send email by itself. It hands the
// finished email to Outlook on the web, Gmail, your email app (mailto) or an .eml draft file
// that Outlook desktop opens ready to send.
import { saveBlob, downloadNote } from '../dl.js';
import { fromAddress, blanks, esc } from './office.js';

const KEY = 'apnama-mail';
const $ = id => document.getElementById(id);
const HTML = `<div class="mailgrid">
    <form class="card office" id="mlForm" novalidate>
      <label>Start from a template<select id="mlTpl"><option value="">Choose a template…</option><option value="job">Job application</option><option value="intern">Internship request</option><option value="meet">Meeting request</option><option value="follow">Follow-up</option><option value="thanks">Thank you</option><option value="leave">Leave request</option></select></label>
      <p class="row"><a class="btn" href="templates.html#mail">📋 All email templates</a><button type="button" id="mlFill">✍ Fill in the blanks</button></p>
      <div class="card opanel" id="mlPanel" hidden></div>
      <label>To<input id="mlTo" type="text" inputmode="email" autocomplete="email" placeholder="name@example.com, second@example.com"></label>
      <details><summary>Cc and Bcc</summary><div class="fgrid" style="margin-top:8px"><label>Cc<input id="mlCc" type="text" inputmode="email"></label><label>Bcc<input id="mlBcc" type="text" inputmode="email"></label></div></details>
      <label>Subject<input id="mlSub" maxlength="200"></label>
      <label>Message<textarea id="mlBody" rows="12" maxlength="20000"></textarea></label>
      <p class="ostat" id="mlInfo"></p>
      <div class="row">
        <a class="btn pri" id="mlOutlook" href="#" target="_blank" rel="noopener noreferrer">Send with Outlook (web)</a>
        <a class="btn" id="mlGmail" href="#" target="_blank" rel="noopener noreferrer">Send with Gmail</a>
        <a class="btn" id="mlApp" href="#">My email app</a>
        <button type="button" id="mlEml">Outlook desktop file (.eml)</button>
      </div>
      <div class="row"><button type="button" id="mlSave">Save draft</button><button type="button" id="mlCopy">Copy</button><button type="button" id="mlClear">Clear</button></div>
      <p class="sr-live" id="mlMsg" aria-live="polite"></p>
    </form>
    <aside class="card office">
      <h3>Drafts</h3><ul class="mlist" id="mlDrafts"></ul>
      <h3 style="margin-top:14px">Contacts</h3>
      <form id="mlCForm" class="row"><input id="mlCName" placeholder="Name" maxlength="60" aria-label="Contact name"><input id="mlCEmail" placeholder="Email" maxlength="120" aria-label="Contact email"><button type="submit">Add</button></form>
      <ul class="mlist" id="mlContacts"></ul>
      <p class="ostat">Tap a contact to add it to To.</p>
      <h3 style="margin-top:14px">Signature</h3><textarea id="mlSig" rows="4" maxlength="600" aria-label="Signature" placeholder="Your name&#10;Your role&#10;Phone"></textarea><div class="row"><button type="button" id="mlSigSave">Save signature</button><button type="button" id="mlSigAdd">Add to the message</button></div>
    </aside>
  </div>`;
const EMAIL = /^[^\s@<>(),;:"[\]]+@[^\s@<>(),;:"[\]]+\.[^\s@<>(),;:"[\]]{2,}$/;
const oneLine = s => String(s || '').replace(/[\r\n]+/g, ' ').trim();

const TEMPLATES = {
  job: ['Application for the [role] position', 'Dear Hiring Manager,\n\nI am writing to apply for the [role] position at [company]. I am a [your course or current role] with experience in [two key skills], and I recently built [one project, with a result].\n\nI would welcome the chance to discuss how I can contribute to your team. My resume is attached.\n\nThank you for your time.\n\nKind regards,\n[Your name]\n[Phone] · [LinkedIn profile]'],
  intern: ['Internship enquiry: [field] student', 'Dear [Name],\n\nI am a [year] student of [subject] at [college]. I admire [company]\'s work on [specific thing], and I would like to ask whether you have internship openings for [months].\n\nI can help with [skill 1] and [skill 2]. One project I am proud of: [project, with a link].\n\nThank you for considering my request.\n\nBest regards,\n[Your name]'],
  meet: ['Request for a short meeting on [topic]', 'Hello [Name],\n\nCould we meet for 20 minutes this week to discuss [topic]? I am free on [day/time options].\n\nAgenda:\n1. [Point one]\n2. [Point two]\n\nThank you,\n[Your name]'],
  follow: ['Following up: [topic]', 'Hello [Name],\n\nI wanted to follow up on my email of [date] about [topic]. Please let me know if you need anything else from me.\n\nThank you,\n[Your name]'],
  thanks: ['Thank you', 'Dear [Name],\n\nThank you for [what they did]. It helped me [specific result], and I really appreciate your time.\n\nWith thanks,\n[Your name]'],
  leave: ['Leave request: [dates]', 'Dear [Name],\n\nI would like to request leave from [start date] to [end date] because [short reason]. I will [handover plan] before I go.\n\nThank you,\n[Your name]'],
};

function read() { try { return Object.assign({ contacts: [], drafts: [] }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return { contacts: [], drafts: [] }; } }
function write(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* full */ } }

export function initMail() {
  const mount = $('mailApp'); if (!mount) return; mount.innerHTML = HTML; const form = $('mlForm');
  const msg = $('mlMsg'), f = id => $(id).value;
  const list = s => oneLine(s).split(/[,;]+/).map(x => x.trim()).filter(Boolean);
  function check() {
    const bad = [...list(f('mlTo')), ...list(f('mlCc')), ...list(f('mlBcc'))].filter(x => !EMAIL.test(x));
    return bad.length ? `Check these addresses: ${bad.join(', ')}` : !list(f('mlTo')).length ? 'Add at least one address in To.' : '';
  }
  const parts = () => ({ to: list(f('mlTo')).join(','), cc: list(f('mlCc')).join(','), bcc: list(f('mlBcc')).join(','), su: oneLine(f('mlSub')), body: f('mlBody') });
  const NOW = 'apnama-mail-now'; let keep = false;
  function links() {
    if (keep) try { const n = { to: f('mlTo'), cc: f('mlCc'), bcc: f('mlBcc'), su: f('mlSub'), body: f('mlBody') }; if (Object.values(n).some(Boolean)) localStorage.setItem(NOW, JSON.stringify(n)); else localStorage.removeItem(NOW); } catch { /* storage full or off */ }
    const p = parts(), q = (k, v) => (v ? `&${k}=${encodeURIComponent(v)}` : '');
    $('mlOutlook').href = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(p.to)}${q('cc', p.cc)}${q('bcc', p.bcc)}${q('subject', p.su)}${q('body', p.body)}`;
    $('mlGmail').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(p.to)}${q('cc', p.cc)}${q('bcc', p.bcc)}${q('su', p.su)}${q('body', p.body)}`;
    $('mlApp').href = `mailto:${p.to.split(',').map(encodeURIComponent).join(',')}?${[p.cc && 'cc=' + encodeURIComponent(p.cc), p.bcc && 'bcc=' + encodeURIComponent(p.bcc), 'subject=' + encodeURIComponent(p.su), 'body=' + encodeURIComponent(p.body)].filter(Boolean).join('&')}`;
    const long = Math.max($('mlOutlook').href.length, $('mlGmail').href.length) > 7500, app = $('mlApp').href.length > 1900;
    const words = p.body.trim() ? p.body.trim().split(/\s+/).length : 0;
    $('mlInfo').textContent = `${words} words${/\[[^\]]+\]/.test(p.body + p.su) ? ' · fill in the [brackets] before sending' : ''}${long ? ' · this email is long: use the Outlook file or Copy, because a web link cannot carry it all' : app ? ' · long for some email apps: check that all the text arrived' : ''}`;
  }
  form.addEventListener('input', links);
  // Validate before handing off; the links themselves still work if someone opens them directly.
  ['mlOutlook', 'mlGmail', 'mlApp'].forEach(id => $(id).addEventListener('click', e => {
    const err = check(); if (err) { e.preventDefault(); msg.textContent = err; return; }
    msg.textContent = id === 'mlApp' ? 'Your email app should open with this email. It is sent only when you press send there.' : `Opened in a new tab. Sign in there and press Send. This site never sees your account.`;
  }));
  $('mlEml').addEventListener('click', () => {
    const err = check(); if (err) { msg.textContent = err; return; }
    const p = parts(), enc = s => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${btoa(unescape(encodeURIComponent(s)))}?=`;
    const eml = ['X-Unsent: 1', `To: ${p.to}`, p.cc && `Cc: ${p.cc}`, p.bcc && `Bcc: ${p.bcc}`, `Subject: ${enc(p.su)}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit'].filter(Boolean).join('\r\n') + '\r\n\r\n' + p.body.replace(/\r?\n/g, '\r\n');
    const name = (p.su.replace(/[^\w\- ]+/g, '').trim() || 'email').slice(0, 50) + '.eml';
    downloadNote(msg, saveBlob(new Blob([eml], { type: 'message/rfc822' }), name), name);
  });
  $('mlCopy').addEventListener('click', async () => {
    const p = parts();
    try { await navigator.clipboard.writeText(`To: ${p.to}${p.cc ? '\nCc: ' + p.cc : ''}\nSubject: ${p.su}\n\n${p.body}`); msg.textContent = 'Copied.'; } catch { msg.textContent = 'Copying was blocked by the browser. Select the text and copy it.'; }
  });
  $('mlTpl').addEventListener('change', e => {
    const t = TEMPLATES[e.target.value]; e.target.value = ''; if (!t) return;
    if (f('mlBody').trim() && !confirm('Replace the subject and message with this template?')) return;
    $('mlSub').value = t[0]; $('mlBody').value = t[1]; links(); $('mlBody').focus();
  });
  $('mlClear').addEventListener('click', () => { form.reset(); links(); msg.textContent = ''; });

  // The [blanks] of a template, filled in one form.
  function fill() { const l = blanks(f('mlSub') + '\n' + f('mlBody')).slice(0, 40), box = $('mlPanel'); if (!l.length) { box.hidden = true; msg.textContent = 'There are no [blanks] in this email.'; return; } box.hidden = false; box.innerHTML = `<h3>Fill in the blanks</h3><div class="fillg">${l.map((b, i) => `<label>${esc(b.slice(1, -1))}<input data-b="${i}" autocomplete="off"></label>`).join('')}</div><div class="row"><button type="button" class="pri" id="mlFillGo">Put into the email</button><button type="button" id="mlFillNo">Close</button></div>`; $('mlFillNo').onclick = () => { box.hidden = true; }; $('mlFillGo').onclick = () => { box.querySelectorAll('[data-b]').forEach(i => { const v = i.value.trim(); if (v) for (const id of ['mlSub', 'mlBody']) $(id).value = $(id).value.split(l[+i.dataset.b]).join(v); }); box.hidden = true; links(); msg.textContent = 'Done. Read the email once before you send it.'; }; }
  $('mlFill').addEventListener('click', fill);
  $('mlSig').value = read().sig || ''; $('mlSigSave').addEventListener('click', () => { const d = read(); d.sig = f('mlSig').slice(0, 600); write(d); msg.textContent = 'Signature saved in this browser.'; }); $('mlSigAdd').addEventListener('click', () => { const s = f('mlSig').trim(); if (s && !f('mlBody').includes(s)) { $('mlBody').value = f('mlBody').trimEnd() + '\n\n' + s; links(); } });
  // Other parts of the page (the calendar) hand an email over with this event.
  addEventListener('apnama-mail', e => { if (f('mlBody').trim() && !confirm('Replace the email you are writing?')) return; $('mlSub').value = e.detail.subject; $('mlBody').value = e.detail.body; links(); document.getElementById('mail')?.scrollIntoView({ behavior: 'smooth' }); });

  // Drafts
  function renderDrafts() {
    const d = read();
    $('mlDrafts').innerHTML = d.drafts.length ? d.drafts.map((x, i) => `<li><button type="button" data-open="${i}"><b>${esc(x.su || '(no subject)')}</b><small>${esc(x.to || 'no recipient')} · ${esc(x.at)}</small></button><button type="button" class="del" data-del="${i}" aria-label="Delete draft ${esc(x.su)}">✕</button></li>`).join('') : '<li class="empty">No drafts yet.</li>';
    $('mlContacts').innerHTML = d.contacts.length ? d.contacts.map((c, i) => `<li><button type="button" data-add="${i}" title="Add to To"><b>${esc(c.n)}</b><small>${esc(c.e)}</small></button><button type="button" class="del" data-cdel="${i}" aria-label="Delete contact ${esc(c.n)}">✕</button></li>`).join('') : '<li class="empty">No contacts yet.</li>';
  }
  $('mlSave').addEventListener('click', () => {
    const d = read(), p = parts();
    d.drafts.unshift({ ...p, to: f('mlTo'), cc: f('mlCc'), bcc: f('mlBcc'), at: new Date().toLocaleString() }); d.drafts = d.drafts.slice(0, 30); write(d); renderDrafts();
    msg.textContent = 'Draft saved in this browser.';
  });
  $('mlDrafts').addEventListener('click', e => {
    const d = read(), o = e.target.closest('[data-open]'), x = e.target.closest('[data-del]');
    if (o) { const v = d.drafts[+o.dataset.open]; $('mlTo').value = v.to; $('mlCc').value = v.cc; $('mlBcc').value = v.bcc; $('mlSub').value = v.su; $('mlBody').value = v.body; links(); msg.textContent = 'Draft opened.'; }
    if (x) { d.drafts.splice(+x.dataset.del, 1); write(d); renderDrafts(); }
  });
  $('mlCForm').addEventListener('submit', e => {
    e.preventDefault(); const n = oneLine($('mlCName').value).slice(0, 60), em = oneLine($('mlCEmail').value).slice(0, 120);
    if (!EMAIL.test(em)) { msg.textContent = 'That contact email does not look right.'; return; }
    const d = read(); d.contacts.push({ n: n || em, e: em }); d.contacts.sort((a, b) => a.n.localeCompare(b.n)); d.contacts = d.contacts.slice(0, 300); write(d); e.target.reset(); renderDrafts();
  });
  $('mlContacts').addEventListener('click', e => {
    const d = read(), a = e.target.closest('[data-add]'), x = e.target.closest('[data-cdel]');
    if (a) { const em = d.contacts[+a.dataset.add].e, cur = list(f('mlTo')); if (!cur.includes(em)) $('mlTo').value = [...cur, em].join(', '); links(); }
    if (x) { d.contacts.splice(+x.dataset.cdel, 1); write(d); renderDrafts(); }
  });
  // The email being written is kept as you type, so a reload does not lose it.
  try { const n = JSON.parse(localStorage.getItem(NOW) || 'null'); if (n && !f('mlSub') && !f('mlBody')) { $('mlTo').value = n.to || ''; $('mlCc').value = n.cc || ''; $('mlBcc').value = n.bcc || ''; $('mlSub').value = n.su || ''; $('mlBody').value = n.body || ''; } } catch { /* nothing kept */ }
  keep = true; renderDrafts(); links();
  fromAddress('mail', t => { $('mlSub').value = t.subject; $('mlBody').value = t.body; links(); msg.textContent = `Template “${t.name}” is ready.`; if (blanks(t.subject + t.body).length) fill(); }, null, t => { msg.textContent = t; });
}
