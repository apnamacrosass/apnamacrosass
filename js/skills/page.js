// 20 skills for work: connects the wall, the bench and the record. An address opens a skill: skills.html#electrician,
// #electrician-4 (a lesson), #electrician-interview and #electrician-why.
import { $, $$ } from '../kit.js';
import { index, lessons } from './data.js';
import { wall } from './wall.js';
import { bench } from './bench.js';
import { record, plainList } from './sheet.js';
const ADDRESS = /^#([a-z]+)(?:-(\d+|interview|why))?$/;

$('#bench').classList.toggle('soon', ADDRESS.test(location.hash)); // keeps the room for the lesson that is about to come
let list; // without the index (no internet at the first visit) the names on the wall still open their lessons
try { list = await index(); if (!list) throw new Error('no index'); } catch { list = { lands: {}, skills: $$('.sk-spot').map(li => ({ id: li.id, name: $('b', li).textContent, short: $('b', li).textContent, group: li.closest('.sk-board').querySelector('h3').textContent, line: '', also: '', countries: [], asked: [], plan: [] })) }; }
const { skills } = list, hang = wall({ skills }), lie = bench({ go, wall: hang, index: list }); let turn = 0;

function go(address, how = 'press') { if (location.hash !== address) history[how === 'play' ? 'replaceState' : 'pushState'](null, '', address || location.pathname + location.search); return route(how); }
async function load(skill) {
  try {
    const d = await lessons(skill.id);
    if (d && !skill.lessons) { skill.lessons = d.lessons.map(l => l.title); hang.marks(); plainList(skills); } // the file is newer than the index
    return d;
  } catch (e) { if (skill.plan?.length) return null; throw e; } // no internet, but the index knows that nothing is written yet
}
async function route(how) {
  const my = ++turn, [, id, part] = ADDRESS.exec(location.hash) ?? [], skill = skills.find(s => s.id === id);
  if (!skill) { if (!location.hash) lie.clear(); return; }
  if (lie.id !== id) lie.wait(skill, how); else if (!part && how === 'press') $('#bench').scrollIntoView({ block: 'start' });
  try { const data = await load(skill); if (my === turn) lie.open(data, part, how); } catch (e) { console.warn(e); if (my === turn) lie.fail(() => route('press')); }
}
$('#main').addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !skills.some(s => s.id === ADDRESS.exec(a.hash)?.[1])) return; e.preventDefault(); go(a.hash); });
addEventListener('popstate', () => route('back'));
record(skills); plainList(skills); route('load');
