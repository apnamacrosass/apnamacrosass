// The listen buttons. They play a piece of the lesson's own sound track, so they speak on every phone and computer.
import { el, tell } from '../kit.js';
import { recording, play, quiet as still, touch } from '../clip.js';
import { icon } from './icons.js';

export const NAME = { en: 'English', hi: 'Hindi', ja: 'Japanese' };
let on = null, first = () => {};
export const beforeListen = fn => { first = fn; };                                           // the film pauses when somebody presses a listen button

function finish(ok) { if (!on) return; const { btn, done } = on; on = null; still(); btn?.classList.remove('on'); done(ok); }
export const quiet = () => finish(false);
// Plays { src, from, to }. The same button again stops it. Resolves true when the piece was heard to its end.
export function listen(piece, btn) {
  const again = btn && on?.btn === btn; finish(false); if (again || !piece) return Promise.resolve(false);
  first(); touch(); btn?.classList.add('on');
  return new Promise(done => {
    const mine = on = { btn, done };
    recording(piece).then(sound => on === mine ? play(sound) : 'stop', () => 'lost').then(how => { if (on !== mine) return; finish(how === 'end'); if (how === 'lost') warn(); });
  });
}
let box = null, gone = 0;
export function warn(text = 'The sound could not be loaded. Check your connection and try again.') {
  box ??= document.body.appendChild(el('div.lg-toast')); clearTimeout(gone); gone = setTimeout(() => { box.hidden = true; }, 7000); box.hidden = false; box.textContent = text; tell(text);
}
export function listenButton(piece, label, { name = label, small } = {}) {
  const b = el(`button.lg-hear${small ? '.small' : ''}`, { type: 'button', 'aria-label': name, onclick: () => listen(piece(), b) }, icon('sound'), small ? null : el('span', null, label));
  return b;
}
