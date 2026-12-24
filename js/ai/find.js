// The instant part of the assistant: finds the answer in the site's own words. Plain JavaScript, no AI, no network
// after the two small files are loaded. ask(question) says what to show; the page decides how.
import { FAQ } from './faq.js';
import { ASK, split, plain, one, words, known, bySound, isStop, langOf, near, latin, bones } from './words.js';
import { urgentOf, urgentAnswer, careOf } from './urgent.js';
import { sumOf, clockOf } from './sums.js';

const LANG = { en: 0, hg: 1, hi: 2 }, IT = new Set('it its that this uska iska uski iski uske iske usme isme उसका इसका उसकी इसकी उसके इसके उसमें इसमें'.split(' ').map(plain));
const SAY = {
  site: ['From our page', 'Hamare page se (English mein)', 'हमारे पेज से (अंग्रेज़ी में)'],
  maybe: ['I am not sure what you mean. These pages are the closest:', 'Main pakka nahi samjha. Sabse kareeb yeh pages hain:', 'मैं पक्का नहीं समझा। सबसे क़रीब ये पेज हैं:'],
  none: ['I did not find this on the website. Try other words, or one of the examples.', 'Yeh website par nahi mila. Doosre shabdon mein likhiye, ya koi example chuniye.', 'यह वेबसाइट पर नहीं मिला। दूसरे शब्दों में लिखिए, या कोई उदाहरण चुनिए।'],
  // the small AI stays quiet on these (careOf in urgent.js), so say where the right answer is
  health: ['For health questions please ask a doctor or a pharmacist. If it is serious, do not wait: call an ambulance.', 'Sehat ke sawal doctor ya chemist se puchhiye. Haalat gambhir ho to intezaar mat kijiye: ambulance bulaiye.', 'सेहत के सवाल डॉक्टर या केमिस्ट से पूछिए। हालत गंभीर हो तो इंतज़ार मत कीजिए: एम्बुलेंस बुलाइए।'],
  law: ['For questions about the law please ask a lawyer or look at the official website.', 'Kanoon ke sawal vakeel se puchhiye, ya sarkari website dekhiye.', 'क़ानून के सवाल वकील से पूछिए, या सरकारी वेबसाइट देखिए।'],
  money: ['This is not on the website, and the assistant gives no money advice. Please ask your bank or a registered adviser.', 'Yeh website par nahi hai, aur assistant paise ki salah nahi deta. Apne bank ya registered adviser se puchhiye.', 'यह वेबसाइट पर नहीं है, और असिस्टेंट पैसे की सलाह नहीं देता। अपने बैंक या रजिस्टर्ड सलाहकार से पूछिए।'],
  news: ['This needs fresh or checked information, which is not on the website.', 'Iske liye taaza ya jaanchi hui jaankari chahiye, jo website par nahi hai.', 'इसके लिए ताज़ा या जाँची हुई जानकारी चाहिए, जो वेबसाइट पर नहीं है।'],
  make: ['Stories, poems and jokes are for the offline AI.', 'Kahani, kavita aur joke sirf Offline AI likhta hai, aur sirf English mein.', 'कहानी, कविता और चुटकुला सिर्फ़ ऑफ़लाइन AI लिखता है, और सिर्फ़ अंग्रेज़ी में।'],
  sum: ['Worked out on your device', 'Aapke device ne hisaab kiya', 'आपके डिवाइस ने हिसाब किया'],
  clock: ['From your device’s clock', 'Aapke device ki ghadi se', 'आपके डिवाइस की घड़ी से'],
};

