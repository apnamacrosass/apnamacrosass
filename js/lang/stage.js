// The typing stage: sentence, blanks that fill, time, accuracy, streak, keyboard with hands, and the word cards after each sentence.
import { el, tell } from '../kit.js';
import { lang, lesson as load, title, count } from './data.js';
import { state, set, changed } from './state.js';
import { englishCells, japaneseCells, machine } from './typing.js';
import { words, bare } from './kana.js';
import { fingerOf, NAMES, cap } from './fingers.js';
import { sentence, meaning } from './text.js';
import { makeBoard } from './board.js';
import { listen, listenButton, quiet } from './voice.js';
import { rowPiece, wordPiece } from '../film/data.js';
import { viewSwitch } from './switch.js';

const EN = lang === 'en', HARD = EN ? 'Hide the sentence' : 'Hide the romaji', clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

// onEnd(node) may add buttons to the summary after the last sentence
export function makeStage() {
  let n = 0, rows = [], i = 0, m = null, nodes = [], run, last = 0, ended = 0, live = 0, cue = 0, from = 0, onEnd = () => [];
  const name = el('p.lg-which'), steps = el('div.lg-steps', { 'aria-hidden': 'true' }), stat = {}, stats = el('dl.lg-stats', null, ...['Time', 'Accuracy', 'Streak'].map(k => el('div', null, el('dt', null, k), stat[k] = el('dd'))));
  const say = el('p.lg-say'), means = el('p.lg-means'), line = el(EN ? 'div.lg-strip' : 'div.lg-sheet', { 'aria-hidden': 'true' }), hint = el('p.lg-hint', { 'aria-hidden': 'true' }), cards = el('div.lg-cards', { hidden: true });
  const board = makeBoard(EN ? "'" : '-', k => { press(k); focus(); });
  const switchFor = (key, text) => { const b = el('button.lg-toggle', { type: 'button', onclick: () => { set({ [key]: !state[key] }); focus(); } }, text); const sync = () => b.setAttribute('aria-pressed', state[key]); changed(sync); sync(); return b; };
  const ear = listenButton(() => rowPiece(n, i), 'Listen'); ear.addEventListener('click', () => focus());
  const node = el('div.lg-stage', { tabindex: 0, role: 'group', 'aria-label': 'Typing practice. Type the sentence on your keyboard.' },
    el('div.lg-top', null, name, steps, stats), el('div.lg-text', null, EN ? [say, means] : means, line), hint, el('div.lg-floor', null, board.node, cards),
    el('div.lg-tools', null, ear, switchFor('hide', HARD), switchFor('read', 'Read aloud'), switchFor('hands', 'Hands'), viewSwitch(focus)));
  function focus() { node.focus({ preventScroll: true }); }

  const total = () => run.right + run.wrong, accuracy = () => total() ? Math.round(run.right / total() * 100) : 100;
  function numbers() { stat.Time.textContent = clock(run.ms); stat.Accuracy.textContent = `${accuracy()}%`; stat.Streak.textContent = run.streak; }
  // The clock stands still when nothing was typed for five seconds
  function addTime(now) { if (last) run.ms += Math.min(now - last, 5000); last = now; }
  function tick() { clearInterval(live); live = setInterval(() => { if (!last || m.done || performance.now() - last > 5000) return; stat.Time.textContent = clock(run.ms + performance.now() - last); }, 250); }

  // ---------------------------------------------------------------- the line with the blanks
  function drawEnglish() {
    line.replaceChildren(); nodes = []; let word = null, at = -1;
    for (const c of m.cells) { if (c.word !== at) { word = line.appendChild(el('span.lg-wd')); at = c.word; } nodes.push([word.appendChild(el(c.show === ' ' ? 'span.lg-ch.gap' : 'span.lg-ch', null, c.show === ' ' ? '\u00a0' : c.show))]); }
  }
  function drawJapanese() {
    line.replaceChildren(); nodes = []; const kana = state.view === 'kana', cell = ch => el('span.lg-c', null, ch), byWord = [];
    for (const w of words(rows[i][0]).filter(w => w.kana)) {
      const chars = [], ends = [], parts = w.parts.map(([base, read]) => {
        const small = read && !kana ? [...read].map(ch => el('span', null, ch)) : [], big = [...(read && !kana ? base : read ?? base)].map(cell);
        if (small.length) { small.at(-1).also = big; chars.push(...small); } else chars.push(...big);
        return el('span.lg-jp', null, el('span.lg-jf', null, ...small), el('span.lg-jb', null, ...big));
      });
      const edge = [...w.pre, ...w.post].map(cell); ends.push(...edge); chars.at(-1).also = [...(chars.at(-1).also ?? []), ...ends];
      const pre = edge.slice(0, w.pre.length), post = edge.slice(w.pre.length), wrap = list => list.length ? el('span.lg-jp', null, el('span.lg-jf'), el('span.lg-jb', null, ...list)) : null, latin = el('span.lg-jr');
      line.append(el(w.key ? 'span.lg-jw.key' : 'span.lg-jw', null, el('span.lg-jl', null, wrap(pre), ...parts, wrap(post)), latin)); byWord.push({ chars, latin });
    }
    for (const c of m.cells) { const w = byWord[c.word], r = w.latin.appendChild(el('span', null, c.auto ? '' : c.ways[0])); nodes.push([...w.chars.slice(c.from, c.to), r]); }
  }
  // A long sentence gets smaller letters, so that the keyboard below never moves
  function fit() {
    line.classList.remove('tight'); const wide = node.clientWidth, most = wide < 700 || (!EN && wide < 980) ? 2 : 1;
    line.classList.toggle('tight', new Set([...line.children].map(x => x.offsetTop)).size > most);
  }
  function fill(k) { for (const x of nodes[k]) { x.classList.remove('now', 'bad'); x.classList.add('full'); x.also?.forEach(y => y.classList.add('full')); } if (!EN) nodes[k].at(-1).textContent = m.cells[k].typed ?? nodes[k].at(-1).textContent; }

  // ---------------------------------------------------------------- the next key
  function point(show) {
    clearTimeout(cue); const key = m.next(), f = fingerOf(key);
    if (key && !show) { board.show(''); hint.replaceChildren(EN ? 'From memory. The key lights up if you wait.' : 'Read the kana. The key lights up if you wait.'); cue = setTimeout(() => point(true), 3500); return; }
    board.show(key); hint.replaceChildren(el('span.lg-dot', { style: `--f:var(--f${f})` }), `${NAMES[f]}: `, el('b', null, cap(key)));
  }
  function mark() {
    nodes.forEach(list => list.forEach(x => x.classList.remove('now')));
    if (m.done) return; const f = fingerOf(m.next());
    for (const x of nodes[m.at]) { x.classList.add('now'); x.style.setProperty('--f', `var(--f${f})`); }
    if (!EN) { const r = nodes[m.at].at(-1), rest = (m.cells[m.at].ways.find(w => w.startsWith(m.part)) ?? '').slice(m.part.length); r.replaceChildren(...(m.part ? [el('b', null, m.part)] : []), rest); }
  }

  const hush = () => { if (node.querySelector('.lg-hear.on, .lg-card.on')) quiet(); };          // only its own voice: the lesson above may be speaking
  function begin() {
    const row = rows[i]; clearTimeout(cue); hush(); last = 0; from = run.ms; node.classList.remove('over'); cards.hidden = true; board.node.inert = false;
    m = machine(EN ? englishCells(row[0]) : japaneseCells(row[0], row[2]));
    if (EN) say.replaceChildren(sentence(row)); means.replaceChildren(meaning(row)); EN ? drawEnglish() : drawJapanese(); fit();
    m.cells.forEach((c, k) => c.full && fill(k)); mark(); point(!state.hide); numbers(); tick();
    steps.replaceChildren(...rows.map((_, k) => el(k < i ? 'i.done' : k === i ? 'i.now' : 'i'))); stepName();
  }
  function stepName() { name.replaceChildren(el('b', null, `Lesson ${n} of ${count()}`), ' ', el('span.lg-tname', null, title(n)[0]), el('span.lg-count', null, `Sentence ${i + 1} of ${rows.length}`)); }

  function press(key) {
    if (!m) return;
    const now = performance.now();
    if (m.done) { if ((key === ' ' || key === 'Enter') && now - ended > 450) next(); return; }
    if (key === 'Enter') return;
    const want = m.next(), was = m.at, got = m.press(key);
    if (got === 'free') return;
    addTime(now);
    if (got === 'wrong') { run.wrong++; run.streak = 0; run.miss[want] = (run.miss[want] ?? 0) + 1; board.hit(key.toLowerCase(), false); nodes[m.at].forEach(x => { x.classList.remove('bad'); void x.offsetWidth; x.classList.add('bad'); }); numbers(); point(true); return; }
    run.right++; run.streak++; run.best = Math.max(run.best, run.streak); board.hit(want, true);
    for (let k = was; k < m.at; k++) { fill(k); m.cells[k].ms = run.ms; }
    mark(); numbers();
    if (m.done) finish(now); else point(!state.hide);
  }

  // ---------------------------------------------------------------- after a sentence, after a lesson
  const keyBars = text => el('span.lg-bars', null, ...[...text].map(ch => el('i', { style: `--f:var(--f${fingerOf(ch)})` })));
  function finish(now) {
    ended = now; clearInterval(live); board.show(''); node.classList.add('over'); board.node.inert = true; hint.replaceChildren(matchMedia('(pointer: coarse)').matches ? 'Tap a word to hear it.' : 'Space bar or Enter: next sentence. Click a word to hear it.');
    const row = rows[i]; if (state.read) listen(rowPiece(n, i), ear);
    const list = EN ? bare(row[0]).split(' ') : words(row[0]).filter(w => w.kana), latin = EN ? null : row[1].split(' ').filter(x => /[\p{L}\d]/u.test(x)); let before = from;
    const items = list.map((w, k) => {
      const mine = m.cells.filter(c => c.word === k), end = Math.max(before, ...mine.map(c => c.ms ?? 0)), ms = end - before; before = end;
      const plain = EN ? w.replace(/^[^\w]+|[^\w]+$/g, '') : w.kana, keys = mine.map(c => c.typed ?? '').join('').trim();
      return el('button.lg-card', { type: 'button', 'aria-label': `${plain}: listen`, onclick: e => { listen(wordPiece(n, plain) ?? rowPiece(n, i, true), e.currentTarget); focus(); } }, el('b', { lang }, EN ? plain : state.view === 'kana' ? w.kana : w.parts.map(p => p[0]).join('')), EN ? null : el('span', { lang: 'ja-Latn' }, latin[k]?.replace(/[.,?!“”]/g, '')), keyBars(keys), el('small', null, keys ? `${(ms / 1000).toFixed(1)} s` : 'fills itself'));
    });
    const go = el('button.pri', { type: 'button', onclick: () => { next(); focus(); } }, i < rows.length - 1 ? 'Next sentence' : 'See your result'), redo = el('button', { type: 'button', onclick: () => { begin(); focus(); } }, 'Type it again');
    const deck = el('div.lg-deck', null, ...items); cards.replaceChildren(deck, el('div.lg-row', null, go, redo)); cards.hidden = false;
    if (deck.scrollHeight > deck.clientHeight + 1) deck.classList.add('many');      // many words: smaller cards in two rows
    tell('Sentence finished.');
  }
  function next() { if (i < rows.length - 1) { i++; begin(); } else summary(); }
  function summary() {
    m = null; const minutes = run.ms / 60000, speed = minutes ? Math.round(run.right / 5 / minutes) : 0, miss = Object.entries(run.miss).sort((a, b) => b[1] - a[1]).slice(0, 6);
    set({ typed: { ...state.typed, [n]: { speed, accuracy: accuracy() } } }); hush(); hint.replaceChildren('All sentences of this lesson are typed.'); steps.replaceChildren(...rows.map(() => el('i.done')));
    const fact = (k, v) => el('div', null, el('dt', null, k), el('dd', null, v));
    cards.replaceChildren(el('dl.lg-result', null, fact('Time', clock(run.ms)), fact('Words per minute', speed), fact('Accuracy', `${accuracy()}%`), fact('Longest streak', run.best)),
      el('p.lg-miss', null, miss.length ? 'Practise these keys: ' : 'No wrong key in the whole lesson.', ...miss.map(([k, c]) => el('span', { style: `--f:var(--f${fingerOf(k)})` }, cap(k), el('small', null, ` ${c}×`)))),
      el('div.lg-row', null, ...onEnd(), el('button', { type: 'button', onclick: () => { restart(); focus(); } }, 'Type the lesson again')));
    cards.hidden = false; node.classList.add('over'); tell(`Lesson typed. Accuracy ${accuracy()} percent, ${speed} words per minute.`);
  }
  function restart() { i = 0; run = { right: 0, wrong: 0, ms: 0, streak: 0, best: 0, miss: {} }; begin(); }

  // keys belong to the stage only while it can be seen, otherwise the space bar scrolls the page as usual
  const seen = () => { const b = node.offsetParent && node.getBoundingClientRect(); return b && b.bottom > 140 && b.top < innerHeight - 80; };
  document.addEventListener('keydown', e => {
    if (!m || e.defaultPrevented || e.target.closest?.('.fm-box') || !seen() || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.repeat) return;
    const t = e.target, field = t.closest?.('input, textarea, select'), pushes = t !== node && t.closest?.('button, a, summary, [role=button]');
    if (field || (pushes && (e.key === ' ' || e.key === 'Enter'))) return;
    // a Hindi or Japanese key layout still sends the place of the key
    const key = /^[a-z'’`]$/i.test(e.key) || e.key === ' ' || e.key === 'Enter' || e.key === '-' ? e.key : e.key === 'ー' ? '-' : /^Key[A-Z]$/.test(e.code) && e.key.length === 1 ? e.code[3].toLowerCase() : '';
    if (!key || (key === ' ' && !total() && document.activeElement !== node)) return;   // a first space bar scrolls the page
    e.preventDefault(); press(key); if (pushes) focus();
  });
  const looks = () => { node.classList.toggle('nohands', !state.hands); node.classList.toggle('hard', state.hide); };
  looks(); changed(v => { looks(); if (m && 'hide' in v && !m.done) point(!state.hide); if (m && 'view' in v) { const row = rows[i]; if (EN) means.replaceChildren(meaning(row)); else if (!m.done) begin(); } });

  return {
    node, focus, get busy() { return !!total() && !m?.done && document.activeElement === node; },
    async open(number, end = () => []) { onEnd = end; const l = await load(number); if (number !== n || !m) { n = number; rows = l.s; restart(); } },
    rest() { hush(); clearTimeout(cue); clearInterval(live); },
  };
}
