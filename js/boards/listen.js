// The button that reads a card aloud, with the voice of the whole site. text() gives the words, all of them come from voice.js.
// The list of recordings is only fetched when somebody presses the button.
import { el } from '../kit.js';
import { say, book } from '../say.js';
export const listen = text => el('div.bl-sayrow', {}, el('button.bl-say', { type: 'button', onclick: e => { book('boards'); say(text(), e.currentTarget); } }, 'Listen'));
