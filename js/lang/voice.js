// The listen buttons. They play a piece of the lesson's own sound track, so they speak on every phone and computer.
import { el, tell } from '../kit.js';
import { icon } from './icons.js';

export const NAME = { en: 'English', hi: 'Hindi', ja: 'Japanese' };
let audio = null, on = null, first = () => {};
export const beforeListen = fn => { first = fn; };                                           // the film pauses when somebody presses a listen button

function finish(ok) { if (!on) return; const { btn, timer, done } = on; on = null; clearInterval(timer); audio.pause(); btn?.classList.remove('on'); done(ok); }
export const quiet = () => finish(false);
// Plays { src, from, to }. The same button again stops it. Resolves true when the piece was heard to its end.
export function listen(piece, btn) {
  const again = btn && on?.btn === btn; finish(false); if (again || !piece) return Promise.resolve(false);
  first(); audio ??= Object.assign(new Audio(), { preload: 'auto' }); btn?.classList.add('on');
  return new Promise(done => {
    const mine = on = { btn, done, timer: 0 }, from = Math.max(0, piece.from - 0.03), end = piece.to + 0.08;
    if (audio.dataset.src !== piece.src) { audio.src = piece.src; audio.dataset.src = piece.src; }
    audio.currentTime = from;                                                                // before the file is known this is the place where it will begin
    mine.timer = setInterval(() => { if (on !== mine) return; const t = audio.currentTime; if (t >= end || audio.ended) finish(true); else if (t < from - 0.4 && audio.readyState > 1) audio.currentTime = from; }, 25);
    audio.play().catch(e => { if (on !== mine || e.name === 'AbortError') return; finish(false); if (e.name !== 'NotAllowedError') { delete audio.dataset.src; warn(); } });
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
