// The scenes of a film. Each one returns { node, at(time) }: at() only switches classes, so that jumping to any second works.
import { el } from '../kit.js';
import { lang, title, count } from '../lang/data.js';
import { state } from '../lang/state.js';
import { meaning, secondTitle, english, japanese, gapped } from '../lang/text.js';
import { words } from '../lang/kana.js';
import { picture, cast, cover } from './data.js';

const EN = lang === 'en', SAY = EN
  ? { turn: ['अब आप बोलिए', 'Ab aap boliye'], go: ['सुनिए, फिर ज़ोर से बोलिए', 'Suniye, phir zor se boliye'], wrong: ['ऐसा मत कहिए', 'Aisa mat kahiye'], right: ['सही है', 'Sahi hai'], gap: ['खाली जगह में क्या आएगा?', 'Khaali jagah mein kya aayega?'], done: ['शाबाश!', 'Shabaash!'], next: ['अगला वीडियो', 'Agla video'], last: ['सारे सौ वीडियो पूरे!', 'Saare 100 video poore!'], steps: [['पहले सुनिए', 'Pehle suniye'], ['मतलब समझिए', 'Matlab samjhiye'], ['ज़ोर से बोलिए', 'Zor se boliye']] }
  : { turn: 'Now you', go: 'Listen, then say it aloud', wrong: 'Do not say this', right: 'Say this', gap: 'What belongs in the gap?', done: 'Well done!', next: 'Next video', last: 'All 100 videos done!', steps: ['Listen', 'Understand', 'Say it aloud'] };
const hi = pair => EN ? el('span', { lang: state.view === 'roman' ? 'hi-Latn' : 'hi' }, pair[+(state.view === 'roman')]) : el('span', { lang: 'en' }, pair);
const pic = (name, cls = '') => el(`img${cls}`, { src: picture(name), alt: '', width: 224, height: 224, draggable: false });
const share = (t, a, b) => t < a ? 0 : t > b ? 1 : (t - a) / Math.max(0.01, b - a);
const flip = (node, name, on) => { if (node.classList.contains(name) !== on) node.classList.toggle(name, on); };
const long = text => { let n = 0; for (const c of text) n += /[\u3040-\u9fff\uff00-\uffef]/.test(c) ? 2.1 : /[\u093e-\u094d\u0900-\u0903]/.test(c) ? 0.3 : 1; return n; };
const size = n => n < 15 ? 1 : n < 27 ? 2 : n < 42 ? 3 : n < 60 ? 4 : 5;                    // five sizes of letters, the longest sentences get the smallest

// A sentence whose words light up while they are read. Longer words take longer.
export function spoken(row) {
  const parts = []; let key = false, node;
  if (EN) node = el('span', { lang: 'en' }, ...row[0].split(' ').flatMap((raw, i) => { const stars = raw.split('*').length - 1, k = key || stars > 0; if (stars % 2) key = !key; const w = raw.replaceAll('*', ''), s = el(k ? 'span.fm-w.key' : 'span.fm-w', null, w); parts.push([s, w.length + 1]); return i ? [' ', s] : [s]; }));
  else {
    const latin = row[1].split(' '), beats = row[2].split(' '), view = state.view;
    node = el(view === 'romaji' ? 'span' : 'span.lg-ja', { lang: view === 'romaji' ? 'ja-Latn' : 'ja' }, ...words(row[0]).flatMap((w, i) => {
      const inner = view === 'romaji' ? [latin[i]] : [w.pre, ...(view === 'kana' ? [w.kana] : w.parts.map(([b, r]) => r ? el('ruby', null, b, el('rt', null, r)) : b)), w.post];
      const s = el(w.key ? 'span.fm-w.key' : 'span.fm-w', null, ...inner); parts.push([s, (beats[i]?.split('.').length ?? 1) + (w.post ? 0.8 : 0)]); return i ? [' ', s] : [s];
    }));
  }
  const sum = parts.reduce((x, p) => x + p[1], 0); let run = 0, now = -1; const ends = parts.map(p => (run += p[1]) / sum);
  return { node, size: size(long(EN || state.view === 'romaji' ? row[EN ? 0 : 1] : (state.view === 'kana' ? row[0].replace(/[\u3400-\u9fff々\d]+\[([^\]]*)\]/g, '$1') : row[0].replace(/\[[^\]]*\]/g, '')).replace(/[ *]/g, ''))), light(x) { const k = x === null ? -1 : ends.findIndex(e => x <= e); if (k === now) return; parts[now]?.[0].classList.remove('on'); parts[k]?.[0].classList.add('on'); now = k; } };
}

