// Reading aloud with the voices of the device, and a clear message when one is missing.
import { el, tell } from '../kit.js';
import { speak, hush, hasVoice, canSay } from '../say.js';
import { lang } from './data.js';
import { icon } from './icons.js';

export const LEARN = lang, MEANING = lang === 'en' ? 'hi' : 'en';
export const NAME = { en: 'English', hi: 'Hindi', ja: 'Japanese' };
// Some browsers name their voices late or never. So the first text is simply tried; when nothing is heard, the device has no voice.
let mute = false; const unsure = () => canSay && !speechSynthesis.getVoices().length;
export const silent = () => (mute = unsure());             // call it when a text failed though nobody stopped it
export const can = code => canSay && !(mute && unsure()) && hasVoice(code);
export async function read(text, code, rate) {
  const talk = speak(text, { lang: code, rate }); if (!unsure()) return talk;
  return Promise.race([talk, new Promise(r => setTimeout(r, 3000)).then(() => speechSynthesis.speaking && talk)]);
}
let on = null, box = null, gone = 0, first = () => {};
export const beforeListen = fn => { first = fn; };        // the playlist pauses when somebody presses a listen button

export function warn(code) {
  const text = canSay ? `This device has no ${NAME[code]} voice yet.` : 'This browser cannot read aloud.';
  box ??= document.body.appendChild(el('div.lg-toast')); clearTimeout(gone); gone = setTimeout(() => { box.hidden = true; }, 9000);
  box.hidden = false; box.replaceChildren(el('span', null, text), ' ', el('a', { href: '#voices', onclick: () => { box.hidden = true; } }, 'How to add one')); tell(text);
}
// Stops what a listen button started. The playlist is not touched.
export function quiet() { if (!on) return; hush(); on.btn?.classList.remove('on'); on = null; }
// Reads one text. The same button again stops it. Resolves true when it was read to the end.
export async function listen(text, code, btn, rate = 0.95) {
  const again = btn && on?.btn === btn; quiet(); if (again) return false;
  if (!can(code)) { warn(code); return false; }
  first(); const mine = on = { btn }; btn?.classList.add('on');
  const ok = await read(text, code, rate);
  if (on === mine) { if (!ok && silent()) { hush(); warn(code); } btn?.classList.remove('on'); on = null; }
  return ok;
}
export function listenButton(text, code, label, { rate, name = label, small } = {}) {
  const b = el(`button.lg-hear${small ? '.small' : ''}`, { type: 'button', 'aria-label': name, onclick: () => listen(text(), code, b, rate) }, icon('sound'), small ? null : el('span', null, label));
  return b;
}