// "tell me a story": nothing to look up. "How do I post a story" is about HumindHub and is not meant here.
const KIND = 'stor(?:y|ies)|poems?|jokes?|riddles?|essays?|paragraphs?|speech|slogans?|captions?|rhymes?|lullaby|haiku|lyrics|fairy tale', MAKE = new RegExp(`^(?:please |can you |could you |will you |i want you to )*(?:tell|write|sing|compose|give|read)\\b.{0,45}\\b(?:${KIND})\\b|\\b(?:${KIND}|kahani|kahaniyan|kavita|chutkul[ae]|shayari|nibandh|paheli)\\b.{0,30}\\b(?:sunao|suna ?do|suna ?dijiye|sunaiye|sunaye|likho|likh ?do|likhiye|batao|bataiye|bolo)\\b|(?:कहानी|कहानियाँ|कविता|चुटकुला|चुटकुले|शायरी|निबंध|पहेली|जोक).{0,30}(?:सुनाओ|सुनाइए|सुनाइये|सुना दो|लिखो|लिखिए|लिख दो|बताओ|बताइए|बोलो)`, 'i');
const HUB = /humind|hub\b|upload|\bpost|\bdaal|\bhow\b|kaise|कैसे|पोस्ट/i, HEY = /^(?:hey+|hi+|yo|oye)?[ ,!]*(?:what'?s ?up|wh?ass?up|sup|kya haal(?: hai)?|kya chal raha(?: hai)?|aur batao|क्या हाल(?: है)?|क्या चल रहा(?: है)?)\W*$/i;

// answers: false leaves the ready answers out, for a list that is only a part of the website (library.js)
export function makeHelper(index, cc = 'IN', answers = true) {
  /* ---------- the search list: BM25 with more weight on titles ---------- */
  const post = new Map(), docs = index.map(([title, text, href, more, kind, mark = title]) => {
    const tf = new Map(), T = [...new Set(words(title))], put = (l, w) => l.forEach(x => tf.set(x, (tf.get(x) ?? 0) + w)); put(words(title), 3); put(words(more), 1.5); put(words(text), 1);
    let len = 0; tf.forEach(v => { len += v; }); return { title, text, href, kind, mark, tf, T, len };
  });
  docs.forEach((d, i) => d.tf.forEach((v, w) => { if (!post.has(w)) post.set(w, []); post.get(w).push(i); }));
  const avg = docs.reduce((a, d) => a + d.len, 0) / docs.length, idf = w => Math.log(1 + (docs.length - (post.get(w)?.length ?? 0) + .5) / ((post.get(w)?.length ?? 0) + .5));

  /* ---------- ready answers ---------- */
  const faqs = FAQ.flatMap(([id, q], n) => q.split('|').map(v => ({ n, id, t: new Set(split(v).filter(w => !isStop(w)).map(one)) }))).filter(f => f.t.size);
  const fdf = new Map(); FAQ.forEach(f => new Set(f[1].split('|').flatMap(v => split(v).map(one))).forEach(w => fdf.set(w, (fdf.get(w) ?? 0) + 1)));
  const LIGHT = new Set(['work', 'use', 'list', 'create', 'open', 'see', 'website'].map(one)), fw = w => (ASK.has(w) ? .7 : LIGHT.has(w) ? 1.4 : Math.log(1 + FAQ.length / (fdf.get(w) ?? .7)));

  /* ---------- spelling: a word nobody knows becomes the nearest one we do ---------- */
  // only words that matter here can be the target (titles, ready answers), so that "stranger" does not turn into "stronger"
  const main = new Set([...fdf.keys(), ...docs.flatMap(d => d.T)].filter(w => /^[a-z]{4,}$/.test(w))), fixed = new Map(), skel = new Map();
  main.forEach(w => { const b = bones(w); if (b.length > 1) (skel.get(b) ?? skel.set(b, []).get(b)).push(w); });
  const often = w => (post.get(w)?.length ?? 0) + (fdf.get(w) ?? 0) * 5, best = l => l.sort((a, b) => often(b) - often(a))[0];
  function fix(w) {
    const c = one(w); if (post.has(c) || fdf.has(c) || known(w) || ASK.has(c)) return c; if (fixed.has(w)) return fixed.get(w);
    let r;
    if (/[\u0900-\u097f]/.test(w)) { const l = latin(w), o = one(l); r = post.has(o) || fdf.has(o) || ASK.has(o) ? o : bySound(l) ?? best((skel.get(bones(l)) ?? []).filter(v => Math.abs(v.length - l.length) < 4)); }
    else if (/^[a-z]{4,}$/.test(w)) { r = bySound(w); if (!r && w.length > 4) r = best([...main].filter(v => v[0] === w[0] && near(w, v, w.length > 8 ? 2 : 1))); }
    fixed.set(w, r ?? c); return r ?? c;
  }
  // "in simple words", "to a child": how to say it, not what it is about
  const HOW = /\b(?:in|with|using) (?:very |more )?(?:simple|easy|short|plain) (?:words?|language|terms?|english|hindi|way)\b|\bto (?:a|my|an?) (?:child|kid|beginner|\d+ year old)\b|\b(?:aasan|asan|saral|simple|easy) (?:bhasha|shabdon|shabdo|language|words?|tarike)(?: (?:mein|me|main|se))?\b|(?:आसान|सरल) (?:भाषा|शब्दों)(?: में)?/gi;
  // "how does X work" is about X, "how do I find work" is about work
  const WORK = /^(\s*how (?:do|does|did|is|are)\b.{2,}?)\bwork(?:s|ing)?\W*$/i, KAAM = /\b(kaise|kese) (?:kaam|kam) (?:kart[aie]|kar rah[aie])\b(?: hai| hain)?|(कैसे) काम कर(?:ता|ती|ते)(?: है| हैं)?/i;
  const read = q => { const all = split(q.replace(HOW, ' ').replace(WORK, '$1').replace(KAAM, '$1$2')), l = all.filter(w => !isStop(w)); return (l.length ? l : all).map(fix); };

  function find(terms, n = 4) { // what: "what is X" with one or two words wants the meaning of X
    const ts = [...new Set(terms)].filter(t => !ASK.has(t)), sc = new Map(), why = terms.some(t => t === 'how' || t === 'what' || t === 'why'), what = terms.includes('what') && ts.length < 3; if (!ts.length) return [];
    const total = ts.reduce((a, t) => a + (post.has(t) ? idf(t) : 7), 0);
    for (const t of ts) { const I = idf(t); for (const i of post.get(t) ?? []) { const d = docs[i], f = d.tf.get(t); sc.set(i, (sc.get(i) ?? 0) + I * f * 2.2 / (f + 1.2 * (.4 + .6 * d.len / avg))); } }
    return [...sc].map(([i, s]) => {
      const d = docs[i], hit = ts.filter(t => d.tf.has(t)), cover = hit.reduce((a, t) => a + idf(t), 0) / total, tl = d.T.length, tc = tl ? d.T.filter(t => ts.includes(t)).length / tl : 0;
      return { d, cover, tc, hits: hit.length, s: s * (.55 + .45 * cover) * (1 + .5 * tc) * (d.kind === 'word' || d.kind === 'country' || d.kind === 'planet' ? 1.12 : 1) * (why && (d.kind === 'learn' || d.kind === 'word' || d.kind === 'part') ? 1.2 : 1) * (what && tc > .99 ? 1.5 : 1) };
    }).sort((a, b) => b.s - a.s).slice(0, n * 3).filter((x, i, l) => l.findIndex(y => y.d.href === x.d.href && y.d.title === x.d.title) === i).slice(0, n);
  }
  // s: how alike the question and one of our ways to ask it are, 0 to 1. lack: topic words that this way to ask does not have
  function ready(terms) {
    const q = new Set(terms.filter(w => !/^\d+$/.test(w) || fdf.has(w))), qw = [...q].reduce((a, w) => a + fw(w), 0); let best = null;
    for (const f of faqs) {
      let hit = 0, all = 0, real = false; f.t.forEach(w => { const v = fw(w); all += v; if (q.has(w)) { hit += v; real ||= !ASK.has(w); } }); if (!hit) continue;
      let s = 2 * hit / (all + qw); if (!real && f.t.size < q.size) continue;
      for (const w of ['without', 'not', 'difference']) if (f.t.has(w) !== q.has(w)) s *= .65;
      if (f.t.has('you') && !q.has('you')) s *= .7; // "works without internet" is not "how does the internet work"
      if (!best || s > best.s) best = { s, n: f.n, id: f.id, t: f.t };
    }
    if (best) best.lack = [...q].filter(w => !ASK.has(w) && !best.t.has(w)); return best;
  }

  let last = null;
  // what: urgent, no, sum, clock, faq, page, maybe, none, make (a story or a poem). care: why the small AI stays quiet ('' = it may answer).
  // key: the question in the site's own English words, notes: what our pages say about it
  async function ask(q, loadSos) {
    q = String(q).slice(0, 400).trim(); const lang = langOf(q), L = LANG[lang], u = urgentOf(q);
    if (u) { const sos = u.type === 'danger' || u.type === 'any' ? await loadSos(lang === 'en' ? 'en' : 'hi') : null; last = null; return { lang, care: 'urgent', notes: [], more: [], ...urgentAnswer(u, lang, cc, sos) }; }
    const sum = sumOf(q); if (sum) return { lang, kind: 'sum', care: 'sum', title: sum.q, text: '= ' + sum.a, note: SAY.sum[L], links: [], more: [], notes: [] };
    const c = clockOf(q); if (c) { const loc = lang === 'hi' ? 'hi-IN' : 'en-IN'; return { lang, kind: 'clock', care: 'sum', title: '', text: c.now.toLocaleString(loc, c.time && !c.day ? { hour: 'numeric', minute: '2-digit' } : { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), note: SAY.clock[L], links: [], more: [], notes: [] }; }

    const none = (kind, care, say, more = []) => ({ lang, kind, key: read(q).join(' '), care, title: '', text: SAY[say][L], links: [], more, notes: [] });
    if (MAKE.test(q) && !HUB.test(q)) { last = null; return none('make', careOf(q), 'make'); }

    let terms = read(HEY.test(q) ? 'hello' : q); const topic = terms.filter(t => !ASK.has(t));
    // "How big is it?" after an answer about Mars means Mars
    if (last && topic.length < 3 && split(q).some(w => IT.has(w))) terms = split(q).every(w => isStop(w) || IT.has(w)) ? ['what', ...last] : [...terms, ...last];
    const key = terms.join(' '), f = answers ? ready(terms) : null, hits = find(terms), h = hits[0], care = careOf(q), notes = hits.slice(0, 3).filter(x => x.cover > .34).map(x => `${x.d.title}: ${x.d.text}`);
    const more = hits.filter(x => x.cover > .45 && x.s > h.s * .5).map(x => [x.d.title, x.d.href, x.d.mark]), good = h && (h.tc > 0 ? h.cover >= .72 : h.cover >= .9 && h.hits > 1) || h && ( (h.cover >= .5 && h.tc >= .99) || (h.cover >= .6 && h.tc >= .5) || (h.cover >= .6 && h.hits > 2 && h.tc > 0 && h.s > 1.5 * (hits[1]?.s ?? 0)) || (h.cover >= .8 && h.hits > 2 && h.s > 1.5 * (hits[1]?.s ?? 0)));
    // a page that is about exactly these words beats a ready answer that only sounds alike
    const exact = h && h.tc >= .99 && h.cover >= .8 && h.d.T.length && (h.d.kind !== 'page' || (topic.length === 1 && terms.includes('what') && terms.length === 2) || (h.d.T.length > 1 && h.cover > .99));
    // the question has a word that our ready answer lacks, and a page has it in its title: "what does a UPS do in a data center"
    const closer = f && good && h.cover > .85 && f.s < .8 && (f.lack.some(w => h.d.T.includes(w)) || (f.lack.length > 1 && h.hits > 2)) || f && good && f.s < .7 && (h.tc >= .99 ? f.lack.some(w => h.d.T.includes(w)) : f.lack.length && h.d.kind !== 'page' && h.cover > .99 && h.hits > 2 && h.tc > .3), strange = f && lang === 'en' && f.lack.some(w => !post.has(w) && !fdf.has(w));
    const small = f && ['hello', 'thanks', 'bye'].includes(f.id);
    if (f && f.s >= (strange || small ? .7 : .58) && !closer && !(exact && f.s < .93) && !(good && h.cover > .95 && f.s < .68 && h.tc > .6 && h.d.kind !== 'page')) {
      const [id, , en, hg, hi, links] = FAQ[f.n]; last = null; const seen = new Set(links.map(l => l[1]));
      return { lang, kind: 'faq', key, id, sure: small || f.s >= .66 || !f.lack.length, care: care || (small ? 'small' : ''), title: '', text: [en, hg, hi][L], links, more: more.filter(m => !seen.has(m[1])).slice(0, 2), notes: [en, ...notes.slice(0, 2)] };
    }
    if (good) { last = h.d.T; return { lang, kind: 'page', key, sure: h.cover >= .8, care, title: h.d.title, text: h.d.text, note: SAY.site[L], links: [[h.d.title, h.d.href, h.d.mark]], more: more.filter(m => m[1] !== h.d.href || m[0] !== h.d.title).slice(0, 3), notes }; }
    if (f && f.s >= (f.lack.some(w => post.has(w)) ? .5 : .42) && !strange && !small) { const [id, , en, hg, hi, links] = FAQ[f.n]; return { lang, kind: 'faq', key, id, sure: false, care, title: '', text: [en, hg, hi][L], links, more: more.slice(0, 2), notes: [en, ...notes.slice(0, 2)] }; }
    const near3 = hits.filter(x => x.cover >= (care ? .6 : .3) && (topic.length < 3 || x.hits > 1 || x.tc >= .5)).slice(0, 3).map(x => [x.d.title, x.d.href, x.d.mark]);
    return near3.length ? none('maybe', care, 'maybe', near3) : none('none', care, SAY[care] ? care : 'none');
  }
  return { ask, find: q => find(read(q)), ready: q => ready(read(q)), read, reset: () => { last = null; } };
}