const ring = (name = 'studio-microphone') => el('span.fm-ring', null, pic(name));
const fill = (node, x) => node.style.setProperty('--p', x.toFixed(3));

export const acts = {
  title({ n, f }) {
    const t = title(n), second = el('p.fm-second', null, secondTitle(t));
    return { node: el('div.fm-act.fm-title', null, el('div.fm-prop', null, pic(cover(n))), el('div.fm-words', null, el('p.fm-no', null, 'Lesson ', el('b', null, n)), el(`h2.fm-head.z${size(t[0].length)}`, null, t[0]), second)), at() { void f; } };
  },
  welcome({ f }) {
    const cards = ['headphone', 'thought-balloon', 'studio-microphone'].map((p, i) => el('li', null, pic(p), hi(SAY.steps[i]))), [a, b] = f.w, from = [0.46, 0.62, 0.8].map(x => a + (b - a) * x);
    return { node: el('div.fm-act.fm-three', null, el('ol', null, ...cards)), at(t) { cards.forEach((c, i) => flip(c, 'on', t >= from[i])); } };
  },
  rule({ l, f }) {
    const [a, b, marks] = f.r, who = pic('woman-teacher' + (EN ? '' : '-j'), '.fm-teacher'), lines = sentencesOf(l.n, a, b, marks);
    let now = -1; const box = el('div.fm-board');
    return { node: el('div.fm-act.fm-rule', null, el('div.fm-prop', null, who), box), at(t) {
      let k = lines.length - 1; while (k > 0 && t < lines[k].at) k--;
      if (k !== now) { now = k; box.replaceChildren(el(`p.z${size(lines[k].long)}`, null, ...lines[k].nodes)); }
      for (const p of lines[k].marks) flip(p.node, 'on', t >= p.at); flip(who, 'talk', t >= a && t <= b);
    } };
  },
  letters({ l, f }) {
    const one = el('div.fm-one'), size = l.k.length, per = Math.ceil(size / Math.ceil(size / 4)), all = l.k.map(row => el('div', null, ...row.map(([c, r]) => el('span', null, el(c.length > 1 ? 'b.two' : 'b', { lang: 'ja' }, c), el('small', null, r))))); let was = '';
    return { node: el('div.fm-act.fm-letters', null, one, el('div.fm-rows', { style: `--n:${Math.max(...l.k.map(r => r.length))}` }, ...all)), at(t) {
      let r = 0, c = 0; f.k.forEach((row, i) => row.forEach((x, j) => { if (t >= x[0] - 0.12) { r = i; c = j; } })); const key = `${r}.${c}`; if (key === was) return; was = key;
      const [glyph, sound] = l.k[r][c]; one.replaceChildren(el(glyph.length > 1 ? 'b.two' : 'b', { lang: 'ja' }, glyph), el('span', null, sound)); all.forEach((row, i) => [...row.children].forEach((x, j) => { x.className = i === r && j === c ? 'on' : i < r || (i === r && j < c) ? 'was' : ''; })); all.forEach((row, i) => { row.hidden = Math.floor(i / per) !== Math.floor(r / per); });   // four rows at a time
    } };
  },
  go() { return { node: el('div.fm-act.fm-go', null, pic('studio-microphone'), el('p', null, hi(SAY.go))), at() {} }; },
  sentence({ n, l, f, scene }) {
    const i = scene.i, row = l.s[i], [a, a2, b, b2, c, c2, end, woman] = f.s[i], text = spoken(row), mean = el('p.fm-mean', null, meaning(row)), who = pic(cast(n, woman), '.fm-who'), mic = ring(), turn = el('p.fm-turn', null, mic, hi(SAY.turn));
    const node = el(`div.fm-act.fm-say${i % 2 ? '.other' : ''}`, null, el('div.fm-prop', null, pic(f.p[i])), el('div.fm-words', null, el('div.fm-line', null, who, el(`p.fm-text.z${text.size}`, null, text.node)), mean, turn));
    return { node, at(t) {
      const first = t >= a && t <= a2, slow = t >= c && t <= c2, mine = t > c2 + 0.08; text.light(first ? share(t, a, a2) : slow ? share(t, c, c2) : null);
      flip(who, 'talk', first || slow); flip(mean, 'on', t >= b - 0.15); flip(mean, 'now', t >= b - 0.15 && t <= b2); flip(turn, 'on', mine); flip(node, 'mine', mine); if (mine) fill(mic, 1 - share(t, c2 + 0.1, end));
    } };
  },
  mistake({ l, f }) {
    const [, w, w2, r] = f.m, side = (cls, symbol, label, v) => el(`div.fm-${cls}`, null, pic(symbol), el('div', null, el('small', null, hi(label)), el(`p.z${Math.min(5, size(long(EN ? v : v[0].replace(/\[[^\]]*\]| /g, ''))) + 1)}`, null, el('span.fm-strike', null, EN ? english(v) : japanese(...v))))), bad = side('bad', 'cross-mark', SAY.wrong, l.x[0]), good = side('good', 'check-mark-button', SAY.right, l.x[1]);
    return { node: el('div.fm-act.fm-slip', null, bad, good), at(t) { flip(bad, 'struck', t > w2 - 0.1); flip(bad, 'talk', t >= w && t <= w2); flip(good, 'on', t >= r - 0.5); } };
  },
  quiz({ n, l, f, scene, picked, pick }) {
    const k = scene.k, [i, ...wrong] = l.g[k], row = l.s[i], [, c, a, a2] = f.q[k], key = row[0].split('*')[1], right = EN ? key : [key, keyRomaji(row)], turn = (n * 3 + k * 2) % 3, list = [...wrong]; list.splice(turn, 0, right);
    const hole = el('span.fm-gap', { 'aria-label': 'gap' }), clock = el('span.fm-ring.fm-count'), text = spoken(row), full = el('span', { hidden: true }, text.node), ask = el('span', null, gapped(row, hole));
    const buttons = list.map((o, j) => el('button.fm-opt', { type: 'button', onclick: e => { e.stopPropagation(); pick(k, j); mark(); } }, EN ? el('span', { lang: 'en' }, o) : japanese(...o))); let open = false;
    const mark = () => buttons.forEach((b, j) => { flip(b, 'mine', picked[k] === j); flip(b, 'good', open && j === turn); flip(b, 'bad', open && picked[k] === j && j !== turn); }); mark(); picked[`right${k}`] = turn;
    return { node: el('div.fm-act.fm-quiz', null, el('p.fm-ask', null, hi(SAY.gap), clock), el(`p.fm-text.z${text.size}`, null, ask, full), el('p.fm-mean.on', null, meaning(row)), el('div.fm-opts', null, ...buttons)), at(t) {
      const left = Math.max(0, c + 5 - t), done = t >= c + 5; fill(clock, t < c ? 1 : left / 5); const s = t < c ? '5' : String(Math.ceil(left)); if (clock.textContent !== s) clock.textContent = s; flip(clock, 'over', done);
      if (done !== open) { open = done; full.hidden = !done; ask.hidden = done; mark(); } text.light(t >= a && t <= a2 ? share(t, a, a2) : null);
    } };
  },
  end({ n, picked, next }) {
    const more = n < count(), t = more ? title(n + 1) : null, asked = [0, 1].filter(k => picked[`right${k}`] !== undefined && picked[k] !== undefined), good = asked.filter(k => picked[k] === picked[`right${k}`]).length;
    const go = more ? el('button.fm-next', { type: 'button', onclick: e => { e.stopPropagation(); next(); } }, el('span.fm-ring', null, pic(cover(n + 1))), el('span', null, el('small', null, hi(SAY.next)), el('b', null, t[0]), el('span.fm-second', null, secondTitle(t)))) : null;
    return { node: el('div.fm-act.fm-end', null, el('div.fm-cup', null, pic(more ? 'glowing-star' : 'trophy'), el('p', null, hi(more ? SAY.done : SAY.last)), asked.length ? el('small', null, EN ? `${good} of ${asked.length} right` : `${good} of ${asked.length} right`) : null), go), at() {}, count(x) { if (go) fill(go.firstChild, x); } };
  },
};

