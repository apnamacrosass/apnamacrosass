// The check of an offer: what is good, what is a reason to stop. It only sorts the ticks, it cannot see if a paper is real.
import { $, el } from '../kit.js';
import { link } from './parts.js';

const GOOD = [['agent', 'The agent and the licence number stand on the list of active agents. Or I have no agent and talk with the employer.'], ['paper', 'I have a contract that names the work and the pay, signed by the employer.'], ['visa', 'The visa in the offer is a work visa.']];
const BAD = [['licence', 'The agent has no licence number, or it is not on the list.', 'Without a licence nobody in India may send people to work abroad.'], ['fee', 'They ask for more than Rs 30,000 plus 18% tax as service charge.', 'The rule allows at most Rs 30,000 plus 18% tax.'], ['receipt', 'They want money and give no receipt.', 'The receipt is part of the rule.'],
  ['tourist', 'I should travel on a tourist or visit visa.', 'A tourist visa is only for tourism. To look for work with it can break the law of the country.'], ['hurry', 'They say: pay today, or the job is gone.', 'Pressure is a common trick. Take the time to check.'], ['promise', 'They promise the visa for sure.', 'Only the office of the country decides about the visa.']];

export function startMoney() {
  const form = $('#offer'), out = $('#verdict'), tick = ([name, text]) => el('label.tick', null, el('input', { type: 'checkbox', name }), el('span', null, text));
  $('#signs').append(el('h4', null, 'Good signs'), ...GOOD.map(tick), el('h4', null, 'Warning signs'), ...BAD.map(tick));
  function judge() {
    const on = name => form[name].checked, bad = BAD.filter(b => on(b[0])), miss = GOOD.filter(g => !on(g[0]));
    out.className = `mo-verdict ${bad.length ? 'stop' : miss.length === GOOD.length ? '' : miss.length ? 'wait' : 'fine'}`;
    if (bad.length) out.replaceChildren(el('h4', null, 'Stop. Do not pay and do not sign.'), el('ul.pl', null, ...bad.map(b => el('li', null, b[2]))), el('p', null, 'Call the helpline of the ministry: ', el('a', { href: 'tel:1800113090' }, '1800 11 3090'), '. ', link('https://www.mea.gov.in/complaints-against-recruiting-agents', 'How to complain')));
    else if (miss.length < GOOD.length && miss.length) out.replaceChildren(el('h4', null, 'Not ready yet. This is still missing:'), el('ul.pl', null, ...miss.map(g => el('li', null, g[1]))));
    else if (!miss.length) out.replaceChildren(el('h4', null, 'The first checks are fine.'), el('p', null, 'Now read the way again on the official page of the country, and keep copies of everything. This check cannot see if a paper is real.'));
    else out.replaceChildren(el('p', null, 'Nothing is ticked yet.'));
  }
  form.addEventListener('change', judge); form.addEventListener('submit', e => e.preventDefault()); judge();
}
