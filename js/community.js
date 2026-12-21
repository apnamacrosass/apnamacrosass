// Community page: builds an email (mailto) to the team and lists open problems.
// Nothing is posted publicly by this site; there is no community server yet.
import { PROBLEMS } from './data/studio.js';

const TO = 'supporthumindhub@gmail.com';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

$('comProbs').innerHTML = PROBLEMS.map(p => `<article class="tcard gcard lift" data-tilt>
  <span class="ico" aria-hidden="true">${p.icon}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
  <a class="btn" href="create.html?problem=${encodeURIComponent(p.id)}#projects">Start a project on this</a></article>`).join('');

const form = $('comForm');
function build() {
  const type = form.querySelector('input[name=ct]:checked').value;
  const title = $('cTitle').value.trim(), name = $('cName').value.trim(), body = $('cBody').value.trim(), link = $('cLink').value.trim();
  const subject = `[ApNamaCroSasS community] ${type}: ${title}`;
  let text = `${body}\n\n---\nType: ${type}\n`;
  if (link) text += `Link: ${link}\n`;
  if (name) text += `Name: ${name}\n`;
  text += `Permission to feature publicly: ${$('cOk').checked ? 'yes' : 'no'}\n`;
  return { subject, text, ok: title && body.length >= 10 };
}
const msg = t => { $('cMsg').textContent = t; };
form.addEventListener('submit', e => {
  e.preventDefault();
  const b = build();
  if (!b.ok) { msg('Please add a title and at least a sentence of details.'); return; }
  location.href = `mailto:${TO}?subject=${encodeURIComponent(b.subject)}&body=${encodeURIComponent(b.text)}`;
  msg(`Your email app should open with this addressed to ${TO}. It is sent only when you press send there.`);
});
$('cCopy').addEventListener('click', async () => {
  const b = build();
  try { await navigator.clipboard.writeText(`To: ${TO}\nSubject: ${b.subject}\n\n${b.text}`); msg(`Copied. Paste it into an email to ${TO}.`); }
  catch { msg('Your browser blocked copying. Select the text and copy it yourself.'); }
});