const keyRomaji = row => { const latin = row[1].split(' '); return words(row[0]).map((w, i) => w.key ? latin[i] : '').filter(Boolean).join(' ').replace(/[.,?]+$/, '').toLowerCase(); };

// The explanation, one sentence at a time. The start of every English (or Japanese) piece is known, the places between are worked out from the letters.
function sentencesOf(note, a, b, marks) {
  const text = EN ? note[+(state.view === 'roman')] : note, cut = EN ? /(\{[^}]*\})/ : /([\u3040-\u30ff\u3400-\u9fff々ー]+(?:\[[^\]]*\][\u3040-\u30ff]*)*)/;
  const runs = text.split(cut).map((s, i) => ({ s: i % 2 && EN ? s.slice(1, -1) : s, piece: i % 2 === 1 })).filter(r => r.s), total = runs.reduce((x, r) => x + r.s.length, 0) || 1;
  const fixed = [[0, a]]; let pos = 0, m = 0; const known = runs.filter(r => r.piece).length === marks.length;
  for (const r of runs) { if (r.piece && known) fixed.push([pos, marks[m++]]); pos += r.s.length; } fixed.push([total, b]);
  const when = p => { let k = 1; while (k < fixed.length - 1 && fixed[k][0] < p) k++; const [p0, t0] = fixed[k - 1], [p1, t1] = fixed[k]; return p1 === p0 ? t1 : t0 + (t1 - t0) * (p - p0) / (p1 - p0); };
  const out = []; let line = null; pos = 0; const open = () => { if (!line) out.push(line = { at: when(pos), nodes: [], marks: [], long: 0 }); return line; };
  runs.forEach((r, i) => {
    if (r.piece) {
      const L = open(), parts = EN ? [r.s] : r.s.includes('[') ? words(r.s)[0].parts.map(([x, y]) => y ? el('ruby', null, x, el('rt', null, y)) : x) : [r.s], node = el(EN ? 'b.fm-piece' : 'b.fm-piece.lg-ja', { lang }, ...parts);
      L.nodes.push(node); L.marks.push({ node, at: when(pos) }); L.long += long(r.s.replace(/\[[^\]]*\]/g, '')); pos += r.s.length; if (/[.?!]$/.test(r.s) && !/^\s*[a-zक-ह]*\s*(?:गलत|galat|नहीं|nahi|होता|hota|बन|ban)/.test(runs[i + 1]?.s ?? '')) line = null; return;
    }
    for (const bit of r.s.match(/[^।.?!]+[।.?!]*\s*|[।.?!]+\s*/g) ?? []) {
      if (!bit.trim()) { if (line) line.nodes.push(bit); pos += bit.length; continue; }
      if (/^[।.?!,;:\s]+$/.test(bit) && !line && out.length) { out.at(-1).nodes.push(bit); pos += bit.length; continue; }
      const L = open(); L.nodes.push(bit); L.long += long(bit); pos += bit.length; if (/[।.?!]\s*$/.test(bit)) line = null;
    }
  });
  return out.length ? out : [{ at: a, nodes: [text], marks: [], long: long(text) }];
}
