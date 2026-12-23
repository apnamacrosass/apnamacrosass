// "Someone copied it?": what the owner of a post can do when it turns up in another app. Nothing is sent from here. HumindHub cannot delete a post in another app;
// the owner can ask for it with that app's own form, so this gives the owner the text with the link and the date of the original, and the way to the form.
import { el, B } from './feed-safe.js';
export const FORMS = [['Instagram, Threads', 'https://help.instagram.com/contact/552695131608132/'], ['Facebook', 'https://www.facebook.com/help/intellectual_property'], ['YouTube', 'https://support.google.com/youtube/answer/2807622'], ['TikTok', 'https://www.tiktok.com/legal/report/Copyright'], ['X (Twitter)', 'https://help.x.com/en/rules-and-policies/copyright-policy']];
export const letter = (p, url) => `I made this ${{ photo: 'photo', video: 'video', song: 'song' }[p.kind] ?? 'post'} and I own it. I did not allow anyone to copy it. Please remove the copy.

My original: ${url}
Posted on HumindHub by ${p.by.handle ? '@' + p.by.handle : p.by.name} on ${new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.

The copy: [paste the link of the copy here]

I believe in good faith that this use is not allowed by me, by someone who acts for me, or by law. What I write here is true, and I am the owner.

[your full name, email and country]`;
export function copied(p, url, say) {
  const t = el('textarea', { value: letter(p, url), rows: 11, ariaLabel: 'Text for the form' }), copy = async () => { try { await navigator.clipboard.writeText(t.value); say('Text copied.'); } catch { t.focus(); t.select(); say('Press and hold the text to copy it.'); } };
  const d = el('dialog', { className: 'fdshare card fdsheet', ariaLabel: 'Someone copied it?' }, el('h2', { textContent: '🛡 Someone copied it?', tabIndex: -1, autofocus: true }), el('p', { className: 'fdwait', textContent: 'HumindHub cannot delete a post in another app. You, the owner, can ask that app to do it.' }), el('ol', { className: 'fdsteps' },
    el('li', {}, el('b', { textContent: 'Keep proof first. ' }), 'Take a screenshot of the copy with the account name and the date, and copy its link. It can disappear later.'),
    el('li', {}, el('b', { textContent: 'Copy this text. ' }), 'Fill in the link of the copy and your name.', t, B('📋 Copy the text', copy, 'pri')),
    el('li', {}, el('b', { textContent: 'Open the official page of that app ' }), 'and send it there.', el('div', { className: 'row' }, ...FORMS.map(([textContent, href]) => el('a', { className: 'btn', href, target: '_blank', rel: 'noopener noreferrer', textContent }))))),
    el('p', { className: 'fdwait', textContent: 'Write only what is true. The app may show your name and email to the person you report. This is general help, not legal advice.' }), el('p', {}, el('a', { href: 'policy.html#copying', textContent: 'Read the copying policy' })), B('Close', () => d.close()));
  d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => d.remove(); document.body.append(d); d.showModal();
}
