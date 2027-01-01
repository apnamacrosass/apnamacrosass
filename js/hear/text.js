// Finds what there is to read on a page, in the order of the page: headings, paragraphs, points of a list.
// Buttons, fields, program code and hidden parts are left out. tools/say/texts.mjs uses the same function, so the recordings fit.
import { split } from '../spoken.js';

const NOT = 'script,style,noscript,template,svg,canvas,video,audio,iframe,object,img,picture,select,textarea,input,button,nav,pre,math,rt,rp,[role=grid],[lang=hi-Latn],[aria-hidden=true],[contenteditable],[role=tablist],[role=toolbar],[data-quiet],.fbfab,.hearbar';
const SIGNS = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200d\ufe0f\u20e3▸▾▲▼◀●○■□◆◇★☆✓✔✕✖⋮→←↑↓]+/gu;
const plain = t => t.replace(SIGNS, ' ').replace(/\s+/g, ' ').replace(/ [·|] /g, ', ').replace(/ ([.,;:!?])/g, '$1').trim();
const seen = e => e.checkVisibility ? e.checkVisibility({ visibilityProperty: true }) : e.getClientRects().length > 0;
const words = n => { let s = ''; for (const c of n.childNodes) s += c.nodeType === 3 ? c.data : c.nodeType !== 1 || c.matches(NOT) || !seen(c) ? ' ' : words(c); return s; };

const CREDIT = /^((photos?|pictures?|image|video|sources?|licen[cs]e):|wikimedia commons)/i, WORD = /\p{L}{3}|[\u0900-\u097f\u3040-\u30ff\u4e00-\u9fff]{2}/u;      // the names of photographers stand on the page, nobody wants to hear seventy of them
const tongue = t => /[\u3040-\u30ff\u4e00-\u9fff]/.test(t) ? 'ja' : /[\u0900-\u097f]/.test(t) ? 'hi' : 'en';

// [{ el, text }]: every piece of text with the element that is marked while it is read. A number that stands alone is read with the word after it: "12", "subjects".

export function pieces(root = document.querySelector('main') ?? document.body) {
  const out = []; let lead = null;
  (function walk(e) {
    let run = ''; const flush = () => {
      const t = plain(run), before = lead; run = ''; if (!t) return; lead = null; if (!WORD.test(t)) { if (/^[\d.,+%₹$€ ]{1,9}$/.test(t)) lead = { t, at: e.parentElement }; return; } if (CREDIT.test(t)) return;
      const all = before?.at === e.parentElement ? `${before.t} ${t}` : t; out.push({ el: e, text: /[.!?।:;…]["')\]]*$/.test(all) ? all : `${all}.` });
    };
    for (const n of e.childNodes) {
      if (n.nodeType === 3) { run += n.data; continue; } if (n.nodeType !== 1) continue; if (n.tagName === 'BR') { run += ' '; continue; } if (n.matches(NOT) || !seen(n)) continue;
      if (n.matches('.en-rows > div')) { flush(); const t = [...n.children].map(c => plain(words(c))).filter(Boolean).join(': '); if (t) out.push({ el: n, text: /[.!?।:;…]["')\]]*$/.test(t) ? t : `${t}.` }); continue; }      // a name and its value: "Country: India."
      if (/^(inline|contents)$/.test(getComputedStyle(n).display) && !n.querySelector('p,h1,h2,h3,h4,li,div')) run += words(n); else { flush(); walk(n); }
    }
    flush();
  })(root);
  return out;
}
// the same as single sentences: { el, text, lang, piece }
export const sentences = root => pieces(root).flatMap((p, piece) => split(p.text).map(text => ({ el: p.el, text, lang: tongue(text), piece })));
