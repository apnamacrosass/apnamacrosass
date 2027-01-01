// Every age and special needs: what matters, what can be dangerous, who helps. Words only, no plans and no numbers to reach.
import { el } from '../../kit.js';
import { both, t } from '../words.js';
import { from } from './sources.js';
import { data, listen, who } from './state.js';
import { chips, list } from './ui.js';

const AGES = ['baby', 'child', 'teen', 'adult', 'older'];
export default async function ages(box) {
  const { ages: all } = await data('nutrition'), set = el('div.nu-sets'), out = el('div.nu-three'); let now = '', own = true;
  const mine = () => { const { age, now: state } = who(); return state === 'pregnant' ? 'pregnant' : age < 3 ? 'baby' : age < 13 ? 'child' : age < 18 ? 'teen' : age < 65 ? 'adult' : 'older'; }, some = ids => all.filter(ids).map(a => [a.id, both(a.name)]), pick = id => { now = id; own = false; paint(); };
  function paint() {
    const a = all.find(x => x.id === now); out.replaceChildren(el('h3', null, both(a.name)), el('div', null, el('h4', null, t('What matters')), list(a.good.map(both))), ...(a.care ? [el('div.nu-care', null, el('h4', null, t('Take care')), list(a.care.map(both)))] : []), el('div', null, el('h4', null, t('Who helps')), el('p', null, both(a.help))), from(a.src));
  }
  // one choice for both rows, so they share their name
  const top = () => { if (own) now = mine(); set.replaceChildren(chips('nuAge', t('Age'), some(a => AGES.includes(a.id)), now, pick), chips('nuAge', t('Special needs'), some(a => !AGES.includes(a.id)), now, pick)); };
  box.replaceChildren(set, out); listen(what => { if (!what || what === 'me') { top(); paint(); } }); top(); paint();
}
