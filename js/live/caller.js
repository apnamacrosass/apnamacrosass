// The voice of the two games: short calls, recorded in the part "games" (tools/say). One at a time; a new one waits for nothing and is left out while another is heard.
import { speak, book, voice, hush } from '../say.js';
import { CALLS } from '../spoken.js';

book('games');
export const call = (id, now = false) => { if (CALLS[id] && (now || !voice())) speak(CALLS[id]); };
export const talks = () => !!voice(), quiet = hush;
// Everything a game plays goes through this: louder, and still without a crackle when several sounds come together.
export function loud(ac, times = 1.5) { const g = ac.createGain(), c = ac.createDynamicsCompressor(); g.gain.value = times; g.connect(c).connect(ac.destination); return g; }
