// The bench under the wall: the chosen tool with its lessons, the practice for the interview and the reasons. One skill at a time.
import { $, el, clamp, still, tabs, tell } from '../kit.js';
import { sheet } from './lesson.js';
import { player } from './player.js';
import { interview } from './interview.js';
import { why, planned } from './why.js';
import { icon } from './icons.js';
import { printSkill } from './sheet.js';
import * as P from './progress.js';
const TABS = [['lessons', 'Lessons'], ['interview', 'Interview practice'], ['why', 'Why this skill']];
const soon = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
// When the page opens with a lesson, the new content is drawn first and the page jumps one picture later; both at once would count as a page that shakes.
const seen = (node, soft) => { const go = () => node.scrollIntoView({ block: 'start', behavior: soft && !still ? 'smooth' : 'auto' }); if (soft) go(); else soon(go); };

export function bench({ go, wall, index }) {
  const root = $('#bench'), box = $('#skbench'), empty = [...box.childNodes]; let now = null;
  const bar = player({ step: d => { const n = now.n + d; if (n >= 1 && n <= now.many) turn(n, bar.on); }, ended: () => { if (now.n < now.many) turn(now.n + 1, true); else { bar.stop(); bar.say('The playlist is finished. Now answer the questions.'); tell('The playlist is finished.'); } } });
  // another lesson in the same playlist: by the voice (goes on reading) or by a key of the player
  function turn(n, on) { go(`#${now.id}-${n}`, on ? 'play' : 'step'); }
  const leave = () => { bar.stop(); now?.talk?.stop(); };

  // The tool glides over the screen while the page scrolls below it, so it is always in sight. from and to are places on the
  // screen; `to` is where the target will stand after scrolling. The real drawing waits unseen until the copy has arrived.
  function glide(art, from, to, tilt) {
    if (still || from.bottom < 0 || from.top > innerHeight) return;
    const size = r => Math.min(r.height, r.width * art.viewBox.baseVal.height / art.viewBox.baseVal.width), copy = el('div.sk-fly', { 'aria-hidden': 'true', style: `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px` }, art.cloneNode(true)); document.body.append(copy); art.style.visibility = 'hidden';
    const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2, s = size(from) / size(to);
    copy.animate([{ transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${tilt[0]}deg)`, easing: 'ease-out' }, { transform: `translate(${x}px, ${y - 26}px) scale(${s * 1.08}) rotate(${tilt[0]}deg)`, offset: 0.2, easing: 'cubic-bezier(.5, 0, .3, 1)' }, { transform: `rotate(${tilt[1]}deg)` }], { duration: 800, fill: 'forwards' }).finished.finally(() => { art.style.visibility = ''; copy.remove(); });
  }
  const after = (node, part, margin) => { const r = node.getBoundingClientRect(), top = r.top - part.getBoundingClientRect().top + margin; return { left: r.left, top, width: r.width, height: r.height }; };
  function takeDown(id, place, how) {
    const hung = $(`#${id} .sk-art`), from = hung.getBoundingClientRect(), art = hung.cloneNode(true); place.replaceChildren(art); wall.lift(id); if (how !== 'load') glide(art, from, after(place, root, 62), [0, -9]);
  }

  // first the tool and its name, at once; the lessons follow when the file has arrived
  function wait(skill, how) {
    leave(); const place = el('span.sk-lie', { 'aria-hidden': 'true' }), line = el('p', null, skill.line), facts = el('div.sk-name', null, el('h2#bencht', { tabindex: '-1' }, skill.name), line), acts = el('div.sk-acts'), body = el('div.sk-body', null, el('p.wrap.dim', null, 'The lessons are coming…'));
    now = { id: skill.id, skill, data: undefined, n: 0, many: 0, line, facts, acts, body }; box.replaceChildren(el('div.sk-mat', null, el('div.wrap.sk-on', null, place, facts, acts)), body); takeDown(skill.id, place, how);
    if (how !== 'load') seen(root, true); else seen(root); if (how === 'press') $('#bencht').focus({ preventScroll: true });
  }
  function fail(again) { now.body.replaceChildren(el('div.wrap.sk-empty', null, el('p', null, 'The lessons could not be loaded. Check the internet and try again.'), el('button', { type: 'button', onclick: again }, 'Load the lessons again'))); }

  function build(data) {
    const { skill, id } = now, back = el('button', { type: 'button', onclick: () => go('') }, 'Hang it back'); now.data = data;
    if (!data) { now.acts.replaceChildren(back); now.body.replaceChildren(planned(skill, index)); return; }
    now.many = data.lessons.length; now.line.textContent = data.line; now.marks = el('p.sk-marks'); now.facts.append(now.marks);
    now.acts.replaceChildren(el('button.pri', { type: 'button', onclick: () => { now.pick('lessons'); bar.start(); seen(now.sheet, true); } }, icon('play'), 'Play the playlist'), el('button', { type: 'button', onclick: () => printSkill(skill, data) }, icon('print'), 'Print all lessons in short'), back);
    now.rows = data.lessons.map((l, i) => el('a', { href: `#${id}-${i + 1}` }, el('b', null, String(i + 1)), el('span', null, l.title), el('small', null, `${l.minutes} min`), el('em')));
    now.list = el('nav.sk-play', { 'aria-label': 'Playlist' }, el('ol', null, now.rows.map(r => el('li', null, r)))); now.sheet = el('div.sk-hold'); now.talk = interview(id, data.interview);
    const panel = (name, ...kids) => el(`div#skp-${name}`, { role: 'tabpanel', 'aria-labelledby': `skt-${name}`, hidden: true }, ...kids), list = el('div.sk-tabs', { role: 'tablist', 'aria-label': skill.name }, TABS.map(([name, text]) => el(`button#skt-${name}`, { type: 'button', role: 'tab', 'data-tab': name, 'aria-controls': `skp-${name}` }, text)));
    now.panels = { lessons: panel('lessons', el('div.wrap.sk-work', null, now.list, now.sheet), bar.node), interview: panel('interview', el('div.wrap', null, now.talk.node)), why: panel('why', el('div.wrap', null, why(skill, data, index.lands))) };
    now.pick = tabs(list, name => { if (name !== 'lessons') bar.stop(); if (name !== 'interview') now.talk.stop(); for (const [k, p] of Object.entries(now.panels)) p.hidden = k !== name; const to = name === 'lessons' ? (now.n ? `#${id}-${now.n}` : `#${id}`) : `#${id}-${name}`; if (location.hash !== to && now.ready) history.replaceState(null, '', to); });
    now.tabs = list; now.body.replaceChildren(el('div.wrap', null, list), ...Object.values(now.panels)); state();
  }
  function state() {
    if (!now?.data) return; const { done } = P.of(now.id), many = Object.keys(done).length;
    now.marks.replaceChildren(el('span.sk-ten', { 'aria-hidden': 'true' }, now.rows.map((_, i) => el('i', { class: done[i + 1] !== undefined ? 'on' : null }))), many ? `${many} of ${now.many} lessons finished` : 'No lesson finished yet');
    now.rows.forEach((r, i) => { const s = done[i + 1]; r.classList.toggle('done', s !== undefined); r.lastChild.replaceChildren(...(s === undefined ? [] : [icon('tick'), el('span.sr', null, ` finished, ${s} of 3 right`)])); });
  }
  function lesson(n) {
    now.n = n; const { node, lines } = sheet(now.data, n, { plan: () => { seen(now.list, true); now.rows[n - 1].focus({ preventScroll: true }); } });
    now.sheet.replaceChildren(node); now.rows.forEach((r, i) => { if (i === n - 1) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); }); P.stay(now.id, n);
    bar.load(lines, `Lesson ${n} of ${now.many}: ${now.data.lessons[n - 1].title}`);
  }
  // how: load (first view), press (a link), play (the voice goes on), step (a key of the player), back (the browser's own keys)
  function open(data, part, how) {
    if (now.data === undefined || now.data !== data) build(data); if (!data) return;
    const tab = part === 'interview' || part === 'why' ? part : 'lessons', number = /^\d+$/.test(part ?? '') ? clamp(+part, 1, now.many) : 0, n = number || now.n || P.next(now.id, now.many);
    now.ready = false; if (n !== now.n) lesson(n); now.pick(tab); now.ready = true;
    if (how === 'play') bar.start(); if (number) seen(now.sheet, how !== 'load'); else if (part) seen(now.tabs, how !== 'load');
    if (number && how === 'press') $('#sklt').focus({ preventScroll: true }); if (number && how !== 'press' && how !== 'load') tell(`Lesson ${n}: ${data.lessons[n - 1].title}`);
  }
  function clear() { if (!now) return; const { id } = now, from = $('.sk-lie', box).getBoundingClientRect(), hung = $(`#${id} .sk-art`); leave(); now = null; wall.lift(null); root.classList.remove('soon'); box.replaceChildren(...empty); glide(hung, from, after(hung, $('#wall'), 64), [-9, 0]); seen($('#wall'), true); $(`#${id} a`).focus({ preventScroll: true }); }
  P.onChange(state); return { wait, open, fail, clear, get id() { return now?.id; } };
}
