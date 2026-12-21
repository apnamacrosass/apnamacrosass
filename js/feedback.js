// Feedback and support form. There is no email server behind this site, so the form builds a
// mailto: link that opens the person's own email app, addressed to the support inbox.
// It never claims a message was sent.
(function () {
  const TO = 'supporthumindhub@gmail.com';
  const LABEL = { feedback: 'Feedback', idea: 'Idea suggestion', bug: 'Technical issue', feature: 'Feature request', support: 'Support request' };
  const $ = id => document.getElementById(id);
  const form = $('fbForm'); if (!form) return;
  const qs = new URLSearchParams(location.search);
  const from = (qs.get('from') || '').replace(/[^\w.\-/#]/g, '').slice(0, 80);
  if (from) $('fPage').value = from;
  if (LABEL[qs.get('type')]) form.querySelector(`input[value="${qs.get('type')}"]`).checked = true;

  function build() {
    const t = form.querySelector('input[name=t]:checked').value;
    const name = $('fName').value.trim(), page = $('fPage').value.trim(), msg = $('fMsg').value.trim();
    const subject = `[ApNamaCroSasS] ${LABEL[t]}${page ? ' – ' + page : ''}`;
    let body = msg + '\n\n---\n';
    if (name) body += `Name: ${name}\n`;
    if (page) body += `Page: ${page}\n`;
    if ($('fDev').checked) body += `Browser: ${navigator.userAgent}\nScreen: ${screen.width}×${screen.height}, window ${innerWidth}×${innerHeight}\nTheme: ${document.documentElement.dataset.bg || 'dark'}\n`;
    body += `Sent from: ${location.origin}${location.pathname}\n`;
    return { subject, body, msg };
  }
  const out = (t) => { $('fOut').textContent = t; };
  const mailto = ({ subject, body }) => `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const b = build();
    if (b.msg.length < 5) { out('Please write a message first.'); $('fMsg').focus(); return; }
    location.href = mailto(b);
    out(`Your email app should now open with the message to ${TO}. It is sent only when you press send there. If nothing opened, use "Copy message" or "Write in Gmail on the web".`);
  });
  $('fCopy').addEventListener('click', async () => {
    const b = build();
    const text = `To: ${TO}\nSubject: ${b.subject}\n\n${b.body}`;
    try { await navigator.clipboard.writeText(text); out(`Copied. Paste it into an email to ${TO}.`); }
    catch { out('Your browser blocked copying. Select the message text and copy it yourself.'); }
  });
  const gm = $('fGmail');
  const upd = () => { const b = build(); gm.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${TO}&su=${encodeURIComponent(b.subject)}&body=${encodeURIComponent(b.body)}`; };
  form.addEventListener('input', upd); form.addEventListener('change', upd); upd();
})();
